const softened = new WeakSet();

/**
 * Palette pass for 3D materials (spec §3): saturation × 0.8, lightness +8% of the
 * remaining room. Glowing (emissive) materials are left alone. Each material once.
 */
export function soften(root, { saturation = 0.8, lift = 0.08 } = {}) {
  const hsl = {};
  root.traverse((object) => {
    if (!object.isMesh) return;
    for (const material of [object.material].flat()) {
      if (!material?.color || softened.has(material)) continue;
      if (material.emissive && material.emissive.getHex() !== 0) continue;
      material.color.getHSL(hsl);
      material.color.setHSL(hsl.h, hsl.s * saturation, hsl.l + (1 - hsl.l) * lift);
      softened.add(material);
    }
  });
  return root;
}
