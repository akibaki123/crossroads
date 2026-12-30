// What lives in the place and costs one draw each: gulls, cloth in the wind, cats that walk their rounds, what floats. Sketch units.
//   c.cloth(P, x, y, z, w, h, colour, { side, k, cut })   a cloth in P's frame that hangs by its top (side: by its left edge, a flag), k how much the wind gets of it
//   c.float(name, x, z, amp, fn)              what fn draws into the pile it is given rides the waves about (x, z)
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { U } from './mat.js';
import { Pile } from './pile.js';
import { rng, TAU, S, SEA } from './lib.js';

export function lifeOf(c) {
  c.sheets = []; c.afloat = new Pile(); c.riders = [];
  c.cloth = (P, x, y, z, w, h, color, o = {}) => c.sheets.push({ m: P.top.clone().multiply(new THREE.Matrix4().makeTranslation(x, y, z)), w, h, color, ...o });
  c.float = (x, z, amp, fn) => { const from = [c.afloat.s.n, c.afloat.g.n]; fn(c.afloat); c.riders.push({ x, z, amp, from, to: [c.afloat.s.n, c.afloat.g.n], ph: c.riders.length * 1.7 }); };
}

// ---------- cloth ----------
export function buildCloth(list) {
  if (!list.length) return null; const pos = [], nor = [], col = [], w3 = [], idx = [], v = new THREE.Vector3(), f = new THREE.Vector3(), C = new THREE.Color(), D = new THREE.Color(); let n = 0;
  for (const q of list) {
    const nx = q.side ? 7 : 3, ny = q.side ? 3 : 5; C.set(q.color); D.set(q.band || q.color); f.set(0, 0, 1).transformDirection(q.m); const ph = (n * 0.137) % 6.28;
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const a = i / nx, b = j / ny, cut = q.cut ? 1 - q.cut * b * Math.abs(a * 2 - 1) ** 2 * 0 : 1, taper = q.side && q.cut ? 1 - q.cut * a : 1; v.set((q.side ? a : a - 0.5) * q.w, -b * q.h * taper * cut - (q.side && q.cut ? q.h * (1 - taper) / 2 : 0), 0).applyMatrix4(q.m); pos.push(v.x, v.y, v.z); nor.push(f.x, f.y, f.z); const E = q.band && (q.side ? (Math.floor(b * 3) % 2) : (j === ny || j === 0)) ? D : C; col.push(E.r, E.g, E.b); const u = q.side ? a : b; w3.push(u * u * (q.k ?? 1) * (q.side ? q.w : q.h) * 0.22, ph + (q.side ? a * 4 : a * 1.5), q.side ? 1 : 0); }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = n + j * (nx + 1) + i; idx.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2); } n += (nx + 1) * (ny + 1);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aW', new THREE.Float32BufferAttribute(w3, 3)); g.setIndex(idx); g.computeBoundingSphere();
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => { s.uniforms.uTime = U.uTime; s.vertexShader = 'attribute vec3 aW; uniform float uTime; varying float vFold;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      { float g = 0.55 + 0.45 * sin(uTime * 0.7 + position.x * 0.13), a = uTime * (aW.z > 0.5 ? 7.0 : 2.6) - aW.y * (aW.z > 0.5 ? 1.7 : 1.0); vec3 d = aW.x * g * (normal * (sin(a) + 0.35 * sin(a * 2.3 + 1.0) + (aW.z > 0.5 ? 0.0 : 0.9)) + vec3(0.0, aW.z > 0.5 ? -0.25 : 0.12, 0.0)); transformed += d; vFold = cos(a) * min(1.0, aW.x * 3.0); }`);
    s.fragmentShader = 'varying float vFold;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= 0.93 + 0.2 * vFold;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * vec3(0.34, 0.24, 0.2);'); };
  m.customProgramCacheKey = () => 'bay-cloth'; const o = new THREE.Mesh(g, m); o.name = 'cloth'; return o;
}

