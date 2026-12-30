// Shared pieces for the thing toys: materials, the block a cut-away stands on, flat shapes for the cut face,
// bursts for a toy's done moment, and dots that flow along a path.
import * as THREE from 'three';
import { softenColor } from '../core/soften.js';

export const GROUND = 0.08;                                            // top of the cut block's grass
export const OLA_ON_BLOCK = Object.freeze(new THREE.Vector3(-1.65, GROUND, -0.6));    // Ola in a cut-away: on the block, behind the cut, on the left (frozen: shared, so `.clone()` it)
export const REST_SECONDS = 1.5;                                       // a toy ignores restarting presses this long after it finishes, so a quick extra tap can't undo the cheer
const FACE_Z = 0.004;                                                  // flat shapes sit just in front of the cut face

export const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, flatShading: true, ...extra });
export const put = (mesh, x, y, z) => {
  mesh.position.set(x, y, z);
  return mesh;
};

/** Ease `value` toward `target`, a little more each frame (frame-rate independent). */
export const approach = (value, target, dt, rate = 8) => value + (target - value) * (1 - Math.exp(-rate * dt));

/** 0 → 1 with a small overshoot, for things that pop into view. */
export function pop(k) {
  const x = Math.min(1, Math.max(0, k)) - 1;
  return 1 + 2.70158 * x ** 3 + 1.70158 * x ** 2;
}

/** Let a toy's pieces cast shadows on the plinth, like the island models do. */
export function castShadows(root) {
  root.traverse((o) => {
    if (o.isMesh) o.castShadow = true;
  });
  return root;
}

/** The block of island under a cut-away: grass on top, three soil layers, cut at z = 0 (the cut face looks down +z). */
export function cutBlock({ width = 4.2, depth = 2.4 } = {}) {
  const g = new THREE.Group();
  g.name = 'CutBlock';
  ['#c9a58e', '#9c6f58', '#b8865f'].forEach((color, i) => {
    g.add(put(new THREE.Mesh(new THREE.BoxGeometry(width, 0.45, depth), mat(color)), 0, -0.225 - i * 0.45, -depth / 2));
  });
  g.add(put(new THREE.Mesh(new THREE.BoxGeometry(width, GROUND, depth), mat('#9fd486')), 0, GROUND / 2, -depth / 2));
  return g;
}

/** A flat shape on the cut face, from [x, y] points, `z` in front of the face. */
export function flat(points, color, z = FACE_Z) {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  return put(new THREE.Mesh(new THREE.ShapeGeometry(shape), mat(color)), 0, 0, z);
}

/** An empty, hidden mesh: a stand-in that is safe to add to a group. */
function hiddenMesh(color, z) {
  const mesh = put(new THREE.Mesh(new THREE.BufferGeometry(), mat(color)), 0, 0, z);
  mesh.visible = false;
  return mesh;
}

/** A flat strip `width` wide from [x, y] point a to b on the cut face: a root, a thread, a beam of light. */
export function strip(a, b, width, color, z = FACE_Z * 2) {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (length === 0) return hiddenMesh(color, z);   // no direction to widen, so nothing to draw (and no divide by zero)
  const nx = (-(b[1] - a[1]) / length) * (width / 2);
  const ny = ((b[0] - a[0]) / length) * (width / 2);
  return flat([[a[0] + nx, a[1] + ny], [a[0] - nx, a[1] - ny], [b[0] - nx, b[1] - ny], [b[0] + nx, b[1] + ny]], color, z);
}

/**
 * A burst of little pieces for a toy's moment (snow, spores, sparkles, water): one instanced mesh, hidden until start().
 * Pieces fly out from a point, `rise` up and `spread` sideways, fall with `gravity`, never go below the ground,
 * and shrink away at the end. `floor` is the height they stop at (pass GROUND in a cut-away). Colours get the palette
 * softening unless the burst glows. With `calm`, a third of them, slower, for a shorter time.
 */
