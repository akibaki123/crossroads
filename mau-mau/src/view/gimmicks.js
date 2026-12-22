// THE GIMMICKS (17 Dec, the owner: "funny things to click, do around the table, some gimmicks so it feels interesting"; "fun elements
// that make playing with friends fun"). Between turns the props on the table can be clicked, and his right hand does something
// stupid with each:
//   swig    a shot of rakija: the glass up to his mouth, down in one, a grimace, a knock                       (1.5 s)
//   seed    the bowl: a sunflower seed flicked at whoever he points at (a random one otherwise)       (1.0 s)
//   spin    a chip or the gold coin: flicked, it spins on its edge and rattles flat, for everyone      (hand 1.25 s: it gets out of the way)
//   puff    the cigar: lifted, a drag (the ember flares), blown out as a cloud over the table          (1.5 s)
// Rules: a click on his cards, the deck or the pile is never a gimmick; a prop click while a card is picked or on its way does
// nothing; a card click cancels a gimmick on the spot (the hand is his again); each is under 1.5 s of his hand.
// Online: the click is an intent { type: 'prop', g, target, v }; the engine relays it as the event `prop`, and every OTHER
// screen plays it on his character (gimmick-acts.js). A bot does one now and then, and the others notice (reactions.js).
//
// This file: the props' hover and their local performance (his own right hand, first person), the effects every screen
// draws (smoke, flames, seeds in flight, spinning chips) and the sounds. Pure math where it can be (Node runs it in the checks).

import * as THREE from 'three';
import { RH, blendSign } from './youhands.js';
import { MAX_WRIST, TABLE_Y } from './rig.js';
import { SPOTS, softTex } from './table-set.js';
import { glowTex } from './gfx.js'; // (every glow: a white dot its sprite's colour tints; softTex is black, for smoke and shadows)
import { gimmickOf, ownerOf, isNear } from './shared-layout.js';
import { getLang, onLang } from '../i18n.js';
import { paintPhone } from './phone-screen.js';
import { paintRadio, buttonAt, BUTTON_DIP } from './radio-face.js';
import { Radio, VOLS } from '../radio.js';
import { PROP_ACTS, GIM_ACTS } from './acts.js';
import { MOVES } from './moves.js';
import { GRIPS, gripPoint, gripAt, pointOf, shapeOf, thingInHand, handForAxis, faceEye, meshPose, propFrame } from './grips.js';
import { kindOf } from '../things/kinds.js';
import { chipGeo, chipMat } from './thing-looks.js';
import { chipInPinch, CHIP_T } from './chips.js';
import { beerMethods, BEER_T } from './beer.js';

const V = THREE.Vector3, Q = THREE.Quaternion, PI = Math.PI, TAU = PI * 2;
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const MINI = RH.mini;
// the radio's three (its five buttons: power; previous and next; volume down and up), all a quick press of his finger
export const RADIO_G = new Set(['radio', 'rtune', 'rvol']);
// how long each takes of his hand (seconds), and how long before another may start (a card click ends it at once)
export const DUR = { look: 1.75, eat: 1.15, carry: 1e9, flick: 0.45, glug: 1.5, swig: 1.5, seed: 1.05, spin: 1.25, puff: 1.5, light: 1.1, fidget: 0.45, dead: 0.45, radio: 0.3, rtune: 0.3, rvol: 0.3, beerno: 0.62, beertap: 0.35 };
// what the phone says (the owner's tone: stupid, a little rude; the phone round: each lit phone's PORUKE opens with two of them, phone-use.js CANNED)
export const MESSAGES = [ // (his 22:00: Lerdi and Mama reworded, Kum, Tiket, Baja, Cika and Picerija out, Ortak and Murija in)
  ['VULE (7)', 'gde si sine', '#2f9a45'], ['LERDI', 'kakva je dzeja? :)', '#2a56c8'], ['BANKA', 'stanje: 12 din', '#c0281e'], ['MAMA (8)', 'GDE SI UMIREM OD BRIGE', '#2f9a45'],
  ['NEPOZNAT', 'osvojili ste bubreg', '#555'], ['KOMŠIJA', 'pomeri auto', '#2a56c8'], ['OPERATER', '0 MB ostalo', '#c0281e'],
  ['ORTAK', 'jel imas 10 soma do utorka?? gori mi', '#d9a52a'], ['MURIJA', 'znamo de si', '#1d2a6b'],
];

// the same nine messages in English (his rule: the interface follows the language switch; the senders keep their names). Index = MESSAGES index.
export const MESSAGES_EN = ['where are you son', "what's the vibe? :)", 'balance: 12 din', 'WHERE ARE YOU I AM DYING OF WORRY', 'you have won a kidney', 'move your car', '0 MB left', 'do you have 10 grand till Tuesday?? I am on fire', 'we know where you are'];
export const msgText = (m) => (getLang() === 'en' ? MESSAGES_EN[MESSAGES.indexOf(m)] ?? m[1] : m[1]);

const _a = new V(), _b = new V(), _c = new V(), _d = new V(), _m = new THREE.Matrix4(), _q = new Q(), _q2 = new Q(), _e = new THREE.Euler(), _sv = new V();   // (_sv: the smoke's own scratch: emit() used _a for its dice, and the caller's p was _a: every puff after the first started at the table's middle)

// two textures for the smoke round (made without a canvas, so Node can build them too). softTex is black (it only gives alpha to its own shaders), so a glow made of it on an
// additive sprite shows nothing: the ember's glow here is a white dot the sprite's own colour tints. The cloud is a puff with lobes, so a pile of them billows.
let WDOT = null, CLOUD = null;
function whiteDot() {
  if (WDOT) return WDOT;
  const n = 32, d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const r = Math.hypot(x - n / 2 + 0.5, y - n / 2 + 0.5) / (n / 2), a = Math.max(0, 1 - r) ** 1.6; const i = (y * n + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * Math.min(1, a * 1.7)); }
  WDOT = new THREE.DataTexture(d, n, n); WDOT.needsUpdate = true; return WDOT;
}
function cloudTex() {
  if (CLOUD) return CLOUD;
  const n = 96, d = new Uint8Array(n * n * 4), L = [[0, 0, 0.5, 1], [-0.34, -0.1, 0.36, 0.9], [0.32, -0.2, 0.38, 0.9], [0.22, 0.3, 0.34, 0.85], [-0.26, 0.28, 0.34, 0.85], [0.04, -0.46, 0.28, 0.8], [-0.5, 0.1, 0.24, 0.7], [0.5, 0.1, 0.26, 0.7], [0.0, 0.5, 0.24, 0.7]];   // x, y, radius, strength (of half the square)
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = (x + 0.5) / n * 2 - 1, v = (y + 0.5) / n * 2 - 1; let keep = 1;
    for (const [cx, cy, r, k] of L) { const q = Math.hypot(u - cx, v - cy) / r; if (q < 1) keep *= 1 - k * (1 - q * q) ** 1.5 * 0.9; }
    const rr = Math.hypot(u, v), edge = 1 - Math.min(1, Math.max(0, (rr - 0.72) / 0.28)) ** 1.5, a = (1 - keep) * edge, i = (y * n + x) * 4;
    d[i] = d[i + 1] = d[i + 2] = 0; d[i + 3] = Math.round(255 * Math.min(1, a));
  }
  CLOUD = new THREE.DataTexture(d, n, n); CLOUD.needsUpdate = true; CLOUD.colorSpace = THREE.NoColorSpace; return CLOUD;
}

// ------------------------------------------------------------------------------------------------ small effects every screen draws
// smoke: soft puffs that drift, widen and fade (the same sprite shader as the table's wisp)
export class Smoke {
  constructor(scene, tex, n = 220) {
    this.n = n; this.p = new Float32Array(n * 3); this.col = new Float32Array(n * 4); this.size = new Float32Array(n);
    this.vel = Array.from({ length: n }, () => new V()); this.age = new Float32Array(n).fill(9); this.life = new Float32Array(n).fill(1); this.s0 = new Float32Array(n); this.s1 = new Float32Array(n); this.k = 0;
    this.alp = new Float32Array(n).fill(0.34); this.up = new Float32Array(n).fill(0.05); this.dk = new Float32Array(n).fill(1.7); this.fo = new Float32Array(n).fill(-1);   // (per puff: its own alpha, its rise, its drag, where its fade-out starts)
    const g = this.geo = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('aCol', new THREE.BufferAttribute(this.col, 4)); g.setAttribute('size', new THREE.BufferAttribute(this.size, 1));
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { map: { value: tex }, scale: { value: 700 } },
      vertexShader: 'attribute float size; attribute vec4 aCol; varying vec4 vC; uniform float scale; void main() { vC = aCol; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = size * scale / -mv.z; gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform sampler2D map; varying vec4 vC; void main() { float a = texture2D(map, gl_PointCoord).a * vC.a; if (a < 0.004) discard; gl_FragColor = vec4(vC.rgb, a); }',
    });
    this.pts = new THREE.Points(g, this.mat); this.pts.frustumCulled = false; this.pts.renderOrder = 4; scene.add(this.pts); this.scene = scene;
  }
  // n puffs from p, going along dir at `speed` (m/s) with `spread`, living `life` s, as wide as `big` metres at the end
  // (the smoke round: o.up = how fast it rises (m/s^2), o.drag, o.fade = where in its life it starts to thin out (default: from the start, as before), o.tint = [r, g, b])
  emit(p, dir, n, o = {}) {
    const tint = o.tint || [0.9, 0.91, 0.94];
    for (let j = 0; j < n; j++) {
      const i = this.k++ % this.n, sp = (o.speed ?? 0.5) * (0.7 + 0.6 * Math.random()), sd = o.spread ?? 0.3, jit = o.jit ?? 0.02;
      this.p[i * 3] = p.x + (Math.random() - 0.5) * jit; this.p[i * 3 + 1] = p.y + (Math.random() - 0.5) * jit; this.p[i * 3 + 2] = p.z + (Math.random() - 0.5) * jit;
      this.vel[i].copy(dir).multiplyScalar(sp).add(_sv.set((Math.random() - 0.5) * sd, (Math.random() - 0.3) * sd * 0.6, (Math.random() - 0.5) * sd).multiplyScalar(sp * 0.6));
      this.age[i] = -(o.stagger ?? 0.12) * j * Math.random(); this.life[i] = (o.life ?? 2.8) * (0.8 + 0.4 * Math.random());
      this.s0[i] = o.small ?? 0.03; this.s1[i] = (o.big ?? 0.3) * (0.7 + 0.6 * Math.random()); this.col[i * 4] = tint[0]; this.col[i * 4 + 1] = tint[1]; this.col[i * 4 + 2] = tint[2]; this.col[i * 4 + 3] = 0;
      this.alp[i] = o.alpha ?? 0.34; this.up[i] = o.up ?? 0.05; this.dk[i] = o.drag ?? 1.7; this.fo[i] = o.fade ?? -1;
    }
  }
  // a ring of n puffs round the line p + dir, opening as it goes (a smoke ring): o.r0 the start radius, o.grow how fast it opens (m/s)
  ring(p, dir, n, o = {}) {
    const d = _b.copy(dir).normalize(), u = _c.set(0, 1, 0).addScaledVector(d, -d.y).normalize(); if (u.lengthSq() < 0.5) u.set(1, 0, 0); const w = _d.crossVectors(d, u), tint = o.tint || [0.9, 0.91, 0.94];
    for (let j = 0; j < n; j++) {
      const i = this.k++ % this.n, ang = (j / n) * TAU, cx = Math.cos(ang), sx = Math.sin(ang), r0 = o.r0 ?? 0.03;
      this.p[i * 3] = p.x + (u.x * cx + w.x * sx) * r0; this.p[i * 3 + 1] = p.y + (u.y * cx + w.y * sx) * r0; this.p[i * 3 + 2] = p.z + (u.z * cx + w.z * sx) * r0;
      this.vel[i].copy(d).multiplyScalar(o.speed ?? 0.45).addScaledVector(u, cx * (o.grow ?? 0.14)).addScaledVector(w, sx * (o.grow ?? 0.14));
      this.age[i] = 0; this.life[i] = (o.life ?? 2.4) * (0.95 + 0.1 * Math.random()); this.s0[i] = o.small ?? 0.03; this.s1[i] = o.big ?? 0.1;
      this.col[i * 4] = tint[0]; this.col[i * 4 + 1] = tint[1]; this.col[i * 4 + 2] = tint[2]; this.col[i * 4 + 3] = 0;
      this.alp[i] = o.alpha ?? 0.4; this.up[i] = o.up ?? 0.08; this.dk[i] = o.drag ?? 0.7; this.fo[i] = o.fade ?? 0.5;
    }
  }
  update(dt) {
    let live = false;
    for (let i = 0; i < this.n; i++) {
      this.age[i] += dt; const a = this.age[i];
      if (a < 0 || a > this.life[i]) { if (a > this.life[i]) { this.size[i] = 0; this.col[i * 4 + 3] = 0; } if (a < 0) { this.col[i * 4 + 3] = 0; live = true; } continue; }
      live = true; const u = a / this.life[i], v = this.vel[i], drag = Math.exp(-dt * this.dk[i]);
      v.multiplyScalar(drag); v.y += dt * this.up[i];
      this.p[i * 3] += v.x * dt; this.p[i * 3 + 1] += v.y * dt; this.p[i * 3 + 2] += v.z * dt;
      this.size[i] = this.s0[i] + (this.s1[i] - this.s0[i]) * Math.sqrt(u);
      this.col[i * 4 + 3] = (this.fo[i] < 0 ? sm(0, 0.08, u) * Math.pow(1 - u, 1.3) : sm(0, 0.12, u) * (1 - sm(this.fo[i], 1, u))) * this.alp[i];
    }
    this.geo.attributes.position.needsUpdate = this.geo.attributes.aCol.needsUpdate = this.geo.attributes.size.needsUpdate = true;
    this.pts.visible = live;
  }
  dispose() { this.scene.remove(this.pts); this.geo.dispose(); this.mat.dispose(); }
}

// a small flame (two additive cones, flickering) that can be put on anything: o.group.position is where its foot is
export function makeFlame() {
  const g = new THREE.Group();
  const mk = (r, h, col, op) => { const c = new THREE.ConeGeometry(r, h, 10); c.translate(0, h / 2, 0); const m = new THREE.Mesh(c, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); m.renderOrder = 6; g.add(m); return m; };
  g.outer = mk(0.0085, 0.036, 0xff8a1e, 0.85); g.inner = mk(0.0045, 0.022, 0xfff2a0, 0.95); g.visible = false; g.k = 0;
  g.tick = (T, k) => { g.k = k; g.visible = k > 0.02; if (!g.visible) return; const fl = 1 + 0.14 * Math.sin(T * 37) + 0.1 * Math.sin(T * 23 + 1); g.scale.set(k * (1 + 0.06 * Math.sin(T * 29)), k * fl, k); g.rotation.z = 0.08 * Math.sin(T * 17); };
  return g;
}

// the spinning coin (Moffatt's disc, simplified): it stands up on its edge, precesses ever faster as the tilt falls, and lies down
// buzzing. Pure: the state in, the pose out. a = the disc's radius, h = its thickness. Returns the centre and the disc's normal.
export const SPIN = { tau: 6.5, stand: 0.1, a0: 1.25 };   // (the props round: it spins longer on its edge, 6.5 s; the rattle is made live from the precession)
export function spinPose(t, a, h, out = {}) {
  const T = SPIN.tau, u = clamp(t / T, 0, 1);
  const rise = sm(0, SPIN.stand, t);                                   // the flick stands it up quickly                                   // the flick stands it up
  const alpha = u >= 1 ? 0 : SPIN.a0 * rise * Math.pow(1 - u, 0.55);    // the tilt off the table: 1.2 rad .. 0
  const dec = 1 - alpha / SPIN.a0;
  const hop = t < SPIN.stand ? Math.sin(t / SPIN.stand * PI) * a * 0.35 : 0;
  // the precession's phase (integrated in closed form is awkward; the caller keeps phi) -- here only the rate
  out.omega = TAU * (1.8 + 34 * Math.pow(Math.max(0, dec), 4)) * (alpha > 0.015 ? 1 : 0);   // Euler's disk: the precession races as it falls
  out.alpha = alpha;
  out.lift = a * Math.sin(alpha) + (h / 2) * Math.cos(alpha) + hop;
  out.done = u >= 1;
  return out;
}

