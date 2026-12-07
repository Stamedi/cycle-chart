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

/* ---------- events ---------- */
document.addEventListener('click', (ev) => {
  if (ev.target.id === 'sheet') return ACT.close();
  const t = ev.target.closest('[data-act]');
  if (!t || t.disabled) return;
  const f = ACT[t.dataset.act];
  if (f) f(t.dataset.arg, t, ev);
});

document.addEventListener('change', (ev) => {
  const t = ev.target;
  if (t.id === 'temp') {
    const v = parseFloat(t.value.replace(',', '.'));
    if (isNaN(v) || v < 34 || v > 42) {
      setField('temp', null);
      if (t.value.trim()) toast('Enter a temperature like 36.55');
    } else {
      setField('temp', Math.round(v * 100) / 100);
      if (!E(U.sel).time) setField('time', ctx.S.settings.defaultTime);
    }
    render();
  } else if (t.id === 'time') setField('time', t.value);
  else if (t.dataset.f && t.matches('input,textarea')) setField(t.dataset.f, t.value.trim());
  else if (t.id === 'defTime') { ctx.S.settings.defaultTime = t.value || '08:00'; save(); }
  else if (t.id === 'imp' && t.files[0]) importFile(t.files[0]);
});

document.addEventListener('keydown', (ev) => {
  if (ev.key === 'Enter' && ev.target.id === 'temp') ev.target.blur();
  if (ev.key === 'Escape') {
    if (U.sheet) ACT.close();
    else if (U.rot) { U.rot = false; render(); }
  }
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

/* landscape: open the paper chart full-screen when the phone is turned */
const landscape = () => innerWidth > innerHeight && innerHeight < 520;
let rz;
addEventListener('resize', () => {
  clearTimeout(rz);
  rz = setTimeout(() => {
    if (U.tab === 'chart' && !U.sheet && ctx.S.cycles.length) {
      if (landscape() && !U.rot) { U.rot = true; U.rotAuto = true; }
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
  navigator.serviceWorker.register('./sw.js').catch(() => {});
  // remove caches left by the prototype's hand-written service worker
  if ('caches' in window) ['cycle-v1', 'cycle-v2'].forEach((c) => caches.delete(c));
}
