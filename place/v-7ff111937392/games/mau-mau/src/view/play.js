// PLAYING WITH THE THINGS (the play round, 22 Dec; CONTRACT.md "Playing with things"; his "with physics everything is much more fun. that then everything becomes
// even more of a skill", "make it a little bit more satisfying to fuck with it", "My biggest concern is making it fun for people when they play multiplayer").
// Methods of things.js's Things (installed by Object.assign), as thing-uses.js's are:
//   the keys      on his first finger (finger.js): they hang and swing with his hand, the right button whirls them round it, let go of the button and they run
//                 down by themselves; let go of the keys while they whirl and they fly off the way they were going
//   the tip       a spinner at full speed and one more press of the right button: it goes up on his fingertip, and stays there as long as he keeps the finger
//                 under it with the mouse and presses again before it runs down; it falls off, and the table sees how long he had it there
//   handing over  what he holds, kept over a person a moment: his arm holds it out to him; that one takes it out of the hand with the same press as off the
//                 table (a bot does by itself); a chip out of a bowl held out to him
//   the coin      everybody watches it go up, somebody calls it in the air, the ones who had it wrong groan and the ones who had it right crow
//   the bowl      from the bowl in a hand: a flick of the wrist, a chip hops into the mouth; an empty one is picked up, looked into, and put back
//   fire          a lit lighter held over spilled rakija sets it alight for a moment
//   landings      what falls or is thrown is heard and seen to land, as hard as it lands
// Everything others must see goes through the table (engine.js acts spin, offer, tip, burn, eat); the swing of the keys and the lean of a spinner in another's hand
// are each screen's own picture.
import * as THREE from 'three';
import { ACTS, PROP_ACTS } from './acts.js';
import './play-acts.js';
import { keysInHand, keysAxis, keysSpot, tipInHand, tipSpot, ringSpot } from './finger.js';
import { keysPose } from './keys-look.js';
import { GRIPS } from './grips.js';
import { CARRY_S } from './gimmicks.js';
import { blendSign } from './youhands.js';
import { turnGeo } from './table-kit.js';
import { softTex } from './table-set.js';
import { SPIN } from './thing-uses.js';
import { patchR } from './drinks.js';
import { Drops } from './beer.js';
import { CLOTH_Y, toEven, toScreen } from '../things/table.js';
import { upOf } from '../things/world.js';
import { PLAY, DRINK } from '../engine.js';
import { t as tr } from '../i18n.js';