// ------------------------------------------------------------------------------------------------
export class Gimmicks {
  constructor(view) {
    this.v = view; this.gim = null; this.hoverName = null; this.cur = null; this.cool = 0; this.live = false; this.shape = null; this.log = [];
    this.inv = new THREE.Matrix4(); this.spins = []; this.seeds = []; this.flames = []; this.smoke = null; this.T = 0; this.onGimmick = null;
    this.nudge = new V(); this.sent = 0;
  }
  get scene() { return this.v.scene; }
  // the table was built (view.setTable): take its movable props
  attach() {
    this.dispose(true); this.gim = SPOTS.gim || {}; this.cur = null; this.live = false;
    if (!this.v.scene) return;
    this.smoke = new Smoke(this.v.scene, softTex()); this.smokeR = new Smoke(this.v.scene, cloudTex(), 260); if (this.rd) this.rd.key = null;   // (smokeR: the others' smoke, puffs with lobes; his own cloud keeps the soft ones)
    { const R = this.gim.radio; this.rbtns = R && R.buttons ? R.buttons.map((b) => ({ name: b.id, btn: b, radio: R, k: 0, home: R.home, hit: { r: 0.02 } })) : []; }   // (the radio's five buttons: each a click of its own)
    this.bowl = null;   // (the chips round: the bowl is a thing, things.js; `bowlE` is its entry)
    for (const k in this.gim) { const e = this.gim[k]; e.k = 0; e.base = { x: e.home.x, y: e.home.y, z: e.home.z, yaw: e.home.yaw }; }
    // the other seats' shot glasses (drawn by Social): not his to drink, but he may click them (they shake)
    this.others = []; this.slides = [];
    if (!this.v.things) for (const k in SPOTS.shots || {}) if (+k !== this.v.you) this.others.push({ name: 'shot' + k, other: true, seat: +k, home: { x: SPOTS.shots[k][0], y: TABLE_Y + 0.002, z: SPOTS.shots[k][1] }, hit: { r: 0.05, h: 0.08 }, k: 0 });
  }
  props() { const o = []; for (const k in this.gim) o.push(this.gim[k]); if (this.bowl) o.push(this.bowl); if (this.others) o.push(...this.others); return o; }
  get bowlE() { return this.v.things ? this.v.things.entry('bowl') : null; }   // (the chips round: the bowl of chips, a thing)
  entry(id) { if (!id) return null; if (id === 'bowl') return this.bowlE; return (this.gim && this.gim[id]) || (this.others || []).find((o) => o.name === id) || null; }
  // where a seat's hand is (the middle of the reach): his own seat on this screen, or an actor's seat
  seatPoint(seat) {
    const v = this.v, a = seat === v.you ? v.camYaw : (v.actors[seat] ? v.actors[seat].angle : 0);
    return { x: Math.sin(a) * 1.05, z: Math.cos(a) * 1.05, ang: a };
  }
  farFrom(e, seat) { if (e && e.name === 'bowl') return this.bowlFar(seat); return !isNear(this.v.n, e.name, seat); }   // (the same answer on every screen: see shared-layout isNear; the bowl moves: how far it is now)
  bowlFar(seat) { const e = this.bowlE, p = this.seatPoint(seat); if (!e) return true; const k = 0.74 / Math.hypot(p.x, p.z); return Math.hypot(e.home.x - p.x * k, e.home.z - p.z * k) > CHIP_T.FAR; }   // (from the rim in front of him)   // (the same answer on every screen: see shared-layout isNear)
  // slide a prop over the cloth to (x, z) (its home follows, so everything that reads e.home sees where it is now)
  slideTo(e, x, z, dur, done) {
    this.slides = (this.slides || []).filter((s) => s.e !== e);
    this.slides.push({ e, x0: e.home.x, z0: e.home.z, x1: x, z1: z, t: 0, dur, done });
  }
  stepSlides(dt) {
    const L = this.slides; if (!L || !L.length) return;
    for (let i = L.length - 1; i >= 0; i--) {
      const s = L[i]; s.t += dt; const u = sm(0, 1, s.t / s.dur), e = s.e;
      e.home.x = s.x0 + (s.x1 - s.x0) * u; e.home.z = s.z0 + (s.z1 - s.z0) * u;
      if (e.group && !(this.cur && this.cur.e === e && this.cur.carried)) { e.group.position.x = e.home.x; e.group.position.z = e.home.z; }
      if (s.t >= s.dur) { L.splice(i, 1); if (s.done) s.done(); }
    }
  }
  dispose(keep) { this.beerDispose(); this.snuff(true); this.fid = null; if (!keep && this._radio) this._radio.stop(); if (this.rd) { this.rd.key = null; this.rd.dip = {}; } this.slides = []; this.pend = null; this.aimed = -1; if (this._aimSp) { this._aimSp.removeFromParent(); this._aimSp.material.dispose(); this._aimSp = null; } this.timers = []; if (this._chips) { for (const o of this._chips) { this.scene.remove(o.mesh); o.mesh.geometry.dispose(); o.mesh.material.dispose(); } this._chips = []; } if (this._heaps) { for (const m of this._heaps.values()) { this.scene.remove(m); m.geometry.dispose(); m.material.dispose(); } this._heaps = null; } this._sm = []; if (this._flash) { this.scene.remove(this._flash); this._flash = null; } if (this.smoke) { this.smoke.dispose(); this.smoke = null; } if (this.smokeR) { this.smokeR.dispose(); this.smokeR = null; } for (const s of this.seeds) { this.scene.remove(s.mesh); s.mesh.material.dispose(); } if (this._hseed) { this._hseed.removeFromParent(); this._hseed = null; } this.seeds = []; for (const s of this.spins) if (s.own) { this.scene.remove(s.obj); } this.spins = []; for (const f of this.flames) f.removeFromParent(); this.flames = []; if (!keep) this.gim = null; }

  // ---------------------------------------------------------------- may a click be a gimmick right now?
  canClick() {
    const v = this.v, h = v.hand; if (!v.snap || !h || this.cur) return false;
    const yh = this.v.youHands; if (yh && yh.fl) return false; // (a hand sign or a laugh of his is going: that is his hand's)
    return !h.drag && !h.pressing && !(h.picked && h.picked.length) && !(h.landing && h.landing.length) && this.v.T >= this.cool;
  }
  // which prop is under the ndc point (the nearest along the ray), by a few spheres up each one's height
  pick(ndc) {
    const cam = this.v.camera; cam.updateMatrixWorld();
    const ray = (this._ray || (this._ray = new THREE.Ray())); ray.origin.setFromMatrixPosition(cam.matrixWorld); ray.direction.set(ndc.x, ndc.y, 0.5).unproject(cam).sub(ray.origin).normalize();
    let best = null, bd = 1e9; const sp = new THREE.Sphere();
    { const b = this.radioButtonOn(ray); if (b) { best = b; bd = 0.3; } } // (the radio: which of its five buttons the ray meets on its front; a prop whose middle the ray passes closer still wins)
    for (const e of this.props()) {
      if (e.thing || !gimmickOf(e.name) || e.name === 'radio' || e.busy || (e.group && !e.group.visible)) continue; // (a bottle thrown, in flight or in somebody's hand: not there to click) // (the rest is only scenery; the radio's body is its buttons)
      const hp = e.group ? e.group.position : _a.set(e.home.x, e.home.y, e.home.z), r = e.hit.r, h = e.hit.h || r * 2, n = Math.max(1, Math.round(h / (r * 1.3)));
      const px = hp.x, py = hp.y, pz = hp.z;
      for (let i = 0; i < n; i++) {
        sp.center.set(px, py + (n === 1 ? h / 2 : (i + 0.5) / n * h), pz); sp.radius = r * (n === 1 ? 1 : 0.9);
        const hit = ray.intersectSphere(sp, _b); if (hit) { const d = ray.distanceToPoint(sp.center) / sp.radius; if (d < bd) { bd = d; best = e; } } // (the one whose middle the ray passes closest to wins: close props do not steal each other's clicks)
      }
    }
    return best;
  }
  hoverAt(ndc) { const ok = this.canClick() || !!(this.cur && RADIO_G.has(this.cur.g)); this.hoverName = ok ? (this.pick(ndc) || {}).name || null : null; }
  // a click (the pointer-down, after cards and the deck had their turn). Returns true when it was a gimmick's.
  click(ndc) {
    // (the radio) a press of another of its buttons while his finger is still on one: the next press at once (+ + + goes as fast as he clicks, 5 a second at most)
    if (this.cur && RADIO_G.has(this.cur.g) && this.cur.t >= 0.2) { const b = this.pick(ndc); if (b && b.btn) { this.finish(false); this.cool = 0; } }
    if (!this.canClick()) return false;
    const e = this.pick(ndc); if (!e) return false;
    const g = gimmickOf(e.name); if (!g) return false;
    if (g === 'swig' && ownerOf(e.name) !== this.v.you) { const S = this.v._funSocial; if (S && S.shake) S.shake(e.seat); this.sfx('gl_tick', { gain: 0.5, pitch: 0.8 }); this.cool = this.v.T + 0.3; return true; } // (somebody else's glass: it only shakes)
    if (g === 'beer') return this.beerClick(e); // (a bottle: held, it is lifted to throw at whoever he swings to; beer.js)
    if (g === 'seed') { this.pend = { t0: this.v.T, e }; return true; } // (the bowl: a quick click flicks, held it takes a seed to throw at whoever he swings to)
    return this.start(g, e);
  }
  cancel() { if (this.pend && this.pend.beer && !this.cur) { this.pend = null; return; } this.pend = null; if (this.cur && this.cur.g === 'seedhold') { this.cur.dropped = true; } if (this.cur) this.finish(true); }
  // ---- the seed held in his hand (the swing round, 17 Dec: "if you hold left mouse button and while holding swing towards a certain player that player should get hit")
  // pointer-down on the bowl waits 0.22 s: let go before that and it is the quick flick (as ever); still down after it, his hand takes a seed and
  // follows the mouse; the person under the mouse is the one aimed at (a soft glow on him), nobody under it means the table; let go and it flies.
  aim(seat) { this.aimed = seat >= 0 && this.v.actors[seat] ? seat : -1; }
  holdBegin() {
    const e = this.pend && this.pend.e; if (!e || this.cur) return;
    if (this.pend.chip && this.v.things && !(this.v.things.chipsLeft() > 0)) return;   // (the chips round: an empty bowl gives no chip; the let-go is a look into it)
    const P = this.cur = { g: 'seedhold', e, t: 0, dur: 1e9, target: -1, v: 0, fired: {}, nudge: new V() };
    this.live = true; this.hoverName = null; this.setup(P); this.aimed = this.v.hand && this.v.hand.overSeat >= 0 ? this.v.hand.overSeat : -1;
    this.sfx('gl_tick', { gain: 0.6, pitch: 1.2 }); this.log.push({ T: this.v.T, g: 'seedhold', prop: e.name });
  }
  release() {
    const pend = this.pend; this.pend = null; if (!pend) return false;
    if (pend.beer) return this.beerRelease(pend);
    const cur = this.cur;
    if (cur && cur.g === 'seedhold') { // let go: it flies at the one aimed at (or the table)
      const target = this.aimed >= 0 && this.v.actors[this.aimed] ? this.aimed : -1; this.aimed = -1; this.finish(true); this.cool = 0;
      return this.start('seed', pend.e, { target, table: target < 0, fast: true });
    }
    if (cur) return false;
    return this.v.things ? this.v.things.eatClick() : false; // (the chips round) a quick click: a chip eaten
  }

  // ---------------------------------------------------------------- his own gimmick: start it, send it
  start(g, e = null, o = {}) {
    if (this.cur) return false;
    if (RADIO_G.has(g)) return this.radioPress(g, e, o);   // (the radio's buttons: see the radio, at the end)
    const v = this.v, me = v.you;
    if (!e) e = this.defaultProp(g); if (!e) return false;
    let target = -1, vv = 0;
    if (g === 'seed') {
      const s = v.snap && v.snap.seats && v.snap.seats[me], pts = s && s.pointing >= 0 ? s.pointing : (v.youHands && v.youHands.target >= 0 ? v.youHands.target : -1);
      target = o.target ?? (pts >= 0 && v.actors[pts] ? pts : this.randomOther(o.seed));
      if (o.table) vv = 1; // (a swing at nobody: the seed lands on the table, on every screen)
    }
    if (g === 'spin') vv = e.name === 'chipBlue' ? 0 : e.name === 'chipRed' ? 1 : 2;
    const far = o.slid ? true : this.farFrom(e, me);
    // across the table: a blunt slides over to him first (and back after); everything else is done where it lies, with his arm reaching toward it
    if (g === 'puff' && far && !o.slid) {
      const a = v.camYaw, to = { x: Math.sin(a) * 0.5 + Math.cos(a) * 0.2, z: Math.cos(a) * 0.5 - Math.sin(a) * 0.2 };
      this.slideTo(e, to.x, to.z, 0.55);
      this.cur = { g: 'wait', gg: g, e, t: 0, dur: 0.6, fired: {}, nudge: new V(), shape: 'open', nudgeOnly: () => {} }; this.live = true; this.hoverName = null;
      this.log.push({ T: v.T, g, prop: e.name, far: true });
      if (!o.silent) v.onIntent({ type: 'prop', g, id: e.name, target, v: vv });
      return true;
    }
    const P = this.cur = { g, e, t: o.fast ? 0.46 : 0, dur: g === 'eat' && o.sad ? 0.9 : DUR[g], target, v: vv, far, sad: !!o.sad, fired: o.fast ? { pick: 1 } : {}, nudge: new V() };
    this.live = true; this.hoverName = null; if (e.k !== undefined) e.k = 0;
    this.setup(P);
    this.log.push({ T: v.T, g, prop: e.name, target, far });
    if (!o.silent) v.onIntent({ type: 'prop', g, id: e.name, target, v: vv });
    return true;
  }
  defaultProp(g) { const me = this.v.you, n = { swig: 'shot' + me, seed: 'bowl', eat: 'bowl', spin: 'cc' + me, puff: 'blunt', light: 'cl' + me, fidget: 'spinner', dead: 'phoneC', radio: 'radio' }[g]; return n === 'bowl' ? this.bowlE : this.gim && (this.gim[n] || this.gim[{ spin: 'chipBlue', light: 'lighter' }[g]]); }
  randomOther(seed) {
    const list = this.v.actors.filter(Boolean).filter((a) => a.seat !== this.v.you);
    if (!list.length) return -1; const r = seed != null ? (Math.abs(Math.sin(seed * 12.9898)) % 1) : Math.random();
    return list[Math.floor(r * list.length)].seat;
  }

  // ---------------------------------------------------------------- the frame
  update(dt) {
    this.T += dt;
    const cam = this.v.camera; this.inv.copy(cam.matrixWorld).invert();
    if (this.smoke) { const h = this.v.renderer ? this.v.renderer.domElement.clientHeight : 720; this.smoke.mat.uniforms.scale.value = (h || 720) * 0.97; this.smoke.update(dt); if (this.smokeR) { this.smokeR.mat.uniforms.scale.value = (h || 720) * 0.97; this.smokeR.update(dt); } }
    // hover: the prop under the mouse lifts a hair and warms
    if (this.gim) for (const e of this.props()) {
      if (!e.group || e.thing) continue;   // (a thing is drawn, lifted and warmed by things.js)
      const want = this.hoverName === e.name && !this.cur ? 1 : 0; e.k += (want - e.k) * Math.min(1, dt * 14);
      if (!(this.cur && this.cur.e === e) && !e.spinning && !e.flying && !e.held) { e.group.position.y = e.home.y + 0.0035 * e.k; const hs = 1 + 0.03 * e.k, B = e.boost || 1; e.group.scale.set(B * hs, B * hs, hs); }   // (the radio: drawn bigger across the table, never deeper)
      const w = 0.2 * e.k; for (const m of e.mats || []) m.emissive.setRGB(w * 1.0, w * 0.62, w * 0.2);
    }
    if (this.pend && !this.cur && this.v.heldFor(this.pend.t0) > (this.pend.beer ? BEER_T.HOLD : 0.22)) { if (this.pend.beer) this.beerHoldBegin(); else this.holdBegin(); }
    if (this.pend && this.cur && this.cur.g === 'seedhold' && this.v.T - this.pend.t0 > 8) this.release(); // (a mouse let go outside the page: throw it anyway)
    this.stepAim(dt);
    this.stepSlides(dt); this.stepSpins(dt); this.stepSeeds(dt); this.stepRemote(dt); this.stepBeer(dt); this.stepLit(dt); this.stepFidget(dt); this.stepRadio(dt);
    if (this._flash && this._flash.visible) { const f = this._flash; f.t += dt; const u = f.t / 0.18; f.scale.setScalar(0.05 + 0.1 * u); f.material.opacity = Math.max(0, 1 - u); if (u >= 1) f.visible = false; }
    for (const f of this.flames) { f.kk = (f.kk || 0) + ((f.want || 0) - (f.kk || 0)) * Math.min(1, dt * 12); f.tick(this.T, f.kk); }
    if (this.cur && this.v.youHands && this.v.youHands.fl) this.cancel(); // a sign or a laugh key of his wins the hand
    if (this.cur) { this.cur.t += dt; this.stepCur(dt); if (this.cur && this.cur.t >= this.cur.dur) this.finish(false); }
  }

