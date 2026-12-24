// ROLLING ONE (the joint round, 22 Dec; his 20 Dec 14:30 and 14:41: src/things/roll.js has his words and every number of the feel). The tray in use, on every screen:
//   - the tray (table-set.js SPOTS.tray) slides in front of whoever sits at it, beside his cards, and back when he leaves. Only the picture: its body in the physics
//     stays at home, and nothing under it is moved;
//   - his own hands: a press on the tray takes it (intent roll 'sit'). Then his left hand holds the work, and while his left button is down his right hand does the
//     step's one movement: circles on the grinder, the paper and the filter carried over, the grinder tipped over the paper, both thumbs up and down, up to
//     the tongue and across, small circles at the end. The sums are roll.js's (things/), so the checks run them; this file moves the hands and the paper;
//   - what each step wants is shown, not told: a dot runs the movement over the work while his hand is off it;
//   - somebody else's: both his arms (joint-acts.js RollHold) and the same things in them, as far as the table says he is.
// The hands are asked for by the grip and the place (both-hands.js), so each is on what it holds.
import * as THREE from 'three';
import { FEEL, STEPS, BINS, freshWork, circle, grind, pour, rollBy, lickBy, twistBy, trayAt, TRAY, JOINT_LIE, isJoint, amountOf, unevenOf } from '../things/roll.js';
import { CLOTH_Y, homePose, sideFor } from '../things/table.js';
import { SPOTS } from './table-set.js';
import { jointLook, jointSet } from './thing-looks.js';
import { tableMat } from './table-kit.js';
import { SHEET, SHEET_SIZE } from './table-art.js';
import { FLAKES, HAIR } from './weed.js';
import { glowTex, lambert, rng } from './gfx.js';
import { solveGrip, solveFree, giveLeft } from './both-hands.js';
import { blendSign } from './youhands.js';
import { PROP_ACTS } from './acts.js';
import { POSES } from './youarm.js';
import { layoutFor, placeItem } from './shared-layout.js';

const V = THREE.Vector3, Q = THREE.Quaternion, PI = Math.PI;
const cl = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), ease = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); }, LV = (x, y, z) => new V(x, y, z);
const _a = new V(), _b = new V(), _c = new V(), _d = new V(), _e = new V(), _q = new Q(), _q2 = new Q(), _m = new THREE.Matrix4(), UP = LV(0, 1, 0), ONE = LV(1, 1, 1);
// where his work is (the small copy's camera space, metres; life size beside his hand): at work, and resting lower while his right hand is off it
export const AT = { WORK: LV(0.03, -0.17, -0.44), IDLE: LV(0, -0.2, -0.44), GRIND: LV(0.04, -0.222, -0.46), FILL: LV(0.05, -0.218, -0.44), LICK: LV(0.02, -0.135, -0.25), TWIST: LV(-0.02, -0.17, -0.44), SLIDE: 0.55, G: 1.0 };
export const PAPER = { L: 0.15, W: 0.043 };   // (as long as the joint's paper; how wide the sheet is)
// how the closed grinder stands in his hands: its axis (camera space, foot to lid: up in the world, leaning a little to him), the ways his left fingers come round its body
// and his right ones over its lid, how far the two wring
export const GR = { up: LV(0.3, 0.85, 0.4).normalize(), l: LV(0.72, 0.1, -0.68), r: LV(-0.8, -0.2, -0.55), sw: 0.42, pour: LV(-0.7, -0.5, 0.5).normalize() };
export const FILLZ = LV(0, 0.3, -1);   // (the fingers' way while he pours: his hand over it from the right, the open side to him, so he sees the weed in it run out)
const _tl = LV(0, 1, 0), NX = 22, NA = 12, WX = 18, NR = 7, CR = 130, _w = {};   // (the paper's own cells; the bed of weed in it, how many crumbs lie on that)

