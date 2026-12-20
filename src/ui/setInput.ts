import { SetEntry } from '@/data/types';

/** Turns the text from a weight and a reps field into a set, or null if it isn't valid yet. */
export function toSet(w: string, r: string): SetEntry | null {
  // Negative weights are assistance on bodyweight lifts (assisted pull-ups).
  const weight = w.trim() === '' || w.trim() === '-' ? NaN : parseFloat(w);
  const reps = parseInt(r, 10);
  if (!Number.isFinite(weight) || !(reps > 0)) return null;
  return { weight, reps };
}
