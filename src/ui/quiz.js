// The quick quiz in Look inside (spec §8): a right answer earns a golden feather; a wrong one gets a hint, never a fail.

export const quizFeather = (slug) => `quiz:${slug}`;
export const QUIZ_RIGHT = 'Yes! You earned a golden feather 🪶';
export const QUIZ_RIGHT_AGAIN = 'Yes, that’s right! 🪶';

/**
 * Wire the quiz inside `root` (a thing page's panel). The page ships the answer and hint as data.
 * @param solved the feather is already earned: show the quiz answered
 * @param onRight called once for the right answer; returns true when the feather is new
 */
export function wireQuiz(root, { solved = false, onRight = () => true } = {}) {
  const quiz = root.querySelector('.quiz[data-answer]');
  if (!quiz) return { destroy() {} };
  const answer = Number(quiz.dataset.answer);
  const note = quiz.querySelector('.quiz-note');
  const options = [...quiz.querySelectorAll('.quiz-option')];
  quiz.classList.add('ready');                          // the buttons work now: hide the "Show the answer" fallback

  function markSolved(text) {
    quiz.classList.add('solved');
    for (const button of options) {
      const right = Number(button.dataset.option) === answer;
      button.classList.toggle('right', right);
      button.setAttribute('aria-disabled', 'true');
      if (right) button.insertAdjacentHTML('beforeend', '<span class="sr-only"> (right answer)</span>');
    }
    note.textContent = text;
  }
  if (solved) markSolved(QUIZ_RIGHT_AGAIN);

  function onClick(event) {
    const button = event.target.closest('.quiz-option');
    if (!button || quiz.classList.contains('solved')) return;
    if (Number(button.dataset.option) === answer) {
      markSolved(onRight() ? QUIZ_RIGHT : QUIZ_RIGHT_AGAIN);
    } else {
      button.classList.add('tried');
      note.textContent = `Not quite, ${button.textContent.trim()} isn’t it. ${quiz.dataset.hint}`;
    }
  }
  quiz.addEventListener('click', onClick);
  return { destroy: () => quiz.removeEventListener('click', onClick) };
}
