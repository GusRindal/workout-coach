import { HealthWorkout, isCardio } from '@/health/types';
import { LiftLog } from '@/data/types';
import { estimatedOneRepMax } from './progression';

// Personal records, weekly recap and plate math. All pure functions.

export type PrKind = 'e1rm' | 'weight' | 'reps';

export const PR_LABELS: Record<PrKind, string> = {
  e1rm: 'Best estimated 1RM',
  weight: 'Heaviest top set',
  reps: 'Most reps at this weight',
};

/**
 * Which records a new top set breaks, given the earlier logs for the same lift.
 * The first ever log of a lift isn't a record. Plain Epley (no effort
 * adjustment) is used so records match what the user sees on the bar.
 */
export function detectPRs(log: LiftLog, previous: LiftLog[], offset = 0): PrKind[] {
  const prev = previous.filter((l) => l.exerciseId === log.exerciseId && l.id !== log.id && l.date <= log.date);
  if (!prev.length) return [];
  const kinds: PrKind[] = [];
  const e1 = estimatedOneRepMax(log.topSet, offset);
  if (e1 > Math.max(...prev.map((l) => estimatedOneRepMax(l.topSet, offset))) + 1e-9) kinds.push('e1rm');
  if (log.topSet.weight > Math.max(...prev.map((l) => l.topSet.weight))) kinds.push('weight');
  const atOrAbove = prev.filter((l) => l.topSet.weight >= log.topSet.weight);
  if (atOrAbove.length && log.topSet.reps > Math.max(...atOrAbove.map((l) => l.topSet.reps))) kinds.push('reps');
  return kinds;
}

/** Number of logs that set at least one record since `sinceISO`. */
export function countPRsSince(logs: LiftLog[], sinceISO: string, offsetOf: (exerciseId: string) => number = () => 0): number {
  const sorted = [...logs].sort((a, b) => a.date.localeCompare(b.date));
  let count = 0;
  sorted.forEach((l, i) => {
    if (l.date >= sinceISO && detectPRs(l, sorted.slice(0, i), offsetOf(l.exerciseId)).length) count++;
  });
  return count;
}

/** Monday 00:00 local time of the week containing `d`. */
export function startOfWeek(d: Date): Date {
  const s = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const offset = (s.getDay() + 6) % 7; // Monday = 0
  s.setDate(s.getDate() - offset);
  return s;
}

export interface Recap {
  sessionsThisWeek: number;
  prsThisWeek: number;
  prsThisMonth: number;
  /** Consecutive weeks with at least one session, counting this week only if it has one */
  weekStreak: number;
}

function sessionKey(l: LiftLog) {
  return l.workoutId ?? new Date(l.date).toDateString();
}

/**
 * A session is a strength workout or a run from Apple Health (logged in the
 * app or not), or a day of manual lift entries, so the recap works even
 * before anything is logged here.
 */
export function sessionStarts(logs: LiftLog[], workouts: HealthWorkout[]): Map<string, Date> {
  const out = new Map<string, Date>();
  for (const w of workouts) if (w.kind === 'strength' || w.kind === 'run') out.set(w.id, new Date(w.start));
  for (const l of logs) {
    const key = sessionKey(l);
    if (!out.has(key)) out.set(key, new Date(l.date));
  }
  return out;
}

export function weeklyRecap(
  logs: LiftLog[],
  now = new Date(),
  workouts: HealthWorkout[] = [],
  offsetOf?: (exerciseId: string) => number
): Recap {
  const weekStart = startOfWeek(now);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const starts = [...sessionStarts(logs, workouts).values()];
  const sessionsThisWeek = starts.filter((d) => d >= weekStart && d <= now).length;

  // Week streak, counted back from this week (or last week if this week is empty so far).
  const weeksWithLifts = new Set(starts.map((d) => startOfWeek(d).getTime()));
  const cursor = new Date(weekStart);
  if (!weeksWithLifts.has(cursor.getTime())) cursor.setDate(cursor.getDate() - 7);
  let weekStreak = 0;
  while (weeksWithLifts.has(cursor.getTime())) {
    weekStreak++;
    cursor.setDate(cursor.getDate() - 7);
  }

  return {
    sessionsThisWeek,
    prsThisWeek: countPRsSince(logs, weekStart.toISOString(), offsetOf),
    prsThisMonth: countPRsSince(logs, monthStart.toISOString(), offsetOf),
    weekStreak,
  };
}

export interface CardioWeek {
  minutes: number;
  sessions: number;
  goal: number;
  /** Weeks in a row that hit the goal, counting this week only once it's hit */
  streak: number;
}

/** Minutes of cardio workouts this week (Monday to now) against a weekly goal. */
export function cardioWeek(workouts: HealthWorkout[], goal: number, now = new Date()): CardioWeek {
  const byWeek = new Map<number, number>();
  const weekStart = startOfWeek(now).getTime();
  let sessions = 0;
  for (const w of workouts) {
    if (!isCardio(w.kind)) continue;
    const start = new Date(w.start);
    if (start > now) continue;
    const wk = startOfWeek(start).getTime();
    byWeek.set(wk, (byWeek.get(wk) ?? 0) + w.durationMin);
    if (wk === weekStart) sessions++;
  }
  const minutes = byWeek.get(weekStart) ?? 0;
  const cursor = new Date(weekStart);
  if (minutes < goal) cursor.setDate(cursor.getDate() - 7);
  let streak = 0;
  while ((byWeek.get(cursor.getTime()) ?? 0) >= goal && goal > 0) {
    streak++;
    cursor.setDate(cursor.getDate() - 7);
  }
  return { minutes, sessions, goal, streak };
}

/** Standard plates in lb, heaviest first. */
export const PLATES = [45, 35, 25, 10, 5, 2.5];
export const BAR_WEIGHT = 45;

/**
 * Plates to load on each side for a barbell lift, heaviest first. Null when the
 * weight is below the bar or can't be made exactly with standard plates.
 */
export function platesPerSide(total: number, bar = BAR_WEIGHT, plates = PLATES): number[] | null {
  if (total < bar) return null;
  let side = (total - bar) / 2;
  const out: number[] = [];
  for (const p of plates) {
    while (side >= p - 1e-9) {
      out.push(p);
      side -= p;
    }
  }
  return Math.abs(side) < 1e-9 ? out : null;
}
