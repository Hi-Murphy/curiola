// What Ola says (spec §11).
export const GREETINGS = Object.freeze({
  first: 'Hi, I’m Ola! Tap a place on Earth and we’ll fly there!',
  back: 'Welcome back! Where to next?',
});

/** Arriving on Earth: the first visit gets the intro and a glowing first place; later visits a short hello. */
export function earthGreeting(progress, sections) {
  if (!progress.firstTime('greet:earth')) return { intro: false, text: GREETINGS.back, glow: null };
  const first = sections.find((s) => s.realm === 'earth' && s.status === 'open');
  return { intro: true, text: GREETINGS.first, glow: first?.id ?? null };
}

export const soonText = (section) => `${section.name} is still under the clouds. Coming soon!`;

export const ISLAND_GREETINGS = Object.freeze({
  first: 'Tap anything you want to explore.',
  back: 'Where to next?',
});

export const ANIMAL_GREETINGS = Object.freeze({
  first: 'Animals live all over the world. Tap a place to see who lives there!',
  back: 'Welcome back! Who will you meet today?',
});

/** Landing on a section's island: the first time points at its first thing (spec §11). A habitats island has its own hello. */
export function islandGreeting(progress, section) {
  if (section.island?.kind === 'habitats') {
    return { text: progress.firstTime(`greet:${section.id}`) ? ANIMAL_GREETINGS.first : ANIMAL_GREETINGS.back, glow: null };
  }
  if (!progress.firstTime(`greet:${section.id}`)) return { text: ISLAND_GREETINGS.back, glow: null };
  return { text: ISLAND_GREETINGS.first, glow: section.things[0] ?? null };
}

/** What Ola says when Look inside opens. */
export const PEEK_INSIDE = 'Let’s peek inside! 👀';

/** What Ola says while travelling to a thing. */
export const travelText = (thing) => `Wheee! To the ${thing.name}!`;

export const QUEST_DONE = 'Quest done! You earned a golden feather 🪶';
export const FEATHER_FOUND = 'You found a golden feather! 🪶';

/** What Ola says when a search asks for the page you are on. */
export const HERE_ALREADY = 'We’re already here! 👋';
