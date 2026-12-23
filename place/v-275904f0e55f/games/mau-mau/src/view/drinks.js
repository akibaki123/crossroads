// THE DRINK ON EVERY SCREEN (the drinks round, 21 Dec; his 20 Dec 14:30 "the rakija glasses should not be instantly just full. maybe we have a bottle
// we pour the drink from ... maybe person wants to chug from bottle", "i think spilling is cool for drinks too"; 14:41 "with physics everything is much
// more fun ... Maybe if you are drunk, maybe the whole camera is wiggling, so you have a harder time at even pouring the glass"; 14:47 to the list of
// ideas, lasting spills, pouring for a friend, a živeli clink: "Bro, everything is a yes"). The engine keeps the drink (engine.js DRINK: every glass's
// level, the bottle's, the pour, the drinks, the spills); this draws it, the same on every screen, readable with the text off:
//   - every glass's rakija at its level, the bottle's too, rising while a stream lands in it and falling while its owner drinks (the engine's numbers,
//     carried on between two snapshots by the same rates: levelNow);
//   - the stream from the bottle's mouth to where it lands, a splash on the cloth, the wet patches (spills) where rakija landed, fading;
//   - his own right button with the bottle in his hand: over a glass it pours (the bottle tips, its mouth over the point under his mouse, for as long
//     as the button is down: wherever his hand drifts), anywhere else he chugs from it (things.js drinking, the drink pose);
//   - somebody else pouring: his hand over where the stream lands, the bottle tipped (fun-acts.js PourHold); a bot reaches for it first and puts it
//     back after;
//   - živeli: a glass raised toward somebody; when he has his raised back, the two meet over the table and clink, "Živeli!".
import * as THREE from 'three';
import { DRINK } from '../engine.js';
import { CLOTH_Y, toScreen, toEven } from '../things/table.js';
import { KINDS } from '../things/kinds.js';
import { glassFill, bottleFill, liquidStep } from './thing-looks.js';
import { PROP_ACTS } from './acts.js';
import { reachPose, REACH_LEAN } from './fun-acts.js';
import { TABLE_Y, newPose, newSkel, solveBody, armIndex } from './rig.js';

const V = THREE.Vector3, PI = Math.PI;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const _a = new V(), _b = new V(), _c = new V(), _ray = new THREE.Ray();
// how a pour reads: the spout stands POUR_UP over the point under his mouse (at a glass's rim height); a stream's point on a glass's mouth counts as in
// it within the mouth's radius and MOUTH_PAD more; updates of where it lands go to the table at most every SEND s, or when it moves MOVE m on the cloth
export const POURV = { UP: 0.085, RIM: 0.0705, MOUTH_PAD: 0.008, SEND: 0.15, MOVE: 0.05, TIP: 0.3, UNTIP: 0.25 };
// a wet patch: its radius for a = glasses spilled
export const CLINK = { Y: 0.38, IN: 0.5, STAND: 0.5, EARLY: 0.15, BACK: 0.012, HOLD: 0.5, OUT: 0.35, TILT: 0.35, NECK: 0.2, MINE: 1.08, R: 0.03, GRIP: 0.047, ARM: 0.97 };
const ease = (x) => x * x * (3 - 2 * x), UP = new V(0, 1, 0), WET = new THREE.Color(0x9a4a08), DRY = new THREE.Color(0x2a0d02);
// a lathe's radius at height y
const radiusAt = (prof, y) => { for (let i = 1; i < prof.length; i++) if (prof[i][1] >= y) { const [r0, y0] = prof[i - 1], [r1, y1] = prof[i]; return r0 + (r1 - r0) * (y1 > y0 ? (y - y0) / (y1 - y0) : 1); } return prof[prof.length - 1][0]; };
export const patchR = (a) => clamp(0.022 + 0.045 * Math.sqrt(Math.max(0, a)), 0.02, 0.16);