// ------------------------------------------------------------------------------------------------ the paper with what lies in it: a gutter that closes into a roll
// its own frame: along x, the mouth end at +L/2, the end that is twisted at -L/2, open upward (+y)
export class Paper {
  constructor() {
    this.group = new THREE.Group(); const n = (NX + 1) * (NA + 1), idx = [];
    for (let i = 0; i < NX; i++) for (let j = 0; j < NA; j++) { const p = i * (NA + 1) + j; idx.push(p, p + 1, p + NA + 1, p + 1, p + NA + 2, p + NA + 1); }
    const g = this.geo = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setIndex(idx);
    this.sheet = new THREE.Mesh(g, lambert({ color: 0xfbf7ea, vertexColors: false, side: THREE.DoubleSide, kind: 'paper' })); this.sheet.frustumCulled = false; this.group.add(this.sheet);
    // what lies in it (weed.js): a dark bed with the picture of ground weed on it, and crumbs with corners lying on that (CR of them, 4 triangles each: a place along the
    // paper, a place across the bed, a size, and how much there must be there for it to lie there)
    const m = (WX + 1) * NR, tot = m + CR * 12, ix = [], [px, py, pw, ph] = SHEET.ground, uv = new Float32Array(tot * 2), col = new Float32Array(tot * 3).fill(1), WH = SHEET.white, rnd = rng(17), c = new THREE.Color(), tet = new THREE.TetrahedronGeometry(1, 0).attributes.position, v = new V(), e = new THREE.Euler();
    for (let i = 0; i <= WX; i++) for (let j = 0; j < NR; j++) { const o = (i * NR + j) * 2; uv[o] = (px + 2 + (pw - 4) * i / WX) / SHEET_SIZE; uv[o + 1] = 1 - (py + 2 + (ph - 4) * j / (NR - 1)) / SHEET_SIZE; }
    for (let i = 0; i < WX; i++) for (let j = 0; j < NR - 1; j++) { const a = i * NR + j; ix.push(a, a + NR, a + 1, a + 1, a + NR, a + NR + 1); }
    this.cr = []; for (let k = 0; k < CR; k++) {
      const hair = k % 10 === 3, S = 0.0016 + 0.0012 * rnd(); e.set(rnd() * 6, rnd() * 6, rnd() * 6); _q.setFromEuler(e); const q = new Float32Array(36); c.set(hair ? HAIR : FLAKES[Math.floor(rnd() * FLAKES.length)]);
      for (let i = 0; i < 12; i++) { v.fromBufferAttribute(tet, i); if (hair) v.set(v.x * 1.9, v.y * 0.35, v.z * 0.35); else v.multiply(_a.set(1.25, 0.8, 1)); v.multiplyScalar(S).applyQuaternion(_q); q.set([v.x, v.y, v.z], i * 3); const o = m + k * 12 + i; c.toArray(col, o * 3); uv[o * 2] = (WH[0] + 20) / SHEET_SIZE; uv[o * 2 + 1] = 1 - (WH[1] + 20) / SHEET_SIZE; ix.push(o); }
      this.cr.push({ u: 0.18 + 0.8 * ((k * 0.61803) % 1), t: (((k * 0.7549) % 1) - 0.5) * 2, q, need: rnd() ** 1.4 * 0.95 }); }
    const w = this.wgeo = new THREE.BufferGeometry(); w.setAttribute('position', new THREE.BufferAttribute(new Float32Array(tot * 3), 3)); w.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(tot * 3), 3)); w.setAttribute('color', new THREE.BufferAttribute(col, 3)); w.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); w.setIndex(ix);
    this.weed = new THREE.Mesh(w, tableMat({ base: 'leaf' })); this.weed.frustumCulled = false; this.group.add(this.weed); this.key = '';
  }
  // c 0 (open) .. 1 (rolled), f what lies in it, crease, tw how far its end is twisted, flat 0..1 a loose sheet
  set(c, f, crease = 0, tw = 0, flat = 0) {
    const key = [c.toFixed(3), f.map((x) => x.toFixed(2)).join(), crease.toFixed(2), tw.toFixed(2), flat.toFixed(2)].join('|'); if (key === this.key) return; this.key = key;
    const P = this.geo.attributes.position.array, W = this.wgeo.attributes.position.array, fat = Math.sqrt(cl(amountOf(f), 0.15, 1.4)), un = cl(unevenOf(f));
    for (let i = 0; i <= NX; i++) {
      const u = i / NX, x = PAPER.L / 2 - PAPER.L * u, b = cl(u * BINS - 0.5, 0, BINS - 1.001), k = Math.floor(b), fu = f[k] + (f[k + 1] - f[k]) * (b - k), lump = Math.sqrt(Math.max(0.12, fu));
      let r1 = (0.0046 + 0.0042 * u) * (0.55 + 0.45 * lump) * (0.8 + 0.2 * fat); r1 *= 1 - tw * 0.72 * ease(0.86, 0.95, u); const r0 = 0.0138 + 0.05 * flat, R = r0 + (r1 - r0) * c, span = Math.min(PAPER.W / R, 7.0), wob = crease * 0.0035 * Math.sin(u * 19) + un * c * 0.004 * Math.sin(u * 6 + 1);
      for (let j = 0; j <= NA; j++) { const th = (j / NA - 0.5) * span, rr = R * (1 + 0.035 * c * th / PI) + crease * 0.0009 * Math.sin(j * 2.3 + u * 40), o = (i * (NA + 1) + j) * 3; P[o] = x; P[o + 1] = -0.0066 + R - rr * Math.cos(th) + wob; P[o + 2] = rr * Math.sin(th); }
    }
    // the weed in it: at u along the paper, how wide and how high it lies (its middle on the paper's own bottom)
    const at = (u, out) => { const b = cl(u * BINS - 0.5, 0, BINS - 1.001), k = Math.floor(b), fu = f[k] + (f[k + 1] - f[k]) * (b - k), lump = Math.sqrt(Math.max(0.12, fu)), r1 = (0.0046 + 0.0042 * u) * (0.55 + 0.45 * lump) * (0.8 + 0.2 * fat) * (1 - tw * 0.72 * ease(0.86, 0.95, u)), R = 0.0138 + 0.05 * flat + (r1 - 0.0138 - 0.05 * flat) * c, end = (u < 0.18 ? 0.02 + 0.98 * ease(0.15, 0.18, u) : 1) * (u > 0.97 ? 0.5 : 1);
      out.f = fu; out.r = fu > 0.01 ? (Math.min(0.0142, 0.0118 * Math.pow(fu, 0.5)) * (1 - c) + R * 0.78 * c) * end : 0.0001; out.h = (0.55 * (1 - c) + 0.92 * c) * out.r; out.y = -0.0066 + R * (1 - Math.cos(Math.min(1.2, out.r / R))) * (1 - c) * 0.4 + 0.0006 + R * 0.82 * c * c + crease * 0.0035 * Math.sin(u * 19) + un * c * 0.004 * Math.sin(u * 6 + 1); return out; };
    for (let i = 0; i <= WX; i++) { const u = i / WX, p = at(u, _w), x = PAPER.L / 2 - PAPER.L * u; for (let j = 0; j < NR; j++) { const th = PI * (1 - j / (NR - 1)), o = (i * NR + j) * 3, bump = 1 + 0.12 * Math.sin(i * 5.1 + j * 2.7) * (1 - c); W[o] = x; W[o + 1] = p.y + p.h * (1.25 - 0.4 * c) * Math.sin(th) * bump; W[o + 2] = p.r * Math.cos(th); } }
    { const m = (WX + 1) * NR, shut = c > 0.93; for (let k = 0; k < CR; k++) { const C = this.cr[k], p = at(C.u, _w), on = !shut && p.f > C.need, a = PI * (0.5 - 0.46 * C.t), x = PAPER.L / 2 - PAPER.L * C.u, y = p.y + p.h * (1.2 - 0.5 * c) * Math.sin(a), z = p.r * Math.cos(a), s = on ? (1 - 0.45 * c) * (0.75 + 0.25 * Math.min(1, p.f)) : 0; for (let i = 0; i < 12; i++) { const o = (m + k * 12 + i) * 3, q = i * 3; W[o] = x + C.q[q] * s; W[o + 1] = y + C.q[q + 1] * s; W[o + 2] = z + C.q[q + 2] * s; } } }
    this.geo.attributes.position.needsUpdate = this.wgeo.attributes.position.needsUpdate = true; this.geo.computeVertexNormals(); this.wgeo.computeVertexNormals(); this.weed.visible = amountOf(f) > 0.02;
  }
  dispose() { this.group.removeFromParent(); this.geo.dispose(); this.wgeo.dispose(); this.sheet.material.dispose(); this.weed.material.dispose(); }
}

