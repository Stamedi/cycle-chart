import { describe, it, expect } from 'vitest';
import { zoomStep, pinchDir, swipeDir, fitCol } from '../src/ui/gestures.js';

describe('zoomStep', () => {
  it('moves one level in and out', () => {
    expect(zoomStep('year', 1)).toBe('month');
    expect(zoomStep('month', 1)).toBe('week');
    expect(zoomStep('week', 1)).toBe('chart');
    expect(zoomStep('chart', -1)).toBe('week');
    expect(zoomStep('month', -1)).toBe('year');
  });
  it('stays put at either end', () => {
    expect(zoomStep('chart', 1)).toBe('chart');
    expect(zoomStep('year', -1)).toBe('year');
  });
});

describe('pinchDir', () => {
  it('spreading fingers zooms in, closing zooms out', () => {
    expect(pinchDir(100, 130)).toBe(1);
    expect(pinchDir(100, 75)).toBe(-1);
  });
  it('ignores small changes and bad input', () => {
    expect(pinchDir(100, 110)).toBe(0);
    expect(pinchDir(100, 90)).toBe(0);
    expect(pinchDir(0, 50)).toBe(0);
  });
});

describe('swipeDir', () => {
  it('a quick sideways swipe goes next (left) or previous (right)', () => {
    expect(swipeDir(-120, 10, 250)).toBe(1);
    expect(swipeDir(120, -10, 250)).toBe(-1);
  });
  it('ignores short, slow or mostly vertical moves', () => {
    expect(swipeDir(-40, 0, 200)).toBe(0);
    expect(swipeDir(-120, 100, 200)).toBe(0);
    expect(swipeDir(-120, 0, 1200)).toBe(0);
  });
});

describe('fitCol', () => {
  it('fits a whole cycle across a landscape phone', () => {
    expect(fitCol(844, 100, 32)).toBe(23);
    expect(fitCol(844, 100, 32) * 32).toBeLessThanOrEqual(744);
  });
  it('never goes below the minimum', () => {
    expect(fitCol(400, 100, 60)).toBe(14);
  });
});
