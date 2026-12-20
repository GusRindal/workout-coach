import { DEFAULT_PROFILE, LiftLog, Profile, Rir, SetEntry } from '@/data/types';
import { suggestNextTopSet } from '@/logic/progression';
import { detectPRs, platesPerSide, startOfWeek, weeklyRecap } from '@/logic/records';
import { effortE1rm, fitTrend, liftInsight, pointWeight } from '@/logic/trend';

// Tests for effort, phase and safety rules, the personal trend model, records,
// the weekly recap and plate math. See docs/DECISIONS.md for the rules.

let n = 0;
const DAY = 86400000;
const NOW = new Date('2026-12-16T20:00:00.000Z').getTime();

function log(date: string | number, topSet: SetEntry, rir?: Rir, exerciseId = 'bench'): LiftLog {
  const iso = typeof date === 'number' ? new Date(date).toISOString() : date;
  return { id: `l${n++}`, exerciseId, date: iso, topSet, rir, extraSets: [] };
}

/** Weekly sessions ending `endDaysAgo` before NOW, oldest first. */
function weekly(sets: SetEntry[], endDaysAgo = 1): LiftLog[] {
  return sets.map((s, i) => log(NOW - (endDaysAgo + (sets.length - 1 - i) * 7) * DAY, s));
}

const profile = (p: Partial<Profile> = {}): Profile => ({ ...DEFAULT_PROFILE, onboarded: true, ...p });

describe('suggestNextTopSet with effort, phase and safety rules', () => {
  const last = (s: SetEntry, rir?: Rir) => [log('2026-12-10T17:00:00Z', s, rir)];

  it('matches a max-effort top set instead of adding', () => {
    expect(suggestNextTopSet(last({ weight: 225, reps: 5 }, 0), 5).target).toEqual({ weight: 225, reps: 5 });
  });

  it('adds weight at the same reps when there were 2+ reps left', () => {
    expect(suggestNextTopSet(last({ weight: 225, reps: 5 }, 2), 5).target).toEqual({ weight: 230, reps: 5 });
    expect(suggestNextTopSet(last({ weight: 225, reps: 5 }, 3), 5).target).toEqual({ weight: 230, reps: 5 });
  });

  it('uses normal double progression with 1 rep left', () => {
    expect(suggestNextTopSet(last({ weight: 225, reps: 5 }, 1), 5).target).toEqual({ weight: 225, reps: 6 });
  });

  it('holds on a cut unless the last set was easy', () => {
    expect(suggestNextTopSet(last({ weight: 225, reps: 5 }), 5, 'good', 'cut').target).toEqual({ weight: 225, reps: 5 });
    expect(suggestNextTopSet(last({ weight: 225, reps: 5 }, 2), 5, 'good', 'cut').target).toEqual({ weight: 225, reps: 6 });
  });

  it('suggests about 90% on a deload, rounded to the increment', () => {
    expect(suggestNextTopSet(last({ weight: 225, reps: 5 }), 5, 'good', 'deload').target).toEqual({ weight: 205, reps: 5 });
  });

  it('gives no target while injured', () => {
    expect(suggestNextTopSet(last({ weight: 225, reps: 5 }), 5, 'good', 'injured').target).toBeNull();
  });

  it('never suggests a jump over 10% of the last weight', () => {
    // 10 lb on a 40 lb curl is 25%, so it adds a rep instead.
    expect(suggestNextTopSet(last({ weight: 40, reps: 8 }), 10).target).toEqual({ weight: 40, reps: 9 });
    expect(suggestNextTopSet(last({ weight: 40, reps: 5 }, 3), 10).target).toEqual({ weight: 40, reps: 6 });
  });

  it('lets low recovery win over an easy last set', () => {
    expect(suggestNextTopSet(last({ weight: 225, reps: 5 }, 3), 5, 'low').target).toEqual({ weight: 225, reps: 5 });
  });
});

describe('effort-adjusted e1RM and point weights', () => {
  it('counts reps left as extra reps', () => {
    expect(effortE1rm(log(NOW, { weight: 300, reps: 8 }, 2))).toBeCloseTo(400);
    expect(effortE1rm(log(NOW, { weight: 300, reps: 10 }))).toBeCloseTo(400);
  });

  it('halves the weight of sets over 10 reps', () => {
    expect(pointWeight(log(NOW, { weight: 100, reps: 10 }))).toBe(1);
    expect(pointWeight(log(NOW, { weight: 100, reps: 11 }))).toBe(0.5);
  });
});

describe('fitTrend', () => {
  it('needs 3 points', () => {
    expect(fitTrend(weekly([{ weight: 200, reps: 5 }, { weight: 205, reps: 5 }]))).toBeNull();
  });

  it('finds a steady weekly rate with almost no noise', () => {
    const f = fitTrend(weekly([200, 202, 204, 206, 208].map((weight) => ({ weight, reps: 5 }))))!;
    expect(f.rate).toBeGreaterThan(0.0085);
    expect(f.rate).toBeLessThan(0.011);
    expect(f.noise).toBeLessThan(0.001);
  });
});

