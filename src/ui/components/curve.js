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
  if (a.shift && a.shift.first < n) s += `<line x1="${L + cw * a.shift.first}" x2="${L + cw * a.shift.first}" y1="${top}" y2="${bot}" stroke="#1565C0" stroke-width="1.5"/>`;
  const pts = days.filter((x) => validTemp(x.e) != null).map((x) => X(x.k) + ',' + Y(x.e.temp));
  if (pts.length > 1) s += `<polyline points="${pts.join(' ')}" fill="none" stroke="#2A1630" stroke-width="2" stroke-linejoin="round"/>`;
  const r = Math.max(2.5, Math.min(4.5, cw / 3));
  days.forEach((x) => {
    if (x.e.temp == null) return;
    const cx = X(x.k), cy = Y(x.e.temp), high = a.shift && x.k >= a.shift.first;
    if (x.e.tempDisturbed) s += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#fff" stroke="#B9AAB4" stroke-dasharray="2 2"/>`;
    else s += `<circle cx="${cx}" cy="${cy}" r="${x.date === sel ? r + 2 : r}" fill="${high ? '#C2185B' : '#2A1630'}" ${x.date === sel ? 'stroke="#fff" stroke-width="2"' : ''}/>`;
  });
  days.forEach((x) => { s += `<rect data-act="csel" data-arg="${x.date}" x="${L + cw * x.k}" y="0" width="${cw}" height="${H}" fill="transparent"/>`; });
  return s + '</svg>';
}

export function marksSVG(a, days, W) {
  const n = days.length, L = 34, R = 10, cw = (W - L - R) / n, X = (k) => L + cw * (k + 0.5), H = 44, r = Math.max(2.5, Math.min(5, cw / 2.6));
  let s = `<svg width="${W}" height="${H}" style="display:block" aria-hidden="true"><text x="4" y="15" font-size="10" fill="#6B5870">Fluid</text><text x="4" y="37" font-size="10" fill="#6B5870">Sex</text>`;
  days.forEach((x) => {
    const e = x.e, cx = X(x.k);
    if (e.period && e.period !== 'none') s += `<circle cx="${cx}" cy="11" r="${e.period === 'spotting' ? r * 0.55 : r}" fill="#C62828" opacity="${PER_OP[e.period] ?? 1}"/>`;
    else if (e.fluid) s += `<circle cx="${cx}" cy="11" r="${r}" fill="${FLC[e.fluid]}"/>`;
    if (hadSex(e)) s += `<text x="${cx}" y="38" text-anchor="middle" font-size="${Math.min(13, cw + 3)}" fill="${unprotected(e) ? '#C2185B' : '#B9AAB4'}">♥</text>`;
    s += `<rect data-act="csel" data-arg="${x.date}" x="${L + cw * x.k}" y="0" width="${cw}" height="${H}" fill="transparent"/>`;
  });
  return s + '</svg>';
}

export function symSVG(a, days, W) {
  const rows = [
    { l: 'Exercise', f: (e) => (e.exercise || []).length, c: '#2E7D5B' },
    { l: 'Notes', f: (e) => e.notes || (e.noteTags || []).length || e.supplements, c: '#6B5870' },
    ...visibleSymptoms().map((s) => ({ l: s.label, f: (e) => symptomsOf(e).includes(s.id), c: s.color || '#D9822B' })),
  ];
  const LW = 92, n = days.length, cw = (W - LW) / n, RH = 22, H = rows.length * RH + 20, r = Math.max(2, Math.min(4.5, cw / 2.6));
  let s = `<svg width="${W}" height="${H}" style="display:block" aria-label="Symptoms and activity by cycle day">`;
  days.forEach((x) => { if (x.k === 0 || (x.k + 1) % 5 === 0) s += `<text x="${LW + cw * (x.k + 0.5)}" y="12" text-anchor="middle" font-size="10" fill="#6B5870">${x.k + 1}</text>`; });
  rows.forEach((rw, i) => {
    const y = 20 + i * RH;
    s += `<text x="0" y="${y + RH / 2 + 4}" font-size="12" fill="#2A1630">${esc(rw.l.length > 13 ? rw.l.slice(0, 12) + '.' : rw.l)}</text><line x1="0" x2="${W}" y1="${y + RH}" y2="${y + RH}" stroke="#F4ECF1"/>`;
    days.forEach((x) => { if (rw.f(x.e)) s += `<circle cx="${LW + cw * (x.k + 0.5)}" cy="${y + RH / 2}" r="${r}" fill="${rw.c}"/>`; });
  });
  return s + '</svg>';
}
