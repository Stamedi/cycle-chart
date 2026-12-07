import { describe, it, expect } from 'vitest';
import { migrateV1, migrateDay, toV2, isV1, isV2 } from '../src/data/migrate.js';
import { cleanDay, defaultState } from '../src/data/schema.js';
import { parseBackup, summarize, serialize } from '../src/data/backup.js';

// A v1 file with every field the prototype and the interim redesign could write
const V1 = {
  cycles: ['2026-11-06', '2026-10-08'],
  defaultTime: '07:30',
  symptoms: [{ id: 'cramps', label: 'Cramps' }, { id: 'sxyz', label: 'Weepy' }],
  activities: ['Zumba', 'Pilates'],
  tags: ['Travel', 'Jet lag'],
  entries: {
    '2026-11-06': { temp: 36.4, time: '08:00', period: 'heavy', symptoms: ['cramps'], symSev: { cramps: 3 } },
    '2026-11-07': { temp: 36.6, period: 'med' },
    '2026-11-08': { period: 'spot', tempOff: true, temp: 37.1, tags: ['Alcohol', 'Jet lag'], notes: 'Late night' },
    '2026-11-20': { fluid: 'eggwhite', stretch: '3', look: 'clear', fluidNote: 'lots', sens: 'lube',
      cervix: 'S', cxPos: 'H', cxOpen: 'O', ovPain: true, peak: true, fertile: true },
    '2026-11-21': { sex: true, protected: true },
    '2026-11-22': { sex: true },
    '2026-11-23': { sex: true, method: 'withdrawal', protected: true, sexTime: 'pm' },
    '2026-11-24': { sex: true, method: 'outer', protected: true },
    '2026-11-25': { exercise: 'Long walk', supp: 'Vitamin D' },
    '2026-11-26': { ex: [{ t: 'Zumba', m: 45, i: 'Moderate' }, { t: 'Yoga', m: 30, i: 'Light' }] },
    '2026-11-27': { symptoms: ['headache', 'sxyz'] },
    '2026-11-28': { mystery: 'keep me' },
    '2026-11-29': {},
  },
};

