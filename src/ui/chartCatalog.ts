import { ExerciseConfig, LiftLog, loadOffset, Profile } from '@/data/types';
import { ActivityDay, HealthWorkout, isCardio, RecoveryDay } from '@/health/types';
import { estimatedOneRepMax, historyFor } from '@/logic/progression';
import { weeklyLoad } from '@/logic/load';
import { readiness } from '@/logic/readiness';
import { detectPRs, startOfWeek } from '@/logic/records';
import type { ChartPoint } from './components';

// Every chart the app can draw, built from the same data the screens use.
// The Charts tab lists them all; Progress shows the pinned one on top.

export type ChartCategory = 'Lifts' | 'Training' | 'Running' | 'Cardio' | 'Recovery' | 'Body';

export interface ChartDef {
  id: string;
  title: string;
  category: ChartCategory;
  /** One short line under the title */
  subtitle: string;
  kind: 'line' | 'bar';
  line?: { points: ChartPoint[]; from: number; to: number };
  bars?: { label: string; v: number }[];
  goal?: number;
  /** How many data points it has, used to pick the default pinned chart */
  count: number;
  /** How axis numbers read: plain, or minutes:seconds for pace */
  format?: 'pace' | 'decimal';
}

/** 8.75 → "8:45" */
export function formatPace(min: number) {
  const m = Math.floor(min);
  const s = Math.round((min - m) * 60);
  return s === 60 ? `${m + 1}:00` : `${m}:${String(s).padStart(2, '0')}`;
}

export interface ChartInput {
  logs: LiftLog[];
  exercises: ExerciseConfig[];
  profile: Profile;
  workouts: HealthWorkout[];
  recovery: RecoveryDay[];
  activity: ActivityDay[];
  /** Range for lift charts, in days (Infinity for all time) */
  rangeDays: number;
  now: number;
}

const DAY = 86400000;
const WEEK = 7 * DAY;
const md = (t: number) => {
  const d = new Date(t);
  return `${d.getMonth() + 1}/${d.getDate()}`;
};
const noon = (key: string) => new Date(`${key}T12:00:00`).getTime();

/** Last `n` weeks (Monday starts), oldest first, with a value for each. */
function weekly(n: number, now: number, valueOf: (start: number, end: number) => number) {
  const thisWeek = startOfWeek(new Date(now)).getTime();
  return Array.from({ length: n }, (_, i) => {
    const start = thisWeek - (n - 1 - i) * WEEK;
    return { label: md(start), v: valueOf(start, start + WEEK) };
  });
}

function daily(days: { date: string }[], pick: (d: never) => number | undefined) {
  const pts = days
    .map((d) => ({ t: noon(d.date), v: pick(d as never) }))
    .filter((p): p is ChartPoint => p.v != null);
  return pts;
}

