/** Ola's speech bubble. role="status" makes screen readers read it politely (spec §15). */
const TAIL = { right: 0.22, left: 0.78 };

export function createBubble(container, { setTimer = setTimeout, clearTimer = clearTimeout } = {}) {
  const el = document.createElement('p');
  el.className = 'bubble is-hidden docked';
  el.setAttribute('role', 'status');
  container.append(el);
  let timer = null;
  let spot = null; // the point the bubble sits above (after clamping), or null when docked
  let tail = TAIL.right; // how far along the bubble its tail sits: it opens to the right of Ola, or to her left
  const hide = () => el.classList.add('is-hidden');

  return {
    element: el,
    say(text, { seconds = 7 } = {}) {
      clearTimer(timer);
      el.textContent = text;
      el.classList.remove('is-hidden');
      timer = seconds ? setTimer(hide, seconds * 1000) : null;
    },
    hide() {
      clearTimer(timer);
      hide();
    },
    /** Where the bubble is over the stage ({ left, top, right, bottom }), or null when hidden. */
    rect() {
      if (el.classList.contains('is-hidden')) return null;
      if (!spot) {   // docked in the corner, where the stylesheet puts it
        const left = el.offsetLeft, top = el.offsetTop;
        return { left, top, right: left + el.offsetWidth, bottom: top + el.offsetHeight };
      }
      const left = spot.x - el.offsetWidth * tail;
      const bottom = spot.y - 2;   // 10px above Ola's head, less the 7px tail (and a pixel of air)
      return { left, top: bottom - el.offsetHeight, right: left + el.offsetWidth, bottom };
    },
    /**
     * Sit above a screen point (Ola's head), or dock in the corner without one.
     * The bubble opens to the right of the point, or to its left when the point says `side: 'left'`; if that side runs
     * into one of the `avoid` boxes (cards and buttons over the stage) and the other does not, it opens the other way.
     */
    place(point, { avoid = [] } = {}) {
      const narrow = container.clientWidth > 0 && container.clientWidth < 600;
      if (!point?.visible || narrow) {
        el.classList.add('docked');
        el.classList.remove('to-left');
        el.style.transform = '';
        spot = null;
        return;
      }
      el.classList.remove('docked');
      const w = el.offsetWidth;
      const anchorX = (at) => {
        const x = Math.max(point.x, 8 + w * at);
        return at === TAIL.left && container.clientWidth > 0 ? Math.min(x, container.clientWidth - 8 - w * (1 - at)) : x;
      };
      const hits = (at) => {
        const left = anchorX(at) - w * at, bottom = point.y - 2, top = bottom - el.offsetHeight;
        return avoid.some((b) => left < b.right && left + w > b.left && top < b.bottom && bottom > b.top);
      };
      const asked = point.side === 'left' ? TAIL.left : TAIL.right;
      const other = asked === TAIL.left ? TAIL.right : TAIL.left;
      tail = hits(asked) && !hits(other) ? other : asked;
      el.classList.toggle('to-left', tail === TAIL.left);
      const x = anchorX(tail);
      spot = { x, y: point.y };
      el.style.transform = `translate(${Math.round(x)}px, ${Math.round(point.y)}px) translate(-${tail * 100}%, calc(-100% - 10px))`;
    },
  };
}
