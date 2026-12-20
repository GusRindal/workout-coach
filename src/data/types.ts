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

/** What the weight is loaded on. Decides how the weight field is labeled. */
export type Equipment = 'barbell' | 'dumbbell' | 'machine' | 'cable' | 'bodyweight';

export const EQUIPMENT_LABELS: Record<Equipment, string> = {
  barbell: 'Barbell',
  dumbbell: 'Dumbbell',
  machine: 'Machine',
  cable: 'Cable',
  bodyweight: 'Bodyweight',
};

export type LiftCategory = 'chest' | 'back' | 'shoulders' | 'legs' | 'arms';

export const CATEGORY_LABELS: Record<LiftCategory, string> = {
  chest: 'Chest',
  back: 'Back',
  shoulders: 'Shoulders',
  legs: 'Legs and glutes',
  arms: 'Arms',
};

export interface ExerciseConfig {
  id: string;
  name: string;
  depth: LogDepth;
  /** Weight jump used when suggesting the next top set (lb) */
  increment: number;
  /** Barbell lift, so the log screen shows plates per side */
  barbell?: boolean;
  /** Missing on lifts saved before equipment existed: barbell if `barbell`, else machine. */
  equipment?: Equipment;
  category?: LiftCategory;
  /** A favorite the user is specifically tracking: gets "due" reminders and counts toward the lifting ring */
  focused?: boolean;
}

export function equipmentOf(ex: ExerciseConfig): Equipment {
  return ex.equipment ?? (ex.barbell ? 'barbell' : 'machine');
}

/**
 * Bodyweight lifts (pull-ups, dips) log the weight added on a belt, or a
 * negative number for assistance (band or assisted machine). Their real load
 * is body weight plus that number.
 */
export function isBodyweight(ex: ExerciseConfig): boolean {
  return equipmentOf(ex) === 'bodyweight';
}

/** Label for the weight field on the log screen. */
export function weightLabel(ex: ExerciseConfig): string {
  switch (equipmentOf(ex)) {
    case 'dumbbell':
      return 'Weight per dumbbell (lb)';
    case 'bodyweight':
      return 'Added weight (lb)';
    default:
      return 'Top set weight (lb)';
  }
}

/** How a weight reads next to its reps, e.g. "BW +25", "BW −40", "225". */
export function formatWeight(weight: number, ex?: ExerciseConfig): string {
  if (ex && isBodyweight(ex)) {
    if (weight === 0) return 'BW';
    return weight > 0 ? `BW +${weight}` : `BW −${Math.abs(weight)}`;
  }
  return String(weight);
}

/** Reps left in the tank on the top set. 3 means "3 or more". */
export type Rir = 0 | 1 | 2 | 3;

export const RIR_LABELS: Record<Rir, string> = {
  0: 'Failure',
  1: '1 left',
  2: '2 left',
  3: '3+ left',
};

export interface LiftLog {
  /** Workout type picked when it was logged, e.g. "Leg day" */
  sessionName?: string;
  /** Workout types picked for the session (e.g. Chest & tris plus Shoulders) */
  typeIds?: string[];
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
  bulk: 'Calorie surplus',
  maintain: 'Even calories',
  cut: 'Calorie deficit',
  deload: 'Deload week',
  injured: 'Working around an injury',
};

/** Calories a day above (+) or below (−) maintenance, as set on the slider. */
export const CALORIE_RANGE = { min: -1000, max: 1000, step: 50 };
/**
 * The coaching rules only switch to surplus or deficit rules past this many
 * calories a day, since small numbers are within the error of any food log.
 * The label still shows the exact number; only 0 reads "Even".
 */
export const PHASE_BAND = 250;

/** The eating phase the coaching rules use for a calorie balance. */
export function phaseFromCalories(kcal: number): Phase {
  if (kcal >= PHASE_BAND) return 'bulk';
  if (kcal <= -PHASE_BAND) return 'cut';
  return 'maintain';
}

/** "+300 kcal a day", "−500 kcal a day", "Even" */
export function formatCalories(kcal: number): string {
  if (kcal === 0) return 'Even';
  return `${kcal > 0 ? '+' : '−'}${Math.abs(kcal)} kcal a day`;
}

/** One line on what the current calorie setting means for coaching. */
export function calorieMeaning(kcal: number): string {
  const phase = phaseFromCalories(kcal);
  if (phase === 'bulk') return 'Surplus: expect your lifts to climb faster.';
  if (phase === 'cut') return 'Deficit: holding your strength counts as a win.';
  if (kcal === 0) return 'Even: expect steady, slower progress.';
  return 'Close to even: expect steady, slower progress.';
}

