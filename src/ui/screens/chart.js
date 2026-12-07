import { today, add, diff, nice, short } from '../../logic/dates.js';
import { cycleStats } from '../../logic/cycle.js';
import { ctx, U, E, A } from '../ctx.js';
import { svgI, IC } from '../icons.js';
import { curveDays, curveSVG, marksSVG, symSVG, FLC } from '../components/curve.js';
import { paperSVG } from '../components/paper.js';
import { onboarding } from './today.js';

export function vChart() {
  if (!ctx.S.cycles.length) return onboarding();
  if (U.ci == null || U.ci < 0 || U.ci >= ctx.S.cycles.length) U.ci = ctx.S.cycles.length - 1;
  const a = A(U.ci), T0 = today(), cdT = a.next ? null : diff(a.start, T0) + 1, endD = a.next ? add(a.next, -1) : T0, st = cycleStats(ctx.S.cycles);
  let h = `<div class="hdr"><button class="round" data-act="cnav" data-arg="-1" aria-label="Previous cycle" ${U.ci === 0 ? 'disabled' : ''}>${svgI(IC.left, '#2A1630', 20)}</button>
    <div style="text-align:center"><h1 class="disp" style="font-size:24px">Cycle ${U.ci + 1}</h1><div class="sub">${short(a.start)} – ${short(endD)} · ${a.len ? a.len + ' days' : 'day ' + cdT}</div></div>
    <button class="round" data-act="cnav" data-arg="1" aria-label="Next cycle" ${U.ci === ctx.S.cycles.length - 1 ? 'disabled' : ''}>${svgI(IC.right, '#2A1630', 20)}</button></div>
    <div class="seg" role="tablist"><button role="tab" class="${U.cmode === 'curve' ? 'on' : ''}" data-act="cmode" data-arg="curve">Curve</button><button role="tab" class="${U.cmode === 'paper' ? 'on' : ''}" data-act="cmode" data-arg="paper">Paper chart</button></div>`;
  const W = Math.min(innerWidth, 560) - 32;
  if (U.cmode === 'curve') {
    const days = curveDays(a);
    if (!U.csel || !days.some((x) => x.date === U.csel)) {
      const w = days.filter((x) => x.date <= T0 && x.e.temp != null);
      U.csel = w.length ? w[w.length - 1].date : days[Math.min(days.length - 1, (cdT || 1) - 1)].date;
    }
    const sk = diff(a.start, U.csel), se = E(U.csel);
    const tv = se.temp == null ? 'No temperature' : se.temp.toFixed(2) + ' °C' + (se.tempDisturbed ? ' · disturbed' : a.shift && sk >= a.shift.first ? ' · high #' + (sk - a.shift.first + 1) : '');
    h += `<div class="card" style="padding:14px 0 12px;display:flex;flex-direction:column;gap:8px">
      <button class="tipbar" data-act="cedit"><span>${nice(U.csel)} · CD ${sk + 1} ›</span><b>${tv}</b></button>
      ${curveSVG(a, days, W, U.csel)}${marksSVG(a, days, W)}</div>
      <div class="legend"><span><span class="sw" style="background:#C2185B;border-radius:5px"></span>high temp</span><span><span class="sw" style="background:#1565C0;height:2px;vertical-align:3px"></span>coverline${a.coverline != null ? ' ' + a.coverline.toFixed(2) : ''}</span><span><span class="sw" style="background:#FCE4EF"></span>fertile (your marks)</span>${Object.entries(FLC).map(([k, c]) => `<span><span class="sw" style="background:${c};border-radius:5px"></span>${k}</span>`).join('')}</div>
      <div class="card"><div class="between" style="margin-bottom:8px"><h2 class="sect">Symptoms & activity</h2><button class="chipbtn" data-act="tab" data-arg="set">Edit rows</button></div>${symSVG(a, days, W - 36)}</div>`;
  } else {
    const { L, s } = paperSVG(a, U.col);
    h += `<div class="card" style="padding:12px 0 0;overflow:hidden"><div class="between" style="padding:0 12px 12px"><span class="hint">Tap a day to edit it</span>
      <div class="row"><button class="round sm" data-act="pzoom" data-arg="-1" aria-label="Zoom out">−</button><button class="round sm" data-act="pzoom" data-arg="1" aria-label="Zoom in">+</button><button class="round sm" data-act="rot" data-arg="1" aria-label="Rotate to landscape">${svgI(IC.rotate, '#2A1630', 20)}</button></div></div>
      <div class="chartwrap"><div class="labels">${L}</div><div class="pscroll">${s}</div></div></div>
      <div class="legend"><span>♥ intercourse (grey = protected)</span><span>St Cr EW = sticky, creamy, eggwhite</span><span>D St M W L = sensation</span><span><span class="sw" style="background:#2E7D32"></span>end of fertile phase</span><span>Turn the phone sideways for the full chart</span></div>`;
  }
  const fe = a.fertEnd != null
    ? ['CD ' + (a.fertEnd + 1) + ', evening', 'later of peak +3 and the confirmed shift']
    : ['Waiting', !a.shift && a.peak == null ? 'for peak day and temp shift' : !a.shift ? 'for the temp shift' : 'for the peak day'];
  h += `<div class="card" style="padding:6px 18px">
    <div class="stat"><span class="k">Peak day</span><span class="v">${a.peak != null ? 'CD ' + (a.peak + 1) + `<small>${nice(add(a.start, a.peak))}</small>` : '–'}</span></div>
    <div class="stat"><span class="k">Temperature shift</span><span class="v">${a.shift ? 'CD ' + (a.shift.first + 1) + `<small>confirmed CD ${a.shift.confirm + 1}</small>` : '–'}</span></div>
    <div class="stat"><span class="k">Coverline</span><span class="v">${a.coverline != null ? a.coverline.toFixed(2) + ' °C' : '–'}</span></div>
    <div class="stat"><span class="k">Fertile phase ended</span><span class="v">${fe[0]}<small>${fe[1]}</small></span></div>
    <div class="stat"><span class="k">Luteal phase</span><span class="v">${a.luteal != null ? a.luteal + ' days' : a.shift ? Math.min(diff(a.start, T0), a.days.length - 1) - a.shift.first + 1 + ' days so far' : '–'}</span></div>
    <div class="stat"><span class="k">Cycle length</span><span class="v">${a.len ? a.len + ' days' : cdT + ' days so far'}<small>${st ? 'last ' + st.n + ': ' + st.short + '–' + st.long : 'no finished cycles yet'}</small></span></div>
    <p class="hint" style="margin:6px 0 10px">Calculations follow the TCOYF rules as a helper. Your own reading of the chart comes first.</p></div>`;
  return h;
}

export function rotHTML() {
  const a = A(U.ci), { L, s } = paperSVG(a, U.col), endD = a.next ? add(a.next, -1) : today();
  return `<div class="rh"><button class="round sm" data-act="rot" data-arg="0" aria-label="Back to portrait">${svgI(IC.left, '#2A1630', 20)}</button>
    <h2 class="disp">Cycle ${U.ci + 1} · whole cycle<small>${short(a.start)} – ${short(endD)}${a.peak != null ? ' · peak CD ' + (a.peak + 1) : ''}${a.shift ? ' · shift CD ' + (a.shift.first + 1) : ''}${a.coverline != null ? ' · coverline ' + a.coverline.toFixed(2) : ''}</small></h2>
    <button class="round sm" data-act="pzoom" data-arg="-1" aria-label="Zoom out">−</button><button class="round sm" data-act="pzoom" data-arg="1" aria-label="Zoom in">+</button></div>
    <div class="rb"><div class="chartwrap"><div class="labels">${L}</div><div>${s}</div></div></div>`;
}
