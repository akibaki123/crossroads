// The pavement and the road just after rain: one mesh, one shader. What is wet mirrors the house front, which it reads from a picture of the lit things
// on it (`env`: 28 m wide, 14 high, in the plane z = 0), and the street lamps as streaks. No second drawing of the street.
import * as THREE from 'three';
import { word } from '../kit/art.js';
import { LAMPS } from './light.js';

export const ENV = { x0: -14, w: 28, h: 14, W: 1024, H: 512 };
export function drawEnv(c, words) {
  const x = c.getContext('2d'), X = (m) => (m - ENV.x0) / ENV.w * ENV.W, Y = (m) => (1 - m / ENV.h) * ENV.H;
  const box = (x0, y0, x1, y1, col) => { x.fillStyle = col; x.fillRect(X(x0), Y(y1), X(x1) - X(x0), Y(y0) - Y(y1)); };
  const glow = (mx, my, r, col, a = 1) => { const g = x.createRadialGradient(X(mx), Y(my), 0, X(mx), Y(my), r * ENV.W / ENV.w); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`); x.fillStyle = g; x.fillRect(0, 0, ENV.W, ENV.H); };
  box(-14, 0, 14, 14, '#05060a'); box(-13.6, 0, 11.2, 14, '#1c1813');
  let s = 5; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let f = 0; f < 4; f++) for (let m = -12.2; m < 10.6; m += 2.55) if (R() < 0.34) box(m - 0.6, 4.6 + f * 3, m + 0.5, 5.9 + f * 3, R() < 0.8 ? '#e8a050' : '#8aa0d8');
  box(-3.35, 0, 6.7, 3.2, '#06050a'); box(-3.25, 3.13, 6.95, 3.47, '#040306');
  for (const m of [-1.75, 0, 1.75, 4.3, 6.1]) glow(m, 3.08, 0.28, '255,190,220');
  glow(0, 2.6, 2.3, '255,40,130', 0.95);
  word(x, words.club, X(0), Y(2.74), 30, '#ffb0d6', { font: 'cursive', style: 'italic', fit: 70 });
  x.save(); x.shadowColor = '#ff2a80'; x.shadowBlur = 18; box(-0.75, 2.55, 0.75, 2.92, 'rgba(255,90,170,.8)'); x.restore();
  box(6.8, 0.15, 10.1, 2.45, '#5f9c8a'); box(6.75, 2.6, 10.05, 3.12, '#22b070'); word(x, words.pharmacy, X(8.4), Y(2.86), 24, '#f0fff8', { fit: 100 }); glow(6.85, 3.75, 0.6, '60,255,150');
  for (const [m, col] of [[-1.35, '#0a0a0e'], [1.42, '#0a0a0e']]) { box(m - 0.28, 0, m + 0.28, 1.7, col); box(m - 0.14, 1.7, m + 0.14, 2.02, col); }
  for (let m = 2.35, i = 0; m < 6.6; m += 0.45, i++) { box(m - 0.17, 0, m + 0.17, 1.38 + (i % 3) * 0.08, ['#1a1012', '#10141f', '#201418', '#141414'][i % 4]); box(m - 0.09, 1.4, m + 0.09, 1.7 + (i % 3) * 0.08, '#3a261e'); }
  glow(5.55, 4.54, 1.0, '255,170,60'); glow(-8.95, 5.34, 1.0, '255,170,60');
}

const VERT = `varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const FRAG = `
varying vec3 vW; uniform sampler2D uEnv; uniform vec3 uL[${LAMPS.length}], uC[${LAMPS.length}]; uniform float uDoor;
#include <common>
float h2(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float ns(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
float seam(float x, float w) { float d = abs(fract(x - 0.5) - 0.5), e = fwidth(x); return (1.0 - smoothstep(w, w + e * 1.3, d)) * clamp(w * 2.0 / max(e, 1e-5) + 0.1, 0.0, 1.0); }
void main() {
  vec2 p = vW.xz; float pave = step(p.y, 4.5), far = clamp(1.0 - fwidth(p.x + p.y) * 22.0, 0.0, 1.0);
  float big = ns(p * 0.55 + 3.0) * 0.65 + ns(p * 1.7) * 0.35, grain = (ns(p * 38.0) - 0.5) * far;
  float pool = smoothstep(0.52, 0.66, big), gutter = smoothstep(0.9, 0.1, abs(p.y - 5.0)); pool = max(pool, gutter * 0.9);
  vec3 base; float line = 0.0;
  if (pave > 0.5) { vec2 t = p / vec2(0.6, 0.45); t.x += 0.5 * mod(floor(t.y), 2.0); line = max(seam(t.x, 0.015), seam(t.y, 0.02)); base = vec3(0.085, 0.08, 0.082) * (0.8 + 0.4 * h2(floor(t))) * (1.0 + grain * 0.5) * (1.0 - 0.55 * line); }
  else { base = vec3(0.028, 0.03, 0.035) * (1.0 + grain * 1.3 + (ns(p * 4.0) - 0.5) * 0.4); float dash = step(abs(p.y - 8.9), 0.065) * step(fract(p.x / 3.0), 0.55); base = mix(base, vec3(0.3, 0.29, 0.26), dash * 0.8); }
  vec3 diff = vec3(0.09, 0.11, 0.17);
  for (int i = 0; i < ${LAMPS.length}; i++) { vec3 q = uL[i] - vW; float d2 = dot(q, q); diff += uC[i] * max(0.0, q.y / sqrt(d2)) / (0.35 + d2); }
  diff += vec3(1.0, 0.78, 0.6) * uDoor * smoothstep(0.55 + p.y * 0.42, 0.25, abs(p.x)) * smoothstep(5.0, 0.2, p.y) * step(-0.2, p.y) * 2.6;
  vec3 c = base * diff * (1.0 - 0.35 * pool);
  // the mirror: the water lies a little uneven
  float wet = mix(pave > 0.5 ? 0.34 : 0.26, 1.0, pool) * (1.0 - 0.6 * line);
  vec2 rip = vec2(ns(p * 6.0) - 0.5, ns(p * 6.0 + 17.0) - 0.5) * mix(0.075, 0.018, pool) + vec2(ns(p * 23.0) - 0.5, ns(p * 23.0 + 5.0) - 0.5) * mix(0.05, 0.004, pool) * far;
  vec3 V = normalize(cameraPosition - vW), n = normalize(vec3(rip.x, 1.0, rip.y)), R = reflect(-V, n); R.y = max(R.y, 0.015);
  float fr = 0.06 + 0.8 * pow(1.0 - clamp(V.y, 0.0, 1.0), 4.0), bias = mix(3.6, 0.6, pool);
  vec3 env = vec3(0.012, 0.016, 0.028);
  if (R.z < -0.02) { float t = -vW.z / R.z; vec3 h = vW + R * t; vec2 u = vec2((h.x - (${ENV.x0.toFixed(1)})) / ${ENV.w.toFixed(1)}, h.y / ${ENV.h.toFixed(1)});
    if (u.x > 0.0 && u.x < 1.0 && u.y < 1.0 && t > 0.0) { vec3 s = vec3(0.0); float spread = mix(0.045, 0.008, pool); for (int k = -2; k <= 2; k++) s += texture2D(uEnv, u + vec2(0.0, float(k) * spread), bias).rgb * (1.0 - 0.28 * abs(float(k))); env = s / 3.32; } }
  vec3 spec = env * 3.2;
  for (int i = 0; i < 2; i++) { vec3 L = uL[i] - vW; float t = dot(L, R); if (t <= 0.0) continue; vec3 q = L - R * t; q.y *= 0.16; float w = 0.1 + mix(0.055, 0.014, pool) * t; float d = dot(q, q) / (w * w); spec += uC[i] * 0.16 / (1.0 + d * d * 1.5); }
  c += spec * fr * wet + env * wet * 0.3;
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
export function buildGround(words) {
  const canvas = document.createElement('canvas'); canvas.width = ENV.W; canvas.height = ENV.H; drawEnv(canvas, words);
  const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const pos = [], idx = []; const plane = (x0, x1, z0, z1, y) => { const n = pos.length / 3; pos.push(x0, y, z0, x1, y, z0, x1, y, z1, x0, y, z1); idx.push(n, n + 2, n + 1, n, n + 3, n + 2); };
  plane(-30, 30, -0.2, 4.45, 0); plane(-30, 30, 4.45, 22, -0.12); plane(11.3, 40, -14, -0.2, -0.02);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeBoundingSphere();
  const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { uEnv: { value: tex }, uDoor: { value: 0 }, uL: { value: LAMPS.map((l) => new THREE.Vector3(l.x + (l.x === 5.0 || l.x === -9.5 ? 0.55 : 0), l.y, l.z)) }, uC: { value: LAMPS.map((l) => new THREE.Vector3(l.c.r, l.c.g, l.c.b).multiplyScalar(l.shine ? l.power : l.power * 0.3)) } } });
  const mesh = new THREE.Mesh(g, m); mesh.name = 'ground';
  return { mesh, setDoor: (k) => { m.uniforms.uDoor.value = k; }, redraw(w) { drawEnv(canvas, w); tex.needsUpdate = true; }, dispose() { g.dispose(); m.dispose(); tex.dispose(); } };
}
// soft dark under what stands on the ground: [x, z, half width, half depth, how dark, y]
export function buildShadows(list) {
  const pos = [], uv = [], col = [], idx = [];
  for (const [x, z, w, d, a, y = 0] of list) { const n = pos.length / 3; pos.push(x - w, y + 0.008, z - d, x + w, y + 0.008, z - d, x + w, y + 0.008, z + d, x - w, y + 0.008, z + d); uv.push(0, 0, 1, 0, 1, 1, 0, 1); for (let i = 0; i < 4; i++) col.push(a); idx.push(n, n + 2, n + 1, n, n + 3, n + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('a', new THREE.Float32BufferAttribute(col, 1)); g.setIndex(idx); g.computeBoundingSphere();
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'attribute float a; varying float vA; varying vec2 vU; void main() { vA = a; vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying float vA; varying vec2 vU; void main() { float r = length(vU - 0.5) * 2.0; gl_FragColor = vec4(0.0, 0.0, 0.0, vA * smoothstep(1.0, 0.15, r)); }' });
  const mesh = new THREE.Mesh(g, m); mesh.renderOrder = 1; return mesh;
}