export function buildCharts(input: ChartInput): ChartDef[] {
  const { logs, exercises, profile, workouts, recovery, activity, rangeDays, now } = input;
  const charts: ChartDef[] = [];

  // One e1RM chart per tracked lift.
  for (const ex of exercises) {
    const history = historyFor(logs, ex.id);
    const offset = loadOffset(ex, profile);
    const first = history.length ? new Date(history[0].date).getTime() : now;
    const from = rangeDays === Infinity ? first : now - rangeDays * DAY;
    const pts = history
      .filter((l) => new Date(l.date).getTime() >= from)
      .map((l) => ({ t: new Date(l.date).getTime(), v: estimatedOneRepMax(l.topSet, offset) }));
    charts.push({
      id: `lift:${ex.id}`,
      title: ex.name,
      category: 'Lifts',
      subtitle: 'Estimated 1RM per session (lb)',
      kind: 'line',
      line: { points: pts, from: Math.min(from, pts[0]?.t ?? from), to: now },
      count: history.length,
    });
  }

  const offsetOf = (id: string) => loadOffset(exercises.find((e) => e.id === id), profile);
  const sets = weekly(26, now, (s, e) =>
    logs
      .filter((l) => {
        const t = new Date(l.date).getTime();
        return t >= s && t < e;
      })
      .reduce((a, l) => a + 1 + l.extraSets.length, 0)
  );
  charts.push({
    id: 'volume',
    title: 'Weekly sets',
    category: 'Training',
    subtitle: 'Sets logged per week, dashed = your usual',
    kind: 'bar',
    bars: sets,
    goal: weeklyLoad(logs.map((l) => ({ t: new Date(l.date).getTime(), v: 1 + l.extraSets.length })), now).avg || undefined,
    count: sets.filter((b) => b.v > 0).length,
  });

  const sessionsSeen = new Map<string, number>();
  for (const w of workouts) if (w.kind === 'strength' || w.kind === 'run') sessionsSeen.set(w.id, new Date(w.start).getTime());
  for (const l of logs) {
    const k = l.workoutId ?? new Date(l.date).toDateString();
    if (!sessionsSeen.has(k)) sessionsSeen.set(k, new Date(l.date).getTime());
  }
  const sessionTimes = [...sessionsSeen.values()];
  const sessions = weekly(26, now, (s, e) => sessionTimes.filter((t) => t >= s && t < e).length);
  charts.push({
    id: 'sessions',
    title: 'Sessions',
    category: 'Training',
    subtitle: 'Lifting sessions and runs per week',
    kind: 'bar',
    bars: sessions,
    count: sessions.filter((b) => b.v > 0).length,
  });

  const sorted = [...logs].sort((a, b) => a.date.localeCompare(b.date));
  const prTimes = sorted
    .filter((l, i) => detectPRs(l, sorted.slice(0, i), offsetOf(l.exerciseId)).length > 0)
    .map((l) => new Date(l.date));
  const month = new Date(now);
  const prs = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(month.getFullYear(), month.getMonth() - (5 - i), 1);
    return {
      label: d.toLocaleDateString(undefined, { month: 'short' }),
      v: prTimes.filter((t) => t.getFullYear() === d.getFullYear() && t.getMonth() === d.getMonth()).length,
    };
  });
  charts.push({
    id: 'prs',
    title: 'Records',
    category: 'Training',
    subtitle: 'Personal records per month',
    kind: 'bar',
    bars: prs,
    count: prs.filter((b) => b.v > 0).length,
  });

  const cardio = weekly(26, now, (s, e) =>
    workouts
      .filter((w) => isCardio(w.kind))
      .filter((w) => {
        const t = new Date(w.start).getTime();
        return t >= s && t < e;
      })
      .reduce((a, w) => a + w.durationMin, 0)
  );
  charts.push({
    id: 'cardio',
    title: 'Cardio minutes',
    category: 'Cardio',
    subtitle: 'All cardio per week, dashed line = your weekly average this year',
    kind: 'bar',
    bars: cardio,
    goal: weeklyLoad(
      workouts.filter((w) => isCardio(w.kind)).map((w) => ({ t: new Date(w.start).getTime(), v: w.durationMin })),
      now
    ).avg,
    count: cardio.filter((b) => b.v > 0).length,
  });

  // Running: miles per week, pace per run, longest run per week.
  // Runs under half a mile, or with a pace outside 4–20 min/mi, are GPS or tagging glitches.
  const runs = workouts
    .filter((w) => w.kind === 'run' && (w.distanceMi ?? 0) >= 0.5)
    .filter((w) => {
      const p = w.durationMin / (w.distanceMi ?? 1);
      return p >= 4 && p <= 20;
    })
    .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());
  const inWeek = (s: number, e: number) =>
    runs.filter((w) => {
      const t = new Date(w.start).getTime();
      return t >= s && t < e;
    });
  const miles = weekly(52, now, (s, e) => Math.round(inWeek(s, e).reduce((a, w) => a + (w.distanceMi ?? 0), 0) * 10) / 10);
  charts.push({
    id: 'run-miles',
    title: 'Running miles',
    category: 'Running',
    subtitle: 'Miles per week, dashed line = your weekly average this year',
    kind: 'bar',
    bars: miles,
    goal: weeklyLoad(runs.map((w) => ({ t: new Date(w.start).getTime(), v: w.distanceMi ?? 0 })), now).avg || undefined,
    count: miles.filter((b) => b.v > 0).length,
    format: 'decimal',
  });
  const paceFrom = rangeDays === Infinity ? (runs[0] ? new Date(runs[0].start).getTime() : now - 30 * DAY) : now - rangeDays * DAY;
  const pace = runs
    .map((w) => ({ t: new Date(w.start).getTime(), v: w.durationMin / (w.distanceMi ?? 1) }))
    .filter((p) => p.t >= paceFrom);
  charts.push({
    id: 'run-pace',
    title: 'Run pace',
    category: 'Running',
    subtitle: 'Minutes per mile, each run (lower = faster)',
    kind: 'line',
    line: { points: pace, from: paceFrom, to: now },
    count: pace.length,
    format: 'pace',
  });
  const longest = weekly(52, now, (s, e) => Math.round(Math.max(0, ...inWeek(s, e).map((w) => w.distanceMi ?? 0)) * 10) / 10);
  charts.push({
    id: 'run-long',
    title: 'Longest run',
    category: 'Running',
    subtitle: 'Longest single run each week (mi)',
    kind: 'bar',
    bars: longest,
    count: longest.filter((b) => b.v > 0).length,
    format: 'decimal',
  });

  const lastTwoWeeks = activity.slice(-14);
  const steps = lastTwoWeeks.map((d) => ({ label: String(Number(d.date.slice(8))), v: d.steps ?? 0 }));
  charts.push({
    id: 'steps',
    title: 'Steps',
    category: 'Cardio',
    subtitle: 'Per day, last 14 days',
    kind: 'bar',
    bars: steps,
    count: steps.filter((b) => b.v > 0).length,
    goal: undefined,
  });
  const exMin = lastTwoWeeks.map((d) => ({ label: String(Number(d.date.slice(8))), v: d.exerciseMin ?? 0 }));
  charts.push({
    id: 'exercise',
    title: 'Exercise minutes',
    category: 'Cardio',
    subtitle: 'Apple Watch Exercise ring, per day',
    kind: 'bar',
    bars: exMin,
    count: exMin.filter((b) => b.v > 0).length,
  });

  const activeWeeks = weekly(26, now, (s, e) =>
    activity
      .filter((d) => {
        const t = new Date(`${d.date}T12:00:00`).getTime();
        return t >= s && t < e;
      })
      .reduce((a, d) => a + (d.activeKcal ?? 0), 0)
  );
  charts.push({
    id: 'active',
    title: 'Active calories',
    category: 'Cardio',
    subtitle: 'Burned by moving, per week',
    kind: 'bar',
    bars: activeWeeks,
    count: activeWeeks.filter((b) => b.v > 0).length,
  });

  const span = (pts: ChartPoint[]) => ({ points: pts, from: pts[0]?.t ?? now - 14 * DAY, to: Math.max(now, pts[pts.length - 1]?.t ?? now) });

  // Readiness for each recent day, judged at 9 am that day.
  const ready = recovery.slice(-14).map((d) => {
    const at = new Date(`${d.date}T09:00:00`).getTime();
    return { t: noon(d.date), v: readiness(recovery, workouts, at).score };
  });
  const readyPts = ready.filter((p, i) => recovery.slice(-14)[i].sleepHours != null || recovery.slice(-14)[i].hrvMs != null);
  charts.push({ id: 'readiness', title: 'Readiness', category: 'Recovery', subtitle: 'Score out of 100, each morning', kind: 'line', line: span(readyPts), count: readyPts.length });

  const sleep = daily(recovery, (d: RecoveryDay) => d.sleepHours);
  charts.push({ id: 'sleep', title: 'Sleep', category: 'Recovery', subtitle: 'Hours asleep per night', kind: 'line', line: span(sleep), count: sleep.length });
  const hrv = daily(recovery, (d: RecoveryDay) => d.hrvMs);
  charts.push({ id: 'hrv', title: 'HRV', category: 'Recovery', subtitle: 'Daily average (ms), higher = more recovered', kind: 'line', line: span(hrv), count: hrv.length });
  const rhr = daily(recovery, (d: RecoveryDay) => d.restingHr);
  charts.push({ id: 'rhr', title: 'Resting heart rate', category: 'Recovery', subtitle: 'Beats per minute, lower = fitter', kind: 'line', line: span(rhr), count: rhr.length });

  const balance = daily(
    activity.filter((d) => d.eatenKcal != null && d.basalKcal != null),
    (d: ActivityDay) => d.eatenKcal! - d.basalKcal! - (d.activeKcal ?? 0)
  );
  charts.push({ id: 'calories', title: 'Calorie balance', category: 'Body', subtitle: 'Eaten − burned per day (kcal)', kind: 'line', line: span(balance), count: balance.length });

  return charts;
}

/** The pinned chart, or the lift chart with the most sessions. */
export function pinnedChart(charts: ChartDef[], pinnedId: string | undefined): ChartDef | undefined {
  const pinned = pinnedId ? charts.find((c) => c.id === pinnedId) : undefined;
  if (pinned) return pinned;
  return charts.filter((c) => c.category === 'Lifts').sort((a, b) => b.count - a.count)[0];
}
