// The Curve view's selected day and scrubbing.
//
// The selection is painted on top of the grid (paintSel), never baked into the SVGs:
// a thin guide line inside the plot, a ring on the day's dot with a label above it,
// the day's Period / fluid and Sex markers grown a little, and a soft tint on its
// column of the symptoms table. render() paints it after every redraw; while you
// scrub, only paintSel and the selected-day card are updated (a full redraw would
// pull the overlay out from under the finger), so nothing needs redrawing on release.
//
// One invisible overlay (.cgov) handles the input: a press that slides 8 px or more
// sideways scrubs day by day; vertical drags scroll the page (touch-action: pan-y);
// a tap selects the nearest day.
import { today, add } from '../logic/dates.js';
import { U } from './ctx.js';
import { colAt, dragIntent } from './gestures.js';
import { selDayHTML, selInfo } from './screens/chart.js';

const RING = { h: '#C2185B', l: '#2A1630', d: '#B9AAB4' };

/** Geometry of a .cgrid, read from its data attributes. */
function geo(grid) {
  const d = grid.dataset, n = +d.n, T0 = today();
  let max = n - 1; // the last day that can be selected: today at most
  while (max > 0 && add(d.start, max) > T0) max--;
  return {
    grid, n, max, start: d.start, lw: +d.lw, cw: +d.cw, top: +d.top, bot: +d.bot, r: +d.r,
    ys: d.ys.split(',').map((v) => (v === '' ? null : +v)), cs: d.cs.split(','),
  };
}

/** Paint day k as the selection on grid g (a geo() result). */
export function paintSel(g, k) {
  const { grid, lw, cw, top, bot } = g, x = lw + cw * (k + 0.5), y = g.ys[k];
  const px = (el, css) => Object.entries(css).forEach(([k, v]) => el.style.setProperty(k.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase()), v));
  px(grid.querySelector('.cgguide'), { left: x - 0.5 + 'px', top: top + 'px', height: bot - top + 'px' });
  const ring = grid.querySelector('.cgring'), rr = g.r * 1.4 + 4; // an enlarged dot (1.4×) with a ring
  if (y == null) ring.style.display = 'none';
  else px(ring, { display: '', left: x - rr + 'px', top: y - rr + 'px', width: 2 * rr + 'px', height: 2 * rr + 'px', '--c': RING[g.cs[k]] || RING.l, '--d': 2 * g.r * 1.4 + 'px' });
  grid.querySelectorAll('.mk.on').forEach((m) => m.classList.remove('on'));
  grid.querySelectorAll(`.mk[data-k="${k}"]`).forEach((m) => m.classList.add('on'));
  const t = grid.querySelector('.symsvg').getBoundingClientRect(), gr = grid.getBoundingClientRect();
  px(grid.querySelector('.cgtint'), { left: lw + cw * k + 'px', width: cw + 'px', top: t.top - gr.top + 'px', height: t.height + 'px' });
  // the label sits above the dot (below it if there's no room), kept inside the card's edges
  const tip = grid.querySelector('.cgtip'), info = selInfo(add(g.start, k));
  tip.textContent = `${info.title} · ${info.temp}`;
  const half = tip.offsetWidth / 2, W = grid.offsetWidth, edge = 12; // the card has 16px padding
  const ay = y == null ? top + 4 : y, above = ay - rr - 6 - tip.offsetHeight >= -edge;
  px(tip, {
    left: Math.max(half - edge, Math.min(W - half + edge, x)) + 'px',
    top: (above ? ay - rr - 6 : ay + rr + 6) + 'px',
    transform: above ? 'translate(-50%,-100%)' : 'translate(-50%,0)',
  });
  grid.dataset.sel = k;
}

/** Paint the current selection after a redraw. */
export function paintAll() {
  const grid = document.querySelector('#main .cgrid');
  if (grid) paintSel(geo(grid), +grid.dataset.sel);
}

/** Select day k: repaint and update the selected-day card, without a redraw. */
function select(g, k) {
  const d = add(g.start, k);
  paintSel(g, k);
  if (d === U.csel) return;
  U.csel = d;
  const card = document.getElementById('selday');
  if (card) card.outerHTML = selDayHTML();
}

export function initScrub() {
  let g = null; // the press in progress
  const colFor = (ev, s) => Math.min(s.max, colAt(ev.clientX - s.grid.getBoundingClientRect().left, s.lw, s.cw, s.n));

  document.addEventListener('pointerdown', (ev) => {
    const ov = ev.target.closest && ev.target.closest('.cgov');
    if (!ov || ev.button > 0 || !ev.isPrimary) return;
    g = { ...geo(ov.parentElement), ov, id: ev.pointerId, x0: ev.clientX, y0: ev.clientY, mode: null };
  });

  document.addEventListener('pointermove', (ev) => {
    if (!g || ev.pointerId !== g.id) return;
    if (!g.mode) {
      g.mode = dragIntent(ev.clientX - g.x0, ev.clientY - g.y0);
      if (g.mode === 'scroll') { g = null; return; }
      if (g.mode === 'scrub') { try { g.ov.setPointerCapture(g.id); } catch { /* already gone */ } }
    }
    if (g.mode === 'scrub') { ev.preventDefault(); select(g, colFor(ev, g)); }
  }, { passive: false });

  const end = (ev, cancelled) => {
    if (!g || ev.pointerId !== g.id) return;
    const s = g;
    g = null;
    if (!s.mode && !cancelled) select(s, colFor(ev, s)); // a tap
  };
  document.addEventListener('pointerup', (ev) => end(ev, false));
  document.addEventListener('pointercancel', (ev) => end(ev, true));
}
