// The header search (spec §10): type a name or a word ("lava", "whale"), pick a result, and Ola travels there.
// Without JavaScript the 🔍 pill is a link to /list/; createSearch swaps in a button that opens this panel.
import { esc } from '../pages/html.js';
import { findMatches } from '../app/search.js';

const MAX_RESULTS = 8;

function resultHtml(item, index) {
  const label = `<span aria-hidden="true">${esc(item.emoji)}</span> ${esc(item.name)} <small>${esc(item.note)}</small>`;
  return item.href
    ? `<li><a class="search-result" href="${esc(item.href)}" data-index="${index}">${label}</a></li>`
    : `<li><button type="button" class="search-result" data-index="${index}">${label}</button></li>`;
}

/**
 * @param link the 🔍 link to /list/ (hidden once this runs)
 * @param button the 🔍 button that opens the panel
 * @param panel the empty #search section
 * @param items from searchItems()
 * @param onPick called with the chosen item, after the panel has closed
 */
export function createSearch({ link, button, panel, items, onPick, doc = document }) {
  if (!button || !panel) return null;
  panel.innerHTML = `<form class="search-form" role="search">
<label class="sr-only" for="search-input">Search Curiola</label>
<input id="search-input" class="search-input" type="search" autocomplete="off" spellcheck="false" placeholder="Volcano, whale, lava…" aria-describedby="search-count">
</form>
<p id="search-count" class="sr-only" aria-live="polite"></p>
<ul class="search-results"></ul>`;
  const input = panel.querySelector('.search-input');
  const count = panel.querySelector('#search-count');
  const list = panel.querySelector('.search-results');
  let shown = [];

  function render() {
    const query = input.value.trim();
    shown = findMatches(items, query).slice(0, MAX_RESULTS);
    list.innerHTML = shown.length
      ? shown.map(resultHtml).join('')
      : '<li class="search-empty">No match. Try “volcano” or “rain”.</li>';
    count.textContent = query ? `${shown.length} found` : '';
  }

  function open(on) {
    panel.hidden = !on;
    button.setAttribute('aria-expanded', String(on));
    if (!on) return;
    render();
    input.focus();
  }

  function pick(item) {
    if (!item) return;
    open(false);
    input.value = '';
    onPick(item);
  }

  if (link) link.hidden = true;
  button.hidden = false;
  button.addEventListener('click', () => open(panel.hidden));
  input.addEventListener('input', render);
  panel.querySelector('.search-form').addEventListener('submit', (e) => {
    e.preventDefault();
    pick(shown[0]);
  });
  list.addEventListener('click', (e) => {
    const result = e.target.closest('.search-result');
    if (!result || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;   // a new tab follows the link
    e.preventDefault();                                                          // the app plans the trip
    pick(shown[Number(result.dataset.index)]);
  });
  panel.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const stops = [input, ...list.querySelectorAll('.search-result')];
    const at = stops.indexOf(doc.activeElement);
    stops[Math.max(0, Math.min(stops.length - 1, at + (e.key === 'ArrowDown' ? 1 : -1)))].focus();
    e.preventDefault();
  });
  doc.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !panel.hidden) {
      open(false);
      button.focus();
    }
  });
  doc.addEventListener('click', (e) => {
    if (!panel.hidden && !panel.contains(e.target) && !button.contains(e.target)) open(false);
  });
  return { open, element: panel };
}
