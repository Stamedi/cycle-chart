export const svgI = (inner, c = 'currentColor', s = 24) =>
  `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;

const P = (d) => `<path d="${d}"/>`;

export const IC = {
  today: '<circle cx="12" cy="12" r="4"/>' + P('M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5'),
  chart: P('M4 19h16M5 15l4-5 4 3 6-8'),
  cal: P('M4 8h16M8 3v4M16 3v4M4 5h16v15H4zM8 12h2M12 12h2M16 12h1M8 16h2M12 16h2'),
  set: P('M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 2v3M12 19v3M2 12h3M19 12h3'),
  calSm: P('M4 7h16M7 3v4M17 3v4M5 5h14v15H5z'),
  left: P('M15 6l-6 6 6 6'),
  right: P('M9 6l6 6-6 6'),
  // a portrait phone with a turn arrow, kept inside the 24×24 box
  rotate: '<rect x="3" y="8" width="9" height="13" rx="1.5"/>' + P('M13 3.5a7.5 7.5 0 0 1 7.5 7.5') + P('M18 8.5l2.5 2.5L23 8.5'),
  period: P('M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z'),
  fluid: P('M3 12c2-3 4-3 6 0s4 3 6 0 4-3 6 0'),
  ex: '<circle cx="15" cy="4.5" r="2"/>' + P('M7 21l3.5-6 3 2.5V21M5 11l3.5-3.5h5L17 11l3 1'),
  cervix: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.5"/>',
  sex: P('M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z'),
  sym: P('M13 3L5 14h6l-1 7 8-11h-6z'),
  peak: P('M5 21V4h11l-2 4 2 4H5'),
  notes: P('M5 4h14v16H5zM8 9h8M8 13h8M8 17h5'),
  logo: P('M3 15l4-1 3 2 3-2 3-7 5-1'),
  plus: P('M12 5v14M5 12h14'),
  print: P('M7 9V3h10v6M7 17H4v-7h16v7h-3M7 14h10v7H7z'),
};
