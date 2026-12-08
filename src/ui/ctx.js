// Shared app state for the UI: the saved data (ctx.S), UI-only state (U),
// and helpers that read or change days.
import { analyze, cycleIndexFor as cif, cycleDay, validTemp } from '../logic/cycle.js';
import { today } from '../logic/dates.js';
import { saveState } from '../data/store.js';
import { DEMO } from '../data/demo.js';
import { cleanDay, clone, isUnprotected } from '../data/schema.js';
import { setPath } from './util.js';
import { toast } from './dialogs.js';

export const ctx = { S: null, AC: {} };

const T0 = today();
export const U = {
  tab: 'today', sel: T0, sheet: null,
  // cmode null: Curve in portrait, Paper on desktop (not remembered between visits)
  ci: null, cmode: null, csel: null, col: 30, prange: '2w', pcol: 24, rotCol: null, rotFit: null, rot: false, rotAuto: false, pkey: null,
  cz: 'month', cy: +T0.slice(0, 4), cm: T0.slice(0, 7), cs: T0,
  ex: { activity: 'Zumba', minutes: 30, intensity: 'moderate' }, exNew: false, exDirty: false, sexI: 0, symF: null, symEdit: null,
  lastToday: T0, dcol: 28,
};

// the demo (?demo) keeps its own screen preferences too
const UI_KEY = DEMO ? 'cyclechart.ui.demo' : 'cyclechart.ui';
try {
  const p = JSON.parse(localStorage.getItem(UI_KEY) || '{}');
  if (p.cz) U.cz = p.cz;
  if (p.col) U.col = p.col;
  if (p.prange) U.prange = p.prange;
  if (p.dcol) U.dcol = p.dcol;
  U.installDismissed = !!p.installDismissed;
  U.backupSnooze = p.backupSnooze || 0;
} catch { /* ignore */ }
export const saveUI = () => {
  try { localStorage.setItem(UI_KEY, JSON.stringify({ cz: U.cz, col: U.col, prange: U.prange, dcol: U.dcol, installDismissed: U.installDismissed, backupSnooze: U.backupSnooze })); } catch { /* ignore */ }
};

/* ---------- reads ---------- */
export const E = (d) => ctx.S.days[d] || {};
export const A = (i) => ctx.AC[i] || (ctx.AC[i] = analyze(ctx.S, i, today()));
export const cycleIndexFor = (d) => cif(ctx.S.cycles, d);
export const cdOf = (d) => cycleDay(ctx.S.cycles, d);
export const tempOK = (e) => validTemp(e) != null;
export const symptomsOf = (e) => Object.keys(e.symptoms || {});
export const symLabel = (id) => (ctx.S.settings.symptoms.find((s) => s.id === id) || { label: id }).label;
export const visibleSymptoms = () => ctx.S.settings.symptoms.filter((s) => !s.hidden);
/** A symptom row's name on the charts: long default names shortened (the edit list keeps the full name). */
const CHART_SHORT = { 'Breast tenderness': 'Breasts' };
export const chartLabel = (s) => CHART_SHORT[s.label] || s.label;
export const tagLabel = (id) => (ctx.S.settings.noteTags.find((t) => t.id === id) || { label: id }).label;
export const hadSex = (e) => (e.intimacy || []).length > 0;
export const unprotected = (e) => (e.intimacy || []).some(isUnprotected);
export const realPeriod = (p) => p && p !== 'none' && p !== 'spotting';
export const anyPeriod = (p) => p && p !== 'none';

/* ---------- writes ---------- */
export function save() {
  ctx.AC = {};
  saveState(ctx.S).then((ok) => { if (!ok) toast('Could not save'); });
}

/** Change one day through a function; empty fields and empty days are removed. */
export function edit(fn, d = U.sel) {
  const day = clone(E(d));
  fn(day);
  if (cleanDay(day)) ctx.S.days[d] = day;
  else delete ctx.S.days[d];
  save();
}

export const setField = (path, v, d = U.sel) => edit((day) => setPath(day, path, v), d);
