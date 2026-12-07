// Dates are plain 'YYYY-MM-DD' strings. All maths is done in UTC so time zones
// and daylight saving never shift a day.

export const pd = (s) => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); };
export const fd = (t) => new Date(t).toISOString().slice(0, 10);
export const add = (s, n) => fd(pd(s) + n * 864e5);
export const diff = (a, b) => Math.round((pd(b) - pd(a)) / 864e5);
export const today = () => { const d = new Date(); return fd(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); };
export const dow = (s) => new Date(pd(s)).getUTCDay();
export const monday = (d) => add(d, -((dow(d) + 6) % 7));
export const addMonth = (ym, n) => {
  let [y, m] = ym.split('-').map(Number);
  m += n;
  while (m > 12) { m -= 12; y++; }
  while (m < 1) { m += 12; y--; }
  return y + '-' + String(m).padStart(2, '0');
};
export const daysIn = (ym) => { const [y, m] = ym.split('-').map(Number); return new Date(Date.UTC(y, m, 0)).getUTCDate(); };

export const fmt = (s, o) => new Date(pd(s)).toLocaleDateString(undefined, { ...o, timeZone: 'UTC' });
export const nice = (s) => fmt(s, { weekday: 'short', day: 'numeric', month: 'short' });
export const short = (s) => fmt(s, { day: 'numeric', month: 'short' });
export const monthName = (ym, o = { month: 'long', year: 'numeric' }) => fmt(ym + '-01', o);
