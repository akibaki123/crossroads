// THE VIEW through the glass (Akiman, 29 Dec: "an epic 360 view around the room that reaches far and wide ... I want it to feel like wow ... around it we have different biomes"). The room stands on a crag, H over the land.
// Far: ONE sphere with the sky in it, worked out along each look; under it the land itself, real ground with real heights (land.js, made by tools/kula-land.py), and on it the giant and the ships. Near: the tower of rock and the islands that hang round it.
// The biomes: index.js `VIEW` (a: the angle round the room, x = cos a, z = sin a).
import * as THREE from 'three';
import { Pile } from '../../kit/mesh.js';
import { R, SUN, VIEW, biomes, noise, fbm, smooth } from './index.js';
import { rnd } from './space.js';
import { createTower } from './tower.js';
import { DEPTH, cloudMat, landMat, landParts, loadLand, movers } from './land.js';
const PI = Math.PI, TAU = PI * 2, H = VIEW.H, OUT = `
      #include <tonemapping_fragment>
      #include <colorspace_fragment>`;
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const tex = (c, o = {}) => { const t = new THREE.CanvasTexture(c); t.colorSpace = o.data ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = THREE.RepeatWrapping; t.wrapT = o.tile ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; if (o.flip === false) t.flipY = false; if (o.alpha) t.premultiplyAlpha = true; return t; };
// noise round a circle, so that a ring has no seam
const round = (a, f, k) => fbm(Math.cos(a) * f + k, Math.sin(a) * f + k * 1.7);
const ridged = (a, f, k) => { let v = 0, w = 0.62, s = f; for (let i = 0; i < 4; i++) { v += w * (1 - Math.abs(noise(Math.cos(a) * s + k + i * 7, Math.sin(a) * s + k * 1.3) * 2 - 1)); w *= 0.46; s *= 2.2; } return v / 1.12; };

// a soft white stuff that repeats: clouds in the sky, the cloud sea
function paintCloud() {
  const N = 512, [c, g] = canvas(N, N), rn = rnd(33); g.fillStyle = '#000'; g.fillRect(0, 0, N, N);
  const blob = (x, y, r, a) => { for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) { const X = x + ox, Y = y + oy; if (X + r < 0 || X - r > N || Y + r < 0 || Y - r > N) continue; const q = g.createRadialGradient(X, Y, 0, X, Y, r); q.addColorStop(0, `rgba(255,255,255,${a})`); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(X - r, Y - r, r * 2, r * 2); } };
  for (let i = 0; i < 70; i++) { const x = rn() * N, y = rn() * N; for (let k = 0; k < 14; k++) blob(x + (rn() - 0.5) * 120, y + (rn() - 0.5) * 60, 8 + rn() * 34, 0.16 + rn() * 0.2); }
  return tex(c, { tile: true, data: true });
}

