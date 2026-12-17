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
  /** Barbell lift, so the log screen shows plates per side */
  barbell?: boolean;
}

/** Reps left in the tank on the top set. 3 means "3 or more". */
export type Rir = 0 | 1 | 2 | 3;

export const RIR_LABELS: Record<Rir, string> = {
  0: 'Max effort',
  1: '1 left',
  2: '2 left',
  3: '3+ left',
};

export interface LiftLog {
  id: string;
  exerciseId: string;
  /** ISO timestamp of the session */
  date: string;
  /** Health workout this was logged against, if any */
  workoutId?: string;
  topSet: SetEntry;
  /** Optional effort rating for the top set */
  rir?: Rir;
  /** Backoff sets, or all other sets, depending on the exercise's depth */
  extraSets: SetEntry[];
  note?: string;
}

export type Experience = 'new' | 'some' | 'experienced';
export type Goal = 'strength' | 'size' | 'general';
export type Phase = 'bulk' | 'maintain' | 'cut' | 'deload' | 'injured';

export const EXPERIENCE_LABELS: Record<Experience, string> = {
  new: 'Under 1 year',
  some: '1 to 3 years',
  experienced: '3+ years',
};

export const GOAL_LABELS: Record<Goal, string> = {
  strength: 'Get stronger',
  size: 'Build muscle',
  general: 'Stay fit',
};

export const PHASE_LABELS: Record<Phase, string> = {
  bulk: 'Bulking',
  maintain: 'Maintaining',
  cut: 'Cutting',
  deload: 'Deload week',
  injured: 'Working around an injury',
};

export interface Profile {
  experience: Experience;
  goal: Goal;
  phase: Phase;
  /** False until the first-run setup is finished */
  onboarded: boolean;
}

export const DEFAULT_PROFILE: Profile = {
  experience: 'some',
  goal: 'strength',
  phase: 'maintain',
  onboarded: false,
};

export interface Settings {
  exercises: ExerciseConfig[];
  profile: Profile;
}
