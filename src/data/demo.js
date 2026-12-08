// Sample-data mode: open the app with ?demo (e.g. https://…/cycle-chart/?demo) to look
// around with made-up cycles. The demo keeps its data under its own keys, so it can
// never read or change the real chart on the same phone or browser.
import { add, today } from '../logic/dates.js';
import { defaultState } from './schema.js';

export const DEMO = typeof location !== 'undefined' && new URLSearchParams(location.search).has('demo');

// follicular (low) readings, all at or under 36.45, so the coverline lands at 36.50
const LOWS = [36.4, 36.45, 36.4, 36.3, 36.2, 36.3, 36.45, 36.4, 36.2, 36.35, 36.25, 36.45, 36.3, 36.4, 36.2, 36.35, 36.45, 36.3, 36.25, 36.4];
// luteal (high) readings after the shift; the 3rd is 0.2 above the coverline
const HIGHS = [36.75, 36.8, 36.85, 36.9, 36.95, 37.0, 36.95, 37.05, 37.0, 36.9, 36.95, 36.85, 36.9, 36.8];

/**
 * One cycle of sample entries: `len` days from `start` (only up to `upto`), with the
 * peak day on cycle day `pk` + 1 and a clear temperature shift the day after.
 */
function sampleCycle(days, start, len, pk, upto, n) {
  for (let k = 0; k < len; k++) {
    const date = add(start, k);
    if (date > upto) break;
    const e = { time: '07:00' }, rel = pk - k;
    // temperatures: lows, then highs from the day after peak, dropping just before the next period
    if (k <= pk) e.temp = LOWS[(k + n * 3) % LOWS.length];
    else if (k >= len - 2) e.temp = k === len - 1 ? 36.45 : 36.6;
    else e.temp = HIGHS[(k - pk - 1) % HIGHS.length];
    if (n === 1 && k === 8) { e.temp = 36.7; e.tempDisturbed = true; } // a late night, crossed out
    // period, then fluid building up to the peak day (the last eggwhite day)
    if (k < 5) e.period = ['heavy', 'heavy', 'medium', 'light', 'spotting'][k];
    else if (rel >= 0) {
      e.fluid = rel <= 2 ? 'eggwhite' : rel <= 4 ? 'creamy' : rel <= 6 ? 'sticky' : 'dry';
      e.sensation = { eggwhite: 'lube', creamy: 'wet', sticky: 'moist', dry: 'dry' }[e.fluid];
      if (e.fluid === 'eggwhite') e.fluidStretch = 3;
    } else e.fluid = k === pk + 1 ? 'sticky' : 'dry';
    if (k >= pk - 4 && k <= pk + 3) {
      e.cervix = rel >= -1 && rel <= 2
        ? { firmness: 'soft', height: 'high', opening: 'open' }
        : { firmness: 'medium', height: 'mid', opening: 'partly' };
    }
    // her own marks: fertile from the first sticky day to the evening of the 3rd high temp
    if (k >= pk - 6 && k <= pk + 3) e.fertile = true;
    if (k === pk) { e.peak = true; e.ovulatoryPain = n !== 1; }
    if (k === 7 || k === 10) e.intimacy = [{ type: 'unprotected', time: 'evening' }];
    if (k === pk + 5 || k === pk + 9) e.intimacy = [{ type: 'condom', time: 'evening' }];
    if (k % 3 === 2) e.exercise = [{ activity: 'Zumba', minutes: 45, intensity: 'moderate' }];
    else if (k % 7 === 4) e.exercise = [{ activity: 'Yoga', minutes: 30, intensity: 'light' }];
    if (k === 0) e.symptoms = { cramps: { level: 'strong' }, painkiller: { level: 'mild' } };
    if (k === 1) e.symptoms = { cramps: { level: 'mild' } };
    if (k >= len - 4 && k < len - 1) e.symptoms = { bloated: { level: 'moderate' }, ...(k === len - 2 ? { breast: { level: 'mild' } } : {}) };
    if (k === pk - 1) e.noteTags = ['poor-sleep'];
    if (n === 2 && k === 12) e.notes = 'Busy day at work';
    days[date] = e;
  }
}

/** Three sample cycles ending today: 29 and 31 days long, then the current one on day 21. */
export function sampleState(T0 = today()) {
  const s = defaultState(), c3 = add(T0, -20), c2 = add(c3, -31), c1 = add(c2, -29);
  s.cycles = [c1, c2, c3];
  s.settings.lastBackupAt = new Date().toISOString(); // no backup reminder in the demo
  sampleCycle(s.days, c1, 29, 15, T0, 0);
  sampleCycle(s.days, c2, 31, 17, T0, 1);
  sampleCycle(s.days, c3, 60, 15, T0, 2);
  return s;
}
