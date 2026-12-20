import { LiftLog, WorkoutType } from '@/data/types';
import { HealthWorkout } from '@/health/types';
import { localDateKey } from '@/ui/theme';

// Every workout as one item: Health workouts (lifting, runs, other cardio)
// with any lifts logged against them, plus days of lifts logged by hand.
// Used by the History feed, the consistency card and the rings.

export interface FeedItem {
  /** Health workout id, or "day:YYYY-MM-DD" for lifts logged by hand */
  id: string;
  date: string;
  kind: 'strength' | 'run' | 'cardio' | 'other';
  /** "Leg day", "Outdoor Run", … */
  title: string;
  /** First workout type it matches, for lifting sessions */
  typeId?: string;
  /** Every workout type picked for the session (one session can be chest and shoulders) */
  typeIds: string[];
  workout?: HealthWorkout;
  entries: LiftLog[];
}

/** The workout type whose lifts best cover these lifts (at least half of them), if any. */
export function inferType(liftIds: string[], types: WorkoutType[]): WorkoutType | undefined {
  if (!liftIds.length) return undefined;
  let best: WorkoutType | undefined;
  let bestN = 0;
  for (const t of types) {
    const n = liftIds.filter((id) => t.liftIds.includes(id)).length;
    if (n > bestN) {
      best = t;
      bestN = n;
    }
  }
  return bestN * 2 >= liftIds.length ? best : undefined;
}

export function buildFeed(workouts: HealthWorkout[], logs: LiftLog[], types: WorkoutType[]): FeedItem[] {
  const byWorkout = new Map<string, LiftLog[]>();
  const byDay = new Map<string, LiftLog[]>();
  for (const l of logs) {
    if (l.workoutId) byWorkout.set(l.workoutId, [...(byWorkout.get(l.workoutId) ?? []), l]);
    else byDay.set(localDateKey(l.date), [...(byDay.get(localDateKey(l.date)) ?? []), l]);
  }
  const typeOf = (entries: LiftLog[]): WorkoutType[] => {
    const picked = entries.find((e) => e.typeIds?.length)?.typeIds;
    if (picked) {
      const found = picked.map((id) => types.find((t) => t.id === id)).filter((t): t is WorkoutType => !!t);
      if (found.length) return found;
    }
    const named = entries.find((e) => e.sessionName)?.sessionName;
    const byName = named ? types.find((t) => t.name === named) : undefined;
    const t = byName ?? inferType([...new Set(entries.map((e) => e.exerciseId))], types);
    return t ? [t] : [];
  };
  const label = (ts: WorkoutType[]) => (ts.length ? ts.map((t) => t.name).join(' + ') : undefined);

  const items: FeedItem[] = workouts.map((w) => {
    const entries = byWorkout.get(w.id) ?? [];
    const ts = w.kind === 'strength' ? typeOf(entries) : [];
    return {
      id: w.id,
      date: w.start,
      kind: w.kind === 'strength' ? 'strength' : w.kind === 'run' ? 'run' : w.kind === 'other' ? 'other' : 'cardio',
      title: label(ts) ?? entries.find((e) => e.sessionName)?.sessionName ?? w.activityName,
      typeId: ts[0]?.id,
      typeIds: ts.map((t) => t.id),
      workout: w,
      entries,
    };
  });
  // Lifts logged against a workout that's no longer in Health still show up.
  const known = new Set(workouts.map((w) => w.id));
  for (const [id, entries] of byWorkout) {
    if (known.has(id)) continue;
    const ts = typeOf(entries);
    items.push({ id, date: entries[0].date, kind: 'strength', title: label(ts) ?? 'Lifting', typeId: ts[0]?.id, typeIds: ts.map((t) => t.id), entries });
  }
  for (const [day, entries] of byDay) {
    const ts = typeOf(entries);
    items.push({
      id: `day:${day}`,
      date: entries.reduce((a, e) => (e.date < a ? e.date : a), entries[0].date),
      kind: 'strength',
      title: label(ts) ?? entries.find((e) => e.sessionName)?.sessionName ?? 'Lifting',
      typeId: ts[0]?.id,
      typeIds: ts.map((t) => t.id),
      entries,
    });
  }
  return items.sort((a, b) => b.date.localeCompare(a.date));
}
