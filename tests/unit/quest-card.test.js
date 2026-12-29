// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { createQuestCard } from '../../src/ui/quest-card.js';

describe('createQuestCard', () => {
  it('shows the quest and how far along it is', () => {
    const container = document.createElement('div');
    const card = createQuestCard(container);
    expect(card.element.hidden).toBe(true);
    card.show({ text: 'Visit 3 things made of rock.', done: 1, need: 3 });
    expect(card.element.hidden).toBe(false);
    expect(card.element.textContent).toContain('Ola’s quest');
    expect(card.element.textContent).toContain('Visit 3 things made of rock.');
    expect(card.element.querySelector('.quest-icon').getAttribute('aria-hidden')).toBe('true');
    expect(card.element.querySelector('.quest-count').textContent).toBe('1 of 3');
  });

  it('celebrates when every quest is done, and hides on request', () => {
    const card = createQuestCard(document.createElement('div'));
    card.show({ allDone: true });
    expect(card.element.textContent).toContain('All quests done!');
    card.show(null);
    expect(card.element.hidden).toBe(true);
  });
});
