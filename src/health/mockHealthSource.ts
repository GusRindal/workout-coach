import { HealthSource, HealthWorkout, RecoveryDay } from './types';

// Demo data used in the browser (and on iPhone until HealthKit is wired up).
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
    const isRunDay = weekday === 6;
    if (!isLiftDay && !isRunDay) continue;

    const start = new Date(d);
    if (isLiftDay) start.setHours(17, 15 + Math.floor(rand() * 30), 0, 0);
    else start.setHours(9, Math.floor(rand() * 40), 0, 0);
    // Skip a workout today if it hasn't "happened" yet.
    if (start.getTime() > Date.now()) continue;

    const durationMin = isLiftDay ? 55 + Math.round(rand() * 25) : 30 + Math.round(rand() * 15);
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
      source: 'Apple Watch (demo)',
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

export const mockHealthSource: HealthSource = {
  name: 'Demo data',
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
};
