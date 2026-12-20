import { LiftLog, WeeklyGoals, WorkoutType } from '@/data/types';
import { ActivityDay, HealthWorkout } from '@/health/types';
import { buildFeed } from './feed';
import { Load, runMiles, sessionLoad, weeklyLoad } from './load';

// Three rings over the past 7 days (rolling), each against a weekly goal you
// set or, if you haven't, your own weekly average over the past year:
//
//   Lifting  = lifting sessions this week ÷ your usual sessions per week
//   Running  = miles this week ÷ your usual miles per week
//   Activity = active calories this week ÷ your usual (calories burned by
//              moving, on top of what your body burns at rest)
//
// A ring closes when this week matches your usual week. Past 100% it starts
// a second lap.

export interface Ring {
  value: number;
  /** Your own goal if you set one, else your usual week */
  goal: number;
  /** Your usual week */
  usual: number;
  /** True when goal is one you typed in */
  custom: boolean;
  /** value ÷ goal, can go over 1 */
  fraction: number;
}

export interface Rings {
  lifting: Ring;
  running: Ring;
  activity: Ring;
}

const fromLoad = (l: Load, mine?: number): Ring => {
  const custom = mine != null && mine > 0;
  const goal = custom ? mine : l.avg;
  return { value: l.week, goal, usual: l.avg, custom, fraction: goal > 0 ? l.week / goal : l.week > 0 ? 1 : 0 };
};

export function activityRings(
  workouts: HealthWorkout[],
  logs: LiftLog[],
  types: WorkoutType[],
  activity: ActivityDay[],
  now = Date.now(),
  goals: WeeklyGoals = {}
): Rings {
  const lifting = buildFeed(workouts, logs, types)
    .filter((i) => i.kind === 'strength')
    .map((i) => new Date(i.date).getTime());
  const active = weeklyLoad(
    activity.filter((d) => d.activeKcal != null).map((d) => ({ t: new Date(`${d.date}T12:00:00`).getTime(), v: d.activeKcal! })),
    now
  );
  return {
    lifting: fromLoad(sessionLoad(lifting, now), goals.sessions),
    running: fromLoad(runMiles(workouts, now), goals.miles),
    activity: fromLoad({ ...active, week: Math.round(active.week), avg: Math.round(active.avg) }, goals.activeKcal),
  };
}
