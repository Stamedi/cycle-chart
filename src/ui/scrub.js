// Chart scrubbing: one invisible overlay (.cgov) lies over the curve, the lanes and
// the symptoms table. A sideways drag (8 px or more) selects the day column under
// the finger as it moves, with a floating label above the finger and a highlighted
// column; vertical drags are left to the page (touch-action: pan-y). A tap selects
// the nearest column.
//
// While dragging nothing is re-rendered (that would remove the overlay from under
// the finger); only the column, the label and the selected-day card are patched.
// The full redraw happens when the finger lets go.
import { today, add } from '../logic/dates.js';
import { U } from './ctx.js';
import { render } from './render.js';
import { colAt, dragIntent } from './gestures.js';
import { selDayHTML, selInfo } from './screens/chart.js';

export function initScrub() {
  let g = null; // the gesture in progress

  const geo = (grid) => {
    const d = grid.dataset, n = +d.n, T0 = today();
    // the last column that can be selected: today at most
    let max = n - 1;
    while (max > 0 && add(d.start, max) > T0) max--;
    return { lw: +d.lw, cw: +d.cw, n, start: d.start, max };
  };
  const colFor = (ev, s = g) => {
    const r = s.grid.getBoundingClientRect();
    return Math.min(s.max, colAt(ev.clientX - r.left, s.lw, s.cw, s.n));
  };

  const show = (ev, k) => {
    const { grid } = g, d = add(g.start, k), r = grid.getBoundingClientRect();
    const col = grid.querySelector('.cgcol');
    col.style.display = '';
    col.style.left = g.lw + g.cw * k + 'px';
    col.style.width = g.cw + 'px';
    if (d !== U.csel) {
      U.csel = d;
      const card = document.getElementById('selday');
      if (card) card.outerHTML = selDayHTML();
    }
    const tip = grid.querySelector('.cgtip'), info = selInfo(d);
    tip.textContent = `${info.title} · ${info.temp}`;
    tip.hidden = false;
    // centred above the finger, kept inside the grid
    const half = tip.offsetWidth / 2, x = Math.max(half, Math.min(r.width - half, ev.clientX - r.left));
    tip.style.left = x + 'px';
    tip.style.top = Math.max(0, ev.clientY - r.top - 28) + 'px';
  };

  document.addEventListener('pointerdown', (ev) => {
    const ov = ev.target.closest && ev.target.closest('.cgov');
    if (!ov || ev.button > 0 || !ev.isPrimary) return;
    const grid = ov.parentElement;
    g = { grid, ov, id: ev.pointerId, x0: ev.clientX, y0: ev.clientY, mode: null, ...geo(grid) };
  });

  document.addEventListener('pointermove', (ev) => {
    if (!g || ev.pointerId !== g.id) return;
    if (!g.mode) {
      g.mode = dragIntent(ev.clientX - g.x0, ev.clientY - g.y0);
      if (g.mode === 'scrub') { try { g.ov.setPointerCapture(g.id); } catch { /* already gone */ } }
      if (g.mode === 'scroll') { g = null; return; }
    }
    if (g.mode === 'scrub') { ev.preventDefault(); show(ev, colFor(ev)); }
  }, { passive: false });

  const end = (ev, cancelled) => {
    if (!g || ev.pointerId !== g.id) return;
    const was = g;
    g = null;
    if (was.mode === 'scrub') return render();
    if (!was.mode && !cancelled) {
      // a tap: select the nearest column
      U.csel = add(was.start, colFor(ev, was));
      render();
    }
  };
  document.addEventListener('pointerup', (ev) => end(ev, false));
  document.addEventListener('pointercancel', (ev) => end(ev, true));
}
