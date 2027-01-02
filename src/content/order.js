/** Sections sorted for display: by `order`, then by id. Works on plain JSON objects. */
export const sectionsInOrder = (sections) =>
  Object.values(sections).sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));

/** A section's things: its `things`, or on a habitats island every habitat's animals, in habitat order. */
export const thingsOf = (section) => (section.island?.kind === 'habitats'
  ? section.island.habitats.flatMap((h) => h.animals)
  : section.things);
