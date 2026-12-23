// The three across the table, and the blue kid a person looks like to the others: how they stand, play and take it
// (round 2; who they are is his 15 Dec approval). Their bodies are people-build.js, their faces people-face.js; this
// file moves them. A rubber-hose arm reaches the mallet: the glove is put on the knob where the game put it, every
// frame; nothing here ever moves a mallet. Everything is looks only, and comes only from what every screen has (the
// mallets, the pucks, the points, the clock, a bot's mode, the events), so a friend's person lives like a bot's does.
//
// What a body does, in order: a stance (low and forward when a puck comes at them, lower as the clock runs out), the
// wind-up before a shot and the lunge through it, a shuffle of the feet when the weight has gone too far, then what
// just happened (REACT: a goal, one let in, a save, a shot off the post, a swing at nothing), each their own way.
//
// Seats: 0 is him (no character; his own hand and arm are drawn by the arena view), 1 right (Twitch), 2 across (Big
// Dom), 3 left (Fancy). Three.js: x = x, z = -y, the floor is at -0.79. Online, each screen has its own viewer: every
// seat but the viewer's is a character, and "the camera" here means the viewer. Where one stands from the viewer (at a
// side or across) sets how far its head may wander, which way it steps back, and which arm holds the mallet.

import * as THREE from 'three';
import { soft, spring, clamp, lerp, damp, rng, markShared, Mesher, tableShadow } from './gfx.js';
import { bodyOf } from './people-build.js';
import { Face } from './people-face.js';
import { gripHand, freeHand, WRIST } from './hand-look.js';

const FLOOR = -0.79, PI = Math.PI, TAU = Math.PI * 2;

// ---------------------------------------------------------------------------------------------
// who they are. Heights are metres above the floor; the hips are the pivot for leaning; the head
// is a group at `head` (hips-local). ms is the side of the mallet hand (+1 his left, -1 his right),
// picked so that arm is the one on the camera's side.
export const SPEC = {
  twitch: {
    D: 0.42, hipY: 0.56, ms: 1, sh: [0.155, 0.362, 0.0], head: [0, 0.58, 0.03], Rh: 0.165,
    eye: { R: 0.066, x: 0.07, y: 0.03, z: 0.118, pr: 0.48 }, mouth: [0, -0.075, 0.15], mscale: 1,
    lid: 0.06, blink: [1.2, 2.6], arm: { len: 0.62, r0: 0.026, r1: 0.021, sleeve: 0.2, flare: 1.75 }, skin: 0xf0c3a0, hair: 0x6a3a1e, frameR: 0.271, browY: 1.46, browLen: 1.15, browTh: 0.15, browZ: 0.114, // a girl: her brows sit clear above the big eyes, finer
    jitter: 1, heavy: 0, headK: 150, headC: 11, reach: 0.9, mood: 'smile', wait: [3.0, 6.5],
    env: { out: 0.05, inn: 0.30, cam: 0.12, away: 0.34, up: 0.06, shuf: 0.12 }, // how far the head may wander from its spot (m): outward, toward the table, toward the camera, away from it, up
    backOut: 0.08, backAway: 0.28, // when he is out: steps back mostly away from the camera, hardly outward (so the face stays in the picture)
  },
  dom: {
    D: 0.64, hipY: 0.40, ms: -1, sh: [0.35, 0.50, 0.04], head: [0, 0.76, 0.05], Rh: 0.105,
    eye: { R: 0.05, x: 0.052, y: 0.022, z: 0.082, pr: 0.5 }, mouth: [0, -0.05, 0.1], mscale: 0.7,
    lid: 0.3, blink: [3, 6], arm: { len: 0.62, r0: 0.056, r1: 0.038, sleeve: 0.2, flare: 1.6 }, skin: 0xdf9f78, hair: 0x2a1a10,
    jitter: 0, heavy: 1, headK: 36, headC: 9, reach: 0.8, mood: 'line', wait: [6.0, 12.0],
    env: { out: 0.28, inn: 0.28, cam: 0.26, away: 0.24, up: 0.06, shuf: 0.24 },
    backOut: 0.22, backAway: 0.0,
  },
  fancy: {
    D: 0.42, hipY: 0.78, ms: -1, sh: [0.135, 0.47, 0.0], head: [0, 0.66, 0.02], Rh: 0.13,
    eye: { R: 0.052, x: 0.056, y: 0.025, z: 0.098, pr: 0.46 }, mouth: [0, -0.062, 0.118], mscale: 0.85,
    lid: 0.42, blink: [2.5, 5], arm: { len: 0.7, r0: 0.03, r1: 0.022, sleeve: 0.88, flare: 1.18, cuff: true }, skin: 0xf6d9c4, hair: 0x1c1a22,
    jitter: 0, heavy: 0, headK: 55, headC: 8, reach: 0.9, mood: 'smirk', wait: [5.0, 10.0],
    env: { out: 0.05, inn: 0.30, cam: 0.12, away: 0.34, up: 0.06, shuf: 0.12 },
    backOut: 0.08, backAway: 0.28,
  },
  // the fourth: Akiman's seat as the others see it. A kid in a big blue hoodie, cap on backwards, chunky sneakers
  hoodie: {
    D: 0.44, hipY: 0.5, ms: -1, sh: [0.175, 0.39, 0.0], head: [0, 0.6, 0.03], Rh: 0.15,
    eye: { R: 0.064, x: 0.066, y: 0.02, z: 0.108, pr: 0.5 }, mouth: [0, -0.07, 0.138], mscale: 0.95,
    lid: 0.16, blink: [2, 4.5], arm: { len: 0.64, r0: 0.05, r1: 0.024, sleeve: 0.84, flare: 1.32 }, skin: 0xe8b48e, hair: 0x3a2414,
    jitter: 0, heavy: 0, headK: 90, headC: 10, reach: 0.9, mood: 'grin', wait: [4.0, 8.0],
    env: { out: 0.28, inn: 0.28, cam: 0.26, away: 0.24, up: 0.06, shuf: 0.2 },
    backOut: 0.22, backAway: 0.0, role0: 'across',
  },
};
SPEC.twitch.role0 = 'side'; SPEC.dom.role0 = 'across'; SPEC.fancy.role0 = 'side';
// how far a head may wander (and which way it steps back when out), by where it stands from the
// viewer: these are the values the side and across characters were tuned with for seat 0's view
const ROLE = {
  side: { env: { out: 0.05, inn: 0.30, cam: 0.12, away: 0.34, up: 0.06 }, backOut: 0.08, backAway: 0.28 },
  across: { env: { out: 0.28, inn: 0.28, cam: 0.26, away: 0.24, up: 0.06 }, backOut: 0.22, backAway: 0.0 },
};
const HEAD_R = { twitch: 0.271, dom: 0.14, fancy: 0.1645, hoodie: 0.1875 }, TOP = { twitch: 0.271, dom: 0.18, fancy: 0.235, hoodie: 0.195 }; // (and how high each one's hair goes, for the name)
const GLOVE = 0xf6f5ee;

