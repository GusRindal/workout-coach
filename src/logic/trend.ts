import { Experience, LiftLog, Phase, Profile } from '@/data/types';
import { estimatedOneRepMax } from './progression';

// Judges each lift against the person's own trend instead of session-to-session
// rules. See "Judge each person against their own history" in docs/DECISIONS.md.

const DAY = 86400000;
const WEEK = 7 * DAY;

/** Typical weekly e1RM gain by training age, used until there's enough personal history. */
export const PRIOR_WEEKLY_RATE: Record<Experience, number> = {
  new: 0.015,
  some: 0.006,
  experienced: 0.0025,
};

/** How much progress each phase expects, relative to normal. */
export const PHASE_MULTIPLIER: Record<Phase, number> = {
  bulk: 1.25,
  maintain: 0.5,
  cut: 0,
  deload: 0,
  injured: 0,
};

/**
 * e1RM adjusted for effort. With reps left in the tank known, the set is
 * treated as (reps + reps left) to failure, which makes an easy 225 × 5 count
 * for more than a grinding one.
 */
export function effortE1rm(log: LiftLog, offset = 0): number {
  const extra = log.rir ?? 0;
  return estimatedOneRepMax({ weight: log.topSet.weight, reps: log.topSet.reps + extra }, offset);
}

/** High-rep sets give shaky e1RM estimates, so they count for half in the trend. */
export function pointWeight(log: LiftLog): number {
  return log.topSet.reps > 10 ? 0.5 : 1;
}

export interface Fit {
  /** Weekly change as a fraction of the average e1RM (0.01 = 1% a week) */
  rate: number;
  /** Typical scatter around the line, as a fraction of the average */
  noise: number;
  /** Fitted e1RM at the most recent point */
  current: number;
  points: number;
  spanWeeks: number;
}

/** Weighted least-squares line through e1RM over time. Null with fewer than 3 points. */
export function fitTrend(logs: LiftLog[], offset = 0): Fit | null {
  if (logs.length < 3) return null;
  const t0 = new Date(logs[0].date).getTime();
  const pts = logs.map((l) => ({
    x: (new Date(l.date).getTime() - t0) / WEEK,
    y: effortE1rm(l, offset),
    w: pointWeight(l),
  }));
  const sw = pts.reduce((a, p) => a + p.w, 0);
  const mx = pts.reduce((a, p) => a + p.w * p.x, 0) / sw;
  const my = pts.reduce((a, p) => a + p.w * p.y, 0) / sw;
  const sxx = pts.reduce((a, p) => a + p.w * (p.x - mx) ** 2, 0);
  const sxy = pts.reduce((a, p) => a + p.w * (p.x - mx) * (p.y - my), 0);
  const slope = sxx > 0 ? sxy / sxx : 0;
  const intercept = my - slope * mx;
  const resid = pts.reduce((a, p) => a + p.w * (p.y - (intercept + slope * p.x)) ** 2, 0) / sw;
  const last = pts[pts.length - 1];
  return {
    rate: my > 0 ? slope / my : 0,
    noise: my > 0 ? Math.sqrt(resid) / my : 0,
    current: intercept + slope * last.x,
    points: pts.length,
    spanWeeks: last.x,
  };
}

function within(history: LiftLog[], weeks: number, now: number) {
  return history.filter((l) => new Date(l.date).getTime() >= now - weeks * WEEK);
}

/** The weekly rate this person should expect for this lift in their current phase. */
export function expectedRate(history: LiftLog[], profile: Profile, now = Date.now(), offset = 0): number {
  const prior = PRIOR_WEEKLY_RATE[profile.experience];
  // Learn the personal long-run rate once there's a decent amount of history.
  const longRun = fitTrend(within(history, 26, now), offset);
  let base = prior;
  if (longRun && longRun.spanWeeks >= 6) {
    const trust = Math.min(1, longRun.points / 12);
    base = prior * (1 - trust) + Math.max(0, longRun.rate) * trust;
  }
  return base * PHASE_MULTIPLIER[profile.phase];
}

