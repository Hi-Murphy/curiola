// Idle motion for the island things (Part 3c): small loops so the island feels alive.
// Moving parts are tagged in models.js (userData.motion and its settings); materials can
// pulse (lava) or shimmer (rainbow bands). Every loop is a function of time, so nothing drifts.
import { SEA_Y } from './shape.js';

const MOTIONS = {
  // rises from the crater, grows, and fades out at the top
  smoke(p, t) {
    const k = (t / 3 + p.userData.phase) % 1;
    p.position.set(0.25 * k, 1.95 + 0.85 * k, 0);
    p.scale.setScalar((0.8 + 0.7 * k) * Math.min(1, (1 - k) * 4, k * 8));
  },
  // flies round `center`, flapping (a negative y scale flips the V: wings down)
  circle(p, t) {
    const { center, radius, speed } = p.userData;
    const a = t * speed;
    p.position.set(center[0] + Math.cos(a) * radius, center[1] + Math.sin(t * 1.3) * 0.05, center[2] + Math.sin(a) * radius);
    p.rotation.y = -a;
    p.scale.y = Math.sin(t * 9);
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
    p.position.y = SEA_Y + Math.sin(t * 0.9) * 0.05;
    p.rotation.z = Math.sin(t * 0.9 + 0.8) * 0.05;
  },
  // a puff every 4 s
  spout(p, t) {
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
 * Finds the moving parts and glowing materials under `roots` (the thing models).
 * update(time) poses them all for that time in seconds.
 * @param rand random 0..1, so neighbours do not move in step
 */
export function createIdle(roots, { rand = Math.random } = {}) {
  const parts = [];
  const pulses = [];
  const shimmers = [];
  const seen = new Set();
  for (const root of roots) {
    root.traverse((o) => {
      if (MOTIONS[o.userData.motion]) {
        o.userData.seed ??= rand() * Math.PI * 2;
        parts.push(o);
      }
      if (!o.isMesh || seen.has(o.material)) return;
      seen.add(o.material);
      if (o.material.userData.pulse) pulses.push(o.material);
      if (o.material.userData.shimmer !== undefined) {
        o.material.emissive.copy(o.material.color);
        o.material.emissiveIntensity = 0;
        shimmers.push(o.material);
      }
    });
  }
  return {
    update(time) {
      for (const p of parts) MOTIONS[p.userData.motion](p, time);
      for (const m of pulses) {
        const { min, max, speed } = m.userData.pulse;
        m.emissiveIntensity = min + (max - min) * (0.5 + 0.5 * Math.sin(time * speed));
      }
      for (const m of shimmers) m.emissiveIntensity = 0.14 * (0.5 + 0.5 * Math.sin(time * 2.2 - m.userData.shimmer * 0.7));
    },
  };
}
