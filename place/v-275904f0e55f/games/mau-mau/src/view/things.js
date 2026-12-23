// THE THINGS ON EVERY SCREEN (the things round, 20 Dec; his 14:13 "everything on the table needs to be movable and stuff that can be taken in the
// hand or moved like someone would take a radio click it move it somewhere else"; 14:30 "left click you take a sip of it and right click you throw
// where you aimed"; 14:41 "with physics everything is much more fun"; 18 Dec 00:37 "people should be able to see all things others do in general").
// CONTRACT.md "Things". The beers, every rakija glass and the radio are real objects:
//   - (the glass fix, 20 Dec; his 20:11 "left click hold you hold. you release the item drops. that is the best option. have drink on something
//     else ... a button or right click"; "holding left and right click drinks if you stop right click the arm stops doing it") his left button
//     pressed on one takes it into his right hand (first person: it rides his fist, gimmicks.js SETUPS.carry) for as long as the button stays down;
//     let go and it is put down (round 3, 22 Dec: always, wherever his hand is: past the table at its nearest edge, over a person in front of him, not
//     moved back where it stood); only a real swing (HOLD.THROW and HOLD.TRAVEL) lets it fly: the way he swung, or at the person he swung to. Which of
//     the two it will be is shown before he lets go: letGo() below, the hint's lit row, the glow and the ring (gimmicks.js stepAim). Esc puts it back;
//   - the right button held while he holds his own glass or a beer: his arm brings it to his mouth and he drinks for as long as it stays down
//     (every full second at the mouth is one of today's shots); let go and the arm comes down; with the radio a right click is on/off;
//   - (round 3) the right button with an empty hand never breaks, spills or knocks anything by a click: on the radio it is on/off, on the bowl a chip, on
//     any other thing a slip says to take it first (rightAt). Pressed on a standing glass or bottle and swung across it, it knocks it over that way;
//   - a sign or a laugh key takes his hand: the thing is put down where his hand is (gimmicks.js cancel: onCarryEnd);
//   - everyone else's: drawn in the holder's right hand, or where the host's physics has it (src/things/world.js; a friend plays the host's stream
//     back 0.1 s late), each screen carrying it between the two seats it lies between (src/things/table.js toScreen) and turning an upright one
//     to face its own eye (the labels, the radio's buttons from every seat: his 18 Dec 02:23).
// The looks are thing-looks.js (swappable); nothing here knows how a thing looks, only its kind (src/things/kinds.js) and the look's markers.
import { PlayClock, WRAP } from '../net/smooth.js';
import * as THREE from 'three';
import { TABLE_Y, seatAngle, viewAngle } from './rig.js';
import { SPOTS } from './table-set.js';
import { RH } from './youhands.js';
import { CARRY_S } from './gimmicks.js';
import { lookFor, radioFace, radioButtons, markerY, glassFill, bowlFill } from './thing-looks.js';
import { radioBoost } from './radio-face.js';
import { radioSpot, layoutFor, shiftedPlace } from './shared-layout.js';
import { KINDS, kindOf } from '../things/kinds.js';
import { CLOTH_Y, tableR, evenAngles, toScreen, toEven, homes, homePose, downQ, downY, headOf } from '../things/table.js';
import { upOf, launchVel, flightTime } from '../things/world.js';
import { ownerOf } from './shared-layout.js';
import { thingIds } from '../engine.js';
import { PROP_ACTS } from './acts.js';
import { MOVES } from './moves.js';
import { GRIPS, thingInHand, faceEye, pointOf, gripAt } from './grips.js';
import { Drinks, CLINK } from './drinks.js';
import { DRINK, frontOf } from '../engine.js';
import { useMethods, SWING_TOSS } from './thing-uses.js';
import { playMethods } from './play.js';
import { HOLD_LEVEL } from './play-acts.js';   // (the play round: the keys, the fingertip, handing over, the coin's crowd, the bowl's flick, fire, landings)
import { useOf, rowOf, tableUse } from '../mouse-map.js';
import { phoneMethods } from './phone-use.js';
import { jointMethods } from './joint.js'; import { lipsPose } from './joint-acts.js';   // (the joint round: smoked, lit, passed)
import { isJoint } from '../things/roll.js';
import { chipMethods, offerSpot } from './chips.js';   // (the chips round: the bowl's eat, the chip thrown, the bowl offered)   // (the phone round: the phones' up, apps, texts, photos)   // (the table-life round: the spinner, the lighters and the coins: their uses)

const V = THREE.Vector3, Q = THREE.Quaternion, PI = Math.PI, MINI = RH.mini;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const HP = { pos: new V(), quat: new Q(), scale: 1 };
export const TOAST_BIG = 1.5;   // (how much bigger another's glass raised to clink is drawn: see place())
const _a = new V(), _b = new V(), _c = new V(), _q = new Q(), _q2 = new Q(), _ray = new THREE.Ray(), _sp = new THREE.Sphere(), _m = new THREE.Matrix4(), UP = new V(0, 1, 0);
export const THING_T = { CLICK: 0.25, MOVE_PX: 7, FAR_PX: 45, LATE: 0.6, WAIT: 2.5, LAG: 0.1, BLEND: 0.22, PLAY_GAP: 0.4 };   // (a click: under 0.25 s and 7 px; a friend's stream is played 0.1 s late)
// holding (the glass fix): a let-go with the mouse faster than THROW ndc a second (3 = a screen and a half a second; measured over the last WIN s) is
// a throw, slower is a drop (the line the old sweep-knock used for "a quick hand": a calm carry stays under it; a guess his play sets); the throw lands DIST m ahead of the hand (more for a
// faster swing); while he drinks his head tips back TILT radians (the grips round: the bottle rises into view, not over his cards; a chug from the
// rakija bottle TILT_CHUG: the drinks round's last review, "the table is barely in view"); a flick knocks at FLICK m/s; the arm takes UP s to the mouth and DOWN s back; a full SHOT s at the mouth is a shot
// (round 3) a swing is also at least TRAVEL ndc of way (a twitch of the hand while letting go is fast but short: no throw), and it is at the person it
// goes to when he is within REACH ndc further on
export const HOLD = { SAD: 0.55, TILT: 0.33, TILT_CHUG: 0.22, TILT_TOKE: 0.05, THROW: 3.0, TRAVEL: 0.2, REACH: 0.3, WIN: 0.1, DIST: [0.45, 0.4, 2.2], FLICK: 2.5, UP: 0.35, DOWN: 0.22, SHOT: 1.0, AT_MOUTH: 0.85, FALL_DK: 0.3, GLUG: 0.34 };

