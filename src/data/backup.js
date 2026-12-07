// Backup files: export the v2 state as JSON; import accepts v1 or v2 files.
import { toV2 } from './migrate.js';

export const backupName = (dateStr) => `cycle-chart-backup-${dateStr}.json`;

export const serialize = (state) => JSON.stringify(state, null, 1);

/** Parse a backup file's text into a v2 state. Throws if it isn't one. */
export function parseBackup(text) {
  let obj;
  try { obj = JSON.parse(text); } catch { throw new Error('Not a valid backup file'); }
  return toV2(obj);
}

/** What a backup holds, for the confirmation before replacing data. */
export function summarize(state) {
  const dates = Object.keys(state.days).sort();
  return {
    cycles: state.cycles.length,
    days: dates.length,
    from: dates[0] || state.cycles[0] || null,
    to: dates[dates.length - 1] || null,
  };
}

/** Share the file (iOS share sheet) or fall back to a download. */
export async function exportFile(state, dateStr) {
  const name = backupName(dateStr);
  const blob = new Blob([serialize(state)], { type: 'application/json' });
  try {
    const f = new File([blob], name, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [f] })) {
      await navigator.share({ files: [f], title: name });
      return 'shared';
    }
  } catch (e) {
    if (e.name === 'AbortError') return 'cancelled';
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  return 'downloaded';
}
