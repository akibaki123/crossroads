// What the long dog is made of: a heap of coloured shapes in one mesh, a skin drawn round rounded cones, and one material with a light of its own (a studio seen in everything that shines), so he looks the same whatever lamps hang in the hall.
import { due, pause, rest } from '../../core/breath.js';
import * as THREE from 'three';
const C1 = new THREE.Color();
export const rand = (seed) => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export const tex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

// ---- shapes: add(geometry, colour, { m metal, r rough, e glows, fur, bone, at, rot, s }); colour or bone may be a function of the point
export class Heap {
  constructor() { this.p = []; this.n = []; this.c = []; this.k = []; this.si = []; this.sw = []; this.i = []; }
  add(g, col, o = {}) {
    const { m = 0, r = 0.5, e = 0, fur = 0, bone = 0, at = null, rot = null, s = null } = o; g = g.clone(); if (s) g.scale(...(Array.isArray(s) ? s : [s, s, s])); if (rot) { g.rotateX(rot[0]); g.rotateY(rot[1]); g.rotateZ(rot[2]); } if (at) g.translate(...at); if (s && !g.userData.n) g.computeVertexNormals();
    return this.raw(g.attributes.position.array, g.attributes.normal.array, g.index ? g.index.array : null, typeof col === 'function' ? col : () => col, [m, r, e, fur], typeof bone === 'function' ? bone : () => [[bone, 1]]);
  }
  raw(P, N, I, col, k, bone) {
    const o = this.p.length / 3, n = P.length / 3; for (let i = 0; i < n; i++) { const p = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], q = [N[i * 3], N[i * 3 + 1], N[i * 3 + 2]]; this.p.push(...p); this.n.push(...q); const c = col(p, q); if (Array.isArray(c)) this.c.push(c[0], c[1], c[2]); else { C1.set(c); this.c.push(C1.r, C1.g, C1.b); } this.k.push(...(typeof k === 'function' ? k(p, q) : k)); const w = bone(p); for (let j = 0; j < 4; j++) { this.si.push(w[j] ? w[j][0] : 0); this.sw.push(w[j] ? w[j][1] : 0); } }
    if (I) for (const i of I) this.i.push(o + i); else for (let i = 0; i < n; i++) this.i.push(o + i); return this;
  }
  tube(pts, r, col, o = {}, seg = 20, rad = 8, shut = false) { return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), shut), seg, r, rad, shut), col, o); }
  done(skinned = false) { const g = new THREE.BufferGeometry(), f = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); f('position', this.p, 3); f('normal', this.n, 3); f('color', this.c, 3); f('aK', this.k, 4); if (skinned) { g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4)); f('skinWeight', this.sw, 4); } g.setIndex(this.i); g.computeBoundingSphere(); return g; }
}
// a skin round rounded cones [bone, from, to, r0, r1, how far it melts into the rest]; surface nets, a point a cell. boxes: [bone, middle, half, round]
export const cone = (q, x, y, z) => { const [, a, b, r0, r1] = q, X = b[0] - a[0], Y = b[1] - a[1], Z = b[2] - a[2], l = X * X + Y * Y + Z * Z || 1e-9, u = clamp(((x - a[0]) * X + (y - a[1]) * Y + (z - a[2]) * Z) / l); return Math.hypot(x - a[0] - X * u, y - a[1] - Y * u, z - a[2] - Z * u) - r0 - (r1 - r0) * u; };
export async function skin(f, lo, hi, C) {
  const [a, b, c] = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / C) + 1), F = new Float32Array(a * b * c), id = (i, j, k) => i + a * (j + b * k); for (let k = 0; k < c; k++, await rest()) for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) F[id(i, j, k)] = f(lo[0] + i * C, lo[1] + j * C, lo[2] + k * C);
  const pos = [], idx = [], P = new Int32Array(a * b * c).fill(-1), ED = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < c - 1; k++, await rest()) for (let j = 0; j < b - 1; j++) for (let i = 0; i < a - 1; i++) { let x = 0, y = 0, z = 0, m = 0; const v = [0, 1, 2, 3, 4, 5, 6, 7].map((q) => F[id(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]); for (const [p, q] of ED) if (v[p] < 0 !== v[q] < 0) { const u = v[p] / (v[p] - v[q]); x += mix(p & 1, q & 1, u); y += mix(p >> 1 & 1, q >> 1 & 1, u); z += mix(p >> 2, q >> 2, u); m++; } if (m) { P[id(i, j, k)] = pos.length / 3; pos.push(lo[0] + (i + x / m) * C, lo[1] + (j + y / m) * C, lo[2] + (k + z / m) * C); } }
  for (let k = 1; k < c - 1; k++, await rest()) for (let j = 1; j < b - 1; j++) for (let i = 1; i < a - 1; i++) { const s = F[id(i, j, k)] < 0; for (const [q, r, t] of [[id(i + 1, j, k), [0, 1, 0], [0, 0, 1]], [id(i, j + 1, k), [0, 0, 1], [1, 0, 0]], [id(i, j, k + 1), [1, 0, 0], [0, 1, 0]]]) { if (F[q] < 0 === s) continue; const w = (u, v) => P[id(i - r[0] * u - t[0] * v, j - r[1] * u - t[1] * v, k - r[2] * u - t[2] * v)], A = w(1, 1), B = w(0, 1), D = w(0, 0), E = w(1, 0); if (s) idx.push(A, B, D, A, D, E); else idx.push(A, D, B, A, E, D); } }
  const nor = [], e = C * 0.2; for (let i = 0; i < pos.length; i += 3) { if (due()) await pause(); let l = 1, X = 0, Y = 0, Z = 0; for (let g = 0; g < 2; g++) { const [x, y, z] = [pos[i], pos[i + 1], pos[i + 2]], f0 = f(x, y, z); X = f(x + e, y, z) - f(x - e, y, z); Y = f(x, y + e, z) - f(x, y - e, z); Z = f(x, y, z + e) - f(x, y, z - e); l = Math.hypot(X, Y, Z) || 1; if (!g) { pos[i] -= X / l * f0; pos[i + 1] -= Y / l * f0; pos[i + 2] -= Z / l * f0; } } nor.push(X / l, Y / l, Z / l); }
  return { pos, nor, idx };
}
export const melt = (d, e, k) => { const h = Math.max(k - Math.abs(d - e), 0) / k; return Math.min(d, e) - h * h * k * 0.25; };

