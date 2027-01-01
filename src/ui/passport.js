import { esc } from '../pages/html.js';

/** Stamps for every place, in order. */
export function passportSummary(sections, stamps) {
  const items = sections.map((s) => ({ id: s.id, name: s.name, emoji: s.emoji, done: stamps.includes(s.id) }));
  return { items, visited: items.filter((i) => i.done).length, total: items.length };
}

/** The header pill and its card. Needs JavaScript (progress lives in localStorage), so the pill starts hidden. */
export function createPassport({ button, panel, sections, progress, animals = {}, doc = document }) {
  if (!button || !panel) return null;

  function render() {
    const { items, visited, total } = passportSummary(sections, progress.get().stamps);
    const stamps = items
      .map((i) => `<li class="stamp${i.done ? ' done' : ''}" title="${esc(i.name)}"><span aria-hidden="true">${esc(i.emoji)}</span><span class="sr-only">${esc(i.name)}: ${i.done ? 'visited' : 'not yet'}</span></li>`)
      .join('');
    const { feathers, stickers } = progress.get();
    const met = progress.get().met.filter((slug) => animals[slug]);   // only animals that exist, like the Field guide
    panel.innerHTML = `<h2><span aria-hidden="true">🛂</span> Explorer passport</h2><ul class="stamps">${stamps}</ul><p>${visited} of ${total} places visited</p><p class="feathers"><span aria-hidden="true">🪶</span> ${feathers.length} golden feather${feathers.length === 1 ? '' : 's'}</p><p class="stickers"><span aria-hidden="true">🌟</span> ${stickers.length} sticker${stickers.length === 1 ? '' : 's'}</p><p class="met"><span aria-hidden="true">📖</span> ${met.length} animal${met.length === 1 ? '' : 's'} met</p>`;
  }

  function open(on) {
    panel.hidden = !on;
    button.setAttribute('aria-expanded', String(on));
  }

  button.hidden = false;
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
  progress.subscribe(render);
  render();
  return { open, render };
}
