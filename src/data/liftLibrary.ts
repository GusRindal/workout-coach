import { Equipment, ExerciseConfig, LiftCategory } from './types';

type LibraryRow = [id: string, name: string, equipment: Equipment, category: LiftCategory, increment: number, plates?: boolean];

// The lifts people most often track, grouped the way the setup screen shows
// them. `plates` marks lifts done on a standard 45 lb bar, so the log screen
// can show plates per side.
const ROWS: LibraryRow[] = [
  ['bench', 'Bench Press', 'barbell', 'chest', 5, true],
  ['incline', 'Incline Bench Press', 'barbell', 'chest', 5, true],
  ['dbbench', 'Dumbbell Bench Press', 'dumbbell', 'chest', 5],
  ['dbincline', 'Incline Dumbbell Press', 'dumbbell', 'chest', 5],
  ['chestpress', 'Machine Chest Press', 'machine', 'chest', 5],
  ['cablefly', 'Cable Fly', 'cable', 'chest', 5],
  ['dip', 'Dip', 'bodyweight', 'chest', 5],

  ['deadlift', 'Deadlift', 'barbell', 'back', 10, true],
  ['row', 'Barbell Row', 'barbell', 'back', 5, true],
  ['dbrow', 'Dumbbell Row', 'dumbbell', 'back', 5],
  ['cablerow', 'Seated Cable Row', 'cable', 'back', 5],
  ['latpulldown', 'Lat Pulldown', 'cable', 'back', 5],
  ['pullup', 'Pull-up', 'bodyweight', 'back', 5],
  ['chinup', 'Chin-up', 'bodyweight', 'back', 5],
  ['tbarrow', 'T-Bar Row', 'machine', 'back', 5],
  ['shrug', 'Dumbbell Shrug', 'dumbbell', 'back', 5],

  ['ohp', 'Overhead Press', 'barbell', 'shoulders', 5, true],
  ['dbshoulder', 'Dumbbell Shoulder Press', 'dumbbell', 'shoulders', 5],
  ['machineshoulder', 'Machine Shoulder Press', 'machine', 'shoulders', 5],
  ['lateralraise', 'Lateral Raise', 'dumbbell', 'shoulders', 5],
  ['facepull', 'Face Pull', 'cable', 'shoulders', 5],
  ['reardelt', 'Rear Delt Fly', 'dumbbell', 'shoulders', 5],

  ['squat', 'Squat', 'barbell', 'legs', 10, true],
  ['frontsquat', 'Front Squat', 'barbell', 'legs', 5, true],
  ['rdl', 'Romanian Deadlift', 'barbell', 'legs', 10, true],
  ['hipthrust', 'Hip Thrust', 'barbell', 'legs', 10, true],
  ['trapbar', 'Trap Bar Deadlift', 'barbell', 'legs', 10],
  ['legpress', 'Leg Press', 'machine', 'legs', 10],
  ['hacksquat', 'Hack Squat', 'machine', 'legs', 10],
  ['bulgarian', 'Bulgarian Split Squat', 'dumbbell', 'legs', 5],
  ['lunge', 'Dumbbell Lunge', 'dumbbell', 'legs', 5],
  ['legext', 'Leg Extension', 'machine', 'legs', 5],
  ['legcurl', 'Leg Curl', 'machine', 'legs', 5],
  ['calfraise', 'Calf Raise', 'machine', 'legs', 10],

  ['bbcurl', 'Barbell Curl', 'barbell', 'arms', 5],
  ['dbcurl', 'Dumbbell Curl', 'dumbbell', 'arms', 5],
  ['hammer', 'Hammer Curl', 'dumbbell', 'arms', 5],
  ['cablecurl', 'Cable Curl', 'cable', 'arms', 5],
  ['pushdown', 'Tricep Pushdown', 'cable', 'arms', 5],
  ['overheadext', 'Overhead Tricep Extension', 'cable', 'arms', 5],
  ['skull', 'Skull Crusher', 'barbell', 'arms', 5],
  ['closegrip', 'Close-Grip Bench Press', 'barbell', 'arms', 5, true],
];

/** Lifts offered during setup and in Settings. */
export const EXERCISE_LIBRARY: ExerciseConfig[] = ROWS.map(([id, name, equipment, category, increment, plates]) => ({
  id,
  name,
  depth: 'top',
  increment,
  equipment,
  category,
  barbell: plates ?? false,
}));

export const DEFAULT_EXERCISES: ExerciseConfig[] = ['bench', 'squat', 'deadlift', 'ohp'].map(
  (id) => EXERCISE_LIBRARY.find((e) => e.id === id)!
);

/**
 * Fills in equipment and category for lifts saved before those existed, and
 * renames the old "Weighted Pull-up" and "Weighted Dip" now that they take
 * assistance too.
 */
export function upgradeExercise(ex: ExerciseConfig): ExerciseConfig {
  const lib = EXERCISE_LIBRARY.find((e) => e.id === ex.id);
  if (!lib || ex.equipment) return ex;
  const renamed = ex.name === 'Weighted Pull-up' || ex.name === 'Weighted Dip' ? lib.name : ex.name;
  return { ...ex, name: renamed, equipment: lib.equipment, category: lib.category, barbell: lib.barbell };
}
