import { today, add, diff, dow, fmt, nice, short, monthName, daysIn, monday } from '../../logic/dates.js';
import { LBL } from '../../data/schema.js';
import { ctx, U, E, cycleIndexFor, cdOf, symLabel, symptomsOf, hadSex, realPeriod, anyPeriod } from '../ctx.js';
import { esc } from '../util.js';
import { svgI, IC } from '../icons.js';
import { onboarding } from './today.js';

function dayColor(x, T0) {
  if (x > T0) return '#F5F0F3';
  const e = E(x);
  if (realPeriod(e.period)) return '#C62828';
  if (e.period === 'spotting') return '#E57373';
  if (e.peak) return '#C2185B';
  if (e.fertile) return '#F48FB1';
  return cycleIndexFor(x) >= 0 ? '#EADFE6' : '#F5F0F3';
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
  } else {
    const m = monday(U.cs), c = cdOf(m);
    title = 'Week of ' + short(m);
    sub = c ? 'Cycle ' + (cycleIndexFor(m) + 1) + ' · CD ' + c + '–' + (c + 6) : '';
  }
  let h = `<div class="hdr"><div><h1 class="disp" style="font-size:24px">${title}</h1><div class="sub">${sub}</div></div>
    <div class="row"><button class="round sm" data-act="calnav" data-arg="-1" aria-label="Previous">${svgI(IC.left, '#2A1630', 20)}</button><button class="round sm" data-act="calnav" data-arg="1" aria-label="Next">${svgI(IC.right, '#2A1630', 20)}</button><button class="chipbtn" data-act="caltoday">Today</button></div></div>
    <div class="seg" role="tablist" aria-label="Zoom level">${[['year', 'Year'], ['month', 'Month'], ['week', 'Week'], ['chart', 'Chart']].map(([v, l]) => `<button class="${z === v ? 'on' : ''}" data-act="calz" data-arg="${v}">${l}</button>`).join('')}</div>`;

  if (z === 'year') {
    h += `<div class="ygrid">${[...Array(12)].map((_, m) => {
      const ym = U.cy + '-' + String(m + 1).padStart(2, '0'), off = (dow(ym + '-01') + 6) % 7, dn = daysIn(ym);
      let g = '';
      for (let i = 0; i < off; i++) g += '<i style="visibility:hidden"></i>';
      for (let dd = 1; dd <= dn; dd++) { const x = ym + '-' + String(dd).padStart(2, '0'); g += `<i style="background:${dayColor(x, T0)}${x === T0 ? ';outline:1.5px solid #2A1630' : ''}"></i>`; }
      return `<button class="ym" data-act="calmonth" data-arg="${ym}"><b style="${ym === T0.slice(0, 7) ? 'color:var(--acc)' : ''}">${monthName(ym, { month: 'short' })}</b><span class="g">${g}</span></button>`;
    }).join('')}</div>
    <div class="legend"><span><span class="sw" style="background:#C62828"></span>Period</span><span><span class="sw" style="background:#F48FB1"></span>Fertile (your marks)</span><span><span class="sw" style="background:#C2185B"></span>Peak</span><span><span class="sw" style="background:#EADFE6"></span>Charted</span></div>`;
    const rec = S.cycles.map((c, i) => ({ i, len: S.cycles[i + 1] ? diff(c, S.cycles[i + 1]) : diff(c, T0) + 1, open: !S.cycles[i + 1] })).slice(-6);
    const mx = Math.max(35, ...rec.map((r) => r.len));
    h += `<div class="card"><h2 class="sect" style="margin-bottom:8px">Recent cycle lengths</h2>${rec.map((r) => `<div class="lenrow"><span>Cycle ${r.i + 1}</span><span style="flex:1"><i style="width:${(r.len / mx) * 100}%;${r.open ? 'opacity:.45' : ''}"></i></span><b>${r.len} d${r.open ? ' so far' : ''}</b></div>`).join('')}</div>`;
  } else if (z === 'month') {
    const off = (dow(U.cm + '-01') + 6) % 7, dn = daysIn(U.cm);
    let g = ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((x) => `<div class="dw">${x}</div>`).join('');
    for (let i = 0; i < off; i++) g += '<div class="mc out"></div>';
    for (let dd = 1; dd <= dn; dd++) {
      const x = U.cm + '-' + String(dd).padStart(2, '0'), e = E(x), c = cdOf(x);
      const cls = [x > T0 ? 'fut' : realPeriod(e.period) ? 'per' : e.fertile ? 'fer' : '', x === T0 ? 'today' : '', x === U.cs ? 'on' : ''].join(' ');
      const dots = [e.fluid === 'eggwhite' && '#4FB3BF', (e.exercise || []).length && '#2E7D5B', symptomsOf(e).length && '#D9822B', hadSex(e) && '#C2185B'].filter(Boolean);
      g += `<button class="mc ${cls}" data-act="calsel" data-arg="${x}" aria-label="${nice(x)}${c ? ', cycle day ' + c : ''}"><span class="n">${dd}</span><span class="cd ${e.peak ? 'pk' : ''}">${e.peak ? 'PK' : c ? 'CD' + c : ''}</span><span class="t">${e.temp != null ? e.temp.toFixed(2) : ''}</span><span class="dots">${dots.map((col) => `<i style="background:${col}"></i>`).join('')}</span></button>`;
    }
    h += `<div class="mgrid">${g}</div>
    <div class="legend"><span><span class="sw" style="background:#FDE3E3"></span>Period</span><span><span class="sw" style="background:var(--fertL)"></span>Fertile (your marks)</span><span><span class="sw" style="background:#4FB3BF;border-radius:5px"></span>Eggwhite</span><span><span class="sw" style="background:#2E7D5B;border-radius:5px"></span>Exercise</span><span><span class="sw" style="background:#D9822B;border-radius:5px"></span>Symptom</span><span><span class="sw" style="background:#C2185B;border-radius:5px"></span>Sex</span></div>`;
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
        <span class="info"><b>${e.temp != null ? e.temp.toFixed(2) + ' °C' : '–'}</b>${e.tempDisturbed ? ' (disturbed)' : ''}${c ? ' · CD ' + c : ''}<br>${bits.join(' · ') || (x > T0 ? '' : 'Nothing logged')}</span>${svgI(IC.right, '#B9AAB4', 18)}</button>`;
    }).join('')}</div>`;
  }
  return h;
}

