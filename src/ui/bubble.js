/** Ola's speech bubble. role="status" makes screen readers read it politely (spec §15). */
export function createBubble(container, { setTimer = setTimeout, clearTimer = clearTimeout } = {}) {
  const el = document.createElement('p');
  el.className = 'bubble is-hidden docked';
  el.setAttribute('role', 'status');
  container.append(el);
  let timer = null;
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
    /** Sit above a screen point (Ola's head), or dock in the corner without one. */
    place(point) {
      const narrow = container.clientWidth > 0 && container.clientWidth < 600;
      if (!point?.visible || narrow) {
        el.classList.add('docked');
        el.style.transform = '';
        return;
      }
      el.classList.remove('docked');
      const x = Math.max(point.x, 8 + el.offsetWidth * 0.22);
      el.style.transform = `translate(${Math.round(x)}px, ${Math.round(point.y)}px) translate(-22%, calc(-100% - 10px))`;
    },
  };
}
