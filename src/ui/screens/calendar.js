import { today, add, diff, dow, fmt, nice, short, monthName, daysIn, monday } from '../../logic/dates.js';
import { LBL } from '../../data/schema.js';
import { ctx, U, E, A, cycleIndexFor, cdOf, symLabel, symptomsOf, hadSex, unprotected, realPeriod, anyPeriod, tagLabel } from '../ctx.js';
import { FLC } from '../components/curve.js';
import { esc, desk } from '../util.js';
import { svgI, IC } from '../icons.js';
import { onboarding } from './today.js';
import { paperCard, deskPaper } from './chart.js';

const PER_OP = { spotting: 0.35, light: 0.55, medium: 0.8, heavy: 1 };
const HEART = 'M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z';

/** True when the day's temp is a high temp (on or after the shift, not disturbed). */
function isHigh(x, e) {
  const k = cycleIndexFor(x);
  if (k < 0 || e.temp == null || e.tempDisturbed) return false;
  const a = A(k);
  return !!a.shift && diff(a.start, x) >= a.shift.first;
}

/** Small markers for a day: period, fluid, exercise, symptom, intercourse. */
function marks(e) {
  const m = [];
  if (anyPeriod(e.period)) m.push(`<i class="mk" style="background:#C62828;opacity:${PER_OP[e.period] ?? 1}"></i>`);
  if (e.fluid && FLC[e.fluid]) m.push(`<i class="mk sq" style="background:${FLC[e.fluid]}"></i>`);
  if ((e.exercise || []).length) m.push('<i class="mk" style="background:#2E7D5B"></i>');
  if (symptomsOf(e).length) m.push('<i class="mk" style="background:#D9822B"></i>');
  if (hadSex(e)) m.push(`<svg width="9" height="9" viewBox="0 0 24 24" aria-hidden="true"><path d="${HEART}" fill="none" stroke="${unprotected(e) ? '#C2185B' : '#A99AA5'}" stroke-width="2.4" stroke-linejoin="round"/></svg>`);
  return m.join('');
}

/** Year view colours; the legend under the months shows the same ones. */
const YC = { period: '#C62828', fertile: '#F48FB1', peak: '#C2185B', charted: '#EADFE6', empty: '#F6F1F4', future: '#FBF8FA' };

function dayColor(x, T0) {
  if (x > T0) return YC.future;
  const e = E(x);
  if (realPeriod(e.period)) return YC.period;
  if (e.peak) return YC.peak;
  if (e.fertile) return YC.fertile;
  return Object.values(e).some((v) => v != null && v !== '' && v !== 'none' && !(Array.isArray(v) && !v.length)) ? YC.charted : YC.empty;
}