function dayDetail(x) {
  const e = E(x), c = cdOf(x), T0 = today(), l = e.exercise || [];
  const r = (k, v) => `<div class="drow"><span>${k}</span><span>${v}</span></div>`;
  const cx = e.cervix || {};
  return `<div class="card"><div class="between" style="margin-bottom:6px"><h2 class="sect">${nice(x)}${c ? ' · CD ' + c : ''}</h2>${e.peak ? '<span class="badge b-fert">Peak day</span>' : e.fertile ? '<span class="badge b-fert">Fertile</span>' : ''}</div>
    ${r('Temp', e.temp != null ? e.temp.toFixed(2) + ' °C' + (e.tempDisturbed ? ' (disturbed)' : '') : '–')}
    ${e.period ? r('Period', LBL.period[e.period]) : ''}
    ${r('Fluid', e.fluid ? LBL.fluid[e.fluid] + (e.fluidStretch != null ? ' · ' + LBL.stretch[e.fluidStretch] : '') : '–')}
    ${r('Sensation', e.sensation ? LBL.sensation[e.sensation] : '–')}
    ${r('Cervix', [cx.firmness && LBL.firmness[cx.firmness], cx.height && LBL.height[cx.height], cx.opening && LBL.opening[cx.opening]].filter(Boolean).join(', ') || '–')}
    ${r('Exercise', l.length ? l.map((q) => esc(q.activity) + (q.minutes ? ' ' + q.minutes + '′' : '')).join(', ') : '–')}
    ${r('Symptoms', [...symptomsOf(e).map(symLabel), e.ovulatoryPain && 'Ovulatory pain'].filter(Boolean).map(esc).join(', ') || '–')}
    ${e.notes ? `<p class="hint" style="margin:8px 0 0">“${esc(e.notes)}”</p>` : ''}
    ${x <= T0 ? `<button class="btn block" style="margin-top:12px" data-act="editday" data-arg="${x}">Edit this day</button>` : ''}</div>`;
}
