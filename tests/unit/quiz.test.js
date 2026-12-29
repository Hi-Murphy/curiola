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
    expect(note()).toBe('Not quite. It starts with the letter M.');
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
