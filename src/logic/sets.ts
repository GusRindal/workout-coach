import { SetEntry } from '@/data/types';
import { estimatedOneRepMax } from './progression';

/**
 * Picks the set with the highest estimated 1RM as the top set and keeps the
 * others, in the order logged. Ties go to the earlier set. `offset` is body
 * weight for bodyweight lifts.
 */
export function splitBestSet(sets: SetEntry[], offset = 0): { top: SetEntry; rest: SetEntry[] } {
  let best = 0;
  sets.forEach((s, i) => {
    if (estimatedOneRepMax(s, offset) > estimatedOneRepMax(sets[best], offset) + 1e-9) best = i;
  });
  return { top: sets[best], rest: sets.filter((_, i) => i !== best) };
}
