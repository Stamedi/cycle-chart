// Changes to the symptom row list in settings. Each returns a new list and
// never touches logged days: renaming or hiding a row keeps its data.

const at = (list, id) => list.findIndex((s) => s.id === id);

export function renameSymptom(list, id, label) {
  const v = String(label || '').trim();
  if (!v) return list;
  return list.map((s) => (s.id === id ? { ...s, label: v } : s));
}

export const recolourSymptom = (list, id, color) => list.map((s) => (s.id === id ? { ...s, color } : s));

export const setSymptomHidden = (list, id, hidden) => list.map((s) => (s.id === id ? { ...s, hidden: !!hidden } : s));

/** Move a row up (-1) or down (+1); stays put at either end. */
export function moveSymptom(list, id, dir) {
  const i = at(list, id), j = i + dir;
  if (i < 0 || j < 0 || j >= list.length) return list;
  const l = [...list];
  [l[i], l[j]] = [l[j], l[i]];
  return l;
}
