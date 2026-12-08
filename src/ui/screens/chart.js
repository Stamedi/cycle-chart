import { today, add, diff, nice, short } from '../../logic/dates.js';
import { cycleStats, fertEndReason, fertEndWaiting } from '../../logic/cycle.js';
import { ctx, U, E, A } from '../ctx.js';
import { svgI, IC } from '../icons.js';
import { curveDays, chartGrid } from '../components/curve.js';
import { paperSVG } from '../components/paper.js';
import { fitCol } from '../gestures.js';
import { desk } from '../util.js';
import { dayDetail } from './calendar.js';
import { onboarding } from './today.js';

export function vChart() {
  if (!ctx.S.cycles.length) return onboarding();
  if (U.ci == null || U.ci < 0 || U.ci >= ctx.S.cycles.length) U.ci = ctx.S.cycles.length - 1;
  const a = A(U.ci), T0 = today(), cdT = a.next ? null : diff(a.start, T0) + 1, endD = a.next ? add(a.next, -1) : T0, st = cycleStats(ctx.S.cycles);
  if (desk()) return deskChart(a, cdT, endD);
  let h = `<div class="hdr"><button class="round" data-act="cnav" data-arg="-1" aria-label="Previous cycle" ${U.ci === 0 ? 'disabled' : ''}>${svgI(IC.left, '#2A1630', 20)}</button>
    <div style="text-align:center"><h1 class="disp" style="font-size:24px">Cycle ${U.ci + 1}</h1><div class="sub">${short(a.start)} – ${short(endD)} · ${a.len ? a.len + ' days' : 'day ' + cdT}</div></div>
    <button class="round" data-act="cnav" data-arg="1" aria-label="Next cycle" ${U.ci === ctx.S.cycles.length - 1 ? 'disabled' : ''}>${svgI(IC.right, '#2A1630', 20)}</button></div>
    <div class="seg" role="tablist"><button role="tab" class="${cmode() === 'curve' ? 'on' : ''}" data-act="cmode" data-arg="curve">Curve</button><button role="tab" class="${cmode() === 'paper' ? 'on' : ''}" data-act="cmode" data-arg="paper">Paper chart</button></div>`;
  const W = Math.min(innerWidth, innerWidth >= 768 ? 720 : 560) - 32; // the card's width (main is 720px wide on tablets)
  if (cmode() === 'curve') {
    const days = curveDays(a);
    if (!U.csel || !days.some((x) => x.date === U.csel)) {
      const w = days.filter((x) => x.date <= T0 && x.e.temp != null);
      U.csel = w.length ? w[w.length - 1].date : days[Math.min(days.length - 1, (cdT || 1) - 1)].date;
    }
    if (!days.some((x) => x.e.temp != null)) h += '<div class="note" style="margin:0">No temperatures in this cycle yet – log one on Today and the curve starts here.</div>';
    h += `<div class="card cgcard">${selDayHTML()}
      ${chartGrid(a, days, W - 32, U.csel, true)}
      ${curveLegend(a)}</div>`;
  } else {
    h += paperCard(a, W);
  }
  h += `<div class="card" style="padding:6px 18px">${statRows(a)}
    <p class="hint" style="margin:6px 0 10px">Calculations follow the TCOYF rules as a helper. Your own reading of the chart comes first.</p></div>`;
  return h;
}

/** The Curve view's legend on one line, with ⓘ for the lane colours and hearts (the values are in the stats below). */
function curveLegend(a) {
  return `<div class="cleg"><span><span class="sw" style="background:#C2185B;border-radius:5px"></span>high temp</span>
    ${a.coverline != null ? '<span style="color:#1565C0">┄ coverline</span>' : ''}
    ${a.shift ? '<span style="color:#C2185B">│ shift</span>' : ''}
    ${a.fert ? '<span><span class="sw" style="background:#FCE4EF"></span>fertile</span>' : ''}
    <button class="ibtn" data-act="open" data-arg="chartinfo" aria-label="What the colours and hearts mean">i</button></div>`;
}

/** The Chart view in use: Curve is the portrait default, the paper chart the desktop one. */
const cmode = () => U.cmode || (desk() ? 'paper' : 'curve');