export class Roll {
  constructor(view) { this.v = view; this.st = null; this.by = -1; this.mine = false; this.pressing = false; this.w = freshWork(); this.k = 0; this.log = []; this.mem = {}; this.t = 0; this.side = 1; }
  get gm() { return this.v.gimmicks; }
  get tray() { return SPOTS.tray; }
  // the table was built
  attach() { this.dispose(); this.unburn(); if (this.rg) { this.rg.removeFromParent(); this.rn = -1; } this.by = -1; this.mine = false; this.pressing = false; this.k = 0; this.from = null; this.act = null; }
  // the things in the hands, made once: the grinder (its two halves), the bud, the paper, the filter, crumbs, his tongue, the dot that shows the way
  build() {
    if (this.o || !this.tray || !this.tray.group) return this.o; const T = this.tray.parts, g = new THREE.Group(), mat = tableMat(), mk = (k) => { const m = new THREE.Mesh(T[k].mesh.geometry, mat); m.visible = false; m.frustumCulled = false; g.add(m); return m; };
    const o = this.o = { g, mat, body: mk('body'), ground: mk('ground'), lid: mk('lid'), bud: mk('bud'), filter: mk('filter'), pack: mk('pack'), paper: new Paper(), dots: [] }; g.add(o.paper.group); o.paper.group.visible = false;
    { const n = 26, im = o.crumbs = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.0027, 0), lambert({ color: 0x6f9e3a, vertexColors: false, kind: 'leaf' }), n); im.frustumCulled = false; im.count = n; im.visible = false; o.cr = Array.from({ length: n }, () => ({ p: new V(0, -9, 0), v: 0, on: false, y: 0 })); g.add(im); }
    { const s = new THREE.SphereGeometry(0.014, 18, 12); s.scale(1.15, 0.42, 1.9); const m = o.tongue = new THREE.Mesh(s, lambert({ color: 0xe8566e, vertexColors: false, kind: 'skin' })); m.visible = false; m.frustumCulled = false; g.add(m); }
    for (let i = 0; i < 9; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0xffe9a8, transparent: true, depthTest: false, depthWrite: false, opacity: 0 })); s.renderOrder = 22; s.visible = false; g.add(s); o.dots.push(s); }
    return o;
  }
  dispose() { const o = this.o; if (!o) return; o.g.removeFromParent(); o.paper.dispose(); o.mat.dispose(); o.crumbs.geometry.dispose(); o.crumbs.material.dispose(); o.tongue.geometry.dispose(); o.tongue.material.dispose(); for (const s of o.dots) s.material.dispose(); this.o = null; const yh = this.v.youHands; if (yh) yh.leftHold = null; }
  // ---------------------------------------------------------------------------------------------- the table's word
  apply(snap) { if (snap && snap.tray) this.set(snap.tray); this.roaches = snap && snap.roach || 0; }
  set(t) {
    const me = this.v.you, was = this.by; this.st = t; this.by = t.by;
    if (t.by !== was) { if (t.by === me) this.sit(); else if (was === me && this.mine) this.stand(); if (t.by !== me) { this.asked = 0; } this.slide(); }
    // his own work is ahead of the table's word while his hands are on it
    // (22 Dec, joint-two.mjs) a step he has ended is ended here until the table has it too: on a slow line its older word came back first, his hands went back a step, and
    // the next one he ended was the wrong one to the table and lost
    if (this.ahead && (!this.mine || t.step >= this.ahead.step || this.v.T - this.ahead.at > 8)) this.ahead = null; if (this.ahead) return;
    if (!this.mine || (!this.pressing && !(this.sentAt > this.v.T - 0.8))) this.w = { step: t.step, u: t.u, g: t.g, load: t.load, f: t.f.slice(), miss: t.miss, t: t.t, c: t.c, k: t.k };
  }
  event(ev) { if (ev && ev.type === 'newround') { this.unburn(); this.ahead = null; } if (!ev || ev.type !== 'roll') return; this.log.push({ T: this.v.T, ev: ev.act, seat: ev.seat, step: ev.tray && ev.tray.step }); if (ev.tray) this.set(ev.tray); if (ev.act === 'sit' && ev.seat !== this.v.you) this.sfx('gl_clunk', { gain: 0.4, pitch: 1.2 }); if (ev.act === 'made' && ev.j) this.judge(ev); }
  // a new one: somebody has an opinion about it
  judge(ev) {
    const v = this.v, R = v.reactions, q = ev.j.made.q, cat = q > 0.85 ? 'jnt_good' : q < 0.5 ? 'jnt_bad' : null, L = v.actors.filter((w) => w && w.seat !== ev.seat); if (!R || !cat || !L.length || !this.gm) return; const w = L[Math.floor((ev.t || 0) * 13) % L.length];
    this.gm.later(0.9, () => { try { w.look('seat', ev.seat, 2, 0.05); R.play(w, 'watch', { size: q < 0.5 ? 2 : 1, target: ev.seat, seed: 4 }, 1.6); R.say(w, cat, 1, { name: R.nameOf(ev.seat) }, Math.random, 1); } catch { /* no line */ } });   // (his laugh is his act's own: talk.js)
  }
  // a burn in the cloth where an ember fell (this deal's)
  burn(x, z) {
    const v = this.v, B = this.burns || (this.burns = []); let m = B.length < 10 ? null : B.shift(); if (!m) { m = new THREE.Mesh(new THREE.CircleGeometry(0.0085, 14).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: 0x140a06, transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); m.renderOrder = 1; }
    m.position.set(x, CLOTH_Y + 0.0006, z); m.rotation.y = x * 90; m.scale.set(1, 1, 1.25); v.scene.add(m); B.push(m);
  }
  unburn() { for (const m of this.burns || []) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); } this.burns = []; }
  // the roaches in the ashtray: as many as the table says (six at most)
  ashtray() {
    const n = Math.min(6, this.roaches || 0), v = this.v, it = layoutFor(v.n).items.find((i) => i.kind === 'ash'); if (!it || (n === 0 && !this.rg)) return; if (!this.rg) { this.rg = new THREE.Group(); const j = { max: 10, lit: false, ash: 0, left: 0, made: null }; for (let i = 0; i < 6; i++) { const g = jointLook(); jointSet(g, { ...j, made: { crook: (i * 0.37) % 1, loose: 0, fat: 1, tuck: 1, f: [1, 1, 1, 1, 1, 1, 1, 1] } }); this.rg.add(g); } }
    if (this.rn === n && this.rg.parent) return; this.rn = n; const A = v.things.screenAngles(), p = placeItem(it, v.n, (s) => A[s]), x = Math.sin(p.ang) * p.rho, z = Math.cos(p.ang) * p.rho; v.scene.add(this.rg);
    this.rg.children.forEach((g, i) => { g.visible = i < n; const a = p.ang + 2.2 + i * 0.9; g.position.set(x + Math.sin(a) * 0.012, CLOTH_Y + 0.036 + 0.004 * (i % 3), z + Math.cos(a) * 0.012); g.quaternion.setFromAxisAngle(UP, a + 0.7).multiply(_q.setFromAxisAngle(_a.set(1, 0, 0), 1.35)); });
  }
  sit() { this.ahead = null; this.mine = true; this.pressing = false; this.S = {}; this.t = 0; this.idle = 0; this.log.push({ T: this.v.T, mine: 'sit' }); this.sfx('gl_clunk', { gain: 0.5, pitch: 1.2 }); }
  stand() { this.ahead = null; this.release(); this.mine = false; const yh = this.v.youHands; if (yh) yh.leftHold = null; this.log.push({ T: this.v.T, mine: 'stand' }); }
  // he leaves it (C, Esc, a click on his cards or the deck): the engine brings his cards up
  leave() { if (!this.mine) return false; this.release(); this.v.onIntent({ type: 'roll', act: 'leave' }); return true; }
  // the table said no: to taking it (a dull knock), or to a step (the table's word comes back over his own)
  refused(m) { this.log.push({ T: this.v.T, ev: 'no', act: m && m.act, why: m && m.why }); if (m && m.act === 'sit') { const gm = this.gm; if (gm && !gm.cur) gm.start('beerno', { name: 'tray', home: this.tray.home }, { silent: true }); } else if (m && m.why !== 'busy') { this.sentAt = -9; this.ahead = null; } }
  handOver() { this.pressing = false; const gm = this.gm; if (gm && gm.cur && gm.cur.g === 'roll') gm.finish(false); this.R = null; }
  sfx(n, o) { if (this.gm) this.gm.sfx(n, o); }
  // ---------------------------------------------------------------------------------------------- the pointer (index.js)
  // on the tray: the ray meets its box as it stands on this screen
  hit(ndc) {
    const T = this.tray; if (!T || !T.group || !this.v.camera) return false; const g = T.group, cam = this.v.camera; cam.updateMatrixWorld(); g.updateMatrixWorld(true);
    const r = this.ray || (this.ray = new THREE.Ray()); r.origin.setFromMatrixPosition(cam.matrixWorld); r.direction.set(ndc.x, ndc.y, 0.5).unproject(cam).sub(r.origin).normalize(); r.applyMatrix4(_m.copy(g.matrixWorld).invert());
    const bx = this.box || (this.box = new THREE.Box3()); bx.min.set(-T.w / 2, 0, -T.d / 2); bx.max.set(T.w / 2, 0.026, T.d / 2); return !!r.intersectBox(bx, _a);
  }
  hover(ndc) { this.over = !this.mine && this.by !== this.v.you && !!ndc && Math.abs(ndc.x) < 2 && this.gm && this.gm.canClick() && !(this.v.things && this.v.things.hoverId) && this.hit(ndc); }
  // the left button down: at the tray it is the work's (his hands go to it wherever he presses); else a press on the tray takes it. True when it was the tray's
  // (stack: the press is on his own cards: a click there, let go at once, picks them up and so leaves; held, it is the work's: they lie under his hands)
  down(ndc, stack = false) {
    const v = this.v, gm = this.gm; if (!gm) return false;
    if (this.mine) { if (this.pressing || gm.cur) return true; this.press(ndc); this.stack = stack ? { t: v.T, x: ndc.x, y: ndc.y } : null; return true; }
    if (!gm.canClick() || (v.things && v.things.mine) || !this.hit(ndc)) return false;
    if (this.by >= 0 && v.actors[this.by] && v.actors[this.by].human) { const a = v.actors[this.by]; gm.start('beerno', { name: 'tray', home: this.tray.home }, { silent: true }); try { a.look('seat', v.you, 1.5, 0.1); } catch { /* no look */ } this.log.push({ T: v.T, mine: 'held' }); return true; }
    v.onIntent({ type: 'roll', act: 'sit' }); this.log.push({ T: v.T, mine: 'ask' }); return true;
  }
  press(ndc) {
    const gm = this.gm; this.pressing = true; this.t = 0; this.idle = 0; this.mx = ndc.x * this.asp(); this.my = ndc.y; this.fx = this.mx; this.fy = this.my; this.px = this.mx; this.py = this.my; this.S = { ...(this.S && this.S.keep ? this.S : {}) }; this.S.keep = false;
    const P = gm.cur = { g: 'roll', e: { name: 'roll', home: this.tray.home, k: 0 }, t: 0, dur: 1e9, target: -1, v: 0, fired: {}, nudge: new V(), shape: 'open' }; gm.live = true; gm.hoverName = null; this.env = 0;
    P.nudgeOnly = (g, o, P2) => this.rightHand(o, P2); this.send(true);
  }
  asp() { return this.v.camera ? this.v.camera.aspect : 16 / 9; }
  move(ndc) { if (!this.pressing) return; this.mx = ndc.x * this.asp(); this.my = ndc.y; const s = STEPS[this.w.step], S = this.S; if (s === 'grind' && this.loaded()) this.turned(circle(S, this.mx, this.my)); else if (s === 'twist' && this.t > 0.2) this.turned(circle(S, this.mx, this.my)); }
  up() { if (!this.mine) return false; const q = this.stack; this.stack = null; if (!this.pressing) return true; if (q && this.v.T - q.t < 0.25 && Math.hypot(this.mx / this.asp() - q.x, this.my - q.y) < 0.02) { this.pressing = false; const gm = this.gm; if (gm.cur && gm.cur.g === 'roll') gm.finish(false); this.leave(); return true; } this.release(); return true; }
  // his hand comes off: a step that is enough goes on to the next one
  release() {
    if (!this.pressing) return; this.pressing = false; const s = STEPS[this.w.step], gm = this.gm; if (gm && gm.cur && gm.cur.g === 'roll') gm.finish(false); this.R = null;
    if (s === 'grind' && this.w.g >= 1) this.done(); else if (s === 'fill' && (amountOf(this.w.f) >= FEEL.fill.ENOUGH || this.w.load <= 0)) this.done(); else this.send(false);
  }
  loaded() { return this.w.g > 0 || (this.S.load || 0) >= FEEL.grind.LOAD; }
  turned(n) {
    if (!(n > 0)) return; const w = this.w, S = this.S; S.turn = (S.turn || 0) + n;
    if (STEPS[w.step] === 'grind') { const was = w.g; grind(w, n); S.ph = (S.ph || 0) + n * PI * 2; if (Math.floor(S.turn * 5) !== Math.floor((S.turn - n) * 5)) this.sfx('gl_crunch', { gain: 0.5 - 0.22 * cl(w.g), pitch: 0.55 + 0.25 * cl(w.g) }); if (was < 1 && w.g >= 1) this.sfx('gl_tick', { gain: 0.6, pitch: 1.6 }); if (w.g >= FEEL.grind.FINE - 1e-6) { this.release(); } }
    else if (twistBy(w, n)) this.done(); else if (Math.floor(S.turn * 3) !== Math.floor((S.turn - n) * 3)) this.sfx('gl_tick', { gain: 0.2, pitch: 0.7 });
  }
  pack(w = this.w) { const r = (x) => Math.round(x * 1000) / 1000; return { u: r(w.u), g: r(w.g), load: r(w.load), f: w.f.map(r), miss: r(w.miss), t: r(w.t), c: r(w.c), k: r(w.k) }; }
  // (the last step ended: nothing more to say until it is in his hand)
  ended() { return !!this.ahead && this.ahead.step >= STEPS.length; }
  send(on) { if (this.ended()) return; this.sentAt = this.v.T; this.v.onIntent({ type: 'roll', act: 'work', step: this.w.step, on: !!on, w: this.pack() }); }
  done() {
    if (this.ended()) return; const w = this.w, s = w.step; this.ahead = { step: s + 1, at: this.v.T }; this.sentAt = this.v.T; this.v.onIntent({ type: 'roll', act: 'work', step: s, done: true, w: this.pack() }); this.log.push({ T: this.v.T, mine: 'done', step: STEPS[s], w: this.pack() });
    this.sfx('gl_tick', { gain: 0.55, pitch: 1.35 }); if (s === STEPS.length - 1) return;   // (made: the table puts it in his hand)
    w.step = s + 1; w.u = 0; if (STEPS[w.step] === 'paper') w.load = FEEL.fill.LOAD; this.S = {}; this.t = 0; this.idle = 0; this.env = Math.min(this.env, 0.0); this.rk = 0; this.mem = {};
  }
  // the hint by his hand (hold-hint.js): what his button does now
  hint() {
    if (!this.mine) return null; const s = STEPS[this.w.step], W = { grind: this.w.g >= 1 ? 'dosta je, pusti' : this.loaded() ? 'melji u krug' : 'melji u krug', paper: 'uzmi rizlu', filter: 'stavi filter', fill: 'sipaj po rizli', roll: this.w.t >= 0.99 ? 'gurni gore: zamotaj' : 'motaj gore-dole', lick: 'lizni: gore pa u stranu', twist: 'zavrni kraj u krug' };
    return { kind: 'tray', at: this.v.hand ? this.v.hand.mouse : null, rows: [{ button: 'left', how: 'hold', word: W[s], on: this.pressing }, { key: 'C', word: 'ostavi' }] };
  }
  // ---------------------------------------------------------------------------------------------- the tray's place
  spot(seat, out) {
    const v = this.v, T = this.tray; if (seat < 0) { out.x = T.home.x; out.y = T.home.y; out.z = T.home.z; out.yaw = T.home.yaw; out.s = 1; return out; }
    const ang = (s) => (s === v.you || !v.actors[s] ? v.camYaw : v.actors[s].angle), n = v.n, a0 = ang(seat), nb = (seat - this.side + n) % n, d = Math.abs(Math.atan2(Math.sin(ang(nb) - a0), Math.cos(ang(nb) - a0))), [da, r, s] = trayAt(n > 1 ? d : 9, this.side), a = a0 + da; out.x = Math.sin(a) * r; out.z = Math.cos(a) * r; out.y = T.home.y + TRAY.LIFT; out.yaw = a; out.s = s; return out;
  }
  // (which side: the same on every screen, from the table's word: roll.js sideFor)
  slide() { const T = this.tray; if (!T || !T.group) return; if (this.by >= 0) { this.side = sideFor(this.by, this.v.n, this.v.snap); }
    const g = T.group; this.from = { x: g.position.x, y: g.position.y, z: g.position.z, yaw: g.rotation.y, s: g.scale.x }; this.k = 0; }
  // is this joint lying on the tray (it goes where the tray goes)? writes where (world)
  carries(T, p, P, Qd) {
    const tr = this.tray; if (!tr || !tr.group || T.by >= 0) return false; const h = homePose(T.id, this.v.n); if (Math.abs(p[0] - h[0]) + Math.abs(p[1] - h[1]) + Math.abs(p[2] - h[2]) > 0.006) return false;
    const i = +T.id.slice(5), g = tr.group, s = g.scale.x; Qd.copy(g.quaternion).multiply(_q.setFromAxisAngle(UP, -0.1)).multiply(_q2.set(0, 0, -Math.SQRT1_2, Math.SQRT1_2));
    P.set(JOINT_LIE.u, tr.bed + T.K.r + 0.0006, JOINT_LIE.v[i]).multiplyScalar(s).applyQuaternion(g.quaternion).add(g.position).addScaledVector(_a.set(0, 1, 0).applyQuaternion(Qd), -T.K.h / 2 * s); this.jS = s; return true;   // (drawn from its mouth end: its middle lies there; without this it stuck out over the rim)
  }
  // ---------------------------------------------------------------------------------------------- every frame
  update(dt) {
    const T = this.tray, v = this.v; if (!T || !T.group || !v.n) return; const o = this.build();
    // the tray: over the things between, down where it is wanted
    if (this.from && this.k < 1) this.k = Math.min(1, this.k + dt / AT.SLIDE);
    const to = this.spot(this.by, this._to || (this._to = {})), g = T.group, u = this.from ? ease(0, 1, this.k) : 1, F = this.from || to, dy = Math.atan2(Math.sin(to.yaw - F.yaw), Math.cos(to.yaw - F.yaw));
    g.position.set(F.x + (to.x - F.x) * u, F.y + (to.y - F.y) * u + (this.from ? 0.11 * Math.sin(PI * u) : 0), F.z + (to.z - F.z) * u); g.rotation.y = F.yaw + dy * u; g.scale.setScalar(F.s + (to.s - F.s) * u); if (this.k >= 1) this.from = null;
    this.hk = (this.hk || 0) + ((this.over ? 1 : 0) - (this.hk || 0)) * Math.min(1, dt * 14); if (T.mat && T.mat.emissive) T.mat.emissive.setRGB(0.2 * this.hk, 0.124 * this.hk, 0.04 * this.hk);
    // what is in the hands is not on the tray
    const w = this.w, s = STEPS[w.step], used = this.by >= 0 && (w.step > 0 || w.g > 0 || (this.S && this.S.load > 0) || (this.st && this.st.on)), inHand = used && (s === 'grind' || s === 'fill');
    T.parts.body.mesh.visible = !(inHand); T.parts.ground.mesh.visible = !inHand && (w.g > 0) && w.step < 4 && (w.step < 3 || w.load > 0.02); T.parts.lid.mesh.visible = !(used && s === 'grind'); T.parts.bud.mesh.visible = !(used && s === 'grind') || (w.g <= 0 && !(this.S && this.S.load > 0)); T.parts.pack.mesh.visible = !(used && s === 'paper'); if (this.mine && s === 'grind') { T.parts.body.mesh.visible = false; T.parts.lid.mesh.visible = !(this.S && this.S.load > 0.5) && w.g <= 0; }
    if (this.mine) this.work(dt); else this.watch(dt);
    if (o) this.crumbs(dt); this.ashtray();
  }
  hide() { const o = this.o; for (const k of ['body', 'ground', 'lid', 'bud', 'filter', 'pack', 'tongue']) o[k].visible = false; o.paper.group.visible = false; for (const s of o.dots) s.visible = false; }
  // a tray part's place in the small copy's camera space
  partMini(name, out) { const m = this.tray.parts[name].mesh; m.updateWorldMatrix(true, false); return this.gm.toMini(out.setFromMatrixPosition(m.matrixWorld), out); }
  // ---------------------------------------------------------------------------------------------- his own hands at work
  work(dt) {
    const o = this.o, v = this.v, yh = v.youHands, gm = this.gm, w = this.w; if (!o || !yh || !yh.cf) return;
    if (o.g.parent !== yh.group) { o.g.removeFromParent(); yh.group.add(o.g); o.g.scale.setScalar(1); o.g.position.set(0, 0, 0); o.g.quaternion.identity(); }
    if (this.pressing && !(gm.cur && gm.cur.g === 'roll')) this.release();   // (a card, a sign or the deck took his hand)
    this.t += dt; this.idle = this.pressing ? 0 : this.idle + dt; this.hide(); this.env = Math.min(1, (this.env || 0) + dt / 0.2); this.rk = (this.rk || 0) + ((this.pressing ? 1 : 0) - (this.rk || 0)) * Math.min(1, dt * 11);
    const S = this.S, s = STEPS[w.step], dx = this.mx - this.fx, dy = this.my - this.fy; this.fx = this.mx; this.fy = this.my; let R = null;
    if (this.pressing) {
      if (this.sentAt < v.T - 0.2) this.send(true);
      if (s === 'roll' && this.t > 0.15) { const was = w.t; if (rollBy(w, S, dy, Math.max(dt, 1e-3)) === 'tuck') { this.done(); return; } S.sm = (S.sm || 0) + Math.abs(dy); if (S.sm > 0.22) { S.sm = 0; this.sfx('card_flick', { gain: 0.16, pitch: 1.5 }); } if (was < 0.995 && w.t >= 0.995) this.sfx('gl_tick', { gain: 0.5, pitch: 1.6 }); }
      if (s === 'lick' && this.t > 0.1 && lickBy(w, S, dx, dy)) { this.done(); return; }
      if (s === 'grind' && !this.loaded()) { S.load = (S.load || 0) + dt; S.keep = true; if (S.load > 0.42 && !S.p1) { S.p1 = 1; this.sfx('gl_tick', { gain: 0.4, pitch: 0.8 }); } if (S.load >= FEEL.grind.LOAD) { w.g = Math.max(w.g, 0.001); this.sfx('gl_clunk', { gain: 0.5, pitch: 1.5 }); } }
    }
    if (s === 'grind') R = this.doGrind(o, dt); else if (s === 'paper') R = this.doPaper(o); else if (s === 'filter') R = this.doFilter(o, dt); else if (s === 'fill') R = this.doFill(o, dt); else if (s === 'roll') R = this.doRoll(o, dt); else if (s === 'lick') R = this.doLick(o, dt); else R = this.doTwist(o, dt);
    this.R = this.pressing ? R : null; if (gm.cur && gm.cur.g === 'roll') gm.cur.shape = R ? R.shape : 'open';
    this.guide(o, s, dt);
  }
  rightHand(o, P) { const R = this.R; if (!R) return; P.shape = R.shape; blendSign(o, R.gp, ease(0, 1, this.env), 1.1); }
  // the work's middle: up at work, lower while his right hand is off it
  mid(at, out) { return out.copy(AT.IDLE).lerp(at, 0.25 + 0.75 * this.rk); }
  // (round 3, 22 Dec: "the grinder's hold looks like a claw") the grinder stands in his left fist, low and leaning a little to him, so he looks down on it: open, its
  // teeth and the bud that drops in; shut, the leaf on its lid going round under the fingertips of his right, whose arm comes from his side (GR)
  doGrind(o) {
    const w = this.w, S = this.S, C = this.mid(AT.GRIND, _d), L = S.load || (w.g > 0 ? 9 : 0), k = AT.G, lidOn = L >= FEEL.grind.LOAD, tilt = _tl.copy(GR.up);
    const wob = this.pressing && w.g > 0 ? 1 : 0, ph = S.ph || 0, h1 = Math.cos(ph) * 0.006 * wob, h2 = Math.sin(ph) * 0.006 * wob, sw = GR.sw * Math.sin(ph) * wob; C.y += h1 * 0.4; C.z += h2 * 0.4;
    const l = solveGrip(this.gm, 1, 'grindBody', tilt, LV(GR.l.x, GR.l.y, GR.l.z).applyAxisAngle(tilt, -sw * 0.5), _a.copy(C).addScaledVector(tilt, 0.014 * k), [0, 0.014, 0], this.mem.gl || (this.mem.gl = {})); giveLeft(this.v.youHands, l.gp, 'g:grindBody');
    const place = (m, dyy, flip, yaw = 0) => { m.visible = true; m.quaternion.setFromUnitVectors(UP, tilt).multiply(_q.setFromAxisAngle(UP, yaw)); m.position.copy(C).addScaledVector(tilt, dyy * k); if (flip) m.quaternion.multiply(_q.setFromAxisAngle(_a.set(1, 0, 0), PI)); m.scale.setScalar(k); return m; };
    place(o.body, 0, false, -sw * 0.5); if (w.g > 0) place(o.ground, 0, false);
    if (!this.pressing && !lidOn) return null;
    if (L < 0.5) { // the bud, from the tray into it
      const u = ease(0, 0.36, L), fall = ease(0.38, 0.5, L), p = this.partMini('bud', _b); p.lerp(_c.copy(C).addScaledVector(tilt, 0.072).add(LV(0.012, 0.014, 0)), u); p.y += 0.05 * Math.sin(PI * u);
      const r = solveGrip(this.gm, -1, 'bud', LV(0, 0.95, 0.32).normalize(), LV(-0.87, 0.16, -0.47), p, [0, 0, 0], this.mem.gb || (this.mem.gb = {}));
      o.bud.visible = true; o.bud.quaternion.copy(r.quat).multiply(_q.setFromAxisAngle(_a.set(0, 0, 1), PI / 2)); o.bud.scale.setScalar(0.45 + 0.35 * u); o.bud.position.copy(p).lerp(_a.copy(C).addScaledVector(tilt, 0.034 * k), fall); o.bud.position.addScaledVector(_a.set(0, 1, 0).applyQuaternion(o.bud.quaternion), -0.0145 * o.bud.scale.x); return { gp: r.gp, shape: fall > 0.2 ? 'open' : 'g:bud' };
    }
    // the lid, over from the tray and on; then round and round
    // (round 3: his arm reached over the pile for it, with six at the table all of the top card was under it: now the lid hops off the tray into his hand, which waits beside the grinder)
    const v = lidOn ? 1 : cl((L - 0.5) / (FEEL.grind.LOAD - 0.5)), got = ease(0, 0.5, v), u = ease(0.45, 1, v), p = _b.copy(C).addScaledVector(tilt, 0.0425 * k).add(_c.set(0.05, 0.028, 0).multiplyScalar(1 - u));
    if (lidOn) place(o.lid, 0.0487, true, ph);
    if (!this.pressing) return null;
    if (wob) { p.y += h1 * 0.3; p.z += h2 * 0.3; } const r = solveGrip(this.gm, -1, 'grindLid', tilt, LV(GR.r.x, GR.r.y, GR.r.z).applyAxisAngle(tilt, sw), p, [0, 0.0425, 0], this.mem.gt || (this.mem.gt = {}));
    if (!lidOn) { o.lid.visible = true; o.lid.scale.setScalar(0.45 + (k - 0.45) * got); o.lid.quaternion.setFromUnitVectors(UP, tilt).multiply(_q.setFromAxisAngle(_a.set(1, 0, 0), PI * got)); o.lid.position.copy(p).addScaledVector(tilt, 0.0062 * o.lid.scale.x);
      if (got < 1) { const q = this.partMini('lid', _c); o.lid.position.lerpVectors(q, _a.copy(o.lid.position), got); o.lid.position.y += 0.045 * Math.sin(PI * got); } }
    return { gp: r.gp, shape: got < 0.6 ? 'open' : 'g:grindLid' };
  }
  // the packet of papers in his left hand, a paper half out of it (out: 0 in .. 1 pulled clear); pulled by the mouse from its edge
  heldPack(o, C) {
    const P = _e.copy(C).add(LV(-0.02, -0.012, 0)), l = solveGrip(this.gm, 1, 'rollThin', LV(1, 0, 0), LV(0.75, 0.6, -0.25), _a.copy(P).add(LV(-0.022, 0, 0)), [0, 0, 0], this.mem.pk || (this.mem.pk = {})); giveLeft(this.v.youHands, l.gp, 'g:rollThin');
    const m = o.pack; m.visible = true; m.scale.setScalar(1); m.quaternion.setFromAxisAngle(_a.set(1, 0, 0), 1.25); m.position.copy(P).addScaledVector(_a.set(0, 1, 0).applyQuaternion(m.quaternion), -0.0046); return P;
  }
  // the paper in his left hand, open like a gutter; hx: where along it he holds it
  heldPaper(o, C, c, hx = -0.045, tw = 0) {
    const w = this.w, l = solveGrip(this.gm, 1, 'rollEnd', LV(1, 0, 0), LV(0.75, 0.6, -0.25), _a.copy(C).add(LV(hx, 0, 0)), [0, 0, 0], this.mem.pl || (this.mem.pl = {})); giveLeft(this.v.youHands, l.gp, 'g:rollEnd');
    const g = o.paper.group; g.visible = true; g.position.copy(C); g.quaternion.setFromAxisAngle(_a.set(1, 0, 0), 0.8 * (1 - c)); g.scale.setScalar(1); o.paper.set(c, w.f, w.c, tw); if (w.step > 2) this.inFilter(o, C, c); return l;
  }
  inFilter(o, C, c) { const f = o.filter; f.visible = true; f.scale.setScalar(1); f.quaternion.copy(o.paper.group.quaternion); f.position.set(PAPER.L / 2 - 0.011, -0.0066 + 0.0046 + 0.0006, 0).applyQuaternion(f.quaternion).add(C); void c; }
  // the paper pulled out of the packet
  doPaper(o) {
    const w = this.w, S = this.S, C = this.mid(AT.WORK, _d), P = this.heldPack(o, C).clone(), z = P.z, H = -z * this.v.youHands.cf.tanH; if (!this.pressing) return null;
    if (S.t0 === undefined) { S.t0 = this.t; S.gx = this.mx; S.gy = this.my; }
    const k = ease(0, FEEL.carry.GRAB, this.t - S.t0), dx = (this.mx - S.gx) * H, dy = (this.my - S.gy) * H, d = k < 1 ? 0 : Math.hypot(dx, dy) / H, edge = _c.copy(P).add(LV(0.012, 0.026, 0.004)), m = _b.copy(edge).add(LV(dx, dy, 0)); if (k < 1) { S.gx = this.mx; S.gy = this.my; m.copy(edge); } w.u = cl(d / FEEL.carry.PULL);
    if (d >= FEEL.carry.PULL) { this.done(); this.sfx('card_flick', { gain: 0.35, pitch: 1.4 }); return null; } if (d > 0.05 && !S.rs) { S.rs = 1; this.sfx('card_flick', { gain: 0.2, pitch: 1.8 }); }
    const r = solveGrip(this.gm, -1, 'seed', LV(0, 0.91, 0.41).normalize(), LV(-0.87, 0.2, -0.46), m, [0, 0, 0], this.mem.cp || (this.mem.cp = {})), g = o.paper.group; g.visible = k > 0.5; g.position.copy(m).add(LV(-0.012, -0.018, 0)); g.quaternion.setFromAxisAngle(_a.set(1, 0, 0), 1.25 - 0.4 * w.u); g.scale.setScalar(0.55 + 0.45 * w.u); o.paper.set(0, w.f, 0, 0, 1 - 0.7 * w.u); return { gp: r.gp, shape: 'g:seed' };
  }
  // a filter off the tray, into the end of the paper
  doFilter(o, dt) {
    const w = this.w, S = this.S, C = this.mid(AT.WORK, _d); this.heldPaper(o, C, 0); if (!this.pressing) return null;
    const goal = _e.copy(C).add(LV(PAPER.L / 2 - 0.013, 0.004, 0)), z = goal.z, H = -z * this.v.youHands.cf.tanH; if (S.t0 === undefined) { S.t0 = this.t; S.from = this.partMini('tray', new V()); }
    const k = ease(0, FEEL.carry.GRAB, this.t - S.t0), m = _b.set(this.mx * H, this.my * H, z); m.lerpVectors(S.from, _c.copy(m), k);
    const d = Math.hypot(m.x - goal.x, m.y - goal.y) / H; w.u = cl(1 - d / 0.9); if (k >= 1 && d < FEEL.carry.REACH) { S.in = (S.in || 0) + dt / 0.14; if (S.in >= 1) { this.done(); this.sfx('gl_tick', { gain: 0.3, pitch: 0.7 }); return null; } m.lerp(goal, ease(0, 1, S.in)); } else S.in = 0;
    const r = solveGrip(this.gm, -1, 'joint', LV(1, 0.05, 0).normalize(), LV(-0.04, 0.86, -0.5), m, [0, 0.013, 0], this.mem.cf || (this.mem.cf = {})), f = o.filter; f.visible = true; f.scale.setScalar(0.5 + 0.5 * k); f.position.copy(m); f.quaternion.copy(r.quat).multiply(_q.setFromAxisAngle(_a.set(0, 0, 1), PI / 2)); return { gp: r.gp, shape: 'g:joint' };
  }
  // the grinder tipped over the paper: it falls where his mouse is along it
  doFill(o, dt) {
    const w = this.w, S = this.S, C = this.mid(AT.FILL, _d); this.heldPaper(o, C, 0); const k = AT.G;
    if (!this.pressing) { return null; }
    S.tip = Math.min(1, (S.tip || 0) + dt / FEEL.fill.TIP); const H = -C.z * this.v.youHands.cf.tanH, x = this.mx * H, xs = (x - (C.x - PAPER.L / 2)) / PAPER.L, tip = ease(0, 1, S.tip), lip = _b.set(cl(x, -0.2, 0.24), C.y + 0.045, C.z + 0.002);
    const ax = LV(0.1, 1, 0.1).normalize().lerp(_tl.copy(GR.pour), tip).normalize(), sh = w.load > 0 && tip > 0.9 ? 0.0016 * Math.sin(this.v.T * 46) : 0; lip.x += 0.034 * tip + sh; lip.y += sh;
    const r = solveGrip(this.gm, -1, 'grindBody', ax, FILLZ, lip, [0, 0.0365, 0], this.mem.fr || (this.mem.fr = {}), 1.15); o.body.visible = true; o.body.position.copy(r.pos); o.body.quaternion.copy(r.quat); o.body.scale.setScalar(k); if (w.load > 0.02) { o.ground.visible = true; o.ground.position.copy(r.pos); o.ground.quaternion.copy(r.quat); o.ground.scale.setScalar(k); }
    if (tip >= 0.95 && w.load > 0) { const got = pour(w, 1 - xs, dt); S.acc = (S.acc || 0) + got * 95; const y1 = xs > -0.04 && xs < 1.04 ? C.y : C.y - 0.09; while (S.acc > 1) { S.acc--; this.drop(lip.x - 0.034 * tip + (Math.random() - 0.5) * 0.012, lip.y - 0.006, lip.z + (Math.random() - 0.5) * 0.008, y1); } if ((S.snd = (S.snd || 0) + dt) > 0.13) { S.snd = 0; this.sfx('gl_tick', { gain: 0.12, pitch: 0.6 + 0.3 * Math.random() }); } }
    if (w.load <= 0 && (S.end = (S.end || 0) + dt) > 0.3) { this.done(); return null; }
    return { gp: r.gp, shape: 'g:grindBody' };
  }
  drop(x, y, z, y1) { const c = this.o.cr.find((q) => !q.on); if (!c) return; c.on = true; c.p.set(x, y, z); c.v = -0.05; c.y = y1; }
  crumbs(dt) { const o = this.o, im = o.crumbs; let any = false; for (let i = 0; i < o.cr.length; i++) { const c = o.cr[i]; if (c.on) { c.v -= 1.4 * dt; c.p.y += c.v * dt; if (c.p.y < c.y) c.on = false; else any = true; } _m.compose(c.on ? c.p : _a.set(0, -9, 0), _q.setFromAxisAngle(UP, i), ONE); im.setMatrixAt(i, _m); } im.instanceMatrix.needsUpdate = true; im.visible = any; }
  // both hands on it, the thumbs up and down
  twoHands(o, C, c, hx, rub, tw = 0) {
    const w = this.w, g = o.paper.group; g.visible = true; g.position.copy(C); g.scale.setScalar(1); g.quaternion.setFromAxisAngle(_a.set(1, 0, 0), 0.8 * (1 - c) + rub * 2.2); o.paper.set(c, w.f, w.c, tw); this.inFilter(o, C, c);
    const gr = c > 0.5 ? 'rollThin' : 'rollEnd', dy = 0.006 * rub, L = solveGrip(this.gm, 1, gr, LV(1, 0, 0), LV(0.75, 0.6 + 0.25 * rub, -0.25), _a.copy(C).add(LV(-hx, dy, 0)), [0, 0, 0], this.mem.tl || (this.mem.tl = {})), pl = this.rub(gr, rub, this._pl || (this._pl = new Float32Array(18))); giveLeft(this.v.youHands, L.gp, pl, 26);
    return { r: solveGrip(this.gm, -1, gr, LV(-1, 0, 0), LV(-0.75, 0.6 + 0.25 * rub, -0.25), _a.copy(C).add(LV(hx, dy, 0)), [0, 0, 0], this.mem.tr || (this.mem.tr = {})), gr };
  }
  // the grip's pose with the thumb gone up (rub 1) or down (-1) the paper
  rub(gr, rub, out) { out.set(POSES['g:' + gr]); out[13] += 0.07 * rub; out[16] -= 0.1 * rub; out[1] += 0.05 * rub; out[4] += 0.05 * rub; return out; }
  doRoll(o) {
    const w = this.w, S = this.S, C = this.mid(AT.WORK, _d), c = 0.35 + 0.65 * ease(0, 1, w.t); if (this.pressing) S.y = (S.y || 0) + ((this.my - this.py) * 3.2 - (S.y || 0)) * 0.35; const rub = this.pressing ? cl(S.y, -1, 1) : 0; if (this.pressing) this.py += (this.my - this.py) * 0.04; C.y += 0.008 * rub;
    if (!this.pressing) { this.heldPaper(o, C, c * 0.9, -0.04); return null; }
    const T = this.twoHands(o, C, c, 0.042, rub); this._pr = this.rub(T.gr, rub, this._pr || new Float32Array(18)); POSES['g:rollMine'] = this._pr; return { gp: T.r.gp, shape: 'g:rollMine' };
  }
  // up to his tongue, and along it
  doLick(o) {
    const w = this.w, S = this.S, up = this.pressing ? cl((S.up || 0) / FEEL.lick.UP) : 0, C = this.mid(AT.WORK, _d); C.lerp(AT.LICK, ease(0, 1, up)); if (S.there) { S.sx = (S.sx || 0) + (cl((this.mx - this.px) * 0.16, -0.06, 0.06) - (S.sx || 0)) * 0.3; C.x += S.sx; }
    if (!this.pressing) { this.heldPaper(o, C, 1, -0.045); return null; }
    const T = this.twoHands(o, C, 1, 0.055, 0.15), t = o.tongue; if (up > 0.45) { const q = ease(0.45, 1, up); t.visible = true; t.position.set(0, AT.LICK.y - 0.05 + 0.034 * q + 0.002 * Math.sin(this.v.T * 13), AT.LICK.z + 0.014); t.quaternion.setFromAxisAngle(_a.set(1, 0, 0), 1.0); if (S.there && !S.snd) { S.snd = 1; this.sfx('lick', { gain: 1, seat: this.v.you }); } }
    return { gp: T.r.gp, shape: 'g:' + T.gr };
  }
  // the end twisted shut: he holds it by the filter now, the end to his right
  doTwist(o) {
    const w = this.w, S = this.S, C = this.mid(AT.TWIST, _d); C.x += 0.03; const g = o.paper.group, ph = (S.turn || 0) * PI * 2; g.visible = true; g.position.copy(C); g.scale.setScalar(1); g.quaternion.setFromAxisAngle(UP, PI); o.paper.set(1, w.f, w.c, w.u); o.filter.visible = true; o.filter.scale.setScalar(1); o.filter.quaternion.identity(); o.filter.position.copy(C).add(LV(-PAPER.L / 2 + 0.011, -0.0014, 0));
    const l = solveGrip(this.gm, 1, 'rollThin', LV(1, 0, 0), LV(0.75, 0.6, -0.25), _a.copy(C).add(LV(-0.045, 0, 0)), [0, 0, 0], this.mem.wl || (this.mem.wl = {})); giveLeft(this.v.youHands, l.gp, 'g:rollThin');
    if (!this.pressing) return null; const r = solveGrip(this.gm, -1, 'seed', LV(0.2 * Math.sin(ph), 0.91, 0.41 + 0.25 * Math.cos(ph)).normalize(), LV(-0.87, 0.2 + 0.25 * Math.sin(ph), -0.46), _a.copy(C).add(LV(PAPER.L / 2 + 0.004, 0.003 * Math.sin(ph), 0.003 * Math.cos(ph))), [0, 0, 0], this.mem.wr || (this.mem.wr = {})); return { gp: r.gp, shape: 'g:seed' };
  }
  // the dot that runs the movement over the work while his hand is off it (or he holds and does nothing)
  guide(o, s) {
    const still = this.pressing ? this.t > 1.2 && !(this.w.u > 0.02) : this.idle > 0.7; this.gk = (this.gk || 0) + ((still ? 1 : 0) - (this.gk || 0)) * 0.12; if (this.gk < 0.03) return;
    const C = this.mid(s === 'grind' ? AT.GRIND : s === 'twist' ? AT.TWIST : s === 'fill' ? AT.FILL : AT.WORK, _d), T = this.v.T, at = (t, out) => {
      if (s === 'grind') { if (!(this.w.g > 0) && !(this.S.load > 0)) return out.copy(this.partMini('bud', _a)).lerp(_b.copy(C), ease(0, 0.8, (t * 0.7) % 1)); const a = -t * 4.4; return out.copy(C).add(LV(Math.cos(a) * 0.036, 0.05 + Math.sin(a) * 0.026, 0.02)); }
      if (s === 'twist') { const a = -t * 6; return out.copy(C).add(LV(0.03 + PAPER.L / 2 + Math.cos(a) * 0.017, Math.sin(a) * 0.017, 0.02)); }
      if (s === 'paper') return out.copy(C).add(LV(-0.006 + 0.075 * ease(0.05, 0.75, (t * 0.75) % 1), 0.02 + 0.06 * ease(0.05, 0.75, (t * 0.75) % 1), 0.02));
      if (s === 'filter') { const from = this.partMini('tray', _a); return out.copy(from).lerp(_b.copy(C).add(LV(s === 'filter' ? 0.06 : 0, 0, 0)), ease(0.05, 0.75, (t * 0.75) % 1)); }
      if (s === 'fill') return out.copy(C).add(LV(Math.sin(t * 2) * PAPER.L * 0.42, 0.045, 0.01)); if (s === 'roll') return out.copy(C).add(LV(0.042, Math.sin(t * 5) * 0.03 + 0.005, 0.02));
      const u = (t * 0.6) % 1; return u < 0.45 ? out.copy(C).add(LV(-0.05, -0.02 + 0.08 * ease(0, 0.45, u), 0.02)) : out.copy(C).add(LV(-0.05 + 0.1 * ease(0.45, 0.95, u), 0.06, 0.02)); };
    o.dots.forEach((d, i) => { at(T - i * 0.045, d.position); d.visible = true; d.scale.setScalar(0.019 * (1 - i * 0.075)); d.material.opacity = this.gk * 0.95 * (1 - i / 9) ** 1.4; });
  }
  // ---------------------------------------------------------------------------------------------- somebody else at it
  watch() {
    const v = this.v, o = this.o, a = this.by >= 0 ? v.actors[this.by] : null, w = this.w; if (!o) return; this.hide(); if (o.g.parent !== v.scene) { o.g.removeFromParent(); v.scene.add(o.g); o.g.position.set(0, 0, 0); o.g.quaternion.identity(); o.g.scale.setScalar(1); }
    if (!a || !PROP_ACTS.rollHold) { if (this.act && this.act.stop) this.act.stop(); this.act = null; return; }
    let A = this.act; const cur = a.act; if (!A || A.a !== a || A.ended || cur !== A) { if (a.task && !a.task.done) return; if (cur && cur !== A && !cur.ended && (cur.pri || 0) > 1.5 && cur.t < cur.dur - 0.3) return; A = this.act = PROP_ACTS.rollHold.make(a, { gesture: !!a.human, seed: 5, roll: this }); a.act = A; } A.pri = this.st && this.st.on ? 2.2 : 1.5;   // (his hands moving: a laugh or a look waits; a finger pointed at him does not)
    A.set(STEPS[w.step], w.u, !!(this.st && this.st.on), w); const L = a.arms[0], R = a.arms[1]; if (A.t < 0.35 || L.mode !== 'rollHand' || R.mode !== 'rollHand') return;
    // the work between his hands, drawn bigger than life so it reads across the table
    const s = STEPS[w.step], big = (a.B.handScale || 1) * 1.25, l = this.pad(L.out, 1, _b), r = this.pad(R.out, -1, _c), C = _d.copy(l).add(r).multiplyScalar(0.5); _e.copy(r).sub(l); if (_e.lengthSq() < 1e-6) return; _e.normalize();
    if (s === 'grind') { const p = _a.copy(l); for (const [m, y, f] of [[o.body, 0, 0], [o.lid, 0.0487, 1]]) { m.visible = true; m.scale.setScalar(big); m.position.copy(p); m.position.y += (y - 0.02) * big; m.quaternion.setFromAxisAngle(UP, f ? A.ph : 0); if (f) m.quaternion.multiply(_q.setFromAxisAngle(_a.set(1, 0, 0), PI)); } return; }
    const c = w.step < 4 ? 0 : w.step === 4 ? 0.35 + 0.65 * w.t : 1, g = o.paper.group; const up = s === 'lick' ? 0.012 : 0.036, bigP = big * (s === 'paper' ? 0.6 + 0.6 * w.u : 1.2); g.visible = true; g.scale.setScalar(bigP);
    // (his hands' backs are to whoever watches: drawn between the fingers nobody across the table saw the paper at all, so it stands up over the fingertips, a little to this eye)
    if (s === 'fill') { a.dv('seat', -1, 0.06, 0, _e); C.copy(l); }   // (one hand has it, level, the other pours over it)
    g.position.copy(C).add(_a.copy(v.camera.position).sub(C).normalize().multiplyScalar(0.034)); g.position.y += up; g.quaternion.setFromUnitVectors(_a.set(-1, 0, 0), _e); o.paper.set(c, w.f, w.c, s === 'twist' ? w.u : 0);
    if (s === 'fill') { o.body.visible = true; o.body.scale.setScalar(big); o.body.position.copy(r); o.body.position.y += 0.05; o.body.quaternion.setFromUnitVectors(UP, _a.copy(_e).multiplyScalar(-0.7).add(_b.set(0, this.st && this.st.on ? -0.6 : 0.9, 0)).normalize()); }
  }
  // the pads of a hand as it is drawn
  pad(o, side, out) { return out.copy(o.W).addScaledVector(o.X, 0.023 * (side > 0 ? -1 : 1)).addScaledVector(o.Y, -0.055).addScaledVector(o.Z, 0.09); }
}
void CLOTH_Y; void isJoint;
