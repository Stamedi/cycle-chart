// The paper chart grid, laid out like the TCOYF paper chart.
import { today, dow } from '../../logic/dates.js';
import { validTemp } from '../../logic/cycle.js';
import { esc } from '../util.js';
import { hadSex, unprotected, symptomsOf, visibleSymptoms, chartLabel } from '../ctx.js';

const FL = { dry: ['—', '#fff', '#999'], sticky: ['St', '#FFF3C4', '#8A6D00'], creamy: ['Cr', '#DBEAFE', '#1E4F9C'], eggwhite: ['EW', '#B2EBF2', '#00606B'] };
// stronger fill colours for compact columns, where there's no room for the St/Cr/EW letters
const FLC_TINY = { dry: '#D8CBD4', sticky: '#E0B83C', creamy: '#7FA7E0', eggwhite: '#4FB3BF' };
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const PER = { spotting: 0.25, light: 0.45, medium: 0.7, heavy: 1 };
const SENS = { dry: 'D', sticky: 'St', moist: 'M', wet: 'W', lube: 'L' };
const FIRM = { firm: 'F', medium: 'M', soft: 'S' };
const LEVEL_OP = { mild: 0.6, moderate: 0.8, strong: 1 };

const DOW3 = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const PAPER_LW = 100;
const GRID = 'rgba(42,22,48,.06)';

