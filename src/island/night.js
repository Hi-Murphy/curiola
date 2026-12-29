// Night on the island (spec §7): a glowing crystal, a dock lantern and fireflies.
// No point lights: they would recompile every material when night starts.
import * as THREE from 'three';
import { amount } from './looks.js';

let texture;
/** A soft white dot (32 × 32, alpha fades to the edge), made once in code. */
export function glowTexture() {
  if (texture) return texture;
  const size = 32;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const d = Math.hypot(x + 0.5 - size / 2, y + 0.5 - size / 2) / (size / 2);
      const i = (y * size + x) * 4;
      data[i] = data[i + 1] = data[i + 2] = 255;
      data[i + 3] = Math.round(255 * Math.max(0, 1 - d) ** 2);
    }
  }
  texture = new THREE.DataTexture(data, size, size);
  texture.magFilter = texture.minFilter = THREE.LinearFilter;   // DataTexture is nearest by default: blocky glows
  texture.needsUpdate = true;
  return texture;
}

export function glowSprite(color, size) {
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTexture(), color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  sprite.scale.setScalar(size);
  return sprite;
}

/** A lamp post at `spot` ({ x, z }), lit at night. */
export function createLantern(spot) {
  const group = new THREE.Group();
  group.name = 'Lantern';
  const wood = new THREE.MeshStandardMaterial({ color: '#8a5a3b', roughness: 0.8, flatShading: true });
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.55, 6), wood);
  post.position.y = 0.275;
  post.castShadow = true;
  const lamp = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.16, 0.12),
    new THREE.MeshStandardMaterial({ color: '#ffd08a', emissive: '#ffb45e', emissiveIntensity: 0 }),
  );
  lamp.name = 'Lamp';
  lamp.position.y = 0.63;
  const glow = glowSprite('#ffbe6e', 0.9);
  glow.name = 'Glow';
  glow.position.y = 0.63;
  glow.visible = false;
  group.add(post, lamp, glow);
  group.position.set(spot.x, 0, spot.z);
  let lit = 0;
  return {
    group,
    /** How lit, 0..1 (true and false work too). */
    setLit(on) {
      lit = amount(on);
      lamp.material.emissiveIntensity = 1.6 * lit;
      glow.material.opacity = lit;
      glow.visible = lit > 0;
    },
    /** A soft flicker while lit. */
    update(time) {
      if (lit <= 0) return;
      const flicker = 1 + Math.sin(time * 9) * 0.05 + Math.sin(time * 13.7) * 0.03;
      glow.scale.setScalar(0.9 * flicker);
      lamp.material.emissiveIntensity = 1.6 * lit * flicker;
    },
  };
}

function fireflies(rand, count) {
  const base = [];
  for (let made = 0; made < count;) {
    const p = new THREE.Vector3((rand() - 0.5) * 9.5, 0.25 + rand() * 1.1, (rand() - 0.5) * 9.5);
    if (p.length() > 5) continue;
    base.push(p);
    made++;
  }
  const geo = new THREE.BufferGeometry().setFromPoints(base);
  const points = new THREE.Points(geo, new THREE.PointsMaterial({
    color: '#f2ffa8', size: 12, sizeAttenuation: false, map: glowTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  points.name = 'Fireflies';
  return { points, base };
}

/** Night extras. `crystalAt` (optional) puts a soft purple glow around the crystal. */
export function createNight({ rand, crystalAt = null }) {
  const group = new THREE.Group();
  group.name = 'Night';
  const flies = fireflies(rand, 30);
  group.add(flies.points);
  let crystalGlow = null;
  if (crystalAt) {
    const glow = glowSprite('#a082ff', 2.2);
    crystalGlow = glow;
    glow.name = 'CrystalGlow';
    glow.position.copy(crystalAt);
    group.add(glow);
  }
  const pos = flies.points.geometry.attributes.position;
  return {
    group,
    /** How much night (0..1), and how many fireflies (they only come out when it is dry). */
    setAmount(glow, fireflies = glow) {
      group.visible = glow > 0;
      flies.points.material.opacity = fireflies;
      flies.points.visible = fireflies > 0;
      if (crystalGlow) crystalGlow.material.opacity = glow;
    },
    /** Back to the resting glow size (motion went off). */
    rest() {
      crystalGlow?.scale.setScalar(2.2);
    },
    update(dt, time) {
      flies.base.forEach((p, i) => {
        pos.setXYZ(i, p.x + Math.sin(time * 0.7 + i) * 0.25, p.y + Math.sin(time * 1.3 + i * 2) * 0.12, p.z + Math.cos(time * 0.6 + i) * 0.25);
      });
      pos.needsUpdate = true;
      crystalGlow?.scale.setScalar(2.2 * (1 + Math.sin(time * 1.6) * 0.08));
    },
  };
}