// a rubber-hose arm: rings along a bent line, rewritten in place every frame. Its rings know the sleeve (which ends in a
// hem you can see into) and the glove's rolled cuff. Two rings at one place make a sharp edge.
const AR = 9;
function rings(sp) {
  const q = [], s = sp.sleeve, fl = sp.flare || 1, r = (t) => lerp(sp.r0, sp.r1, t) * (1 + 0.1 * Math.sin(PI * t));
  const long = s > 0.5, S = (t) => (long ? r(t) * fl * (1 - 0.12 * Math.sin(t / s * PI)) * (1 + 0.035 * Math.sin(t * 46)) : r(t) * lerp(1.15, fl, t / s));
  const ns = long ? 9 : 4; for (let i = 0; i < ns; i++) q.push([s * i / (ns - 1), S(s * i / (ns - 1)), 0]);
  if (sp.cuff) q.push([s, r(s) * fl * 1.02, 3], [s + 0.045, r(s) * fl * 1.02, 3], [s + 0.045, r(s) * 0.8, 4]); else q.push([s - 0.004, S(s) * 0.86, 4], [s - 0.004, r(s) * 0.9, 4]);
  const a = s + (sp.cuff ? 0.045 : 0); const ne = long ? 2 : 7; for (let i = 0; i < ne; i++) { const t = lerp(a, 0.925, i / (ne - 1)); q.push([t, r(t), 1]); }
  const g = 0.0305; q.push([0.925, g * 0.8, 2], [0.935, g, 2], [0.96, g * 1.06, 2], [0.985, g, 2], [1, g * 0.78, 2]); // the glove's cuff
  return q;
}
const cv = new THREE.Vector3(), cv2 = new THREE.Vector3();
class Hose {
  constructor(spec, sleeveCol, skinCol) {
    this.spec = spec; const R = this.R = rings(spec), N = this.N = R.length;
    this.p = new Float32Array(N * 3); this.tg = new Float32Array(N * 3);
    const pos = new Float32Array(N * AR * 3), nor = new Float32Array(N * AR * 3), col = new Float32Array(N * AR * 3), idx = [];
    const sc = new THREE.Color(sleeveCol), kc = new THREE.Color(skinCol), pal = [sc, kc, new THREE.Color(GLOVE), new THREE.Color(0xfbfaf4), sc.clone().multiplyScalar(0.35)];
    for (let i = 0; i < N; i++) { const [t, , k] = R[i], c = pal[k], d = k === 1 && t < spec.sleeve + 0.05 ? 0.72 : k === 0 ? 0.86 + 0.14 * t / spec.sleeve : 1; for (let a = 0; a < AR; a++) col.set([c.r * d, c.g * d, c.b * d], (i * AR + a) * 3); }
    for (let i = 0; i < N - 1; i++) for (let k = 0; k < AR; k++) { const a = i * AR + k, b = i * AR + (k + 1) % AR, c = (i + 1) * AR + k, d = (i + 1) * AR + (k + 1) % AR; idx.push(a, b, c, b, d, c); }
    this.geo = new THREE.BufferGeometry();
    this.posA = new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage); this.norA = new THREE.BufferAttribute(nor, 3).setUsage(THREE.DynamicDrawUsage);
    this.geo.setAttribute('position', this.posA); this.geo.setAttribute('normal', this.norA); this.geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); this.geo.setIndex(idx);
    this.mesh = new THREE.Mesh(this.geo, soft()); this.mesh.frustumCulled = false;
    this.end = new THREE.Vector3(); this.endT = new THREE.Vector3(0, 0, 1);
  }
  // from the shoulder s to the wrist h: two bends given as points (a cubic curve); wob: how much it noodles
  set(s, a, b, h, wob = 0) {
    const p = this.p, tg = this.tg, N = this.N, R = this.R, dx = h.x - s.x, dz = h.z - s.z, pl = Math.hypot(dx, dz) || 1;
    for (let i = 0; i < N; i++) {
      const t = R[i][0], u = 1 - t, c0 = u * u * u, c1 = 3 * u * u * t, c2 = 3 * u * t * t, c3 = t * t * t, w = Math.sin(TAU * t) * wob * u;
      p[i * 3] = s.x * c0 + a.x * c1 + b.x * c2 + h.x * c3 - dz / pl * w; p[i * 3 + 1] = s.y * c0 + a.y * c1 + b.y * c2 + h.y * c3; p[i * 3 + 2] = s.z * c0 + a.z * c1 + b.z * c2 + h.z * c3 + dx / pl * w;
      const d0 = 3 * u * u, d1 = 6 * u * t, d2 = 3 * t * t; let tx = d0 * (a.x - s.x) + d1 * (b.x - a.x) + d2 * (h.x - b.x), ty = d0 * (a.y - s.y) + d1 * (b.y - a.y) + d2 * (h.y - b.y), tz = d0 * (a.z - s.z) + d1 * (b.z - a.z) + d2 * (h.z - b.z); const l = Math.hypot(tx, ty, tz) || 1;
      tg[i * 3] = tx / l; tg[i * 3 + 1] = ty / l; tg[i * 3 + 2] = tz / l;
    }
    // a frame carried along, so the tube never twists
    let rx, ry, rz; if (Math.abs(tg[1]) > 0.95) { rx = 1; ry = 0; rz = 0; } else { rx = -tg[2]; ry = 0; rz = tg[0]; }
    const pos = this.posA.array, nor = this.norA.array;
    for (let i = 0; i < N; i++) {
      const tx = tg[i * 3], ty = tg[i * 3 + 1], tz = tg[i * 3 + 2], d = rx * tx + ry * ty + rz * tz; rx -= tx * d; ry -= ty * d; rz -= tz * d; const m = Math.hypot(rx, ry, rz) || 1; rx /= m; ry /= m; rz /= m;
      const bx = ty * rz - tz * ry, by = tz * rx - tx * rz, bz = tx * ry - ty * rx, r = R[i][1];
      for (let k = 0; k < AR; k++) { const a = (k / AR) * TAU, c = Math.cos(a), sn = Math.sin(a), nx = rx * c + bx * sn, ny = ry * c + by * sn, nz = rz * c + bz * sn, o = (i * AR + k) * 3; pos[o] = p[i * 3] + nx * r; pos[o + 1] = p[i * 3 + 1] + ny * r; pos[o + 2] = p[i * 3 + 2] + nz * r; nor[o] = nx; nor[o + 1] = ny; nor[o + 2] = nz; }
    }
    this.posA.needsUpdate = true; this.norA.needsUpdate = true; this.end.copy(h); this.endT.set(tg[N * 3 - 3], tg[N * 3 - 2], tg[N * 3 - 1]);
  }
}

// which shape a free hand has in each gesture, and how it is rolled about its own arm (0: palm down)
const SHAPE = { hip: 'fist', fist: 'fist', shrug: 'open', face: 'open', up: 'open', wave: 'open', tie: 'rest', chin: 'rest', cross: 'fist', knee: 'rest', point: 'point', fidget: 'rest', cheer: 'fist', head: 'open', brow: 'open', belly: 'open', back: 'fist', rail: 'rest', thumb: 'thumb', bow: 'rest', rest: 'rest', ready: 'fist', bye: 'open' };
const ROLL = { shrug: PI, up: 0, face: PI * 0.5, brow: PI * 0.5, fist: PI * 0.5, cheer: PI * 0.5, thumb: 0, point: 0, wave: 0 };

// what each one does with their free hand while they play, and after the things that happen
const WAY = {
  twitch: { play: 'ready', score: ['cheer', 'fist'], ate: 'fist', argh: 'head', phew: 'brow', save: 'fist', beat: 7.5, bounce: 0.012, dance: 'jump' },
  dom: { play: 'belly', score: ['belly', 'fist'], ate: 'face', argh: 'face', phew: 'brow', save: 'thumb', beat: 2.4, bounce: 0.006, dance: 'belly' },
  fancy: { play: 'back', score: ['tie', 'bow'], ate: 'head', argh: 'chin', phew: 'tie', save: 'tie', beat: 1.7, bounce: 0.004, dance: 'bow' },
  hoodie: { play: 'rail', score: ['cheer', 'point'], ate: 'head', argh: 'head', phew: 'brow', save: 'thumb', beat: 4.6, bounce: 0.01, dance: 'bop' },
};

// what a body does after something happened. r: seconds since, p: how big, w: who. Adds to B: lean (forward), roll, twist, hop,
// down (a crouch), hp (head up +), hy (head turn), sq (stretch + or squash -)
const REACT = {
  flinch(B, r, p) { const e = Math.exp(-r * 4.2), up = Math.min(1, r / 0.07); B.lean -= 0.34 * p * e * up; B.hp -= 0.25 * p * e; B.sq -= 0.05 * p * e; B.twist += 0.3 * p * e * up * B.side; },
  shrug(B, r, p) { const e = Math.exp(-r * 2.4); B.lean -= 0.1 * p * e * Math.min(1, r / 0.08); B.hp += 0.15 * p * e; B.roll += 0.07 * Math.sin(r * 9) * e; B.sq += 0.04 * p * e; },
  tantrum(B, r, p) { const e = Math.exp(-r * 1.5); B.hop += 0.075 * p * Math.abs(Math.sin(r * 15)) * e; B.roll += 0.13 * p * Math.sin(r * 15) * e; B.hp -= 0.2 * p * e; B.lean += 0.1 * p * e; },
  slump(B, r, p) { const k = Math.min(1, r * 5) * Math.exp(-Math.max(0, r - 0.6) * 2.2); B.lean += 0.2 * p * k; B.hp -= 0.6 * p * k; B.down += 0.05 * p * k; },
  gasp(B, r, p) { const e = Math.exp(-r * 2.2), up = Math.min(1, r / 0.06); B.lean -= 0.26 * p * e * up; B.hp += 0.22 * p * e; B.sq += 0.09 * p * e * up; B.hop += 0.03 * p * Math.max(0, Math.sin(r * 12)) * e; },
  embar(B, r, p) { const e = Math.exp(-r * 2.2); B.lean += 0.2 * p * e; B.hp -= 0.55 * p * e; B.roll += 0.05 * Math.sin(r * 22) * Math.exp(-r * 4); },
  jump(B, r, p) { const e = Math.exp(-r * 1.9), s = Math.sin(r * 11.5); B.hop += 0.12 * p * Math.max(0, s) * e; B.down += 0.05 * p * Math.max(0, -s) * e; B.sq += 0.09 * p * s * e; B.twist += 0.35 * p * Math.sin(r * 5.7) * e; B.hp += 0.2 * p * e; },
  belly(B, r, p) { const e = Math.exp(-r * 1.6); B.roll += 0.1 * p * Math.sin(r * 11) * e; B.twist += 0.3 * p * Math.sin(r * 11 + 1.2) * e; B.jig += 0.06 * p * Math.sin(r * 22) * e; B.lean -= 0.12 * p * e; B.hp += 0.25 * p * e; },
  bow(B, r, p) { const k = Math.sin(clamp(r / 0.95, 0, 1) * PI); B.lean += 0.36 * p * k; B.hp -= 0.35 * p * k; B.twist += 0.25 * p * k * B.side; },
  smug(B, r, p) { const e = Math.exp(-r * 2.2); B.hp += 0.22 * p * e; B.lean -= 0.09 * p * e; B.roll += 0.05 * Math.sin(r * 7) * e; },
  laugh(B, r, p) { const e = Math.exp(-r * 2.2); B.roll += 0.06 * p * Math.sin(r * 26) * e; B.hp -= 0.2 * p * Math.abs(Math.sin(r * 13)) * e; B.jig += 0.03 * p * Math.sin(r * 26) * e; B.lean -= 0.08 * p * e; },
  argh(B, r, p) { const e = Math.exp(-r * 2.6), up = Math.min(1, r / 0.1); B.lean -= 0.24 * p * e * up; B.hp += 0.5 * p * e * up; B.twist -= 0.3 * p * e * B.side; },
  phew(B, r, p) { const k = Math.sin(clamp(r / 0.8, 0, 1) * PI); B.down += 0.04 * p * k; B.hp -= 0.22 * p * k; B.sq -= 0.05 * p * k; },
  save(B, r, p) { const e = Math.exp(-r * 4); B.hop += 0.035 * p * Math.max(0, Math.sin(r * 14)) * e; B.lean += 0.1 * p * e; B.hp += 0.1 * p * e; },
  whiff(B, r, p) { const e = Math.exp(-r * 3); B.twist += 0.65 * p * e * Math.min(1, r / 0.08) * B.side; B.lean += 0.2 * p * e; B.roll += 0.12 * p * Math.sin(r * 10) * e; },
  groan(B, r, p) { const e = Math.exp(-r * 2.4); B.hp -= 0.25 * p * e; B.lean += 0.05 * e; },
};

