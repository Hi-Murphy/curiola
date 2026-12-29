// The river flows (Part 3c): foam flecks drift from the spring down to the sea, in one instanced mesh.
import * as THREE from 'three';
import { SEA_Y, RIVER_Y } from './shape.js';

const SAMPLES = 256;
const UP = new THREE.Vector3(0, 1, 0);
const FLAT = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));

/**
 * @param river the river curve (waterways.river)
 * @param speed share of the river's length a fleck travels per second
 */
export function createRiverFlow(river, { rand = Math.random, count = 22, speed = 0.035 } = {}) {
  const mesh = new THREE.InstancedMesh(
    new THREE.CircleGeometry(0.05, 10),
    new THREE.MeshBasicMaterial({ color: '#f4fbff', transparent: true, opacity: 0.7, depthWrite: false }),
    count,
  );
  mesh.name = 'RiverFlow';
  mesh.frustumCulled = false;
  // Water runs from the spring to the coast: the end farther from the island's middle.
  const toSea = river.getPointAt(0).length() > river.getPointAt(1).length() ? -1 : 1;
  const flecks = Array.from({ length: count }, () => ({ t: rand(), side: (rand() - 0.5) * 0.4 }));
  // Points and directions along the river, looked up each frame (getTangentAt would allocate).
  const table = Array.from({ length: SAMPLES }, (_, i) => ({
    point: river.getPointAt(i / (SAMPLES - 1)),
    tangent: river.getTangentAt(i / (SAMPLES - 1)),
  }));
  const matrix = new THREE.Matrix4();
  const p = new THREE.Vector3();
  const yaw = new THREE.Quaternion();
  const turn = new THREE.Quaternion();
  const size = new THREE.Vector3();

  function update(time) {
    for (let i = 0; i < count; i++) {
      const f = flecks[i];
      const t = (((f.t + toSea * speed * time) % 1) + 1) % 1;
      const at = t * (SAMPLES - 1);
      const i0 = Math.floor(at);
      const i1 = Math.min(i0 + 1, SAMPLES - 1);
      const tangent = table[Math.round(at)].tangent;
      p.lerpVectors(table[i0].point, table[i1].point, at - i0);
      p.x -= tangent.z * f.side;
      p.z += tangent.x * f.side;
      p.y = THREE.MathUtils.clamp(p.y, SEA_Y + 0.01, RIVER_Y) + 0.012;
      yaw.setFromAxisAngle(UP, Math.atan2(-tangent.z, tangent.x));   // long side along the flow
      turn.copy(yaw).multiply(FLAT);
      const fade = Math.min(1, t * 12, (1 - t) * 12);                 // small at the spring and the mouth
      size.set(1.8 * fade + 1e-3, 0.6 * fade + 1e-3, 1);
      mesh.setMatrixAt(i, matrix.compose(p, turn, size));
    }
    mesh.instanceMatrix.needsUpdate = true;
  }
  update(0);
  return { mesh, update };
}
