import { ctx } from '../ctx.js';
import { pills, swRow } from './shell.js';

export const title = 'Period';

export function body(e, d) {
  return `<div class="sec"><div class="lab">Flow</div>${pills('period', [['none', 'None'], ['spotting', 'Spotting'], ['light', 'Light'], ['medium', 'Medium'], ['heavy', 'Heavy']], e)}</div>
  <div class="sec"><div class="swl">${swRow('newcycle', '', ctx.S.cycles.includes(d), 'Day 1 of a new cycle', 'First day of real flow. This starts a new chart.')}</div></div>
  <div class="note">Spotting before the period doesn't count as day 1. Mark day 1 on the first day of red flow.</div>`;
}
