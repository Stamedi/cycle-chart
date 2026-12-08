// Temperature rounding as on the TCOYF Celsius chart: readings are charted to the
// nearest 0.05 °C (36.58–36.60 → 36.60, 36.53–36.57 → 36.55, 36.50–36.52 → 36.50).

/** Hundredths of a degree, as a whole number (avoids float noise like 36.55 * 100 = 3654.99…). */
const hund = (t) => Math.round(t * 100);

/** `t` rounded to the nearest 0.05 °C. */
export const roundTemp = (t) => (Math.round(hund(t) / 5) * 5) / 100;

/** One 0.05 °C step up (dir +1) or down (-1) from `t`, landing on the 0.05 grid. */
export function stepTemp(t, dir) {
  const h = hund(t), onGrid = h % 5 === 0;
  if (dir > 0) return (onGrid ? h + 5 : Math.ceil(h / 5) * 5) / 100;
  return (onGrid ? h - 5 : Math.floor(h / 5) * 5) / 100;
}