export function vCal() {
  if (!ctx.S.cycles.length) return onboarding();
  const S = ctx.S, T0 = today(), z = U.cz;
  let title, sub = '';
  if (z === 'year') {
    const ys = S.cycles.map((c, i) => ({ c, i })).filter((o) => +o.c.slice(0, 4) === U.cy);
    const ls = ys.map((o) => (S.cycles[o.i + 1] ? diff(o.c, S.cycles[o.i + 1]) : null)).filter((v) => v != null);
    title = String(U.cy);
    sub = `${ys.length} cycle${ys.length === 1 ? '' : 's'} started${ls.length ? ' · shortest ' + Math.min(...ls) + ', longest ' + Math.max(...ls) : ''}`;
  } else if (z === 'month') {
    title = monthName(U.cm);
    const ks = [...new Set([U.cm + '-01', U.cm + '-' + daysIn(U.cm)].map(cycleIndexFor).filter((k) => k >= 0))];
    sub = ks.length ? 'Cycle ' + ks.map((k) => k + 1).join(' → ') : 'No cycle charted';
  } else if (z === 'week') {
    const m = monday(U.cs), c = cdOf(m);
    title = 'Week of ' + short(m);
    sub = c ? 'Cycle ' + (cycleIndexFor(m) + 1) + ' · CD ' + c + '–' + (c + 6) : '';
  } else {
    if (U.ci == null || U.ci < 0 || U.ci >= S.cycles.length) U.ci = Math.max(0, cycleIndexFor(U.cs));
    const a = A(U.ci);
    title = `Cycle ${U.ci + 1} chart`;
    sub = `${short(a.start)} – ${short(a.next ? add(a.next, -1) : T0)} · paper view`;
  }
  if (!desk()) sub += (sub ? ' · ' : '') + 'pinch to zoom';
  else if (z === 'month') sub += (sub ? ' · ' : '') + 'click a day to see it, double-click to edit';
  let h = `<div class="hdr calhdr"><div style="min-width:0"><h1 class="disp">${title}</h1><div class="sub">${sub}</div></div>
    <div class="row"><button class="round sm" data-act="calnav" data-arg="-1" aria-label="Previous">${svgI(IC.left, '#2A1630', 20)}</button><button class="round sm" data-act="calnav" data-arg="1" aria-label="Next">${svgI(IC.right, '#2A1630', 20)}</button><button class="chipbtn" data-act="caltoday">Today</button></div></div>
    <div class="seg" role="tablist" aria-label="Zoom level">${[['year', 'Year'], ['month', 'Month'], ['week', 'Week'], ['chart', 'Chart']].map(([v, l]) => `<button class="${z === v ? 'on' : ''}" data-act="calz" data-arg="${v}">${l}</button>`).join('')}</div>`;

  if (z === 'chart' && desk()) {
    h += deskPaper(A(U.ci), U.cs);
  } else if (z === 'month' && desk()) {
    h += deskMonth(T0);
  } else if (z === 'chart') {
    h += paperCard(A(U.ci), Math.min(innerWidth, 560) - 32);
  } else if (z === 'year') {
    // each month is a block (not a <button>: Safari gives a grid inside a button zero-width columns)
    h += `<div class="ygrid">${[...Array(12)].map((_, m) => {
      const ym = U.cy + '-' + String(m + 1).padStart(2, '0'), off = (dow(ym + '-01') + 6) % 7, dn = daysIn(ym);
      let g = '';
      for (let i = 0; i < off; i++) g += '<div class="yc"></div>'; // Monday first
      for (let dd = 1; dd <= dn; dd++) { const x = ym + '-' + String(dd).padStart(2, '0'); g += `<div class="yc${x === T0 ? ' today' : ''}" style="background:${dayColor(x, T0)}"></div>`; }
      const name = monthName(ym, { month: 'short' });
      return `<div class="ym" role="button" tabindex="0" data-act="calmonth" data-arg="${ym}" aria-label="Open ${monthName(ym)}"><b style="${ym === T0.slice(0, 7) ? 'color:var(--acc)' : ''}">${name}</b><div class="g" aria-hidden="true">${g}</div></div>`;
    }).join('')}</div>
    <div class="legend">${[['period', 'Period'], ['fertile', 'Fertile (your marks)'], ['peak', 'Peak'], ['charted', 'Charted'], ['empty', 'Not charted'], ['future', 'Ahead']].map(([k, l]) => `<span><span class="sw" style="background:${YC[k]};box-shadow:inset 0 0 0 1px rgba(42,22,48,.06)"></span>${l}</span>`).join('')}<span><span class="sw" style="box-shadow:inset 0 0 0 2px var(--ink)"></span>Today</span></div>`;
    const rec = S.cycles.map((c, i) => ({ i, len: S.cycles[i + 1] ? diff(c, S.cycles[i + 1]) : diff(c, T0) + 1, open: !S.cycles[i + 1] })).slice(-6);
    const mx = Math.max(35, ...rec.map((r) => r.len));
    h += `<div class="card"><h2 class="sect" style="margin-bottom:8px">Recent cycle lengths</h2>${rec.map((r) => `<div class="lenrow"><span>Cycle ${r.i + 1}</span><span style="flex:1"><i style="width:${(r.len / mx) * 100}%;${r.open ? 'opacity:.45' : ''}"></i></span><b>${r.len} d${r.open ? ' so far' : ''}</b></div>`).join('')}</div>`;
  } else if (z === 'month') {
    const off = (dow(U.cm + '-01') + 6) % 7, dn = daysIn(U.cm);
    let g = ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((x) => `<div class="dw">${x}</div>`).join('');
    for (let i = 0; i < off; i++) g += '<div class="mc out"></div>';
    for (let dd = 1; dd <= dn; dd++) {
      const x = U.cm + '-' + String(dd).padStart(2, '0'), e = E(x), c = cdOf(x);
      const cls = [x > T0 ? 'fut' : realPeriod(e.period) ? 'per' : e.fertile ? 'fer' : '', x === T0 ? 'today' : '', x === U.cs ? 'on' : '', e.peak ? 'pkd' : ''].join(' ');
      g += `<button class="mc ${cls}" data-act="calsel" data-arg="${x}" aria-label="${nice(x)}${c ? ', cycle day ' + c : ''}${e.peak ? ', peak day' : ''}">
        <span class="top"><span class="n">${dd}</span><span class="cd ${e.peak ? 'pk' : ''}">${e.peak ? 'PK' : c ? 'CD' + c : ''}</span></span>
        <span class="t ${isHigh(x, e) ? 'hi' : ''}">${e.temp != null ? e.temp.toFixed(2) : ''}</span><span class="dots">${marks(e)}</span></button>`;
    }
    h += `<div class="mgrid">${g}</div>
    <div class="legend"><span><span class="sw" style="background:#FBE3E3"></span>Period</span><span><span class="sw" style="background:var(--fertL)"></span>Fertile (your marks)</span><span><span class="sw" style="background:#4FB3BF"></span>Eggwhite</span><span><span class="sw" style="background:#2E7D5B;border-radius:5px"></span>Exercise</span><span><span class="sw" style="background:#D9822B;border-radius:5px"></span>Symptom</span><span style="color:var(--acc);font-weight:600">36.95 = high temp</span></div>`;
    if (U.cs.slice(0, 7) === U.cm) h += dayDetail(U.cs);
  } else if (z === 'week') {
    const m = monday(U.cs);
    h += `<div class="opts">${[0, 1, 2, 3, 4, 5, 6].map((i) => {
      const x = add(m, i), e = E(x), c = cdOf(x), bits = [];
      if (anyPeriod(e.period)) bits.push(LBL.period[e.period]);
      if (e.fluid) bits.push(LBL.fluid[e.fluid] + (e.fluidStretch != null ? ' ' + LBL.stretch[e.fluidStretch] : ''));
      if (e.peak) bits.push('<b style="color:var(--acc)">Peak</b>');
      if (e.fertile) bits.push('Fertile');
      if (hadSex(e)) bits.push('♥');
      (e.exercise || []).forEach((q) => bits.push(esc(q.activity)));
      symptomsOf(e).forEach((s) => bits.push(esc(symLabel(s))));
      return `<button class="wday" data-act="editday" data-arg="${x}" ${x > T0 ? 'disabled' : ''} style="${x === T0 ? 'box-shadow:inset 0 0 0 2px var(--ink)' : ''}"><span class="dt"><span>${fmt(x, { weekday: 'short' })}</span><b>${+x.slice(8)}</b></span>
        <span class="info"><b class="${isHigh(x, e) ? 'hi' : ''}">${e.temp != null ? e.temp.toFixed(2) + ' °C' : '–'}</b>${e.tempDisturbed ? ' (disturbed)' : ''}${c ? ' · CD ' + c : ''}<br>${bits.join(' · ') || (x > T0 ? '' : 'Nothing logged')}${marks(e) ? `<span class="dots" style="justify-content:flex-start;margin-top:4px">${marks(e)}</span>` : ''}</span>${svgI(IC.right, '#B9AAB4', 18)}</button>`;
    }).join('')}</div>`;
  }
  return h;
}

