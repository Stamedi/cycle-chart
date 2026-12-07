import { describe, it, expect } from 'vitest';
import { analyze, findShift, cycleStats, peakCount, tempCount, cycleIndexFor, cycleDay, validTemp, fertEndReason, fertEndWaiting } from '../src/logic/cycle.js';
import { add } from '../src/logic/dates.js';

/** Build a v2 state with one cycle starting `start` and temps from CD 1. */
function cycleState(temps, { start = '2026-11-06', next = null, peakCd = null, disturbedCds = [] } = {}) {
  const days = {};
  temps.forEach((t, i) => {
    if (t == null) return;
    const d = { temp: t };
    if (disturbedCds.includes(i + 1)) d.tempDisturbed = true;
    days[add(start, i)] = d;
  });
  if (peakCd) (days[add(start, peakCd - 1)] ||= {}).peak = true;
  return { cycles: next ? [start, next] : [start], days };
}

// The brief's example: cycle 16, from CD 1
const CYCLE16 = [
  36.40, 36.60, 36.60, 36.30, 36.10, 36.30, 36.50, 36.70, 36.20, 36.40, 36.20,
  36.70, 36.30, 36.20, 36.30, 36.70, 36.60, 36.30, 36.95, 36.85, 36.75, 36.85,
  37.00, 37.05, 37.00, 36.95, 36.90, 37.00, 36.90, 36.85, 36.80, 36.60,
];

describe('cycle 16 (brief test case)', () => {
  const start = '2026-11-06';
  const s = cycleState(CYCLE16, { start, next: add(start, 32), peakCd: 18 });
  const a = analyze(s, 0, '2026-12-08');

  it('finds the first high on CD 19', () => expect(a.shift.first + 1).toBe(19));
  it('puts the coverline at 36.75', () => expect(a.coverline).toBe(36.75));
  it('confirms on the 4th high, CD 22, because the 3rd is not 0.2 above 36.70', () => expect(a.shift.confirm + 1).toBe(22));
  it('ends the fertile phase on the evening of CD 22', () => expect(a.fertEnd + 1).toBe(22));
  it('reports a 14-day luteal phase for a 32-day cycle', () => {
    expect(a.len).toBe(32);
    expect(a.luteal).toBe(14);
  });
  it('says the 4th high set the fertile-phase end', () => {
    expect(a.shift.nth).toBe(4);
    expect(fertEndReason(a)).toBe('4th high (later than peak +3)');
    expect(fertEndWaiting(a)).toBe(null);
  });
  it('numbers temp count from the first high and peak count 1-2-3 after peak', () => {
    expect(tempCount(a, 18)).toBe(1);
    expect(tempCount(a, 17)).toBe(null);
    expect([17, 18, 19, 20, 21].map((k) => peakCount(a, k))).toEqual(['PK', 1, 2, 3, null]);
  });
});

describe('temperature shift edge cases', () => {
  it('finds no shift with fewer than 6 valid temps before the rise', () => {
    // CD 6 rises after only 5 temps, so it can't be the first high; later days aren't above it
    expect(findShift([36.2, 36.3, 36.2, 36.3, 36.2, 36.9, 36.9, 36.9]).shift).toBe(null);
    expect(findShift([36.2, 36.3, 36.2]).shift).toBe(null);
  });

  it('ignores a disturbed temp inside the 6', () => {
    // CD 4 is a disturbed 37.10 spike; without it the highest of the 6 is 36.40
    const temps = [36.30, 36.20, 36.40, 37.10, 36.30, 36.20, 36.30, 36.70, 36.70, 36.80];
    const s = cycleState(temps, { disturbedCds: [4] });
    const a = analyze(s, 0, '2026-11-20');
    expect(validTemp(s.days['2026-11-09'])).toBe(null);
    expect(a.shift.first + 1).toBe(8);
    expect(a.coverline).toBe(36.45);
    expect(a.shift.confirm + 1).toBe(10); // 3rd high 36.80 ≥ 36.40 + 0.2
  });

  it('a dip at or below the highest of the 6 breaks the run, and the shift is found later', () => {
    const temps = [36.2, 36.3, 36.2, 36.3, 36.2, 36.3, 36.6, 36.3, 36.2, 36.7, 36.7, 36.8];
    const { shift, coverline } = findShift(temps);
    // CD 7 rises but CD 8 dips back; the real shift starts CD 10 over the new 6 (max 36.6)
    expect(shift.first + 1).toBe(10);
    expect(coverline).toBe(36.65);
    expect(shift.confirm + 1).toBe(12) ; // 3rd high 36.8 ≥ 36.6 + 0.2
  });

  it('needs a 4th high when the 3rd is not 0.2 above', () => {
    const base = [36.2, 36.3, 36.2, 36.3, 36.2, 36.3];
    expect(findShift([...base, 36.4, 36.4, 36.4]).shift).toBe(null);
    expect(findShift([...base, 36.4, 36.4, 36.4, 36.35]).shift.confirm).toBe(9);
  });

  it('skips days with no temperature inside the run', () => {
    const { shift } = findShift([36.2, 36.3, 36.2, 36.3, 36.2, 36.3, 36.6, null, 36.6, 36.7]);
    expect(shift.first).toBe(6);
    expect(shift.confirm).toBe(9);
  });
});

