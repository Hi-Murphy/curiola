// HTML labels over the 3D world (spec §15: real buttons and links, reachable by Tab).

/**
 * Push overlapping labels up so none cover another, or a fixed box (Ola's bubble: { left, top, right, bottom }).
 * Boxes are anchored at their bottom centre: { x, y, w, h } in pixels. Returns a y offset (≤ 0) per box.
 */
export function deoverlap(boxes, gap = 4, fixed = []) {
  const order = boxes.map((_, i) => i).sort((a, b) => boxes[b].y - boxes[a].y);
  const offsets = boxes.map(() => 0);
  const placed = [...fixed];
  for (const i of order) {
    const b = boxes[i];
    let rect = { left: b.x - b.w / 2, right: b.x + b.w / 2, top: b.y - b.h, bottom: b.y };
    for (let tries = 0; tries < 6; tries++) {
      const hit = placed.find((p) =>
        rect.left < p.right + gap && rect.right > p.left - gap && rect.top < p.bottom + gap && rect.bottom > p.top - gap);
      if (!hit) break;
      const dy = rect.bottom - hit.top + gap;
      rect = { ...rect, top: rect.top - dy, bottom: rect.bottom - dy };
      offsets[i] -= dy;
    }
    placed.push(rect);
  }
  return offsets;
}

function makeTag(item, onSoon, onFocus, onFeather) {
  let el;
  if (item.kind === 'open' || item.kind === 'thing') {
    el = document.createElement('a');
    el.href = item.href;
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
  if (item.kind === 'step') {
    const number = document.createElement('i');
    number.textContent = String(item.n);
    el.prepend(number);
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
 * Labels inside `container`. set(items) builds them ({ id, kind: open|thing|soon|fog|feather|step, text, href?, found? });
 * things and open places are links; a found thing gets a ★ and the `found` class.
 * place(points) moves them each frame (points: { id, x, y, visible } in stage pixels).
 * `place(points, { avoid })` keeps labels out of the `avoid` boxes.
 * Labels that are not visible from here get the `away` class (faded, but still reachable by Tab);
 * the focused label is never away. onFocus(id) fires when a label gets focus, onFocus(null) when it loses it.
 */
export function createLabels(container, { onSoon = () => {}, onFocus = () => {}, onFeather = () => {} } = {}) {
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
        const el = makeTag(item, onSoon, onFocus, onFeather);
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
          entry.w = entry.el.offsetWidth;
          entry.h = entry.el.offsetHeight;
        }
        shown.push({ entry, x: p.x, y: p.y });
      }
      const lefts = shown.map(({ entry, x }) => {
        const left = Math.round(x - entry.w / 2);
        return root.clientWidth > 0 ? Math.max(4, Math.min(left, root.clientWidth - entry.w - 4)) : left;
      });
      const offsets = deoverlap(shown.map(({ entry, y }, i) => ({ x: lefts[i] + entry.w / 2, y: y - (entry.h ? 8 : 0), w: entry.w, h: entry.h })), 4, avoid);
      shown.forEach(({ entry, y }, i) => {
        const top = Math.max(4, Math.round(y - entry.h - (entry.h ? 8 : 0) + offsets[i]));
        entry.el.style.transform = `translate(${lefts[i]}px, ${top}px)`;
      });
    },
    glow(id, on = true) {
      entries.get(id)?.el.classList.toggle('glow', on);
    },
  };
}
