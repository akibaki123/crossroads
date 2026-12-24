// THE ICE: the walls along the plan's foot line (big rough facets, leaning in overhead), a floor, an uneven ceiling, icicles. Its colour is worked into the corners once, here: deep blue at the bottom and in
// the pockets, lighter above, a glow from inside, amber where the warm things will stand. On top the shader draws cracks on the face and others deeper in (they slide as he moves), a sheen at a slant,
// glints of the lamps and, deep behind three walls, the dark shapes of what froze there. Room metres (index.js): x, z, y over the floor.
import * as THREE from 'three';
import { FOOT, P, toFoot, inFoot, hash, wallAt, lights, LEDGE, DOOR, DX } from './index.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k, smooth = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const n3 = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = (t) => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j), w = f(z - k), h = (a, b, c) => hash(a * 1.7 + b * 57.31 + c * 113.93), L = (b, c) => mix(h(i, b, c), h(i + 1, b, c), u); return mix(mix(L(j, k), L(j + 1, k), v), mix(L(j, k + 1), L(j + 1, k + 1), v), w); };
export const ceilY = (x, z) => 6.9 + 1.75 * clamp(toFoot(x + DX, -z) / 6) + (n3(x * 0.33, 0.5, z * 0.33) - 0.5) * 1.5;

// the plan's dark pockets and warm pools [x, y, rx, ry]
const DARK = [[12, 24, 4.4, 3.8], [-12.3, 18, 3.8, 3.2], [-12.6, 11.2, 3.4, 2.4], [6.6, 19.6, 2.4, 3], [10.5, 3.6, 3.4, 2.2], [-6.5, 2.4, 3.4, 2.4], [-7.8, 20.8, 3.2, 2.4], [12, 13.4, 2.4, 2.6], [-6, 11.8, 3, 1.8], [8.6, 23, 2.6, 3]];
const pocket = (x, z) => { let k = 0; for (const [a, b, rx, ry] of DARK) k = Math.max(k, 1 - Math.hypot((x + DX - a) / rx, (-z - b) / ry)); return clamp(k * 1.5); };
const warm = lights.filter((l) => ((l.color >> 16) & 255) > 200).map((l) => ({ x: l.at[0], y: l.at[1], z: l.at[2], p: l.power, c: new THREE.Color(l.color) }));
const KEY = new THREE.Vector3(0.35, 0.72, 0.6).normalize(), _n = new THREE.Vector3();
const RAMP = [[0, [0.001, 0.010, 0.055]], [1.4, [0.002, 0.030, 0.13]], [3.2, [0.006, 0.085, 0.27]], [5.2, [0.022, 0.19, 0.43]], [7.2, [0.06, 0.29, 0.52]], [9.5, [0.008, 0.07, 0.2]]];
const ramp = (y, o) => { let i = 1; while (i < RAMP.length - 1 && RAMP[i][0] < y) i++; const [a, A] = RAMP[i - 1], [b, B] = RAMP[i], k = clamp((y - a) / (b - a)); for (let c = 0; c < 3; c++) o[c] = mix(A[c], B[c], k); return o; };
// the colour of the ice at a corner: where, which way its face looks, what it is (0 wall, 1 floor, 2 ceiling, 3 icicle), the facet's own chance
export function iceColor(x, y, z, n, kind, rnd, o) {
  const dk = pocket(x, z);
  if (kind === 1) { const d = toFoot(x + DX, -z), k = n3(x * 0.55, 3, z * 0.55), e = smooth(0, 2.2, d); o[0] = mix(0.002, 0.012, k) * (0.5 + 0.5 * e); o[1] = mix(0.02, 0.075, k) * (0.45 + 0.55 * e); o[2] = mix(0.065, 0.19, k) * (0.55 + 0.45 * e); }
  else {
    ramp(y + (n3(x * 0.4, y * 0.4, z * 0.4) - 0.5) * 2.4, o);
    const g = smooth(0.54, 0.82, n3(x * 0.3 + 7, y * 0.45, z * 0.3)) * (kind === 2 ? 0.45 : 1); o[0] += 0.035 * g; o[1] += 0.13 * g; o[2] += 0.22 * g;   // (light from inside)
    const k = 0.5 + 0.62 * Math.max(0, n.dot(KEY)) + (rnd - 0.45) * 0.34 + (kind === 2 ? 0.22 : 0); for (let c = 0; c < 3; c++) o[c] *= Math.max(0.3, k);
  }
  for (let c = 0; c < 3; c++) o[c] *= 1 - dk * (c === 2 ? 0.5 : 0.72);
  for (const l of warm) { const dx = l.x - x, dy = l.y - y, dz = l.z - z, d2 = dx * dx + dy * dy * 0.8 + dz * dz; if (d2 > 60) continue; const d = Math.sqrt(d2 + 1e-4), face = kind === 1 ? 1 : clamp((n.x * dx + n.y * dy + n.z * dz) / d * 0.8 + 0.3), a = l.p * face * (kind === 1 ? 0.17 : 0.085) / (1 + d2 * 0.22) * (1 - d2 / 60); o[0] += a * l.c.r * 1.2; o[1] += a * l.c.g * 0.8; o[2] += a * l.c.b * 0.35; }
  return o;
}