  // a soft warm glow behind the head of the one a held seed is aimed at
  stepAim(dt) {
    const carried = this.cur && this.cur.g === 'carry' && this.v.things && this.v.things.press;   // (the glass fix: a thing held over a person: let go and it goes at him; a beer is the beer at him)
    const on = this.cur && (this.cur.g === 'seedhold' || (this.cur.g === 'beerhold' && this.cur.phase === 'hold') || carried) && this.aimed >= 0, a = on ? this.v.actors[this.aimed] : null;
    let sp = this._aimSp;
    if (!sp && on) { sp = this._aimSp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0xffc860, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 })); sp.renderOrder = 6; this.v.scene.add(sp); }
    if (!sp) return;
    const k = sp.material.opacity, want = a ? 0.32 : 0; sp.material.opacity = k + (want - k) * Math.min(1, dt * 12);
    if (a) { sp.position.copy(a.k.hc); sp.position.y += 0.04; sp.scale.setScalar(0.62); }
    sp.visible = sp.material.opacity > 0.01;
  }

  // ---------------------------------------------------------------- the hand (youhands.js calls handOver on every frame while live)
  // Everything here is in the small copy's camera space (x right, y up, -z ahead), like the hand itself.
  toMini(p, out) { return out.copy(p).applyMatrix4(this.inv).multiplyScalar(MINI); }
  fromMini(p, out) { return out.copy(p).multiplyScalar(1 / MINI).applyMatrix4(this.v.camera.matrixWorld); }
  axes(cf) { // level 'ahead' and 'right' in camera space, and the table's up
    const up = this._up || (this._up = new V()), fw = this._fw || (this._fw = new V()), rt = this._rt || (this._rt = new V());
    up.copy(cf.n); fw.set(0, 0, -1).addScaledVector(up, up.z); fw.normalize(); rt.crossVectors(fw, up).normalize(); return { up, fw, rt };
  }
  handOver(o, yh, cam, cf) {
    const P = this.cur; if (!P) return;
    const H = this.hs || (this.hs = { gp: { S: new V(), E: new V(), W: new V(), F: new V(), X: new V(), Y: new V(), Z: new V() }, id: { S: new V(), E: new V(), W: new V(), F: new V(), X: new V(), Y: new V(), Z: new V() }, fr: new V(), ax: null });
    const ax = H.ax = this.axes(cf);
    if (P.nudgeOnly) { P.nudgeOnly(this, o, P, ax); return; }
    const ideal = P.ideal(this, P.t, ax, H.fr); // { G, X-axis a, zh, yh, env }
    this.poseFrom(H.gp, ideal, yh);
    const env = ideal.env;
    blendSign(o, H.gp, env);
    // the prop rides the hand once the blend is (nearly) all gimmick, the path before that
    const w = sm(0.6, 1, env);
    P.place(this, P, w, o, H.gp, ax, yh);
    P.last = { env };
  }
  // a hand frame for a wanted wrist W, finger direction Zd and back-of-hand direction Yd (as signPose does it): the wrist is held inside MAX_WRIST of the forearm
  poseFrom(gp, I, yh) {
    gp.S.set(RH.S0[0] - 0.03, RH.S0[1] + 0.03, RH.S0[2] - 0.03);
    gp.W.copy(I.W);
    const hint = I.hint || _c.set(0.35, -1, 0.15);
    // elbow
    const a = RH.upper, b = RH.fore, u = _d.subVectors(gp.W, gp.S); let L = u.length(); if (L < 1e-6) { u.set(0, -1, 0); L = 1e-6; } u.divideScalar(L);
    const Lc = clamp(L, Math.abs(a - b) + 0.05, (a + b) * 0.995); if (Lc !== L) gp.W.copy(gp.S).addScaledVector(u, Lc);
    const cosA = clamp((a * a + Lc * Lc - b * b) / (2 * a * Lc), -1, 1), sinA = Math.sqrt(1 - cosA * cosA);
    _a.copy(hint).addScaledVector(u, -hint.dot(u)); if (_a.lengthSq() < 1e-8) _a.set(1, -1, 0).addScaledVector(u, -u.y); _a.normalize();
    gp.E.copy(gp.S).addScaledVector(u, a * cosA).addScaledVector(_a, a * sinA);
    // the hand: as close to the wanted direction as the wrist allows
    const f = _b.subVectors(gp.W, gp.E).normalize(), lim = I.wrist ?? MAX_WRIST * 0.95, ang = Math.acos(clamp(f.dot(I.Zd), -1, 1));
    if (ang > lim) { _a.crossVectors(f, I.Zd); if (_a.lengthSq() < 1e-10) _a.set(1, 0, 0); _a.normalize(); gp.Z.copy(f).applyAxisAngle(_a, lim); } else gp.Z.copy(I.Zd);
    gp.Y.copy(I.Yd).addScaledVector(gp.Z, -I.Yd.dot(gp.Z)); if (gp.Y.lengthSq() < 1e-8) gp.Y.set(0, 1, 0).addScaledVector(gp.Z, -gp.Z.y); gp.Y.normalize();
    gp.X.crossVectors(gp.Y, gp.Z).normalize(); gp.Y.crossVectors(gp.Z, gp.X).normalize();
    const tip = yh.tipI; gp.F.copy(gp.W).addScaledVector(gp.X, tip.x).addScaledVector(gp.Y, tip.y).addScaledVector(gp.Z, tip.z);
    return gp;
  }
  // a hand frame { X, Y, Z } for a grip at G: the wrist is the grip minus the hand's own offset (hand frame vector `off`)
  wristFor(out, G, X, Y, Z, off) { return out.copy(G).addScaledVector(X, -off.x).addScaledVector(Y, -off.y).addScaledVector(Z, -off.z); }

  // (the grips round) a sunflower seed in his pinch (grips.js 'seed', kinds.js HELD.seed: 8 x 6 x 17 mm), placed on the hand as it is drawn this frame
  // (the chips round) a chip now, by its edge in its own measured pinch (grips.js 'chip', kinds.js HELD.chip)
  handSeed(o, on) {
    const yh = this.v.youHands; if (!yh) return;
    let m = this._hseed;
    if (!m && on) { m = this._hseed = chipInPinch(); m.traverse((c) => { c.renderOrder = 1; }); yh.group.add(m); }
    if (!m) return; m.visible = !!on && !!o; if (!m.visible) return;
    thingInHand('chip', o.X, o.Y, o.Z, o.W, 1, this._hsp || (this._hsp = { pos: new V(), quat: new Q(), scale: 1 }));
    m.position.copy(this._hsp.pos); m.quaternion.copy(this._hsp.quat); m.scale.setScalar(this._hsp.scale);
  }
  // ---------------------------------------------------------------- carrying a prop in the overlay (it rides the hand, drawn over the table)
  carry(P, on) {
    const e = P.e, grp = e.group, yh = this.v.youHands; if (!grp || !yh) return;
    if (on) { grp.removeFromParent(); yh.group.add(grp); grp.matrixAutoUpdate = true; P.carried = true; }
    else if (P.carried) { grp.removeFromParent(); this.v.scene.add(grp); this.v.tableObj && this.v.tableObj() ? this.v.tableObj().root.add(grp) : 0; this.restore(e); P.carried = false; }
  }
  restore(e) { const g = e.group; if (!g || !e.home) return; g.position.set(e.home.x, e.home.y, e.home.z); g.rotation.set(0, e.home.yaw, 0); g.quaternion.setFromEuler(_e.set(0, e.home.yaw, 0)); g.scale.setScalar(1); }
  setCarried(P, pos, quat, scale) { const g = P.e.group; g.position.copy(pos); g.quaternion.copy(quat); g.scale.setScalar(scale); }
  // the home pose of a prop in the small copy: where it stands on the table, turned as the camera sees it
  homeMini(e, lift, out) {
    const p = _c.set(e.home.x, e.home.y + (lift || 0), e.home.z); this.toMini(p, out.pos);
    out.quat.setFromEuler(_e.set(0, e.home.yaw, 0)); _q.setFromRotationMatrix(_m.extractRotation(this.inv)); out.quat.premultiply(_q); out.scale = MINI; return out;
  }

  // ---------------------------------------------------------------- somebody else's gimmick (the event `prop`; his own comes back too and is ignored)
  event(ev) {
    if (!ev) return;
    if (ev.g === 'beer') { try { if (ev.by === this.v.you) this.beerMine(ev); else this.beerRemote(ev); } catch (e) { if (typeof console !== 'undefined') console.warn('beer', e); } return; } // (beer.js: his own comes back too: the engine took it, now it flies)
    if (ev.g === 'glug' && ev.by !== this.v.you) { if (this.v.things) this.v.things.remoteGlug(ev); return; } // (a swig from the bottle in his hand: things.js)
    if (ev.by === this.v.you) { if (ev.g === 'puff') this.myRing = ringOf(ev); return; }   // (the play round: whether this puff of his blows a ring is the table's dice, the same one the others see)
    try { this.remote(ev); } catch (e) { if (typeof console !== 'undefined') console.warn('gimmick', e); }
  }

  // ---------------------------------------------------------------- what each gimmick is
  setup(P) {
    const e = P.e; P.shape = 'open'; P.hs = {};
    const S = SETUPS[P.g]; if (S) S(this, P, e);
  }
  stepCur(dt) {
    const P = this.cur; if (!P) return; const S = STEPS[P.g]; if (S) S(this, P, dt);
    this.shape = P.shape;
  }
  finish(cancelled) {
    const P = this.cur; if (!P) return;
    const E = ENDS[P.g]; if (E) E(this, P, cancelled);
    if (P.carried) this.carry(P, false);
    this.handSeed(null, false);
    this.cur = null; this.live = false; this.shape = null; this.cool = this.v.T + (cancelled ? 0.2 : RADIO_G.has(P.g) ? 0 : P.g === 'fidget' || P.g === 'dead' || P.g === 'eat' || P.g === 'look' ? 0.1 : 0.35);   // (the chips round: the next chip as soon as his hand is back)
  }

  // ---------------------------------------------------------------- things that live in the world on every screen
  sfx(name, o) { const a = this.v.audio; if (o && o.seat != null) { const S = this.v.snap && this.v.snap.seats && this.v.snap.seats[o.seat]; if (S) o = { ...o, who: S.cast }; } if (a && a.play) { try { if ((name === 'pour' || name === 'gulp') && a.hold) a.hold(name, o); else a.play(name, o); } catch (e) { /* no sound */ } } }
  // a chip (or any flat disc object) spinning on the table at (x, z); `obj` is moved by the spin; c0 = how far its centre sits above its own origin
  spin(obj, x, z, y0, a, h, c0, o = {}) {
    const old = this.spins.find((q) => q.obj === obj);
    if (old) { // a click while it is still spinning: a nudge that stands it back up part of the way (and a ring)
      old.t = Math.min(old.t, SPIN.tau * 0.34); old.nudged = (old.nudged || 0) + 1; this.sfx('gl_ring', { gain: 0.5, pan: o.pan ?? 0 }); return old;
    }
    const s = { obj, x, z, y0, a, h, c0, t: 0, phi: Math.random() * TAU, home: o.home || null, tick: 0, buzz: false, own: !!o.own, acc: 0, lastTick: -1, pan: o.pan ?? 0 };
    this.spins.push(s); if (obj.userData) obj.userData.spinning = true; this.sfx('gl_ring', { gain: 0.7, pan: o.pan ?? 0 });
    if (o.entry) o.entry.spinning = true;
    s.entry = o.entry || null;
    // it reads small from across the table: a soft glow in its own colour under it, pulsing with the rattle, and it is a little bigger while it spins
    s.col = o.color ?? (obj.userData && obj.userData.glow) ?? 0xffe9a0;
    let halo = obj.userData && obj.userData.halo; if (!halo) { halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: s.col, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); halo.renderOrder = 5; obj.add(halo); obj.userData = obj.userData || {}; obj.userData.halo = halo; }
    halo.material.color.setHex(s.col); halo.visible = true; s.halo = halo;
    return s;
  }
  stepSpins(dt) {
    for (let i = this.spins.length - 1; i >= 0; i--) {
      const s = this.spins[i]; s.t += dt; const p = spinPose(s.t, s.a, s.h, this._sp || (this._sp = {}));
      s.phi += p.omega * dt;
      // the rattle: one tick per turn of the precession (so it speeds up as the disc falls), louder and higher as it goes; rate-limited
      s.acc += p.omega * dt / TAU; if (s.acc >= 1) { s.acc = 0; const dec = 1 - p.alpha / SPIN.a0; if (this.v.T - s.lastTick > 0.028) { s.lastTick = this.v.T; this.sfx('gl_rattle', { gain: 0.25 + 0.5 * dec, pitch: 0.85 + 0.5 * dec, pan: s.pan }); } }
      const al = p.alpha, n = _a.set(Math.sin(al) * Math.cos(s.phi), Math.cos(al), Math.sin(al) * Math.sin(s.phi));
      _q.setFromUnitVectors(_b.set(0, 1, 0), n);
      // the centre over (x, z); the object's origin sits c0 below its own centre
      const cy = s.y0 + p.lift; _c.set(0, s.c0, 0).applyQuaternion(_q);
      s.obj.quaternion.copy(_q); s.obj.position.set(s.x - _c.x, cy - _c.y, s.z - _c.z);
      { const big = 1 + 0.45 * sm(0, 0.25, s.t) * (1 - sm(2.2, 2.65, s.t)); s.obj.scale.setScalar(big); if (s.halo) { const u = s.t / SPIN.tau, pulse = 0.5 + 0.5 * Math.sin(s.phi * 2); s.halo.position.set(0, s.c0, 0); s.halo.scale.setScalar(s.a * (3.8 + 1.6 * pulse)); s.halo.material.opacity = 0.55 * sm(0, 0.15, s.t) * (1 - sm(0.8, 1, u)) * (0.6 + 0.4 * pulse); } }
      if (p.done) {
        this.sfx('gl_clack', { gain: 0.8, pan: s.pan });
        if (s.entry) s.entry.spinning = false; s.obj.scale.setScalar(1); if (s.halo) s.halo.visible = false;
        if (s.home) { s.obj.position.set(s.x, s.y0, s.z); s.obj.quaternion.setFromEuler(_e.set(0, s.home.yaw || 0, 0)); } else if (s.own) s.obj.visible = false;
        this.spins.splice(i, 1);
      }
    }
  }
  // a seed in flight (from p0 to p1, a hop in it); onHit() at the end
  seed(p0, p1, dur, onHit) {
    let s = this.seeds.find((x) => !x.live && x.mesh);
    if (!s) { const mesh = new THREE.Mesh(chipGeo(this.seeds.length), chipMat()); mesh.scale.setScalar(1.3); this.scene.add(mesh); s = { mesh }; this.seeds.push(s); }   // (the chips round: a chip flies, a little bigger so it reads)
    Object.assign(s, { live: true, p0: p0.clone(), p1: p1.clone(), t: 0, dur, onHit }); s.mesh.visible = true; return s;
  }
  stepSeeds(dt) {
    for (const s of this.seeds) {
      if (!s.live) continue; s.t += dt; const u = Math.min(1, s.t / s.dur);
      s.mesh.position.lerpVectors(s.p0, s.p1, u); s.mesh.position.y += Math.sin(PI * u) * 0.1; s.mesh.rotation.x += dt * 30; s.mesh.rotation.z += dt * 17;
      if (u >= 1) { s.live = false; s.mesh.visible = false; if (s.onHit) s.onHit(); }
    }
  }
}

// ================================================================================================ the six
const GRIP = new V(0, -0.04, 0.052);   // the fist's hole, in the hand's frame (a bottle's axis goes through it, along X)
const ease = sm;

// ---- a hand frame that grips along an axis a (a bottle): X = a, Z as near `zh` as is square to it, Y = Z x X; the wrist = grip - offset
function gripFrame(gm, out, G, a, zh, off) {
  const X = out.X.copy(a).normalize(), Z = out.Z.copy(zh).addScaledVector(X, -zh.dot(X)).normalize(), Y = out.Y.crossVectors(Z, X).normalize();
  out.W = out.W || new V(); gm.wristFor(out.W, G, X, Y, Z, off); return out;
}

