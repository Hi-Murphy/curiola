// Weather and time of day for the island (spec §7). Time sits on a little arc, like the sun's path.
import { WEATHERS, TIMES, DEFAULT_SKY } from '../island/sky.js';

const ICONS = { morning: '🌅', day: '☀️', sunset: '🌇', night: '🌙', sun: '☀️', rain: '🌧️', snow: '❄️' };
const NAMES = { morning: 'Morning', day: 'Day', sunset: 'Sunset', night: 'Night', sun: 'Sunny', rain: 'Rain', snow: 'Snow' };
// The four times sit on an ellipse (centre 102,78; radii 80,52) at 180°, 120°, 60°, 0°: button left/top = centre − 22.
const ARC = [[0, 56], [40, 11], [120, 11], [160, 56]];
const RING = `<svg class="sky-ring" viewBox="0 0 204 100" width="204" height="100" aria-hidden="true" focusable="false">
  <defs><linearGradient id="sky-ring-gradient" x1="22" y1="0" x2="182" y2="0" gradientUnits="userSpaceOnUse">
    <stop offset="0" stop-color="#f7c9a0"/><stop offset="0.33" stop-color="#9fd4ec"/><stop offset="0.66" stop-color="#f0a98e"/><stop offset="1" stop-color="#4a5490"/>
  </linearGradient></defs>
  <path d="M22 78 A80 52 0 0 1 182 78" fill="none" stroke="url(#sky-ring-gradient)" stroke-width="8" stroke-linecap="round" opacity="0.8"/>
</svg>`;

export function createSkyControl(container, { onChange }) {
  const box = document.createElement('div');
  box.className = 'sky-control';
  box.hidden = true;
  const timeButtons = TIMES.map((t, i) =>
    `<button type="button" class="sky-btn" data-time="${t}" aria-pressed="false" aria-label="${NAMES[t]}" style="left:${ARC[i][0]}px;top:${ARC[i][1]}px">${ICONS[t]}</button>`).join('');
  const weatherButtons = WEATHERS.map((w) =>
    `<button type="button" class="sky-btn" data-weather="${w}" aria-pressed="false" aria-label="${NAMES[w]}">${ICONS[w]}</button>`).join('');
  box.innerHTML = `<button type="button" class="sky-toggle" aria-expanded="false" aria-label="Weather and time">🌤️</button>
<div class="sky-panel">
  <div class="sky-group" role="group" aria-label="Time of day"><span class="sky-title">Time</span><div class="sky-arc">${RING}${timeButtons}</div></div>
  <div class="sky-group" role="group" aria-label="Weather"><span class="sky-title">Weather</span><div class="sky-row">${weatherButtons}</div></div>
</div>`;
  container.append(box);

  let sky = { ...DEFAULT_SKY };
  const toggle = box.querySelector('.sky-toggle');

  function render() {
    for (const b of box.querySelectorAll('[data-time]')) b.setAttribute('aria-pressed', String(b.dataset.time === sky.time));
    for (const b of box.querySelectorAll('[data-weather]')) b.setAttribute('aria-pressed', String(b.dataset.weather === sky.weather));
  }

  box.addEventListener('click', (event) => {
    if (event.target.closest('.sky-toggle')) {
      const open = !box.classList.contains('open');
      box.classList.toggle('open', open);
      toggle.setAttribute('aria-expanded', String(open));
      return;
    }
    const b = event.target.closest('[data-time], [data-weather]');
    if (!b) return;
    sky = b.dataset.time ? { ...sky, time: b.dataset.time } : { ...sky, weather: b.dataset.weather };
    render();
    onChange({ ...sky });
  });

  render();
  return {
    element: box,
    show(on) {
      box.hidden = !on;
    },
    set(next) {
      sky = { weather: next.weather, time: next.time };
      render();
    },
  };
}
