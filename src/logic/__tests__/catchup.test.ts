import { dayTodo, pastDayKeys } from '@/logic/catchup';

describe('catch up', () => {
  it('counts missing sleep and strength workouts with nothing logged', () => {
    const recovery = [{ date: '2026-12-19', sleepHours: 7 }, { date: '2026-12-20' }];
    const workouts = [
      { id: 'a', kind: 'strength', start: '2026-12-20T18:00:00' },
      { id: 'b', kind: 'strength', start: '2026-12-20T07:00:00' },
      { id: 'c', kind: 'run', start: '2026-12-20T09:00:00' },
    ];
    const t = dayTodo('2026-12-20', recovery, workouts, new Set(['b']));
    expect(t.sleepMissing).toBe(true);
    expect(t.unlogged.map((w) => w.id)).toEqual(['a']);
    expect(t.count).toBe(2);
    expect(dayTodo('2026-12-19', recovery, workouts, new Set()).count).toBe(0);
  });

  it('lists the last 7 days, today first', () => {
    const keys = pastDayKeys(7, new Date('2026-12-20T12:00:00').getTime());
    expect(keys[0]).toBe('2026-12-20');
    expect(keys[6]).toBe('2026-12-14');
  });
});
