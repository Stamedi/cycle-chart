import { today, diff } from '../logic/dates.js';
import { ctx, U, A, cycleIndexFor } from './ctx.js';
import { $, desk } from './util.js';
import { phase } from '../logic/cycle.js';
import { svgI, IC } from './icons.js';
import { vToday } from './screens/today.js';
import { vChart, rotHTML } from './screens/chart.js';
import { vCal } from './screens/calendar.js';
import { vSet } from './screens/settings.js';
import { sheetHTML } from './sheets/shell.js';
import { paintAll } from './scrub.js';
import { DEMO } from '../data/demo.js';

// sample-data mode: always say so, with a way back to the real chart
const DEMO_BAR = `<div class="demobar" role="status"><span><b>Sample data</b> · made-up cycles; your own chart is not touched</span>
  <span class="row" style="gap:6px;flex:none"><button class="pill sm" data-act="demoReset">Reset</button><button class="pill sm dark on" data-act="demoExit">Exit</button></span></div>`;
if (DEMO) document.title = 'Cycle Chart · sample data';

const TABS = [['today', 'Today'], ['chart', 'Chart'], ['cal', 'Calendar'], ['set', 'Settings']];
const VIEWS = { today: vToday, chart: vChart, cal: vCal, set: vSet };

export function render() {
  const old = document.querySelector('#main .pscroll'), sl = old ? old.scrollLeft : null;
  $('main').innerHTML = (DEMO ? DEMO_BAR : '') + VIEWS[U.tab]();
  paintAll(); // the Curve view's selected day
  $('side').innerHTML = desk() ? sideHTML() : '';
  $('tabs').innerHTML = TABS.map(([v, l]) => `<button class="${U.tab === v ? 'on' : ''}" data-act="tab" data-arg="${v}" ${U.tab === v ? 'aria-current="page"' : ''}>${svgI(IC[v], 'currentColor', 24)}${l}</button>`).join('');

  if (U.sheet && ctx.S.cycles.length) {
    const p = $('panel'), st = p.scrollTop;
    p.innerHTML = sheetHTML();
    p.scrollTop = st;
    $('sheet').classList.add('open');
  } else $('sheet').classList.remove('open');

  if (U.rot && (U.tab === 'chart' || U.tab === 'cal') && ctx.S.cycles.length && U.ci != null) {
    const rb = document.querySelector('#rot .rb'), rs = rb ? [rb.scrollLeft, rb.scrollTop] : null;
    $('rotInner').innerHTML = rotHTML();
    $('rot').classList.add('open');
    let nb = document.querySelector('#rot .rb');
    // fitted view: measure the real space (notch margins included) and redraw once if it overflows
    if (!U.rotCol && nb.scrollWidth > nb.clientWidth + 1) {
      const lw = nb.querySelector('.labels').offsetWidth;
      U.rotCol = Math.max(10, Math.floor((nb.clientWidth - lw - 1) / A(U.ci).days.length));
      $('rotInner').innerHTML = rotHTML();
      U.rotCol = null;
      nb = document.querySelector('#rot .rb');
    }
    if (rs) { nb.scrollLeft = rs[0]; nb.scrollTop = rs[1]; }
  } else { $('rot').classList.remove('open'); U.rot = false; }

  const sc = document.querySelector('#main .pscroll');
  if (sc) {
    const key = U.ci + '-' + U.pcol;
    if (sl != null && U.pkey === key) sc.scrollLeft = sl;
    else {
      // a running cycle opens with today near the right edge, a finished one at CD 1
      const a = A(U.ci), shown = Math.floor(sc.clientWidth / U.pcol);
      const k = a.next ? 0 : Math.max(0, diff(a.start, today()) - shown + 3);
      sc.scrollLeft = k * U.pcol;
    }
    U.pkey = key;
  }
}

export function go(tab) {
  U.tab = tab;
  U.sheet = null;
  if (tab === 'chart') { const k = cycleIndexFor(U.sel); U.ci = k >= 0 ? k : ctx.S.cycles.length - 1; }
  render();
  scrollTo(0, 0);
}

/** Desktop sidebar: logo, the four screens, Log today, and where she is in the cycle. */
function sideHTML() {
  const T0 = today(), k = ctx.S.cycles.length ? cycleIndexFor(T0) : -1;
  let info = '';
  if (k >= 0) {
    const a = A(k), dk = diff(a.start, T0);
    info = `<span class="hint">Cycle ${k + 1} · day ${dk + 1}</span><b>${phase(a, dk)[0]}</b>`;
  }
  return `<div class="brand"><span class="logo">${svgI(IC.logo, '#fff', 20)}</span><span class="disp">Cycle Chart</span></div>
    <nav aria-label="Main">${TABS.map(([v, l]) => `<button class="${U.tab === v ? 'on' : ''}" data-act="tab" data-arg="${v}" ${U.tab === v ? 'aria-current="page"' : ''}>${svgI(IC[v], U.tab === v ? '#C2185B' : '#6B5870', 20)}${l}</button>`).join('')}</nav>
    ${ctx.S.cycles.length ? `<button class="btn pri block" data-act="logtoday">${svgI(IC.plus, '#fff', 18)}Log today</button>` : ''}
    <div class="sidecard">${info}<button class="linkbtn" data-act="exp">Export backup</button></div>`;
}
