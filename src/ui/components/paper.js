// The paper chart grid, laid out like the TCOYF paper chart.
import { today, dow } from '../../logic/dates.js';
import { validTemp } from '../../logic/cycle.js';
import { esc } from '../util.js';
import { hadSex, unprotected, symptomsOf, visibleSymptoms } from '../ctx.js';

const FL = { dry: ['—', '#fff', '#999'], sticky: ['St', '#FFF3C4', '#8A6D00'], creamy: ['Cr', '#DBEAFE', '#1E4F9C'], eggwhite: ['EW', '#B2EBF2', '#00606B'] };
// stronger fill colours for compact columns, where there's no room for the St/Cr/EW letters
const FLC_TINY = { dry: '#D8CBD4', sticky: '#E0B83C', creamy: '#7FA7E0', eggwhite: '#4FB3BF' };
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const PER = { spotting: 0.25, light: 0.45, medium: 0.7, heavy: 1 };
const SENS = { dry: 'D', sticky: 'St', moist: 'M', wet: 'W', lube: 'L' };
const FIRM = { firm: 'F', medium: 'M', soft: 'S' };
const LEVEL_OP = { mild: 0.6, moderate: 0.8, strong: 1 };

/** Returns {L: labels svg, s: grid svg} for cycle analysis a with day columns COL px wide. */
export function paperSVG(a, COL) {
  const SH = 9, LW = 100, T0 = today(), n = a.days.length;
  const temps = a.days.map((d) => d.e.temp).filter((t) => t != null);
  let tmin = 36.0, tmax = 37.2;
  if (temps.length) {
    tmin = Math.min(tmin, Math.floor((Math.min(...temps) - 0.05) * 20) / 20);
    tmax = Math.max(tmax, Math.ceil((Math.max(...temps) + 0.05) * 20) / 20);
  }
  const steps = Math.round((tmax - tmin) * 20), TH = steps * SH + SH;
  const rows = [
    { key: 'cd', h: 20, label: 'Cycle day' }, { key: 'date', h: 17, label: 'Date' }, { key: 'dow', h: 16, label: 'Day' },
    { key: 'tc', h: 17, label: 'Temp count' }, { key: 'pc', h: 17, label: 'Peak count' }, { key: 'temp', h: TH, label: 'Temperature' },
    { key: 'sex', h: 20, label: 'Intercourse' }, { key: 'fluid', h: 22, label: 'Period / fluid' }, { key: 'sens', h: 19, label: 'Sensation' },
    { key: 'cervix', h: 19, label: 'Cervix' }, { key: 'ovp', h: 17, label: 'Ov. pain' }, { key: 'fert', h: 20, label: 'Fertile / Peak' },
    { key: 'ex', h: 18, label: 'Exercise' }, { key: 'notes', h: 19, label: 'Notes' },
    ...visibleSymptoms().map((s) => ({ key: 'sym:' + s.id, h: 17, label: s.label })),
  ];
  let y = 0;
  const R = {};
  rows.forEach((r) => { r.y = y; y += r.h; R[r.key] = r; });
  const H = y, W = n * COL;
  const ty = (t) => R.temp.y + SH / 2 + (tmax - t) * 20 * SH;
  const tx = (x, yy, s, at = '') => `<text x="${x}" y="${yy}" ${at}>${s}</text>`;
  const mid = (r) => r.y + r.h / 2 + 4;

  let L = `<svg width="${LW}" height="${H}" font-size="11" fill="#6B5870">`;
  rows.forEach((r) => {
    L += `<line x1="0" x2="${LW}" y1="${r.y + r.h}" y2="${r.y + r.h}" stroke="#EADFE6"/>`;
    if (r.key !== 'temp') L += tx(LW - 6, mid(r), esc(r.label.length > 15 ? r.label.slice(0, 14) + '…' : r.label), 'text-anchor="end"');
  });
  for (let k = 0; k <= steps; k++) {
    const t = tmax - k * 0.05;
    if (Math.abs(t * 10 - Math.round(t * 10)) < 1e-6) L += tx(LW - 6, ty(t) + 4, t.toFixed(1), `text-anchor="end" ${Math.abs(t - 37) < 1e-6 ? 'font-weight="700" fill="#2A1630"' : ''}`);
  }
  L += '</svg>';

  let s = `<svg width="${W}" height="${H}" font-size="11" text-anchor="middle">`;
  a.days.forEach((d) => {
    const x = d.k * COL;
    if (d.e.fertile) s += `<rect x="${x}" y="${R.temp.y}" width="${COL}" height="${TH}" fill="#FCE4EF"/><rect x="${x}" y="${R.fert.y}" width="${COL}" height="${R.fert.h}" fill="#F06292"/>`;
    if (d.date === T0) s += `<rect x="${x}" y="0" width="${COL}" height="${H}" fill="rgba(255,193,7,.14)"/>`;
    if (d.date > T0) s += `<rect x="${x}" y="0" width="${COL}" height="${H}" fill="rgba(42,22,48,.025)"/>`;
  });
  for (let k = 0; k <= steps; k++) {
    const t = tmax - k * 0.05, yy = ty(t), whole = Math.abs(t * 10 - Math.round(t * 10)) < 1e-6, is37 = Math.abs(t - 37) < 1e-6;
    s += `<line x1="0" x2="${W}" y1="${yy}" y2="${yy}" stroke="${is37 ? '#B9AAB4' : whole ? '#E6DCE3' : '#F4EEF2'}" ${is37 ? 'stroke-width="1.5"' : ''}/>`;
  }
  rows.forEach((r) => { s += `<line x1="0" x2="${W}" y1="${r.y + r.h}" y2="${r.y + r.h}" stroke="#EADFE6"/>`; });
  for (let k = 0; k <= n; k++) s += `<line x1="${k * COL}" x2="${k * COL}" y1="0" y2="${H}" stroke="#F0E8EE"/>`;
  if (a.coverline != null) s += `<line x1="0" x2="${W}" y1="${ty(a.coverline)}" y2="${ty(a.coverline)}" stroke="#1565C0" stroke-width="1.5" stroke-dasharray="5 3"/>`;
  if (a.shift) s += `<line x1="${a.shift.first * COL}" x2="${a.shift.first * COL}" y1="${R.temp.y}" y2="${R.temp.y + TH}" stroke="#1565C0" stroke-width="1.5"/>`;
  const pts = a.days.filter((d) => validTemp(d.e) != null).map((d) => `${d.k * COL + COL / 2},${ty(d.e.temp)}`);
  if (pts.length > 1) s += `<polyline points="${pts.join(' ')}" fill="none" stroke="#2A1630" stroke-width="1.6"/>`;
  const cr = Math.min(4.5, COL / 5);
  a.days.forEach((d) => {
    if (d.e.temp == null) return;
    const cx = d.k * COL + COL / 2, cy = ty(d.e.temp);
    s += d.e.tempDisturbed
      ? `<circle cx="${cx}" cy="${cy}" r="${cr}" fill="#fff" stroke="#B9AAB4" stroke-dasharray="2 2"/>`
      : `<circle cx="${cx}" cy="${cy}" r="${cr}" fill="${a.shift && d.k >= a.shift.first ? '#C2185B' : '#fff'}" stroke="#2A1630" stroke-width="1.4"/>`;
  });
  const fs = COL < 26 ? 'font-size="9"' : '';
  // compact columns (whole cycle on a phone): numbers every 5th day, no per-day letters
  const tiny = COL < 12, every5 = (k) => k === 0 || ((k + 1) % 5 === 0 && k < n - 1);
  a.days.forEach((d) => {
    const x = d.k * COL, cx = x + COL / 2, e = d.e;
    if (!tiny || every5(d.k)) s += tx(cx, mid(R.cd), d.cd, `font-weight="600" fill="#2A1630" ${tiny ? 'font-size="9"' : ''}`);
    if (!tiny) {
      // narrow columns: day number only, with the month on the 1st and on CD 1
      const dd = +d.date.slice(8), mm = +d.date.slice(5, 7);
      const lab = COL >= 24 ? dd + '/' + mm : dd === 1 || d.k === 0 ? MON[mm - 1] : dd;
      s += tx(cx, mid(R.date) - 1, lab, `font-size="9" fill="#6B5870" ${typeof lab === 'string' ? 'font-weight="700"' : ''}`);
      s += tx(cx, mid(R.dow) - 1, 'SMTWTFS'[dow(d.date)], 'font-size="10" fill="#8A7A8E"');
    } else if (every5(d.k)) s += tx(cx, mid(R.date) - 1, +d.date.slice(8), 'font-size="8" fill="#6B5870"');
    const sm = tiny ? 'font-size="8"' : '';
    if (a.shift && d.k >= a.shift.first && (!tiny || d.k <= a.shift.confirm)) s += tx(cx, mid(R.tc), d.k - a.shift.first + 1, `fill="#1565C0" ${sm} ${d.k === a.shift.confirm ? 'font-weight="700"' : ''}`);
    if (a.peak != null) {
      if (d.k === a.peak) s += tx(cx, mid(R.pc), tiny ? 'P' : 'PK', `font-weight="700" fill="#C2185B" ${sm}`);
      else if (d.k > a.peak && d.k <= a.peak + 3) s += tx(cx, mid(R.pc), d.k - a.peak, `fill="#C2185B" ${sm}`);
    }
    if (hadSex(e)) s += tx(cx, mid(R.sex) + 1, '♥', `font-size="${tiny ? 10 : 14}" fill="${unprotected(e) ? '#C2185B' : '#B9AAB4'}"`);
    if (e.period && e.period !== 'none') {
      s += e.period === 'spotting'
        ? `<circle cx="${cx}" cy="${R.fluid.y + R.fluid.h / 2}" r="3" fill="#C62828"/>`
        : `<circle cx="${cx}" cy="${R.fluid.y + R.fluid.h / 2}" r="${Math.min(7, COL / 2.4)}" fill="#C62828" opacity="${PER[e.period] ?? 1}"/>`;
    } else if (e.fluid && FL[e.fluid]) {
      const f = FL[e.fluid];
      s += `<rect x="${x + (tiny ? 1 : 2)}" y="${R.fluid.y + 2}" width="${COL - (tiny ? 2 : 4)}" height="${R.fluid.h - 4}" rx="${tiny ? 2 : 3}" fill="${tiny ? FLC_TINY[e.fluid] : f[1]}"/>` + (tiny ? '' : tx(cx, mid(R.fluid), f[0], `font-size="${COL < 26 ? 8 : 10}" font-weight="600" fill="${f[2]}"`));
    }
    const dot = (r) => `<circle cx="${cx}" cy="${r.y + r.h / 2}" r="${Math.min(4, COL / 3)}" fill="#2A1630"/>`;
    if (e.sensation) s += tiny ? dot(R.sens) : tx(cx, mid(R.sens), SENS[e.sensation] || '?', `fill="#2A1630" ${fs}`);
    if (e.cervix && e.cervix.firmness) s += tiny ? dot(R.cervix) : tx(cx, mid(R.cervix), FIRM[e.cervix.firmness] || '?', 'fill="#2A1630"');
    if (e.ovulatoryPain) s += tx(cx, mid(R.ovp), '×', `font-size="${tiny ? 11 : 14}" fill="#2A1630"`);
    if (d.k === a.peak) s += tx(cx, mid(R.fert), tiny ? 'P' : 'PK', `font-weight="700" fill="${e.fertile ? '#fff' : '#C2185B'}" ${tiny ? 'font-size="8"' : fs}`);
    if ((e.exercise || []).length) s += `<circle cx="${cx}" cy="${R.ex.y + R.ex.h / 2}" r="${Math.min(4, COL / 3)}" fill="#2E7D5B"/>`;
    if (e.notes || e.supplements || (e.noteTags || []).length) s += tiny ? `<circle cx="${cx}" cy="${R.notes.y + R.notes.h / 2}" r="${Math.min(4, COL / 3)}" fill="#6B5870"/>` : tx(cx, mid(R.notes), '✎', 'fill="#6B5870"');
    const pad = Math.min(4, COL / 6);
    symptomsOf(e).forEach((id) => {
      const r = R['sym:' + id];
      if (r) s += `<rect x="${x + pad}" y="${r.y + 4}" width="${COL - 2 * pad}" height="${r.h - 8}" rx="2" fill="#F48FB1" opacity="${LEVEL_OP[(e.symptoms[id] || {}).level] || 0.6}"/>`;
    });
    s += `<rect data-act="pday" data-arg="${d.date}" x="${x}" y="0" width="${COL}" height="${H}" fill="transparent"/>`;
  });
  if (a.fertEnd != null && a.fertEnd < n) {
    const x = (a.fertEnd + 1) * COL;
    s += `<line x1="${x}" x2="${x}" y1="${R.fert.y}" y2="${R.fert.y + R.fert.h}" stroke="#2E7D32" stroke-width="3"/>`;
  }
  return { L, s: s + '</svg>' };
}
