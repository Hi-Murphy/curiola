// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { wireQuiz, quizFeather, QUIZ_RIGHT, QUIZ_RIGHT_AGAIN } from '../../src/ui/quiz.js';
import { showSticker } from '../../src/ui/sticker.js';

const QUIZ = `<article class="facts" data-done="You made it erupt."><h1>Volcano</h1>
<div class="quiz" data-answer="0" data-hint="It starts with the letter M.">
<div class="quiz-options"><button type="button" class="quiz-option" data-option="0">Magma</button><button type="button" class="quiz-option" data-option="1">Lava</button><button type="button" class="quiz-option" data-option="2">Sand</button></div>
<p class="quiz-note" aria-live="polite"></p></div>
<p class="sticker" data-sticker hidden><span class="sticker-icon">🌋</span> <span class="sticker-text">Play with the Volcano to earn its sticker.</span></p></article>`;

let root;
beforeEach(() => {
  document.body.innerHTML = `<main id="panel">${QUIZ}</main>`;
  root = document.getElementById('panel');
});
const option = (i) => root.querySelector(`[data-option="${i}"]`);
const note = () => root.querySelector('.quiz-note').textContent;

describe('wireQuiz', () => {
  it('names the quiz feather after the thing', () => {
    expect(quizFeather('volcano')).toBe('quiz:volcano');
  });

  it('gives a gentle hint for a wrong answer, then a feather for the right one', () => {
    const onRight = vi.fn(() => true);
    wireQuiz(root, { onRight });
    option(1).click();
    expect(note()).toBe('Not quite, Lava isn’t it. It starts with the letter M.');
    expect(option(1).classList.contains('tried')).toBe(true);
    expect(onRight).not.toHaveBeenCalled();
    option(0).click();
    expect(onRight).toHaveBeenCalledTimes(1);
    expect(note()).toBe(QUIZ_RIGHT);
    expect(option(0).classList.contains('right')).toBe(true);
    expect(root.querySelector('.quiz').classList.contains('solved')).toBe(true);
    option(2).click();                                   // solved: further taps change nothing
    expect(note()).toBe(QUIZ_RIGHT);
    expect(onRight).toHaveBeenCalledTimes(1);
  });

  it('changes the note on a repeated wrong answer so the live region speaks again', () => {
    wireQuiz(root, {});
    option(1).click();
    const first = note();
    option(2).click();
    expect(note()).toBe('Not quite, Sand isn’t it. It starts with the letter M.');
    expect(note()).not.toBe(first);
  });

  it('marks the quiz ready once it is wired', () => {
    const quiz = root.querySelector('.quiz');
    expect(quiz.classList.contains('ready')).toBe(false);
    wireQuiz(root, {});
    expect(quiz.classList.contains('ready')).toBe(true);
  });

  it('tells screen readers which answer is right once solved', () => {
    wireQuiz(root, {});
    option(0).click();
    for (const i of [0, 1, 2]) expect(option(i).getAttribute('aria-disabled')).toBe('true');
    expect(option(0).querySelector('.sr-only').textContent).toBe(' (right answer)');
    expect(option(1).querySelector('.sr-only')).toBeNull();
  });

  it('says so without a new feather when the feather was already earned', () => {
    wireQuiz(root, { onRight: () => false });
    option(0).click();
    expect(note()).toBe(QUIZ_RIGHT_AGAIN);
  });

  it('starts solved when the feather is already earned', () => {
    wireQuiz(root, { solved: true });
    expect(option(0).classList.contains('right')).toBe(true);
    expect(note()).toBe(QUIZ_RIGHT_AGAIN);
  });

  it('stops listening after destroy', () => {
    const onRight = vi.fn(() => true);
    wireQuiz(root, { onRight }).destroy();
    option(0).click();
    expect(onRight).not.toHaveBeenCalled();
  });

  it('does nothing on a page without a quiz', () => {
    document.body.innerHTML = '<main id="panel"></main>';
    expect(() => wireQuiz(document.getElementById('panel'), {}).destroy()).not.toThrow();
  });
});

describe('showSticker', () => {
  const sticker = () => root.querySelector('[data-sticker]');

  it('shows the done text as text, not markup', () => {
    root.querySelector('.facts').dataset.done = '<img src=x>';
    showSticker(root, { earned: true });
    expect(sticker().querySelector('img')).toBeNull();
    expect(sticker().textContent).toContain('<img src=x>');
  });

  it('shows how to earn the sticker', () => {
    showSticker(root, { earned: false });
    expect(sticker().hidden).toBe(false);
    expect(sticker().classList.contains('earned')).toBe(false);
    expect(sticker().textContent).toContain('Play with the Volcano to earn its sticker.');
  });

  it('celebrates a new sticker, then remembers it as earned', () => {
    showSticker(root, { earned: true, fresh: true });
    expect(sticker().classList.contains('earned')).toBe(true);
    expect(sticker().classList.contains('new')).toBe(true);
    expect(sticker().textContent).toContain('New sticker! You made it erupt.');
    showSticker(root, { earned: true });
    expect(sticker().classList.contains('new')).toBe(false);
    expect(sticker().textContent).toContain('Sticker earned! You made it erupt.');
    showSticker(root, { earned: false });
    expect(sticker().textContent).toContain('Play with the Volcano to earn its sticker.');
  });
});
