import { esc, crumbTrail } from '../html.js';

/** A habitats island's habitats as list items. */
export const habitatLinks = (s, base) => s.island.habitats
  .map((h) => `<li><a class="thing-link" href="${esc(base)}${esc(s.id)}/${esc(h.id)}/"><span aria-hidden="true">${esc(h.emoji)}</span> ${esc(h.name)}</a></li>`)
  .join('');

export function sectionView(route, content, base) {
  const s = content.sections[route.section];
  // A habitats island lists its habitats; other islands list their things.
  const things = s.island?.kind === 'habitats'
    ? habitatLinks(s, base)
    : s.things
      .map((slug) => content.things[slug])
      .map(
        (t) =>
          `<li><a class="thing-link" href="${esc(base)}things/${esc(t.slug)}/"><span aria-hidden="true">${esc(t.emoji)}</span> ${esc(t.name)}</a></li>`,
      )
      .join('');
  return {
    title: `${s.name} · Curiola`,
    description: s.intro,
    crumbs: crumbTrail([{ icon: '🌍', label: 'Earth', href: base }, { icon: s.emoji, label: s.name }]),
    body: `<span class="kicker">${esc(s.emoji)} ${esc(s.name)}</span>
<h1>${esc(s.name)}</h1>
<p class="lead">${esc(s.intro)}</p>
<ul class="things">${things}</ul>`,
  };
}
