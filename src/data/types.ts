// Data the user enters in this app (things Apple Health doesn't track).

/** How much the user wants to log for an exercise. */
export type LogDepth = 'top' | 'topBackoff' | 'allSets';

export const DEPTH_LABELS: Record<LogDepth, string> = {
  top: 'Top set',
  topBackoff: 'Top + backoff',
  allSets: 'Every set',
};

export interface SetEntry {
  weight: number;
  reps: number;
}

export interface ExerciseConfig {
  id: string;
  name: string;
  depth: LogDepth;
  /** Weight jump used when suggesting the next top set (lb) */
  increment: number;
}

export interface LiftLog {
  id: string;
  exerciseId: string;
  /** ISO timestamp of the session */
  date: string;
  /** Health workout this was logged against, if any */
  workoutId?: string;
  topSet: SetEntry;
  /** Backoff sets, or all other sets, depending on the exercise's depth */
  extraSets: SetEntry[];
  note?: string;
}

export interface Settings {
  exercises: ExerciseConfig[];
}
