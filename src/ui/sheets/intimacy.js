import { diff } from '../../logic/dates.js';
import { A, cycleIndexFor } from '../ctx.js';
import { pills, opt } from './shell.js';

export const title = 'Intimacy';

export function body(e, d) {
  const k = cycleIndexFor(d), a = k >= 0 ? A(k) : null, dk = a ? diff(a.start, d) : null;
  const inFert = e.fertile || (a && a.fert && dk >= a.fert[0] && dk <= a.fert[1]);
  const x = (e.intimacy || [])[0];
  let h = `<div class="sec"><div class="lab">Did you have sex today?</div><div class="pills">
    <button class="pill ${x ? '' : 'on'}" data-act="sexyn" data-arg="0">No</button><button class="pill ${x ? 'on' : ''}" data-act="sexyn" data-arg="1">Yes</button></div></div>`;
  if (x) {
    const m = (v, t, s) => opt('itype', v, x.type === v, t, s);
    h += `<div class="sec"><div class="lab">Protection</div><div class="opts">
      ${m('unprotected', 'Unprotected', 'No method used')}
      ${m('condom', 'Condom', 'Male or female condom')}
      ${m('barrier', 'Other barrier', 'Diaphragm, cap')}
      ${m('withdrawal', 'Withdrawal', 'Pulled out')}
      ${m('none', 'No intercourse', 'Intimate, no ejaculation near vulva')}</div></div>
    <div class="sec"><div class="lab">Time of day <em>optional</em></div>${pills('intimacy.0.time', [['morning', 'Morning'], ['day', 'Daytime'], ['evening', 'Evening']], e)}</div>
    <div class="note">Seminal fluid can look like cervical fluid the next day, so tomorrow's fluid reading may be masked.</div>
    ${inFert ? '<div class="note" style="background:var(--fertL);color:var(--acc)">Logged during a day marked fertile.</div>' : ''}`;
  }
  return h;
}