/** Short pill text for the current phase. */
export function phasePill(profile: Profile): string {
  if (profile.phase === 'deload' || profile.phase === 'injured') return PHASE_LABELS[profile.phase];
  const k = profile.calorieBalance;
  if (k === 0) return 'Even calories';
  return `${k > 0 ? 'Surplus +' : 'Deficit −'}${Math.abs(k)}`;
}

export interface WeeklyGoals {
  sessions?: number;
  miles?: number;
  activeKcal?: number;
}

export interface Profile {
  experience: Experience;
  goal: Goal;
  /**
   * Phase the coaching rules use. Deload and injury are set directly; the
   * other three always follow calorieBalance (see phaseFromCalories).
   */
  phase: Phase;
  /** Calories a day above or below maintenance */
  calorieBalance: number;
  /** Keep calorieBalance in step with food and burn data from Apple Health */
  autoCalories: boolean;
  /** Body weight in lb, for bodyweight lifts. Filled from Apple Health when it has one. */
  bodyWeight?: number;
  /** Weekly cardio goal in minutes */
  cardioGoalMin: number;
  /** Your own weekly targets for the rings; blank ones use your usual week */
  weeklyGoals?: WeeklyGoals;
  /** False until the first-run setup is finished */
  onboarded: boolean;
}

export const DEFAULT_PROFILE: Profile = {
  experience: 'some',
  goal: 'strength',
  phase: 'maintain',
  calorieBalance: 0,
  autoCalories: false,
  cardioGoalMin: 150,
  onboarded: false,
};

/** How far back the Progress chart looks. */
export type ChartRange = '1m' | '3m' | '6m' | '1y' | 'all';

export const CHART_RANGES: { value: ChartRange; label: string; days: number }[] = [
  { value: '1m', label: '1M', days: 31 },
  { value: '3m', label: '3M', days: 92 },
  { value: '6m', label: '6M', days: 183 },
  { value: '1y', label: '1Y', days: 366 },
  { value: 'all', label: 'All', days: Infinity },
];

export interface Settings {
  exercises: ExerciseConfig[];
  profile: Profile;
  chartRange: ChartRange;
  /** Theme id from ui/theme THEMES */
  theme: string;
  /** Old accent palette setting, read once to pick a theme */
  palette?: string;
  /** Chart id pinned to the top of Progress; unset means the lift with the most data */
  pinnedChart?: string;
  /** Optional fun extras */
  extras: Extras;
  /** Workout types like "Leg day", each a set of lifts. Shown first on the log screen. */
  workouts: WorkoutType[];
}

/** Used for bodyweight lifts until the user's real body weight is known. */
export const FALLBACK_BODY_WEIGHT = 170;

/**
 * What to add to the logged weight to get the real load: body weight for
 * bodyweight lifts (so "−40 assisted" at 180 lb is 140 lb moved), 0 otherwise.
 */
export function loadOffset(ex: ExerciseConfig | undefined, profile: Pick<Profile, 'bodyWeight'>): number {
  return ex && isBodyweight(ex) ? (profile.bodyWeight ?? FALLBACK_BODY_WEIGHT) : 0;
}

export interface Extras {
  /** Confetti when you hit a target or set a record */
  confetti: boolean;
  /** Shareable weekly story card on Today */
  story: boolean;
}

export const DEFAULT_EXTRAS: Extras = { confetti: true, story: true };

/** A kind of workout, like "Leg day": a name and the lifts that belong to it, in order. */
export interface WorkoutType {
  id: string;
  name: string;
  liftIds: string[];
}

export const DEFAULT_WORKOUTS: WorkoutType[] = [
  { id: 'legs', name: 'Leg day', liftIds: ['squat', 'rdl', 'legpress', 'hacksquat', 'bulgarian', 'hipthrust', 'legext', 'legcurl', 'calfraise'] },
  { id: 'push', name: 'Chest & tris', liftIds: ['bench', 'incline', 'dbbench', 'dbincline', 'chestpress', 'cablefly', 'dip', 'pushdown', 'skull', 'overheadext'] },
  { id: 'pull', name: 'Back & bis', liftIds: ['deadlift', 'row', 'dbrow', 'cablerow', 'latpulldown', 'pullup', 'chinup', 'tbarrow', 'bbcurl', 'dbcurl', 'hammer'] },
  { id: 'shoulders', name: 'Shoulders', liftIds: ['ohp', 'dbshoulder', 'machineshoulder', 'lateralraise', 'facepull', 'reardelt', 'shrug'] },
  { id: 'arms', name: 'Arms', liftIds: ['bbcurl', 'dbcurl', 'hammer', 'cablecurl', 'pushdown', 'skull', 'overheadext', 'closegrip'] },
  { id: 'full', name: 'Full body', liftIds: ['squat', 'bench', 'deadlift', 'ohp', 'row', 'pullup'] },
];
