import { describe, it, expect } from 'vitest';
import { otherPeak, suggestNewCycle } from '../src/logic/rules.js';

const state = (days, cycles = ['2026-11-06', '2026-12-08']) => ({ cycles, days });

describe('otherPeak', () => {
  it('finds a peak elsewhere in the same cycle', () => {
    expect(otherPeak(state({ '2026-11-23': { peak: true } }), '2026-11-25')).toBe('2026-11-23');
  });
  it('ignores the day itself', () => {
    expect(otherPeak(state({ '2026-11-23': { peak: true } }), '2026-11-23')).toBeNull();
  });
  it('ignores peaks in other cycles', () => {
    const s = state({ '2026-11-23': { peak: true }, '2026-12-20': { peak: true } });
    expect(otherPeak(s, '2026-12-21')).toBe('2026-12-20');
    expect(otherPeak(s, '2026-12-07')).toBe('2026-11-23');
    expect(otherPeak(state({ '2026-11-23': { peak: true } }), '2026-12-10')).toBeNull();
  });
  it('returns null before the first cycle', () => {
    expect(otherPeak(state({ '2026-11-23': { peak: true } }), '2026-10-01')).toBeNull();
  });
});

describe('suggestNewCycle', () => {
  const s = state({}, ['2026-11-06']);
  it('suggests for light flow or heavier from CD 11 on', () => {
    expect(suggestNewCycle(s, '2026-11-16', 'light')).toBe(true); // 10 days after start
    expect(suggestNewCycle(s, '2026-12-07', 'heavy')).toBe(true);
  });
  it('not before 10 days into the cycle', () => {
    expect(suggestNewCycle(s, '2026-11-15', 'heavy')).toBe(false);
  });
  it('not for spotting or none', () => {
    expect(suggestNewCycle(s, '2026-12-07', 'spotting')).toBe(false);
    expect(suggestNewCycle(s, '2026-12-07', 'none')).toBe(false);
  });
  it('not when the day is already a cycle start', () => {
    expect(suggestNewCycle(state({}, ['2026-11-06', '2026-12-07']), '2026-12-07', 'medium')).toBe(false);
  });
  it('only once per bleed: not when the day before had real flow', () => {
    expect(suggestNewCycle(state({ '2026-12-06': { period: 'light' } }, ['2026-11-06']), '2026-12-07', 'medium')).toBe(false);
    expect(suggestNewCycle(state({ '2026-12-06': { period: 'spotting' } }, ['2026-11-06']), '2026-12-07', 'medium')).toBe(true);
  });
  it('not before the first cycle', () => {
    expect(suggestNewCycle(s, '2026-10-01', 'heavy')).toBe(false);
  });
});
