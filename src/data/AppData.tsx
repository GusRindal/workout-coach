import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { health, HealthWorkout, RecoveryDay } from '@/health';
import { buildDemoLogs, DEFAULT_EXERCISES } from './demoSeed';
import { DEFAULT_PROFILE, ExerciseConfig, LiftLog, Profile, Settings } from './types';

// App-wide state: the user's logs and settings (saved on the device with
// AsyncStorage, which is localStorage in the browser) plus health data read
// from whichever health source is active.

const STORAGE_KEY = 'workoutcoach/v1';
const HEALTH_LOOKBACK_DAYS = 60;

interface Persisted {
  settings: Settings;
  logs: LiftLog[];
}

interface AppDataValue {
  loading: boolean;
  settings: Settings;
  logs: LiftLog[];
  workouts: HealthWorkout[];
  recovery: RecoveryDay[];
  healthSourceName: string;
  addLogs(newLogs: LiftLog[]): void;
  updateLog(log: LiftLog): void;
  deleteLog(id: string): void;
  updateExercise(ex: ExerciseConfig): void;
  addExercise(name: string, barbell?: boolean): void;
  removeExercise(id: string): void;
  updateProfile(p: Partial<Profile>): void;
  /** Finishes first-run setup with the chosen profile and lifts, and rebuilds demo history for them. */
  finishOnboarding(profile: Omit<Profile, 'onboarded'>, exercises: ExerciseConfig[], withDemoHistory: boolean): void;
  /** Browser testing: pretend a strength workout just ended on the watch. */
  simulateWorkout(): HealthWorkout;
  /** Browser testing: toggle last night between a bad night and a normal one. */
  toggleBadNight(): void;
  resetDemoData(): Promise<void>;
  /** Shows setup again without touching logs. */
  replayOnboarding(): void;
}

const AppDataContext = createContext<AppDataValue | null>(null);

export function newId(prefix = 'id') {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Fills in fields added after a user's data was first saved. */
function migrate(stored: Partial<Persisted>): Persisted {
  return {
    logs: stored.logs ?? [],
    settings: {
      exercises: stored.settings?.exercises ?? DEFAULT_EXERCISES,
      profile: { ...DEFAULT_PROFILE, ...(stored.settings?.profile ?? {}) },
    },
  };
}

export function AppDataProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<Persisted>(() => migrate({}));
  const [workouts, setWorkouts] = useState<HealthWorkout[]>([]);
  const [recovery, setRecovery] = useState<RecoveryDay[]>([]);

  const loadHealth = useCallback(async () => {
    await health.requestAccess();
    const since = new Date(Date.now() - HEALTH_LOOKBACK_DAYS * 86400000).toISOString();
    const [w, r] = await Promise.all([health.getWorkouts(since), health.getRecovery(15)]);
    setWorkouts(w);
    setRecovery(r);
    return w;
  }, []);

  useEffect(() => {
    (async () => {
      const w = await loadHealth();
      let stored: Partial<Persisted> | null = null;
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        stored = raw ? (JSON.parse(raw) as Partial<Persisted>) : null;
      } catch {
        stored = null;
      }
      setData(stored ? migrate(stored) : migrate({ logs: buildDemoLogs(w) }));
      setLoading(false);
    })();
  }, [loadHealth]);

  // Save whenever logs or settings change.
  useEffect(() => {
    if (loading) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data)).catch(() => {});
  }, [data, loading]);

  const setSettings = useCallback(
    (fn: (s: Settings) => Settings) => setData((d) => ({ ...d, settings: fn(d.settings) })),
    []
  );

  const value = useMemo<AppDataValue>(
    () => ({
      loading,
      settings: data.settings,
      logs: data.logs,
      workouts,
      recovery,
      healthSourceName: health.name,
      addLogs: (newLogs) => setData((d) => ({ ...d, logs: [...d.logs, ...newLogs] })),
      updateLog: (log) => setData((d) => ({ ...d, logs: d.logs.map((l) => (l.id === log.id ? log : l)) })),
      deleteLog: (id) => setData((d) => ({ ...d, logs: d.logs.filter((l) => l.id !== id) })),
      updateExercise: (ex) =>
        setSettings((s) => ({ ...s, exercises: s.exercises.map((e) => (e.id === ex.id ? ex : e)) })),
      addExercise: (name, barbell) =>
        setSettings((s) => ({
          ...s,
          exercises: [...s.exercises, { id: newId('ex'), name, depth: 'top', increment: 5, barbell }],
        })),
      removeExercise: (id) => setSettings((s) => ({ ...s, exercises: s.exercises.filter((e) => e.id !== id) })),
      updateProfile: (p) => setSettings((s) => ({ ...s, profile: { ...s.profile, ...p } })),
      finishOnboarding: (profile, exercises, withDemoHistory) =>
        setData((d) => ({
          logs: withDemoHistory ? buildDemoLogs(workouts, exercises) : d.logs.filter((l) => !l.id.startsWith('demo-')),
          settings: { exercises, profile: { ...profile, onboarded: true } },
        })),
      simulateWorkout: () => {
        const end = new Date();
        const start = new Date(end.getTime() - 62 * 60000);
        const w: HealthWorkout = {
          id: `sim-${end.getTime()}`,
          kind: 'strength',
          activityName: 'Traditional Strength Training',
          start: start.toISOString(),
          end: end.toISOString(),
          durationMin: 62,
          activeEnergyKcal: 341,
          avgHeartRate: 118,
          source: 'Apple Watch (simulated)',
        };
        setWorkouts((all) => [w, ...all]);
        return w;
      },
      toggleBadNight: () =>
        setRecovery((days) => {
          if (!days.length) return days;
          const last = days[days.length - 1];
          const bad = (last.sleepHours ?? 8) < 6;
          const next = bad
            ? { ...last, sleepHours: 7.4, hrvMs: 58, restingHr: 55 }
            : { ...last, sleepHours: 5.2, hrvMs: 39, restingHr: 62 };
          return [...days.slice(0, -1), next];
        }),
      resetDemoData: async () => {
        const w = await loadHealth();
        setData((d) => ({
          logs: buildDemoLogs(w, d.settings.exercises),
          settings: d.settings,
        }));
      },
      replayOnboarding: () => setSettings((s) => ({ ...s, profile: { ...s.profile, onboarded: false } })),
    }),
    [loading, data, workouts, recovery, loadHealth, setSettings]
  );

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData() {
  const ctx = useContext(AppDataContext);
  if (!ctx) throw new Error('useAppData must be used inside AppDataProvider');
  return ctx;
}

/** All logs as CSV, one row per set, for the "export your data" button. */
export function logsToCsv(logs: LiftLog[], exercises: ExerciseConfig[]): string {
  const nameOf = (id: string) => exercises.find((e) => e.id === id)?.name ?? id;
  const esc = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  const rows = ['date,exercise,set,weight_lb,reps,reps_left,note'];
  for (const l of [...logs].sort((a, b) => a.date.localeCompare(b.date))) {
    const sets = [l.topSet, ...l.extraSets];
    sets.forEach((s, i) => {
      rows.push(
        [
          l.date,
          esc(nameOf(l.exerciseId)),
          i === 0 ? 'top' : String(i + 1),
          String(s.weight),
          String(s.reps),
          i === 0 && l.rir != null ? String(l.rir) : '',
          i === 0 && l.note ? esc(l.note) : '',
        ].join(',')
      );
    });
  }
  return rows.join('\n');
}
