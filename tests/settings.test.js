import { describe, it, expect } from 'vitest';
import { renameSymptom, recolourSymptom, setSymptomHidden, moveSymptom } from '../src/data/symptoms.js';
import { backupDue, showInstallCard, SNOOZE_MS } from '../src/logic/notices.js';
import { serialize, parseBackup } from '../src/data/backup.js';
import { defaultState } from '../src/data/schema.js';

const LIST = [
  { id: 'cramps', label: 'Cramps', color: '#D9822B', hidden: false },
  { id: 'headache', label: 'Headache', color: '#C2185B', hidden: false },
  { id: 'bloated', label: 'Bloated', color: '#5C7CBF', hidden: false },
];

describe('symptom rows', () => {
  it('renames, ignoring blank names', () => {
    expect(renameSymptom(LIST, 'cramps', ' Period pain ')[0].label).toBe('Period pain');
    expect(renameSymptom(LIST, 'cramps', '   ')).toBe(LIST);
  });
  it('recolours and hides one row only', () => {
    const r = recolourSymptom(LIST, 'headache', '#000000');
    expect(r[1].color).toBe('#000000');
    expect(r[0].color).toBe('#D9822B');
    expect(setSymptomHidden(LIST, 'bloated', true)[2].hidden).toBe(true);
  });
  it('keeps the id, so logged days still match the row', () => {
    expect(renameSymptom(LIST, 'cramps', 'Pain')[0].id).toBe('cramps');
  });
  it('moves up and down, staying put at the ends', () => {
    expect(moveSymptom(LIST, 'headache', -1).map((s) => s.id)).toEqual(['headache', 'cramps', 'bloated']);
    expect(moveSymptom(LIST, 'headache', 1).map((s) => s.id)).toEqual(['cramps', 'bloated', 'headache']);
    expect(moveSymptom(LIST, 'cramps', -1)).toBe(LIST);
    expect(moveSymptom(LIST, 'bloated', 1)).toBe(LIST);
  });
  it('does not change the list it was given', () => {
    moveSymptom(LIST, 'headache', -1);
    expect(LIST.map((s) => s.id)).toEqual(['cramps', 'headache', 'bloated']);
  });
});

describe('backup reminder', () => {
  const now = Date.parse('2026-12-07T08:00:00Z');
  it('is due when the last backup is more than 30 days old', () => {
    expect(backupDue({ lastBackupAt: '2026-11-01T08:00:00Z', daysLogged: 60, now })).toBe(true);
    expect(backupDue({ lastBackupAt: '2026-11-20T08:00:00Z', daysLogged: 60, now })).toBe(false);
  });
  it('with no backup yet, waits until 14 days are logged', () => {
    expect(backupDue({ lastBackupAt: null, daysLogged: 13, now })).toBe(false);
    expect(backupDue({ lastBackupAt: null, daysLogged: 14, now })).toBe(true);
  });
  it('stays hidden while snoozed', () => {
    expect(backupDue({ lastBackupAt: null, daysLogged: 40, now, snoozedUntil: now + SNOOZE_MS })).toBe(false);
    expect(backupDue({ lastBackupAt: null, daysLogged: 40, now, snoozedUntil: now - 1 })).toBe(true);
  });
});

describe('install card', () => {
  it('shows only in iOS Safari, until dismissed', () => {
    expect(showInstallCard({ standalone: false, dismissed: false })).toBe(true);
    expect(showInstallCard({ standalone: true, dismissed: false })).toBe(false); // installed app
    expect(showInstallCard({ standalone: undefined, dismissed: false })).toBe(false); // not iOS
    expect(showInstallCard({ standalone: false, dismissed: true })).toBe(false);
  });
});

describe('export → restore', () => {
  it('gives back exactly the same data', () => {
    const s = defaultState();
    s.cycles = ['2026-11-06'];
    s.settings.lastBackupAt = '2026-12-01T10:00:00Z';
    s.days['2026-11-24'] = { temp: 36.95, fluid: 'eggwhite', fluidStretch: 2, peak: true, intimacy: [{ type: 'condom', time: 'evening' }], symptoms: { cramps: { level: 'strong', value: 'Ibuprofen' } }, noteTags: ['stress'] };
    expect(parseBackup(serialize(s))).toEqual(s);
  });
});
