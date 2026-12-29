// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createThingPage } from '../../src/app/thing-page.js';
import { createProgress } from '../../src/state/progress.js';

const FACTS = `<article class="facts" data-toy-label="Erupt!" data-toy-icon="🌋" data-toy-meter="Pressure" data-cheer="Whoa! Hot lava! 🔥" data-done="You made it erupt.">
<h1>Volcano</h1><p class="lead">Lead</p>
<details class="inside"><summary>🔍 Look inside</summary><ol class="steps">
<li><span class="step-n">1</span><span><b>Magma</b> Hot.</span></li>
<li><span class="step-n">2</span><span><b>The pipe</b> Up.</span></li>
<li><span class="step-n">3</span><span><b>Lava!</b> Out.</span></li></ol>
<div class="quiz" data-answer="0" data-hint="M."><div class="quiz-options"><button type="button" class="quiz-option" data-option="0">Magma</button><button type="button" class="quiz-option" data-option="1">Lava</button></div><p class="quiz-note"></p></div>
</details>
<p class="sticker" data-sticker hidden><span class="sticker-icon">🌋</span> <span class="sticker-text">Play with the Volcano to earn its sticker.</span></p></article>`;

const VOLCANO = { level: 'thing', section: 'nature', slug: 'volcano' };
let progress, page;
beforeEach(() => {
  document.body.innerHTML = `<main id="panel">${FACTS}</main>`;
  progress = createProgress({ storage: null });
  page = createThingPage({ progress });
});
const panel = () => document.getElementById('panel');

describe('createThingPage (facts)', () => {
  it('wires the quiz to the quiz feather and shows the sticker line', () => {
    page.enter(VOLCANO, null);
    expect(panel().querySelector('[data-sticker]').hidden).toBe(false);
    panel().querySelector('[data-option="0"]').click();
    expect(progress.hasFeather('quiz:volcano')).toBe(true);
  });

  it('shows an earned sticker and a solved quiz on a return visit', () => {
    progress.addSticker('volcano');
    progress.addFeather('quiz:volcano');
    page.enter(VOLCANO, null);
    expect(panel().querySelector('[data-sticker]').classList.contains('earned')).toBe(true);
    expect(panel().querySelector('.quiz').classList.contains('solved')).toBe(true);
  });

  it('wires the quiz once when enter() runs twice', () => {
    const add = vi.spyOn(progress, 'addFeather');
    page.enter(VOLCANO, null);
    page.enter(VOLCANO, null);
    panel().querySelector('[data-option="0"]').click();
    expect(add).toHaveBeenCalledTimes(1);
  });

  it('stops wiring the old page when it leaves', () => {
    page.enter(VOLCANO, null);
    page.leave();
    panel().querySelector('[data-option="0"]').click();
    expect(progress.hasFeather('quiz:volcano')).toBe(false);
  });
});
