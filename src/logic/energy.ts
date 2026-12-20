import { CALORIE_RANGE } from '@/data/types';
import { ActivityDay } from '@/health/types';

// Calorie balance from Apple Health: calories eaten (from a food tracking app)
// minus calories burned (resting + active, from the watch). See
// "Calorie slider from Apple Health" in docs/DECISIONS.md.

/** Complete days looked at (yesterday and back), and how many must have food logged. */
export const ENERGY_WINDOW_DAYS = 7;
export const ENERGY_MIN_DAYS = 4;

export interface CalorieEstimate {
  /** Average calories a day above (+) or below (−) what was burned, rounded to the slider step */
  kcal: number;
  /** Days that had both food and burn data */
  days: number;
  avgEaten: number;
  avgBurned: number;
}

/**
 * Average of (eaten − burned) over the last complete days that have both.
 * Today is skipped because it isn't over. Null with fewer than ENERGY_MIN_DAYS
 * usable days, so a couple of logged meals never move the slider.
 */
export function estimateCalorieBalance(activity: ActivityDay[], todayKey: string): CalorieEstimate | null {
  const usable = activity
    .filter((d) => d.date < todayKey)
    .slice(-ENERGY_WINDOW_DAYS)
    .filter((d) => d.eatenKcal != null && d.eatenKcal > 0 && d.basalKcal != null && d.basalKcal > 0)
    .map((d) => ({ eaten: d.eatenKcal!, burned: d.basalKcal! + (d.activeKcal ?? 0) }));
  if (usable.length < ENERGY_MIN_DAYS) return null;
  const avgEaten = usable.reduce((a, d) => a + d.eaten, 0) / usable.length;
  const avgBurned = usable.reduce((a, d) => a + d.burned, 0) / usable.length;
  const raw = avgEaten - avgBurned;
  const step = CALORIE_RANGE.step;
  const kcal = Math.max(CALORIE_RANGE.min, Math.min(CALORIE_RANGE.max, Math.round(raw / step) * step));
  return { kcal, days: usable.length, avgEaten: Math.round(avgEaten), avgBurned: Math.round(avgBurned) };
}

export interface WeekActivity {
  avgSteps?: number;
  /** Exercise ring minutes since Monday */
  exerciseMinThisWeek: number;
  today?: ActivityDay;
}

/** Today's numbers plus the 7-day step average and exercise minutes since `weekStartKey`. */
export function weekActivity(activity: ActivityDay[], todayKey: string, weekStartKey: string): WeekActivity {
  const past = activity.filter((d) => d.date < todayKey).slice(-7);
  const steps = past.map((d) => d.steps).filter((v): v is number => v != null);
  return {
    avgSteps: steps.length ? Math.round(steps.reduce((a, b) => a + b, 0) / steps.length) : undefined,
    exerciseMinThisWeek: activity
      .filter((d) => d.date >= weekStartKey && d.date <= todayKey)
      .reduce((a, d) => a + (d.exerciseMin ?? 0), 0),
    today: activity.find((d) => d.date === todayKey),
  };
}