/** Can the selected chart day move one day back (-1) / forward (+1)? Never before the first cycle or past today. */
export function canStep(d, v) {
  return v < 0 ? !!ctx.S.cycles.length && d > A(0).start : d < today();
}

/** The selected-day card above the curve (phone) or below it (desktop), with ‹ › to move one day. */
export function selDayHTML() {
  const d = U.csel, b = (v) => `<button class="round sm" data-act="cday" data-arg="${v}" aria-label="${v < 0 ? 'Previous' : 'Next'} day" ${canStep(d, v) ? '' : 'disabled'}>${svgI(v < 0 ? IC.left : IC.right, '#2A1630', 18)}</button>`;
  if (desk()) return `<div id="selday">${dayDetail(d, b(-1) + b(1))}</div>`;
  const { title, val } = selInfo(d);
  return `<div id="selday" class="selday">${b(-1)}<button class="tipbar" data-act="cedit"><span>${title} ›</span><b>${val}</b></button>${b(1)}</div>`;
}

/** Date · CD and the temperature reading for a chart day. */
export function selInfo(d) {
  const a = A(U.ci), sk = diff(a.start, d), se = E(d);
  const val = se.temp == null ? 'No temperature' : se.temp.toFixed(2) + ' °C' + (se.tempDisturbed ? ' · disturbed' : a.shift && sk >= a.shift.first ? ' · high #' + (sk - a.shift.first + 1) : '');
  return { title: `${nice(d)} · CD ${sk + 1}`, val, temp: se.temp == null ? 'no temp' : se.temp.toFixed(2) + ' °C' };
}

/** The paper grid with one snap point per whole day column, so scrolling never stops on a half-cut column. */
function snapGrid(svg, n, col) {
  if (col !== Math.round(col)) return svg; // the whole cycle fits; nothing to snap
  let p = '';
  for (let k = 0; k < n; k++) p += `<i style="left:${k * col}px"></i>`;
  return `<div class="snapin">${svg}<div class="snaps" aria-hidden="true">${p}</div></div>`;
}

/** The portrait paper chart card with its range choices, shared by Chart and Calendar. */
export function paperCard(a, W) {
  // day columns sized so the chosen range fits beside the frozen labels
  const avail = W - 101, span = { cycle: a.days.length, '2w': 14, '1w': 7 }[U.prange] || 14;
  U.pcol = U.prange === 'cycle' ? Math.max(6, avail / span) : Math.max(12, Math.floor(avail / span));
  const { L, s } = paperSVG(a, U.pcol);
  const rb = (v, t) => `<button class="pill sm ${U.prange === v ? 'on dark' : ''}" data-act="prange" data-arg="${v}" aria-pressed="${U.prange === v}">${t}</button>`;
  return `<div class="card" style="padding:12px 0 0;overflow:hidden">
    <div class="between" style="padding:0 12px 10px;gap:8px"><span class="hint">Tap a day to edit it</span>
    <div class="row" style="gap:6px;flex:none"><button class="pill sm" data-act="ptoday">Today</button><button class="round sm" data-act="rot" data-arg="1" aria-label="Rotate to landscape">${svgI(IC.rotate, '#2A1630', 20)}</button></div></div>
    <div class="pills" style="padding:0 12px 12px;flex-wrap:nowrap">${rb('cycle', 'Whole cycle')}${rb('2w', '2 weeks')}${rb('1w', '1 week')}</div>
    <div class="chartwrap"><div class="labels">${L}</div><div class="pscroll" ${U.prange === 'cycle' ? '' : `style="flex:none;width:${span * U.pcol}px"`}>${snapGrid(s, a.days.length, U.pcol)}</div></div></div>
    <div class="legend"><span>Count: <b style="color:#1565C0">temp</b> · <b style="color:#C2185B">peak</b></span><span>♥ intercourse (grey = protected)</span><span>St Cr EW = sticky, creamy, eggwhite</span><span>D St M W L = sensation</span><span><span class="sw" style="background:#2E7D32"></span>end of fertile phase</span><span>Turn the phone sideways for the whole cycle</span></div>`;
}

