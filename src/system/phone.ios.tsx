import { configureBackgroundTypes, subscribeToChanges, UpdateFrequency } from '@kingstinct/react-native-healthkit';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { STORAGE_KEY } from '@/data/storage';
import { health, HealthWorkout } from '@/health';
import { queryRecentWorkouts } from '@/health/healthKit.ios';

// iPhone version of src/system/phone.ts: local notifications, plus Apple
// Health background delivery so a finished strength workout triggers the
// "what was your top set?" prompt even when the app is closed.

export const isPhone = true;

const NOTIFIED_KEY = 'workoutcoach/notifiedWorkouts';
/** Only prompt for workouts that ended this recently. */
const PROMPT_WINDOW_MS = 12 * 3600 * 1000;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function requestNotificationPermission(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

export async function sendWorkoutNotification(workout: HealthWorkout, delaySeconds = 0): Promise<boolean> {
  await Notifications.scheduleNotificationAsync({
    content: {
      title: `Strength workout done · ${workout.durationMin} min`,
      body: 'What was your top set? Tap to log it in 10 seconds.',
      data: { workoutId: workout.id },
    },
    trigger:
      delaySeconds > 0
        ? { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: delaySeconds }
        : null,
  });
  return true;
}

async function readJson<T>(key: string): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

/** Notifies once for each recent strength workout that isn't logged yet. */
async function checkForNewWorkouts() {
  const recent = (await queryRecentWorkouts(new Date(Date.now() - PROMPT_WINDOW_MS))).filter(
    (w) => w.kind === 'strength' && Date.now() - new Date(w.end).getTime() < PROMPT_WINDOW_MS
  );
  const notifiedList = await readJson<string[]>(NOTIFIED_KEY);
  // First run: remember what's already there instead of notifying about it.
  if (!notifiedList) {
    await AsyncStorage.setItem(NOTIFIED_KEY, JSON.stringify(recent.map((w) => w.id)));
    return;
  }
  const notified = new Set(notifiedList);
  const saved = await readJson<{ logs?: { workoutId?: string }[] }>(STORAGE_KEY);
  const logged = new Set((saved?.logs ?? []).map((l) => l.workoutId).filter(Boolean));
  for (const w of recent) {
    if (notified.has(w.id) || logged.has(w.id)) continue;
    await sendWorkoutNotification(w);
    notified.add(w.id);
  }
  await AsyncStorage.setItem(NOTIFIED_KEY, JSON.stringify([...notified].slice(-200)));
}

let started = false;

export async function startWorkoutWatcher(onChange?: () => void): Promise<void> {
  if (started) return;
  // Querying Apple Health before access was requested crashes the app, so
  // only start once setup is done.
  const saved = await readJson<{ settings?: { profile?: { onboarded?: boolean } } }>(STORAGE_KEY);
  if (!saved?.settings?.profile?.onboarded) return;
  started = true;
  try {
    await health.requestAccess();
    // Registers the workout observer natively at launch so it survives the
    // app being closed. Needs the background-delivery entitlement.
    await configureBackgroundTypes(['HKWorkoutTypeIdentifier'], UpdateFrequency.immediate);
  } catch (e) {
    console.warn('Background delivery not available', e);
  }
  subscribeToChanges('HKWorkoutTypeIdentifier', () => {
    checkForNewWorkouts().catch((e) => console.warn('Workout check failed', e));
    onChange?.();
  });
  checkForNewWorkouts().catch((e) => console.warn('Workout check failed', e));
}

/** Opens the log screen when the user taps a workout notification. */
export function NotificationRouter() {
  const response = Notifications.useLastNotificationResponse();
  useEffect(() => {
    if (!response || response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
    const workoutId = response.notification.request.content.data?.workoutId;
    if (typeof workoutId === 'string') {
      router.push({ pathname: '/log', params: { workoutId } });
      Notifications.clearLastNotificationResponse();
    }
  }, [response]);
  return null;
}

// Start watching as soon as the app's JavaScript loads, which is also what
// happens when Apple Health wakes the app in the background.
startWorkoutWatcher().catch(() => {});
