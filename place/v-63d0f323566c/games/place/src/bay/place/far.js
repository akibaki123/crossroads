// What stands far out on the open sea (his 29 Dec): ranges of islands one behind the other, paler and warmer the farther they are,
// mist where they meet the water, a great mammoth of stone wading far out, two tiny sails. Painted once into the corners: ONE draw,
// some thousands of triangles, nothing worked out a frame. In METRES, round the bay's middle; an azimuth is atan2(x, z) as everywhere (degrees here).
import * as THREE from 'three';
import { NOISE, U } from './mat.js';

const C = [-1.46, 19.7], D = Math.PI / 180;   // (the bay's middle, metres)
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), clamp = (v) => Math.max(0, Math.min(1, v)), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const hsh = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const noise = (x) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return hsh(i) + (hsh(i + 1) - hsh(i)) * u; };

// the sky low down, the same colours as sky.js's dome (linear): what a far thing fades into
function skyAt(a, y, sun) {
  let c = mix([1.0, 0.34, 0.11], [1.0, 0.54, 0.19], smooth(-0.05, 0.02, y)); c = mix(c, [0.96, 0.28, 0.2], smooth(0.03, 0.12, y)); c = mix(c, [0.55, 0.14, 0.27], smooth(0.1, 0.24, y));
  const s = Math.max(0, Math.sin(a) * sun.x * Math.cos(y) + Math.sin(y) * sun.y + Math.cos(a) * sun.z * Math.cos(y)), g = s ** 24 * 0.4;
  return [c[0] + g, c[1] + 0.42 * g, c[2] + 0.12 * g];
}

// R: how far; haze: how much of the sky is in it; mist: how high the mist stands (m); isles: [from, to (degrees), height (m), seed]
const RANGES = [
  { R: 465, haze: 0.5, mist: 6, isles: [[9, 34, 30, 3], [27, 71, 46, 11], [62, 96, 30, 5], [90, 148, 62, 8], [142, 178, 36, 2], [-182, -128, 48, 13], [-134, -84, 60, 17], [-90, -52, 34, 4], [-60, -24, 44, 21]] },
  { R: 345, haze: 0.24, mist: 3.6, isles: [[57, 84, 24, 31], [101, 127, 31, 7], [118, 150, 18, 9], [-78, -44, 25, 19], [-160, -122, 27, 23]] },
  { R: 240, haze: 0.05, mist: 1.8, isles: [[90, 103, 10, 41], [104.5, 108, 6.5, 42], [-57, -47, 8.5, 43], [-112, -90, 17, 45], [64, 67.5, 5, 46], [12.5, 15, 9, 47]] },
];

