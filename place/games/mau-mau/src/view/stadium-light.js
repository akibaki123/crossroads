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
  uAct: { value: new THREE.Vector4(0, 0, 0, 7) },   // (round 3) a chance: the light gathers round the ball (its x, z), how much of it (0..1), how wide (m); the rest of the stadium goes down a little
  uActW: { value: new THREE.Vector4(0, 0, 0, 7) },  // the same in the world's frame (the Lambert ones measure there; the bowl is turned with the seats)
  uFallTint: { value: new THREE.Color(0.80, 0.90, 1.12) },   // far things go cool
};

// (a chance: brighter round the ball, the rest a little down)
const ACT = (u, p) => `mix(1.0, 0.56 + 1.4 * exp(-dot(${p}.xz - ${u}.xy, ${p}.xz - ${u}.xy) / (2.0 * ${u}.w * ${u}.w)), ${u}.z)`;
export function fallPatch(mat) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, FALL);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vFallPos;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n  vFallPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vFallPos; uniform float uFallNear; uniform float uFallFar; uniform float uFallMin; uniform float uFallHigh; uniform vec3 uFallTint; uniform vec4 uActW;')
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>\n  { float fd = smoothstep(uFallNear, uFallFar, length(vFallPos.xz)); float fh = smoothstep(2.0, 30.0, vFallPos.y);\n    gl_FragColor.rgb *= mix(1.0, uFallMin, fd) * mix(1.0, uFallHigh, fh) * mix(vec3(1.0), uFallTint, fd) * ${ACT('uActW', 'vFallPos')}; }`);
  };
  mat.customProgramCacheKey = () => 'fall1';
  return mat;
}

// the same falloff as plain GLSL for the stadium's own shaders (crowd, players, flags), given a position in
// the stadium's frame
export const FALL_GLSL = /* glsl */`
  uniform float uFallNear; uniform float uFallFar; uniform float uFallMin; uniform float uFallHigh; uniform vec3 uFallTint; uniform vec4 uAct;
  vec3 fallOf(vec3 p){ float fd = smoothstep(uFallNear, uFallFar, length(p.xz)); float fh = smoothstep(2.0, 30.0, p.y);
    return mix(vec3(1.0), uFallTint, fd) * mix(1.0, uFallMin, fd) * mix(1.0, uFallHigh, fh) * ${ACT('uAct', 'p')}; }
