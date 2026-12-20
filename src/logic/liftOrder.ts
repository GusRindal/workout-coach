import { ExerciseConfig, LiftLog } from '@/data/types';

/**
 * Lifts to offer on the log screen, most useful first: the ones you logged
 * most recently, then ones you track but haven't logged, then everything else
 * in its usual order.
 */
export function recentFirst(lifts: ExerciseConfig[], logs: LiftLog[], tracked: ExerciseConfig[]): ExerciseConfig[] {
  const last = new Map<string, string>();
  for (const l of logs) if ((last.get(l.exerciseId) ?? '') < l.date) last.set(l.exerciseId, l.date);
  const trackedIdx = new Map(tracked.map((e, i) => [e.id, i]));
  const rank = (e: ExerciseConfig) => (last.has(e.id) ? 0 : trackedIdx.has(e.id) ? 1 : 2);
  return lifts
    .map((e, i) => ({ e, i }))
    .sort(
      (a, b) =>
        rank(a.e) - rank(b.e) ||
        (last.get(b.e.id) ?? '').localeCompare(last.get(a.e.id) ?? '') ||
        (trackedIdx.get(a.e.id) ?? 0) - (trackedIdx.get(b.e.id) ?? 0) ||
        a.i - b.i
    )
    .map((x) => x.e);
}