// ---- the studio everything that shines reflects: big soft lamps, the red of the hall, rows of bulbs
let env = null;
export function studio(renderer) {
  if (env) return env; const s = new THREE.Scene(), box = (w, h, d, x, y, z, c, k) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); s.add(m); };
  box(20, 14, 20, 0, 0, 0, 0x4a1a20, 0.55); box(8, 0.2, 5, 0, 6.6, 3, 0xfff0d8, 9); box(0.2, 6, 3, -8.5, 2, 5, 0xffd9a8, 7); box(0.2, 5, 2, 8.5, 1, 4, 0xbfe0ff, 3.5); box(10, 1.6, 0.2, 0, 2.6, 9.5, 0xfff4e4, 5); box(5, 3, 0.2, -3, -0.6, 9.6, 0xffe2b8, 1.6); box(20, 0.2, 20, 0, -6.8, 0, 0x7a3a1c, 0.8); for (let i = 0; i < 9; i++) box(0.5, 0.5, 0.5, -8 + i * 2, 4.4, 8.5, 0xffd070, 26);
  const g = new THREE.PMREMGenerator(renderer), was = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; env = g.fromScene(s, 0.02).texture; renderer.toneMapping = was; g.dispose(); s.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); return env;
}
// the material: colour from the point, aK: metal, rough, glow, fur. The hall's own lamps are left out, a key light from up in front instead. wob: the ripple that runs through him; hi: which bone is under the mouse
export const WOB = 'uniform vec4 uWob; float wob(float x) { float u = clamp(x / uWob.w, 0.0, 1.0); return sin(u * 3.14159) * (uWob.x + uWob.y * sin(u * 9.42 + uWob.z)); }';
export function shiny(renderer, U = {}, { wobble = false, bones = 0, map = null, tone = true, hall = true } = {}) {   // (hall: his front looks along the bay's +x; else +z, the little studio the symbols are taken in)
  U = { ...U, uKey: { value: hall ? new THREE.Vector3(0.62, 0.78, 0.3) : new THREE.Vector3(-0.35, 0.8, 0.75) } };
  const m = new THREE.MeshStandardMaterial({ vertexColors: !map, map, envMap: studio(renderer), envMapIntensity: 0.62, toneMapped: tone, roughness: 1, metalness: 1 }); if (hall) m.envMapRotation.y = Math.PI / 2;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 aK; varying vec4 vK; varying vec3 vO; ${bones ? `uniform float uHi[${bones}]; varying float vH;` : ''} ${wobble ? WOB : ''}`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvK = aK; vO = position; ${bones ? 'vH = uHi[int(skinIndex.x + 0.5)];' : ''}`).replace('#include <skinning_vertex>', `#include <skinning_vertex>\n${wobble ? 'transformed.y += wob(transformed.x);' : ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vK; varying vec3 vO; ${bones ? 'varying float vH;' : ''}
      float hh(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5); } float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(hh(i), hh(i + vec3(1, 0, 0)), f.x), mix(hh(i + vec3(0, 1, 0)), hh(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(hh(i + vec3(0, 0, 1)), hh(i + vec3(1, 0, 1)), f.x), mix(hh(i + vec3(0, 1, 1)), hh(i + vec3(1, 1, 1)), f.x), f.y), f.z); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>\nfloat hair = 0.0; if (vK.w > 0.0) { float a = n3(vO * vec3(26.0, 70.0, 60.0)), b = n3(vO * vec3(9.0, 22.0, 18.0)), far = clamp(1.6 - fwidth(vO.y) * 60.0, 0.0, 1.0); hair = (a - 0.5) * far; diffuseColor.rgb *= 1.0 + vK.w * (hair * 0.42 + (b - 0.5) * 0.22); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(vK.y - hair * vK.w * 0.25, 0.05, 1.0);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vK.x;')
      .replace('#include <lights_fragment_begin>', `#include <lights_fragment_begin>
        irradiance = vec3(0.0); reflectedLight.directDiffuse = vec3(0.0); reflectedLight.directSpecular = vec3(0.0);
        { IncidentLight k; k.visible = true; k.color = vec3(2.5, 2.25, 1.9); k.direction = normalize((viewMatrix * vec4(uKey, 0.0)).xyz); RE_Direct(k, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vK.z; { float f = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 3.0); totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.72, 0.5) * f * vK.w * 0.9; } ${bones ? 'totalEmissiveRadiance += diffuseColor.rgb * vH;' : ''}`);
    s.fragmentShader = 'uniform vec3 uKey;\n' + s.fragmentShader;
  };
  m.customProgramCacheKey = () => `longdog${wobble ? 'w' : ''}${bones}${map ? 'm' : ''}`; return m;
}
