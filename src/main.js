import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/inter/latin-700.css';
import '@fontsource/space-grotesk/latin-500.css';
import '@fontsource/space-grotesk/latin-600.css';
import '@fontsource/space-grotesk/latin-700.css';
import './styles/tokens.css';
import './styles/app.css';

import { today } from './logic/dates.js';
import { loadState, requestPersist } from './data/store.js';
import { ctx, U, E, setField, save } from './ui/ctx.js';
import { ACT, importFile } from './ui/actions.js';
import { render } from './ui/render.js';
import { toast } from './ui/dialogs.js';
import { $, desk, landscape } from './ui/util.js';
import { printHTML } from './ui/screens/chart.js';
import { initScrub } from './ui/scrub.js';
import { initAxisLock } from './ui/axislock.js';
import { add } from './logic/dates.js';
import { roundTemp } from './logic/temp.js';
import { addLabel as exAddLabel } from './ui/sheets/exercise.js';
import { zoomStep, pinchDir, swipeDir } from './ui/gestures.js';

/* ---------- events ---------- */
/* hold a stepper (− / + with data-hold: temperature, exercise minutes) to keep stepping:
   one step on touch, then repeats after a short pause and speeds up the longer it's held.
   The tap's own click is skipped. */
let held = null, skipUntil = 0;
// the click that follows a touch comes right after it lets go; skip only that one
const stopHold = () => { if (held) { clearTimeout(held.timer); held = null; skipUntil = Date.now() + 500; } };
document.addEventListener('pointerdown', (ev) => {
  const t = ev.target.closest('[data-hold]');
  if (!t || ev.button > 0) return;
  stopHold();
  const f = ACT[t.dataset.act], v = t.dataset.arg;
  held = { n: 0, timer: 0 };
  f(v);
  const tick = () => {
    if (!held) return;
    f(v);
    held.n++;
    held.timer = setTimeout(tick, held.n < 8 ? 120 : held.n < 25 ? 70 : 40);
  };
  held.timer = setTimeout(tick, 400);
});
['pointerup', 'pointercancel'].forEach((e) => document.addEventListener(e, stopHold));
window.addEventListener('blur', stopHold);
document.addEventListener('visibilitychange', stopHold);
// no long-press menu on the steppers (Android)
document.addEventListener('contextmenu', (ev) => { if (ev.target.closest('[data-hold]')) ev.preventDefault(); });

document.addEventListener('click', (ev) => {
  if (ev.target.id === 'sheet') return ACT.close();
  const t = ev.target.closest('[data-act]');
  if (t && t.hasAttribute('data-hold') && (held || Date.now() < skipUntil)) return;
  if (!t || t.disabled) return;
  const f = ACT[t.dataset.act];
  if (f) f(t.dataset.arg, t, ev);
});

// tapping the minutes selects the number, so typing replaces it
document.addEventListener('focusin', (ev) => {
  const t = ev.target;
  if (t.id === 'exMinIn') setTimeout(() => t.setSelectionRange(0, t.value.length), 0);
});

// exercise minutes typed in: keep the sheet as it is (no redraw) so a tap on Save isn't lost
document.addEventListener('input', (ev) => {
  if (ev.target.id !== 'exMinIn') return;
  const n = parseInt(ev.target.value.replace(/\D/g, ''), 10);
  if (n >= 1) { U.ex.minutes = Math.min(300, n); U.exDirty = !!U.ex.activity; }
  const b = $('exAddBtn');
  if (b) b.textContent = exAddLabel();
});

document.addEventListener('change', (ev) => {
  const t = ev.target;
  if (t.id === 'exMinIn') { t.value = U.ex.minutes; return; }
  if (t.id === 'temp') {
    const v = parseFloat(t.value.replace(',', '.'));
    if (isNaN(v) || v < 34 || v > 42) {
      setField('temp', null);
      if (t.value.trim()) toast('Enter a temperature like 36.55');
    } else {
      // charted to the nearest 0.05 °C, as on the TCOYF Celsius chart
      const r = roundTemp(v);
      setField('temp', r);
      if (!E(U.sel).time) setField('time', ctx.S.settings.defaultTime);
      if (Math.round(v * 100) !== Math.round(r * 100)) toast(`${v.toFixed(2)} rounded to ${r.toFixed(2)}\u00a0°C`);
    }
    render();
  } else if (t.id === 'time') setField('time', t.value);
  else if (t.dataset.f && t.matches('input,textarea')) setField(t.dataset.f, t.value.trim());
  else if (t.id === 'defTime') { ctx.S.settings.defaultTime = t.value || '08:00'; save(); }
  else if (t.id === 'imp' && t.files[0]) importFile(t.files[0]);
});

