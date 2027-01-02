// A thing page's moving parts (spec §8). The facts part (quiz, sticker) works without WebGL;
// the stage part (buttons, Look inside, the toy) needs the thing scene.
import { wireQuiz, quizFeather } from '../ui/quiz.js';
import { showSticker } from '../ui/sticker.js';
import { PEEK_INSIDE } from './greeting.js';

const HINT_GAP_MS = 8000;      // Ola gives a hint at most this often

/** Step labels for the scene, from the page's numbered steps; with `numbers`, just the numbers (the words stay in the page). */
function stepItems(panel, { numbers = false } = {}) {
  return [...panel.querySelectorAll('.steps li')].map((li, i) => ({
    id: `step:${i + 1}`, kind: 'step', n: i + 1, text: numbers ? '' : li.querySelector('b')?.textContent ?? '',
  }));
}

/** A list from the page (`data-toy-stages`, `data-toy-choices`), or null. */
function readList(text) {
  try {
    const list = text ? JSON.parse(text) : null;
    return Array.isArray(list) ? list : null;         // anything else would break the lookups
  } catch {
    return null;
  }
}

/** What an animal's stage needs from its page: the toy (kind and choices) and its own Look inside spot. */
function animalConfig(panel, data) {
  return {
    toy: data.toyKind ? { kind: data.toyKind, choices: readList(data.toyChoices) } : null,
    spot: panel?.querySelector('.steps li[data-at]')?.dataset.at ?? null,
  };
}

export function createThingPage({ doc = document, progress, controls = null, labels = null, bubble = null, reduceMotion = () => false, now = () => performance.now() }) {
  let quiz = null;
  let slug = null;
  let view = null;
  let mode = 'play';
  let lastHint = -Infinity;
  let stages = null;           // the toy button's words for each stage, for a toy that moves through stages
  let shownStage = null;       // the stage the button is named for
  let choices = null;          // a choices toy's buttons (an animal's Feed it, Hide it), in the page's order
  let shownOrder = null;       // the order the buttons show them in
  const panel = () => doc.getElementById('panel');
  const facts = () => panel()?.querySelector('.facts');

  function setMode(next) {
    mode = next;
    doc.body.dataset.mode = next;
    const fold = panel()?.querySelector('.inside');
    if (fold) fold.open = next === 'inside';
    view?.setMode?.(next);
    controls?.setMode(next);
    if (next === 'inside') bubble?.say(PEEK_INSIDE, { seconds: 3 });
  }

  return {
    /** A thing page arrived (its HTML is in place). `view` is its 3D scene, or null. */
    enter(route, nextView) {
      this.leave();
      slug = route.slug;
      quiz = wireQuiz(panel(), {
        solved: progress.hasFeather(quizFeather(slug)),
        onRight: () => progress.addFeather(quizFeather(slug)),
      });
      view = nextView?.setMode ? nextView : null;
      const data = facts()?.dataset ?? {};
      view?.configure?.(animalConfig(panel(), data));    // an animal's toy and Look inside spot come from its page
      // The sticker line only asks for a toy the child can play.
      if (progress.hasSticker(slug) || view?.hasToy) showSticker(panel(), { earned: progress.hasSticker(slug) });
      if (!view) return;
      const toy = view.hasToy;
      const picking = toy && view.toyKind === 'choices';
      choices = picking ? readList(data.toyChoices) : null;
      shownOrder = picking ? [...view.toyOrder] : null;
      stages = toy && !picking ? readList(data.toyStages) : null;
      shownStage = toy && stages ? view.toyStage : null;     // the button starts named for this stage: no announcement on entry
      controls?.show({
        toy: toy ? stages?.[view.toyStage ?? 0] ?? { label: data.toyLabel, icon: data.toyIcon } : null,
        second: toy && view.toyKind === 'two' && data.toySecondLabel ? { label: data.toySecondLabel, icon: data.toySecondIcon } : null,
        hold: toy && view.toyKind === 'hold',
        slider: toy && view.toyKind === 'slide' && data.toySliderLabel ? { label: data.toySliderLabel, from: data.toySliderFrom, to: data.toySliderTo } : null,
        choices: choices && shownOrder.map((i) => choices[i]),
        meter: view.meter !== null ? data.toyMeter ?? null : null,
        spin: !reduceMotion(),
      });
      labels?.set(stepItems(panel(), { numbers: view.stepNumbers }));
      mode = 'play';
      doc.body.dataset.mode = 'play';
      view.setMode('play');
    },
    /**
     * The old stage is gone (a page change, or `lost`: WebGL died): drop the scene and its buttons,
     * keep the quiz wired. After a loss the sticker line must not ask to play, unless it is earned.
     */
    dropStage({ lost = false } = {}) {
      controls?.hide();                  // first, so a held toy's release still reaches the scene
      view = null;
      if (lost) {
        const box = panel()?.querySelector('[data-sticker]');
        if (box) box.hidden = !box.classList.contains('earned');
      }
      delete doc.body.dataset.mode;
    },
    /** The page is going away (or a new one arrives). */
    leave() {
      quiz?.destroy();
      quiz = null;
      slug = null;
      this.dropStage();
    },
    toggleInside() {
      if (view) setMode(mode === 'inside' ? 'play' : 'inside');
    },
    spin() {
      view?.spin();
    },
    /** A toy button: 'main', 'second' for a toy with two, or a choice's place (0–2). */
    press(which = 'main') {
      view?.press(which);
    },
    hold(on) {
      view?.hold?.(on);
    },
    slide(value) {
      view?.slide?.(value);
    },
    /** The toy asks for a hint: Ola says the page's hint, in play mode, at most once every 8 s. */
    toyHint(hintSlug) {
      if (!view || !slug || hintSlug !== slug || doc.body.dataset.slug !== slug || mode !== 'play') return;
      const hint = facts()?.dataset.toyHint;
      if (!hint || now() - lastHint < HINT_GAP_MS) return;
      lastHint = now();
      bubble?.say(hint, { seconds: 3 });
    },
    /** Every frame: keep the meter, and a staged toy's button words, in step with the toy (the button catches up after Look inside). */
    frame() {
      if (!view) return;
      if (view.meter !== null) controls?.setMeter(view.meter);
      if (mode !== 'play') return;
      const order = choices ? view.toyOrder : null;
      if (order && order.some((i, place) => i !== shownOrder[place])) {   // Feed it shuffled its foods
        shownOrder = [...order];
        controls?.setChoices(order.map((i) => choices[i]));
      }
      const stage = stages ? view.toyStage : null;
      if (stage !== null && stage !== shownStage && stages[stage]) {
        shownStage = stage;
        controls?.relabel(stages[stage]);
      }
    },
    /** The scene says the toy is done: the sticker (once) and a cheer (each time, in play mode). */
    toyDone(doneSlug) {
      if (!slug || doneSlug !== slug || doc.body.dataset.slug !== slug) return;
      const fresh = progress.addSticker(slug);
      showSticker(panel(), { earned: true, fresh });
      if (mode !== 'play') return;       // Look inside is open: keep Ola's "peek inside" bubble
      const cheer = facts()?.dataset.cheer;
      if (cheer) bubble?.say(cheer, { seconds: 3 });
    },
  };
}
