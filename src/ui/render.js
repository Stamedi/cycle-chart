import { today, diff } from '../logic/dates.js';
import { ctx, U, A, cycleIndexFor } from './ctx.js';
import { $ } from './util.js';
import { svgI, IC } from './icons.js';
import { vToday } from './screens/today.js';
import { vChart, rotHTML } from './screens/chart.js';
import { vCal } from './screens/calendar.js';
import { vSet } from './screens/settings.js';
import { sheetHTML } from './sheets/shell.js';

const TABS = [['today', 'Today'], ['chart', 'Chart'], ['cal', 'Calendar'], ['set', 'Settings']];
const VIEWS = { today: vToday, chart: vChart, cal: vCal, set: vSet };

export function render() {
  const old = document.querySelector('#main .pscroll'), sl = old ? old.scrollLeft : null;
  $('main').innerHTML = VIEWS[U.tab]();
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
