import { esc } from '../pages/html.js';

/** Ola's current quest (spec §7). show({ text, done, need }), show({ allDone: true }), or show(null) to hide. */
export function createQuestCard(container) {
  const card = document.createElement('section');
  card.className = 'quest-card';
  card.setAttribute('aria-label', 'Ola’s quest');
  card.hidden = true;
  container.append(card);
  return {
    element: card,
    show(quest) {
      card.hidden = !quest;
      if (!quest) return;
      const title = '<h2><span aria-hidden="true">🪶</span> Ola’s quest</h2>';
      card.innerHTML = quest.allDone
        ? `${title}<p class="quest-text">All quests done! 🎉</p>`
        : `${title}<p class="quest-text"><span class="quest-icon" aria-hidden="true">🪶</span>${esc(quest.text)}</p><p class="quest-count" role="status">${quest.done} of ${quest.need}</p>`;
    },
  };
}
