import { esc } from '../util.js';
import { LBL } from '../../data/schema.js';
import { ctx, U } from '../ctx.js';

export const title = 'Exercise';

export function body(e) {
  const l = e.exercise || [];
  const acts = ctx.S.settings.activities;
  return `${l.length ? `<div class="sec"><div class="lab">Logged</div><div class="card" style="padding:4px 14px"><div class="list">${l.map((x, i) => `<div class="li"><span><b>${esc(x.activity)}</b><span class="hint">${x.minutes ? ' · ' + x.minutes + ' min' : ''}${x.intensity ? ' · ' + (LBL.intensity[x.intensity] || x.intensity) : ''}</span></span><button class="x" data-act="exDel" data-arg="${i}" aria-label="Remove ${esc(x.activity)}">×</button></div>`).join('')}</div></div></div>` : ''}
  <div class="sec"><div class="lab">Add activity</div><div class="pills">${acts.map((x) => `<button class="pill ${U.ex.activity === x ? 'on' : ''}" data-act="exType" data-arg="${esc(x)}">${esc(x)}</button>`).join('')}<button class="pill" data-act="exNew">+ New</button></div>
    ${U.exNew ? `<div class="row" style="margin-top:8px"><input class="txt" id="newAct" placeholder="Activity name"><button class="btn sm" data-act="exNewAdd">Add</button></div>` : ''}</div>
  <div class="sec"><div class="lab">Duration</div><div class="stepper"><button class="round" data-act="exMin" data-hold data-arg="-5" aria-label="Less 5 minutes">−</button><input class="stepnum" id="exMinIn" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="3" value="${U.ex.minutes}" aria-label="Minutes"><span class="hint">min</span><button class="round" data-act="exMin" data-hold data-arg="5" aria-label="More 5 minutes">+</button></div></div>
  <div class="sec"><div class="lab">Intensity</div><div class="pills">${Object.entries(LBL.intensity).map(([v, t]) => `<button class="pill ${U.ex.intensity === v ? 'on' : ''}" data-act="exInt" data-arg="${v}">${t}</button>`).join('')}</div></div>
  <div class="sec"><button class="btn block" id="exAddBtn" data-act="exAdd" ${U.ex.activity ? '' : 'disabled'}>${addLabel()}</button></div>`;
}

// tap a selected activity again to unselect it; with none selected nothing is added
export function addLabel() {
  return U.ex.activity ? `Add ${esc(U.ex.activity)} · ${U.ex.minutes} min` : 'Pick an activity to add it';
}
