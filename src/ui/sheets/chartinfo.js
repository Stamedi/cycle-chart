// Info sheet for the Curve view: what the lane colours and hearts mean.
import { FLC } from '../components/curve.js';

export const title = 'Reading the curve';
export const info = true; // not about one day: no date, no Save

const sw = (c, h = 14, o = 1) => `<span class="isw" style="background:${c};height:${h}px;opacity:${o}"></span>`;
const heart = (fill) => `<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z" fill="${fill ? '#C2185B' : 'none'}" stroke="${fill ? '#C2185B' : '#B9AAB4'}" stroke-width="2" stroke-linejoin="round"/></svg>`;
const row = (mark, b, t) => `<div class="irow"><span class="imark">${mark}</span><span><b>${b}</b>${t ? ` <span class="hint">${t}</span>` : ''}</span></div>`;

export function body() {
  return `<div class="sec"><h3 class="sect">Period</h3>
    ${row(sw('#C62828'), 'Red bar', 'a period day; paler = lighter flow')}
    ${row(sw('#C62828', 6), 'Short red bar', 'spotting')}</div>
  <div class="sec"><h3 class="sect">Cervical fluid</h3>
    ${row(sw(FLC.dry), 'Dry', 'nothing seen')}
    ${row(sw(FLC.sticky), 'Sticky', 'pasty or crumbly')}
    ${row(sw(FLC.creamy), 'Creamy', 'lotion-like, wet')}
    ${row(sw(FLC.eggwhite), 'Eggwhite', 'clear, stretchy, slippery – the most fertile')}</div>
  <div class="sec"><h3 class="sect">Intercourse</h3>
    ${row(heart(true), 'Filled heart', 'unprotected')}
    ${row(heart(false), 'Outlined heart', 'protected')}</div>
  <div class="sec"><h3 class="sect">Symptoms & activity</h3>
    ${row(sw('#D9822B', 14, 0.45), 'Paler cell', 'a milder symptom; the row colour is set in Settings')}</div>`;
}
