import * as THREE from 'three';

// GLSL twin of flattenPoint() in geo.js. Positions are in globe space.
const FLATTEN_GLSL = /* glsl */ `
uniform float uFlat;
uniform vec3 uCenter;
uniform float uReach;
uniform float uEarthR;
float flatWeight(vec3 p) {
  float a = acos(clamp(dot(normalize(p), uCenter), -1.0, 1.0));
  return uFlat * (1.0 - smoothstep(uReach, uReach * 1.8, a));
}
vec3 flattenPoint(vec3 p) {
  float r = length(p);
  vec3 d = p / r;
  float c = clamp(dot(d, uCenter), -1.0, 1.0);
  float a = acos(c);
  vec3 t = d - uCenter * c;
  float l = length(t);
  t = l > 1e-6 ? t / l : vec3(0.0);
  vec3 flatP = uCenter * r + t * a * uEarthR;
  return mix(p, flatP, flatWeight(p));
}
`;

/** Uniforms shared by every material that unrolls. uCenter is a unit vector in globe space. */
export function createFlattenUniforms(earthRadius) {
  return {
    uFlat: { value: 0 },
    uCenter: { value: new THREE.Vector3(0, 0, 1) },
    uReach: { value: 0.6 },
    uEarthR: { value: earthRadius },
  };
}

/** Patch a built-in material so its vertices follow the unroll. */
export function addFlatten(material, uniforms, key) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${FLATTEN_GLSL}`)
      .replace(
        '#include <beginnormal_vertex>',
        '#include <beginnormal_vertex>\nobjectNormal = normalize(mix(objectNormal, uCenter, flatWeight(position)));',
      )
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = flattenPoint(transformed);');
  };
  material.customProgramCacheKey = () => `flatten-${key}`;
  return material;
}
