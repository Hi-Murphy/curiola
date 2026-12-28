import * as THREE from 'three';

const mat = (color, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.85, ...extra });

function shadowy(obj) {
  obj.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return obj;
}

export function volcano() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 1.6, 1.8, 9, 3), mat(0x8a5a44));
  body.position.y = 0.9;
  const pos = body.geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    if (y > -0.85 && y < 0.85) { pos.setX(i, pos.getX(i) * (1 + (Math.sin(i * 7.1) * 0.08))); pos.setZ(i, pos.getZ(i) * (1 + Math.cos(i * 3.3) * 0.08)); }
  }
  body.geometry.computeVertexNormals();
  const lava = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.56, 0.08, 9), mat(0xff6a1a, { emissive: 0xff4a00, emissiveIntensity: 0.9 }));
  lava.position.y = 1.8;
  g.add(body, lava);
  // lava streams
  for (const a of [0.3, 2.4, 4.4]) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.1, 0.05), mat(0xff7a22, { emissive: 0xff5500, emissiveIntensity: 0.7 }));
    s.position.set(Math.cos(a) * 0.82, 1.25, Math.sin(a) * 0.82);
    s.lookAt(0, 1.25, 0); s.rotateX(-0.55);
    g.add(s);
  }
  // smoke puffs
  [[0, 2.25, 0, 0.32], [0.25, 2.65, 0.1, 0.26], [0.05, 3.0, -0.1, 0.2]].forEach(([x, y, z, r]) => {
    const p = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), mat(0xd9d4cf));
    p.position.set(x, y, z); g.add(p);
  });
  return shadowy(g);
}

export function tree(h = 1, color = 0x3fae5a) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.07 * h, 0.1 * h, 0.5 * h, 6), mat(0x7a4b2a));
  trunk.position.y = 0.25 * h;
  const c1 = new THREE.Mesh(new THREE.ConeGeometry(0.42 * h, 0.7 * h, 7), mat(color));
  c1.position.y = 0.75 * h;
  const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.32 * h, 0.55 * h, 7), mat(color));
  c2.position.y = 1.1 * h;
  g.add(trunk, c1, c2);
  return shadowy(g);
}

export function mountain() {
  const g = new THREE.Group();
  const m = new THREE.Mesh(new THREE.ConeGeometry(1.1, 2.0, 6), mat(0x7d8a99));
  m.position.y = 1.0;
  const snow = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.75, 6), mat(0xffffff));
  snow.position.y = 1.64;
  const m2 = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.3, 6), mat(0x6c7889));
  m2.position.set(0.8, 0.65, 0.3);
  g.add(m, snow, m2);
  return shadowy(g);
}

export function rainbow() {
  const g = new THREE.Group();
  [0xe9473f, 0xf59b2e, 0xf7d43c, 0x4cbf6b, 0x3e8ef0, 0x8a5cf0].forEach((c, i) => {
    const t = new THREE.Mesh(new THREE.TorusGeometry(1.2 - i * 0.12, 0.06, 6, 28, Math.PI), mat(c, { roughness: 0.5 }));
    g.add(t);
  });
  return shadowy(g);
}

export function cloud(scale = 1) {
  const g = new THREE.Group();
  [[0, 0, 0, 0.42], [0.42, -0.06, 0, 0.32], [-0.42, -0.08, 0.05, 0.3], [0.15, 0.22, 0, 0.3]].forEach(([x, y, z, r]) => {
    const p = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mat(0xffffff, { roughness: 1 }));
    p.position.set(x, y, z); g.add(p);
  });
  g.scale.setScalar(scale);
  return shadowy(g);
}

export function rock() {
  const g = new THREE.Group();
  const a = new THREE.Mesh(new THREE.DodecahedronGeometry(0.4, 0), mat(0x9a9590));
  a.position.y = 0.28; a.scale.set(1.2, 0.8, 1);
  const b = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), mat(0xb1aca6));
  b.position.set(0.45, 0.15, 0.1);
  g.add(a, b);
  return shadowy(g);
}

export function mushroom() {
  const g = new THREE.Group();
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.4, 8), mat(0xf4ead8));
  stem.position.y = 0.2;
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xe2463c));
  cap.position.y = 0.38;
  g.add(stem, cap);
  [[0.12, 0.6, 0.15], [-0.15, 0.58, 0.05], [0.02, 0.66, -0.15], [0.2, 0.52, -0.1]].forEach(([x, y, z]) => {
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 4), mat(0xffffff));
    d.position.set(x, y, z); g.add(d);
  });
  return shadowy(g);
}

export function crystal() {
  const g = new THREE.Group();
  [[0, 0.45, 0, 0.5, 0], [0.25, 0.3, 0.1, 0.32, 0.4], [-0.22, 0.28, 0.05, 0.3, -0.35]].forEach(([x, y, z, s, r]) => {
    const c = new THREE.Mesh(new THREE.OctahedronGeometry(s, 0), mat(0x9b7bff, { roughness: 0.25, metalness: 0.1, emissive: 0x3a1f99, emissiveIntensity: 0.35 }));
    c.scale.set(0.55, 1.4, 0.55); c.position.set(x, y, z); c.rotation.z = r;
    g.add(c);
  });
  return shadowy(g);
}

export function river() {
  const shape = new THREE.Shape();
  shape.moveTo(-0.15, 0);
  shape.bezierCurveTo(0.6, 0.8, -0.6, 1.6, 0.2, 2.6);
  shape.lineTo(0.55, 2.6);
  shape.bezierCurveTo(-0.25, 1.6, 0.95, 0.8, 0.2, 0);
  const m = new THREE.Mesh(new THREE.ShapeGeometry(shape, 20), mat(0x4fb3e8, { roughness: 0.3 }));
  m.rotation.x = -Math.PI / 2;
  m.receiveShadow = true;
  return m;
}

export function island() {
  const g = new THREE.Group();
  const top = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.0, 0.35, 14), mat(0x8fd16a));
  top.position.y = -0.17;
  const side = new THREE.Mesh(new THREE.CylinderGeometry(5.0, 3.6, 1.6, 14), mat(0xc79a6b));
  side.position.y = -1.15;
  const beach = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.6, 0.12, 14), mat(0xf3dca2));
  beach.position.y = -0.38;
  g.add(top, side, beach);
  return shadowy(g);
}

export function water() {
  const m = new THREE.Mesh(new THREE.CircleGeometry(40, 48), mat(0x5ec4f0, { roughness: 0.35 }));
  m.rotation.x = -Math.PI / 2; m.position.y = -0.45;
  m.receiveShadow = true;
  return m;
}

export function makeRenderer(canvas, w, h) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, alpha: true });
  r.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  r.setSize(w, h, false);
  r.shadowMap.enabled = true;
  r.shadowMap.type = THREE.PCFSoftShadowMap;
  r.toneMapping = THREE.ACESFilmicToneMapping;
  return r;
}

export function lights(scene) {
  scene.add(new THREE.HemisphereLight(0xffffff, 0xb7d7ff, 1.4));
  const sun = new THREE.DirectionalLight(0xfff2dd, 2.4);
  sun.position.set(6, 10, 5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8 });
  sun.shadow.bias = -0.0005;
  scene.add(sun);
}
