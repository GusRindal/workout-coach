import { DEFAULT_WORKOUTS, LiftLog } from '@/data/types';
import { HealthWorkout, RoutePoint } from '@/health/types';
import { consistency } from '@/logic/consistency';
import { fastestSegment, liftMedals, runMedals } from '@/logic/efforts';
import { buildFeed, inferType } from '@/logic/feed';

const NOW = new Date('2026-12-20T09:00:00').getTime();
const DAY = 86400000;
const log = (id: string, exerciseId: string, daysAgo: number, weight: number, reps: number, extra: [number, number][] = []): LiftLog => ({
  id,
  exerciseId,
  date: new Date(NOW - daysAgo * DAY).toISOString(),
  topSet: { weight, reps },
  extraSets: extra.map(([w, r]) => ({ weight: w, reps: r })),
});

describe('workout types and feed', () => {
  it('names a session after the workout type that covers its lifts', () => {
    expect(inferType(['squat', 'rdl'], DEFAULT_WORKOUTS)?.name).toBe('Leg day');
    expect(inferType(['squat', 'bench', 'deadlift'], DEFAULT_WORKOUTS)?.name).toBe('Full body');
    expect(inferType([], DEFAULT_WORKOUTS)).toBeUndefined();
  });

  it('builds one item per Health workout plus days of hand-logged lifts', () => {
    const w: HealthWorkout = { id: 'w1', kind: 'run', activityName: 'Outdoor Run', start: new Date(NOW - DAY).toISOString(), end: '', durationMin: 40, source: 't' };
    const feed = buildFeed([w], [log('a', 'squat', 2, 225, 5), log('b', 'rdl', 2, 185, 8)], DEFAULT_WORKOUTS);
    expect(feed.map((i) => i.title)).toEqual(['Outdoor Run', 'Leg day']);
  });

  it('marks which of the last 7 days each kind of workout was done', () => {
    const feed = buildFeed([], [log('a', 'squat', 1, 225, 5), log('b', 'squat', 8, 225, 5), log('c', 'squat', 15, 225, 5)], DEFAULT_WORKOUTS);
    const [legs] = consistency(feed, NOW);
    expect(legs.label).toBe('Leg day');
    expect(legs.days.filter(Boolean)).toHaveLength(1);
    expect(legs.week).toBe(1);
    expect(legs.usual).toBe(1);
  });
});

describe('best efforts', () => {
  it('keeps rep records that nothing beats on both weight and reps', () => {
    const logs = [log('a', 'dbbench', 3, 80, 6, [[75, 8], [70, 8]]), log('b', 'dbbench', 10, 85, 3, [[80, 5]])];
    const [m] = liftMedals([{ id: 'dbbench', name: 'Dumbbell Bench', depth: 'top', increment: 5 }], logs, {});
    expect(m.repRecords.map((r) => `${r.set.weight}x${r.set.reps}`)).toEqual(['85x3', '80x6', '75x8']);
    expect(m.heaviest?.set.weight).toBe(85);
  });

  it('finds the fastest mile inside a longer run', () => {
    // 3 miles due north along a meridian: 9:00, then 7:00, then 9:00 per mile.
    const perMileDeg = 1 / 69.05;
    const route: RoutePoint[] = [];
    const paces = [540, 420, 540];
    let t = 0;
    for (let mile = 0; mile < 3; mile++) {
      for (let k = 0; k < 20; k++) {
        route.push({ lat: (mile + k / 20) * perMileDeg, lon: 0, t: t * 1000 });
        t += paces[mile] / 20;
      }
    }
    route.push({ lat: 3 * perMileDeg, lon: 0, t: t * 1000 });
    const best = fastestSegment(route, 1)!;
    expect(best).toBeGreaterThan(415);
    expect(best).toBeLessThan(425);
  });

  it('points each running record at its workout', () => {
    const run = (id: string, mi: number, min: number): HealthWorkout => ({ id, kind: 'run', activityName: 'Run', start: '2026-12-01T08:00:00Z', end: '', durationMin: min, distanceMi: mi, source: 't' });
    const medals = runMedals([run('a', 11.1, 100), run('b', 3, 22)], { a: { mile: 430 }, b: { mile: 410 } });
    expect(medals.find((m) => m.key === 'mile')?.workout.id).toBe('b');
    expect(medals.find((m) => m.key === 'long')?.workout.id).toBe('a');
  });
});