// ---- a prop carried to his face (the bottle, the blunt, the phone, the lighter): the hand follows a path of its own and the prop rides it.
// cfg: shape (the hand's), hold (m along the prop's axis from its middle to where the hand holds it, + toward the axis' +end), axis(e) (the
// prop's own long axis, local), aD (the axis' direction while it is up, in camera space), zD (the hand's finger direction up there), Gair (where the
// hold is, camera space of the small copy), Gnear (where it goes for the drag / the look: optional), tilt [from, to, back0, back1] (when the axis turns),
// lift [to, back0, back1], env [in, out0, out1] (the hand's own blend), face (camera-space direction its side normal ends up facing, optional),
// nLoc (the side's normal in the prop's local frame), near [in0, in1, out0, out1], bob (m of sway while up)
function holder(cfg, tryKey) {
  const _up = new V(0, 1, 0);
  return (gm, P, e) => {
    const yh = gm.v.youHands;
    if (tryKey && globalThis.__hold && globalThis.__hold[tryKey]) { const o = globalThis.__hold[tryKey]; for (const k in o) cfg[k] = Array.isArray(o[k]) ? new V(...o[k]) : o[k]; } // (the test's tries: test/tmp)
    // (the grips round) cfg.grip names the grip (src/view/grips.js): the hand's pose, where the thing sits in it, measured on the thing's outline
    const gn = typeof cfg.grip === 'function' ? cfg.grip(e) : cfg.grip, GR = gn ? GRIPS[gn] : null;
    P.shape = GR ? GR.pose : cfg.shape; gm.carry(P, true);
    P.home = { pos: new V(), quat: new Q(), scale: MINI }; gm.homeMini(e, 0, P.home);
    const axL = (cfg.axis ? cfg.axis(e) : _up).clone().normalize();
    P.align = new Q().setFromUnitVectors(axL, _up);
    P.a0 = axL.clone().applyQuaternion(P.home.quat).normalize();
    P.off = cfg.at ? cfg.at.clone() : cfg.shape === 'pinch' && yh ? yh.tipP.clone() : GRIP.clone(); // (holds round: `at` = the held spot in the hand's own frame, measured on the pose)
    P.hAx = (cfg.axH || LV(1, 0, 0)).clone().normalize();
    P.fr2 = { X: new V(), Y: new V(), Z: new V(), W: new V() }; P.roll = new Q(); P.rollSet = false;
    P.G = new V(); P.a = new V(); P.zh = new V(); P.aD = cfg.aD.clone().normalize(); P.zD = cfg.zD.clone().normalize(); P.hint = new V(0.35, -1, 0.15);
    P.G0 = new V(); P.A = { pos: new V(), quat: new Q() }; P.B = { pos: new V(), quat: new Q() }; P.nh = null;
    const [t0, t1, tb0, tb1] = cfg.tilt, [l1, lb0, lb1] = cfg.lift, [ei, eo0, eo1] = cfg.env, nr = cfg.near;
    if (GR) {
      // the grip frame of this prop in its mesh (propFrame: a stick's mouth end and axis; a thing's own frame), its grip spot and its mouth
      P.F = propFrame(e, GR.thing); P.gp = pointOf(GR.thing, 'grip'); P.mouth = pointOf(GR.thing, 'mouth') || P.gp;
      P.gH = gripPoint(gn, P.gp); P.gq = GR.q; P.fr3 = { X: new V(), Y: new V(), Z: new V(), W: new V() };
      // the grip frame's +y at home (a stick's axis, a phone's screen normal): from the mesh's home turn
      P.a0.set(0, 1, 0).applyQuaternion(P.F.q).applyQuaternion(P.home.quat).normalize();
    }
    P.ideal = (g, t, ax) => {
      const L = ease(0, l1, t) * (1 - ease(lb0, lb1, t)), Tl = ease(t0, t1, t) * (1 - ease(tb0, tb1, t)), N = nr ? ease(nr[0], nr[1], t) * (1 - ease(nr[2], nr[3], t)) : 0;
      P.s = lerp(MINI, GR ? GR.s : cfg.up ?? 0.75, L);
      P.G0.copy(P.home.pos).addScaledVector(P.a0, cfg.hold * MINI);
      if (GR) { _a.set(...P.gp).applyQuaternion(P.F.q).add(P.F.p).multiplyScalar(MINI).applyQuaternion(P.home.quat); P.G0.copy(P.home.pos).add(_a); }   // (the grip spot where it lies)
      P.G.copy(P.G0).lerp(cfg.Gair, L); if (N > 0) P.G.lerp(cfg.Gnear, N);
      if (cfg.bob) P.G.y += cfg.bob * Math.sin(t * 9) * ease(0.5, 0.7, t) * (1 - ease(lb0 - 0.15, lb0 - 0.05, t));
      P.a.copy(P.a0).lerp(P.aD, Tl).normalize();
      // the hand's finger direction: from level ahead to zD; with `face`, rolled about the axis so the prop's side faces him
      P.zh.copy(ax.fw).lerp(P.zD, Tl);
      if (GR) {
        // (the grips round) the hand that holds the thing with its axis along P.a: at its grip spot, or (cfg.lips) its mouth brought to his lips
        P.m1 = P.m1 || {}; P.m2 = P.m2 || {}; P.hintG = P.hintG || new V();
        reachHand(g, gn, P.a, P.zh, P.G, P.gp, P.fr2, P.m1); P.hintG.copy(P.fr2.hint);
        if (cfg.lips && L > 0) {
          _b.copy(lipsFor(GR.thing)); if (cfg.bob) _b.y += cfg.bob * 0.3 * Math.sin(t * 9) * ease(0.5, 0.7, t);
          reachHand(g, gn, P.a, P.zh, _b, P.mouth, P.fr3, P.m2); P.fr2.W.lerp(P.fr3.W, L); P.fr2.X.lerp(P.fr3.X, L); P.fr2.Z.lerp(P.fr3.Z, L).normalize(); P.fr2.Y.lerp(P.fr3.Y, L).normalize(); P.hintG.lerp(P.fr3.hint, L);
        }
        return { W: P.fr2.W, Zd: P.fr2.Z, Yd: P.fr2.Y, env: ease(0, ei, t) * (1 - ease(eo0, eo1, t)), hint: P.hintG };
      }
      if (cfg.face && P.nh && Tl > 0.01) { // roll about the axis: n_h = (nx ny nz) in the hand frame is fixed; find Z so that it lands on `face`
        const X = P.a, e1 = _c.copy(ax.fw).addScaledVector(X, -ax.fw.dot(X)).normalize(), e2 = _d.crossVectors(X, e1);
        const u = _b.copy(cfg.face).addScaledVector(X, -cfg.face.dot(X)).normalize(), gam = Math.atan2(P.nh.y, P.nh.z), psi = gam + Math.atan2(u.dot(e2), u.dot(e1));
        const Zf = _a.copy(e1).multiplyScalar(Math.cos(psi)).addScaledVector(e2, Math.sin(psi));
        P.zh.copy(Zf.lerp(e1, 1 - Tl));
      }
      gripFrame(gm, P.fr2, P.G, P.a, P.zh, P.off);
      if (!P.nh) { // the prop's side normal (at home, world-ish) in the hand frame at the start
        const n = (cfg.nLoc ? cfg.nLoc : _up).clone().applyQuaternion(P.home.quat), I = P.fr2; P.nh = new V(n.dot(I.X), n.dot(I.Y), n.dot(I.Z));
      }
      return { W: P.fr2.W, Zd: P.fr2.Z, Yd: P.fr2.Y, env: ease(0, ei, t) * (1 - ease(eo0, eo1, t)), hint: P.hint };
    };
    P.place = (g, P2, w, o, gp, ax, yh2) => {
      const s2 = P.s, I = P.fr2, A = P.A, B = P.B;
      if (GR) {
        // the thing where the hand holds it: its grip spot on the hand's, scaled about that spot while it grows from its table size
        const put = (X, Y, Z, W, out) => {
          _m.makeBasis(X, Y, Z); _q.setFromRotationMatrix(_m); out.quat.copy(_q).multiply(P.gq);
          _a.copy(P.gH).applyQuaternion(_q).add(W); _b.set(...P.gp).multiplyScalar(s2).applyQuaternion(out.quat); out.pos.copy(_a).sub(_b);
        };
        put(I.X, I.Y, I.Z, I.W, A); put(o.X, o.Y, o.Z, o.W, B);
        A.pos.lerp(B.pos, w); A.quat.slerp(B.quat, w);
        meshPose(P.F, A.pos, A.quat, s2, _c, _q2); gm.setCarried(P, _c, _q2, s2); return;
      }
      if (cfg.free) { // the prop does not ride the hand: it goes its own way (position from the hold, turned to face him), the hand is only near it (a phone: the fist cannot turn to hold it square)
        const f = cfg.free, Tl = ease(f.t0, f.t1, P.t), L = ease(0, cfg.lift[0], P.t) * (1 - ease(cfg.lift[1], cfg.lift[2], P.t));
        A.pos.copy(P.G).addScaledVector(_c.copy(f.off), L);
        if (!P.fq) { P.fq = new Q(); const n = f.face.clone().normalize(), z = f.axis.clone().addScaledVector(n, -f.axis.dot(n)).normalize(), x = new V().crossVectors(n, z); _m.makeBasis(x, n, z); P.fq.setFromRotationMatrix(_m); }
        A.quat.copy(P.home.quat).slerp(P.fq, Tl);
        gm.setCarried(P, A.pos, A.quat, s2); return;
      }
      // the prop's axis runs along `axH` in the hand's frame (the thumb side, X, unless a hold says otherwise); its held spot sits at `at`
      const put = (X, Y, Z, W, out) => {
        _a.copy(W).addScaledVector(X, P.off.x).addScaledVector(Y, P.off.y).addScaledVector(Z, P.off.z);
        const h = P.hAx, ax = _d.set(0, 0, 0).addScaledVector(X, h.x).addScaledVector(Y, h.y).addScaledVector(Z, h.z).normalize();
        out.pos.copy(_a).addScaledVector(ax, -cfg.hold * s2);
        const yp = _b.copy(Y).addScaledVector(ax, -Y.dot(ax)).normalize(), xp = _c.crossVectors(ax, yp);
        _m.makeBasis(xp, ax, yp); out.quat.setFromRotationMatrix(_m); out.quat.multiply(P.align);
      };
      put(I.X, I.Y, I.Z, I.W, A); put(o.X, o.Y, o.Z, o.W, B);
      if (cfg.roll !== undefined && !P.rollSet) { P.roll.setFromAxisAngle(axL, cfg.roll); P.rollSet = true; } // a fixed turn about its own axis (the phone's screen to his face, whatever it lay like)
      if (!P.rollSet) { P.roll.copy(A.quat).invert().multiply(P.home.quat); P.rollSet = true; } // the prop's turn about its own axis at the start is kept all through
      A.quat.multiply(P.roll); B.quat.multiply(P.roll);
      A.pos.lerp(B.pos, w); A.quat.slerp(B.quat, w);
      gm.setCarried(P, A.pos, A.quat, s2);
    };
  };
}
// (the grips round) the hand for a wanted pose of the thing (handForAxis) that his arm can really make: the wrist bends at most MAX_WRIST, so the
// fingers' way is taken from the arm the last try gave (three tries), the thing's axis and its point stay where they are wanted
const _gpT = { S: new V(), E: new V(), W: new V(), F: new V(), X: new V(), Y: new V(), Z: new V() }, _zhT = new V(), _frT = { X: new V(), Y: new V(), Z: new V(), W: new V() };
// the elbows to try (poseFrom's hint: where the elbow goes), the first is the hand's usual one; a drink at the lips may need it out and up
const HINTS = [new V(0.35, -1, 0.15), new V(1, -0.6, 0.1), new V(1, -0.1, 0.4), new V(0.6, -1, -0.5), new V(1, 0.3, -0.2)];
export function reachHand(g, gn, axis, zh, pt, at, fr, mem = null, wrist = undefined) {
  const yh = g.v.youHands; if (!yh) return handForAxis(gn, axis, zh, pt, at, 1, fr);
  let best = -1, bestErr = Infinity;
  for (let h = 0; h < HINTS.length; h++) {
    _zhT.copy(zh);
    for (let i = 0; i < 4; i++) { handForAxis(gn, axis, _zhT, pt, at, 1, _frT); g.poseFrom(_gpT, { W: _frT.W, Zd: _frT.Z, Yd: _frT.Y, hint: HINTS[h], wrist }, yh); if (_gpT.Z.distanceToSquared(_frT.Z) < 1e-6) break; _zhT.copy(_gpT.Z); }
    const err = Math.acos(Math.max(-1, Math.min(1, _gpT.Z.dot(_frT.Z)))) + _gpT.W.distanceTo(_frT.W) * 10 + (mem && mem.h === h ? -0.035 : 0) + h * 0.002;   // (the last frame's elbow kept unless another is clearly better)
    if (err < bestErr) { bestErr = err; best = h; fr.X.copy(_frT.X); fr.Y.copy(_frT.Y); fr.Z.copy(_frT.Z); fr.W.copy(_frT.W); }
    if (h === 0 && err < 0.01) break;   // (the usual elbow does it: done)
  }
  fr.hint = HINTS[best]; if (mem) mem.h = best;
  return fr;
}
// (the grips round) where his lips are drawn, in the small copy's camera space (the eye at the origin, -z ahead): a drink's mouth goes here.
// Not the real lips (8 cm under the eye): a hand that close is giant on his screen and cut by the camera's near plane (measured: at the lips,
// then at 12 cm, the fist filled the middle of the screen). As first-person games do it, his drinking hand and what it holds are drawn further
// out: the mouth just under the bottom edge of his screen, right of the middle, 30 cm out, so the bottle runs up into the picture from the edge,
// its base high, his hand low at the right seen from its thumb side, and the table, the pile and the people stay in view (the coordinator's
// review of the first clips, 21 Dec: "a huge fist ... fills the middle of the screen")
export const LIPS = new V(0.19, -0.215, -0.30);
// a small thing (the rakija glass, 5.6 cm long in his hand) has its mouth drawn a little up into the picture, so the glass shows under his fingers
export const LIPS_SMALL = new V(0.165, -0.15, -0.30);
// (the drinks round: the rakija bottle, taller than a beer, is drawn 15% further out along the same line of sight at his lips, so the chug covers no
// more of his screen than the accepted beer's drink: the coordinator's second review, "fist and bottle cover about 13%")
export const LIPS_CHUG = LIPS.clone().multiplyScalar(1.15);
// (the joint round) the joint's end at his lips: a little below the middle of his view, so he looks down along it at the ember
export const LIPS_JOINT = new V(0.035, -0.165, -0.27);
export const lipsFor = (thing) => (thing === 'joint' ? LIPS_JOINT : thing === 'glass' ? LIPS_SMALL : thing === 'rakija' ? LIPS_CHUG : LIPS);
// the grip a prop or a thing takes (grips.js GRIPS): from its kind, else from its gimmick
export const gripOf = (e) => { const n = e && e.name; const k = n ? kindOf(n) : null; if (k) return k; return n === 'blunt' ? 'cigar' : /^phone/.test(n || '') ? 'phone' : /^shot/.test(n || '') ? 'glass' : 'bottle'; };
const LV = (x, y, z) => new V(x, y, z);

// a smoked thing in his hand: the hold (above) plus the glow and the table's wisp hidden while it is in his fingers
const smokeHolder = (cfg, key) => { const hold = holder(cfg, key); return (gm, P, e) => { hold(gm, P, e); P.glow = gm.glowFor(e); const B = SPOTS.gim && SPOTS.gim.blunt; if (B && e === B) B.hideWisp = true; }; };
const SETUPS = {
  // ------------------------------------------------------------------ swig: the bottle to his mouth, tipped
  swig: holder({ // (the grips round: the glass or the bottle in its measured grip, its mouth brought to his lips; his 21 Dec "when he goes to drink he holds it by the bottom for no reason")
    grip: (e) => gripOf(e), lips: true,
    shape: 'cup', at: LV(0.031, -0.069, 0.075), hold: 0, aD: LV(-0.25, -0.55, 0.8), zD: LV(-0.05, 0.72, 0.48), Gair: LV(0.03, -0.075, -0.3),   // (aD, zD: the carry's DRINK below)
    tilt: [0.18, 0.68, 1.04, 1.4], lift: [0.5, 1.12, 1.5], env: [0.2, 1.34, 1.5], bob: 0.012, up: 0.85,
  }, 'swig'),
  // (the joint round, 22 Dec: the joint is a thing, joint.js; this lift is the cigar's alone)
  // the cigar: the same lift, the pinch wider (a cigar is thicker) and held a little further up
  puff: smokeHolder({
    grip: 'cigar', shape: 'cigar', at: LV(0.034, -0.061, 0.094), hold: -0.055, axis: (e) => LV(...((e && e.axis) || [1, 0, 0])), aD: LV(0.9, 0.35, -0.3), zD: LV(-0.4, 0.9, 0.2), Gair: LV(0.0, -0.055, -0.3), Gnear: LV(-0.005, -0.045, -0.235),
    tilt: [0.1, 0.5, 1.15, 1.45], lift: [0.5, 1.15, 1.5], env: [0.2, 1.3, 1.5], near: [0.5, 0.66, 1.05, 1.2], up: 0.85,
  }, 'puff'),
  // ------------------------------------------------------------------ seed
  seed(gm, P, e) {
    P.shape = 'open'; P.dirM = new V(); P.nudgeOnly = (g, o, P2, ax) => {
      const t = P2.t, dip = Math.exp(-(((t - 0.18) / 0.09) ** 2)), snap = Math.exp(-(((t - 0.62) / 0.06) ** 2)), aim = ease(0.45, 0.6, t) * (1 - ease(0.8, 1.0, t));
      P2.shape = t < 0.14 ? 'open' : t < 0.6 ? GRIPS.seed.pose : 'open'; g.handSeed(o, t >= 0.2 && t < 0.62);   // (the grips round: the seed pinched, and drawn, between his thumb and fingers)
      // the hand lifts off the bowl with the seed, turns toward whoever it is for, then the wrist snaps at them
      const lift = ease(0.28, 0.5, t) * (1 - ease(0.7, 0.95, t)), n = ax.up;
      const k = 0.02 * dip * -1 + 0.05 * lift + 0.02 * snap;
      o.W.addScaledVector(n, k); o.E.addScaledVector(n, k); o.F.addScaledVector(n, k); o.S.addScaledVector(n, k * 0.3);
      const a = P2.target >= 0 ? g.v.actors[P2.target] : null;
      if (a || P2.target === g.v.you) {
        if (a) g.toMini(a.k.hc, P2.dirM); else P2.dirM.set(0, 0, 0.0);
        P2.dirM.sub(o.W).y *= 0.3; const L = P2.dirM.length(); if (L > 1e-5 && a) { P2.dirM.divideScalar(L); o.F.addScaledVector(P2.dirM, 0.045 * aim + 0.03 * snap); o.W.addScaledVector(P2.dirM, 0.012 * aim + 0.02 * snap); o.E.addScaledVector(P2.dirM, 0.006 * aim); }
      }
      if (snap > 0) { const f = _a.copy(o.F).sub(o.W).normalize(); o.W.addScaledVector(f, 0.015 * snap); o.F.addScaledVector(f, 0.02 * snap); }
    };
  },
  // ------------------------------------------------------------------ a seed held between his fingers, the hand leaning toward whoever it is aimed at
  seedhold(gm, P, e) {
    P.shape = GRIPS.seed.pose; P.dirM = new V(); P.lean = 0; P.nudgeOnly = (g, o, P2, ax) => {
      const t = P2.t, up = ease(0.05, 0.3, t), n = ax.up, a = g.aimed >= 0 ? g.v.actors[g.aimed] : null;
      P2.lean += ((a ? 1 : 0) - P2.lean) * 0.2;
      const k = 0.03 * up; o.W.addScaledVector(n, k); o.E.addScaledVector(n, k); o.F.addScaledVector(n, k); o.S.addScaledVector(n, k * 0.3);
      if (a) { g.toMini(a.k.hc, P2.dirM); P2.dirM.sub(o.W).y *= 0.3; const L = P2.dirM.length(); if (L > 1e-5) { P2.dirM.divideScalar(L); o.F.addScaledVector(P2.dirM, 0.05 * P2.lean); o.W.addScaledVector(P2.dirM, 0.014 * P2.lean); } }
      g.handSeed(o, true);
    };
  },
  // ------------------------------------------------------------------ spin
  spin(gm, P, e) {
    P.shape = 'pinch'; P.nudgeOnly = (g, o, P2, ax) => {
      const t = P2.t, kick = Math.exp(-(((t - 0.26) / 0.06) ** 2)), away = ease(0.32, 0.55, t) * (1 - ease(0.95, 1.22, t));
      P2.shape = t < 0.24 ? 'pinch' : 'open';
      const n = ax.up, f = ax.fw, r = ax.rt, k = 0.016 * kick;
      o.W.addScaledVector(n, 0.5 * k).addScaledVector(f, 0.6 * k); o.F.addScaledVector(n, 0.5 * k).addScaledVector(f, 0.6 * k); o.E.addScaledVector(f, 0.3 * k);
      // then the hand gets out of the way (up and to the right, hanging loose) so the chip can be seen, and comes back to the cursor
      const dx = 0.075 * away, dy = 0.07 * away;
      for (const J of [o.W, o.F]) J.addScaledVector(r, dx).addScaledVector(n, dy);
      o.E.addScaledVector(r, dx * 0.6).addScaledVector(n, dy * 0.5);
    };
  },
};

