import { esc } from '../util.js';
import { LBL } from '../../data/schema.js';
import { visibleSymptoms } from '../ctx.js';

export const title = 'Symptoms';

export function body(e) {
  const on = e.symptoms || {};
  return `<div class="sec opts">${visibleSymptoms().map((s) => {
    const o = s.id in on, lv = o && on[s.id].level;
    return `<div class="symrow ${o ? 'on' : ''}"><button data-act="msym" data-arg="${s.id}" aria-pressed="${o}"><span><span class="swatch" style="background:${s.color}"></span>${esc(s.label)}${lv ? ` <span class="hint">· ${LBL.level[lv]}</span>` : ''}</span><span class="check">${o ? '✓' : ''}</span></button>
    ${o ? `<div class="sv"><div class="pills">${Object.entries(LBL.level).map(([v, t]) => `<button class="pill sm ${lv === v ? 'on' : ''}" data-act="sev" data-f="${s.id}" data-arg="${v}">${t}</button>`).join('')}</div></div>` : ''}</div>`;
  }).join('')}</div>
  <div class="sec"><div class="row"><input class="txt" id="newSymS" placeholder="New symptom" aria-label="New symptom name"><button class="btn sm" data-act="symAdd">Add</button></div></div>
  <div class="note">Each symptom is a row in the paper chart. <button style="border:0;background:none;color:var(--acc);padding:0;font-size:13px" data-act="tab" data-arg="set">Edit list</button></div>`;
}