export class Shell {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.k = []; this.n = 0; }
  // a triangle that is to look toward `to`; smooth: corner normals the same
  tri(a, b, c, to, kind) {
    let ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const L = Math.hypot(nx, ny, nz); if (L < 1e-6) return; nx /= L; ny /= L; nz /= L;
    if (nx * to[0] + ny * to[1] + nz * to[2] < 0) { const t = b; b = c; c = t; nx = -nx; ny = -ny; nz = -nz; }
    const rnd = hash(this.n++ * 1.913), o = [0, 0, 0]; _n.set(nx, ny, nz);
    for (const p of [a, b, c]) { iceColor(p[0], p[1], p[2], _n, kind, rnd, o); this.pos.push(p[0], p[1], p[2]); this.nor.push(nx, ny, nz); this.col.push(o[0], o[1], o[2]); this.k.push(kind); }
  }
  quad(a, b, c, d, to, kind, flip) { if (flip) { this.tri(a, b, d, to, kind); this.tri(b, c, d, to, kind); } else { this.tri(a, b, c, to, kind); this.tri(a, c, d, to, kind); } }
  // facets that meet at a corner go half way to each other: thick ice, not folded paper
  soften(k) { const at = new Map(), P = this.pos, key = (i) => `${P[i * 3].toFixed(2)},${P[i * 3 + 1].toFixed(2)},${P[i * 3 + 2].toFixed(2)},${this.k[i]}`, keys = []; for (let i = 0; i < this.k.length; i++) { const q = key(i); keys.push(q); let a = at.get(q); if (!a) at.set(q, (a = [0, 0, 0, 0, 0, 0, 0])); for (let c = 0; c < 3; c++) { a[c] += this.col[i * 3 + c]; a[3 + c] += this.nor[i * 3 + c]; } a[6]++; } for (let i = 0; i < this.k.length; i++) { if (this.k[i] === 3) continue; const a = at.get(keys[i]); for (let c = 0; c < 3; c++) { this.col[i * 3 + c] += (a[c] / a[6] - this.col[i * 3 + c]) * k; this.nor[i * 3 + c] += (a[3 + c] / a[6] - this.nor[i * 3 + c]) * k; } } return this; }
  geometry() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(this.col, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(this.k, 1)); g.computeBoundingSphere(); return g; }
}

