import { EXERCISE_LIBRARY } from '@/data/liftLibrary';
import { LiftCategory, WorkoutType } from '@/data/types';
import { themeId } from './theme';

// Emoji labels for the Brainrot theme only. Every other theme gets plain text.

const GLUTES = ['squat', 'frontsquat', 'rdl', 'hipthrust', 'bulgarian', 'lunge', 'trapbar', 'hacksquat', 'legpress'];

const CATEGORY: Record<LiftCategory, string> = {
  chest: '🦍',
  back: '🦅',
  shoulders: '🥥',
  legs: '🦵',
  arms: '💪',
};

const TYPES: Record<string, string> = {
  legs: '🦵🍑',
  push: '🦍💪',
  pull: '🦅💪',
  shoulders: '🥥',
  arms: '💪',
  full: '🗿',
};

export const emojiOn = () => themeId() === 'brainrot';

export function liftEmoji(id: string, category?: LiftCategory) {
  if (GLUTES.includes(id)) return '🍑🦵';
  const cat = category ?? EXERCISE_LIBRARY.find((e) => e.id === id)?.category;
  return cat ? CATEGORY[cat] : '🏋️';
}

export function typeEmoji(t: Pick<WorkoutType, 'id' | 'liftIds'>) {
  if (TYPES[t.id]) return TYPES[t.id];
  // A custom workout: use the most common body part among its lifts.
  const counts = new Map<string, number>();
  for (const id of t.liftIds) {
    const e = liftEmoji(id);
    counts.set(e, (counts.get(e) ?? 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '🏋️';
}

export const KIND_EMOJI = { run: '🏃‍♂️💨', cardio: '🔥', other: '⚡', strength: '🏋️' } as const;

/** "💪 Arms" in Brainrot, "Arms" everywhere else. */
export function withEmoji(text: string, emoji: string | undefined) {
  return emojiOn() && emoji ? `${emoji} ${text}` : text;
}
