import { describe, it, expect } from 'vitest';
import { WEATHERS, TIMES, DEFAULT_SKY, isSky, skyLook, skyLine, SKY_LINES } from '../../src/island/sky.js';

describe('island sky', () => {
  it('knows three weathers and four times, and starts on a sunny day', () => {
    expect(WEATHERS).toEqual(['sun', 'rain', 'snow']);
    expect(TIMES).toEqual(['morning', 'day', 'sunset', 'night']);
    expect(DEFAULT_SKY).toEqual({ weather: 'sun', time: 'day' });
    expect(isSky({ weather: 'rain', time: 'night' })).toBe(true);
    expect(isSky({ weather: 'fog', time: 'day' })).toBe(false);
  });

  it('gives every sky a background and lights', () => {
    for (const weather of WEATHERS) {
      for (const time of TIMES) {
        const look = skyLook({ weather, time });
        expect(look.top).toMatch(/^#[0-9a-f]{6}$/);
        expect(look.bottom).toMatch(/^#[0-9a-f]{6}$/);
        expect(look.hemi.intensity).toBeGreaterThan(0);
        expect(look.sun.position).toHaveLength(3);
      }
    }
  });

  it('dims the sun and greys the sky in the rain', () => {
    expect(skyLook({ weather: 'rain', time: 'day' }).sun.intensity).toBeCloseTo(skyLook({ weather: 'sun', time: 'day' }).sun.intensity * 0.55);
    expect(skyLook({ weather: 'rain', time: 'day' }).top).toBe('#9fb0c0');
  });

  it('keeps the night sky dark even in snow', () => {
    expect(skyLook({ weather: 'snow', time: 'night' }).top).toBe(skyLook({ weather: 'sun', time: 'night' }).top);
  });

  it('says a line about whatever changed', () => {
    expect(skyLine(DEFAULT_SKY, { weather: 'rain', time: 'day' })).toBe(SKY_LINES.rain);
    expect(skyLine(DEFAULT_SKY, { weather: 'sun', time: 'night' })).toBe(SKY_LINES.night);
    expect(skyLine({ weather: 'snow', time: 'day' }, { weather: 'sun', time: 'day' })).toBe(SKY_LINES.day);
    expect(skyLine({ weather: 'rain', time: 'night' }, { weather: 'rain', time: 'day' })).toBe(SKY_LINES.daytime);
    expect(skyLine({ weather: 'snow', time: 'sunset' }, { weather: 'snow', time: 'day' })).toBe('Daytime again! 🌤️');
    expect(SKY_LINES.snow).toBe('Brrr! Let’s build a snowman ⛄');
  });
});