// ---------- gulls ----------
export function buildGulls(rings) {   // rings: [x, y, z, r, how many]
  const T = [], W = [], tri = (...p) => { for (const [x, y, z, w] of p) { T.push(x, y, z); W.push(w); } };
  tri([0, 0.05, 0.42, 0], [0.1, 0, 0.05, 0], [-0.1, 0, 0.05, 0]); tri([0, -0.09, 0.05, 0], [0.1, 0, 0.05, 0], [0, 0.05, 0.42, 0]); tri([0, -0.09, 0.05, 0], [0, 0.05, 0.42, 0], [-0.1, 0, 0.05, 0]); tri([0.1, 0, 0.05, 0], [0, 0.02, -0.42, 0], [-0.1, 0, 0.05, 0]); tri([0.1, 0, 0.05, 0], [0, -0.09, 0.05, 0], [0, 0.02, -0.42, 0]); tri([-0.1, 0, 0.05, 0], [0, 0.02, -0.42, 0], [0, -0.09, 0.05, 0]); tri([0, 0.02, -0.36, 0], [0.13, 0.02, -0.58, 0], [-0.13, 0.02, -0.58, 0]);
  for (const s of [-1, 1]) { tri([s * 0.06, 0.02, 0.18, 0], [s * 0.06, 0.02, -0.12, 0], [s * 0.5, 0.02, 0.2, 1]); tri([s * 0.06, 0.02, -0.12, 0], [s * 0.5, 0.02, -0.06, 1], [s * 0.5, 0.02, 0.2, 1]); tri([s * 0.5, 0.02, 0.2, 1], [s * 0.5, 0.02, -0.06, 1], [s * 1.1, 0.02, -0.12, 2]); }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(T, 3)); g.setAttribute('aW', new THREE.Float32BufferAttribute(W, 1)); const A = [], B = [], r = rng(91);
  for (const [x, y, z, R, n] of rings) for (let i = 0; i < n; i++) { A.push(x + (r() - 0.5) * 4, y + r() * 5, z + (r() - 0.5) * 4, R * (0.55 + r() * 0.6)); B.push(r() * TAU, (0.18 + r() * 0.12) * (r() < 0.5 ? -1 : 1) * 9 / R, 0.8 + r() * 0.35, r()); }
  g.setAttribute('aA', new THREE.InstancedBufferAttribute(new Float32Array(A), 4)); g.setAttribute('aB', new THREE.InstancedBufferAttribute(new Float32Array(B), 4)); g.instanceCount = A.length / 4;
  const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uTime: U.uTime }, vertexShader: `attribute float aW; attribute vec4 aA, aB; uniform float uTime; varying vec3 vC;
      void main() { float a = uTime * aB.y + aB.x, dir = sign(aB.y); vec3 p = position * aB.z, at = vec3(aA.x + cos(a) * aA.w, aA.y + sin(a * 1.7 + aB.w * 9.0) * 1.6, aA.z + sin(a) * aA.w * 0.72);
        float burst = smoothstep(-0.2, 0.5, sin(uTime * 0.6 + aB.w * 30.0)), f = sin(uTime * 8.5 + aB.w * 40.0) * burst + 0.35 * (1.0 - burst); p.y += (aW > 1.5 ? f * 0.62 - 0.1 : aW * f * 0.3) * aB.z;
        vec2 fw = normalize(vec2(-sin(a) * aA.w, cos(a) * aA.w * 0.72) * dir), rt = vec2(-fw.y, fw.x); float bank = -0.4 * dir; p.y += p.x * bank * -1.0; vec3 q = vec3(rt.x * p.x + fw.x * p.z, p.y, rt.y * p.x + fw.y * p.z);
        vC = aW > 1.5 ? vec3(0.3, 0.27, 0.36) : mix(vec3(0.98, 0.86, 0.82), vec3(0.72, 0.66, 0.78), clamp(aW, 0.0, 1.0) * 0.6); if (position.z > 0.38) vC = vec3(0.95, 0.6, 0.2); gl_Position = projectionMatrix * modelViewMatrix * vec4(at + q, 1.0); }`,
    fragmentShader: 'varying vec3 vC; void main() { gl_FragColor = vec4(vC * 0.92, 1.0);\n#include <colorspace_fragment>\n }' });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.name = 'gulls'; return o;
}

