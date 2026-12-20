import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';
import { health, HealthWorkout, RecoveryDay, usingRealHealthData } from '@/health';
import { ActivityDay, Vo2Max } from '@/health/types';
import { CalorieEstimate, estimateCalorieBalance } from '@/logic/energy';
import { startWorkoutWatcher } from '@/system/phone';
import { ManualDay, migrate, Persisted } from './migrate';
import { STORAGE_KEY } from './storage';
import { applyTheme, localDateKey } from '@/ui/theme';
import {
  ChartRange,
  WorkoutType,
  Extras,
  Equipment,
  ExerciseConfig,
  LiftLog,
  phaseFromCalories,
  Profile,
  Settings,
} from './types';

// App-wide state: the user's logs and settings (saved on the device with
// AsyncStorage, which is localStorage in the browser) plus health data read
// from whichever health source is active.

// A year plus a week, so "this week vs your yearly weekly average" has a full year to average.
const HEALTH_LOOKBACK_DAYS = 372;

export type { ManualDay } from './migrate';
export { migrate };

interface AppDataValue {
  loading: boolean;
  settings: Settings;
  logs: LiftLog[];
  workouts: HealthWorkout[];
  recovery: RecoveryDay[];
  /** Daily steps, exercise minutes and calories, oldest first */
  activity: ActivityDay[];
  vo2Max?: Vo2Max;
  /** Calorie balance worked out from Apple Health, when there's enough food data */
  calorieEstimate: CalorieEstimate | null;
  healthSourceName: string;
  /** Sleep typed in by hand, by local date */
  manual: Record<string, ManualDay>;
  setManualSleep(date: string, hours: number | undefined): void;
  /** Re-reads workouts and recovery from the health source. */
  refreshHealth(): Promise<void>;
  addLogs(newLogs: LiftLog[]): void;
  updateLog(log: LiftLog): void;
  deleteLog(id: string): void;
  /** Swaps a session's entries for new ones (editing a whole workout). */
  replaceLogs(oldIds: string[], newLogs: LiftLog[]): void;
  updateExercise(ex: ExerciseConfig): void;
  /** Adds a lift from the library as is, or a custom one by name. */
  addExercise(ex: ExerciseConfig | { name: string; equipment: Equipment }): void;
  removeExercise(id: string): void;
  updateProfile(p: Partial<Profile>): void;
  /** Moves the calorie slider; the eating phase follows unless it's a deload or injury week. */
  setCalorieBalance(kcal: number): void;
  /** Turns "set from Apple Health" on or off; turning it on applies the estimate right away. */
  setAutoCalories(on: boolean): void;
  /** 'normal' goes back to the phase the calorie slider says. */
  setSpecialWeek(kind: 'normal' | 'deload' | 'injured'): void;
  setChartRange(r: ChartRange): void;
  setTheme(id: string): void;
  setExtras(e: Partial<Extras>): void;
  /** Bumps every time something worth celebrating happens; the root layout shows confetti. */
  celebration: number;
  celebrate(): void;
  /** Pins a chart to the top of Progress; undefined goes back to the automatic pick. */
  setPinnedChart(id: string | undefined): void;
  /** Adds or replaces a workout type (matched by id) */
  saveWorkoutType(w: WorkoutType): void;
  removeWorkoutType(id: string): void;
  /** Deletes log entries for good (History edits, removing a lift's data) */
  deleteLogs(ids: string[]): void;
  /** Finishes first-run setup with the chosen profile and lifts. */
  finishOnboarding(profile: Partial<Omit<Profile, 'onboarded'>>, exercises: ExerciseConfig[], workouts?: WorkoutType[]): void;
  /** Deletes every logged lift and hand-entered sleep (keeps settings). */
  eraseAllLogs(): void;
  /** Shows setup again without touching logs. */
  replayOnboarding(): void;
}

const AppDataContext = createContext<AppDataValue | null>(null);

function withProfile(d: Persisted, p: Partial<Profile>): Persisted {
  return { ...d, settings: { ...d.settings, profile: { ...d.settings.profile, ...p } } };
}

