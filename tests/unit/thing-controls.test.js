// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createThingControls } from '../../src/ui/thing-controls.js';

let container, handlers, controls;
beforeEach(() => {
  container = document.createElement('div');
  handlers = { onSpin: vi.fn(), onToy: vi.fn(), onHold: vi.fn(), onSlide: vi.fn(), onInside: vi.fn() };
  controls = createThingControls(container, handlers);
});
const button = (name) => [...container.querySelectorAll('button')].find((b) => b.textContent.includes(name));

describe('createThingControls', () => {
  it('starts hidden', () => {
    expect(controls.element.hidden).toBe(true);
  });

  it('shows Spin, the toy and Look inside, and calls back', () => {
    controls.show({ toy: { label: 'Erupt!', icon: '🌋' }, meter: 'Pressure' });
    expect(controls.element.hidden).toBe(false);
    button('Spin').click();
    button('Erupt!').click();
    button('Look inside').click();
    expect(handlers.onSpin).toHaveBeenCalled();
    expect(handlers.onToy).toHaveBeenCalledWith('main');
    expect(handlers.onInside).toHaveBeenCalled();
    expect(container.querySelector('.meter').hidden).toBe(false);
    expect(container.querySelector('.meter-label').textContent).toBe('Pressure');
    expect(container.querySelector('.spin-hint').hidden).toBe(false);
  });

  it('hides the toy and meter for a thing without a toy', () => {
    controls.show({ toy: null, meter: null });
    expect(button('Spin').hidden).toBe(false);
    expect(container.querySelector('[data-act="toy"]').hidden).toBe(true);
    expect(container.querySelector('.meter').hidden).toBe(true);
  });

  it('hides Spin when asked, names the meter by its label, and keeps glyphs out of the names', () => {
    controls.show({ toy: null, meter: 'Pressure', spin: false });
    expect(container.querySelector('[data-act="spin"]').hidden).toBe(true);
    controls.show({ toy: null, meter: 'Pressure' });
    expect(container.querySelector('[data-act="spin"]').hidden).toBe(false);
    const meter = container.querySelector('.meter');
    expect(meter.getAttribute('aria-labelledby')).toBe(meter.querySelector('.meter-label').id);
    expect(container.querySelector('[data-act="inside"] [aria-hidden="true"]').textContent).toBe('🔍');
  });

  it('only touches the bar when the percent changes', () => {
    controls.show({ toy: { label: 'Erupt!', icon: '🌋' }, meter: 'Pressure' });
    const bar = container.querySelector('.meter i');
    controls.setMeter(0.5);
    bar.style.height = '7%';
    controls.setMeter(0.501);
    expect(bar.style.height).toBe('7%');
    controls.setMeter(0.6);
    expect(bar.style.height).toBe('60%');
  });

  it('fills the meter and marks Look inside as pressed in inside mode', () => {
    controls.show({ toy: { label: 'Erupt!', icon: '🌋' }, meter: 'Pressure' });
    controls.setMeter(0.42);
    const bar = container.querySelector('.meter');
    expect(bar.getAttribute('aria-valuenow')).toBe('42');
    expect(bar.querySelector('i').style.height).toBe('42%');
    controls.setMode('inside');
    expect(button('Look inside').getAttribute('aria-pressed')).toBe('true');
    expect(container.querySelector('[data-act="toy"]').hidden).toBe(true);   // the toy waits while looking inside
    controls.setMode('play');
    expect(button('Look inside').getAttribute('aria-pressed')).toBe('false');
    expect(container.querySelector('[data-act="toy"]').hidden).toBe(false);
    controls.hide();
    expect(controls.element.hidden).toBe(true);
    expect(container.querySelector('.meter').hidden).toBe(true);
    expect(container.querySelector('.spin-hint').hidden).toBe(true);
  });

  it('shows a second toy button and tells which one was pressed', () => {
    controls.show({ toy: { label: 'Sun', icon: '☀️' }, second: { label: 'Water', icon: '💧' } });
    button('Sun').click();
    button('Water').click();
    expect(handlers.onToy.mock.calls).toEqual([['main'], ['second']]);
    controls.setMode('inside');
    expect(button('Water').hidden).toBe(true);
    controls.show({ toy: { label: 'Erupt!', icon: '🌋' } });
    expect(container.querySelector('[data-act="second"]').hidden).toBe(true);
  });

  it('a held toy reports the hold, and the click that ends it does not count again', () => {
    controls.show({ toy: { label: 'Push!', icon: '🏔️' }, hold: true });
    const push = button('Push!');
    push.dispatchEvent(new MouseEvent('pointerdown', { button: 0, bubbles: true }));
    expect(handlers.onHold).toHaveBeenLastCalledWith(true);
    expect(push.classList.contains('holding')).toBe(true);
    push.dispatchEvent(new MouseEvent('pointerup', { bubbles: true }));
    expect(handlers.onHold).toHaveBeenLastCalledWith(false);
    push.click();
    expect(handlers.onToy).not.toHaveBeenCalled();
  });

  it('a held toy still answers a lone click (a screen reader’s press)', () => {
    const box = document.createElement('div');
    const onToy = vi.fn();
    const held = createThingControls(box, { onToy, now: () => 0 });
    held.show({ toy: { label: 'Push!', icon: '🏔️' }, hold: true });
    box.querySelector('[data-act="toy"]').click();
    expect(onToy).toHaveBeenCalledWith('main');
  });

  it('holds with Space or Enter from the keyboard, ignoring key repeat', () => {
    controls.show({ toy: { label: 'Push!', icon: '🏔️' }, hold: true });
    const push = button('Push!');
    push.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
    push.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', repeat: true, bubbles: true }));
    expect(handlers.onHold).toHaveBeenCalledTimes(1);
    push.dispatchEvent(new KeyboardEvent('keyup', { key: ' ', bubbles: true }));
    expect(handlers.onHold).toHaveBeenLastCalledWith(false);
    push.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(handlers.onHold).toHaveBeenLastCalledWith(true);
  });

  it('lets go of a hold in Look inside and when hidden', () => {
    controls.show({ toy: { label: 'Push!', icon: '🏔️' }, hold: true });
    button('Push!').dispatchEvent(new MouseEvent('pointerdown', { button: 0 }));
    controls.setMode('inside');
    expect(handlers.onHold).toHaveBeenLastCalledWith(false);
    controls.setMode('play');
    button('Push!').dispatchEvent(new MouseEvent('pointerdown', { button: 0 }));
    controls.hide();
    expect(handlers.onHold).toHaveBeenLastCalledWith(false);
  });

  it('a plain toy does not hold', () => {
    controls.show({ toy: { label: 'Erupt!', icon: '🌋' } });
    button('Erupt!').dispatchEvent(new MouseEvent('pointerdown', { button: 0 }));
    expect(handlers.onHold).not.toHaveBeenCalled();
    expect(button('Erupt!').classList.contains('hold')).toBe(false);
  });

  it('shows a slider with its end words, and passes its value on', () => {
    controls.show({ toy: { label: 'Make rain', icon: '🌧️' }, slider: { label: 'Sun', from: 'In front', to: 'Behind you' } });
    const slider = container.querySelector('.toy-slider');
    const range = slider.querySelector('input[type="range"]');
    expect(slider.hidden).toBe(false);
    expect(slider.querySelector('label[for="thing-slider"]').textContent).toBe('Sun');
    expect(slider.querySelector('.slider-from').textContent).toBe('In front');
    expect(slider.querySelector('.slider-to').textContent).toBe('Behind you');
    expect(range.getAttribute('aria-valuetext')).toBe('In front');
    range.value = '80';
    range.dispatchEvent(new Event('input', { bubbles: true }));
    expect(handlers.onSlide).toHaveBeenCalledWith(0.8);
    expect(range.getAttribute('aria-valuetext')).toBe('Behind you');
    range.value = '50';
    range.dispatchEvent(new Event('input'));
    expect(range.getAttribute('aria-valuetext')).toBe('In front');     // only two words, both from the page
    range.value = '75';
    range.dispatchEvent(new Event('input'));
    expect(range.getAttribute('aria-valuetext')).toBe('Behind you');
    expect(range.step).toBe('5');
    controls.setMode('inside');
    expect(slider.hidden).toBe(true);
    controls.setMode('play');
    expect(slider.hidden).toBe(false);
    controls.hide();
    expect(slider.hidden).toBe(true);
  });

  it('puts the slider before the buttons, so it tabs first', () => {
    expect(container.querySelector('.toy-slider').nextElementSibling).toBe(controls.element);
  });

  describe('a held toy and its fingers', () => {
    const down = (el, pointerId) => { const e = new MouseEvent('pointerdown', { button: 0, bubbles: true }); e.pointerId = pointerId; el.dispatchEvent(e); };
    const up = (el, pointerId, type = 'pointerup') => { const e = new MouseEvent(type, { bubbles: true }); e.pointerId = pointerId; el.dispatchEvent(e); };
    let push;
    beforeEach(() => {
      controls.show({ toy: { label: 'Push!', icon: '🏔️' }, hold: true });
      push = button('Push!');
    });

    it('ignores other fingers: only the one that pressed lets go', () => {
      down(push, 1);
      down(push, 2);
      expect(handlers.onHold).toHaveBeenCalledTimes(1);
      for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) up(push, 2, type);
      expect(handlers.onHold).toHaveBeenCalledTimes(1);
      up(push, 1);
      expect(handlers.onHold).toHaveBeenLastCalledWith(false);
    });

    it('lets go on cancel and on lost capture of its own finger', () => {
      down(push, 1);
      up(push, 1, 'pointercancel');
      expect(handlers.onHold).toHaveBeenLastCalledWith(false);
      down(push, 3);
      up(push, 3, 'lostpointercapture');
      expect(handlers.onHold).toHaveBeenLastCalledWith(false);
      expect(handlers.onHold).toHaveBeenCalledTimes(4);
    });

    it('still holds when setPointerCapture throws', () => {
      push.setPointerCapture = () => { throw new DOMException('gone', 'NotFoundError'); };
      down(push, 1);
      expect(handlers.onHold).toHaveBeenLastCalledWith(true);
    });

    it('keeps the long-press menu away from a held toy only', () => {
      const menu = new Event('contextmenu', { cancelable: true, bubbles: true });
      push.dispatchEvent(menu);
      expect(menu.defaultPrevented).toBe(true);
      controls.show({ toy: { label: 'Erupt!', icon: '🌋' } });
      const plain = new Event('contextmenu', { cancelable: true, bubbles: true });
      push.dispatchEvent(plain);
      expect(plain.defaultPrevented).toBe(false);
    });
  });

  it('can change the toy button’s words, for a toy with stages', () => {
    controls.show({ toy: { label: 'Rock cycle', icon: '🔄' } });
    controls.relabel({ label: 'Press', icon: '💪' });
    expect(button('Press')).toBeTruthy();
    expect(button('Rock cycle')).toBeUndefined();
    button('Press').click();
    expect(handlers.onToy).toHaveBeenCalledWith('main');
  });

  it('says the new words in a polite live region when relabelled, and clears it when shown', () => {
    controls.show({ toy: { label: 'Rock cycle', icon: '🔄' } });
    const live = container.querySelector('[aria-live="polite"]');
    expect(live.classList.contains('sr-only')).toBe(true);
    expect(live.textContent).toBe('');
    controls.relabel({ label: 'Press', icon: '💪' });
    expect(live.textContent).toBe('Press');
    controls.show({ toy: { label: 'Heat', icon: '🔥' } });
    expect(live.textContent).toBe('');
  });

  it('ignores a click on a hidden button', () => {
    controls.show({ toy: { label: 'Erupt!', icon: '🌋' } });
    controls.setMode('inside');
    container.querySelector('[data-act="toy"]').click();
    expect(handlers.onToy).not.toHaveBeenCalled();
  });
});

