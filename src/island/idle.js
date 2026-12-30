// Idle motion for the island things (Part 3c): small loops so the island feels alive.
// Moving parts are tagged in models.js (userData.motion and its settings); materials can
// pulse (lava) or shimmer (the rainbow's bands, in a shader). Every loop is a function of time, so nothing drifts.
import { SEA_Y } from './shape.js';

// The whale sits a little low so its rim never leaves the sea.
const whaleBob = (t) => -0.04 + Math.sin(t * 0.9) * 0.04;

const MOTIONS = {
  // rises from the crater, grows, and fades out at the top
  smoke(p, t) {
    const k = (t / 3 + p.userData.phase) % 1;
    p.position.set(0.25 * k, 1.7 + 1.1 * k, 0);
    p.scale.setScalar((0.8 + 0.7 * k) * Math.min(1, (1 - k) * 4, k * 8));
  },
  // flies round `center`, flapping (a negative y scale flips the V: wings down)
  circle(p, t) {
    const { center, radius, speed } = p.userData;
    const a = t * speed;
    p.position.set(center[0] + Math.cos(a) * radius, center[1] + Math.sin(t * 1.3) * 0.05, center[2] + Math.sin(a) * radius);
    p.rotation.y = -a;
    const s = Math.sin(t * 9);
    p.scale.y = Math.sign(s || 1) * Math.max(Math.abs(s), 0.05);
  },
  sway(p, t) {
    p.rotation.z = Math.sin(t * 1.3 + p.userData.seed) * 0.05;
    p.rotation.x = Math.sin(t * 1.1 + p.userData.seed * 2) * 0.03;
  },
  breathe(p, t) {
    const s = Math.sin(t * 1.8 + p.userData.seed) * 0.05;
    p.scale.set(1 - s / 2, 1 + s, 1 - s / 2);
  },
  spin(p, t) {
    p.rotation.y = t * 0.35;
    p.position.y = 0.02 + Math.sin(t * 1.5) * 0.02;
  },
  // a figure of eight over `center`, facing where it goes, wings opening and closing
  flutter(p, t) {
    const { center, radius, speed, seed } = p.userData;
    const a = t * speed + seed;
    p.position.set(center[0] + Math.sin(a) * radius, center[1] + Math.sin(a * 3) * 0.1, center[2] + Math.sin(2 * a) * radius * 0.6);
    p.rotation.y = Math.atan2(Math.cos(a), 1.2 * Math.cos(2 * a));
    p.scale.x = 0.25 + 0.75 * Math.abs(Math.sin(t * 14));
  },
  drift(p, t) {
    p.position.set(Math.sin(t * 0.35) * 0.25, Math.sin(t * 0.9) * 0.06, 0);
  },
  surface(p, t) {
    p.position.y = SEA_Y + whaleBob(t);
    p.rotation.z = Math.sin(t * 0.9 + 0.8) * 0.03;
  },
  // a puff every 4 s, riding the whale's bob
  spout(p, t) {
    p.position.y = SEA_Y + 0.3 + whaleBob(t);
    const k = (t / 4) % 1;
    p.scale.setScalar(Math.max(k < 0.3 ? Math.sin((k / 0.3) * Math.PI) : 0, 1e-3));
  },
  wave(p, t) {
    const s = Math.sin(t * 1.6 + p.userData.phase);
    p.position.y = SEA_Y + s * 0.03;
    p.scale.x = 1 + s * 0.1;
  },
};

/**
 * Rainbow bands in one mesh (vertex colours, and a `band` number per vertex): each band glows softly in turn.
 * createIdle finds the material by its `shimmer` uniforms and moves the glow.
 */
export function shimmerBands(material) {
  const uniforms = { uShimmerTime: { value: 0 }, uShimmerOn: { value: 0 } };
  material.userData.shimmer = uniforms;
  material.vertexColors = true;                  // the shader reads vColor
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float band;\nvarying float vBand;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBand = band;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uShimmerTime;\nuniform float uShimmerOn;\nvarying float vBand;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
totalEmissiveRadiance += vColor.rgb * uShimmerOn * 0.14 * (0.5 + 0.5 * sin(uShimmerTime * 2.2 - vBand * 0.7));`);
  };
  material.customProgramCacheKey = () => 'shimmer-bands';
  return material;
}

/**
 * Finds the moving parts and glowing materials under `roots` (the thing models).
 * update(time) poses them all for that time in seconds; reset() puts everything back as built.
 * @param rand random 0..1, so neighbours do not move in step
 */
export function createIdle(roots, { rand = Math.random } = {}) {
  const parts = [];
  const pulses = [];
  const shimmers = [];
  const seen = new Set();
  const built = new Map();   // part → its pose as built
  const glow = new Map();    // pulse material → its built emissiveIntensity
  for (const root of roots) {
    root.traverse((o) => {
      if (MOTIONS[o.userData.motion]) {
        o.userData.seed ??= rand() * Math.PI * 2;
        parts.push(o);
        built.set(o, { position: o.position.clone(), quaternion: o.quaternion.clone(), scale: o.scale.clone() });
      }
      if (!o.isMesh) return;
      for (const material of [o.material].flat()) {   // a mesh may have one material per face group
        if (seen.has(material)) continue;
        seen.add(material);
        if (material.userData.pulse) {
          pulses.push(material);
          glow.set(material, material.emissiveIntensity);
        }
        if (material.userData.shimmer) shimmers.push(material.userData.shimmer);
      }
    });
  }
  return {
    reset() {
      for (const [p, pose] of built) {
        p.position.copy(pose.position);
        p.quaternion.copy(pose.quaternion);
        p.scale.copy(pose.scale);
      }
      for (const [m, intensity] of glow) m.emissiveIntensity = intensity;
      for (const s of shimmers) s.uShimmerOn.value = 0;
    },
    update(time) {
      for (const p of parts) MOTIONS[p.userData.motion](p, time);
      for (const m of pulses) {
        const { min, max, speed } = m.userData.pulse;
        m.emissiveIntensity = min + (max - min) * (0.5 + 0.5 * Math.sin(time * speed));
      }
      for (const s of shimmers) {
        s.uShimmerTime.value = time;
        s.uShimmerOn.value = 1;
      }
    },
  };
}