// ------------------------------------------------------------------ (the chips round, 21 Dec) a chip eaten: his hand dips into the bowl under the
// mouse, pinches a chip (0.12..0.3), brings it up to his mouth (0.32..0.62), a bite and a crunch, the hand back by 1.3. P.sad: the bowl is empty: the
// hand dips, stays open, a low tick, comes back (0.9 s). Across the table (P.far) the chip hops out of the bowl into his fingers, as the seed did
export const EAT = { MOUTH: LV(0.02, -0.105, -0.25), Z: LV(-0.55, 0.45, 0.7), Y: LV(0.55, 0.75, -0.35) };   // (the small copy's camera space: just under his view's bottom middle, the fingers toward his mouth)
SETUPS.eat = (gm, P, e) => {
  P.shape = 'open'; const gp = { S: new V(), E: new V(), W: new V(), F: new V(), X: new V(), Y: new V(), Z: new V() }, I = { W: new V(), Zd: EAT.Z.clone().normalize(), Yd: EAT.Y.clone().normalize(), hint: new V(0.6, -1, 0.1) };
  P.nudgeOnly = (g, o, P2, ax) => {
    const t = P2.t, yh = g.v.youHands, dip = Math.exp(-(((t - 0.2) / 0.09) ** 2)), up = P2.sad ? 0 : ease(0.3, 0.58, t) * (1 - ease(0.88, 1.15, t));
    P2.shape = P2.sad ? 'open' : t < 0.12 || t > 0.92 ? 'open' : 'g:chip';
    for (const J of [o.W, o.F, o.E]) J.addScaledVector(ax.up, -0.03 * dip);
    if (P2.sad) { const sh = Math.sin(t * 20) * ease(0.35, 0.45, t) * (1 - ease(0.6, 0.85, t)); for (const J of [o.W, o.F]) J.addScaledVector(ax.rt, 0.008 * sh); }
    if (up > 0 && yh) {
      // the hand that holds the chip at his mouth: its pinch at EAT.MOUTH, the fingers toward his lips (poseFrom twice: the wrist moved so the pinch lands there)
      I.W.copy(EAT.MOUTH).addScaledVector(I.Zd, -0.075); g.poseFrom(gp, I, yh); I.W.add(_a.copy(EAT.MOUTH).sub(gp.F)); g.poseFrom(gp, I, yh);
      blendSign(o, gp, up);
    }
    g.handSeed(o, !P2.sad && t >= 0.22 && t < 0.86);   // (bitten off by then: gone from his fingers)
  };
};
// ------------------------------------------------------------------ a bottle lifted to throw (beer.js): up beside his face on the right, leaning toward whoever
// it is aimed at; cocked back a little while the engine is asked; a snap forward at him when it goes. The hold is swig's (the bottle upright in his fist)
SETUPS.beerhold = (gm, P, e) => {
  holder({ grip: 'bottle', shape: 'cup', at: LV(0.031, -0.069, 0.075), hold: 0, aD: LV(0, 1, 0), zD: LV(-0.95, 0.2, -0.15), Gair: LV(0.14, -0.1, -0.34),
    tilt: [50, 51, 60, 61], lift: [0.28, 1e8, 1e8 + 1], env: [0.16, 1e8, 1e8 + 1], up: 0.5 }, 'beerhold')(gm, P, e);
  const ideal = P.ideal, dir = new V();
  P.ideal = (g, t, ax, fr) => {
    const r = ideal(g, t, ax, fr), L = g.beerLean(P);
    if (L.a) { g.toMini(L.a.k.hc, dir); dir.sub(r.W); dir.y *= 0.3; const n = dir.length(); if (n > 1e-5) { dir.divideScalar(n); r.W.addScaledVector(dir, 0.035 * L.lean + 0.1 * L.snap); } }
    r.W.addScaledVector(ax.up, 0.025 * L.cock).addScaledVector(ax.fw, -0.03 * L.cock).addScaledVector(ax.rt, 0.01 * L.cock);
    return r;
  };
};
// the "not now" (his 5 s still running, the round over, a pause): two dull knocks of his knuckle on the bottle, then a small shake of the hand; nothing moves
SETUPS.beerno = (gm, P, e) => {
  P.shape = 'point'; P.nudgeOnly = (g, o, P2, ax) => {
    const t = P2.t, k = Math.exp(-(((t - 0.12) / 0.045) ** 2)) + Math.exp(-(((t - 0.3) / 0.045) ** 2)), wag = Math.sin((t - 0.38) * 38) * (t > 0.38 ? 1 - sm(0.38, 0.6, t) : 0);
    P2.shape = t < 0.36 ? 'point' : 'open';
    for (const J of [o.W, o.F]) J.addScaledVector(ax.fw, 0.014 * k).addScaledVector(ax.up, -0.008 * k).addScaledVector(ax.rt, 0.012 * wag);
  };
};
// a quick click on a bottle: a flick of the fingernail on the glass (a tink); nothing else
SETUPS.beertap = (gm, P, e) => SETUPS.fidget(gm, P, e);
// ------------------------------------------------------------------ the lighter: his thumb rolls the wheel, a spark, a flame that holds a couple of seconds
SETUPS.light = (gm, P, e) => {
  P.shape = 'pinch'; P.nudgeOnly = (g, o, P2, ax) => {
    const t = P2.t, dip = Math.exp(-(((t - 0.14) / 0.08) ** 2)), roll = Math.exp(-(((t - 0.3) / 0.05) ** 2)), away = ease(0.3, 0.5, t) * (1 - ease(0.95, 1.1, t));
    P2.shape = t < 0.4 ? 'pinch' : 'open';
    const n = ax.up, f = ax.fw, r = ax.rt;
    // the hand drops on it, the thumb rolls (a small quick turn of the wrist), then it lifts off to the side so the flame can be seen
    for (const J of [o.W, o.F]) J.addScaledVector(n, -0.012 * dip + 0.01 * roll).addScaledVector(f, 0.006 * roll).addScaledVector(r, 0.11 * away).addScaledVector(n, 0.05 * away);
    o.F.addScaledVector(r, 0.01 * roll); o.E.addScaledVector(r, 0.07 * away).addScaledVector(n, 0.03 * away);
  };
};
// ------------------------------------------------------------------ the fidget spinner: a quick flick of the finger
SETUPS.fidget = (gm, P, e) => {
  P.shape = 'point'; P.nudgeOnly = (g, o, P2, ax) => {
    const t = P2.t, dip = Math.exp(-(((t - 0.12) / 0.07) ** 2)), flick = Math.exp(-(((t - 0.2) / 0.05) ** 2));
    P2.shape = t < 0.3 ? 'point' : 'open';
    const n = ax.up, r = ax.rt;
    for (const J of [o.W, o.F]) J.addScaledVector(n, -0.01 * dip).addScaledVector(r, 0.016 * flick);
  };
};
const STEPS = {
  swig(gm, P, dt) {
    const t = P.t, F = P.fired;
    if (t > 0.6 && !F.g1) { F.g1 = 1; gm.sfx('gulp', { gain: 1, seat: gm.v.you }); }
    if (t > 0.78 && !F.g2) { F.g2 = 1; gm.sfx('gulp', { gain: 1, seat: gm.v.you }); }
    if (t > 0.95 && !F.g3) { F.g3 = 1; gm.sfx('gulp', { gain: 1, seat: gm.v.you }); }
    if (t > 1.16 && !F.burp) { F.burp = 1; gm.sfx('gl_burp', { gain: 1, seat: gm.v.you }); } // (the shot is down; the drunk-high round: what he drank is the engine's pool)
    if (t > 1.42 && !F.down) { F.down = 1; gm.sfx('glass_down', { gain: 1 }); }
  },
  toke(gm, P, dt) {
    const t = P.t, F = P.fired, k = ease(0.5, 0.64, t) * (1 - ease(1.08, 1.22, t));
    if (P.glow) { P.glow.visible = true; P.glow.material.opacity = 0.35 + 0.65 * k; P.glow.scale.setScalar(0.03 + 0.05 * k); }
    if (t > 0.52 && !F.in) { F.in = 1; gm.sfx('gl_inhale', { gain: 0.9, seat: gm.v.you }); }
    if (t > 1.2 && !F.out) { F.out = 1; gm.puffMine(); } // (the cigar is only smoke; the joint: joint.js)
  },
  seed(gm, P, dt) {
    const t = P.t, F = P.fired, v = gm.v;
    if (t > 0.2 && !F.pick) {
      F.pick = 1; gm.sfx('gl_tick', { gain: 0.6, pitch: 1.2 });
      // the bowl is across the table: a seed hops out of it into his hand (his arm reaches toward it as far as it goes)
      if (P.far && P.e && P.e.home) { const yh = v.youHands, to = new V(); if (yh && yh.handW) to.copy(yh.handW); else to.set(0, TABLE_Y + 0.2, 0); gm.seed(new V(P.e.home.x, TABLE_Y + 0.1, P.e.home.z), to, 0.38, () => {}); }
    }
    if (t > 0.62 && !F.fly) {
      F.fly = 1; gm.sfx('throw', { gain: 0.6 });
      const yh = v.youHands, from = new V(); if (yh && yh.handW) from.copy(yh.handW); else from.set(0, TABLE_Y + 0.2, 0);
      gm.throwSeed(from, P.target, v.you);
    }
  },
  spin(gm, P, dt) {
    const t = P.t, F = P.fired;
    if (t > 0.26 && !F.go) { F.go = 1; gm.sfx('gl_flick', { gain: 0.7 }); gm.startSpin(P.e); }
  },
  wait() {},
};
STEPS.puff = STEPS.toke; delete STEPS.toke;
STEPS.light = (gm, P, dt) => {
  const t = P.t, F = P.fired;
  if (t > 0.32 && !F.go) { F.go = 1; gm.lightUp(P.e, 2.6); }
};
STEPS.fidget = (gm, P, dt) => {
  const t = P.t, F = P.fired;
  if (t > 0.2 && !F.go) { F.go = 1; gm.fidgetKick(P.e); }
};
// the switched-off phone: the same quick tap of the finger, and it wakes for a moment with its battery alert (his 18 Dec 00:02-00:03)
SETUPS.dead = (gm, P, e) => SETUPS.fidget(gm, P, e);
// the radio's buttons: his fingertip is on the button already (it follows the mouse); it pushes in and comes back
SETUPS.radio = SETUPS.rtune = SETUPS.rvol = (gm, P, e) => {
  P.shape = 'point'; P.nudgeOnly = (g, o, P2, ax) => {
    const t = P2.t, push = Math.exp(-(((t - 0.08) / 0.05) ** 2)); P2.shape = 'point';
    for (const J of [o.W, o.F]) J.addScaledVector(ax.fw, 0.012 * push).addScaledVector(ax.up, -0.004 * push);
  };
};
STEPS.beerhold = (gm, P, dt) => gm.beerHoldStep(P, dt);
STEPS.beerno = (gm, P, dt) => { const t = P.t, F = P.fired; if (t > 0.11 && !F.k1) { F.k1 = 1; gm.sfx('gl_clunk', { gain: 0.35, pitch: 1.7 }); } if (t > 0.29 && !F.k2) { F.k2 = 1; gm.sfx('gl_clunk', { gain: 0.3, pitch: 1.6 }); } };
STEPS.beertap = (gm, P, dt) => { if (P.t > 0.18 && !P.fired.go) { P.fired.go = 1; gm.sfx('gl_ring', { gain: 0.3, pitch: 2.2 }); } };
STEPS.dead = (gm, P, dt) => {
  const t = P.t, F = P.fired;
  if (t > 0.2 && !F.go) { F.go = 1; gm.deadPhone(P.e); }
};
const ENDS = {
  swig(gm, P, cancelled) { /* the bottle goes home in finish() */ },
  toke(gm, P, cancelled) { if (P.glow) P.glow.visible = false; const B = SPOTS.gim && SPOTS.gim.blunt; if (B) B.hideWisp = false; if (P.far && P.e.base) gm.slideTo(P.e, P.e.base.x, P.e.base.z, 0.6); },
  wait(gm, P, cancelled) { if (cancelled) gm.slideTo(P.e, P.e.base.x, P.e.base.z, 0.5); else gm.later(0, () => gm.start(P.gg, P.e, { slid: true, silent: true })); },
};
// (the play round) the empty bowl on the table: he picks it up by its rim, tips it to his eyes, shakes it once, and puts it back where it stood
SETUPS.look = (gm, P, e) => {
  holder({ grip: 'bowl', hold: 0, aD: LV(0, 0.5, 0.86), zD: LV(-0.6, 0.6, -0.5), Gair: LV(0.05, -0.1, -0.33), tilt: [0.18, 0.55, 1.15, 1.5], lift: [0.45, 1.15, 1.6], env: [0.16, 1.5, 1.75], bob: 0.006, up: 0.8 }, 'look')(gm, P, e);
};
STEPS.look = (gm, P, dt) => { const t = P.t, F = P.fired; if (t > 0.6 && !F.a) { F.a = 1; gm.crumbs(P.e); } if (t > 1.5 && !F.b) { F.b = 1; gm.sfx('bottle_down', { gain: 0.6 }); } };
STEPS.eat = (gm, P, dt) => {
  const t = P.t, F = P.fired;
  if (t > 0.2 && !F.pick) { F.pick = 1; gm.sfx(P.sad ? 'gl_tick' : 'rummage', { gain: P.sad ? 0.45 : 1, pitch: P.sad ? 0.5 : 1 });
    if (!P.sad && P.far && P.e && P.e.home) { const yh = gm.v.youHands, to = new V(); if (yh && yh.handW) to.copy(yh.handW); else to.set(0, TABLE_Y + 0.2, 0); gm.seed(new V(P.e.home.x, TABLE_Y + 0.1, P.e.home.z), to, 0.3, () => {}); } }
  if (P.sad) return;
  for (const [k, at] of [[1, 0.58], [2, 0.72], [3, 0.88]]) if (t > at && !F['c' + k]) { F['c' + k] = 1; gm.sfx('gl_crunch', { gain: 0.95 - 0.15 * k, pitch: 1 + 0.06 * k, seat: gm.v.you }); }
};
ENDS.puff = ENDS.toke; delete ENDS.toke;
// ------------------------------------------------------------------ a thing in his hand (the things round, 20 Dec; things.js starts it): it rides his
// fist wherever the mouse puts the hand (no lag, no smoothing: his 17 Dec 01:57 "when you move the mouse right hand is always the one getting moved"),
// upright, lifted so its foot clears the cloth, its front to him. P.K is its kind (src/things/kinds.js); P.lift overrides how high it is carried.
export const CARRY_S = 0.8;   // (how big a carried thing is drawn in the small copy: about life size beside his hand)
// (the grips round) the hand turned round the thing from the cursor hand's way: his fingers wrap its front (the side away from him), the back of his
// hand and his thumb on the near side, so he sees his hand round it, not behind it
const CARRY_ROLL = -1.2;   // (radians about its axis, from the cursor hand's fingers' way; measured from his seat: 0 hid the hand behind the bottle)
SETUPS.carry = (gm, P, e) => {
  // (the grips round, 21 Dec) the thing in its measured grip (src/view/grips.js: the bottle and the glass with the fingers round them and the
  // thumb opposite, the radio by its top); the hand that holds it upright at the cursor's hand, its mouth to his lips while he drinks
  const gn = P.grip || gripOf(e), GR = GRIPS[gn]; P.shape = GR.pose; gm.carry(P, true);
  const gpL = pointOf(GR.thing, gripAt(gn)), mouthL = pointOf(GR.thing, 'mouth') || gpL, atH = gripPoint(gn, gpL), round = !!shapeOf(GR.thing).lathe;
  const fr = { X: new V(), Y: new V(), Z: new V(), W: new V() }, fr2 = { X: new V(), Y: new V(), Z: new V(), W: new V() }, gp = { S: new V(), E: new V(), W: new V(), F: new V(), X: new V(), Y: new V(), Z: new V() };
  const G = new V(), A = new V(), zh = new V(), out = { pos: new V(), quat: new Q(), scale: 1 }, out2 = { pos: new V(), quat: new Q(), scale: 1 }, eye = new V(0, 0, 0), hint = new V(), mem1 = {}, mem2 = {};
  P.mini = new V(); P.dk = 0;
  const hang = Math.max(0, gpL[1] * GR.s - 0.08);   // (a thing held high on itself hangs further below the hand: the radio by its top is lifted this much more, so it clears the cloth)
  const SW = P.sway = { x: 0, y: 0, vx: 0, vy: 0, px: null, py: 0, T: 0 }, HV = Math.min(1, (P.K && P.K.mass ? P.K.mass : 0.2) / 0.8);   // (the play round: its weight, below)
  P.nudgeOnly = (g, o, P2, ax) => {
    if (g.v.things && g.v.things.fingerCarry && g.v.things.fingerCarry(g, o, P2, ax)) return;   // (the play round: the keys and a spinner on his fingertip, play.js)
    // the grip spot of the hand the cursor asks for, lifted so the thing's foot clears the cloth
    G.copy(o.W).addScaledVector(o.X, atH.x).addScaledVector(o.Y, atH.y).addScaledVector(o.Z, atH.z).addScaledVector(ax.up, (P2.lift ?? (gpL[1] * 0.7 + 0.02)) * MINI + hang);
    A.copy(ax.up).addScaledVector(ax.fw, 0.1).normalize(); zh.copy(o.Z).applyAxisAngle(A, globalThis.__gripRoll ?? CARRY_ROLL);
    // (his right button held) the arm brings its mouth to his lips and tips it (the hand stays where it holds)
    { const SH0 = SHOW[GR.thing]; if (SH0) { A.copy(SH0.a); zh.copy(SH0.z); } }
    // (the play round: "more satisfying to fuck with") it has weight: his hand is where the mouse is at once, but the thing lags behind its own grip as he moves it and swings past
    // when he stops, his fist turning with it (the grip never slips). A full bottle or the radio slow and deep, a glass quick and small; none of it while he drinks, pours or shows it
    { const dt = Math.min(0.05, Math.max(0, g.T - SW.T)); SW.T = g.T; const x = G.dot(ax.rt), y = G.dot(ax.fw);
      if (SW.px != null && dt > 1e-4) { const n = Math.max(1, Math.ceil(dt / 0.01)), h = dt / n, w = 15 - 6 * HV, z = 0.34, k = 3.6 + 3.2 * HV, dx = Math.max(-0.12, Math.min(0.12, x - SW.px)) * k, dy = Math.max(-0.12, Math.min(0.12, y - SW.py)) * k; SW.x -= dx; SW.y -= dy;
        for (let i = 0; i < n; i++) { SW.vx += (-w * w * SW.x - 2 * z * w * SW.vx) * h; SW.vy += (-w * w * SW.y - 2 * z * w * SW.vy) * h; SW.x += SW.vx * h; SW.y += SW.vy * h; }
        const L = Math.hypot(SW.x, SW.y), m = 0.4; if (L > m) { SW.x *= m / L; SW.y *= m / L; } }
      SW.px = x; SW.py = y; const calm = 1 - Math.max(P2.dk || 0, P2.pk || 0, P2.sk || 0, P2.uk || 0); A.addScaledVector(ax.rt, -SW.x * calm).addScaledVector(ax.fw, -SW.y * calm).normalize(); }
    // (the play round) a chip out of the bowl he holds: the bowl up under his chin, a flick of the wrist (play.js bowlUp); empty, it comes up tipped to his eyes
    { const BU = P2.K && P2.K.use === 'eat' && g.v.things ? g.v.things.bowlUp(g.v.things.mine) : null; if (BU) { _d.copy(BU.sad ? BOWL_LOOK : BOWL_EAT).addScaledVector(ax.up, 0.035 * BU.flick); G.lerp(_d, BU.up); A.addScaledVector(_c.set(0, 0, 1), (BU.sad ? 0.95 + 0.12 * Math.sin(BU.t * 16) : 0.12 + 0.55 * Math.max(0, BU.flick)) * BU.up).normalize(); } }   // (the table-life review: the lighter and the spinner carried turned as shown, so his hand never hides them)
    const dk = ease(0, 1, P2.dk || 0);
    if (P2.tap > 0) G.addScaledVector(ax.up, -0.016 * Math.sin(Math.PI * P2.tap));   // (the joint: a knock, the ash off)
    if (dk > 0) { const D = GR.thing === 'joint' ? TOKE : GR.thing === 'glass' ? DRINK_SMALL : DRINK; A.lerp(D.a, dk).normalize(); zh.lerp(D.z, dk).normalize(); }
    reachHand(g, gn, A, zh, G, gpL, fr, mem1);
    const wrist = MAX_WRIST * 0.95 + (DRINK_WRIST - MAX_WRIST * 0.95) * (GR.name === 'bowl' ? 1 : dk);   // (drinking, his wrist bends back further: a drinker's wrist does)
    if (dk > 0) { reachHand(g, gn, A, zh, lipsFor(GR.thing), mouthL, fr2, mem2, wrist); fr.W.lerp(fr2.W, dk); fr.Z.lerp(fr2.Z, dk).normalize(); fr.Y.lerp(fr2.Y, dk).normalize(); hint.copy(fr.hint).lerp(fr2.hint, dk); } else hint.copy(fr.hint);
    // (the table-life review, 21 Dec) a spinner spun or a lighter lit: his hand comes low at the right of his screen, as for a drink, the thing turned
    // so he sees it (the lighter upright, its top and flame over his thumb; the spinner's face toward him), never over the middle or his cards
    const uk = ease(0, 1, P2.uk || 0), SH = SHOW[GR.thing];
    if (uk > 0 && SH) { reachHand(g, gn, SH.a, SH.z, SHOW.pt, gpL, fr2, mem2, wrist); fr.W.lerp(fr2.W, uk); fr.Z.lerp(fr2.Z, uk).normalize(); fr.Y.lerp(fr2.Y, uk).normalize(); hint.lerp(fr2.hint, uk); }
    // (the phone round) a phone up (his right button: phone-use.js): his hand brings it in front of his face, its screen to his eyes, and holds it
    // there whatever the mouse does (PHONE_UP); his thumb resting beside the screen, off its text, and on the glass at each key (the grip's rest and tap poses, grips.js fitRest, fitTap)
    const pu = GR.tapPose ? ease(0, 1, P2.pu || 0) : 0;
    // (fixes3, his 21 Dec 18:17 "this animation is awful ... phone goes to you like pic 2": up at once, held by its lower part, grips.js phoneUp)
    const gU = pu > 0.5 && GRIPS.phoneUp ? 'phoneUp' : gn;
    if (pu > 0) { reachHand(g, gU, PHONE_UP.a, PHONE_UP.z, PHONE_UP.at, gpL, frP, memP, wrist); fr.W.lerp(frP.W, pu); fr.Z.lerp(frP.Z, pu).normalize(); fr.Y.lerp(frP.Y, pu).normalize(); hint.lerp(frP.hint, pu); }
    g.poseFrom(gp, { W: fr.W, Zd: fr.Z, Yd: fr.Y, hint, wrist }, g.v.youHands);
    // (drinking) the hand his arm really makes may turn the thing a little off the wanted way: the wrist is moved so its mouth is on his lips all the same
    if (dk > 0) for (let i = 0; i < 2; i++) { thingInHand(gn, gp.X, gp.Y, gp.Z, gp.W, 1, out); _d.set(...mouthL).multiplyScalar(out.scale).applyQuaternion(out.quat).add(out.pos); _c.copy(lipsFor(GR.thing)).sub(_d).multiplyScalar(dk); if (_c.lengthSq() < 1e-8) break; fr.W.copy(gp.W).add(_c); g.poseFrom(gp, { W: fr.W, Zd: gp.Z.clone(), Yd: gp.Y.clone(), hint, wrist }, g.v.youHands); }
    blendSign(o, gp, 1, wrist * 1.02);
    // (the drinks round, 21 Dec) the bottle poured (P2.pk, its mouth over P2.pourW), a glass raised toward somebody (P2.rk, out at P2.raiseW), or
    // brought to the clink (P2.meetW): the hand that does it, blended in as the carry's drink is
    const mk = P2.meetW ? P2.meetK || 0 : 0, pk = ease(0, 1, P2.pk || 0), sk = ease(0, 1, P2.sk || 0), rk = ease(0, 1, Math.max(P2.rk || 0, mk > 0 ? 1 : 0));
    if (pk > 0 && P2.pourW) {
      // (his 22 Dec 01:47, on the hold and the pour: "that thumb placement can be better when he holds bottle and that state hand is when he pours also")
      // he pours with the hand he holds it with: the forearm rolls over to his left and the bottle goes with it, the four fingers over its top and
      // down its far side, the thumb across its near side, the label between his thumb and its foot. (Before: the bottle was turned round into a
      // second grip, lying on a fist.) As the drink is drawn further out than his real lips, the whole pour is drawn POUR_FAR further out along the
      // same line of sight (the same place on his screen, smaller): drinks.js takes the stream's start back by as much. Measured:
      // test/grips-check.mjs (fingers, thumb, his screen's share)
      const far = 1 + (POUR_FAR - 1) * pk; P2.pourFar = far;
      gm.toMini(P2.pourW, _pw); _pw.multiplyScalar(far);
      POUR_A.copy(ax.rt).multiplyScalar(POUR_AX[0]).addScaledVector(ax.up, POUR_AX[1]).addScaledVector(ax.fw, POUR_AX[2]).normalize();
      _pY.copy(ax.rt).multiplyScalar(POUR_BACK[0]).addScaledVector(ax.up, POUR_BACK[1]).addScaledVector(ax.fw, POUR_BACK[2]); _pY.addScaledVector(POUR_A, -_pY.dot(POUR_A)).normalize();
      POUR_Z.crossVectors(_pY, POUR_A).normalize();   // (the fingers' way: ahead, over it)
      A.lerp(POUR_A, pk).normalize(); zh.lerp(POUR_Z, pk).normalize();
      const pw = DRINK_WRIST + (POUR_WRIST - DRINK_WRIST) * pk;
      reachHand(g, gn, A, zh, _pw, mouthL, fr3, mem3, pw);
      fr.W.lerp(fr3.W, pk); fr.Z.lerp(fr3.Z, pk).normalize(); fr.Y.lerp(fr3.Y, pk).normalize(); hint.lerp(fr3.hint, pk);
      g.poseFrom(gp, { W: fr.W, Zd: fr.Z, Yd: fr.Y, hint, wrist: pw }, g.v.youHands);
      for (let i = 0; i < 2; i++) { thingInHand(gn, gp.X, gp.Y, gp.Z, gp.W, 1, out); _d.set(...mouthL).multiplyScalar(out.scale).applyQuaternion(out.quat).add(out.pos); _c.copy(_pw).sub(_d).multiplyScalar(pk); if (_c.lengthSq() < 1e-8) break; fr.W.copy(gp.W).add(_c); g.poseFrom(gp, { W: fr.W, Zd: gp.Z.clone(), Yd: gp.Y.clone(), hint, wrist: pw }, g.v.youHands); }
      blendSign(o, gp, 1, pw * 1.02);
    } else if (sk > 0) { // (an empty glass: lifted before his eyes, its mouth turned to him: nothing in it)
      SAD_A.copy(ax.up).multiplyScalar(0.7).addScaledVector(ax.fw, -0.72).normalize();
      reachHand(g, gn, SAD_A, zh, SAD_P, gpL, fr3, mem3);
      fr.W.lerp(fr3.W, sk); fr.Z.lerp(fr3.Z, sk).normalize(); fr.Y.lerp(fr3.Y, sk).normalize(); hint.lerp(fr3.hint, sk);
      g.poseFrom(gp, { W: fr.W, Zd: fr.Z, Yd: fr.Y, hint, wrist: DRINK_WRIST }, g.v.youHands); blendSign(o, gp, 1, DRINK_WRIST * 1.02);
    } else if (rk > 0 && (P2.meetW || P2.raiseW)) {
      // raised toward somebody (P2.raiseW), and brought in to the clink (P2.meetW, mk: drinks.js): upright in the world, its grip spot there
      gm.toMini(P2.raiseW || P2.meetW, _pw); if (mk > 0) _pw.lerp(gm.toMini(P2.meetW, _pw2), mk);
      _wu.set(0, 1, 0).transformDirection(gm.inv); if (mk > 0 && P2.meetAx) _wu.lerp(_pw2.copy(P2.meetAx).transformDirection(gm.inv), mk).normalize();   // (at the clink it leans in toward the other's: drinks.js clinkAt)
      reachHand(g, gn, _wu, zh, _pw, gpL, fr3, mem3);
      fr.W.lerp(fr3.W, rk); fr.Z.lerp(fr3.Z, rk).normalize(); fr.Y.lerp(fr3.Y, rk).normalize(); hint.lerp(fr3.hint, rk);
      g.poseFrom(gp, { W: fr.W, Zd: fr.Z, Yd: fr.Y, hint, wrist }, g.v.youHands);
      // (at the clink the hand his arm really makes is moved so its glass's grip spot is where the clink wants it: the two rims meet, measured)
      if (mk > 0) for (let i = 0; i < 2; i++) { thingInHand(gn, gp.X, gp.Y, gp.Z, gp.W, 1, out); _d.set(...gpL).multiplyScalar(out.scale).applyQuaternion(out.quat).add(out.pos); _c.copy(_pw).sub(_d).multiplyScalar(mk); if (_c.lengthSq() < 1e-8) break; fr.W.copy(gp.W).add(_c); g.poseFrom(gp, { W: fr.W, Zd: gp.Z.clone(), Yd: gp.Y.clone(), hint, wrist }, g.v.youHands); }
      blendSign(o, gp, 1, wrist * 1.02);
    }
    // the thing where the hand really is (a far reach is clamped): the grip on the hand's frame
    thingInHand(gU, o.X, o.Y, o.Z, o.W, 1, out);
    P2.shape = GR.tapPose && pu > 0.5 ? (P2.msg ? GRIPS[gU].pose : P2.tap ? GRIPS[gU].tapPose : GRIPS[gU].restPose) : GR.pose;   // (fixes3: reading the message, his thumb holds its side edge; in the apps it hovers and taps)   // (the phone up: the thumb's tap at a key, else its rest off the text)
    if (round) faceEye(out.pos, out.quat, eye);   // (a round thing turns its label to him, pouring too: the grip is the same all round)
    if (GR.thing === 'joint') { const em = P2.e.group.userData.ember; if (em) (P2.tipMini || (P2.tipMini = new V())).copy(em.position).multiplyScalar(out.scale).applyQuaternion(out.quat).add(out.pos); }   // (the joint round: where its burning end is)
    gm.setCarried(P2, out.pos, out.quat, out.scale); P2.mini.copy(out.pos); P2.up = _a.set(0, 1, 0).applyQuaternion(out.quat).clone();
    (P2.spoutMini || (P2.spoutMini = new V())).set(...mouthL).multiplyScalar(out.scale).applyQuaternion(out.quat).add(out.pos);   // (the drinks round: its mouth, where a stream leaves it)
  };
};
// (the phone round) a phone up in front of his face (the small copy's camera space): its screen's way (its +y, to his eyes and a little up), the
// fingers' way (across to his left, round its far edge), where its grip spot (the middle of its back) is: right of the middle and low, close
// enough that its screen fills about half his screen's height and reads (66 degrees of view: a phone at arm's length is a stamp), the left of the
// table and the pile still in view
// (fixes3, his 21 Dec 18:17: pic 2's fingers "big and blurry" across the view) right and low, a little further out: the hand at its lower edge and right
// side (grips.js phoneUp holds it by its lower part), the middle of his view clear; measured in check.mjs grips (none of the hand over the screen, its
// middle-third share)
export const PHONE_UP = { a: LV(-0.55, 0.22, 0.8).normalize(), z: LV(-0.8, 0.05, -0.55).normalize(), at: LV(0.15, -0.06, -0.21) };
const frP = { X: new V(), Y: new V(), Z: new V(), W: new V() }, memP = {};   // (the phone up's own reach, apart from the drinks' fr3)
const BOWL_EAT = new V(0.05, -0.15, -0.34), BOWL_LOOK = new V(0.05, -0.1, -0.33);   // (the play round: where the bowl in his hand comes to, the small copy's camera space)
const SAD_A = new V(), SAD_P = new V(0.07, -0.11, -0.28);   // (where an empty glass is held to be looked into, in the small copy: low, a little right, close)
// (his pour: the bottle's axis, foot to mouth, and the back of his hand's way, each in his view's right / up / level ahead; how far his wrist may bend; how
// much further out it is drawn)
const POUR_AX = [-0.85, -0.4, 0.35], POUR_BACK = [0, 0.8, 0.5], POUR_WRIST = 1.1, POUR_FAR = 1.4, _pY = new V();
const _pw = new V(), _pw2 = new V(), _wu = new V(), POUR_A = new V(), POUR_Z = new V(), fr3 = { X: new V(), Y: new V(), Z: new V(), W: new V() }, mem3 = {};
// at his lips (the small copy's camera space): the thing's axis (its foot to its mouth: the mouth toward his lips, the foot up and away, a little
// right: with his head tipped back, things.js HOLD.TILT, its base is about 50 degrees over level in the world), and the back of his hand's way
// (out to the right: he sees his hand from its thumb side, round the bottle, never a fist face on); the fingers' way follows from the two
const DRINK = { a: LV(-0.3, -0.85, 0.42).normalize(), y: LV(0.85, 0, 0.5).normalize() };
// (the table-life review) where a thing in use is shown (the small copy's camera space): its grip point low at the right, and per kind its axis (the
// lighter's +z, the spinner's +y) and the fingers' way
// (the joint round) the joint at his lips: the burning end away from him and up, a little to his right, his hand from below on the right; carried, its end up and to the left
const TOKE = { a: LV(-0.02, 0.44, -0.9).normalize(), z: LV(-0.75, 0.62, -0.2).normalize() };
export const SHOW = { joint: { a: LV(-0.15, 0.8, -0.58).normalize(), z: LV(-0.99, -0.08, 0.14).normalize() }, pt: LV(0.19, -0.19, -0.32),
  // (the third pass: its top leaning away from him, so he looks down its length past his thumb on the wheel: 67% of it in sight lit, against
  //  29% upright and leaning to him; of 22 turns tried in check.mjs grips)
  lighter: { a: LV(0.1, 0.9, -0.5).normalize(), z: LV(-0.6, -0.5, -0.6).normalize() },
  // (the spinner held up at his fingertips with its face to him, pinched by its caps, never lying on an open palm; of 15 turns tried in
  //  check.mjs grips, this one shows the most of it past his hand: 74% carried, 83% in use; the turn with his thumb's cap toward him puts his hand
  //  in front of it: 5-17%)
  spinner: { a: LV(0, 0.5, 0.87).normalize(), z: LV(-0.6, 0.5, -0.6).normalize() } };
