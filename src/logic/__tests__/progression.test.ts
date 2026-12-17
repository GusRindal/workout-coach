import { LiftLog, SetEntry } from '@/data/types';
import { RecoveryDay } from '@/health/types';
import {
  estimatedOneRepMax,
  historyFor,
  isStalled,
  recoveryStatus,
  REP_RANGE,
  suggestNextTopSet,
} from '@/logic/progression';

// Tests for the starting-point rules in docs/DECISIONS.md. If a rule changes on
// purpose, update its test and its DECISIONS.md entry together.

let n = 0;
function log(exerciseId: string, date: string, topSet: SetEntry): LiftLog {
  return { id: `log-${n++}`, exerciseId, date, topSet, extraSets: [] };
}

/** One session per day starting Dec 1, oldest first. */
function history(sets: [number, number][]): LiftLog[] {
  return sets.map(([weight, reps], i) =>
    log('bench', `2026-12-${String(i + 1).padStart(2, '0')}T17:00:00.000Z`, { weight, reps })
  );
}

/** `count` days ending on Dec 31, oldest first, with the same sleep and HRV unless overridden. */
function days(count: number, base: Omit<RecoveryDay, 'date'> = { sleepHours: 7.5, hrvMs: 60 }): RecoveryDay[] {
  return Array.from({ length: count }, (_, i) => ({
    date: `2026-12-${String(31 - count + 1 + i).padStart(2, '0')}`,
    ...base,
  }));
}

function withLast(all: RecoveryDay[], last: Partial<RecoveryDay>): RecoveryDay[] {
  return [...all.slice(0, -1), { ...all[all.length - 1], ...last }];
}

describe('estimatedOneRepMax (Epley)', () => {
  it('is weight × (1 + reps / 30)', () => {
    expect(estimatedOneRepMax({ weight: 225, reps: 5 })).toBeCloseTo(262.5);
    expect(estimatedOneRepMax({ weight: 300, reps: 10 })).toBeCloseTo(400);
  });

  it('is the weight itself for a single', () => {
    expect(estimatedOneRepMax({ weight: 315, reps: 1 })).toBe(315);
  });

  it('lets different rep counts be compared fairly', () => {
    expect(estimatedOneRepMax({ weight: 235, reps: 3 })).toBeLessThan(estimatedOneRepMax({ weight: 225, reps: 5 }));
  });
});

describe('historyFor', () => {
  it('keeps one exercise and sorts it oldest first', () => {
    const logs = [
      log('bench', '2026-12-09T17:00:00.000Z', { weight: 225, reps: 5 }),
      log('squat', '2026-12-08T17:00:00.000Z', { weight: 315, reps: 5 }),
      log('bench', '2026-12-02T17:00:00.000Z', { weight: 220, reps: 5 }),
    ];
    expect(historyFor(logs, 'bench').map((l) => l.date)).toEqual([
      '2026-12-02T17:00:00.000Z',
      '2026-12-09T17:00:00.000Z',
    ]);
  });

  it('does not reorder the array it was given', () => {
    const logs = history([[225, 5], [220, 5]]).reverse();
    const before = logs.map((l) => l.id);
    historyFor(logs, 'bench');
    expect(logs.map((l) => l.id)).toEqual(before);
  });
});

describe('suggestNextTopSet (double progression, 4 to 8 reps)', () => {
  it('has no target the first time', () => {
    expect(suggestNextTopSet([], 5).target).toBeNull();
  });

  it('adds a rep at the same weight below the top of the range', () => {
    expect(suggestNextTopSet(history([[225, 5]]), 5, 'good').target).toEqual({ weight: 225, reps: 6 });
    expect(suggestNextTopSet(history([[225, REP_RANGE.max - 1]]), 5, 'good').target).toEqual({
      weight: 225,
      reps: REP_RANGE.max,
    });
  });

  it('adds the increment and drops to 4 reps at 8 reps', () => {
    expect(suggestNextTopSet(history([[225, 8]]), 5, 'good').target).toEqual({ weight: 230, reps: 4 });
    expect(suggestNextTopSet(history([[315, 8]]), 10, 'good').target).toEqual({ weight: 325, reps: 4 });
  });

  it('also moves up after going past 8 reps', () => {
    expect(suggestNextTopSet(history([[225, 11]]), 5, 'good').target).toEqual({ weight: 230, reps: 4 });
  });

  it('goes from the most recent session only', () => {
    expect(suggestNextTopSet(history([[200, 8], [225, 5]]), 5, 'good').target).toEqual({ weight: 225, reps: 6 });
  });

  it('treats unknown recovery like good recovery', () => {
    expect(suggestNextTopSet(history([[225, 5]]), 5).target).toEqual({ weight: 225, reps: 6 });
  });

  it('matches last time on a low-recovery day, even at the top of the range', () => {
    expect(suggestNextTopSet(history([[225, 5]]), 5, 'low').target).toEqual({ weight: 225, reps: 5 });
    expect(suggestNextTopSet(history([[225, 8]]), 5, 'low').target).toEqual({ weight: 225, reps: 8 });
  });
});

