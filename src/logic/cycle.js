// TCOYF-style helpers. Pure functions: they read the state and return results,
// they never change data. The app shows these as suggestions only.
import { add, diff } from './dates.js';

/** A temperature counts unless it is missing or marked disturbed. */
export const validTemp = (day) => (day && day.temp != null && !day.tempDisturbed ? day.temp : null);

/** Index of the cycle a date belongs to, or -1 before the first cycle. */
export function cycleIndexFor(cycles, date) {
  let k = -1;
  cycles.forEach((c, i) => { if (c <= date) k = i; });
  return k;
}

/** Cycle day (1-based) of a date, or null before the first cycle. */
export function cycleDay(cycles, date) {
  const k = cycleIndexFor(cycles, date);
  return k < 0 ? null : diff(cycles[k], date) + 1;
}

/**
 * Temperature shift and coverline for a list of temps (null = no valid temp).
 * First high: a temp above all of the previous 6 valid temps.
 * Confirmed on the 3rd consecutive high if it is at least 0.2 °C above the
 * highest of the 6, otherwise on the 4th high. A temp at or below that highest
 * value ends the run.
 * Returns { shift: {first, confirm, nth} | null, coverline: number | null } with
 * 0-based indexes into temps.
 */
export function findShift(temps) {
  for (let k = 1; k < temps.length; k++) {
    if (temps[k] == null) continue;
    const prev = [];
    for (let j = k - 1; j >= 0 && prev.length < 6; j--) if (temps[j] != null) prev.push(temps[j]);
    if (prev.length < 6) continue;
    const base = Math.max(...prev);
    if (temps[k] <= base) continue;
    const highs = [k];
    let j = k + 1;
    while (highs.length < 4 && j < temps.length) {
      if (temps[j] == null) { j++; continue; }
      if (temps[j] > base) { highs.push(j); j++; } else break;
    }
    if (highs.length >= 3 && temps[highs[2]] >= base + 0.2 - 1e-9) return { shift: { first: k, confirm: highs[2], nth: 3 }, coverline: round2(base + 0.05) };
    if (highs.length >= 4) return { shift: { first: k, confirm: highs[3], nth: 4 }, coverline: round2(base + 0.05) };
  }
  return { shift: null, coverline: null };
}

const round2 = (v) => Math.round(v * 100) / 100;

/**
 * Everything the screens need about one cycle.
 * @param {object} state  v2 state ({cycles, days})
 * @param {number} i      cycle index
 * @param {string} todayStr 'YYYY-MM-DD' (passed in so tests are stable)
 */
export function analyze(state, i, todayStr) {
  const start = state.cycles[i];
  const next = state.cycles[i + 1];
  const len = next ? diff(start, next) : null;
  // an open cycle shows at least 35 days so the chart has room ahead
  const n = next ? len : Math.max(diff(start, todayStr) + 1, 35);
  const days = [];
  for (let k = 0; k < n; k++) {
    const date = add(start, k);
    days.push({ k, cd: k + 1, date, e: state.days[date] || {} });
  }
  const { shift, coverline } = findShift(days.map((d) => validTemp(d.e)));
  let peak = null;
  days.forEach((d) => { if (d.e.peak) peak = d.k; });
  const fertEnd = shift && peak != null ? Math.max(shift.confirm, peak + 3) : null;
  const luteal = shift && len ? len - shift.first : null;
  const fk = days.filter((d) => d.e.fertile).map((d) => d.k);
  const fert = fk.length ? [Math.min(...fk), Math.max(...fk)] : null;
  return { i, start, next, len, days, shift, coverline, peak, fertEnd, luteal, fert };
}

/** Shortest and longest of the last 12 completed cycles. */
export function cycleStats(cycles) {
  const L = [];
  for (let i = 0; i < cycles.length - 1; i++) L.push(diff(cycles[i], cycles[i + 1]));
  const last = L.slice(-12);
  return last.length ? { short: Math.min(...last), long: Math.max(...last), n: last.length, lengths: L } : null;
}

/**
 * Which rule set the end of the fertile phase, in words, or null when it
 * isn't known yet. The end is the later of the confirmation day and peak + 3.
 */
export function fertEndReason(a) {
  if (a.fertEnd == null) return null;
  const high = a.shift.nth === 3 ? '3rd high' : '4th high';
  const byPeak = a.peak + 3, byShift = a.shift.confirm;
  if (byPeak === byShift) return `peak +3 and ${high} on the same day`;
  return byPeak > byShift ? `peak +3 (later than the ${high})` : `${high} (later than peak +3)`;
}

/** What the fertile-phase end is still waiting for, or null when known. */
export function fertEndWaiting(a) {
  if (a.fertEnd != null) return null;
  if (!a.shift && a.peak == null) return 'peak day and temperature shift';
  return !a.shift ? 'temperature shift' : 'peak day';
}

/** Peak count for day index k: 'PK', 1, 2, 3 or null. */
export function peakCount(a, k) {
  if (a.peak == null) return null;
  if (k === a.peak) return 'PK';
  if (k > a.peak && k <= a.peak + 3) return k - a.peak;
  return null;
}

/** Temp count for day index k (1 from the first high), or null. */
export const tempCount = (a, k) => (a.shift && k >= a.shift.first ? k - a.shift.first + 1 : null);

/** Short phase label for the Today card: [label, css class]. */
export function phase(a, k) {
  const e = (a.days[k] || {}).e || {};
  if (e.period && e.period !== 'none' && (e.period !== 'spotting' || k < 7)) return ['Period', 'b-per'];
  if (a.shift && k >= a.shift.first) return ['Luteal · day ' + (k - a.shift.first + 1), 'b-blue'];
  if (e.fertile) return ['Fertile', 'b-fert'];
  if (a.peak != null && k > a.peak) return ['Peak +' + (k - a.peak), 'b-fert'];
  return ['Pre-ovulation', 'b-mut'];
}
