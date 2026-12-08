// Everything a tap can do. Buttons carry data-act="<name>" and data-arg.
import { today, nice, add } from '../logic/dates.js';
import { stepTemp } from '../logic/temp.js';
import { sampleState } from '../data/demo.js';
import { otherPeak, suggestNewCycle } from '../logic/rules.js';
import { defaultState, SYMPTOM_COLORS } from '../data/schema.js';
import { parseBackup, summarize, exportFile } from '../data/backup.js';
import { SNOOZE_MS } from '../logic/notices.js';
import { renameSymptom, recolourSymptom, setSymptomHidden, moveSymptom } from '../data/symptoms.js';
import { ctx, U, E, A, cdOf, cycleIndexFor, edit, setField, save, saveUI } from './ctx.js';
import { $, getPath, setPath, desk, landscape } from './util.js';
import { ask, toast } from './dialogs.js';
import { render, go } from './render.js';

function lastTemp() {
  const ds = Object.keys(ctx.S.days).filter((d) => d <= U.sel && ctx.S.days[d].temp != null).sort();
  return ds.length ? ctx.S.days[ds[ds.length - 1]].temp : 36.5;
}
const newId = () => 's' + Date.now().toString(36);

export const ACT = {
  start() {
    const v = $('firstDay').value;
    if (!v) return;
    ctx.S.cycles = [v];
    save();
    U.sel = today();
    render();
  },
  tab(v) {
    go(v);
    // already sideways: the Chart opens as the whole-cycle paper chart
    if (v === 'chart' && landscape() && !desk() && ctx.S.cycles.length && !U.rot) { ACT.rot('1'); U.rotAuto = true; }
  },
  sel(v) { U.sel = v; render(); },
  // desktop: previous / next day on Today (never past today)
  dstep(v) { const d = add(U.sel, +v); if (d > today()) return; U.sel = d; render(); },
  // keyboard ← / →: previous / next day on the current tab (never past today)
  kstep(v) {
    const T0 = today();
    if (U.tab === 'today') return ACT.dstep(v);
    if (U.tab === 'chart') return ACT.cday(v);
    if (U.tab === 'cal') {
      const d = add(U.cs || T0, +v); if (d > T0) return;
      U.cs = d; U.cy = +d.slice(0, 4); U.cm = d.slice(0, 7);
      if (U.cz === 'chart') { const k = cycleIndexFor(d); if (k >= 0 && k !== U.ci) { U.ci = k; U.pkey = null; } }
      render();
    }
  },
  // keyboard T: jump to today on the current tab
  ktoday() {
    const T0 = today();
    if (U.tab === 'today') return ACT.sel(T0);
    if (U.tab === 'chart') { U.ci = ctx.S.cycles.length - 1; U.csel = T0; return render(); }
    if (U.tab === 'cal') ACT.caltoday();
  },
  dzoom(v) { U.dcol = Math.max(14, Math.min(56, U.dcol + +v * 4)); saveUI(); render(); },
  print() { window.print(); },
  logtoday() { U.sel = today(); U.sheet = null; go('today'); scrollTo(0, 0); },
  open(v) { U.sheet = v; U.exNew = false; U.exDirty = false; U.sexI = 0; U.symF = null; render(); },
  close() {
    if (U.sheet === 'ex' && U.exDirty) return ACT.exAdd(null, null, true);
    U.sheet = null;
    render();
  },

  /* temperature */
  tstep(v) {
    const e = E(U.sel);
    // 0.05 °C steps that always land on the chart's 0.05 grid
    const t = Math.min(42, Math.max(34, stepTemp(e.temp != null ? e.temp : lastTemp(), +v)));
    edit((day) => { day.temp = t; if (!day.time) day.time = ctx.S.settings.defaultTime; });
    render();
  },

  /* generic fields */
  toggle(v) {
    const d = U.sel, e = E(d);
    if (v === 'peak' && !e.peak) {
      // only one peak day per cycle: moving it needs her OK
      const o = otherPeak(ctx.S, d);
      if (o) {
        return ask(`${nice(o)} (CD ${cdOf(o)}) is already the peak day of this cycle. Make ${nice(d)} (CD ${cdOf(d)}) the peak day instead?`, 'Move peak').then((ok) => {
          if (!ok) return;
          edit((day) => { delete day.peak; }, o);
          setField('peak', true, d);
          render();
        });
      }
    }
    setField(v, !e[v]);
    render();
  },
  pick(v, t) {
    const d = U.sel, path = t.dataset.f, val = t.dataset.num ? Number(v) : v;
    const cur = getPath(E(d), path);
    const next = cur != null && String(cur) === String(val) ? '' : val;
    edit((day) => {
      setPath(day, path, next);
      // stretch and look only apply to creamy or eggwhite fluid
      if (path === 'fluid' && next !== 'creamy' && next !== 'eggwhite') { delete day.fluidStretch; delete day.fluidLook; }
    }, d);
    render();
    if (path === 'period' && next && suggestNewCycle(ctx.S, d, next)) {
      ask(`CD ${cdOf(d)} with ${next} flow. Is ${nice(d)} day 1 of a new cycle?`, 'Start new cycle').then((ok) => {
        if (ok && !ctx.S.cycles.includes(d)) { ctx.S.cycles.push(d); ctx.S.cycles.sort(); save(); render(); toast('New cycle started'); }
      });
    }
  },
  newcycle() {
    const d = U.sel, i = ctx.S.cycles.indexOf(d);
    if (i >= 0) {
      if (ctx.S.cycles.length === 1) return toast('Keep at least one cycle start');
      return ask(`Remove the cycle start on ${nice(d)}? This cycle will be joined to the one before it. Logged days are kept.`, 'Remove start').then((ok) => {
        if (ok) { ctx.S.cycles.splice(ctx.S.cycles.indexOf(d), 1); save(); render(); }
      });
    }
    ctx.S.cycles.push(d); ctx.S.cycles.sort();
    save();
    render();
  },

  /* intimacy */
  sexyn(v) {
    if (v === '1') { if (!(E(U.sel).intimacy || []).length) { setField('intimacy', [{ type: 'unprotected' }]); U.sexI = 0; } render(); return; }
    const n = (E(U.sel).intimacy || []).length;
    const clear = () => { setField('intimacy', null); U.sexI = 0; render(); };
    if (n > 1) ask(`Remove all ${n} entries for this day?`, 'Remove').then((ok) => ok && clear());
    else clear();
  },
  itype(v) { edit((day) => { const l = day.intimacy || [{}]; const i = Math.min(U.sexI, l.length - 1); l[i] = { ...l[i], type: v }; day.intimacy = l; }); render(); },
  sexAdd() { edit((day) => { day.intimacy = [...(day.intimacy || []), { type: 'unprotected' }]; U.sexI = day.intimacy.length - 1; }); render(); },
  sexSel(v) { U.sexI = +v; render(); },
  sexDel(v) { edit((day) => { day.intimacy = (day.intimacy || []).filter((_, i) => i !== +v); }); U.sexI = 0; render(); },

  /* exercise */
  // tapping the selected activity again unselects it, so nothing gets added by mistake
  exType(v) { U.ex.activity = U.ex.activity === v ? null : v; U.exDirty = !!U.ex.activity; render(); },
  exMin(v) { U.ex.minutes = Math.max(5, Math.min(300, U.ex.minutes + +v)); U.exDirty = true; render(); },
  exInt(v) { U.ex.intensity = v; U.exDirty = true; render(); },
  exNew() { U.exNew = true; render(); setTimeout(() => { const i = $('newAct'); if (i) i.focus(); }, 50); },
  exNewAdd() {
    const v = ($('newAct') || {}).value?.trim();
    if (!v) return;
    if (!ctx.S.settings.activities.includes(v)) ctx.S.settings.activities.push(v);
    U.ex.activity = v; U.exNew = false; U.exDirty = true;
    save();
    render();
  },
  exAdd(v, t, closing) {
    if (!U.ex.activity) { U.exDirty = false; if (closing) U.sheet = null; return render(); }
    const x = { activity: U.ex.activity, minutes: U.ex.minutes, intensity: U.ex.intensity };
    edit((day) => { day.exercise = [...(day.exercise || []), x]; });
    toast(x.activity + ' saved');
    U.exDirty = false;
    if (closing) U.sheet = null;
    render();
  },
  exDel(v) { edit((day) => { day.exercise = (day.exercise || []).filter((_, i) => i !== +v); }); render(); },

  /* symptoms */
  msym(v) {
    edit((day) => { const s = { ...(day.symptoms || {}) }; if (v in s) { delete s[v]; if (U.symF === v) U.symF = null; } else { s[v] = {}; U.symF = v; } day.symptoms = s; });
    render();
  },
  symF(v) { U.symF = v; render(); },
  symEdit() { go('set'); },
  sev(v, t) {
    const id = t.dataset.f;
    edit((day) => { const s = { ...(day.symptoms || {}) }; const cur = s[id] || {}; s[id] = { ...cur, level: cur.level === v ? undefined : v }; if (!s[id].level) delete s[id].level; day.symptoms = s; });
    render();
  },
  symAdd() {
    const v = ($('newSymS') || {}).value?.trim();
    if (!v) return;
    const list = ctx.S.settings.symptoms, id = newId();
    list.push({ id, label: v, color: SYMPTOM_COLORS[list.length % SYMPTOM_COLORS.length], hidden: false });
    edit((day) => { day.symptoms = { ...(day.symptoms || {}), [id]: {} }; });
    U.symF = id;
    render();
  },

  /* notes */
  tag(v) { edit((day) => { const a = [...(day.noteTags || [])], i = a.indexOf(v); i >= 0 ? a.splice(i, 1) : a.push(v); day.noteTags = a; }); render(); },

  /* chart */
  cnav(v) { U.ci += +v; U.csel = null; render(); },
  cmode(v) { U.cmode = v; saveUI(); render(); },
  csel(v) { U.csel = v; render(); },
  // Chart: the selected day one day back / forward, into the neighbouring cycle if need be (never past today)
  cday(v) {
    const d = add(U.csel || today(), +v); if (d > today()) return;
    const k = cycleIndexFor(d); if (k < 0) return;
    U.ci = k; U.csel = d; render();
  },
  cedit() { U.sel = U.csel > today() ? today() : U.csel; go('today'); },
  pday(v) {
    if (v > today()) return toast('That day is still ahead');
    // desktop: a click selects the day for the panel below the chart; the Edit button opens it
    if (desk() && !U.rot) { if (U.tab === 'cal') U.cs = v; else U.csel = v; return render(); }
    U.sel = v; U.rot = false; go('today');
  },
  prange(v) { U.prange = v; saveUI(); render(); },
  ptoday() {
    const k = cycleIndexFor(today());
    if (k >= 0) U.ci = k;
    U.pkey = null; // scroll back to today
    render();
  },
  // landscape chart: starts fitted to the screen; − / + zoom from there
  pzoom(v) { U.rotCol = Math.max(10, Math.min(44, (U.rotCol || U.rotFit || U.col) + +v * 6)); render(); },
  rot(v) {
    U.rot = v === '1';
    U.rotAuto = false;
    if (U.rot) {
      U.rotCol = null;
      // from the Calendar's day views, show the cycle of the selected day
      if (U.tab === 'cal' && U.cz !== 'chart') { const k = cycleIndexFor(U.cs > today() ? today() : U.cs); U.ci = k >= 0 ? k : ctx.S.cycles.length - 1; }
    }
    render();
  },

  /* calendar */
  calz(v) {
    if (v === U.cz) return;
    if (v === 'chart') { const k = cycleIndexFor(U.cs > today() ? today() : U.cs); U.ci = k >= 0 ? k : ctx.S.cycles.length - 1; U.pkey = null; }
    else if (U.cz === 'chart' && U.ci != null) {
      // leaving the chart: keep the calendar on that cycle (its last day so far)
      const a = A(U.ci), end = a.next ? add(a.next, -1) : today();
      if (U.cs < a.start || U.cs > end) U.cs = end;
    }
    U.cz = v;
    saveUI();
    if (v === 'year') U.cy = +U.cs.slice(0, 4);
    if (v === 'month') U.cm = U.cs.slice(0, 7);
    render();
    scrollTo(0, 0);
  },
  calnav(v) {
    if (U.cz === 'year') U.cy += +v;
    else if (U.cz === 'chart') { const k = U.ci + +v; if (k < 0 || k >= ctx.S.cycles.length) return; U.ci = k; U.pkey = null; }
    else if (U.cz === 'month') { const [y, m] = U.cm.split('-').map(Number); const d = new Date(Date.UTC(y, m - 1 + +v, 1)); U.cm = d.toISOString().slice(0, 7); }
    else { const d = new Date(Date.parse(U.cs) + 7 * +v * 864e5); U.cs = d.toISOString().slice(0, 10); }
    render();
  },
  caltoday() {
    U.cs = today(); U.cy = +U.cs.slice(0, 4); U.cm = U.cs.slice(0, 7);
    if (U.cz === 'chart') { U.ci = Math.max(0, cycleIndexFor(U.cs)); U.pkey = null; }
    render();
  },
  calmonth(v) { U.cm = v; U.cz = 'month'; saveUI(); render(); },
  calsel(v) { U.cs = v; render(); },
  editday(v) { U.sel = v; go('today'); },

  /* settings */
  rmSym(v) {
    ask('Remove this symptom row? Days already logged keep their data, but it no longer shows. To keep it on the chart, hide it instead.', 'Remove').then((ok) => {
      if (ok) { ctx.S.settings.symptoms = ctx.S.settings.symptoms.filter((s) => s.id !== v); U.symEdit = null; save(); render(); }
    });
  },
  installHide() { U.installDismissed = true; saveUI(); render(); },
  backupLater() { U.backupSnooze = Date.now() + SNOOZE_MS; saveUI(); render(); toast('Reminder hidden for a week'); },
  symEditRow(v) { U.symEdit = U.symEdit === v ? null : v; render(); },
  symShow(v) { const s = ctx.S.settings.symptoms.find((x) => x.id === v); ctx.S.settings.symptoms = setSymptomHidden(ctx.S.settings.symptoms, v, !s.hidden); save(); render(); },
  symRename(v) { ctx.S.settings.symptoms = renameSymptom(ctx.S.settings.symptoms, v, ($('symName') || {}).value); save(); render(); toast('Renamed'); },
  symColour(v, t) { ctx.S.settings.symptoms = recolourSymptom(ctx.S.settings.symptoms, t.dataset.f, v); save(); render(); },
  symMove(v, t) { ctx.S.settings.symptoms = moveSymptom(ctx.S.settings.symptoms, t.dataset.f, +v); save(); render(); },
  addSym() {
    const v = $('newSym').value.trim();
    if (!v) return;
    const list = ctx.S.settings.symptoms;
    list.push({ id: newId(), label: v, color: SYMPTOM_COLORS[list.length % SYMPTOM_COLORS.length], hidden: false });
    save();
    render();
  },
  rmAct(v) { ctx.S.settings.activities = ctx.S.settings.activities.filter((x) => x !== v); save(); render(); },
  addAct() {
    const v = $('newAct2').value.trim();
    if (v && !ctx.S.settings.activities.includes(v)) { ctx.S.settings.activities.push(v); save(); render(); }
  },
  async exp() {
    const r = await exportFile(ctx.S, today());
    if (r === 'shared' || r === 'downloaded') { ctx.S.settings.lastBackupAt = new Date().toISOString(); save(); render(); toast('Backup exported'); }
  },
  // two confirmations: the first points to a backup, the second says what is lost
  /* sample-data mode (?demo) */
  async demoReset() {
    if (!(await ask('Start over with fresh sample data? Your changes in the sample are lost; your own chart is not touched.', 'Start over'))) return;
    ctx.S = sampleState(); save();
    Object.assign(U, { ci: null, csel: null, sel: today(), cs: today(), cm: today().slice(0, 7), sheet: null });
    go('today'); toast('Fresh sample data');
  },
  demoExit() { location.href = location.pathname; },

  async wipe() {
    const n = Object.keys(ctx.S.days).length;
    if (!(await ask('Delete all chart data on this phone? Export a backup first if you might want it back.', 'Continue'))) return;
    if (!(await ask(`Really delete ${n} logged day${n === 1 ? '' : 's'} and ${ctx.S.cycles.length} cycle${ctx.S.cycles.length === 1 ? '' : 's'}? This cannot be undone.`, 'Delete everything'))) return;
    ctx.S = defaultState(); save(); U.tab = 'today'; U.sel = today(); render(); toast('All data deleted');
  },
};

/** Import a backup chosen in Settings. */
export function importFile(file) {
  const r = new FileReader();
  r.onload = () => {
    let s;
    try { s = parseBackup(r.result); } catch { return toast('Not a valid backup file'); }
    const m = summarize(s);
    ask(`This backup has ${m.cycles} cycle${m.cycles === 1 ? '' : 's'} and ${m.days} logged day${m.days === 1 ? '' : 's'}${m.from ? ` (${m.from} to ${m.to})` : ''}.\n\nReplace all current data with it?`, 'Replace').then((ok) => {
      if (ok) { ctx.S = s; save(); U.ci = null; U.tab = 'today'; U.sel = today(); toast('Backup restored'); render(); }
    });
  };
  r.readAsText(file);
}
