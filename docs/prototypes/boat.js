import * as THREE from 'three';

const ss = THREE.MathUtils.smoothstep;

// Leaf boat: a big curled leaf as the hull (front = +z), curly stem at the back,
// twig mast with a small pennant. Built at Ola's scale (Ola ~1.15 tall).
export function leafBoat() {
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
  const hull = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: THREE.DoubleSide }));
  hull.castShadow = hull.receiveShadow = true;
  g.add(hull);
  // curly stem at the back
  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.28, -L), new THREE.Vector3(0, 0.42, -L - 0.12), new THREE.Vector3(0, 0.62, -L - 0.08),
    new THREE.Vector3(0, 0.66, -L + 0.04), new THREE.Vector3(0, 0.56, -L + 0.06)]);
  const stem = new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 40, 0.035, 10), new THREE.MeshStandardMaterial({ color: 0x7a9a3a, roughness: 0.6 }));
  stem.castShadow = true; g.add(stem);
  // twig mast + pennant, near the front
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.032, 1.3, 10), new THREE.MeshStandardMaterial({ color: 0x8a5a34, roughness: 0.8 }));
  mast.position.set(0, 0.6, -0.75); mast.castShadow = true; g.add(mast);
  const flag = new THREE.Shape(); flag.moveTo(0, 0); flag.quadraticCurveTo(0.22, -0.02, 0.38, -0.09); flag.lineTo(0, -0.2); flag.closePath();
  const pennant = new THREE.Mesh(new THREE.ShapeGeometry(flag, 12), new THREE.MeshStandardMaterial({ color: 0xff7a45, roughness: 0.6, side: THREE.DoubleSide }));
  pennant.position.set(0, 1.22, -0.75); pennant.rotation.y = Math.PI / 2 + 0.3; pennant.castShadow = true; g.add(pennant);
  return g;
}

export function waves(size = 40, color = 0x5ec4f0) {
  const geo = new THREE.PlaneGeometry(size, size, 220, 220);
  geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    p.setY(i, 0.035 * Math.sin(x * 1.3 + z * 0.7) + 0.02 * Math.sin(z * 2.3 - x * 0.4));
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.22, metalness: 0.05 }));
  m.receiveShadow = true;
  return m;
}

// soft ripple rings + a little foam wake behind the boat
export function wake() {
  const g = new THREE.Group();
  [[1.0, 0.55], [1.35, 0.35], [1.7, 0.2]].forEach(([r, o]) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.025, 6, 64), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: o }));
    ring.rotation.x = Math.PI / 2; ring.scale.set(0.6, 1.25, 1); ring.position.y = 0.04;
    g.add(ring);
  });
  for (let k = 0; k < 14; k++) {
    const t = k / 14;
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.06 * (1 - t * 0.6), 10, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }));
    s.position.set((k % 2 ? 1 : -1) * (0.15 + t * 0.5), 0.03, -1.6 - t * 2.2);
    g.add(s);
  }
  return g;
}