// ---------------------------------------------------------------- the air by angle: one strip round the room (row 0 the sky low down, 1 higher, 2 the haze over the land, 3 how much storm, sea, snow, cloud), so that it flows from one into the next
const AIR = { sea: [[0.8, 0.24, 0.05], [0.4, 0.12, 0.18], [0.46, 0.18, 0.12]], desert: [[0.72, 0.34, 0.12], [0.28, 0.2, 0.34], [0.55, 0.26, 0.13]], storm: [[0.24, 0.13, 0.12], [0.09, 0.09, 0.19], [0.1, 0.075, 0.12]], snow: [[0.34, 0.47, 0.66], [0.07, 0.2, 0.56], [0.26, 0.35, 0.55]], green: [[0.5, 0.42, 0.36], [0.12, 0.28, 0.58], [0.24, 0.3, 0.4]], cloud: [[0.62, 0.36, 0.28], [0.2, 0.24, 0.52], [0.36, 0.26, 0.34]] };
function airStrip() {
  const W = 256, D = new Uint8Array(W * 4 * 4);
  for (let x = 0; x < W; x++) { const w = biomes((x / W - 0.5) * TAU); for (let row = 0; row < 3; row++) for (let c = 0; c < 3; c++) D[(row * W + x) * 4 + c] = Math.round(Object.keys(w).reduce((v, n) => v + AIR[n][row][c] * w[n], 0) * 255 / 1.25); ['storm', 'sea', 'snow', 'cloud'].forEach((n, c) => { D[(3 * W + x) * 4 + c] = Math.round(w[n] * 255); }); }
  const t = new THREE.DataTexture(D, W, 4); t.wrapS = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

// ---------------------------------------------------------------- THIN CLOUD DRIFTING UNDER HIM (Akiman, 30 Dec: "so it feels like we in a tower"): three sheets, 12 (only close round the tower), 24 and 38 m under the floor. One sum for the far ball and every near thing,
// so that the tower and the islands go down into the same cloud that hides the land. o: his eye, d: the look, end: how far along it the thing seen is. (wants uCl, uAir, uT)
const VEIL = `
    vec3 veil(vec3 col, vec3 o, vec3 d, float end) { if (d.y > -0.03) return col;   // (nothing to add there: spare the card)
      for (int i = 0; i < 3; i++) { float fi = float(i), t = (fi < 0.5 ? 12.0 : 10.0 + fi * 14.0) + o.y; t /= max(-d.y, 0.025); vec2 cp = o.xz + d.xz * t; float ca = atan(cp.y, cp.x), r = length(cp), near = 1.0 - smoothstep(12.0, 48.0, r);
        float n = texture2D(uCl, cp * 0.0105 * (fi < 0.5 ? 2.2 : 1.0) + vec2(uT * 0.0042 + fi * 0.31, uT * (0.0047 - fi * 0.003))).r * 0.75 + texture2D(uCl, cp * 0.033 - vec2(uT * 0.006, fi * 0.5)).r * 0.4;
        float th = fi < 0.5 ? mix(1.3, 0.6, near) : mix(0.74, 0.64 - (fi - 1.0) * 0.52, near), most = fi < 0.5 ? 0.35 : mix(0.0, 0.9, near);
        float cov = smoothstep(th - 0.06, th + 0.34, n) * smoothstep(0.03, 0.14, -d.y) * (1.0 - smoothstep(80.0, 230.0, t)) * step(t, end) * most;
        vec3 cc = mix(vec3(0.17, 0.17, 0.33), textureLod(uAir, vec2(ca / 6.2831853 + 0.5, 0.125), 0.0).rgb * 0.55 + vec3(0.48, 0.42, 0.45), smoothstep(0.1, 1.0, n));
        col = mix(col, cc, cov); }
      return col; }`;

// ---------------------------------------------------------------- the far world, one ball round everything
function farWorld(lit, P) {
  const u = { uO: lit.uO, uT: { value: 0 }, uPx: { value: 0.002 }, uFlash: { value: 0 }, uBolt: { value: 0 }, uAir: { value: airStrip() }, uCl: { value: P.cloud }, uRock: { value: P.rock } };
  const f = (v) => v.toFixed(4), sun = new THREE.Vector3(Math.cos(VIEW.at.sea) * Math.cos(VIEW.low), Math.sin(VIEW.low), Math.sin(VIEW.at.sea) * Math.cos(VIEW.low));
  const m = new THREE.Mesh(new THREE.SphereGeometry(50, 48, 24), new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; gl_Position.z = gl_Position.w * 0.99999; }',
    fragmentShader: `varying vec3 vW; uniform vec3 uO; uniform float uT, uPx, uFlash, uBolt; uniform sampler2D uCl, uAir;
    vec4 air(float a, float row) { return textureLod(uAir, vec2(a / 6.2831853 + 0.5, (row + 0.5) / 4.0), 0.0); }
    const vec3 SUNV = vec3(${f(sun.x)}, ${f(sun.y)}, ${f(sun.z)});
    float wrap(float a) { return mod(a + ${f(PI)}, ${f(TAU)}) - ${f(PI)}; }
    float sector(float a, float c, float w) { float q = wrap(a - c) / w; q *= q; return exp(-q * q); }
    void main() {
      vec3 o = cameraPosition - uO, d = normalize(vW - cameraPosition); float a = atan(d.z, d.x), h = d.y;
      vec4 wt = air(a, 3.0); float wStorm = wt.r, wSea = wt.g;
      // the sky: warm low down, deep overhead; its colours go round with what lies under them
      vec3 low = air(a, 0.0).rgb * 1.25, mid = air(a, 1.0).rgb * 1.25;
      vec3 sky = mix(low, mid, smoothstep(0.0, 0.17, h)); sky = mix(sky, vec3(0.05, 0.12, 0.4), smoothstep(0.1, 0.45, h)); sky = mix(sky, vec3(0.025, 0.06, 0.24), smoothstep(0.4, 1.0, h));
      vec2 cq = d.xz / (max(h, 0.0) + 0.16); float k1 = texture2D(uCl, cq * 0.11 + vec2(uT * 0.0016, 0.0)).r, k2 = texture2D(uCl, cq * 0.29 + vec2(0.37, uT * 0.0024)).r, k = smoothstep(0.28, 0.85, k1 * 0.8 + k2 * 0.45) * smoothstep(0.015, 0.12, h);
      float s = max(0.0, dot(d, SUNV)); sky = mix(sky, mix(vec3(0.8, 0.6, 0.55), vec3(0.95, 0.3, 0.13), wSea) * (0.55 + 0.6 * k2), k * 0.52);
      sky += vec3(1.0, 0.4, 0.08) * (pow(s, 40.0) * 0.28 + pow(s, 4.0) * 0.05 * wSea) + vec3(1.4, 0.85, 0.35) * (pow(s, 900.0) * 0.6 + smoothstep(0.99935, 0.99955, s) * 3.0) * (1.0 - k * 0.7);
      // the storm: a front of dark cloud that lowers and thickens toward its middle
      float billow = texture2D(uCl, vec2(wrap(a - ${f(VIEW.at.storm)}) * 0.9 + uT * 0.004, h * 2.2)).r, bank = smoothstep(0.02, 0.75, wStorm) * smoothstep(0.34, 0.2, h - billow * 0.2 + (1.0 - wStorm) * 0.16); vec3 dark = mix(vec3(0.03, 0.03, 0.065), vec3(0.19, 0.13, 0.2), billow); dark = mix(dark, vec3(0.3, 0.1, 0.05), sector(a, ${f(VIEW.volcano)}, 0.12) * smoothstep(0.2, 0.02, h));
      dark += vec3(0.55, 0.6, 0.9) * uFlash * (0.15 + billow * billow) * sector(a, uBolt, 0.16); sky = mix(sky, dark, bank * (0.55 + 0.41 * wStorm));
      // lightning, a crooked line down out of it
      if (uFlash > 0.01 && h < 0.2 && abs(wrap(a - uBolt)) < 0.2) { float x = wrap(a - uBolt), j = (texture2D(uCl, vec2(h * 5.0 + uBolt, 0.31)).r - 0.5) * 0.07 + (texture2D(uCl, vec2(h * 17.0, uBolt)).r - 0.5) * 0.02; float l = abs(x - j), l2 = abs(x - j - (0.1 - h) * 0.6 * step(h, 0.1)); float w = max(uPx * 1.4, 0.0016); sky += vec3(0.85, 0.85, 1.0) * uFlash * (smoothstep(w * 1.6, 0.0, min(l, l2)) * 2.0 + exp(-min(l, l2) * 110.0) * 0.45) * smoothstep(0.19, 0.14, h) * smoothstep(-0.07, -0.02, h); }
      vec3 col = sky;
      gl_FragColor = vec4(col, 1.0);${OUT} }` }));
  m.renderOrder = 1; m.frustumCulled = false; m.name = 'the far world';
  return { m, u };
}

// ---------------------------------------------------------------- near: real things, in metres
const solid = (lit, far, extra = '', wave = '', face = '') => new THREE.ShaderMaterial({ uniforms: { uO: lit.uO, uT: far.uT, uCl: far.uCl, uAir: far.uAir, uRock: far.uRock }, vertexColors: true, side: THREE.DoubleSide,
  vertexShader: `centroid varying vec3 vL, vN, vC, vP; attribute float aR; varying float vR; uniform vec3 uO; uniform float uT; ${extra} void main() { vec3 p = position; vP = position; vR = aR; ${wave} vec4 w = modelMatrix * vec4(p, 1.0); vL = w.xyz - uO; vN = mat3(modelMatrix) * normal; vC = color; gl_Position = projectionMatrix * viewMatrix * w; ${DEPTH} }`,
  fragmentShader: `centroid varying vec3 vL, vN, vC, vP; varying float vR; uniform vec3 uO; uniform float uT; uniform sampler2D uCl, uAir, uRock; ${VEIL}
    void main() { vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0), tone = vC;
    if (vR > 0.75) { vec3 k = pow(abs(n), vec3(4.0)); k /= k.x + k.y + k.z; vec3 a = texture2D(uRock, vP.zy * 0.13, 0.8).rgb * k.x + texture2D(uRock, vP.xz * 0.13, 0.8).rgb * k.y + texture2D(uRock, vP.xy * 0.13, 0.8).rgb * k.z, b = texture2D(uRock, vP.zy * 0.47, 0.8).rgb * k.x + texture2D(uRock, vP.xz * 0.47, 0.8).rgb * k.y + texture2D(uRock, vP.xy * 0.47, 0.8).rgb * k.z; vec2 l = a.yz - 0.5 + 0.7 * (b.yz - 0.5); n = normalize(n - vec3(l.x * (k.y + k.z), l.y * (k.x + k.z), l.x * k.x + l.y * k.y) * smoothstep(0.05, 0.5, abs(dot(n, normalize(cameraPosition - uO - vL))))); tone *= (0.45 + 1.0 * a.x) * (0.55 + 0.75 * b.x); }
    else if (vR > 0.25) tone *= 0.62 + 0.5 * texture2D(uCl, vP.xz * 0.23).r + 0.5 * texture2D(uCl, vP.zx * 0.9).r;   /* (aR: 1 bare rock, 0.5 grass, sand, snow, ash) */ vec3 L = vec3(1.25, 0.9, 0.56) * max(0.0, dot(n, vec3(${SUN.map((v) => v.toFixed(4)).join()}))) + mix(vec3(0.16, 0.11, 0.1), vec3(0.2, 0.24, 0.38), n.y * 0.5 + 0.5) + vec3(0.22, 0.17, 0.2) * max(0.0, -n.y); vec3 o = cameraPosition - uO; float d = length(o - vL);
    vec3 c = mix(tone * L, vec3(0.5, 0.36, 0.3), smoothstep(14.0, 90.0, d) * 0.6 + smoothstep(-6.0, -52.0, vL.y) * 0.35); ${face} gl_FragColor = vec4(veil(c, o, (vL - o) / d, d), 1.0);${OUT} }` });