export function rotHTML() {
  // the rotated view is as wide as the phone is long; fit the whole cycle into it
  const a = A(U.ci), long = matchMedia('(orientation: landscape)').matches ? innerWidth : innerHeight;
  U.rotFit = fitCol(long - 16, 100, a.days.length);
  const { L, s } = paperSVG(a, U.rotCol || U.rotFit), endD = a.next ? add(a.next, -1) : today();
  return `<div class="rh"><button class="round sm" data-act="rot" data-arg="0" aria-label="Back to portrait">${svgI(IC.left, '#2A1630', 20)}</button>
    <h2 class="disp">Cycle ${U.ci + 1} · whole cycle<small>${short(a.start)} – ${short(endD)}${a.peak != null ? ' · peak CD ' + (a.peak + 1) : ''}${a.shift ? ' · shift CD ' + (a.shift.first + 1) : ''}${a.coverline != null ? ' · coverline ' + a.coverline.toFixed(2) : ''}</small></h2>
    <button class="round sm" data-act="pzoom" data-arg="-1" aria-label="Zoom out">−</button><button class="round sm" data-act="pzoom" data-arg="1" aria-label="Zoom in">+</button></div>
    <div class="rb"><div class="chartwrap"><div class="labels">${L}</div><div>${s}</div></div></div>`;
}

/** The TCOYF results for cycle a as stat rows: peak, shift, coverline, fertile end, luteal, length. */
export function statRows(a) {
  const T0 = today(), cdT = a.next ? null : diff(a.start, T0) + 1, st = cycleStats(ctx.S.cycles);
  const fe = a.fertEnd != null
    ? ['CD ' + (a.fertEnd + 1) + ', evening', fertEndReason(a)]
    : ['Waiting', 'for the ' + fertEndWaiting(a)];
  return `<div class="stat"><span class="k">Peak day</span><span class="v">${a.peak != null ? 'CD ' + (a.peak + 1) + `<small>${nice(add(a.start, a.peak))}</small>` : '–'}</span></div>
    <div class="stat"><span class="k">Temperature shift</span><span class="v">${a.shift ? 'CD ' + (a.shift.first + 1) + `<small>confirmed CD ${a.shift.confirm + 1}</small>` : '–'}</span></div>
    <div class="stat"><span class="k">Coverline</span><span class="v">${a.coverline != null ? a.coverline.toFixed(2) + ' °C' : '–'}</span></div>
    <div class="stat"><span class="k">Fertile phase ended</span><span class="v">${fe[0]}<small>${fe[1]}</small></span></div>
    <div class="stat"><span class="k">Luteal phase</span><span class="v">${lutealText(a)}</span></div>
    <div class="stat"><span class="k">Cycle length</span><span class="v">${a.len ? a.len + ' days' : cdT + ' days so far'}<small>${st ? 'last ' + st.n + ': ' + st.short + '–' + st.long : 'no finished cycles yet'}</small></span></div>`;
}

export function lutealText(a) {
  const T0 = today();
  return a.luteal != null ? a.luteal + ' days' : a.shift ? Math.min(diff(a.start, T0), a.days.length - 1) - a.shift.first + 1 + ' days so far' : '–';
}

/* ---------- desktop ---------- */

