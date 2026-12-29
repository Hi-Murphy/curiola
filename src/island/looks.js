// Weather and time looks for island materials. Materials are tagged when built:
//   userData.snow      0..1  how far they whiten in snow
//   userData.rainGrey  true  clouds that turn grey in rain
//   userData.nightGlow { color, intensity }  emissive glow at night
// The first change remembers the original (softened) values, so turning a look off restores them exactly.
import * as THREE from 'three';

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

export function setSnow(root, on) {
  eachMaterial(root, (m) => {
    if (m.userData.snow === undefined) return;
    m.color.copy(baseColor(m)).lerp(SNOW, on ? m.userData.snow : 0);
  });
}

export function setRainGrey(root, on) {
  eachMaterial(root, (m) => {
    if (!m.userData.rainGrey) return;
    m.color.copy(baseColor(m));
    if (on) m.color.lerp(RAIN, 0.75);
  });
}

export function setNightGlow(root, on) {
  eachMaterial(root, (m) => {
    const glow = m.userData.nightGlow;
    if (!glow) return;
    m.userData.dayGlow ??= { color: m.emissive.clone(), intensity: m.emissiveIntensity };
    if (on) {
      m.emissive.set(glow.color);
      m.emissiveIntensity = glow.intensity;
    } else {
      m.emissive.copy(m.userData.dayGlow.color);
      m.emissiveIntensity = m.userData.dayGlow.intensity;
    }
  });
}
