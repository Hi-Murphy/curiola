// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createBubble } from '../../src/ui/bubble.js';
import { createAltitudeBar, altitudeFor } from '../../src/ui/altitude-bar.js';
import { createPassport, passportSummary } from '../../src/ui/passport.js';
import { createProgress } from '../../src/state/progress.js';

describe('createBubble', () => {
  it('tells where it is above Ola or in its corner, and nothing when hidden', () => {
    const bubble = createBubble(document.createElement('div'));
    bubble.place({ x: 120, y: 80, visible: true });
    expect(bubble.rect()).toBeNull();                      // hidden
    bubble.say('Hi!');
    expect(bubble.rect()).toEqual({ left: 120, top: 78, right: 120, bottom: 78 });   // jsdom has no sizes; the box ends 2px above Ola's head, tail included
    bubble.place(null);
    expect(bubble.rect()).toEqual({ left: 0, top: 0, right: 0, bottom: 0 });   // docked: where the stylesheet puts it
    bubble.hide();
    expect(bubble.rect()).toBeNull();
  });

  it('says something politely, then hides after a while', () => {
    vi.useFakeTimers();
    const container = document.createElement('div');
    const bubble = createBubble(container);
    expect(bubble.element.getAttribute('role')).toBe('status');
    bubble.say('Hi!', { seconds: 2 });
    expect(bubble.element.textContent).toBe('Hi!');
    expect(bubble.element.classList.contains('is-hidden')).toBe(false);
    vi.advanceTimersByTime(2100);
    expect(bubble.element.classList.contains('is-hidden')).toBe(true);
    vi.useRealTimers();
  });

  it('follows a point, or docks in the corner when there is none', () => {
    const bubble = createBubble(document.createElement('div'));
    bubble.place({ x: 120.4, y: 80.6, visible: true });
    expect(bubble.element.classList.contains('docked')).toBe(false);
    expect(bubble.element.style.transform).toContain('translate(120px, 81px)');
    bubble.place(null);
    expect(bubble.element.classList.contains('docked')).toBe(true);
  });

  it('opens to the left of the point when asked, with its tail near its right end', () => {
    const bubble = createBubble(document.createElement('div'));
    bubble.say('Hi!');
    bubble.place({ x: 300, y: 80, visible: true, side: 'left' });
    expect(bubble.element.classList.contains('to-left')).toBe(true);
    expect(bubble.element.style.transform).toContain('translate(-78%');
    bubble.place({ x: 300, y: 80, visible: true });
    expect(bubble.element.classList.contains('to-left')).toBe(false);
    expect(bubble.element.style.transform).toContain('translate(-22%');
    bubble.place({ x: 300, y: 80, visible: true, side: 'left' });
    bubble.place(null);
    expect(bubble.element.classList.contains('to-left')).toBe(false);   // docked: the corner owl, not a side tail
  });

  it('opens the other way when its side would run into a card or button', () => {
    const bubble = createBubble(document.createElement('div'));
    Object.defineProperty(bubble.element, 'offsetWidth', { value: 200 });   // jsdom has no layout: opening right it spans 256–456, left 144–344
    Object.defineProperty(bubble.element, 'offsetHeight', { value: 60 });
    bubble.say('Hi!');
    bubble.place({ x: 300, y: 80, visible: true }, { avoid: [{ left: 290, top: 0, right: 400, bottom: 100 }] });
    expect(bubble.element.classList.contains('to-left')).toBe(false);   // both sides run into it: keeps its side
    bubble.place({ x: 300, y: 80, visible: true }, { avoid: [{ left: 350, top: 0, right: 460, bottom: 100 }] });
    expect(bubble.element.classList.contains('to-left')).toBe(true);
    expect(bubble.rect()).toEqual({ left: 144, top: 18, right: 344, bottom: 78 });
    bubble.place({ x: 300, y: 80, visible: true, side: 'left' }, { avoid: [{ left: 140, top: 0, right: 250, bottom: 100 }] });
    expect(bubble.element.classList.contains('to-left')).toBe(false);
  });

  it('docks on narrow screens even when there is a point', () => {
    const container = document.createElement('div');
    Object.defineProperty(container, 'clientWidth', { value: 390 });
    const bubble = createBubble(container);
    bubble.place({ x: 120, y: 80, visible: true });
    expect(bubble.element.classList.contains('docked')).toBe(true);
    expect(bubble.element.style.transform).toBe('');
  });
});

