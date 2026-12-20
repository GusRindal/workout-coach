import { ExerciseConfig, LiftLog, loadOffset, Profile } from '@/data/types';
import { HealthWorkout, isCardio, RecoveryDay } from '@/health/types';
import { estimatedOneRepMax } from './progression';
import { readiness } from './readiness';
import { detectPRs } from './records';

// The weekly story: the last 7 days in a few big numbers.

const DAY = 86400000;

export interface WeekStory {
  sessions: number;
  volumeLb: number;
  /** Every logged set this week, top sets included */
  sets: number;
  prs: number;
  cardioMin: number;
  runMiles: number;
  avgReadiness?: number;
  /** Biggest e1RM gain this week over the best before it */
  topLift?: { name: string; gainLb: number };
}

export function weekStory(
  logs: LiftLog[],
  exercises: ExerciseConfig[],
  profile: Profile,
  workouts: HealthWorkout[],
  recovery: RecoveryDay[],
  now = Date.now()
): WeekStory {
  const from = now - 7 * DAY;
  const inWeek = (iso: string) => {
    const t = new Date(iso).getTime();
    return t > from && t <= now;
  };
  const offsetOf = (id: string) => loadOffset(exercises.find((e) => e.id === id), profile);
  const week = logs.filter((l) => inWeek(l.date));
  const sessionKeys = new Set(week.map((l) => l.workoutId ?? new Date(l.date).toDateString()));
  const logged = new Set(logs.map((l) => l.workoutId));
  for (const w of workouts) if (w.kind === 'strength' && inWeek(w.start) && !logged.has(w.id)) sessionKeys.add(w.id);

  const sorted = [...logs].sort((a, b) => a.date.localeCompare(b.date));
  const prs = sorted.filter((l, i) => inWeek(l.date) && detectPRs(l, sorted.slice(0, i), offsetOf(l.exerciseId)).length > 0).length;

  let topLift: WeekStory['topLift'];
  for (const ex of exercises) {
    const off = offsetOf(ex.id);
    const before = logs.filter((l) => l.exerciseId === ex.id && !inWeek(l.date) && new Date(l.date).getTime() <= from);
    const now7 = week.filter((l) => l.exerciseId === ex.id);
    if (!before.length || !now7.length) continue;
    const gain =
      Math.max(...now7.map((l) => estimatedOneRepMax(l.topSet, off))) - Math.max(...before.map((l) => estimatedOneRepMax(l.topSet, off)));
    if (gain > 0 && (!topLift || gain > topLift.gainLb)) topLift = { name: ex.name, gainLb: Math.round(gain) };
  }

  const scores = recovery
    .filter((d) => d.sleepHours != null || d.hrvMs != null)
    .filter((d) => {
      const t = new Date(`${d.date}T09:00:00`).getTime();
      return t > from && t <= now;
    })
    .map((d) => readiness(recovery, workouts, new Date(`${d.date}T09:00:00`).getTime()).score);

  return {
    sessions: sessionKeys.size,
    volumeLb: Math.round(week.reduce((a, l) => a + [l.topSet, ...l.extraSets].reduce((b, s) => b + (s.weight + offsetOf(l.exerciseId)) * s.reps, 0), 0)),
    sets: week.reduce((a, l) => a + 1 + l.extraSets.length, 0),
    prs,
    cardioMin: workouts.filter((w) => isCardio(w.kind) && inWeek(w.start)).reduce((a, w) => a + w.durationMin, 0),
    runMiles: Math.round(workouts.filter((w) => w.kind === 'run' && inWeek(w.start)).reduce((a, w) => a + (w.distanceMi ?? 0), 0) * 10) / 10,
    avgReadiness: scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : undefined,
    topLift,
  };
}
