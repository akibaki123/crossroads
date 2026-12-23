// THE SMALL THINGS' USES (the table-life round, 21 Dec; his 01:00 "you pickup fidget spinner and you can spin it. lighter same. coin make it so you
// can toss on table heads or tails ... how it lands and how it throws decide also"; 20 Dec 14:30 "for lighter ... something you take in hand and then
// you click it lights up"). Methods of things.js's Things (installed by Object.assign), kept here so the drinks round's changes there stay apart:
//   - the spinner: his use button (src/mouse-map.js: the right one, held) spins it in his fingers: a kick at the press and one every SPIN.GAP s while
//     it stays down (each press adds speed); it whirrs with its pitch on its speed, the lobes blur, it winds down by itself; in his hand, in anyone's,
//     or put down spinning, it keeps turning. Every screen kicks it at the same events ('spin' on / off), the holder's own screen at once.
//   - the lighter: the use button held strikes it: a spark and a flame out of the nozzle while it stays down, on every screen ('flick' on / off). The
//     joint round reads `litFlame(id)` (where the flame is, world, or null) and `isLit(id)`.
//   - the coin: the use button (a click), or a fast swing and let go, tosses it: up off his hand turning over and over, down on the cloth, a slide and
//     a wobble, the side the engine drew up (src/things/toss.js: one path, every screen and the host's world). When it lies still, GLAVA or PISMO pops
//     over it a moment, in each screen's language, and its face shows that side.
import * as THREE from 'three';
import { useOf, SWING_TOSS } from '../mouse-map.js';
import { tossPath, tossTarget } from '../things/toss.js';
import { CLOTH_Y, toEven, toScreen, solidProps } from '../things/table.js';
import { t as tr } from '../i18n.js';
import { PROP_ACTS } from './acts.js';
import { CoinFx } from './coin-fx.js';

const V = THREE.Vector3;
// the spinner: a kick's speed (rad/s; the first from standing, then each), the top speed, the gap between kicks while held, how it winds down
export const SPIN = { KICK0: 46, KICK: 30, MAX: 96, GAP: 0.32, TAU: 4.5, FRIC: 0.9, DRAW: 14 };   // (DRAW: the fastest the lobes are drawn turning, rad/s)
// the lighter's flame: drawn this much bigger than life (from his seat a real flame is a dot: gimmicks.js lightUp drew it 1.9x too)
export const FLAME = { SCALE: 2.4, OWN: 2.4, AIR: 2.2 };   // (OWN: in his own hand as big as in another's, the review: "as big and orange as the bot's")   // (AIR: how much bigger a tossed coin is drawn while it flies; down to life size as it lands)
// the coin's pop: how long GLAVA / PISMO shows over it once it lies still
// (the coin round: OPEN.FAN, how far above the top of his card fan (screen units, -1 to 1) the open cloth for his own toss must be: the coin was landing just over the fan, hard to find
// at 14 x 8 px and next to his resting hand; a little further out it stands on cloth with room all round it)
export const OPEN = { FAN: 0.2, PILE: 0.24 };   // (PILE: how far from the middle the pile's cards reach, m: the old 0.17 let a coin land at the edge of the heap, where the next card covers it)
export const POP = { SECS: 2.4, WAIT: 1.0, GAP: 1.5, RISE: 5 };   // (WAIT: the coin lies still in sight this long before its side shows, the third pass: "how it lands ... decide also"; the coin round: the label's bottom edge sits GAP px
// above the coin's top edge and rises RISE px as it pops, on every screen's own pixels, so it stands on the coin from any seat)
// (the table-life review) a spinner spun in another's hand tips on its hub between the thumb and the middle finger (a real one does: it pivots
// between two fingertips) until its face is to the table's middle, UP over level, MAX at most (at 60 degrees the caps move 2.5 mm off the pads),
// eased in and out over EASE s: every other seat sees its face and the blades turning, never a blue stick edge on (check.mjs grips measures it)
export const SPIN_FACE = { UP: 0.75, MAX: 1.05, EASE: 0.35 };
const _h = new V(), _hl = new V(), _d = new V(), _q0 = new THREE.Quaternion(), _q1 = new THREE.Quaternion(), _qi = new THREE.Quaternion();
const _a = new V(), _b = new V(), _bx = new THREE.Box3();