DRINK.z = new V().crossVectors(DRINK.a, DRINK.y).normalize();
// a glass is small, and the hand that holds it hides it when it points at him: it lies across, tipped, its mouth down and to the left toward his
// lips, the hand at its foot on the right, the fingers on along his forearm, so the glass and its rakija show beyond his thumb
const DRINK_SMALL = { a: LV(-0.75, -0.35, 0.55).normalize(), z: LV(-0.7, 0.3, -0.3).normalize() };
const DRINK_WRIST = 1.1;   // (radians: how far his wrist may bend while he drinks; 36 degrees otherwise, rig.js MAX_WRIST)
// (the glass fix) the right button on a standing glass or bottle with his hand empty: the fingernail's flick that knocks it over (the fidget's flick)
SETUPS.flick = (gm, P, e) => SETUPS.fidget(gm, P, e);
STEPS.flick = (gm, P, dt) => { if (P.t > 0.18 && !P.fired.go) { P.fired.go = 1; gm.sfx('gl_flick', { gain: 0.7 }); } };
ENDS.carry = (gm, P, cancelled) => { if (gm.onCarryEnd) gm.onCarryEnd(P, cancelled); };
SETUPS.glug = SETUPS.swig; STEPS.glug = STEPS.swig;
ENDS.beerhold = (gm, P) => { P.e.busy = false; }; // (back where it stood: finish() takes it out of his hand; a throw that goes sets it busy again as it flies)

// a seed from the player's hand (or an actor's) to a seat's head, or to the table's middle when nobody
Gimmicks.prototype.throwSeed = function (from, target, by) {
  const v = this.v, a = target >= 0 ? v.actors[target] : null, to = new V();
  if (a) to.copy(a.k.hc).y -= 0.03; else if (target === v.you) to.copy(v.camera.position).add(_a.set(0, -0.05, 0)); else to.set(0, TABLE_Y + 0.03, 0);
  this.seed(from, to, 0.45, () => {
    this.sfx('gl_tick', { gain: 0.7, pitch: 0.9 }); this.flash(to);
    if (a && v.reactions) { try { v.reactions.play(a, 'flinch', { target: by, seed: 7 }, 2.0); } catch (e) { /* no act */ } }
    else if (target === v.you && v.kick) v.kick(0.5);
  });
};
// a chip of the prop set starts spinning where it lies
Gimmicks.prototype.startSpin = function (e) {
  const d = e.disc || { a: 0.03, h: 0.0075, col: 0xffd24a }, a = d.a, h = d.h;
  this.spin(e.group, e.home.x, e.home.z, TABLE_Y + 0.002, a, h, h / 2, { pan: 0, home: e.home, entry: e, color: d.col });
};

// ================================================================================================ somebody else's hand (friends and bots)
const hash = (...a) => { let h = 2166136261; for (const x of a) { h = Math.imul(h ^ (Math.round(x * 100) | 0), 16777619); h ^= h >>> 15; } return h >>> 0; };
const dice = (seed) => { let s = seed | 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const CHIP = [{ c: 0x2e6fd8, h: 0.0075, a: 0.034 }, { c: 0xc83a2a, h: 0.0091, a: 0.034 }, { c: 0xe0b030, h: 0.0032, a: 0.026 }]; // (a little fatter than the table's, to read across it)

// timers (seconds from now, on the view's clock: a paused view does not run them)
Gimmicks.prototype.later = function (sec, fn) { (this.timers || (this.timers = [])).push({ t: this.T + sec, fn }); };
Gimmicks.prototype.runTimers = function () { const L = this.timers; if (!L || !L.length) return; for (let i = L.length - 1; i >= 0; i--) if (L[i].t <= this.T) { const f = L[i].fn; L.splice(i, 1); try { f(); } catch (e) { /* a late effect that cannot run */ } } };
// where a seat sounds from: left or right of the screen (-1..1)
Gimmicks.prototype.panOf = function (seat) {
  const v = this.v, a = v.actors[seat]; if (!a || seat === v.you) return 0;
  _a.copy(a.k.hc).project(v.camera); return clamp(_a.x * 0.8, -0.9, 0.9);
};
Gimmicks.prototype.chipMesh = function (kind) {
  const c = CHIP[kind] || CHIP[0], a = c.a || 0.03;
  this._chips = this._chips || [];
  let o = this._chips.find((x) => !x.busy && x.kind === kind);
  if (!o) {
    const geo = new THREE.CylinderGeometry(a, a, c.h, 24); geo.translate(0, c.h / 2, 0);
    const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: c.c, emissive: 0x000000 })); mesh.frustumCulled = false;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(a * 0.86, a * 0.07, 5, 24), new THREE.MeshLambertMaterial({ color: kind === 2 ? 0xfff0a8 : 0xf4f1e8 })); rim.rotation.x = Math.PI / 2; rim.position.y = c.h * 0.9; mesh.add(rim);
    this.scene.add(mesh); o = { mesh, kind, a, h: c.h, busy: false };
    this._chips.push(o);
  }
  o.busy = true; o.mesh.visible = false; return o;
};
// a chip flicked on the table by somebody else: it lies where his hand is (shown 0.15 s in), the flick at 0.5 s of the act stands it up
// on its edge, it rattles and lies down (the act calls this at the flick)
Gimmicks.prototype.startRemoteSpin = function (act, at, kind) {
  const o = act.obj || this.chipMesh(kind), y0 = TABLE_Y + 0.002;
  o.mesh.visible = true; o.mesh.position.set(at.x, y0, at.z);
  const pan = this.panOf(act.a.seat), s = this.spin(o.mesh, at.x, at.z, y0, o.a, o.h, o.h / 2, { own: true, pan, color: [0x4a8cff, 0xff5a4a, 0xffd24a][act.kind | 0] ?? 0xffe9a0 });
  s.owner = o; this.sfx('gl_flick', { gain: 0.6, pan });
  return s;
};
// ---- somebody else's smoke (the smoke round, 19 Dec; his 00:06: "make the cloud smoked out much bigger for opponent to see", "it barely reads as you smoked")
// His mouth, as the puff leaves it: where, and which way (toward where his face is turned, which is the viewer's seat, and a little toward the table's middle, rising)
Gimmicks.prototype.mouthOf = function (a, out, dir) {
  const B = a.B;
  a.at('head', 0, B.headC.y - B.headR3.y * 0.34, B.headC.z + B.headR3.z + 0.02, out);
  a.dv('head', 0, 0.1, 1, dir); _d.set(-out.x, 0, -out.z).normalize(); dir.multiplyScalar(0.6).addScaledVector(_d, 0.4); dir.y += 0.02; dir.normalize(); return out;
};
// the blow: called every frame of the act's exhale with u (0..1 through it) and dt (act seconds); the cloud is a stream of puffs, so it leaves his mouth, rises and spreads.
// The joint: a big dense cloud of white; the cigar: a thin grey lazy plume (and a ring now and then: smokeRing)
const EXH = {
  toke: { rate: 55, speed: 1.0, spread: 1.1, life: 3.4, small: 0.1, big: 0.55, alpha: 0.13, up: 0.07, drag: 1.4, fade: 0.35, tint: [0.86, 0.9, 0.88], haze: 0.25 },
  puff: { rate: 20, speed: 0.65, spread: 0.7, life: 3.6, small: 0.07, big: 0.42, alpha: 0.2, up: 0.06, drag: 1.1, fade: 0.5, tint: [0.7, 0.72, 0.8], haze: 0.2 },
};
Gimmicks.prototype.exhale = function (a, kind, u, dt) {
  if (!this.smokeR || !(dt > 0)) return;
  const X = EXH[kind] || EXH.toke, prof = Math.min(1, u * 5) * (1 - 0.55 * u * u);    // opens fast, thins toward the end
  this._xacc = (this._xacc || 0) + X.rate * prof * dt; const n = Math.floor(this._xacc); if (n < 1) return; this._xacc -= n;
  const p = this.mouthOf(a, _a, _b);
  this.smokeR.emit(p, _b, n, { ...X, stagger: 0.04, jit: 0.04 });
  const m = Math.round(n * X.haze * 2); if (m > 0) this.smokeR.emit(p, _b, m, { ...X, speed: X.speed * 0.7, small: X.small * 2, big: X.big * 1.6, alpha: X.alpha * 0.5, life: X.life * 1.1, stagger: 0.05, jit: 0.05 });
};
// a ring from the cigar: a ring of small puffs that opens as it goes
Gimmicks.prototype.smokeRing = function (a) {
  if (!this.smokeR) return; const p = this.mouthOf(a, _a, _b); this.smokeR.ring(p, _b, 40, { speed: 0.42, grow: 0.13, r0: 0.03, small: 0.05, big: 0.1, life: 2.6, alpha: 0.3, tint: [0.82, 0.84, 0.9] });
};
// the beats of the act that are the table's: the lighter, the breath in, the breath out, the cough, a ring
Gimmicks.prototype.smokeBeat = function (act, name) {
  const a = act.a, pan = this.panOf(a.seat), J = act.kind === 'toke';
  if (name === 'lighter') this.sfx('gl_lighter', { gain: 0.5, pan });
  else if (name === 'inhale') this.sfx('gl_inhale', { gain: 0.8, pan, seat: a.seat });
  else if (name === 'out') this.sfx('gl_exhale', { gain: J ? 1 : 0.8, pan });
  else if (name === 'ring') this.smokeRing(a);
  else if (name === 'cough') {
    this.sfx('gl_cough', { gain: 0.75, pan, seat: a.seat });
    for (const d of [0, 0.2, 0.38]) this.later(d, () => { if (!this.smokeR || a.act !== act) return; const p = this.mouthOf(a, _a, _b); this.smokeR.emit(p, _b, 6, { speed: 0.5, spread: 0.8, life: 2.6, small: 0.05, big: 0.3, alpha: 0.26, up: 0.25, drag: 1.2, fade: 0.5, tint: [0.95, 0.98, 0.95], stagger: 0.04 }); });
  }
};