export function newId(prefix = 'id') {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function AppDataProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<Persisted>(() => migrate({}));
  const [workouts, setWorkouts] = useState<HealthWorkout[]>([]);
  const [recovery, setRecovery] = useState<RecoveryDay[]>([]);
  const [activity, setActivity] = useState<ActivityDay[]>([]);
  const [vo2Max, setVo2Max] = useState<Vo2Max | undefined>();
  const [celebration, setCelebration] = useState(0);

  const loadHealth = useCallback(async () => {
    await health.requestAccess();
    const since = new Date(Date.now() - HEALTH_LOOKBACK_DAYS * 86400000).toISOString();
    const [w, r, bw, act, vo2] = await Promise.all([
      health.getWorkouts(since),
      health.getRecovery(31),
      health.getBodyWeight().catch(() => undefined),
      health.getActivity(372).catch(() => [] as ActivityDay[]),
      health.getVo2Max().catch(() => undefined),
    ]);
    setWorkouts(w);
    setRecovery(r);
    setActivity(act);
    setVo2Max(vo2);
    // With "set from Apple Health" on, the slider follows what was eaten and burned.
    const est = estimateCalorieBalance(act, localDateKey(new Date().toISOString()));
    if (est) {
      setData((d) => {
        const p = d.settings.profile;
        if (!p.autoCalories || p.calorieBalance === est.kcal) return d;
        const special = p.phase === 'deload' || p.phase === 'injured';
        return withProfile(d, { calorieBalance: est.kcal, phase: special ? p.phase : phaseFromCalories(est.kcal) });
      });
    }
    // Apple Health's latest weigh-in wins over a number typed in Settings.
    if (bw) setData((d) => (d.settings.profile.bodyWeight === bw ? d : withProfile(d, { bodyWeight: bw })));
    return w;
  }, []);

  useEffect(() => {
    (async () => {
      let stored: Partial<Persisted> | null = null;
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        stored = raw ? (JSON.parse(raw) as Partial<Persisted>) : null;
      } catch {
        stored = null;
      }
      // Real Apple Health access is asked for during setup, not before it.
      const canRead = !usingRealHealthData || !!stored?.settings?.profile?.onboarded;
      if (canRead) await loadHealth();
      setData(migrate(stored ?? {}));
      setLoading(false);
    })();
  }, [loadHealth]);

  const onboarded = data.settings.profile.onboarded;

  // Refresh health data whenever the app comes back to the foreground.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active' && (onboarded || !usingRealHealthData)) loadHealth().catch(() => {});
    });
    return () => sub.remove();
  }, [loadHealth, onboarded]);

  // Save whenever logs or settings change.
  useEffect(() => {
    if (loading) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data))
      .then(() => {
        // On iPhone, start listening for finished workouts once setup is saved.
        if (data.settings.profile.onboarded) {
          startWorkoutWatcher(() => {
            loadHealth().catch(() => {});
          });
        }
      })
      .catch(() => {});
  }, [data, loading, loadHealth]);

  const setSettings = useCallback(
    (fn: (s: Settings) => Settings) => setData((d) => ({ ...d, settings: fn(d.settings) })),
    []
  );

  const mergedRecovery = useMemo(() => {
    const out = recovery.map((d) =>
      data.manual[d.date]?.sleepHours != null ? { ...d, sleepHours: data.manual[d.date].sleepHours } : d
    );
    return out;
  }, [recovery, data.manual]);

  const value = useMemo<AppDataValue>(
    () => ({
      loading,
      settings: data.settings,
      logs: data.logs,
      workouts,
      // Sleep typed in by hand fills in (or corrects) what Apple Health has.
      recovery: mergedRecovery,
      manual: data.manual,
      setManualSleep: (date, hours) =>
        setData((d) => {
          const manual = { ...d.manual };
          if (hours == null) delete manual[date];
          else manual[date] = { ...manual[date], sleepHours: hours };
          return { ...d, manual };
        }),
      activity,
      vo2Max,
      calorieEstimate: estimateCalorieBalance(activity, localDateKey(new Date().toISOString())),
      healthSourceName: health.name,
      refreshHealth: async () => {
        await loadHealth();
      },
      addLogs: (newLogs) => setData((d) => ({ ...d, logs: [...d.logs, ...newLogs] })),
      updateLog: (log) => setData((d) => ({ ...d, logs: d.logs.map((l) => (l.id === log.id ? log : l)) })),
      deleteLog: (id) => setData((d) => ({ ...d, logs: d.logs.filter((l) => l.id !== id) })),
      replaceLogs: (oldIds, newLogs) =>
        setData((d) => ({ ...d, logs: [...d.logs.filter((l) => !oldIds.includes(l.id)), ...newLogs] })),
      updateExercise: (ex) =>
        setSettings((s) => ({ ...s, exercises: s.exercises.map((e) => (e.id === ex.id ? ex : e)) })),
      addExercise: (ex) =>
        setSettings((s) => {
          const full: ExerciseConfig =
            'id' in ex
              ? ex
              : {
                  id: newId('ex'),
                  name: ex.name,
                  depth: 'top',
                  increment: 5,
                  equipment: ex.equipment,
                  barbell: ex.equipment === 'barbell',
                };
          if (s.exercises.some((e) => e.id === full.id)) return s;
          return { ...s, exercises: [...s.exercises, full] };
        }),
      removeExercise: (id) => setSettings((s) => ({ ...s, exercises: s.exercises.filter((e) => e.id !== id) })),
      updateProfile: (p) => setSettings((s) => ({ ...s, profile: { ...s.profile, ...p } })),
      setCalorieBalance: (kcal) =>
        setSettings((s) => {
          const special = s.profile.phase === 'deload' || s.profile.phase === 'injured';
          return {
            ...s,
            // Moving the slider by hand means the user is setting it, so stop following Apple Health.
            profile: {
              ...s.profile,
              calorieBalance: kcal,
              autoCalories: false,
              phase: special ? s.profile.phase : phaseFromCalories(kcal),
            },
          };
        }),
      setAutoCalories: (on) =>
        setSettings((s) => {
          const est = estimateCalorieBalance(activity, localDateKey(new Date().toISOString()));
          const kcal = on && est ? est.kcal : s.profile.calorieBalance;
          const special = s.profile.phase === 'deload' || s.profile.phase === 'injured';
          return {
            ...s,
            profile: { ...s.profile, autoCalories: on, calorieBalance: kcal, phase: special ? s.profile.phase : phaseFromCalories(kcal) },
          };
        }),
      setSpecialWeek: (kind) =>
        setSettings((s) => ({
          ...s,
          profile: { ...s.profile, phase: kind === 'normal' ? phaseFromCalories(s.profile.calorieBalance) : kind },
        })),
      setChartRange: (chartRange) => setSettings((s) => ({ ...s, chartRange })),
      setTheme: (theme) => setSettings((s) => ({ ...s, theme })),
      setExtras: (e) => setSettings((s) => ({ ...s, extras: { ...s.extras, ...e } })),
      celebration,
      celebrate: () => setCelebration((n) => n + 1),
      setPinnedChart: (pinnedChart) => setSettings((s) => ({ ...s, pinnedChart })),
      saveWorkoutType: (w) =>
        setSettings((s) => ({
          ...s,
          workouts: s.workouts.some((x) => x.id === w.id) ? s.workouts.map((x) => (x.id === w.id ? w : x)) : [...s.workouts, w],
        })),
      removeWorkoutType: (id) => setSettings((s) => ({ ...s, workouts: s.workouts.filter((x) => x.id !== id) })),
      deleteLogs: (ids) => setData((d) => ({ ...d, logs: d.logs.filter((l) => !ids.includes(l.id)) })),
      finishOnboarding: (profile, exercises, workouts) => {
        if (usingRealHealthData) loadHealth().catch(() => {});
        setData((d) => ({
          ...d,
          logs: d.logs,
          settings: {
            ...d.settings,
            exercises: exercises.map((e) => ({ ...e, focused: e.focused ?? true })),
            workouts: workouts ?? d.settings.workouts,
            profile: { ...d.settings.profile, ...profile, onboarded: true },
          },
        }));
      },
      eraseAllLogs: () => setData((d) => ({ ...d, logs: [], manual: {} })),
      replayOnboarding: () => setSettings((s) => ({ ...s, profile: { ...s.profile, onboarded: false } })),
    }),
    [loading, data, workouts, mergedRecovery, activity, vo2Max, celebration, loadHealth, setSettings]
  );

  // Every screen reads the app data, so they all re-render with the new theme.
  applyTheme(data.settings.theme);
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
