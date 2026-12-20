import {
  CategoryValueSleepAnalysis,
  isHealthDataAvailable,
  queryCategorySamples,
  queryQuantitySamples,
  queryStatisticsCollectionForQuantity,
  queryWorkoutSamples,
  requestAuthorization,
  WorkoutActivityType,
} from '@kingstinct/react-native-healthkit';
import { ActivityDay, HealthSource, HealthWorkout, RecoveryDay, WorkoutDetail, WorkoutKind } from './types';

// Real Apple Health data on iPhone. Only this file (and workoutWatcher.ios.ts)
// may import the HealthKit library. Metro picks *.ios.ts on iPhone, so the web
// build never loads it.

export const READ_TYPES = [
  'HKWorkoutTypeIdentifier',
  'HKCategoryTypeIdentifierSleepAnalysis',
  'HKQuantityTypeIdentifierHeartRateVariabilitySDNN',
  'HKQuantityTypeIdentifierRestingHeartRate',
  'HKQuantityTypeIdentifierBodyMass',
  'HKQuantityTypeIdentifierStepCount',
  'HKQuantityTypeIdentifierAppleExerciseTime',
  'HKQuantityTypeIdentifierActiveEnergyBurned',
  'HKQuantityTypeIdentifierBasalEnergyBurned',
  'HKQuantityTypeIdentifierDietaryEnergyConsumed',
  'HKQuantityTypeIdentifierVO2Max',
  'HKQuantityTypeIdentifierHeartRate',
  'HKWorkoutRouteTypeIdentifier',
] as const;

const STRENGTH = new Set<WorkoutActivityType>([
  WorkoutActivityType.traditionalStrengthTraining,
  WorkoutActivityType.functionalStrengthTraining,
  WorkoutActivityType.coreTraining,
  WorkoutActivityType.crossTraining,
  WorkoutActivityType.highIntensityIntervalTraining,
]);

const NAMES: Partial<Record<WorkoutActivityType, string>> = {
  [WorkoutActivityType.traditionalStrengthTraining]: 'Traditional Strength Training',
  [WorkoutActivityType.functionalStrengthTraining]: 'Functional Strength Training',
  [WorkoutActivityType.coreTraining]: 'Core Training',
  [WorkoutActivityType.crossTraining]: 'Cross Training',
  [WorkoutActivityType.highIntensityIntervalTraining]: 'HIIT',
  [WorkoutActivityType.running]: 'Run',
  [WorkoutActivityType.walking]: 'Walk',
  [WorkoutActivityType.cycling]: 'Ride',
  [WorkoutActivityType.swimming]: 'Swim',
  [WorkoutActivityType.rowing]: 'Rowing',
  [WorkoutActivityType.elliptical]: 'Elliptical',
  [WorkoutActivityType.stairClimbing]: 'Stair Climbing',
  [WorkoutActivityType.hiking]: 'Hike',
  [WorkoutActivityType.mixedCardio]: 'Mixed Cardio',
  [WorkoutActivityType.jumpRope]: 'Jump Rope',
};

/** Workout types that count toward the weekly cardio goal (besides running and cycling). */
const CARDIO = new Set<WorkoutActivityType>([
  WorkoutActivityType.walking,
  WorkoutActivityType.swimming,
  WorkoutActivityType.rowing,
  WorkoutActivityType.elliptical,
  WorkoutActivityType.stairClimbing,
  WorkoutActivityType.stairs,
  WorkoutActivityType.hiking,
  WorkoutActivityType.mixedCardio,
  WorkoutActivityType.jumpRope,
  WorkoutActivityType.handCycling,
  WorkoutActivityType.crossCountrySkiing,
  WorkoutActivityType.paddleSports,
]);

function kindOf(t: WorkoutActivityType): WorkoutKind {
  if (STRENGTH.has(t)) return 'strength';
  if (t === WorkoutActivityType.running) return 'run';
  if (t === WorkoutActivityType.cycling) return 'cycle';
  if (CARDIO.has(t)) return 'cardio';
  return 'other';
}

function dayKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Total length of the union of intervals, in ms (watch and phone often both log sleep). */
function unionMs(intervals: [number, number][]) {
  const sorted = [...intervals].sort((a, b) => a[0] - b[0]);
  let total = 0;
  let cur: [number, number] | null = null;
  for (const [s, e] of sorted) {
    if (!cur || s > cur[1]) {
      if (cur) total += cur[1] - cur[0];
      cur = [s, e];
    } else cur[1] = Math.max(cur[1], e);
  }
  if (cur) total += cur[1] - cur[0];
  return total;
}

