import { LBL } from '../../data/schema.js';
import { pills } from './shell.js';

export const title = 'Cervix';

export function body(e) {
  return `<div class="sec"><div class="lab">Firmness</div>${pills('cervix.firmness', Object.entries(LBL.firmness), e)}</div>
  <div class="sec"><div class="lab">Height <em>optional</em></div>${pills('cervix.height', Object.entries(LBL.height), e)}</div>
  <div class="sec"><div class="lab">Opening <em>optional</em></div>${pills('cervix.opening', Object.entries(LBL.opening), e)}</div>
  <div class="note">Check at the same time each day. Around ovulation the cervix tends to be soft, high and open.</div>`;
}
