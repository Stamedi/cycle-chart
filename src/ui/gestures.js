// Pure helpers for Calendar gestures and the landscape chart. No DOM here,
// so they can be tested on their own.

export const ZOOM = ['year', 'month', 'week', 'chart'];

/** The zoom level one step in (+1) or out (-1) from `level`; stays put at either end. */
export function zoomStep(level, dir) {
  const i = ZOOM.indexOf(level);
  if (i < 0) return level;
  return ZOOM[Math.max(0, Math.min(ZOOM.length - 1, i + dir))];
}

/**
 * A two-finger gesture: +1 when the fingers spread to 1.25× their starting
 * distance or more (zoom in), -1 when they close to 0.8× or less (zoom out),
 * otherwise 0.
 */
export function pinchDir(startDist, endDist) {
  if (!(startDist > 0) || !(endDist > 0)) return 0;
  const r = endDist / startDist;
  return r >= 1.25 ? 1 : r <= 0.8 ? -1 : 0;
}

/**
 * A one-finger swipe: +1 for next (finger moved left), -1 for previous
 * (moved right), 0 when it was too short, too slow or mostly vertical.
 */
export function swipeDir(dx, dy, ms) {
  if (Math.abs(dx) < 60 || Math.abs(dx) < 1.5 * Math.abs(dy) || ms > 800) return 0;
  return dx < 0 ? 1 : -1;
}

/** Day column width that fits `days` columns beside the labels, never below `min` px. */
export const fitCol = (width, labelW, days, min = 14) => Math.max(min, Math.floor((width - labelW) / Math.max(1, days)));

/** The day column under `x` (px from the grid's left edge), clamped to 0 … n-1. */
export const colAt = (x, labelW, colW, n) => Math.max(0, Math.min(n - 1, Math.floor((x - labelW) / colW)));

/**
 * What a drag on the chart is turning into: 'scrub' once it has moved 8 px or more
 * sideways (and more sideways than up/down), 'scroll' once it is mostly vertical,
 * otherwise null (not decided yet).
 */
export function dragIntent(dx, dy, slop = 8) {
  const ax = Math.abs(dx), ay = Math.abs(dy);
  if (ax >= slop && ax > ay) return 'scrub';
  if (ay >= slop && ay >= ax) return 'scroll';
  return null;
}
