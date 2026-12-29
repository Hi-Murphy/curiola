// The island sky (spec §7): weather × time of day.
export const WEATHERS = Object.freeze(['sun', 'rain', 'snow']);
export const TIMES = Object.freeze(['morning', 'day', 'sunset', 'night']);
export const DEFAULT_SKY = Object.freeze({ weather: 'sun', time: 'day' });

export const isSky = (sky) => WEATHERS.includes(sky?.weather) && TIMES.includes(sky?.time);
