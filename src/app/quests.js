// Ola's quests and the hidden golden feathers (spec §7). Pure rules over section data + progress.

/** True when a quest or feather condition ({ weather?, time? }) holds for the sky. No condition = always. */
export function matchesWhen(when, sky) {
  if (!when) return true;
  return (!when.weather || when.weather === sky.weather) && (!when.time || when.time === sky.time);
}

// Ids carry the section, so a second island can have its own "lantern" or quest.
export const questFeather = (section, quest) => `quest:${section.id}:${quest.id}`;
export const islandFeather = (section, feather) => `island:${section.id}:${feather.id}`;
const stepsKey = (section, quest) => `${section.id}:${quest.id}`;
const need = (quest) => quest.count ?? quest.things.length;

/** The first quest whose feather is not earned yet, or null. One quest at a time. */
export function activeQuest(section, progress) {
  return (section.quests ?? []).find((quest) => !progress.hasFeather(questFeather(section, quest))) ?? null;
}

export function questProgress(section, quest, progress) {
  const done = progress.questSteps(stepsKey(section, quest)).filter((slug) => quest.things.includes(slug)).length;
  return { done: Math.min(done, need(quest)), need: need(quest) };
}

/**
 * A thing page was opened under `sky`. It counts toward the active quest when the thing is listed
 * and the weather and time match. Finishing the quest earns its feather.
 */
export function recordVisit({ section, slug, sky, progress }) {
  const quest = activeQuest(section, progress);
  if (!quest || !quest.things.includes(slug) || !matchesWhen(quest.when, sky)) return { quest, step: false, completed: false };
  const step = progress.questStep(stepsKey(section, quest), slug);
  const completed = questProgress(section, quest, progress).done >= need(quest) && progress.addFeather(questFeather(section, quest));
  return { quest, step, completed };
}

/** Hidden feathers to show right now: not found yet, and their weather/time matches. */
export function visibleFeathers(section, sky, found) {
  return (section.feathers ?? []).filter((f) => !found.includes(islandFeather(section, f)) && matchesWhen(f.when, sky));
}