describe('choice buttons (an animal’s Feed it, Hide it)', () => {
  const FOODS = [{ label: 'Meat', icon: '🍖' }, { label: 'Grass', icon: '🌿' }, { label: 'Fruit', icon: '🍌' }];

  it('show three named buttons instead of the toy button, and pass the place pressed', () => {
    controls.show({ toy: { label: 'Feed it', icon: '🍽️' }, choices: FOODS, meter: 'Tummy' });
    expect(container.querySelector('[data-act="toy"]').hidden).toBe(true);
    const group = container.querySelector('.toy-choices');
    expect(group.hidden).toBe(false);
    expect(group.getAttribute('aria-label')).toBe('Feed it');
    expect([...group.querySelectorAll('button')].map((b) => b.textContent.trim())).toEqual(['🍖 Meat', '🌿 Grass', '🍌 Fruit']);
    button('Grass').click();
    expect(handlers.onToy).toHaveBeenCalledWith(1);
  });

  it('take new words in a new order, and wait while Look inside is open', () => {
    controls.show({ toy: { label: 'Feed it', icon: '🍽️' }, choices: FOODS });
    controls.setChoices([FOODS[2], FOODS[0], FOODS[1]]);
    expect(container.querySelector('[data-place="0"]').textContent.trim()).toBe('🍌 Fruit');
    controls.setMode('inside');
    expect(container.querySelector('.toy-choices').hidden).toBe(true);
    controls.setMode('play');
    expect(container.querySelector('.toy-choices').hidden).toBe(false);
  });

  it('say the focused button’s new food after a shuffle', () => {
    document.body.append(container);
    controls.show({ toy: { label: 'Feed it', icon: '🍽️' }, choices: FOODS });
    const live = container.querySelector('[aria-live="polite"]');
    container.querySelector('[data-place="1"]').focus();
    controls.setChoices([FOODS[2], FOODS[0], FOODS[1]]);
    expect(live.textContent).toBe('Meat');
    controls.setChoices([FOODS[1], FOODS[0], FOODS[2]]);             // the focused one keeps its food: nothing new to say
    expect(live.textContent).toBe('Meat');
    container.querySelector('[data-place="1"]').blur();
    controls.setChoices([FOODS[0], FOODS[1], FOODS[2]]);
    expect(live.textContent).toBe('Meat');                           // not focused: nothing said
    container.remove();
  });

  it('go away for a thing with a single toy button', () => {
    controls.show({ toy: { label: 'Feed it', icon: '🍽️' }, choices: FOODS });
    controls.show({ toy: { label: 'Erupt!', icon: '🌋' } });
    expect(container.querySelector('.toy-choices').hidden).toBe(true);
    expect(container.querySelector('[data-act="toy"]').hidden).toBe(false);
  });
});
