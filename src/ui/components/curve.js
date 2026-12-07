// The Curve view: temperature line, fluid/intimacy lanes, symptoms & activity grid.
import { today, diff } from '../../logic/dates.js';
import { validTemp } from '../../logic/cycle.js';
import { esc } from '../util.js';
import { hadSex, unprotected, symptomsOf, visibleSymptoms } from '../ctx.js';

export const FLC = { dry: '#D8CBD4', sticky: '#E0B83C', creamy: '#7FA7E0', eggwhite: '#4FB3BF' };
const PER_OP = { spotting: 1, light: 0.5, medium: 0.75, heavy: 1 };

/** Days shown on the curve: a finished cycle whole; a running one up to a bit past today. */
export function curveDays(a) {
  if (a.next) return a.days;
  const cdT = diff(a.start, today()) + 1;
  let last = cdT;
  a.days.forEach((x) => { if (Object.keys(x.e).length) last = Math.max(last, x.k + 1); });
  return a.days.slice(0, Math.max(last + 2, 28));
}

export function curveSVG(a, days, W, sel) {
  const n = days.length, L = 34, R = 10, top = 20, bot = 222, H = 250;
  const temps = days.map((x) => validTemp(x.e)).filter((t) => t != null);
  let lo = 36.2, hi = 37.0;
  if (temps.length) {
    lo = Math.min(lo, Math.floor((Math.min(...temps) - 0.05) * 10) / 10);
    hi = Math.max(hi, Math.ceil((Math.max(...temps) + 0.05) * 10) / 10);
  }
  const cw = (W - L - R) / n, X = (k) => L + cw * (k + 0.5), Y = (t) => top + ((hi - t) / (hi - lo)) * (bot - top);
  let s = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Temperature curve" style="display:block">`;
  if (a.fert) {
    const x1 = L + cw * a.fert[0], x2 = L + cw * (a.fert[1] + 1);
    s += `<rect x="${x1}" y="${top - 2}" width="${x2 - x1}" height="${bot - top + 4}" rx="6" fill="#FCE4EF"/><text x="${x1 + 4}" y="${top - 6}" font-size="11" font-weight="600" fill="#C2185B">Fertile · CD ${a.fert[0] + 1}–${a.fert[1] + 1}</text>`;
  }
  const st = hi - lo > 1.2 ? 0.2 : 0.1;
  for (let t = Math.ceil(lo / st - 1e-9) * st; t <= hi + 1e-9; t += st) {
    const y = Y(t), whole = Math.abs(t * 5 - Math.round(t * 5)) < 1e-6;
    s += `<line x1="${L}" x2="${W - R}" y1="${y}" y2="${y}" stroke="${Math.abs(t - 37) < 1e-6 ? '#D8CBD4' : '#EFE6EC'}"/>`;
    if (whole || st === 0.2) s += `<text x="${L - 6}" y="${y + 4}" text-anchor="end" font-size="11" fill="#6B5870">${t.toFixed(1)}</text>`;
  }
  days.forEach((x) => { if (x.k === 0 || (x.k + 1) % 5 === 0) s += `<text x="${X(x.k)}" y="${H - 6}" text-anchor="middle" font-size="11" fill="#6B5870">${x.k + 1}</text>`; });
  const si = days.findIndex((x) => x.date === sel);
  if (si >= 0) s += `<line x1="${X(si)}" x2="${X(si)}" y1="${top}" y2="${bot}" stroke="#2A1630" stroke-opacity=".25"/>`;
  if (a.coverline != null) s += `<line x1="${L}" x2="${W - R}" y1="${Y(a.coverline)}" y2="${Y(a.coverline)}" stroke="#1565C0" stroke-width="1.5" stroke-dasharray="5 4"/>`;
  if (a.shift && a.shift.first < n) s += `<line x1="${L + cw * a.shift.first}" x2="${L + cw * a.shift.first}" y1="${top}" y2="${bot}" stroke="#C2185B" stroke-width="1.5"/>`;
  const pts = days.filter((x) => validTemp(x.e) != null).map((x) => X(x.k) + ',' + Y(x.e.temp));
  if (pts.length > 1) s += `<polyline points="${pts.join(' ')}" fill="none" stroke="#2A1630" stroke-width="2" stroke-linejoin="round"/>`;
  const r = Math.max(2.5, Math.min(4.5, cw / 3));
  days.forEach((x) => {
    if (x.e.temp == null) return;
    const cx = X(x.k), cy = Y(x.e.temp), high = a.shift && x.k >= a.shift.first;
    if (x.e.tempDisturbed) s += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#fff" stroke="#B9AAB4" stroke-dasharray="2 2"/>`;
    else {
      const c = high ? '#C2185B' : '#2A1630';
      s += x.date === sel
        ? `<circle cx="${cx}" cy="${cy}" r="${r + 3}" fill="#fff" stroke="${c}" stroke-width="2"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="${c}"/>`
        : `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${c}"/>`;
    }
  });
  days.forEach((x) => { s += `<rect data-act="csel" data-arg="${x.date}" x="${L + cw * x.k}" y="0" width="${cw}" height="${H}" fill="transparent"/>`; });
  return s + '</svg>';
}

