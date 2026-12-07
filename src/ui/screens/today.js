import { today, add, diff, dow, fmt, nice } from '../../logic/dates.js';
import { cycleStats, phase, validTemp } from '../../logic/cycle.js';
import { LBL } from '../../data/schema.js';
import { ctx, U, E, A, cycleIndexFor, cdOf, symLabel, tagLabel, hadSex, realPeriod } from '../ctx.js';
import { esc } from '../util.js';
import { svgI, IC } from '../icons.js';
import { spark } from '../components/spark.js';

export const TILES = [
  { id: 'period', l: 'Period', c: '#C62828' }, { id: 'fluid', l: 'Fluid & sensation', c: '#4FB3BF' },
  { id: 'ex', l: 'Exercise', c: '#2E7D5B' }, { id: 'cervix', l: 'Cervix', c: '#5C7CBF' },
  { id: 'sex', l: 'Intercourse', c: '#C2185B' }, { id: 'sym', l: 'Symptoms', c: '#D9822B' },
  { id: 'peak', l: 'Peak / fertile', c: '#F06292' }, { id: 'notes', l: 'Notes', c: '#6B5870' },
];

/** Short summary for a tile, or null when nothing is logged. */
export function tileVal(id, e, d) {
  switch (id) {
    case 'period': {
      const st = ctx.S.cycles.includes(d);
      return e.period ? LBL.period[e.period] + (st ? ' · day 1' : '') : st ? 'Day 1' : null;
    }
    case 'fluid':
      return e.fluid || e.sensation ? (e.fluid ? LBL.fluid[e.fluid] : '–') + ' · ' + (e.sensation ? LBL.sensation[e.sensation].toLowerCase() : '–') : null;
    case 'ex': {
      const l = e.exercise || [];
      return l.length ? l[0].activity + (l[0].minutes ? ' · ' + l[0].minutes + ' min' : '') + (l.length > 1 ? ' +' + (l.length - 1) : '') : null;
    }
    case 'cervix': {
      const c = e.cervix || {};
      return c.firmness ? LBL.firmness[c.firmness] : c.height ? LBL.height[c.height] : c.opening ? LBL.opening[c.opening] : null;
    }
    case 'sex': return hadSex(e) ? LBL.intimacy[e.intimacy[0].type] || 'Yes' : null;
    case 'sym': { const ids = Object.keys(e.symptoms || {}); return ids.length ? ids.map(symLabel).join(', ') : null; }
    case 'peak': {
      const p = [e.peak && 'Peak day', e.fertile && 'Fertile', e.ovulatoryPain && 'Ov. pain'].filter(Boolean);
      return p.length ? p.join(' · ') : null;
    }
    case 'notes': return e.notes || (e.noteTags || []).map(tagLabel).join(', ') || e.supplements || null;
  }
  return null;
}

export function onboarding() {
  return `<div class="hdr"><h1 class="disp">Cycle Chart</h1></div>
  <div class="card"><h2 class="disp" style="margin:0 0 6px;font-size:24px">Let's start</h2>
  <p class="hint" style="margin:0 0 14px">When did your current cycle start? Pick the first day of your last period.</p>
  <input type="date" class="txt" id="firstDay" value="${today()}" max="${today()}">
  <div style="margin-top:14px"><button class="btn pri block" data-act="start">Start charting</button></div></div>
  <div class="note">Everything stays on this phone. Use Settings → Export backup now and then.</div>`;
}

