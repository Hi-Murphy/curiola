import * as THREE from 'three';

const v = new THREE.Vector3();

/**
 * World anchors → stage pixels. anchors: [{ id, position: Vector3, visible }].
 * The camera's world matrix must be current.
 */
export function projectAnchors(anchors, camera, { width, height }) {
  return anchors.map(({ id, position, visible }) => {
    v.copy(position).project(camera);
    const inFront = v.z > -1 && v.z < 1;
    return { id, x: ((v.x + 1) / 2) * width, y: ((1 - v.y) / 2) * height, visible: visible && inFront };
  });
}
