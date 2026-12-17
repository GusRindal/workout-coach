// Shapes of the health data the app reads. Every health source (demo data in the
// browser, Apple HealthKit on iPhone, maybe Health Connect on Android later)
// returns these same types, so the rest of the app never cares where data came from.

export type WorkoutKind = 'strength' | 'run' | 'cycle' | 'other';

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

export interface HealthSource {
  /** Shown in Settings so it's obvious which data the app is using */
  name: string;
  isAvailable(): Promise<boolean>;
  requestAccess(): Promise<boolean>;
  /** Workouts that started on or after sinceISO, newest first */
  getWorkouts(sinceISO: string): Promise<HealthWorkout[]>;
  /** One entry per day for the last `days` days, oldest first */
  getRecovery(days: number): Promise<RecoveryDay[]>;
}
