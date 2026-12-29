// Wind for the island decor (Part 3c): tagged foliage bends a little in its vertex shader,
// so the merged trees and bushes sway with no extra draw calls. Shadows stay still (too small to see).
export const wind = { value: 0 };   // seconds; the island scene moves it on every frame

/** Let a material sway: the higher a vertex is above the ground (y = 0), the further it moves. */
export function sway(material, strength) {
  material.userData.sway = strength;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uWind = wind;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uWind;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec4 windAt = modelMatrix * vec4(position, 1.0);
        float bend = ${strength.toFixed(4)} * max(position.y, 0.0) * max(position.y, 0.0);
        transformed.x += sin(uWind * 1.3 + windAt.x * 0.7 + windAt.z * 0.9) * bend;
        transformed.z += cos(uWind * 1.1 + windAt.x * 0.9 - windAt.z * 0.6) * bend * 0.6;`);
  };
  material.customProgramCacheKey = () => `sway:${strength}`;
  return material;
}
