import { describe, it, expect } from 'vitest';
import { sampleState } from '../src/data/demo.js';
import { analyze } from '../src/logic/cycle.js';
import { add } from '../src/logic/dates.js';

describe('sample data', () => {
  const T0 = '2026-12-08', s = sampleState(T0);

  it('has three cycles, the current one on day 21 today', () => {
    expect(s.cycles).toHaveLength(3);
    expect(add(s.cycles[2], 20)).toBe(T0);
    expect(Object.keys(s.days).every((d) => d <= T0)).toBe(true);
  });

  it('every sample temperature sits on the 0.05 °C grid', () => {
    for (const e of Object.values(s.days)) if (e.temp != null) expect(Math.round(e.temp * 100) % 5).toBe(0);
  });

  it('each cycle shows a peak day and a temperature shift the day after it', () => {
    [[0, 15, 29], [1, 17, 31], [2, 15, null]].forEach(([i, pk, len]) => {
      const a = analyze(s, i, T0);
      expect(a.peak).toBe(pk);
      expect(a.shift && a.shift.first).toBe(pk + 1);
      expect(a.coverline).toBeCloseTo(36.5, 2);
      expect(a.fertEnd).not.toBeNull();
      if (len) expect(a.len).toBe(len);
    });
  });

  it('only one peak day per cycle', () => {
    s.cycles.forEach((c, i) => {
      const end = s.cycles[i + 1] || add(T0, 1);
      expect(Object.keys(s.days).filter((d) => d >= c && d < end && s.days[d].peak)).toHaveLength(1);
    });
  });
});
