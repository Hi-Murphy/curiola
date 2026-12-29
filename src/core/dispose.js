/** Free the GPU resources (geometries, materials, textures) under `root`, once each. */
export function disposeObject(root) {
  const done = new Set();
  const once = (resource) => {
    if (!resource || done.has(resource)) return false;
    done.add(resource);
    return true;
  };
  root.traverse((object) => {
    if (object.isLight) object.dispose?.();
    if (object.isInstancedMesh) object.dispose();
    if (once(object.geometry)) object.geometry.dispose();
    for (const material of [object.material].flat()) {
      if (!once(material)) continue;
      for (const value of Object.values(material)) {
        if (value?.isTexture && once(value)) value.dispose();
      }
      material.dispose();
    }
  });
}
