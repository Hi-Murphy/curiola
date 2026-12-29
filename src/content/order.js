/** Sections sorted for display: by `order`, then by id. Works on plain JSON objects. */
export const sectionsInOrder = (sections) =>
  Object.values(sections).sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
