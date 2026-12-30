/** Ola's speech bubble. role="status" makes screen readers read it politely (spec §15). */
export function createBubble(container, { setTimer = setTimeout, clearTimer = clearTimeout } = {}) {
  const el = document.createElement('p');
  el.className = 'bubble is-hidden docked';
  el.setAttribute('role', 'status');
  container.append(el);
  let timer = null;
  let spot = null; // the point the bubble sits above (after clamping), or null when docked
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
      const left = spot.x - el.offsetWidth * 0.22;
      const bottom = spot.y - 2;   // 10px above Ola's head, less the 7px tail (and a pixel of air)
      return { left, top: bottom - el.offsetHeight, right: left + el.offsetWidth, bottom };
    },
    /** Sit above a screen point (Ola's head), or dock in the corner without one. */
    place(point) {
      const narrow = container.clientWidth > 0 && container.clientWidth < 600;
      if (!point?.visible || narrow) {
        el.classList.add('docked');
        el.style.transform = '';
        spot = null;
        return;
      }
      el.classList.remove('docked');
      const x = Math.max(point.x, 8 + el.offsetWidth * 0.22);
      spot = { x, y: point.y };
      el.style.transform = `translate(${Math.round(x)}px, ${Math.round(point.y)}px) translate(-22%, calc(-100% - 10px))`;
    },
  };
}