/** A day's details; `nav` (optional) is extra buttons for the header, such as ‹ › on the Chart. */
export function dayDetail(x, nav = '') {
  const e = E(x), c = cdOf(x), T0 = today(), l = e.exercise || [], cx = e.cervix || {};
  const f = (k, v) => `<span><span class="k">${k}</span> <b>${v || '—'}</b></span>`;
  const sex = (e.intimacy || []).map((q) => LBL.intimacy[q.type] || 'Yes').join(', ');
  const tags = (e.noteTags || []).map(tagLabel).join(', ');
  return `<div class="card daycard"><div class="between" style="align-items:baseline"><h2 class="disp" style="margin:0;font-size:20px">${nice(x)}${c ? ' · CD ' + c : ''}</h2><div class="row" style="gap:6px;align-items:center">${e.peak ? '<span class="badge b-fert">Peak day</span>' : e.fertile ? '<span class="badge b-fert">Fertile</span>' : ''}${nav}</div></div>
    <div class="dgrid">
      ${f('Temp', e.temp != null ? e.temp.toFixed(2) + ' °C' + (e.tempDisturbed ? ' (disturbed)' : '') : '')}
      ${f('Fluid', e.fluid ? LBL.fluid[e.fluid] + (e.fluidStretch != null ? ' · ' + LBL.stretch[e.fluidStretch] : '') : '')}
      ${f('Sensation', e.sensation && LBL.sensation[e.sensation])}
      ${f('Cervix', [cx.firmness && LBL.firmness[cx.firmness], cx.height && LBL.height[cx.height], cx.opening && LBL.opening[cx.opening]].filter(Boolean).join(', '))}
      ${f('Exercise', l.map((q) => esc(q.activity) + (q.minutes ? ' ' + q.minutes + '′' : '')).join(', '))}
      ${f('Symptoms', [...symptomsOf(e).map(symLabel), e.ovulatoryPain && 'Ovulatory pain'].filter(Boolean).map(esc).join(', '))}
      ${anyPeriod(e.period) ? f('Period', LBL.period[e.period]) : ''}
      ${sex ? f('Intercourse', sex) : ''}
    </div>
    ${tags ? `<div class="hint">${esc(tags)}</div>` : ''}
    ${e.notes ? `<div class="hint">“${esc(e.notes)}”</div>` : ''}
    ${x <= T0 ? `<button class="btn block soft" data-act="editday" data-arg="${x}">Edit this day</button>` : ''}</div>`;
}

