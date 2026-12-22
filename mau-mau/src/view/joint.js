// THE JOINT ON EVERY SCREEN (the joint round, 22 Dec; his 20 Dec 14:41 "somebody wants a joint to take from somebody's hands, that's something that definitely
// needs to be possible, like passing the joint actually shrinking"; 21 Dec 01:07 "the fire is gonna be needed to light the joint"). Methods of things.js's
// Things (installed by Object.assign), as chips.js's are. A joint is a thing like the others (taken, carried, put down, thrown); its own:
//   - the right button held: to his lips. Unlit, his left hand comes up with a lighter by itself, and when it burns he draws; lit, he draws. Let go and he
//     blows out. A click (shorter than FEEL.smoke.CLICK) knocks the ash off. Somebody's burning lighter under it (on his screen) lights it at once;
//   - let go slowly over a person: put down in front of him; pressed in somebody else's hand: taken out of it;
//   - it gets shorter with every hit, on every screen (thing-looks.js jointSet, from the table's word), the ember flares with a drag, a thread of smoke;
//   - somebody else's: his arm (fun-acts.js JointHold) holds it in front of him, up to his mouth, the smoke out, held out to whoever he offers it to;
//   - the last hit: it burns his fingers (a yelp, his hand lets go) and lies in the ashtray.
// Every number is in src/things/roll.js FEEL.smoke and FEEL.pass.
import * as THREE from 'three';
import { FEEL, isJoint } from '../things/roll.js';
import { CLOTH_Y, homePose, toEven } from '../things/table.js';
import { frontOf } from '../engine.js';
import { jointSet, jointLen, lookFor, LIGHTER_COLS } from './thing-looks.js';
import { makeFlame, LIPS_JOINT } from './gimmicks.js';
import { PROP_ACTS } from './acts.js';
import { SPOTS } from './table-set.js';
import { layoutFor, placeItem } from './shared-layout.js';
import { rowOf, useOf } from '../mouse-map.js';
import { solveGrip, giveLeft, unmirror } from './both-hands.js';
import { strikeOf } from './joint-acts.js';
import { thingInHand } from './grips.js';

const V = THREE.Vector3, Q = THREE.Quaternion;
const _a = new V(), _b = new V(), _c = new V(), _q = new Q();
const ease = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// (his own hands, the small copy) how fast it goes to his lips and back; where the lighter comes in from; FLAME_NEAR: how close on his screen (1 = half its height) another's flame has to be; HOG: held this long with no drag, somebody asks for it back
export const JOINT_T = { UP: 0.32, DOWN: 0.3, STRIKE: 0.5, FLAME_NEAR: 0.13, SMOKE: 0.11, HOG: 14 };

