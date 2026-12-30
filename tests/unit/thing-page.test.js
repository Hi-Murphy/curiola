// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createThingPage } from '../../src/app/thing-page.js';
import { createProgress } from '../../src/state/progress.js';
import { createThingControls } from '../../src/ui/thing-controls.js';
import { createLabels } from '../../src/ui/labels.js';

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
  delete document.body.dataset.mode;
  delete document.body.dataset.slug;
  progress = createProgress({ storage: null });
  page = createThingPage({ progress });
});
const panel = () => document.getElementById('panel');

describe('createThingPage (facts)', () => {
  it('wires the quiz to the quiz feather and keeps the sticker line hidden without a toy', () => {
    page.enter(VOLCANO, null);
    expect(panel().querySelector('[data-sticker]').hidden).toBe(true);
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

  it('shows the sticker line when the scene has a toy', () => {
    page.enter(VOLCANO, fakeView());
    expect(panel().querySelector('[data-sticker]').hidden).toBe(false);
  });

  it('hides the sticker line for a thing without a toy, unless it is earned', () => {
    page.enter(VOLCANO, fakeView({ toy: false }));
    expect(panel().querySelector('[data-sticker]').hidden).toBe(true);
    progress.addSticker('volcano');
    page.enter(VOLCANO, fakeView({ toy: false }));
    expect(panel().querySelector('[data-sticker]').hidden).toBe(false);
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

function fakeView({ toy = true, kind = 'tap', stage = null } = {}) {
  return {
    mode: 'play',
    hasToy: toy,
    toyKind: toy ? kind : null,
    toyStage: stage,
    meter: toy ? 0.3 : null,
    setMode: vi.fn(function setMode(next) { this.mode = next; }),
    spin: vi.fn(() => true),
    press: vi.fn(() => true),
    hold: vi.fn(),
    slide: vi.fn(),
  };
}

describe('createThingPage (stage)', () => {
  let overlay, controls, labels, bubble, stagePage, reduced;
  beforeEach(() => {
    overlay = document.createElement('div');
    document.body.append(overlay);
    labels = createLabels(overlay);
    bubble = { say: vi.fn(), hide: vi.fn() };
    controls = createThingControls(overlay, {
      onSpin: () => stagePage.spin(),
      onToy: (which) => stagePage.press(which),
      onHold: (on) => stagePage.hold(on),
      onSlide: (value) => stagePage.slide(value),
      onInside: () => stagePage.toggleInside(),
    });
    reduced = false;
    document.body.dataset.slug = 'volcano';
    stagePage = createThingPage({ progress, controls, labels, bubble, reduceMotion: () => reduced });
  });
  const button = (name) => [...overlay.querySelectorAll('button')].find((b) => b.textContent.includes(name));

  it('shows the toy from the page and step labels from the steps', () => {
    stagePage.enter(VOLCANO, fakeView());
    expect(controls.element.hidden).toBe(false);
    expect(button('Erupt!')).toBeTruthy();
    expect(overlay.querySelector('.meter-label').textContent).toBe('Pressure');
    expect([...overlay.querySelectorAll('.tag.step')].map((t) => t.textContent)).toEqual(['1Magma', '2The pipe', '3Lava!']);
  });

  it('names the toy button by the toy’s stage, and renames it when the stage moves on', () => {
    panel().querySelector('.facts').dataset.toyStages = JSON.stringify([
      { label: 'Break', icon: '🔨' }, { label: 'Press', icon: '💪' }, { label: 'Heat', icon: '🔥' },
    ]);
    const view = fakeView({ stage: 0 });
    stagePage.enter(VOLCANO, view);
    expect(button('Break')).toBeTruthy();
    expect(button('Erupt!')).toBeUndefined();
    view.toyStage = 1;
    stagePage.frame();
    expect(button('Press')).toBeTruthy();
    expect(button('Break')).toBeUndefined();
  });

  describe('the toy button’s live region', () => {
    const STAGES = [{ label: 'Break', icon: '🔨' }, { label: 'Press', icon: '💪' }, { label: 'Heat', icon: '🔥' }];
    const live = () => overlay.querySelector('[aria-live="polite"]');
    beforeEach(() => { panel().querySelector('.facts').dataset.toyStages = JSON.stringify(STAGES); });

    it('says nothing on entering the page, and forgets the last visit’s words', () => {
      const first = fakeView({ stage: 0 });
      stagePage.enter(VOLCANO, first);
      first.toyStage = 1;
      stagePage.frame();
      expect(live().textContent).toBe('Press');
      stagePage.enter(VOLCANO, fakeView({ stage: 0 }));
      expect(button('Break')).toBeTruthy();
      expect(live().textContent).toBe('');
      stagePage.frame();
      expect(live().textContent).toBe('');
    });

    it('starts the button on the toy’s current stage, silently', () => {
      stagePage.enter(VOLCANO, fakeView({ stage: 2 }));
      expect(button('Heat')).toBeTruthy();
      expect(live().textContent).toBe('');
    });

    it('says the new words when the stage moves on in play', () => {
      const view = fakeView({ stage: 0 });
      stagePage.enter(VOLCANO, view);
      view.toyStage = 1;
      stagePage.frame();
      expect(live().textContent).toBe('Press');
    });

    it('stays quiet in Look inside, and the button is right after coming back to play', () => {
      const view = fakeView({ stage: 0 });
      stagePage.enter(VOLCANO, view);
      button('Look inside').click();
      view.toyStage = 1;
      stagePage.frame();
      expect(live().textContent).toBe('');
      expect(button('Break')).toBeTruthy();            // hidden, not yet renamed
      button('Look inside').click();
      stagePage.frame();
      expect(button('Press')).toBeTruthy();
      expect(button('Break')).toBeUndefined();
      expect(live().textContent).toBe('Press');
    });
  });

  it('ignores stage words that are not a list', () => {
    panel().querySelector('.facts').dataset.toyStages = JSON.stringify('Break');
    stagePage.enter(VOLCANO, fakeView({ stage: 0 }));
    stagePage.frame();
    expect(button('Erupt!')).toBeTruthy();
  });

  it('keeps the toy button’s words for a toy without stages', () => {
    stagePage.enter(VOLCANO, fakeView());
    stagePage.frame();
    expect(button('Erupt!')).toBeTruthy();
  });

  it('switches the page and the scene between play and Look inside', () => {
    const view = fakeView();
    stagePage.enter(VOLCANO, view);
    button('Look inside').click();
    expect(document.body.dataset.mode).toBe('inside');
    expect(view.setMode).toHaveBeenLastCalledWith('inside');
    expect(panel().querySelector('.inside').open).toBe(true);
    expect(bubble.say).toHaveBeenCalledWith('Let’s peek inside! 👀', { seconds: 3 });
    button('Look inside').click();
    expect(document.body.dataset.mode).toBe('play');
    expect(view.setMode).toHaveBeenLastCalledWith('play');
  });

  it('spins and plays the toy, and keeps the meter in step', () => {
    const view = fakeView();
    stagePage.enter(VOLCANO, view);
    button('Spin').click();
    button('Erupt!').click();
    expect(view.spin).toHaveBeenCalled();
    expect(view.press).toHaveBeenCalled();
    stagePage.frame();
    expect(overlay.querySelector('.meter').getAttribute('aria-valuenow')).toBe('30');
  });

  it('earns the sticker once when the toy is done, and Ola cheers each time', () => {
    stagePage.enter(VOLCANO, fakeView());
    stagePage.toyDone('volcano');
    expect(progress.hasSticker('volcano')).toBe(true);
    expect(panel().querySelector('[data-sticker]').textContent).toContain('New sticker! You made it erupt.');
    expect(bubble.say).toHaveBeenLastCalledWith('Whoa! Hot lava! 🔥', { seconds: 3 });
    stagePage.toyDone('volcano');
    expect(panel().querySelector('[data-sticker]').textContent).toContain('Sticker earned!');
    expect(bubble.say).toHaveBeenCalledTimes(2);
    stagePage.toyDone('mountain');                   // a late call from an old page changes nothing
    expect(progress.hasSticker('mountain')).toBe(false);
  });

  it('earns the sticker but keeps Ola\'s peek bubble when the toy is done during Look inside', () => {
    stagePage.enter(VOLCANO, fakeView());
    button('Look inside').click();
    bubble.say.mockClear();
    stagePage.toyDone('volcano');
    expect(progress.hasSticker('volcano')).toBe(true);
    expect(panel().querySelector('[data-sticker]').textContent).toContain('New sticker!');
    expect(bubble.say).not.toHaveBeenCalled();
  });

  it('ignores a toyDone when the page in the DOM is another thing', () => {
    stagePage.enter(VOLCANO, fakeView());
    document.body.dataset.slug = 'mountain';
    stagePage.toyDone('volcano');
    expect(progress.hasSticker('volcano')).toBe(false);
    expect(bubble.say).not.toHaveBeenCalledWith('Whoa! Hot lava! 🔥', { seconds: 3 });
  });

  it('dropStage() clears the scene and the buttons but keeps the quiz wired', () => {
    const view = fakeView();
    stagePage.enter(VOLCANO, view);
    button('Look inside').click();
    stagePage.dropStage();
    expect(controls.element.hidden).toBe(true);
    expect(document.body.dataset.mode).toBeUndefined();
    stagePage.spin();
    stagePage.press();
    stagePage.frame();
    expect(view.spin).not.toHaveBeenCalled();
    expect(view.press).not.toHaveBeenCalled();
    panel().querySelector('[data-option="0"]').click();
    expect(progress.hasFeather('quiz:volcano')).toBe(true);
  });

  it('dropStage({ lost }) hides a sticker line that asks to play, but keeps an earned one', () => {
    const line = () => panel().querySelector('[data-sticker]');
    stagePage.enter(VOLCANO, fakeView());
    stagePage.dropStage();
    expect(line().hidden).toBe(false);               // a normal page change leaves it alone
    stagePage.dropStage({ lost: true });
    expect(line().hidden).toBe(true);
    progress.addSticker('volcano');
    stagePage.enter(VOLCANO, fakeView());
    stagePage.dropStage({ lost: true });
    expect(line().hidden).toBe(false);
  });

  it('hides Spin with reduced motion', () => {
    reduced = true;
    stagePage.enter(VOLCANO, fakeView());
    expect(button('Spin').hidden).toBe(true);
    expect(button('Look inside').hidden).toBe(false);
  });

  it('for a thing without a toy shows Spin and Look inside only, and frame() does nothing', () => {
    const setMeter = vi.spyOn(controls, 'setMeter');
    stagePage.enter(VOLCANO, fakeView({ toy: false }));
    expect(button('Spin').hidden).toBe(false);
    expect(button('Look inside').hidden).toBe(false);
    expect(overlay.querySelector('[data-act="toy"]').hidden).toBe(true);
    expect(overlay.querySelector('.meter').hidden).toBe(true);
    setMeter.mockClear();
    stagePage.frame();
    expect(setMeter).not.toHaveBeenCalled();
  });

  it('hides the stage buttons and forgets the mode when the page leaves', () => {
    stagePage.enter(VOLCANO, fakeView());
    button('Look inside').click();
    stagePage.leave();
    expect(controls.element.hidden).toBe(true);
    expect(document.body.dataset.mode).toBeUndefined();
  });

  it('without a 3D view, leaves the stage buttons hidden', () => {
    stagePage.enter(VOLCANO, null);
    expect(controls.element.hidden).toBe(true);
  });

  it('shows a second button and a slider from the page, and passes presses and slides to the scene', () => {
    Object.assign(panel().querySelector('.facts').dataset, {
      toySecondLabel: 'Water', toySecondIcon: '💧', toySliderLabel: 'Sun', toySliderFrom: 'In front', toySliderTo: 'Behind you',
    });
    const two = fakeView({ kind: 'two' });
    stagePage.enter(VOLCANO, two);
    button('Water').click();
    expect(two.press).toHaveBeenLastCalledWith('second');
    button('Erupt!').click();
    expect(two.press).toHaveBeenLastCalledWith('main');
    expect(overlay.querySelector('.toy-slider').hidden).toBe(true);   // the scene's toy has no slider
    const slide = fakeView({ kind: 'slide' });
    stagePage.enter(VOLCANO, slide);
    expect(overlay.querySelector('[data-act="second"]').hidden).toBe(true);
    const range = overlay.querySelector('input[type="range"]');
    range.value = '100';
    range.dispatchEvent(new Event('input'));
    expect(slide.slide).toHaveBeenCalledWith(1);
  });

  it('dropStage() lets the held toy go before the scene is dropped', () => {
    const view = fakeView({ kind: 'hold' });
    stagePage.enter(VOLCANO, view);
    button('Erupt!').dispatchEvent(new MouseEvent('pointerdown', { button: 0 }));
    stagePage.dropStage();
    expect(view.hold).toHaveBeenLastCalledWith(false);
  });

  it('makes the toy button a hold button when the scene’s toy is held', () => {
    const view = fakeView({ kind: 'hold' });
    stagePage.enter(VOLCANO, view);
    button('Erupt!').dispatchEvent(new MouseEvent('pointerdown', { button: 0 }));
    expect(view.hold).toHaveBeenLastCalledWith(true);
    button('Erupt!').dispatchEvent(new MouseEvent('pointerup'));
    expect(view.hold).toHaveBeenLastCalledWith(false);
  });

  it('Ola gives the page’s hint, but not too often, and only for this thing in play', () => {
    let time = 0;
    stagePage = createThingPage({ progress, controls, labels, bubble, now: () => time });
    panel().querySelector('.facts').dataset.toyHint = 'Hold it down!';
    stagePage.enter(VOLCANO, fakeView());
    stagePage.toyHint('volcano');
    expect(bubble.say).toHaveBeenLastCalledWith('Hold it down!', { seconds: 3 });
    bubble.say.mockClear();
    time = 5000;
    stagePage.toyHint('volcano');                 // too soon
    time = 9000;
    stagePage.toyHint('mountain');                // another thing
    expect(bubble.say).not.toHaveBeenCalled();
    stagePage.toggleInside();
    bubble.say.mockClear();
    stagePage.toyHint('volcano');                 // not in Look inside
    expect(bubble.say).not.toHaveBeenCalled();
    stagePage.toggleInside();
    stagePage.toyHint('volcano');
    expect(bubble.say).toHaveBeenLastCalledWith('Hold it down!', { seconds: 3 });
  });

  it('gives no hint once the scene is gone', () => {
    panel().querySelector('.facts').dataset.toyHint = 'Hold it down!';
    stagePage.enter(VOLCANO, fakeView());
    stagePage.dropStage({ lost: true });
    stagePage.toyHint('volcano');
    expect(bubble.say).not.toHaveBeenCalled();
  });

  it('says nothing for a hint when the page has none', () => {
    stagePage.enter(VOLCANO, fakeView());
    stagePage.toyHint('volcano');
    expect(bubble.say).not.toHaveBeenCalled();
  });
});
