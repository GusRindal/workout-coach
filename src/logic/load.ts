import { ExerciseConfig, LiftLog, loadOffset, Profile } from '@/data/types';
import { HealthWorkout, isCardio } from '@/health/types';

// One standard for every activity: this week's load vs your own weekly
// average over the past year.
//
//   lift load    L = Σ (w + BW) × r    over every logged set of that lift
//   running load L = minutes run
//   cardio load  L = minutes of other cardio (rides, walks, swims…)
//   ratio        = L₇ ÷ L̄₅₂
//
// Values keep one decimal (2.6 sessions a week).
// L₇ is the last 7 days (rolling). L̄₅₂ is the average of the full 7-day
// blocks before that, over up to 52 weeks, starting from your first entry so
// a new lift isn't dragged down by months of zeros before you started it.

const DAY = 86400000;
const WEEK = 7 * DAY;

export interface Load {
  /** Last 7 days */
  week: number;
  /** Weekly average over the year before this week (0 when there's no history) */
  avg: number;
  /** week ÷ avg, or undefined with no history to compare against */
  ratio?: number;
  /** How many past weeks the average uses */
  weeks: number;
}

/** This week vs the yearly weekly average, from timestamped amounts. */
export function weeklyLoad(events: { t: number; v: number }[], now = Date.now()): Load {
  const weekStart = now - WEEK;
  const week = events.filter((e) => e.t > weekStart && e.t <= now).reduce((a, e) => a + e.v, 0);
  const past = events.filter((e) => e.t <= weekStart && e.t > weekStart - 52 * WEEK);
  const r1 = (x: number) => Math.round(x * 10) / 10;
  if (!past.length) return { week: r1(week), avg: 0, weeks: 0 };
  const first = Math.min(...past.map((e) => e.t));
  const weeks = Math.min(52, Math.max(1, Math.ceil((weekStart - first) / WEEK)));
  const avg = past.reduce((a, e) => a + e.v, 0) / weeks;
  return { week: r1(week), avg: r1(avg), ratio: avg > 0 ? week / avg : undefined, weeks };
}

/** Σ (weight + body weight) × reps for every set of a log. */
export function logVolume(log: LiftLog, offset: number): number {
  return [log.topSet, ...log.extraSets].reduce((a, s) => a + (s.weight + offset) * s.reps, 0);
}

export function liftLoad(ex: ExerciseConfig, logs: LiftLog[], profile: Pick<Profile, 'bodyWeight'>, now = Date.now()): Load {
  const off = loadOffset(ex, profile);
  return weeklyLoad(
    logs.filter((l) => l.exerciseId === ex.id).map((l) => ({ t: new Date(l.date).getTime(), v: logVolume(l, off) })),
    now
  );
}

export function runLoad(workouts: HealthWorkout[], now = Date.now()): Load {
  return weeklyLoad(
    workouts.filter((w) => w.kind === 'run').map((w) => ({ t: new Date(w.start).getTime(), v: w.durationMin })),
    now
  );
}

export function otherCardioLoad(workouts: HealthWorkout[], now = Date.now()): Load {
  return weeklyLoad(
    workouts.filter((w) => isCardio(w.kind) && w.kind !== 'run').map((w) => ({ t: new Date(w.start).getTime(), v: w.durationMin })),
    now
  );
}

/** Combined load of all focused lifts, for the lifting ring. */
export function focusedLiftLoad(exercises: ExerciseConfig[], logs: LiftLog[], profile: Pick<Profile, 'bodyWeight'>, now = Date.now()): Load {
  const events = exercises
    .filter((e) => e.focused)
    .flatMap((ex) => {
      const off = loadOffset(ex, profile);
      return logs.filter((l) => l.exerciseId === ex.id).map((l) => ({ t: new Date(l.date).getTime(), v: logVolume(l, off) }));
    });
  return weeklyLoad(events, now);
}

/** "+12%", "−30%", "new" */
export function formatRatio(load: Load): string {
  if (load.ratio == null) return load.week > 0 ? 'new' : '–';
  const pct = Math.round((load.ratio - 1) * 100);
  return `${pct >= 0 ? '+' : '−'}${Math.abs(pct)}%`;
}

/** Sets of a lift in the last 7 days vs your weekly average: the lifting metric people actually count. */
export function liftSets(ex: ExerciseConfig, logs: LiftLog[], now = Date.now()): Load {
  return weeklyLoad(
    logs.filter((l) => l.exerciseId === ex.id).map((l) => ({ t: new Date(l.date).getTime(), v: 1 + l.extraSets.length })),
    now
  );
}

/** Count of sessions (one per item) in the last 7 days vs your weekly average. */
export function sessionLoad(times: number[], now = Date.now()): Load {
  return weeklyLoad(times.map((t) => ({ t, v: 1 })), now);
}

/** Run miles in the last 7 days vs your weekly average. */
export function runMiles(workouts: HealthWorkout[], now = Date.now()): Load {
  return weeklyLoad(
    workouts.filter((w) => w.kind === 'run').map((w) => ({ t: new Date(w.start).getTime(), v: w.distanceMi ?? 0 })),
    now
  );
}