export function buildFar(sun) {
  const pos = [], col = [], mist = [], par = [], sunAz = Math.atan2(sun.x, sun.z);
  const at = (a, R, y) => [C[0] + Math.sin(a) * R, y, C[1] + Math.cos(a) * R];
  // one triangle: corners [x, y, z], its colour, the mist's colour there, [how high the mist stands, drift rad/s]
  const tri = (p, c, m, q) => { for (let i = 0; i < 3; i++) { pos.push(...p[i]); col.push(...c); mist.push(...m); par.push(...q); } };
  const quad = (p, c, m, q) => { tri([p[0], p[1], p[2]], c, m, q); tri([p[0], p[2], p[3]], c, m, q); };
  const shaded = (p, c, m, q) => { for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(...p[i]); col.push(...c[i]); mist.push(...m); par.push(...q); } };   // (a colour to each corner: the light goes over softly)

  for (const { R, haze, mist: mh, isles } of RANGES) for (const [from, to, H, seed] of isles) {
    // its outline: a few summits of their own steepness on a low shore, broken a little
    const peaks = Array.from({ length: 2 + (seed % 3) }, (_, i) => ({ c: 0.18 + 0.64 * hsh(seed * 7 + i * 13), h: i ? 0.38 + 0.45 * hsh(seed + i * 5) : 1, w: 0.22 + 0.3 * hsh(seed * 3 + i) }));
    const h = (t) => { if (t <= 0 || t >= 1) return 0; let v = 0.13 * Math.sin(Math.PI * t) ** 0.5; for (const p of peaks) v = Math.max(v, p.h * clamp(1 - Math.abs(t - p.c) / p.w) ** 1.35);
      return 1.25 * H * Math.max(0, v * Math.min(1, t * 7, (1 - t) * 7) + (noise(t * 17 + seed) - 0.5) * 0.09 * Math.sin(Math.PI * t) + (noise(t * 53 + seed) - 0.5) * 0.03 * Math.sin(Math.PI * t)); };
    const n = Math.max(12, Math.round((to - from) / 0.6));
    for (let i = 0; i < n; i++) {
      const t0 = i / n, t1 = (i + 1) / n, t = (t0 + t1) / 2, a0 = (from + (to - from) * t0) * D, a1 = (from + (to - from) * t1) * D, am = (a0 + a1) / 2, h0 = h(t0), h1 = h(t1);
      const toward = Math.sin(sunAz - am) >= 0 ? 1 : -1, warm = clamp(0.5 + 0.5 * Math.cos(sunAz - am));   // (which way along the outline the sun is; how near to under it we look)
      const haz = mix(skyAt(am, 0.07, sun), [0.42, 0.15, 0.36], 0.35), m = mix(skyAt(am, 0.015, sun), haz, 0.4);
      const lit = (tt) => smooth(-0.012 * H, 0.022 * H, h(tt) - h(tt + toward * 0.018));   // (a face that falls away towards the sun has its light)
      const dark = (up) => [0.075 + 0.02 * up, 0.022, 0.15 + 0.03 * up], glow = mix([0.27, 0.065, 0.17], [0.52, 0.13, 0.13], warm);
      const tone = (l, up) => mix(mix(dark(up), glow, l), haz, haze);
      const rim = (hh) => Math.min(hh, 0.5 + hh * 0.07), edge = mix(mix([0.55, 0.2, 0.3], [1.35, 0.6, 0.24], warm), haz, haze * 0.55);
      // three bands from the water to the outline; the line between light and shade runs aslant down from the summits
      const y = (hh, k) => k === 0 ? -3 : k === 1 ? hh * 0.5 : k === 2 ? hh - rim(hh) : hh, lean = [0.09, 0.06, 0.012];
      const corners = (k0, k1) => [at(a0, R, y(h0, k0)), at(a1, R, y(h1, k0)), at(a1, R, y(h1, k1)), at(a0, R, y(h0, k1))];
      const c = (tt, k) => tone(lit(tt + toward * lean[k]), k / 2);
      for (const k of [0, 1]) shaded(corners(k, k + 1), [c(t0, k), c(t1, k), c(t1, k + 1), c(t0, k + 1)], m, [mh, 0]);
      const e = (tt) => mix(tone(0, 1), edge, lit(tt));
      shaded(corners(2, 3), [e(t0), e(t1), e(t1), e(t0)], m, [mh, 0]);
    }
  }

  // THE MAMMOTH: of stone, as big as a mountain, wading far out with its head towards the sun. u: forward, v: up from the water
  {
    const a0 = 43 * D, R = 405, K = 1.25, haze = 0.17, flat = (u, v, nearer = 0) => { const p = at(a0, R - nearer, v * K - 0.6); return [p[0] - Math.cos(a0) * u * K, p[1], p[2] + Math.sin(a0) * u * K]; };
    const haz = mix(skyAt(a0, 0.07, sun), [0.42, 0.15, 0.36], 0.35), m = mix(skyAt(a0, 0.015, sun), haz, 0.4), hz = (c, k = haze) => mix(c, haz, k);
    const shape = (pts, c, nearer) => { const v = pts.map(([u, w]) => new THREE.Vector2(u, w)); for (const f of THREE.ShapeUtils.triangulateShape(v, [])) tri(f.map((i) => flat(pts[i][0], pts[i][1], nearer)), c, m, [7.5, 0]); };
    const body = [[-42, -3], [-45, 12], [-46, 22], [-49, 17], [-47.5, 28], [-42, 36], [-33, 40], [-22, 41.5], [-10, 45], [-1, 52], [6, 56], [13, 55.5], [18, 50], [21, 49.5], [24, 55], [29, 60], [34, 60.5], [39, 57], [42.5, 50], [44, 42], [45.5, 33], [48, 24], [51, 16], [54.5, 11], [58.5, 9.5], [61, 12], [63.5, 13], [64, 9], [61, 4.5], [55, 3], [49.5, 5.5], [45, 11], [41.5, 19], [38, 26], [34, 27], [31, 22], [30, 12], [31, -3], [17, -3], [15, 6], [9, 12], [0, 14], [-10, 12.5], [-17, 8], [-21, -3]];
    shape(body, hz([0.085, 0.025, 0.17]), 0);
    // the light on its back and brow: a strip inside the outline wherever the outline looks up or towards the sun
    const ccw = THREE.ShapeUtils.area(body.map(([u, w]) => new THREE.Vector2(u, w))) > 0 ? 1 : -1, nrm = body.map(([u, w], i) => { const [pu, pw] = body[(i + body.length - 1) % body.length], [qu, qw] = body[(i + 1) % body.length], x = (qw - pw) * ccw, y = -(qu - pu) * ccw, l = Math.hypot(x, y) || 1; return [x / l, y / l]; });
    const edge = hz([1.3, 0.55, 0.24], 0.22);
    for (let i = 0; i < body.length; i++) { const j = (i + 1) % body.length, A = body[i], B = body[j]; if (A[1] < 0 || B[1] < 0) continue;
      const w = (k) => 2.1 * clamp(nrm[k][0] * 0.75 + nrm[k][1] * 0.66), wa = w(i), wb = w(j); if (wa + wb < 0.2) continue;
      quad([flat(A[0], A[1], 1.2), flat(B[0], B[1], 1.2), flat(B[0] - nrm[j][0] * wb, B[1] - nrm[j][1] * wb, 1.2), flat(A[0] - nrm[i][0] * wa, A[1] - nrm[i][1] * wa, 1.2)], edge, m, [7.5, 0]); }
    shape([[17, 46], [23, 49], [27.5, 45], [27, 37], [23, 29], [19.5, 33], [16.5, 39]], hz([0.19, 0.05, 0.2]), 1.6);   // the ear
    shape([[35.5, 47], [38.2, 48.2], [39, 46.4], [36.6, 45.6]], hz([1.6, 0.8, 0.3], 0.15), 2);   // an eye that catches the sun
    shape([[38, 33], [44, 25], [52, 19], [62, 18.5], [70, 23], [75, 31], [75.5, 40], [72, 46], [72.5, 38], [69, 31], [63, 26.5], [55, 25.5], [48, 29], [42.5, 36.5]], hz([1.0, 0.5, 0.3], 0.38), 3);   // the tusk
    shape([[33, 30], [38, 22], [46, 15], [55, 13], [63, 16], [68, 21], [61, 20.5], [53, 19.5], [45, 22.5], [38, 30], [36, 34]], hz([0.42, 0.17, 0.24], 0.35), 2.4);   // the other one behind it
  }

  // two sails, tiny, going round very slowly
  for (const [deg, R, way] of [[72, 185, 0.0016], [-70, 215, -0.0012]]) {
    const a = deg * D, haz = skyAt(a, 0.03, sun), m = mix(skyAt(a, 0.01, sun), haz, 0.5), q = [0.5, way];
    const p = (u, v) => { const o = at(a, R, v); return [o[0] - Math.cos(a) * u, o[1], o[2] + Math.sin(a) * u]; };
    tri([p(-0.2, 0.9), p(3.0, 0.9), p(-0.2, 7.2)], mix([1.3, 0.72, 0.42], haz, 0.2), m, q);
    tri([p(-0.7, 1.1), p(-2.8, 1.1), p(-0.7, 5.6)], mix([0.55, 0.17, 0.2], haz, 0.2), m, q);
    const hull = mix([0.08, 0.025, 0.1], haz, 0.15); quad([p(-3, -0.4), p(3.2, -0.4), p(3.9, 0.8), p(-3.6, 0.8)], hull, m, q);
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aH', new THREE.Float32BufferAttribute(mist, 3)); g.setAttribute('aP', new THREE.Float32BufferAttribute(par, 2));
  const mat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: { uTime: U.uTime, uC: { value: new THREE.Vector2(...C) } },
    vertexShader: `attribute vec3 aC, aH; attribute vec2 aP; uniform float uTime; uniform vec2 uC; varying vec3 vC, vH, vP; varying float vM;
      void main() { vec3 p = position; if (aP.y != 0.0) { float a = aP.y * uTime, c = cos(a), s = sin(a); p.xz = uC + mat2(c, -s, s, c) * (p.xz - uC); }
        vC = aC; vH = aH; vM = aP.x; vP = p; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `varying vec3 vC, vH, vP; varying float vM; uniform float uTime;
      #include <common>
      ${NOISE}
      void main() {   // mist lies on the water and drifts, thicker here and thinner there
        float w = ns(vP.xz * 0.035 + vec2(uTime * 0.02, 0.0)), top = vM * (0.45 + 1.1 * w);
        vec3 c = mix(vC, vH, 0.85 * exp(-pow(max(vP.y + 0.3, 0.0) / top, 1.6)));
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.name = 'far'; return m;
}