document.addEventListener('keydown', (ev) => {
  if (ev.key === 'Enter' && (ev.target.id === 'temp' || ev.target.id === 'exMinIn')) ev.target.blur();
  // blocks that act as buttons (the Year view's months) open with Enter / Space too
  if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches && ev.target.matches('[role="button"][data-act]')) { ev.preventDefault(); ev.target.click(); return; }
  if (ev.key === 'Escape') {
    if (U.sheet) ACT.close();
    else if (U.rot) { U.rot = false; render(); }
    return;
  }
  // ← / → previous / next day, T today; ignored while typing, in a dialog or a sheet
  const t = ev.target;
  if (ev.metaKey || ev.ctrlKey || ev.altKey || U.sheet || $('ask').classList.contains('open')) return;
  if (t.closest && t.closest('input, textarea, select, [contenteditable]')) return;
  if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') { ev.preventDefault(); ACT.kstep(ev.key === 'ArrowLeft' ? -1 : 1); }
  else if (ev.key === 't' || ev.key === 'T') ACT.ktoday();
});

/* swipe a sheet down to close it (only when its content is scrolled to the top) */
{
  const panel = document.getElementById('panel');
  let y0 = null, dy = 0;
  panel.addEventListener('touchstart', (ev) => {
    y0 = panel.scrollTop <= 0 && ev.touches.length === 1 ? ev.touches[0].clientY : null;
    dy = 0;
  }, { passive: true });
  panel.addEventListener('touchmove', (ev) => {
    if (y0 == null) return;
    dy = ev.touches[0].clientY - y0;
    if (dy < 8) { panel.style.transform = ''; return; } // let taps and upward scrolls through
    ev.preventDefault();
    panel.classList.add('drag');
    panel.style.transform = `translateY(${dy}px)`;
  }, { passive: false });
  const end = () => {
    if (y0 == null) return;
    y0 = null;
    panel.classList.remove('drag');
    panel.style.transform = '';
    if (dy > 90) ACT.close();
  };
  panel.addEventListener('touchend', end);
  panel.addEventListener('touchcancel', () => { dy = 0; end(); });
}

initScrub();
initAxisLock();

/* the rotated chart is sized from the real window, not 100vh (taller than what Safari shows) */
const sizeVars = () => {
  const r = document.documentElement.style;
  r.setProperty('--vw', innerWidth + 'px');
  r.setProperty('--vh', innerHeight + 'px');
};
sizeVars();
addEventListener('resize', sizeVars);
addEventListener('orientationchange', () => { sizeVars(); setTimeout(sizeVars, 300); });
if (window.visualViewport) visualViewport.addEventListener('resize', sizeVars);

// paper chart: shade the label column's edge once day columns scroll under it
document.addEventListener('scroll', (ev) => {
  const el = ev.target;
  if (!el.classList || !(el.classList.contains('pscroll') || el.classList.contains('rb'))) return;
  const wrap = el.classList.contains('rb') ? el.querySelector('.chartwrap') : el.closest('.chartwrap');
  if (wrap) wrap.classList.toggle('scrolled', el.scrollLeft > 0);
}, true);

