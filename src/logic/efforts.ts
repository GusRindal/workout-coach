import { ExerciseConfig, LiftLog, loadOffset, Profile, SetEntry } from '@/data/types';
import { HealthWorkout, RoutePoint } from '@/health/types';
import { estimatedOneRepMax } from './progression';

// Best efforts: the records shown as medals. Each one points back to the
// workout it came from.

const MI_PER_M = 1 / 1609.344;

/** Straight-line distance between two GPS points, in miles. */
export function haversineMi(a: RoutePoint, b: RoutePoint): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h)) * MI_PER_M;
}

/** Faster than this (about 3:50 a mile) between two GPS points is a GPS jump, not running. */
const MAX_RUN_MPS = 7;

/** Drops GPS points that jump faster than anyone runs, and points out of time order. */
export function cleanRoute(route: RoutePoint[]): RoutePoint[] {
  const out: RoutePoint[] = [];
  for (const p of route) {
    const prev = out[out.length - 1];
    if (!prev) {
      out.push(p);
      continue;
    }
    const sec = (p.t - prev.t) / 1000;
    if (sec <= 0) continue;
    const mps = haversineMi(prev, p) / MI_PER_M / sec;
    if (mps <= MAX_RUN_MPS) out.push(p);
  }
  return out;
}

/**
 * Fastest time (seconds) to cover `miles` anywhere inside a route, e.g. the
 * fastest mile in the middle of a 10-mile run. Undefined if the route is
 * shorter than that. With `totalMi` (the watch's distance for the run), the
 * GPS distances are scaled to match it, since raw GPS tends to overcount.
 */
export function fastestSegment(raw: RoutePoint[], miles: number, totalMi?: number): number | undefined {
  const route = cleanRoute(raw);
  if (route.length < 2) return undefined;
  const cum = [0];
  for (let i = 1; i < route.length; i++) cum.push(cum[i - 1] + haversineMi(route[i - 1], route[i]));
  const gps = cum[cum.length - 1];
  if (totalMi && gps > 0) {
    const k = totalMi / gps;
    for (let i = 0; i < cum.length; i++) cum[i] *= k;
  }
  if (cum[cum.length - 1] < miles) return undefined;
  let best = Infinity;
  let j = 0;
  for (let i = 0; i < route.length; i++) {
    if (j <= i) j = i + 1;
    while (j < route.length && cum[j] - cum[i] < miles) j++;
    if (j >= route.length) break;
    // Interpolate the exact moment the distance reaches `miles`.
    const over = cum[j] - cum[i] - miles;
    const seg = cum[j] - cum[j - 1];
    const tEnd = route[j].t - (seg > 0 ? (over / seg) * (route[j].t - route[j - 1].t) : 0);
    best = Math.min(best, (tEnd - route[i].t) / 1000);
  }
  return Number.isFinite(best) ? best : undefined;
}

export interface LiftMedal {
  exerciseId: string;
  name: string;
  bestE1rm?: { value: number; log: LiftLog };
  heaviest?: { set: SetEntry; log: LiftLog };
  /** Most reps at each weight, keeping only sets nothing else beats on both weight and reps */
  repRecords: { set: SetEntry; log: LiftLog }[];
}

export function liftMedals(exercises: ExerciseConfig[], logs: LiftLog[], profile: Pick<Profile, 'bodyWeight'>): LiftMedal[] {
  return exercises
    .map((ex) => {
      const off = loadOffset(ex, profile);
      const mine = logs.filter((l) => l.exerciseId === ex.id);
      const medal: LiftMedal = { exerciseId: ex.id, name: ex.name, repRecords: [] };
      const all: { set: SetEntry; log: LiftLog }[] = mine.flatMap((log) => [log.topSet, ...log.extraSets].map((set) => ({ set, log })));
      for (const x of all) {
        const e = estimatedOneRepMax(x.set, off);
        if (!medal.bestE1rm || e > medal.bestE1rm.value) medal.bestE1rm = { value: Math.round(e), log: x.log };
        if (!medal.heaviest || x.set.weight > medal.heaviest.set.weight) medal.heaviest = x;
      }
      // Pareto front: a set is a rep record unless another set has at least as much weight and more reps (or more weight and as many).
      const front = all.filter(
        (a) =>
          !all.some(
            (b) =>
              (b.set.weight >= a.set.weight && b.set.reps > a.set.reps) || (b.set.weight > a.set.weight && b.set.reps >= a.set.reps)
          )
      );
      const seen = new Set<string>();
      medal.repRecords = front
        .sort((a, b) => b.set.weight - a.set.weight || a.log.date.localeCompare(b.log.date))
        .filter((a) => {
          const k = `${a.set.weight}x${a.set.reps}`;
          if (seen.has(k)) return false;
          seen.add(k);
          return true;
        })
        .slice(0, 5);
      return medal;
    })
    .filter((m) => m.bestE1rm);
}

export interface RunMedal {
  key: string;
  label: string;
  /** "7:12", "11.1 mi" */
  value: string;
  workout: HealthWorkout;
}

const clock = (sec: number) => {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.round(sec % 60);
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`;
};

/** Running records. `segments` holds fastest mile and 5K per run, from GPS routes (filled in as they load). */
export function runMedals(
  workouts: HealthWorkout[],
  segments: Record<string, { mile?: number; k5?: number }>
): RunMedal[] {
  const runs = workouts.filter((w) => w.kind === 'run' && (w.distanceMi ?? 0) > 0.2);
  const out: RunMedal[] = [];
  const best = <T>(xs: T[], score: (x: T) => number | undefined) => {
    let b: T | undefined;
    let bs = Infinity;
    for (const x of xs) {
      const s = score(x);
      if (s != null && s < bs) {
        bs = s;
        b = x;
      }
    }
    return b ? { x: b, s: bs } : undefined;
  };
  // A split much faster than the run's own average pace (or than world-record
  // pace) is bad GPS, not a record.
  const plausible = (w: HealthWorkout, sec: number | undefined, miles: number, floor: number) => {
    if (sec == null || sec < floor) return undefined;
    const avgPerMile = (w.durationMin * 60) / (w.distanceMi ?? 1);
    return sec / miles >= avgPerMile * 0.7 ? sec : undefined;
  };
  const mile = best(runs, (w) => plausible(w, segments[w.id]?.mile, 1, 220));
  if (mile) out.push({ key: 'mile', label: 'Fastest mile', value: clock(mile.s), workout: mile.x });
  const k5 = best(runs, (w) => plausible(w, segments[w.id]?.k5, 3.106856, 12 * 60 + 30));
  if (k5) out.push({ key: '5k', label: 'Fastest 5K', value: clock(k5.s), workout: k5.x });
  const longest = best(runs, (w) => -(w.distanceMi ?? 0));
  if (longest) out.push({ key: 'long', label: 'Longest run', value: `${longest.x.distanceMi} mi`, workout: longest.x });
  const pace = best(
    runs.filter((w) => (w.distanceMi ?? 0) >= 1),
    (w) => (w.durationMin * 60) / (w.distanceMi ?? 1)
  );
  if (pace) out.push({ key: 'pace', label: 'Fastest average pace', value: `${clock(pace.s)} /mi`, workout: pace.x });
  return out;
}

/** Seconds per mile → "7:45" */
export const formatClock = clock;
