import { RecoveryDay, HealthWorkout } from '@/health/types';
import { readiness } from '@/logic/readiness';
import { suggestNextTopSet } from '@/logic/progression';
import { splitBestSet } from '@/logic/sets';
import { formatCalories, phaseFromCalories } from '@/data/types';

const base = (n: number, last?: Partial<RecoveryDay>, todayBlank = false): RecoveryDay[] => {
  const out: RecoveryDay[] = [];
  for (let i = 0; i < n; i++) {
    const d = new Date(2026, 11, 1 + i);
    const key = `2026-12-${String(d.getDate()).padStart(2, '0')}`;
    out.push({ date: key, sleepHours: 7.8, hrvMs: 60, restingHr: 54 });
  }
  if (last) out[out.length - (todayBlank ? 2 : 1)] = { ...out[out.length - (todayBlank ? 2 : 1)], ...last };
  if (todayBlank) out[out.length - 1] = { date: out[out.length - 1].date };
  return out;
};
const AT = new Date(2026, 11, 20, 0, 31).getTime(); // 12:31 am on Dec 20
const run = (endHoursAgo: number, min: number): HealthWorkout => {
  const end = new Date(AT - endHoursAgo * 3600000);
  return { id: `r${endHoursAgo}`, kind: 'run', activityName: 'Run', start: end.toISOString(), end: end.toISOString(), durationMin: min, source: 't' };
};

describe('readiness', () => {
  it('is high after a normal night and no recent training', () => {
    const r = readiness(base(20), [], AT);
    expect(r.score).toBeGreaterThanOrEqual(95);
    expect(r.status).toBe('good');
  });

  it('uses last night just after midnight instead of a blank today', () => {
    const r = readiness(base(20, { sleepHours: 6 }, true), [], AT);
    expect(r.sleepHours).toBe(6);
    expect(r.penalties.sleep).toBe(15);
  });

  it('says take it easier after two long runs and 6 hours of sleep', () => {
    const r = readiness(base(20, { sleepHours: 6 }, true), [run(30, 90), run(4, 55)], AT);
    expect(r.loadMin).toBe(174);
    expect(r.status).toBe('moderate');
    expect(r.reasons[0]).toContain('load minutes');
  });

  it('drops to low when HRV falls well under the rolling baseline too', () => {
    const days = base(20, { sleepHours: 5.5 });
    days.slice(-3).forEach((d) => (d.hrvMs = 45));
    expect(readiness(days, [], AT).status).toBe('low');
  });
});

describe('moderate readiness targets', () => {
  const h = [{ id: 'a', exerciseId: 'bench', date: '2026-12-10T17:00:00Z', topSet: { weight: 225, reps: 5 }, rir: 2 as const, extraSets: [] }];
  it('adds a rep but not weight', () => {
    expect(suggestNextTopSet(h, 5, 'moderate').target).toEqual({ weight: 225, reps: 6 });
  });
});


describe('best set', () => {
  it('makes the highest e1RM set the top set and keeps the rest in order', () => {
    const r = splitBestSet([
      { weight: 185, reps: 8 },
      { weight: 205, reps: 5 },
      { weight: 155, reps: 12 },
    ]);
    expect(r.top).toEqual({ weight: 205, reps: 5 });
    expect(r.rest).toEqual([
      { weight: 185, reps: 8 },
      { weight: 155, reps: 12 },
    ]);
  });
});

describe('calorie label', () => {
  it('only says Even at exactly 0', () => {
    expect(formatCalories(0)).toBe('Even');
    expect(formatCalories(100)).toBe('+100 kcal a day');
    expect(formatCalories(-50)).toBe('−50 kcal a day');
    expect(phaseFromCalories(100)).toBe('maintain');
    expect(phaseFromCalories(250)).toBe('bulk');
  });
});
