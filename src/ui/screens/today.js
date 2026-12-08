import { today, add, diff, dow, fmt, nice } from '../../logic/dates.js';
import { cycleStats, phase, validTemp } from '../../logic/cycle.js';
import { LBL } from '../../data/schema.js';
import { ctx, U, E, A, cycleIndexFor, cdOf, symLabel, tagLabel, hadSex, realPeriod } from '../ctx.js';
import { esc, desk } from '../util.js';
import { statRows } from './chart.js';
import { svgI, IC } from '../icons.js';
import { spark } from '../components/spark.js';
import { backupDue, showInstallCard } from '../../logic/notices.js';

export const TILES = [
  { id: 'period', l: 'Period', c: '#C62828' }, { id: 'fluid', l: 'Fluid & sensation', c: '#4FB3BF' },
  { id: 'ex', l: 'Exercise', c: '#2E7D5B' }, { id: 'cervix', l: 'Cervix', c: '#5C7CBF' },
  { id: 'sex', l: 'Intercourse', c: '#C2185B' }, { id: 'sym', l: 'Symptoms', c: '#D9822B' },
  { id: 'peak', l: 'Peak / fertile', c: '#F06292' }, { id: 'notes', l: 'Notes', c: '#6B5870' },
];

const TIME = { morning: 'morning', day: 'daytime', evening: 'evening' };

/** Short summary for a tile, or null when nothing is logged. */
export function tileVal(id, e, d) {
  switch (id) {
    case 'period': {
      const st = ctx.S.cycles.includes(d);
      return e.period ? LBL.period[e.period] + (st ? ' · day 1' : '') : st ? 'Day 1' : null;
    }
    case 'fluid': {
      if (!e.fluid && !e.sensation) return null;
      const st = e.fluidStretch != null ? ['<1″', '1″', '2″', '3″+'][e.fluidStretch] : null;
      return [e.fluid ? LBL.fluid[e.fluid] : '–', st, e.fluidLook, e.sensation ? LBL.sensation[e.sensation].toLowerCase() : '–'].filter(Boolean).join(' · ');
    }
    case 'ex': {
      const l = e.exercise || [];
      return l.length ? l[0].activity + (l[0].minutes ? ' · ' + l[0].minutes + ' min' : '') + (l.length > 1 ? ' +' + (l.length - 1) : '') : null;
    }
    case 'cervix': {
      const c = e.cervix || {};
      const p = [c.firmness && LBL.firmness[c.firmness], c.height && LBL.height[c.height], c.opening && LBL.opening[c.opening]].filter(Boolean);
      return p.length ? p.map((x, i) => (i ? x.toLowerCase() : x)).join(' · ') : null;
    }
    case 'sex': {
      if (!hadSex(e)) return null;
      const l = e.intimacy, x = l[0], t = LBL.intimacy[x.type] || 'Yes';
      return l.length > 1 ? `${t} +${l.length - 1}` : t + (x.time ? ' · ' + TIME[x.time] : '');
    }
    case 'sym': {
      const s = e.symptoms || {}, ids = Object.keys(s);
      return ids.length ? ids.map((id) => symLabel(id) + (s[id].level ? ` (${LBL.level[s[id].level].toLowerCase()})` : '')).join(', ') : null;
    }
    case 'peak': {
      const p = [e.peak && 'Peak day', e.fertile && 'Fertile', e.ovulatoryPain && 'Ov. pain'].filter(Boolean);
      return p.length ? p.join(' · ') : null;
    }
    case 'notes': return [(e.noteTags || []).map(tagLabel).join(', '), e.notes, e.supplements].filter(Boolean).join(' · ') || null;
  }
  return null;
}