describe('recoveryStatus', () => {
  it('is unknown with fewer than 3 days of data', () => {
    expect(recoveryStatus(days(2)).status).toBe('unknown');
    expect(recoveryStatus(days(3)).status).toBe('good');
  });

  it('is good when sleep and HRV are normal', () => {
    expect(recoveryStatus(days(15)).status).toBe('good');
  });

  it('is low under 6 hours of sleep, and 6 hours exactly is fine', () => {
    expect(recoveryStatus(withLast(days(15), { sleepHours: 5.9 })).status).toBe('low');
    expect(recoveryStatus(withLast(days(15), { sleepHours: 6 })).status).toBe('good');
  });

  it('is low when HRV is more than 15% under the previous 14-day average', () => {
    // Baseline 60 ms, so the cutoff is 51 ms.
    expect(recoveryStatus(withLast(days(15), { hrvMs: 50 })).status).toBe('low');
    expect(recoveryStatus(withLast(days(15), { hrvMs: 51 })).status).toBe('good');
  });

  it('only uses the 14 days before as the HRV baseline', () => {
    // A very high HRV 16 days back must not drag the baseline up.
    const all = days(20);
    all[3] = { ...all[3], hrvMs: 1000 };
    expect(recoveryStatus(withLast(all, { hrvMs: 55 })).status).toBe('good');
  });

  it('skips days with no HRV in the baseline, and ignores HRV when today has none', () => {
    const gaps = days(15).map((d, i) => (i % 2 ? { ...d, hrvMs: undefined } : d));
    expect(recoveryStatus(withLast(gaps, { hrvMs: 50 })).status).toBe('low');
    expect(recoveryStatus(withLast(days(15), { hrvMs: undefined })).status).toBe('good');
  });

  it('judges the given date, not the latest day', () => {
    // Bad night on Dec 31, but the workout being logged was on Dec 30.
    const all = withLast(days(15), { sleepHours: 4 });
    expect(recoveryStatus(all).status).toBe('low');
    expect(recoveryStatus(all, '2026-12-30').status).toBe('good');
  });

  it('gives a reason the user can read', () => {
    expect(recoveryStatus(withLast(days(15), { sleepHours: 5.5 })).reason).toContain('5.5 h');
    expect(recoveryStatus(withLast(days(15), { hrvMs: 40 })).reason).toContain('40 ms');
  });
});

describe('isStalled (no new best e1RM in the last 3 sessions)', () => {
  it('needs at least 5 sessions', () => {
    expect(isStalled(history([[225, 5], [225, 5], [225, 5], [225, 5]]))).toBe(false);
    expect(isStalled(history([[225, 5], [225, 5], [225, 5], [225, 5], [225, 5]]))).toBe(true);
  });

  it('is not stalled when one of the last 3 sessions set a new best', () => {
    expect(isStalled(history([[225, 5], [225, 6], [225, 6], [225, 7], [225, 6]]))).toBe(false);
  });

  it('counts tying the old best as stalled', () => {
    expect(isStalled(history([[225, 5], [225, 7], [225, 6], [225, 7], [225, 6]]))).toBe(true);
  });

  it('compares e1RM, so heavier weight for fewer reps can still be progress', () => {
    // 230 × 4 (e1RM ≈ 260.7) is below 225 × 6 (270), so not a new best.
    expect(isStalled(history([[225, 5], [225, 6], [230, 4], [230, 4], [230, 4]]))).toBe(true);
    // 235 × 4 (≈ 266.3) is still below; 240 × 4 (272) beats it.
    expect(isStalled(history([[225, 5], [225, 6], [230, 4], [235, 4], [240, 4]]))).toBe(false);
  });
});
