// Small rules the log sheets use before changing data. Pure functions: they
// only answer questions; the UI asks her before anything is changed.
import { add, diff } from './dates.js';
import { cycleIndexFor } from './cycle.js';

const REAL_FLOW = ['light', 'medium', 'heavy'];

/**
 * Another day already marked as peak in the same cycle as `date`, or null.
 * Only one peak day per cycle is allowed.
 */
export function otherPeak(state, date) {
  const k = cycleIndexFor(state.cycles, date);
  if (k < 0) return null;
  const from = state.cycles[k], to = state.cycles[k + 1];
  return Object.keys(state.days).sort().find((d) =>
    d !== date && d >= from && (!to || d < to) && state.days[d].peak) || null;
}

/**
 * Should the app ask whether `date` is day 1 of a new cycle?
 * Yes when light flow or heavier is logged 10+ days after the current cycle
 * started, the day isn't already a start, and the day before had no real flow
 * (so she is asked once per bleed, not every day after saying no).
 */
export function suggestNewCycle(state, date, flow) {
  if (!REAL_FLOW.includes(flow) || state.cycles.includes(date)) return false;
  const k = cycleIndexFor(state.cycles, date);
  if (k < 0 || diff(state.cycles[k], date) < 10) return false;
  const prev = state.days[add(date, -1)];
  return !(prev && REAL_FLOW.includes(prev.period));
}
