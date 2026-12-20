import { CATEGORY_LABELS, ExerciseConfig, LiftCategory, LiftLog } from '@/data/types';
import { historyFor } from './progression';

// Which focused lifts are due, from how long ago each was done, how often the
// user usually does it, and how hard the last session was.
//
//   due score = days since last ÷ (usual gap + effort adjustment)
//   usual gap = median days between its last 8 sessions (7 until there are 3)
//   effort adjustment = +1 day after a set to failure, −0.5 day with 3+ reps left
//
// Ordering rule: a lift done longer ago is never ranked below one done more
// recently, and if a lift is due, every focused lift last done before it is
// shown as due too. Effort only decides when a lift becomes due, not order.

const DAY = 86400000;

export interface DueLift {
  exercise: ExerciseConfig;
  daysSince: number;
  usualGap: number;
  score: number;
}

function median(xs: number[]) {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/** Due focused lifts, oldest first. Lifts never logged are left out (nothing to be due for). */
export function dueLifts(exercises: ExerciseConfig[], logs: LiftLog[], now = Date.now()): DueLift[] {
  const rows = exercises
    .filter((e) => e.focused)
    .map((exercise) => {
      const history = historyFor(logs, exercise.id);
      const last = history[history.length - 1];
      if (!last) return null;
      const lastT = new Date(last.date).getTime();
      const times = history.slice(-9).map((l) => new Date(l.date).getTime());
      const gaps = times.slice(1).map((t, i) => (t - times[i]) / DAY).filter((g) => g > 0.5);
      const usual = gaps.length >= 2 ? Math.max(2, median(gaps)) : 7;
      const adj = last.rir === 0 ? 1 : last.rir === 3 ? -0.5 : 0;
      const daysSince = (now - lastT) / DAY;
      return { exercise, daysSince, usualGap: usual, score: daysSince / (usual + adj), lastT };
    })
    .filter((r): r is DueLift & { lastT: number } => r !== null);

  const raw = rows.filter((r) => r.score >= 1);
  if (!raw.length) return [];
  // Anything last done on or before the most recent due lift is due too.
  const cutoff = Math.max(...raw.map((r) => r.lastT));
  return rows
    .filter((r) => r.lastT <= cutoff)
    .sort((a, b) => a.lastT - b.lastT)
    .map(({ exercise, daysSince, usualGap, score }) => ({ exercise, daysSince, usualGap, score }));
}

/** "Legs" when every due lift is a leg lift, else the oldest due lift's name. */
export function dueHeadline(due: DueLift[]): string | null {
  if (!due.length) return null;
  const cats = new Set(due.map((d) => d.exercise.category));
  if (cats.size === 1) {
    const c = [...cats][0] as LiftCategory | undefined;
    if (c) return c === 'legs' ? 'legs' : CATEGORY_LABELS[c].toLowerCase();
  }
  return due[0].exercise.name;
}
