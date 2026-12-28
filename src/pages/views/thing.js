import { esc, crumbTrail } from '../html.js';

export function thingView(route, content, base) {
  const t = content.things[route.slug];
  const s = content.sections[t.section];
  const sectionHref = `${base}${s.id}/`;

  const cards = t.cards
    .map(
      (c) =>
        `<li class="card"><span class="card-icon" aria-hidden="true">${esc(c.icon)}</span><b>${esc(c.title)}</b><span>${esc(c.text)}</span></li>`,
    )
    .join('');
  const steps = t.inside.map((step) => `<li><b>${esc(step.title)}</b> ${esc(step.text)}</li>`).join('');
  const options = t.quiz.options.map((o) => `<li>${esc(o)}</li>`).join('');
  const next = t.next
    .map((slug) => content.things[slug])
    .map(
      (n) =>
        `<li><a href="${esc(base)}things/${esc(n.slug)}/"><span aria-hidden="true">${esc(n.emoji)}</span> ${esc(n.name)}</a></li>`,
    )
    .join('');
  const sources = t.sources.map((src) => `<li><a href="${esc(src.url)}" rel="noopener">${esc(src.name)}</a></li>`).join('');

  return {
    title: `${t.name} · ${s.name} · Curiola`,
    description: t.description,
    crumbs: crumbTrail([
      { icon: '🌍', label: 'Earth', href: base },
      { icon: s.emoji, label: s.name, href: sectionHref },
      { label: t.name },
    ]),
    actions: `<a class="pill back" href="${esc(sectionHref)}">↩ Back to ${esc(s.name)}</a>`,
    body: `<figure class="fallback"><span class="fallback-art" role="img" aria-label="${esc(t.name)}">${esc(t.emoji)}</span></figure>
<article class="facts">
<span class="kicker">${esc(s.emoji)} ${esc(s.name)}</span>
<h1>${esc(t.name)}</h1>
<p class="say">say it: <b>${esc(t.sayIt)}</b> <button type="button" class="say-btn" data-say="${esc(t.name)}" aria-label="Hear how to say ${esc(t.name)}" hidden>🔊</button></p>
<p class="lead">${esc(t.lead)}</p>
<aside class="dyk"><b>Did you know?</b> ${esc(t.didYouKnow)}</aside>
<ul class="cards">${cards}</ul>
<details class="inside">
<summary>🔍 Look inside</summary>
<ol class="steps">${steps}</ol>
<div class="quiz">
<p class="quiz-q"><span aria-hidden="true">🦉</span> ${esc(t.quiz.question)}</p>
<ul class="quiz-options">${options}</ul>
<details><summary>Show the answer</summary><p>${esc(t.quiz.options[t.quiz.answer])}</p></details>
</div>
</details>
${next ? `<nav class="next" aria-label="Next to explore"><b>Next to explore:</b><ul>${next}</ul></nav>` : ''}
<aside class="grown"><b>For grown-ups:</b> ${esc(t.grownUps)}</aside>
<footer class="sources"><b>Sources</b><ul>${sources}</ul></footer>
</article>`,
  };
}