const ASLEEP = new Set<number>([
  CategoryValueSleepAnalysis.asleepUnspecified,
  CategoryValueSleepAnalysis.asleepCore,
  CategoryValueSleepAnalysis.asleepDeep,
  CategoryValueSleepAnalysis.asleepREM,
]);

function toMiles(q: number, unit: string) {
  if (unit === 'mi') return q;
  if (unit === 'km') return q / 1.609344;
  if (unit === 'yd') return q / 1760;
  if (unit === 'ft') return q / 5280;
  return q / 1609.344; // meters
}

/** Workouts from the last query, by id, so details can be loaded later. */
const proxies = new Map<string, Awaited<ReturnType<typeof queryWorkoutSamples>>[number]>();
const details = new Map<string, WorkoutDetail>();

export async function queryRecentWorkouts(since: Date): Promise<HealthWorkout[]> {
  const samples = await queryWorkoutSamples({
    limit: 0,
    ascending: false,
    filter: { date: { startDate: since } },
  });
  samples.forEach((w) => proxies.set(w.uuid, w));
  return samples.map((w) => {
    const start = new Date(w.startDate);
    const end = new Date(w.endDate);
    const energy = w.totalEnergyBurned;
    const dist = w.totalDistance;
    return {
      id: w.uuid,
      kind: kindOf(w.workoutActivityType),
      activityName: NAMES[w.workoutActivityType] ?? 'Workout',
      start: start.toISOString(),
      end: end.toISOString(),
      durationMin: Math.round((end.getTime() - start.getTime()) / 60000),
      activeEnergyKcal: energy ? Math.round(energy.unit === 'kJ' ? energy.quantity / 4.184 : energy.quantity) : undefined,
      distanceMi: dist && dist.quantity > 0 ? Math.round(toMiles(dist.quantity, dist.unit) * 100) / 100 : undefined,
      source: w.sourceRevision?.source?.name ?? 'Apple Health',
    };
  });
}

type SumId =
  | 'HKQuantityTypeIdentifierStepCount'
  | 'HKQuantityTypeIdentifierAppleExerciseTime'
  | 'HKQuantityTypeIdentifierActiveEnergyBurned'
  | 'HKQuantityTypeIdentifierBasalEnergyBurned'
  | 'HKQuantityTypeIdentifierDietaryEnergyConsumed';

/**
 * Daily totals keyed by local date. Uses HealthKit's statistics query, which
 * removes overlap between sources (phone and watch both counting steps).
 */
async function dailySums(id: SumId, unit: string, start: Date): Promise<Record<string, number>> {
  const rows = await queryStatisticsCollectionForQuantity(id, ['cumulativeSum'], start, { day: 1 }, {
    filter: { date: { startDate: start } },
    unit: unit as never,
  });
  const out: Record<string, number> = {};
  for (const r of rows) {
    if (r.startDate && r.sumQuantity) out[dayKey(new Date(r.startDate))] = r.sumQuantity.quantity;
  }
  return out;
}

