// THE THINGS ON EVERY SCREEN (the things round, 20 Dec; his 14:13 "everything on the table needs to be movable and stuff that can be taken in the
// hand or moved like someone would take a radio click it move it somewhere else"; 14:30 "left click you take a sip of it and right click you throw
// where you aimed"; 14:41 "with physics everything is much more fun"; 18 Dec 00:37 "people should be able to see all things others do in general").
// CONTRACT.md "Things". The beers, every rakija glass and the radio are real objects:
//   - a quick click on one takes it into his right hand (first person: it rides his fist, gimmicks.js SETUPS.carry); press, drag and let go and it
//     stands where he let go; F puts it down where he points; while he holds it a left click uses it (his own glass: a shot, as before; a beer: a
//     swig; the radio: on and off) and a drag sets it down; the right button throws it where he aims (a beer at a person is today's beer hit);
//   - his hand going fast through a standing glass or bottle knocks it over (judged here, where his hand is exact; the host's physics does it);
//   - a card dragged or the deck clicked puts the thing down where his hand is, and the card goes at once (gimmicks.js cancel: onCarryEnd);
//   - everyone else's: drawn in the holder's right hand, or where the host's physics has it (src/things/world.js; a friend plays the host's stream
//     back 0.1 s late), each screen carrying it between the two seats it lies between (src/things/table.js toScreen) and turning an upright one
//     to face its own eye (the labels, the radio's buttons from every seat: his 18 Dec 02:23).
// The looks are thing-looks.js (swappable); nothing here knows how a thing looks, only its kind (src/things/kinds.js) and the look's markers.
import * as THREE from 'three';
import { TABLE_Y, seatAngle, viewAngle } from './rig.js';
import { SPOTS } from './table-set.js';
import { RH } from './youhands.js';
import { CARRY_S } from './gimmicks.js';
import { lookFor, radioFace, radioButtons, markerY } from './thing-looks.js';
import { radioBoost } from './radio-face.js';
import { radioSpot, layoutFor, shiftedPlace } from './shared-layout.js';
import { KINDS, kindOf, KNOCK } from '../things/kinds.js';
import { CLOTH_Y, tableR, evenAngles, toScreen, toEven, homes, headOf } from '../things/table.js';
import { upOf, launchVel, flightTime } from '../things/world.js';
import { thingIds } from '../engine.js';
import { PROP_ACTS } from './acts.js';
import { MOVES } from './moves.js';

const V = THREE.Vector3, Q = THREE.Quaternion, PI = Math.PI, MINI = RH.mini;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const realT = () => (typeof performance !== 'undefined' ? performance.now() / 1000 : Date.now() / 1000);   // (a click is his hand's gesture: timed on the real clock, whatever the frame rate)
const _a = new V(), _b = new V(), _c = new V(), _q = new Q(), _q2 = new Q(), _ray = new THREE.Ray(), _sp = new THREE.Sphere(), _m = new THREE.Matrix4(), UP = new V(0, 1, 0);
export const THING_T = { CLICK: 0.25, MOVE_PX: 7, WAIT: 2.5, LAG: 0.1, BLEND: 0.22, PLAY_GAP: 0.4 };   // (a click: under 0.25 s and 7 px; a friend's stream is played 0.1 s late)