export type LiftStatus = 'new' | 'paused' | 'progressing' | 'holding' | 'stalled' | 'dropping';

export interface LiftInsight {
  status: LiftStatus;
  /** One plain-language sentence with an instruction where there is one */
  message: string;
  /** Weekly rate over the last 8 weeks, if known */
  rate?: number;
  expected: number;
}

const pct = (r: number) => `${(Math.abs(r) * 100).toFixed(r !== 0 && Math.abs(r) < 0.01 ? 1 : 0)}%`;

/**
 * Where a lift stands for this person right now. Stall and drop calls compare
 * the last 4 weeks against that lift's own scatter, so one bad day never flags
 * anything. Deload and injury phases switch judgement off.
 */
export function liftInsight(history: LiftLog[], profile: Profile, now = Date.now(), offset = 0): LiftInsight {
  const expected = expectedRate(history, profile, now, offset);
  const phase = profile.phase;
  if (phase === 'deload' || phase === 'injured') {
    return {
      status: 'paused',
      expected,
      message:
        phase === 'deload'
          ? 'Deload week. Progress checks are off, so keep it light.'
          : 'Working around an injury. Progress checks are off until you switch phase back.',
    };
  }

  const eight = fitTrend(within(history, 8, now), offset);
  const four = fitTrend(within(history, 4, now), offset);
  if (!eight || eight.spanWeeks < 2 || !four) {
    return {
      status: 'new',
      expected,
      message:
        history.length === 0
          ? 'Nothing logged yet. Add your current numbers to get a target right away.'
          : 'Needs at least 3 sessions over 2 weeks before it can tell whether this lift is going up.',
    };
  }

  const noise = Math.max(eight.noise, 0.01);
  const fourWeekChange = four.rate * Math.max(four.spanWeeks, 1);

  if (fourWeekChange < -Math.max(1.5 * noise, 0.025)) {
    return {
      status: 'dropping',
      rate: eight.rate,
      expected,
      message: `Down about ${pct(fourWeekChange)} over the last 4 weeks. Check sleep, food and stress, or take a deload week.`,
    };
  }

  // A new best inside the last 4 weeks means it isn't flat, whatever one bad day did to the line.
  const cutoff = now - 4 * WEEK;
  const older = history.filter((l) => new Date(l.date).getTime() < cutoff).map((l) => effortE1rm(l, offset));
  const recentBest = Math.max(...within(history, 4, now).map((l) => effortE1rm(l, offset)));
  const newBestRecently = older.length > 0 && recentBest > Math.max(...older) * 1.005;

  if (fourWeekChange < noise && !newBestRecently) {
    if (expected <= 0.0005) {
      return {
        status: 'holding',
        rate: eight.rate,
        expected,
        message:
          phase === 'cut'
            ? 'Holding steady while eating in a deficit. That is exactly the goal.'
            : 'Holding steady, which is what to expect while eating about even.',
      };
    }
    if (four.spanWeeks >= 2.5) {
      return {
        status: 'stalled',
        rate: eight.rate,
        expected,
        message: `Flat for about ${Math.round(four.spanWeeks)} weeks${phase === 'bulk' ? ' even in a calorie surplus' : ''}. Try a lighter week, or switch rep ranges for 3 to 4 weeks.`,
      };
    }
  }

  const ratio = expected > 0 ? eight.rate / expected : 1;
  const pace = ratio >= 1.3 ? 'ahead of' : ratio >= 0.7 ? 'right on' : 'a bit under';
  return {
    status: 'progressing',
    rate: eight.rate,
    expected,
    message:
      expected > 0
        ? `Up about ${pct(eight.rate)} a week. That's ${pace} the pace to expect for you.`
        : `Up about ${pct(eight.rate)} a week, even in this phase. Nice.`,
  };
}