const ROWS = [0, 1.15, 2.2, 3.0, 4.0, 5.06, 6.1, 8];
function walls(S) {
  const N = FOOT.length, V = [];
  for (let i = 0; i < N; i++) {
    const p = FOOT[i], a = FOOT[(i + N - 2) % N], b = FOOT[(i + 2) % N], tx = b[0] - a[0], ty = b[1] - a[1], m = Math.hypot(tx, ty) || 1, nx = -ty / m, ny = tx / m, jamb = i === 0 || i === N - 1, door = Math.abs(p[0] - DX) < 2.2 && p[1] < 1;
    const tight = p[1] < 2.6 || (p[0] < -8.5 && p[1] > 13.8 && p[1] < 19.2);
    V.push(ROWS.map((h, r) => {
      const q = hash(i * 7.31 + r * 19.7), s = hash(i * 3.17 + r * 5.9 + 4); let o;
      if (r <= 2) o = r === 0 ? q * 0.05 - 0.01 : q * 0.15 - 0.07; else if (r <= 5) o = tight ? q * 0.12 - 0.07 : q * 1.0 - 0.45; else o = r === 6 ? (tight ? 0.15 : 0.3) + q * 0.75 : (tight ? 0.5 : 1.0) + q * 0.9;
      let y = h + (r && r < 7 && !(door && (r === 3 || r === 5)) ? (s - 0.5) * (r === 3 || r === 5 ? 0.5 : 0.75) : 0), along = r ? (hash(i * 11.3 + r) - 0.5) * 0.45 : 0;
      if (jamb) { o = 0; along = 0; if (r === 3 || r === 5) y = h; }
      const x = p[0] + nx * o + ny * along, yy = p[1] + ny * o - nx * along, q2 = P(x, Math.max(0, yy));
      if (r === 7) y = ceilY(q2[0], q2[1]) + 0.45;
      return [q2[0], y, q2[1]];
    }));
  }
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N, a = FOOT[i], b = FOOT[j], m = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, to = [-(b[1] - a[1]) / m, 0.02, -(b[0] - a[0]) / m];
    for (let r = 0; r + 1 < ROWS.length; r++) { if (i === N - 1 && r >= 3 && r < 5) continue; S.quad(V[i][r], V[j][r], V[j][r + 1], V[i][r + 1], to, 0, hash(i * 2.3 + r * 9.1) > 0.5); }
  }
  // the door's cheeks, half way through the wall (the passage draws its own half), its top and its sill
  { const h = DOOR.w / 2, y0 = LEDGE, y1 = LEDGE + DOOR.h, T = 0.1; S.quad([-h, y0, 0], [-h, y0, T], [-h, y1, T], [-h, y1, 0], [1, 0, 0], 0); S.quad([h, y0, 0], [h, y0, T], [h, y1, T], [h, y1, 0], [-1, 0, 0], 0); S.quad([-h, y1, 0], [h, y1, 0], [h, y1, T], [-h, y1, T], [0, -1, 0], 0); }
  return V;
}
// floor and ceiling: a grid over the whole cave, its edges inside the walls
function flats(S) {
  const near = (x, z) => inFoot(x + DX, -z) || toFoot(x + DX, -z) < 1.9;
  for (const [step, ceil] of [[1.05, false], [1.5, true]]) {
    const at = (i, j) => { const x = -15 + i * step + (hash(i * 13.1 + j * 7.7 + step) - 0.5) * step * 0.7, z = -28.5 + j * step + (hash(i * 5.3 + j * 17.9 + step) - 0.5) * step * 0.7; return [x, ceil ? ceilY(x, z) + (hash(i * 2.9 + j * 3.3) - 0.5) * 0.55 : 0, z]; };
    for (let i = 0; i * step < 30; i++) for (let j = 0; j * step < 29.5; j++) {
      const q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]; if (!near((q[0][0] + q[2][0]) / 2, (q[0][2] + q[2][2]) / 2)) continue;
      if (q.some((p) => p[2] > 0)) for (let k = 0; k < 4; k++) q[k] = [q[k][0], q[k][1], Math.min(0, q[k][2])];   // (nothing behind the entrance wall)
      S.quad(q[0], q[1], q[2], q[3], [0, ceil ? -1 : 1, 0], ceil ? 2 : 1, (i + j) % 2 === 0);
    }
  }
}
function icicles(S) {
  let got = 0;
  for (let i = 0; i < 900 && got < 90; i++) {
    const px = -13 + hash(i * 3.1) * 27, py = 1 + hash(i * 7.7) * 25, d = toFoot(px, py); if (!inFoot(px, py) || d < 0.5 || d > 2.8) continue; got++;
    const [x, z] = P(px, py), L = 0.3 + hash(i * 9.9) ** 2 * 1.3, r = 0.05 + L * 0.09, y = ceilY(x, z) + 0.15;
    for (let k = 0; k < 5; k++) { const a = k * 1.2566, b = a + 1.2566; S.tri([x + Math.cos(a) * r, y, z + Math.sin(a) * r], [x + Math.cos(b) * r, y, z + Math.sin(b) * r], [x, y - L, z], [Math.cos(a + 0.63), 0, Math.sin(a + 0.63)], 3); }
  }
}