describe('liftInsight', () => {
  const climbing = weekly([200, 203, 206, 209, 212, 215, 218, 221].map((weight) => ({ weight, reps: 5 })));
  const flat = weekly([...[200, 205, 210, 215].map((weight) => ({ weight, reps: 5 })), ...Array(4).fill({ weight: 215, reps: 5 })]);

  it('says new with too little history', () => {
    expect(liftInsight(climbing.slice(-2), profile(), NOW).status).toBe('new');
  });

  it('calls a steady climb progressing', () => {
    expect(liftInsight(climbing, profile(), NOW).status).toBe('progressing');
  });

  it('calls 4 flat weeks stalled when the phase expects progress', () => {
    expect(liftInsight(flat, profile({ phase: 'bulk' }), NOW).status).toBe('stalled');
  });

  it('calls the same 4 flat weeks holding on a cut', () => {
    const r = liftInsight(flat, profile({ phase: 'cut' }), NOW);
    expect(r.status).toBe('holding');
    expect(r.message).toContain('deficit');
  });

  it('switches judgement off on a deload or injury', () => {
    expect(liftInsight(flat, profile({ phase: 'deload' }), NOW).status).toBe('paused');
    expect(liftInsight(flat, profile({ phase: 'injured' }), NOW).status).toBe('paused');
  });

  it('flags a clear drop', () => {
    const dropping = weekly([220, 220, 220, 220, 215, 208, 200, 192].map((weight) => ({ weight, reps: 5 })));
    expect(liftInsight(dropping, profile(), NOW).status).toBe('dropping');
  });

  it('does not call a single bad day a stall', () => {
    const oneBad = [...climbing.slice(0, -1), log(NOW - DAY, { weight: 205, reps: 5 })];
    expect(liftInsight(oneBad, profile(), NOW).status).not.toBe('stalled');
  });
});

describe('detectPRs', () => {
  const prev = [log('2026-12-01T17:00:00Z', { weight: 225, reps: 5 }), log('2026-12-05T17:00:00Z', { weight: 230, reps: 3 })];

  it('never calls the first log of a lift a record', () => {
    expect(detectPRs(log('2026-12-10T17:00:00Z', { weight: 500, reps: 5 }), [])).toEqual([]);
  });

  it('finds an e1RM record and a rep record', () => {
    expect(detectPRs(log('2026-12-10T17:00:00Z', { weight: 225, reps: 6 }), prev)).toEqual(['e1rm', 'reps']);
  });

  it('finds a heaviest-weight record without an e1RM record', () => {
    expect(detectPRs(log('2026-12-10T17:00:00Z', { weight: 235, reps: 1 }), prev)).toEqual(['weight']);
  });

  it('ignores other lifts', () => {
    expect(detectPRs(log('2026-12-10T17:00:00Z', { weight: 100, reps: 5 }, undefined, 'curl'), prev)).toEqual([]);
  });
});

describe('weeklyRecap', () => {
  const now = new Date(2026, 11, 16, 20); // Wednesday Dec 16, local time
  const at = (y: number, m: number, d: number, s: SetEntry) => log(new Date(y, m, d, 17).toISOString(), s);

  it('starts weeks on Monday', () => {
    expect(startOfWeek(now).getDate()).toBe(14);
  });

  it('counts sessions this week and the week streak', () => {
    const logs = [
      at(2026, 11, 1, { weight: 200, reps: 5 }),
      at(2026, 11, 8, { weight: 205, reps: 5 }),
      at(2026, 11, 14, { weight: 210, reps: 5 }),
      at(2026, 11, 16, { weight: 215, reps: 5 }),
    ];
    const r = weeklyRecap(logs, now);
    expect(r.sessionsThisWeek).toBe(2);
    expect(r.weekStreak).toBe(3);
    expect(r.prsThisWeek).toBe(2);
  });

  it('keeps the streak alive early in a week with no session yet', () => {
    const logs = [at(2026, 11, 3, { weight: 200, reps: 5 }), at(2026, 11, 10, { weight: 205, reps: 5 })];
    expect(weeklyRecap(logs, now).weekStreak).toBe(2);
  });
});

describe('platesPerSide', () => {
  it('loads standard plates heaviest first', () => {
    expect(platesPerSide(225)).toEqual([45, 45]);
    expect(platesPerSide(185)).toEqual([45, 25]);
    expect(platesPerSide(140)).toEqual([45, 2.5]);
  });

  it('is empty for just the bar and null below the bar or for odd weights', () => {
    expect(platesPerSide(45)).toEqual([]);
    expect(platesPerSide(40)).toBeNull();
    expect(platesPerSide(226)).toBeNull();
  });
});
