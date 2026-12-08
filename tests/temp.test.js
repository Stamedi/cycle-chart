import { describe, it, expect } from 'vitest';
import { roundTemp, stepTemp } from '../src/logic/temp.js';

describe('roundTemp (TCOYF Celsius table)', () => {
  it('36.58–36.60 → 36.60', () => {
    for (const t of [36.6, 36.59, 36.58]) expect(roundTemp(t)).toBe(36.6);
  });
  it('36.53–36.57 → 36.55', () => {
    for (const t of [36.57, 36.56, 36.55, 36.54, 36.53]) expect(roundTemp(t)).toBe(36.55);
  });
  it('36.50–36.52 → 36.50', () => {
    for (const t of [36.52, 36.51, 36.5]) expect(roundTemp(t)).toBe(36.5);
  });
  it('works across whole degrees and for one-decimal readings', () => {
    expect(roundTemp(36.98)).toBe(37);
    expect(roundTemp(37.02)).toBe(37);
    expect(roundTemp(36.7)).toBe(36.7);
    expect(roundTemp(35.97)).toBe(35.95);
  });
});

describe('stepTemp', () => {
  it('steps 0.05 on the grid', () => {
    expect(stepTemp(36.55, 1)).toBe(36.6);
    expect(stepTemp(36.55, -1)).toBe(36.5);
    expect(stepTemp(36.95, 1)).toBe(37);
  });
  it('an off-grid reading steps to the next grid line', () => {
    expect(stepTemp(36.57, 1)).toBe(36.6);
    expect(stepTemp(36.57, -1)).toBe(36.55);
    expect(stepTemp(36.51, -1)).toBe(36.5);
  });
});
