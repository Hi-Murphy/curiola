// Weather and time looks for island materials. Materials are tagged when built:
//   userData.snow      0..1  how far they whiten in snow
//   userData.rainGrey  true  clouds that turn grey in rain
//   userData.nightGlow { color, intensity }  emissive glow at night
// The first change remembers the original (softened) values, so turning a look off restores them exactly.
// Each look takes an amount from 0 to 1 (true and false work too), so sky changes can blend.
import * as THREE from 'three';
import { clamp01 } from '../core/trip.js';

const SNOW = new THREE.Color('#f3f7fb');
const RAIN = new THREE.Color('#9aa6b6');

/** Add look tags to a material and return it. */
export function tag(material, tags) {
  Object.assign(material.userData, tags);
  return material;
}

function eachMaterial(root, fn) {
  const seen = new Set();
  root.traverse((object) => {
    if (!object.isMesh) return;
    for (const material of [object.material].flat()) {
      if (material && !seen.has(material)) {
        seen.add(material);
        fn(material);
      }
    }
  });
}

const baseColor = (m) => (m.userData.baseColor ??= m.color.clone());

const GLOW = new THREE.Color();
const mix = (a, b, k) => (k <= 0 ? a : k >= 1 ? b : a + (b - a) * k);

/** A look's amount: 0..1, or true / false. */
export const amount = (on) => (typeof on === 'number' ? clamp01(on) : on ? 1 : 0);

/**
 * Snow for a vertex-coloured material (its colour is white, so the snow tag cannot whiten it):
 * its shader mixes the surface toward snow by `strength` × the snow amount. Returns the material.
 */
export function paintSnow(material, strength) {
  const uniform = { value: 0 };
  material.userData.paintSnow = { strength, uniform };
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uPaintSnow = uniform;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uPaintSnow;')
      .replace('#include <color_fragment>', `#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(${SNOW.r.toFixed(3)}, ${SNOW.g.toFixed(3)}, ${SNOW.b.toFixed(3)}), uPaintSnow);`);
  };
  material.customProgramCacheKey = () => 'paint-snow';
  return material;
}

export function setSnow(root, on) {
  const k = amount(on);
  eachMaterial(root, (m) => {
    const painted = m.userData.paintSnow;
    if (painted) painted.uniform.value = painted.strength * k;
    if (m.userData.snow === undefined) return;
    m.color.copy(baseColor(m)).lerp(SNOW, m.userData.snow * k);
  });
}

export function setRainGrey(root, on) {
  const k = amount(on);
  eachMaterial(root, (m) => {
    if (!m.userData.rainGrey) return;
    m.color.copy(baseColor(m)).lerp(RAIN, 0.75 * k);
  });
}

export function setNightGlow(root, on) {
  const k = amount(on);
  eachMaterial(root, (m) => {
    const glow = m.userData.nightGlow;
    if (!glow) return;
    const day = (m.userData.dayGlow ??= { color: m.emissive.clone(), intensity: m.emissiveIntensity });
    m.emissive.copy(day.color).lerp(GLOW.set(glow.color), k);
    m.emissiveIntensity = mix(day.intensity, glow.intensity, k);
  });
}
