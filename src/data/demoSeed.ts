import { HealthWorkout } from '@/health/types';
import { ExerciseConfig, LiftLog, Rir, SetEntry } from './types';
import { REP_RANGE } from '@/logic/progression';

/** Lifts offered during setup. The first four are on by default. */
export const EXERCISE_LIBRARY: ExerciseConfig[] = [
  { id: 'bench', name: 'Bench Press', depth: 'top', increment: 5, barbell: true },
  { id: 'squat', name: 'Squat', depth: 'top', increment: 10, barbell: true },
  { id: 'deadlift', name: 'Deadlift', depth: 'top', increment: 10, barbell: true },
  { id: 'ohp', name: 'Overhead Press', depth: 'topBackoff', increment: 5, barbell: true },
  { id: 'row', name: 'Barbell Row', depth: 'top', increment: 5, barbell: true },
  { id: 'incline', name: 'Incline Bench', depth: 'top', increment: 5, barbell: true },
  { id: 'rdl', name: 'Romanian Deadlift', depth: 'top', increment: 10, barbell: true },
  { id: 'pullup', name: 'Weighted Pull-up', depth: 'top', increment: 5 },
  { id: 'dip', name: 'Weighted Dip', depth: 'top', increment: 5 },
  { id: 'legpress', name: 'Leg Press', depth: 'top', increment: 10 },
  { id: 'hipthrust', name: 'Hip Thrust', depth: 'top', increment: 10, barbell: true },
];

export const DEFAULT_EXERCISES: ExerciseConfig[] = EXERCISE_LIBRARY.slice(0, 4);

// Which lifts happen on which weekday in the demo history.
const PLAN: Record<number, string[]> = {
  1: ['bench', 'ohp'], // Monday
  3: ['squat'], // Wednesday
  5: ['deadlift'], // Friday
};

const START: Record<string, SetEntry> = {
  bench: { weight: 205, reps: 5 },
  squat: { weight: 255, reps: 5 },
  deadlift: { weight: 315, reps: 4 },
  ohp: { weight: 125, reps: 6 },
};

// Effort ratings cycle through these so the demo has a realistic mix.
const RIR_CYCLE: Rir[] = [2, 1, 1, 2, 0, 1];

/**
 * Builds fake past logs for every demo strength workout except the most recent
 * one, so the Today screen has a workout waiting to be logged (what the
 * post-workout notification will open on iPhone).
 */
export function buildDemoLogs(workouts: HealthWorkout[], exercises: ExerciseConfig[] = DEFAULT_EXERCISES): LiftLog[] {
  const wanted = new Set(exercises.map((e) => e.id));
  const strength = workouts
    .filter((w) => w.kind === 'strength')
    .sort((a, b) => a.start.localeCompare(b.start));
  const toLog = strength.slice(0, -1);
  const current: Record<string, SetEntry> = JSON.parse(JSON.stringify(START));
  const sessions: Record<string, number> = {};
  const logs: LiftLog[] = [];

  for (const w of toLog) {
    const weekday = new Date(w.start).getDay();
    for (const exerciseId of PLAN[weekday] ?? []) {
      if (!wanted.has(exerciseId)) continue;
      const n = (sessions[exerciseId] = (sessions[exerciseId] ?? 0) + 1);
      const set = current[exerciseId];
      // Deadlift stalls for its last few sessions so the "stalled" coaching shows up.
      const stalled = exerciseId === 'deadlift' && n > 4;
      if (n > 1 && !stalled) {
        if (set.reps < REP_RANGE.max - 2) set.reps += 1;
        else {
          set.weight += exercises.find((e) => e.id === exerciseId)?.increment ?? 5;
          set.reps = REP_RANGE.min + 1;
        }
      }
      logs.push({
        id: `demo-${w.id}-${exerciseId}`,
        exerciseId,
        date: w.start,
        workoutId: w.id,
        topSet: { ...set },
        rir: stalled ? 0 : RIR_CYCLE[(n + exerciseId.length) % RIR_CYCLE.length],
        extraSets:
          exerciseId === 'ohp'
            ? [
                { weight: set.weight - 15, reps: 8 },
                { weight: set.weight - 15, reps: 7 },
              ]
            : [],
      });
    }
  }
  return logs;
}