export function vToday() {
  if (!ctx.S.cycles.length) return onboarding();
  const T0 = today(), d = U.sel, e = E(d), k = cycleIndexFor(d), a = k >= 0 ? A(k) : null, dk = a ? diff(a.start, d) : null;
  let end = add(d, 3);
  if (end > T0) end = d > T0 ? d : T0;
  const strip = [0, 1, 2, 3, 4, 5, 6].map((i) => add(end, i - 6)).map((x) => {
    const c = cdOf(x);
    return `<button data-act="sel" data-arg="${x}" class="${x === d ? 'on' : ''} ${x === T0 ? 'today' : ''}" aria-label="${nice(x)}${c ? ', cycle day ' + c : ''}"><span class="a">${'SMTWTFS'[dow(x)]}</span><span class="b">${+x.slice(8)}</span><span class="c">${c ? 'CD ' + c : '–'}</span></button>`;
  }).join('');

  let cyc;
  if (a) {
    const [ph, pc] = phase(a, dk), st = cycleStats(ctx.S.cycles), cdT = a.next ? a.len : diff(a.start, T0) + 1;
    const shown = a.days.slice(0, Math.max(a.next ? a.len : Math.max(cdT, dk + 1) + 3, 28));
    const bar = shown.map((x) => {
      let c = '#D8CBD4';
      if (x.date > T0) c = '#F0E8EE';
      else if (realPeriod(x.e.period)) c = 'var(--per)';
      else if (x.e.period === 'spotting') c = 'var(--per-light)';
      else if (x.e.fertile) c = 'var(--fert)';
      return `<i style="background:${c};${x.k === a.peak ? 'height:14px;' : ''}${x.date === d ? 'outline:2px solid var(--ink);outline-offset:1px;' : ''}"></i>`;
    }).join('');
    const pk = a.days.filter((x) => x.e.period && x.e.period !== 'none' && x.k < 12).map((x) => x.k);
    cyc = `<div class="card" style="display:flex;flex-direction:column;gap:12px">
      <div class="between" style="align-items:flex-start"><div><div class="hint">Cycle ${k + 1}${d === T0 ? '' : ' · ' + nice(d)}</div><div class="bignum">Day ${dk + 1}</div></div><span class="badge ${pc}">${ph}</span></div>
      <div class="cbar" style="${shown.length > 40 ? 'gap:2px' : ''}" aria-hidden="true">${bar}</div>
      <div class="cfoot"><span>${pk.length ? 'Period CD 1–' + (Math.max(...pk) + 1) : 'Period'}</span><span>${a.fert ? 'Fertile CD ' + (a.fert[0] + 1) + '–' + (a.fert[1] + 1) : 'Fertile: not marked'}</span><span>${st ? 'Longest: ' + st.long + ' days' : 'First cycle'}</span></div></div>`;
  } else cyc = `<div class="card"><div class="hint">Before your first charted cycle</div></div>`;

  let prevT = null;
  for (let i = 1; i < 10 && prevT == null; i++) prevT = validTemp(E(add(d, -i)));
  let status;
  if (e.tempDisturbed) status = '<span style="color:var(--mut)">Disturbed: left out of the rules and the line</span>';
  else if (e.temp != null && a && a.coverline != null) status = e.temp > a.coverline ? `<span style="color:var(--blue)">Above coverline ${a.coverline.toFixed(2)}</span>` : `<span style="color:var(--per)">Under coverline ${a.coverline.toFixed(2)}</span>`;
  else if (e.temp != null && prevT != null) { const df = e.temp - prevT; status = `<span style="color:var(--mut)">${Math.abs(df) < 0.001 ? 'Same as' : (df > 0 ? '+' : '−') + Math.abs(df).toFixed(2) + ' vs'} last reading</span>`; }
  else if (e.temp == null) status = '<span style="color:var(--mut)">No temperature yet – tap + to add, or type it</span>';
  else status = '';

  const temp = `<div class="card" style="display:flex;flex-direction:column;gap:14px">
    <div class="between"><span style="font-size:15px;font-weight:600">Waking temperature</span><input type="time" class="timein" id="time" value="${e.time || ''}" aria-label="Time taken"></div>
    <div class="between" style="align-items:center"><div><div class="tbig"><input type="text" inputmode="decimal" id="temp" placeholder="--.--" value="${e.temp != null ? e.temp.toFixed(2) : ''}" aria-label="Temperature in °C"><span class="u">°C</span></div>
      <div style="font-size:13px;margin-top:6px;font-weight:600">${status}</div></div>${spark(d, a && a.coverline)}</div>
    <div class="row"><button class="step" data-act="tstep" data-arg="-1" aria-label="Lower by 0.05">−</button><button class="step" data-act="tstep" data-arg="1" aria-label="Raise by 0.05">+</button><button class="tog ${e.tempDisturbed ? 'on' : ''}" data-act="toggle" data-arg="tempDisturbed">Disturbed night</button></div></div>`;

  const logged = TILES.filter((t) => tileVal(t.id, e, d) != null).length;
  const tiles = TILES.map((t) => {
    const v = tileVal(t.id, e, d);
    return `<button class="tile ${v == null ? 'empty' : ''}" data-act="open" data-arg="${t.id}"><span class="ic">${svgI(IC[t.id], t.c, 20)}</span><span class="tx"><span class="l">${t.l}</span><span class="v">${v == null ? (t.id === 'notes' ? 'Add' : 'Not logged') : esc(v)}</span></span></button>`;
  }).join('');

  return `<div class="hdr"><h1 class="disp">${fmt(d, { month: 'long' })}</h1><button class="round" data-act="tab" data-arg="cal" aria-label="Open calendar">${svgI(IC.calSm, '#2A1630', 22)}</button></div>
  <div class="week">${strip}</div>${cyc}${temp}
  <div class="between" style="padding:0 4px"><h2 class="sect">${d === T0 ? 'Log today' : 'Log ' + nice(d)}</h2><span class="hint">${logged} of 8 logged</span></div>
  <div class="tiles">${tiles}</div>
  ${d !== T0 ? `<button class="btn block" data-act="sel" data-arg="${T0}">Back to today</button>` : ''}`;
}