/** Returns {L: label column html, s: grid svg, H: height} for cycle analysis a with day columns COL px wide. */
export function paperSVG(a, COL) {
  const SH = 9, LW = PAPER_LW, T0 = today(), n = a.days.length;
  const temps = a.days.map((d) => d.e.temp).filter((t) => t != null);
  let tmin = 36.0, tmax = 37.2;
  if (temps.length) {
    tmin = Math.min(tmin, Math.floor((Math.min(...temps) - 0.05) * 20) / 20);
    tmax = Math.max(tmax, Math.ceil((Math.max(...temps) + 0.05) * 20) / 20);
  }
  const steps = Math.round((tmax - tmin) * 20), TH = steps * SH + SH;
  const tiny = COL < 12;
  const head = (t) => ({ key: 'h:' + t, h: 18, label: t, head: true });
  const rows = [
    { key: 'hd', h: tiny ? 28 : COL < 46 ? 40 : 34, label: 'Cycle day' },
    head('Temperature'),
    { key: 'cnt', h: 24, label: 'Count' }, { key: 'temp', h: TH, label: '' },
    head('Signs'),
    { key: 'fluid', h: 22, label: 'Period / fluid' }, { key: 'sens', h: 19, label: 'Sensation' },
    { key: 'cervix', h: 19, label: 'Cervix' }, { key: 'ovp', h: 17, label: 'Ov. pain' }, { key: 'fert', h: 20, label: 'Fertile / peak' },
    head('Intimacy'),
    { key: 'sex', h: 20, label: 'Intercourse' },
    head('Symptoms & more'), // the long name doesn't fit the label column
    { key: 'ex', h: 18, label: 'Exercise' }, { key: 'notes', h: 19, label: 'Notes' },
    ...visibleSymptoms().map((s) => ({ key: 'sym:' + s.id, h: 17, label: chartLabel(s) })),
  ];
  let y = 0;
  const R = {};
  rows.forEach((r) => { r.y = y; y += r.h; R[r.key] = r; });
  const H = y, W = n * COL;
  const ty = (t) => R.temp.y + SH / 2 + (tmax - t) * 20 * SH;
  const tx = (x, yy, s, at = '') => `<text x="${x}" y="${yy}" ${at}>${s}</text>`;
  const mid = (r) => r.y + r.h / 2 + 4;
  const on = (t, step) => Math.abs(t / step - Math.round(t / step)) < 1e-6;

  // labels: html, so a long name ends in an ellipsis inside its row; section headings are
  // full-width bands (they continue across the day columns, with no grid behind them)
  // and their names fit inside the label column
  const px = (v) => `${+v.toFixed(2)}px`;
  let L = `<div class="plab" style="width:${LW}px;height:${H}px">`;
  rows.forEach((r) => {
    const box = `top:${px(r.y)};height:${px(r.h)};line-height:${px(r.h)}`;
    L += r.head ? `<div class="plh" style="${box}">${esc(r.label)}</div>` : `<div class="pl" style="${box}">${esc(r.label)}</div>`;
  });
  L += `<div class="pl pdeg" style="top:${R.temp.y + 4}px">°C</div>`;
  // axis: every 0.2 °C only, 37.0 bold
  for (let k = 0; k <= steps; k++) {
    const t = tmax - k * 0.05;
    if (on(t, 0.2)) L += `<div class="ptick${Math.abs(t - 37) < 1e-6 ? ' b' : ''}" style="top:${px(Math.max(R.temp.y + 1, Math.min(R.temp.y + TH - 15, ty(t) - 7)))}">${t.toFixed(1)}</div>`;
  }
  L += '</div>';

  let s = `<svg width="${W}" height="${H}" font-size="11" text-anchor="middle">`;
  const top = R.fluid.y; // where the sign rows start: no vertical lines from here, alternate columns tinted instead
  a.days.forEach((d) => {
    const x = d.k * COL;
    if (d.k % 2) s += `<rect x="${x}" y="${top}" width="${COL}" height="${H - top}" fill="rgba(42,22,48,.022)"/>`;
    if (d.e.fertile) s += `<rect x="${x}" y="${R.temp.y}" width="${COL}" height="${TH}" fill="#FCE4EF"/><rect x="${x}" y="${R.fert.y}" width="${COL}" height="${R.fert.h}" fill="#FCE4EF"/>`;
    if (d.date === T0) s += `<rect x="${x}" y="0" width="${COL}" height="${H}" fill="rgba(255,193,7,.12)"/>`;
    if (d.date > T0) s += `<rect x="${x}" y="0" width="${COL}" height="${H}" fill="rgba(42,22,48,.02)"/>`;
  });
  // grid: 0.1 lines, the 0.05 halves fainter, 37.0 stronger
  for (let k = 0; k <= steps; k++) {
    const t = tmax - k * 0.05, yy = ty(t), is37 = Math.abs(t - 37) < 1e-6;
    s += `<line x1="0" x2="${W}" y1="${yy}" y2="${yy}" stroke="${is37 ? '#C9BAC4' : on(t, 0.1) ? GRID : 'rgba(42,22,48,.03)'}" ${is37 ? 'stroke-width="1.2"' : ''}/>`;
  }
  rows.forEach((r) => { s += `<line x1="0" x2="${W}" y1="${r.y + r.h - 0.5}" y2="${r.y + r.h - 0.5}" stroke="${GRID}"/>`; });
  for (let k = 0; k <= n; k++) s += `<line x1="${k * COL}" x2="${k * COL}" y1="0" y2="${top}" stroke="${GRID}"/>`;
  // section headings last: a clean band with nothing behind it
  rows.forEach((r) => { if (r.head) s += `<rect x="0" y="${r.y}" width="${W}" height="${r.h}" fill="#F7F2F5"/>`; });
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
  const every5 = (k) => k === 0 || ((k + 1) % 5 === 0 && k < n - 1);
  a.days.forEach((d) => {
    const x = d.k * COL, cx = x + COL / 2, e = d.e, hd = R.hd;
    // one header cell: cycle day bold, the date small underneath (shorter in narrow columns)
    const dd = +d.date.slice(8), mm = +d.date.slice(5, 7), w3 = DOW3[dow(d.date)];
    // day numbers: regular weight, bold only for today and peak day; smaller in narrow columns so they never touch
    const strong = d.date === T0 || d.k === a.peak, dw = `fill="#2A1630" ${strong ? 'font-weight="700"' : ''}`;
    const dfs = COL >= 26 ? 12 : COL >= 17 ? 11 : 9.5;
    if (tiny) {
      if (every5(d.k)) s += tx(cx, hd.y + 12, d.cd, `${dw} font-size="9"`) + tx(cx, hd.y + 23, dd, 'font-size="8" fill="#8A7A8E"');
    } else {
      s += tx(cx, hd.y + 15, d.cd, `${dw} font-size="${dfs}"`);
      if (COL >= 46) s += tx(cx, hd.y + 28, `${w3} ${dd}/${mm}`, 'font-size="9" fill="#8A7A8E"');
      else if (COL >= 30) s += tx(cx, hd.y + 26, w3, 'font-size="9" fill="#8A7A8E"') + tx(cx, hd.y + 36, `${dd}/${mm}`, 'font-size="9" fill="#8A7A8E"');
      else {
        const big = dd === 1 || d.k === 0; // month name on the 1st and on CD 1
        s += tx(cx, hd.y + 26, w3[0], 'font-size="9" fill="#8A7A8E"') + tx(cx, hd.y + 36, big ? MON[mm - 1] : dd, `font-size="${big && COL < 22 ? 7.5 : 9}" fill="#8A7A8E" ${big ? 'font-weight="700"' : ''}`);
      }
    }
    // Count: temp count (blue) on top, peak count (pink) underneath
    const sm = `font-size="${tiny ? 8 : 10}"`, c = R.cnt;
    if (a.shift && d.k >= a.shift.first && (!tiny || d.k <= a.shift.confirm)) s += tx(cx, c.y + 10, d.k - a.shift.first + 1, `fill="#1565C0" ${sm} ${d.k === a.shift.confirm ? 'font-weight="700"' : ''}`);
    if (a.peak != null) {
      if (d.k === a.peak) s += tx(cx, c.y + 21, tiny ? 'P' : 'PK', `font-weight="700" fill="#C2185B" ${sm}`);
      else if (d.k > a.peak && d.k <= a.peak + 3) s += tx(cx, c.y + 21, d.k - a.peak, `fill="#C2185B" ${sm}`);
    }
    if (hadSex(e)) s += tx(cx, mid(R.sex) + 1, '♥', `font-size="${tiny ? 10 : 14}" fill="${unprotected(e) ? '#C2185B' : '#B9AAB4'}"`);
    if (e.period && e.period !== 'none') {
      s += e.period === 'spotting'
        ? `<circle cx="${cx}" cy="${R.fluid.y + R.fluid.h / 2}" r="3" fill="#C62828"/>`
        : `<circle cx="${cx}" cy="${R.fluid.y + R.fluid.h / 2}" r="${Math.min(7, COL / 2.4)}" fill="#C62828" opacity="${PER[e.period] ?? 1}"/>`;
    } else if (e.fluid && FL[e.fluid]) {
      // a chip with its letters when they fit inside the cell; a solid colour chip when they don't
      const f = FL[e.fluid], cwid = COL - (COL < 20 ? 2 : 4), fz = COL < 26 ? 8 : 10;
      const fits = !tiny && f[0].length * fz * 0.68 + 3 <= cwid;
      s += `<rect x="${x + (COL - cwid) / 2}" y="${R.fluid.y + 3}" width="${cwid}" height="${R.fluid.h - 6}" rx="3" fill="${fits ? f[1] : FLC_TINY[e.fluid]}"/>` + (fits ? tx(cx, mid(R.fluid), f[0], `font-size="${fz}" font-weight="600" fill="${f[2]}"`) : '');
    }
    const dot = (r) => `<circle cx="${cx}" cy="${r.y + r.h / 2}" r="${Math.min(4, COL / 3)}" fill="#2A1630"/>`;
    if (e.sensation) s += tiny ? dot(R.sens) : tx(cx, mid(R.sens), SENS[e.sensation] || '?', `fill="#2A1630" ${fs}`);
    if (e.cervix && e.cervix.firmness) s += tiny ? dot(R.cervix) : tx(cx, mid(R.cervix), FIRM[e.cervix.firmness] || '?', 'fill="#2A1630"');
    if (e.ovulatoryPain) s += tx(cx, mid(R.ovp), '×', `font-size="${tiny ? 11 : 14}" fill="#2A1630"`);
    if (d.k === a.peak) s += tx(cx, mid(R.fert), tiny ? 'P' : 'PK', `font-weight="700" fill="#C2185B" ${tiny ? 'font-size="8"' : fs}`);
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
  return { L, s: s + '</svg>', H };
}