describe('altitude bar', () => {
  it('maps levels to altitudes', () => {
    expect(altitudeFor('earth')).toBe('earth');
    expect(altitudeFor('section')).toBe('land');
    expect(altitudeFor('thing')).toBe('land');
    expect(altitudeFor('list')).toBeNull();
  });

  it('marks where you are', () => {
    const container = document.createElement('div');
    const bar = createAltitudeBar(container);
    bar.set('sky');
    expect(container.querySelector('[aria-current="location"]').textContent).toContain('Sky');
    expect(container.querySelectorAll('[aria-current]')).toHaveLength(1);
    bar.set(null);
    expect(bar.element.hidden).toBe(true);
  });
});

describe('passport', () => {
  const sections = [
    { id: 'nature', name: 'Nature', emoji: '🌿' },
    { id: 'animals', name: 'Animals', emoji: '🐾' },
  ];
  const storage = () => ({ data: {}, getItem(k) { return this.data[k] ?? null; }, setItem(k, v) { this.data[k] = v; } });

  it('summarises stamps', () => {
    expect(passportSummary(sections, ['nature'])).toEqual({
      items: [
        { id: 'nature', name: 'Nature', emoji: '🌿', done: true },
        { id: 'animals', name: 'Animals', emoji: '🐾', done: false },
      ],
      visited: 1,
      total: 2,
    });
  });

  let button, panel, progress;
  beforeEach(() => {
    document.body.innerHTML = '<button class="passport-btn" aria-expanded="false" hidden>Passport</button><section id="passport" hidden></section><p id="outside">x</p>';
    button = document.querySelector('.passport-btn');
    panel = document.getElementById('passport');
    progress = createProgress({ storage: storage() });
    createPassport({ button, panel, sections, progress, animals: { lion: {}, owl: {} } });
  });

  it('shows the pill and opens and closes the card', () => {
    expect(button.hidden).toBe(false);
    button.click();
    expect(panel.hidden).toBe(false);
    expect(button.getAttribute('aria-expanded')).toBe('true');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(panel.hidden).toBe(true);
    button.click();
    document.getElementById('outside').click();
    expect(panel.hidden).toBe(true);
  });

  it('updates when a place is stamped', () => {
    expect(panel.textContent).toContain('0 of 2 places visited');
    progress.stamp('nature');
    expect(panel.querySelectorAll('.stamp.done')).toHaveLength(1);
    expect(panel.textContent).toContain('1 of 2 places visited');
    expect(panel.textContent).toContain('Nature: visited');
  });

  it('counts golden feathers', () => {
    expect(panel.textContent).toContain('0 golden feathers');
    progress.addFeather('island:nature:lantern');
    expect(panel.textContent).toContain('1 golden feather');
    expect(panel.textContent).not.toContain('1 golden feathers');
  });

  it('counts stickers', () => {
    expect(panel.textContent).toContain('0 stickers');
    progress.addSticker('volcano');
    expect(panel.textContent).toContain('1 sticker');
    expect(panel.textContent).not.toContain('1 stickers');
  });

  it('counts animals met, ignoring slugs it does not know', () => {
    expect(panel.textContent).toContain('0 animals met');
    progress.meet('lion');
    progress.meet('dragon');
    expect(panel.textContent).toContain('1 animal met');
    expect(panel.textContent).not.toContain('2 animals met');
  });
});
