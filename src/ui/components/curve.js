// The Curve view: temperature line, fluid/intimacy lanes, symptoms & activity grid.
import { today, diff } from '../../logic/dates.js';
import { validTemp } from '../../logic/cycle.js';
import { esc } from '../util.js';
import { hadSex, unprotected, visibleSymptoms, chartLabel } from '../ctx.js';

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

/** Width of the shared label column: y-axis, lane names and symptom names. */
export const LW = 112;

/**
 * The curve, the Fluid / Sex lanes and the symptoms table in one grid: all three
 * use the same 112 px label column and the same day columns, so a day lines up
 * from top to bottom. One invisible overlay on top handles taps and scrubbing.
 * Above the plot, a 32 px strip holds the selected day's label (it follows the day,
 * and never covers data) and, on the phone, ‹ › in the label column (`nav`).
 */
export function chartGrid(a, days, W, sel, editRows, nav = '') {
  const n = days.length, cw = (W - LW) / n, si = Math.max(0, days.findIndex((x) => x.date === sel));
  const c = curveSVG(a, days, W);
  // the selection (guide line, ring, label, lane markers, table tint) is drawn on top by scrub.js → paintSel
  return `<div class="cgrid" data-lw="${LW}" data-cw="${cw}" data-n="${n}" data-start="${days[0].date}" data-sel="${si}"
      data-top="${c.top}" data-bot="${c.bot}" data-r="${c.r}" data-ys="${c.ys.map((v) => (v == null ? '' : v.toFixed(1))).join(',')}" data-cs="${c.cs.join(',')}">
    <div class="cgstrip">${nav}</div>
    ${c.svg}${marksSVG(a, days, W)}
    <div class="cghead"><h2 class="sect">Symptoms & activity</h2>${editRows ? '<button class="linkbtn" data-act="tab" data-arg="set">Edit rows</button>' : ''}</div>
    ${symSVG(a, days, W)}
    <div class="cgtint"></div><div class="cgguide"></div><div class="cgring"></div>
    <button class="cgtip" data-act="cedit"></button>
    <div class="cgov" aria-hidden="true"></div></div>`;
}

