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
  const steps = t.inside
    .map((step, i) => `<li><span class="step-n" aria-hidden="true">${i + 1}</span><span><b>${esc(step.title)}</b> ${esc(step.text)}</span></li>`)
    .join('');
  const options = t.quiz.options
    .map((o, i) => `<button type="button" class="quiz-option" data-option="${i}">${esc(o)}</button>`)
    .join('');
  const toyData = [
    ['toy-label', t.toy.label],
    ['toy-icon', t.toy.icon],
    ['toy-second-label', t.toy.second?.label],
    ['toy-second-icon', t.toy.second?.icon],
    ['toy-slider-label', t.toy.slider?.label],
    ['toy-slider-from', t.toy.slider?.from],
    ['toy-slider-to', t.toy.slider?.to],
    ['toy-meter', t.toy.meter],
    ['toy-hint', t.toy.hint],
    ['toy-stages', t.toy.stages && JSON.stringify(t.toy.stages)],
    ['cheer', t.toy.cheer],
    ['done', t.toy.done],
  ].filter(([, value]) => value).map(([key, value]) => ` data-${key}="${esc(value)}"`).join('');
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
    // lazy: while WebGL works the figure is hidden, so the picture is never fetched
    body: `<figure class="fallback"><img class="fallback-pic" src="${esc(base)}fallback/${esc(t.slug)}.webp" width="800" height="800" loading="lazy" alt="${esc(t.name)} on its little island, with Ola the owl"></figure>
<article class="facts"${toyData}>
<span class="kicker">${esc(s.emoji)} ${esc(s.name)}</span>
<h1>${esc(t.name)}</h1>
<p class="say">say it: <b>${esc(t.sayIt)}</b> <button type="button" class="say-btn" data-say="${esc(t.name)}" aria-label="Hear how to say ${esc(t.name)}" hidden>🔊</button></p>
<p class="lead">${esc(t.lead)}</p>
<aside class="dyk"><b>Did you know?</b> ${esc(t.didYouKnow)}</aside>
<ul class="cards">${cards}</ul>
<details class="inside">
<summary>🔍 Look inside</summary>
<p class="inside-intro">What’s inside? Follow the numbers!</p>
<ol class="steps">${steps}</ol>
<div class="quiz" data-answer="${t.quiz.answer}" data-hint="${esc(t.quiz.hint)}">
<p class="quiz-q"><span aria-hidden="true">🦉</span> Quick quiz: ${esc(t.quiz.question)}</p>
<div class="quiz-options">${options}</div>
<p class="quiz-note" aria-live="polite"></p>
<details class="quiz-answer"><summary>Show the answer</summary><p>${esc(t.quiz.options[t.quiz.answer])}</p></details>
</div>
</details>
<p class="sticker" data-sticker hidden><span class="sticker-icon" aria-hidden="true">${esc(t.emoji)}</span> <span class="sticker-text">Play with the ${esc(t.name)} to earn its sticker.</span></p>
${next ? `<nav class="next" aria-label="Next to explore"><b>Next to explore:</b><ul>${next}</ul></nav>` : ''}
<aside class="grown"><b>For grown-ups:</b> ${esc(t.grownUps)}</aside>
<footer class="sources"><b>Sources</b><ul>${sources}</ul></footer>
</article>`,
  };
}
