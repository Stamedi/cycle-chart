// The v2 data format. Every day field is optional; an empty day is removed.
//
// {
//   version: 2,
//   settings: { defaultTime, unit, lastBackupAt, symptoms:[{id,label,color,hidden}], activities:[], noteTags:[{id,label}] },
//   cycles: ['YYYY-MM-DD', ...],          // cycle start dates, sorted
//   days: { 'YYYY-MM-DD': {
//     temp, time, tempDisturbed,
//     period: 'none|spotting|light|medium|heavy',
//     fluid: 'dry|sticky|creamy|eggwhite', fluidStretch: 0-3, fluidLook: 'clear|cloudy|streaked', fluidComment,
//     sensation: 'dry|sticky|moist|wet|lube',
//     cervix: { firmness: 'firm|medium|soft', height: 'low|mid|high', opening: 'closed|partly|open' },
//     ovulatoryPain, peak, fertile,
//     intimacy: [{ type: 'unprotected|condom|barrier|withdrawal|none', time: 'morning|day|evening' }],
//     exercise: [{ activity, minutes, intensity: 'light|moderate|hard' }],
//     symptoms: { <id>: { level: 'mild|moderate|strong', value } },
//     supplements, noteTags: [<id>], notes
//   } }
// }

export const VERSION = 2;

export const SYMPTOM_COLORS = ['#D9822B', '#C2185B', '#5C7CBF', '#2E7D5B', '#8E5BB5', '#4FB3BF', '#B5651D', '#6B5870'];

export const DEFAULT_NOTE_TAGS = [
  ['travel', 'Travel'], ['pms', 'PMS'], ['illness', 'Illness'], ['stress', 'Stress'], ['moodiness', 'Moodiness'],
  ['poor-sleep', 'Poor sleep'], ['alcohol', 'Alcohol'], ['special-event', 'Special event'],
  ['annual-exam', 'Annual exam'], ['breast-self-exam', 'Breast self-exam'],
].map(([id, label]) => ({ id, label }));

export const DEFAULT_SYMPTOMS = [
  ['cramps', 'Cramps'], ['headache', 'Headache'], ['painkiller', 'Painkiller'],
  ['abs', 'Ab workout'], ['bloated', 'Bloated'], ['breast', 'Breast tenderness'],
].map(([id, label], i) => ({ id, label, color: SYMPTOM_COLORS[i % SYMPTOM_COLORS.length], hidden: false }));

export const DEFAULT_ACTIVITIES = ['Zumba', 'Bike', 'Jog', 'Swim', 'Yoga', 'Walk', 'Strength', 'Ab workout'];

export const clone = (o) => JSON.parse(JSON.stringify(o));

export function defaultState() {
  return {
    version: VERSION,
    settings: {
      defaultTime: '08:00',
      unit: 'C',
      lastBackupAt: null,
      symptoms: clone(DEFAULT_SYMPTOMS),
      activities: [...DEFAULT_ACTIVITIES],
      noteTags: clone(DEFAULT_NOTE_TAGS),
    },
    cycles: [],
    days: {},
  };
}

/** Fill in anything missing (older v2 files, hand-edited backups). */
export function normalize(s) {
  const d = defaultState();
  const out = { ...d, ...s, version: VERSION };
  out.settings = { ...d.settings, ...(s.settings || {}) };
  out.cycles = [...new Set(s.cycles || [])].sort();
  out.days = s.days || {};
  return out;
}

const isEmpty = (v) =>
  v === undefined || v === null || v === '' || v === false || (Array.isArray(v) && v.length === 0);

/**
 * Remove empty fields from a day (in place) and say whether anything is left.
 * A symptom with no level ({}) is still a logged symptom and is kept.
 */
export function cleanDay(day) {
  for (const k of Object.keys(day)) {
    const v = day[k];
    if (k === 'cervix' && v && typeof v === 'object') {
      for (const ck of Object.keys(v)) if (isEmpty(v[ck])) delete v[ck];
      if (!Object.keys(v).length) delete day[k];
    } else if (k === 'symptoms' && v && typeof v === 'object' && !Array.isArray(v)) {
      for (const id of Object.keys(v)) {
        const s = v[id] || {};
        for (const sk of Object.keys(s)) if (isEmpty(s[sk])) delete s[sk];
        v[id] = s;
      }
      if (!Object.keys(v).length) delete day[k];
    } else if (isEmpty(v)) delete day[k];
  }
  return Object.keys(day).length > 0;
}

/* ---------- display labels ---------- */
export const LBL = {
  period: { none: 'None', spotting: 'Spotting', light: 'Light', medium: 'Medium', heavy: 'Heavy' },
  fluid: { dry: 'Dry', sticky: 'Sticky', creamy: 'Creamy', eggwhite: 'Eggwhite' },
  sensation: { dry: 'Dry', sticky: 'Sticky', moist: 'Moist', wet: 'Wet', lube: 'Lube' },
  firmness: { firm: 'Firm', medium: 'Medium', soft: 'Soft' },
  height: { low: 'Low', mid: 'Middle', high: 'High' },
  opening: { closed: 'Closed', partly: 'Partly open', open: 'Open' },
  intimacy: { unprotected: 'Unprotected', condom: 'Condom', barrier: 'Other barrier', withdrawal: 'Withdrawal', none: 'No intercourse' },
  time: { morning: 'Morning', day: 'Daytime', evening: 'Evening' },
  level: { mild: 'Mild', moderate: 'Moderate', strong: 'Strong' },
  intensity: { light: 'Light', moderate: 'Moderate', hard: 'Hard' },
  stretch: { 0: 'Under 1″', 1: '1″', 2: '2″', 3: '3″+' },
};

/** True when an intimacy entry counts as unprotected on the chart. */
export const isUnprotected = (x) => x.type === 'unprotected';
