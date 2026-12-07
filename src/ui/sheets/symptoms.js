import { esc } from '../util.js';
import { LBL } from '../../data/schema.js';
import { U, visibleSymptoms, symLabel } from '../ctx.js';

export const title = 'Symptoms';

const sub = (x) => [x.level && LBL.level[x.level], x.value].filter(Boolean).map(esc).join(' · ');

export function body(e) {
  const on = e.symptoms || {};
  const f = U.symF in on ? U.symF : Object.keys(on)[0];
  const rows = visibleSymptoms().map((s) => {
    const o = s.id in on;
    return `<div class="swr ${o ? 'on' : ''}"><span class="swatch" style="background:${s.color}"></span>
      <button class="t" data-act="${o ? 'symF' : 'msym'}" data-arg="${s.id}"><b style="font-weight:${o ? 600 : 400}">${esc(s.label)}</b>${o && sub(on[s.id]) ? `<span>${sub(on[s.id])}</span>` : ''}</button>
      <button class="tg" role="switch" aria-checked="${o}" aria-label="${esc(s.label)}" data-act="msym" data-arg="${s.id}"></button></div>`;
  }).join('');
  const x = f ? on[f] : null;
  const detail = x ? `<div class="sec card" style="padding:14px"><div class="lab">${esc(symLabel(f))} · how strong?</div>
    <div class="pills">${Object.entries(LBL.level).map(([v, t]) => `<button class="pill ${x.level === v ? 'on' : ''}" data-act="sev" data-f="${f}" data-arg="${v}">${t}</button>`).join('')}</div>
    <div class="lab" style="margin-top:12px">Details <em>optional</em></div><input class="txt" data-f="symptoms.${f}.value" value="${esc(x.value || '')}" placeholder="e.g. Ibuprofen 400 mg" aria-label="${esc(symLabel(f))} details"></div>` : '';
  return `<div class="sec"><div class="swl">${rows}
    <div class="row" style="padding:10px 12px"><input class="txt" id="newSymS" placeholder="New symptom, e.g. Acne" aria-label="New symptom name"><button class="btn sm" data-act="symAdd">Add</button></div></div></div>
  ${detail}
  <div class="hint">Each symptom is a row in the chart table.</div>`;
}

export const foot = () => '<button class="btn" data-act="symEdit">Edit list</button>';