function curveSVG(a, days, W) {
  const n = days.length, top = 20, bot = 222, H = 250;
  const temps = days.map((x) => validTemp(x.e)).filter((t) => t != null);
  let lo = 36.2, hi = 37.0;
  if (temps.length) {
    lo = Math.min(lo, Math.floor((Math.min(...temps) - 0.05) * 10) / 10);
    hi = Math.max(hi, Math.ceil((Math.max(...temps) + 0.05) * 10) / 10);
  }
  const cw = (W - LW) / n, X = (k) => LW + cw * (k + 0.5), Y = (t) => top + ((hi - t) / (hi - lo)) * (bot - top);
  let s = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" class="cvsvg" role="img" aria-label="Temperature curve" style="display:block">`;
  if (a.fert) {
    const x1 = LW + cw * a.fert[0], x2 = LW + cw * (a.fert[1] + 1);
    s += `<rect x="${x1}" y="${top - 2}" width="${x2 - x1}" height="${bot - top + 4}" rx="6" fill="#FCE4EF"/><text x="${x1 + 4}" y="${top - 6}" font-size="11" font-weight="600" fill="#C2185B">Fertile · CD ${a.fert[0] + 1}–${a.fert[1] + 1}</text>`;
  }
  s += `<text x="0" y="${top - 6}" font-size="10" fill="#6B5870">Temp °C</text>`;
  const st = hi - lo > 1.2 ? 0.2 : 0.1;
  for (let t = Math.ceil(lo / st - 1e-9) * st; t <= hi + 1e-9; t += st) {
    const y = Y(t), whole = Math.abs(t * 5 - Math.round(t * 5)) < 1e-6;
    s += `<line x1="${LW}" x2="${W}" y1="${y}" y2="${y}" stroke="${Math.abs(t - 37) < 1e-6 ? '#D8CBD4' : '#EFE6EC'}"/>`;
    if (whole || st === 0.2) s += `<text x="${LW - 8}" y="${y + 4}" text-anchor="end" font-size="11" fill="#6B5870">${t.toFixed(1)}</text>`;
  }
  s += `<text x="0" y="${H - 6}" font-size="10" fill="#6B5870">Cycle day</text>`;
  days.forEach((x) => {
    if (x.k !== 0 && (x.k + 1) % 5 !== 0) return;
    const edge = X(x.k) + 8 > W; // keep the last number inside the grid
    s += `<text x="${edge ? W : X(x.k)}" y="${H - 6}" text-anchor="${edge ? 'end' : 'middle'}" font-size="11" fill="#6B5870">${x.k + 1}</text>`;
  });
  if (a.coverline != null) s += `<line x1="${LW}" x2="${W}" y1="${Y(a.coverline)}" y2="${Y(a.coverline)}" stroke="#1565C0" stroke-width="1.5" stroke-dasharray="5 4"/>`;
  if (a.shift && a.shift.first < n) s += `<line x1="${LW + cw * a.shift.first}" x2="${LW + cw * a.shift.first}" y1="${top}" y2="${bot}" stroke="#C2185B" stroke-width="1.5"/>`;
  const pts = days.filter((x) => validTemp(x.e) != null).map((x) => X(x.k) + ',' + Y(x.e.temp));
  if (pts.length > 1) s += `<polyline points="${pts.join(' ')}" fill="none" stroke="#2A1630" stroke-width="2" stroke-linejoin="round"/>`;
  const r = Math.max(2, Math.min(4.5, cw / 3)), ys = days.map(() => null), cs = days.map(() => '');
  days.forEach((x) => {
    if (x.e.temp == null) return;
    const cx = X(x.k), cy = Y(x.e.temp), high = a.shift && x.k >= a.shift.first;
    ys[x.k] = cy;
    if (x.e.tempDisturbed) { cs[x.k] = 'd'; s += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#fff" stroke="#B9AAB4" stroke-dasharray="2 2"/>`; }
    else { cs[x.k] = high ? 'h' : 'l'; s += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${high ? '#C2185B' : '#2A1630'}"/>`; }
  });
  return { svg: s + '</svg>', ys, cs, top, bot, r };
}

const HEART = 'M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z';

/** Fluid and intimacy lanes under the curve. */
function marksSVG(a, days, W) {
  const n = days.length, cw = (W - LW) / n, X = (k) => LW + cw * (k + 0.5), H = 48;
  const bw = Math.max(3, Math.min(10, cw - 2)), hs = Math.max(8, Math.min(12, cw + 2));
  let s = `<svg width="${W}" height="${H}" style="display:block;overflow:visible" aria-label="Period, fluid and intercourse by cycle day"><text x="0" y="16" font-size="12" fill="#2A1630">Period / fluid</text><text x="0" y="40" font-size="12" fill="#2A1630">Sex</text>`;
  days.forEach((x) => {
    const e = x.e, cx = X(x.k);
    // each marker is its own group so the selected day's can grow in place (.mk.on)
    if (e.period && e.period !== 'none') s += `<g class="mk" data-k="${x.k}"><rect x="${cx - bw / 2}" y="${e.period === 'spotting' ? 9 : 5}" width="${bw}" height="${e.period === 'spotting' ? 6 : 14}" rx="3" fill="#C62828" opacity="${PER_OP[e.period] ?? 1}"/></g>`;
    else if (e.fluid) s += `<g class="mk" data-k="${x.k}"><rect x="${cx - bw / 2}" y="5" width="${bw}" height="14" rx="3" fill="${FLC[e.fluid]}"/></g>`;
    if (hadSex(e)) {
      const c = unprotected(e) ? '#C2185B' : '#B9AAB4';
      s += `<g class="mk" data-k="${x.k}"><path transform="translate(${cx - hs / 2} ${36 - hs / 2}) scale(${hs / 24})" d="${HEART}" fill="${unprotected(e) ? c : 'none'}" stroke="${c}" stroke-width="2" stroke-linejoin="round"/></g>`;
    }
  });
  return s + '</svg>';
}

const LEVEL_OP = { mild: 0.45, moderate: 0.75, strong: 1 };

/**
 * Symptoms & activity table: one row per row in the paper chart, one cell per
 * day. Empty cells are tinted; logged cells take the row's colour, paler for
 * milder symptoms.
 */
function symSVG(a, days, W) {
  const rows = [
    { l: 'Exercise', f: (e) => ((e.exercise || []).length ? 1 : 0), c: '#2E7D5B' },
    { l: 'Notes', f: (e) => (e.notes || (e.noteTags || []).length || e.supplements ? 1 : 0), c: '#6B5870' },
    ...visibleSymptoms().map((s) => ({
      l: chartLabel(s), c: s.color || '#D9822B',
      f: (e) => (e.symptoms && s.id in e.symptoms ? LEVEL_OP[e.symptoms[s.id].level] || 1 : 0),
    })),
  ];
  const n = days.length, cw = (W - LW) / n, RH = 18, H = rows.length * RH + 2;
  const g = Math.min(2, cw * 0.18), cwid = Math.max(2, cw - g), ch = 14;
  let s = `<svg class="symsvg" width="${W}" height="${H}" style="display:block" aria-label="Symptoms and activity by cycle day">`;
  // row names are html, so a long one ends in an ellipsis inside the label column
  let names = '';
  rows.forEach((rw, i) => {
    const y = i * RH;
    names += `<div class="syml" style="top:${y}px;height:${RH}px;line-height:${RH}px;width:${LW - 8}px">${esc(rw.l)}</div>`;
    days.forEach((x) => {
      const v = rw.f(x.e);
      s += `<rect x="${LW + cw * x.k + g / 2}" y="${y + (RH - ch) / 2}" width="${cwid}" height="${ch}" rx="3" fill="${v ? rw.c : '#F1EAEF'}" ${v && v < 1 ? `opacity="${v}"` : ''}/>`;
    });
  });
  return `<div class="symwrap">${s}</svg>${names}</div>`;
}
