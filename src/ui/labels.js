// HTML labels over the 3D world (spec §15: real buttons and links, reachable by Tab).

const UP = 0.6;   // moving up costs less than other ways: labels stack upwards, away from the thing they name

const covers = (rect, p, gap) =>
  rect.left < p.right + gap && rect.right > p.left - gap && rect.top < p.bottom + gap && rect.bottom > p.top - gap;

/** Slide a box up until it covers none of `placed` (each step clears a box for good, so this ends). */
function slideUp(rect, placed, gap) {
  for (let hit = placed.find((p) => covers(rect, p, gap)); hit; hit = placed.find((p) => covers(rect, p, gap))) {
    const dy = hit.top - gap - rect.bottom;
    rect = { ...rect, top: rect.top + dy, bottom: rect.bottom + dy };
  }
  return rect;
}

/** The nearest spot for `start` that covers none of `placed` and stays inside `bounds`: beside, above or below the boxes in its way. */
function nearestFree(start, placed, gap, bounds) {
  if (!placed.some((p) => covers(start, p, gap))) return start;
  const w = start.right - start.left, h = start.bottom - start.top;
  const lefts = [start.left, ...placed.flatMap((p) => [p.right + gap, p.left - gap - w])].filter((x) => x >= gap && x + w <= bounds.width - gap);
  const tops = [start.top, ...placed.flatMap((p) => [p.bottom + gap, p.top - gap - h])].filter((y) => y >= gap && y + h <= bounds.height - gap);
  const spots = [];
  for (const left of lefts) {
    for (const top of tops) {
      const dy = top - start.top;
      spots.push({ left, top, cost: Math.abs(left - start.left) + (dy < 0 ? -dy * UP : dy) });
    }
  }
  spots.sort((a, b) => a.cost - b.cost);
  for (const { left, top } of spots) {
    const rect = { left, top, right: left + w, bottom: top + h };
    if (!placed.some((p) => covers(rect, p, gap))) return rect;
  }
  return slideUp(start, placed, gap);   // no room anywhere: up, as before
}

/**
 * Move overlapping labels so none cover another, or a fixed box (Ola's bubble, the quest card, buttons: { left, top, right, bottom }).
 * Boxes are anchored at their bottom centre: { x, y, w, h } in pixels. Returns an offset { dx, dy } per box:
 * the nearest free spot inside `bounds`, going up when that is about as near.
 */
export function deoverlap(boxes, gap = 4, fixed = [], bounds = { width: Infinity, height: Infinity }) {
  const order = boxes.map((_, i) => i).sort((a, b) => boxes[b].y - boxes[a].y);
  const offsets = boxes.map(() => ({ dx: 0, dy: 0 }));
  const placed = [...fixed];
  for (const i of order) {
    const b = boxes[i];
    const start = { left: b.x - b.w / 2, right: b.x + b.w / 2, top: b.y - b.h, bottom: b.y };
    const rect = nearestFree(start, placed, gap, bounds);
    offsets[i] = { dx: rect.left - start.left, dy: rect.top - start.top };
    placed.push(rect);
  }
  return offsets;
}

function makeTag(item, onSoon, onFocus, onFeather, onAnimal) {
  let el;
  if (item.kind === 'open' || item.kind === 'thing' || item.kind === 'pin' || (item.kind === 'animal' && item.href)) {
    el = document.createElement('a');
    el.href = item.href;
  } else if (item.kind === 'animal' || item.kind === 'peek') {
    el = document.createElement('button');
    el.type = 'button';
    el.addEventListener('click', () => onAnimal(item.id));
  } else if (item.kind === 'soon') {
    el = document.createElement('button');
    el.type = 'button';
    el.addEventListener('click', () => onSoon(item.id));
  } else if (item.kind === 'feather') {
    el = document.createElement('button');
    el.type = 'button';
    el.setAttribute('aria-label', item.label);
    el.addEventListener('click', () => onFeather(item.id));
  } else if (item.kind === 'step') {
    el = document.createElement('span');
    el.setAttribute('aria-hidden', 'true');   // the same steps are in the facts
  } else {
    el = document.createElement('span');
  }
  el.className = `tag ${item.kind}`;
  el.dataset.id = item.id;
  el.textContent = item.text;
  if (item.label && (item.kind === 'pin' || item.kind === 'peek')) el.setAttribute('aria-label', item.label);
  if (item.kind === 'pin') {               // the emoji, with the name sliding out on hover and focus
    const icon = document.createElement('span');
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = item.text;
    const name = document.createElement('span');
    name.className = 'pin-name';
    name.setAttribute('aria-hidden', 'true');
    name.textContent = item.label;
    el.replaceChildren(icon, name);
  }
  if (item.kind === 'step') {
    const number = document.createElement('i');
    number.textContent = String(item.n);
    el.prepend(number);
    if (!item.text) el.classList.add('number');   // just the number (an animal's Look inside: the words are beside the stage)
  }
  if (item.found) {
    el.classList.add('found');
    el.textContent = `★ ${item.text}`;
  }
  if (item.kind === 'soon') {
    const small = document.createElement('small');
    small.textContent = 'soon';
    el.append(' ', small);
  }
  el.classList.add('away');
  if (item.kind !== 'fog' && item.kind !== 'step') {
    // A press focuses the label too, but turning the world then would slide it out from
    // under the pointer and lose the click. Only keyboard focus turns the world.
    let pressed = false;
    el.addEventListener('pointerdown', () => { pressed = true; });
    el.addEventListener('click', () => { pressed = false; });
    el.addEventListener('focus', () => { if (!pressed) onFocus(item.id); });
    el.addEventListener('blur', () => { pressed = false; onFocus(null); });
  }
  return el;
}