// --- the pictures the shader reads: cracks (red) and milk (green), tiling; the three shapes
function crackTex() {
  const N = 512, cv = () => { const c = document.createElement('canvas'); c.width = c.height = N; return c; };
  const A = cv(), x = A.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, N, N); x.lineCap = 'round';
  let s = 5; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const crack = (px, py, a, len, w, al) => { const pts = [[px, py]]; for (let i = 0; i < len; i++) { a += (R() - 0.5) * 0.9; px += Math.cos(a) * 13; py += Math.sin(a) * 13; pts.push([px, py]); if (w > 0.9 && R() < 0.16) crack(px, py, a + (R() > 0.5 ? 1 : -1) * (0.6 + R()), len * 0.4 | 0, w * 0.6, al * 0.8); }
    x.strokeStyle = `rgba(255,255,255,${al})`; x.lineWidth = w; for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) { x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(p[0] + dx, p[1] + dy) : x.moveTo(p[0] + dx, p[1] + dy))); x.stroke(); } };
  for (let i = 0; i < 9; i++) crack(R() * N, R() * N, R() * 6.28, 6 + R() * 12 | 0, 1.0 + R() * 1.0, 0.45 + R() * 0.4);
  const B = cv(), y = B.getContext('2d'); y.fillStyle = '#606060'; y.fillRect(0, 0, N, N);
  for (let i = 0; i < 150; i++) { const cx = R() * N, cy = R() * N, r = 20 + R() * 75, v = R() > 0.5 ? 255 : 0; for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) { if (cx + dx + r < 0 || cx + dx - r > N || cy + dy + r < 0 || cy + dy - r > N) continue; const g = y.createRadialGradient(cx + dx, cy + dy, 0, cx + dx, cy + dy, r); g.addColorStop(0, `rgba(${v},${v},${v},.3)`); g.addColorStop(1, `rgba(${v},${v},${v},0)`); y.fillStyle = g; y.fillRect(cx + dx - r, cy + dy - r, r * 2, r * 2); } }
  const a = x.getImageData(0, 0, N, N), b = y.getImageData(0, 0, N, N); for (let i = 0; i < a.data.length; i += 4) { a.data[i + 1] = b.data[i]; a.data[i + 2] = 0; } x.putImageData(a, 0, 0);
  const t = new THREE.CanvasTexture(A); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
