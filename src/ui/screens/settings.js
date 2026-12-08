import { ctx, U } from '../ctx.js';
import { esc } from '../util.js';
import { SYMPTOM_COLORS } from '../../data/schema.js';
import { DEMO } from '../../data/demo.js';

/* global __APP_VERSION__ */
const VERSION = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : 'dev';

function symRow(s, i, n) {
  const open = U.symEdit === s.id;
  let h = `<div class="setrow ${s.hidden ? 'off' : ''}"><div class="swr">
    <span class="swatch" style="background:${s.color}"></span>
    <button class="t" data-act="symEditRow" data-arg="${s.id}" aria-expanded="${open}"><b>${esc(s.label)}</b><span>${s.hidden ? 'Hidden · data kept' : open ? 'Tap to close' : 'Tap to edit'}</span></button>
    <button class="tg" role="switch" aria-checked="${!s.hidden}" aria-label="Show ${esc(s.label)}" data-act="symShow" data-arg="${s.id}"></button></div>`;
  if (open) {
    h += `<div class="seted">
      <div class="row"><input class="txt" id="symName" value="${esc(s.label)}" aria-label="Name"><button class="btn sm" data-act="symRename" data-arg="${s.id}">Rename</button></div>
      <div class="lab" style="margin:10px 0 6px">Colour</div>
      <div class="palette">${SYMPTOM_COLORS.map((c) => `<button class="dotc ${c === s.color ? 'on' : ''}" style="background:${c}" data-act="symColour" data-f="${s.id}" data-arg="${c}" aria-label="Colour ${c}" aria-pressed="${c === s.color}"></button>`).join('')}</div>
      <div class="row" style="margin-top:12px;gap:8px"><button class="btn sm" data-act="symMove" data-f="${s.id}" data-arg="-1" ${i === 0 ? 'disabled' : ''}>Move up</button><button class="btn sm" data-act="symMove" data-f="${s.id}" data-arg="1" ${i === n - 1 ? 'disabled' : ''}>Move down</button><button class="btn sm danger" style="margin-left:auto" data-act="rmSym" data-arg="${s.id}">Remove</button></div></div>`;
  }
  return h + '</div>';
}

export function vSet() {
  const st = ctx.S.settings;
  const last = st.lastBackupAt ? new Date(st.lastBackupAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : 'never';
  return `<div class="hdr"><h1 class="disp">Settings</h1></div>
  <div class="card"><div class="lab">Usual time temp is taken</div><input type="time" class="txt" id="defTime" value="${st.defaultTime}" style="width:auto"></div>
  <div class="card"><div class="lab">Symptom rows <em>shown in the sheet and the chart</em></div>
    <div class="swl">${st.symptoms.map((s, i) => symRow(s, i, st.symptoms.length)).join('')}
    <div class="row" style="padding:10px 12px"><input class="txt" id="newSym" placeholder="e.g. Moodiness" aria-label="New symptom name"><button class="btn sm" data-act="addSym">Add</button></div></div></div>
  <div class="card"><div class="lab">Activities</div><div class="pills">${st.activities.map((x) => `<button class="pill sm" data-act="rmAct" data-arg="${esc(x)}" aria-label="Remove ${esc(x)}">${esc(x)} ×</button>`).join('')}</div>
    <div class="row" style="margin-top:8px"><input class="txt" id="newAct2" placeholder="e.g. Pilates" aria-label="New activity"><button class="btn sm" data-act="addAct">Add</button></div></div>
  <div class="card"><div class="lab">Backup <em>last: ${last}</em></div><p class="hint" style="margin:0 0 10px">Everything is saved only on this phone. Export a backup now and then, and keep it somewhere safe (Files, iCloud Drive or email to yourself).</p>
    <div class="row"><button class="btn sm" data-act="exp">Export backup</button><label class="btn sm" style="display:flex;align-items:center">Restore backup<input type="file" accept="application/json,.json" id="imp" hidden></label></div></div>
  ${DEMO ? '' : `<div class="card"><div class="lab">Sample data</div><p class="hint" style="margin:0 0 10px">See how the app looks with three made-up cycles. The sample is kept apart, so your own chart is not touched. Exit from the banner at the top.</p>
    <a class="btn sm" href="?demo" style="display:inline-flex;align-items:center;text-decoration:none;color:inherit">Try with sample data</a></div>`}
  <div class="card"><div class="lab">About the TCOYF helper</div><p class="hint" style="margin:0 0 8px">The app follows the rules from <i>Taking Charge of Your Fertility</i> to help you read your chart. It suggests; it never marks a day safe or fertile by itself. You mark fertile days, and your own reading comes first.</p>
    <p class="hint" style="margin:0">Temperature shift: the first temp above the highest of the previous 6. Coverline: 0.05° above those 6. Confirmed on the 3rd high if it is at least 0.2° above them, otherwise on the 4th. The fertile phase ends on the evening of the later of that day and peak day + 3. Disturbed temps are left out.</p>
    <p class="hint" style="margin:10px 0 0">Cycle Chart ${esc(VERSION)} · no accounts, no tracking, nothing leaves this phone.</p></div>
  <button class="btn danger block" data-act="wipe">Delete all data</button>`;
}