const mesh = (p, mat, name) => { const m = new THREE.Mesh(p.geometry(null), mat); m.name = name; m.frustumCulled = false; return m; };
export { cragAt } from './tower.js';
// --- THE ISLANDS THAT HANG ROUND THE TOWER (Akiman, 30 Dec: "a couple of floating islands around this place ... but not all on one side"). a: round the room, r: how far out, y: its ground from the floor (some under his eyes,
// some over), R: how wide to the side, deep: how far its rock hangs. Each rises and sinks a little, all of it at once, so that it reads as floating and not as left there
export const ISLES = {
  chapel: { a: -1.15, r: 25, y: -6.5, R: 5.2, deep: 8, top: 0x3a6c28, lip: 0x5a4a30, rock: 0x6a5648 },
  ice: { a: -2.22, r: 27, y: -3.5, R: 3.9, deep: 7.5, top: 0xeef4fc, lip: 0xa8c4dc, rock: 0x5a6478 },
  fire: { a: 3.02, r: 28, y: -2.5, R: 4.2, deep: 7, top: 0x241c22, lip: 0x1a141a, rock: 0x2c2028, lava: true },
  mill: { a: 1.98, r: 24, y: -7, R: 4.2, deep: 6.5, top: 0xc89850, lip: 0x8a5a30, rock: 0x9a5a38 },
  falls: { a: 0.12, r: 27, y: 3.0, R: 5, deep: 8, top: 0x3c7c3a, lip: 0x4a4434, rock: 0x8a7a84 },
};
const tris = () => { const P = [], C = [], c = new THREE.Color(); return { P, C, tri(a, b, d, hex, k = 1) { c.set(hex); for (const q of [a, b, d]) { P.push(...q); C.push(c.r * k, c.g * k, c.b * k); } }, geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return g; } }; };
// the body of an island: a flat ground with a broken rim, rock narrowing under it to a point off the middle, smaller teeth hanging round. In its own metres, the ground at 0. glow: what burns in the rock
function isleRock(o, seed, lip) {   // (lip: the way, rad, at which the rim is held at its full width: the water goes over there)
  const rn = rnd(seed), rr = (a, b) => a + (b - a) * rn(), t = tris(), glow = tris(), N = 22, LV = [[0, 1], [0.07, 1.04], [0.14, 0.86], [0.3, 0.74], [0.46, 0.5], [0.64, 0.36], [0.82, 0.18]], held = (i) => lip !== null && Math.abs(Math.atan2(Math.sin(i / N * TAU - lip), Math.cos(i / N * TAU - lip))) < 0.45, rim = Array.from({ length: N }, (_, i) => { const v = rr(0.78, 1.18); return held(i) ? 1 : v; });
  const tipX = rr(-0.15, 0.15) * o.R, tipZ = rr(-0.15, 0.15) * o.R, rings = LV.map(([d, k], j) => Array.from({ length: N }, (_, i) => { const a = i / N * TAU, q = j > 1 ? rr(0.72, 1.3) : 1, m = o.R * k * rim[i] * (held(i) ? Math.min(1, q) : q); return [Math.cos(a) * m + tipX * d, -o.deep * d * (j > 1 ? rr(0.8, 1.2) : j ? rr(0.8, 1.3) : 0), Math.sin(a) * m + tipZ * d]; })), tip = [tipX, -o.deep, tipZ];
  const face = (a, b, c, hex, k, burns) => (burns && rn() < 0.07 ? glow.tri(a, b, c, rn() < 0.3 ? 0xffc040 : 0xe0480c) : t.tri(a, b, c, hex, k));
  for (let i = 0; i < N; i++) { const q = (i + 1) % N;
    t.tri([0, 0, 0], rings[0][q], rings[0][i], o.top, rr(0.9, 1.1));
    for (let j = 0; j < rings.length - 1; j++) { const hex = j < 1 ? o.lip : o.rock, k = rr(0.7, 1.25) * (1 - j * 0.06); face(rings[j][i], rings[j][q], rings[j + 1][i], hex, k, o.lava && j > 1); face(rings[j][q], rings[j + 1][q], rings[j + 1][i], hex, k * rr(0.85, 1.1), o.lava && j > 1); }
    t.tri(rings[rings.length - 1][i], rings[rings.length - 1][q], tip, o.rock, rr(0.55, 0.9)); }
  for (let n = 0; n < 7; n++) { const a = rn() * TAU, m = o.R * rr(0.2, 0.72), cx = Math.cos(a) * m, cz = Math.sin(a) * m, y = -o.deep * (0.62 - m / o.R * 0.55), w = o.R * rr(0.1, 0.2), end = [cx + rr(-0.3, 0.3), y - o.deep * rr(0.25, 0.5), cz + rr(-0.3, 0.3)], base = Array.from({ length: 5 }, (_, i) => { const b = i / 5 * TAU; return [cx + Math.cos(b) * w, y + 0.5, cz + Math.sin(b) * w]; });
    for (let i = 0; i < 5; i++) t.tri(base[i], base[(i + 1) % 5], end, o.rock, rr(0.6, 1.05)); }
  // every face again into sixteen, knocked about by a noise in space, so that the corners still meet: broken stone, not plates
  const P = [], C = [], A = [], top = new THREE.Color(o.top), at = (p) => { const up = p[1] > -0.02, m = Math.hypot(p[0], p[2]) / o.R, k = up ? 0.06 : o.R * 0.075, f = (q) => noise(p[0] * 1.05 + q * 7.7 + seed, p[1] * 1.05 + p[2] * 1.3 + q * 3.1) + 0.5 * noise(p[0] * 2.9 + q, p[2] * 2.9 + p[1] * 2.5 + seed) - 0.75; return [p[0] + f(1) * k * (up ? 3 * smooth(0.6, 1, m) : 1), up ? -0.05 * m + 0.1 * f(2) * smooth(1.15, 0.7, m) : p[1] + f(2) * k * 0.7, p[2] + f(3) * k * (up ? 3 * smooth(0.6, 1, m) : 1)]; }, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  const cut = (a, b, c, col, n) => { if (n) { const d = mid(a, b), e = mid(b, c), f = mid(c, a); cut(a, d, f, col, n - 1); cut(d, b, e, col, n - 1); cut(f, e, c, col, n - 1); cut(d, e, f, col, n - 1); return; } const grass = a[1] > -0.02 && b[1] > -0.02 && c[1] > -0.02, k = grass ? 0.8 + 0.4 * rn() : 0.88 + 0.24 * rn(); for (const p of [a, b, c]) { P.push(...at(p)); C.push(col[0] * k, col[1] * k, col[2] * k); A.push(grass ? 0.5 : 1); } };
  for (let i = 0; i < t.P.length; i += 9) cut(t.P.slice(i, i + 3), t.P.slice(i + 3, i + 6), t.P.slice(i + 6, i + 9), t.C.slice(i, i + 3), 2);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aR', new THREE.Float32BufferAttribute(A, 1)); g.computeVertexNormals();
  return { rock: g, glow: glow.P.length ? glow.geo() : null };
}
// (one draw holds any number of shapes: their corners put one after another)
function merge(list) { const P = [], N = [], C = [], A = []; for (const q of list) { const g = q.index ? q.toNonIndexed() : q, w = g.attributes.aR, p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); C.push(c.getX(i), c.getY(i), c.getZ(i)); A.push(w ? w.getX(i) : 0); } if (g !== q) g.dispose(); q.dispose(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aR', new THREE.Float32BufferAttribute(A, 1)); return g; }
// SOFT ROUND SPOTS (mist, light, embers), every one that hangs out there in one draw. add() gives one back to move about: x y z (the room's metres), w h, a (how strong). glows: it adds light, else it covers
function softSpots(max, far) {
  const q = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); g.instanceCount = 0;
  const at = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3), size = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3), col = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4), list = []; g.setAttribute('iAt', at); g.setAttribute('iSize', size); g.setAttribute('iCol', col);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uT: far.uT, uCl: far.uCl }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: 'attribute vec3 iAt, iSize; attribute vec4 iCol; varying vec2 vU; varying vec4 vC; varying float vAdd, vS; void main() { vU = uv; vC = iCol; vAdd = mod(iSize.z, 2.0); vS = floor(iSize.z * 0.5); vec4 p = modelViewMatrix * vec4(iAt, 1.0); p.xy += position.xy * iSize.xy; gl_Position = projectionMatrix * p; ' + DEPTH + ' }',
    fragmentShader: `varying vec2 vU; varying vec4 vC; varying float vAdd, vS; uniform float uT; uniform sampler2D uCl; void main() { float l = length(vU * 2.0 - 1.0), a = vC.a * smoothstep(1.0, 0.0, l), k = 0.0;
      if (vAdd < 0.5) { vec2 q = vU * 0.42 + vS * vec2(0.37, 0.71); k = texture2D(uCl, q + vec2(0.0, -uT * 0.018)).r * 0.65 + texture2D(uCl, q * 2.3 + vec2(uT * 0.013, -uT * 0.03)).r * 0.45; a = min(1.0, vC.a * 1.25) * smoothstep(0.0, 0.42, 1.0 - l - 0.75 * (0.62 - k)); }   // (smoke and spray boil: a noise eats their edge)
      gl_FragColor = vec4(vC.rgb * (0.72 + 0.6 * k * (1.0 - vAdd)), 1.0);${OUT} gl_FragColor = vec4(gl_FragColor.rgb * a, a * (1.0 - vAdd)); }` }));
  m.frustumCulled = false; m.renderOrder = 3; m.name = 'soft spots';
  return { m, add(color, a, w, h, x, y, z, glows) { const c = new THREE.Color(color), o = { x, y, z, w, h, a, c, add: glows ? 1 : 0 }; list.push(o); g.instanceCount = list.length; return o; },
    put() { list.forEach((o, i) => { at.setXYZ(i, o.x, o.y, o.z); size.setXYZ(i, o.w, o.h, o.add + i * 2); col.setXYZW(i, o.c.r, o.c.g, o.c.b, o.a); }); at.needsUpdate = size.needsUpdate = col.needsUpdate = true; } };
}
async function islands(lit, far, mat, rn, hearths, breath) {
  const rr = (a, b) => a + (b - a) * rn(), all = [], soft = softSpots(150, far), out = {};
  const hot = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const pine = (p, x, y, z, h, col, top) => { p.cyl(0.05 * h, 0.09 * h, h * 0.35, 5, { x, y: y + h * 0.15, z, color: 0x4a3226 }); for (let i = 0; i < 5; i++) { const g = new THREE.ConeGeometry(h * (0.31 - i * 0.05), h * 0.30, 14, 1, true), q = g.attributes.position; for (let j = 0; j < q.count; j++) if (q.getY(j) < 0 && j % 2) { q.setX(j, q.getX(j) * 0.7); q.setZ(j, q.getZ(j) * 0.7); q.setY(j, q.getY(j) + h * 0.03); } p.add(g, { x, y: y + h * (0.34 + i * 0.155), z, ry: i * 1.3, color: col, top }); } };
  const bush = (p, x, y, z, s, col) => { const g = new THREE.IcosahedronGeometry(s, 1), q = g.attributes.position; for (let j = 0; j < q.count; j++) { const k = 0.8 + 0.45 * noise(q.getX(j) * 5 + x * 9, q.getY(j) * 5 + q.getZ(j) * 4 + z * 7); q.setXYZ(j, q.getX(j) * k, q.getY(j) * k * 0.8, q.getZ(j) * k); } g.computeVertexNormals(); p.add(g, { x, y: y + s * 0.45, z, color: K9.set(col).multiplyScalar(0.55).getHex(), top: col }); }, K9 = new THREE.Color();
  // what grows on an island: bushes and stones along its rim, small things in the grass, roots and creepers that hang over the edge
  const grow = (p, o, cols, keep, n) => { const nearIt = (x, z) => keep.some(([a, b, r]) => Math.hypot(x - a, z - b) < r); for (let i = 0; i < n; i++) { const a = rn() * TAU, m = o.R * Math.sqrt(rr(0.05, 0.66)), x = Math.cos(a) * m, z = Math.sin(a) * m; if (nearIt(x, z)) continue; const s = rr(0.14, 0.42) * (i % 3 ? 1 : 0.5); if (i % 4 === 3) p.add(new THREE.DodecahedronGeometry(s * 0.7, 0), { x, y: 0.08, z, ry: a, color: 0x7a7480 }); else bush(p, x, -0.05, z, s, cols[i % cols.length]); }
    for (let i = 0; i < 34; i++) { const a = rn() * TAU, m = o.R * 0.98, L = rr(0.5, 2.2); let q = [Math.cos(a) * m, -0.15, Math.sin(a) * m]; for (let j = 0; j < 4; j++) { const e = [q[0] - Math.cos(a) * 0.1 * j + rr(-0.06, 0.06), q[1] - L / 4, q[2] - Math.sin(a) * 0.1 * j + rr(-0.06, 0.06)]; p.rod(q, e, 0.035 - j * 0.007, { color: cols[i % cols.length], seg: 4 }); q = e; } } };
  const house = (p, x, z, w, turn, roof) => { p.at(x, 0, z, turn); p.box(w, w * 0.7, w * 0.8, { color: 0xd8c8a8, y: w * 0.35 }); const s = new THREE.Shape([new THREE.Vector2(-w * 0.6, 0), new THREE.Vector2(w * 0.6, 0), new THREE.Vector2(0, w * 0.55)]); p.add(new THREE.ExtrudeGeometry(s, { depth: w * 0.92, bevelEnabled: false }), { color: roof, y: w * 0.7, z: -w * 0.46 }); for (const q of [-0.22, 0.22]) p.box(w * 0.14, w * 0.2, 0.02, { color: 0xffc860, x: q * w, y: w * 0.36, z: w * 0.41 }); p.box(w * 0.12, w * 0.4, w * 0.12, { color: 0x6a4638, x: w * 0.25, y: w * 1.12, z: -w * 0.15 }); p.end(); };
  let seed = 300;
  for (const name in ISLES) { await breath();
    const o = ISLES[name], G = new THREE.Group(), x = Math.cos(o.a) * o.r, z = Math.sin(o.a) * o.r, face = Math.atan2(-x, -z), B = isleRock(o, seed += 7, name === 'falls' ? PI / 2 - face : null), p = new Pile(); G.position.set(x, o.y, z); G.name = 'island: ' + name;
        p.at(0, 0, 0, face);   // (from here +z is toward the room)
    if (name === 'chapel') {
      p.box(1.9, 2.2, 2.6, { color: 0xe4d8c4, x: 0.2, y: 1.1, z: -0.4 }); const s = new THREE.Shape([new THREE.Vector2(-1.15, 0), new THREE.Vector2(1.15, 0), new THREE.Vector2(0, 1.2)]); p.add(new THREE.ExtrudeGeometry(s, { depth: 2.8, bevelEnabled: false }), { color: 0x9a3a2a, x: 0.2, y: 2.2, z: -1.8 });
      p.box(1.1, 4.4, 1.1, { color: 0xece2d0, x: 0.2, y: 2.2, z: 1.3 }); p.add(new THREE.ConeGeometry(0.92, 2.2, 4), { color: 0x7a2630, x: 0.2, y: 5.5, z: 1.3, ry: PI / 4 }); p.box(0.07, 0.7, 0.07, { color: 0xf0c860, x: 0.2, y: 6.9, z: 1.3 }); p.box(0.4, 0.07, 0.07, { color: 0xf0c860, x: 0.2, y: 7.0, z: 1.3 });
      for (const [dx, dy] of [[0, 3.4], [0, 0.55]]) p.box(0.4, dy > 1 ? 0.6 : 1.1, 0.03, { color: dy > 1 ? 0xffc860 : 0x4a2c20, x: 0.2 + dx, y: dy, z: 1.87 });
      house(p, -2.6, 0.8, 1.5, 0.5, 0x74482e); house(p, 2.7, -1.2, 1.2, -0.8, 0xa84830);
      for (const [a, m, h] of [[0.2, 3.9, 2], [0.75, 4, 1.4], [2.4, 3.6, 2.4], [2.9, 3, 1.7], [3.6, 3.8, 2.1], [4.2, 3.3, 1.3], [5.6, 3.9, 1.8]]) pine(p, Math.cos(a) * m, -0.1, Math.sin(a) * m, h, 0x1f5a28, 0x5a9a32);
      grow(p, o, [0x4a8a2c, 0x6a9a30, 0x3a7228, 0xb84a5a], [[0.2, 0.3, 2.3], [-2.6, 0.8, 1.2], [2.7, -1.2, 1.1]], 60); for (let i = 0; i < 9; i++) p.box(0.34, 0.03, 0.24, { color: 0xb0a48c, x: 0.2 + rr(-0.1, 0.1), y: 0.06, z: 2.1 + i * 0.29, ry: rr(-0.4, 0.4) });
    } else if (name === 'mill') {
      p.cyl(0.9, 1.35, 4.4, 10, { color: 0xe8dcc4, y: 2.2 }); p.add(new THREE.ConeGeometry(1.25, 1.4, 10), { color: 0x742c20, y: 5.1 }); p.box(0.55, 1.0, 0.1, { color: 0x4a2c20, y: 0.5, z: 1.3 }); p.box(0.35, 0.4, 0.1, { color: 0xffc860, y: 2.6, z: 1.14 }); p.rod([0, 4.2, 0.9], [0, 4.2, 1.6], 0.14, { color: 0x4a3226 });
      house(p, -2.5, -0.4, 1.4, 0.4, 0xb0603a); for (let i = 0; i < 6; i++) bush(p, rr(1.6, 2.4), 0, rr(-1.6, 1.6), rr(0.25, 0.5), 0x7a9a3c); grow(p, o, [0x9a9a40, 0x7a8a34, 0xc8a04a], [[0, 0, 1.9], [-2.5, -0.4, 1.2]], 34);
    } else if (name === 'falls') {
      // a pond at the back of the ground, a stream from it to the edge that looks at the room, a hill with pines behind
      p.cyl(1.7, 1.7, 0.1, 16, { color: 0x2f9ab0, x: -0.4, y: 0.03, z: -0.4 }); p.box(1.1, 0.08, 4.1, { color: 0x2f9ab0, x: 0.5, y: 0.035, z: 2.95 });
      for (const [rx, rz, q] of [[-2.2, -1.9, 1.1], [-0.6, -2.4, 1.4], [1.2, -2.3, 1.0]]) p.add(new THREE.ConeGeometry(q, q * 1.7, 6), { color: 0x5a5468, top: 0x8a8490, x: rx, y: q * 0.8, z: rz });
      for (const [a, m, h] of [[0.3, 3.5, 1.8], [-0.1, 3.0, 1.3], [2.7, 3.4, 2.2], [3.2, 3.6, 1.5], [3.8, 3, 1.9], [2.2, 3.3, 1.2]]) pine(p, Math.cos(a) * m, -0.1, Math.sin(a) * m, h, 0x255a3a, 0x6aa250);
      grow(p, o, [0x4a8a3c, 0x3a7a48, 0x6aa250], [[-0.4, -0.4, 1.9], [0.5, 2.4, 0.95], [0.5, 3.8, 0.95], [0, -2.2, 1.8]], 60);
      for (let i = 0; i < 9; i++) p.ball(rr(0.16, 0.34), { color: 0x7a7480, x: 0.5 + (i % 2 ? 0.7 : -0.7), y: 0.05, z: 1.1 + i * 0.4 }, 6, 4);
    } else if (name === 'ice') {
      const spire = (dx, dz, h, w, lean, turn) => { p.at(dx, 0, dz, turn, 0, lean); p.add(new THREE.CylinderGeometry(w * 0.66, w, h * 0.72, 6, 1, true), { y: h * 0.36, color: 0x5aa8d8, top: 0xbfe8fa, bright: 1.15 }); p.add(new THREE.ConeGeometry(w * 0.66, h * 0.28, 6, 1, true), { y: h * 0.86, color: 0xbfe8fa, top: 0xffffff, bright: 1.25 }); p.end(); };
      spire(0, 0, 10, 1.1, 0.03, 0.3); spire(1.5, 0.3, 5.6, 0.7, -0.22, 1.1); spire(-1.4, 0.6, 4.4, 0.65, 0.28, 0.6); spire(-0.3, -1.6, 6.6, 0.75, 0.1, 2.0); spire(0.7, 1.7, 2.6, 0.45, -0.3, 0.2); spire(-2.2, -0.9, 2, 0.4, 0.4, 1.5); spire(2.3, -1.3, 2.4, 0.4, -0.4, 0.9);
    } else {
      for (const [dx, dz, h, w, lean] of [[0, -1.4, 6, 1.3, 0.05], [2.2, -0.4, 3.4, 0.9, -0.3], [-2.2, -0.6, 4, 0.95, 0.26], [0.9, -2.5, 3, 0.8, -0.1], [-2.6, 1.4, 1.6, 0.55, 0.35], [2.7, 1.5, 1.4, 0.5, -0.4]]) { p.at(dx, 0, dz, rr(0, 3), 0, lean); p.add(new THREE.ConeGeometry(w, h, 5, 1, true), { y: h * 0.47, color: 0x1c161c, top: 0x46343a }); p.end(); }
    }
    p.end(); const stuff = new THREE.Mesh(merge([B.rock, p.geometry(null)]), mat); stuff.frustumCulled = false; G.add(stuff);
    all.push({ G, y: o.y, ph: all.length * 1.9, face, glow: B.glow }); out[name] = G;
  }
  // the fire: flames that breathe on the black rock, their light round them, embers going up
  const fire = out.fire, ff = all.find((q) => q.G === fire).face, turn = (x, z) => [x * Math.cos(ff) + z * Math.sin(ff), -x * Math.sin(ff) + z * Math.cos(ff)];
  const pool = tris(); { for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, b = (i + 1) / 14 * TAU, m = (t) => { const k = 1.7 + 0.6 * noise(Math.cos(t) * 3, Math.sin(t) * 3); const [x, z] = turn(Math.cos(t) * k, 1.6 + Math.sin(t) * k * 0.75); return [x, 0.07, z]; }, [cx, cz] = turn(0, 1.6); pool.tri([cx, 0.09, cz], m(b), m(a), i % 3 ? 0xe85a10 : 0xffa020); } }
  { const g = new THREE.Mesh(merge([pool.geo(), all.find((q) => q.G === fire).glow]), hot); g.frustumCulled = false; fire.add(g); }
  { // flames: sheets that turn to the eye, their edge eaten by a noise that runs up; the shape is worked out where one looks, so there is nothing to see of a sheet
    const q = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(), F = [[0, 1.4, 5.2, 3.4], [1.1, 1.9, 3.4, 2.4], [-1.2, 1.7, 3.8, 2.6], [0.3, 2.6, 2.4, 2.2], [-0.7, 2.5, 2.8, 2.0], [1.8, 0.7, 2.6, 1.8], [-1.9, 0.8, 2.4, 1.7]]; g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); g.setAttribute('aF', new THREE.InstancedBufferAttribute(new Float32Array(F.flatMap(([lx, lz, h, w], i) => { const [x, z] = turn(lx, lz); return [x, z, w, h]; })), 4)); g.instanceCount = F.length;
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uT: far.uT, uCl: far.uCl }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: 'attribute vec4 aF; varying vec2 vU; varying float vK; void main() { vU = uv; vK = aF.x * 1.7 + aF.y * 2.3; vec3 b = (modelMatrix * vec4(aF.x, 0.02, aF.y, 1.0)).xyz; vec2 e = normalize(cameraPosition.xz - b.xz); b.xz += vec2(e.y, -e.x) * position.x * aF.z + e * 0.25; b.y += uv.y * aF.w; gl_Position = projectionMatrix * viewMatrix * vec4(b, 1.0); }',
      fragmentShader: `varying vec2 vU; varying float vK; uniform float uT; uniform sampler2D uCl; void main() { float v = vU.y, n = texture2D(uCl, vec2(vU.x * 0.35 + vK, v * 0.45 - uT * 0.55)).r, n2 = texture2D(uCl, vec2(vU.x * 0.9 + vK * 2.0, v * 0.9 - uT * 1.1)).r; float x = (vU.x - 0.5) * 2.0 + (n - 0.4) * 1.1 * v + sin(uT * 2.1 + vK + v * 4.0) * 0.12 * v;
        float w = 0.62 * pow(max(0.0, 1.0 - v), 0.75) * (0.55 + 0.45 * smoothstep(0.0, 0.25, v)), f = 1.0 - abs(x) / max(w, 0.001) - v * 0.35 + (n2 - 0.45) * 1.1; float a = smoothstep(0.0, 0.35, f) * smoothstep(0.0, 0.06, v) * smoothstep(1.0, 0.8, v); vec3 c = mix(vec3(0.55, 0.05, 0.005), vec3(1.0, 0.24, 0.02), smoothstep(0.1, 0.55, f)); c = mix(c, vec3(1.35, 0.72, 0.16), smoothstep(0.6, 1.3, f)); gl_FragColor = vec4(c, 1.0);${OUT} gl_FragColor = vec4(gl_FragColor.rgb * a, a * 0.75); }` })); m.frustumCulled = false; m.renderOrder = 3; m.name = 'the fire'; fire.add(m); }
  const fx0 = fire.position.x, fz0 = fire.position.z, [gx, gz] = turn(0, 1.6), glow = soft.add(0xff6a18, 0.42, 11, 8, fx0 + gx, 0, fz0 + gz, true), embers = Array.from({ length: 8 }, () => soft.add(0xffb040, 0.9, 0.22, 0.22, 0, 0, 0, true));
  // the volcano's smoke, where the volcano is (tools/kula-land.py VOLCANO): dark heads that climb out of its light and lean with the wind
  const VA = 3.27, VR = 1000, vx = Math.cos(VA) * VR, vz = Math.sin(VA) * VR, vy = 345 - VIEW.H, plume = Array.from({ length: 24 }, () => soft.add(0x2a2230, 0, 1, 1, 0, 0, 0, false)), blaze = soft.add(0xff5a14, 0.5, 330, 230, vx, vy + 10, vz, true), DARK = new THREE.Color(0x2c2432), HOT = new THREE.Color(0xb0481c);
  const chim = hearths.slice(0, 16).flatMap((h, i) => Array.from({ length: 5 }, (_, j) => ({ h, i, j, s: soft.add(0xb8b4c0, 0, 1, 1, 0, 0, 0, false) })));   // (smoke over the villages, leaning with the wind)
  const ice = out.ice, halo = soft.add(0x80c8ff, 0.09, 8, 13, ice.position.x, 0, ice.position.z, true);
  // the water going over the edge: a ribbon that leaves the stream, bends and falls, its white running down it, into a cloud of its own spray
  const F = out.falls, face = all.find((q) => q.G === F).face, fx = Math.sin(face), fz = Math.cos(face), sx = Math.cos(face), sz = -Math.sin(face), P = [], U = [], I = [], M = 24, at = (t) => { const reach = 4.95 + 1.0 * Math.min(1, t * 7), y = 0.09 - 15 * Math.pow(Math.max(0, t - 0.06) / 0.94, 1.5); return [fx * reach + sx * 0.5, y, fz * reach + sz * 0.5]; };
  for (let j = 0; j <= M; j++) { const t = j / M, [x, y, z] = at(t), w = 0.66 + t * 1.5; for (const s of [-1, 1]) { P.push(x + sx * s * w, y, z + sz * s * w); U.push(s * 0.5 + 0.5, t); } if (j < M) { const q = j * 2; I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); fg.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); fg.setIndex(I);
  const water = new THREE.Mesh(fg, new THREE.ShaderMaterial({ uniforms: { uT: far.uT, uCl: far.uCl }, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vU; uniform float uT; uniform sampler2D uCl; void main() { float y = pow(vU.y, 0.7), wob = (texture2D(uCl, vec2(0.13, y * 0.5 - uT * 0.16)).r - 0.4) * 0.16 * vU.y, x = vU.x + wob; float n = texture2D(uCl, vec2(x * 0.9, y * 0.22 - uT * 0.30)).r, m = texture2D(uCl, vec2(x * 2.3 + 0.3, y * 0.40 - uT * 0.52)).r, l = texture2D(uCl, vec2(x * 0.33 + 0.6, y * 0.9 - uT * 0.36)).r; float s = n * 0.6 + m * 0.55, white = smoothstep(0.30, 0.72, s + 0.35 * vU.y);
      float e = min(x, 1.0 - x), side = smoothstep(0.0, 0.10 + 0.22 * vU.y, e - (0.5 - m) * 0.30 * smoothstep(0.05, 0.5, vU.y)), thin = mix(1.0, 0.25 + 0.75 * smoothstep(0.18, 0.62, s + 0.2 * l), smoothstep(0.25, 0.9, vU.y)); vec3 c = mix(vec3(0.30, 0.55, 0.64), vec3(0.95, 0.93, 0.95), white); c *= 0.78 + 0.35 * m; gl_FragColor = vec4(c, side * thin * (0.72 + 0.28 * white) * (1.0 - smoothstep(0.70, 1.0, vU.y)));${OUT} }` })); water.frustumCulled = false; water.name = 'the waterfall'; F.add(water);
  const [mx, , mz] = at(1), mist = [[0, -13.4, 0, 6, 3.6], [1.3, -14.6, 0.5, 7, 3.4], [-1.5, -14.8, -0.3, 6.5, 3.2], [0.2, -16, 0.3, 10, 4], [0, -11.6, 0, 3, 2.6]].map(([x, y, z, w, h]) => ({ s: soft.add(0xe8e4f0, 0.55, w, h, F.position.x + mx + sx * x + fx * z, 0, F.position.z + mz + sz * x + fz * z), y, w, h }));
  // the windmill's sails, the chimney smoke of the chapel's house
  const sails = (() => { const p = new Pile(); for (let i = 0; i < 4; i++) { const a = i * PI / 2; p.at(0, 0, 0, 0, 0, a); p.box(0.1, 3, 0.07, { color: 0x4a3226, y: 1.55 }); p.box(0.66, 2.3, 0.03, { color: 0xf0e6d0, x: 0.36, y: 1.85 }); p.end(); } return mesh(p, mat, 'sails'); })(), mill = out.mill, mf = all.find((q) => q.G === mill).face, hub = new THREE.Group(); hub.position.set(Math.sin(mf) * 1.66, 4.2, Math.cos(mf) * 1.66); hub.rotation.y = mf; hub.add(sails); mill.add(hub);
  const chapel = out.chapel, cf = all.find((q) => q.G === chapel).face, chimney = (() => { const t = 0.5, w = 1.5, lx = -2.6 + Math.cos(t) * w * 0.25 - Math.sin(t) * w * 0.15, lz = 0.8 - Math.sin(t) * w * 0.25 - Math.cos(t) * w * 0.15; return [lx * Math.cos(cf) + lz * Math.sin(cf), w * 1.35, -lx * Math.sin(cf) + lz * Math.cos(cf)]; })();
  const puffs = Array.from({ length: 9 }, () => soft.add(0xc8c0c8, 0, 1, 1, 0, 0, 0, false));
  return {
    all, spots: soft.m,
    frame(T) {
      for (const q of all) { q.G.position.y = q.y + 0.28 * Math.sin(T * 0.23 + q.ph); }
      sails.rotation.z = T * 0.6;
      glow.y = fire.position.y + 1.3; glow.a = 0.4 + 0.05 * Math.sin(T * 3.1) + 0.03 * Math.sin(T * 7.3); halo.y = ice.position.y + 4.5; blaze.a = 0.42 + 0.07 * Math.sin(T * 1.3) + 0.04 * Math.sin(T * 3.7);
      plume.forEach((s, i) => { const k = (T * 0.011 + i / 24) % 1, q = i * 2.4; s.x = vx + (Math.sin(q) * 26 - k * k * 60) * (0.4 + k); s.y = vy - 20 + k * 330; s.z = vz + Math.cos(q) * 24 + k * k * 260; s.w = 90 + k * 260; s.h = 80 + k * 190; s.a = 0.85 * Math.min(1, k * 7) * Math.min(1, (1 - k) * 2.2); s.c.copy(HOT).lerp(DARK, Math.min(1, k * 3.2)); });
      chim.forEach(({ h, i, j, s }) => { const k = (T * 0.028 + j / 5 + i * 0.137) % 1; s.x = h[0] + k * k * 16 + Math.sin(i + k * 5) * 1.2; s.y = h[1] + k * 24; s.z = h[2] + k * k * 7; s.w = 2.2 + k * 10; s.h = 2.6 + k * 9; s.a = 0.5 * Math.min(1, k * 6) * (1 - k); });
      embers.forEach((s, i) => { const k = (T * 0.16 + i / 8) % 1; s.x = fx0 + Math.sin(i * 2.4 + k * 5) * (0.5 + k); s.y = fire.position.y + 1 + k * 7; s.z = fz0 + Math.cos(i * 3.1 + k * 4) * (0.5 + k); s.a = 0.9 * Math.min(1, k * 6) * (1 - k); });
      puffs.forEach((s, i) => { const k = (T * 0.09 + i / 9) % 1, q = chapel.position; s.x = q.x + chimney[0] + k * k * 2.4 + Math.sin(k * 8 + T) * 0.1; s.y = q.y + chimney[1] + k * 3.8; s.z = q.z + chimney[2] + k * k * 0.9; s.w = s.h = 0.4 + k * 1.7; s.a = 0.6 * Math.min(1, k * 8) * (1 - k); });
      mist.forEach(({ s, y, w, h }, i) => { const k = 1 + 0.09 * Math.sin(T * 0.7 + i * 1.3); s.y = F.position.y + y; s.w = w * k; s.h = h * k; }); soft.put();
    },
  };
}
export async function createView(lit, breath = () => {}, land = loadLand()) {   // (land: the three files of land.js; the check hands them in itself)
  const G = new THREE.Group(); G.name = 'the view'; const rn = rnd(55), files = await land;
  const cloud = paintCloud(); await breath(); const far = farWorld(lit, { cloud, rock: files[3] }), mat = solid(lit, far.u), ground = landMat(lit, far.u, [files[1], files[2], files[3]], VEIL);
  const parts = await landParts(files[0], breath), mist = cloudMat(lit, far.u, files[4], VEIL); await breath();
  for (const g of parts.clouds) { const m = new THREE.Mesh(g, mist); m.name = 'the sea of cloud'; m.renderOrder = 0.7; G.add(m); }
  for (const g of parts) { const m = new THREE.Mesh(g, ground); m.name = 'the land'; m.renderOrder = 0.5; G.add(m); await breath(); }
  const walk = movers(lit, far.u, [files[1], files[2], files[3]], VEIL); G.add(walk.M); await breath();
  const tower = await createTower(lit, far.u, [files[3]], VEIL, breath); G.add(...tower.list); await breath();
  // small trees on the tower's ledges
  const T0 = new Pile(), TREE = { green: [0x1f5a28, 0x5a9a32], snow: [0x24483e, 0xdfe8f0], sea: [0x2a5a2c, 0x7a9a42], cloud: [0x2a4a3a, 0x6a8a52] }, rr = (a, b) => a + (b - a) * rn();
  for (let i = 0; i < 170; i++) { const [x, y, z] = tower.ledges[(rn() * tower.ledges.length) | 0], W = biomes(Math.atan2(z, x)), n = ['green', 'snow', 'sea', 'cloud'].reduce((p, q) => (W[q] > W[p] ? q : p)), h = rr(0.6, 1.3); if (W.desert + W.storm > 0.6) continue;
    T0.cyl(0.05 * h, 0.09 * h, h * 0.6, 5, { x, y: y - 0.05, z, color: 0x4a3226 }); for (let j = 0; j < 4; j++) T0.add(new THREE.ConeGeometry(h * (0.32 - j * 0.06), h * 0.36, 8, 1, true), { x, y: y + h * (0.34 + j * 0.2), z, ry: j, color: TREE[n][0], top: TREE[n][1] }); }
  G.add(far.m, mesh(T0, mat, 'on the crag'));
  const isles = await islands(lit, far.u, mat, rnd(77), parts.hearths, breath); for (const q of isles.all) G.add(q.G); G.add(isles.spots); await breath();
  // a balloon drifting, birds in two flocks
  const balloon = (() => { const p = new Pile(), pts = [[0.45, -1.9], [1.35, -0.9], [1.9, 0.2], [1.95, 1], [1.6, 1.8], [0.9, 2.35], [0.02, 2.55]]; p.lathe(pts, 16, { color: 0xd8442c, top: 0xf0b040 }); for (let i = 0; i < 8; i++) p.add(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r + 0.015, y)), 2, i / 8 * TAU, TAU / 16), { color: 0xf2e8d4 }); p.box(0.7, 0.55, 0.7, { color: 0x7a5230, y: -3 }); for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) p.rod([x * 0.33, -2.75, z * 0.33], [x * 0.38, -1.85, z * 0.3], 0.02, { color: 0x3a2a22, seg: 4 }); return mesh(p, mat, 'balloon'); })(); G.add(balloon);
  const flock = (n, size, col, name, form) => { const P = [], C = [], K = [], c = new THREE.Color(col); for (let i = 0; i < n; i++) { let ox = (rn() - 0.5) * 5 * (n > 1), oy = (rn() - 0.5) * 2 * (n > 1), oz = (rn() - 0.5) * 5 * (n > 1), ph = rn() * TAU, F = form && form(i); if (F) [ox, oy, oz] = F; for (const s of [-1, 1]) for (const [x, y, z, tip] of [[0, 0, 0.2, 0], [0, 0, -0.1, 0], [s * 0.55, 0.04, 0.03, 0.55], [0, 0, 0.2, 0], [s * 0.55, 0.04, 0.03, 0.55], [s * 1.15, 0.06, -0.2, 1.15], [0, 0.01, -0.05, 0], [s * 0.14, 0, -0.42, 0], [0, 0, -0.3, 0]]) { P.push(ox + x * size, oy + y * size, oz + z * size); C.push(c.r, c.g, c.b); K.push(ph, tip * size); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 2)); g.computeVertexNormals(); const m = new THREE.Mesh(g, solid(lit, far.u, 'attribute vec2 aK;', 'p.y += aK.y * sin(uT * 7.0 + aK.x) * 0.55;')); m.name = name; m.frustumCulled = false; G.add(m); return m; };
  const birds = flock(13, 0.3, 0x2a2430, 'birds'), gulls = flock(9, 0.34, 0xf0ece4, 'gulls'), geese = flock(15, 0.42, 0x4a4450, 'geese', (i) => { const k = Math.ceil(i / 2), s = i % 2 ? 1 : -1; return [s * k * 0.95, 0, -k * 1.05]; }), swifts = flock(18, 0.16, 0x1c1a24, 'swifts', () => { const a = (rn() - 0.5) * 1.5; return [(rn() - 0.5) * 2.4, (rn() - 0.5) * 2.6, a * 4]; });
  // a slow machine: what is small goes (splinters, motes, what the far houses have besides walls)
  let took = 1 / 60, long = 0, less = false; const plain = () => { less = true; tower.plain(); for (const g of parts) g.setDrawRange(0, g.userData.most); };
  let T = 0, next = 4, hit = -9, bolt = VIEW.at.storm; const size = new THREE.Vector2();
  const circle = (o, cx, cy, cz, r, w, ph) => { const a = T * w + ph; o.position.set(cx + Math.cos(a) * r, cy + Math.sin(a * 2.3) * 0.6, cz + Math.sin(a) * r); o.rotation.y = Math.atan2(-Math.sin(a) * w, Math.cos(a) * w); }, over = (n, d) => [Math.cos(VIEW.at[n]) * d, Math.sin(VIEW.at[n]) * d];
  far.m.onBeforeRender = (renderer, _, cam) => { renderer.getDrawingBufferSize(size); far.u.uPx.value = 2 / (size.y * cam.projectionMatrix.elements[5]); };
  return {
    G, far: far.m, maps: [files[1], files[2], files[3], files[4], cloud],
    plain, get less() { return less; },
    frame(dt) {
      took += (dt - took) * 0.05; long = took > 1 / 24 ? long + dt : 0; if (long > 4 && !less) plain();
      T += dt; const u = far.u; u.uT.value = T % 3600; isles.frame(T); walk.frame(T);
      // lightning: now and then, two flickers, never more than that
      if (T > next) { hit = T; next = T + 6 + 7 * Math.random(); bolt = VIEW.at.storm + (Math.random() - 0.5) * 0.7; } const q = T - hit; u.uBolt.value = bolt; u.uFlash.value = q < 0.12 ? 1 - q * 3 : q > 0.22 && q < 0.5 ? 0.75 * (1 - (q - 0.22) / 0.28) : 0;
      { const a = VIEW.at.desert - 0.75 + 0.35 * Math.sin(T * 0.012); balloon.position.set(Math.cos(a) * 40, 4 + Math.sin(T * 0.21) * 0.8, Math.sin(a) * 40); balloon.rotation.y = T * 0.05; }
      { const [x, z] = over('green', 25); circle(birds, x, 4.5, z, 8, 0.17, 0); } { const [x, z] = over('sea', 22); circle(gulls, x, -7, z, 6, -0.2, 2); } circle(geese, 0, 8.5, 0, 41, 0.035, 3.4); circle(swifts, 0, 1.2 + 1.6 * Math.sin(T * 0.23), 0, 13.6, 0.42, 1);
    },
  };
}