const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), v4 = new THREE.Vector3(), hv = new THREE.Vector3(), tv = new THREE.Vector3(), ptv = new THREE.Vector3();
const bx = new THREE.Vector3(), by = new THREE.Vector3(), bz = new THREE.Vector3(), MB = new THREE.Matrix4(), B = { lean: 0, roll: 0, twist: 0, hop: 0, down: 0, hp: 0, hy: 0, sq: 0, jig: 0, side: 1 };
let SHADOW = null;
function shadowTex() {
  if (SHADOW) return SHADOW;
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,0.7)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); SHADOW = markShared(new THREE.CanvasTexture(c)); SHADOW.colorSpace = THREE.SRGBColorSpace; return SHADOW;
}
const blobGeo = markShared(new THREE.PlaneGeometry(1, 1));
// the crown of whoever won the last match
let CROWN = null;
export const crownTall = (G) => 1 + 0.35 * Math.min(4, Math.max(0, (G.session.champRun || 1) - 1)); // it grows with every match in a row
export function crownGeo() {
  if (CROWN) return CROWN; const m = new Mesher(), n = 40, gold = new THREE.Color(0xffc93a), dk = new THREE.Color(0x9c6410);
  for (const s of [1, -1]) { const a0 = m.n; for (let i = 0; i <= n; i++) { const a = i / n * TAU, pt = 0.5 + 0.5 * Math.cos(a * 5), top = 0.32 + 0.75 * Math.pow(pt, 1.6); for (const [y, r] of [[0, 1], [0.28, 1.02], [top, 1.12 + 0.12 * pt]]) { m.pos.push(Math.sin(a) * r * (s > 0 ? 1 : 0.95), y, Math.cos(a) * r * (s > 0 ? 1 : 0.95)); m.nor.push(Math.sin(a) * s, 0.25, Math.cos(a) * s); const c = s > 0 ? gold : dk, k = y === 0 ? 0.7 : y < 0.3 ? 0.95 : 1.15; m.col.push(c.r * k, c.g * k, c.b * k); m.uv.push(0, 0); m.n++; } } for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const a = a0 + i * 3 + j, b = a + 3; if (s > 0) m.idx.push(a, b, a + 1, b, b + 1, a + 1); else m.idx.push(a, a + 1, b, b, a + 1, b + 1); } }
  for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; m.sphere(0.1, { x: Math.sin(a) * 1.25, y: 1.1, z: Math.cos(a) * 1.25, color: 0xffe9a0, grad: 0 }, 8, 6); m.sphere(0.12, { x: Math.sin(a + TAU / 10) * 1.02, y: 0.16, z: Math.cos(a + TAU / 10) * 1.02, sz: 1, color: k % 2 ? 0xd9363e : 0x2f6fe0, grad: 0 }, 8, 6); }
  return (CROWN = markShared(m.build()));
}
const CROWN_AT = { twitch: [0, 0.2, -0.05, 0.075, -0.12], dom: [0, 0.1, -0.005, 0.066, -0.1], fancy: [0, 0.165, -0.04, 0.07, -0.16], hoodie: [0, 0.165, -0.02, 0.075, -0.1] };

// keeps d inside [lo, hi] (lo < 0 < hi): untouched up to 70% of the way, then eased in so it never snaps
function keep(d, lo, hi) {
  if (d > 0) { const a = hi * 0.7; return d < a ? d : a + (hi - a) * Math.tanh((d - a) / (hi - a)); }
  const a = lo * 0.7; return d > a ? d : a + (lo - a) * Math.tanh((d - a) / (lo - a));
}

