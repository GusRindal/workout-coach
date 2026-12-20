// Shapes of the health data the app reads. Every health source (demo data in the
// browser, Apple HealthKit on iPhone, maybe Health Connect on Android later)
// returns these same types, so the rest of the app never cares where data came from.

export type WorkoutKind = 'strength' | 'run' | 'cycle' | 'cardio' | 'other';

/** Runs, rides, swims, walks, rowing and the like count toward the weekly cardio goal. */
export function isCardio(kind: WorkoutKind) {
  return kind === 'run' || kind === 'cycle' || kind === 'cardio';
}

export interface HealthWorkout {
  id: string;
  kind: WorkoutKind;
  /** Display name, e.g. "Traditional Strength Training" */
  activityName: string;
  /** ISO timestamps */
  start: string;
  end: string;
  durationMin: number;
  activeEnergyKcal?: number;
  avgHeartRate?: number;
  /** Distance in miles, for runs, walks and rides that record it */
  distanceMi?: number;
  /** Which app recorded it, e.g. "Apple Watch", "Strava" */
  source: string;
}

export interface RecoveryDay {
  /** Local date, YYYY-MM-DD */
  date: string;
  sleepHours?: number;
  /** Heart rate variability (SDNN) in milliseconds */
  hrvMs?: number;
  restingHr?: number;
}

/** Daily totals from Apple Health. Any field is missing when nothing was recorded that day. */
export interface ActivityDay {
  /** Local date, YYYY-MM-DD */
  date: string;
  steps?: number;
  /** Apple's green "Exercise" ring minutes */
  exerciseMin?: number;
  /** Calories burned by moving (kcal) */
  activeKcal?: number;
  /** Calories burned at rest (kcal) */
  basalKcal?: number;
  /** Calories eaten, from a food tracking app that saves to Apple Health (kcal) */
  eatenKcal?: number;
}

export interface Vo2Max {
  /** ml/kg/min */
  value: number;
  /** ISO date of the measurement */
  date: string;
}

export interface RoutePoint {
  lat: number;
  lon: number;
  /** ms */
  t: number;
}

/** Extra details for one workout, loaded when it's shown. */
export interface WorkoutDetail {
  avgHr?: number;
  maxHr?: number;
  /** GPS points for outdoor runs, walks and rides */
  route?: RoutePoint[];
}

export interface HealthSource {
  /** Shown in Settings so it's obvious which data the app is using */
  name: string;
  isAvailable(): Promise<boolean>;
  requestAccess(): Promise<boolean>;
  /** Workouts that started on or after sinceISO, newest first */
  getWorkouts(sinceISO: string): Promise<HealthWorkout[]>;
  /** One entry per day for the last `days` days, oldest first */
  getRecovery(days: number): Promise<RecoveryDay[]>;
  /** Most recent body weight in lb, if the user records it */
  getBodyWeight(): Promise<number | undefined>;
  /** One entry per day for the last `days` days including today, oldest first */
  getActivity(days: number): Promise<ActivityDay[]>;
  /** Most recent VO2 max estimate from the watch, if any */
  getVo2Max(): Promise<Vo2Max | undefined>;
  /** Heart rate and route for one workout from getWorkouts */
  getWorkoutDetail(id: string): Promise<WorkoutDetail>;
}
