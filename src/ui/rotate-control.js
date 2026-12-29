/** ⟲ compass ⟳ — turns the island 90° at a time (spec §7). Hidden until a scene can turn. */
export function createRotateControl(container, { onTurn }) {
  const box = document.createElement('div');
  box.className = 'rot';
  box.hidden = true;
  box.innerHTML = `<button type="button" class="rot-btn" data-turn="-90" aria-label="Turn the island left">⟲</button>
<span class="compass" aria-hidden="true"><i></i><b>N</b></span>
<button type="button" class="rot-btn" data-turn="90" aria-label="Turn the island right">⟳</button>`;
  box.addEventListener('click', (event) => {
    const button = event.target.closest('[data-turn]');
    if (button) onTurn(Number(button.dataset.turn));
  });
  container.append(box);
  const needle = box.querySelector('.compass i');

  return {
    element: box,
    show(on) {
      box.hidden = !on;
    },
    setHeading(degrees) {
      needle.style.transform = `rotate(${Math.round(degrees)}deg)`;
    },
  };
}