// a poured stream: thick at the spout, thinner as it falls faster, a slow twist in it, and past BREAK m of fall it swells and thins into drops that run down it
const STREAM = { N: 26, R: 0.0042, BREAK: 0.07 };
function streamShape(g, T, L) {
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const u = 1 - uv.getY(i), y = u * L, a = uv.getX(i) * PI * 2, br = clamp((y - STREAM.BREAK) / 0.07, 0, 1), wave = Math.sin(y * 330 - T * 46) * 0.62 + Math.sin(y * 190 - T * 39 + 1.3) * 0.38;
    const r = STREAM.R * (1 / Math.sqrt(1 + y * 9)) * (1 + 0.12 * Math.sin(y * 90 - T * 21) + br * 0.95 * wave) * (u > 0.97 ? 1.35 : 1), flat = 1 + 0.35 * (1 - br) * Math.sin(y * 60 + a * 2 - T * 9), sway = 0.0022 * u * u;
    p.setXYZ(i, Math.cos(a) * Math.max(0.0002, r * flat) + sway * Math.sin(T * 13 + y * 24), 0.5 - u, Math.sin(a) * Math.max(0.0002, r * flat) + sway * Math.cos(T * 11 + y * 19));
  }
  p.needsUpdate = true;
}
export class Drinks {
  constructor(th) {
    this.th = th; this.v = th.v; this.lv = {}; this.st = {}; this.spills = []; this.hostAt = 0; this.hostT = 0; this.patches = []; this.live = null;
    this.stream = null; this.splashT = 0; this.pourSnd = 0; this.acts = {}; this.cheers = []; this.log = th.log;
  }
  get gm() { return this.th.gm; }
  hostNow() { return this.hostAt + (this.v.T - this.hostT); }
  // ------------------------------------------------------------------------------------------------ the table's word
  apply(snap) {
    if (!snap || !snap.things) return;
    if (Number.isFinite(snap.now)) { this.hostAt = snap.now; this.hostT = this.v.T; }
    for (const id in snap.things) { const st = snap.things[id]; this.st[id] = st; if (typeof st.lv === 'number') this.lv[id] = st.lv; }
    if (Array.isArray(snap.spills)) this.spills = snap.spills;
    this.remote();
  }
  // an event's levels and spills (the same as the next snapshot: it can be drawn now)
  event(ev) {
    if (!ev) return;
    if (ev.lv) for (const id in ev.lv) this.lv[id] = ev.lv[id];
    if (Array.isArray(ev.spills)) this.spills = ev.spills;
    if (ev.type === 'thing' && ev.act === 'cheers') this.cheersEv(ev);
    if (ev.type === 'thing' && ev.took) { const T = this.th.list[ev.id]; if (T) { T.grabUntil = this.v.T + 0.5; T.grabPose = T.drawn.ok ? { p: T.drawn.p.clone(), q: T.drawn.q.clone(), s: T.drawn.s } : null; } }
    if (ev.type === 'thingspill') { this.log.push({ T: this.v.T, ev: 'spill', id: ev.id, a: ev.a }); }
    if (ev.type === 'prop' && ev.g === 'swig' && ev.got === 0 && ev.by !== this.v.you) this.log.push({ T: this.v.T, ev: 'sad', by: ev.by });
  }
  // how much is in it now (glasses): the engine's level carried on by the pour and the drink going on
  levelNow(id) {
    let b = this.lv[id]; if (b == null) return null;
    const now = this.hostNow(), R = this.st.rakija, P = R && R.pour;
    if (P) { const f = Math.max(0, Math.min(this.lv.rakija ?? 0, (now - Math.max(P.from, P.since + DRINK.LEAD)) * DRINK.POUR)); if (id === 'rakija') b -= f; else if (id === P.into) b = Math.min(DRINK.BRIM, b + f); }
    const D = this.st[id] && this.st[id].drink; if (D) b -= Math.min(b, Math.max(0, now - Math.max(D.from, D.since + DRINK.LEAD)) * (id === 'rakija' ? DRINK.CHUG : DRINK.SIP));
    return Math.max(0, b);
  }
  // how much a pour going on has let out so far onto the cloth (spilled beside, or over a full glass's brim), and where
  liveSpill() {
    const R = this.st.rakija, P = R && R.pour; if (!P || !P.at) return null;
    const now = this.hostNow(), f = Math.max(0, Math.min(this.lv.rakija ?? 0, (now - Math.max(P.from, P.since + DRINK.LEAD)) * DRINK.POUR));
    const a = P.into ? Math.max(0, f - Math.max(0, DRINK.BRIM - (this.lv[P.into] ?? 0))) : f;
    return a > 1e-3 ? { x: P.at[0], z: P.at[1], a } : null;
  }
  flowing() { const R = this.st.rakija, P = R && R.pour; return !!P && this.hostNow() >= P.since + DRINK.LEAD && (this.levelNow('rakija') ?? 0) > 1e-3; }
  // ------------------------------------------------------------------------------------------------ every frame
  update(dt) {
    const th = this.th;
    for (const id in th.list) { const T = th.list[id]; if (T.kind === 'glass') { const l = this.levelNow(id); if (l != null) glassFill(T.e.group, l); } else if (T.kind === 'rakija') { const l = this.levelNow(id); if (l != null) bottleFill(T.e.group, l / DRINK.BOTTLE); } if (T.vis !== false) liquidStep(T.e.group, dt); }
    this.mine(dt);
    this.drawStream(dt);
    this.drawPatches();
    this.cheersTick(dt);
  }
  // ------------------------------------------------------------------------------------------------ his own pour
  // where a stream from his bottle would land now: the point under his mouse at a glass's rim height; in a glass (standing on the table, nobody holding
  // it) when that point is inside its mouth on his screen. { into, p (this screen), at (even table [x, z]) } or null
  aim(ndc) {
    const v = this.v, th = this.th, cam = v.camera; if (!cam || !ndc) return null;
    cam.updateMatrixWorld(); _ray.origin.setFromMatrixPosition(cam.matrixWorld); _ray.direction.set(ndc.x, ndc.y, 0.5).unproject(cam).sub(_ray.origin).normalize();
    const d = _ray.direction, o = _ray.origin; if (d.y > -1e-4) return null;
    let best = null, bd = 9;
    for (const id in th.list) {
      const T = th.list[id]; if (T.kind !== 'glass' || T.by >= 0 || !T.drawn.ok || !T.vis) continue;
      const g = T.e.group, up = _b.set(0, 1, 0).applyQuaternion(g.quaternion); if (up.y < 0.9) continue;
      const s = T.drawn.s || 1, rimY = g.position.y + POURV.RIM * s, t = (rimY - o.y) / d.y, x = o.x + d.x * t, z = o.z + d.z * t, dd = Math.hypot(x - g.position.x, z - g.position.z);
      if (dd < (KINDS.glass.r * 0.92) * s + POURV.MOUTH_PAD && dd < bd) { bd = dd; best = { into: id, p: new V(g.position.x, rimY, g.position.z), q: new V(x, rimY, z) }; }
    }
    const y = CLOTH_Y + POURV.RIM, t = (y - o.y) / d.y, p = best ? best.q : new V(o.x + d.x * t, y, o.z + d.z * t);
    const e = toEven(p.x, p.z, th.E, th.screenAngles());
    return { into: best ? best.into : null, p, at: [+e.x.toFixed(4), +e.z.toFixed(4)], glass: best ? best.p : null };
  }
  // his right button with the bottle in his hand (things.js rightDown): over a glass, he pours; anywhere else, false (he chugs: a drink)
  pourStart(M) {
    const v = this.v, h = v.hand, A = this.aim(h && h.mouseIn !== false ? h.mouse : null); if (!A || !A.into) return false;
    if ((this.levelNow('rakija') ?? 0) <= 1e-3) { this.th.sfx('gl_tick', { gain: 0.45, pitch: 0.55 }); }   // (an empty bottle: it tips and nothing comes)
    M.pour = { t0: v.T, into: A.into, at: A.at, sent: v.T, aim: A }; M.pk = M.pk || 0;
    v.onIntent({ type: 'thing', act: 'pour', id: M.id, on: true, into: A.into, at: [A.at[0], CLOTH_Y, A.at[1]] });
    this.log.push({ T: v.T, mine: 'pour', id: M.id, into: A.into });
    return true;
  }
  pourStop() {
    const M = this.th.mine; if (!M || !M.pour) return;
    const P = M.pour; M.pour = null;
    this.v.onIntent({ type: 'thing', act: 'pour', id: M.id, on: false });
    this.log.push({ T: this.v.T, mine: 'poured', id: M.id, secs: +(this.v.T - P.t0).toFixed(2) });
  }
  // every frame while he holds the bottle: the tip (M.pk, gimmicks.js SETUPS.carry reads it), where its mouth goes, and a new aim to the table when the
  // stream moves onto or off a glass (or along the cloth)
  mine(dt) {
    const M = this.th.mine; if (!M || M.id !== 'rakija') return;
    M.pk = M.pour ? Math.min(1, (M.pk || 0) + dt / POURV.TIP) : Math.max(0, (M.pk || 0) - dt / POURV.UNTIP);
    const P = this.gm && this.gm.cur && this.gm.cur.g === 'carry' && this.gm.cur.e === M.e ? this.gm.cur : null;
    const h = this.v.hand, A = M.pour || M.pk > 0 ? this.aim(h && h.mouseIn !== false ? h.mouse : null) : null;
    if (P) { P.pk = M.pk; if (A) P.pourW = (P.pourW || new V()).copy(A.p).setY(A.p.y + POURV.UP); }
    if (!M.pour || !A) return;
    M.pour.aim = A;
    const moved = A.into !== M.pour.into || (!A.into && Math.hypot(A.at[0] - M.pour.at[0], A.at[1] - M.pour.at[1]) > POURV.MOVE);
    if (moved && this.v.T - M.pour.sent >= POURV.SEND) {
      M.pour.into = A.into; M.pour.at = A.at; M.pour.sent = this.v.T;
      this.v.onIntent({ type: 'thing', act: 'pour', id: M.id, on: true, into: A.into, at: [A.at[0], CLOTH_Y, A.at[1]] });
      this.log.push({ T: this.v.T, mine: 'aim', into: A.into, at: A.at });
    }
  }
  // ------------------------------------------------------------------------------------------------ the stream and the splash
  spoutOf(id, out) {
    const th = this.th, M = th.mine, gm = this.gm;
    if (M && M.id === id && gm && gm.cur && gm.cur.g === 'carry' && gm.cur.e === M.e && gm.cur.spoutMini) return gm.fromMini(_a.copy(gm.cur.spoutMini).divideScalar(gm.cur.pourFar || 1), out);   // (his pour is drawn further out along the same line of sight: the world's spout is nearer by that much)
    const T = th.list[id]; if (!T || !T.drawn.ok) return null;
    const g = T.e.group; g.updateMatrixWorld(true); return out.set(0, KINDS.rakija.points.mouth[1], 0).applyMatrix4(g.matrixWorld);
  }
  // where the stream lands on this screen: the glass's level in its mouth, else the cloth at the pour's point
  landing(out) {
    const th = this.th, R = this.st.rakija, P = R && R.pour, M = th.mine;
    if (M && M.id === 'rakija' && M.pour && M.pour.aim) { const A = M.pour.aim; if (A.into) { const T = th.list[A.into], g = T.e.group, s = T.drawn.s || 1; return out.set(A.p.x, g.position.y + (0.016 + 0.05 * (this.levelNow(A.into) ?? 0)) * s, A.p.z); } return out.set(A.p.x, CLOTH_Y, A.p.z); }
    if (!P) return null;
    if (P.into && th.list[P.into] && th.list[P.into].drawn.ok) { const T = th.list[P.into], g = T.e.group, s = T.drawn.s || 1; return out.set(g.position.x, g.position.y + (0.016 + 0.05 * (this.levelNow(P.into) ?? 0)) * s, g.position.z); }
    if (!P.at) return null;
    const c = toScreen(P.at[0], P.at[1], th.E, th.screenAngles()); return out.set(c.x, Math.hypot(c.x, c.z) < th.TR ? CLOTH_Y : 0.0, c.z);
  }
  drawStream(dt) {
    const v = this.v, on = this.flowing() || (this.th.mine && this.th.mine.pour && this.th.mine.pk > 0.85 && (this.levelNow('rakija') ?? 0) > 1e-3);
    const S = this.stream || (this.stream = this.makeStream());
    if (!S || !on || !this.spoutOf('rakija', _a) || !this.landing(_b)) { if (S) S.visible = false; return; }
    const from = _a, to = _b; if (from.y < to.y + 0.005 || Math.hypot(from.x - to.x, from.z - to.z) > 0.03 + 0.4 * (from.y - to.y)) {   // (a bottle still on its way to the glass lets nothing out: the stream stood up out of its mouth)
      S.visible = false; return; }
    if (S.parent !== this.th.rootObj()) { S.removeFromParent(); this.th.rootObj().add(S); }
    S.visible = true; const L = from.distanceTo(to); S.position.copy(from).add(to).multiplyScalar(0.5);
    S.quaternion.setFromUnitVectors(UP, _c.copy(from).sub(to).normalize()); S.scale.set(1, L, 1); streamShape(S.geometry, v.T, L);
    // the splash where it lands, the sound of it
    const R = this.st.rakija, P = R && R.pour, M = this.th.mine, into = M && M.pour && M.pour.aim ? M.pour.aim.into : P ? P.into : null;
    this.splashT -= dt; this.pourSnd -= dt;
    if (this.splashT <= 0) { this.splashT = 0.08; if (this.gm && this.gm.smoke) this.gm.smoke.emit(to.clone().setY(to.y + 0.004), _c.set(0, 1, 0), into ? 1 : 3, { speed: 0.5, spread: 1.6, life: 0.3, small: 0.004, big: 0.008, alpha: 0.85, up: -6, drag: 0.4, fade: 0.5, tint: [0.95, 0.78, 0.4], stagger: 0.02, jit: 0.006 }); }
    if (this.pourSnd <= 0) { this.pourSnd = 0.21; const pan = this.th.panOf(P ? P.by : this.v.you); this.th.sfx('pour', { gain: into ? 1 : 0.7, pan }); }
  }
  makeStream() {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 8, STREAM.N, true), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.94, depthWrite: false })), g = m.geometry, uv = g.attributes.uv, c = new Float32Array(uv.count * 3);
    for (let i = 0; i < uv.count; i++) { const q = Math.pow(Math.max(0, Math.cos(uv.getX(i) * PI * 2 - 1)), 3), k = 0.62 + 0.38 * Math.abs(Math.cos(uv.getX(i) * PI * 2)); c[i * 3] = Math.min(1.4, 0.98 * k + q * 0.6); c[i * 3 + 1] = Math.min(1.3, 0.56 * k + q * 0.7); c[i * 3 + 2] = Math.min(1.1, 0.1 * k + q * 0.6); }   // (golden, darker at its edges, a bright line down it)
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.attributes.position.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false;
    m.name = 'rakija-stream'; m.renderOrder = 3; m.visible = false; return m;
  }
  // ------------------------------------------------------------------------------------------------ the wet patches (the engine's, and the one growing now)
  drawPatches() {
    const th = this.th, root = th.rootObj(); if (!root) return;
    const now = this.hostNow(), A = th.screenAngles(), list = this.spills.slice(), L = this.liveSpill();
    if (L) { const near = list.findIndex((q) => Math.hypot(q[0] - L.x, q[1] - L.z) < DRINK.MERGE); if (near >= 0) { const q = list[near]; list[near] = [q[0], q[1], q[2] + L.a, now]; } else list.push([L.x, L.z, L.a, now]); }
    while (this.patches.length < list.length) this.patches.push(this.makePatch(this.patches.length));
    for (let i = 0; i < this.patches.length; i++) {
      const m = this.patches[i], q = list[i];
      if (!q) { m.visible = false; continue; }
      const c = toScreen(q[0], q[1], th.E, A), age = Math.max(0, now - q[3]), k = 1 - clamp(age / DRINK.SPILL_LIFE, 0, 1);
      if (Math.hypot(c.x, c.z) > th.TR - 0.01 || k <= 0.01) { m.visible = false; continue; }
      if (m.parent !== root) { m.removeFromParent(); root.add(m); }
      const r = patchR(q[2]); m.visible = true; m.position.set(c.x, CLOTH_Y + 0.0011 + i * 0.00002, c.z); m.scale.set(r, r, 1); m.rotation.z = (q[0] * 37 + q[1] * 91) % (2 * PI);
      m.material.opacity = Math.pow(k, 0.7); m.material.color.copy(WET).lerp(DRY, clamp(age / 14, 0, 1));   // (wet: amber with a shine on it; soaked in: a dark patch with a darker rim)
      const s2 = r * (1 + 0.1 * clamp(age / 6, 0, 1)); m.scale.set(s2, s2, 1);
    }
  }
  makePatch(i) {
    // an uneven blot, the same shape for the same patch on every screen (its turn comes from where it is): thin in the middle, a dark soaked rim, a soft edge, drops round it
    const n = 40, lob = (a) => 1 + 0.15 * Math.sin(a * 3 + i) + 0.09 * Math.sin(a * 5 + 2 * i) + 0.04 * Math.sin(a * 11 + i), pos = [0, 0, 0], col = [1, 1, 1, 0.34], idx = [];
    const R = [[0.55, 0.36, 1], [0.8, 0.44, 0.9], [0.93, 0.66, 0.6], [0.98, 0.5, 0.6], [1.03, 0, 0.6]];
    for (const [q, al, c] of R) for (let k = 0; k < n; k++) { const a = k / n * 2 * PI, r = lob(a) * q, g = q < 0.9 && Math.abs(a - 2.2) < 0.7 ? 1.9 : c; pos.push(Math.cos(a) * r, Math.sin(a) * r, 0); col.push(g, g, g, al); }
    for (let k = 0; k < n; k++) idx.push(0, 1 + k, 1 + (k + 1) % n); for (let j = 0; j < R.length - 1; j++) for (let k = 0; k < n; k++) { const a = 1 + j * n + k, b = 1 + j * n + (k + 1) % n; idx.push(a, a + n, b, b, a + n, b + n); }
    for (let d = 0; d < 5; d++) { const a = d * 1.31 + i * 0.7, e = 1.2 + 0.13 * ((d * 7 + i) % 4), r = 0.05 + 0.025 * ((d * 5 + i) % 3), b = pos.length / 3; pos.push(Math.cos(a) * e, Math.sin(a) * e, 0); col.push(0.8, 0.8, 0.8, 0.5); for (let k = 0; k < 10; k++) { const q = k / 10 * 2 * PI; pos.push(Math.cos(a) * e + Math.cos(q) * r, Math.sin(a) * e + Math.sin(q) * r, 0); col.push(0.7, 0.7, 0.7, 0.42); idx.push(b, b + 1 + k, b + 1 + (k + 1) % 10); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide }));
    m.rotation.x = -PI / 2; m.renderOrder = 1; m.name = 'spill'; m.visible = false; m.rotation.order = 'XYZ'; return m;
  }
  // ------------------------------------------------------------------------------------------------ the others: pouring, raising a glass
  remote() {
    const v = this.v, th = this.th;
    for (const id of ['rakija', ...Object.keys(th.list).filter((k) => /^shot|^bottle/.test(k))]) {
      const st = this.st[id], T = th.list[id]; if (!st || !T) continue;
      const by = st.by, other = by >= 0 && by !== v.you ? v.actors[by] : null;
      // pouring
      const pour = id === 'rakija' && st.pour && other ? st.pour : null, cur = this.acts[id];
      if (pour && !(cur && cur.kind === 'pour' && !cur.act.ended && cur.by === by)) this.startAct(id, 'pour', other, st);
      else if (!pour && cur && cur.kind === 'pour') { if (cur.act.stop) cur.act.stop(); delete this.acts[id]; }
      // a raised glass
      const raise = st.raise && other ? st.raise : null, c2 = this.acts[id + ':r'];
      if (raise && !(c2 && !c2.act.ended && c2.to === raise.to)) this.startAct(id, 'raise', other, st);
      else if (!raise && c2 && !(c2.meetUntil > v.T)) { if (c2.act.stop) c2.act.stop(); delete this.acts[id + ':r']; }
    }
  }
  startAct(id, kind, a, st) {
    const th = this.th, T = th.list[id], foot = th.footOf(id, new V()), grab = !!(T.grabUntil && T.grabUntil > this.v.T);
    if (kind === 'pour' && PROP_ACTS.pourHold) { if (this.fix) this.fix.set(0, 0, 0);
      const act = PROP_ACTS.pourHold.make(a, { at: T.grabPose ? T.grabPose.p.clone() : foot, over: () => this.landingFor(), grab, gesture: !!a.human, seed: (this.v.T * 1000) | 0 });
      a.act = act; act.pri = 2.5; this.acts[id] = { kind, act, by: st.by }; this.log.push({ T: this.v.T, ev: 'pourArm', by: st.by });
    }
    if (kind === 'raise' && PROP_ACTS.toastHold) {
      const act = PROP_ACTS.toastHold.make(a, { to: st.raise.to, at: T.grabPose ? T.grabPose.p.clone() : foot, grab, grip: T.kind === 'bottle' ? 'bottle' : 'glassBase', gesture: !!a.human, seed: (this.v.T * 1000) | 0 });
      a.act = act; act.pri = 2.5; this.acts[id + ':r'] = { kind, act, by: st.by, to: st.raise.to }; this.log.push({ T: this.v.T, ev: 'raiseArm', by: st.by, to: st.raise.to });
    }
  }
  // where somebody else's hand is sent: over where the stream lands, nudged a little each frame by how far the mouth his arm really makes is from over it
  // (the arm's wrist and reach turn a hand a few cm off the asked-for place; this takes it out, so the stream falls straight into the glass)
  landingFor() {
    const p = this.landing(new V()); if (!p) return null;
    const F = this.fix || (this.fix = new V()), s = this.spoutOf('rakija', _c);
    if (s) { F.x = clamp(F.x + (p.x - s.x) * 0.12, -0.12, 0.12); F.z = clamp(F.z + (p.z - s.z) * 0.12, -0.12, 0.12); }
    return p.add(F);
  }
  // ------------------------------------------------------------------------------------------------ živeli
  // (the coordinator's final review, 21 Dec: "the glasses never meet ... both people hold up their own glass (not cards), and the two glasses touch
  // at one point before anyone drinks, seen on both toasters' screens ... the rims within about 1 cm at the clink") the clink: one point for the two
  // on every screen (between their seats, half way in toward the table's middle so a neighbour's clink stays in both their pictures, CLINK.Y over
  // the table); each glass's rim on its holder's own right of it by its own radius, so the two rims touch there side by side (from either toaster's
  // eye one beside the other, never one hidden behind the other). A seat further from it than an arm reaches stands up and leans in over the table
  // (fun-acts.js ToastHold); his own arm (the small copy) reaches it. The glasses come in over C.in s, touch at the clink, part BACK m and stay
  // HOLD s; only then may anyone drink (things.js remoteDrink waits for it, his own after it too)
  seatPos(s) { const v = this.v, ang = s === v.you ? v.camYaw : v.actors[s] ? v.actors[s].angle : null; return ang == null ? null : new V(Math.sin(ang) * 1.05, 0, Math.cos(ang) * 1.05); }
  // the clink's point for seats a and b on this screen: between their seats (lam along from a to b), pulled in toward the table's middle (mu), CLINK.Y
  // over the table. Of the points both their glasses get to (canReach) and, if he is one of them, that show on his screen, the one nearest half way
  // and half way in; none: the one they miss least
  clinkMid(a, b, out) {
    const pa = this.seatPos(a), pb = this.seatPos(b); if (!pa || !pb) return null;
    const v = this.v, cam = v.camera, mine = a === v.you || b === v.you, M = new V(); let best = null;
    for (const up of [0, -0.08, -0.16, 0.07]) for (const lam of [0.5, 0.42, 0.58, 0.34, 0.66, 0.26, 0.74]) for (const mu of [0.5, 0.35, 0.2, 0]) {
      M.copy(pa).lerp(pb, lam).multiplyScalar(1 - mu).setY(TABLE_Y + CLINK.Y + up);   // (lower for a short one, higher for two standing)
      const ra = this.reachBest(a, b, M), rb = this.reachBest(b, a, M), miss = Math.max(ra.miss, rb.miss);
      let seen = true; if (mine && cam) { const q = _a.copy(M).project(cam); seen = Math.abs(q.x) < 0.8 && q.y > -0.6 && q.y < 0.85 && q.z < 1; }
      const eff = ra.e + rb.e;
      // (a right hand reaching across its own body to its left goes round its chest, and leaning in puts the chest in its way: actor.js avoid. Measured
      // in test/clink-check.mjs: a short arm leaning all the way for a point on its left never got there)
      const cross = [[a, ra], [b, rb]].reduce((t, [s, r]) => t + (s === v.you ? 0 : Math.max(0, -this.sideOf(s, M) - 0.1) * (0.3 + 3 * r.e)), 0);
      const score = (miss > 0 ? 10 + miss * 100 : 0) + (seen ? 0 : 5) + eff * 2 + cross * 4 + Math.abs(lam - 0.5) + Math.abs(mu - 0.5) * 0.5 + Math.abs(up) * 2;
      if (!best || score < best.score) best = { score, p: M.clone(), miss };
    }
    out.copy(best.p); out.miss = best.miss; return out;
  }
  // how far to its right a point is from seat s, facing the table's middle (-1 .. 1: the sine of the angle; + its right)
  sideOf(s, M) { const ps = this.seatPos(s), dx = M.x - ps.x, dz = M.z - ps.z, D = Math.hypot(dx, dz) || 1, fl = Math.hypot(ps.x, ps.z) || 1; return (dx * ps.z - dz * ps.x) / (D * fl); }
  // how far seat s's glass would miss its spot for a clink with `other` at M on this screen (m; 0: it gets there). An actor stands up, leans in and
  // turns all the way (ToastHold's far reach) and its hand gets as far as its arm (less a little) from the shoulder that makes; his own arm (the
  // small copy) gets CLINK.MINE from his seat
  reachMiss(s, other, M, e = 1) {
    const v = this.v, ps = this.seatPos(s), po = this.seatPos(other), d = _b.copy(po).sub(ps).setY(0).normalize(), r = CLINK.R + 0.004;
    const g = _c.set(M.x - d.z * r, M.y - CLINK.GRIP, M.z + d.x * r);   // (its glass's grip spot, about: on its own right of the point)
    if (s === v.you) return Math.max(0, Math.hypot(g.x - ps.x, g.z - ps.z) - (CLINK.MINE - 0.3 * Math.max(0, -this.sideOf(s, g))));   // (measured, test/clink-check.mjs MINE_PROBE: ahead and to his right 1.1 m, 20 degrees left 1.0, 50 degrees left 0.9)
    const A = v.actors[s]; if (!A || !A.B || !A.seatM || !A.p) return 0;
    const P = Object.assign(this._pose || (this._pose = newPose()), A.p), K = this._skel || (this._skel = newSkel()), B = A.B;
    const L = reachPose(e); P.lean = Math.min(e > 0.6 ? REACH_LEAN : 0.85, (A.p.lean || 0) + L.lean); P.rise = Math.max(A.p.rise || 0, L.rise); P.twist = (A.p.twist || 0) + L.twist; solveBody(B, A.seatM, P, K);
    return Math.max(0, K.sh[armIndex(-1)].distanceTo(g) - ((B.upper + B.fore) * CLINK.ARM + B.grip));
  }
  // where seat s's glass's held spot (its grip; another's raised glass: its foot) goes for the clink C now (its rim on s's own right of the point, apart by `back`), out.axis its axis there: the two
  // glasses lean in toward each other by CLINK.TILT, the way two people clink, so their rims meet above both hands (from either side the other's glass
  // shows over its holder's fingers)
  clinkAt(C, s, back, out) {
    const v = this.v, me = s === v.you, other = s === C.a ? C.b : C.a, id = s === C.a ? C.ida : C.idb, T = this.th.list[id];
    const ps = this.seatPos(s), po = this.seatPos(other); if (!ps || !po || !T) return null;
    const d = _a.copy(po).sub(ps).setY(0).normalize(), K = T.K, prof = K.shape && K.shape.lathe, rimY = (K.points && K.points.rim ? K.points.rim[1] : CLINK.NECK), at = !me && K.points && K.points.base ? K.points.base : K.points && K.points.grip, gripY = at ? at[1] : 0;   // (the point its hand places: another's raised glass by its foot, things.js TOAST_BIG grows it about that)
    const P = me && this.gm && this.gm.cur && this.gm.cur.g === 'carry' && this.gm.cur.e === T.e ? this.gm.cur : null;
    const sc = me ? (P ? P.e.group.scale.x * this.miniK() : 1) : T.e.group.scale.x;
    const r = (prof ? radiusAt(prof, rimY) : K.r) * sc + back / 2, th = CLINK.TILT, rt = _b.set(-d.z, 0, d.x);   // (rt: its holder's right, away from the other glass)
    const ax = out.axis || (out.axis = new V()); ax.set(0, Math.cos(th), 0).addScaledVector(rt, -Math.sin(th));   // (leaning in toward the other)
    // its rim's point nearest the other glass is at the clink's point: the rim's middle is out from it along its right and up, the grip spot down its axis
    out.copy(C.p).addScaledVector(rt, r * Math.cos(th)).add(_c.set(0, r * Math.sin(th), 0)).addScaledVector(ax, -(rimY - gripY) * sc); return out;
  }
  // the least effort (0 .. 1: reachPose) that gets seat s's glass to its clink spot at M (1 when even that misses)
  // (leaning in lowers the shoulder: the miss is not always less for more effort, so each is tried) the least effort that gets there, or the one that
  // misses least, and the miss: { e, miss }
  reachBest(s, other, M) {
    if (s === this.v.you) return { e: 0, miss: this.reachMiss(s, other, M, 0) };
    let best = null; for (const e of [0, 0.2, 0.4, 0.6, 0.8, 1]) { const miss = this.reachMiss(s, other, M, e); if (miss <= 0) return { e, miss: 0 }; if (!best || miss < best.miss) best = { e, miss }; }
    return best;
  }
  reachEffort(s, other, M) { const r = this.reachBest(s, other, M); return r.e; }
  miniK() { const gm = this.gm; return gm ? gm.fromMini(_c.set(0, 0, 0), _ray.origin).distanceTo(gm.fromMini(_c.set(1, 0, 0), _ray.direction)) : 1; }
  cheersEv(ev) {
    const v = this.v, th = this.th, a = ev.by, b = ev.with;
    // the clink when both hands are there: a bot reaching for its glass on the table first takes half a second more, one that has to stand up more
    const late = Math.max(0, ...[ev.id, ev.id2].map((id) => (th.list[id] && th.list[id].grabUntil > v.T ? th.list[id].grabUntil - v.T : 0)));
    const p = this.clinkMid(a, b, new V()), pa = this.seatPos(a), pb = this.seatPos(b); if (!p) return;
    const eff = Math.max(...[a, b].map((s) => (s === v.you ? 0 : this.reachEffort(s, s === a ? b : a, p)))), inT = CLINK.IN + CLINK.STAND * eff;   // (one that stands up takes longer)
    const C = { t: 0, a, b, ida: ev.id, idb: ev.id2, p, said: false, in: inT, clink: late + inT, gaps: [] }; this.cheers.push(C);
    this.log.push({ T: v.T, ev: 'cheers', a, b, clink: +C.clink.toFixed(2), miss: +(p.miss || 0).toFixed(3) });
    for (const [s, id] of [[a, ev.id], [b, ev.id2]]) {
      if (s === v.you) { const Mi = th.mine; if (Mi && Mi.raise) Mi.raise.clinked = v.T + C.clink; continue; }
      let c = this.acts[id + ':r'];
      if (!(c && !c.act.ended) && v.actors[s] && th.list[id]) { this.startAct(id, 'raise', v.actors[s], { by: s, raise: { to: s === a ? b : a } }); c = this.acts[id + ':r']; }   // (a bot that raised its glass in the same moment: its arm comes up here)
      if (c) { c.meetUntil = v.T + C.clink + CLINK.HOLD; c.act.pri = 3; const e0 = this.reachEffort(s, s === a ? b : a, p); c.act.eff = e0 > 0 && this.sideOf(s, p) > -0.1 ? Math.min(1, e0 + 0.15) : e0; }   // (a little more than just enough: the arm's spring and the body lag; not for one reaching across itself)
    }
  }
  cheersTick(dt) {
    const v = this.v, gm = this.gm, P = gm && gm.cur && gm.cur.g === 'carry' ? gm.cur : null; let mine = false;
    for (let i = this.cheers.length - 1; i >= 0; i--) {
      const C = this.cheers[i]; C.t += dt;
      // the two glasses: in (k 0 -> 1 by the clink), touching at it, a little apart after, let go after HOLD
      const away = 1 - ease(clamp((C.t - C.clink - CLINK.HOLD) / CLINK.OUT, 0, 1)), k = away * ease(clamp((C.t - (C.clink - C.in)) / Math.max(0.05, C.in - CLINK.EARLY), 0, 1)), back = CLINK.BACK * ease(clamp((C.t - C.clink) / 0.2, 0, 1)), on = away > 0;   // (after HOLD it goes back out over OUT s: no jump)
      for (const [s, id] of [[C.a, C.ida], [C.b, C.idb]]) {
        if (s === v.you) { if (P && P.e === (this.th.list[id] || {}).e) { if (on) { P.meetW = this.clinkAt(C, s, back, P.meetW || new V()); P.meetAx = P.meetW ? P.meetW.axis : null; P.meetK = P.meetW ? k : 0; mine = true; } } continue; }
        const c = this.acts[id + ':r']; if (!c || c.act.ended) continue;
        if (on) { const at = this.clinkAt(C, s, back, c.act.mp || (c.act.mp = new V())); c.act.mk = at ? k : 0; c.act.ma = at ? at.axis : null; c.act.meetOn = !!at && C.t < C.clink + CLINK.HOLD; if (at) this.lastBit(s, id, at, k); }
        else { c.act.mk = 0; c.act.meetOn = false; const A = v.actors[s]; if (A) A.arms[1].nudge = null; }
      }
      if (!C.said && C.t >= C.clink) { C.said = true; this.th.sfx('gl_clink', { gain: 0.9, pitch: 1.35 }); this.th.sfx('gl_clink', { gain: 0.6, pitch: 1.62 }); this.say(C.p, 'ŽIVELI!'); C.gap = this.clinkGap(C); this.log.push({ T: v.T, ev: 'clink', a: C.a, b: C.b, gap: C.gap == null ? null : +C.gap.toFixed(4) }); }
      if (C.t > C.clink + 2) { if (C.spr) { C.spr.removeFromParent(); C.spr.material.dispose(); } this.cheers.splice(i, 1); continue; }
      if (C.spr) { const kk = clamp(C.t - C.clink, 0, 2); C.spr.position.copy(C.p).setY(C.p.y + 0.12 + 0.05 * kk); C.spr.material.opacity = 1 - clamp((C.t - C.clink - 1.4) / 0.6, 0, 1); }
    }
    if (P && !mine) { P.meetW = null; P.meetK = 0; }
  }
  // (the looks round, 22 Dec: the listed fault, two people across the table from each other clinking 3 cm apart on a third one's screen) the last few cm an
  // arm at full stretch, or a body still leaning in, falls short: the hand is drawn there (actor.js adds it to the solved arm; a forearm 4% longer is
  // not seen, two glasses that clink in the air are)
  lastBit(s, id, at, k) {
    const A = this.v.actors[s], T = this.th.list[id]; if (!A || !T) return; const m = A.arms[1], K = T.K, P = K.points && (K.points.base || K.points.grip); if (!P) return;
    T.e.group.updateMatrixWorld(true); _c.set(...P).applyMatrix4(T.e.group.matrixWorld); const n = m.nudge || (m.nudge = new V()); n.add(at).sub(_c); const L = n.length(), lim = 0.045 * k; if (L > lim) n.multiplyScalar(lim / L);
  }
  // the two glasses' rims as drawn on this screen (his own: the small copy's taken back out to where it shows), each a circle (its middle c, its axis
  // up, its radius r); the gap between the two circles (m), from points round each
  rimOf(s, id, out) {
    const v = this.v, T = this.th.list[id]; if (!T) return null;
    const gm = this.gm, P = s === v.you && gm && gm.cur && gm.cur.g === 'carry' && gm.cur.e === T.e ? gm.cur : null;
    const g = T.e.group, K = T.K, rimY = K.points && K.points.rim ? K.points.rim[1] : CLINK.NECK, prof = K.shape && K.shape.lathe;
    if (!P && s === v.you) return null;
    let sc; out.c = out.c || new V(); out.up = out.up || new V();
    if (P) { out.c.set(0, rimY * g.scale.x, 0).applyQuaternion(g.quaternion).add(g.position); gm.fromMini(out.c, out.c); out.up.set(0, 1, 0).applyQuaternion(g.quaternion).transformDirection(v.camera.matrixWorld); sc = g.scale.x * this.miniK(); }   // (the small copy: where it shows)
    else { g.updateMatrixWorld(true); out.c.set(0, rimY, 0).applyMatrix4(g.matrixWorld); out.up.set(0, 1, 0).transformDirection(g.matrixWorld); sc = new V().setFromMatrixScale(g.matrixWorld).x; }
    out.r = (prof ? radiusAt(prof, rimY) : K.r) * sc; return out;
  }
  clinkGap(C) {
    const A = this.rimOf(C.a, C.ida, {}), B = this.rimOf(C.b, C.idb, {}); if (!A || !B) return null;
    const ring = (R) => { const u = new V(1, 0, 0); if (Math.abs(R.up.x) > 0.9) u.set(0, 0, 1); u.addScaledVector(R.up, -u.dot(R.up)).normalize(); const w = new V().crossVectors(R.up, u), pts = []; for (let i = 0; i < 72; i++) { const a = i / 72 * 2 * PI; pts.push(R.c.clone().addScaledVector(u, Math.cos(a) * R.r).addScaledVector(w, Math.sin(a) * R.r)); } return pts; };
    const pa = ring(A), pb = ring(B); let best = Infinity; for (const p of pa) for (const q of pb) { const d = p.distanceToSquared(q); if (d < best) best = d; }
    return Math.sqrt(best);
  }
  say(p, text) {
    const C = this.cheers[this.cheers.length - 1]; if (!C || typeof document === 'undefined' || !this.v.scene) return;
    try {
      const c = document.createElement('canvas'); c.width = 256; c.height = 96; const x = c.getContext('2d'); if (!x || !x.fillText) return;
      x.fillStyle = 'rgba(255,248,224,0.95)'; x.strokeStyle = '#7a1e14'; x.lineWidth = 6; x.beginPath(); x.roundRect ? x.roundRect(6, 6, 244, 84, 30) : x.rect(6, 6, 244, 84); x.fill(); x.stroke();
      x.fillStyle = '#7a1e14'; x.font = 'bold 50px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 128, 50);
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false })); s.scale.set(0.2, 0.075, 1); s.renderOrder = 22; s.position.copy(p);
      this.v.scene.add(s); C.spr = s;
    } catch { /* no canvas */ }
  }
}
