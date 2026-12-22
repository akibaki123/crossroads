// THE BOWL OF CHIPS ON EVERY SCREEN (the chips round, 21 Dec; his 20 Dec 14:30 "we remove the seeds and add chips in a bowl. when people click they
// eat one. so the thing gets emptied over time."; 21 Dec 18:23 "also what happened with chips. this shit dont look like chips and the bowl is not
// movable"; 17 Dec 20:10, the throw that stays: "if you hold the piece of this with your hand (if you hold left mouse button) and while holding swing
// towards a certain player that player should get hit"). Methods of things.js's Things (installed by Object.assign), as thing-uses.js's are:
//   - his left button on the bowl: let go before THING_T.CLICK (and before the mouse moves) and he eats a chip: his hand into the bowl, a chip to his
//     mouth, a crunch (gimmicks.js 'eat'); still down after it, or moved, the bowl is in his hand like any thing (carried, put down). Let go over a
//     person, it is put down in front of him (offered); it is never thrown;
//   - his right button with the bowl in his hand: a chip from it (a crunch);
//   - his right button held on the bowl with his hand empty: a chip in his fingers (the old seed's hold, gimmicks.js seedhold), swung at a person and
//     let go it flies at him (prop 'seed', a chip out of the bowl); a right click there eats one too;
//   - everyone else's: the table's 'eat' event: his arm into the bowl where it stands on this screen and up to his mouth, the crunch from his side
//     (fun-acts.js ChipEat, acts-moves.js chipEat), a chip in his fingers on the way (drawn here: chipsStep);
//   - the heap: the table's count (things.bowl.left), drawn by thing-looks.js bowlFill; crumbs when it is empty, and a click then is a sad look into it.
import * as THREE from 'three';
import { CLOTH_Y, evenAngle, solidProps } from '../things/table.js';
import { CHIPS } from '../engine.js';
import { bowlFill, chipGeo, chipMat } from './thing-looks.js';
import { thingInHand } from './grips.js';
import { PROP_ACTS } from './acts.js';
import { MOVES } from './moves.js';
import { rowOf, useOf } from '../mouse-map.js';
import { CHIP } from '../things/kinds.js';

const V = THREE.Vector3;
// OFFER: how far in from the rim the bowl is put in front of a person (m); FAR: past this from his seat's edge a hand cannot reach the bowl (a chip
// hops out of it into his fingers, as the seed did); CRUNCH: when the bites are heard in the remote act (s), and how loud
export const CHIP_T = { OFFER: 0.13, FAR: 0.85, CRUNCH: [0.78, 1.0, 1.25] };
const HP = { pos: new V(), quat: new THREE.Quaternion(), scale: 1 }, _a = new V();
// the chip's mesh in a hand's pinch: HELD.chip's frame (its edge along y at the origin, the chip out along +x)
export function chipInPinch() {
  const g = new THREE.Group(), m = new THREE.Mesh(chipGeo(1), chipMat());
  m.rotation.x = Math.PI / 2; m.position.x = CHIP.w / 2 - 0.004; g.add(m); g.userData.mat = m.material; return g;
}

