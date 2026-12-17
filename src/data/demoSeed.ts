import { HealthWorkout } from '@/health/types';
import { ExerciseConfig, LiftLog, SetEntry } from './types';
import { REP_RANGE } from '@/logic/progression';

export const DEFAULT_EXERCISES: ExerciseConfig[] = [
  { id: 'bench', name: 'Bench Press', depth: 'top', increment: 5 },
  { id: 'squat', name: 'Squat', depth: 'top', increment: 10 },
  { id: 'deadlift', name: 'Deadlift', depth: 'top', increment: 10 },
  { id: 'ohp', name: 'Overhead Press', depth: 'topBackoff', increment: 5 },
];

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

/**
 * Builds fake past logs for every demo strength workout except the most recent
 * one, so the Today screen has a workout waiting to be logged (what the
 * post-workout notification will open in milestone 3).
 */
export function buildDemoLogs(workouts: HealthWorkout[]): LiftLog[] {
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
      const n = (sessions[exerciseId] = (sessions[exerciseId] ?? 0) + 1);
      const set = current[exerciseId];
      // Deadlift stalls for its last few sessions so the "stalled" badge shows up.
      const stalled = exerciseId === 'deadlift' && n > 5;
      if (n > 1 && !stalled) {
        if (set.reps < REP_RANGE.max - 2) set.reps += 1;
        else {
          set.weight += DEFAULT_EXERCISES.find((e) => e.id === exerciseId)!.increment;
          set.reps = REP_RANGE.min + 1;
        }
      }
      logs.push({
        id: `demo-${w.id}-${exerciseId}`,
        exerciseId,
        date: w.start,
        workoutId: w.id,
        topSet: { ...set },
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