`;

// The pitch, all in one shader (the looks round, 22 Dec): bands mown toward you and away (the one bent away from you shines), a faint cross mow,
// blades and clumps near the eye, mud in the goalmouths and where the chairs of the table have been dragged, dew that catches the lights, and the
// chalk: drawn from its distances, so its edge breaks on the grass and it stands a little proud of it (a dark lip on the shadow side).
//   turf({ L, W, GW, w, l }) -> a Lambert; .userData.u = { uTime, uDew }
import { canvasTex, rng } from './gfx.js';
export function turf(o) {
  // one small tiling picture: red the blades, green the clumps, blue the big patches
  const n = 256, tex = canvasTex(n, n, (x) => {
    const im = x.getImageData(0, 0, n, n), d = im.data; if (!d || !d.length) return;
    const lay = (g, sd) => { const r = rng(sd), v = Array.from({ length: g * g }, () => r()); return (i, j) => { const X = (i / n) * g, Y = (j / n) * g, a = Math.floor(X), b = Math.floor(Y), f = X - a, h = Y - b, F = f * f * (3 - 2 * f), H = h * h * (3 - 2 * h), at = (p, q) => v[((q + g) % g) * g + ((p + g) % g)]; return (at(a, b) * (1 - F) + at(a + 1, b) * F) * (1 - H) + (at(a, b + 1) * (1 - F) + at(a + 1, b + 1) * F) * H; }; };
    const a = lay(128, 3), a2 = lay(64, 4), b = lay(24, 5), b2 = lay(11, 6), c = lay(6, 7), c2 = lay(13, 8);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = (j * n + i) * 4; d[k] = 255 * (a(i, j) * 0.6 + a2(i, j) * 0.4); d[k + 1] = 255 * (b(i, j) * 0.55 + b2(i, j) * 0.45); d[k + 2] = 255 * (c(i, j) * 0.65 + c2(i, j) * 0.35); d[k + 3] = 255; }
    x.putImageData(im, 0, 0);
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.colorSpace = THREE.NoColorSpace; tex.anisotropy = 8;
  const mat = fallPatch(new THREE.MeshLambertMaterial({ map: tex })), base = mat.onBeforeCompile, u = { uTime: { value: 0 }, uDew: { value: 1 } }, F = (v) => v.toFixed(3);
  mat.userData.u = u;
  mat.onBeforeCompile = (sh) => {
    base(sh); Object.assign(sh.uniforms, u);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform float uTime; uniform float uDew;
        float hh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float seg(vec2 p, vec2 a, vec2 b){ vec2 d = abs(p - (a + b) * 0.5) - abs(b - a) * 0.5; return max(d.x, d.y); }
        // how far from the nearest line's middle (metres), on the quarter where x and z are positive
        float chalk(vec2 q){ vec2 p = abs(q); float W = ${F(o.W)}, L = ${F(o.L)};
          float d = min(max(abs(p.x - W), p.y - L), max(abs(p.y - L), p.x - W)); d = min(d, max(abs(q.y), p.x - W)); d = min(d, abs(length(q) - 9.15));
          vec2 g = vec2(p.x, L - p.y);                                                     // from the goal line inward
          float box = max(max(g.x - 17.5, g.y - 14.5), -g.y), six = max(max(g.x - 8.2, g.y - 4.8), -g.y); d = min(d, min(abs(box), abs(six)));
          float r = length(g - vec2(0., 10.)); if (g.y > 14.5) d = min(d, abs(r - 8.2)); d = min(d, r - 0.09);
          float co = length(p - vec2(W, L)); if (p.x < W && p.y < L) d = min(d, abs(co - 1.)); return d; }`)
      .replace('#include <map_fragment>', `
        vec2 P = (vMapUv - 0.5) * vec2(${F(o.w)}, -${F(o.l)}); vec3 V = cameraPosition - vFallPos; float dist = length(V); V /= dist; float nr = 1.0 - smoothstep(3.0, 26.0, dist);
        vec3 n1 = texture2D(map, P * 0.61).rgb, n2 = texture2D(map, P * 0.083 + 0.37).rgb, n3 = texture2D(map, P * 0.021).rgb;
        float band = ${F((o.L * 2) / 16)}, bz = P.y / band, bw = fwidth(bz) + 0.05, tri = abs(fract(bz * 0.5) - 0.5) * 2.0 - 0.5, st = clamp(tri / bw * 0.9, -1.0, 1.0), bx = abs(fract(P.x / 11.2) - 0.5) * 2.0 - 0.5, sx = clamp(bx / 0.08, -1.0, 1.0);
        float inside = step(abs(P.x), ${F(o.W)} + 1.2) * step(abs(P.y), ${F(o.L)} + 1.2), low = 1.0 - clamp(V.y, 0.0, 1.0), shine = (st * 0.75 + sx * 0.25) * inside;
        vec3 g0 = vec3(0.020, 0.112, 0.024), g1 = vec3(0.066, 0.246, 0.040); vec3 c = mix(g0, g1, 0.5 + shine * (0.3 + 0.3 * low));
        c *= 0.86 + 0.28 * n2.g; c = mix(c, c * vec3(1.35, 1.12, 0.7), smoothstep(0.52, 0.8, n3.b) * 0.5);
        c *= 1.0 + (n1.r - 0.5) * 0.85 * nr + (n1.g - 0.5) * 0.35 * (0.35 + nr);
        // wear: the goalmouths, the spots, the middle where the chairs stand
        vec2 gm = vec2(P.x, ${F(o.L)} - abs(P.y)); float mud = exp(-dot(gm / vec2(4.4, 2.1), gm / vec2(4.4, 2.1))) * 1.05 + exp(-dot(gm - vec2(0., 10.), gm - vec2(0., 10.)) * 0.5) * 0.7 + (1.0 - smoothstep(1.0, 2.9, length(P))) * 0.42 + 0.35 * exp(-pow((abs(P.x) - ${F(o.W - 0.8)}) / 0.9, 2.));
        mud = smoothstep(0.32, 0.85, mud * (0.55 + 0.8 * n2.g) + (n1.g - 0.5) * 0.22); c = mix(c, vec3(0.115, 0.082, 0.040) * (0.75 + 0.5 * n1.r), mud * 0.82);
        // chalk
        float ln = chalk(P), aa = max(fwidth(ln), 0.004), rough = (n1.r - 0.5) * 0.028 * nr, wd = 0.065; float lip = clamp(0.5 - (chalk(P + vec2(0.030, 0.022)) - wd - rough) / aa, 0., 1.), wh = clamp(0.5 - (ln - wd - rough) / aa, 0., 1.);
        c *= 1.0 - 0.45 * lip * (1.0 - wh) * nr; c = mix(c, vec3(0.80, 0.83, 0.78) * (0.86 + 0.28 * n1.r * nr), wh * (0.93 - 0.35 * mud) * (0.8 + 0.2 * n1.g));
        diffuseColor.rgb = c;
        // dew: wet blades far off take the colour of the lamps; near ones carry drops
        float wet = pow(low, 5.0) * (0.55 + 0.45 * shine) * 0.055 * uDew; vec3 kDew = vec3(0.80, 0.92, 1.0) * wet;
        { vec2 q = P * 26.0, id = floor(q); float h = hh(id); vec2 o2 = fract(q) - 0.5 - (vec2(hh(id + 3.1), hh(id + 7.7)) - 0.5) * 0.7; float dr = step(0.93, h) * smoothstep(0.2, 0.0, length(o2)) * (1.0 - smoothstep(2.5, 9.0, dist)) * (0.45 + 0.55 * sin(uTime * (0.6 + h) + h * 90.0)); kDew += vec3(0.9, 1.0, 1.0) * max(dr, 0.0) * 0.5 * uDew * (1.0 - mud); }`)
      .replace('#include <opaque_fragment>', 'outgoingLight += kDew;\n#include <opaque_fragment>');
  };
  mat.customProgramCacheKey = () => 'turf1';
  return mat;
}
