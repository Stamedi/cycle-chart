// v1 → v2. v1 is the prototype's localStorage format (key 'cyclechart.v1'),
// including the optional fields the interim redesign added (stretch, look,
// method, symSev, ex, tags, cxPos, cxOpen, fluidNote, sexTime).
import { VERSION, defaultState, normalize, cleanDay, SYMPTOM_COLORS, DEFAULT_NOTE_TAGS, clone } from './schema.js';

const PERIOD = { spot: 'spotting', light: 'light', med: 'medium', heavy: 'heavy' };
const FIRM = { F: 'firm', M: 'medium', S: 'soft' };
const HEIGHT = { L: 'low', M: 'mid', H: 'high' };
const OPEN = { C: 'closed', M: 'partly', O: 'open' };
const METHOD = { none: 'unprotected', condom: 'condom', barrier: 'barrier', withdrawal: 'withdrawal', outer: 'none' };
const SEXTIME = { am: 'morning', day: 'day', pm: 'evening' };
const LEVEL = { 1: 'mild', 2: 'moderate', 3: 'strong' };

export const slug = (s) => String(s).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export const isV1 = (s) => !!(s && typeof s === 'object' && s.entries && Array.isArray(s.cycles) && s.version == null);
export const isV2 = (s) => !!(s && typeof s === 'object' && s.version === VERSION && s.days && Array.isArray(s.cycles));

/** Fields this migration knows; anything else is copied as-is so nothing is lost. */
const KNOWN = new Set(['temp', 'time', 'tempOff', 'period', 'fluid', 'stretch', 'look', 'fluidNote', 'sens', 'cervix', 'cxPos', 'cxOpen',
  'ovPain', 'peak', 'fertile', 'sex', 'protected', 'method', 'sexTime', 'ex', 'exercise', 'symptoms', 'symSev', 'supp', 'tags', 'notes']);

export function migrateDay(e) {
  const d = {};
  if (e.temp != null) d.temp = e.temp;
  if (e.time) d.time = e.time;
  if (e.tempOff) d.tempDisturbed = true;
  if (e.period) d.period = PERIOD[e.period] || e.period;
  if (e.fluid) d.fluid = e.fluid;
  if (e.stretch != null && e.stretch !== '') d.fluidStretch = Number(e.stretch);
  if (e.look) d.fluidLook = e.look;
  if (e.fluidNote) d.fluidComment = e.fluidNote;
  if (e.sens) d.sensation = e.sens;
  const cx = {};
  if (e.cervix) cx.firmness = FIRM[e.cervix] || e.cervix;
  if (e.cxPos) cx.height = HEIGHT[e.cxPos] || e.cxPos;
  if (e.cxOpen) cx.opening = OPEN[e.cxOpen] || e.cxOpen;
  if (Object.keys(cx).length) d.cervix = cx;
  if (e.ovPain) d.ovulatoryPain = true;
  if (e.peak) d.peak = true;
  if (e.fertile) d.fertile = true;
  if (e.sex) {
    const type = e.method ? METHOD[e.method] || e.method : e.protected ? 'condom' : 'unprotected';
    const x = { type };
    if (e.sexTime) x.time = SEXTIME[e.sexTime] || e.sexTime;
    d.intimacy = [x];
  }
  const ex = e.ex || (e.exercise ? [{ t: e.exercise }] : []);
  if (ex.length) {
    d.exercise = ex.map((x) => {
      const o = { activity: x.t };
      if (x.m) o.minutes = x.m;
      if (x.i) o.intensity = String(x.i).toLowerCase();
      return o;
    });
  }
  if (Array.isArray(e.symptoms) && e.symptoms.length) {
    d.symptoms = {};
    for (const id of e.symptoms) {
      const lv = e.symSev && e.symSev[id];
      d.symptoms[id] = lv ? { level: LEVEL[lv] || lv } : {};
    }
  }
  if (e.supp) d.supplements = e.supp;
  if (Array.isArray(e.tags) && e.tags.length) d.noteTags = e.tags.map(slug);
  if (e.notes) d.notes = e.notes;
  for (const k of Object.keys(e)) if (!KNOWN.has(k)) d[k] = e[k];
  return d;
}

export function migrateV1(v1) {
  const s = defaultState();
  s.cycles = [...new Set(v1.cycles || [])].sort();
  if (v1.defaultTime) s.settings.defaultTime = v1.defaultTime;
  if (Array.isArray(v1.symptoms)) {
    s.settings.symptoms = v1.symptoms.map((x, i) => ({ id: x.id, label: x.label, color: x.color || SYMPTOM_COLORS[i % SYMPTOM_COLORS.length], hidden: !!x.hidden }));
  }
  if (Array.isArray(v1.activities)) s.settings.activities = [...v1.activities];
  // note tags: keep the defaults, add any custom labels v1 used
  const tags = clone(DEFAULT_NOTE_TAGS);
  const known = new Set(tags.map((t) => t.id));
  const labels = [...(v1.tags || []), ...Object.values(v1.entries || {}).flatMap((e) => e.tags || [])];
  for (const l of labels) { const id = slug(l); if (id && !known.has(id)) { tags.push({ id, label: l }); known.add(id); } }
  s.settings.noteTags = tags;
  // symptoms logged on days but missing from the list get a row so they still show
  const symIds = new Set(s.settings.symptoms.map((x) => x.id));
  for (const e of Object.values(v1.entries || {})) for (const id of e.symptoms || []) if (!symIds.has(id)) {
    s.settings.symptoms.push({ id, label: id, color: SYMPTOM_COLORS[s.settings.symptoms.length % SYMPTOM_COLORS.length], hidden: false });
    symIds.add(id);
  }
  for (const [date, e] of Object.entries(v1.entries || {})) {
    const d = migrateDay(e);
    if (cleanDay(d)) s.days[date] = d;
  }
  s.settings.migratedFromV1At = new Date().toISOString();
  return s;
}

/** Accept either format, return a normalized v2 state. Throws on anything else. */
export function toV2(obj) {
  if (isV2(obj)) return normalize(obj);
  if (isV1(obj)) return migrateV1(obj);
  throw new Error('Not a Cycle Chart file');
}
