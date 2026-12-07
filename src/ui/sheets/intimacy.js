import { diff } from '../../logic/dates.js';
import { LBL } from '../../data/schema.js';
import { A, U, cycleIndexFor } from '../ctx.js';
import { pills, opt } from './shell.js';

export const title = 'Intimacy';

const TIME = { morning: 'morning', day: 'daytime', evening: 'evening' };

export function body(e, d) {
  const l = e.intimacy || [];
  const i = Math.min(U.sexI, Math.max(0, l.length - 1)), x = l[i];
  const k = cycleIndexFor(d), a = k >= 0 ? A(k) : null, dk = a ? diff(a.start, d) : null;
  const inRun = a && a.fert && dk >= a.fert[0] && dk <= a.fert[1];

  let h = `<div class="sec"><div class="lab">Did you have sex today?</div><div class="pills">
    <button class="pill ${x ? '' : 'on'}" data-act="sexyn" data-arg="0">No</button><button class="pill ${x ? 'on' : ''}" data-act="sexyn" data-arg="1">Yes</button></div></div>`;
  if (!x) return h;

  if (l.length > 1) {
    h += `<div class="sec"><div class="lab">Entries</div><div class="pills">${l.map((y, j) =>
      `<span class="chip ${j === i ? 'on' : ''}"><button data-act="sexSel" data-arg="${j}">${j + 1} · ${LBL.intimacy[y.type] || '–'}${y.time ? ' · ' + TIME[y.time] : ''}</button><button class="x" data-act="sexDel" data-arg="${j}" aria-label="Remove entry ${j + 1}">×</button></span>`).join('')}</div></div>`;
  }
  const m = (v, t, s) => opt('itype', v, x.type === v, t, s);
  h += `<div class="sec"><div class="lab">Protection${l.length > 1 ? ` · entry ${i + 1}` : ''}</div><div class="opts">
    ${m('unprotected', 'Unprotected', 'No method used')}
    ${m('condom', 'Condom', 'Male or female condom')}
    ${m('barrier', 'Other barrier', 'Diaphragm, cap')}
    ${m('withdrawal', 'Withdrawal', 'Pulled out')}
    ${m('none', 'No intercourse', 'Intimate, no ejaculation near vulva')}</div></div>
  <div class="sec"><div class="lab">Time of day <em>optional</em></div>${pills(`intimacy.${i}.time`, [['morning', 'Morning'], ['day', 'Daytime'], ['evening', 'Evening']], e)}
  <div class="hint" style="margin-top:8px">Seminal fluid can look like cervical fluid the next day, so tomorrow's fluid reading may be masked.</div></div>
  ${inRun ? `<div class="banner">Logged during the fertile phase (CD ${a.fert[0] + 1}–${a.fert[1] + 1})</div>`
    : e.fertile ? '<div class="banner">Logged on a day marked fertile</div>' : ''}`;
  return h;
}

export const foot = (e) => ((e.intimacy || []).length ? '<button class="btn" data-act="sexAdd">Add another</button>' : '');