function shapeTex() {
  const c = document.createElement('canvas'); c.width = 768; c.height = 256; const x = c.getContext('2d'); x.filter = 'blur(4px)'; x.fillStyle = x.strokeStyle = '#fff'; x.lineCap = 'round'; x.lineJoin = 'round';
  const poly = (o, p) => { x.beginPath(); p.forEach(([a, b], i) => (i ? x.lineTo(o + a, b) : x.moveTo(o + a, b))); x.closePath(); x.fill(); }, line = (o, p, w) => { x.lineWidth = w; x.beginPath(); p.forEach(([a, b], i) => (i ? x.lineTo(o + a, b) : x.moveTo(o + a, b))); x.stroke(); }, disc = (o, a, b, r, ry = r) => { x.beginPath(); x.ellipse(o + a, b, r, ry, 0, 0, 6.29); x.fill(); };
  // a boat
  poly(0, [[12, 158], [244, 150], [206, 214], [56, 214]]); line(0, [[118, 156], [118, 30]], 8); poly(0, [[126, 36], [204, 128], [126, 132]]); poly(0, [[108, 52], [52, 134], [108, 136]]);
  // a motorbike
  for (const a of [56, 200]) { x.lineWidth = 17; x.beginPath(); x.arc(256 + a, 176, 36, 0, 6.29); x.stroke(); disc(256, a, 176, 9); }
  line(256, [[56, 176], [100, 136], [164, 136], [200, 176]], 14); poly(256, [[72, 116], [132, 112], [160, 176], [104, 172]]); disc(256, 150, 118, 34, 20); line(256, [[176, 126], [190, 72], [166, 64]], 10); line(256, [[60, 120], [112, 118]], 16); line(256, [[118, 176], [30, 160]], 11);
  // a small mammoth
  disc(512, 112, 124, 78, 62); disc(512, 90, 96, 56, 50); disc(512, 178, 100, 42, 48); for (const a of [62, 100, 142, 170]) line(512, [[a, 150], [a, 226]], 25); line(512, [[206, 96], [222, 140], [214, 190], [236, 208]], 20); x.lineWidth = 7; x.beginPath(); x.moveTo(696, 138); x.quadraticCurveTo(730, 190, 752, 140); x.stroke(); disc(512, 160, 106, 20, 30);
  const t = new THREE.CanvasTexture(c); return t;
}

