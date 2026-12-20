import { ExerciseConfig, LiftLog } from '@/data/types';
import { dueHeadline, dueLifts } from '@/logic/due';
import { activityRings } from '@/logic/rings';
import { weeklyLoad } from '@/logic/load';
import { HealthWorkout } from '@/health/types';

const DAY = 86400000;
const NOW = new Date('2026-12-20T09:00:00').getTime();
let n = 0;
const ex = (id: string, category: ExerciseConfig['category'], focused = true): ExerciseConfig => ({
  id,
  name: id,
  depth: 'top',
  increment: 5,
  category,
  focused,
});
/** Weekly sessions, the last one `lastDaysAgo` days before NOW. */
const weekly = (id: string, lastDaysAgo: number, count = 5, rir?: 0 | 1 | 2 | 3): LiftLog[] =>
  Array.from({ length: count }, (_, i) => ({
    id: `l${n++}`,
    exerciseId: id,
    date: new Date(NOW - (lastDaysAgo + (count - 1 - i) * 7) * DAY).toISOString(),
    topSet: { weight: 100, reps: 5 },
    rir: i === count - 1 ? rir : 1,
    extraSets: [],
  }));

describe('dueLifts', () => {
  it('flags a lift past its usual weekly gap', () => {
    const due = dueLifts([ex('squat', 'legs'), ex('bench', 'chest')], [...weekly('squat', 8), ...weekly('bench', 2)], NOW);
    expect(due.map((d) => d.exercise.id)).toEqual(['squat']);
    expect(dueHeadline(due)).toBe('legs');
  });

  it('gives an extra day of rest after a set to failure', () => {
    const logs = weekly('squat', 7.5, 5, 0);
    expect(dueLifts([ex('squat', 'legs')], logs, NOW)).toEqual([]);
    expect(dueLifts([ex('squat', 'legs')], weekly('squat', 7.5, 5, 1), NOW)).toHaveLength(1);
  });

  it('never ranks a lift above one that was done longer ago', () => {
    // Bench was done 6 days ago but to failure on a short gap; row 10 days ago is "less due" by score.
    const logs = [...weekly('row', 6.5, 5, 0), ...weekly('ohp', 7.2, 5, 3)];
    const due = dueLifts([ex('row', 'back'), ex('ohp', 'shoulders')], logs, NOW);
    // ohp is due (3+ left shortens its rest). row was done after ohp, so it is not pushed ahead of it.
    expect(due.map((d) => d.exercise.id)).toEqual(['ohp']);
  });

  it('includes every focused lift last done before a due lift, oldest first', () => {
    const logs = [...weekly('deadlift', 6.8, 5, 0), ...weekly('curl', 3, 2)];
    // curl has only 2 sessions (default 7-day gap) and isn't due on its own; deadlift isn't either.
    expect(dueLifts([ex('deadlift', 'back'), ex('curl', 'arms')], logs, NOW)).toEqual([]);
    const logs2 = [...weekly('deadlift', 6.8, 5, 0), ...weekly('squat', 8)];
    const due = dueLifts([ex('deadlift', 'back'), ex('squat', 'legs')], logs2, NOW);
    expect(due.map((d) => d.exercise.id)).toEqual(['squat']);
    const logs3 = [...weekly('deadlift', 9, 5, 0), ...weekly('squat', 8)];
    // squat is due; deadlift was done before squat, so it must be included and listed first.
    expect(dueLifts([ex('deadlift', 'back'), ex('squat', 'legs')], logs3, NOW).map((d) => d.exercise.id)).toEqual([
      'deadlift',
      'squat',
    ]);
  });

  it('ignores lifts that are not focused', () => {
    expect(dueLifts([ex('squat', 'legs', false)], weekly('squat', 10), NOW)).toEqual([]);
  });
});


describe('activity rings and weekly load', () => {
  it('compares the last 7 days with your usual week this year', () => {
    // Bench twice a week for 10 weeks.
    const logs = [...weekly('bench', 1, 10), ...weekly('bench', 4, 10)];
    const run = (daysAgo: number, mi: number): HealthWorkout => {
      const t = new Date(NOW - daysAgo * DAY).toISOString();
      return { id: `r${daysAgo}`, kind: 'run', activityName: 'Run', start: t, end: t, durationMin: mi * 9, distanceMi: mi, source: 't' };
    };
    const runs = [run(1, 6), run(9, 3), run(16, 3)];
    const r = activityRings(runs, logs, [], [], NOW);
    expect(r.lifting).toMatchObject({ value: 2, goal: 2, fraction: 1 });
    // 6 mi this week vs 6 mi over the 2 weeks before = 3 a week: a second lap.
    expect(r.running).toMatchObject({ value: 6, goal: 3, fraction: 2 });
  });

  it('starts the average at the first entry, not a year of zeros', () => {
    const l = weeklyLoad([{ t: NOW - 10 * DAY, v: 100 }, { t: NOW - 2 * DAY, v: 100 }], NOW);
    expect(l).toMatchObject({ week: 100, avg: 100, weeks: 1 });
  });
});