/** Labelled tags for a desktop month cell, most important first. */
function tags(e) {
  const t = [];
  if (anyPeriod(e.period)) t.push(['per', LBL.period[e.period]]);
  if (e.peak) t.push(['pk', 'Peak']);
  else if (e.fertile) t.push(['fer', 'Fertile']);
  if (e.fluid && e.fluid !== 'dry') t.push(['fl', LBL.fluid[e.fluid]]);
  if (hadSex(e)) t.push([unprotected(e) ? 'sex' : 'sexp', '♥ ' + (unprotected(e) ? 'Unprotected' : 'Protected')]);
  (e.exercise || []).forEach((q) => t.push(['ex', q.activity]));
  symptomsOf(e).forEach((id) => t.push(['sym', symLabel(id)]));
  return t;
}

/** Desktop month: big cells (temp plus up to three tags) and the selected day on the right. */
function deskMonth(T0) {
  const off = (dow(U.cm + '-01') + 6) % 7, dn = daysIn(U.cm);
  let g = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((x) => `<div class="dw">${x}</div>`).join('');
  for (let i = 0; i < off; i++) g += '<div class="mc out"></div>';
  for (let dd = 1; dd <= dn; dd++) {
    const x = U.cm + '-' + String(dd).padStart(2, '0'), e = E(x), c = cdOf(x), tg = tags(e);
    const cls = [x > T0 ? 'fut' : realPeriod(e.period) ? 'per' : e.fertile ? 'fer' : '', x === T0 ? 'today' : '', x === U.cs ? 'on' : '', e.peak ? 'pkd' : ''].join(' ');
    g += `<button class="mc ${cls}" data-act="calsel" data-arg="${x}" ${x <= T0 ? `data-dbl="editday"` : ''} aria-label="${nice(x)}${c ? ', cycle day ' + c : ''}${e.peak ? ', peak day' : ''}">
      <span class="top"><span class="n">${dd}</span><span class="cd ${e.peak ? 'pk' : ''}">${c ? 'CD ' + c : ''}</span></span>
      <span class="t ${isHigh(x, e) ? 'hi' : ''}">${e.temp != null ? e.temp.toFixed(2) + (e.tempDisturbed ? ' ·d' : '') : ''}</span>
      <span class="tags">${tg.slice(0, 3).map(([k, l]) => `<i class="tg ${k}">${esc(l)}</i>`).join('')}${tg.length > 3 ? `<i class="tg more">+${tg.length - 3}</i>` : ''}</span></button>`;
  }
  const sel = U.cs.slice(0, 7) === U.cm ? dayDetail(U.cs) : '<div class="card hint">Click a day to see it here.</div>';
  return `<div class="dcols"><div class="dmain"><div class="mgrid dmgrid">${g}</div>
    <div class="legend"><span><span class="sw" style="background:#FBE3E3"></span>Period</span><span><span class="sw" style="background:var(--fertL)"></span>Fertile (your marks)</span><span style="color:var(--acc);font-weight:600">36.95 = high temp</span><span>·d = disturbed</span></div></div>
    <div class="dside dsticky">${sel}</div></div>`;
}