const _HL = { pos: new V(), quat: new THREE.Quaternion(), scale: 1 };
export const jointMethods = {
  // the table's word on one: there or not, how long, lit or not
  jointState(T, j) { if (T.kind !== 'joint') return; T.j = j; if (j) jointSet(T.e.group, j); },
  jointMade(ev) {
    if (ev.act !== 'made' || !ev.id) return; const T = this.list[ev.id]; if (!T) return; const v = this.v;
    this.jointState(T, ev.j); T.by = ev.seat; T.rest = null; T.buf = []; T.blendT = 0; this.log.push({ T: v.T, ev: 'made', id: ev.id, by: ev.seat });
    if (ev.seat === v.you) { // it is in his hand, and it stays there while his left button is still down
      this.mine = { id: ev.id, e: T.e, state: 'held', t0: v.T, drink: null, dk: 0, from: null, fresh: true }; if (v.roll) v.roll.handOver(); this.carryOn();
      this.press = { t0: v.T - 1, r0: -9, x: 0, y: 0, id: ev.id, from: null, standing: false, drag: true }; if (!v.hand.leftDown) this.press = null;   // (he has let go already: it goes down where his hand is)
    }
  },
  // where one lies on the tray: the tray may stand somewhere else on this screen now (roll.js)
  jointHome(T) { return homePose(T.id, this.v.n); },
  jointEvent(ev, T, mine) {
    const v = this.v, a = mine ? null : v.actors[ev.by], pan = this.panOf(ev.by), gm = this.gm;
    if (ev.act === 'toke') {
      if (T.j) T.j = { ...T.j, on: ev.on ? { since: ev.t } : null, ...(ev.on ? {} : { left: ev.left, ash: ev.ash, lit: ev.lit }) };
      if (ev.on) { if (!ev.lit && !mine) this.jointStrike(T, a); if (ev.lit && !mine) this.jDrag(T, ev.by); if (!mine) this.jointAct(T, 'up'); return true; }
      if (T.j) jointSet(T.e.group, T.j);
      if (ev.fell) this.ashFalls(T); if (ev.hit) this.jointTalk(ev, T, a);
      if (mine) { const M = this.mine; if (M && M.tk) { M.tk = null; } if (ev.hit) { gm.later(0.12, () => gm.blowMine(true)); if (v.tipsy) v.tipsy.hit(); } this.log.push({ T: v.T, mine: 'hit', hit: ev.hit, left: ev.left, id: ev.id }); }
      else this.jointAct(T, ev.hit ? 'out' : 'low');
      return true;
    }
    if (ev.act === 'lit') { if (T.j) { T.j = { ...T.j, lit: true }; jointSet(T.e.group, T.j); } if (T.strike) T.strike.t1 = v.T; this.jDrag(T, ev.by, true); this.log.push({ T: v.T, ev: 'jlit', id: ev.id, by: ev.by }); return true; }
    if (ev.act === 'dead') { if (T.j) { T.j = { ...T.j, lit: false }; jointSet(T.e.group, T.j); } return true; }
    if (ev.act === 'tap') { this.ashFalls(T, ev.ash); if (T.j) { T.j = { ...T.j, ash: 0 }; jointSet(T.e.group, T.j); } this.sfx('gl_tick', { gain: 0.35, pitch: 0.8, pan }); return true; }
    if (ev.act === 'offer') { if (!mine) this.jointAct(T, ev.on ? 'offer' : 'low', ev.target); if (ev.on && a && v.reactions) { const R = v.reactions; try { R.say(a, 'jnt_pass', 1, { name: R.nameOf(ev.target) }, Math.random, 0.8); } catch { /* no line */ } } return true; }
    if (ev.act === 'roach') { this.roachOut(ev, T, mine, a, pan); return true; }
    if (ev.act === 'take' && ev.from !== undefined && ev.from >= 0) { // taken out of a hand: his arm comes down; if it was mine, it is gone from my fist
      this.jointEnd(T); if (ev.from === v.you && this.mine && this.mine.id === ev.id) { this.press = null; this.drop(false); }
      if (a && !a.human && ev.t % 2 < 1.4 && v.reactions) { const R = v.reactions; gm.later(0.5, () => { try { R.say(a, 'jnt_yes', 1, { name: R.nameOf(ev.from) }, Math.random, 0.9); } catch { /* no line */ } }); }
      this.sfx('gl_tick', { gain: 0.45, pitch: 1.2, pan }); this.log.push({ T: v.T, ev: 'snatch', id: ev.id, by: ev.by, from: ev.from });
      const w = v.actors[ev.from]; if (w && v.reactions) gm.later(0.4, () => { try { w.look('seat', ev.by, 1.4, 0.1); } catch { /* no look */ } });
    } else if (ev.act !== 'take') { this.jointEnd(T); const w = ev.act === 'put' && ev.to >= 0 ? v.actors[ev.to] : null; if (w && !w.human && v.reactions) { const R = v.reactions; try { R.say(w, 'jnt_no', 1, { name: R.nameOf(ev.by) }, Math.random, 0.8); } catch { /* no line */ } } }   // (nobody took it: no, thanks)
    if (ev.act === 'take') { T.heldAt = v.T; }
    return false;   // (a take, a put, a throw: things.js draws them)
  },
  // ---------------------------------------------------------------------------------------------- his own
  tokeDown(M) { const T = this.list[M.id]; if (!T.j || M.tk) return true; M.tk = { t0: this.v.T, sent: false }; return true; },
  tokeUp(M) {
    if (!M || !M.tk) return; const v = this.v, T = this.list[M.id], k = M.tk; M.tk = null; if (!T || !T.j) return;
    if (!k.sent) { if (T.j.lit) { v.onIntent({ type: 'thing', act: 'tap', id: M.id }); M.tapT = v.T; } this.log.push({ T: v.T, mine: 'tap', id: M.id }); return; }
    v.onIntent({ type: 'thing', act: 'toke', id: M.id, on: false });
  },
  jointStep(M, dt) {
    const v = this.v, T = this.list[M.id], k = M.tk, gm = this.gm, P = gm && gm.cur && gm.cur.g === 'carry' && gm.cur.e === M.e ? gm.cur : null;
    if (k && !k.sent && M.state === 'held' && v.T - k.t0 >= FEEL.smoke.CLICK) { k.sent = true; v.onIntent({ type: 'thing', act: 'toke', id: M.id, on: true }); k.on = v.T; if (!T.j.lit) { k.strike = v.T; } this.log.push({ T: v.T, mine: 'toke', id: M.id, lit: T.j.lit }); }
    M.dk = k ? Math.min(1, M.dk + dt / JOINT_T.UP) : Math.max(0, M.dk - dt / JOINT_T.DOWN);
    if (!P) return; P.dk = M.dk; P.sk = 0; P.uk = 0; P.rk = 0; P.tap = M.tapT != null ? Math.max(0, 1 - (v.T - M.tapT) / 0.22) : 0;
    if (k && k.sent && T.j.lit && !k.drag && M.dk > 0.8) { k.drag = v.T; this.sfx('gl_inhale', { gain: 0.9, seat: v.you }); }
    // his left hand and the lighter: up from below to the end of it, a spark, the flame, away once it burns
    const want = k && k.strike != null && !(T.j.lit && v.T - (k.litAt || (k.litAt = T.j.lit ? v.T : 0) || v.T) > 0.25); M.lk = Math.max(0, Math.min(1, (M.lk || 0) + dt / (want ? 0.36 : -0.3)));
    this.myLighter(M, P, want, dt);
    // somebody's flame under it, as he sees it
    if (!T.j.lit && M.state === 'held' && !(k && k.sent) && P.tipMini) {
      const cam = v.camera; gm.fromMini(P.tipMini, _a).project(cam);
      for (const id in this.list) { if (this.list[id].kind !== 'lighter' || !this.isLit(id) || this.list[id].by === v.you) continue; const f = this.litFlame(id, _b); if (!f) continue; f.project(cam);
        if (Math.hypot((f.x - _a.x) * cam.aspect, f.y - _a.y) < JOINT_T.FLAME_NEAR && v.T - (M.askT ?? -9) > 0.6) { M.askT = v.T; v.onIntent({ type: 'thing', act: 'light', id: M.id, flame: id }); this.log.push({ T: v.T, mine: 'lightAt', id: M.id, flame: id }); } }
    }
  },
  // the lighter in his left hand (nothing he picks up: it comes with the hand)
  myLighter(M, P, want, dt) {
    const v = this.v, yh = v.youHands, gm = this.gm; let L = this._lite;
    if (!(M.lk > 0) || !P.tipMini) { if (L) { L.g.visible = false; L.f.kk = 0; L.f.visible = false; } if (this._liteOn) { this._liteOn = false; yh.leftHold = null; } return; }
    if (!L) { L = this._lite = { g: lookFor('cl' + (v.you % LIGHTER_COLS.length)), f: makeFlame(), struck: false }; L.f.scale.setScalar(1); yh.group.add(L.g); yh.group.add(L.f); }
    this._liteOn = true; const e = ease(0, 1, M.lk), tip = P.tipMini, f = L.g.getObjectByName('flame').position;
    // the flame's point just under the joint's end; the lighter upright, his fist from the left
    _a.copy(tip).add(_b.set(-0.008, -0.034, 0.006)); _a.x -= 0.12 * (1 - e); _a.y -= 0.2 * (1 - e);
    const S = solveGrip(gm, +1, 'lighter', _b.set(0.12, 0.96, -0.24).normalize(), _c.set(0.72, 0.25, -0.62).normalize(), _a, [f.x, f.y, f.z], this._lm || (this._lm = {}));
    giveLeft(yh, S.gp, 'g:lighter', 26); L.g.visible = true; L.g.position.copy(S.pos); L.g.quaternion.copy(S.quat); L.g.scale.setScalar(S.scale);
    const T = this.list[M.id], burn = want && M.lk >= 0.9; if (burn && !L.struck) { L.struck = true; this.sfx('gl_lighter', { gain: 0.8 }); } if (!want) L.struck = false;
    L.f.kk = (L.f.kk || 0) + ((burn ? 1 : 0) - (L.f.kk || 0)) * Math.min(1, dt * 14); L.f.position.copy(_a); L.f.position.y -= 0.004; L.f.tick(v.T, L.f.kk * 1.7); void T;
  },
  // let go slowly: over a person, in front of him; else null (things.js sets it down or lets it fall)
  jointLetGo(ndc, seat) {
    const v = this.v; if (!(seat >= 0 && seat !== v.you && v.actors[seat])) return false;
    this.log.push({ T: v.T, mine: 'offer', seat }); return this.putEven(frontOf(seat, v.n), 'offer');
  },
  jointHint(M) {
    const T = this.list[M.id], use = useOf('joint') || { button: 'right', how: 'hold' }, tap = rowOf('tap') || use, put = rowOf('put'), off = rowOf('offer') || put, thr = rowOf('throw'), lit = T.j && T.j.lit;
    return { kind: 'joint', at: this.v.hand ? this.v.hand.mouse : null, rows: [{ button: use.button, how: use.how, word: lit ? 'povuci dim' : 'zapali', on: !!(M.tk && M.tk.sent) }, ...(lit ? [{ button: tap.button, how: tap.how, word: 'otresi pepeo' }] : []), { button: off.button, how: 'release', word: 'nad čovekom: dodaj' }, { button: thr.button, how: 'swing', word: 'baci' }] };
  },
  // ---------------------------------------------------------------------------------------------- everyone else's
  jDrag(T, by, there = false) { T.dragT = this.v.T; if (by === this.v.you) return; const a = this.v.actors[by], au = this.v.audio, say = () => this.sfx('gl_inhale', { gain: 0.7, pan: this.panOf(by), seat: by });
    if (!there && a && au && au.has && au.has('breath_' + a.id) && this.gm) this.gm.later(0.45, say); else say(); },   // (his own breath, when there is one, comes as the joint is at his lips: the hand takes 0.45 s there; just lit, it is there already)
  jointAct(T, state, to = -1) {
    const v = this.v, a = T.by >= 0 && T.by !== v.you ? v.actors[T.by] : null; if (!a || !PROP_ACTS.jointHold) return null;
    let A = T.showAct; if (a.human && state === 'low') { if (A && !A.ended && A.st !== 'out') this.jointEnd(T); return null; }   // (a friend's own hand carries it, by his mouse; the act is only for the smoking)
    if (!A || A.ended || a.act !== A || A.a !== a) { if (a.task) return null; A = PROP_ACTS.jointHold.make(a, { gm: this.gm, gesture: !!a.human, seed: (v.T * 1000) | 0 }); a.act = A; T.showAct = A; }
    A.pri = state === 'low' || state === 'out' ? 0.9 : state === 'offer' ? 3.3 : 2.5;   // (held out: nothing takes the arm away from under his reach)
      // (only a drag or an arm held out keeps the others' business off him: held low, he answers a finger or a laugh like anybody)
    A.go(state, to); return A;
  },
  jointEnd(T) { const A = T.showAct; T.showAct = null; if (A && A.stop) A.stop(); T.strike = null; },
  // a bot or a friend lights his own: the joint stays between his lips, the same hand strikes the lighter (the other holds his cards): joint-acts.js STRIKE
  jointStrike(T) { T.strike = { t0: this.v.T, t1: null }; this.sfx('gl_lighter', { gain: 0.5, pan: this.panOf(T.by) }); },
  // what the others say about it, and a badly tucked one spits an ember onto the cloth (the same on every screen: from the event)
  jointTalk(ev, T, a) {
    const v = this.v, R = v.reactions, gm = this.gm, k = ((Math.round((ev.t || 0) * 100) * 2654435761 + ev.by * 977 + ev.left * 31) >>> 0) / 4294967296, M = T.j && T.j.made; if (!R || !gm) return;
    const L = v.actors.filter((w) => w && w.seat !== ev.by && !w.task && (!w.act || w.act.ended || (w.act.pri || 0) < 1)), w = L.length ? L[Math.floor(k * 997) % L.length] : null, say = (who, cat) => { try { R.say(who, cat, 1, { name: R.nameOf(ev.by) }, Math.random, 0.9); } catch { /* no line */ } };
    if (a && k < 0.25) gm.later(3.0, () => say(a, 'gim_toke_self')); else if (w && k < 0.5) gm.later(1.8, () => say(w, 'gim_toke'));
    if (M && M.tuck < 0.5 && k > 0.55) { // the ember
      const e = T.e.group.userData.ember; if (!e) return; const own = ev.by === v.you, yh = v.youHands; T.e.group.updateMatrixWorld(true); const p = e.getWorldPosition(new V()); if (own && yh && T.e.group.parent === yh.group) gm.fromMini(p.applyMatrix4(_mi.copy(v.camera.matrixWorld).invert()), p);
      const r = Math.hypot(p.x, p.z), lim = this.TR - 0.06; if (r > lim) { p.x *= lim / r; p.z *= lim / r; } const f = Math.max(0.1, p.y - CLOTH_Y); if (gm.smoke) gm.smoke.emit(p, _b.set(0, -1, 0), 5, { speed: 0.3, spread: 0.2, life: 0.5, small: 0.012, big: 0.006, alpha: 1, up: -6, drag: 0.1, fade: 0.8, tint: [1, 0.5, 0.12], stagger: 0.01, jit: 0.004 });
      gm.later(Math.sqrt(f / 4.9), () => { if (v.roll) v.roll.burn(p.x, p.z); if (gm.smoke) gm.smoke.emit(p.setY(CLOTH_Y + 0.01), _b.set(0, 1, 0), 6, { speed: 0.12, spread: 0.5, life: 1.6, small: 0.02, big: 0.12, alpha: 0.4, up: 0.1 }); if (w) say(w, 'jnt_bad'); });
    }
  },
  // the ash comes off the end: a pinch of grey falls
  ashFalls(T, n = 3) {
    const gm = this.gm; if (!gm || !gm.smoke) return; const g = T.e.group, e = g.userData.ember; if (!e) return; g.updateMatrixWorld(true);
    const p = e.getWorldPosition(_a); if (g.parent === (this.v.youHands && this.v.youHands.group)) gm.fromMini(e.getWorldPosition(_a).applyMatrix4(_mi.copy(this.v.camera.matrixWorld).invert()), p);
    gm.smoke.emit(p, _b.set(0, -1, 0), 4 + 2 * n, { speed: 0.12, spread: 0.8, life: 0.7, small: 0.008, big: 0.012, alpha: 0.9, up: -3, drag: 0.6, fade: 0.6, tint: [0.62, 0.61, 0.58], stagger: 0.02, jit: 0.01 });
  },
  // the last of it burns the fingers that hold it: a yelp, his hand springs open, it drops; a moment later it lies in the ashtray (roll.js draws them there)
  roachOut(ev, T, mine, a, pan) {
    const v = this.v, gm = this.gm, R = v.reactions; this.jointEnd(T); T.j = null; T.by = -1; T.rest = null; T.buf = [];
    this.log.push({ T: v.T, ev: 'roach', id: ev.id, by: ev.by });
    if (mine) { this.press = null; if (this.mine && this.mine.id === ev.id) this.drop(true); if (v.kick) v.kick(0.7); this.sfx('gasp', { gain: 0.9, seat: v.you }); if (v.youHands) v.youHands.perform('laugh'); }
    else if (a) { this.sfx('gasp', { gain: 0.8, pan, seat: ev.by }); try { R.play(a, 'burned', { target: -1, seed: 3 }, 2.2); } catch { /* no act */ } if (R) gm.later(0.9, () => { try { R.say(a, 'jnt_burn', 1, { name: R.nameOf(ev.by) }, Math.random, 0.9); } catch { /* no line */ } }); }
  },
  // every frame: the embers (they flare with a drag), the threads of smoke, the arms of whoever holds one
  stepJoints(dt) {
    const v = this.v, gm = this.gm, F = FEEL.smoke; if (!gm) return;
    for (const id in this.list) {
      const T = this.list[id]; if (T.kind !== 'joint' || !T.j) continue; const g = T.e.group, U = g.userData, mine = this.mine && this.mine.id === id;
      const drag = mine ? !!(this.mine.tk && this.mine.tk.drag) : !!(T.j.on && T.j.lit); T.fl = (T.fl || 0) + ((drag ? 1 : 0) - (T.fl || 0)) * Math.min(1, dt * 7);
      if (U.glow) { U.glow.visible = !!T.j.lit; const w = 0.85 + 0.15 * Math.sin(v.T * 21 + id.charCodeAt(5)); U.glow.material.opacity = (0.4 + 0.6 * T.fl) * w; U.glow.scale.setScalar((0.028 + 0.042 * T.fl) * w); }
      if (T.by >= 0 && T.by !== v.you) { const a = v.actors[T.by]; if (a && a.human && T.showAct && T.showAct.st === 'low') this.jointEnd(T); if (a && !(T.grabUntil > v.T)) { const A = T.showAct; if (!A || A.ended || a.act !== A) { const cur = a.act; if (!cur || cur.ended || (cur.pri || 0) < (T.offer >= 0 ? 3.3 : T.j.on ? 2.5 : 0.95) || cur.t >= cur.dur - 0.4) this.jointAct(T, T.j.on ? 'up' : T.offer >= 0 ? 'offer' : 'low', T.offer); } } }
      // held too long: somebody wants it back
      { const m = T.by >= 0 && (T.by === v.you || (v.actors[T.by] && v.actors[T.by].human)); if (T.by !== T.hBy || (T.j.on && T.j.lit)) { T.hBy = T.by; T.heldAt = v.T; } if (m && T.j.lit && v.T - (T.heldAt ?? v.T) > JOINT_T.HOG && v.reactions) { T.heldAt = v.T + 12; const L = v.actors.filter((w) => w && !w.human && w.seat !== T.by && !w.task), R = v.reactions; if (L.length) { const w = L[Math.floor(v.T * 7) % L.length]; try { w.look('seat', T.by, 1.8, 0.1); R.say(w, 'jnt_back', 1, { name: R.nameOf(T.by) }, Math.random, 1); } catch { /* no line */ } } } }
      if (!T.j.lit) { this.strikeStep(T, dt); continue; } this.strikeStep(T, dt);
      // the thread of smoke off its end
      if ((T.smT = (T.smT || 0) + dt) > JOINT_T.SMOKE && g.visible && U.ember) {
        T.smT = 0; g.updateMatrixWorld(true); const p = U.ember.getWorldPosition(_a); if (mine && v.youHands && g.parent === v.youHands.group) { p.applyMatrix4(_mi.copy(v.camera.matrixWorld).invert()); gm.fromMini(p, p); }
        if (gm.smoke) gm.smoke.emit(p, _b.set(0, 1, 0), 1, { speed: 0.14, spread: 0.25, life: 1.5, small: 0.012, big: 0.05, alpha: 0.16, up: 0.05, drag: 0.6, jit: 0.002 });
      }
    }
  },
  strikeStep(T) {
    const v = this.v, S = T.strike, L = T.lite, off = () => { T.strike = null; T.sk = null; if (T.showAct) T.showAct.strike = null; if (T.lite) { T.lite.g.visible = false; T.lite.f.visible = false; } };
    if (!S) { if (T.sk) off(); return; }
    const a = T.by >= 0 && T.by !== v.you ? v.actors[T.by] : null, K = strikeOf(S, v.T); if (!a || !T.j || !T.j.on || v.T - S.t0 > 3.5 || (S.t1 != null && !K.lips)) { off(); return; }
    if (!L) { const g = lookFor('cl' + (T.by % LIGHTER_COLS.length)); T.lite = { g, f: makeFlame(), at: g.getObjectByName('flame').position.toArray() }; T.lite.f.scale.setScalar(1); v.scene.add(T.lite.g); v.scene.add(T.lite.f); }
    K.at = T.lite.at; K.len = jointLen(T.j) * (a.B.handScale || 1); T.sk = K; if (T.showAct) T.showAct.strike = K;
    const { g, f } = T.lite; g.visible = K.lighter; f.visible = false; if (!K.lighter) return;
    const o = a.arms[1].out; thingInHand('lighter', o.X, o.Y, o.Z, o.W, a.B.handScale || 1, _HL); g.position.copy(_HL.pos); g.quaternion.copy(_HL.quat); g.scale.setScalar(_HL.scale);
    f.position.fromArray(T.lite.at).multiplyScalar(_HL.scale).applyQuaternion(_HL.quat).add(_HL.pos); f.tick(v.T, K.flame ? 1.6 : 0);
  },
};
const _mi = new THREE.Matrix4();
void isJoint; void CLOTH_Y; void toEven; void jointLen; void SPOTS; void layoutFor; void placeItem; void _q; void unmirror; void LIPS_JOINT;
