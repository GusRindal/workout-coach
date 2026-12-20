import { HealthWorkout, RecoveryDay } from '@/health/types';
import { RecoveryStatus } from './progression';

// Readiness score, 0 to 100. Starts at 100 and loses points for short sleep,
// HRV below your own normal, resting heart rate above it, and a lot of recent
// training. See "Readiness score" in docs/DECISIONS.md.
//
//   R = 100 − P_sleep − P_hrv − P_rhr − P_load
//   P_sleep = 10 × (7.5 − h)            h = hours slept last night      (0 to 35)
//   P_hrv   = 150 × (1 − HRV₃ / HRV₁₄)  3-day vs 14-day average         (0 to 35)
//   P_rhr   = 2 × (RHR₃ − RHR₁₄)        beats per minute above normal   (0 to 15)
//   P_load  = 0.25 × (L − 60)           L = load minutes in last 36 h   (0 to 30)
//   L = 1.2 × run min + 1.0 × other cardio min + 0.5 × lifting min

export const READY = { good: 75, moderate: 55 };
const DAY = 86400000;

export interface Readiness {
  score: number;
  status: RecoveryStatus;
  /** Hours slept on the most recent night with data */
  sleepHours?: number;
  /** Rolling 3-day HRV average and the 14 days before it */
  hrv?: number;
  hrvBase?: number;
  rhr?: number;
  rhrBase?: number;
  /** Average sleep over the 14 nights before last night */
  sleepBase?: number;
  loadMin: number;
  /** Usual 36-hour load: the same window averaged over the past 14 days */
  loadBase?: number;
  penalties: { sleep: number; hrv: number; rhr: number; load: number };
  /** The biggest reasons, in plain words, biggest first */
  reasons: string[];
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : undefined);

function rolling(days: RecoveryDay[], pick: (d: RecoveryDay) => number | undefined) {
  const withData = days.filter((d) => pick(d) != null);
  const recent = withData.slice(-3).map((d) => pick(d)!);
  const base = withData.slice(-17, -3).map((d) => pick(d)!);
  return { recent: avg(recent), base: base.length >= 3 ? avg(base) : undefined };
}

/** Training load in the 36 hours before `at`, in weighted minutes. */
export function loadMinutes(workouts: HealthWorkout[], at: number): number {
  let total = 0;
  for (const w of workouts) {
    const end = new Date(w.end).getTime();
    if (end > at || end < at - 1.5 * DAY) continue;
    const k = w.kind === 'run' ? 1.2 : w.kind === 'strength' ? 0.5 : w.kind === 'other' ? 0.6 : 1;
    total += k * w.durationMin;
  }
  return Math.round(total);
}

/**
 * Readiness as of `at` (ms). Uses the latest night with sleep data from the
 * last two days, so just after midnight it still shows last night instead of
 * a blank "today".
 */
export function readiness(allDays: RecoveryDay[], workouts: HealthWorkout[], at = Date.now()): Readiness {
  const cutoff = new Date(at);
  const key = `${cutoff.getFullYear()}-${String(cutoff.getMonth() + 1).padStart(2, '0')}-${String(cutoff.getDate()).padStart(2, '0')}`;
  const days = allDays.filter((d) => d.date <= key);
  const lastTwo = days.slice(-2);
  const sleepDay = [...lastTwo].reverse().find((d) => d.sleepHours != null);
  const sleepHours = sleepDay?.sleepHours;
  const h = rolling(days, (d) => d.hrvMs);
  const r = rolling(days, (d) => d.restingHr);
  const loadMin = loadMinutes(workouts, at);
  const pastSleep = days
    .filter((d) => d !== sleepDay && d.sleepHours != null)
    .slice(-14)
    .map((d) => d.sleepHours!);
  const sleepBase = pastSleep.length >= 3 ? Math.round((pastSleep.reduce((a, b) => a + b, 0) / pastSleep.length) * 10) / 10 : undefined;
  const pastLoad = Array.from({ length: 14 }, (_, i) => loadMinutes(workouts, at - (i + 1) * DAY));
  const loadBase = workouts.length ? Math.round(pastLoad.reduce((a, b) => a + b, 0) / pastLoad.length) : undefined;

  const penalties = {
    sleep: sleepHours != null ? Math.round(clamp(10 * (7.5 - sleepHours), 0, 35)) : 0,
    hrv: h.recent != null && h.base ? Math.round(clamp(150 * (1 - h.recent / h.base), 0, 35)) : 0,
    rhr: r.recent != null && r.base != null ? Math.round(clamp(2 * (r.recent - r.base), 0, 15)) : 0,
    load: Math.round(clamp(0.25 * (loadMin - 60), 0, 30)),
  };
  const score = Math.round(100 - penalties.sleep - penalties.hrv - penalties.rhr - penalties.load);
  const known = sleepHours != null || h.recent != null || loadMin > 0;
  const status: RecoveryStatus = !known ? 'unknown' : score >= READY.good ? 'good' : score >= READY.moderate ? 'moderate' : 'low';

  const reasons: [number, string][] = [];
  if (penalties.sleep > 0) reasons.push([penalties.sleep, `${sleepHours} h of sleep`]);
  if (penalties.hrv > 0) reasons.push([penalties.hrv, `HRV ${Math.round(h.recent!)} ms vs your usual ${Math.round(h.base!)}`]);
  if (penalties.rhr > 0) reasons.push([penalties.rhr, `resting HR ${Math.round(r.recent!)} vs your usual ${Math.round(r.base!)}`]);
  if (penalties.load > 0) reasons.push([penalties.load, `${loadMin} load minutes of training in the last 36 h`]);

  return {
    score: clamp(score, 0, 100),
    status,
    sleepHours,
    hrv: h.recent != null ? Math.round(h.recent) : undefined,
    hrvBase: h.base != null ? Math.round(h.base) : undefined,
    rhr: r.recent != null ? Math.round(r.recent) : undefined,
    rhrBase: r.base != null ? Math.round(r.base) : undefined,
    sleepBase,
    loadMin,
    loadBase,
    penalties,
    reasons: reasons.sort((a, b) => b[0] - a[0]).map(([, t]) => t),
  };
}
