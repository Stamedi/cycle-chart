export const $ = (id) => document.getElementById(id);
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/** Read a dotted path like 'cervix.firmness' or 'intimacy.0.time'. */
export function getPath(obj, path) {
  return path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
}

/** Set a dotted path, creating objects/arrays on the way. '' / null / undefined deletes. */
export function setPath(obj, path, v) {
  const parts = path.split('.');
  let o = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    const k = parts[i];
    if (o[k] == null) o[k] = /^\d+$/.test(parts[i + 1]) ? [] : {};
    o = o[k];
  }
  const last = parts[parts.length - 1];
  if (v === '' || v == null) delete o[last];
  else o[last] = v;
}

/** True on a wide screen (1024px and up): sidebar, desktop screens, side drawers. */
export const desk = () => matchMedia('(min-width: 1024px)').matches;

/** A phone held sideways (the paper chart then opens full-screen). */
export const landscape = () => innerWidth > innerHeight && innerHeight < 520;
