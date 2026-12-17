import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { health, HealthWorkout, RecoveryDay } from '@/health';
import { buildDemoLogs, DEFAULT_EXERCISES } from './demoSeed';
import { ExerciseConfig, LiftLog, Settings } from './types';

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
  addExercise(name: string): void;
  removeExercise(id: string): void;
  resetDemoData(): Promise<void>;
}

const AppDataContext = createContext<AppDataValue | null>(null);

export function newId(prefix = 'id') {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function AppDataProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<Persisted>({ settings: { exercises: DEFAULT_EXERCISES }, logs: [] });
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

  const seed = useCallback((w: HealthWorkout[]): Persisted => {
    return { settings: { exercises: DEFAULT_EXERCISES }, logs: buildDemoLogs(w) };
  }, []);

  useEffect(() => {
    (async () => {
      const w = await loadHealth();
      let stored: Persisted | null = null;
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        stored = raw ? (JSON.parse(raw) as Persisted) : null;
      } catch {
        stored = null;
      }
      setData(stored ?? seed(w));
      setLoading(false);
    })();
  }, [loadHealth, seed]);

  // Save whenever logs or settings change.
  useEffect(() => {
    if (loading) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data)).catch(() => {});
  }, [data, loading]);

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
        setData((d) => ({
          ...d,
          settings: { ...d.settings, exercises: d.settings.exercises.map((e) => (e.id === ex.id ? ex : e)) },
        })),
      addExercise: (name) =>
        setData((d) => ({
          ...d,
          settings: {
            ...d.settings,
            exercises: [...d.settings.exercises, { id: newId('ex'), name, depth: 'top', increment: 5 }],
          },
        })),
      removeExercise: (id) =>
        setData((d) => ({
          ...d,
          settings: { ...d.settings, exercises: d.settings.exercises.filter((e) => e.id !== id) },
        })),
      resetDemoData: async () => {
        const w = await loadHealth();
        setData(seed(w));
      },
    }),
    [loading, data, workouts, recovery, loadHealth, seed]
  );

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData() {
  const ctx = useContext(AppDataContext);
  if (!ctx) throw new Error('useAppData must be used inside AppDataProvider');
  return ctx;
}
