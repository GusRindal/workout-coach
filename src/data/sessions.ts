import { ExerciseConfig, LiftLog } from './types';
import { localDateKey } from '@/ui/theme';

// Groups lift logs into sessions for the History screen. A session is every
// entry logged against one Health workout, or, for manual entries, every
// manual entry on the same local day.

export interface Session {
  key: string;
  /** Earliest entry time in the session (ISO) */
  date: string;
  workoutId?: string;
  /** Entries in the order the exercises appear in Settings */
  entries: LiftLog[];
}

export interface SessionMonth {
  /** YYYY-MM */
  key: string;
  sessions: Session[];
}

/** Every session, newest first. */
export function groupSessions(logs: LiftLog[], exercises: ExerciseConfig[]): Session[] {
  const order = new Map(exercises.map((e, i) => [e.id, i]));
  const byKey = new Map<string, Session>();
  for (const log of logs) {
    const key = log.workoutId ? `w:${log.workoutId}` : `d:${localDateKey(log.date)}`;
    const s = byKey.get(key);
    if (s) {
      s.entries.push(log);
      if (log.date < s.date) s.date = log.date;
    } else {
      byKey.set(key, { key, date: log.date, workoutId: log.workoutId, entries: [log] });
    }
  }
  const sessions = [...byKey.values()];
  for (const s of sessions) {
    // Exercises no longer in Settings go last.
    s.entries.sort(
      (a, b) => (order.get(a.exerciseId) ?? Infinity) - (order.get(b.exerciseId) ?? Infinity) || a.date.localeCompare(b.date)
    );
  }
  return sessions.sort((a, b) => b.date.localeCompare(a.date));
}

/** Splits newest-first sessions into calendar months (local time), newest first. */
export function groupByMonth(sessions: Session[]): SessionMonth[] {
  const months: SessionMonth[] = [];
  for (const s of sessions) {
    const key = localDateKey(s.date).slice(0, 7);
    const last = months[months.length - 1];
    if (last?.key === key) last.sessions.push(s);
    else months.push({ key, sessions: [s] });
  }
  return months;
}