export const healthKitSource: HealthSource = {
  name: 'Apple Health',
  async isAvailable() {
    return isHealthDataAvailable();
  },
  async requestAccess() {
    if (!isHealthDataAvailable()) return false;
    return requestAuthorization({ toRead: [...READ_TYPES] });
  },
  async getWorkouts(sinceISO) {
    return queryRecentWorkouts(new Date(sinceISO));
  },
  async getBodyWeight() {
    const since = new Date(Date.now() - 180 * 86400000);
    const samples = await queryQuantitySamples('HKQuantityTypeIdentifierBodyMass', {
      limit: 1,
      unit: 'lb',
      ascending: false,
      filter: { date: { startDate: since } },
    });
    const latest = samples[0]?.quantity;
    return latest ? Math.round(latest * 10) / 10 : undefined;
  },
  async getActivity(days) {
    const today = new Date();
    const start = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (days - 1));
    const safe = (p: Promise<Record<string, number>>) => p.catch(() => ({}) as Record<string, number>);
    const [steps, exercise, active, basal, eaten] = await Promise.all([
      safe(dailySums('HKQuantityTypeIdentifierStepCount', 'count', start)),
      safe(dailySums('HKQuantityTypeIdentifierAppleExerciseTime', 'min', start)),
      safe(dailySums('HKQuantityTypeIdentifierActiveEnergyBurned', 'kcal', start)),
      safe(dailySums('HKQuantityTypeIdentifierBasalEnergyBurned', 'kcal', start)),
      safe(dailySums('HKQuantityTypeIdentifierDietaryEnergyConsumed', 'kcal', start)),
    ]);
    const out: ActivityDay[] = [];
    for (let i = 0; i < days; i++) {
      const key = dayKey(new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
      const r = (v: number | undefined) => (v != null ? Math.round(v) : undefined);
      out.push({
        date: key,
        steps: r(steps[key]),
        exerciseMin: r(exercise[key]),
        activeKcal: r(active[key]),
        basalKcal: r(basal[key]),
        eatenKcal: r(eaten[key]),
      });
    }
    return out;
  },
  async getVo2Max() {
    const samples = await queryQuantitySamples('HKQuantityTypeIdentifierVO2Max', {
      limit: 1,
      unit: 'ml/(kg*min)' as never,
      ascending: false,
      filter: { date: { startDate: new Date(Date.now() - 365 * 86400000) } },
    });
    const s = samples[0];
    return s ? { value: Math.round(s.quantity * 10) / 10, date: new Date(s.startDate).toISOString() } : undefined;
  },
  async getWorkoutDetail(id) {
    const cached = details.get(id);
    if (cached) return cached;
    const w = proxies.get(id);
    if (!w) return {};
    const [hr, routes] = await Promise.all([
      w.getStatistic('HKQuantityTypeIdentifierHeartRate', 'count/min').catch(() => undefined),
      w.getWorkoutRoutes().catch(() => []),
    ]);
    const route = routes
      .flatMap((r) => r.locations)
      .map((l) => ({ lat: l.latitude, lon: l.longitude, t: new Date(l.date).getTime() }))
      .sort((a, b) => a.t - b.t);
    const d: WorkoutDetail = {
      avgHr: hr?.averageQuantity ? Math.round(hr.averageQuantity.quantity) : undefined,
      maxHr: hr?.maximumQuantity ? Math.round(hr.maximumQuantity.quantity) : undefined,
      route: route.length > 1 ? route : undefined,
    };
    details.set(id, d);
    return d;
  },
  async getRecovery(days) {
    const today = new Date();
    const start = new Date(today.getFullYear(), today.getMonth(), today.getDate() - days);
    const filter = { date: { startDate: start } };

    const [sleep, hrv, rhr] = await Promise.all([
      queryCategorySamples('HKCategoryTypeIdentifierSleepAnalysis', { limit: 0, filter }),
      queryQuantitySamples('HKQuantityTypeIdentifierHeartRateVariabilitySDNN', { limit: 0, unit: 'ms', filter }),
      queryQuantitySamples('HKQuantityTypeIdentifierRestingHeartRate', { limit: 0, unit: 'count/min', filter }),
    ]);

    // Sleep counts toward the day you woke up on.
    const sleepByDay: Record<string, [number, number][]> = {};
    for (const s of sleep) {
      if (!ASLEEP.has(s.value as number)) continue;
      const end = new Date(s.endDate);
      (sleepByDay[dayKey(end)] ??= []).push([new Date(s.startDate).getTime(), end.getTime()]);
    }
    const avgByDay = (samples: readonly { quantity: number; startDate: Date }[]) => {
      const acc: Record<string, number[]> = {};
      for (const s of samples) (acc[dayKey(new Date(s.startDate))] ??= []).push(s.quantity);
      return Object.fromEntries(Object.entries(acc).map(([k, v]) => [k, v.reduce((a, b) => a + b, 0) / v.length]));
    };
    const hrvByDay = avgByDay(hrv);
    const rhrByDay = avgByDay(rhr);

    const out: RecoveryDay[] = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
      const key = dayKey(d);
      const ms = sleepByDay[key] ? unionMs(sleepByDay[key]) : 0;
      out.push({
        date: key,
        sleepHours: ms > 0 ? Math.round((ms / 3600000) * 10) / 10 : undefined,
        hrvMs: hrvByDay[key] != null ? Math.round(hrvByDay[key]) : undefined,
        restingHr: rhrByDay[key] != null ? Math.round(rhrByDay[key]) : undefined,
      });
    }
    return out;
  },
};
