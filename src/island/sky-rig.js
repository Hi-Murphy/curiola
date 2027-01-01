// An island's sky (Parts 3c, 5a): the lights, the falling weather, night, and the eased change between skies.
// Both islands use it; each brings its own weather and any looks of its own (Nature's lantern and glowing water).
import * as THREE from 'three';
import { DEFAULT_SKY, skyLook } from './sky.js';
import { setSnow, setRainGrey } from './looks.js';
import { createSkyBlend } from './sky-blend.js';
import { disposeObject } from '../core/dispose.js';

/**
 * @param scene gets the lights
 * @param world gets the weather, and is snowed on and greyed by rain
 * @param night the island's night (createNight)
 * @param start the sky to ease from at first (set() still has to be called with it)
 * @param makeWeather weather kind → a weather effect for this island, or null
 * @param paint the island's own looks for a sky state, which may be part-way between two skies
 */
export function createSkyRig({ scene, world, night, start = DEFAULT_SKY, makeWeather, paint = () => {} }) {
  const hemi = new THREE.HemisphereLight('#ffffff', '#cfe0cf', 1.3);
  const sun = new THREE.DirectionalLight('#fff1dc', 2.2);
  sun.position.set(6, 10, 4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 0.5, far: 60 });
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.02;
  scene.add(hemi, sun);

  let sky = { ...DEFAULT_SKY };
  let weather = null;
  let weatherKind = 'sun';                          // which weather `weather` was built for
  let leaving = null;                               // { effect, kind }: the last weather, fading out
  const blend = createSkyBlend(start);

  function dropLeaving() {
    if (!leaving) return;
    world.remove(leaving.effect.group);
    disposeObject(leaving.effect.group);
    leaving = null;
  }

  /** Lights and looks for a sky state. */
  function paintLook(state) {
    hemi.color.set(state.hemi.sky);
    hemi.groundColor.set(state.hemi.ground);
    hemi.intensity = state.hemi.intensity;
    sun.color.set(state.sun.color);
    sun.intensity = state.sun.intensity;
    sun.position.set(...state.sun.position);
    setSnow(world, state.snow);
    setRainGrey(world, state.rain);
    paint(state);
    night.setAmount(state.night, state.night * (1 - state.rain - state.snow));
    weather?.setAmount(state[weatherKind]);
    leaving?.effect.setAmount(state[leaving.kind]);
  }

  return {
    get sky() { return { ...sky }; },
    get colors() {
      const { top, bottom } = skyLook(sky);
      return { top, bottom };
    },
    /** The look right now, part-way between skies while one eases in. */
    get state() { return blend.state; },
    /** Change the sky: new weather starts at once, lights and looks ease (or jump, `instant`). Returns the sky before. */
    set(next, { instant = false } = {}) {
      const before = sky;
      sky = { weather: next.weather, time: next.time };
      if (sky.weather !== weatherKind) {               // time-only changes keep the particles falling
        const back = leaving?.kind === sky.weather ? leaving.effect : null;   // changed back before it had gone
        if (!back) dropLeaving();
        leaving = weather ? { effect: weather, kind: weatherKind } : null;
        weatherKind = sky.weather;
        weather = back ?? makeWeather(sky.weather);
        if (weather && !back) world.add(weather.group);
      }
      blend.set(sky, { instant });
      if (instant) dropLeaving();
      paintLook(blend.state);
      return before;
    },
    /** Ease on by `dt`. `still` (reduced motion) lands a change at once. */
    step(dt, still) {
      const landNow = still && blend.blending;         // reduced motion came on mid-blend: land now
      if (landNow) blend.set(sky, { instant: true });
      if (landNow || blend.step(dt)) {
        paintLook(blend.state);
        if (!blend.blending) dropLeaving();
      }
    },
    /** The weather falls and the night twinkles (not with reduced motion). */
    animate(dt, time) {
      weather?.update(dt, time);
      leaving?.effect.update(dt, time);
      if (night.group.visible) night.update(dt, time);
    },
  };
}