const HEART = 'M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z';

/** Fluid and intimacy lanes under the curve, lined up with its day columns. */
export function marksSVG(a, days, W) {
  const n = days.length, L = 34, R = 10, cw = (W - L - R) / n, X = (k) => L + cw * (k + 0.5), H = 48;
  const bw = Math.max(3, Math.min(10, cw - 2)), hs = Math.max(8, Math.min(12, cw + 2));
  let s = `<svg width="${W}" height="${H}" style="display:block" aria-label="Fluid and intercourse by cycle day"><text x="0" y="16" font-size="10" fill="#6B5870">Fluid</text><text x="0" y="40" font-size="10" fill="#6B5870">Sex</text>`;
  days.forEach((x) => {
    const e = x.e, cx = X(x.k);
    if (e.period && e.period !== 'none') s += `<rect x="${cx - bw / 2}" y="${e.period === 'spotting' ? 9 : 5}" width="${bw}" height="${e.period === 'spotting' ? 6 : 14}" rx="3" fill="#C62828" opacity="${PER_OP[e.period] ?? 1}"/>`;
    else if (e.fluid) s += `<rect x="${cx - bw / 2}" y="5" width="${bw}" height="14" rx="3" fill="${FLC[e.fluid]}"/>`;
    if (hadSex(e)) {
      const c = unprotected(e) ? '#C2185B' : '#B9AAB4';
      s += `<svg x="${cx - hs / 2}" y="${36 - hs / 2}" width="${hs}" height="${hs}" viewBox="0 0 24 24"><path d="${HEART}" fill="${unprotected(e) ? c : 'none'}" stroke="${c}" stroke-width="2" stroke-linejoin="round"/></svg>`;
    }
    s += `<rect data-act="csel" data-arg="${x.date}" x="${L + cw * x.k}" y="0" width="${cw}" height="${H}" fill="transparent"/>`;
  });
  return s + '</svg>';
}

const LEVEL_OP = { mild: 0.45, moderate: 0.75, strong: 1 };

/**
 * Symptoms & activity table: one row per row in the paper chart, one cell per
 * day. Empty cells are tinted; logged cells take the row's colour, paler for
 * milder symptoms. Tapping a cell selects that day.
 */
export function symSVG(a, days, W, sel) {
  const rows = [
    { l: 'Exercise', f: (e) => ((e.exercise || []).length ? 1 : 0), c: '#2E7D5B' },
    { l: 'Notes', f: (e) => (e.notes || (e.noteTags || []).length || e.supplements ? 1 : 0), c: '#6B5870' },
    ...visibleSymptoms().map((s) => ({
      l: s.label, c: s.color || '#D9822B',
      f: (e) => (e.symptoms && s.id in e.symptoms ? LEVEL_OP[e.symptoms[s.id].level] || 1 : 0),
    })),
  ];
  const LW = 84, n = days.length, cw = (W - LW) / n, RH = 18, top = 16, H = top + rows.length * RH + 2;
  const g = Math.min(2, cw * 0.18), cwid = Math.max(2, cw - g), ch = 14;
  let s = `<svg width="${W}" height="${H}" style="display:block" aria-label="Symptoms and activity by cycle day">`;
  const si = days.findIndex((x) => x.date === sel);
  if (si >= 0) s += `<rect x="${LW + cw * si}" y="${top - 2}" width="${cw}" height="${H - top + 2}" rx="3" fill="none" stroke="#2A1630" stroke-opacity=".3"/>`;
  days.forEach((x) => { if (x.k === 0 || (x.k + 1) % 5 === 0) s += `<text x="${LW + cw * (x.k + 0.5)}" y="11" text-anchor="middle" font-size="9" fill="#6B5870">${x.k + 1}</text>`; });
  rows.forEach((rw, i) => {
    const y = top + i * RH;
    s += `<text x="0" y="${y + 12}" font-size="12" fill="#2A1630">${esc(rw.l.length > 13 ? rw.l.slice(0, 12) + '.' : rw.l)}</text>`;
    days.forEach((x) => {
      const v = rw.f(x.e);
      s += `<rect x="${LW + cw * x.k + g / 2}" y="${y + (RH - ch) / 2}" width="${cwid}" height="${ch}" rx="3" fill="${v ? rw.c : '#F1EAEF'}" ${v && v < 1 ? `opacity="${v}"` : ''}/>`;
    });
  });
  days.forEach((x) => { s += `<rect data-act="csel" data-arg="${x.date}" x="${LW + cw * x.k}" y="${top}" width="${cw}" height="${H - top}" fill="transparent"/>`; });
  return s + '</svg>';
}
