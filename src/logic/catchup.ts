import { localDateKey } from '@/ui/theme';

// What's missing over the past week, for the Catch up button and screen.

/** Local date keys for the last `n` days, today first. */
export function pastDayKeys(n = 7, now = Date.now()) {
  return Array.from({ length: n }, (_, i) => localDateKey(new Date(now - i * 86400000).toISOString()));
}

/** What still needs doing for a day: missing sleep and strength workouts with no lifts logged. */
export function dayTodo(
  date: string,
  recovery: { date: string; sleepHours?: number }[],
  workouts: { id: string; kind: string; start: string }[],
  loggedWorkoutIds: Set<string | undefined>
) {
  const sleepMissing = recovery.find((r) => r.date === date)?.sleepHours == null;
  const unlogged = workouts.filter((w) => w.kind === 'strength' && localDateKey(w.start) === date && !loggedWorkoutIds.has(w.id));
  return { sleepMissing, unlogged, count: (sleepMissing ? 1 : 0) + unlogged.length };
}

