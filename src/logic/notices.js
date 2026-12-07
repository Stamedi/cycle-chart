// When to show the gentle cards on Today. Pure functions, times in ms.

const DAY = 864e5;

/**
 * The backup reminder is due when the last backup is more than 30 days old,
 * or when there has never been one and at least 14 days are logged.
 * "Later" snoozes it until `snoozedUntil`.
 */
export function backupDue({ lastBackupAt, daysLogged, now, snoozedUntil = 0 }) {
  if (snoozedUntil && now < snoozedUntil) return false;
  if (!lastBackupAt) return daysLogged >= 14;
  return now - Date.parse(lastBackupAt) > 30 * DAY;
}

export const SNOOZE_MS = 7 * DAY;

/**
 * The "Add to Home Screen" card: only in Safari on an iPhone or iPad
 * (navigator.standalone is false there, undefined elsewhere), and only until
 * she dismisses it.
 */
export const showInstallCard = ({ standalone, dismissed }) => standalone === false && !dismissed;
