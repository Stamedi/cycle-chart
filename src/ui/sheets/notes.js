import { esc } from '../util.js';
import { ctx } from '../ctx.js';

export const title = 'Notes';

const WARN = ['poor-sleep', 'alcohol', 'illness', 'travel'];

export function body(e) {
  const tg = e.noteTags || [];
  const warn = WARN.some((t) => tg.includes(t));
  return `<div class="sec"><div class="lab">Tags</div><div class="pills">${ctx.S.settings.noteTags.map((t) => `<button class="pill sm ${tg.includes(t.id) ? 'on' : ''}" data-act="tag" data-arg="${esc(t.id)}">${esc(t.label)}</button>`).join('')}</div></div>
  <div class="sec"><div class="lab">Note</div><textarea class="txt" rows="4" data-f="notes" placeholder="Anything worth remembering">${esc(e.notes || '')}</textarea></div>
  <div class="sec"><div class="lab">Herbs, vitamins, supplements</div><input class="txt" data-f="supplements" value="${esc(e.supplements || '')}"></div>
  ${warn && !e.tempDisturbed && e.temp != null ? `<div class="note">Poor sleep, alcohol, illness or travel can raise the next waking temp. Consider marking it as disturbed. <button class="btn sm" style="margin-top:8px" data-act="toggle" data-arg="tempDisturbed">Mark temp as disturbed</button></div>` : ''}`;
}
