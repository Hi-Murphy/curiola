// A thing page's moving parts (spec §8). The facts part (quiz, sticker) works without WebGL.
import { wireQuiz, quizFeather } from '../ui/quiz.js';
import { showSticker } from '../ui/sticker.js';

export function createThingPage({ doc = document, progress }) {
  let quiz = null;
  let slug = null;
  const panel = () => doc.getElementById('panel');

  return {
    /** A thing page arrived (its HTML is in place). `view` is its 3D scene, or null. */
    enter(route, view) {
      this.leave();
      slug = route.slug;
      quiz = wireQuiz(panel(), {
        solved: progress.hasFeather(quizFeather(slug)),
        onRight: () => progress.addFeather(quizFeather(slug)),
      });
      showSticker(panel(), { earned: progress.hasSticker(slug) });
    },
    /** The page is going away (or a new one arrives). */
    leave() {
      quiz?.destroy();
      quiz = null;
      slug = null;
    },
  };
}
