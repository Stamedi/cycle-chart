// Sheet shell and shared controls. Each sheet module exports body(day, date).
import { nice } from '../../logic/dates.js';
import { U, E, cdOf } from '../ctx.js';
import { getPath } from '../util.js';
import * as period from './period.js';
import * as fluid from './fluid.js';
import * as cervix from './cervix.js';
import * as intimacy from './intimacy.js';
import * as exercise from './exercise.js';
import * as symptoms from './symptoms.js';
import * as notes from './notes.js';
import * as peak from './peak.js';
import * as chartinfo from './chartinfo.js';

export const SHEETS = { period, fluid, cervix, sex: intimacy, ex: exercise, sym: symptoms, notes, peak, chartinfo };

/**
 * Pills that set one field. `path` may be dotted (e.g. 'cervix.firmness').
 * Numbers are stored as numbers when `num` is true. Tapping the chosen pill clears it.
 */
export function pills(path, opts, day, { act = 'pick', num = false, small = false } = {}) {
  const cur = getPath(day, path);
  return `<div class="pills">${opts.map(([v, l]) => `<button class="pill ${small ? 'sm' : ''} ${cur != null && String(cur) === String(v) ? 'on' : ''}" data-act="${act}" data-f="${path}" data-arg="${v}" ${num ? 'data-num="1"' : ''}>${l}</button>`).join('')}</div>`;
}

/** A large option card. */
export const opt = (act, arg, on, title, sub, f = '') =>
  `<button class="opt ${on ? 'on' : ''}" data-act="${act}" data-arg="${arg}" ${f ? `data-f="${f}"` : ''}><b>${title}</b>${sub ? `<span>${sub}</span>` : ''}</button>`;

/** On/off row with a switch, as in the design. Rows go inside <div class="swl">. */
export const swRow = (act, arg, on, title, sub = '') =>
  `<button class="swr" role="switch" aria-checked="${!!on}" data-act="${act}" data-arg="${arg}"><span class="t"><b>${title}</b>${sub ? `<span>${sub}</span>` : ''}</span><span class="tg" aria-hidden="true"></span></button>`;

export function sheetHTML() {
  const d = U.sel, e = E(d), cd = cdOf(d), m = SHEETS[U.sheet];
  if (!m) return '';
  if (m.info) return `<div class="grab"></div><div class="phead"><h2 class="disp">${m.title}</h2><button class="round sm" data-act="close" aria-label="Close">×</button></div>
  ${m.body()}<div class="pfoot"><button class="btn block" data-act="close">Close</button></div>`;
  return `<div class="grab"></div><div class="phead"><h2 class="disp">${m.title}<small>${nice(d)}${cd ? ' · CD ' + cd : ''}</small></h2><button class="round sm" data-act="close" aria-label="Close">×</button></div>
  ${m.body(e, d)}
  <div class="pfoot">${m.foot ? m.foot(e, d) : ''}<button class="btn pri block" data-act="close">Save</button></div>`;
}