const V = THREE.Vector3, Q = THREE.Quaternion, PI = Math.PI, TAU = PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const dice = (seed) => { let s = (seed | 0) + 0x6d2b79f5; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const _a = new V(), _b = new V(), _c = new V(), _d = new V(), _e = new V(), _q = new Q(), UP = new V(0, 1, 0), HP = { pos: new V(), quat: new Q(), scale: 1 };

// the keys' swing: how long a pendulum they are (m), what slows them, the whirl's speed (rad/s) and how hard the button drives it, the least speed they fly off at
export const KEYS = { L: 0.075, DRAG: 1.5, WHIRL: 21, DRIVE: 60, FLY: 11, BIG: 1.6, OWN: 1.2 };   // (BIG: another's keys, drawn that much bigger so they read across the table, as his phone and his chip are; OWN: his)
// the fingertip: how fast a lean grows (1/s, squared; less the faster it spins), how long the lever is (m), how much of his finger's move the spinner goes along with, how far it
// may lean (rad) and how slow it may get (rad/s) before it falls, how a press shoves it, the wander that never lets it stand still, and the seconds in which that doubles (the longer up, the harder)
export const TIP = { GROW: [4, 13], L: 0.085, ALONG: 0.72, DRAG: 2.2, FALL: 0.82, SLOW: 16, READY: 0.82, SHOVE: 0.35, WANDER: 0.55, TIRE: 7, EASE: 0.16 };
// holding out: how long over the same person (s) and how still the mouse (ndc) before his arm goes out to him
export const OFFER = { DWELL: 0.45, STILL: 0.09 };
export const FIRE = { SECS: 2.6, DWELL: 0.18 };
export const TOSS_BOW = { T: 0.95, UP: 0.16, FLICK: 0.24, FLY: 0.4 };   // (his chip out of the bowl in his hand: the bowl up, the flick, the chip's flight)
export const HIT = { MIN: 0.55, GAP: 0.12 };   // (a landing is heard from this change of speed (m/s) on; one thing at most every GAP s)

// one swinging bunch: `phi` its angle off hanging (radians, round the finger), `w` its speed, `lag` each piece's own
const newSwing = () => ({ phi: 0, w: 0, lag: [0, 0, 0, 0], lw: [0, 0, 0, 0], open: 0, p: new V(), v: new V(), has: false, turn: 0, dir: new V(0, -1, 0) });
// a step of it. f: the finger's way, pos: where the ring hangs (m), down: the way things fall; both in one frame. Leaves S.dir, the way the keys point
export function stepSwing(S, dt, f, pos, down, on) {
  dt = Math.min(dt, 0.1); const e1 = _c.copy(down).addScaledVector(f, -down.dot(f)), gk = Math.min(1, e1.length()); if (gk < 1e-3) e1.set(1, 0, 0).addScaledVector(f, -f.x); e1.normalize(); const e2 = _d.crossVectors(f, e1);
  let ax = 0, ay = 0;
  if (S.has && dt > 1e-4) { _e.subVectors(pos, S.p).divideScalar(dt); const k = 1 - Math.exp(-dt * 22), dx = (_e.x - S.v.x) * k, dy = (_e.y - S.v.y) * k, dz = (_e.z - S.v.z) * k; S.v.x += dx; S.v.y += dy; S.v.z += dz; _e.set(dx, dy, dz).divideScalar(dt); const L = _e.length(); if (L > 30) _e.multiplyScalar(30 / L); ax = _e.dot(e1); ay = _e.dot(e2); }
  S.p.copy(pos); S.has = true;
  const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n; let acc = 0;
  for (let i = 0; i < n; i++) {
    const s = Math.sin(S.phi), c = Math.cos(S.phi); acc = -(9.81 * gk * s) / KEYS.L - (-ax * s + ay * c) / KEYS.L - KEYS.DRAG * S.w; if (on) acc += clamp((KEYS.WHIRL - S.w) * 12, -KEYS.DRIVE, KEYS.DRIVE) + (9.81 * gk * s) / KEYS.L * 0.6;
    S.w = clamp(S.w + acc * h, -34, 34); S.phi += S.w * h;
    for (let j = 0; j < 4; j++) { const kk = 260 + j * 90 + S.w * S.w * 1.5, lj = S.lag[j]; S.lw[j] += (-kk * lj - (9 + j * 2) * S.lw[j] - acc * (0.35 + 0.16 * ((j * 3) % 4))) * h; S.lag[j] = clamp(lj + S.lw[j] * h, -0.6, 0.6); if (Math.abs(S.lag[j]) >= 0.6) S.lw[j] *= -0.3; }
  }
  S.dir.copy(e1).multiplyScalar(Math.cos(S.phi)).addScaledVector(e2, Math.sin(S.phi)); return S;
}
// one step of the spinner on a fingertip. B: { x, y, vx, vy } where its middle is over the finger's tip, sideways and ahead (m); dx, dy: how far the finger went; sp: its speed, 0 .. 1
export function stepTip(B, dt, dx, dy, sp, t, seed = 0) {
  dt = Math.min(dt, 0.05); const g = TIP.GROW[1] + (TIP.GROW[0] - TIP.GROW[1]) * clamp(sp, 0, 1), k = 1 - TIP.ALONG; B.x -= dx * k; B.y -= dy * k;
  const W = TIP.WANDER * TIP.L * (1 + t / TIP.TIRE), wx = W * (Math.sin(t * 1.9 + seed) + 0.7 * Math.sin(t * 3.3 + seed * 2.1)), wy = W * (Math.cos(t * 1.6 + seed * 1.3) + 0.7 * Math.sin(t * 2.9 + seed));
  B.vx += (g * B.x + wx - TIP.DRAG * B.vx) * dt; B.vy += (g * B.y + wy - TIP.DRAG * B.vy) * dt; B.x += B.vx * dt; B.y += B.vy * dt;
  return Math.hypot(B.x, B.y) / TIP.L;   // (how far it leans, radians)
}

const mem = { gp: { S: new V(), E: new V(), W: new V(), F: new V(), X: new V(), Y: new V(), Z: new V() }, sp: new V(), z: new V(), y: new V(), pt: new V(), w: new V(), n: new V(), hint: new V(0.5, -1, 0.1) };
const pretend = { pos: new V(), quat: new Q(), scale: 1 }, pretend2 = { pos: new V(), quat: new Q(), scale: 1 };

// one tongue of the rakija's fire: a blue skirt, orange, yellow, a near white heart, one in the other (drawn over what is behind, not added to it: added onto the red cloth it was a pink cone)
let TONGUE = null, FIRE_MAT = null;
function tongue(i) {
  if (!TONGUE) {
    const pos = [], col = [], c = new THREE.Color(), d = new THREE.Color();
    for (const [r, h, lo, hi, y] of [[0.026, 0.085, 0xff5a08, 0xff8a10, 0], [0.0195, 0.064, 0xffa012, 0xffc428, 0.001], [0.0115, 0.04, 0xffe070, 0xfff6c8, 0.002], [0.029, 0.015, 0x2f62ff, 0x6a9cff, 0]]) {
      const pts = []; for (let k = 0; k <= 9; k++) { const u = k / 9; pts.push([Math.max(0.0001, r * Math.pow(Math.sin(PI * Math.pow(u, 0.55)), 0.85)), y + h * u]); }
      const g = turnGeo(pts, 10, 3).toNonIndexed(), p = g.attributes.position; for (let k = 0; k < p.count; k++) { pos.push(p.getX(k) + 0.012 * Math.pow(p.getY(k) / 0.085, 2), p.getY(k), p.getZ(k)); c.setHex(lo).lerp(d.setHex(hi), clamp((p.getY(k) - y) / h, 0, 1)); col.push(c.r, c.g, c.b); }
    }
    TONGUE = new THREE.BufferGeometry(); TONGUE.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); TONGUE.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    FIRE_MAT = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.86, depthWrite: false, toneMapped: false });
  }
  const m = new THREE.Mesh(TONGUE, FIRE_MAT); m.renderOrder = 6 + i; return m;
}
export const playMethods = {
  playInit(T) { T.sw = T.kind === 'keys' ? newSwing() : null; T.offer = -1; T.tip = null; T.hitV = null; T.hitAt = -9; },
  drops() { const gm = this.gm, v = this.v; if (!gm) return null; if (!gm.drops && v.scene) gm.drops = new Drops(v.scene); return gm.drops; },
  // ------------------------------------------------------------------------------------------------ the table's word
  // (before the other events of a thing; true: it was all this module's)
  playEvent(ev, T, mine) {
    const v = this.v;
    if (ev.secs != null) this.tipOver(T, ev);
    if (ev.act === 'offer') { this.offerSet(T, ev.on ? ev.target : -1, ev.by); return T.kind !== 'joint'; }   // (a joint: his arm and his words are joint.js's)
    if (ev.act === 'tip') { if (ev.on) this.tipUp(T, ev.by, 0); return true; }
    if (ev.act === 'burn') { this.fireAt(ev); return true; }
    if (ev.act === 'toss') { this.coinWatch(T, ev); return false; }
    if (ev.act === 'take' || ev.act === 'put' || ev.act === 'throw') {
      if (ev.act === 'take' && ev.from >= 0) this.handedOver(T, ev);
      this.offerSet(T, -1, -1); T.tip = null; this.tipActEnd(T);
    }
    void v; void mine; return false;
  },
  playSnap(T, st) {   // (a friend who came in later sees what is held out, and a spinner on a fingertip)
    if (this.mine && this.mine.id === T.id) return;
    const to = st.offer != null && st.by >= 0 ? st.offer : -1; if (to !== T.offer) this.offerSet(T, to, st.by);
    if (st.tip != null && !T.tip && T.by >= 0) this.tipUp(T, T.by, st.tip); else if (st.tip == null && T.tip) { T.tip = null; this.tipActEnd(T); }
  },
  // an act of somebody's for as long as something goes on: started when his arm is free of a bigger one, ended by stop(). Kept on T[key]
  keepAct(T, key, seat, make) {
    const a = seat >= 0 && seat !== this.v.you ? this.v.actors[seat] : null; let A = T[key];
    if (A && (!a || A.a !== a || a.act !== A || A.ended)) { if (A.stop && a && a.act === A) A.stop(); A = T[key] = null; }
    if (a && !A && !a.task) { const c = a.act; if (!c || c.ended || (c.pri || 0) < 2.5 || c.t >= c.dur - 0.4) { A = T[key] = make(a); a.act = A; A.pri = 2.5; } }
    return A;
  },
  dropAct(T, key) { const A = T[key]; T[key] = null; if (A && A.stop && A.a.act === A) A.stop(); },
  watchers(but = []) { return this.v.actors.filter((w) => w && !but.includes(w.seat) && !w.task && (!w.act || w.act.ended || (w.act.pri || 0) < 1)); },
  // ------------------------------------------------------------------------------------------------ on one finger: his own hand (gimmicks.js SETUPS.carry asks first)
  onFinger(M) { return !!M && (this.list[M.id].kind === 'keys' || !!(M.tip || M.tipK > 0)); },
  // the hand with the first finger at the mouse and the thing on it. True when it did the frame (false: the carry goes on as always)
  fingerCarry(g, o, P, ax) {
    const M = this.mine; if (!M || P.e !== M.e) return false; const T = this.list[M.id], v = this.v, dt = clamp(g.T - (P.fT ?? g.T), 0, 0.1); P.fT = g.T;
    const keys = T.kind === 'keys'; if (!keys && !(M.tip || M.tipK > 0)) return false;
    const m = mem, gp = m.gp, yh = v.youHands; if (!yh) return false;
    if (!keys) M.tipK = clamp((M.tipK || 0) + (M.tip ? dt : -dt) / TIP.EASE, 0, 1);
    // the finger: for the keys out over the table and across, so they hang clear of his fist and whirl face on; for the tip straight up
    if (keys) { m.z.copy(ax.fw).multiplyScalar(0.42).addScaledVector(ax.rt, -0.88).addScaledVector(ax.up, 0.22).normalize(); m.y.copy(ax.up).addScaledVector(ax.fw, 0.15); ringSpot(m.sp); m.pt.copy(o.F).addScaledVector(ax.up, 0.085); }
    else { m.z.copy(ax.up).addScaledVector(ax.fw, 0.12).addScaledVector(ax.rt, -0.05).normalize(); m.y.copy(ax.fw).negate().addScaledVector(ax.rt, 0.5); tipSpot(m.sp); m.pt.copy(o.F).addScaledVector(ax.up, 0.05); }
    m.y.addScaledVector(m.z, -m.y.dot(m.z)).normalize();
    const X = _a.crossVectors(m.y, m.z).normalize(); m.w.copy(m.pt).addScaledVector(X, -m.sp.x).addScaledVector(m.y, -m.sp.y).addScaledVector(m.z, -m.sp.z);
    for (let i = 0; i < 3; i++) { g.poseFrom(gp, { W: m.w, Zd: m.z, Yd: m.y, hint: m.hint, wrist: 1.0 }, yh); _b.copy(gp.W).addScaledVector(gp.X, m.sp.x).addScaledVector(gp.Y, m.sp.y).addScaledVector(gp.Z, m.sp.z).sub(m.pt); if (_b.lengthSq() < 1e-8) break; m.w.sub(_b); }
    blendSign(o, gp, 1, 1.02);
    let out;
    if (keys) {
      const S = T.sw; keysAxis(o.X, o.Y, o.Z, _a); keysSpot(o.X, o.Y, o.Z, o.W, 1, _b); stepSwing(S, dt, _a, m.w.copy(_b).multiplyScalar(1.6), m.n.copy(ax.up).negate(), !!M.spinOn); S.open = Math.min(1, S.open + dt / 0.12);
      out = keysInHand(o.X, o.Y, o.Z, o.W, 1, S.dir, pretend, KEYS.OWN); P.shape = 'g:keys';
    } else {
      const B = M.tip || M.tipLast; m.n.copy(ax.up); if (B) m.n.addScaledVector(ax.rt, Math.tan(clamp(B.x / TIP.L, -1, 1))).addScaledVector(ax.fw, Math.tan(clamp(B.y / TIP.L, -1, 1))); m.n.normalize();
      out = tipInHand(o.X, o.Y, o.Z, o.W, 1, m.n, pretend); P.shape = 'g:tip';
      M.fing = (M.fing || new V()).copy(o.W).addScaledVector(o.X, m.sp.x).addScaledVector(o.Y, m.sp.y).addScaledVector(o.Z, m.sp.z); M.fx = M.fing.dot(ax.rt) * 1.6; M.fy = M.fing.dot(ax.fw) * 1.6;
      const k = sm(0, 1, M.tipK); out.pos.addScaledVector(ax.up, 0.03 * Math.sin(k * PI) * (M.tip ? 1 : 0));   // (it hops up onto the finger)
    }
    g.setCarried(P, out.pos, out.quat, out.scale); P.mini.copy(out.pos); P.up = P.up || new V(0, 1, 0); return true;
  },
  // ------------------------------------------------------------------------------------------------ the keys and the tip in somebody else's hand (things.js place)
  fingerHeld(T, a, o, hs, dt, out) {
    if (T.kind === 'keys') { const S = T.sw; keysAxis(o.X, o.Y, o.Z, _a); keysSpot(o.X, o.Y, o.Z, o.W, hs, _b); stepSwing(S, dt, _a, _b, _e.set(0, -1, 0).clone(), !!(T.use && T.use.on)); S.open = Math.min(1, S.open + dt / 0.12); keysInHand(o.X, o.Y, o.Z, o.W, hs, S.dir, out, KEYS.BIG); return 'g:keys'; }
    if (T.tip && T.kind === 'spinner') { const L = this.tipLean(T); a.dv('seat', L.x, 1, L.y + 0.42, _a).normalize();   // (its face tipped to the table a little, or from any other seat it is a blue line)
      tipInHand(o.X, o.Y, o.Z, o.W, hs, _a, out); return 'g:tip'; }
    return null;
  },
  // how a spinner on another's finger leans: a wander of its own, wilder as it runs down (each screen's picture; when it falls is the table's)
  tipLean(T) { const t = this.v.T - T.tip.t0, w = T.use ? T.use.w / SPIN.MAX : 1, k = 0.1 + 0.3 * (1 - w); return (T.tip.L || (T.tip.L = { x: 0, y: 0 }), T.tip.L.x = k * (Math.sin(t * 2.1 + T.tip.s) + 0.5 * Math.sin(t * 4.3)), T.tip.L.y = k * (Math.cos(t * 1.7 + T.tip.s) + 0.5 * Math.sin(t * 3.7 + 1)), T.tip.L); },
  // his keys let go while they whirl: they go off the way they were going (true: thrown)
  keysReady(T) { return !!T.sw && Math.abs(T.sw.w) >= KEYS.FLY; },
  keysFly(M, ndc) {
    const T = this.list[M.id], S = T && T.sw; if (!S || Math.abs(S.w) < KEYS.FLY) return false; const v = this.v, P = this.gm.cur; if (!P || !P.mini) return false;
    // (the way the bunch is going: across the finger, at right angles to where it points; in the world, off the camera's own frame)
    keysAxis(mem.gp.X, mem.gp.Y, mem.gp.Z, _a); _b.crossVectors(_a, S.dir).multiplyScalar(Math.sign(S.w)).transformDirection(v.camera.matrixWorld); const w = this.heldWorld(P, {}), c = Math.hypot(w.x, w.z) || 1;
    _b.y = 0; _b.x -= w.x / c * 0.6; _b.z -= w.z / c * 0.6; const L = _b.length(); if (L < 1e-3) return false; _b.divideScalar(L); const d = 0.35 + 0.03 * Math.abs(S.w), x = w.x + _b.x * d, z = w.z + _b.z * d, r = Math.hypot(x, z), e = toEven(x, z, this.E, this.screenAngles());
    this.log.push({ T: v.T, mine: 'fly', id: M.id, w: +S.w.toFixed(1) }); return this.throwAt(ndc, -1, { to: [+e.x.toFixed(3), r < this.TR - 0.02 ? CLOTH_Y : 0, +e.z.toFixed(3)] });
  },
  // ------------------------------------------------------------------------------------------------ the spinner on his fingertip
  tipReady(M) { const T = this.list[M.id]; return T.kind === 'spinner' && M.state === 'held' && !M.tip && !M.spinOn && T.use.w >= SPIN.MAX * TIP.READY; },
  tipStart(M) {
    const v = this.v, T = this.list[M.id]; M.tip = { x: 0.004, y: 0.003, vx: 0, vy: 0, t0: v.T, s: (v.T * 7.3) % TAU }; M.tipLast = null; M.fx0 = null; T.tip = { t0: v.T, s: M.tip.s, by: v.you };
    v.onIntent({ type: 'thing', act: 'tip', id: M.id, on: true }); this.log.push({ T: v.T, mine: 'tip', id: M.id }); this.sfx('coin_flip', { gain: 0.35, pitch: 1.5 }); return true;
  },
  tipStep(M, dt) {
    const B = M.tip, T = this.list[M.id], v = this.v; if (!B || M.fx == null) return;
    const dx = M.fx0 == null ? 0 : clamp(M.fx - M.fx0, -0.25, 0.25), dy = M.fx0 == null ? 0 : clamp(M.fy - M.fy0, -0.25, 0.25); M.fx0 = M.fx; M.fy0 = M.fy;
    const lean = stepTip(B, dt, dx, dy, T.use.w / SPIN.MAX, v.T - B.t0, B.s); B.max = Math.max(B.max || 0, lean);
    if (lean > TIP.FALL || T.use.w < TIP.SLOW) { this.log.push({ T: v.T, mine: 'tipFall', id: M.id, secs: +(v.T - B.t0).toFixed(2), why: lean > TIP.FALL ? 'lean' : 'slow' }); M.tipLast = B; this.throwAt(v.hand ? v.hand.mouse.clone() : new THREE.Vector2(), -1, { drop: true }); M.tip = null; }
  },
  // on every screen: up on somebody's finger; off it (how long it was there), and what the table makes of it
  tipUp(T, by, since) { if (this.mine && this.mine.id === T.id) return; T.tip = { t0: this.v.T - since, s: (T.id.length + by * 2.3) % TAU, by }; this.dropAct(T, 'showAct'); },
  tipActEnd(T) { this.dropAct(T, 'tipAct'); },
  tipOver(T, ev) {
    const v = this.v, s = ev.secs, R = v.reactions, fell = ev.act === 'throw'; this.log.push({ T: v.T, ev: 'tipOver', id: T.id, by: ev.by, secs: s }); if (s < 0.4) return;
    this.best = Math.max(this.best || 0, s);
    this.popWord(T, s.toFixed(1).replace('.', tr('GLAVA') === 'GLAVA' ? ',' : '.') + ' s', s >= 8 ? '#ffd24a' : '#fff2c0');
    if (!R || !this.gm) return; const L = this.watchers([ev.by]); let i = 0;
    for (const w of L) { const k = i++; this.gm.later(0.25 + 0.14 * k, () => { try { if (s >= 8) R.play(w, k % 2 ? 'thumbs' : 'nodAlong', { size: 1, target: ev.by, seed: 5 + k }, 1.2); else if (fell && k < 2) R.play(w, 'watch', { size: s < 3 ? 2 : 1, target: ev.by, seed: 9 + k }, 1.2); } catch { /* no act */ } }); }
  },
  // a word that pops over a thing on every screen (thing-uses.js draws the coin's side the same way)
  popWord(T, word, col) { this.coinPop(T, null, word, col); },
  // ------------------------------------------------------------------------------------------------ handing over
  offerSet(T, to, by) { if (T.offer === to) return; T.offer = to; if (to < 0) this.dropAct(T, 'offerAct'); else { const a = to !== this.v.you ? this.v.actors[to] : null, v = this.v; if (a && !a.human && by !== to) this.gm && this.gm.later(0.35, () => { if (T.offer !== to || a.task || (a.act && !a.act.ended && (a.act.pri || 0) >= 2.5)) return; const act = PROP_ACTS.reach.make(a, { from: by, dur: 1.2, pt: () => this.heldAt(T, _e.clone()), seed: 3 }); a.act = act; act.pri = 2.4; }); void v; } },
  // (where it is in the hand that holds it: its middle, world)
  heldAt(T, out) { const g = T.e.group; if (this.mine && this.mine.id === T.id) { const p = this.fistPoint(); if (!p) return null; out.set(T.e.home.x, T.e.home.y + T.K.h * 0.5, T.e.home.z); return out; } return out.copy(g.position).addScaledVector(_a.set(0, 1, 0).applyQuaternion(g.quaternion), T.K.h * 0.5 * (T.drawn.s || 1)); },
  // may he take (or eat from) this one though another holds it? It is held out to him
  offeredMe(T) { return !!T && T.by >= 0 && T.by !== this.v.you && (T.kind === 'joint' || T.offer === this.v.you); },   // (a joint he may take out of anybody's hand)
  offerStep(M) {
    const v = this.v, T = this.list[M.id], h = v.hand, gm = this.gm; if (!h || !gm) return;
    const busy = M.state !== 'held' || !this.press || M.drink || M.pour || M.raise || M.tip || T.kind === 'phone' || M.meet, seat = busy ? -1 : this.over();
    const O = M.of || (M.of = { seat: -1, t: 0, x: 0, y: 0 }), m = h.mouse;
    if (O.seat !== seat || (M.offer == null && Math.hypot(m.x - O.x, m.y - O.y) > OFFER.STILL)) { O.seat = seat; O.t = v.T; O.x = m.x; O.y = m.y; }
    if (M.offer != null && M.offer !== seat) { M.offer = null; T.offer = -1; if (M.state === 'held') v.onIntent({ type: 'thing', act: 'offer', id: M.id, on: false }); this.log.push({ T: v.T, mine: 'offerOff', id: M.id }); }
    if (M.offer == null && seat >= 0 && v.T - O.t > OFFER.DWELL) { M.offer = seat; this.offerSet(T, seat, v.you); v.onIntent({ type: 'thing', act: 'offer', id: M.id, on: true, target: seat }); this.log.push({ T: v.T, mine: 'offer', id: M.id, to: seat, hand: true }); }
  },
  // it went out of one hand into another: his is empty, the other's face
  handedOver(T, ev) {
    const v = this.v; this.log.push({ T: v.T, ev: 'handed', id: T.id, from: ev.from, to: ev.by });
    if (this.mine && this.mine.id === T.id && ev.by !== v.you) { this.press = null; this.mine.offer = null; this.drop(false); if (this.gm) this.gm.aimed = -1; }
    this.sfx(T.kind === 'glass' ? 'glass_down' : 'coin_flip', { gain: 0.25, pitch: 1.2, pan: this.panOf(ev.by) });
    const a = ev.by !== v.you ? v.actors[ev.by] : null; if (a) this.gm.later(0.15, () => { try { a.look('seat', ev.from, 1.1, 0.5); } catch { /* gone */ } });
  },
  // ------------------------------------------------------------------------------------------------ the coin is the table's
  // who calls it (the engine's `call` and `vs`), and which way everybody else has it: a hash of the toss, the same on every screen
  coinWatch(T, ev) {
    const v = this.v, R = v.reactions, gm = this.gm; if (!R || !gm) return; const r = dice((ev.k || 1) ^ 0x2f1), W = T.watch = { by: ev.by, side: ev.side, vs: ev.vs ?? -1, call: ev.call || 'pismo', has: {} };
    const other = W.call === 'pismo' ? 'glava' : 'pismo';
    for (let s = 0; s < v.n; s++) { const x = r(); W.has[s] = s === W.vs ? W.call : s === ev.by ? other : x < 0.5 ? 'glava' : 'pismo'; }
    const at = () => (T.e.group && T.e.group.visible ? _e.copy(T.e.group.position).clone() : null);
    let i = 0; for (const w of this.watchers([])) { if (w.pointAt >= 0 || (v.snap && v.snap.seats && v.snap.seats.some((q) => q && q.pointing === w.seat))) continue;   // (pointed at: his head is the pointer's)
      const k = i++; const act = PROP_ACTS.root.make(w, { pt: at, dur: 2.75, delay: 0.05 + 0.06 * k, hope: 0.3 + 0.7 * r(), seed: 11 + k }); w.act = act; act.pri = 1.3; act.coin = W; }
    const c = W.vs >= 0 && W.vs !== v.you ? v.actors[W.vs] : null; if (c && !c.human) gm.later(0.3, () => R.say(c, null, 1, { force: true }, Math.random, 1, tr(W.call === 'pismo' ? 'PISMO' : 'GLAVA') + '!'));
    // it lies still (toss.js: 1.7 s and a breath): right or wrong
    gm.later(2.0, () => {
      if (T.watch !== W) return; let j = 0;
      for (const w of v.actors) {
        if (!w || w.task || (w.act && !w.act.ended && w.act.coin !== W && (w.act.pri || 0) >= 1.3)) continue;
        const won = W.has[w.seat] === W.side, big = w.seat === W.vs || w.seat === W.by, k = j++, foe = w.seat === W.vs ? W.by : W.vs >= 0 ? W.vs : W.by, q = dice((ev.k || 1) + w.seat * 977)();
        gm.later(0.05 * k + 0.12 * q, () => { try { if (won) R.play(w, big ? 'gloat' : q < 0.5 ? 'thumbs' : 'watch', { size: 1, target: foe === w.seat ? -1 : foe, seed: 21 + k }, big ? 1.8 : 1.4); else R.play(w, big || q < 0.6 ? 'groan' : 'fret', { size: 1, target: -1, seed: 31 + k }, big ? 1.8 : 1.4); } catch { /* no act */ } });
      }
      this.log.push({ T: v.T, ev: 'called', id: T.id, call: W.call, vs: W.vs, side: W.side }); 
    });
  },
  // ------------------------------------------------------------------------------------------------ the bowl
  // a chip out of the bowl in his own hand: the bowl comes up, a flick, the chip hops into his mouth (gimmicks.js's carry reads M.eat)
  bowlFlick(M, sad) {
    const v = this.v, gm = this.gm; M.eat = { t0: v.T, sad }; if (sad) { this.sfx('gl_tick', { gain: 0.5, pitch: 0.5 }); return; }
    gm.later(TOSS_BOW.FLICK, () => {
      const P = gm.cur; if (!P || P.e !== M.e || !P.mini) return; const cam = v.camera, p0 = gm.fromMini(_a.copy(P.mini).addScaledVector(gm._up || UP, 0.055), new V()), p1 = cam.position.clone().addScaledVector(_b.set(0, 0, -1).applyQuaternion(cam.quaternion), 0.2).addScaledVector(_b.set(0, 1, 0).applyQuaternion(cam.quaternion), -0.13);
      gm.seed(p0, p1, TOSS_BOW.FLY, () => {}); for (const [t, k] of [[TOSS_BOW.FLY, 0], [TOSS_BOW.FLY + 0.17, 1], [TOSS_BOW.FLY + 0.36, 2]]) gm.later(t, () => gm.sfx('gl_crunch', { gain: 0.95 - 0.15 * k, pitch: 1 + 0.08 * k, seat: v.you }));
    });
  },
  // his bowl's own hand while that goes on: how far up it is (0 .. 1), the flick, the way it tips to him; null when it is over
  bowlUp(M) {
    const E = M && M.eat; if (!E) return null; const t = this.v.T - E.t0, D = E.sad ? 1.5 : TOSS_BOW.T; if (t >= D) { M.eat = null; return null; }
    const up = sm(0, TOSS_BOW.UP, t) * (1 - sm(D - 0.25, D, t)); return { up, flick: E.sad ? 0 : Math.sin(clamp((t - 0.16) / 0.2, 0, 1) * PI) - 0.35 * Math.sin(clamp((t - 0.08) / 0.1, 0, 1) * PI), sad: !!E.sad, t };
  },
  // somebody else's: his act, the chip off his bowl to his mouth, the crunch as it gets there
  bowlFlickOf(a, ev) {
    const v = this.v, gm = this.gm, pan = this.panOf(ev.by), T = this.list.bowl, cur = a.act;
    if (a.task || (cur && !cur.ended && (cur.pri || 0) > 2 && cur.t < cur.dur - 0.4)) return false;
    if (ev.none) { const act = PROP_ACTS.bowlToss.make(a, { gesture: !!a.human, sad: true, seed: 1 }); a.act = act; act.pri = 2.2; return true; }
    const act = PROP_ACTS.bowlToss.make(a, { gesture: !!a.human, seed: (ev.t * 1000) | 0 }); a.act = act; act.pri = 2.2;
    gm.later(0.42, () => { if (a.act !== act || T.by !== ev.by) return; const p0 = this.footOf('bowl', new V()); p0.y += 0.08; gm.seed(p0, gm.mouthOf(a, new V(), _c).clone(), 0.32, () => {}); });
    for (const t of [0.76, 0.95, 1.18]) gm.later(t, () => this.sfx('gl_crunch', { gain: 0.6, pan, pitch: 0.95 + 0.1 * Math.random(), seat: ev.by })); void v; return true;
  },
  // somebody looks into the empty bowl on the table: he picks it up, tips it to his face, and puts it back where it stood (a hold of the picture only: the table's bowl never left)
  bowlLook(a, ev) {
    const T = this.list.bowl, foot = this.footOf('bowl', new V()); if (!foot || T.look || a.task) return false; const cur = a.act; if (cur && !cur.ended && (cur.pri || 0) > 1 && cur.t < cur.dur - 0.4) return false;
    const sh = a.k.sh[1]; if (Math.hypot(sh.x - foot.x, sh.z - foot.z) > a.B.reach * 1.05) return false;
    const act = PROP_ACTS.drinkHold.make(a, { bottle: foot.clone(), grip: 'bowl', gesture: !!a.human, sad: true, grab: true, seed: 1 }); a.act = act; act.pri = 1.6; T.look = { a, act }; this.gm.later(1.7, () => act.stop()); void ev; return true;
  },
  // (things.js place asks) who has the bowl up in that look now, or null
  lookHolder(T) { const L = T.look; if (!L) return null; if (L.act.ended || L.a.act !== L.act) { T.look = null; T.blendT = 0; return null; } const A = L.a.arms[1]; return A.mode === 'swig' && L.act.t > 0.5 && (L.act.stopAt < 0 || L.act.t < L.act.stopAt + 0.42) ? L.a : null; },
  // ------------------------------------------------------------------------------------------------ fire
  // the wet patch of rakija under the mouse while his lighter burns ([x, z] even, its radius), or null; his flame goes down to it and it catches
  burnSpot() {
    const v = this.v, h = v.hand; if (!h) return null; const c = this.cursorCloth(h.mouse, _a); if (!c || Math.hypot(c.x, c.z) > this.TR) return null; const e = toEven(c.x, c.z, this.E, this.screenAngles()); let best = null, bd = 9;
    for (const q of this.drinks.spills || []) { if (q[2] < PLAY.BURN_MIN) continue; const d = Math.hypot(q[0] - e.x, q[1] - e.z) - patchR(q[2]); if (d < 0.02 && d < bd) { bd = d; best = q; } } return best;
  },
  burnStep(M) {
    M.over = null; if (!M.flameOn || M.state !== 'held') { M.burnT = null; return; } const q = this.burnSpot(); M.over = q; if (!q) { M.burnT = null; return; }
    if (M.burnT == null) M.burnT = this.v.T; if (this.v.T - M.burnT > FIRE.DWELL && this.v.T - (M.burnAsk || -9) > 0.8) { M.burnAsk = this.v.T; this.v.onIntent({ type: 'thing', act: 'burn', id: M.id, at: [+q[0].toFixed(3), CLOTH_Y, +q[1].toFixed(3)] }); this.log.push({ T: this.v.T, mine: 'burn', at: [q[0], q[1]] }); }
  },
  fireAt(ev) {
    const v = this.v, R = v.reactions, gm = this.gm; this.log.push({ T: v.T, ev: 'fire', by: ev.by, a: ev.a, at: ev.at }); if (!v.scene || !gm) return;
    const F = { t0: v.T, at: ev.at, r: Math.min(0.13, patchR(ev.a)), acc: 0, fl: [], g: new THREE.Group() }, n = 6;
    for (let i = 0; i < n; i++) { const f = tongue(i), t = i * 2.4, r = F.r * 0.75 * Math.sqrt(i / n); f.position.set(Math.sin(t) * r, 0.002, Math.cos(t) * r); f.big = (0.75 + 0.5 * (1 - i / n)) * (0.7 + 0.5 * Math.min(1, F.r / 0.09)); f.ph = i * 1.7; F.g.add(f); F.fl.push(f); }
    const pool = new THREE.Mesh(new THREE.CircleGeometry(1, 24).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: softTex(), color: 0xff8a30, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); pool.scale.setScalar(F.r * 3.2); pool.position.y = 0.0016; F.g.add(pool); F.pool = pool;
    this.rootObj().add(F.g); (this.fires || (this.fires = [])).push(F); this.sfx('lighter_on', { gain: 1, pitch: 0.6 });
    const c = toScreen(ev.at[0], ev.at[1], this.E, this.screenAngles()), p = new V(c.x, CLOTH_Y + 0.05, c.z); let k = 0;
    if (R) for (const w of this.watchers([ev.by])) { const near = Math.hypot(w.k.hc.x - c.x, w.k.hc.z - c.z) < 0.62, j = k++; gm.later(0.1 + 0.07 * j, () => { try { if (near) R.play(w, 'gasp', { size: 1, target: ev.by, seed: 3 + j }, 1.8); else w.look('point', -1, 2, 0.6, p); } catch { /* no act */ } }); if (!near && j % 2) gm.later(1.0, () => { try { R.play(w, 'watch', { size: 1, target: ev.by, seed: 5 }, 1.2); } catch { /* none */ } }); }
  },
  fireStep(dt) {
    const L = this.fires; if (!L || !L.length) return; const v = this.v, A = this.screenAngles();
    for (let i = L.length - 1; i >= 0; i--) {
      const F = L[i], t = v.T - F.t0; if (t > FIRE.SECS) { this.fireEnd(F); L.splice(i, 1); continue; } const c = toScreen(F.at[0], F.at[1], this.E, A), k = sm(0, 0.18, t) * (1 - sm(FIRE.SECS - 0.9, FIRE.SECS, t)); F.g.position.set(c.x, CLOTH_Y, c.z);
      for (const f of F.fl) { const T = v.T + f.ph, b = f.big * k; f.visible = k > 0.02; f.scale.set(b * (1 + 0.1 * Math.sin(T * 19)), b * (0.86 + 0.2 * Math.sin(T * 13) + 0.12 * Math.sin(T * 31)), b * (1 + 0.1 * Math.sin(T * 23))); f.rotation.set(0.12 * Math.sin(T * 9), T * 0.7, 0.14 * Math.sin(T * 11)); } F.pool.material.opacity = 0.5 * k * (0.85 + 0.15 * Math.sin(v.T * 23));
      F.acc += dt * 16 * k; const n = Math.floor(F.acc); if (n > 0 && this.gm && this.gm.smoke) { F.acc -= n; _a.set(c.x, CLOTH_Y + 0.07, c.z); this.gm.smoke.emit(_a, UP, n, { speed: 0.35, spread: 0.5, life: 0.7, small: 0.02, big: 0.05, alpha: 0.5, up: 0.4, drag: 0.8, fade: 0.3, tint: [1, 0.55, 0.2], stagger: 0.02, jit: F.r }); }
    }
  },
  fireEnd(F) { F.g.removeFromParent();  F.pool.geometry.dispose(); F.pool.material.dispose(); },
  // ------------------------------------------------------------------------------------------------ landings
  // a thrown glass with rakija in it, on the one it hit: it goes over him (the event's `wet`)
  soaked(ev) {
    const v = this.v, R = v.reactions, a = v.actors[ev.seat], gm = this.gm; if (!gm) return; const D = this.drops(), T = this.list[ev.id]; this.log.push({ T: v.T, ev: 'soaked', id: ev.id, seat: ev.seat, by: ev.by, wet: ev.wet });
    const p = ev.seat === v.you ? v.camera.position.clone() : a ? a.k.hc.clone() : null; if (!p) return; _b.copy(p).sub(T.e.group.position).setY(0).normalize(); if (ev.seat === v.you) p.addScaledVector(_c.set(0, 0, -1).applyQuaternion(v.camera.quaternion), 0.35); else p.addScaledVector(_b, -0.09);
    if (D) D.burst(p, _b, Math.round(18 + 70 * Math.min(1, ev.wet)));
    if (ev.seat === v.you) { if (gm.beerScreen) gm.beerScreen(); if (v.kick) v.kick(0.9); return; }
    if (a && R) { try { R.play(a, 'drenched', { target: ev.by, gesture: false }, 3.0); } catch { /* no act */ } a.wet = v.T; const L = this.watchers([ev.seat, ev.by]); if (L.length) gm.later(0.5, () => { try { R.play(L[0], 'watch', { size: 2, target: ev.seat }, 1.2); } catch { /* none */ } }); }
  },
  // every thing out of a hand: its speed on this screen, and the moment it is stopped. The same on every screen (each sees the same path)
  hitsStep(dt) {
    if (!(dt > 1e-4)) return; const v = this.v;
    for (const id in this.list) {
      const T = this.list[id], g = T.e.group; if (T.by >= 0 || !T.drawn.ok || T.tossP || T.e.flying || (this.mine && this.mine.id === id)) { T.hitV = null; continue; }
      const H = T.hitV || (T.hitV = { p: g.position.clone(), v: new V(), n: 0 }); _a.subVectors(g.position, H.p).divideScalar(dt); H.p.copy(g.position); if (H.n++ < 2 || T.blendT < 0.3) { H.v.copy(_a); continue; }
      const was = H.v.length(), dv = _b.subVectors(_a, H.v).length(); H.v.copy(_a); if (was < HIT.MIN || dv < HIT.MIN || dv > 40 || v.T - T.hitAt < HIT.GAP) continue; T.hitAt = v.T; this.landed(T, Math.min(1, dv / 4), g.position);
    }
  },
  landed(T, k, p) {
    const pan = clamp(p.x * 0.6, -0.8, 0.8), grass = p.y < 0.4, g = (grass ? 0.45 : 1) * (0.3 + 0.7 * k); this.log.push({ T: this.v.T, ev: 'hit', id: T.id, k: +k.toFixed(2) });
    const heavy = T.kind === 'glass' || T.K.mass > 0.4, dist = this.v.camera ? this.v.camera.position.distanceTo(p) : 0;   // (the heavy ones are heard by the table's ear, src/table-ear.js: how hard, how full; here the small ones)
    if (!heavy) this.sfx('coin_land', { gain: (T.kind === 'keys' ? 1 : 0.6) * g, pitch: T.kind === 'keys' ? 1.25 : T.kind === 'coin' ? 1 : 0.7, pan, dist, hit: k }); else if (!this.v.ear) this.sfx(T.kind === 'glass' ? 'glass_down' : 'bottle_down', { gain: 1.2 * g, pan });
    if (T.kind === 'keys' && !grass) this.gm.later(0.05, () => this.sfx('coin_land', { gain: 0.5 * g, pitch: 1.5, pan, dist }));
    if (T.kind === 'keys' && T.sw) for (let j = 0; j < 4; j++) T.sw.lw[j] += (j % 2 ? 1 : -1) * 4 * k;
    if (!this.gm || !this.gm.smoke) return; if (grass) { this.gm.smoke.emit(_c.copy(p).setY(0.03), UP, 4 + Math.round(6 * k), { speed: 0.9, spread: 1.4, life: 0.5, small: 0.01, big: 0.018, alpha: 0.9, up: -6, drag: 0.4, fade: 0.6, tint: [0.25, 0.5, 0.16], stagger: 0.01, jit: 0.03 }); }
    else if (k > 0.35) this.gm.smoke.emit(_c.copy(p).setY(CLOTH_Y + 0.012), UP, 5, { speed: 0.25, spread: 1.6, life: 0.45, small: 0.02, big: 0.06 + 0.05 * k, alpha: 0.16 * k + 0.05, up: 0.05, drag: 2.5, tint: [0.95, 0.9, 0.85], stagger: 0.01, jit: 0.02 });
    if (T.kind === 'radio' && k > 0.3 && this.gm.radioJolt) this.gm.radioJolt(k);
  },
  // ------------------------------------------------------------------------------------------------ every frame
  playStep(dt) {
    const v = this.v, M = this.mine;
    if (M) { this.offerStep(M); this.burnStep(M); if (M.tip) this.tipStep(M, dt); }
    for (const id in this.list) {
      const T = this.list[id], held = T.by >= 0 && T.by !== v.you && !(T.grabUntil > v.T);
      if (T.kind === 'keys') { const S = T.sw; if (!held && !(M && M.id === id)) { S.open = Math.max(0, S.open - dt / 0.16); S.has = false; S.w *= Math.exp(-dt * 6); S.phi *= Math.exp(-dt * 8); for (let j = 0; j < 4; j++) { S.lag[j] *= Math.exp(-dt * 7); S.lw[j] *= Math.exp(-dt * 7); } } keysPose(T.e.group, S.open, S.lag); this.jingle(T, dt); }
      if (T.kind === 'keys') { if (held && (T.use.on || !v.actors[T.by].human) && T.offer < 0) this.keepAct(T, 'showAct', T.by, (a) => PROP_ACTS.keysHold.make(a, { gesture: !!a.human, seed: 5, ang: () => (T.use.on ? T.sw.phi : null) })); else if (T.showAct) this.dropAct(T, 'showAct'); }   // (a friend's own hand holds them where his mouse is till he whirls them)
      if (T.offer >= 0 && held && !T.tip && T.kind !== 'joint') this.keepAct(T, 'offerAct', T.by, (a) => PROP_ACTS.handOut.make(a, { to: T.offer, grip: T.kind === 'glass' ? 'glassBase' : T.kind, gesture: !!a.human, seed: 7 })); else if (T.offerAct) this.dropAct(T, 'offerAct');
      if (T.kind === 'spinner' && T.tip && held) this.keepAct(T, 'tipAct', T.by, (a) => PROP_ACTS.tipHold.make(a, { gesture: !!a.human, seed: 7, lean: () => (T.tip ? this.tipLean(T) : null), pt: () => T.e.group.position })); 
    }
    this.fireStep(dt); this.hitsStep(dt);
  },
  // the keys are heard: a clink each time round while they whirl, one when they swing hard
  jingle(T, dt) { const S = T.sw; if (S.open < 0.5) return; S.turn += Math.abs(S.w) * dt; if (S.turn > TAU) { S.turn -= TAU; if (Math.abs(S.w) > 7) this.sfx('coin_land', { gain: 0.1 + 0.008 * Math.abs(S.w), pitch: 1.35 + 0.25 * Math.random(), pan: T.by >= 0 ? this.panOf(T.by) : 0 }); } },
  playDispose() { for (const F of this.fires || []) this.fireEnd(F); this.fires = []; },
};
void ACTS; void CARRY_S; void GRIPS; void upOf; void DRINK; void pretend2; void HP; void _q;