// ---------- cats with rounds of their own: they walk, sit down, look at who comes near and trot off when he comes too near ----------
// rounds: [{ pts: [[x, y, z], ...] (metres), color, loop }]
export function buildCats(rounds, lightAt) {
  const G = [], put = (g, color, part, x = 0, y = 0, z = 0) => { g.translate(x, y, z); const n = g.attributes.position.count, C = new THREE.Color(color), c = new Float32Array(n * 3), l = new Float32Array(n); for (let i = 0; i < n; i++) { c[i * 3] = C.r; c[i * 3 + 1] = C.g; c[i * 3 + 2] = C.b; l[i] = part; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('aL', new THREE.BufferAttribute(l, 1)); g.deleteAttribute('uv'); G.push(g.index ? g.toNonIndexed() : g); };
  const ball = (r, sx, sy, sz, a = 9, b = 7) => new THREE.SphereGeometry(r, a, b).scale(sx, sy, sz);
  put(ball(0.1, 0.8, 0.86, 1.95), '#ffffff', 0, 0, 0.215, 0); put(ball(0.075, 0.85, 1.05, 0.9), '#ffffff', 0, 0, 0.225, 0.13);
  put(ball(0.072, 1, 0.92, 1), '#ffffff', 6, 0, 0.325, 0.23); put(ball(0.034, 1.1, 0.75, 1, 6, 5), '#f6ece0', 6, 0, 0.305, 0.292); put(ball(0.009, 1, 1, 1, 5, 4), '#c06a70', 6, 0, 0.318, 0.325);
  for (const s of [-1, 1]) { put(new THREE.ConeGeometry(0.03, 0.06, 4), '#ffffff', 6, s * 0.042, 0.398, 0.215); put(ball(0.0135, 1, 1.15, 0.6, 6, 5), '#c8e04a', 6, s * 0.03, 0.338, 0.294); put(ball(0.007, 0.6, 1.4, 0.6, 5, 4), '#101010', 6, s * 0.031, 0.338, 0.303); }
  [[-1, 0.13, 1], [1, 0.13, 2], [-1, -0.13, 3], [1, -0.13, 4]].forEach(([s, z, p]) => { put(new THREE.CylinderGeometry(0.026, 0.02, 0.19, 6), '#ffffff', p, s * 0.048, 0.105, z); put(ball(0.025, 1, 0.6, 1.35, 6, 5), '#f6ece0', p, s * 0.048, 0.014, z + 0.01); });
  put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0.25, -0.18], [0, 0.28, -0.27], [0, 0.36, -0.33], [0, 0.46, -0.32]].map((p) => new THREE.Vector3(...p))), 8, 0.017, 5, false), '#ffffff', 5);
  const g = mergeGeometries(G), n = rounds.length, m = new THREE.MeshLambertMaterial({ vertexColors: true }), W = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), L = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); g.setAttribute('aW', W); g.setAttribute('aLt', L); W.setUsage(THREE.DynamicDrawUsage);
  m.onBeforeCompile = (s) => { s.uniforms.uTime = U.uTime; s.vertexShader = `attribute float aL; attribute vec4 aW; attribute vec3 aLt; uniform float uTime; varying vec3 vLt; varying vec3 vCat;\n` + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      { float sit = aW.z, l = aL; vCat = position; vLt = aLt;
        if (l > 0.5 && l < 4.5) { float a = aW.y * sin(aW.x + (l == 1.0 || l == 4.0 ? 0.0 : 3.1416)) * 0.55, h = 0.2; vec3 q = transformed; float z0 = l < 2.5 ? 0.13 : -0.13; if (l > 2.5) a = mix(a, -1.35, sit); q.y -= h; q.z -= z0; q.yz = mat2(cos(a), sin(a), -sin(a), cos(a)) * q.yz; q.y += h; q.z += z0; if (l > 2.5) { q.y -= 0.115 * sit; q.z += 0.03 * sit; } transformed = q; }
        else { if (l > 4.5 && l < 5.5) { float u = clamp((-0.18 - position.z) / 0.15, 0.0, 1.0) + max(0.0, position.y - 0.36) * 4.0; transformed.x += sin(uTime * 1.6 + aW.x * 0.5 + u) * 0.07 * u; transformed.y = mix(transformed.y, 0.05 + (transformed.y - 0.25) * 0.15, sit); transformed.z -= 0.0; }
          else { float t = -0.75 * sit; vec3 q = transformed; q.y -= 0.21; q.z -= 0.13; q.yz = mat2(cos(t), sin(t), -sin(t), cos(t)) * q.yz; q.y += 0.21 + 0.045 * sit; q.z += 0.13; if (l > 5.5) { vec3 c = vec3(0.0, 0.31, 0.2), e = transformed - c; float y = aW.w; e.xz = mat2(cos(y), -sin(y), sin(y), cos(y)) * e.xz; q = c + e + vec3(0.0, 0.045 * sit, -0.05 * sit); } else q.y += 0.006 * sin(aW.x * 2.0) * aW.y; transformed = q; } } }`);
    s.fragmentShader = 'varying vec3 vLt; varying vec3 vCat;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= 0.86 + 0.2 * smoothstep(-0.2, 0.6, sin(vCat.z * 70.0 + sin(vCat.y * 30.0)));').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * vLt * 1.3;'); };
  m.customProgramCacheKey = () => 'bay-cat';
  const mesh = new THREE.InstancedMesh(g, m, n); mesh.name = 'cats'; mesh.frustumCulled = false; const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1), eye = new THREE.Vector3(), r = rng(17);
  const K = rounds.map((o, i) => { mesh.setColorAt(i, new THREE.Color(o.color)); const len = []; let d = 0; for (let k = 0; k < o.pts.length; k++) { len.push(d); const a = o.pts[k], b = o.pts[(k + 1) % o.pts.length]; if (k < o.pts.length - 1 || o.loop) d += Math.hypot(b[0] - a[0], b[2] - a[2]); } return { ...o, len, all: d, s: d * r(), dir: 1, mood: 'walk', left: 3 + r() * 8, v: 0, sit: 0, ph: 0, yaw: 0, hy: 0, k: 0 }; });
  const spot = (q, s) => { if (q.loop) s = ((s % q.all) + q.all) % q.all; let k = q.len.length - 1; while (k > 0 && q.len[k] > s) k--; if (!q.loop) k = Math.min(k, q.pts.length - 2); const a = q.pts[k], b = q.pts[(k + 1) % q.pts.length], l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, t = Math.min(1, (s - q.len[k]) / l); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, Math.atan2(b[0] - a[0], b[2] - a[2])]; };
  return { mesh, frame(dt, cam) {
    if (cam) eye.setFromMatrixPosition(cam.matrixWorld);
    K.forEach((q, i) => {
      q.left -= dt; let [x, y, z, way] = spot(q, q.s); const d = Math.hypot(eye.x - x, eye.z - z) + Math.abs(eye.y - 1.6 - y) * 0.5, scared = d < 1.25;
      if (scared) { q.mood = 'trot'; q.left = 1.6; } else if (q.left <= 0) { q.mood = q.mood === 'walk' ? 'sit' : 'walk'; q.left = q.mood === 'sit' ? 5 + r() * 14 : 4 + r() * 9; if (q.mood === 'walk' && !q.loop && r() < 0.3) q.dir = -q.dir; }
      const v = q.mood === 'sit' ? 0 : q.mood === 'trot' ? 2.1 : 0.55; q.v += (v - q.v) * Math.min(1, dt * 5); q.s += q.v * dt * q.dir; if (!q.loop) { if (q.s < 0) { q.s = 0; q.dir = 1; } if (q.s > q.all) { q.s = q.all; q.dir = -1; } }
      q.ph += q.v * dt * 13; q.sit += ((q.mood === 'sit' && q.v < 0.12 ? 1 : 0) - q.sit) * Math.min(1, dt * 4); [x, y, z, way] = spot(q, q.s); if (q.dir < 0) way += Math.PI; let e = way - q.yaw; e -= TAU * Math.round(e / TAU); q.yaw += e * Math.min(1, dt * 7);
      let h = d < 5 ? Math.atan2(eye.x - x, eye.z - z) - q.yaw : 0.5 * Math.sin(U.uTime.value * 0.5 + i * 2); h -= TAU * Math.round(h / TAU); h = Math.max(-1.2, Math.min(1.2, h)); q.hy += (h - q.hy) * Math.min(1, dt * 4);
      M.compose(V.set(x, y, z), Q.setFromAxisAngle(UP, q.yaw), ONE); mesh.setMatrixAt(i, M); W.setXYZW(i, q.ph, Math.min(1, q.v * 1.8), q.sit, q.hy);
      if ((q.k = (q.k + 1) % 30) === 1 && lightAt) { const c = lightAt(x, y + 0.3, z); L.setXYZ(i, c[0], c[1], c[2]); L.needsUpdate = true; }
    }); mesh.instanceMatrix.needsUpdate = true; W.needsUpdate = true;
  } };
}

// ---------- what floats: one pile, each thing in it rides the waves about its own middle ----------
export const BOB = { head: 'attribute vec4 aB; uniform vec3 uBed;\n', body: ` { float t = uTime * 1.15 + aB.z; vec2 r = (vec2(sin(t * 0.9), cos(t * 0.73 + 1.0)) * 0.05 + vec2(sin(t * 2.1 + 2.0), 0.0) * 0.015) * aB.w; vec3 o = vec3(aB.x, ${SEA.toFixed(2)}, aB.y), q = transformed - o; q.y += -q.x * r.x + q.z * r.y; q.x += q.y * r.x; q.z -= q.y * r.y; transformed = o + q + vec3(sin(t * 0.31), 0.75 * sin(t * 1.3), cos(t * 0.27)) * 0.09 * aB.w; transformed.y -= uBed.x * step(aB.y, uBed.y); }\n` };
export function floaty(m) {   // a material of mat.js that rides the waves
  if (m.isShaderMaterial) m.vertexShader = BOB.head + m.vertexShader.replace('vec4 mvPosition', BOB.body + 'vec4 mvPosition');
  else { const was = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { was(s, r); s.vertexShader = BOB.head + (/uniform float uTime/.test(s.vertexShader) ? '' : 'uniform float uTime;\n') + s.vertexShader.replace('#include <project_vertex>', BOB.body + '#include <project_vertex>'); }; m.customProgramCacheKey = () => 'bay-solid-afloat'; }
  return m;
}
export function rideOn(meshes, riders) {   // meshes: [solid, glow] of the pile (or whichever there are)
  for (const m of meshes) { const k = m.userData.lit ? 0 : 1, n = m.geometry.attributes.position.count, a = new Float32Array(n * 4); for (const q of riders) for (let i = q.from[k]; i < q.to[k]; i++) a.set([q.x, q.z, q.ph, q.amp], i * 4); m.geometry.setAttribute('aB', new THREE.BufferAttribute(a, 4)); m.matrixAutoUpdate = false; m.frustumCulled = false; }
}