export class Things {
  constructor(view) {
    this.v = view; this.list = {}; this.world = null; this.mine = null; this.press = null; this.log = []; this.knockAt = {}; this.lastCard = -9;
    this.hp = null; this.hoverId = null; this.off = false;
  }
  get gm() { return this.v.gimmicks; }
  // ---------------------------------------------------------------------------------------------- the table was built (view.setTable): the things
  attach() {
    this.detach();
    const v = this.v, n = v.n; if (!n || !v.scene) return;
    this.E = evenAngles(n); this.H = homes(n); this.TR = tableR(n); this.mine = null; this.press = null;
    const root = v.tableObj && v.tableObj() ? v.tableObj().root : v.scene;
    for (const id of thingIds(n)) {
      const kind = kindOf(id), grp = lookFor(id), gy = markerY(grp, 'grip'), K = gy != null && Math.abs(gy - KINDS[kind].grip) > 1e-4 ? { ...KINDS[kind], grip: gy } : KINDS[kind];   // (a look's own grip marker says where the hand holds it)
      const e = { name: id, thing: true, kind, K, group: grp, home: { x: 0, y: CLOTH_Y, z: 0, yaw: 0 }, hit: { r: K.r + 0.012, h: K.h }, mats: grp.userData.mats || [], k: 0 };
      if (kind === 'radio') Object.assign(e, radioFace(grp), { buttons: radioButtons(grp), boost: 1 });
      root.add(grp);
      const T = this.list[id] = { id, kind, K, e, by: -1, rest: null, buf: [], pred: null, drawn: { p: new V(), q: new Q(), s: 1, ok: false }, from: null, blendT: 9, seat: /^shot(\d)$/.test(id) ? +id.slice(4) : -1, vis: true };
      if (/^bottle[AB]$/.test(id) || id === 'radio') { if (SPOTS.gim) SPOTS.gim[id] = e; } // (beer.js flies the bottles, gimmicks.js presses the radio's buttons)
      if (T.seat === v.you && SPOTS.gim) SPOTS.gim[id] = e; // (his own glass: the swig's hold reads it)
    }
    this.homeFixes();
    for (const id in this.list) this.place(this.list[id], 0);
  }
  // (his 19 Dec 00:32 "this person cant click joint from this pov can you move the radio slightly") at its start the radio stands, on each screen,
  // where shared-layout.js radioSpot puts it for this eye (a few cm from its shared place so it hides no prop and no prop hides its buttons; a
  // bottle may stand aside too, on this screen only). Measured (THINGS-LOG.md): no one shared place does that from every seat at 3 to 6 players. So
  // these few cm are drawn while the thing still stands at home, untouched; once anyone moves it, it is drawn exactly where it is.
  homeFixes() {
    const v = this.v, n = v.n, A = this.screenAngles(), th = (s) => A[s], va = seatAngle(v.you, n), S = radioSpot(n, th, Math.sin(va) * 1.25, Math.cos(va) * 1.25, this.TR);
    for (const id in this.list) this.list[id].homeFix = null;
    const L = layoutFor(n).items;
    const at = (id) => { const h = this.H[id], c = toScreen(h[0], h[1], this.E, A); return [c.x, c.z]; };   // (its home on this screen: table.js homes, cleared of the props)
    if (S && this.list.radio) { const h = at('radio'); this.list.radio.homeFix = { dx: S.x - h[0], dz: S.z - h[1], boost: S.boost || 1 }; }
    if (S && S.shift && this.list[S.shift.id]) { const it = L.find((i) => i.id === S.shift.id), q = shiftedPlace(it, n, th, S.shift), h = at(S.shift.id); this.list[S.shift.id].homeFix = { dx: Math.sin(q.ang) * q.rho - h[0], dz: Math.cos(q.ang) * q.rho - h[1], boost: 1 }; }
  }
  atHome(T, p) { const h = this.H[T.id]; return !!h && Math.hypot(p[0] - h[0], p[2] - h[1]) < 0.012 && Math.abs(p[4]) < 0.05 && Math.abs(p[3]) < 0.05 && Math.abs(p[5]) < 0.05; }
  detach() { for (const id in this.list) { const g = this.list[id].e.group; if (g) g.removeFromParent(); } this.list = {}; }
  entry(id) { const T = this.list[id]; return T ? T.e : null; }
  // the seat angles this screen draws (the viewer at his own seat angle, the others on its arc)
  screenAngles() { const v = this.v, out = []; for (let s = 0; s < v.n; s++) out.push(s === v.you ? seatAngle(v.you, v.n) : v.actors[s] ? v.actors[s].angle : viewAngle(s, v.n, v.you)); return out; }
  // ---------------------------------------------------------------------------------------------- what the table says (snapshot, events)
  apply(snap) {
    if (!snap || !snap.things) return;
    for (const id in this.list) {
      const T = this.list[id], st = snap.things[id]; if (!st) continue;
      if (st.p !== undefined && !this.world && (!T.buf.length || this.v.T - T.buf[T.buf.length - 1].t > 0.5)) T.rest = st.p;
      const was = T.by; T.by = st.by;
      if (this.mine && this.mine.id === id) {
        if (this.mine.state === 'taking' && st.by === this.v.you) this.mine.state = 'held';
        else if (this.mine.state === 'held' && st.by !== this.v.you) this.drop(false);
      }
      if (was !== T.by) T.blendT = 0;
      T.spent = !!(snap.beers && /^bottle/.test(id) && !snap.beers[id]);
    }
  }
  event(ev) {
    if (!ev) return;
    if (ev.type === 'thingrest') { for (const [id, p] of ev.b || []) { const T = this.list[id]; if (T) T.rest = p; } return; }
    if (ev.type === 'thingbump') { this.bump(ev); return; }
    if (ev.type === 'newround') { for (const id in this.list) this.list[id].pred = null; return; }
    if (ev.type === 'prop' && ev.g === 'beer') { const T = this.list[ev.id]; if (T) { T.by = -1; T.rest = null; T.buf = []; T.pred = null; } if (ev.by === this.v.you && this.mine && this.mine.id === ev.id) { this.mine = null; } return; } // (a beer at a person: beer.js flies it from his fist; gone till the next deal)
    if (ev.type === 'prop' && ev.g === 'swig' && /^shot\d$/.test(ev.id || '') && ev.by !== this.v.you) { // his glass is down or off the cloth: stood up first, as the host's world does (src/things/world.js)
      const T = this.list[ev.id]; if (!T || T.by >= 0 || !T.drawn.ok) return;
      const g = T.e.group, up = _b.set(0, 1, 0).applyQuaternion(g.quaternion), on = g.position.y > CLOTH_Y - 0.05 && Math.hypot(g.position.x, g.position.z) < this.TR - 0.04;
      if (up.y > 0.9 && on) return;
      const A = this.screenAngles(), e = on ? toEven(g.position.x, g.position.z, this.E, A) : null, h = this.H[ev.id] || [0, 0];
      if (!this.world) { T.rest = [e ? e.x : h[0], CLOTH_Y + T.K.h / 2, e ? e.z : h[1], 0, 0, 0, 1]; T.buf = []; }
      this.place(T, 0, A); const soc = this.v.reactions && this.v.reactions.social, a = this.v.actors[T.seat], hh = soc && soc.home && a && soc.home.get(a); if (hh) hh.p.set(T.e.home.x, TABLE_Y + 0.002, T.e.home.z);
      return;
    }
    if (ev.type !== 'thing') return;
    const T = this.list[ev.id]; if (!T) return; const v = this.v, mine = ev.by === v.you;
    this.log.push({ T: v.T, ev: ev.act, id: ev.id, by: ev.by });
    if (ev.act === 'take') { T.by = ev.by; T.blendT = 0; T.pred = null; if (!mine) this.sfx('gl_tick', { gain: 0.35, pitch: 1.1, pan: this.panOf(ev.by) }); return; }
    if (ev.act === 'put') { T.by = -1; T.rest = [ev.at[0], ev.at[1] + T.K.h / 2, ev.at[2], 0, 0, 0, 1]; T.buf = []; T.pred = null; T.blendT = mine ? 9 : 0; if (!mine) this.sfx('gl_clunk', { gain: 0.35, pitch: 1.2, pan: this.panOf(ev.by) }); return; }
    if (ev.act === 'throw') {
      T.by = -1; T.blendT = 9;
      const T0 = flightTime(ev.from, ev.to); T.pred = { p0: ev.from.slice(), v: launchVel(ev.from, ev.to, T0), t: 0, dur: T0 + 0.4 }; T.buf = [];
      if (mine && this.mine && this.mine.id === ev.id) this.drop(true);
      this.sfx('gl_whoosh', { gain: 0.6, pan: this.panOf(ev.by) });
      if (!mine) this.flick(ev.by);
    }
  }
  // a thrown thing hit a person: he flinches, and glares at the thrower
  bump(ev) {
    const v = this.v, R = v.reactions, a = v.actors[ev.seat];
    this.sfx('gl_clunk', { gain: 0.8, pitch: 0.8, pan: this.panOf(ev.seat) });
    if (ev.seat === v.you) { if (v.kick) v.kick(0.8); return; }
    if (a && R) { try { R.play(a, 'flinch', { target: ev.by, seed: 11 }, 2.2); } catch { /* no act */ } if (this.gm) this.gm.later(0.7, () => { try { a.look('seat', ev.by, 1.6, 0.05); } catch { /* gone */ } }); }
  }
  // somebody else threw: his arm snaps forward (a bot's or a friend's whose hand is not streamed this instant)
  flick(seat) { const a = this.v.actors[seat]; if (!a || a.task || a.remoteOn) return; try { if (this.v.reactions) this.v.reactions.play(a, 'watch', { size: 1, target: -1 }, 0.6); } catch { /* none */ } }
  // a friend's swig from the bottle in his hand: his arm brings it to his mouth (fun-acts.js Swig), the bottle rides his hand (place)
  remoteGlug(ev) {
    const v = this.v, a = v.actors[ev.by]; if (!a || a.task || !MOVES.swig) return;
    const p = this.footOf(ev.id, new V()); if (!p) return;
    const act = PROP_ACTS.swig.make(a, { bottle: p.setY(TABLE_Y + 0.035), gesture: !!a.human, seed: (ev.t * 1000) | 0 }); a.act = act; act.pri = 2.5;
    for (const [t, nm, o] of [[1.0, 'gl_glug', { gain: 0.8 }], [1.2, 'gl_glug', { gain: 0.75, pitch: 1.1 }], [1.75, 'gl_burp', { gain: 0.9 }]]) if (this.gm) this.gm.later(t, () => this.sfx(nm, { ...o, pan: this.panOf(ev.by) }));
  }
  // the host's world (its own page): the poses come straight from it, no lag
  setWorld(W) { this.world = W; }
  // a friend: the host's stream of the moving things ({ s, b: [[id, ...pose]] })
  poses(m) { const t = this.v.T; for (const r of m.b || []) { const T = this.list[r[0]]; if (!T) continue; T.buf.push({ t, p: r.slice(1) }); if (T.buf.length > 10) T.buf.shift(); T.pred = null; } }
  // the host refused one of his: whatever he thought he held goes back to how the table has it
  refused(m) {
    this.log.push({ T: this.v.T, ev: 'no', id: m && m.id, why: m && m.why });
    if (this.mine && (!m || !m.id || m.id === this.mine.id)) {
      const e = this.mine.e, keep = this.mine.state === 'throwing' || this.mine.state === 'held' && m && /gap|gone|target|phase|paused/.test(m.why || '');
      if (keep) { this.mine.state = 'held'; this.mine.cock = false; const gm = this.gm; if (gm.cur) { gm.cur.keep = true; gm.finish(false); } gm.start('beerno', e, { silent: true }); return; } // (a beer that may not go now: it stays in his hand, the knuckle's "not now")
      this.drop(false); if (!this.gm.cur) this.gm.start('beerno', e, { silent: true });
    }
  }
  // ---------------------------------------------------------------------------------------------- his own hand
  holding() { return this.mine && this.mine.state !== 'gone' ? this.mine.id : null; }
  // the carry (gimmicks.js SETUPS.carry) for what he holds, started whenever his hand is free of other gimmicks
  carryOn() {
    const gm = this.gm, M = this.mine; if (!M || !gm || gm.cur || M.state === 'gone') return;
    const P = gm.cur = { g: 'carry', e: M.e, t: 0, dur: 1e9, target: -1, v: 0, fired: {}, nudge: new V(), K: M.e.K, lift: M.lift };
    gm.live = true; gm.hoverName = null; gm.setup(P);
  }
  // gimmicks.js finish() of a carry: cancelled = a card, the deck or a sign took his hand: the thing is put down where his hand is
  onCarryEnd(P, cancelled) {
    const M = this.mine; if (!M || P.e !== M.e) return;
    this.heldWorld(P, M.e.home);
    if (P.thrown || P.keep) return;
    if (cancelled) this.putAt(this.handPoint() || this.homeScreen(M.id), 'hand');
  }
  // where the held thing is, as the world sees it (from the overlay's small copy), into o.home-like { x, y, z, yaw }
  heldWorld(P, out) {
    const gm = this.gm, p = _a.copy(P.mini || _a.set(0, 0, -1)); gm.fromMini(p, p);
    out.x = p.x; out.y = Math.max(CLOTH_Y, p.y); out.z = p.z; out.yaw = Math.atan2(this.v.camera.position.x - p.x, this.v.camera.position.z - p.z); return out;
  }
  drop(thrown) {
    const M = this.mine; if (!M) return; this.mine = null;
    const gm = this.gm, T = this.list[M.id], P = gm && gm.cur && gm.cur.g === 'carry' && gm.cur.e === M.e ? gm.cur : null;
    // it leaves his fist from where his fist showed it: the same picture (near and life size) blends to where the table has it
    if (P && T && P.mini) { const g = M.e.group, w = this.heldWorld(P, {}); T.drawn.p.set(w.x, Math.max(CLOTH_Y, w.y), w.z); g.getWorldQuaternion(T.drawn.q); T.drawn.s = Math.min(2.2, CARRY_S / MINI); T.drawn.ok = true; T.blendT = 0; }
    if (P) { P.thrown = !!thrown; P.keep = true; gm.finish(false); }
  }
  // the cloth point under the mouse on this screen (or null)
  cursorCloth(ndc, out = new V(), y = CLOTH_Y) {
    const cam = this.v.camera; cam.updateMatrixWorld();
    _ray.origin.setFromMatrixPosition(cam.matrixWorld); _ray.direction.set(ndc.x, ndc.y, 0.5).unproject(cam).sub(_ray.origin).normalize();
    const d = _ray.direction, o = _ray.origin; if (d.y > -1e-4) return null;
    const t = (y - o.y) / d.y; out.set(o.x + d.x * t, CLOTH_Y, o.z + d.z * t); return out;
  }
  handPoint() { const h = this.v.hand; return h && h.mouseIn !== false ? this.cursorCloth(h.mouse, new V()) : null; }
  homeScreen(id) { const h = this.H[id] || [0, 0], s = toScreen(h[0], h[1], this.E, this.screenAngles()); return new V(s.x, CLOTH_Y, s.z); }
  // put what he holds down at a cloth point of this screen (kept inside the rim)
  putAt(p, how) {
    const M = this.mine; if (!M || !p) return false;
    const K = M.e.K, r = Math.hypot(p.x, p.z), lim = this.TR - K.r - 0.012; if (r > lim) { p.x *= lim / r; p.z *= lim / r; }
    const ev = toEven(p.x, p.z, this.E, this.screenAngles());
    const at = [+ev.x.toFixed(4), CLOTH_Y, +ev.z.toFixed(4)];
    this.v.onIntent({ type: 'thing', act: 'put', id: M.id, at });
    this.log.push({ T: this.v.T, mine: 'put', id: M.id, how, at });
    const T = this.list[M.id]; T.by = -1; T.rest = [at[0], at[1] + K.h / 2, at[2], 0, 0, 0, 1]; T.buf = []; T.pred = null;
    this.drop(false); this.sfx('gl_clunk', { gain: 0.5, pitch: 1.15 }); return true;
  }
  // F (his key): down where he points
  putKey() { if (!this.mine || this.mine.state === 'throwing') return false; const p = this.handPoint(); return this.putAt(p || this.homeScreen(this.mine.id), 'key'); }
  // take one into his hand
  take(id, o = {}) {
    const T = this.list[id], v = this.v; if (!T || this.mine) return false;
    if ((T.by >= 0 && T.by !== v.you) || T.spent) { this.gm.start('beerno', T.e, { silent: true }); this.log.push({ T: v.T, mine: 'notnow', id }); return true; }
    v.onIntent({ type: 'thing', act: 'take', id });
    this.mine = { id, e: T.e, state: 'taking', t0: v.T };
    T.blendT = 9; this.log.push({ T: v.T, mine: 'take', id });
    if (this.gm.cur && this.gm.cur.g !== 'carry') this.gm.finish(true);
    this.carryOn(); this.sfx('gl_clunk', { gain: 0.35, pitch: 1.4 });
    if (o.sip) this.gm.later(0.05, () => this.use());
    return true;
  }
  // left click while holding: what the kind does (kinds.js use)
  use() {
    const M = this.mine, gm = this.gm; if (!M || M.state === 'throwing') return false;
    const K = M.e.K, v = this.v;
    if (gm.cur && gm.cur.g !== 'carry') return false;
    if (gm.cur) { gm.cur.keep = true; gm.finish(false); }
    this.log.push({ T: v.T, mine: 'use', id: M.id, g: K.use });
    if (K.use === 'swig') { if (T_SEAT(M.id) !== v.you) { gm.start('beerno', M.e, { silent: true }); return true; } return gm.start('swig', M.e); } // (another's glass: never drunk, his 17 Dec 20:14)
    if (K.use === 'glug') return gm.start('glug', M.e);
    if (K.use === 'radio') return gm.start('radio', null);
    return false;
  }
  // the right button while holding: thrown where he aims (a person: at his head; else the first thing, the cloth or the grass under the mouse)
  throwAt(ndc, seat) {
    const M = this.mine, v = this.v; if (!M || M.state === 'throwing') return false;
    if (M.state === 'taking') { this.mine.throwAfter = { ndc: ndc.clone(), seat }; return true; }
    const A = this.screenAngles(), cam = v.camera, gm = this.gm;
    let to = null, target = -1;
    if (seat >= 0 && seat !== v.you && v.actors[seat]) { target = seat; to = headOf(seat, v.n); }
    else {
      cam.updateMatrixWorld(); _ray.origin.setFromMatrixPosition(cam.matrixWorld); _ray.direction.set(ndc.x, ndc.y, 0.5).unproject(cam).sub(_ray.origin).normalize();
      const hit = this.pickRay(_ray, M.id);
      let p = null;
      if (hit) p = hit.p; else { const c = this.cursorCloth(ndc, new V()); if (c && Math.hypot(c.x, c.z) < this.TR) p = c; else if (_ray.direction.y < -1e-3) { const t = -_ray.origin.y / _ray.direction.y; p = _a.copy(_ray.origin).addScaledVector(_ray.direction, Math.min(t, 8)); p.y = Math.max(0, p.y); } else p = _a.copy(_ray.origin).addScaledVector(_ray.direction, 4); }
      const e = toEven(p.x, p.z, this.E, A); to = [+e.x.toFixed(3), +p.y.toFixed(3), +e.z.toFixed(3)];
    }
    // from: his fist, where the world sees it
    const P = gm.cur && gm.cur.g === 'carry' && gm.cur.e === M.e ? gm.cur : null, f = P ? this.heldWorld(P, {}) : { x: cam.position.x, y: CLOTH_Y + 0.2, z: cam.position.z };
    const fe = toEven(f.x, f.z, this.E, A), from = [+fe.x.toFixed(3), +(f.y + M.e.K.h * 0.5).toFixed(3), +fe.z.toFixed(3)];
    v.onIntent({ type: 'thing', act: 'throw', id: M.id, from, to, target });
    M.state = 'throwing'; M.cock = true; M.tThrow = v.T;
    this.log.push({ T: v.T, mine: 'throw', id: M.id, target, to, from });
    return true;
  }
  // ---------------------------------------------------------------------------------------------- the pointer (index.js calls these)
  // a press (left button) not on a card or the deck: true when it is the things'
  down(ndc, cx, cy, ts) {   // (ts: the event's own time stamp, ms: a click is timed by when his finger moved, not when a slow frame let it through)
    if (this.off) return false;
    const v = this.v;
    const r0 = Number.isFinite(ts) ? ts / 1000 : realT();
    if (this.mine) { this.press = { t0: v.T, r0, x: cx, y: cy, holding: true, id: this.mine.id }; return true; }
    const gm = this.gm; if (!gm || !gm.canClick()) return false;
    const cam = v.camera; cam.updateMatrixWorld(); _ray.origin.setFromMatrixPosition(cam.matrixWorld); _ray.direction.set(ndc.x, ndc.y, 0.5).unproject(cam).sub(_ray.origin).normalize();
    const hit = this.pickRay(_ray, null); if (!hit) return false;
    if (hit.id === 'radio' && gm.radioButtonOn(_ray)) return false; // (a press on one of the radio's buttons is the button's: gimmicks.js)
    if (this.propNearer(ndc, hit)) return false; // (another prop whose middle the mouse is nearer: its click, gimmicks.js)
    this.press = { t0: v.T, r0, x: cx, y: cy, taking: true, id: hit.id };
    this.take(hit.id, { sip: false });
    return true;
  }
  move(cx, cy) { const p = this.press; if (p && !p.drag && Math.hypot(cx - p.x, cy - p.y) > THING_T.MOVE_PX) { p.drag = true; if (this.gm.cur && this.gm.cur.g === 'carry') this.gm.cur.lift = 0.012; } }
  up(ndc, ts) {
    const p = this.press; this.press = null; if (!p) return false;
    const quick = !p.drag && Math.min(this.v.T - p.t0, (Number.isFinite(ts) ? ts / 1000 : realT()) - p.r0) < THING_T.CLICK;   // (the view's clock in a stepped film, the real one in play)
    if (p.drag) { const c = this.cursorCloth(ndc, new V()); this.putAt(c || this.homeScreen(p.id), 'drag'); return true; }
    if (p.taking) { if (quick && this.list[p.id] && this.list[p.id].seat === this.v.you && this.mine) this.use(); return true; } // (his own glass: the click that takes it takes the first sip too)
    if (p.holding && quick) this.use();
    return true;
  }
  // a card took his hand: the thing goes down where the hand is (gimmicks.cancel does it through onCarryEnd); a card was let go now
  cardPlayed() { this.lastCard = this.v.T; }
  hover(ndc) {
    if (this.mine || !this.gm || !this.gm.canClick()) { this.hoverId = null; return; }
    const cam = this.v.camera; cam.updateMatrixWorld(); _ray.origin.setFromMatrixPosition(cam.matrixWorld); _ray.direction.set(ndc.x, ndc.y, 0.5).unproject(cam).sub(_ray.origin).normalize();
    const h = this.pickRay(_ray, null); this.hoverId = h && !(h.id === 'radio' && this.gm.radioButtonOn(_ray)) && !this.propNearer(ndc, h) ? h.id : null;
  }
  // the thing under an ndc point (the tests ask it), or null
  pickNdc(ndc) { const cam = this.v.camera; cam.updateMatrixWorld(); _ray.origin.setFromMatrixPosition(cam.matrixWorld); _ray.direction.set(ndc.x, ndc.y, 0.5).unproject(cam).sub(_ray.origin).normalize(); const h = this.pickRay(_ray, null); return h ? h.id : null; }
  // is another prop (gimmicks.js) under the mouse with its middle nearer the mouse than this thing's? The same measure as gimmicks.js pick: how far the
  // ray passes from the middle of each of its spheres, over the sphere's radius. Close props never steal each other's clicks
  propNearer(ndc, hit) {
    const gm = this.gm, e = gm.pick(ndc); if (!e || e.thing || e.btn) return false;
    const hp = e.group ? e.group.position : _a.set(e.home.x, e.home.y, e.home.z), r = e.hit.r, h = e.hit.h || r * 2, n = Math.max(1, Math.round(h / (r * 1.3)));
    let best = 9; for (let i = 0; i < n; i++) { _sp.center.set(hp.x, hp.y + (n === 1 ? h / 2 : (i + 0.5) / n * h), hp.z); const rr = r * (n === 1 ? 1 : 0.9); if (_ray.intersectSphere(_sp.set(_sp.center, rr), _c)) best = Math.min(best, _ray.distanceToPoint(_sp.center) / rr); }
    return best < hit.d * 0.7;   // (clearly nearer its middle: a click on a bottle that stands by a phone is the bottle's)
  }
  // the nearest thing along a ray (as this screen draws it), not one in a hand: { id, p }
  pickRay(ray, skip) {
    let best = null, bd = 1e9;
    for (const id in this.list) {
      const T = this.list[id]; if (id === skip || T.by >= 0 || !T.vis || !T.drawn.ok || (this.mine && this.mine.id === id) || T.e.busy || T.e.flying) continue;
      const g = T.e.group, s = T.drawn.s, up = _b.set(0, 1, 0).applyQuaternion(g.quaternion), r = Math.max(T.K.r + 0.014, 0.034) * s, n = Math.max(1, Math.round(T.K.h / (r * 1.3)));
      for (let i = 0; i < n; i++) {
        _sp.center.copy(g.position).addScaledVector(up, (n === 1 ? 0.5 : (i + 0.5) / n) * T.K.h * s); _sp.radius = r;
        if (ray.intersectSphere(_sp, _c)) { const d = ray.distanceToPoint(_sp.center) / r + ray.origin.distanceTo(_sp.center) * 0.01; if (d < bd) { bd = d; best = { id, p: _sp.center.clone(), d: ray.distanceToPoint(_sp.center) / r }; } }
      }
    }
    return best;
  }
  // ---------------------------------------------------------------------------------------------- every frame
  update(dt) {
    const v = this.v; if (!v.n || !v.camera) return;
    const A = this.screenAngles();
    if (this.mine) {
      const M = this.mine;
      if (M.state === 'taking' && v.T - M.t0 > THING_T.WAIT) { this.drop(false); }
      else {
        if (M.state === 'held' && M.throwAfter) { const t = M.throwAfter; M.throwAfter = null; this.throwAt(t.ndc, t.seat); }
        if (M.state === 'throwing' && v.T - M.tThrow > THING_T.WAIT) { M.state = 'held'; M.cock = false; }
        this.carryOn();
      }
    }
    for (const id in this.list) this.place(this.list[id], dt, A);
    this.spread(A);
    this.knock(dt, A);
    // the hover glow, and where the glasses stand for the others' swigs (social.js reads home.p)
    for (const id in this.list) { const T = this.list[id], e = T.e; e.k += ((this.hoverId === id ? 1 : 0) - e.k) * Math.min(1, dt * 14); const w = 0.2 * e.k; for (const m of e.mats || []) if (m.emissive) m.emissive.setRGB(0.165 * (T.kind === 'glass') + w, 0.08 * (T.kind === 'glass') + w * 0.62, w * 0.2); }
    const soc = v.reactions && v.reactions.social;
    if (soc && soc.home) for (const [a, h] of soc.home) { const T = this.list['shot' + a.seat]; if (T && T.drawn.ok) h.p.set(T.e.home.x, TABLE_Y + 0.002, T.e.home.z); }
  }
  // the pose this screen has for a free thing, on the even table: the host's world, the stream, a throw's guess, where it rests, home
  evenPose(T, dt) {
    if (this.world) { const p = this.world.pose(T.id); return p; }
    if (T.buf.length) {
      const tp = this.v.T - THING_T.LAG, B = T.buf; let i = 0; while (i + 1 < B.length && B[i + 1].t <= tp) i++;
      const s0 = B[i], s1 = B[Math.min(i + 1, B.length - 1)], u = s1.t > s0.t ? clamp((tp - s0.t) / (s1.t - s0.t), 0, 1) : 1;
      if (this.v.T - B[B.length - 1].t < 0.35 || !T.rest) { const p = s0.p.slice(); for (let k = 0; k < 3; k++) p[k] += (s1.p[k] - s0.p[k]) * u; _q.set(s0.p[3], s0.p[4], s0.p[5], s0.p[6]).slerp(_q2.set(s1.p[3], s1.p[4], s1.p[5], s1.p[6]), u); p[3] = _q.x; p[4] = _q.y; p[5] = _q.z; p[6] = _q.w; return p; }
      T.buf = [];
    }
    if (T.pred) { // a throw, before the host's stream has it: the same launch the host gave it (src/things/world.js)
      const P = T.pred; P.t += dt; const t = P.t, y = P.p0[1] + P.v[1] * t - 4.905 * t * t, low = Math.hypot(P.p0[0] + P.v[0] * t, P.p0[2] + P.v[2] * t) < this.TR ? CLOTH_Y + T.K.r : T.K.r;
      if (t > P.dur) T.pred = null;
      return [P.p0[0] + P.v[0] * t, Math.max(low, y), P.p0[2] + P.v[2] * t, 0, 0, 0, 1];
    }
    if (T.rest) return T.rest;
    const h = this.H[T.id] || [0, 0]; return [h[0], CLOTH_Y + T.K.h / 2, h[1], 0, 0, 0, 1];
  }
  // draw one thing on this screen
  place(T, dt, A = this.screenAngles()) {
    const v = this.v, e = T.e, g = e.group, gm = this.gm;
    if (e.busy || e.flying) { T.drawn.ok = false; return; }                                  // (beer.js has it: a beer on its way to a face)
    if (gm && gm.cur && gm.cur.e === e) { T.vis = true; g.visible = true; if (gm.cur.mini) this.heldWorld(gm.cur, e.home); T.drawn.ok = false; return; } // (his hand has it: gimmicks.js)
    if (this.mine && this.mine.id === T.id) { T.drawn.ok = false; return; }                   // (in his hand between two of his gimmicks)
    T.vis = !T.spent; g.visible = T.vis; if (!T.vis) { T.drawn.ok = false; return; }
    const P = _a, Qd = _q, eye = v.camera.position; let s = 1;
    const holder = T.by >= 0 && T.by !== v.you ? v.actors[T.by] : null;
    const swigger = !holder && T.seat >= 0 && T.by < 0 ? v.actors[T.seat] : null, Asw = swigger && swigger.act && !swigger.act.ended && swigger.act.tag === 'swig' && swigger.arms[1].mode === 'swig' && swigger.arms[1].t >= 0.5 && swigger.arms[1].t <= 1.75 ? swigger.arms[1] : null;
    if (holder || Asw) { // in somebody's right hand: upright in his fist, tipped along his knuckles in a swig (as social.js held the glass)
      const Ar = Asw || holder.arms[1], o = Ar.out, upv = _b.set(0, 1, 0);
      if (Ar.mode === 'swig') { upv.copy(o.X).multiplyScalar(-(Ar.side || -1) * (o.X.y >= 0 ? 1 : -1)).normalize(); }
      P.copy(o.G).addScaledVector(upv, -T.K.grip * 0.9); Qd.setFromUnitVectors(UP, upv);
      _q2.setFromAxisAngle(UP, Math.atan2(eye.x - P.x, eye.z - P.z)); Qd.multiply(_q2);
      s = this.drawScale(T, P, eye);
    } else {
      const p = this.evenPose(T, dt); if (!p) { g.visible = false; T.drawn.ok = false; return; }
      const sc = toScreen(p[0], p[2], this.E, A);
      const fix = T.homeFix && this.atHome(T, p) ? T.homeFix : null; if (fix) { sc.x += fix.dx; sc.z += fix.dz; } T.fixNow = !!fix;
      Qd.set(p[3], p[4], p[5], p[6]); _q2.setFromAxisAngle(UP, sc.dth); Qd.premultiply(_q2);
      const up = _b.set(0, 1, 0).applyQuaternion(Qd);
      P.set(sc.x, p[1], sc.z).addScaledVector(up, -T.K.h / 2);
      if (up.y > 0.97) Qd.setFromAxisAngle(UP, Math.atan2(eye.x - P.x, eye.z - P.z));   // (upright: its front to this eye: the labels, the radio's buttons)
      s = this.drawScale(T, P, eye);
    }
    // a change of who has it (a hand took it, it came down) is a short blend, never a jump
    if (T.blendT < THING_T.BLEND && T.drawn.ok) { T.blendT += dt; const u = sm(0, THING_T.BLEND, T.blendT); P.lerpVectors(T.drawn.p, P, u); Qd.slerpQuaternions(T.drawn.q, Qd, u); s = T.drawn.s + (s - T.drawn.s) * u; }
    T.drawn.p.copy(P); T.drawn.q.copy(Qd); T.drawn.s = s; T.drawn.ok = true;
    if (g.parent !== this.rootObj()) { g.removeFromParent(); this.rootObj().add(g); }
    g.position.copy(P); g.quaternion.copy(Qd);
    if (T.kind === 'radio') { g.scale.set(s, s, 1); e.boost = s; } else g.scale.setScalar(s);
    e.home.x = P.x; e.home.y = P.y; e.home.z = P.z; e.home.yaw = Math.atan2(eye.x - P.x, eye.z - P.z);
  }
  rootObj() { const t = this.v.tableObj && this.v.tableObj(); return t ? t.root : this.v.scene; }
  // across the table a small thing is drawn a little bigger, so it reads (the radio: wider and taller, never deeper, as before)
  drawScale(T, P, eye) { const d = Math.hypot(eye.x - P.x, eye.z - P.z); return T.kind === 'glass' ? 1 + 0.4 * sm(0.9, 1.8, d) : T.kind === 'radio' ? (T.fixNow ? T.homeFix.boost : Math.min(1.3, radioBoost(d))) : 1; }
  // things standing against each other on a side this screen squeezes would overlap here: nudged apart in this picture only, never sent
  spread() {
    const L = []; for (const id in this.list) { const T = this.list[id]; if (T.drawn.ok && T.by < 0 && T.vis && T.e.group.parent === this.rootObj() && T.drawn.p.y < CLOTH_Y + 0.01) L.push(T); }
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
      const a = L[i].e.group.position, b = L[j].e.group.position, need = L[i].K.r * L[i].drawn.s + L[j].K.r * L[j].drawn.s + 0.004, dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
      if (d < need && d > 1e-5) { const k = (need - d) / 2 / d; a.x -= dx * k; a.z -= dz * k; b.x += dx * k; b.z += dz * k; }
    }
  }
  // his hand going fast through a standing thing knocks it over (never with a card in it, nor just after a card play): judged here, sent
  knock(dt, A) {
    const v = this.v, h = v.hand, gm = this.gm; if (!h || dt <= 0) { this.hp = null; this.hm = null; return; }
    const busy = h.drag || h.pressing || (h.landing && h.landing.length) || v.T - this.lastCard < KNOCK.AFTER_CARD || (gm && gm.cur && gm.cur.g !== 'carry') || h.mouseIn === false;
    const p = busy ? null : this.cursorCloth(h.mouse, new V(), CLOTH_Y + KNOCK.HAND_Y); if (!p || Math.hypot(p.x, p.z) > this.TR) { this.hp = null; this.hm = null; return; }   // (his hand sweeps a few cm over the cloth: where the mouse's ray is at that height)
    const prev = this.hp, pm = this.hm; this.hp = p; this.hm = h.mouse.clone(); if (!prev || !pm) return;
    const dx = p.x - prev.x, dz = p.z - prev.z, L = Math.hypot(dx, dz), sp = L / dt, ssp = Math.hypot(h.mouse.x - pm.x, h.mouse.y - pm.y) / dt;
    if (sp < KNOCK.SPEED || ssp < KNOCK.SCREEN || L > 0.45 || h.hover >= 0) return;   // (a jump of the pointer, out of the page and back, is no sweep; nor is a hand over his own cards)
    for (const id in this.list) {
      const T = this.list[id]; if (T.by >= 0 || !T.drawn.ok || !T.vis || (this.mine && this.mine.id === id) || T.kind === 'radio') continue;
      const q = T.e.group.position; if (q.y > CLOTH_Y + 0.01 || (this.knockAt[id] || -9) > v.T - 0.6) continue;
      const up = _b.set(0, 1, 0).applyQuaternion(T.e.group.quaternion); if (up.y < 0.9) continue;
      const u = clamp(((q.x - prev.x) * dx + (q.z - prev.z) * dz) / (L * L), 0, 1), cx = prev.x + dx * u - q.x, cz = prev.z + dz * u - q.z;
      if (Math.hypot(cx, cz) > T.K.r * T.drawn.s + 0.025) continue;
      this.knockAt[id] = v.T;
      const e0 = toEven(q.x, q.z, this.E, A), e1 = toEven(q.x + dx / L * 0.05, q.z + dz / L * 0.05, this.E, A), dir = [+(e1.x - e0.x).toFixed(3), +(e1.z - e0.z).toFixed(3)];
      v.onIntent({ type: 'thing', act: 'knock', id, dir, sp: +Math.min(6, sp).toFixed(2) });
      this.log.push({ T: v.T, mine: 'knock', id, sp });
      this.sfx('gl_tick', { gain: 0.6, pitch: 0.9 });
    }
  }
  // where a thing's foot is drawn on this screen (world)
  footOf(id, out) { const T = this.list[id]; if (!T) return null; return out.set(T.e.home.x, T.e.home.y, T.e.home.z); }
  panOf(seat) { return this.gm && this.gm.panOf ? this.gm.panOf(seat) : 0; }
  sfx(name, o) { if (this.gm) this.gm.sfx(name, o); }
}
const T_SEAT = (id) => { const m = /^shot(\d)$/.exec(id); return m ? +m[1] : -1; };
