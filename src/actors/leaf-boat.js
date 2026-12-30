// Leaf boat, approved model (docs/prototypes/boat.js). Front = +z, built at Ola's scale.
import * as THREE from 'three';
import { mergeByMaterial } from '../core/merge.js';
import { soften } from '../core/soften.js';

const ss = THREE.MathUtils.smoothstep;

// One look for every piece (two-sided, like the leaf), so the whole boat merges into one mesh.
const look = (extra) => new THREE.MeshStandardMaterial({ roughness: 0.6, side: THREE.DoubleSide, ...extra });

// Leaf boat: a big curled leaf as the hull (front = +z), curly stem at the back,
// twig mast with a small pennant. Built at Ola's scale (Ola ~1.15 tall).
function buildLeafBoat() {
  const g = new THREE.Group();
  const L = 1.5, W = 0.68, NU = 110, NV = 30;
  const pos = [], col = [], idx = [];
  const base = new THREE.Color(0x58b85a), edge = new THREE.Color(0x3a8f3f), rib = new THREE.Color(0xa6e07e), c = new THREE.Color();
  for (let i = 0; i <= NU; i++) {
    const u = -1 + (2 * i) / NU;
    const w = W * Math.pow(Math.max(0, 1 - u * u), 0.75);
    for (let j = 0; j <= NV; j++) {
      const v = -1 + (2 * j) / NV;
      const x = v * w, z = u * L;
      const y = 0.4 * Math.pow(Math.abs(v), 1.8) * (0.55 + 0.45 * (1 - u * u)) + 0.28 * Math.pow(Math.abs(u), 3);
      pos.push(x, y, z);
      const ax = Math.abs(x);
      const midrib = 1 - ss(ax, 0.012, 0.03);
      const vein = ss(Math.cos((z - ax * 0.9) * 13), 0.9, 1) * ss(ax, 0.03, 0.06) * (1 - ss(Math.abs(v), 0.8, 0.95));
      c.copy(base).lerp(edge, ss(Math.abs(v), 0.75, 1)).lerp(rib, Math.max(midrib, vein * 0.7));
      col.push(c.r, c.g, c.b);
    }
  }
  for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) {
    const a = i * (NV + 1) + j, b = a + NV + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx); geo.computeVertexNormals();
  const hull = new THREE.Mesh(geo, look({ vertexColors: true }));
  g.add(hull);
  // curly stem at the back
  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.28, -L), new THREE.Vector3(0, 0.42, -L - 0.12), new THREE.Vector3(0, 0.62, -L - 0.08),
    new THREE.Vector3(0, 0.66, -L + 0.04), new THREE.Vector3(0, 0.56, -L + 0.06)]);
  const stem = new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 40, 0.035, 10), look({ color: 0x7a9a3a }));
  g.add(stem);
  // twig mast + pennant, near the front
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.032, 1.3, 10), look({ color: 0x8a5a34 }));
  mast.position.set(0, 0.6, -0.75); g.add(mast);
  const flag = new THREE.Shape(); flag.moveTo(0, 0); flag.quadraticCurveTo(0.22, -0.02, 0.38, -0.09); flag.lineTo(0, -0.2); flag.closePath();
  const pennant = new THREE.Mesh(new THREE.ShapeGeometry(flag, 12), look({ color: 0xff7a45 }));
  pennant.position.set(0, 1.22, -0.75); pennant.rotation.y = Math.PI / 2 + 0.3; g.add(pennant);
  return g;
}

/** Build the Nature section's leaf boat: one mesh (softened first, because its colours move into the vertices). */
export function createLeafBoat() {
  const boat = mergeByMaterial(soften(buildLeafBoat()), { shadows: true, paint: true });
  boat.name = 'LeafBoat';
  return boat;
}