// the event `prop` from somebody else: play his character doing it, and let the table notice
Gimmicks.prototype.remote = function (ev) {
  if (RADIO_G.has(ev.g)) { this.radioRemote(ev); return; } // (the radio: its state is the table's, so it is set on every screen even when his character is busy)
  const v = this.v, R = v.reactions, soc = R && R.social, a = v.actors[ev.by];
  if (!a || !R || ev.by === v.you) return;
  if (ev.g === 'swig' && ev.id && ownerOf(ev.id) >= 0 && ownerOf(ev.id) !== ev.by) return; // (a glass is drunk by its owner alone)
  const g = ev.g, human = !!a.human, r = dice(hash(ev.t || 0, ev.by, ev.v || 0, g.length)), pan = this.panOf(a.seat), seed = Math.floor(r() * 1e6);
  const busy = a.task; // a hand with a card in it does nothing else
  if (busy) return;
  const grudging = (w) => !!(soc && soc.grudge && soc.grudge(w.seat)); // (fun-check D2: somebody who holds a grudge keeps his eyes on his man: no gimmick of his, and the others' glances at a prop skip him)
  if (grudging(a) && !human) return;   // (the online round, 22 Dec: a friend's own click is always shown: a grudge of his character hid it on everybody else's screen)
  const put = (act, pri) => { const cur = a.act; if (cur && !cur.ended && (cur.pri || 0) > (human ? Math.max(pri, 3.5) : pri) && cur.t < cur.dur - 0.4) return false; a.act = act; act.pri = pri; return true; };
  const others = () => v.actors.filter((w) => w && !grudging(w) && w.seat !== ev.by && w.seat !== (ev.target ?? -1) && (!w.act || w.act.ended || (w.act.pri || 0) < 1));
  const snicker = (n, after, cat, chance) => { const L = others(); for (let i = 0; i < n && L.length; i++) { const w = L.splice(Math.floor(r() * L.length), 1)[0]; this.later(after + 0.15 * i, () => { R.play(w, 'watch', { size: 1, target: ev.by, seed: Math.floor(r() * 1e6) }, 1.2); if (cat) R.say(w, cat, 1, { name: R.nameOf(ev.by) }, r, chance); }); } };
  if (g === 'swig') {
    const h = soc && soc.home && soc.home.get(a); if (!h || !MOVES.swig) return;
    if (!put(PROP_ACTS.swig.make(a, { bottle: h.p.clone().setY(TABLE_Y), grip: 'glass', gesture: human, seed }), 2.5)) return; if (v.things && v.things.sip) this.later(1.3, () => v.things.sip('shot' + ev.by));   // (a swig takes a step out of his glass)   // (the grips round: its foot, where it stands; the hand takes it in the glass's grip)
    for (const [t, n, o] of [[1.0, 'gulp', { gain: 0.8 }], [1.2, 'gulp', { gain: 0.8 }], [1.4, 'gulp', { gain: 0.8 }], [1.75, 'gl_burp', { gain: 0.9 }], [2.1, 'glass_down', { gain: 0.8 }]]) this.later(t, () => this.sfx(n, { ...o, pan, seat: ev.by }));
    snicker(1 + (r() < 0.4 ? 1 : 0), 2.0, 'gim_burp', 0.6);
    this.later(0.9, () => { if (r() < 0.5) R.say(a, 'gim_swig', 1, { name: R.nameOf(ev.by) }, r, 1); });
  } else if (g === 'seed') {
    if (!MOVES.seedFlick || !MOVES.seedPinch) return;
    const BE = this.bowlE, B = BE ? [BE.home.x, BE.home.z] : null, bowl = new V(B ? B[0] : 0, TABLE_Y + 0.04, B ? B[1] : 0), bowlAt = bowl.clone();   // (the chips round: where the bowl of chips stands on this screen now)
    // the bowl is across the table: his hand takes a chip from "wherever the bowl is": a chip hops out of it into his hand (the shared round)
    const far = !B || this.bowlFar(ev.by);
    if (far) { a.at('seat', -0.2, TABLE_Y + 0.03, a.edge + 0.27, bowl); this.later(0.12, () => { if (B) this.seed(bowlAt.clone().setY(TABLE_Y + 0.1), bowl.clone().setY(TABLE_Y + 0.07), 0.4, () => {}); }); }
    let to = ev.target ?? -1; if (ev.v !== 1 && !(to === v.you || (to >= 0 && v.actors[to] && to !== ev.by))) to = this.randomOther(seed % 997);
    if (!put(PROP_ACTS.seed.make(a, { target: to, bowl, gesture: human, seed }), 2.5)) return;
    this.later(0.65, () => this.sfx('gl_tick', { gain: 0.5, pitch: 1.2, pan }));
    this.later(1.05, () => this.sfx('throw', { gain: 0.5, pan }));
    if (to !== v.you) snicker(1, 1.8, 'gim_seed', 0.5);
    this.later(1.5, () => { const w = v.actors[to]; if (w && r() < 0.7) R.say(w, 'gim_seed_hit', 1, { name: R.nameOf(ev.by) }, r, 1); });
  } else if (g === 'spin') {
    // the prop does its trick where it lies (the shared round: it is the table's own prop, the same one everywhere), his arm reaches toward it
    const e = this.entry(ev.id) || (this.gim && (this.gim['cc' + ev.by] || this.gim.chipBlue));
    if (!e || !e.group || e.other) return;
    const at = new V(e.home.x, TABLE_Y + 0.002, e.home.z), kind = (ev.v | 0) % 3;
    const onFlick = () => { if (!e.spinning) this.startSpin(e); this.sfx('gl_flick', { gain: 0.6, pan }); };
    if (!put(new GIM_ACTS.GSpin(a, { chip: at, onFlick, gm: this, kind, gesture: human, seed }), 2.5)) return;
    this.later(2.2, () => { if (r() < 0.5) R.say(a, 'gim_spin', 1, { name: R.nameOf(ev.by) }, r, 1); });
    snicker(1, 1.4, null, 0);
    this.later(0.45, () => { for (const w of v.actors) if (w && !grudging(w) && w.seat !== ev.by && (!w.act || w.act.ended || (w.act.pri || 0) < 1) && r() < 0.8) w.look('point', -1, 1.8, 0.5, at); });
  } else if (g === 'puff') { // (the cigar)
    const e = this.entry(ev.id) || (this.gim && this.gim.blunt), far = e && e.group && this.farFrom(e, ev.by);
    // across the table the prop slides over the cloth to him first, and goes back after (the shared round); near, it is already by him. The prop itself is what he
    // picks up, takes to his lips and puts back (smokeStart / smokeCarry): there is never a second one, and it is not on the cloth while it is in his hand
    const go = () => {
      const cough = g === 'toke' && r() < 0.5, ring = g === 'puff' && r() < 0.5, mine = e && e.group && !e.held && !(this.cur && this.cur.e === e) && !e.spinning;
      const onBeat = (name) => {
        if (name === 'out') snicker(1, 0.5, 'gim_toke', 0.6);
        if (name === 'say') { if (r() < 0.5) R.say(a, 'gim_toke_self', 1, { name: R.nameOf(ev.by) }, r, 1); }
      };
      const act = new GIM_ACTS.GToke(a, { gm: this, kind: g, gesture: human, seed, cough, ring, rest: mine ? this.smokeRest(e, g) : null, onBeat });
      if (!put(act, 2.5)) { if (far) { this.slideTo(e, e.base.x, e.base.z, 0.6, () => { if (e.hideWisp !== undefined) e.hideWisp = false; }); } return; }
      this.smokeStart(act, a, e, g, !!far);
    };
    if (far) {
      const q = a.at('seat', -0.2, TABLE_Y + 0.003, a.edge + 0.25, new V());
      e.hideWisp = true; this.slideTo(e, q.x, q.z, 0.5); this.later(0.55, go);
    } else go();
  } else if (g === 'light' || g === 'fidget' || g === 'dead') { // (the table's own lighter, spinner or dead phone: on every screen the same one goes, and the others look at it)
    const e = this.entry(ev.id) || (this.gim && this.gim[g === 'light' ? 'lighter' : g === 'dead' ? 'phoneC' : 'spinner']); if (!e || !e.group || e.other) return;
    const at = e.group.position.clone();
    if (g === 'light') this.lightUp(e, 2.4); else if (g === 'dead') this.deadPhone(e); else this.fidgetKick(e);
    for (const w of v.actors) if (w && !grudging(w) && w.seat !== ev.by && (!w.act || w.act.ended || (w.act.pri || 0) < 1) && r() < 0.6) w.look('point', -1, 1.5, 0.4, at);
    if (r() < 0.35) this.later(1.0, () => R.say(a, g === 'light' ? 'gim_toke_self' : 'gim_spin', 1, { name: R.nameOf(ev.by) }, r, 1));
  }
};
// somebody's own heap of seeds on the table when the bowl is out of his reach (a flat dark mound, there for good once it is needed)
Gimmicks.prototype.heapAt = function (a, p) {
  this._heaps = this._heaps || new Map();
  if (this._heaps.has(a)) { p.copy(this._heaps.get(a).position); p.y = TABLE_Y + 0.03; return; }
  const geo = new THREE.SphereGeometry(0.036, 12, 7); geo.scale(1, 0.34, 1);
  const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: 0x302a26 })); m.position.set(p.x, TABLE_Y + 0.004, p.z); this.scene.add(m); this._heaps.set(a, m);
};
// ---- the prop in somebody's fingers while his toke or puff plays (the smoke round). It is the table's own prop, picked up where it lies, taken to his lips and put back where
// it lay: while he has it, it is not on the cloth, and when the act is over (or his hand is taken for a card) it is home again in that frame. (The lit end's glow is a sprite on it.)
// the pose it lies in: where the pinch's spot is (a little in from the mouth end), which way the lit end points, and how to put it back exactly
const SMK_HOLD = { toke: 0.062, puff: 0.055 };
const SMK_P = { pos: new V(), quat: new Q(), scale: 1 };   // (metres from its middle toward the mouth end: the same spots the first-person hold uses)
Gimmicks.prototype.smokeRest = function (e, g) {
  const grp = e.group, axL = new V(...(e.axis || [1, 0, 0])).normalize(), hold = SMK_HOLD[g] || 0.06, quat = grp.quaternion.clone(), pos = grp.position.clone();
  // (the grips round) the pinch's spot is the grip's own (src/things/kinds.js HELD: a little in from the mouth end), in the prop's mesh frame by propFrame
  const gn = g === 'puff' ? 'cigar' : 'joint', F = propFrame(e, gn), sc = grp.scale.x || 1, pin = new V(...pointOf(gn, 'grip')).applyQuaternion(F.q).add(F.p).multiplyScalar(sc).applyQuaternion(quat).add(pos);
  return { axL, quat, pos, hold, scale: sc, axis: axL.clone().applyQuaternion(quat), pinch: pin, gn, F };
};
Gimmicks.prototype.smokeStart = function (act, a, e, g, far) {
  const st = { act, a, e, g, far, glow: null };
  if (e && act.rest) {
    e.held = true; e.busy = true; e.hideWisp = true;
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: whiteDot(), color: 0xff7a1a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    gl.renderOrder = 8; gl.visible = false; const em = e.ember || [0, 0, 0]; gl.position.set(em[0], em[1], em[2]); e.group.add(gl); st.glow = gl;
  }
  (this._sm || (this._sm = [])).push(st);
};
// back where it lay: the prop home, the glow out, the wisp back; a far prop slides back to its own place
Gimmicks.prototype.smokeEnd = function (st) {
  const e = st.e, R = st.act.rest; if (!e) return;
  if (e.group && R) {
    e.group.position.copy(R.pos); e.group.quaternion.copy(R.quat); e.group.scale.setScalar(R.scale);
    if (st.glow) { st.glow.removeFromParent(); st.glow.material.dispose(); st.glow = null; }
    e.held = false; e.busy = false;
  }
  const back = () => { e.hideWisp = false; };
  if (st.far && e.base) this.slideTo(e, e.base.x, e.base.z, 0.6, back); else back();
};
// every frame: the prop follows the hand's pinch (the blend in as it is picked up, out as it is put down), and the ember follows the drag
Gimmicks.prototype.smokeCarry = function (st) {
  const act = st.act, a = st.a, e = st.e, R = act.rest, T = act.T, t = act.t, A = a.arms[1]; if (!e || !R || !e.group) return;
  const grp = e.group, hold = A.mode === 'toke' && A.out && t >= T.pick - 0.02 && t < T.put, o = A.out;
  const sm01 = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
  const h = hold ? sm01((t - T.pick) / 0.18) * (1 - sm01((t - (T.put - 0.2)) / 0.2)) : 0, turn = hold ? sm01((t - T.pick) / 0.5) * (1 - sm01((t - (T.put - 0.7)) / 0.5)) : 0;
  if (h <= 0) { grp.position.copy(R.pos); grp.quaternion.copy(R.quat); grp.scale.setScalar(R.scale); }
  else {
    // (the grips round) in his measured pinch (grips.js), from the hand that really is there; it grows to the grip's size against his hand as it comes up
    const hs = a.B.handScale || 1, gn = R.gn || (act.kind === 'puff' ? 'cigar' : 'joint');
    thingInHand(gn, o.X, o.Y, o.Z, o.W, hs, SMK_P);
    meshPose(R.F || propFrame(e, gn), SMK_P.pos, SMK_P.quat, SMK_P.scale, _b, _q2);
    grp.position.lerpVectors(R.pos, _b, h); grp.quaternion.copy(R.quat).slerp(_q2, h); grp.scale.setScalar(R.scale + (SMK_P.scale - R.scale) * h);
    void turn;
  }
  if (st.glow) {
    const d = Math.max(0, Math.min(1, (t - T.d0) / 0.3)) * (1 - Math.max(0, Math.min(1, (t - T.d1) / 0.45))), lit = hold && t > T.lighter - 0.05 ? 1 : 0, f = 0.85 + 0.15 * Math.sin(this.T * 23);
    st.glow.visible = lit > 0; st.glow.material.opacity = (0.5 + 0.5 * d) * f; st.glow.scale.setScalar((0.045 + 0.075 * d) * f);
  }
};
Gimmicks.prototype.stepRemote = function (dt) {
  this.runTimers();
  if (this._sm && this._sm.length) for (let i = this._sm.length - 1; i >= 0; i--) {
    const st = this._sm[i], act = st.act;
    if (act.ended || st.a.act !== act || act.t > act.dur - 0.02) { this._sm.splice(i, 1); this.smokeEnd(st); continue; }
    this.smokeCarry(st);
  }
  // a chip mesh that finished its spin goes back to the pool (spin() hides it; busy off)
  if (this._chips) for (const o of this._chips) if (o.busy && !o.mesh.visible) o.busy = false;
};

// the ember's glow on a blunt (a soft additive sprite at its lit end, child of the prop's group)
Gimmicks.prototype.glowFor = function (e) {
  if (e.glow) return e.glow;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0xff7a1a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false }));
  sp.renderOrder = 8; sp.scale.setScalar(0.03); const em = e.ember || [0, 0, 0]; sp.position.set(em[0], em[1], em[2]); sp.visible = false; e.group.add(sp); e.glow = sp; return sp;
};
// (the play round) his own cigar: a thin grey plume from under the lens, as everybody else sees it (it was the joint's white cloud), and now and then a ring that
// opens as it drifts out over the table
const ringOf = (ev) => { const r = dice(hash(ev.t || 0, ev.by, ev.v || 0, 4)); r(); return r() < 0.5; };
Gimmicks.prototype.puffMine = function () {
  if (!this.smokeR) return; const cam = this.v.camera; cam.updateMatrixWorld(); const d = new V(0, 0, -1).transformDirection(cam.matrixWorld), p = cam.position.clone().addScaledVector(d, 0.32); p.y -= 0.09; d.y *= 0.3; d.y += 0.12; d.normalize();
  for (let k = 0; k < 7; k++) this.later(0.07 * k, () => { if (this.smokeR) this.smokeR.emit(p, d, 2, { ...EXH.puff, big: 0.3, alpha: 0.17, stagger: 0.04, jit: 0.02 }); });
  if (this.myRing) this.later(0.6, () => { if (this.smokeR) this.smokeR.ring(p, d, 40, { speed: 0.42, grow: 0.13, r0: 0.03, small: 0.05, big: 0.1, life: 2.6, alpha: 0.3, tint: [0.82, 0.84, 0.9] }); }); this.sfx('gl_exhale', { gain: 0.7 });
};
// (the play round) the last crumbs out of a bowl tipped up
Gimmicks.prototype.crumbs = function (e) { if (!this.smoke || !this.cur || !this.cur.carried) return; const p = this.fromMini(_a.copy(e.group.position), new V()); this.smoke.emit(p, _b.set(0, -1, 0), 8, { speed: 0.2, spread: 0.6, life: 0.6, small: 0.008, big: 0.01, alpha: 1, up: -5, drag: 0.2, fade: 0.7, tint: [0.95, 0.76, 0.35], stagger: 0.02, jit: 0.05 }); };
// his own exhale: a cloud from just below the lens, drifting out over the table
Gimmicks.prototype.blowMine = function (quiet = false) {
  if (!this.smoke) return; const cam = this.v.camera; cam.updateMatrixWorld();
  _a.set(0, 0, -1).transformDirection(cam.matrixWorld); _a.y = 0; _a.normalize(); _b.copy(cam.position).addScaledVector(_a, 0.3); _b.y -= 0.1;
  _c.copy(_a); _c.y = 0.1;
  this.smoke.emit(_b, _c, 18, { speed: 0.6, spread: 0.4, life: 3.4, big: 0.4, small: 0.06, stagger: 0.5, alpha: 0.24 });
  if (!quiet) this.sfx('gl_exhale', { gain: 0.9 });
};

