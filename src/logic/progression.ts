import { RecoveryDay } from '@/health/types';
import { LiftLog, Phase, SetEntry } from '@/data/types';

// Simple, explainable coaching rules. Keep these pure functions so they're easy
// to test and to tweak. See docs/DECISIONS.md for why these rules were picked.

/** Rep range for "double progression": add reps until the top, then add weight. */
export const REP_RANGE = { min: 4, max: 8 };

/**
 * Estimated one-rep max (Epley formula). Lets top sets at different reps be
 * compared. `offset` is added to the logged weight first: body weight for
 * pull-ups and dips, where the log holds only the added (or assisted) weight.
 */
export function estimatedOneRepMax(set: SetEntry, offset = 0): number {
  const load = set.weight + offset;
  if (set.reps <= 1) return load;
  return load * (1 + set.reps / 30);
}

/** Logs for one exercise, oldest first. */
export function historyFor(logs: LiftLog[], exerciseId: string): LiftLog[] {
  return logs
    .filter((l) => l.exerciseId === exerciseId)
    .sort((a, b) => a.date.localeCompare(b.date));
}

export type RecoveryStatus = 'good' | 'moderate' | 'low' | 'unknown';

/**
 * Compares today's sleep and HRV with the user's recent baseline.
 * "low" = under 6 h of sleep, or HRV more than 15% below the 14-day average.
 */
export function recoveryStatus(
  allDays: RecoveryDay[],
  /** Judge recovery as of this local date (YYYY-MM-DD). Defaults to the latest day. */
  onDate?: string
): { status: RecoveryStatus; reason: string } {
  const days = onDate ? allDays.filter((d) => d.date <= onDate) : allDays;
  if (days.length < 3) return { status: 'unknown', reason: 'Not enough recovery data yet.' };
  const today = days[days.length - 1];
  const baseline = days.slice(-15, -1).map((d) => d.hrvMs).filter((v): v is number => v != null);
  const avgHrv = baseline.length ? baseline.reduce((a, b) => a + b, 0) / baseline.length : undefined;

  if (today.sleepHours != null && today.sleepHours < 6) {
    return { status: 'low', reason: `Only ${today.sleepHours} h of sleep the night before.` };
  }
  if (today.hrvMs != null && avgHrv != null && today.hrvMs < avgHrv * 0.85) {
    return {
      status: 'low',
      reason: `HRV is ${today.hrvMs} ms, below your usual ${Math.round(avgHrv)} ms.`,
    };
  }
  return { status: 'good', reason: 'Sleep and HRV look normal.' };
}

export interface Suggestion {
  target: SetEntry | null;
  message: string;
}

/** Biggest single jump the app will suggest, as a fraction of the last top set's weight. */
export const MAX_JUMP = 0.1;

/** Rounds to the nearest multiple of `step` (e.g. 5 lb plates). */
export function roundTo(weight: number, step: number) {
  if (step <= 0) return weight;
  return Math.round(weight / step) * step;
}

/**
 * Suggests the next top set from the last one. The base rule is double
 * progression in REP_RANGE. Recovery, the training phase and how hard the last
 * top set felt (reps left in the tank) adjust it. See docs/DECISIONS.md.
 */
export function suggestNextTopSet(
  history: LiftLog[],
  increment: number,
  recovery: RecoveryStatus = 'unknown',
  phase: Phase = 'maintain',
  opts: {
    /** Body weight for bodyweight lifts; the logged weight is added or assisted weight. */
    offset?: number;
    /** How to show a weight in messages, e.g. "BW +25" */
    fmt?: (w: number) => string;
  } = {}
): Suggestion {
  const last = history[history.length - 1];
  if (!last) {
    return { target: null, message: 'First time logging this one. Just record your top set.' };
  }
  const offset = opts.offset ?? 0;
  const fmt = opts.fmt ?? String;
  const { weight, reps } = last.topSet;
  // Weights in messages read as e.g. "BW +25" on bodyweight lifts.
  const W = (x: number) => fmt(x);

  if (phase === 'injured') {
    return { target: null, message: 'Working around an injury, so no target. Go by feel and stay pain-free.' };
  }
  if (phase === 'deload') {
    // 90% of the real load; for bodyweight lifts that means more assistance.
    const light = Math.max(-offset, roundTo((weight + offset) * 0.9 - offset, increment));
    return {
      target: { weight: light, reps },
      message: `Deload week: about 90% of last time, ${W(light)} × ${reps}. It should feel easy.`,
    };
  }
  if (recovery === 'low') {
    return {
      target: { weight, reps },
      message: `Recovery was low, so the target is to match last time: ${W(weight)} × ${reps}.`,
    };
  }
  if (recovery === 'moderate') {
    // A bit under-recovered: no added weight, but a rep is fine if there's room.
    if (reps < REP_RANGE.max && (last.rir == null || last.rir >= 1)) {
      return {
        target: { weight, reps: reps + 1 },
        message: `Readiness is a bit low, so no added weight today. Try ${W(weight)} × ${reps + 1}.`,
      };
    }
    return {
      target: { weight, reps },
      message: `Readiness is a bit low, so match last time: ${W(weight)} × ${reps}.`,
    };
  }
  if (last.rir === 0) {
    return {
      target: { weight, reps },
      message: `${W(weight)} × ${reps} went to failure last time. Own it before adding more: match ${W(weight)} × ${reps}.`,
    };
  }
  if (phase === 'cut') {
    if (last.rir != null && last.rir >= 2 && reps < REP_RANGE.max) {
      return {
        target: { weight, reps: reps + 1 },
        message: `On a cut, holding strength is a win, but ${W(weight)} × ${reps} had reps to spare. Try ${W(weight)} × ${reps + 1}.`,
      };
    }
    return {
      target: { weight, reps },
      message: `On a cut, holding strength is a win. Match ${W(weight)} × ${reps}.`,
    };
  }

  const next = weight + increment;
  // Judge the jump against the real load, so a 5 lb jump on a pull-up is small.
  const load = weight + offset;
  const jumpOk = load > 0 && increment / load <= MAX_JUMP;

  if (last.rir != null && last.rir >= 2 && reps < REP_RANGE.max && jumpOk) {
    return {
      target: { weight: next, reps },
      message: `${W(weight)} × ${reps} had ${last.rir === 3 ? '3+' : 2} reps left, so add weight: ${W(next)} × ${reps}.`,
    };
  }
  if (reps < REP_RANGE.max || !jumpOk) {
    return {
      target: { weight, reps: reps + 1 },
      message: `Last time ${W(weight)} × ${reps}. Try for one more rep: ${W(weight)} × ${reps + 1}.`,
    };
  }
  return {
    target: { weight: next, reps: REP_RANGE.min },
    message: `You hit ${reps} reps at ${W(weight)}. Move up to ${W(next)} × ${REP_RANGE.min}.`,
  };
}

/**
 * Stalled = the best estimated 1RM of the last 3 sessions is no higher than
 * the best before them. Needs at least 5 sessions to say anything.
 */
export function isStalled(history: LiftLog[], offset = 0): boolean {
  if (history.length < 5) return false;
  const recent = history.slice(-3).map((l) => estimatedOneRepMax(l.topSet, offset));
  const earlier = history.slice(0, -3).map((l) => estimatedOneRepMax(l.topSet, offset));
  return Math.max(...recent) <= Math.max(...earlier);
}
