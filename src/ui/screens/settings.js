import { ctx } from '../ctx.js';
import { esc } from '../util.js';

export function vSet() {
  const st = ctx.S.settings;
  const last = st.lastBackupAt ? new Date(st.lastBackupAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : 'never';
  return `<div class="hdr"><h1 class="disp">Settings</h1></div>
  <div class="card"><div class="lab">Usual time temp is taken</div><input type="time" class="txt" id="defTime" value="${st.defaultTime}" style="width:auto"></div>
  <div class="card"><div class="lab">Symptom rows</div><div class="list">${st.symptoms.map((s) => `<div class="li"><span><span class="swatch" style="background:${s.color}"></span>${esc(s.label)}</span><button class="x" data-act="rmSym" data-arg="${s.id}" aria-label="Remove ${esc(s.label)}">×</button></div>`).join('')}</div>
    <div class="row" style="margin-top:8px"><input class="txt" id="newSym" placeholder="e.g. Moodiness"><button class="btn sm" data-act="addSym">Add</button></div></div>
  <div class="card"><div class="lab">Activities</div><div class="pills">${st.activities.map((x) => `<button class="pill sm" data-act="rmAct" data-arg="${esc(x)}" aria-label="Remove ${esc(x)}">${esc(x)} ×</button>`).join('')}</div>
    <div class="row" style="margin-top:8px"><input class="txt" id="newAct2" placeholder="e.g. Pilates"><button class="btn sm" data-act="addAct">Add</button></div></div>
  <div class="card"><div class="lab">Backup <em>last: ${last}</em></div><p class="hint" style="margin:0 0 10px">Everything is saved only on this phone. Export a backup now and then, and keep it somewhere safe.</p>
    <div class="row"><button class="btn sm" data-act="exp">Export backup</button><label class="btn sm" style="display:flex;align-items:center">Import backup<input type="file" accept="application/json,.json" id="imp" hidden></label></div></div>
  <div class="card"><div class="lab">About the rules</div><p class="hint" style="margin:0">Temperature shift: first temp above the highest of the previous 6. Coverline sits 0.05° above those 6. Fertile phase ends on the evening of the 3rd high temp (4th if the 3rd isn't 0.2° above the highest of the 6) or the 3rd day after peak, whichever is later. The app is a helper; the chart is yours to read.</p></div>
  <button class="btn danger block" data-act="wipe">Delete all data</button>`;
}