// the phone's screen: a message (who, text, colour) or the resting one
Gimmicks.prototype.paintScreen = function (sc, m, t) {
  sc.busy = !!m; paintPhone(sc.canvas.getContext('2d'), sc.canvas.width, sc.canvas.height, m ? { who: m[0], text: msgText(m), color: m[2] } : null, t, m ? undefined : (sc.kind || undefined)); sc.tex.needsUpdate = true; sc.flash = false;
};

// ---- the switched-off phone (his, or on every screen when somebody else taps it): it lights with an empty battery and 1%, blinks, and goes dark again
Gimmicks.prototype.deadPhone = function (e) {
  const sc = e && e.screen; if (!sc || !sc.canvas) return;
  const paint = (on) => { paintPhone(sc.canvas.getContext('2d'), sc.canvas.width, sc.canvas.height, null, 0, on ? 'battery' : (sc.kind || 'off')); sc.tex.needsUpdate = true; sc.busy = on; };
  const pan = e.group ? Math.max(-1, Math.min(1, e.group.position.x)) : 0;
  paint(true); this.sfx('gl_tick', { gain: 0.5, pitch: 0.55, pan });
  this.later(0.55, () => paint(false)); this.later(0.75, () => { paint(true); this.sfx('gl_tick', { gain: 0.4, pitch: 0.5, pan }); }); this.later(1.6, () => paint(false));
};

// ---- the lighter (his, or on every screen when somebody else clicks it): a spark, a flame with a flicker that holds a moment, a warm glow on the cloth round it
Gimmicks.prototype.lightUp = function (e, secs) {
  if (!e || !e.group) return;
  this.sfx('gl_lighter', { gain: 0.8 });
  let L = this.lit;
  if (!L || L.e !== e) {
    this.snuff(true);
    const fl = makeFlame(), grp = e.group, wr = new THREE.Group(); wr.position.set(0, 0.0215, 0.043); wr.scale.setScalar(1.9); wr.add(fl); grp.add(wr); this.flames.push(fl); // (drawn 1.9x: from his seat a real flame is a dot)
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0xffa850, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 })); glow.position.set(0, 0.03, 0.043); glow.scale.setScalar(0.16); glow.renderOrder = 7; grp.add(glow);
    const pg = new THREE.CircleGeometry(0.15, 28); pg.rotateX(-Math.PI / 2); const pool = new THREE.Mesh(pg, new THREE.MeshBasicMaterial({ map: glowTex(), color: 0xff9a40, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    pool.position.set(e.home.x, TABLE_Y + 0.0015, e.home.z); this.scene.add(pool);
    L = this.lit = { e, fl, glow, pool, t0: this.v.T, until: this.v.T + secs, ph: Math.random() * 6 };
  } else { L.until = Math.max(L.until, this.v.T + secs); }
  L.t0 = Math.min(L.t0, this.v.T);
  const p = _a.set(0, 0.0215, 0.043); e.group.localToWorld(p); this.flash(p);
};
Gimmicks.prototype.snuff = function (silent) {
  const L = this.lit; if (!L) return; this.lit = null;
  const i = this.flames.indexOf(L.fl); if (i >= 0) this.flames.splice(i, 1);
  if (L.fl.parent) L.fl.parent.removeFromParent(); L.glow.removeFromParent(); L.glow.material.dispose(); L.pool.removeFromParent(); L.pool.geometry.dispose(); L.pool.material.dispose();
  if (!silent) this.sfx('gl_lighter_off', { gain: 0.6 });
};
Gimmicks.prototype.stepLit = function (dt) {
  const L = this.lit; if (!L) return;
  const age = this.v.T - L.t0, left = L.until - this.v.T;
  if (left <= 0) { this.snuff(false); return; }
  const k = sm(0, 0.14, age) * (0.6 + 0.4 * sm(0, 0.5, age)) * sm(0, 0.3, left);
  L.fl.want = k;
  const fl = 0.85 + 0.15 * Math.sin(this.v.T * 31 + L.ph) + 0.08 * Math.sin(this.v.T * 17 + 2);
  L.glow.material.opacity = 0.55 * k * fl; L.glow.scale.setScalar(0.15 + 0.03 * fl);
  L.pool.material.opacity = 0.34 * k * fl; L.pool.scale.setScalar(0.9 + 0.1 * fl);
};
// ---- the fidget spinner: a click adds speed (up to a fast blur), it whirrs with its pitch following the speed, wobbles, winds down slowly and stops
Gimmicks.prototype.fidgetKick = function (e) {
  e = e || (this.gim && this.gim.spinner); if (!e || !e.group) return;
  const F = this.fid || (this.fid = { w: 0, phi: 0, acc: 0, e });
  F.e = e; F.w = Math.min(96, F.w + (F.w < 6 ? 46 : 30)); e.spinning = true; this.sfx('gl_flick', { gain: 0.5, pitch: 1.3 });
};
Gimmicks.prototype.stepFidget = function (dt) {
  const F = this.fid; if (!F) return;
  const e = F.e, g = e && e.group; if (!g || F.w <= 0) return;
  F.w = Math.max(0, F.w * Math.exp(-dt / 4.5) - 0.9 * dt); F.phi += F.w * dt;
  const k = F.w / 96;
  g.rotation.set(0.035 * k * Math.sin(F.phi * 0.37 + 1) * (F.w > 4 ? 1 : 0), e.home.yaw + F.phi, 0.035 * k * Math.sin(F.phi * 0.29) * (F.w > 4 ? 1 : 0));
  g.position.y = e.home.y + 0.0012 * k;
  F.acc += dt; if (F.acc >= 0.1 && F.w > 1.5) { F.acc = 0; this.sfx('gl_whirr', { gain: Math.min(1, F.w / 24) * 0.8, pitch: 0.6 + F.w / 50 }); }
  if (F.w <= 0.6) { F.w = 0; e.spinning = false; g.rotation.set(0, e.home.yaw + F.phi, 0); g.position.y = e.home.y; this.sfx('gl_clack', { gain: 0.3, pitch: 1.4 }); }
};

// a quick pale flash where a seed lands (a soft additive sprite, 0.18 s)
Gimmicks.prototype.flash = function (p) {
  const f = this._flash || (this._flash = (() => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0xfff2c0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); sp.renderOrder = 7; sp.visible = false; this.scene.add(sp); return sp; })());
  f.position.copy(p); f.visible = true; f.t = 0;
};

// ================================================================================================ the radio
// (his 18 Dec 00:04 "a radion on the table and it tunes into a real serbian radio when you click it"; 00:28 "radio has 5 buttons opus codes
// it. volume down/up next/last station on/off", "so volume and next last is 4 buttons on/off is one button"; 00:37 "people should be able to
// see all things others do in general").
// One radio for the table: the engine keeps { on, st, vol } (engine.js RADIO). His press sets it on his screen at once and sends the new value
// ('radio' 0/1, 'rtune' the station, 'rvol' 1..6); a friend's press comes as the event `prop` with the whole state, and plays on every other
// screen with his arm reaching to the radio and the button going in. Each screen streams the station itself (src/radio.js: not in step to the
// second). A screen that missed something (a press the engine refused, a friend who came in later) is put right from the snapshot.
const _ray = new THREE.Ray(), _inv = new THREE.Matrix4();
Gimmicks.prototype.getRadio = function () {
  if (!this._radio) {
    const R = this._radio = new Radio({ audio: this.v.audio || null });
    R.onChange((status) => {
      const rd = this.radioView(); rd.key = null;
      if (status === 'none' && rd.sounded) this.sfx('gl_static', { gain: 0.4 * (0.35 + 0.65 * R.k), pitch: 0.8, pan: rd.pan });   // (it did not come in: a last hiss, then the sign)
    });
  }
  return this._radio;
};
// (the play round) it took a knock: its needle jumps and its sound drops out for a moment
Gimmicks.prototype.radioJolt = function (k) { const rd = this.radioView(); rd.poke = this.T; rd.jolt = this.T; rd.joltK = k; const R = this._radio, au = this.v.audio; if (R && R.on && au && au.radioVolume) { au.radioVolume(0.05 * R.k); this.later(0.12 + 0.3 * k, () => { try { au.radioVolume(R.k); } catch { /* gone */ } }); }
  if (this._radio && this._radio.on) this.sfx('gl_static', { gain: 0.5 * k, pan: rd.pan }); };
Gimmicks.prototype.radioView = function () { return this.rd || (this.rd = { needle: 0, t: 0, key: null, pan: 0, volUntil: -9, poke: -9, busyUntil: -9, sounded: false, dip: {} }); };
// the button entry for an id ('radioPow' ...), or for what a press does
Gimmicks.prototype.radioBtn = function (id) { return (this.rbtns || []).find((b) => b.name === id) || null; };
Gimmicks.prototype.radioBtnFor = function (g, up) { const act = g === 'radio' ? 'pow' : g === 'rvol' ? (up ? 'vup' : 'vdn') : (up ? 'next' : 'prev'); return (this.rbtns || []).find((b) => b.btn.act === act) || null; };
// which of the radio's buttons a ray meets on its front (the radio turns to face every viewer, so its front is a plane toward the camera)
Gimmicks.prototype.radioButtonOn = function (ray) {
  const R = this.gim && this.gim.radio; if (!R || !R.group || !R.front || !this.rbtns || !this.rbtns.length) return null;
  R.group.updateMatrixWorld(); _inv.copy(R.group.matrixWorld).invert(); _ray.copy(ray).applyMatrix4(_inv);
  const d = _ray.direction, o = _ray.origin; if (d.z > -1e-4) return null;
  const t = (R.front - o.z) / d.z; if (!(t > 0)) return null;
  const id = buttonAt(o.x + d.x * t, o.y + d.y * t); return id ? this.radioBtn(id) : null;
};
// what his press of a button would set: { g, v, state } (null: it is off, and only power does anything then; same: nothing changes)
Gimmicks.prototype.radioPlan = function (act) {
  const R = this.getRadio(), s = R.state;
  if (act === 'pow') return { g: 'radio', v: s.on ? 0 : 1, state: { ...s, on: s.on ? 0 : 1 } };
  if (!s.on) return null;
  if (act === 'vdn' || act === 'vup') { const vol = Math.max(1, Math.min(VOLS, s.vol + (act === 'vup' ? 1 : -1))); return { g: 'rvol', v: vol, state: { ...s, vol }, same: vol === s.vol }; }
  const st = R.step(act === 'next' ? 1 : -1); return { g: 'rtune', v: st, state: { ...s, st } };
};
// his own press: his finger pushes the button, it goes in with a click, the radio does it at once, and the press is sent
Gimmicks.prototype.radioPress = function (g, e, o = {}) {
  const v = this.v; let b = e && e.btn ? e : null;
  if (!b) b = this.radioBtnFor(g, o.up !== false); if (!b) return false;
  const plan = this.radioPlan(b.btn.act), rd = this.radioView();
  const P = this.cur = { g, e: b, t: 0, dur: DUR[g], target: -1, v: plan ? plan.v : 0, far: false, fired: {}, nudge: new V() };
  this.live = true; this.hoverName = b.name; this.setup(P);   // (the button stays lit under his finger: + + + without moving the mouse)
  this.log.push({ T: v.T, g, prop: b.name, target: -1, far: false, dead: !plan });
  this.radioDip(b, !plan);
  if (!plan) { rd.poke = this.T; rd.key = null; return true; }   // (off: a dead click, and the display shows it is off)
  rd.busyUntil = this.T + 1.5;
  this.radioSet(plan.state, { vol: plan.g === 'rvol' });
  if (!plan.same && !o.silent) v.onIntent({ type: 'prop', g: plan.g, id: b.name, target: -1, v: plan.v });
  return true;
};
// the button goes in (and a click), on any screen
Gimmicks.prototype.radioDip = function (b, dead) {
  if (!b) return; const rd = this.radioView(); rd.dip[b.name] = this.T;
  this.sfx('gl_tick', dead ? { gain: 0.3, pitch: 0.62, pan: this.radioPan() } : { gain: 0.5, pitch: 1.45, pan: this.radioPan() });
};
Gimmicks.prototype.radioPan = function () {
  const R = this.gim && this.gim.radio; if (!R || !R.group || !this.v.camera) return 0;
  _a.copy(R.group.position).project(this.v.camera); return clamp(_a.x * 0.8, -0.9, 0.9);
};
// set the radio to the table's state, with the hiss between stations and the volume bar on the display
Gimmicks.prototype.radioSet = function (state, o = {}) {
  const R = this.getRadio(), rd = this.radioView(), ch = R.set(state);
  rd.pan = this.radioPan(); rd.sounded = true; rd.key = null;
  if (ch.power === 'on' || ch.tuned) this.sfx('gl_static', { gain: 0.85 * (0.35 + 0.65 * R.k), pan: rd.pan });
  if (ch.power) rd.volUntil = -9; else if (ch.vol || o.vol) rd.volUntil = this.T + 1.4;
  return ch;
};
// (the glass fix) the radio in his hand: a right click turns it on or off (the power button goes in, as a press of it)
Gimmicks.prototype.radioToggleHeld = function () {
  const b = this.radioBtnFor('radio'); if (!b) return false;
  const plan = this.radioPlan('pow'), rd = this.radioView(); this.radioDip(b, !plan); if (!plan) return true;
  rd.busyUntil = this.T + 1.5; this.radioSet(plan.state);
  this.v.onIntent({ type: 'prop', g: plan.g, id: b.name, target: -1, v: plan.v }); this.log.push({ T: this.v.T, g: 'radio', prop: b.name, held: true });
  return true;
};
// a friend's press: his character reaches to the radio, the button goes in, the radio does it, and the others glance at it
Gimmicks.prototype.radioRemote = function (ev) {
  const v = this.v, rd = this.radioView(), R = this.getRadio();
  const st = ev.radio && typeof ev.radio === 'object' ? { on: ev.radio.on, st: ev.radio.st, vol: ev.radio.vol }
    : { ...R.state, ...(ev.g === 'radio' ? { on: ev.v ? 1 : 0 } : ev.g === 'rtune' ? { st: ev.v | 0 } : { vol: ev.v | 0 }) };
  const b = this.radioBtn(ev.id) || this.radioBtnFor(ev.g, ev.g === 'radio' || (ev.g === 'rvol' ? ev.v >= R.vol : ev.v === R.step(1)));
  const a = v.actors[ev.by], Rx = v.reactions, soc = Rx && Rx.social, grudge = (w) => !!(soc && soc.grudge && soc.grudge(w.seat));
  rd.busyUntil = this.T + 1.6;
  const go = () => { this.radioDip(b, false); this.radioSet(st, { vol: ev.g === 'rvol' }); };
  if (!a || !b || !b.btn.mesh) { go(); return; }
  // every press of his shows (his 00:37): the reach, then the button and the sound at the moment his finger is there (0.45 s, always, so presses keep their order)
  const at = b.btn.mesh.getWorldPosition(new V());
  if (!a.task) {   // (always, unless his hand holds a card: a grudge or another act of his does not hide a press, his 00:37 "see all things others do")
    const act = new GIM_ACTS.GSpin(a, { chip: at, onFlick: () => {}, gm: this, kind: 0, gesture: !!a.human, seed: (ev.t * 1000) | 0, dur: 1.3 }); a.act = act; act.pri = 2.5;
  }
  this.later(0.45, go);
  const r = dice(hash(ev.t || 0, ev.by, ev.v || 0, 7));
  this.later(0.5, () => { for (const w of v.actors) if (w && !grudge(w) && w.seat !== ev.by && (!w.act || w.act.ended || (w.act.pri || 0) < 1) && r() < 0.45) w.look('point', -1, 1.2, 0.4, at); });
};
// every frame: the buttons (lit under the mouse, in when pressed), the display, and the table's state from the snapshot
Gimmicks.prototype.stepRadio = function (dt) {
  const rd = this.radioView(), R = this._radio, E = this.gim && this.gim.radio; rd.t += dt;
  if (R) R.sync();
  // a screen that missed a press is put right (not while a press of his, or a friend's, is still on its way)
  const sr = this.v.snap && this.v.snap.radio;
  if (sr && this.T > rd.busyUntil) {
    const cur = R ? R.state : { on: 0, st: 0, vol: 3 };
    if ((sr.on ? 1 : 0) !== cur.on || (sr.on && sr.st !== cur.st) || sr.vol !== cur.vol) { this.radioSet(sr); rd.busyUntil = this.T + 0.5; }
  }
  if (!E) return;
  for (const b of E.buttons || []) {
    if (!b.mesh) continue;
    const want = this.hoverName === b.id && (!this.cur || RADIO_G.has(this.cur.g)) ? 1 : 0; b.k = (b.k || 0) + (want - (b.k || 0)) * Math.min(1, dt * 16);
    const t0 = rd.dip[b.id], d = t0 === undefined ? 9 : this.T - t0, dip = d < 0.05 ? d / 0.05 : Math.max(0, 1 - (d - 0.1) / 0.12);
    b.mesh.position.z = b.z0 - BUTTON_DIP * dip + 0.0012 * b.k * (1 - dip);
    if (b.mat) { const w = 0.3 * b.k; b.mat.emissive.setRGB(w, w * 0.62, w * 0.2); }
  }
  const sc = E.screen; if (!sc || !sc.canvas) return;
  const status = R ? R.status : 'off', mode = status === 'playing' ? 'on' : status;
  const n = R ? Math.max(1, R.count) : 12, goal0 = R && R.on ? (R.st % n + 0.5) / n : rd.needle;
  const jj = rd.jolt == null ? 0 : Math.max(0, 1 - (this.T - rd.jolt) / 0.7), wob = (mode === 'tune' ? 0.02 * Math.sin(rd.t * 41) : 0) + 0.3 * jj * (rd.joltK || 0) * Math.sin(rd.t * 47), goal = Math.max(0, Math.min(1, goal0 + wob)); rd.needle += (goal - rd.needle) * Math.min(1, dt * 9);
  const volShow = Math.max(0, Math.min(1, (rd.volUntil - this.T) / 0.25)), poke = Math.max(0, 1 - (this.T - rd.poke) / 0.6), vol = R ? R.vol : 3;
  const key = getLang() + mode + '|' + (R ? R.name : '') + '|' + Math.round(rd.needle * 300) + '|' + vol + '|' + Math.round(volShow * 8) + '|' + Math.round(poke * 8) + '|' + (mode === 'none' ? Math.floor(rd.t * 3) : 0);
  if (key === rd.key) return; rd.key = key;
  paintRadio(sc.canvas.getContext('2d'), sc.canvas.width, sc.canvas.height, { mode, name: R ? R.name : '', needle: rd.needle, t: rd.t, vol, volShow, poke }); sc.tex.needsUpdate = true;
};

// the beers (beer.js): his own throw, everyone else's, the flight, the splash, the beer on the one hit's screen
Object.assign(Gimmicks.prototype, beerMethods);
Gimmicks.prototype.PROP_ACTS = PROP_ACTS;

Gimmicks.prototype.GIM_ACTS = GIM_ACTS; Gimmicks.prototype.MESSAGES = MESSAGES;   // (the phone round: the phones are things now, src/view/phone-use.js; the old timed grab, phones.js, went)
