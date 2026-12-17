// The stadium's light falloff: one cheap trick that makes the table a warm bright island in a darker
// stadium. The real floods are far away and high; one directional light cannot say "the middle of the pitch
// is brighter than the far stand". So every stadium material multiplies its colour by a falloff of its
// distance from the table (and its height), tinted cooler with distance. The people and the table are
// inside the island, so they are not touched. Lit materials only; lamps, boards and the screen are
// emitters and stay bright.
//
//   fallPatch(material) -> material     (adds the falloff to a Lambert or Basic material, shares FALL)
//   FALL                                the shared uniforms; look.js may nudge them (a roar brightens the stands)

import * as THREE from 'three';

export const FALL = {
  uFallNear: { value: 6 },          // inside this distance from the table: full light
  uFallFar: { value: 72 },          // past this: the least
  uFallMin: { value: 0.26 },        // what is left far away
  uFallHigh: { value: 0.78 },        // and up high (the roofs, the upper tier)
  uFallTint: { value: new THREE.Color(0.80, 0.90, 1.12) },   // far things go cool
};

export function fallPatch(mat) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, FALL);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vFallPos;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n  vFallPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vFallPos; uniform float uFallNear; uniform float uFallFar; uniform float uFallMin; uniform float uFallHigh; uniform vec3 uFallTint;')
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\n  { float fd = smoothstep(uFallNear, uFallFar, length(vFallPos.xz)); float fh = smoothstep(2.0, 30.0, vFallPos.y);\n    gl_FragColor.rgb *= mix(1.0, uFallMin, fd) * mix(1.0, uFallHigh, fh) * mix(vec3(1.0), uFallTint, fd); }');
  };
  mat.customProgramCacheKey = () => 'fall1';
  return mat;
}

// the same falloff as plain GLSL for the stadium's own shaders (crowd, players, flags), given a position in
// the stadium's frame
export const FALL_GLSL = /* glsl */`
  uniform float uFallNear; uniform float uFallFar; uniform float uFallMin; uniform float uFallHigh; uniform vec3 uFallTint;
  vec3 fallOf(vec3 p){ float fd = smoothstep(uFallNear, uFallFar, length(p.xz)); float fh = smoothstep(2.0, 30.0, p.y);
    return mix(vec3(1.0), uFallTint, fd) * mix(1.0, uFallMin, fd) * mix(1.0, uFallHigh, fh); }
`;

// The grass: the falloff plus a fine grain (smooth value noise, fading out with distance so it never shimmers) and the
// sheen of mown stripes: the stripes the mower bent away from you catch the lights and glow, more so the lower you look
// at them. Needs the grass texture's stripes (18 over the length) in the map.
export function grassPatch(mat, stripes = 18) {
  fallPatch(mat);
  const base = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh) => {
    base(sh);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        float gh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float gn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(gh(i), gh(i + vec2(1.0, 0.0)), f.x), mix(gh(i + vec2(0.0, 1.0)), gh(i + vec2(1.0, 1.0)), f.x), f.y); }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        { float dist = length(vFallPos.xz - cameraPosition.xz); float fade = 1.0 - smoothstep(6.0, 34.0, dist);
          float gr = gn(vFallPos.xz * 9.0) * 0.6 + gn(vFallPos.xz * 2.3 + 7.0) * 0.4;
          diffuseColor.rgb *= 1.0 + (gr - 0.5) * 0.34 * fade;
          float sp = mod(floor(vMapUv.y * ${stripes}.0), 2.0);
          float graz = 1.0 - abs(normalize(cameraPosition - vFallPos).y);
          diffuseColor.rgb *= 1.0 + sp * graz * graz * 0.55 - (1.0 - sp) * graz * 0.1; }`);
  };
  mat.customProgramCacheKey = () => 'grass1';
  return mat;
}
