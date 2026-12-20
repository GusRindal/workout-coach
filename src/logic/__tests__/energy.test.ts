import { ActivityDay } from '@/health/types';
import { estimateCalorieBalance, weekActivity } from '@/logic/energy';

const day = (date: string, eaten?: number, basal = 1800, active = 600, extra: Partial<ActivityDay> = {}): ActivityDay => ({
  date,
  eatenKcal: eaten,
  basalKcal: basal,
  activeKcal: active,
  ...extra,
});

describe('estimateCalorieBalance', () => {
  it('averages eaten minus burned over full days and rounds to the slider step', () => {
    const days = [
      day('2026-12-13', 2700),
      day('2026-12-14', 2750),
      day('2026-12-15', 2680),
      day('2026-12-16', 2720),
      day('2026-12-17', 500), // today, partial: ignored
    ];
    expect(estimateCalorieBalance(days, '2026-12-17')).toMatchObject({ kcal: 300, days: 4 });
  });

  it('needs food logged on at least 4 days', () => {
    const days = [day('2026-12-13', 2000), day('2026-12-14'), day('2026-12-15', 2100), day('2026-12-16', 1900)];
    expect(estimateCalorieBalance(days, '2026-12-17')).toBeNull();
  });

  it('skips days without resting burn data and clamps to the slider range', () => {
    const days = ['10', '11', '12', '13'].map((d) => day(`2026-12-${d}`, 5000));
    days.push(day('2026-12-14', 2000, 0));
    expect(estimateCalorieBalance(days, '2026-12-17')).toMatchObject({ kcal: 1000, days: 4 });
  });
});

describe('weekActivity', () => {
  it('averages steps over full days and adds exercise minutes since Monday', () => {
    const days = [
      day('2026-12-13', undefined, 1800, 600, { steps: 8000, exerciseMin: 50 }), // Sunday, last week
      day('2026-12-14', undefined, 1800, 600, { steps: 10000, exerciseMin: 30 }),
      day('2026-12-15', undefined, 1800, 600, { steps: 12000, exerciseMin: 40 }),
      day('2026-12-16', undefined, 1800, 600, { steps: 3000, exerciseMin: 10 }), // today
    ];
    const w = weekActivity(days, '2026-12-16', '2026-12-14');
    expect(w.avgSteps).toBe(10000);
    expect(w.exerciseMinThisWeek).toBe(80);
    expect(w.today?.steps).toBe(3000);
  });
});
