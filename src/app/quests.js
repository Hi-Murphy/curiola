// Ola's quests and the hidden golden feathers (spec §7). Pure rules over section data + progress.

/** True when a quest or feather condition ({ weather?, time? }) holds for the sky. No condition = always. */
export function matchesWhen(when, sky) {
  if (!when) return true;
  return (!when.weather || when.weather === sky.weather) && (!when.time || when.time === sky.time);
}

export const questFeather = (quest) => `quest:${quest.id}`;
export const islandFeather = (feather) => `island:${feather.id}`;
const need = (quest) => quest.count ?? quest.things.length;

/** The first quest whose feather is not earned yet, or null. One quest at a time. */
export function activeQuest(section, progress) {
  return (section.quests ?? []).find((quest) => !progress.hasFeather(questFeather(quest))) ?? null;
}

export function questProgress(quest, progress) {
  const done = progress.questSteps(quest.id).filter((slug) => quest.things.includes(slug)).length;
  return { done: Math.min(done, need(quest)), need: need(quest) };
}

/**
 * A thing page was opened under `sky`. It counts toward the active quest when the thing is listed
 * and the weather and time match. Finishing the quest earns its feather.
 */
export function recordVisit({ section, slug, sky, progress }) {
  const quest = activeQuest(section, progress);
  if (!quest || !quest.things.includes(slug) || !matchesWhen(quest.when, sky)) return { quest, step: false, completed: false };
  const step = progress.questStep(quest.id, slug);
  const completed = questProgress(quest, progress).done >= need(quest) && progress.addFeather(questFeather(quest));
  return { quest, step, completed };
}

/** Hidden feathers to show right now: not found yet, and their weather/time matches. */
export function visibleFeathers(section, sky, found) {
  return (section.feathers ?? []).filter((f) => !found.includes(islandFeather(f)) && matchesWhen(f.when, sky));
}
