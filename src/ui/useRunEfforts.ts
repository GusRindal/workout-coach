import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { health } from '@/health';
import { HealthWorkout } from '@/health/types';
import { fastestSegment } from '@/logic/efforts';

// Fastest mile and 5K inside each run, from its GPS route. Routes are slow to
// load, so results are saved and only new runs are looked at next time.

// v2: GPS jumps are filtered and distances scaled to the watch's, so old results are redone.
const KEY = 'workoutcoach/runSegments2';
type Segments = Record<string, { mile?: number; k5?: number }>;

export function useRunEfforts(workouts: HealthWorkout[]) {
  const [segments, setSegments] = useState<Segments>({});
  const [checking, setChecking] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      AsyncStorage.removeItem('workoutcoach/runSegments').catch(() => {});
      const saved: Segments = JSON.parse((await AsyncStorage.getItem(KEY)) ?? '{}');
      if (cancelled) return;
      setSegments(saved);
      const todo = workouts.filter((w) => w.kind === 'run' && (w.distanceMi ?? 0) >= 1 && !(w.id in saved));
      setChecking(todo.length);
      const next = { ...saved };
      for (const w of todo) {
        if (cancelled) return;
        const d = await health.getWorkoutDetail(w.id).catch(() => ({ route: undefined }));
        next[w.id] = d.route ? { mile: fastestSegment(d.route, 1, w.distanceMi), k5: fastestSegment(d.route, 3.106856, w.distanceMi) } : {};
        setChecking((n) => n - 1);
      }
      if (cancelled) return;
      setSegments(next);
      await AsyncStorage.setItem(KEY, JSON.stringify(next));
    })();
    return () => {
      cancelled = true;
    };
  }, [workouts]);

  return { segments, checking };
}
