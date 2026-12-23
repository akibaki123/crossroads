// The one trick of the picture: every material belongs to a world and is only drawn where that world shows.
// The same test decides in the physics what is solid, so what he sees is what the ball hits.
import * as THREE from 'three';
export const MAXW = 7;
export const U = {
  uWin: { value: Array.from({ length: MAXW }, () => new THREE.Vector4(0, 0, -1, 0)) }, uOuter: { value: 0 }, uInner: { value: 1 }, uT: { value: 0 }, uPie: { value: 0 },
  uBurst: { value: new THREE.Vector4(0, 0, 0, -1) }, uHits: { value: Array.from({ length: 5 }, () => new THREE.Vector4(0, 0, 0, 0)) }, uBall: { value: new THREE.Vector3(0, -50, 0) },
};
// a star that belongs to another world than the window's says so by its colour
export const KEYC = [0xe0431c, 0xff2f8d, 0x12a8e0, 0xe89a1c, 0x7d3cff, 0x17181c];
export const PAL = [
  { floor: 0xf1d9a8, wall: 0xc9512c, cap: 0xffc56b, rim: 0xffb14a, hint: 0x8e2d12, bg: 0xe9c58a, name: 'BRICK' },
  { floor: 0x18b9b0, wall: 0xff3d95, cap: 0xffd0ec, rim: 0xff5fb4, hint: 0xff2f8d, bg: 0x0f8f8d, name: 'RUBBER' },
  { floor: 0x1f5a34, wall: 0xe8e3d0, cap: 0xffffff, rim: 0x4fe6ff, hint: 0xe4fff4, bg: 0x123a24, name: 'RIVER' },
  { floor: 0x14224e, wall: 0xe2a03a, cap: 0xfff0b0, rim: 0xffcf57, hint: 0xffc24a, bg: 0x0b1433, name: 'CLOCK' },
  { floor: 0x7b3fc4, wall: 0xf4f0ff, cap: 0xffa24d, rim: 0xffa0f0, hint: 0xffffff, bg: 0x3a1b7a, name: 'UPSIDE' },
  { floor: 0xf7f6f2, wall: 0x17181c, cap: 0x17181c, rim: 0x222428, hint: 0x17181c, bg: 0xe9e8e4, name: 'BLANK' },
];
const HEAD_V = `
varying vec3 vP; varying vec3 vN0; uniform vec4 uBurst; uniform vec4 uHits[5]; uniform float uT; uniform float uW; uniform float uWob; uniform int uOuter; uniform vec4 uWin[7];
`;
// the wave of a bursting window: the old world rolls up in front of it, the new one springs out of the ground behind it
const WAVE = `
  if (uBurst.w >= 0.0) { vec2 bd = vP.xy - uBurst.xy; float dd = length(bd), out_ = dd - uBurst.z; vec2 dir = bd / max(dd, 0.001);
    bool fresh = int(uBurst.w + 0.5) == int(uW + 0.5) || (int(uBurst.w + 0.5) == 6 && int(uW + 0.5) != uOuter) || (uOuter == 6 && false);
    if (!fresh && out_ > -0.5) { float k = clamp(1.0 - out_ / 6.0, 0.0, 1.0); k = k * k * smoothstep(3.6, 7.0, length(vP.xy - vec2(0.0, 1.5))); WP.z += k * 5.2 * smoothstep(1.5, 5.0, uBurst.z); WP.xy += dir * k * 1.8; }
    else if (fresh && out_ < 0.0) { float k = clamp(-out_ / 7.0, 0.0, 1.0); float el = 1.0 - exp(-6.0 * k) * cos(k * 15.0); WP.z *= mix(1.0, el, step(0.02, vP.z)); WP.z -= (1.0 - k) * (1.0 - k) * 0.6 * step(uBurst.z, 40.0) * smoothstep(3.0, 6.0, uBurst.z); }
  }
  for (int i = 0; i < 5; i++) { vec4 h = uHits[i]; float age = uT - h.z; if (h.w > 0.0 && age < 0.9) { vec2 d = vP.xy - h.xy; float g = exp(-dot(d, d) * 0.55) * h.w * exp(-age * 6.0) * sin(age * 42.0 + 1.2) * uWob; WP.xy += normalize(d + vec2(0.001)) * g * step(0.02, vP.z); WP.z += g * 0.6 * step(0.02, vP.z); } }
`;
// walls melt into the ground at a window's edge and spring up as it passes
const GROW = `{ float e = 9.0; for (int i = 0; i < 7; i++) { vec4 q = uWin[i]; if (q.z > 0.0) e = min(e, abs(length(vP.xy - q.xy) - q.z)); } float k = clamp(e / 0.75, 0.0, 1.0); WP.z *= mix(0.22, 1.0, smoothstep(0.0, 0.8, k)) + 0.22 * sin(k * 3.14159) * step(0.3, k) * (1.0 - k); }`;
export const WORLDAT = `
uniform vec4 uWin[${MAXW}]; uniform int uOuter; uniform float uT, uPie;
int worldAt(vec2 p, out float edge) { edge = 99.0; int w = -1; for (int i = 0; i < ${MAXW}; i++) { vec4 q = uWin[i]; if (q.z <= 0.0) continue; float d = length(p - q.xy) - q.z; edge = min(edge, abs(d)); if (d < 0.0 && w < 0) w = int(q.w + 0.5); } if (w < 0) w = uOuter; if (w == 6) { vec2 q = p - vec2(0.0, 10.0); float a = fract((atan(q.y, q.x) + uPie * 0.2) / 6.283185307) * 5.0; float f = fract(a); edge = min(edge, min(f, 1.0 - f) * 1.2566 * length(q)); w = int(min(4.0, floor(a))); } return w; }
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { return noise(p) * 0.55 + noise(p * 2.1 + 7.3) * 0.28 + noise(p * 4.3 + 1.7) * 0.17; }
`;
// kind: '' (a solid of world w), 'floor' (its ground), 'hint' (its footprint, drawn where it does not show)
const own0 = (...a) => own(...a);
const APRON = ['', 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.36, 0.66), step(0.5, fract((vP.x * sign(vP.x) - vP.y) * 0.32)) * step(0.5, vP.z));', '', '{ float q = length(vP.xy - vec2(sign(vP.x) * 8.0, 1.0)); diffuseColor.rgb *= 1.0 - 0.35 * step(0.5, vP.z) * smoothstep(0.12, 0.06, abs(fract(q * 0.8) - 0.5)); }', '', 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.9), step(0.5, vP.z) * smoothstep(0.42, 0.46, abs(fract((vP.x * sign(vP.x) - vP.y) * 0.7) - 0.5)));'];
export function own(mat, w, o = {}) {
  const uW = { value: w }, uCap = { value: new THREE.Color(o.cap ?? PAL[w].cap) }, uWob = { value: o.wob ?? 0.12 };
  mat.userData.uW = uW; mat.userData.grow = !!o.grow;
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, { uW, uCap, uWob });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + HEAD_V + (o.river ? 'attribute vec2 aR; varying vec2 vR;' : ''))
      .replace('#include <project_vertex>', `
        vec4 WP = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          WP = instanceMatrix * WP;
        #endif
        WP = modelMatrix * WP; vP = WP.xyz; vN0 = normal; ${o.river ? 'vR = aR;' : ''}
        ${o.grow ? GROW : ''} ${o.still ? '' : WAVE}
        vec4 mvPosition = viewMatrix * WP; gl_Position = projectionMatrix * mvPosition;`)
      .replace('#include <worldpos_vertex>', '#if defined(USE_ENVMAP) || defined(DISTANCE) || defined(USE_SHADOWMAP) || defined(USE_TRANSMISSION) || NUM_SPOT_LIGHT_COORDS > 0\n vec4 worldPosition = WP;\n#endif');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP; varying vec3 vN0; uniform float uW; uniform vec3 uCap; uniform vec3 uBall; uniform vec4 uBurst;\n' + WORLDAT + (o.head || ''))
      .replace('#include <clipping_planes_fragment>', `float edge; int here = worldAt(vP.xy, edge); if (${o.hint ? '(here == int(uW + 0.5))' : '(here != int(uW + 0.5))'}) discard;\n#include <clipping_planes_fragment>`)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + (o.color || ''))
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + (o.rough || ''))
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + (o.glow || ''))
      .replace('#include <opaque_fragment>', (o.floor ? '' : o.hint ? '' : `if (!gl_FrontFacing) outgoingLight = uCap * 1.15; else outgoingLight += uCap * smoothstep(0.16, 0.0, edge) * 0.9;`) + (o.floor ? `{ float s_ = smoothstep(1.1, 0.0, edge); if (here != uOuter) outgoingLight *= 1.0 - 0.45 * s_; }` : '') + '\n#include <opaque_fragment>');
  };
  mat.customProgramCacheKey = () => 'own' + JSON.stringify(o) + mat.type; if (!o.hint) mat.side = THREE.DoubleSide;
  return mat;
}
// shadows are cut the same way
export function shadowMat(w, o = {}) {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); const uW = { value: w }, uWob = { value: 0 };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, { uW, uWob });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + HEAD_V).replace('#include <project_vertex>', `
        vec4 WP = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          WP = instanceMatrix * WP;
        #endif
        WP = modelMatrix * WP; vP = WP.xyz; ${o.grow ? GROW : ''} ${WAVE}
        vec4 mvPosition = viewMatrix * WP; gl_Position = projectionMatrix * mvPosition;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP; uniform float uW;\n' + WORLDAT).replace('#include <clipping_planes_fragment>', 'float edge; if (worldAt(vP.xy, edge) != int(uW + 0.5)) discard;');
  };
  m.customProgramCacheKey = () => 'ownshadow' + !!o.grow; return m;
}

// --- the grounds, one pattern a world, all from the place on the table
const F = [
  `{ vec2 p = vP.xy * 0.9; vec2 c = floor(vec2(p.x, p.y * 2.0 )); float ox = mod(c.y, 2.0) * 0.5; vec2 q = fract(vec2(p.x + ox, p.y * 2.0)); vec2 id = floor(vec2(p.x + ox, p.y * 2.0)); float m = smoothstep(0.0, 0.05, min(q.x, 1.0 - q.x)) * smoothstep(0.0, 0.09, min(q.y, 1.0 - q.y)); diffuseColor.rgb *= mix(0.74, 0.92 + 0.16 * hash(id), m); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93, 0.62, 0.36), 0.35 * step(0.86, hash(id + 3.1))); diffuseColor.rgb *= 0.9 + 0.2 * fbm(vP.xy * 0.35); }`,
  `{ vec2 g = vP.xy / 2.4; g.x += mod(floor(g.y), 2.0) * 0.5; vec2 f = fract(g) - 0.5; float d = length(f); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.45, 0.93, 0.86), smoothstep(0.27, 0.25, d)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.03, 0.47, 0.5), smoothstep(0.04, 0.0, abs(d - 0.36)) * 0.55); }`,
  `{ float n = fbm(vP.xy * 0.42 + 3.0); float c = abs(fract(n * 9.0) - 0.5); diffuseColor.rgb = mix(vec3(0.045, 0.2, 0.1), vec3(0.16, 0.42, 0.17), n); diffuseColor.rgb *= 0.78 + 0.32 * smoothstep(0.02, 0.14, c); diffuseColor.rgb += vec3(0.10, 0.13, 0.02) * step(0.93, hash(floor(vP.xy * 5.0))) ; }`,
  `{ vec2 c = vec2(0.0, 10.0); vec2 d = vP.xy - c; float r = length(d), a = atan(d.y, d.x); float w = fwidth(r) * 1.2 + 0.02; float rings = 0.0; for (int i = 1; i < 6; i++) { float R0 = float(i) * 3.1; rings = max(rings, smoothstep(w + 0.03, 0.03, abs(r - R0))); float n = 12.0 * float(i); float sp = (mod(float(i), 2.0) * 2.0 - 1.0) * uT * 0.05; float t = abs(fract((a + sp) / 6.28318 * n) - 0.5) * 6.28318 * r / n; if (r > R0 - 0.55 && r < R0) rings = max(rings, smoothstep(0.07, 0.03, t - 0.0) ); } diffuseColor.rgb = mix(diffuseColor.rgb * (0.8 + 0.5 * fbm(vP.xy * 0.3)), vec3(0.85, 0.6, 0.22), rings * 0.55); }`,
  `{ float h = clamp((vP.y + 2.0) / 24.0, 0.0, 1.0); vec3 lo = vec3(0.13, 0.05, 0.42), mi = vec3(0.62, 0.16, 0.62), hi = vec3(1.0, 0.45, 0.22); vec3 sky = mix(mix(lo, mi, smoothstep(0.0, 0.55, h)), hi, smoothstep(0.5, 1.0, h)); float cl = fbm(vec2(vP.x * 0.16 + uT * 0.02, vP.y * 0.42)); sky = mix(sky, vec3(1.0, 0.72, 0.62), smoothstep(0.52, 0.78, cl) * 0.55); vec2 sg = vP.xy * 1.6; float st = step(0.965, hash(floor(sg))) * smoothstep(0.16, 0.0, length(fract(sg) - 0.5)); diffuseColor.rgb = sky; totalStars = st * (1.0 - h * 0.7); }`,
  `{ vec2 g = abs(fract(vP.xy / 1.0) - 0.5); float l = smoothstep(0.475, 0.5, max(g.x, g.y)); diffuseColor.rgb = mix(vec3(0.93), vec3(0.72, 0.8, 0.9), l * 0.6); diffuseColor.rgb *= 0.97 + 0.05 * noise(vP.xy * 14.0); }`,
];
export function floorMat(w) {
  const m = new THREE.MeshStandardMaterial({ color: PAL[w].floor, roughness: [0.95, 0.42, 0.95, 0.5, 1, 1][w], metalness: w === 3 ? 0.25 : 0, envMapIntensity: w === 1 ? 0.7 : 0.35 });
  return own(m, w, { floor: 1, wob: 0, head: 'float totalStars = 0.0;', color: F[w], glow: w === 4 ? 'totalEmissiveRadiance += diffuseColor.rgb * 0.45 + vec3(1.0, 0.95, 0.8) * totalStars;' : w === 5 ? 'totalEmissiveRadiance += vec3(0.16);' : '' });
}
export function wallMat(w, grow = 1, apron = 0) {
  const base = { color: PAL[w].wall }, own = (m, ww, o) => own0(m, ww, { grow, ...o, color: (o.color || '') + (apron ? APRON[w] : '') });
  if (w === 0) return own(new THREE.MeshStandardMaterial({ ...base, roughness: 0.85, envMapIntensity: 0.5 }), 0, { wob: 0.03, color: `{ vec3 n = abs(normalize(vN0)); vec2 q = n.z > 0.6 ? vP.xy * vec2(1.7, 3.4) : vec2((vP.x + vP.y) * 1.7, vP.z * 3.6); q.x += mod(floor(q.y), 2.0) * 0.5; vec2 f = fract(q); float m = smoothstep(0.0, 0.08, min(f.x, 1.0 - f.x)) * smoothstep(0.0, 0.14, min(f.y, 1.0 - f.y)); diffuseColor.rgb *= 0.78 + 0.42 * hash(floor(q)); diffuseColor.rgb = mix(vec3(0.92, 0.76, 0.58), diffuseColor.rgb, m); }` });
  if (w === 1) return own(new THREE.MeshPhysicalMaterial({ ...base, roughness: 0.4, clearcoat: apron ? 0 : 1, clearcoatRoughness: 0.12, envMapIntensity: apron ? 0.5 : 1.1 }), 1, { wob: 0.42, glow: 'totalEmissiveRadiance += diffuseColor.rgb * 0.22;' });
  if (w === 2) return own(new THREE.MeshStandardMaterial({ ...base, roughness: 0.75 }), 2, { wob: 0.03, color: 'diffuseColor.rgb *= 0.68 + 0.5 * fbm(vP.xy * 1.6 + vP.z); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.32, 0.5, 0.2), smoothstep(0.52, 0.7, noise(vP.xy * 1.1)) * 0.6 * step(0.8, vP.z));' });
  if (w === 3) return own(new THREE.MeshStandardMaterial({ ...base, roughness: apron ? 0.62 : 0.42, metalness: apron ? 0.6 : 0.8, envMapIntensity: apron ? 1.0 : 1.3 }), 3, { wob: 0.03 });
  if (w === 4) return own(new THREE.MeshPhysicalMaterial({ ...base, roughness: 0.3, clearcoat: 0.6, envMapIntensity: 0.9 }), 4, { wob: 0.05, color: 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.55, 0.85), smoothstep(0.06, 0.0, abs(fbm(vP.xy * 0.8 + vP.z * 0.5) - 0.5)) * 0.7);', glow: 'totalEmissiveRadiance += diffuseColor.rgb * 0.12;' });
  return own(new THREE.MeshStandardMaterial({ ...base, roughness: 0.9 }), 5, { wob: 0 });
}
// the other world's walls as a drawing on the ground: seen where they are not solid
export function hintMat(w) {
  return own(new THREE.MeshBasicMaterial({ color: PAL[w].hint, transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), w, { hint: 1, wob: 0, color: `{ if (int(uW + 0.5) != uOuter && int(uW + 0.5) != uInner) discard; if (uOuter == 5 && int(uW + 0.5) == 4) diffuseColor.rgb = vec3(0.48, 0.2, 0.8); if (uOuter == 5 && int(uW + 0.5) == 2) diffuseColor.rgb = vec3(0.1, 0.55, 0.3); if (uOuter == 5 && int(uW + 0.5) == 0) diffuseColor.rgb = vec3(0.8, 0.2, 0.08); float st = smoothstep(0.38, 0.5, abs(fract((vP.x + vP.y) * 1.6 + uT * 0.25) - 0.5) * 2.0 - 0.1); diffuseColor.a *= int(uW + 0.5) == uOuter ? 0.55 * st : 0.35 + 0.65 * st; }`, head: 'uniform int uInner;' });
}
export function riverMat(w) {
  return own(new THREE.MeshStandardMaterial({ color: 0x1fb6e8, roughness: 0.12, metalness: 0, envMapIntensity: 1.2 }), w, { floor: 1, river: 1, wob: 0, head: 'varying vec2 vR;', color: `{ float s = vR.x, c = vR.y; float f = fbm(vec2(s * 0.9 - uT * 5.0, c * 3.2)); float st = smoothstep(0.55, 0.72, f); diffuseColor.rgb = mix(vec3(0.02, 0.42, 0.78), vec3(0.08, 0.78, 0.96), f + 0.2 * (1.0 - abs(c))); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0), st * 0.85); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0), smoothstep(0.86, 0.95, abs(c) + 0.06 * sin(s * 3.0 - uT * 8.0))); float ch = abs(fract(s * 0.42 - uT * 2.2) - 0.5 + abs(c) * 0.24); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 1.0, 0.75), smoothstep(0.09, 0.04, ch) * step(abs(c), 0.7)); }`, glow: 'totalEmissiveRadiance += diffuseColor.rgb * 0.25;' });
}
