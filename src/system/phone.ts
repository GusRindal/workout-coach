import { HealthWorkout } from '@/health/types';

// Phone-only features (notifications and watching Apple Health for new
// workouts). This file is the web/default version and does nothing. On
// iPhone, Metro loads phone.ios.tsx instead. Keep both files' exports the same.

/** True where the app can send real notifications and read Apple Health. */
export const isPhone = false;

/** Asks for notification permission. */
export async function requestNotificationPermission(): Promise<boolean> {
  return false;
}

/** Starts listening for finished strength workouts and notifying about them. */
export async function startWorkoutWatcher(_onChange?: () => void): Promise<void> {}

/** Sends the "workout done" notification for `workout` after `delaySeconds`. */
export async function sendWorkoutNotification(_workout: HealthWorkout, _delaySeconds = 0): Promise<boolean> {
  return false;
}

/** Opens the log screen when the user taps a workout notification. */
export function NotificationRouter() {
  return null;
}