export class Things {
  constructor(view) {
    this.gripped = new Set();   // (the grips round: the people whose right hand holds a thing this frame)
    this.v = view; this.list = {}; this.world = null; this.mine = null; this.press = null; this.log = []; this.knockAt = {}; this.lastCard = -9;
    this.hoverId = null; this.off = false; this.knock = null; this.slip = null; this.samples = []; this.spills = [];
    this.drinks = new Drinks(this);   // (the drinks round: the levels, the pour, the spills, živeli: src/view/drinks.js)
  }
  get gm() { return this.v.gimmicks; }
  // ---------------------------------------------------------------------------------------------- the table was built (view.setTable): the things
  attach() { for (const s of this.attachSteps()) void s; }
  *attachSteps() { // (a step at a time inside the place: shared/seat.js)
    this.detach();
    const v = this.v, n = v.n; if (!n || !v.scene) return; let k = 0;
    this.E = evenAngles(n); this.H = homes(n); this.TR = tableR(n); this.mine = null; this.press = null;
    const root = v.tableObj && v.tableObj() ? v.tableObj().root : v.scene;
    for (const id of thingIds(n)) {
      if (k++ % 3 === 0) yield 14; const kind = kindOf(id), grp = lookFor(id), gy = markerY(grp, 'grip'), K = gy != null && Math.abs(gy - KINDS[kind].grip) > 1e-4 ? { ...KINDS[kind], grip: gy } : KINDS[kind];   // (a look's own grip marker says where the hand holds it)
      const e = { name: id, thing: true, kind, K, group: grp, home: { x: 0, y: CLOTH_Y, z: 0, yaw: 0 }, hit: { r: K.r + 0.012, h: K.h }, mats: grp.userData.mats || [], k: 0 };
      if (kind === 'radio') Object.assign(e, radioFace(grp), { buttons: radioButtons(grp), boost: 1 });
      root.add(grp);
      const T = this.list[id] = { id, kind, K, e, by: -1, rest: null, buf: [], pred: null, drawn: { p: new V(), q: new Q(), s: 1, ok: false }, from: null, blendT: 9, seat: /^shot(\d)$/.test(id) ? +id.slice(4) : -1, vis: true };
      if (kind === 'joint') { T.j = null; T.vis = false; grp.visible = false; }   // (there until made: jointState)
      if (/^bottle[AB]$/.test(id) || id === 'radio' || id === 'rakija') { if (SPOTS.gim) SPOTS.gim[id] = e; } // (beer.js flies the bottles, gimmicks.js presses the radio's buttons)
      if (T.seat === v.you && SPOTS.gim) SPOTS.gim[id] = e; // (his own glass: the swig's hold reads it)
      this.usesInit(T); this.playInit(T); if (kind === 'phone') this.phInit(T); if (K.flat && SPOTS.gim) SPOTS.gim[id] = e;   // (the table-life round: the "?" help finds the small things there)
    }
    for (const id in this.list) this.list[id].homeFix = null;   // (the table-life round: rule 2, no screen nudges a thing on its own: the radio stands at its one home, src/things/table.js HOME_FIX; homeFixes() is no longer called)
    for (const id in this.list) this.place(this.list[id], 0);
  }
  atHome(T, p) { const h = this.H[T.id]; return !!h && Math.hypot(p[0] - h[0], p[2] - h[1]) < 0.012 && Math.abs(p[4]) < 0.05 && Math.abs(p[3]) < 0.05 && Math.abs(p[5]) < 0.05; }
  detach() { this.playDispose(); this.phDispose(); this.ui = null; for (const id in this.list) { const g = this.list[id].e.group; if (g) g.removeFromParent(); } this.list = {}; }
  entry(id) { const T = this.list[id]; return T ? T.e : null; }
  // the seat angles this screen draws (the viewer at his own seat angle, the others on its arc)
  screenAngles() { const v = this.v, out = []; for (let s = 0; s < v.n; s++) out.push(s === v.you ? seatAngle(v.you, v.n) : v.actors[s] ? v.actors[s].angle : viewAngle(s, v.n, v.you)); return out; }
  // ---------------------------------------------------------------------------------------------- what the table says (snapshot, events)
  apply(snap) {
    if (!snap || !snap.things) return;
    for (const id in this.list) {
      const T = this.list[id], st = snap.things[id]; if (!st) continue;
      if (st.p !== undefined && !this.world && (!T.buf.length || this.v.T - T.buf[T.buf.length - 1].t > 0.5) && !(st.p === null && (T.tossP || (T.tossEndT != null && this.v.T - T.tossEndT < 4)))) T.rest = st.p;   // (a coin just tossed lies where its toss ended till the host's physics reports it)
      const was = T.by; T.by = st.by;
      if (this.mine && this.mine.id === id) {
        if (this.mine.state === 'taking' && st.by === this.v.you) this.mine.state = 'held';
        else if (this.mine.state === 'held' && st.by !== this.v.you) this.drop(false);
      }
      if (was !== T.by) T.blendT = 0;
      // (the glass fix) the table says it is in his hand, his screen holds nothing: a take answered after he had let go. It goes down where it is
      if (st.by === this.v.you && !(this.mine && this.mine.id === id)) { if (T.ghost == null) T.ghost = this.v.T; else if (this.v.T - T.ghost > 1) { T.ghost = null; const e = this.evenAt(id) || this.H[id] || [0, 0]; this.v.onIntent({ type: 'thing', act: 'put', id, at: [e[0], CLOTH_Y, e[1]] }); this.log.push({ T: this.v.T, mine: 'put', id, how: 'ghost' }); } } else T.ghost = null;
      T.spent = !!(snap.beers && /^bottle/.test(id) && !snap.beers[id]);
      if (st.j !== undefined) this.jointState(T, st.j);   // (the joint round)
      this.useSnap(T, st); this.playSnap(T, st); if (T.ph) this.phSnapApply(T, st); if (typeof st.left === 'number') this.bowlLeft(T, st.left);   // (the chips round: the chips in the bowl)
      if (T.by >= 0 && T.by !== this.v.you && !T.K.flat && !!st.dr !== !!T.drinkAct) this.remoteDrink(id, T.by, !!st.dr);   // (a spinner spun or a lighter lit says dr too: not a drink, thing-uses.js useSnap)   // (somebody drinking from what he holds: his arm up, as the table has it, also for one who came late)
    }
    this.drinks.apply(snap);
  }
  event(ev) {
    if (!ev) return;
    this.drinks.event(ev);
    if (ev.type === 'drunk' && ev.act === 'cough' && ev.seat === this.v.you && this.mine) { this.mine.coughUntil = this.v.T + Math.max(0.3, (ev.until ?? ev.t + 1) - ev.t); return; }   // (the drunk-high round: the bottle off his lips a moment)
    if (ev.type === 'thingrest') { for (const [id, p] of ev.b || []) { const T = this.list[id]; if (T) T.rest = p; } return; }
    if (ev.type === 'thingbump') { if (ev.wet) { this.downSnd('glass', { gain: 1.2, pan: this.panOf(ev.seat) }); this.soaked(ev); } else this.bump(ev); return; }   // (wet: the rakija in it went over him, the play round)
    if (ev.type === 'newround') { for (const id in this.list) { this.list[id].pred = null; this.refill(id); } return; }   // (the grips round: every glass full again at the deal)
    if (ev.type === 'prop' && ev.g === 'seed' && typeof ev.left === 'number' && this.list.bowl) { this.bowlLeft(this.list.bowl, ev.left); return; }   // (the chips round: a chip thrown came out of the bowl)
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
    if (ev.type === 'roll') { this.jointMade(ev); return; }   // (the joint round: a new one, in the hand that rolled it)
    if (ev.type !== 'thing') return;
    const T = this.list[ev.id]; if (!T) return; const v = this.v, mine = ev.by === v.you;
    this.log.push({ T: v.T, ev: ev.act, id: ev.id, by: ev.by });
    if (this.playEvent(ev, T, mine)) return;   // (the play round: offer, tip, burn; and what a take out of a hand, a toss, an end mean to it)
    if (T.ph && this.phEvent(ev, T, mine)) return;   // (the phone round: up, text, snap)
    if (T.kind === 'joint' && this.jointEvent(ev, T, mine)) return;   // (the joint round: a drag, the flame, the ash, held out, the roach)
    if (this.useEvent(ev, T, mine)) return;   // (the table-life round: spin, flick, toss)
    if (ev.act === 'eat') { this.eaten(ev, T, mine); return; }   // (the chips round: chips.js)
    if (ev.act === 'drink') { if (!mine) this.remoteDrink(ev.id, ev.by, !!ev.on, ev); if (ev.on) this.drankFrom(ev, T); return; }
    if (ev.act === 'pour' || ev.act === 'raise' || ev.act === 'cheers') return;   // (the drinks round: drinks.js draws them from the table's word)
    if (T.drinkAct) this.remoteDrink(ev.id, T.by, false);
    if (ev.act === 'knock') { this.knocked(ev, T); return; }
    if (ev.act === 'take') { T.by = ev.by; T.blendT = 0; T.pred = null; if (!mine) this.sfx('gl_tick', { gain: 0.35, pitch: 1.1, pan: this.panOf(ev.by) }); return; }
    // (the drinks round: a put with no `at` is a bot's timed act putting it back at its home)
    if (ev.act === 'put' && mine && ev.home !== undefined && this.mine && this.mine.id === ev.id) this.passOut();   // (the drunk-high round: the table put it down for him: OUT or DEAD)
    if (ev.act === 'put') { T.by = -1; T.rest = ev.at ? this.restAt(T, ev.at) : null; T.buf = []; T.pred = null; T.blendT = mine ? 9 : 0; if (!mine) this.downSnd(T.kind, { gain: 0.7, pan: this.panOf(ev.by) }, T); return; }
    if (ev.act === 'throw') {
      T.by = -1; T.blendT = 9;
      const T0 = flightTime(ev.from, ev.to); T.pred = { p0: ev.from.slice(), v: ev.fall ? [0, 0, 0] : launchVel(ev.from, ev.to, T0), t: 0, dur: T0 + 0.4 }; T.buf = [];
      if (mine && this.mine && this.mine.id === ev.id) this.drop(true);
      if (!ev.fall) this.sfx('throw', { gain: 1, pan: this.panOf(ev.by) });
      if (!mine && !ev.fall) this.flick(ev.by);
    }
  }
  // where a thing set down at `at` (its foot, the even table) lies: upright, a joint on its side
  restAt(T, at) { return [at[0], at[1] + downY(T.id), at[2], ...downQ(T.id, at[0], at[2])]; }
  // a glass or a bottle meeting the table (his picks, 21 Dec); the bowl and the radio as a bottle, heavy; the light things (coin, lighter, phone, spinner) silent
  downSnd(kind, o, T) { const n = kind === 'glass' ? 'glass_down' : ['bottle', 'rakija', 'bowl', 'radio'].includes(kind) ? 'bottle_down' : null; o = { ...o, kind }; if (n && T && this.v.ear) this.v.ear.put(T, n, o); else if (n) this.sfx(n, o); }   // (T: on its way back to the table: heard when it stands, table-ear.js)
  // a thrown thing hit a person: he flinches, and glares at the thrower
  bump(ev) {
    const v = this.v, R = v.reactions, a = v.actors[ev.seat];
    this.downSnd((this.list[ev.id] || {}).kind, { gain: 1.2, pan: this.panOf(ev.seat) });
    if (ev.seat === v.you) { if (v.kick) v.kick(0.8); return; }
    if (a && R) { try { R.play(a, 'flinch', { target: ev.by, seed: 11 }, 2.2); } catch { /* no act */ } if (this.gm) this.gm.later(0.7, () => { try { a.look('seat', ev.by, 1.6, 0.05); } catch { /* gone */ } }); }
  }
  // somebody else threw: his arm snaps forward (a bot's or a friend's whose hand is not streamed this instant)
  flick(seat) { const a = this.v.actors[seat]; if (!a || a.task || a.remoteOn) return; try { if (this.v.reactions) this.v.reactions.play(a, 'watch', { size: 1, target: -1 }, 0.6); } catch { /* none */ } }
  // a friend's swig from the bottle in his hand: his arm brings it to his mouth (fun-acts.js Swig), the bottle rides his hand (place)
  remoteGlug(ev) {
    const v = this.v, a = v.actors[ev.by]; if (!a || a.task || !MOVES.swig) return;
    const p = this.footOf(ev.id, new V()); if (!p) return;
    const act = PROP_ACTS.swig.make(a, { bottle: p, grip: this.list[ev.id] ? this.list[ev.id].kind : 'bottle', gesture: !!a.human, seed: (ev.t * 1000) | 0 });   // (the grips round: its foot; the hand in its grip)
    a.act = act; act.pri = 2.5;   // (the drinks round: this line had gone into the comment above, so a friend's swig never raised his arm)
    for (const [t, nm, o] of [[1.0, 'gulp', { gain: 0.8 }], [1.75, 'gl_burp', { gain: 0.9 }]]) if (this.gm) this.gm.later(t, () => (nm === 'gulp' || (!this.v.life || this.v.life.may(ev.by))) && this.sfx(nm, { ...o, pan: this.panOf(ev.by), seat: ev.by }));
  }
  // the host's world (its own page): the poses come straight from it, no lag
  setWorld(W) { this.world = W; }
  // a friend: the host's stream of the moving things ({ s, b: [[id, ...pose]] })
  poses(m) { const t = this.v.T, s = m.s > 0 ? (this.clock || (this.clock = new PlayClock())).push((m.s * 1000) % WRAP, t + (this.v.sinceFrame ? this.v.sinceFrame() : 0)) : null; for (const r of m.b || []) { const T = this.list[r[0]]; if (!T) continue; T.buf.push({ t, s, p: r.slice(1) }); if (T.buf.length > 10) T.buf.shift(); T.pred = null; } }
  // the host refused one of his: whatever he thought he held goes back to how the table has it
  refused(m) {
    this.log.push({ T: this.v.T, ev: 'no', id: m && m.id, why: m && m.why });
    if (m && (m.act === 'up' || m.act === 'text' || m.act === 'snap')) { if (m.act === 'text' && this.ui) { this.ui.note = { t: this.v.T, w: 'NIJE POSLATO' }; this.ui.dirty = true; } return; }   // (the phone round: a phone act the table did not take leaves it in his hand)
    if (m && (m.act === 'toke' || m.act === 'tap' || m.act === 'light')) { if (this.mine && m.act === 'toke') this.mine.tk = null; return; }   // (the joint round: it stays in his hand, his arm comes down)
    if (m && m.act === 'drink') { if (this.mine && this.mine.drink && (!m.id || m.id === this.mine.id)) this.mine.drink = null; return; } // (a drink the table did not take: his arm comes down)
    if (this.mine && (!m || !m.id || m.id === this.mine.id)) {
      const e = this.mine.e;
      if (this.mine.state === 'throwing') { this.mine.state = 'held'; if (this.press) return; const f = this.mine.from; if (f && Math.hypot(f[0], f[1]) < this.TR - this.mine.e.K.r) this.putEven([f[0], CLOTH_Y, f[1]], 'refused'); else this.putAt(this.fistPoint() || this.handPoint() || this.homeScreen(this.mine.id), 'refused'); if (!this.gm.cur) this.gm.start('beerno', e, { silent: true }); return; } // (a beer that may not go now: he has let go of it, so it goes back down where he took it from (off the cloth: under his fist), and the knuckle's "not now")
      this.drop(false); if (!this.gm.cur) this.gm.start('beerno', e, { silent: true });
    }
  }
  // ---------------------------------------------------------------------------------------------- his own hand
  // (the drunk-high round) OUT or DEAD: whatever is in his hand goes (the engine puts it down where it stood), no button held any more
  passOut() { this.press = null; const M = this.mine; if (!M) return; M.drink = null; M.raise = null; this.drop(false); this.log.push({ T: this.v.T, mine: 'passOut', id: M.id }); }
  holding() { return this.mine && this.mine.state !== 'gone' ? this.mine.id : null; }
  // the carry (gimmicks.js SETUPS.carry) for what he holds, started whenever his hand is free of other gimmicks
  carryOn() {
    const gm = this.gm, M = this.mine; if (!M || !gm || gm.cur || M.state === 'gone') return;
    const P = gm.cur = { g: 'carry', e: M.e, t: 0, dur: 1e9, target: -1, v: 0, fired: {}, nudge: new V(), K: M.e.K, lift: M.lift, grip: kindOf(M.id) };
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
    const M = this.mine; if (!M) return; this.mine = null; this.useLetGo(M); if (M.fresh && this.v.flow && this.v.flow.mineDown()) this.v.flow.setMyDown(false);   // (the joint round: the one he just rolled leaves his hand: his cards come up)
    if (M.up) { M.up = false; M.pu = 0; this.ui = null; }   // (a phone taken from him, or refused: its screen is the table's again)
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
  // the cloth under his fist (where the hand really is: a reach past the rim is clamped), while he carries something; else null
  fistPoint() { const gm = this.gm, M = this.mine, P = gm && gm.cur && gm.cur.g === 'carry' && M && gm.cur.e === M.e && gm.cur.mini ? gm.cur : null; if (!P) return null; const w = this.heldWorld(P, {}); return new V(w.x, CLOTH_Y, w.z); }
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
    const T = this.list[M.id]; T.by = -1; T.rest = this.restAt(T, at); T.buf = []; T.pred = null;
    this.drop(false); this.downSnd(T.kind, { gain: 1 }); return true;
  }
  // (the glass fix) put what he holds back where it stood (a quick click: lifted and let go at once changes nothing), at an even-table point
  putEven(at, how) {
    const M = this.mine; if (!M) return false;
    this.v.onIntent({ type: 'thing', act: 'put', id: M.id, at });
    this.log.push({ T: this.v.T, mine: 'put', id: M.id, how, at });
    const T = this.list[M.id]; T.by = -1; T.rest = this.restAt(T, at); T.buf = []; T.pred = null;
    this.drop(false); this.downSnd(T.kind, { gain: 0.9 }); return true;
  }
  // (the glass fix) where a free thing is now, on the even table ([x, z]), or null
  evenAt(id) { const T = this.list[id]; if (!T) return null; const p = this.world ? this.world.pose(id) : T.rest; return p ? [+p[0].toFixed(4), +p[2].toFixed(4)] : (this.H[id] || null); }
  // take one into his hand
  take(id) {
    const T = this.list[id], v = this.v; if (!T || this.mine) return false;
    if ((T.by >= 0 && T.by !== v.you && !this.offeredMe(T)) || T.spent) { this.gm.start('beerno', T.e, { silent: true }); this.log.push({ T: v.T, mine: 'notnow', id }); return true; }
    v.onIntent({ type: 'thing', act: 'take', id });
    this.mine = { id, e: T.e, state: 'taking', t0: v.T, drink: null, dk: 0 };
    T.blendT = 9; this.log.push({ T: v.T, mine: 'take', id });
    if (this.gm.cur && this.gm.cur.g !== 'carry') this.gm.finish(true);
    this.carryOn(); this.sfx('gl_clunk', { gain: 0.35, pitch: 1.4 });
    if (T.kind === 'phone') this.phRaise();   // (fixes3, his 18:17: held, a phone is straight up at his face)
    return true;
  }
  // may he drink from what he holds? any glass, a beer, the rakija bottle (fixes3, his 21 Dec 18:15 "give option to drink other peopls drink"; the radio: no)
  canDrink() { const M = this.mine; if (!M) return false; const k = M.e.K.use; return k === 'glug' || k === 'pour' || k === 'swig'; }
  // the right button pressed / let go while he holds something (index.js): drink while held, the radio's on/off. True when it was the things'
  rightDown() {
    const M = this.mine, v = this.v, gm = this.gm; if (!M) return false;
    if (M.state === 'throwing') return true;
    if (M.e.K.use === 'phone') return this.phToggle();   // (the phone round: up in front of him, or down)
    if (M.e.K.use === 'toke') return this.tokeDown(M);   // (the joint round: to his lips, a flame if it isn't lit; a click taps the ash)
    if (this.useDown(M, v.hand ? v.hand.mouse.clone() : new THREE.Vector2())) return true;   // (the table-life round: the spinner, the lighter, the coin)
    if (M.e.K.use === 'eat') { if (M.state === 'held') this.eatClick(); return true; }   // (the chips round: a chip from the bowl in his hand)
    if (M.e.K.use === 'radio') { if (gm && gm.radioToggleHeld) gm.radioToggleHeld(); this.log.push({ T: v.T, mine: 'radio', id: M.id }); return true; }
    if (M.drink || M.pour || M.raise) return true;
    // (the drinks round) the bottle: over a glass it pours (drinks.js), anywhere else he chugs from it; his own glass or a beer over a person: raised to him
    if (M.id === 'rakija' && M.state === 'held' && this.drinks.pourStart(M)) return true;
    if ((M.e.K.use === 'swig' || M.e.K.use === 'glug') && M.state === 'held' && !M.noRaise && this.canDrink() && this.over() >= 0) return this.raiseStart(M, this.over());
    if (!this.canDrink()) { this.sfx('gl_tick', { gain: 0.45, pitch: 0.7 }); this.log.push({ T: v.T, mine: 'nodrink', id: M.id }); return true; } // (another's glass: a dull tick, nothing more)
    const lv0 = M.e.K.use === 'glug' ? null : this.drinks.levelNow(M.id);
    M.drink = { t0: v.T, at: 0, shots: 0, glug: 0, lv0, got: 0, sad: lv0 != null && lv0 <= 0.005 };   // (the drinks round: what is in it when he starts; an empty glass is only looked into)
    v.onIntent({ type: 'thing', act: 'drink', id: M.id, on: true });
    this.log.push({ T: v.T, mine: 'drink', id: M.id });
    return true;
  }
  rightUp() { this.knock = null; this.tokeUp(this.mine); this.drinkStop(); this.useUp(this.mine); if (this.mine) this.mine.noRaise = false; }
  // (the drinks round) živeli: his glass (or a beer) raised toward somebody while his right button is down; when that one raises his back, they clink
  raiseStart(M, to) {
    const v = this.v; M.raise = { to, t0: v.T };
    v.onIntent({ type: 'thing', act: 'raise', id: M.id, on: true, target: to });
    this.log.push({ T: v.T, mine: 'raise', id: M.id, to }); return true;
  }
  raiseStop() { const M = this.mine; if (!M || !M.raise) return; M.raise = null; this.v.onIntent({ type: 'thing', act: 'raise', id: M.id, on: false }); this.log.push({ T: this.v.T, mine: 'lower', id: M.id }); }
  drinkStop() {
    this.drinks.pourStop(); this.raiseStop();
    const M = this.mine; if (!M || !M.drink) return;
    const D = M.drink; M.drink = null;
    this.v.onIntent({ type: 'thing', act: 'drink', id: M.id, on: false });
    this.log.push({ T: this.v.T, mine: 'drunk', id: M.id, at: +D.at.toFixed(2), shots: D.shots, got: +(D.got || 0).toFixed(3) });
    if (D.shots > 0 && this.gm) this.gm.later(0.35, () => this.sfx('gl_burp', { gain: 0.9, seat: this.v.you }));
  }
  // (round 3) the right button pressed on a thing with his hand empty: true when it was the things'. A click uses what can be used where it stands (the radio,
  // the bowl) and is nothing on the rest but a slip that says how to take it; a glass or a bottle is knocked over only by a swing across it (knockSwing)
  rightAt(ndc, ts) {   // (ts: when it was pressed, ms, on the events' own clock; a pretend mouse has none: the view's)
    const v = this.v, gm = this.gm; if (this.off || this.mine || !gm || !gm.canClick()) return false;
    const cam = v.camera; cam.updateMatrixWorld(); _ray.origin.setFromMatrixPosition(cam.matrixWorld); _ray.direction.set(ndc.x, ndc.y, 0.5).unproject(cam).sub(_ray.origin).normalize();
    const hit = this.pickRay(_ray, null); if (!hit || this.propNearer(ndc, hit)) return false;
    const T = this.list[hit.id], r = tableUse(T.kind);
    if (r && T.kind === 'radio') { if (gm.radioToggleHeld) gm.radioToggleHeld(); this.log.push({ T: v.T, mine: 'radio', id: hit.id, there: true }); return true; }
    if (r && T.kind === 'bowl') { this.eatClick(); return true; }
    this.slip = { until: v.T + 1.6, at: { x: ndc.x, y: ndc.y } }; this.log.push({ T: v.T, mine: 'slip', id: hit.id });
    const up = _b.set(0, 1, 0).applyQuaternion(T.e.group.quaternion);
    if (rowOf('knock').on.includes(T.kind) && up.y >= 0.9 && T.e.group.position.y <= CLOTH_Y + 0.02) { this.knock = { id: hit.id }; this.samples = []; this.sample(Number.isFinite(ts) ? ts / 1000 : v.T, ndc); }   // (the press is the swing's first point: a slow machine reports a whole flick as one move; one already down is stood up by taking it and setting it down)
    return true;
  }
  // his mouse moved with the right button still down since a press on a glass or a bottle: a real swing sends it over the way he swings
  knockSwing() {
    const k = this.knock, v = this.v, gm = this.gm, S = this.samples, L = S[S.length - 1]; if (!k || !L) return false; const sw = this.swing(L.t); if (!sw.real) return false; this.knock = null; this.slip = null;
    const T = this.list[k.id], c1 = this.cursorCloth(L, new V()), c0 = this.cursorCloth(sw.from, new V()); if (!T || T.by >= 0 || this.mine || !gm || !gm.canClick()) return false;
    const A = this.screenAngles(), a = c0 && toEven(c0.x, c0.z, this.E, A), b = c1 && toEven(c1.x, c1.z, this.E, A), me = toEven(v.camera.position.x, v.camera.position.z, this.E, A), g = toEven(T.e.group.position.x, T.e.group.position.z, this.E, A);
    let dx = a && b ? b.x - a.x : g.x - me.x, dz = a && b ? b.z - a.z : g.z - me.z; const D = Math.hypot(dx, dz) || 1; dx /= D; dz /= D;
    v.onIntent({ type: 'thing', act: 'knock', id: k.id, dir: [+dx.toFixed(3), +dz.toFixed(3)], sp: HOLD.FLICK });
    this.log.push({ T: v.T, mine: 'flick', id: k.id });
    gm.start('flick', { name: 'flick:' + k.id, home: T.e.home, k: 0 }, { silent: true });   // (his finger's flick where his hand is: the glass itself stays the table's)
    return true;
  }
  // the right button while holding: thrown where he aims (a person: at his head; else the first thing, the cloth or the grass under the mouse;
  // o.to: the place the swing sends it; o.drop: let fall from his fist)
  throwAt(ndc, seat, o = {}) {
    const M = this.mine, v = this.v; if (!M || M.state === 'throwing') return false;
    if (M.state === 'taking') { this.mine.throwAfter = { ndc: ndc.clone(), seat, o }; return true; }
    const A = this.screenAngles(), cam = v.camera, gm = this.gm;
    let to = null, target = -1;
    if (seat >= 0 && seat !== v.you && v.actors[seat]) { target = seat; to = headOf(seat, v.n); }
    else if (o.to) to = o.to;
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
    if (o.drop) to = [from[0], Math.hypot(from[0], from[2]) < this.TR ? CLOTH_Y : 0, from[2]];
    const it = { type: 'thing', act: 'throw', id: M.id, from, to, target }; if (o.drop) it.fall = true;
    v.onIntent(it);
    M.state = 'throwing'; M.cock = true; M.tThrow = v.T;
    this.log.push({ T: v.T, mine: o.drop ? 'fall' : 'throw', id: M.id, target, to, from });
    return true;
  }
  // ---------------------------------------------------------------------------------------------- the pointer (index.js calls these)
  // the left button pressed, not on a card or the deck: true when it is the things' (a thing under the mouse: it is in his hand now)
  down(ndc, cx, cy, ts) {   // (ts: the event's own time stamp, ms: a click is timed by when his finger moved, not when a slow frame let it through)
    if (this.off) return false;
    const v = this.v;
    const r0 = Number.isFinite(ts) ? ts / 1000 : v.T;   // (a real press is timed by its events' own stamps; a pretend one (a film) by the view's clock)
    if (this.mine) return false;   // (a thing still in his hand from a let-go the page never heard: index.js lets that one go first)
    const gm = this.gm; if (!gm || !gm.canClick()) return false;
    const cam = v.camera; cam.updateMatrixWorld(); _ray.origin.setFromMatrixPosition(cam.matrixWorld); _ray.direction.set(ndc.x, ndc.y, 0.5).unproject(cam).sub(_ray.origin).normalize();
    const hit = this.pickRay(_ray, null); if (!hit) return false;
    if (hit.id === 'radio' && gm.radioButtonOn(_ray)) return false; // (a press on one of the radio's buttons is the button's: gimmicks.js)
    if (this.propNearer(ndc, hit)) return false; // (another prop whose middle the mouse is nearer: its click, gimmicks.js)
    const T = this.list[hit.id], up = _b.set(0, 1, 0).applyQuaternion(T.e.group.quaternion);
    this.press = { t0: v.T, r0, x: cx, y: cy, id: hit.id, from: this.evenAt(hit.id), standing: T.by < 0 && Math.abs(T.e.group.position.y - CLOTH_Y) < 0.06 && Math.hypot(T.e.group.position.x, T.e.group.position.z) < this.TR };   // (standing: on the table, upright or lying: a click on one that lies stands it up there)
    this.samples = []; this.sample(Number.isFinite(ts) ? ts / 1000 : v.T, ndc);
    if (T.kind === 'bowl') { this.press.wait = true; return true; }   // (the chips round: a quick click eats a chip; held, or moved, it is taken: chips.js bowlWait)
    this.take(hit.id); if (this.mine && this.mine.id === hit.id) this.mine.from = this.press.from;
    return true;
  }
  // the mouse moved (index.js): a press that moved is a carry; every move is kept a moment for the swing
  move(cx, cy, ndc, ts) {
    const p = this.press; if (p && !p.drag && Math.hypot(cx - p.x, cy - p.y) > THING_T.MOVE_PX) { p.drag = true; if (p.wait) this.bowlTake(p); if (this.gm.cur && this.gm.cur.g === 'carry') this.gm.cur.lift = 0.012; }
    if (p && !p.far && Math.hypot(cx - p.x, cy - p.y) > THING_T.FAR_PX) p.far = true;   // (carried: from here on a person under it is one he brought it to)
    if ((p || this.knock) && ndc) this.sample(Number.isFinite(ts) ? ts / 1000 : this.v.T, ndc);
    if (this.knock && !p) this.knockSwing();
  }
  sample(t, ndc) { const S = this.samples; S.push({ t, x: ndc.x, y: ndc.y, T: this.v.T }); while (S.length > 2 && t - S[0].t > 0.4) S.shift(); if (S.length > 24) S.shift(); }
  // the swing at the moment t: { sp (ndc a second), from (the ndc point WIN s before), real }. A mouse that stopped before the let-go: 0
  swing(t) {
    const S = this.samples; if (S.length < 2) return { sp: 0, from: null, real: false };
    const last = S[S.length - 1]; let i = S.length - 1; while (i > 0 && S[i].t > t - HOLD.WIN) i--;
    const a = S[i], dt = Math.max(Math.min(t - a.t, HOLD.WIN), 1 / 120), way = Math.hypot(last.x - a.x, last.y - a.y), sp = way / dt;   // (the mouse reports only when it moves: where it was WIN s ago is the last report before then)
    return { sp, from: { x: a.x, y: a.y }, real: sp >= HOLD.THROW && way >= HOLD.TRAVEL };
  }
  // (round 3) the person he holds the thing over, or -1: only once he has carried it there (a far bottle stands before somebody's chest on the screen: lifted
  // and drunk from where it stood it is not for him)
  over(seat = this.gm ? this.gm.aimed : -1, p = this.press) { return p && !p.far ? -1 : seat >= 0 && seat !== this.v.you && this.v.actors[seat] ? seat : -1; }
  // where on this screen's floor a swing sends it: DIST further the way he swung, more for a faster one (null: no way over the cloth to read)
  swingLand(ndc, sw) {
    const c1 = this.cursorCloth(ndc, new V()), c0 = sw.from ? this.cursorCloth(sw.from, new V()) : null; if (!c1 || !c0 || c1.distanceTo(c0) <= 1e-3) return null;
    const d = _c.subVectors(c1, c0).setY(0).normalize(), k = HOLD.DIST; return c1.addScaledVector(d, clamp(k[0] + k[1] * (sw.sp - HOLD.THROW), k[0], k[2]));
  }
  // (round 3) the person a swing goes to: the one under the mouse; else, when it is hard enough to leave the table, the first one it would come over within
  // REACH further on. One that ends on the cloth is at nobody: a bottle tossed over the table is not a beer spent on whoever sits behind it
  swungAt(ndc, sw, seat) {
    const v = this.v, him = (q) => q >= 0 && q !== v.you && !!v.actors[q]; if (him(seat)) return seat; if (!sw.from || !v.seatAt || !v.renderer) return -1;
    const q0 = this.swingLand(ndc, sw); if (q0 && Math.hypot(q0.x, q0.z) < this.TR - 0.02) return -1;
    const dx = ndc.x - sw.from.x, dy = ndc.y - sw.from.y, L = Math.hypot(dx, dy) || 1, r = v.renderer.domElement.getBoundingClientRect(), x0 = ndc.x, y0 = ndc.y;
    for (let k = 1; k <= 4; k++) { const x = x0 + dx / L * HOLD.REACH * k / 4, y = y0 + dy / L * HOLD.REACH * k / 4, q = v.seatAt(r.left + (x + 1) / 2 * r.width, r.top + (1 - y) / 2 * r.height); if (him(q)) return q; }
    return -1;
  }
  // (round 3) what letting go would do now, for the hint, the glow and the ring: { how: 'throw' | 'front' | 'down' | 'back', seat }. The same sums as up()
  letGo() {
    const M = this.mine, S = this.samples, h = this.v.hand; if (!M || !this.press || !h) return null; const T = this.list[M.id]; if (!T) return null;
    if (T.kind === 'phone') return { how: 'back', seat: -1 };
    const L = S[S.length - 1], sw = L ? this.swing(L.t + Math.max(0, this.v.T - (L.T ?? this.v.T))) : { real: false }, over = this.over();
    if (sw.real && !(Math.max(M.dk || 0, M.sk || 0) > HOLD.FALL_DK)) return { how: 'throw', seat: this.swungAt(h.mouse, sw, over) };
    if (M.spinOn && T.kind === 'keys' && T.sw && this.keysReady(T)) return { how: 'throw', seat: -1 };
    return over >= 0 ? { how: 'front', seat: over } : { how: 'down', seat: -1 };
  }
  // the left button let go: what he holds drops where his hand is, or flies the way he swung (seat: the person under the mouse, or -1)
  up(ndc, ts, seat = -1) {
    const p = this.press; this.press = null; if (!p) return false;
    if (p.wait) { this.eatClick(); return true; }   // (the chips round: the bowl clicked and let go before it was taken: a chip)
    const v = this.v, M = this.mine; if (!M || M.id !== p.id) return true;   // (refused, or a sign key took his hand: it is down already)
    if (M.up || M.e.K.use === 'phone') {   // (fixes3: a phone let go goes back where he took it from; a quick click on the switched-off one wakes its battery alert)
      const t = Number.isFinite(ts) ? ts / 1000 : v.T, quick = !p.drag && t - p.r0 < THING_T.CLICK, dead = !!(this.list[M.id].ph && !this.list[M.id].ph.lit);
      this.log.push({ T: v.T, mine: 'letgoUp', id: M.id });
      if (M.up) this.phLower(true); else if (p.from) this.putEven([p.from[0], CLOTH_Y, p.from[1]], 'back'); else this.putAt(this.homeScreen(M.id), 'back');
      if (quick && dead) this.phDead(M.id);
      return true;
    }
    const t = Number.isFinite(ts) ? ts / 1000 : v.T; this.sample(t, ndc);
    const quick = !p.drag && !p.drank && t - p.r0 < THING_T.CLICK;   // (the events' own stamps in play, the view's clock in a stepped film)
    const dk = Math.max(M.dk || 0, M.sk || 0), whirl = M.spinOn; this.drinkStop(); this.useUp(M);
    const back = () => this.putEven([p.from[0], CLOTH_Y, p.from[1]], 'back');
    if (!p.drag && p.from && p.standing) { if (quick && this.list[M.id].ph && !this.list[M.id].ph.lit) this.phDead(M.id); const late = this.list[M.id].kind === 'bowl' && t - p.r0 < THING_T.LATE && !((this.eatAt ?? -9) > p.t0); back(); if (late) this.eatClick(); return true; }   // (late: a click on the bowl a little too long lifted it: it goes back and he still gets his chip)   // (never moved, however long he held it or drank from it: back where it stood)
    const sw = this.swing(t), kind = this.list[M.id].kind; let n = this.over(seat, p);
    this.log.push({ T: v.T, mine: 'letgo', id: M.id, sp: +sw.sp.toFixed(2), real: sw.real, dk: +dk.toFixed(2), seat });
    if (sw.real && !(dk > HOLD.FALL_DK)) { // a swing: it flies, at the person it goes to or the way he swung (with it at his mouth there is nothing to swing: put down)
      n = this.swungAt(ndc, sw, seat);
      if (kind === 'bowl') return this.bowlSwing(n, p);   // (a chip out of it flies, the bowl never)
      if (n >= 0 && !SWING_TOSS.includes(kind)) return this.throwAt(ndc, n);
      const q = this.swingLand(ndc, sw);
      if (q) {
        const r = Math.hypot(q.x, q.z), e = toEven(q.x, q.z, this.E, this.screenAngles());
        if (SWING_TOSS.includes(kind)) return this.tossNow(ndc, 'swing', { to: [+e.x.toFixed(3), CLOTH_Y, +e.z.toFixed(3)] });   // (the table-life round: a coin swung and let go is tossed the way he swung)
        return this.throwAt(ndc, -1, { to: [+e.x.toFixed(3), r < this.TR - 0.02 ? CLOTH_Y : 0, +e.z.toFixed(3)] });
      }
      return SWING_TOSS.includes(kind) ? this.tossNow(ndc, 'swing') : this.throwAt(ndc, n);
    }
    if (whirl && kind === 'keys' && this.keysFly(M, ndc)) return true;   // (let go while the right button whirls them: they fly off his finger; only running down, they are put down)
    if (n >= 0) { if (kind === 'joint' && this.jointLetGo(ndc, n)) return true; return this.putFront(n); }   // (over a person: down in front of him)
    const c = this.cursorCloth(ndc, new V());
    return this.putAt(c && Math.hypot(c.x, c.z) < this.TR + 0.3 ? c : this.fistPoint() || this.homeScreen(M.id), 'letgo');   // (putAt keeps it inside the rim: past the table it stands at the nearest edge)
  }
  // (round 3) set down in front of a person: at the rim before him, beside what stands there already (chips.js offerSpot, with this thing's own size)
  frontSpot(seat, id) {
    const K = this.list[id].K, busy = Object.keys(this.list).filter((q) => q !== id && !(this.list[q].by >= 0) && this.list[q].vis).map((q) => { const p = this.evenAt(q), k = this.list[q].e.K; return p && { x: p[0], z: p[1], r: k.r, hard: k.mass > 0.3 || K.r < 0.06 }; }).filter(Boolean);
    return offerSpot(seat, this.v.n, this.TR, busy, K.r);
  }
  // the same place on this screen, for the ring (gimmicks.js stepAim); worked out a few times a second at most
  frontScreen(seat) {
    const M = this.mine; if (!M) return null; const F = this._front || (this._front = { seat: -1, id: null, t: -9, x: 0, z: 0, r: 0 });
    if (F.seat !== seat || F.id !== M.id || this.v.T - F.t > 0.3) { const q = this.list[M.id].kind === 'joint' ? frontOf(seat, this.v.n) : null, f = q ? { x: q[0], z: q[2] } : this.frontSpot(seat, M.id), s = toScreen(f.x, f.z, this.E, this.screenAngles()); F.seat = seat; F.id = M.id; F.t = this.v.T; F.x = s.x; F.z = s.z; F.r = Math.max(0.075, this.list[M.id].K.r + 0.03); }
    return F;
  }
  putFront(seat) { const q = this.frontSpot(seat, this.mine.id); this.log.push({ T: this.v.T, mine: 'offer', id: this.mine.id, seat }); return this.putEven([+q.x.toFixed(4), CLOTH_Y, +q.z.toFixed(4)], 'offer'); }
  // (round 3) Esc with a thing in his hand: back where he took it from (false: nothing in it)
  heldBack() {
    const M = this.mine, p = this.press; if (!M || M.state === 'throwing') return false; if (M.up) { this.press = null; this.phLower(true); return true; }
    this.drinkStop(); this.useUp(M); this.tokeUp(M); const f = p && p.standing !== false ? p.from : null; this.press = null;
    return f ? this.putEven([f[0], CLOTH_Y, f[1]], 'esc') : this.putAt(this.homeScreen(M.id), 'esc');
  }
  // the hint by his hand (main.js draws it): what he holds and what the buttons do now, or null
  // (the table-life round) rows: what each button does now, from the mouse map (src/mouse-map.js): [{ button, how, word, on }] (word: Serbian, the
  // hint translates it), its use first (lit while it is going), then put and throw (a coin: tossed)
  hint() {
    const M = this.mine; if (!M || M.state === 'gone') return this.slip && this.v.T < this.slip.until ? { kind: 'slip', at: this.slip.at, rows: [{ button: rowOf('take').button, how: 'hold', word: 'drži: uzmi' }] } : null;
    const T = this.list[M.id], kind = T ? T.kind : 'glass', rows = [], use = useOf(kind), put = rowOf('put');
    if (kind === 'joint') return this.jointHint(M);   // (the joint round)
    if (kind === 'bowl') return this.bowlHint(M);   // (the chips round: chips.js)
    if (M.up || kind === 'phone') { const ui = this.ui, msg = !ui || ui.msg, lit = !ui || ui.lit, ph = useOf('phone') || { button: 'right', how: 'click' }; return { kind: 'phone', up: true, at: this.v.hand ? this.v.hand.mouse : null, rows: [...(lit ? [{ button: ph.button, how: ph.how, word: msg ? 'aplikacije' : 'poruka' }] : []), { button: put.button, how: 'release', word: 'vrati telefon' }, { key: 'Esc', word: 'vrati telefon' }, ...(lit && !msg ? [{ key: '1 2 3', word: 'aplikacije' }, { key: '⌫', word: 'nazad' }] : [])] }; }   // (fixes3: up while held; the right click flips the message and the apps; let go, it goes back)
    const A = M.id === 'rakija' && this.v.hand ? this.drinks.aim(this.v.hand.mouse) : null, aimed = this.over() >= 0, toast = aimed && this.canDrink() && M.e.K.use !== 'pour';
    const WORD = { drink: kind === 'bottle' ? 'gutaš' : 'piješ', radio: 'uklj / isklj', spin: 'vrtiš', flick: 'pališ', toss: 'baci novčić', pour: 'nad čašom: sipaš', chug: 'drugde: gutaš', raise: 'živeli', phone: 'podigni telefon' };
    // (the drinks round) the bottle: over a glass it pours, anywhere else he chugs (the one his hand would do now is lit); his glass over a person: živeli
    if (kind === 'rakija') { const p = rowOf('pour'), ch = rowOf('chug'), over = !!(A && A.into) || !!M.pour; rows.push({ button: p.button, how: p.how, word: WORD.pour, on: over }, { button: ch.button, how: ch.how, word: WORD.chug, on: !over }); }
    else if (toast || M.raise) { const r = rowOf('raise'); rows.push({ button: r.button, how: r.how, word: WORD.raise, on: !!M.raise }); }
    else if (use && (use.act !== 'drink' || this.canDrink())) rows.push({ button: use.button, how: use.how, word: WORD[use.act] || use.act, on: !!(M.drink || M.spinOn || M.flameOn) });
    if (use && use.act === 'spin' && kind === 'spinner') { if (M.tip) rows[0].word = 'brže, mišem ga drži'; else if (this.tipReady(M)) { rows[0].word = 'na vrh prsta'; rows[0].on = true; } }   // (the play round)
    rows.push(...this.letGoRows(M, kind));
    return { kind: M.e.K.use === 'glug' ? 'beer' : M.e.K.use === 'radio' ? 'radio' : M.e.K.use === 'pour' ? 'rakija' : M.e.K.flat ? kind : 'glass', drink: this.canDrink(), drinking: !!M.drink, pour: !!(A && A.into), pouring: !!M.pour, toast, raising: !!M.raise, aside: this.over() >= 0, at: this.v.hand ? this.v.hand.mouse : null, rows };
  }
  // (round 3) the two rows every held thing ends with: let go, swing and let go. The one that would happen now is lit and says with whom
  letGoRows(M, kind) {
    const g = this.letGo(), put = rowOf('put'), thr = rowOf('throw'), who = g && g.seat >= 0 ? this.v.snap && this.v.snap.seats && this.v.snap.seats[g.seat] && this.v.snap.seats[g.seat].name : null, fly = !!g && g.how === 'throw', near = !!g && g.how === 'front';
    const it = SWING_TOSS.includes(kind) ? 'baci novčić' : kind === 'bowl' ? 'baci čips' : 'baci';
    return [...(near && M.offer != null ? [{ button: put.button, how: 'hold', word: 'pružaš mu', on: false }] : []), { button: put.button, how: 'release', word: near ? 'spusti pred' : 'spusti', who: near ? who : null, on: near }, { button: thr.button, how: 'swing', word: fly && who ? 'gađaš' : it, who: fly ? who : null, hot: fly, on: fly }];
  }
  // a card took his hand: the thing goes down where the hand is (gimmicks.cancel does it through onCarryEnd); a card was let go now
  cardPlayed() { this.lastCard = this.v.T; }
  hover(ndc) {
    if (this.mine || !this.gm || !this.gm.canClick()) { this.hoverId = null; return; }
    const cam = this.v.camera; cam.updateMatrixWorld(); _ray.origin.setFromMatrixPosition(cam.matrixWorld); _ray.direction.set(ndc.x, ndc.y, 0.5).unproject(cam).sub(_ray.origin).normalize();
    const h = this.pickRay(_ray, null); this.hoverId = h && !(h.id === 'radio' && this.gm.radioButtonOn(_ray)) && !this.propNearer(ndc, h) ? h.id : null;
  }
  // the thing a left press at this ndc point would take (the tests ask it: no radio button, no prop nearer), or null
  takeable(ndc) { const v = this.v, gm = this.gm, cam = v.camera; cam.updateMatrixWorld(); _ray.origin.setFromMatrixPosition(cam.matrixWorld); _ray.direction.set(ndc.x, ndc.y, 0.5).unproject(cam).sub(_ray.origin).normalize(); const hit = this.pickRay(_ray, null); if (!hit || (hit.id === 'radio' && gm && gm.radioButtonOn(_ray)) || this.propNearer(ndc, hit)) return null; return hit.id; }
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
      const T = this.list[id]; if (id === skip || (T.by >= 0 && !this.offeredMe(T)) || !T.vis || !T.drawn.ok || (this.mine && this.mine.id === id) || T.e.busy || T.e.flying) continue;
      const g = T.e.group, s = T.drawn.s, up = _b.set(0, 1, 0).applyQuaternion(g.quaternion), r = Math.max(T.K.r + 0.014, T.kind === 'joint' && T.by >= 0 ? 0.055 : 0.034) * s, n = Math.max(1, Math.round(T.K.h / (r * 1.3)));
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
    if (this.press && this.press.wait && v.heldFor(this.press.t0) > THING_T.CLICK) this.bowlTake(this.press);   // (the chips round: the bowl held: taken)
    if (this.mine) {
      const M = this.mine;
      if (M.state === 'taking' && v.T - M.t0 > THING_T.WAIT && !this.press) { this.putAt(this.handPoint() || this.homeScreen(M.id), 'late'); }   // (no answer yet and he has let go: down where his hand is; while the button is down it waits for the table's answer however slow)
      else {
        if (M.state === 'held' && M.throwAfter) { const t = M.throwAfter; M.throwAfter = null; if (t.o && t.o.toss) this.tossNow(t.ndc, 'late', t.o); else this.throwAt(t.ndc, t.seat, t.o); }
        if (M.state === 'throwing' && v.T - M.tThrow > THING_T.WAIT) { M.state = 'held'; M.cock = false; }
        this.carryOn();
        this.drinking(M, dt);
        if (this.mine !== M) return;
        // (the glass fix) held only while his left button is down: one in his hand with the button up (a let-go the page never heard) goes down where his hand is
        if (this.press || M.state === 'throwing' || M.throwAfter) M.loose = null; else if (M.loose == null) M.loose = v.T; else if (v.T - M.loose > 0.5 && this.mine === M) { if (M.up) this.phLower(true); else this.putAt(this.handPoint() || this.homeScreen(M.id), 'loose'); }   // (fixes3: a phone too: it is up only while the button is down)
      }
    }
    { const k = this.mine ? sm(0, 1, this.mine.dk || 0) : 0, tilt = this.mine && this.mine.id === 'rakija' ? HOLD.TILT_CHUG : this.mine && isJoint(this.mine.id) ? HOLD.TILT_TOKE : HOLD.TILT; v.drinkTilt = (v.drinkTilt || 0) + (tilt * k - (v.drinkTilt || 0)) * Math.min(1, dt * 12); if (v.drinkTilt < 1e-4) v.drinkTilt = 0; }   // (his head back while he drinks, eased)
    for (const a of this.gripped) { a.gripShape = null; a.gripHold = null; } this.gripped.clear();
    for (const id in this.list) this.place(this.list[id], dt, A);
    this.spread(A);
    this.drinks.update(dt);
    this.stepUses(dt);   // (the table-life round: the spinner's turn, the lighter's flame, the coin's GLAVA / PISMO)
    this.stepJoints(dt);   // (the joint round: the embers, the smoke off them, the arms of whoever holds one)
    this.stepPhones(dt); this.phGlows(dt);   // (the phone round)
    this.playStep(dt);   // (the play round)
    this.chipsStep();   // (the chips round: the chip in another's fingers)
    this.topples(dt);
    this.remoteGlugs(dt);
    // the hover glow, and where the glasses stand for the others' swigs (social.js reads home.p)
    for (const id in this.list) { const T = this.list[id], e = T.e; e.k += ((this.hoverId === id ? 1 : T.offer === v.you && T.by >= 0 && T.by !== v.you ? 0.75 + 0.45 * Math.sin(v.T * 6) : 0) - e.k) * Math.min(1, dt * 14); const w = 0.2 * e.k; for (const m of e.mats || []) if (m.emissive) m.emissive.setRGB(0.165 * (T.kind === 'glass') + w, 0.08 * (T.kind === 'glass') + w * 0.62, w * 0.2); }
    const soc = v.reactions && v.reactions.social;
    if (soc && soc.home) for (const [a, h] of soc.home) { const T = this.list['shot' + a.seat]; if (T && T.drawn.ok) h.p.set(T.e.home.x, TABLE_Y + 0.002, T.e.home.z); }
  }
  // the pose this screen has for a free thing, on the even table: the host's world, the stream, a throw's guess, where it rests, home
  evenPose(T, dt) {
    { const tp = this.tossPose(T); if (tp) { T.tossEnd = tp; T.tossEndT = this.v.T; return tp; } }   // (a coin's toss: its one path, on every screen)
    if (this.world) { const p = this.world.pose(T.id); if (!p && T.tossEnd && this.v.T - T.tossEndT < 0.5) return T.tossEnd; return p; }   // (the host's world lays the tossed coin down within a frame of the path's end)
    if (T.buf.length) {
      // (the online round: by the host's clock, not by when each message got here: smooth.js)
      const B = T.buf, own = B[0].s != null && B[B.length - 1].s != null, at = (b) => (own ? b.s : b.t), tp = own ? this.clock.time(this.v.T) : this.v.T - THING_T.LAG; let i = 0; while (i + 1 < B.length && at(B[i + 1]) <= tp) i++;
      const s0 = B[i], s1 = B[Math.min(i + 1, B.length - 1)], u = at(s1) > at(s0) ? clamp((tp - at(s0)) / (at(s1) - at(s0)), 0, 1) : 1;
      if (this.v.T - B[B.length - 1].t < 0.35 + (own ? this.clock.late : 0) || !T.rest) { const p = s0.p.slice(); for (let k = 0; k < 3; k++) p[k] += (s1.p[k] - s0.p[k]) * u; _q.set(s0.p[3], s0.p[4], s0.p[5], s0.p[6]).slerp(_q2.set(s1.p[3], s1.p[4], s1.p[5], s1.p[6]), u); p[3] = _q.x; p[4] = _q.y; p[5] = _q.z; p[6] = _q.w; return p; }
      T.buf = [];
    }
    if (T.pred) { // a throw, before the host's stream has it: the same launch the host gave it (src/things/world.js)
      const P = T.pred; P.t += dt; const t = P.t, y = P.p0[1] + P.v[1] * t - 4.905 * t * t, low = Math.hypot(P.p0[0] + P.v[0] * t, P.p0[2] + P.v[2] * t) < this.TR ? CLOTH_Y + T.K.r : T.K.r;
      if (t > P.dur) T.pred = null;
      return [P.p0[0] + P.v[0] * t, Math.max(low, y), P.p0[2] + P.v[2] * t, 0, 0, 0, 1];
    }
    if (T.rest) return T.rest;
    if (T.kind === 'joint') return this.jointHome(T);   // (on the tray, wherever the tray is)
    const h = this.H[T.id] || [0, 0], a = h[2] || 0; return [h[0], CLOTH_Y + T.K.h / 2, h[1], 0, Math.sin(a / 2), 0, Math.cos(a / 2)];   // (the phone round: a home's turn too, as the host's world lays it (world.js homePose): a lighter's, a phone's; it was drawn unturned on a screen with no world until the host reported where it rests)
  }
  // draw one thing on this screen
  place(T, dt, A = this.screenAngles()) {
    const v = this.v, e = T.e, g = e.group, gm = this.gm;
    if (e.busy || e.flying) { T.drawn.ok = false; return; }                                  // (beer.js has it: a beer on its way to a face)
    if (gm && gm.cur && gm.cur.e === e) { T.vis = true; g.visible = true; if (gm.cur.mini) this.heldWorld(gm.cur, e.home); T.drawn.ok = false; return; } // (his hand has it: gimmicks.js)
    if (this.mine && this.mine.id === T.id) { T.drawn.ok = false; return; }                   // (in his hand between two of his gimmicks)
    T.vis = !T.spent && !(T.kind === 'joint' && !T.j); g.visible = T.vis; if (!T.vis) { T.drawn.ok = false; return; }
    const P = _a, Qd = _q, eye = v.camera.position; let s = 1;
    const holder = T.by >= 0 && T.by !== v.you && !(T.grabUntil > v.T) ? v.actors[T.by] : null;   // (the drinks round: a bot's timed act: it stands where it was till his hand is there)
    const swigger = !holder && T.seat >= 0 && T.by < 0 ? v.actors[T.seat] : null, Asw = swigger && swigger.act && !swigger.act.ended && swigger.act.tag === 'swig' && swigger.arms[1].mode === 'swig' && swigger.arms[1].t >= 0.5 && swigger.arms[1].t <= 1.75 ? swigger.arms[1] : null;
    const looker = !holder && T.look ? this.lookHolder(T) : null;   // (the empty bowl picked up to be looked into, play.js)
    if (holder || Asw || looker) { // in somebody's right hand, in its measured grip (the grips round: src/view/grips.js), the same picture as in his own
      const a = holder || looker || swigger, Ar = Asw || a.arms[1], o = Ar.out;
      const tst = holder && this.drinks.acts[T.id + ':r'], gk = T.kind === 'phone' ? 'phoneBig' : T.kind === 'glass' && holder && ((tst && holder.act === tst.act) || (T.offerAct && holder.act === T.offerAct)) && GRIPS.glassBase ? 'glassBase' : T.kind, G = GRIPS[gk];   // (the drinks round: a glass raised to clink is held by its foot, fun-acts.js ToastHold)   // (the phone round: a phone in another's hand drawn half again as big (phoneBig), it has to read from across the table)
      thingInHand(gk, o.X, o.Y, o.Z, o.W, a.B.handScale || 1, HP); P.copy(HP.pos); Qd.copy(HP.quat); s = HP.scale;
      // (the drinks round's last review: "both people hold up their own glass") a glass raised to clink is drawn TOAST_BIG bigger, grown about where
      // the fist holds it: a shot glass in a cartoon fist hid inside it from across the table (measured in its clip: none of it showed); the same
      // rule as the glasses across the table drawn bigger so they read (drawScale). Eased in and out, so the drink after the clink takes it back
      if (T.kind === 'glass') {
        const want = gk === 'glassBase' ? TOAST_BIG : 1; T.big = T.big == null ? want : T.big + Math.sign(want - T.big) * Math.min(Math.abs(want - T.big), dt / 0.4 * (TOAST_BIG - 1));
        if (Math.abs(T.big - 1) > 1e-4) { const pv = pointOf('glass', gripAt(gk)); _b.set(pv[0], pv[1], pv[2]).applyQuaternion(Qd); P.addScaledVector(_b, s - s * T.big); s *= T.big; }
      }
      if (T.K.shape && T.K.shape.lathe) faceEye(P, Qd, eye);   // (a round one turns its label to this eye: the grip is the same all round)
      if (T.sk && T.sk.lips && holder) { lipsPose(a, HP); P.copy(HP.pos); Qd.copy(HP.quat); }   // (the joint round: between his lips while that hand strikes the lighter)
      if (T.kind === 'spinner' && holder && !T.tip) this.spinFace(T, holder, P, Qd, s, dt);   // (spun, it tips on its hub to face the table: thing-uses.js)
      const fs = T.sw || T.tip ? this.fingerHeld(T, a, o, a.B.handScale || 1, dt, HP) : null; if (fs) { P.copy(HP.pos); Qd.copy(HP.quat); s = HP.scale; }   // (the play round: on his finger)
      a.gripShape = fs ? fs : T.ph ? this.phShape(T, G) : T.sk && T.sk.lighter ? GRIPS.lighter.pose : G.pose; this.gripped.add(a); if (holder && HOLD_LEVEL[gk]) a.gripHold = HOLD_LEVEL[gk];   // (actor.js: the right hand takes the grip's pose while it holds it; a phone up: his thumb over the glass, tapping)
    } else {
      if (T.grabUntil > v.T && T.grabPose) { g.position.copy(T.grabPose.p); g.quaternion.copy(T.grabPose.q); g.scale.setScalar(T.grabPose.s); T.drawn.p.copy(T.grabPose.p); T.drawn.q.copy(T.grabPose.q); T.drawn.s = T.grabPose.s; T.drawn.ok = true; T.blendT = 0; e.home.x = g.position.x; e.home.y = g.position.y; e.home.z = g.position.z; return; }
      const p = this.evenPose(T, dt); if (!p) { g.visible = false; T.drawn.ok = false; return; }
      const sc = toScreen(p[0], p[2], this.E, A);
      const fix = T.homeFix && this.atHome(T, p) ? T.homeFix : null; if (fix) { sc.x += fix.dx; sc.z += fix.dz; } T.fixNow = !!fix;
      Qd.set(p[3], p[4], p[5], p[6]); _q2.setFromAxisAngle(UP, sc.dth); Qd.premultiply(_q2);
      const up = _b.set(0, 1, 0).applyQuaternion(Qd);
      P.set(sc.x, p[1], sc.z).addScaledVector(up, -T.K.h / 2); const onTray = T.kind === 'joint' && this.v.roll && this.v.roll.carries(T, p, P, Qd);   // (the joint round: one lying on the tray goes with the tray)
      if (T.K.flat) { if (T.kind === 'coin' && Math.abs(up.y) > 0.97) { const fl = up.y < 0; Qd.setFromAxisAngle(UP, Math.atan2(eye.x - P.x, eye.z - P.z)); if (fl) Qd.multiply(_q2.setFromAxisAngle(_c.set(1, 0, 0), PI)); } }   // (a coin lying flat: its face upright to this eye, whichever side is up; the spinner and the lighter as they lie)
      else if (up.y > 0.97) Qd.setFromAxisAngle(UP, Math.atan2(eye.x - P.x, eye.z - P.z));   // (upright: its front to this eye: the labels, the radio's buttons)
      s = onTray ? this.v.roll.jS : this.drawScale(T, P, eye) * (T.airK || 1);
    }
    // a change of who has it (a hand took it, it came down) is a short blend, never a jump
    { const at = holder && T.sk && T.sk.lips ? 'lips' : holder || Asw || looker ? 'hand' : ''; if (T.wasAt !== undefined && at !== T.wasAt && T.blendT >= THING_T.BLEND) T.blendT = 0; T.wasAt = at; }   // (round 3: nor is one from his lips to his hand: a joint went 64 cm in a frame when a cheer cut the lighting short)
    if (T.blendT < THING_T.BLEND && T.drawn.ok) { T.blendT += dt; const u = sm(0, THING_T.BLEND, T.blendT); P.lerpVectors(T.drawn.p, P, u); Qd.slerpQuaternions(T.drawn.q, Qd, u); s = T.drawn.s + (s - T.drawn.s) * u; }
    T.drawn.p.copy(P); T.drawn.q.copy(Qd); T.drawn.s = s; T.drawn.ok = true;
    if (g.parent !== this.rootObj()) { g.removeFromParent(); this.rootObj().add(g); }
    g.position.copy(P); g.quaternion.copy(Qd);
    if (T.kind === 'radio' && !(holder || Asw || looker)) { g.scale.set(s, s, 1); e.boost = s; } else g.scale.setScalar(s);   // (in a hand the radio is its grip's size all round)
    e.home.x = P.x; e.home.y = P.y; e.home.z = P.z; e.home.yaw = Math.atan2(eye.x - P.x, eye.z - P.z);
  }
  rootObj() { const t = this.v.tableObj && this.v.tableObj(); return t ? t.root : this.v.scene; }
  // across the table a small thing is drawn a little bigger, so it reads (the radio: wider and taller, never deeper, as before)
  drawScale(T, P, eye) { const d = Math.hypot(eye.x - P.x, eye.z - P.z); return T.kind === 'glass' ? 1 + 0.4 * sm(0.9, 1.8, d) : T.kind === 'coin' ? 1 + 0.5 * sm(0.9, 1.8, d) : T.K.flat ? 1 + 0.25 * sm(0.9, 1.8, d) : T.kind === 'radio' ? (T.fixNow ? T.homeFix.boost : Math.min(1.3, radioBoost(d))) : 1; }   // (the table-life round: a coin across the table half again as big, so its face reads)
  // things standing against each other on a side this screen squeezes would overlap here: nudged apart in this picture only, never sent
  spread() {
    const L = []; for (const id in this.list) { const T = this.list[id]; if (T.kind !== 'phone' && T.kind !== 'joint' && T.drawn.ok && T.by < 0 && T.vis && T.e.group.parent === this.rootObj() && T.drawn.p.y < CLOTH_Y + 0.01) L.push(T); }
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
      const a = L[i].e.group.position, b = L[j].e.group.position, need = L[i].K.r * L[i].drawn.s + L[j].K.r * L[j].drawn.s + 0.004, dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
      if (d < need && d > 1e-5) { const k = (need - d) / 2 / d; a.x -= dx * k; a.z -= dz * k; b.x += dx * k; b.z += dz * k; }
    }
  }
  // ---------------------------------------------------------------------------------------------- drinking (the glass fix)
  // his own: the arm goes up while his right button is down (the carry reads M.dk, gimmicks.js SETUPS.carry), the glugs, a shot every full second
  drinking(M, dt) {
    if (M.e.K.use === 'toke') { this.jointStep(M, dt); return; }   // (the joint round)
    const sad = !!(M.drink && M.drink.sad);   // (the drinks round: an empty glass comes up only to be looked into, not to his mouth)
    M.dk = M.drink && !sad && !(M.coughUntil > this.v.T) ? Math.min(1, M.dk + dt / HOLD.UP) : Math.max(0, M.dk - dt / HOLD.DOWN); if (M.drink && this.press) this.press.drank = true;
    M.sk = sad ? Math.min(1, (M.sk || 0) + dt / HOLD.UP) : Math.max(0, (M.sk || 0) - dt / HOLD.DOWN);
    M.uk = (M.spinOn || (M.flameOn && !M.over)) ? Math.min(1, (M.uk || 0) + dt / HOLD.UP) : Math.max(0, (M.uk || 0) - dt / HOLD.DOWN);   // (the table-life review: a spinner spun or a lighter lit comes to his low right, where he sees it)
    const P = this.gm && this.gm.cur && this.gm.cur.g === 'carry' && this.gm.cur.e === M.e ? this.gm.cur : null; if (P) { P.dk = M.dk; P.sk = M.sk; P.uk = M.uk; P.rk = M.raise ? Math.min(1, (P.rk || 0) + dt / HOLD.UP) : Math.max(0, (P.rk || 0) - dt / HOLD.DOWN); if (M.raise) this.raiseAim(M, P); }
    // (the drinks round) živeli and his button still down: after the clink he drinks
    if (M.raise && M.raise.clinked && this.v.T - M.raise.clinked > CLINK.HOLD) { this.raiseStop(); M.noRaise = true; this.rightDown(); return; }
    const D = M.drink; if (!D) return;
    if (sad) { if (!D.sighed && M.sk >= 0.99) { D.sighed = true; this.sfx('gl_tick', { gain: 0.5, pitch: 0.5 }); this.log.push({ T: this.v.T, mine: 'empty', id: M.id }); } return; }
    if (M.dk < HOLD.AT_MOUTH) return;
    D.at += dt;
    if (D.lv0 == null) { // a beer: seconds, as before (a unit a second)
      D.glug -= dt; if (D.glug <= 0) { D.glug = HOLD.GLUG; this.sfx('gulp', { gain: 1, seat: this.v.you }); }
      while (D.at - D.shots * HOLD.SHOT >= HOLD.SHOT) { D.shots++; this.log.push({ T: this.v.T, mine: 'shot', id: M.id, n: D.shots }); }   // (the drunk-high round: what he drank is the engine's pool now, not counted here)
      return;
    }
    // rakija (his glass, or a chug from the bottle): what is really drunk, at the table's rate, never more than was in it (the glugs; the engine counts it in him)
    const rate = M.id === 'rakija' ? DRINK.CHUG : DRINK.SIP, amt = Math.min(rate * dt, Math.max(0, D.lv0 - D.got));
    if (amt > 0) { D.got += amt; D.glug -= dt; if (D.glug <= 0) { D.glug = M.id === 'rakija' ? HOLD.GLUG * 0.8 : HOLD.GLUG; this.sfx('gulp', { gain: M.id === 'rakija' ? 1.2 : 1, seat: this.v.you }); } }
    while (D.got - D.shots * 0.25 >= 0.25 - 1e-9) { D.shots++; this.log.push({ T: this.v.T, mine: 'shot', id: M.id, n: D.shots }); }
  }
  // (the drinks round) his raised glass: out toward the one he raises it to, at about his chin
  raiseAim(M, P) {
    const v = this.v, a = v.actors[M.raise.to], cam = v.camera; if (!a || !cam) return;
    const head = a.k && a.k.hc ? a.k.hc : null; if (!head) return;
    const d = _a.copy(head).sub(cam.position); d.y = 0; d.normalize();
    (P.raiseW || (P.raiseW = new V())).copy(cam.position).addScaledVector(d, 0.5); P.raiseW.y = cam.position.y - 0.2;
  }
  // somebody else's: his arm brings what he holds to his mouth (fun-acts.js DrinkHold), and down when he lets go
  remoteDrink(id, seat, on, ev = null) {
    const T = this.list[id], v = this.v; if (!T) return;
    if (!on) { const act = T.drinkAct; if (act) this.drankUp(T); T.drinkAct = null; T.drinkBy = -1; if (act && act.stop) act.stop(); return; }
    const a = v.actors[seat]; if (!a || T.drinkAct || !PROP_ACTS.drinkHold) return;
    // (the drinks round) živeli first: a glass still at the clink goes to his mouth once the clink is over (drinks.js meetUntil)
    { const c = this.drinks.acts[id + ':r'], until = c && c.meetUntil > v.T ? c.meetUntil : 0; if (until) { if (!T.drinkLater && this.gm) { T.drinkLater = true; this.gm.later(until - v.T + 0.02, () => { T.drinkLater = false; const st = this.drinks.st[id]; if (st && st.dr && T.by === seat) this.remoteDrink(id, seat, true, ev); }); } return; } }
    const grab = !!(T.grabUntil > v.T), sad = !!(ev && ev.lv0 != null && ev.lv0 <= 0.005);   // (the drinks round: a bot reaches for it first; an empty glass is only looked into)
    const p = grab && T.grabPose ? T.grabPose.p.clone() : this.footOf(id, new V()) || new V(); const act = PROP_ACTS.drinkHold.make(a, { bottle: p, grip: T.kind, gesture: !!a.human, grab, sad, seed: (v.T * 1000) | 0 });
    a.act = act; act.pri = 2.5; T.drinkAct = act; T.drinkBy = seat; T.glugT = 0.5;
  }
  drankUp(T) { const by = T.drinkBy; if (T.glugs && by >= 0 && this.gm) this.gm.later(0.45, () => (!this.v.life || this.v.life.may(by)) && this.sfx('gl_burp', { gain: 0.9, pan: this.panOf(by), seat: by })); T.glugs = 0; }   // (what comes after a drink, his own: audio.js after_<cast>)
  remoteGlugs(dt) {
    for (const id in this.list) {
      const T = this.list[id], act = T.drinkAct; if (!act) continue;
      if (act.ended || T.by !== T.drinkBy) { this.drankUp(T); T.drinkAct = null; continue; }
      if ((T.glugT -= dt) <= 0) { T.glugT = HOLD.GLUG * 1.2; T.glugs = (T.glugs || 0) + 1; if (T.glugs % 2) this.sfx('gulp', { gain: 0.7, pan: this.panOf(T.drinkBy), seat: T.drinkBy }); }
      if (act.t > 0.6 && (T.sipT = (T.sipT || 0) + dt) >= HOLD.SHOT) { T.sipT -= HOLD.SHOT; this.sip(id); }   // (a full second at his mouth: a step down in the glass)
    }
  }
  // (the grips round) the rakija in a glass: a step lower for each full second of drinking (FILL.STEP), full again at the next deal (FILL.FULL).
  // Each screen counts the same drink events, so every screen shows about the same level; the drinks round (pouring) will drive it from the table
  // (the drinks round) the level is the table's now (engine.js DRINK, drawn by drinks.js): these two stay for the callers and do nothing
  sip() {}
  refill() {}
  // ---------------------------------------------------------------------------------------------- knocked over (the glass fix)
  // a flick (the event, every screen): the flicker's finger goes to it (a friend's), its owner glares at him, somebody laughs
  knocked(ev, T) {
    const v = this.v, R = v.reactions, by = ev.by, owner = T_SEAT(ev.id);
    this.log.push({ T: v.T, ev: 'knock', id: ev.id, by });
    this.sfx('gl_tick', { gain: 0.55, pitch: 1.5, pan: this.panOf(by) });
    const fa = by !== v.you ? v.actors[by] : null;
    if (fa && !fa.task && PROP_ACTS.flickAt) { const p = this.footOf(ev.id, new V()); if (p) { const act = PROP_ACTS.flickAt.make(fa, { at: p.setY(TABLE_Y + 0.03), gesture: true, seed: 3 }); fa.act = act; act.pri = 2.5; this.log.push({ T: v.T, ev: 'flickArm', id: ev.id, by }); } }
    if (!R || !this.gm) return;
    const oa = owner >= 0 && owner !== by && owner !== v.you ? v.actors[owner] : null;
    if (oa) this.gm.later(0.45, () => { try { if (R.play(oa, 'glare', { target: by, seed: 5 }, 2.4)) this.log.push({ T: v.T, ev: 'glare', id: ev.id, seat: owner, by }); } catch { /* no act */ } });
    const L = v.actors.filter((w) => w && w.seat !== by && w.seat !== owner && !w.task && (!w.act || w.act.ended || (w.act.pri || 0) < 1));
    if (L.length) { const w = L[Math.floor(((ev.t || v.T) * 7.31 % 1) * L.length) % L.length]; this.gm.later(0.7, () => { try { R.play(w, 'watch', { size: 1, target: by, seed: 9 }, 1.2); } catch { /* no act */ } }); }
  }
  // (fixes3, his 21 Dec 18:15 "give option to drink other peopls drink") somebody drank from another's glass (every screen): its owner glares at
  // him and now and then says so (gimmick-lines.js gim_drank); his own glass drunk by somebody: the drinker grins at him
  drankFrom(ev, T) {
    const v = this.v, R = v.reactions, by = ev.by, owner = T_SEAT(ev.id); if (owner < 0 || owner === by || !this.gm) return;
    this.log.push({ T: v.T, ev: 'drankFrom', id: ev.id, seat: owner, by });
    const k = (((Math.round((ev.t ?? v.T) * 100) * 2654435761) ^ (owner * 40503 + by * 977)) >>> 0) / 4294967296, rr = ((s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; })((k * 4294967296) >>> 0);
    const oa = owner !== v.you ? v.actors[owner] : null, da = by !== v.you ? v.actors[by] : null;
    if (oa && R) this.gm.later(0.5, () => { try { if (R.play(oa, 'glare', { target: by, seed: 13 }, 2.6)) this.log.push({ T: v.T, ev: 'glare', id: ev.id, seat: owner, by }); } catch { /* no act */ } try { if (R.say) R.say(oa, 'gim_drank', 1, { name: R.nameOf ? R.nameOf(by) : '' }, rr, 0.85); } catch { /* no line */ } });
    else if (owner === v.you && da) this.gm.later(0.4, () => { try { da.look('seat', v.you, 1.4, 0.1); } catch { /* no look */ } });
  }
  // any glass or bottle that goes from standing to lying on this screen (a flick, a throw that hits it): a clink on the cloth and a little splash
  topples(dt) {
    for (const id in this.list) {
      const T = this.list[id]; if ((T.kind !== 'glass' && T.kind !== 'bottle') || !T.drawn.ok || T.by >= 0 || (this.mine && this.mine.id === id)) { T.wasUp = false; continue; }
      const g = T.e.group, up = _b.set(0, 1, 0).applyQuaternion(g.quaternion).y, low = g.position.y < CLOTH_Y + 0.05;
      if (up > 0.9 && low) T.wasUp = true;
      else if (T.wasUp && up < 0.35) { T.wasUp = false; if (low || g.position.y < 0.05) this.spill(T, g); }
    }
  }
  spill(T, g) {
    const v = this.v, gm = this.gm, beer = T.kind === 'bottle';
    this.downSnd(T.kind, { gain: 1.1 }); if (gm) gm.later(0.12, () => this.sfx('gl_tick', { gain: 0.4, pitch: 1.9 }));   // (the clink on the cloth, and a small ring after)
    if (beer || (this.drinks.levelNow(T.id) ?? 0) > 0.02 || this.drinks.log.some((e) => e.ev === 'spill' && e.a > 0.02 && e.id === T.id && v.T - e.T < 1)) this.sfx('spill', {});   // (only what had something in it)
    const ax = _b.set(0, 1, 0).applyQuaternion(g.quaternion), mouth = _c.copy(g.position).addScaledVector(ax, T.K.h * (T.drawn.s || 1)); mouth.y = Math.max(mouth.y, g.position.y) + 0.01;
    if (gm && gm.smoke) gm.smoke.emit(mouth, _a.set(ax.x, 0.6, ax.z).normalize(), beer ? 14 : 10, { speed: 0.9, spread: 1.3, life: 0.55, small: 0.008, big: 0.014, alpha: 0.9, up: -7, drag: 0.4, fade: 0.55, tint: beer ? [0.95, 0.85, 0.45] : [0.9, 0.9, 0.82], stagger: 0.01, jit: 0.01 });
    // (the drinks round) the wet patch is the table's spill now (the host's physics tells the engine, thingSpill), drawn by drinks.js the same on every screen
    this.log.push({ T: v.T, ev: 'spill', id: T.id });
  }
  // where a thing's foot is drawn on this screen (world)
  footOf(id, out) { const T = this.list[id]; if (!T) return null; return out.set(T.e.home.x, T.e.home.y, T.e.home.z); }
  panOf(seat) { return this.gm && this.gm.panOf ? this.gm.panOf(seat) : 0; }
  sfx(name, o) { if (this.gm) this.gm.sfx(name, o); }
}
const T_SEAT = (id) => { const m = /^shot(\d)$/.exec(id); return m ? +m[1] : -1; };
Object.assign(Things.prototype, useMethods, phoneMethods, chipMethods, playMethods, jointMethods);