// where an offered bowl stands (even coordinates): at the rim in front of him, its inner edge outside the ring where the deck and the pile lie on
// every screen (the homes' own rule, things/table.js: inside 0.5 m is theirs), and to his side as little as it takes to clear what already stands
// there (`busy`: the things where they are now; the props from the layout). Found by the chips round's builder: straight in front it could land on the deck
const BOWL_R = 0.1;
export function offerSpot(seat, n, TR, busy = []) {
  const a0 = evenAngle(seat, n), rho = TR - BOWL_R - 0.015, props = solidProps(n).filter((q) => !q.thing).map((q) => ({ x: q.x, z: q.z, r: q.r !== undefined ? q.r : Math.hypot(q.hx, q.hz), hard: true }));
  let best = null;
  for (let k = -20; k <= 20; k++) {   // (at most 35 degrees to a side: past that it is somebody else's)
    const d = k * 0.03, a = a0 + d, x = Math.sin(a) * rho, z = Math.cos(a) * rho; let hard = 0, soft = 0;
    for (const q of busy.concat(props)) { const in_ = q.r + BOWL_R + 0.004 - Math.hypot(x - q.x, z - q.z); if (in_ > 0) { if (q.hard) hard += in_; else soft += in_; } }
    const cost = hard * 5 + soft + Math.abs(d) * 0.03;   // (a glass, a coin, a lighter is pushed aside by the bowl, as on a real table; the radio, a bottle or a prop that doesn't move is gone round)
    if (!best || cost < best.cost) best = { x, z, cost, hard, soft, d };
  }
  return best;
}
export const chipMethods = {
  bowlLeft(T, n) { if (!T || T.kind !== 'bowl') return; T.left = n; bowlFill(T.e.group, n); },
  // the bowl held past the click's time, or moved: in his hand
  bowlTake(p) { if (!p || !p.wait) return; p.wait = false; this.take(p.id); if (this.mine && this.mine.id === p.id) this.mine.from = p.from; },
  // a chip, his: the table is asked; his hand plays it at once (or, with the bowl in his hand, only the crunch)
  eatClick() {
    const v = this.v, gm = this.gm, T = this.list.bowl; if (!T || !gm) return false;
    const held = !!(this.mine && this.mine.id === 'bowl');
    if (this.mine && !held) return false; if (T.by >= 0 && T.by !== v.you && !this.offeredMe(T)) return false;
    if (v.T < (this.eatAt ?? -9) + CHIPS.GAP) { this.log.push({ T: v.T, mine: 'eatSoon' }); return true; }   // (the table's gap: no arm that the table would not follow)
    if (!held && gm.cur) return false;
    this.eatAt = v.T; const sad = !(T.left > 0);
    v.onIntent({ type: 'thing', act: 'eat', id: 'bowl' });
    this.log.push({ T: v.T, mine: 'eat', sad, held });
    if (!held) gm.start(sad && !(T.by >= 0) ? 'look' : 'eat', T.e, { silent: true, sad });   // (the play round: an empty one he picks up and looks into)
    else this.bowlFlick(this.mine, sad);   // (the play round: a flick of the wrist, a chip hops into his mouth)
    return true;
  },
  // the right button pressed on the bowl, his hand empty: held, a chip to throw (gimmicks.js seedhold); let go at once, a chip eaten (rightUp)
  bowlRight() {
    const v = this.v, gm = this.gm, T = this.list.bowl; if (!T || !gm || gm.cur || gm.pend) return false;
    gm.pend = { t0: v.T, e: T.e, chip: true }; this.log.push({ T: v.T, mine: 'chipPress' });
    return true;
  },
  chipsLeft() { const T = this.list.bowl; return T ? T.left ?? CHIPS.FULL : 0; },
  // let go of the bowl he holds: over a person, set down in front of him; anywhere else, down where his hand is (never thrown)
  bowlLetGo(ndc, seat) {
    const v = this.v;
    if (seat >= 0 && seat !== v.you && v.actors[seat]) {
      const busy = Object.keys(this.list).filter((id) => id !== 'bowl' && !(this.list[id].by >= 0)).map((id) => { const p = this.evenAt(id), T = this.list[id]; return p && { x: p[0], z: p[1], r: (T.e && T.e.K ? T.e.K.r : 0.04), hard: !!(T.e && T.e.K && T.e.K.mass > 0.3) }; }).filter(Boolean);
      const q = offerSpot(seat, v.n, this.TR, busy), at = [+q.x.toFixed(4), CLOTH_Y, +q.z.toFixed(4)];
      this.log.push({ T: v.T, mine: 'offer', seat });
      return this.putEven(at, 'offer');
    }
    const c = this.cursorCloth(ndc, new V());
    return this.putAt(c && Math.hypot(c.x, c.z) < this.TR + 0.3 ? c : this.fistPoint() || this.homeScreen('bowl'), 'letgo');   // (putAt keeps it inside the rim)
  },
  // the table's word: somebody ate a chip (or looked into an empty bowl)
  eaten(ev, T, mine) {
    this.bowlLeft(T, ev.left);
    const v = this.v, gm = this.gm; if (mine || !gm) return;
    const a = v.actors[ev.by], pan = this.panOf(ev.by); this.log.push({ T: v.T, ev: 'eat', by: ev.by, none: !!ev.none, left: ev.left });
    if (!a) return;
    if (T.by === ev.by && this.bowlFlickOf(a, ev)) return;   // (the play round: seen, not only heard)
    if (ev.none && T.by < 0 && this.bowlLook(a, ev)) return;
    if (T.by === ev.by) { if (!ev.none) for (const t of CHIP_T.CRUNCH) gm.later(t - 0.5, () => this.sfx('gl_crunch', { gain: 0.6, pan, pitch: 0.95 + 0.1 * Math.random(), seat: ev.by })); return; }   // (from the bowl in his own hand: the crunch only)
    if (!PROP_ACTS.chipEat || !MOVES.chipEat) return;
    const at = this.footOf('bowl', new V()); if (!at) return; at.y = T.by >= 0 ? at.y + 0.07 : CLOTH_Y + 0.06;   // (held out to him: out of the other's hand)
    // the bowl past his reach: his hand goes as far as it can that way, and a chip hops out of the bowl into it (the old seed's way)
    const sh = a.k && a.k.sh ? a.k.sh[1] : null, far = sh && Math.hypot(sh.x - at.x, sh.z - at.z) > CHIP_T.FAR;
    const to = at.clone(); if (far) { const d = _a.subVectors(at, sh).setY(0).normalize(); to.copy(sh).addScaledVector(d, CHIP_T.FAR * 0.7); to.y = CLOTH_Y + 0.08; if (!ev.none) gm.later(0.1, () => gm.seed(at.clone().setY(CLOTH_Y + 0.1), to.clone(), 0.32, () => {})); }
    const act = PROP_ACTS.chipEat.make(a, { at: to, sad: !!ev.none, gesture: !!a.human, seed: (v.T * 1000) | 0 });
    const pointed = !!(v.snap && v.snap.seats && v.snap.seats.some((S, k) => k !== ev.by && S && S.pointing === ev.by));   // (somebody points at him: his head is the pointer's, others-check; he eats with the crunch only)
    const cur = a.act; if (pointed || (cur && !cur.ended && (cur.pri || 0) > 1 && cur.t < cur.dur - 0.4)) { if (!ev.none) for (const t of CHIP_T.CRUNCH) gm.later(t - 0.5, () => this.sfx('gl_crunch', { gain: 0.5, pan, pitch: 0.95 + 0.1 * Math.random(), seat: ev.by })); return; }
    a.act = act; act.pri = 1;   // (a chip is filler: anything the table does to him (pointed at, a penalty, a sign) takes his head and arm from it)
    (this.chipActs || (this.chipActs = new Map())).set(a, act);   // (the play round: this line had gone into the comment above, so the chip in another's fingers was never drawn)
    if (ev.none) gm.later(0.55, () => this.sfx('gl_tick', { gain: 0.45, pitch: 0.5, pan }));
    else { gm.later(0.14, () => this.sfx('rummage', { gain: 1, pan, seat: ev.by })); for (const t of CHIP_T.CRUNCH) gm.later(t, () => this.sfx('gl_crunch', { gain: 0.6, pan, pitch: 0.95 + 0.1 * Math.random(), seat: ev.by })); }
  },
  // every frame: the chip in the fingers of everyone eating one (the remote act), in the chip's measured pinch on the hand as it is drawn
  chipsStep() {
    const L = this.chipActs; if (!L || !L.size) return;
    const pool = this.chipMeshes || (this.chipMeshes = []); let k = 0;
    for (const [a, act] of L) {
      if (act.ended || a.act !== act) { L.delete(a); continue; }
      const A = a.arms[1], o = A && A.out, t = act.t, on = !act.sad && A.mode === 'chipEat' && t > 0.3 && t < 1.05 && o && o.W;
      if (!on) continue;
      let g = pool[k]; if (!g) { g = pool[k] = chipInPinch(); this.v.scene.add(g); }
      thingInHand('chip', o.X, o.Y, o.Z, o.W, (a.B.handScale || 1) * 1.4, HP);   // (1.4: a chip is drawn a little bigger in another's hand, so it reads across the table)
      g.position.copy(HP.pos); g.quaternion.copy(HP.quat); g.scale.setScalar(HP.scale * 1.4); g.visible = true; k++;
    }
    for (let i = k; i < pool.length; i++) pool[i].visible = false;
  },
  // the hint by his hand while he holds the bowl (main.js draws it)
  bowlHint(M) {
    const use = useOf('bowl') || { button: 'right', how: 'click' }, put = rowOf('put'), off = rowOf('offer') || put;
    return { kind: 'bowl', at: this.v.hand ? this.v.hand.mouse : null, rows: [{ button: use.button, how: use.how, word: 'pojedi čips' }, { button: put.button, how: 'release', word: 'spusti' }, { button: off.button, how: 'release', word: 'nad čovekom: ponudi', on: M.offer != null }] };
  },
};