function deskChart(a, cdT, endD) {
  const T0 = today(), n = ctx.S.cycles.length;
  if (!U.csel || U.csel < a.start || U.csel > (a.next ? add(a.next, -1) : T0)) U.csel = a.next ? a.start : T0;
  const fe = a.fertEnd != null ? ['CD ' + (a.fertEnd + 1), 'evening · ' + fertEndReason(a)] : ['Waiting', 'for the ' + fertEndWaiting(a)];
  const tile = (k, v, sm) => `<div class="stile"><span class="k">${k}</span><b>${v}</b>${sm ? `<small>${sm}</small>` : ''}</div>`;
  let h = `<div class="dhead"><div><h1 class="disp">Cycle ${U.ci + 1}</h1><div class="sub">${short(a.start)} – ${short(endD)} · ${a.len ? a.len + ' days' : 'day ' + cdT + ', running'}</div></div>
    <div class="row"><button class="btn sm" data-act="cnav" data-arg="-1" ${U.ci === 0 ? 'disabled' : ''}>‹ Previous cycle</button><button class="btn sm" data-act="cnav" data-arg="1" ${U.ci === n - 1 ? 'disabled' : ''}>Next cycle ›</button>
    <div class="seg" style="width:220px">${['curve', 'paper'].map((v) => `<button class="${cmode() === v ? 'on' : ''}" data-act="cmode" data-arg="${v}">${v === 'curve' ? 'Curve' : 'Paper chart'}</button>`).join('')}</div>
    <button class="btn sm" data-act="print">${svgI(IC.print, '#2A1630', 18)} Print / PDF</button></div></div>
    <div class="stiles">${tile('Peak day', a.peak != null ? 'CD ' + (a.peak + 1) : '–', a.peak != null ? nice(add(a.start, a.peak)) : 'not marked yet')}
      ${tile('Temperature shift', a.shift ? 'CD ' + (a.shift.first + 1) : '–', a.shift ? 'confirmed CD ' + (a.shift.confirm + 1) : 'no shift yet')}
      ${tile('Coverline', a.coverline != null ? a.coverline.toFixed(2) + ' °C' : '–', '')}
      ${tile('Fertile phase ended', fe[0], fe[1])}
      ${tile('Luteal phase', lutealText(a), '')}</div>`;
  if (cmode() === 'curve') {
    const W = Math.min(1180, innerWidth - 232 - 80) - 2, days = curveDays(a);
    h += `<div class="card cgcard">${chartGrid(a, days, W - 32, U.csel, false)}${curveLegend(a)}</div>
      <div class="dcols"><div class="dmain">${selDayHTML()}</div><div class="dside"></div></div>`;
  } else h += deskPaper(a, U.csel);
  return h;
}

/** Desktop paper chart: the whole cycle at U.dcol px per day (Ctrl/⌘ + scroll or − / + to zoom), then the selected day. */
export function deskPaper(a, sel) {
  U.pcol = U.dcol;
  const { L, s } = paperSVG(a, U.dcol);
  return `<div class="card" style="padding:12px 0 0;overflow:hidden">
    <div class="between" style="padding:0 16px 10px"><span class="hint">Click a day to see it below · Ctrl/⌘ + scroll to zoom</span>
    <div class="row" style="gap:6px"><button class="round sm" data-act="dzoom" data-arg="-1" aria-label="Zoom out">−</button><button class="round sm" data-act="dzoom" data-arg="1" aria-label="Zoom in">+</button></div></div>
    <div class="chartwrap"><div class="labels">${L}</div><div class="pscroll">${snapGrid(s, a.days.length, U.dcol)}</div></div></div>
    <div class="legend"><span>Count: <b style="color:#1565C0">temp</b> · <b style="color:#C2185B">peak</b></span><span>♥ intercourse (grey = protected)</span><span>St Cr EW = sticky, creamy, eggwhite</span><span>D St M W L = sensation</span><span><span class="sw" style="background:#2E7D32"></span>end of fertile phase</span></div>
    ${sel ? dayDetail(sel) : ''}`;
}

/** Print view: one cycle's paper chart sized to fit one landscape A4 page. */
export function printHTML() {
  if (!ctx.S.cycles.length) return '';
  const k = U.ci != null && U.ci >= 0 ? U.ci : ctx.S.cycles.length - 1, a = A(k), T0 = today();
  const endD = a.next ? add(a.next, -1) : T0, n = a.days.length;
  const col = Math.max(8, Math.min(28, Math.floor((1040 - 100) / n)));
  const { L, s } = paperSVG(a, col), H = +(/height="([\d.]+)"/.exec(L) || [0, 600])[1];
  const zoom = Math.min(1, 1040 / (100 + n * col), 680 / (H + 44));
  return `<div style="zoom:${zoom.toFixed(3)}"><h1>Cycle ${k + 1} · ${short(a.start)} – ${short(endD)}${a.len ? ' · ' + a.len + ' days' : ''}<small>${[a.peak != null && 'Peak CD ' + (a.peak + 1), a.shift && 'Shift CD ' + (a.shift.first + 1), a.coverline != null && 'Coverline ' + a.coverline.toFixed(2) + ' °C', a.fertEnd != null && 'Fertile phase ended evening of CD ' + (a.fertEnd + 1)].filter(Boolean).join(' · ')}</small></h1>
    <div class="chartwrap"><div class="labels">${L}</div><div>${s}</div></div></div>`;
}
