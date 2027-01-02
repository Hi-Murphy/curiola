import { esc } from '../pages/html.js';

/** The 📖 Field guide (spec Animals §4.7): a pill with the count, and a panel with every habitat's animals (met ones link to their pages). */
export function createFieldGuide(container, doc = document, { base = '/' } = {}) {
  const box = document.createElement('div');
  box.className = 'field-guide';
  box.hidden = true;
  box.innerHTML = `<button type="button" class="pill guide-btn" aria-expanded="false" aria-controls="field-guide-panel"><span aria-hidden="true">📖</span> <span class="guide-count"></span></button>
<section id="field-guide-panel" class="guide-panel" aria-label="Field guide" hidden></section>`;
  const button = box.querySelector('.guide-btn');
  const count = box.querySelector('.guide-count');
  const panel = box.querySelector('.guide-panel');
  const open = (on) => {
    panel.hidden = !on;
    button.setAttribute('aria-expanded', String(on));
    doc.body.classList.toggle('guide-open', on);   // narrow screens hide the 3D tags under the open panel (base.css)
  };
  button.addEventListener('click', () => open(panel.hidden));
  doc.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !panel.hidden) {
      open(false);
      button.focus();
    }
  });
  doc.addEventListener('click', (e) => {
    if (!panel.hidden && !panel.contains(e.target) && !button.contains(e.target)) open(false);
  });
  panel.addEventListener('click', (e) => {
    if (e.target.closest('a')) open(false);          // off to an animal: out of the way of the zoom to it
  });
  container.append(box);

  const tile = (a) => (a.met
    ? `<li class="met"><a href="${esc(base)}things/${esc(a.slug)}/"><span aria-hidden="true">${esc(a.emoji)}</span> ${esc(a.name)}${a.sticker ? ' <span aria-hidden="true">🌟</span><span class="sr-only">sticker</span>' : ''}</a></li>`
    : `<li class="unknown"><span class="guide-q" aria-hidden="true">?</span> ${esc(a.clue)}</li>`);

  return {
    element: box,
    show(on) {
      box.hidden = !on;
      if (!on) open(false);
    },
    /** guide: { rows, met, total } from fieldGuide() in app/animals.js */
    set(guide) {
      count.textContent = `Field guide ${guide.met}/${guide.total}`;
      panel.innerHTML = `<h2><span aria-hidden="true">📖</span> Field guide</h2><p>${guide.met} of ${guide.total} animals met</p>${guide.rows
        .map((r) => `<h3><span aria-hidden="true">${esc(r.emoji)}</span> ${esc(r.name)}</h3><ul class="guide-animals">${r.animals.map(tile).join('')}</ul>`)
        .join('')}`;
    },
  };
}