/* Calendar: pinch between Year / Month / Week / Chart, swipe for next / previous */
{
  const main = document.getElementById('main');
  const dist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  let pinch = null, swipe = null;
  main.addEventListener('touchstart', (ev) => {
    if (U.tab !== 'cal') return;
    if (ev.touches.length === 2) { pinch = { d0: dist(ev.touches), d: dist(ev.touches) }; swipe = null; }
    else if (ev.touches.length === 1 && U.cz !== 'chart' && !ev.target.closest('.pscroll')) {
      const t = ev.touches[0];
      swipe = { x: t.clientX, y: t.clientY, t: Date.now() };
    }
  }, { passive: true });
  main.addEventListener('touchmove', (ev) => {
    if (!pinch || ev.touches.length !== 2) return;
    ev.preventDefault(); // keep the page itself from zooming
    pinch.d = dist(ev.touches);
  }, { passive: false });
  main.addEventListener('touchend', (ev) => {
    if (pinch && ev.touches.length < 2) {
      const dir = pinchDir(pinch.d0, pinch.d);
      pinch = null;
      if (dir) { const z = zoomStep(U.cz, dir); if (z !== U.cz) ACT.calz(z); }
      return;
    }
    if (swipe && ev.changedTouches.length) {
      const t = ev.changedTouches[0], dir = swipeDir(t.clientX - swipe.x, t.clientY - swipe.y, Date.now() - swipe.t);
      swipe = null;
      if (dir) ACT.calnav(String(dir));
    }
  });
  // Safari's own pinch-to-zoom gesture
  document.addEventListener('gesturestart', (ev) => { if (U.tab === 'cal') ev.preventDefault(); });
}

/* desktop: Ctrl/⌘ + scroll (or a trackpad pinch) over the paper chart zooms its day columns */
document.addEventListener('wheel', (ev) => {
  if (!(ev.ctrlKey || ev.metaKey) || !desk() || !ev.target.closest('#main .chartwrap')) return;
  ev.preventDefault();
  const v = ev.deltaY < 0 ? 1 : -1, c = Math.max(14, Math.min(56, U.dcol + v * 2));
  if (c !== U.dcol) { U.dcol = c; render(); }
}, { passive: false });

/* desktop: double-click a calendar day to edit it */
document.addEventListener('dblclick', (ev) => {
  const t = ev.target.closest('[data-dbl]');
  if (t && ACT[t.dataset.dbl]) ACT[t.dataset.dbl](t.dataset.arg);
});

/* print / PDF: one cycle's paper chart on one landscape A4 page */
addEventListener('beforeprint', () => { $('print').innerHTML = printHTML(); });
addEventListener('afterprint', () => { $('print').innerHTML = ''; });

/* switching between the phone and desktop layouts (window resized past 1024px) redraws the screen */
matchMedia('(min-width: 1024px)').addEventListener('change', () => { if (ctx.S) render(); });

/* landscape: open the paper chart full-screen when the phone is turned */
let rz;
addEventListener('resize', () => {
  clearTimeout(rz);
  rz = setTimeout(() => {
    if ((U.tab === 'chart' || U.tab === 'cal') && !U.sheet && ctx.S.cycles.length) {
      if (landscape() && !U.rot) { ACT.rot('1'); U.rotAuto = true; return; }
      else if (!landscape() && U.rot && U.rotAuto) { U.rot = false; U.rotAuto = false; }
    }
    render();
  }, 150);
});

/* a new day may have started while the app sat in the background */
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible' || !ctx.S) return;
  const T = today();
  if (U.lastToday !== T && U.sel === U.lastToday) U.sel = T;
  U.lastToday = T;
  ctx.AC = {};
  render();
});

/* ---------- start ---------- */
(async () => {
  const { state, source } = await loadState();
  ctx.S = state;
  requestPersist();
  render();
  if (source === 'v1') toast('Your chart was moved to the new storage');
})();

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  // remove caches left by the prototype's hand-written service worker
  if ('caches' in window) ['cycle-v1', 'cycle-v2'].forEach((c) => caches.delete(c));
  const sw = navigator.serviceWorker;
  let tapped = false;
  const banner = (reg) => { const b = $('upd'); b.hidden = false; $('updGo').onclick = () => { tapped = true; if (reg.waiting) reg.waiting.postMessage({ type: 'SKIP_WAITING' }); else location.reload(); }; };
  // reload only after she taps; the very first install also changes the controller
  sw.addEventListener('controllerchange', () => { if (tapped) location.reload(); });
  sw.register('./sw.js').then((reg) => {
    if (reg.waiting && sw.controller) banner(reg);
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      if (w) w.addEventListener('statechange', () => { if (w.state === 'installed' && sw.controller) banner(reg); });
    });
    // an app left open on the phone checks for a new version when it comes back to the front
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
  }).catch(() => {});
}
