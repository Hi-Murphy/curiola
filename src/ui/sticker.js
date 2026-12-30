// The sticker line on a thing page (spec §8): how to earn it, or that it is earned.
import { esc } from '../pages/html.js';

/** Show the sticker line in `root`. `fresh` celebrates a sticker earned just now. */
export function showSticker(root, { earned, fresh = false }) {
  const box = root.querySelector('[data-sticker]');
  if (!box) return;
  const text = box.querySelector('.sticker-text');
  box.dataset.todo ??= text.textContent;              // the page's own "how to earn it" line
  const done = root.querySelector('.facts')?.dataset.done ?? '';
  box.hidden = false;
  box.classList.toggle('earned', earned);
  box.classList.toggle('new', earned && fresh);
  text.innerHTML = earned ? `<b>${fresh ? 'New sticker!' : 'Sticker earned!'}</b> ${esc(done)}` : esc(box.dataset.todo);
}
