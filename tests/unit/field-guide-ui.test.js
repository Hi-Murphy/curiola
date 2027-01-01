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
    expect([...panel.querySelectorAll('li')].map((li) => li.textContent)).toEqual(['🦁 Lion 🌟', '❔ Hiding in the Savanna']);
    ui.show(false);
    expect(panel.hidden).toBe(true);
  });
});