export function createBurst({ name, count, colors, size = 0.05, rise = 1.5, spread = 0.8, gravity = 3, seconds = 1.5, glow = false, floor = 0.03, rand = Math.random }) {
  const mesh = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(size, 0),
    mat('#ffffff', glow ? { emissive: '#ffffff', emissiveIntensity: 0.35 } : {}),
    count,
  );
  mesh.name = name;
  mesh.visible = false;
  mesh.frustumCulled = false;                 // the pieces fly outside the mesh's bounds
  const palette = colors.map((c) => (glow ? new THREE.Color(c) : softenColor(new THREE.Color(c))));   // models are softened too
  for (let i = 0; i < count; i++) mesh.setColorAt(i, palette[i % palette.length]);
  const flights = Array.from({ length: count }, () => ({ velocity: new THREE.Vector3(), spin: 0 }));
  const from = new THREE.Vector3();
  const dummy = new THREE.Object3D();
  let live = null;                            // { t, seconds, count } while running

  function pose() {
    const { t, seconds: length, count: shown } = live;
    const shrink = Math.max(1e-3, 1 - Math.max(0, (t - length * 0.7) / (length * 0.3)));
    for (let i = 0; i < shown; i++) {
      const { velocity, spin } = flights[i];
      dummy.position.set(
        from.x + velocity.x * t,
        Math.max(floor, from.y + velocity.y * t - 0.5 * gravity * t * t),
        from.z + velocity.z * t,
      );
      dummy.rotation.set(spin * t, spin * t * 0.7, 0);
      dummy.scale.setScalar(shrink);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }

  return {
    mesh,
    get running() { return live !== null; },
    start(at, { calm = false } = {}) {
      from.copy(at);
      const pace = calm ? 0.5 : 1;
      for (const flight of flights) {
        const angle = rand() * Math.PI * 2;
        const out = (0.3 + rand() * 0.7) * spread * pace;
        flight.velocity.set(Math.cos(angle) * out, (0.5 + rand() * 0.5) * rise * pace, Math.sin(angle) * out);
        flight.spin = rand() * 6;
      }
      live = { t: 0, seconds: seconds * (calm ? 0.6 : 1), count: calm ? Math.max(1, Math.round(count / 3)) : count };
      mesh.count = live.count;
      mesh.visible = true;
      pose();
    },
    update(dt) {
      if (!live) return;
      live.t += dt;
      if (live.t >= live.seconds) {
        live = null;
        mesh.visible = false;
        return;
      }
      pose();
    },
  };
}

const wrap = (k) => ((k % 1) + 1) % 1;   // into [0, 1), even for negative k
/**
 * Rain: thin drops falling from `top` to `floor` over an area ([x0, x1, z0, z1]), again and again. Hidden until
 * the toy shows it; call pose(time, pace) each frame while it rains (a smaller pace falls slower).
 */
export function createRain({ count = 40, area = [-0.5, 0.5, -0.4, 0.4], top = 2, floor = 0.03, color = '#8fc6f0', rand = Math.random } = {}) {
  const drop = new THREE.BoxGeometry(0.018, 0.14, 0.018);
  drop.translate(0, 0.07, 0);                 // a drop's position is its foot, so it lands on the floor and does not sink in
  const mesh = new THREE.InstancedMesh(drop, mat(color, { roughness: 0.3 }), count);
  mesh.name = 'Rain';
  mesh.visible = false;
  mesh.frustumCulled = false;                 // the drops fall outside the mesh's bounds
  const [x0, x1, z0, z1] = area;
  const drops = Array.from({ length: count }, () => ({ x: x0 + rand() * (x1 - x0), z: z0 + rand() * (z1 - z0), phase: rand(), speed: 0.9 + rand() * 0.4 }));
  const dummy = new THREE.Object3D();
  const rain = {
    mesh,
    pose(time, pace = 1) {
      drops.forEach((d, i) => {
        const k = wrap(time * d.speed * pace + d.phase);
        dummy.position.set(d.x, floor + (top - floor) * (1 - k), d.z);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
  rain.pose(0);
  return rain;
}

/** Dots that run along a path of [x, y, z] points again and again, to show something flowing. Evenly spaced and still with `still`. */
export function flowDots(path, { count = 4, color = '#ffffff', size = 0.05, speed = 0.5 } = {}) {
  const line = new THREE.CurvePath();
  for (let i = 1; i < path.length; i++) {
    const from = new THREE.Vector3(...path[i - 1]);
    const to = new THREE.Vector3(...path[i]);
    if (from.distanceTo(to) > 0) line.add(new THREE.LineCurve3(from, to));   // a zero-length piece would make positions NaN
  }
  const start = new THREE.Vector3(...(path[0] ?? [0, 0, 0]));              // where dots wait if the path has no length at all
  const group = new THREE.Group();
  const geometry = new THREE.SphereGeometry(size, 8, 6);
  const material = mat(color, { emissive: color, emissiveIntensity: 0.4 });
  const dots = [];
  for (let i = 0; i < count; i++) {
    const dot = new THREE.Mesh(geometry, material);
    group.add(dot);
    dots.push(dot);
  }
  const flow = {
    group,
    update(time, still = false) {
      dots.forEach((dot, i) => {
        const k = still ? (i + 0.5) / count : wrap(time * speed + (i + 0.5) / count);   // same start as still, so nothing jumps
        if (line.curves.length) line.getPointAt(k, dot.position);
        else dot.position.copy(start);
      });
    },
  };
  flow.update(0, true);
  return flow;
}
