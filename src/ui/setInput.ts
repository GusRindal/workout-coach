import { SetEntry } from '@/data/types';

/** Turns the text from a weight and a reps field into a set, or null if it isn't valid yet. */
export function toSet(w: string, r: string): SetEntry | null {
  const weight = parseFloat(w);
  const reps = parseInt(r, 10);
  if (!(weight >= 0) || !(reps > 0)) return null;
  return { weight, reps };
}
