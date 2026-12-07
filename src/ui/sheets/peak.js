import { opt } from './shell.js';

export const title = 'Peak & fertile';

export function body(e) {
  return `<div class="sec opts">
    ${opt('toggle', 'peak', e.peak, 'Peak day', 'Last day of eggwhite fluid or lubricative sensation. One per cycle.')}
    ${opt('toggle', 'fertile', e.fertile, 'Fertile day', 'You consider this day fertile. Shown pink on the chart.')}
    ${opt('toggle', 'ovulatoryPain', e.ovulatoryPain, 'Ovulatory pain', 'Twinge or ache around ovulation')}</div>
  <div class="note">The app counts 1-2-3 after the peak day and helps find the temperature shift. Your own reading of the chart always comes first.</div>`;
}
