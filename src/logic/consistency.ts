import { localDateKey } from '@/ui/theme';
import { FeedItem } from './feed';
import { sessionLoad } from './load';

// "This week" at a glance: for each kind of workout you've done in the last
// 8 weeks, which of the last 7 days you did it, and how that compares with
// your usual number per week this year.

export interface ConsistencyRow {
  key: string;
  label: string;
  /** Last 7 days, oldest first; true where you did it */
  days: boolean[];
  week: number;
  usual: number;
}

const DAY = 86400000;

export function consistency(feed: FeedItem[], now = Date.now()): ConsistencyRow[] {
  const dayKeys = Array.from({ length: 7 }, (_, i) => localDateKey(new Date(now - (6 - i) * DAY).toISOString()));
  const groups = new Map<string, { label: string; items: FeedItem[] }>();
  for (const it of feed) {
    // A session tagged with two workout types counts toward both.
    const keys: [string, string][] =
      it.kind === 'run'
        ? [['run', 'Running']]
        : it.kind === 'strength'
          ? it.typeIds.length
            ? it.typeIds.map((id, i) => [`t:${id}`, it.title.split(' + ')[i] ?? it.title])
            : [['t:lifting', 'Lifting']]
          : [];
    for (const [key, label] of keys) {
      const g = groups.get(key) ?? { label, items: [] };
      g.items.push(it);
      groups.set(key, g);
    }
  }
  const recentCut = now - 56 * DAY;
  return [...groups.entries()]
    .filter(([, g]) => g.items.some((i) => new Date(i.date).getTime() > recentCut))
    .map(([key, g]) => {
      const done = new Set(g.items.map((i) => localDateKey(i.date)));
      const load = sessionLoad(g.items.map((i) => new Date(i.date).getTime()), now);
      return { key, label: g.label, days: dayKeys.map((d) => done.has(d)), week: load.week, usual: load.avg };
    })
    .sort((a, b) => (a.key === 'run' ? 1 : 0) - (b.key === 'run' ? 1 : 0) || b.usual - a.usual);
}

/** Single-letter weekday labels for the last 7 days, oldest first ("F S S M T W T"). */
export function weekdayLetters(now = Date.now()) {
  return Array.from({ length: 7 }, (_, i) => 'SMTWTFS'[new Date(now - (6 - i) * DAY).getDay()]);
}
