import { migrate } from '@/data/AppData';
import { formatWeight, LiftLog, phaseFromCalories, SetEntry } from '@/data/types';
import { HealthWorkout } from '@/health/types';
import { estimatedOneRepMax, suggestNextTopSet } from '@/logic/progression';
import { cardioWeek, detectPRs, weeklyRecap } from '@/logic/records';
import { toSet } from '@/ui/setInput';

// Bodyweight and assisted lifts, calorie slider, recap from Health workouts,
// cardio goal and data migration.

jest.mock('@react-native-async-storage/async-storage', () => ({ getItem: jest.fn(), setItem: jest.fn() }));
jest.mock('@/health', () => ({ health: { name: 'test' }, usingRealHealthData: false }));
jest.mock('@/system/phone', () => ({ startWorkoutWatcher: jest.fn() }));

let n = 0;
const log = (date: string, topSet: SetEntry, rir?: 0 | 1 | 2 | 3): LiftLog => ({
  id: `b${n++}`,
  exerciseId: 'pullup',
  date,
  topSet,
  rir,
  extraSets: [],
});
const workout = (start: string, kind: HealthWorkout['kind'], durationMin = 60, id = `w${n++}`): HealthWorkout => ({
  id,
  kind,
  activityName: kind,
  start,
  end: start,
  durationMin,
  source: 'test',
});

describe('bodyweight and assisted lifts', () => {
  it('adds body weight to the load, so less assistance is a higher e1RM', () => {
    expect(estimatedOneRepMax({ weight: -40, reps: 1 }, 180)).toBe(140);
    expect(estimatedOneRepMax({ weight: -30, reps: 5 }, 180)).toBeGreaterThan(estimatedOneRepMax({ weight: -40, reps: 5 }, 180));
  });

  it('suggests less assistance after an easy assisted set', () => {
    const s = suggestNextTopSet([log('2026-12-10T17:00:00Z', { weight: -40, reps: 6 }, 2)], 5, 'good', 'maintain', {
      offset: 180,
      fmt: (w) => formatWeight(w, { id: 'pullup', name: 'Pull-up', depth: 'top', increment: 5, equipment: 'bodyweight' }),
    });
    expect(s.target).toEqual({ weight: -35, reps: 6 });
    expect(s.message).toContain('BW −35');
  });

  it('counts a set with less assistance as a record', () => {
    const before = [log('2026-12-01T17:00:00Z', { weight: -40, reps: 6 })];
    expect(detectPRs(log('2026-12-08T17:00:00Z', { weight: -30, reps: 6 }), before, 180)).toContain('e1rm');
  });

  it('accepts negative weights from the form', () => {
    expect(toSet('-40', '6')).toEqual({ weight: -40, reps: 6 });
    expect(toSet('-', '6')).toBeNull();
    expect(toSet('0', '8')).toEqual({ weight: 0, reps: 8 });
  });

  it('formats added and assisted weight', () => {
    const ex = { id: 'dip', name: 'Dip', depth: 'top' as const, increment: 5, equipment: 'bodyweight' as const };
    expect(formatWeight(25, ex)).toBe('BW +25');
    expect(formatWeight(-40, ex)).toBe('BW −40');
    expect(formatWeight(0, ex)).toBe('BW');
    expect(formatWeight(225)).toBe('225');
  });
});

describe('calorie slider', () => {
  it('maps calories to an eating phase with a band around even', () => {
    expect(phaseFromCalories(0)).toBe('maintain');
    expect(phaseFromCalories(150)).toBe('maintain');
    expect(phaseFromCalories(300)).toBe('bulk');
    expect(phaseFromCalories(-500)).toBe('cut');
  });

  it('migrates an old phase choice to a slider value', () => {
    const m = migrate({ settings: { profile: { phase: 'cut' } } } as never);
    expect(m.settings.profile.calorieBalance).toBe(-400);
    expect(m.settings.profile.cardioGoalMin).toBe(150);
    expect(m.settings.chartRange).toBe('3m');
  });

  it('upgrades old saved lifts with equipment and new names', () => {
    const m = migrate({
      settings: { exercises: [{ id: 'pullup', name: 'Weighted Pull-up', depth: 'top', increment: 5 }] },
    } as never);
    expect(m.settings.exercises[0]).toMatchObject({ name: 'Pull-up', equipment: 'bodyweight' });
  });
});

describe('weekly recap from Apple Health', () => {
  const now = new Date('2026-12-17T20:00:00'); // Thursday

  it('counts strength workouts and runs that were never logged', () => {
    const w = [workout('2026-12-15T17:00:00', 'strength'), workout('2026-12-16T17:00:00', 'strength'), workout('2026-12-16T08:00:00', 'run')];
    const r = weeklyRecap([], now, w);
    // Two lifting sessions and a run.
    expect(r.sessionsThisWeek).toBe(3);
    expect(r.weekStreak).toBe(1);
  });

  it('does not count a logged workout twice', () => {
    const w = workout('2026-12-15T17:00:00', 'strength', 60, 'wA');
    const l = { ...log('2026-12-15T17:00:00', { weight: 225, reps: 5 }), workoutId: 'wA' };
    expect(weeklyRecap([l], now, [w]).sessionsThisWeek).toBe(1);
  });
});

describe('cardio week', () => {
  const now = new Date('2026-12-17T20:00:00');

  it('adds up cardio minutes since Monday and ignores strength', () => {
    const w = [
      workout('2026-12-15T07:00:00', 'run', 30),
      workout('2026-12-16T07:00:00', 'cardio', 45),
      workout('2026-12-16T17:00:00', 'strength', 60),
      workout('2026-12-12T07:00:00', 'run', 40), // last week
    ];
    expect(cardioWeek(w, 150, now)).toMatchObject({ minutes: 75, sessions: 2, goal: 150 });
  });

  it('counts the streak of weeks that hit the goal', () => {
    const w = [
      workout('2026-12-09T07:00:00', 'run', 160), // last week
      workout('2026-12-02T07:00:00', 'cycle', 150), // two weeks ago
      workout('2026-11-25T07:00:00', 'run', 20), // three weeks ago, missed
    ];
    expect(cardioWeek(w, 150, now).streak).toBe(2);
  });
});
