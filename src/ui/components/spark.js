import { add } from '../../logic/dates.js';
import { validTemp } from '../../logic/cycle.js';
import { E } from '../ctx.js';

/** n-day temperature sparkline (default 7) ending on date d, w px wide, with the coverline if known. */
export function spark(d, cl, n = 7, w = 120) {
  const v = [...Array(n)].map((_, i) => validTemp(E(add(d, i - n + 1))));
  const vals = v.filter((x) => x != null);
  if (vals.length < 2) return '';
  if (cl != null) vals.push(cl);
  let lo = Math.min(...vals), hi = Math.max(...vals);
  if (hi - lo < 0.3) { const m = (hi + lo) / 2; lo = m - 0.15; hi = m + 0.15; }
  const X = (i) => 6 + (i * (w - 12)) / (n - 1), Y = (t) => 6 + ((hi - t) / (hi - lo)) * 44;
  let s = `<svg width="${w}" height="56" viewBox="0 0 ${w} 56" role="img" aria-label="Last ${n} days of temperatures" style="flex:none;max-width:100%">`;
  if (cl != null) s += `<line x1="0" x2="${w}" y1="${Y(cl)}" y2="${Y(cl)}" stroke="#1565C0" stroke-dasharray="4 3"/>`;
  s += `<polyline points="${v.map((t, i) => (t == null ? '' : X(i) + ',' + Y(t))).filter(Boolean).join(' ')}" fill="none" stroke="#2A1630" stroke-width="2"/>`;
  v.forEach((t, i) => { if (t != null) s += `<circle cx="${X(i)}" cy="${Y(t)}" r="${i === n - 1 ? 4 : 2.5}" fill="${i === n - 1 ? '#C2185B' : '#2A1630'}"/>`; });
  return s + '</svg>';
}