describe('Dec 20 round 2', () => {
  const { cleanRoute, fastestSegment } = jest.requireActual('../efforts') as typeof import('../efforts');
  const { dotsByDay, monthGrid, monthCounts } = jest.requireActual('../calendar') as typeof import('../calendar');
  const { buildFeed } = jest.requireActual('../feed') as typeof import('../feed');

  test('a GPS jump does not make a 4-minute mile', () => {
    // 2 miles at 9:00/mi heading north, with one point that teleports 0.5 mi ahead and back.
    const pts = Array.from({ length: 201 }, (_, i) => ({ lat: 47 + (i * 0.01) / 69.05, lon: -122, t: i * 5400 }));
    pts[100] = { ...pts[100], lat: pts[100].lat + 0.5 / 69.05 };
    expect(cleanRoute(pts).length).toBe(200);
    const mile = fastestSegment(pts, 1, 2)!;
    expect(mile).toBeGreaterThan(530);
    expect(mile).toBeLessThan(550);
  });

  test('a session can be two workout types; calendar shows a dot for each', () => {
    const types = [
      { id: 'push', name: 'Chest & tris', liftIds: ['bench'] },
      { id: 'shoulders', name: 'Shoulders', liftIds: ['ohp'] },
    ];
    const date = new Date(2026, 11, 14, 18).toISOString();
    const logs = [
      { id: 'a', exerciseId: 'bench', date, topSet: { weight: 200, reps: 5 }, extraSets: [], typeIds: ['push', 'shoulders'] },
      { id: 'b', exerciseId: 'ohp', date, topSet: { weight: 120, reps: 5 }, extraSets: [], typeIds: ['push', 'shoulders'] },
    ];
    const feed = buildFeed([], logs as never, types);
    expect(feed).toHaveLength(1);
    expect(feed[0].title).toBe('Chest & tris + Shoulders');
    const dots = dotsByDay(feed);
    expect(dots.get('2026-12-14')?.map((d) => d.key)).toEqual(['t:push', 't:shoulders']);
    const { sessions, counts } = monthCounts(dots, 2026, 11);
    expect(sessions).toBe(1);
    expect(counts).toHaveLength(2);
    const grid = monthGrid(2026, 11);
    expect(grid[0][0]).toBe(null); // Dec 1 2026 is a Tuesday
    expect(grid[0][1]).toBe('2026-12-01');
  });
});

jest.mock('@react-native-async-storage/async-storage', () => ({ getItem: jest.fn(), setItem: jest.fn(), removeItem: jest.fn() }));

test('old demo history and its starter lifts are wiped once', () => {
  const { migrate } = jest.requireActual('../../data/migrate') as typeof import('../../data/migrate');
  const lift = (id: string) => ({ id, name: id, depth: 'top', increment: 5 });
  const log = (id: string, exerciseId: string) => ({ id, exerciseId, date: '2026-12-01T10:00:00Z', topSet: { weight: 100, reps: 5 }, extraSets: [] });
  const d = migrate({
    logs: [log('demo-x-squat', 'squat'), log('demo-x-bench', 'bench'), log('log-1', 'bench')],
    settings: { exercises: [lift('squat'), lift('bench'), lift('pushdown')] } as never,
  } as never);
  expect(d.logs.map((l) => l.id)).toEqual(['log-1']);
  expect(d.settings.exercises.map((e) => e.id)).toEqual(['bench', 'pushdown']);
  // Already cleaned: a lift named squat logged later is left alone.
  const again = migrate({ ...d, logs: [log('demo-y', 'squat')] });
  expect(again.logs).toHaveLength(1);
});

test('log screen offers recently logged lifts first, then tracked ones', () => {
  const { recentFirst } = jest.requireActual('../liftOrder') as typeof import('../liftOrder');
  const ex = (id: string) => ({ id, name: id, depth: 'top' as const, increment: 5 });
  const lifts = ['a', 'b', 'c', 'd', 'e'].map(ex);
  const log = (exerciseId: string, date: string) => ({ id: date, exerciseId, date, topSet: { weight: 1, reps: 1 }, extraSets: [] });
  const order = recentFirst(lifts, [log('c', '2026-12-01'), log('e', '2026-12-10'), log('c', '2026-11-01')], [ex('d'), ex('b')]);
  expect(order.map((e) => e.id)).toEqual(['e', 'c', 'd', 'b', 'a']);
});

test('your own weekly goal replaces "usual" on a ring', () => {
  const { activityRings } = jest.requireActual('../rings') as typeof import('../rings');
  const now = new Date('2026-12-20T12:00:00Z').getTime();
  const runs = [1, 3].map((d) => ({ id: `r${d}`, kind: 'run', activityName: 'Run', start: new Date(now - d * 86400000).toISOString(), end: '', durationMin: 30, distanceMi: 3 }));
  const r = activityRings(runs as never, [], [], [], now, { miles: 12 });
  expect(r.running.custom).toBe(true);
  expect(r.running.goal).toBe(12);
  expect(r.running.fraction).toBe(0.5);
  expect(activityRings(runs as never, [], [], [], now).running.custom).toBe(false);
});