/**
 * Labels inside `container`. set(items) builds them ({ id, kind: open|thing|pin|soon|fog|feather|animal|peek|step, text, href?, label?, found? });
 * things, open places and habitat pins are links; a found thing or animal gets a ★ and the `found` class.
 * An animal with a page (href) is a link too; 👀 tags (and animals without one) are buttons: onAnimal(id) fires on a press.
 * place(points) moves them each frame (points: { id, x, y, visible } in stage pixels).
 * `place(points, { avoid })` keeps labels out of the `avoid` boxes (the bubble and the buttons over the stage).
 * Labels that are not visible from here get the `away` class (faded, but still reachable by Tab);
 * the focused label is never away. onFocus(id) fires when a label gets focus, onFocus(null) when it loses it.
 */
export function createLabels(container, { onSoon = () => {}, onFocus = () => {}, onFeather = () => {}, onAnimal = () => {} } = {}) {
  const root = document.createElement('div');
  root.className = 'tags';
  container.append(root);
  let entries = new Map();

  return {
    element: root,
    set(items) {
      // Rebuilding drops focus and glow, so remember them and put them back.
      const focused = root.contains(document.activeElement) ? document.activeElement.dataset.id : null;
      const glowing = [...entries].filter(([, { el }]) => el.classList.contains('glow')).map(([id]) => id);
      root.replaceChildren();
      entries = new Map();
      for (const item of items) {
        const el = makeTag(item, onSoon, onFocus, onFeather, onAnimal);
        root.append(el);
        entries.set(item.id, { el, w: 0, h: 0, away: true });
      }
      for (const id of glowing) entries.get(id)?.el.classList.add('glow');
      if (focused !== null) {
        const target = entries.get(focused)?.el ?? root.querySelector('a, button');
        target?.focus({ preventScroll: true });
      }
    },
    place(points, { avoid = [] } = {}) {
      const shown = [];
      for (const p of points) {
        const entry = entries.get(p.id);
        if (!entry) continue;
        const away = !p.visible && document.activeElement !== entry.el;
        if (entry.away !== away) {
          entry.el.classList.toggle('away', away);
          entry.away = away;
        }
        if (!p.visible) continue;
        if (!entry.w) {
          const name = entry.el.querySelector('.pin-name');   // a pin measured while its name shows is still placed by the icon alone
          const nameW = name ? name.offsetWidth + (parseFloat(getComputedStyle(name).marginLeft) || 0) : 0;
          entry.w = entry.el.offsetWidth - nameW;
          entry.h = entry.el.offsetHeight;
        }
        shown.push({ entry, x: p.x, y: p.y });
      }
      const lefts = shown.map(({ entry, x }) => {
        const left = Math.round(x - entry.w / 2);
        return root.clientWidth > 0 ? Math.max(4, Math.min(left, root.clientWidth - entry.w - 4)) : left;
      });
      const bounds = { width: root.clientWidth || Infinity, height: root.clientHeight || Infinity };
      const offsets = deoverlap(shown.map(({ entry, y }, i) => ({ x: lefts[i] + entry.w / 2, y: y - (entry.h ? 8 : 0), w: entry.w, h: entry.h })), 4, avoid, bounds);
      shown.forEach(({ entry, y }, i) => {
        const left = Math.round(lefts[i] + offsets[i].dx);
        const top = Math.max(4, Math.round(y - entry.h - (entry.h ? 8 : 0) + offsets[i].dy));
        entry.el.style.transform = `translate(${left}px, ${top}px)`;
      });
    },
    glow(id, on = true) {
      entries.get(id)?.el.classList.toggle('glow', on);
    },
  };
}
