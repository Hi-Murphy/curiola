export const ALTITUDES = Object.freeze([
  { id: 'space', icon: '🚀', label: 'Space' },
  { id: 'earth', icon: '🌍', label: 'Earth' },
  { id: 'sky', icon: '☁️', label: 'Sky' },
  { id: 'land', icon: '🌳', label: 'Land' },
]);

const BY_LEVEL = { earth: 'earth', section: 'land', habitat: 'land', thing: 'land' };

/** Altitude for a page level; null for pages without a world (list, 404). */
export const altitudeFor = (level) => BY_LEVEL[level] ?? null;

/** The always-visible "where am I" bar (spec §10). */
export function createAltitudeBar(container) {
  const list = document.createElement('ol');
  list.className = 'alt';
  list.setAttribute('aria-label', 'Where you are');
  for (const a of ALTITUDES) {
    const item = document.createElement('li');
    item.dataset.id = a.id;
    const icon = document.createElement('span');
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = a.icon;
    const label = document.createElement('span');
    label.className = 'alt-text';
    label.textContent = ` ${a.label}`;
    item.append(icon, label);
    list.append(item);
  }
  container.append(list);
  let current;

  return {
    element: list,
    set(id) {
      if (id === current) return;
      current = id;
      list.hidden = !id;
      for (const item of list.children) {
        if (item.dataset.id === id) item.setAttribute('aria-current', 'location');
        else item.removeAttribute('aria-current');
      }
    },
  };
}