const VERT = `attribute vec3 aC; attribute float aK; varying vec3 vC, vP, vN; varying float vK;
void main() { vC = aC; vK = aK; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`;
const FRAG = `uniform sampler2D uCrack, uShape; uniform vec3 uLp[8], uLc[8], uFc[3], uFn[3]; uniform vec2 uFs[3]; varying vec3 vC, vP, vN; varying float vK;
vec3 tri(vec3 p, vec3 w) { return texture2D(uCrack, p.zy).rgb * w.x + texture2D(uCrack, p.xz).rgb * w.y + texture2D(uCrack, p.xy).rgb * w.z; }
void main() {
  vec3 n = normalize(vN), V = normalize(cameraPosition - vP), w = pow(abs(n), vec3(6.0)); w /= w.x + w.y + w.z;
  bool floorK = vK > 0.5 && vK < 1.5;
  vec3 face = tri(vP * 0.2, w), deep = tri((vP - V * 0.7) * 0.27 + 3.7, w), far = tri((vP - V * 1.7) * 0.12 + 1.3, w);
  float run = floorK ? 0.5 : texture2D(uCrack, vec2((vP.x + vP.z * 0.8 + deep.g * 0.7) * 0.21, vP.y * 0.028)).g;   // (milk that has run down the walls)
  vec3 c = vC * (0.55 + 0.6 * far.g + 0.4 * deep.g) * (floorK ? 0.75 : 0.6 + 0.85 * run);
  c += vec3(0.012, 0.085, 0.15) * smoothstep(0.55, 0.9, run) * (floorK ? 0.0 : 1.0) * smoothstep(0.5, 4.0, vP.y + 3.0);
  c += vec3(0.02, 0.11, 0.22) * smoothstep(0.55, 0.85, far.g) * (floorK ? 0.18 : 0.55);
  c += vec3(0.05, 0.24, 0.36) * deep.r * (floorK ? 0.12 : 0.6);
  for (int i = 0; i < 3; i++) { vec3 d = vP - uFc[i]; if (dot(d, d) > 9.0 || dot(n, uFn[i]) < 0.15) continue;
    vec3 ray = -V; float dn = dot(ray, uFn[i]); if (dn > -0.06) continue; vec3 P0 = uFc[i] - uFn[i] * 0.8; vec3 h = cameraPosition + ray * (dot(P0 - cameraPosition, uFn[i]) / dn) - P0;
    vec3 t = normalize(cross(vec3(0.0, 1.0, 0.0), uFn[i])); vec2 q = vec2(dot(h, t) / uFs[i].x, h.y / uFs[i].y);
    float soft = smoothstep(2.6, 1.2, length(d)); c += vec3(0.05, 0.3, 0.44) * exp(-dot(q, q) * 7.0) * soft;
    if (abs(q.x) < 0.5 && abs(q.y) < 0.5) { float m = texture2D(uShape, vec2((q.x + 0.5 + float(i)) / 3.0, q.y + 0.5)).a; c = mix(c, vec3(0.0015, 0.008, 0.03), m * 0.68 * soft); } }
  c += vec3(0.3, 0.62, 0.85) * face.r * (floorK ? 0.05 : 0.16) * (0.3 + face.g);
  float nv = clamp(dot(n, V), 0.0, 1.0); float fr = pow(1.0 - nv, 3.0);
  c += (floorK ? vec3(0.008, 0.04, 0.09) : vec3(0.02, 0.11, 0.24)) * fr;
  vec3 r = reflect(-V, n);
  if (floorK) r = reflect(-V, normalize(vec3((face.g - 0.4) * 0.05, 1.0, (deep.g - 0.4) * 0.05)));
  for (int i = 0; i < 8; i++) { vec3 L = uLp[i] - vP; float d = length(L); float s = max(dot(r, L / d), 0.0); c += uLc[i] * (floorK ? pow(s, 160.0) * 0.55 : pow(s, 28.0) * 0.2) / (1.0 + d * d * 0.012); }
  c = mix(c, vec3(0.008, 0.07, 0.17), smoothstep(12.0, 40.0, length(cameraPosition - vP)) * 0.3);
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
// where each shape lies: the plan's spot, its middle's height, its size
const FROZEN = [[8.4, 3.6, 2.7, 3.8, 2.8], [-12.6, 7.4, 3.2, 3.0, 2.4], [12.4, 9.0, 3.1, 3.4, 3.0]];

export async function cave(kit) {
  const r = kit.room, S = new Shell(); walls(S); await kit.breath(); flats(S); await kit.breath(); icicles(S); await kit.breath();
  const world = (x, y, z) => { const c = Math.cos(r.yaw), s = Math.sin(r.yaw); return new THREE.Vector3(r.x + x * c + z * s, r.y + y, r.z - x * s + z * c); };
  const crack = crackTex(); await kit.breath(); const shape = shapeTex();
  const show = [...lights.slice(0, 2), lights[4], lights[6], lights[7], lights[9], lights[10], lights[11]];
  const F = FROZEN.map(([px, py, h, sw, sh]) => { const q = wallAt(px, py), [x, z] = P(q.x, q.y), c = Math.cos(r.yaw), s = Math.sin(r.yaw), nx = q.nx, nz = -q.ny; return { at: world(x, h, z), n: new THREE.Vector3(nx * c + nz * s, 0, -nx * s + nz * c), size: new THREE.Vector2(sw, sh) }; });
  const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { uCrack: { value: crack }, uShape: { value: shape }, uLp: { value: show.map((l) => world(...l.at)) }, uLc: { value: show.map((l) => { const c = new THREE.Color(l.color); return new THREE.Vector3(c.r, c.g, c.b).multiplyScalar(l.power * 0.55); }) }, uFc: { value: F.map((f) => f.at) }, uFn: { value: F.map((f) => f.n) }, uFs: { value: F.map((f) => f.size) } } });
  const mesh = new THREE.Mesh(S.soften(0.6).geometry(), mat); mesh.name = 'ice'; return mesh;
}
