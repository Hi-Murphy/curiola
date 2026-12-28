import { esc, crumbTrail } from '../html.js';

export function sectionView(route, content, base) {
  const s = content.sections[route.section];
  const things = s.things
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
