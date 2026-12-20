import { WorkoutType } from '@/data/types';
import { localDateKey } from '@/ui/theme';
import { FeedItem } from './feed';

// The month calendar on Today: one dot per workout per day, colored by
// workout type, so a day with a run and a leg day shows two dots.

export interface CalDot {
  /** "t:legs", "run", "cardio", "lifting" */
  key: string;
  itemId: string;
}

/** Dots for every day that has a workout, keyed by local date. */
export function dotsByDay(feed: FeedItem[]): Map<string, CalDot[]> {
  const out = new Map<string, CalDot[]>();
  for (const it of [...feed].sort((a, b) => a.date.localeCompare(b.date))) {
    const keys =
      it.kind === 'run'
        ? ['run']
        : it.kind === 'strength'
          ? it.typeIds.length
            ? it.typeIds.map((id) => `t:${id}`)
            : ['lifting']
          : ['cardio'];
    const day = localDateKey(it.date);
    out.set(day, [...(out.get(day) ?? []), ...keys.map((key) => ({ key, itemId: it.id }))]);
  }
  return out;
}

/** Weeks (Monday first) of the given month as local date keys; null pads the edges. */
export function monthGrid(year: number, month: number): (string | null)[][] {
  const first = new Date(year, month, 1);
  const days = new Date(year, month + 1, 0).getDate();
  const lead = (first.getDay() + 6) % 7;
  const cells: (string | null)[] = Array(lead).fill(null);
  for (let d = 1; d <= days; d++) cells.push(localDateKey(new Date(year, month, d, 12).toISOString()));
  while (cells.length % 7) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));
}

/** How many of each kind of dot fall in the month, most first. */
export function monthCounts(dots: Map<string, CalDot[]>, year: number, month: number) {
  const prefix = `${year}-${String(month + 1).padStart(2, '0')}-`;
  const counts = new Map<string, number>();
  let sessions = 0;
  for (const [day, ds] of dots) {
    if (!day.startsWith(prefix)) continue;
    sessions += new Set(ds.map((d) => d.itemId)).size;
    for (const d of ds) counts.set(d.key, (counts.get(d.key) ?? 0) + 1);
  }
  return { sessions, counts: [...counts.entries()].sort((a, b) => b[1] - a[1]) };
}

// Colors for workout types, in the order they're listed in Settings. Blue is
// kept for running and grey for other cardio.
const TYPE_COLORS = ['#D4F53C', '#F472B6', '#A78BFA', '#FB923C', '#2DD4BF', '#FACC15', '#F87171', '#86EFAC'];

export function dotColor(key: string, types: WorkoutType[], c: { info: string; muted: string; text: string }) {
  if (key === 'run') return c.info;
  if (key === 'cardio') return c.muted;
  if (key === 'lifting') return c.text;
  const i = types.findIndex((t) => `t:${t.id}` === key);
  return TYPE_COLORS[(i < 0 ? 0 : i) % TYPE_COLORS.length];
}

export function dotLabel(key: string, types: WorkoutType[]) {
  if (key === 'run') return 'Running';
  if (key === 'cardio') return 'Other cardio';
  if (key === 'lifting') return 'Lifting';
  return types.find((t) => `t:${t.id}` === key)?.name ?? 'Lifting';
}
