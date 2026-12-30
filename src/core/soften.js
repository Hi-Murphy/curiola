const softened = new WeakSet();

/** The same palette pass for one colour, for colours a toy sets while it plays. Changes and returns `color`. */
export function softenColor(color, { saturation = 0.8, lift = 0.08 } = {}) {
  const hsl = color.getHSL({});
  return color.setHSL(hsl.h, hsl.s * saturation, hsl.l + (1 - hsl.l) * lift);
}

/**
 * Palette pass for 3D materials (spec §3): saturation × 0.8, lightness +8% of the
 * remaining room. Glowing (emissive) materials are left alone. Each material once.
 */
export function soften(root, { saturation = 0.8, lift = 0.08 } = {}) {
  root.traverse((object) => {
    if (!object.isMesh) return;
    for (const material of [object.material].flat()) {
      if (!material?.color || softened.has(material)) continue;
      if (material.emissive && material.emissive.getHex() !== 0) continue;
      softenColor(material.color, { saturation, lift });
      softened.add(material);
    }
  });
  return root;
}
