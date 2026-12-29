/**
 * Under the thing (spec §8): ↻ Spin · the toy · 🔍 Look inside, plus the toy's meter and a drag hint.
 * Hidden until a thing scene is on stage.
 */
export function createThingControls(container, { onSpin = () => {}, onToy = () => {}, onInside = () => {} } = {}) {
  const box = document.createElement('div');
  box.className = 'thing-controls';
  box.hidden = true;
  box.innerHTML = `<button type="button" class="ctl" data-act="spin"><span aria-hidden="true">↻</span> Spin</button>
<button type="button" class="ctl toy" data-act="toy" hidden><span class="toy-icon" aria-hidden="true"></span> <span class="toy-label"></span></button>
<button type="button" class="ctl" data-act="inside" aria-pressed="false"><span aria-hidden="true">🔍</span> Look inside</button>`;
  const meter = document.createElement('div');
  meter.className = 'meter';
  meter.hidden = true;
  meter.setAttribute('role', 'progressbar');
  meter.setAttribute('aria-labelledby', 'thing-meter-label');
  meter.setAttribute('aria-valuemin', '0');
  meter.setAttribute('aria-valuemax', '100');
  meter.innerHTML = '<span class="meter-label" id="thing-meter-label"></span><span class="meter-track"><i></i></span>';
  const hint = document.createElement('p');
  hint.className = 'spin-hint';
  hint.hidden = true;
  hint.textContent = '👆 Drag to spin';
  container.append(box, meter, hint);

  const toy = box.querySelector('[data-act="toy"]');
  const inside = box.querySelector('[data-act="inside"]');
  const fill = meter.querySelector('i');
  const actions = { spin: onSpin, toy: onToy, inside: onInside };
  let hasToy = false;
  let hasMeter = false;
  let lastPercent = null;
  const spin = box.querySelector('[data-act="spin"]');
  box.addEventListener('click', (event) => {
    const button = event.target.closest('[data-act]');
    if (button) actions[button.dataset.act]();
  });

  return {
    element: box,
    /** toy: { label, icon } or null; meter: its name or null; spin: false hides Spin (nothing to spin with reduced motion). */
    show({ toy: toyText = null, meter: meterName = null, spin: canSpin = true } = {}) {
      spin.hidden = !canSpin;
      hasToy = Boolean(toyText);
      hasMeter = Boolean(meterName);
      if (toyText) {
        toy.querySelector('.toy-icon').textContent = toyText.icon;
        toy.querySelector('.toy-label').textContent = toyText.label;
      }
      meter.querySelector('.meter-label').textContent = meterName ?? '';
      box.hidden = false;
      hint.hidden = false;
      this.setMode('play');
      this.setMeter(0);
    },
    hide() {
      box.hidden = true;
      meter.hidden = true;
      hint.hidden = true;
    },
    /** In Look inside the toy (and its meter) waits. */
    setMode(mode) {
      const looking = mode === 'inside';
      inside.setAttribute('aria-pressed', String(looking));
      toy.hidden = !hasToy || looking;
      meter.hidden = !hasMeter || looking;
    },
    setMeter(value) {
      const percent = Math.round(Math.min(1, Math.max(0, value)) * 100);
      if (percent === lastPercent) return;
      lastPercent = percent;
      meter.setAttribute('aria-valuenow', String(percent));
      fill.style.height = `${percent}%`;
    },
  };
}