export function createCharacters(G, scene, camera, opts = {}) {
  const R = rng((G.seed | 0) * 7919 + 11);
  const goals = G.arena.goals, chars = [null, null, null, null];
  const viewer = opts.viewer || 0, yaw = opts.yaw || 0, VIEW = viewer; // "the camera" in a seat's terms is the viewer's seat
  const YA = new THREE.Vector3(0, 1, 0);
  const toV = (v) => (yaw ? v.applyAxisAngle(YA, -yaw) : v), fromV = (v) => (yaw ? v.applyAxisAngle(YA, yaw) : v);
  const tagTex = new Map(), shadeMat = tableShadow(G);
  let T = 0, placed = false;
  const live = () => G.players.reduce((n, p) => n + (p.alive ? 1 : 0), 0);

  class Char {
    constructor(seat) {
      const who = G.players[seat].who, sp0 = SPEC[who];
      // where it stands from the viewer: at a side, or across
      const rel = (seat - viewer + 4) % 4, role = rel === 2 ? 'across' : 'side';
      const sp = role === sp0.role0 ? sp0 : { ...sp0, env: { ...ROLE[role].env, shuf: sp0.env.shuf }, backOut: ROLE[role].backOut, backAway: ROLE[role].backAway };
      this.role = role; this.way = WAY[who];
      this.seat = seat; this.who = who; this.sp = sp; this.rnd = rng((G.seed | 0) * 131 + seat * 17 + 5);
      const g = goals[seat], col = new THREE.Color(G.players[seat].color); this.col = col;
      // where it stands: beyond the goal, behind the rail, facing the middle
      this.base3 = new THREE.Vector3(g.cx + g.nx * sp.D, FLOOR, -(g.cy + g.ny * sp.D));
      this.f3 = new THREE.Vector3(-g.nx, 0, g.ny); // forward (toward the middle)
      this.l3 = new THREE.Vector3(this.f3.z, 0, -this.f3.x); // his left
      this.yaw0 = Math.atan2(this.f3.x, this.f3.z); this.back3 = new THREE.Vector3(g.nx, 0, -g.ny); this.away3 = fromV(new THREE.Vector3(0, 0, -1)); this.baseV = toV(this.base3.clone());
      // the mallet arm: at a side, the arm on the viewer's side; across, its own
      let ms = sp.ms;
      if (role === 'side') { const tc = fromV(new THREE.Vector3(0, 0, 1)); ms = this.l3.dot(tc) >= 0 ? 1 : -1; }
      this.ms = ms;
      const body = this.body = bodyOf(who, G.players[seat].color, sp);
      this.root = new THREE.Group(); this.root.position.copy(this.base3); this.root.rotation.y = this.yaw0;
      this.legsM = new THREE.Mesh(body.legs, soft({ emissive: 0x0c0e14 })); this.legsM.matrixAutoUpdate = false; this.root.add(this.legsM); // (low in a dark room: a little light of their own)
      this.hips = new THREE.Group(); this.hips.position.y = sp.hipY; this.root.add(this.hips);
      this.torsoM = new THREE.Mesh(body.torso, soft()); this.hips.add(this.torsoM);
      this.headG = new THREE.Group(); this.headG.position.set(sp.head[0], sp.head[1], sp.head[2]); this.hips.add(this.headG);
      this.headMat = soft(); this.headM = new THREE.Mesh(body.head, this.headMat); this.headG.add(this.headM);
      this.headR = HEAD_R[who]; // the head and its hair, for the camera and a name over it (kept as the camera was framed)
      this.rest = new THREE.Vector3(this.base3.x + this.f3.x * sp.head[2], FLOOR + sp.hipY + sp.head[1], this.base3.z + this.f3.z * sp.head[2]); this.restV = toV(this.rest.clone());
      this.face = new Face(who, sp, body, soft()); this.headG.add(this.face.mesh);
      this.pup = [0, 1].map(() => ({ x: { x: 0, v: 0 }, y: { x: 0, v: 0 } })); this.brow = { ang: { x: 0, v: 0 }, lift: { x: 0, v: 0 } };
      this.mouthKind = 'line';
      if (G.session && G.session.champ === seat) { const [x, y, z, s, rx] = CROWN_AT[who]; const c = this.crown = new THREE.Mesh(crownGeo(), soft({ emissive: 0x3a2400 })); c.position.set(x, y, z); c.scale.set(s, s * crownTall(G), s); c.rotation.x = rx; this.headG.add(c); }
      scene.add(this.root);
      // two arms: 0 is the mallet arm (his side `ms`), 1 the free one. A left arm (+1) has a left hand (-1 in hand-look.js)
      this.arms = [0, 1].map((k) => {
        const side = k === 0 ? ms : -ms, hose = new Hose(sp.arm, col, sp.skin), hand = new THREE.Mesh(k === 0 ? gripHand('glove', -side) : freeHand('rest', -side), soft()); hand.frustumCulled = false; scene.add(hose.mesh); scene.add(hand);
        const sh = [shadeMat.of(hose.mesh), shadeMat.of(new THREE.Mesh(gripHand('glove', -side, 0, true)))]; for (const q of sh) scene.add(q);
        return { side, hose, hand, sh, shape: k === 0 ? 'grip' : 'rest', held: k === 0, gest: 'rest', gestAt: 0, gestUntil: 0, hs: [{ x: 0, v: 0 }, { x: 0, v: 0 }, { x: 0, v: 0 }], init: false };
      });
      this.shadow = new THREE.Mesh(blobGeo, new THREE.MeshBasicMaterial({ map: shadowTex(), transparent: true, depthWrite: false, opacity: 0.85 }));
      this.shadow.rotation.x = -PI / 2; this.shadow.position.set(this.base3.x, FLOOR + 0.006, this.base3.z); this.shadow.scale.setScalar(who === 'dom' ? 1.35 : 0.85); scene.add(this.shadow);
      // state
      for (const k of ['sh', 'lean', 'roll', 'back', 'hy', 'hp', 'hr', 'tw', 'crouch', 'swf', 'jig', 'ba', 'bb', 'mono']) this[k] = { x: 0, v: 0 };
      this.stepBack = 0; this.headW = new THREE.Vector3(); this.headP = new THREE.Vector3(); this.headV = new THREE.Vector3(); this.aim = new THREE.Vector3(); this.aimKind = 'centre';
      this.look = { kind: '', seat: -1, until: 0, head: 0.6 }; this.react = { kind: '', t: 9, p: 0, pri: 0 }; this.mood = { until: 0, mouth: '', brow: 0, lift: 0, glare: 0 };
      this.blush = 0; this.eyePopT = 1; this.grudge = -1; this.nextGlance = lerp(sp.wait[0], sp.wait[1], this.rnd()); this.lossN = 0;
      this.wasAlive = true; this.outAt = -1; this.nextFuss = 5 + this.rnd() * 6; this.kick = 0; this.endSeen = false; this.holdNag = 0; this.tellSeat = -1;
      const m = G.mallets[seat]; this.mx = m.x; this.my = m.y; this.vf = 0; this.vl = 0; this.threat = 0; this.wind = 0; this.lunge = 0; this.swung = 0; this.hitAt = -9; this.whiffAt = -9; this.saveAt = -9;
      this.fx = 0; this.fz = 0; this.stepT = 1; this.fx0 = 0; this.fz0 = 0; this.plantX = this.base3.x; this.plantZ = this.base3.z; this.blinkAt = this.rnd() * 3; this.monoOff = -9; this.dt = 0;
      this.pose = { x: 0, y: 0, z: 0, bx: 0, by: 0, bz: 0 }; this.tag = null; this.tagSig = '';
    }

    // ---- gestures: where a free hand wants to be (hips-local), and which way its elbow bulges ----
    gestPose(arm, t) {
      const sp = this.sp, s = arm.side, a = sp.arm.len, P = this.pose, sh = sp.sh, hc = sp.head, w = T, dom = this.who === 'dom';
      switch (arm.gest) {
        case 'hip': P.x = s * sh[0] * 0.95; P.y = sh[1] - a * 0.68; P.z = 0.05; P.bx = s * 0.22; P.by = -0.02; P.bz = -0.06; break;
        case 'fist': P.x = s * sh[0] * 0.8; P.y = sh[1] + a * 0.42 + 0.08 * Math.sin(t * 20); P.z = 0.24; P.bx = s * 0.14; P.by = -0.06; P.bz = 0.1; break;
        case 'shrug': P.x = s * (sh[0] + a * 0.55); P.y = sh[1] - a * 0.16; P.z = 0.2; P.bx = s * 0.04; P.by = -0.16; P.bz = 0.02; break;
        case 'face': P.x = s * 0.02; P.y = hc[1] + 0.02; P.z = hc[2] + sp.Rh + 0.055; P.bx = s * 0.22; P.by = -0.12; P.bz = 0.08; break;
        case 'head': P.x = s * sp.Rh * 0.72; P.y = hc[1] + sp.Rh * 1.02; P.z = hc[2] + sp.Rh * 0.35; P.bx = s * 0.26; P.by = 0.04; P.bz = 0.02; break;
        case 'brow': { const u = clamp(t / 0.7, 0, 1); P.x = s * lerp(-0.06, sp.Rh * 1.3, u); P.y = hc[1] + sp.Rh * lerp(0.62, 0.3, u); P.z = hc[2] + sp.Rh * lerp(1.15, 0.75, u); P.bx = s * 0.22; P.by = -0.05; P.bz = 0.08; break; }
        case 'up': P.x = s * (sh[0] + 0.1) + 0.03 * Math.sin(t * 38); P.y = sh[1] + a * 0.85; P.z = 0.06; P.bx = s * 0.12; P.by = 0; P.bz = 0; break;
        case 'wave': case 'bye': P.x = s * (sh[0] + 0.14) + 0.1 * Math.sin(t * 11); P.y = hc[1] + 0.06; P.z = 0.16; P.bx = s * 0.18; P.by = -0.05; P.bz = 0.04; break;
        case 'tie': P.x = s * 0.012 + 0.012 * Math.sin(t * 16); P.y = sh[1] + 0.045; P.z = 0.125; P.bx = s * 0.19; P.by = -0.04; P.bz = 0.03; break;
        case 'chin': P.x = s * 0.02; P.y = hc[1] - sp.Rh * 1.0; P.z = hc[2] + sp.Rh * 0.95; P.bx = s * 0.17; P.by = -0.08; P.bz = 0.04; break;
        case 'cross': P.x = -s * 0.14; P.y = sh[1] - a * 0.42; P.z = dom ? 0.42 : 0.2; P.bx = s * 0.1; P.by = -0.05; P.bz = 0.12; break;
        case 'knee': P.x = s * 0.16; P.y = -sp.hipY * 0.42; P.z = 0.26; P.bx = s * 0.1; P.by = 0; P.bz = 0.1; break;
        case 'belly': P.x = s * 0.17 + 0.03 * Math.sin(w * 1.3); P.y = 0.3 + 0.05 * Math.abs(Math.sin(t * 9)) * Math.exp(-t); P.z = dom ? 0.405 : 0.17; P.bx = s * 0.2; P.by = -0.02; P.bz = 0.12; break;
        case 'back': P.x = s * 0.02; P.y = 0.12; P.z = -0.15; P.bx = s * 0.16; P.by = -0.02; P.bz = -0.12; break;
        case 'bow': P.x = -s * 0.03; P.y = sh[1] - a * 0.34; P.z = 0.15; P.bx = s * 0.2; P.by = -0.04; P.bz = 0.05; break;
        case 'rail': { v3.set(this.base3.x + this.f3.x * (sp.D - 0.075) + this.l3.x * s * 0.3, 0.075, this.base3.z + this.f3.z * (sp.D - 0.075) + this.l3.z * s * 0.3); this.hips.worldToLocal(v3); P.x = v3.x; P.y = v3.y; P.z = v3.z; P.bx = s * 0.12; P.by = 0.02; P.bz = -0.06; break; }
        case 'ready': P.x = s * (sh[0] + 0.035); P.y = sh[1] - a * 0.36 + 0.02 * Math.sin(w * 9 + s); P.z = 0.2; P.bx = s * 0.14; P.by = -0.1; P.bz = -0.06; break;
        case 'thumb': P.x = s * (sh[0] + 0.04); P.y = sh[1] - 0.02; P.z = 0.34; P.bx = s * 0.12; P.by = -0.12; P.bz = 0; break;
        case 'point': { v3.copy(ptv).sub(this.headW).normalize(); const lx = v3.dot(this.l3), lf = v3.dot(this.f3); P.x = s * sh[0] * 0.6 + lx * a; P.y = sh[1] + v3.y * a; P.z = lf * a; P.bx = 0; P.by = 0.03; P.bz = 0; break; }
        case 'fidget': P.x = s * (sh[0] + 0.1); P.y = sh[1] - a * 0.76 + 0.03 * Math.abs(Math.sin(w * 7 + s)); P.z = 0.08; P.bx = s * 0.08; P.by = 0; P.bz = -0.04; break;
        case 'cheer': P.x = s * (sh[0] + 0.12) + 0.05 * Math.sin(t * 14); P.y = sh[1] + a * 0.76 + 0.09 * Math.sin(t * 14 + 1); P.z = 0.1; P.bx = s * 0.17; P.by = -0.04; P.bz = 0; break;
        default: P.x = s * (sh[0] + (dom ? 0.13 : 0.075)); P.y = sh[1] - a * 0.84 + 0.01 * Math.sin(w * 1.3 + s); P.z = 0.07; P.bx = s * 0.07; P.by = 0; P.bz = -0.05; // hanging
      }
    }
  }

  for (let seat = 0; seat < G.players.length && seat < 4; seat++) if (seat !== viewer && SPEC[G.players[seat].who]) chars[seat] = new Char(seat);
  const list = chars.filter(Boolean);

  // ------------------------------------------------------------------ helpers
  function say(c, mouth, dur) { c.mood.mouth = mouth; c.mood.until = T + dur; }
  function gest(c, which, dur, armIdx = 1) { const a = c.arms[armIdx]; a.gest = which; a.gestAt = T; a.gestUntil = T + dur; }
  function glance(c, kind, seat, dur, head = 0.7, soft = false) { c.look.kind = kind; c.look.seat = seat; c.look.until = T + dur; c.look.head = head; c.look.soft = soft; }
  // a reaction, unless a bigger one is still going
  function start(c, kind, p, pri = 2) { if (c.react.t < 0.7 && c.react.pri > pri) return false; c.react.kind = kind; c.react.t = 0; c.react.p = p; c.react.pri = pri; return true; }
  const secsLeft = () => (G.match.phase === 'play' && G.match.endsAt != null ? G.match.endsAt - G.t : 99);
  function rankOf(seat) { let n = 0; for (const p of G.players) if (p.points > G.players[seat].points) n++; return n; }

  // a goal: the one who shot it, the one who ate it, and what the others think
  function onGoal(e) {
    const against = e.against, own = e.own ?? e.scorer === against, scorer = own ? against : e.scorer, speed = e.speed ?? (e.puck ? Math.hypot(e.puck.vx || 0, e.puck.vy || 0) : 3);
    const big = clamp((speed - 2.2) / 4.5, 0, 1), nobody = scorer < 0, run = e.run || 1; // a dribbler is 0, a screamer is 1
    for (const c of list) {
      const s = c.seat, W = c.way, who = c.who, out = !G.players[s].alive;
      if (s === against) {
        c.lossN = Math.min(3, (G.players[against] || {}).conceded || 1); if (!nobody && !own) c.grudge = scorer;
        const at = scorer === VIEW ? 'cam' : 'seat', mad = c.lossN >= 2 || run >= 2, p = 0.6 + 0.4 * Math.max(big, mad ? 0.7 : 0);
        if (own) { start(c, 'embar', 0.8, 5); gest(c, 'face', 1.1); c.blush = 1; say(c, 'wince', 1.2); glance(c, 'floor', -1, 0.9, 0.9); }
        else if (nobody) { start(c, 'shrug', 0.6, 5); gest(c, 'shrug', 0.9); say(c, 'O', 0.6); glance(c, 'floor', -1, 0.4, 0.5); }
        else {
          if (who === 'twitch') { start(c, mad ? 'tantrum' : 'flinch', p, 5); gest(c, mad ? 'fist' : 'head', 1.1); say(c, mad ? 'wail' : 'gasp', 1.1); if (mad) c.blush = 0.8; }
          else if (who === 'dom') { start(c, 'slump', p, 5); gest(c, big > 0.6 ? 'head' : 'face', 1.2); say(c, big > 0.6 ? 'gasp' : 'frown', 1.3); }
          else if (who === 'fancy') { start(c, 'gasp', p, 5); gest(c, 'head', 1.0); say(c, 'gasp', 1.0); if (big > 0.25 || mad) c.monoOff = T; }
          else { start(c, big > 0.5 ? 'flinch' : 'slump', p, 5); gest(c, 'head', 1.1); say(c, big > 0.5 ? 'gasp' : 'wail', 1.0); }
          c.eyePopT = 1.12 + 0.4 * big; glance(c, at, scorer, 1.3, 0.8);
        }
        c.mood.brow = own ? -0.45 : mad ? 0.5 : -0.4; c.mood.lift = 0.012 * (1 + big); c.mood.glare = !own && mad ? 1 : 0;
      } else if (s === scorer) {
        c.kick = 1; const g = W.score[R() < 0.5 + 0.3 * big ? 0 : 1];
        start(c, who === 'dom' ? 'belly' : who === 'fancy' ? (g === 'bow' ? 'bow' : 'smug') : big > 0.35 || run > 1 || R() < 0.5 ? 'jump' : 'smug', 0.6 + 0.4 * big, 5); gest(c, g, 1.25); if (g === 'point') c.tellSeat = against;
        say(c, who === 'fancy' ? 'smirk' : big > 0.4 ? 'roar' : 'grin', 1.35); c.mood.brow = e.revenge ? 0.45 : 0.08; c.mood.lift = 0.012; c.mood.glare = 0; glance(c, against === VIEW ? 'cam' : 'seat', against, 1.3, 0.8); if (e.revenge) c.grudge = -1;
      } else {
        // a bystander has an opinion
        c.mood.glare = 0;
        if (own) { gest(c, 'point', 1.0); c.tellSeat = against; say(c, 'roar', 1.1); start(c, 'laugh', 0.8, 4); glance(c, against === VIEW ? 'cam' : 'seat', against, 1.1, 0.8); }
        else if (against === VIEW && R() < 0.55) { gest(c, R() < 0.5 ? 'point' : 'bye', 0.9); c.tellSeat = VIEW; say(c, 'grin', 1.0); glance(c, 'cam', VIEW, 1.0, 0.8); start(c, 'laugh', 0.5, 3); }
        else { say(c, big > 0.6 ? 'O' : R() < 0.5 ? 'whistle' : 'smile', 0.9); start(c, out ? 'groan' : 'smug', 0.35, 1); glance(c, 'seat', R() < 0.6 ? against : scorer, 0.9, 0.7); c.mood.lift = 0.012; c.mood.brow = 0; }
      }
    }
  }
  function onHit(e) {
    const c = chars[e.mallet]; if (!c || !G.players[c.seat].alive) return;
    const sp = e.speed || 0, g = goals[c.seat], near = Math.hypot((e.x ?? 9) - g.cx, (e.y ?? 9) - g.cy) < 0.42; c.hitAt = T;
    if (sp > 3) c.kick = Math.max(c.kick, clamp(sp / 8, 0.3, 1)); if (sp > 4.2 && c.mood.until < T) say(c, c.who === 'fancy' ? 'O' : 'grit', 0.3);
    if (near && c.threat > 0.55 && T - c.saveAt > 2.5) { c.saveAt = T; if (start(c, c.threat > 0.8 ? 'phew' : 'save', 0.8, 1)) { if (c.arms[1].gestUntil < T) gest(c, c.threat > 0.8 ? c.way.phew : c.way.save, 0.75); say(c, c.threat > 0.8 ? 'whistle' : 'smirk', 0.7); } }
  }
  // a shot off a post: he had it, and the one behind it knows
  function onRail(e) {
    if ((e.strength || 0) < 1.1 || !e.puck) return; const by = e.puck.lastHitBy; if (by == null || by < 0) return;
    for (const g of goals) { if (!g.open || g.owner === by) continue; const dx = e.x - g.cx, dy = e.y - g.cy, u = dx * g.nx + dy * g.ny, v = Math.abs(-dx * g.ny + dy * g.nx); if (u < -0.1 || v < g.w / 2 - 0.02 || v > g.w / 2 + 0.085) continue;
      const a = chars[by], b = chars[g.owner]; if (a && start(a, 'argh', 0.9, 3)) { gest(a, a.way.argh, 0.85); say(a, 'wince', 0.8); a.mood.brow = -0.3; a.mood.lift = 0.01; glance(a, 'goal', g.owner, 0.6, 0.5); } if (b && start(b, 'phew', 0.9, 2)) { gest(b, b.way.phew, 0.8); say(b, 'whistle', 0.8); } return; }
  }
  function onTaken(e) { // a puck held 7 s is lifted off
    for (const c of list) {
      if (e.seat === c.seat) { start(c, 'shrug', 0.5, 3); say(c, 'O', 0.7); gest(c, 'shrug', 0.9); glance(c, 'floor', -1, 0.8, 0.8); }
      else if (e.seat >= 0) { glance(c, 'seat', e.seat, 0.9, 0.7); say(c, 'grin', 0.8); if (e.seat === VIEW) { gest(c, 'point', 0.9); c.tellSeat = VIEW; } }
    }
  }
  // the clock: at ten they look up at it; the one in front enjoys it, the last one doesn't
  function onCount(n) {
    if (n === 10) for (const c of list) { glance(c, 'clock', -1, 0.8, 0.8); say(c, rankOf(c.seat) === 0 ? 'smirk' : 'O', 0.9); if (rankOf(c.seat) >= 2) { c.eyePopT = 1.15; } }
    if (n === 3) for (const c of list) if (c.mood.until < T) say(c, 'grit', 1.0);
  }

  // the bots' view of the world
  const botOf = (seat) => { for (const b of G.bots) if (b.mi === seat) return b; return null; };
  const puckById = (id) => { for (const P of G.pucks) if (P.active && P.id === id) return P; return null; };
  const clockAt = fromV(new THREE.Vector3(1.98, 0.0, -2.75));
  function aimAt(c, kind, seat) { // writes c.aim (world point) from a kind; false if there is nothing to look at
    const a = c.aim;
    if (kind === 'cam') { a.copy(camera.position); return true; }
    if (kind === 'seat') { if (seat === VIEW) { a.copy(camera.position); return true; } const o = chars[seat]; if (!o) return false; a.copy(o.headW); return true; }
    if (kind === 'goal') { const g = goals[seat]; if (!g) return false; a.set(g.cx, 0.05, -g.cy); return true; }
    if (kind === 'floor') { a.set(c.base3.x + c.f3.x * 0.5, FLOOR + 0.1, c.base3.z + c.f3.z * 0.5); return true; }
    if (kind === 'clock') { a.copy(yaw ? clockAt.set(c.seat === 2 ? -2.1 : 1.98, 0.3, c.seat === 2 ? 2.75 : -2.75) : clockAt.set(c.seat === 2 ? -2.1 : 1.98, 0.3, c.seat === 2 ? 2.75 : -2.75)); return true; }
    if (kind === 'puck') return aimPuck(c);
    a.set(0, 0, 0); return true;
  }
  function aimPuck(c) {
    const bot = botOf(c.seat), a = c.aim; let best = null, bs = -1;
    if (bot && bot.focus != null) { const P = puckById(bot.focus); if (P) { a.set(P.x, 0.03, -P.y); return true; } }
    const g = goals[c.seat];
    for (const P of G.pucks) {
      if (!P.active) continue; const dx = g.cx - P.x, dy = g.cy - P.y, d = Math.hypot(dx, dy) + 0.05, closing = Math.max(0, (P.vx * dx + P.vy * dy) / d); // speed toward my goal
      const sc = 1 / (0.25 + d) + 0.45 * closing / (0.5 + d); if (sc > bs) { bs = sc; best = P; }
    }
    if (!best) return false; a.set(best.x, 0.03, -best.y); return true;
  }
  // who or what this one looks at right now: sets c.aim and c.aimKind
  function chooseAim(c, playing) {
    const L = c.look, bot = botOf(c.seat), alive = G.players[c.seat].alive;
    // the tell: planning a shot at someone's goal (G.v.tells 0 = the eyes never point at the target)
    const telling = G.v.tells === 1 && alive && bot && bot.shot && bot.shot.victim != null && bot.shot.victim !== c.seat && (bot.mode === 'attack' || bot.mode === 'strike') && goals[bot.shot.victim] && goals[bot.shot.victim].open;
    if (L.until > T && !(telling && L.soft)) { if (aimAt(c, L.kind, L.seat)) { c.aimKind = L.kind; c.headW8 = L.head; return; } }
    if (telling) { aimAt(c, 'goal', bot.shot.victim); c.aimKind = 'tell'; c.headW8 = 0.25; return; }
    if (!playing && alive && c.grudge >= 0 && G.players[c.grudge] && aimAt(c, 'seat', c.grudge)) { c.aimKind = 'grudge'; c.headW8 = 0.6; return; }
    if (aimPuck(c)) { c.aimKind = 'puck'; c.headW8 = 0.55; return; }
    aimAt(c, 'goal', VIEW); c.aimKind = 'idle'; c.headW8 = 0.5; if (c.grudge >= 0) aimAt(c, 'seat', c.grudge);
  }

  // Big Dom's arm goes round his belly, never into it: a point that would lie in it (or closer than `need` times its size) comes out through the front
  function roundBelly(c, q, need) { c.torsoM.worldToLocal(q); const ex = q.x / 0.4, ey = (q.y - 0.33) / 0.325, ez = (Math.max(q.z, 0.03) - 0.03) / 0.366; if (ex * ex + ey * ey + ez * ez < need * need) q.z = 0.03 + 0.366 * Math.sqrt(Math.max(0, need * need - ex * ex - ey * ey)); c.torsoM.localToWorld(q); }

  // ------------------------------------------------------------------ per frame
  // what the game says about this seat: how its hand moves, what comes at its goal, whether it is about to swing
  function read(c, dt) {
    const m = G.mallets[c.seat], bot = botOf(c.seat); if (dt > 0) {
      const wx = clamp((m.x - c.mx) / dt, -9, 9), wz = clamp(-(m.y - c.my) / dt, -9, 9); c.mx = m.x; c.my = m.y;
      c.vf = damp(c.vf, wx * c.f3.x + wz * c.f3.z, 26, dt); c.vl = damp(c.vl, wx * c.l3.x + wz * c.l3.z, 22, dt);
    }
    let th = 0, close = 9; const g = goals[c.seat];
    for (const P of G.pucks) { if (!P.active || P.dropT > 0) continue; const dx = g.cx - P.x, dy = g.cy - P.y, d = Math.hypot(dx, dy) + 0.02, cs = (P.vx * dx + P.vy * dy) / d; close = Math.min(close, Math.hypot(P.x - m.x, P.y - m.y)); if (cs > 0.4) { const off = Math.abs(P.vx * dy - P.vy * dx) / (Math.hypot(P.vx, P.vy) + 0.01); th = Math.max(th, clamp(cs / 4.5, 0, 1) * clamp(1.35 - d / cs, 0, 1) * clamp(1.6 - off * 1.6, 0.35, 1)); } }
    c.threat = th > c.threat ? damp(c.threat, th, 18, dt) : damp(c.threat, th, 5, dt);
    // about to swing: a bot says so; a person's hand drawn back behind a near puck says the same
    const wind = bot ? (bot.mode === 'charge' ? 1 : bot.mode === 'attack' ? 0.55 : 0) : c.vf < -0.5 && close < 0.4 ? 0.8 : 0;
    c.wind = damp(c.wind, wind * clamp(1 - Math.max(0, c.vf) / 1.6, 0, 1), 11, dt); c.lunge = damp(c.lunge, clamp((c.vf - 0.6) / 2.4, 0, 1), c.vf > 0.6 ? 24 : 6, dt);
    // a swing at nothing: a fast hand, a puck close by, no hit
    if (c.vf > 1.7 && close < 0.24) c.swung = T; if (c.swung && T - c.swung > 0.2) { if (T - c.hitAt > 0.5 && T - c.whiffAt > 5 && G.match.phase === 'play' && start(c, 'whiff', 0.8, 1)) { c.whiffAt = T; say(c, 'wince', 0.7); } c.swung = 0; }
  }
  function updateChar(c, dt, playing, nAlive, phase, winner) {
    const sp = c.sp, seat = c.seat, pl = G.players[seat], m = G.mallets[seat], alive = pl.alive, who = c.who, way = c.way, F = c.face; c.react.t += dt; read(c, dt);
    const left = secsLeft(), golden = !!G.match.golden, tense = phase === 'play' ? (golden ? 1 : clamp((11 - left) / 8, 0, 1)) : 0;
    if (c.wasAlive && !alive) { c.wasAlive = false; c.outAt = T; c.arms[0].held = false; } // knocked out: let go, step back
    // when to look at him: nagging when he holds a puck, now and then for no reason
    if (c.holdNag > 0) c.holdNag = Math.max(0, c.holdNag - dt);
    let holding = 0; for (const P of G.pucks) if (P.active && P.holdSeat === VIEW && P.holdT > 2.4) holding = Math.max(holding, P.holdT);
    if (holding > 0 && c.look.until < T && c.holdNag <= 0 && phase === 'play' && G.players[VIEW].alive) {
      c.holdNag = 1.6 + c.rnd() * 1.4; glance(c, 'cam', VIEW, 0.8, 0.8); say(c, holding > 5 ? 'O' : 'line', 0.8); c.mood.brow = holding > 5 ? -0.4 : 0.3; c.mood.lift = 0.01; c.mood.glare = 0; if (holding > 5 && c.arms[1].gestUntil < T) gest(c, 'wave', 0.8);
    }
    if (T > c.nextGlance) { c.nextGlance = T + lerp(sp.wait[0], sp.wait[1], c.rnd()); if (c.look.until < T && phase !== 'end' && c.threat < 0.3) { const o = c.rnd() < 0.45 ? list[Math.floor(c.rnd() * list.length)] : null; if (o && o !== c) glance(c, 'seat', o.seat, 0.6 + 0.4 * c.rnd(), 0.8, true); else glance(c, 'cam', VIEW, 0.55 + 0.5 * c.rnd(), 0.8, true); if (c.rnd() < 0.6) say(c, who === 'fancy' ? 'smirk' : c.rnd() < 0.5 ? 'smile' : 'grin', 0.7); } }
    // end of the match: the winner lets go and dances, the rest take it as they do
    if (phase === 'end' && !c.endSeen) {
      c.endSeen = true; c.look.until = 0; c.endAt = T;
      if (winner === seat) { c.arms[0].held = false; gest(c, 'cheer', 99); gest(c, who === 'dom' ? 'belly' : who === 'fancy' ? 'bow' : 'cheer', 99, 0); if (who === 'fancy') gest(c, 'bye', 99); say(c, who === 'fancy' ? 'grin' : 'roar', 99); glance(c, 'cam', VIEW, 99, 0.9); c.mood.brow = 0; c.mood.lift = 0.02; c.mood.glare = 0; }
      else { const mad = winner === VIEW; if (who !== 'fancy') c.arms[0].held = false; gest(c, who === 'twitch' ? 'head' : who === 'dom' ? 'face' : who === 'fancy' ? 'thumb' : 'head', who === 'fancy' ? 2.2 : 99); gest(c, who === 'twitch' ? 'head' : 'rest', 99, 0); say(c, who === 'fancy' ? 'line' : 'wail', 99); glance(c, mad ? 'cam' : 'seat', winner >= 0 ? winner : (seat + 1) % 4, 99, 0.7); c.mood.brow = mad ? 0.4 : -0.35; c.mood.glare = 0; }
    }
    // the free hand between gestures
    const a0 = c.arms[0], a1 = c.arms[1], lastTwo = !alive && nAlive <= 2 && phase !== 'end';
    if (a1.gestUntil < T) { a1.gest = lastTwo ? 'knee' : !alive ? 'cross' : way.play; if (alive && phase === 'play' && T > c.nextFuss && c.threat < 0.2) { c.nextFuss = T + 7 + c.rnd() * 8; gest(c, who === 'fancy' ? 'tie' : who === 'dom' ? 'brow' : who === 'twitch' ? 'fidget' : 'hip', 0.95); } }
    if (!a0.held && a0.gestUntil < T) a0.gest = lastTwo ? 'knee' : who === 'dom' ? 'cross' : 'rest';
    // the face: a mood while it lasts, else what the play asks for
    const moody = c.mood.until > T, mouth = moody ? c.mood.mouth : !alive ? (lastTwo ? 'O' : 'frown') : c.threat > 0.5 ? (who === 'fancy' ? 'O' : 'grit') : c.wind > 0.5 || c.lunge > 0.6 ? (who === 'fancy' ? 'smirk' : 'grit') : tense > 0.6 ? 'grit' : sp.mood;
    c.mouthKind = mouth; if (dt > 0) F.toward(mouth, dt, moody && (mouth === 'roar' || mouth === 'wail') ? 0.22 * Math.sin(T * 19) : 0);
    if (!moody) { c.mood.brow = 0; c.mood.lift = 0; c.mood.glare = 0; } c.blush = Math.max(0, c.blush - dt * 0.55);
    // ---- the body
    const base = c.base3; v1.set(m.x - base.x, 0, -m.y - base.z); const lx = v1.dot(c.l3), lf = v1.dot(c.f3);
    B.lean = B.roll = B.twist = B.hop = B.down = B.hp = B.hy = B.sq = B.jig = 0; B.side = -c.ms; let shuf = 0, bk = 0;
    if (alive && phase !== 'end') {
      shuf = clamp(lx * 0.42, -sp.env.shuf, sp.env.shuf); B.roll = -clamp(lx * 0.17 + c.vl * 0.035, -0.17, 0.17);
      B.lean = 0.05 + clamp((lf - (sp.D + 0.24)) * 0.2, -0.04, 0.26) + 0.17 * c.lunge - 0.13 * c.wind + 0.05 * c.threat + 0.03 * tense;
      B.twist = B.side * (0.42 * c.wind - 0.5 * c.lunge) * -1 + clamp(lx * 0.3, -0.25, 0.25); B.down = 0.012 + 0.03 * c.threat + 0.028 * c.wind + 0.014 * tense;
      const beat = way.beat * (1 + 0.5 * tense); B.down += way.bounce * (1 + 0.8 * tense) * (0.5 + 0.5 * Math.sin(T * beat)); B.roll += 0.018 * Math.sin(T * beat * 0.5);
    } else if (!alive) { c.stepBack = damp(c.stepBack, 1, 2.2, dt); bk = c.stepBack; if (lastTwo) B.lean = 0.3; }
    if (c.react.t < 2.4 && REACT[c.react.kind]) REACT[c.react.kind](B, c.react.t, c.react.p);
    if (phase === 'end' && c.endSeen) {
      const r = T - c.endAt;
      if (winner === seat) { const s = Math.sin(r * (who === 'dom' ? 7 : 9)); if (way.dance === 'jump') { B.hop += 0.09 * Math.abs(s); B.twist += 0.5 * Math.sin(r * 4.5); B.roll += 0.08 * s; } else if (way.dance === 'belly') { B.roll += 0.1 * s; B.twist += 0.35 * Math.sin(r * 7 + 1.2); B.jig += 0.06 * Math.sin(r * 14); B.hp += 0.15; } else if (way.dance === 'bow') { const u = (r % 2.6) / 1.1; B.lean += u < 1 ? 0.4 * Math.sin(u * PI) : 0; B.hp += u < 1 ? -0.3 * Math.sin(u * PI) : 0.15; B.twist += 0.3 * Math.sin(r * 2.4); } else { B.down += 0.05 * Math.abs(s); B.roll += 0.14 * Math.sin(r * 4.5); B.twist += 0.3 * s; } }
      else { const k = 1 - Math.exp(-r * 3); B.lean += 0.12 * k; B.hp -= 0.32 * k; B.down += 0.03 * k; B.roll += 0.02 * Math.sin(r * 1.7) * k; }
    }
    c.eyePopT = damp(c.eyePopT, 1, c.react.t < 1.4 ? 2.4 : 5, dt); const pop = c.eyePopT;
    if (sp.jitter) { const k = 0.6 + 1.2 * Math.max(c.wind, tense); B.roll += 0.016 * k * Math.sin(T * 29) * Math.sin(T * 3.1); B.twist += 0.02 * k * Math.sin(T * 23 + 2); }
    if (who === 'fancy') B.roll += 0.025 * Math.sin(T * 0.9);
    c.kick = Math.max(0, c.kick - dt * 5); B.lean += c.kick * 0.1;
    // springs: a heavy man takes his time and overshoots
    const hk = sp.heavy ? 0.5 : 1;
    spring(c.sh, shuf, 60 * hk, 12, dt); spring(c.lean, B.lean, 120 * hk, sp.heavy ? 9 : 14, dt); spring(c.roll, B.roll, 110 * hk, 12, dt); spring(c.back, bk, 40, 12, dt); spring(c.tw, B.twist, 130 * hk, 13, dt); spring(c.hy, B.hop, 300, 24, dt); spring(c.crouch, B.down, 170 * hk, 17, dt);
    const rt = c.root;
    rt.position.set(base.x + c.l3.x * c.sh.x + c.back3.x * sp.backOut * c.back.x + c.away3.x * sp.backAway * c.back.x, FLOOR + Math.max(0, c.hy.x), base.z + c.l3.z * c.sh.x + c.back3.z * sp.backOut * c.back.x + c.away3.z * sp.backAway * c.back.x); rt.rotation.y = c.yaw0;
    c.hips.position.y = sp.hipY - Math.min(c.crouch.x, sp.hipY * 0.2); c.hips.rotation.set(c.lean.x, c.tw.x, c.roll.x, 'YXZ'); c.hips.scale.set(1 - 0.5 * B.sq, 1 + B.sq, 1 - 0.5 * B.sq); rt.updateMatrixWorld(true); c.headW.setFromMatrixPosition(c.headG.matrixWorld);
    // the head never leaves its envelope (the camera is framed around it): past 70% of the room it has, the body is eased back
    { const ev = sp.env, rs = c.restV, sg = Math.sign(Math.round(c.baseV.x * 1e6)), hV = toV(v3.copy(c.headW)), ddx = hV.x - rs.x, ddz = hV.z - rs.z, ddy = hV.y - rs.y, xlo = sg > 0 ? -ev.inn : -ev.out, xhi = sg < 0 ? ev.inn : ev.out;
      const sx = keep(ddx, xlo, xhi) - ddx, sz = keep(ddz, -ev.away, ev.cam) - ddz, sy = keep(ddy, -0.16, ev.up) - ddy;
      if (sx * sx + sz * sz + sy * sy > 1e-10) { fromV(v3.set(sx, sy, sz)); rt.position.x += v3.x; rt.position.z += v3.z; c.hips.position.y += v3.y; rt.updateMatrixWorld(true); c.headW.setFromMatrixPosition(c.headG.matrixWorld); } }
    // the feet stay where they are until the weight has gone too far; then a quick step
    { let ox = c.plantX - rt.position.x, oz = c.plantZ - rt.position.z; if (c.stepT >= 1 && Math.hypot(ox, oz) > 0.085) { c.stepT = 0; c.fx0 = c.plantX; c.fz0 = c.plantZ; }
      let up = 0; if (c.stepT < 1) { c.stepT = Math.min(1, c.stepT + dt / 0.17); const u = c.stepT * c.stepT * (3 - 2 * c.stepT); c.plantX = lerp(c.fx0, rt.position.x, u); c.plantZ = lerp(c.fz0, rt.position.z, u); up = 0.035 * Math.sin(c.stepT * PI); ox = c.plantX - rt.position.x; oz = c.plantZ - rt.position.z; }
      const lxx = ox * c.l3.x + oz * c.l3.z, lzz = ox * c.f3.x + oz * c.f3.z, h = sp.hipY; c.legsM.matrix.set(1, -lxx / h, 0, lxx, 0, (c.hips.position.y - up) / h, 0, up, 0, -lzz / h, 1, lzz, 0, 0, 0, 1); c.legsM.matrixWorldNeedsUpdate = true; }
    // how the head was thrown about: what hangs on it swings, a belly jiggles
    if (dt > 0) {
      v3.copy(c.headW).sub(c.headP).divideScalar(dt); c.headP.copy(c.headW); v4.copy(v3).sub(c.headV); c.headV.copy(v3); if (!placed) v4.set(0, 0, 0); const al = clamp(v4.dot(c.l3) / dt, -30, 30), af = clamp(v4.dot(c.f3) / dt, -30, 30), au = clamp(v4.y / dt, -30, 30);
      spring(c.ba, -al * 0.055 - c.roll.x * 0.8, 95, 6.5, dt); spring(c.bb, af * 0.05 + au * 0.03, 95, 6.5, dt); spring(c.jig, clamp((Math.abs(al) + Math.abs(au)) * 0.004, 0, 0.06) + B.jig, 260, 9, dt);
      if (sp.heavy) c.torsoM.scale.set(1 + c.jig.x, 1 - 0.7 * c.jig.x, 1 + c.jig.x + 0.008 * Math.sin(T * 1.8));
    }
    // ---- gaze: the head turns part of the way, the eyes do the rest
    chooseAim(c, playing); v1.copy(c.aim).sub(c.headW);
    const dl = v1.dot(c.l3), df = v1.dot(c.f3), dh = Math.hypot(dl, df) + 1e-6, yawT = Math.atan2(dl, df), pitT = Math.atan2(v1.y, dh); v2.copy(camera.position).sub(c.headW); const yawC = Math.atan2(v2.dot(c.l3), v2.dot(c.f3)), w8 = c.headW8 === undefined ? 0.55 : c.headW8;
    spring(c.hp, clamp(yawT * w8 + yawC * 0.32 * (1 - w8 * 0.5) + B.hy, -1.1, 1.1), sp.headK, sp.headC, dt); spring(c.hr, clamp(pitT * w8 + B.hp, -0.6, 0.5), sp.headK, sp.headC, dt);
    c.headG.rotation.set(-c.hr.x - c.lean.x * 0.55, c.hp.x - c.tw.x, c.roll.x * -0.6, 'YXZ'); c.headG.updateMatrixWorld(true);
    // the eyes: loose pupils on their balls, lids that blink, narrow for a shot and fly open at one
    const ex = clamp((yawT - c.hp.x) / 0.9, -1, 1), ey = clamp((pitT - c.hr.x) / 0.8, -1, 1), e = sp.eye, far = 1.0 - e.pr * 0.55;
    if (T > c.blinkAt + 0.13) c.blinkAt = T + (c.rnd() < 0.2 ? 0.12 : lerp(sp.blink[0], sp.blink[1], c.rnd()));
    const bl = T > c.blinkAt && dt >= 0 ? Math.sin(clamp((T - c.blinkAt) / 0.13, 0, 1) * PI) : 0, wide = clamp((pop - 1) * 5, 0, 1), glad = moody && (mouth === 'grin' || mouth === 'roar' || mouth === 'smile') ? 1 : 0, sad = moody && (mouth === 'frown' || mouth === 'wail') ? 1 : 0;
    const bo = moody ? c.mood.brow : 0.28 * c.wind + 0.16 * tense - 0.25 * c.threat, lo = moody ? c.mood.lift : 0.009 * c.threat; spring(c.brow.ang, bo + (c.mood.glare && moody ? 0.3 : 0) + (who === 'fancy' ? 0.08 : 0), 200, 18, dt); spring(c.brow.lift, lo + (pop - 1) * 0.04, 200, 18, dt);
    let up = lerp(sp.lid, 0, Math.max(wide, c.threat)) + 0.22 * c.wind + 0.14 * glad + 0.2 * sad + (c.mood.glare && moody ? 0.18 : 0), low = 0.06 + 0.42 * glad + 0.16 * c.wind; up = Math.max(up, bl); low = Math.max(low, bl * 0.8); const tilt = clamp(c.brow.ang.x * 0.75, -0.45, 0.45);
    for (let i = 0; i < 2; i++) { const pp = c.pup[i], k = i ? 330 : 270, cd = i ? 7 : 8.5, s = i ? 1 : -1; spring(pp.x, ex * far, k, cd, dt); spring(pp.y, ey * far, k, cd, dt); F.eye(s, s * e.x * (0.7 + 0.3 * pop), e.y, e.z, e.R * pop, clamp(pp.x.x, -far, far) * 0.95, clamp(pp.y.x, -far, far) * 0.8, up, low, tilt); F.put(s < 0 ? 'browR' : 'browL', s * e.x, e.y + e.R * (sp.browY || 1.18) + c.brow.lift.x - 0.006 * c.wind, sp.browZ || e.z + 0.012, 0, 0, s * c.brow.ang.x, 1); }
    // what hangs on it
    const X = c.body.extra;
    if (X.bunchL) for (const [k, s] of [['bunchL', 1], ['bunchR', -1]]) F.put(k, X[k].at[0], X[k].at[1], X[k].at[2], clamp(c.bb.x, -1.1, 1.1), 0, clamp(c.ba.x + s * Math.max(0, c.bb.x * 0.3 + c.hy.x * 4), -1.1, 1.1), 1);
    if (X.hairs) F.put('hairs', X.hairs.at[0], X.hairs.at[1], X.hairs.at[2], clamp(c.bb.x * 1.2, -0.9, 0.9), 0, clamp(c.ba.x * 1.2, -0.9, 0.9), 1);
    if (X.tache) F.put('tache', X.tache.at[0], X.tache.at[1] + 0.012 * clamp(F.m.open, 0, 1.2), X.tache.at[2], -0.12 * F.m.open, 0, 0.05 * F.m.skew + 0.05 * Math.sin(T * 31) * clamp(F.mv.open * 0.1, -1, 1), 1 + 0.07 * F.m.smile, 1, 1);
    if (X.mono) { const out = T - c.monoOff < 1.5 ? 1 : 0; spring(c.mono, out, out ? 90 : 160, out ? 7 : 20, dt); const q = clamp(c.mono.x, 0, 1.25), a = X.mono.at; F.put('mono', a[0] - 0.02 * q, a[1] - 0.15 * q, a[2] - 0.03 * q + (pop - 1) * 0.05, 0.5 * q, 0, 2.2 * q + 0.5 * q * Math.sin(T * 13), 1); } // a shock and the monocle drops
    const red = Math.max(c.blush, c.mood.glare && moody ? 0.6 : 0); c.headMat.color.setRGB(1, 1 - 0.42 * red, 1 - 0.5 * red); F.blush(red); F.flush();
    // ---- arms
    for (let ai = 0; ai < 2; ai++) {
      const A = c.arms[ai], hose = A.hose, s = A.side; v1.set(s * sp.sh[0], sp.sh[1], sp.sh[2]).applyMatrix4(c.hips.matrixWorld); // the shoulder, world
      let shape;
      if (A.held && alive) {
        // the glove is on the knob where the game put it, this very frame; the wrist follows, the elbow hangs out
        shape = 'grip'; const dx = v1.x - m.x, dz = v1.z + m.y, d = Math.hypot(dx, dz) || 1, ya = Math.atan2(dx, dz), cy = Math.cos(ya), sy = Math.sin(ya);
        hv.set(m.x, 0, -m.y); const wz = WRIST.at[2] + WRIST.dir[2] * 0.024, wy = WRIST.at[1] + WRIST.dir[1] * 0.024; tv.set(m.x + sy * wz, wy, -m.y + cy * wz); // the wrist
        const L = clamp(d * 0.42, 0.1, 0.34); v3.set(tv.x + sy * WRIST.dir[2] * L, wy + WRIST.dir[1] * L + 0.03, tv.z + cy * WRIST.dir[2] * L); v2.set(v1.x + c.l3.x * s * 0.07 - dx * 0.12, v1.y - 0.02 + 0.04 * c.wind, v1.z + c.l3.z * s * 0.07 - dz * 0.12);
        hose.set(v1, v2, v3, tv, 0.006 * Math.sin(T * 3 + ai)); A.hand.position.copy(hv); A.hand.rotation.set(0, ya, 0); A.init = false;
      } else {
        const t = T - A.gestAt; if (A.gest === 'point') { if (c.tellSeat === VIEW) ptv.copy(camera.position); else if (c.tellSeat >= 0 && chars[c.tellSeat]) ptv.copy(chars[c.tellSeat].headW); else ptv.set(0, 0.2, 0); }
        c.gestPose(A, t); const P = c.pose; if (ai === 1 && alive && phase !== 'end' && A.gestUntil < T) { P.z -= 0.16 * c.lunge; P.x += s * 0.1 * c.lunge; P.y += 0.05 * c.lunge + 0.04 * c.wind; } // it swings against the shot
        if (!A.init) { // starts from where the hand is now, so a released arm lets go instead of jumping
          if (ai === 0 && hose.end.lengthSq() > 0) { v2.copy(hose.end); c.hips.worldToLocal(v2); A.hs[0].x = v2.x; A.hs[1].x = v2.y; A.hs[2].x = v2.z; } else { A.hs[0].x = P.x; A.hs[1].x = P.y; A.hs[2].x = P.z; }
          A.hs[0].v = A.hs[1].v = A.hs[2].v = 0; A.init = true;
        }
        const k = who === 'dom' ? 110 : 190, cd = who === 'dom' ? 14 : 15; spring(A.hs[0], P.x, k, cd, dt); spring(A.hs[1], P.y, k, cd, dt); spring(A.hs[2], P.z, k, cd, dt);
        hv.set(A.hs[0].x, A.hs[1].x, A.hs[2].x).applyMatrix4(c.hips.matrixWorld); if (sp.heavy) roundBelly(c, hv, 1.12); const bl2 = Math.hypot(P.bx, P.by, P.bz) || 1; v2.set(P.bx, P.by, P.bz).transformDirection(c.hips.matrixWorld);
        const dd = v1.distanceTo(hv), amt = clamp(Math.sqrt(Math.max(0, sp.arm.len - dd)) * 0.36, 0.04, 0.3) * Math.min(1, bl2 / 0.1 + 0.4); v3.lerpVectors(v1, hv, 0.3).addScaledVector(v2, amt); v4.lerpVectors(v1, hv, 0.75).addScaledVector(v2, amt * 0.95); if (sp.heavy) { roundBelly(c, v3, 1.42); roundBelly(c, v4, 1.42); }
        // the hand sits on the end of the arm, turned the way the gesture wants
        shape = SHAPE[A.gest] || 'rest'; bz.subVectors(hv, v4).normalize(); by.set(0, 1, 0).transformDirection(c.hips.matrixWorld); if (Math.abs(by.dot(bz)) > 0.8) by.copy(c.f3).multiplyScalar(-1); bx.crossVectors(by, bz).normalize(); by.crossVectors(bz, bx); tv.copy(hv).addScaledVector(bz, -0.046);
        hose.set(v1, v3, v4, tv, 0.01 * Math.sin(T * 2.3 + ai * 2 + seat)); MB.makeBasis(bx, by, bz); A.hand.quaternion.setFromRotationMatrix(MB); const rl = ROLL[A.gest]; if (rl) A.hand.rotateZ(rl * -s); A.hand.position.copy(hv);
      }
      if (shape !== A.shape) { A.shape = shape; A.hand.geometry = shape === 'grip' ? gripHand('glove', -s) : freeHand(shape, -s); A.sh[1].geometry = shape === 'grip' ? gripHand('glove', -s, 0, true) : A.hand.geometry; }
      const low = hv.y < 0.5; A.sh[0].visible = A.sh[1].visible = low; if (low) { shadeMat.place(A.sh[0], null); shadeMat.place(A.sh[1], A.hand); }
    }
    c.shadow.position.x = rt.position.x; c.shadow.position.z = rt.position.z;
    if (opts.tags) placeTag(c);
  }
  // online: a person's name over their character's head, in their seat's colour (bots have none)
  function placeTag(c) {
    const p = G.players[c.seat], want = p.human ? p.name + '|' + p.color : '';
    if (want !== c.tagSig) {
      c.tagSig = want;
      if (c.tag) { c.tag.visible = false; }
      if (want) {
        // the same size on screen near or far (an across name is as readable as a side one)
        if (!c.tag) { c.tag = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, sizeAttenuation: false })); c.tag.renderOrder = 30; scene.add(c.tag); }
        const tex = nameTex(p.name, p.color); c.tag.material.map = tex; c.tag.material.needsUpdate = true;
        c.tag.scale.set(0.05 * tex.userData.aspect, 0.05, 1); c.tag.visible = true;
      }
    }
    if (c.tag && c.tag.visible) c.tag.position.set(c.headW.x, c.headW.y + TOP[c.who] + (c.crown ? 0.1 : 0) + 0.045, c.headW.z);
  }
  function nameTex(name, color) {
    const k = name + color; if (tagTex.has(k)) return tagTex.get(k);
    const cv = document.createElement('canvas'), x = cv.getContext('2d');
    x.font = '900 44px "Trebuchet MS", system-ui, sans-serif';
    const w = Math.min(512, Math.ceil(x.measureText(name).width) + 44); cv.width = w; cv.height = 64;
    x.font = '900 44px "Trebuchet MS", system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = 'rgba(28,19,15,0.82)'; x.beginPath(); x.roundRect ? x.roundRect(2, 4, w - 4, 56, 14) : x.rect(2, 4, w - 4, 56); x.fill();
    x.lineWidth = 4; x.strokeStyle = color; x.stroke();
    x.fillStyle = '#fff'; x.fillText(name, w / 2, 34);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.userData.aspect = w / 64; tagTex.set(k, t); return t;
  }

  function update(dt, paused, events) {
    if (paused && placed) return; // everything freezes while he has the game paused
    const step = paused ? 0 : dt; T += step;
    const playing = G.pucks.some((P) => P.active && P.dropT <= 0), phase = G.match.phase, winner = G.match.winner, nAlive = live();
    if (!paused) for (const e of events) { if (e.type === 'goal') onGoal(e); else if (e.type === 'hit') onHit(e); else if (e.type === 'rail') onRail(e); else if (e.type === 'taken') onTaken(e); else if (e.type === 'count') onCount(e.n); else if (e.type === 'bottle' && e.from != null) onGoal({ ...e, against: e.from, scorer: e.by ?? e.to, own: e.own ?? e.by === e.from }); }
    for (const c of list) updateChar(c, step, playing, nAlive, phase, winner);
    placed = true;
  }

  // points the camera must keep in the picture: every head, wherever its envelope lets it go (out to each side, up, near and far).
  // On a window wider than 16:9 the height is what limits the table, so the head tops are given up a little (never the faces):
  // none at 16:9 and 16:10 (or anything up to 1.9), the full trim at 2.2 (21:9 is 2.33).
  function framePoints(aspect = 16 / 9) {
    const out = [], trim = clamp((aspect - 1.9) / 0.3, 0, 1);
    for (const c of list) {
      const ev = c.sp.env, rs = c.restV, sg = Math.sign(Math.round(c.baseV.x * 1e6)), r = c.headR + 0.01;
      const xlo = rs.x + (sg > 0 ? -ev.inn : -ev.out), xhi = rs.x + (sg < 0 ? ev.inn : ev.out), zA = rs.z - ev.away, zC = rs.z + ev.cam;
      const yTop = lerp(rs.y + ev.up + r, rs.y + c.sp.Rh * 0.4, trim) + (opts.tags && G.players[c.seat].human ? 0.16 : 0); // the point the head top (and a name over it) is kept under
      for (const z of [zA, zC]) {
        out.push(fromV(new THREE.Vector3(xlo - r, rs.y, z)), fromV(new THREE.Vector3(xhi + r, rs.y, z)), fromV(new THREE.Vector3((xlo + xhi) / 2, yTop, z)));
      }
    }
    return out;
  }
  const faceNote = () => list.map((c) => ({ seat: c.seat, who: c.who, aim: c.aimKind, mouth: c.mouthKind, react: c.react.kind + ':' + c.react.t.toFixed(2) }));
  return { update, framePoints, chars, list, faceNote };
}
