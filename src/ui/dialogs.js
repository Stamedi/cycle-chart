import { $ } from './util.js';

/** In-app confirmation. Resolves true for OK, false for Cancel. */
export function ask(message, okLabel = 'OK') {
  return new Promise((res) => {
    $('askMsg').textContent = message;
    $('askYes').textContent = okLabel;
    $('ask').classList.add('open');
    const done = (v) => { $('ask').classList.remove('open'); res(v); };
    $('askYes').onclick = () => done(true);
    $('askNo').onclick = () => done(false);
  });
}

export function toast(message) {
  const t = $('toast');
  t.textContent = message;
  t.classList.add('show');
  clearTimeout(toast.h);
  toast.h = setTimeout(() => t.classList.remove('show'), 2200);
}
