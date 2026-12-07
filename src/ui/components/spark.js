import { add } from '../../logic/dates.js';
import { validTemp } from '../../logic/cycle.js';
import { E } from '../ctx.js';

/** 7-day temperature sparkline ending on date d, with the coverline if known. */
export function spark(d, cl) {
  const v = [0, 1, 2, 3, 4, 5, 6].map((i) => validTemp(E(add(d, i - 6))));
  const vals = v.filter((x) => x != null);
  if (vals.length < 2) return '';
  if (cl != null) vals.push(cl);
  let lo = Math.min(...vals), hi = Math.max(...vals);
  if (hi - lo < 0.3) { const m = (hi + lo) / 2; lo = m - 0.15; hi = m + 0.15; }
  const X = (i) => 6 + i * 18, Y = (t) => 6 + ((hi - t) / (hi - lo)) * 44;
  let s = `<svg width="120" height="56" viewBox="0 0 120 56" role="img" aria-label="Last 7 days of temperatures" style="flex:none">`;
  if (cl != null) s += `<line x1="0" x2="120" y1="${Y(cl)}" y2="${Y(cl)}" stroke="#1565C0" stroke-dasharray="4 3"/>`;
  s += `<polyline points="${v.map((t, i) => (t == null ? '' : X(i) + ',' + Y(t))).filter(Boolean).join(' ')}" fill="none" stroke="#2A1630" stroke-width="2"/>`;
  v.forEach((t, i) => { if (t != null) s += `<circle cx="${X(i)}" cy="${Y(t)}" r="${i === 6 ? 4 : 2.5}" fill="${i === 6 ? '#C2185B' : '#2A1630'}"/>`; });
  return s + '</svg>';
}