const SHOVE = () => (Math.random() < 0.5 ? -1 : 1) * 0.028 * (0.6 + 0.8 * Math.random());   // (m/s: play.js TIP)
export const useMethods = {
  // per thing: its use's state (the spin, the flame, a toss playing)
  usesInit(T) { T.use = { w: 0, phi: 0, on: false, kickAt: 0, acc: 0, lit: false, litAt: 0 }; T.tossP = null; },
  // ---------------------------------------------------------------------------------------------- his use button, while he holds one of these
  // true when it was this module's (a spinner, a lighter, a coin in his hand)
  useDown(M, ndc) {
    const u = M.e.K.use; if (u !== 'spin' && u !== 'flick' && u !== 'toss') return false;
    const v = this.v, T = this.list[M.id], row = useOf(M.e.K === T.K ? T.kind : T.kind) || { how: 'hold' };
    if (M.state === 'throwing') return true;
    if (u === 'toss') { this.tossNow(ndc, 'button'); return true; }
    if (u === 'spin') {
      if (this.tipReady(M)) return this.tipStart(M);   // (the play round: at full speed one more press puts it up on his fingertip)
      if (M.tip) { M.tip.vx += SHOVE() ; M.tip.vy += SHOVE(); }   // (and up there a press speeds it up, and shoves it a little)
      if (row.how === 'click') { v.onIntent({ type: 'thing', act: 'spin', id: M.id, on: true }); v.onIntent({ type: 'thing', act: 'spin', id: M.id, on: false }); this.spinKick(T, true); this.log.push({ T: v.T, mine: 'spin', id: M.id, click: true }); return true; }
      if (M.spinOn) return true; M.spinOn = true; v.onIntent({ type: 'thing', act: 'spin', id: M.id, on: true }); this.spinOn(T, true, true); this.log.push({ T: v.T, mine: 'spin', id: M.id }); return true;
    }
    // the lighter
    const on = row.how === 'click' ? !M.flameOn : true; if (on === !!M.flameOn) return true;
    M.flameOn = on; v.onIntent({ type: 'thing', act: 'flick', id: M.id, on }); this.flame(T, on, true); this.log.push({ T: v.T, mine: on ? 'light' : 'unlight', id: M.id });
    return true;
  },
  useUp(M) {
    if (!M) return; const v = this.v, T = this.list[M.id]; if (!T) return; const row = useOf(T.kind) || { how: 'hold' };
    if (M.spinOn) { M.spinOn = false; v.onIntent({ type: 'thing', act: 'spin', id: M.id, on: false }); this.spinOn(T, false, true); }
    if (M.flameOn && row.how !== 'click') { M.flameOn = false; v.onIntent({ type: 'thing', act: 'flick', id: M.id, on: false }); this.flame(T, false, true); }
  },
  // what he holds left his hand (put, thrown, refused): a flame goes out on his screen at once (the engine's put or throw ends it on every screen)
  useLetGo(M) { if (!M) return; const T = this.list[M.id]; if (!T) return; if (M.up) { M.up = false; this.ui = null; }   // (the phone round: a phone that leaves his hand is down)
    if (M.spinOn) { M.spinOn = false; this.spinOn(T, false, true); } if (M.flameOn) { M.flameOn = false; this.flame(T, false, true); } },
  // ---------------------------------------------------------------------------------------------- the table's word (events, the snapshot)
  // an event of this module's: true when it was
  useEvent(ev, T, mine) {
    if (T.kind === 'coin' && ev.act !== 'drink') { if (ev.act === 'take') T.by = ev.by; else if (ev.act !== 'knock') T.by = -1; this.coinShow(T); }   // (the holder as the event leaves it; the generic handling below sets the same)
    if (ev.act === 'spin') { if (!mine) this.spinOn(T, !!ev.on, false); return true; }
    if (ev.act === 'flick') { if (!mine) this.flame(T, !!ev.on, false); return true; }
    if (ev.act === 'toss') { this.tossPlay(T, ev, mine); return true; }
    if (ev.act === 'put' || ev.act === 'throw' || ev.act === 'take') { if (T.use) { if (T.use.on && ev.act !== 'take') this.spinOn(T, false, false); if (T.use.lit) this.flame(T, false, false); } }
    return false;
  },
  // a snapshot: a spinner someone keeps spinning, a lighter burning in someone's hand (a friend who came in later sees it)
  useSnap(T, st) {
    if (T.kind === 'coin') this.coinShow(T);   // (a friend who came later sees a coin held up too)
    if (!T.use || T.by === this.v.you) return;
    const on = !!st.dr && T.by >= 0;
    if ((T.kind === 'spinner' || T.kind === 'keys') && on !== T.use.on) this.spinOn(T, on, false);
    if (T.kind === 'lighter' && on !== T.use.lit) this.flame(T, on, false);
  },
  // ---------------------------------------------------------------------------------------------- the spinner
  spinKick(T, loud) { const U = T.use; U.w = Math.min(SPIN.MAX, U.w + (U.w < 6 ? SPIN.KICK0 : SPIN.KICK)); U.kickAt = this.v.T; if (loud) this.sfx('gl_flick', { gain: 0.5, pitch: 1.3, pan: this.panOf(T.by) }); },
  spinOn(T, on, mine) { const U = T.use; if (!U) return; if (T.kind === 'keys') { U.on = on; this.log.push({ T: this.v.T, ev: on ? 'spin' : 'spinStop', id: T.id, mine }); return; }   // (the play round: the keys whirl on their own swing, play.js)
    if (on && !U.on) this.spinKick(T, true); U.on = on; if (!mine) this.showHold(T, on); this.log.push({ T: this.v.T, ev: on ? 'spin' : 'spinStop', id: T.id, mine }); },
  // somebody else's hand with it comes up in front of him while it spins or burns (fun-acts.js ShowHold), and down when it stops
  showHold(T, on) {
    const v = this.v, by = T.by; if (on && T.tip) return; if (!on) { const act = T.showAct; T.showAct = null; if (act && act.stop) act.stop(); return; }
    const a = by >= 0 && by !== v.you ? v.actors[by] : null; if (!a || T.showAct || !PROP_ACTS.showHold) return;
    const p = this.footOf(T.id, new V()) || new V(); const act = PROP_ACTS.showHold.make(a, { bottle: p, grip: T.kind, gesture: !!a.human, seed: (v.T * 1000) | 0 });
    a.act = act; act.pri = 2.5; T.showAct = act;
  },
  // (the phone round, the coordinator's 21 Dec ask: another's coin went under his hand when his arm rested on the cloth between gestures, 15% of it in
  // sight from his seat; measured over 9 s of a bot's idle acts) a coin in somebody else's hand is held up in front of him as the spinner and the lighter
  // are (ShowHold, the swig move at SHOW_T, in the coin's grip) for as long as he holds it, and down when it leaves his hand. His own coin hold is as it was
  // (every frame from stepUses, and at once on the coin's events. A reaction playing when he takes it gives way, as reactions.js play() would to a
  // bigger one (ShowHold's 2.5); a bigger one that takes his arm meanwhile is left to play, and the coin comes up again when it ends. Measured: a
  // reaction already playing when the bot took it kept his arm 9 s, its rest on the cloth with the coin under his palm)
  coinShow(T) {
    const v = this.v, a = T.by >= 0 && T.by !== v.you ? v.actors[T.by] : null, S = T.showAct;
    if (S && (!a || S.a !== a)) this.showHold(T, false);
    else if (S && a.act !== S) T.showAct = null;
    const cur = a && a.act;
    if (a && !T.showAct && (!cur || cur.ended || (cur.pri || 0) < 2.5 || cur.t >= cur.dur - 0.4)) this.showHold(T, true);
  },
  // ---------------------------------------------------------------------------------------------- the lighter
  flame(T, on, mine) {
    const U = T.use; if (!U || U.lit === on) return; U.lit = on; U.litAt = this.v.T;
    if (!mine) this.showHold(T, on);
    if (on) { this.sfx('gl_lighter', { gain: 0.8, pan: this.panOf(T.by) }); const p = this.litFlame(T.id, new V(), true); if (p && this.gm && this.gm.flash) this.gm.flash(p); }
    else this.sfx('gl_lighter_off', { gain: 0.6, pan: this.panOf(T.by) });
    this.log.push({ T: this.v.T, ev: on ? 'lit' : 'out', id: T.id, mine });
  },
  // (for the joint round) is this lighter burning now, and where its flame is (world; the flame's named point, kinds.js points.flame), or null
  isLit(id) { const T = this.list[id]; return !!(T && T.use && T.use.lit); },
  litFlame(id, out = new V(), any = false) {
    const T = this.list[id]; if (!T || !T.use || (!T.use.lit && !any)) return null;
    const o = T.e.group.getObjectByName('flame'); if (!o) return null; T.e.group.updateMatrixWorld(true);
    return o.getWorldPosition(out);
  },
  // ---------------------------------------------------------------------------------------------- the coin
  // his toss: from his fist, to the cloth under the mouse (o.to: where a swing sends it, on the even table)
  tossNow(ndc, how, o = {}) {
    const M = this.mine, v = this.v; if (!M || M.state === 'throwing') return false;
    if (M.state === 'taking') { M.throwAfter = { ndc: ndc.clone(), seat: -1, o: { toss: true, to: o.to } }; return true; }
    const A = this.screenAngles(), gm = this.gm, P = gm && gm.cur && gm.cur.g === 'carry' && gm.cur.e === M.e ? gm.cur : null;
    const f = P ? this.heldWorld(P, {}) : { x: v.camera.position.x * 0.6, y: CLOTH_Y + 0.2, z: v.camera.position.z * 0.6 };
    const fe = toEven(f.x, f.z, this.E, A), from = [+fe.x.toFixed(3), +(Math.max(f.y, CLOTH_Y + 0.05)).toFixed(3), +fe.z.toFixed(3)];
    let to = o.to;
    if (!to && how === 'button') to = this.openInFront(); // (the third pass: a toss flips up from his hand and lands in front of him, on open cloth in his sight)
    if (!to) { // the cloth under the mouse; off the cloth (or nowhere): 30 cm on from his fist toward the middle
      const c = this.cursorCloth(ndc, new V()); let e;
      if (c && Math.hypot(c.x, c.z) < this.TR - 0.05) e = toEven(c.x, c.z, this.E, A);
      else { const L = Math.hypot(fe.x, fe.z) || 1, k = Math.max(0.15, (L - 0.3) / L); e = { x: fe.x * k, z: fe.z * k }; }
      to = [+e.x.toFixed(3), CLOTH_Y, +e.z.toFixed(3)];
    }
    to = tossTarget(to, v.n).map((x) => +x.toFixed(3));
    v.onIntent({ type: 'thing', act: 'toss', id: M.id, from, to });
    M.state = 'throwing'; M.cock = true; M.tThrow = v.T; this.useLetGo(M);
    if (v.youHands && v.youHands.restAfter) v.youHands.restAfter(5);   // (his arm comes back to rest at once, till he moves the mouse: the landing in sight)
    this.log.push({ T: v.T, mine: 'toss', id: M.id, how, from, to });
    return true;
  },
  // open cloth in front of him (even coordinates): on the way from his seat to the middle, a little to either side, as far as can be from
  // every thing on the table and from the pile; a coin lands there and lies in plain sight
  openInFront() {
    const v = this.v, A = this.screenAngles(), eye = toEven(v.camera.position.x, v.camera.position.z, this.E, A), L = Math.hypot(eye.x, eye.z) || 1;
    const ux = eye.x / L, uz = eye.z / L; let best = null;
    // (as near him as his card fan and his resting hand leave in sight: a 3 cm coin farther off is a speck; then as clear of things as can be)
    const hb = v.handBox && v.handBox(), cv = v.renderer && v.renderer.domElement, fanTop = hb && cv ? 1 - 2 * hb.top / (cv.clientHeight || cv.height) : -0.7;
    const props = solidProps(v.n).filter((q) => !q.thing).map((q) => ({ x: q.x, z: q.z, h: q.h, r: q.r !== undefined ? q.r : Math.hypot(q.hx, q.hz) }));   // (the coin round: the phones, chips, keys, bowls and trays, where the physics has them: a coin landing under a phone was hidden)   // (the phone round: the phones are things now, below, where they really lie; their old fixed places are open cloth)
    const signs = (v.tableObj && v.tableObj() && v.tableObj().signs) ? v.tableObj().signs() : [];   // (the coin round: the penalty plate, the wanted symbol and the chip stand on the cloth too)
    // (the coin round, 21 Dec: what stands up over the cloth hides the cloth behind it from his eye: the radio, a bottle, a glass, the penalty plate, a bowl. Every such thing as a box on the
    // screen (its corners projected), the distance of its near side from the eye: a spot behind one is out)
    const cam = v.camera, occ = [], wcam = cam.position, sg = (a, b) => (a - b);
    const box = (cx, cz, hx, hz, y0, y1) => {
      let x0 = 9, x1 = -9, ya = 9, yb = -9;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const yy of [y0, y1]) { _a.set(cx + sx * hx, yy, cz + sz * hz).project(cam); x0 = Math.min(x0, _a.x); x1 = Math.max(x1, _a.x); ya = Math.min(ya, _a.y); yb = Math.max(yb, _a.y); }
      occ.push({ x0, x1, y0: ya, y1: yb, d: Math.hypot(sg(cx, wcam.x), sg(cz, wcam.z)) - Math.max(hx, hz) });
    };
    for (const id in this.list) { const T = this.list[id]; if (this.mine && id === this.mine.id) continue; const g = T.e && T.e.group; if (!g || !g.visible) continue; g.updateMatrixWorld(true); _bx.setFromObject(g); if (_bx.isEmpty()) continue; box((_bx.min.x + _bx.max.x) / 2, (_bx.min.z + _bx.max.z) / 2, (_bx.max.x - _bx.min.x) / 2, (_bx.max.z - _bx.min.z) / 2, _bx.min.y, _bx.max.y); }
    for (const q of props) { const w = toScreen(q.x, q.z, this.E, A); box(w.x, w.z, q.r, q.r, CLOTH_Y, CLOTH_Y + (q.h || 0.02)); }
    for (const q of signs) box(q.x, q.z, q.r, q.r, CLOTH_Y, CLOTH_Y + (q.h || 0.1));
    const hidden = (x, z) => {   // the cloth at the even table's (x, z), seen from his eye: behind any box?
      const w = toScreen(x, z, this.E, A), dc = Math.hypot(w.x - wcam.x, w.z - wcam.z); _a.set(w.x, CLOTH_Y + 0.004, w.z).project(cam);
      for (const o of occ) if (o.d < dc && _a.x > o.x0 - 0.035 && _a.x < o.x1 + 0.035 && _a.y > o.y0 - 0.035 && _a.y < o.y1 + 0.035) return true;
      return false;
    };
    let any = null;   // (and the least bad when none is clear)
    for (const mg of [OPEN.FAN, 0.18, 0.1, 0.03]) {   // (the margin over his fan: as much as OPEN.FAN where the cloth allows it, less where the fan is tall)
    for (let r = 0.86; r >= 0.4; r -= 0.04) for (const da of [0, -0.12, 0.12, -0.24, 0.24, -0.38, 0.38, -0.52, 0.52, -0.68, 0.68]) {
      const c = Math.cos(da), sn = Math.sin(da), x = (ux * c - uz * sn) * this.TR * r, z = (ux * sn + uz * c) * this.TR * r;
      const w = toScreen(x, z, this.E, A); _a.set(w.x, CLOTH_Y, w.z).project(v.camera); if (_a.y < fanTop + mg || _a.x > 0.55 || Math.abs(_a.x) > 0.8) continue;
      let sc = Math.hypot(x, z) - OPEN.PILE;   // (the pile and the cards landing on it)
      for (const q of signs) sc = Math.min(sc, Math.hypot(w.x - q.x, w.z - q.z) - q.r - 0.02);
      for (const q of props) sc = Math.min(sc, Math.hypot(x - q.x, z - q.z) - q.r);
      for (const id in this.list) { const T = this.list[id]; if (this.mine && id === this.mine.id) continue; if (T.by >= 0) continue; const e = this.evenAt(id); if (!e) continue; sc = Math.min(sc, Math.hypot(x - e[0], z - e[1]) - (T.K.colR || T.K.r || 0.03)); }
      const k = Math.min(sc, 0.07) + 0.4 * r - 0.03 * Math.abs(da), hid = hidden(x, z);
      if (!hid && sc > 0.02 && (!best || k > best.k)) best = { k, x, z };
      const lsc = sc + 0.1 * r - (hid ? 1 : 0);
      if (!any || lsc > any.sc) any = { sc: lsc, x, z };
    }
    if (best) break; }
    if (!best && any) best = any;
    if (!best) { const r = 0.5; best = { x: ux * this.TR * r, z: uz * this.TR * r }; }
    return [+best.x.toFixed(3), CLOTH_Y, +best.z.toFixed(3)];
  },
  // the toss plays on this screen (every screen: the engine's event)
  tossPlay(T, ev, mine) {
    const v = this.v; T.by = -1; T.blendT = mine ? 9 : 0; T.buf = []; T.pred = null;
    let from = ev.from;
    if (!from) { const p = this.evenPose(T, 0) || [0, CLOTH_Y, 0]; from = [p[0], p[1] + 0.15, p[2]]; }
    T.tossP = { P: tossPath({ ...ev, from }, v.n), t0: v.T, side: ev.side, landed: false, by: ev.by, ti: 0 };
    T.side = ev.side;
    if (mine && this.mine && this.mine.id === T.id) this.drop(true);
    this.sfx('coin_flip', { pan: this.panOf(ev.by) });
    if (!mine) this.flick(ev.by);
    this.log.push({ T: v.T, ev: 'toss', id: T.id, by: ev.by, side: ev.side });
  },
  // the pose a toss has now (the even table), or null when none plays; its end (the coin lying still) leaves it where the path ends
  tossPose(T) {
    const S = T.tossP; if (!S) { T.airK = 1; return null; }
    const t = this.v.T - S.t0;
    { const up = Math.min(1, t / 0.08), down = Math.min(1, Math.max(0, (S.P.Tf - t) / 0.15)); T.airK = 1 + (FLAME.AIR - 1) * Math.min(up, down); }   // (in the air it is drawn bigger: a 3 cm coin flipping across the table is a dot otherwise)
    if (!S.landed && t >= S.P.Tf) { S.landed = true; this.sfx('coin_land', {}); }
    // (the coin round: the wobble's ticks, the rim touching down as it races round: faster, higher and fainter till it lies still: toss.js `ticks`)
    for (S.ti = S.ti || 0; S.ti < S.P.ticks.length && t >= S.P.ticks[S.ti].t; S.ti++) { const k = S.P.ticks[S.ti], f = S.ti / Math.max(1, S.P.ticks.length - 1); this.sfx('gl_tick', { gain: 0.1 + 0.3 * k.g, pitch: 1.5 + 0.9 * f, pan: this.panOf(S.by) }); }
    if (t >= S.P.T) { const p = S.P.pose(S.P.T); T.tossP = null; if (!this.world) { T.rest = p; T.buf = []; } T.popDue = { at: this.v.T + POP.WAIT, side: S.side }; this.sfx('gl_tick', { gain: 0.5, pitch: 1.7 }); this.log.push({ T: this.v.T, ev: 'tossed', id: T.id, side: S.side }); return p; }
    return S.P.pose(t);
  },
  // GLAVA or PISMO over the coin a moment (a sprite: each screen's own language); headless: only logged
  coinPop(T, side, say = null, col = null) {   // (say, col: any other word, the play round: how long a spinner stood on a fingertip)
    const v = this.v; T.pop = { t0: v.T, side }; if (typeof document === 'undefined' || !v.scene) return;
    let c; try { c = document.createElement('canvas'); c.width = 256; c.height = 96; } catch { return; } const x = c.getContext && c.getContext('2d'); if (!x || !x.fillText) return;
    const word = say || tr(side === 'pismo' ? 'PISMO' : 'GLAVA');
    x.font = 'bold 54px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.lineWidth = 10; x.strokeStyle = 'rgba(20,14,4,0.9)'; x.strokeText(word, 128, 50); x.fillStyle = col || (side === 'pismo' ? '#fff2c0' : '#ffd24a'); x.fillText(word, 128, 50);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false })); sp.renderOrder = 20;
    if (T.popSp) { T.popSp.removeFromParent(); T.popSp.material.map.dispose(); T.popSp.material.dispose(); }
    T.popSp = sp; this.rootObj().add(sp);
  },
  // ---------------------------------------------------------------------------------------------- every frame
  spinFace(T, a, P, Qd, s, dt) {
    const on = !!(T.use && T.use.on);
    T.faceK = Math.max(0, Math.min(1, (T.faceK || 0) + (on ? dt : -dt) / SPIN_FACE.EASE)); if (T.faceK <= 0) return;
    const ax = _a.set(0, 1, 0).applyQuaternion(Qd), gp = T.K.points && T.K.points.grip;
    _hl.set(gp ? gp[0] : 0, gp ? gp[1] : T.K.h / 2, gp ? gp[2] : 0).multiplyScalar(s); _h.copy(_hl).applyQuaternion(Qd).add(P);   // (the hub, between the fingertips)
    // (toward the others: the mean of the level ways from the hub to every other seat's eyes, so the two next to him see it alike)
    const v = this.v; _d.set(0, 0, 0); for (let i = 0; i < v.actors.length; i++) { if (v.actors[i] === a) continue; const e = i === v.you ? v.camera.position : v.actors[i] && v.actors[i].k ? _b.setFromMatrixPosition(v.actors[i].k.head) : null; if (!e) continue; const dx = e.x - _h.x, dz = e.z - _h.z, l = Math.hypot(dx, dz); if (l > 1e-6) { _d.x += dx / l; _d.z += dz / l; } }
    if (_d.lengthSq() < 1e-8) { a.at('seat', 0, 0, 0, _d); _d.set(-_d.x, 0, -_d.z); } _d.y = 0; if (_d.lengthSq() < 1e-8) return; _d.normalize().multiplyScalar(Math.cos(SPIN_FACE.UP)); _d.y = Math.sin(SPIN_FACE.UP);
    if (_d.dot(ax) < 0) _d.negate();
    const ang = ax.angleTo(_d); if (ang < 1e-4) return;
    _q0.setFromUnitVectors(ax, _d); const k = Math.min(1, SPIN_FACE.MAX / ang) * T.faceK; _q1.copy(_qi).slerp(_q0, k);
    Qd.premultiply(_q1); P.copy(_h).sub(_hl.applyQuaternion(Qd));
  },
  // the coin's flash in the air and its ring on the cloth (src/view/coin-fx.js), and its faces' hover glow (they are flat unlit pictures: no emissive to warm)
  coinFx(T, dt) {
    const v = this.v, S = T.tossP; let fx = T.fx;
    const faces = T.e.group.userData.faces; if (faces) for (const f of faces) f.material.color.setScalar(1 + 0.4 * (T.e.k || 0));
    if (S && !S.landed && T.drawn.ok && v.camera) {
      const root = this.rootObj(); if (fx && fx.root !== root) { fx.dispose(); fx = T.fx = null; }
      if (!fx) fx = T.fx = new CoinFx(root);
      const ep = T.tossEnd, dth = ep ? toScreen(ep[0], ep[2], this.E, this.screenAngles()).dth : 0;   // (where the even table is turned on this screen: the glint's phase reads the path through it)
      fx.flight(T.e.group, S.P, v.T - S.t0, v.camera, dt, v.T, dth);
    } else if (fx && fx.air) { if (S && S.landed && T.drawn.ok) fx.land(T.e.group, S.side, v.T); else fx.air = false; }
    if (fx) fx.step(v.T);
  },
  stepUses(dt) {
    const v = this.v;
    for (const id in this.list) if (this.list[id].kind === 'coin') this.coinShow(this.list[id]);
    for (const id in this.list) { const T = this.list[id]; if (T.popDue && v.T >= T.popDue.at) { const d = T.popDue; T.popDue = null; if (T.by < 0 && !T.tossP) this.coinPop(T, d.side); } }
    for (const id in this.list) {
      const T = this.list[id], U = T.use; if (!U) continue;
      if (T.kind === 'coin') this.coinFx(T, dt);
      if (T.kind === 'spinner') {
        if (U.on && v.T - U.kickAt >= SPIN.GAP) this.spinKick(T, true);
        if (U.w > 0) {
          U.w = Math.max(0, U.w * Math.exp(-dt / SPIN.TAU) - SPIN.FRIC * dt); U.phi += U.w * dt;
          U.acc += dt; if (U.acc >= 0.1 && U.w > 1.5) { U.acc = 0; this.sfx('gl_whirr', { gain: Math.min(1, U.w / 24) * 0.8, pitch: 0.6 + U.w / 50, pan: this.panOf(T.by) }); }
          if (U.w <= 0.6) { U.w = 0; this.sfx('gl_clack', { gain: 0.3, pitch: 1.4, pan: this.panOf(T.by) }); }
        }
        // (the lobes are drawn turning at SPIN.DRAW rad/s at most, so a clip at 30 frames a second sees them turn; past that a blue blur fills in)
        U.phiD = (U.phiD || 0) + Math.min(U.w, SPIN.DRAW) * dt;
        const r = T.e.group.getObjectByName('rotor'); if (r) { const k = U.w / SPIN.MAX; r.rotation.set(0.03 * k * Math.sin(U.phiD * 0.37 + 1), U.phiD, 0.03 * k * Math.sin(U.phiD * 0.29)); }
        const bo = Math.min(0.92, Math.max(0, (U.w - SPIN.DRAW) / 45)); for (const nm of ['blur', 'blurB']) { const b = T.e.group.getObjectByName(nm); if (b) { b.visible = bo > 0.02; b.material.opacity = bo; b.rotation.y = U.phiD; } }
      } else if (T.kind === 'lighter') {
        const f = T.e.group.getObjectByName('flame'); if (!f) continue;
        const age = v.T - U.litAt, k = U.lit ? Math.min(1, age / 0.12) : 0;
        f.visible = k > 0.02;
        // (in his own hand, close to his eye, the flame near life size: bigger it hid the lighter's top)
        if (f.visible) { const fl = 1 + 0.14 * Math.sin(v.T * 37) + 0.1 * Math.sin(v.T * 23 + 1), s = (this.mine && this.mine.id === id ? FLAME.OWN : FLAME.SCALE) * k; f.scale.set(s * (1 + 0.06 * Math.sin(v.T * 29)), s * fl, s); }
      }
      if (T.popSp) {
        const P = T.pop, age = v.T - P.t0, sp = T.popSp;
        if (age > POP.SECS || !T.drawn.ok || (T.by >= 0 && T.kind === 'coin')) { sp.removeFromParent(); sp.material.map.dispose(); sp.material.dispose(); T.popSp = null; continue; }
        // (the coin round) just above the coin: along the camera's up, its bottom edge POP.GAP px over the coin's top edge (the coin's half height as this eye sees it: a flat disc at a slant)
        const g = T.e.group.position, cam = v.camera, d = Math.max(0.6, cam.position.distanceTo(g)), s = 0.075 * d;   // (about the same size on screen from any seat: a word a few cards high)
        const H = (v.renderer && v.renderer.domElement && (v.renderer.domElement.clientHeight || v.renderer.domElement.height)) || 540, px = 2 * d * Math.tan(cam.fov * Math.PI / 360) / H;
        const up = _b.set(0, 1, 0).applyQuaternion(cam.quaternion), el = Math.abs(_a.copy(cam.position).sub(g).normalize().y), half = T.K.r * T.drawn.s * (0.25 + 0.75 * el);
        sp.position.copy(g).addScaledVector(up, s / 2 + half + px * (POP.GAP + POP.RISE * Math.min(1, age * 3))); sp.scale.set(s * 2.67, s, 1); sp.material.opacity = Math.min(1, age * 6) * (1 - Math.max(0, (age - POP.SECS + 0.5) / 0.5));
      }
    }
  },
};
export { SWING_TOSS };
