/**
 * Under the thing (spec §8): ↻ Spin · the toy · 🔍 Look inside, plus the toy's meter and a drag hint.
 * A toy may also have a second button (the Tree's Water), be held down (the Mountain's Push!),
 * come with a slider (the Rainbow's sun), or be three choices instead of one button (an animal's Feed it, Hide it).
 * Hidden until a thing scene is on stage.
 */
const HOLD_CLICK_MS = 500;      // a click this soon after a hold ends belongs to that hold
const SLIDER_TO = 0.75;         // from here on the slider reads as its far word (the Rainbow's BEHIND)

const toyButton = (act) => `<button type="button" class="ctl toy" data-act="${act}" hidden><span class="toy-icon" aria-hidden="true"></span> <span class="toy-label"></span></button>`;

export function createThingControls(container, {
  onSpin = () => {},
  onToy = () => {},
  onHold = () => {},
  onSlide = () => {},
  onInside = () => {},
  now = () => performance.now(),
} = {}) {
  const box = document.createElement('div');
  box.className = 'thing-controls';
  box.hidden = true;
  box.innerHTML = `<button type="button" class="ctl" data-act="spin"><span aria-hidden="true">↻</span> <span class="ctl-text">Spin</span></button>
${toyButton('toy')}
${toyButton('second')}
<span class="toy-choices" role="group" hidden>${[0, 1, 2].map((i) => `<button type="button" class="ctl toy choice" data-act="choice" data-place="${i}"><span class="toy-icon" aria-hidden="true"></span> <span class="toy-label"></span></button>`).join('')}</span>
<button type="button" class="ctl" data-act="inside" aria-pressed="false"><span aria-hidden="true">🔍</span> Look inside</button>
<span class="sr-only toy-announce" aria-live="polite"></span>`;
  const meter = document.createElement('div');
  meter.className = 'meter';
  meter.hidden = true;
  meter.setAttribute('role', 'progressbar');
  meter.setAttribute('aria-labelledby', 'thing-meter-label');
  meter.setAttribute('aria-valuemin', '0');
  meter.setAttribute('aria-valuemax', '100');
  meter.innerHTML = '<span class="meter-label" id="thing-meter-label"></span><span class="meter-track"><i></i></span>';
  const slider = document.createElement('div');
  slider.className = 'toy-slider';
  slider.hidden = true;
  slider.innerHTML = `<label class="slider-name" for="thing-slider"></label>
<span class="slider-end slider-from" aria-hidden="true"></span>
<input id="thing-slider" type="range" min="0" max="100" step="5" value="0">
<span class="slider-end slider-to" aria-hidden="true"></span>`;
  const hint = document.createElement('p');
  hint.className = 'spin-hint';
  hint.hidden = true;
  hint.textContent = '👆 Drag to spin';
  container.append(slider, box, meter, hint);   // the slider is above the buttons, so it tabs first

  const spin = box.querySelector('[data-act="spin"]');
  const toy = box.querySelector('[data-act="toy"]');
  const second = box.querySelector('[data-act="second"]');
  const inside = box.querySelector('[data-act="inside"]');
  const choiceBox = box.querySelector('.toy-choices');
  const choiceButtons = [...choiceBox.querySelectorAll('button')];
  const announce = box.querySelector('.toy-announce');
  const range = slider.querySelector('input');
  const fill = meter.querySelector('i');
  const actions = { spin: onSpin, toy: () => onToy('main'), second: () => onToy('second'), inside: onInside };
  actions.choice = (button) => onToy(Number(button.dataset.place));
  let hasToy = false;
  let hasSecond = false;
  let hasSlider = false;
  let hasChoices = false;
  let hasMeter = false;
  let holdMode = false;
  let holding = false;
  let heldAt = -Infinity;       // when the last hold ended
  let holdPointer = null;       // the finger that holds; a second finger must not end the hold
  let ends = { from: '', to: '' };
  let lastPercent = null;

  box.addEventListener('click', (event) => {
    const button = event.target.closest('[data-act]');
    if (!button || button.hidden) return;     // a captured pointerup can click a button that just hid
    // A held toy is played by holding; a click counts only when no hold came just before it (a screen reader's press).
    if (button === toy && holdMode && (holding || now() - heldAt < HOLD_CLICK_MS)) return;
    actions[button.dataset.act](button);
  });

  function startHold() {
    if (holding) return;
    holding = true;
    toy.classList.add('holding');
    onHold(true);
  }
  function endHold() {
    if (!holding) return;
    holding = false;
    holdPointer = null;
    heldAt = now();
    toy.classList.remove('holding');
    onHold(false);
  }
  const holdKey = (event) => event.key === ' ' || event.key === 'Enter';
  toy.addEventListener('pointerdown', (event) => {
    if (!holdMode || event.button !== 0) return;
    if (holding) return;
    if (event.pointerId !== undefined) {
      // keep the hold if the finger slides off; the capture may fail if the pointer is already gone
      try { toy.setPointerCapture?.(event.pointerId); } catch { /* the hold still starts */ }
    }
    startHold();
    holdPointer = event.pointerId;
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    toy.addEventListener(type, (event) => { if (event.pointerId === holdPointer) endHold(); });
  }
  toy.addEventListener('blur', () => endHold());
  toy.addEventListener('contextmenu', (event) => { if (holdMode) event.preventDefault(); });   // a long press must not open a menu
  toy.addEventListener('keydown', (event) => {
    if (!holdMode || !holdKey(event)) return;
    event.preventDefault();                 // the key itself is the hold, not a click
    if (!event.repeat) startHold();
  });
  toy.addEventListener('keyup', (event) => {
    if (!holdMode || !holdKey(event)) return;
    event.preventDefault();
    endHold();
  });

  function readSlider() {
    const value = Number(range.value) / 100;
    const words = value >= SLIDER_TO ? ends.to : ends.from;
    range.setAttribute('aria-valuetext', words);
    return value;
  }
  range.addEventListener('input', () => onSlide(readSlider()));

  function label(button, text) {
    if (!text) return;
    button.querySelector('.toy-icon').textContent = text.icon;
    button.querySelector('.toy-label').textContent = text.label;
  }

  return {
    element: box,
    /**
     * toy: { label, icon } or null; second: a second button { label, icon } or null; hold: the toy is held down;
     * slider: { label, from, to } or null; choices: three { label, icon } buttons instead of the toy button, or null;
     * meter: its name or null; spin: false hides Spin (nothing to spin with reduced motion).
     */
    show({ toy: toyText = null, second: secondText = null, hold = false, slider: sliderText = null, choices = null, meter: meterName = null, spin: canSpin = true } = {}) {
      endHold();
      spin.hidden = !canSpin;
      hasChoices = Boolean(choices?.length);
      choiceBox.setAttribute('aria-label', toyText?.label ?? 'Choices');
      if (hasChoices) this.setChoices(choices);
      hasToy = Boolean(toyText) && !hasChoices;
      hasSecond = hasToy && Boolean(secondText);
      hasSlider = hasToy && Boolean(sliderText);
      holdMode = hasToy && hold;
      hasMeter = Boolean(meterName);
      label(toy, toyText);
      label(second, secondText);
      announce.textContent = '';          // nothing left over from the last page
      toy.classList.toggle('hold', holdMode);
      if (sliderText) {
        ends = { from: sliderText.from, to: sliderText.to };
        slider.querySelector('.slider-name').textContent = sliderText.label;
        slider.querySelector('.slider-from').textContent = sliderText.from;
        slider.querySelector('.slider-to').textContent = sliderText.to;
      }
      range.value = '0';
      readSlider();
      meter.querySelector('.meter-label').textContent = meterName ?? '';
      box.hidden = false;
      hint.hidden = false;
      this.setMode('play');
      this.setMeter(0);
    },
    hide() {
      endHold();
      box.hidden = true;
      slider.hidden = true;
      meter.hidden = true;
      hint.hidden = true;
    },
    /** In Look inside the toy (its buttons, slider and meter) waits. */
    setMode(mode) {
      const looking = mode === 'inside';
      if (looking) endHold();
      inside.setAttribute('aria-pressed', String(looking));
      toy.hidden = !hasToy || looking;
      second.hidden = !hasSecond || looking;
      choiceBox.hidden = !hasChoices || looking;
      slider.hidden = !hasSlider || looking;
      meter.hidden = !hasMeter || looking;
    },
    setMeter(value) {
      const percent = Math.round(Math.min(1, Math.max(0, value)) * 100);
      if (percent === lastPercent) return;
      lastPercent = percent;
      meter.setAttribute('aria-valuenow', String(percent));
      fill.style.height = `${percent}%`;
    },
    /** The three choice buttons' words, in their order now ([{ label, icon }]). */
    setChoices(list) {
      choiceButtons.forEach((button, i) => {
        const was = button.querySelector('.toy-label').textContent;
        label(button, list[i]);
        // the focused button's new name is not read out after a shuffle, so say it (as relabel does)
        if (button === document.activeElement && list[i] && list[i].label !== was) announce.textContent = list[i].label;
      });
    },
    /** New words for the toy button, for a toy that moves through stages (the Rock's Break, Press, Heat). */
    relabel(text) {
      label(toy, text);
      if (text) announce.textContent = text.label;   // a focused button's new name is often not read out, so say it
    },
  };
}
