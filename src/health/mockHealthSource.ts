import { ActivityDay, HealthSource, HealthWorkout, RecoveryDay, RoutePoint } from './types';

// Sample data for the browser preview only. The iPhone app reads Apple Health instead.
// It is generated from a fixed seed so the same numbers show up on every reload.
// Pattern: strength training Mon/Wed/Fri evenings, a run on Saturday mornings.

function seededRandom(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

function dayKey(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

const DAYS_OF_HISTORY = 56;

function buildWorkouts(): HealthWorkout[] {
  const rand = seededRandom(42);
  const out: HealthWorkout[] = [];
  const today = new Date();
  for (let i = DAYS_OF_HISTORY; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const weekday = d.getDay(); // 0 = Sunday
    const isLiftDay = weekday === 1 || weekday === 3 || weekday === 5;
    const isRunDay = weekday === 6 || weekday === 2;
    if (!isLiftDay && !isRunDay) continue;

    const start = new Date(d);
    if (isLiftDay) start.setHours(17, 15 + Math.floor(rand() * 30), 0, 0);
    else start.setHours(9, Math.floor(rand() * 40), 0, 0);
    // Skip a workout today if it hasn't "happened" yet.
    if (start.getTime() > Date.now()) continue;

    const durationMin = isLiftDay ? 55 + Math.round(rand() * 25) : 25 + Math.round(rand() * 20);
    const end = new Date(start.getTime() + durationMin * 60000);
    out.push({
      id: `mock-${dayKey(d)}-${isLiftDay ? 'lift' : 'run'}`,
      kind: isLiftDay ? 'strength' : 'run',
      activityName: isLiftDay ? 'Traditional Strength Training' : 'Outdoor Run',
      start: start.toISOString(),
      end: end.toISOString(),
      durationMin,
      activeEnergyKcal: Math.round(isLiftDay ? 280 + rand() * 120 : 330 + rand() * 90),
      avgHeartRate: Math.round(isLiftDay ? 112 + rand() * 15 : 148 + rand() * 12),
      // About 8:45 to 9:45 a mile, a little faster over the weeks.
      distanceMi: isLiftDay ? undefined : Math.round((durationMin / (9.75 - (DAYS_OF_HISTORY - i) / 60 - rand() * 0.6)) * 100) / 100,
      source: 'Apple Watch (preview)',
    });
  }
  return out.reverse(); // newest first
}

function buildRecovery(days: number): RecoveryDay[] {
  const rand = seededRandom(7);
  const out: RecoveryDay[] = [];
  const today = new Date();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    // Two nights ago was rough, so logging that day's workout shows the low-recovery rule.
    const rough = i === 2;
    out.push({
      date: dayKey(d),
      sleepHours: Math.round((rough ? 5.6 : 6.6 + rand() * 1.6) * 10) / 10,
      hrvMs: Math.round(rough ? 41 : 52 + rand() * 14),
      restingHr: Math.round(rough ? 61 : 54 + rand() * 4),
    });
  }
  return out;
}

function buildActivity(days: number): ActivityDay[] {
  const rand = seededRandom(11);
  const out: ActivityDay[] = [];
  const today = new Date();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    // Today is only partly over, so its totals are lower.
    const part = i === 0 ? Math.min(1, (today.getHours() + 1) / 20) : 1;
    const basal = 1850 + Math.round(rand() * 40);
    const active = Math.round((480 + rand() * 300) * part);
    out.push({
      date: dayKey(d),
      steps: Math.round((6500 + rand() * 5500) * part),
      exerciseMin: Math.round((25 + rand() * 45) * part),
      activeKcal: active,
      basalKcal: Math.round(basal * part),
      // Demo food log: roughly 300 kcal over what's burned, most days logged.
      eatenKcal: rand() < 0.85 ? Math.round((basal + active + 300 + (rand() - 0.5) * 400) * part) : undefined,
    });
  }
  return out;
}

/** Laps of a 1.6 mi loop for demo runs, about 9:00 a mile with a faster middle stretch. */
function demoRoute(w: HealthWorkout): RoutePoint[] | undefined {
  if (!w.distanceMi || w.kind === 'strength') return undefined;
  const n = Math.max(20, Math.round(w.distanceMi * 40));
  const seed = parseInt(w.id.replace(/\D/g, '').slice(-3) || '7', 10);
  const lapMi = 1.6;
  const rLat = lapMi / (2 * Math.PI) / 69.05;
  const rLon = rLat / Math.cos((47.66 * Math.PI) / 180);
  const pos = Array.from({ length: n + 1 }, (_, i) => {
    const a = ((i / n) * w.distanceMi!) / lapMi * Math.PI * 2 + seed;
    return { lat: 47.66 + rLat * Math.sin(a), lon: -122.29 + rLon * Math.cos(a) };
  });
  // Time per step: slower at the start and end, faster between 40% and 60%.
  const weights = pos.map((_, i): number => (i === 0 ? 0 : i / n > 0.4 && i / n < 0.6 ? 0.85 : 1.05));
  const total = weights.reduce((x, y) => x + y, 0);
  let t = new Date(w.start).getTime();
  return pos.map((p, i) => {
    t += (weights[i] / total) * w.durationMin * 60000;
    return { ...p, t };
  });
}

export const mockHealthSource: HealthSource = {
  name: 'Browser preview (sample data)',
  async isAvailable() {
    return true;
  },
  async requestAccess() {
    return true;
  },
  async getWorkouts(sinceISO: string) {
    const since = new Date(sinceISO).getTime();
    return buildWorkouts().filter((w) => new Date(w.start).getTime() >= since);
  },
  async getRecovery(days: number) {
    return buildRecovery(days);
  },
  async getBodyWeight() {
    return 182;
  },
  async getActivity(days: number) {
    return buildActivity(days);
  },
  async getWorkoutDetail(id: string) {
    const w = buildWorkouts().find((x) => x.id === id);
    if (!w) return {};
    return { avgHr: w.avgHeartRate, maxHr: w.avgHeartRate ? w.avgHeartRate + 22 : undefined, route: demoRoute(w) };
  },
  async getVo2Max() {
    return { value: 44.6, date: new Date(Date.now() - 3 * 86400000).toISOString() };
  },
};
