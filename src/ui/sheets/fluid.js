import { esc } from '../util.js';
import { LBL } from '../../data/schema.js';
import { pills, opt, swRow } from './shell.js';

export const title = 'Cervical fluid';

export function body(e) {
  const f = (v, t, s) => opt('pick', v, e.fluid === v, t, s, 'fluid');
  return `<div class="sec"><div class="opts">
    ${f('dry', 'Dry / none', 'Nothing seen, dry feeling')}
    ${f('sticky', 'Sticky', 'Pasty, crumbly or gummy; breaks easily')}
    ${f('creamy', 'Creamy', 'Lotion-like, milky, wet feeling')}
    ${f('eggwhite', 'Eggwhite', 'Clear, stretchy 1″+, slippery')}</div></div>
  ${e.fluid === 'creamy' || e.fluid === 'eggwhite' ? `<div class="sec"><div class="lab">How far does it stretch? <em>optional</em></div>${pills('fluidStretch', [[0, 'Under 1″'], [1, '1″ · 2.5 cm'], [2, '2″ · 5 cm'], [3, '3″+ · 7.5 cm+']], e, { num: true })}</div>
  <div class="sec"><div class="lab">How does it look? <em>optional</em></div>${pills('fluidLook', [['clear', 'Clear'], ['cloudy', 'Cloudy'], ['streaked', 'Streaked']], e)}</div>` : ''}
  <div class="sec"><div class="lab">Vaginal sensation</div>${pills('sensation', Object.entries(LBL.sensation), e)}</div>
  <div class="sec"><div class="lab">Comment <em>optional</em></div><input class="txt" data-f="fluidComment" value="${esc(e.fluidComment || '')}" placeholder="e.g. started late morning"></div>
  <div class="sec"><div class="swl">${swRow('toggle', 'peak', e.peak, 'Mark as peak day', 'Last day of eggwhite fluid or lubricative sensation')}</div></div>`;
}