describe('fertile phase end', () => {
  const temps = [36.2, 36.3, 36.2, 36.3, 36.2, 36.3, 36.2, 36.3, 36.7, 36.7, 36.8, 36.8];

  it('waits for a peak day when there is none', () => {
    const a = analyze(cycleState(temps), 0, '2026-11-20');
    expect(a.shift).not.toBe(null);
    expect(a.peak).toBe(null);
    expect(a.fertEnd).toBe(null);
  });

  it('uses peak + 3 when peak day comes after the shift', () => {
    const a = analyze(cycleState(temps, { peakCd: 10 }), 0, '2026-11-20');
    expect(a.shift.confirm + 1).toBe(11);
    expect(a.fertEnd + 1).toBe(13); // peak CD 10 + 3
  });

  it('uses the confirmation day when it is later than peak + 3', () => {
    const a = analyze(cycleState(temps, { peakCd: 6 }), 0, '2026-11-20');
    expect(a.fertEnd + 1).toBe(11);
  });

  it('waits for the shift when only a peak day exists', () => {
    const a = analyze(cycleState([36.2, 36.3, 36.2], { peakCd: 2 }), 0, '2026-11-20');
    expect(a.shift).toBe(null);
    expect(a.fertEnd).toBe(null);
  });
});

describe('cycles', () => {
  const cycles = ['2026-01-01', '2026-01-29', '2026-02-28', '2026-03-30'];

  it('finds the cycle and cycle day for a date', () => {
    expect(cycleIndexFor(cycles, '2025-12-31')).toBe(-1);
    expect(cycleIndexFor(cycles, '2026-02-01')).toBe(1);
    expect(cycleDay(cycles, '2026-02-01')).toBe(4);
    expect(cycleDay(cycles, '2025-12-31')).toBe(null);
  });

  it('gives shortest and longest of completed cycles', () => {
    expect(cycleStats(cycles)).toMatchObject({ short: 28, long: 30, n: 3 });
    expect(cycleStats(['2026-01-01'])).toBe(null);
  });

  it('keeps only the last 12 completed cycles in the stats', () => {
    const many = ['2025-01-01'];
    for (let i = 0; i < 14; i++) many.push(add(many[many.length - 1], i === 0 ? 40 : 28));
    expect(cycleStats(many)).toMatchObject({ short: 28, long: 28, n: 12 });
  });

  it('shows an open cycle at least 35 days long and running luteal is null', () => {
    const a = analyze({ cycles: ['2026-12-01'], days: {} }, 0, '2026-12-08');
    expect(a.days.length).toBe(35);
    expect(a.len).toBe(null);
    expect(a.luteal).toBe(null);
  });
});

describe('fertile-phase end wording', () => {
  const start = '2026-11-06';
  it('names peak +3 when it comes later than the confirmation', () => {
    const a = analyze(cycleState(CYCLE16, { start, peakCd: 21 }), 0, '2026-12-08');
    expect(a.fertEnd + 1).toBe(24);
    expect(fertEndReason(a)).toBe('peak +3 (later than the 4th high)');
  });
  it('notes when both fall on the same day', () => {
    const a = analyze(cycleState(CYCLE16, { start, peakCd: 19 }), 0, '2026-12-08');
    expect(fertEndReason(a)).toBe('peak +3 and 4th high on the same day');
  });
  it('says what it is waiting for', () => {
    expect(fertEndWaiting(analyze(cycleState(CYCLE16.slice(0, 15), { start }), 0, '2026-11-20'))).toBe('peak day and temperature shift');
    expect(fertEndWaiting(analyze(cycleState(CYCLE16.slice(0, 15), { start, peakCd: 12 }), 0, '2026-11-20'))).toBe('temperature shift');
    expect(fertEndWaiting(analyze(cycleState(CYCLE16, { start }), 0, '2026-12-08'))).toBe('peak day');
  });
});
