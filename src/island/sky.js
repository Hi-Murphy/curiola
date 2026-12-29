// The island sky (spec §7): weather × time of day.
export const WEATHERS = Object.freeze(['sun', 'rain', 'snow']);
export const TIMES = Object.freeze(['morning', 'day', 'sunset', 'night']);
export const DEFAULT_SKY = Object.freeze({ weather: 'sun', time: 'day' });

export const isSky = (sky) => WEATHERS.includes(sky?.weather) && TIMES.includes(sky?.time);

// From the approved prototype (docs/prototypes/iso.html): soft, low-glare light for each time of day.
const PRESETS = {
  morning: { top: '#bfe1f0', bottom: '#fbe7d2', hemi: ['#fff4e6', '#d9cdb8', 1.25], sun: ['#ffe2c0', 2.0, [8, 6, 6]] },
  day: { top: '#a8d8ec', bottom: '#e8f4ee', hemi: ['#ffffff', '#cfe0cf', 1.3], sun: ['#fff1dc', 2.2, [6, 10, 4]] },
  sunset: { top: '#f3b49a', bottom: '#dcc8e8', hemi: ['#ffe2cc', '#b7a6d6', 1.45], sun: ['#ffb47a', 1.7, [9, 7, -2]] },
  night: { top: '#27314f', bottom: '#47507a', hemi: ['#9aa6d6', '#3a3f66', 1.15], sun: ['#c2ccff', 1.1, [-6, 9, 3]] },
};

/** Background colours and lights for a sky. */
export function skyLook({ weather, time }) {
  const preset = PRESETS[time];
  let { top, bottom } = preset;
  if (weather === 'rain') [top, bottom] = time === 'night' ? ['#202a40', '#3a4560'] : ['#9fb0c0', '#d3dbe0'];
  if (weather === 'snow' && time !== 'night') [top, bottom] = ['#c3d6e6', '#eef3f7'];
  return {
    top,
    bottom,
    hemi: { sky: preset.hemi[0], ground: preset.hemi[1], intensity: preset.hemi[2] },
    sun: { color: preset.sun[0], intensity: preset.sun[1] * (weather === 'rain' ? 0.55 : 1), position: [...preset.sun[2]] },
  };
}

export const SKY_LINES = Object.freeze({
  rain: 'Splash! Puddles everywhere 💧',
  snow: 'Brrr! Let’s build a snowman ⛄',
  morning: 'Good morning! ☀️',
  day: 'What a sunny day! ☀️',
  daytime: 'Daytime again! 🌤️',
  sunset: 'Look at the pink sky! 🌇',
  night: 'Shh… the island is sleeping. 🌙',
});

/** What Ola says after the sky changes: rain or snow if that changed, otherwise the time of day. */
export function skyLine(before, after) {
  if (after.weather !== before.weather && after.weather !== 'sun') return SKY_LINES[after.weather];
  if (after.time === 'day' && after.weather !== 'sun') return SKY_LINES.daytime;   // not "sunny" while it rains
  return SKY_LINES[after.time];
}