describe('v1 → v2 migration', () => {
  const s = migrateV1(V1);
  const d = s.days;

  it('produces a v2 state with sorted cycles and settings', () => {
    expect(isV2(s)).toBe(true);
    expect(s.cycles).toEqual(['2026-10-08', '2026-11-06']);
    expect(s.settings.defaultTime).toBe('07:30');
    expect(s.settings.unit).toBe('C');
    expect(s.settings.activities).toEqual(['Zumba', 'Pilates']);
  });

  it('moves the symptom list to settings with colours, adding rows for logged-only symptoms', () => {
    const ids = s.settings.symptoms.map((x) => x.id);
    expect(ids).toEqual(['cramps', 'sxyz', 'headache']);
    s.settings.symptoms.forEach((x) => { expect(x.color).toMatch(/^#/); expect(x.hidden).toBe(false); });
    expect(s.settings.symptoms[1].label).toBe('Weepy');
  });

  it('keeps default note tags and adds custom ones', () => {
    const ids = s.settings.noteTags.map((t) => t.id);
    expect(ids).toContain('travel');
    expect(ids).toContain('jet-lag');
    expect(ids.filter((x) => x === 'travel').length).toBe(1);
  });

  it('maps temperature, time and disturbed', () => {
    expect(d['2026-11-06']).toMatchObject({ temp: 36.4, time: '08:00' });
    expect(d['2026-11-08']).toMatchObject({ temp: 37.1, tempDisturbed: true });
    expect(d['2026-11-08'].tempOff).toBeUndefined();
  });

  it('maps period values', () => {
    expect(d['2026-11-06'].period).toBe('heavy');
    expect(d['2026-11-07'].period).toBe('medium');
    expect(d['2026-11-08'].period).toBe('spotting');
  });

  it('maps fluid, sensation and cervix', () => {
    expect(d['2026-11-20']).toEqual({
      fluid: 'eggwhite', fluidStretch: 3, fluidLook: 'clear', fluidComment: 'lots', sensation: 'lube',
      cervix: { firmness: 'soft', height: 'high', opening: 'open' },
      ovulatoryPain: true, peak: true, fertile: true,
    });
  });

  it('maps intercourse to the intimacy list', () => {
    expect(d['2026-11-21'].intimacy).toEqual([{ type: 'condom' }]);
    expect(d['2026-11-22'].intimacy).toEqual([{ type: 'unprotected' }]);
    expect(d['2026-11-23'].intimacy).toEqual([{ type: 'withdrawal', time: 'evening' }]);
    expect(d['2026-11-24'].intimacy).toEqual([{ type: 'none' }]);
    expect(d['2026-11-21'].sex).toBeUndefined();
    expect(d['2026-11-21'].protected).toBeUndefined();
  });

  it('maps exercise text and lists', () => {
    expect(d['2026-11-25'].exercise).toEqual([{ activity: 'Long walk' }]);
    expect(d['2026-11-26'].exercise).toEqual([
      { activity: 'Zumba', minutes: 45, intensity: 'moderate' },
      { activity: 'Yoga', minutes: 30, intensity: 'light' },
    ]);
  });

  it('maps symptoms to a map with levels', () => {
    expect(d['2026-11-06'].symptoms).toEqual({ cramps: { level: 'strong' } });
    expect(d['2026-11-27'].symptoms).toEqual({ headache: {}, sxyz: {} });
  });

  it('maps supplements, tags and notes', () => {
    expect(d['2026-11-25'].supplements).toBe('Vitamin D');
    expect(d['2026-11-08'].noteTags).toEqual(['alcohol', 'jet-lag']);
    expect(d['2026-11-08'].notes).toBe('Late night');
  });

  it('keeps unknown fields and drops empty days', () => {
    expect(d['2026-11-28']).toEqual({ mystery: 'keep me' });
    expect(d['2026-11-29']).toBeUndefined();
  });

  it('loses no day that had data', () => {
    const withData = Object.keys(V1.entries).filter((k) => Object.keys(V1.entries[k]).length);
    expect(Object.keys(d).sort()).toEqual(withData.sort());
  });

  it('does not modify the v1 object', () => {
    expect(V1.entries['2026-11-07'].period).toBe('med');
    expect(V1.cycles[0]).toBe('2026-11-06');
  });

  it('handles the prototype default (no activities, tags or levels)', () => {
    const s2 = migrateV1({ cycles: ['2026-01-01'], entries: { '2026-01-02': { temp: 36.5 } }, defaultTime: '08:00', symptoms: [] });
    expect(s2.days['2026-01-02']).toEqual({ temp: 36.5 });
    expect(s2.settings.activities.length).toBeGreaterThan(0);
  });
});

describe('cleanDay', () => {
  it('removes empty values but keeps a symptom with no level', () => {
    const day = { temp: 36.5, notes: '', tempDisturbed: false, exercise: [], cervix: { firmness: '' }, symptoms: { cramps: { level: '' } } };
    expect(cleanDay(day)).toBe(true);
    expect(day).toEqual({ temp: 36.5, symptoms: { cramps: {} } });
  });
  it('reports an empty day', () => {
    expect(cleanDay({ notes: '', symptoms: {} })).toBe(false);
  });
});

describe('backups', () => {
  it('imports a v1 backup file', () => {
    const s = parseBackup(JSON.stringify(V1));
    expect(s.version).toBe(2);
    expect(s.days['2026-11-07'].period).toBe('medium');
  });

  it('round-trips a v2 backup', () => {
    const s = migrateV1(V1);
    const back = parseBackup(serialize(s));
    expect(back).toEqual(s);
  });

  it('fills settings missing from an older v2 file', () => {
    const s = toV2({ version: 2, cycles: ['2026-01-01'], days: { '2026-01-01': { temp: 36.5 } } });
    expect(s.settings.defaultTime).toBe('08:00');
    expect(s.settings.symptoms.length).toBeGreaterThan(0);
  });

  it('rejects files that are not backups', () => {
    expect(() => parseBackup('not json')).toThrow();
    expect(() => parseBackup('{"hello":1}')).toThrow();
  });

  it('summarizes what a backup holds', () => {
    expect(summarize(migrateV1(V1))).toEqual({ cycles: 2, days: 12, from: '2026-11-06', to: '2026-11-28' });
    expect(summarize(defaultState())).toEqual({ cycles: 0, days: 0, from: null, to: null });
  });

  it('tells the formats apart', () => {
    expect(isV1(V1)).toBe(true);
    expect(isV2(V1)).toBe(false);
    expect(migrateDay({}).temp).toBeUndefined();
  });
});
