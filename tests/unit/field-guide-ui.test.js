// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { createFieldGuide } from '../../src/ui/field-guide.js';

const guide = {
  met: 1,
  total: 2,
  rows: [{ id: 'savanna', name: 'Savanna', emoji: '🌾', animals: [
    { slug: 'lion', name: 'Lion', emoji: '🦁', met: true, sticker: true, clue: 'Lives in the Savanna' },
    { slug: 'meerkat', name: 'Meerkat', emoji: '🐾', met: false, sticker: false, clue: 'Hiding in the Savanna' },
  ] }],
};

describe('createFieldGuide', () => {
  it('shows a pill with the count that opens a panel of met animals and clues', () => {
    const container = document.createElement('div');
    const ui = createFieldGuide(container);
    expect(ui.element.hidden).toBe(true);
    ui.show(true);
    ui.set(guide);
    const button = container.querySelector('.guide-btn');
    const panel = container.querySelector('.guide-panel');
    expect(button.textContent).toBe('📖 Field guide 1/2');
    expect(panel.hidden).toBe(true);
    button.click();
    expect(panel.hidden).toBe(false);
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect([...panel.querySelectorAll('li')].map((li) => li.textContent)).toEqual(['🦁 Lion 🌟sticker', '? Hiding in the Savanna']);
    expect(panel.querySelector('li.unknown .guide-q').getAttribute('aria-hidden')).toBe('true');   // the badge is only for the eyes
    ui.show(false);
    expect(panel.hidden).toBe(true);
  });

  it('links a met animal to its page', () => {
    const container = document.createElement('div');
    const ui = createFieldGuide(container, document, { base: '/curiola/' });
    ui.set(guide);
    expect(container.querySelector('li.met a').getAttribute('href')).toBe('/curiola/things/lion/');
    expect(container.querySelector('li.unknown a')).toBeNull();
  });

  it('marks a sticker with a star for the eyes and a word for screen readers', () => {
    const container = document.createElement('div');
    const ui = createFieldGuide(container);
    ui.set(guide);
    const li = container.querySelector('li.met');
    expect(li.querySelectorAll('[aria-hidden="true"]')[1].textContent).toBe('🌟');
    expect(li.querySelector('.sr-only').textContent).toBe('sticker');
  });

  it('marks the page while open, so narrow screens can hide the 3D tags under it', () => {
    const container = document.createElement('div');
    const ui = createFieldGuide(container);
    ui.show(true);
    ui.set(guide);
    container.querySelector('.guide-btn').click();
    expect(document.body.classList.contains('guide-open')).toBe(true);
    ui.show(false);
    expect(document.body.classList.contains('guide-open')).toBe(false);
  });

  it('closes with a second tap on the pill', () => {
    const container = document.createElement('div');
    const ui = createFieldGuide(container);
    ui.set(guide);
    const button = container.querySelector('.guide-btn');
    button.click();
    button.click();
    expect(container.querySelector('.guide-panel').hidden).toBe(true);
    expect(button.getAttribute('aria-expanded')).toBe('false');
  });

  it('closes when an animal’s link in it is tapped, so the zoom to it is not covered', () => {
    const container = document.createElement('div');
    document.body.append(container);
    const stay = (e) => e.preventDefault();                           // the app's router takes links; jsdom can't navigate
    document.addEventListener('click', stay);
    const ui = createFieldGuide(container);
    ui.show(true);
    ui.set(guide);
    const button = container.querySelector('.guide-btn');
    const panel = container.querySelector('.guide-panel');
    button.click();
    panel.querySelector('li.met a').click();
    expect(panel.hidden).toBe(true);
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(document.body.classList.contains('guide-open')).toBe(false);
    document.removeEventListener('click', stay);
    container.remove();
  });

  it('closes with Escape (focus back on the pill) and with a tap outside, not inside', () => {
    const container = document.createElement('div');
    document.body.append(container);
    const ui = createFieldGuide(container);
    ui.show(true);
    ui.set(guide);
    const button = container.querySelector('.guide-btn');
    const panel = container.querySelector('.guide-panel');
    button.click();
    panel.querySelector('li').click();
    expect(panel.hidden).toBe(false);
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(panel.hidden).toBe(true);
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(button);
    button.click();
    document.body.click();
    expect(panel.hidden).toBe(true);
    container.remove();
  });
});