export function onboarding() {
  return `<div class="hdr"><h1 class="disp">Cycle Chart</h1></div>
  <div class="card"><h2 class="disp" style="margin:0 0 6px;font-size:24px">Let's start</h2>
  <p class="hint" style="margin:0 0 14px">When did your current cycle start? Pick the first day of your last period.</p>
  <input type="date" class="txt" id="firstDay" value="${today()}" max="${today()}">
  <div style="margin-top:14px"><button class="btn pri block" data-act="start">Start charting</button></div></div>
  <div class="card"><h2 class="sect" style="margin:0 0 6px">Moving from another phone?</h2>
  <p class="hint" style="margin:0 0 12px">Restore a backup file you exported from Cycle Chart. You'll see what it holds before anything is replaced.</p>
  <label class="btn block" style="display:flex;align-items:center;justify-content:center">Restore from a backup<input type="file" accept="application/json,.json" id="imp" hidden></label></div>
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
  else if (e.temp == null) status = '<span style="color:var(--mut)">No temperature yet – tap + to add, or type it</span>';
  else {
    // no coverline yet: say what the rule is waiting for
    const n = a ? a.days.filter((x) => x.k < dk && validTemp(x.e) != null).length : 0;
    const wait = !a ? '' : n < 6 ? `${n} of 6 temps before a shift can show` : 'No shift yet';
    const df = prevT != null ? e.temp - prevT : null;
    const vs = df == null ? '' : `${Math.abs(df) < 0.001 ? 'Same as' : (df > 0 ? '+' : '−') + Math.abs(df).toFixed(2) + ' vs'} last`;
    status = `<span style="color:var(--mut)">${[vs, wait].filter(Boolean).join(' · ')}</span>`;
  }

  const temp = `<div class="card" style="display:flex;flex-direction:column;gap:14px">
    <div class="between"><span style="font-size:15px;font-weight:600">Waking temperature</span><input type="time" class="timein" id="time" value="${e.time || ''}" aria-label="Time taken"></div>
    <div class="between" style="align-items:center"><div><div class="tbig"><input type="text" inputmode="decimal" id="temp" placeholder="--.--" value="${e.temp != null ? e.temp.toFixed(2) : ''}" aria-label="Temperature in °C"><span class="u">°C</span></div>
      <div style="font-size:13px;margin-top:6px;font-weight:600">${status}</div></div>${spark(d, a && a.coverline)}</div>
    <div class="row"><button class="step" data-act="tstep" data-hold data-arg="-1" aria-label="Lower by 0.05">−</button><button class="step" data-act="tstep" data-hold data-arg="1" aria-label="Raise by 0.05">+</button><button class="tog ${e.tempDisturbed ? 'on' : ''}" data-act="toggle" data-arg="tempDisturbed">Disturbed night</button></div></div>`;

  const logged = TILES.filter((t) => tileVal(t.id, e, d) != null).length;
  const tiles = TILES.map((t) => {
    const v = tileVal(t.id, e, d);
    return `<button class="tile ${v == null ? 'empty' : ''}" data-act="open" data-arg="${t.id}"><span class="ic">${svgI(IC[t.id], t.c, 20)}</span><span class="tx"><span class="l">${t.l}</span><span class="v">${v == null ? (t.id === 'notes' ? 'Add' : 'Not logged') : esc(v)}</span></span></button>`;
  }).join('');

  // gentle cards: install from Safari, backup reminder
  const install = showInstallCard({ standalone: navigator.standalone, dismissed: U.installDismissed })
    ? `<div class="card notice"><div class="between" style="align-items:flex-start;gap:8px"><h2 class="sect" style="font-size:16px">Add Cycle Chart to your Home Screen</h2><button class="x" data-act="installHide" aria-label="Dismiss">×</button></div>
      <p class="hint" style="margin:6px 0 0">In Safari, tap <b>Share</b> <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px"><path d="M12 15V3M8 7l4-4 4 4"/><path d="M8 11H6a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-2"/></svg> then <b>Add to Home Screen</b>. Open it from there from now on.</p>
      <p class="hint" style="margin:6px 0 0">Why: Safari can delete a website's data after 7 days without a visit. Apps on the Home Screen are kept.</p></div>` : '';
  const due = backupDue({ lastBackupAt: ctx.S.settings.lastBackupAt, daysLogged: Object.keys(ctx.S.days).length, now: Date.now(), snoozedUntil: U.backupSnooze });
  const backup = due && d === T0
    ? `<div class="card notice"><h2 class="sect" style="font-size:16px">Time for a backup</h2>
      <p class="hint" style="margin:6px 0 12px">${ctx.S.settings.lastBackupAt ? 'Your last backup is more than a month old.' : 'You haven\'t saved a backup yet.'} Your chart lives only on this phone, so keep a copy somewhere safe.</p>
      <div class="row" style="gap:8px"><button class="btn sm pri" data-act="exp">Export now</button><button class="btn sm" data-act="backupLater">Later</button></div></div>` : '';

  if (desk()) {
    const tempD = temp.replace(spark(d, a && a.coverline), `<div class="dspark"><div class="hint">Last 14 days</div>${spark(d, a && a.coverline, 14, 360)}</div>`);
    return `<div class="dhead"><div><h1 class="disp">${fmt(d, { weekday: 'long', day: 'numeric', month: 'long' })}</h1><div class="sub">${a ? 'Cycle ' + (k + 1) + ' · day ' + (dk + 1) : 'Before your first charted cycle'}</div></div>
      <div class="row"><button class="btn sm" data-act="dstep" data-arg="-1">‹ Previous day</button>${d < T0 ? `<button class="btn sm" data-act="dstep" data-arg="1">Next day ›</button><button class="btn sm" data-act="sel" data-arg="${T0}">Today</button>` : ''}<button class="btn sm pri" data-act="tab" data-arg="chart">Open chart</button></div></div>
      ${backup}
      <div class="dcols"><div class="dmain">${tempD}
        <div class="card"><div class="between" style="margin-bottom:14px"><h2 class="sect">${d === T0 ? 'Log today' : 'Log ' + nice(d)}</h2><span class="hint">${logged} of 8 logged · click a tile to edit</span></div><div class="tiles dtiles">${tiles}</div></div></div>
      <div class="dside">${cyc}${a ? `<div class="card" style="padding:16px 20px 8px"><h2 class="sect" style="margin-bottom:4px">This cycle</h2>${statRows(a)}<p class="hint" style="margin:8px 0">TCOYF rules as a helper; your own reading comes first.</p></div>` : ''}</div></div>`;
  }

  return `${install}<div class="hdr"><h1 class="disp">${fmt(d, { month: 'long' })}</h1><button class="round" data-act="tab" data-arg="cal" aria-label="Open calendar">${svgI(IC.calSm, '#2A1630', 22)}</button></div>
  <div class="week">${strip}</div>${cyc}${temp}
  ${backup}
  <div class="between" style="padding:0 4px"><h2 class="sect">${d === T0 ? 'Log today' : 'Log ' + nice(d)}</h2><span class="hint">${logged} of 8 logged</span></div>
  <div class="tiles">${tiles}</div>
  ${d !== T0 ? `<button class="btn block" data-act="sel" data-arg="${T0}">Back to today</button>` : ''}`;
}
