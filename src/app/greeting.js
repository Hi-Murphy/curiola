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
