// One axis per touch on the charts: the Curve view's graph and symptoms table (.cgov),
// the paper chart's day columns (.pscroll) and the rotated paper chart (#rot .rb).
//
// A touch waits for 8 px of movement, then locks to one axis until the finger lifts:
//   sideways → scrub (the Curve view, handled in scrub.js) or scroll the days sideways;
//              touchmove is preventDefault-ed so the page does not scroll up or down
//   up/down  → the normal page (or rotated chart) scroll; no scrubbing, and the days
//              are held where they were.
// Sideways scrolling is done here by hand, then eased onto a whole day column.
// The paper scrollers also snap to whole columns after any other scroll (wheel, ‹Today›).
import { dragIntent } from './gestures.js';

const TARGET = '.cgov, .pscroll, #rot .rb';

/** In portrait the rotated chart is turned a quarter: the finger's down is its right. */
const turned = (el) => !!el.closest('#rot') && !matchMedia('(orientation: landscape)').matches;

/** Day-column width of a paper scroller (0 when it doesn't snap). */
const colOf = (el) => (el.querySelector('.snaps') ? +el.dataset.col || 0 : 0);

/** Ease scroller el onto the whole column nearest `left`. */
function settle(el, left) {
  const col = colOf(el), max = el.scrollWidth - el.clientWidth;
  const to = Math.max(0, Math.min(max, col ? Math.round(left / col) * col : left));
  el.scrollTo({ left: to, behavior: 'smooth' });
  // snapping stays off until the eased scroll has finished, or it would jump ahead of it
  clearTimeout(el._snapT);
  el._snapT = setTimeout(() => { el.style.scrollSnapType = ''; }, 450);
}

export function initAxisLock() {
  let t = null; // the touch in progress

  document.addEventListener('touchstart', (ev) => {
    const el = ev.touches.length === 1 && ev.target.closest ? ev.target.closest(TARGET) : null;
    if (!el) { t = null; return; }
    const p = ev.touches[0];
    if (el._pin != null) { clearTimeout(el._pinT); el._pin = null; el.style.scrollSnapType = ''; }
    t = { el, scroller: !el.classList.contains('cgov'), turned: turned(el), x0: p.clientX, y0: p.clientY, axis: null, sl: el.scrollLeft, last: [] };
  }, { passive: true });

  document.addEventListener('touchmove', (ev) => {
    if (!t) return;
    if (ev.touches.length !== 1) { t = null; return; }
    const p = ev.touches[0];
    let dx = p.clientX - t.x0, dy = p.clientY - t.y0;
    if (t.turned) [dx, dy] = [dy, -dx];
    if (!t.axis) {
      const i = dragIntent(dx, dy);
      if (!i) return;
      // too late to hold the page still (it is already scrolling): leave this touch alone
      if (i === 'scrub' && !ev.cancelable) { t = null; return; }
      t.axis = i === 'scrub' ? 'x' : 'y';
      if (t.axis === 'y' && t.scroller) { t.el._pin = t.sl; t.el.style.scrollSnapType = 'none'; }
      if (t.axis === 'x' && t.scroller) { clearTimeout(t.el._snapT); t.el.style.scrollSnapType = 'none'; t.sl = t.el.scrollLeft + dx; }
    }
    if (t.axis === 'x') {
      if (ev.cancelable) ev.preventDefault();
      if (t.scroller) {
        t.el.scrollLeft = t.sl - dx;
        t.last.push([ev.timeStamp, dx]);
        if (t.last.length > 6) t.last.shift();
      }
    } else if (t.scroller) t.el.scrollLeft = t.sl; // up/down only: the days stay put
  }, { passive: false });

  const end = () => {
    if (!t) return;
    const s = t;
    t = null;
    if (s.axis === 'y' && s.scroller) {
      // up/down: the days stay put, through the glide after the finger lifts too
      s.el.scrollLeft = s.sl;
      clearTimeout(s.el._pinT);
      s.el._pinT = setTimeout(() => { s.el._pin = null; s.el.style.scrollSnapType = ''; }, 900);
    }
    if (s.axis !== 'x' || !s.scroller) return;
    // a flick carries on a little (by its speed over the last moves), then lands on a whole column
    const a = s.last[0], b = s.last[s.last.length - 1];
    const v = a && b && b[0] > a[0] ? (b[1] - a[1]) / (b[0] - a[0]) : 0;
    settle(s.el, s.el.scrollLeft - v * 220);
  };
  document.addEventListener('touchend', end);
  document.addEventListener('touchcancel', end);

  // any other sideways scroll that stops between columns (trackpad, wheel, a missed snap) is eased onto one
  document.addEventListener('scroll', (ev) => {
    const el = ev.target;
    if (!el.matches || !el.matches('.pscroll, #rot .rb')) return;
    if (el._pin != null) { if (el.scrollLeft !== el._pin) el.scrollLeft = el._pin; return; }
    if (t && t.el === el) return;
    clearTimeout(el._endT);
    el._endT = setTimeout(() => {
      const col = colOf(el);
      if (col && el.scrollLeft % col > 0.5 && col - (el.scrollLeft % col) > 0.5 && !(t && t.el === el)) settle(el, el.scrollLeft);
    }, 160);
  }, true);
}
