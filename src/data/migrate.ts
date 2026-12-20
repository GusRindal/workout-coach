import { upgradeExercise } from './liftLibrary';
import { DEFAULT_EXTRAS, DEFAULT_PROFILE, DEFAULT_WORKOUTS, LiftLog, Phase, Profile, Settings } from './types';

// What's saved on the device, and how data saved by older versions is brought up to date.

/** Things typed in by hand for a day, used where Apple Health has nothing (or to correct it). */
export interface ManualDay {
  sleepHours?: number;
}

export interface Persisted {
  settings: Settings;
  logs: LiftLog[];
  manual: Record<string, ManualDay>;
  /** Set once the old demo history has been wiped from this device. */
  demoCleared?: boolean;
}

/** The four lifts every install used to start with, filled with demo history. */
const OLD_DEMO_LIFTS = ['bench', 'squat', 'deadlift', 'ohp'];

/** Starting slider value for people who picked a phase before the slider existed. */
const OLD_PHASE_CALORIES: Partial<Record<Phase, number>> = { bulk: 300, cut: -400 };

/** Fills in fields added after a user's data was first saved. */
export function migrate(stored: Partial<Persisted>): Persisted {
  const old = (stored.settings?.profile ?? {}) as Partial<Profile>;
  const profile: Profile = { ...DEFAULT_PROFILE, ...old };
  if (old.calorieBalance == null) profile.calorieBalance = OLD_PHASE_CALORIES[profile.phase] ?? 0;
  // Wipe the demo history older versions made (ids start with "demo-"), and the
  // starter lifts it came with if nothing real was ever logged for them.
  let logs = stored.logs ?? [];
  let exercises = stored.settings?.exercises ?? [];
  if (!stored.demoCleared) {
    logs = logs.filter((l) => !l.id.startsWith('demo-'));
    const used = new Set(logs.map((l) => l.exerciseId));
    exercises = exercises.filter((e) => !OLD_DEMO_LIFTS.includes(e.id) || used.has(e.id));
  }
  return {
    logs,
    manual: stored.manual ?? {},
    demoCleared: true,
    settings: {
      // Lifts saved before "focused" existed were all picked on purpose, so they start focused.
      exercises: exercises.map((e) => ({
        ...upgradeExercise(e),
        focused: e.focused ?? true,
      })),
      extras: {
        confetti: stored.settings?.extras?.confetti ?? DEFAULT_EXTRAS.confetti,
        story: stored.settings?.extras?.story ?? DEFAULT_EXTRAS.story,
      },
      workouts: stored.settings?.workouts ?? DEFAULT_WORKOUTS,
      profile,
      chartRange: stored.settings?.chartRange ?? '3m',
      // Accent palettes became full themes; the two that match carry over.
      theme: stored.settings?.theme ?? (stored.settings?.palette === 'ember' ? 'ember' : 'volt'),
    },
  };
}

