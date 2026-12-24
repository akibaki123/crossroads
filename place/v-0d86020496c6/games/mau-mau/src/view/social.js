// The table's social layer (the fun round, media/review/FUN-PLAN.md): the people answer each other and
// him, not each the victim alone. Driven from reactions.js (event() first thing on every event, update()
// every frame); it starts acts (acts.js, fun-acts.js) and sets looks. Nothing here changes how bots play.
//   1. the finger: a human points -> the target's eyes flick to it (noticed), then after 0.7 s of dwell
//      the full answer by temper (never the same twice running); a neighbour's eyes go from the finger to
//      the target. A bot points at HIM: it looks into the camera, and the neighbours look at him too
//   2. laughs for each other: planWatch() spreads the onsets from a first laugher outward, gives some a
//      glance at a neighbour mid-laugh (pairs lock eyes and go a size up), one in three ends on his camera
//   4. grudges, in looks only: who made him eat / stole his ace / caught him / insulted him, for a minute
//   5. card moments: the race for the pile (lunge, gasp, burned hand, gloat), the held card revealed
//   6. hands with things to do: a swig after a laugh, a seed flicked at the loser, the sympathy pat

import * as THREE from 'three';
import { ACTS, isAct, PROP_ACTS } from './acts.js';
import { MOVES } from './moves.js';
import { hash } from './actor.js';
import { rng } from './gfx.js';
import { TABLE_Y, TABLE_R } from './rig.js';
import { SPOTS } from './table-set.js';

const _v = new THREE.Vector3(), _u = new THREE.Vector3(), _w = new THREE.Vector3(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _s = new THREE.Vector3(1, 1, 1);
let BOTTLE_GEO = null, SEED_GEO = null;
function bottleGeo() { // a rakija shot glass (his 17 Dec call, in place of the yellow beers): base at y 0, 0.07 tall: a thick pale base, amber inside, a pale rim
  if (BOTTLE_GEO) return BOTTLE_GEO;
  const P = [[0, 0], [0.021, 0], [0.023, 0.004], [0.0235, 0.017], [0.0275, 0.07], [0.0262, 0.07], [0.0255, 0.064], [0, 0.064]].map(([x, y]) => new THREE.Vector2(x, y));
  BOTTLE_GEO = new THREE.LatheGeometry(P, 14);
  const c = [], pos = BOTTLE_GEO.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i), r = Math.hypot(pos.getX(i), pos.getZ(i)); let col;
    if (y > 0.0685) col = [0.92, 0.96, 0.97];                                   // the rim
    else if (y < 0.017 && r > 0.02) col = [0.84, 0.92, 0.95];                   // the thick glass base
    else if (y >= 0.0635 && r < 0.0258) col = [0.98, 0.72, 0.22];               // the surface of the rakija, lit
    else col = [0.86 + 0.1 * (y / 0.07), 0.46 + 0.14 * (y / 0.07), 0.08 + 0.06 * (y / 0.07)]; // amber, lighter toward the top
    c.push(...col);
  }
  BOTTLE_GEO.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  BOTTLE_GEO.scale(1.4, 1.4, 1.4); // (a little over life size: from across the table a real shot glass is a speck)
  return BOTTLE_GEO;
}

const GRUDGE_S = 60; // a grudge lasts about a minute
const DWELL = 0.7;
// somebody pointed at or signed to turns his face to whoever does it, up to this far off this screen's camera (radians; 1.6 is a plain profile). At 1.05 the
// neighbour of a viewer at a table of 5 stopped 48 degrees short of the pointer on his other side, and if he already sat half turned to him he turned AWAY (22 Dec)
export const TURN_OPEN = 1.6;
const WT = [0, 0.85, 1.65, 2.65, 4.1]; // a watcher's laugh, by size (acts.js WATCH_T) // seconds a finger rests on someone before the full answer
// the answer to a finger, by temper (first is the favourite); never the same twice running per person
export const ANSWERS = {
  fuse: ['pointBack', 'swat', 'squint'], ruthless: ['squint', 'whoMe', 'pointBack'], cocky: ['pointBack', 'whoMe', 'swat'],
  heavy: ['whoMe', 'squint', 'swat'], neat: ['squint', 'swat', 'whoMe'], twitch: ['whoMe', 'pointBack', 'swat'],
  pedant: ['squint', 'whoMe', 'pointBack'], loud: ['pointBack', 'whoMe', 'swat'], deadpan: ['squint', 'swat', 'whoMe'],
  doze: ['whoMe', 'squint', 'swat'], metal: ['pointBack', 'squint', 'swat'], drama: ['whoMe', 'swat', 'pointBack'],
};
// who laughs first when nobody holds a grudge (the quickest to mock)
const FIRST = { ruthless: 5, cocky: 5, fuse: 4, twitch: 4, loud: 4, metal: 3, drama: 3, pedant: 2, neat: 2, deadpan: 2, heavy: 1, doze: 0 };

export class Social {
  constructor(R) {
    this.R = R; this.v = R.v; this.off = false;
    this.g = new Map(); // holder*64+target -> { w, until, since, why }
    this.pointers = {}; // by -> { target, at, answered, n, human }
    this.answerN = new Map(); this.lastMode = new Map();
    this.reaching = {}; this.lastPlay = null; this.glaredAt = {}; this.watchedAt = {};
    this.log = []; // what happened, for the checks: { T, kind, ... }
    this.prevAct = new Map();
    if (this.v._funSocial) this.v._funSocial.dispose(); this.v._funSocial = this; // (a new table: the old one's props go)
    this.props();
  }
  // every one of them has his own beer standing by his right hand; a seed from the bowl can fly (the 'bottle' is a rakija glass since 17 Dec)
  props() {
    const v = this.v, list = this.actors; if (!v.scene || !list.length) return;
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x2a1400 });
    // (the things round, 20 Dec) every glass is a thing (src/view/things.js draws it, in his hand during a swig too); this keeps only where each stands
    this.bottles = v.things ? null : new THREE.InstancedMesh(bottleGeo(), mat, list.length); if (this.bottles) { this.bottles.frustumCulled = false; this.bottles.name = 'fun-bottles'; }
    this.home = new Map();
    list.forEach((a, i) => {
      // (the shared round) his glass stands where the shared layout puts it (shared-layout.js), the same place on every screen
      const sp = SPOTS.shots && SPOTS.shots[a.seat], h = sp ? new THREE.Vector3(sp[0], TABLE_Y + 0.002, sp[1]) : a.at('seat', -0.43, TABLE_Y + 0.002, a.edge + 0.07, new THREE.Vector3()), r = Math.hypot(h.x, h.z), lim = TABLE_R - 0.05; if (r > lim) { h.x *= lim / r; h.z *= lim / r; }
      this.home.set(a, { i, p: h, sign: 1 });
      if (this.bottles) { _m.makeTranslation(h.x, h.y, h.z); this.bottles.setMatrixAt(i, _m); }
    });
    if (this.bottles) v.scene.add(this.bottles);
    if (!SEED_GEO) { SEED_GEO = new THREE.SphereGeometry(0.009, 6, 4); SEED_GEO.scale(0.6, 0.45, 1.25); }
    this.seed = new THREE.Mesh(SEED_GEO, new THREE.MeshLambertMaterial({ color: 0x2b2b2b })); this.seed.visible = false; v.scene.add(this.seed);
    this.flight = null;
  }
  dispose() { const sc = this.v.scene; if (!sc) return; if (this.bottles) { sc.remove(this.bottles); this.bottles.material.dispose(); } if (this.clutter) { this.clutter.dispose(); this.clutter = null; } if (this.seed) { sc.remove(this.seed); this.seed.material.dispose(); } }
  get T() { return this.v.T; }
  A(seat) { return this.v.actors[seat] || null; }
  get actors() { return this.v.actors.filter(Boolean); }
  idle(a) { return a && (!a.act || a.act.ended || (a.act.pri || 0) < 1.3); } // (a stall or a standing show may be broken into)
  note(kind, o) { if (this.log.length < 4000) this.log.push({ T: this.T, kind, ...o }); }

  // ---------------------------------------------------------------------------------------------- grudges
  addGrudge(h, t, w, why, secs = GRUDGE_S) {
    if (h === t || h < 0 || t < 0 || h === this.v.you) return; // (the viewer has no face to hold one with)
    const k = h * 64 + t, g = this.g.get(k) || { w: 0 };
    g.w = Math.min(3, g.w + w); g.until = Math.max(g.until || 0, this.T + secs); g.since = this.T; g.why = why; this.g.set(k, g);
    this.note('grudge', { h, t, w: g.w, why });
  }
  grudgeOn(h, t) { const g = this.g.get(h * 64 + t); return g && g.until > this.T ? g.w : 0; }
  grudge(h) { // the strongest live grudge of h
    let best = null;
    for (const [k, g] of this.g) { if (Math.floor(k / 64) !== h || g.until <= this.T) continue; if (!best || g.w > best.w) best = { seat: k % 64, w: g.w, since: g.since }; }
    return best;
  }

  // ---------------------------------------------------------------------------------------------- events
  event(ev) {
    if (this.off) return false;
    const R = this.R, v = this.v;
    switch (ev.type) {
      case 'point': this.onPoint(ev); break;
      case 'debt': { const fresh = !R.debt || R.debt.from !== ev.from || R.debt.stack !== ev.stack || R.debt.kind !== ev.kind; if (fresh) for (const t of ev.targets || []) this.addGrudge(t, ev.from, 0.6 + 0.15 * (ev.stack || 1), 'ate'); break; }
      case 'acesteal': this.addGrudge(ev.from, ev.by, 2, 'ace'); break;
      case 'accuse': if (ev.right) this.addGrudge(ev.target, ev.by, 1, 'caught'); else R.later(0.05, () => this.thumbs(ev.by)); break;
      case 'block': this.addGrudge(ev.seat, ev.by, 0.6, 'blocked'); break;
      case 'taunt': if (ev.target >= 0 && !(ev.kind === 'gesture' && (ev.g === 'ok' || ev.g === 'wag'))) this.addGrudge(ev.target, ev.by, ev.kind === 'insult' || ev.kind === 'gesture' ? 1 : 0.5, ev.kind === 'gesture' ? ev.g : ev.kind); break; // (a sign: the middle finger and the slit count as an insult, OK and the wag as nothing)
      case 'reach': this.onReach(ev); this.glarePlay(ev.seat); break;
      case 'play': this.lastPlay = { seat: ev.seat, T: this.T }; delete this.reaching[ev.seat]; if (!ev.forced) this.glarePlay(ev.seat); break;
      case 'bounce': if (ev.why === 'beaten') { this.onBeaten(ev); return true; } R.later(0.05, () => this.thumbs(ev.seat)); break; // (no mocking for the beaten one: the race's own show)
      case 'revealed': this.onRevealed(ev); break;
      case 'newround': this.pointers = {}; this.reaching = {}; break;
      default: break;
    }
    return false;
  }

  // 1. THE FINGER
  onPoint(ev) {
    const R = this.R, v = this.v, by = ev.by, t = ev.target ?? -1, pa = this.A(by), human = by === v.you || !!(pa && pa.human);
    this.pointers[by] = { target: t, at: this.T, answered: 0, human };
    if (t < 0) return;
    const r = rng(hash('point', by, t, Math.round(this.T * 10)));
    if (t === v.you) { // a bot (or a friend) points at HIM: into the camera, and the neighbours look at him too
      const others = this.actors.filter((a) => a.seat !== by && this.idle(a)).sort((x, y) => this.ring(x.seat, by) - this.ring(y.seat, by));
      others.slice(0, 3).forEach((a, i) => R.play(a, 'follow', { from: by, target: -2, f0: 0.25, dur: 1.6 + r() * 0.5, delay: 0.12 + 0.18 * i + r() * 0.1, smirk: true, seed: Math.floor(r() * 1e6) }, 1.3));
      this.note('pointAtYou', { by });
      return;
    }
    const tg = this.A(t); if (!tg) return;
    // stage 1: a flick of the eyes to the finger (and a small start)
    // (the hands round, 18 Dec, his "the heads turning toward that person he is doing to should be more obvious": the head stays turned
    // to the pointer for most of two seconds, not a flick; the eyes go to his face, not to where his hand was when the event came)
    const pt = pa && !pa.human ? pa.arms[1].out.G.clone() : null;
    const noticed = { target: by, pt, dur: 1.9, open: TURN_OPEN, openMin: TURN_OPEN, seed: Math.floor(r() * 1e6) };
    this.pointers[by].noticed = !!R.play(tg, 'noticed', noticed, 2.2);
    if (!this.pointers[by].noticed) this.pointers[by].late = noticed; // busy (a drag on the joint, a swig): he looks as soon as he is done, if the finger is still on him (update)
    this.note('noticed', { by, target: t });
    if (human) this.addGrudge(t, by, 0.35, 'pointed', 20); // (a finger is a small thing: 20 s of looks back)
    // a neighbour's eyes go from the finger to the target
    const near = this.actors.filter((a) => a.seat !== by && a.seat !== t && this.idle(a)).sort((x, y) => this.ring(x.seat, t) - this.ring(y.seat, t));
    const nOthers = (() => { const x = r(); return x < 0.4 ? 0 : x < 0.8 ? 1 : 2; })(); // now and then one or two others, not every time (his 18 Dec 01:06, via the coordinator)
    near.slice(0, nOthers).forEach((a, i) => {
      if (R.play(a, 'follow', { from: by === v.you ? -2 : by, target: t, dur: 1.6 + r() * 0.5, delay: 0.08 + 0.15 * i + r() * 0.08, seed: Math.floor(r() * 1e6), openMin: 0.9 }, 1.3)) this.note('follow', { seat: a.seat, target: t });
    });
  }
  ring(a, b) { const n = this.v.n || 6, d = ((a - b) % n + n) % n; return Math.min(d, n - d); }
  answer(by, p) {
    const tg = this.A(p.target); if (!tg) return;
    const list = ANSWERS[tg.spec.temper] || ['whoMe', 'squint', 'swat'], last = this.lastMode.get(p.target);
    let k = this.answerN.get(p.target) || 0, mode = list[k % list.length];
    if (mode === last) mode = list[++k % list.length];
    this.answerN.set(p.target, k + 1); this.lastMode.set(p.target, mode);
    const pa = this.A(by);
    this.R.play(tg, 'pointAnswer', { mode, target: by, seed: hash('ans', p.target, k) % 1e6, pt: pa && !pa.human ? pa.arms[1].out.G.clone() : null, openMin: TURN_OPEN }, 2.3); // (below a taunt's answer: a key pressed at him wins)
    this.note('answer', { by, target: p.target, mode, id: tg.id });
  }

  // 2. LAUGHS FOR EACH OTHER. The watchers of a disaster at v: who goes first, when each starts, how big,
  // where their face goes mid-laugh. Returns Map actor -> options for the 'watch' act.
  planWatch(list, v, s, r) {
    const out = new Map(); if (!list.length) return out;
    const n = this.v.n || 6, you = this.v.you;
    const sc = (a) => (this.grudgeOn(a.seat, v) > 0 ? 100 + this.grudgeOn(a.seat, v) : 0) + (FIRST[a.spec.temper] ?? 2) + r() * 2.5 - (a.spec.late || 0) * 3;
    const first = list.slice().sort((x, y) => sc(y) - sc(x))[0];
    // outward from the first, round the table both ways: the hop count decides when the laugh reaches him
    const hops = (a) => this.ring(a.seat, first.seat);
    const byHop = list.slice().sort((x, y) => hops(x) - hops(y) || x.seat - y.seat);
    const gap = s >= 2 ? [0.3, 0.32] : [0.16, 0.14]; // seconds per hop: 0.3-0.62 (a snort travels faster)
    let lastHop = 0, acc = 0.02;
    for (const a of byHop) {
      const h = hops(a); if (h > lastHop) { acc += gap[0] + r() * gap[1]; lastHop = h; } // one gap per ring of laughers (empty seats do not count)
      const gr = this.grudgeOn(a.seat, v);
      out.set(a, { delay: a === first ? 0.02 : acc + r() * 0.08, size: Math.min(4, s + (gr > 0 ? 1 : 0)), glances: [], grudge: gr > 0 });
    }
    // where the face goes mid-laugh (act time): a neighbour, and pairs that lock eyes
    const G0 = [0, 0.45, 0.75, 1.2, 1.7][Math.min(4, s)], GL = s >= 2 ? 0.6 : 0.4;
    const ring = list.slice().sort((x, y) => ((x.seat - v + n) % n) - ((y.seat - v + n) % n));
    const busy = new Map(); // absolute lock windows taken
    const pairs = []; for (let i = 0; i + 1 < ring.length; i += 2) pairs.push([ring[i], ring[i + 1]]);
    if (ring.length % 2 === 1 && ring.length >= 3) pairs.push([ring[ring.length - 1], ring[ring.length - 2]]);
    if (s >= 2) for (const [x, y] of pairs) {
      const ox = out.get(x), oy = out.get(y);
      let L = Math.max(ox.delay, oy.delay) + G0 + r() * 0.2;
      for (const z of [x, y]) if (busy.has(z)) L = Math.max(L, busy.get(z) + 0.75);
      ox.glances.push({ a: L - ox.delay, b: L - ox.delay + GL, seat: y.seat, lock: true });
      oy.glances.push({ a: L - oy.delay, b: L - oy.delay + GL, seat: x.seat, lock: true });
      busy.set(x, L + GL); busy.set(y, L + GL);
    }
    else for (const a of list) if (r() < 0.5 && list.length > 1) { const o = out.get(a), nb = ring[(ring.indexOf(a) + 1) % ring.length]; o.glances.push({ a: G0, b: G0 + GL, seat: nb.seat, lock: false }); }
    // about one beat in three ends on his camera (every grudge holder does; all of them when it is HIM)
    const T = [0, 0.85, 1.65, 2.65, 4.1];
    const camN = Math.max(1, Math.round(list.length / 3)), off = Math.floor(r() * list.length), camSet = new Set(); for (let i = 0; i < camN; i++) camSet.add(list[(off + i * 3) % list.length]);
    list.forEach((a, i) => {
      const o = out.get(a);
      if (v === you || o.grudge || camSet.has(a)) { const end = T[o.size] + (o.size >= 4 ? 1.4 : 0); o.glances.push({ a: Math.max(0.3, end - 0.65), b: end - 0.05, seat: -2, lock: false }); o.cam = true; }
    });
    this.note('laughPlan', { v, s, first: first.seat, plan: list.map((a) => ({ seat: a.seat, ...out.get(a) })) });
    if (s >= 3) this.R.later(WT[Math.min(4, s)] + 0.2, () => this.afterBig(v, list, r));
    return out;
  }

  // 4. a grudge holder plays his card with a glare at him
  glarePlay(seat) {
    const a = this.A(seat); if (!a) return;
    const g = this.grudge(seat); if (!g || this.T - (this.glaredAt[seat] || -9) < 2) return;
    if (a.act && !a.act.ended && (a.act.pri || 0) > 1) return;
    this.glaredAt[seat] = this.T;
    this.R.play(a, 'glare', { target: g.seat, dur: 1.3, seed: hash('glare', seat, Math.round(this.T)) % 1e6 }, 1.1);
    this.note('glarePlay', { seat, target: g.seat });
  }

  // 5. THE RACE FOR THE PILE
  onReach(ev) {
    const R = this.R, dl = Math.max(0.2, (ev.lands ?? ev.t + 0.5) - (ev.t ?? 0)), lands = this.T + dl;
    let rival = -1;
    for (const k in this.reaching) { const o = this.reaching[k]; if (+k !== ev.seat && o.lands > this.T && Math.abs(o.lands - lands) < 0.6) rival = +k; }
    this.reaching[ev.seat] = { lands, t: this.T };
    if (rival < 0) return;
    const both = [ev.seat, rival], first = Math.min(lands, this.reaching[rival].lands);
    for (const s of both) { const a = this.A(s); if (a) R.play(a, 'lunge', { dur: Math.max(0.5, this.reaching[s].lands - this.T + 0.25), seed: 1 }, 2.2); }
    R.later(Math.max(0, first - this.T - 0.3), () => {
      for (const a of this.actors) if (!both.includes(a.seat)) R.play(a, 'gasp', { seed: hash('gasp', a.seat, Math.round(this.T * 10)) % 1e6, delay: Math.random() * 0.06 }, 2.3);
      this.note('gasp', { racers: both });
    });
    this.note('race', { racers: both, lands: first });
  }
  onBeaten(ev) {
    const R = this.R, v = this.v, loser = ev.seat, lp = this.lastPlay, winner = lp && this.T - lp.T < 1.5 && lp.seat !== loser ? lp.seat : -1;
    delete this.reaching[loser];
    const a = this.A(loser), w = this.A(winner);
    if (a) R.play(a, 'burned', { target: winner, seed: hash('burn', loser, Math.round(this.T)) % 1e6 }, 3.2);
    if (w) R.play(w, 'gloat', { target: loser, delay: 0.3, seed: hash('gloat', winner, Math.round(this.T)) % 1e6 }, 2.8);
    for (const o of this.actors) if (o.seat !== loser && o.seat !== winner && this.idle(o)) { o.look('seat', loser, 0.9, 0.6); R.later(0.9 + Math.random() * 0.3, () => { if (this.idle(o) && winner >= 0) o.look(winner === v.you ? 'you' : 'seat', winner, 1.0, 0.6); }); }
    if (winner >= 0) this.addGrudge(loser, winner, 0.8, 'beaten');
    this.note('beaten', { loser, winner });
  }
  // a held card turns to the table: the nearest player narrows his eyes at it: I'm watching you
  onRevealed(ev) {
    const h = ev.seat, near = this.actors.filter((a) => a.seat !== h).sort((x, y) => this.ring(x.seat, h) - this.ring(y.seat, h))[0];
    if (!near || this.T - (this.watchedAt[near.seat] || -9) < 3) return;
    this.watchedAt[near.seat] = this.T;
    this.R.play(near, 'watching', { target: h, delay: 0.25, seed: hash('watch', near.seat, h) % 1e6 }, 2.4);
    this.note('watching', { seat: near.seat, target: h, why: 'revealed' });
  }

  // 6. HANDS WITH THINGS TO DO
  // thumbs down from a smug one at whoever messed up (a wrong card, a wrong accusation)
  thumbs(seat) {
    const c = this.actors.filter((a) => a.seat !== seat && ['ruthless', 'neat', 'pedant', 'cocky'].includes(a.spec.temper) && !a.task);
    if (!c.length) return; const a = c[hash('thumbs', seat, Math.round(this.T * 10)) % c.length];
    this.R.play(a, 'thumbs', { target: seat, delay: 0.2, seed: 1 }, 1.6); this.note('thumbs', { seat: a.seat, target: seat });
  }
  // after a big one: the side neighbour's mock sympathy, and a seed flicked at him by whoever has the bowl
  afterBig(v, list, r) {
    const R = this.R, vic = this.A(v);
    // a seed flicked at him by whoever sits by the bowl (a grudge holder always, the others more often than not)
    let thrower = null; const B = null;   // (the chips round: a chip thrown comes out of the table's bowl, so only the table's 'seed' prop throws one: no screen-only throw here)
    if (B && MOVES.seedFlick && MOVES.seedPinch) {
      const bowl = new THREE.Vector3(B[0], TABLE_Y + 0.04, B[1]);
      const can = list.filter((a) => this.idle(a) && !a.task && a.k.sh[1].distanceTo(bowl) < a.B.reach * 0.92 + a.B.grip && (this.grudgeOn(a.seat, v) > 0 || r() < 0.7));
      if (can.length) { thrower = can[0]; thrower.act = PROP_ACTS.seed.make(thrower, { target: v, bowl, seed: 5 }); thrower.act.pri = 1.3; this.note('seed', { seat: thrower.seat, target: v }); }
    }
    // the side neighbour's mock sympathy: a real pat on the shoulder where it reaches, else "there, there" in the air
    // (the right hand pats: the one who has him on his right, where the shoulder is within 0.75 of the arm)
    const onRight = (a) => { const e = a.seatInv.elements, p = vic.k.hc; return p.x * e[0] + p.z * e[8] + e[12] < 0; };
    const nb = vic ? list.filter((a) => a !== thrower && this.ring(a.seat, v) === 1 && this.idle(a) && !a.task).sort((x, y) => onRight(y) - onRight(x)) : [];
    if (vic && nb.length && r() < 0.6) {
      const a = nb[0], sh = vic.k.sh[0].distanceTo(a.k.sh[1]) < vic.k.sh[1].distanceTo(a.k.sh[1]) ? vic.k.sh[0] : vic.k.sh[1];
      const reach = onRight(a) && a.k.sh[1].distanceTo(sh) < a.B.reach * 0.75 && MOVES.shoulderPat;
      if (reach) { a.act = PROP_ACTS.pat.make(a, { target: v, spot: sh, seed: 3 }); a.act.pri = 1.4; } else R.play(a, 'patAir', { target: v, seed: 3 }, 1.4);
      this.note('pat', { seat: a.seat, target: v, real: !!reach });
    }
  }
  shake(seat) { const a = this.v.actors[seat], h = a && this.home && this.home.get(a); if (h && h.shakeT === undefined) h.shakeT = this.v.T; }
  // the beer and the seed, every frame
  propFrame(dt, W) {
    if (this.clutter && this.clutter.update) this.clutter.update(this.v.T);
    if (this.bottles) {
      let dirty = false;
      for (const [a, h] of this.home) {
        const act = a.act && !a.act.ended && a.act.tag === 'swig' ? a.act : null, A = a.arms[1], t = A.t;
        if (act && A.mode === 'swig' && t >= 0.5 && t <= 1.75) {
          const o = A.out; if (!h.held) { h.held = true; h.sign = (o.X.y >= 0 ? 1 : -1) * (a.arms[1].side || -1) * -1; }
          _u.copy(o.X).multiplyScalar(h.sign).normalize(); // the bottle's up: along the knuckle line, the neck on the thumb side
          _w.copy(o.G).addScaledVector(_u, -0.05);
          _q.setFromUnitVectors(_v.set(0, 1, 0), _u); _m.compose(_w, _q, _s); this.bottles.setMatrixAt(h.i, _m); dirty = true; h.out = true;
        } else if (h.out) { h.out = false; h.held = false; _m.makeTranslation(h.p.x, h.p.y, h.p.z); this.bottles.setMatrixAt(h.i, _m); dirty = true; }
        else if (h.shakeT !== undefined) { // a friend clicked his glass: it only shakes (the shared round: a glass is drunk by its owner alone)
          const u = this.v.T - h.shakeT;
          if (u < 0.55) { _q.setFromAxisAngle(_v.set(Math.cos(h.shakeT * 7), 0, Math.sin(h.shakeT * 7)), 0.2 * Math.sin(u * 46) * (1 - u / 0.55)); _m.compose(_w.copy(h.p), _q, _s); }
          else { h.shakeT = undefined; _m.makeTranslation(h.p.x, h.p.y, h.p.z); }
          this.bottles.setMatrixAt(h.i, _m); dirty = true;
        }
      }
      if (dirty) this.bottles.instanceMatrix.needsUpdate = true;
    }
    // a seed in flight
    for (const a of this.actors) { const act = a.act; if (act && act.tag === 'seed' && !act.ended && act.t >= 1.05 && !act.launched) { act.launched = true; this.launch(a, act.target, W); } }
    const F = this.flight;
    if (F && this.seed) {
      F.t += dt; const u = Math.min(1, F.t / F.dur);
      this.seed.position.lerpVectors(F.p0, F.p1, u); this.seed.position.y += Math.sin(Math.PI * u) * 0.12; this.seed.rotation.x += dt * 30; this.seed.visible = true;
      if (u >= 1) {
        this.flight = null; this.seed.visible = false;
        const vic = this.A(F.to); if (vic) this.R.play(vic, 'flinch', { target: F.by, seed: 7 }, 2.0); else if (F.to === this.v.you && this.v.kick) this.v.kick(0.5);
        this.note('seedHit', { by: F.by, to: F.to });
      }
    }
  }
  launch(a, to, W) {
    const p1 = new THREE.Vector3(), v = this.v;
    if (to === v.you && W) { p1.copy(W.cam); _v.set(W.pile.x - W.cam.x, W.pile.y - W.cam.y, W.pile.z - W.cam.z).normalize(); p1.addScaledVector(_v, 0.12); } // at HIM: it hits the lens
    else { const o = this.A(to); if (!o) return; p1.copy(o.k.hc); }
    this.flight = { p0: a.arms[1].out.G.clone(), p1, t: 0, dur: 0.42, by: a.seat, to };
  }
  // a swig after a good laugh, now and then
  swigAfter(a) {
    if (!MOVES.swig || !this.home || !this.home.get(a) || a.task || a.remoteOn) return;
    a.act = PROP_ACTS.swig.make(a, { bottle: this.home.get(a).p.clone().setY(TABLE_Y + 0.035), delay: 0.25 + 1.3 * a.rnd(), seed: 9 }); a.act.pri = 0.6; // (a beat after the laugh, each on his own clock: never a toast in step)
    this.note('swig', { seat: a.seat });
  }

  // ---------------------------------------------------------------------------------------------- frame
  update(dt, W) {
    // the fan hand lowered by a point lets go when the point is cut short by another act (play() does not release)
    for (const a of this.actors) if (a.fanLower && !(a.act && !a.act.ended && (a.act.tag === 'pointAnswer' || a.act.constructor.name === 'Point'))) a.fanLower = Math.max(0, a.fanLower - dt * 2.5);
    if (this.off) return;
    const R = this.R, v = this.v, T = this.T;
    // a laugh just ended: now and then a swig
    for (const a of this.actors) { const cur = a.act, old = this.prevAct.get(a); if (old !== cur) { this.prevAct.set(a, cur); if (old && !cur && old.constructor.name === 'Watch' && old.size >= 2 && a.rnd() < 0.35) this.swigAfter(a); } }
    this.propFrame(dt, W);
    // a finger on someone who was busy: he looks once he is free, while it is still on him (the hands round, 18 Dec)
    for (const k in this.pointers) {
      const p = this.pointers[k]; if (!p.late || p.target < 0 || p.target === v.you || T - p.at > 6) continue;
      const tg = this.A(p.target), cur = tg && tg.act;
      if (tg && (!cur || cur.ended || (cur.pri || 0) <= 2.2 || cur.t >= cur.dur - 0.4) && R.play(tg, 'noticed', p.late, 2.2)) { p.noticed = true; p.late = null; }
    }
    // the finger dwells: the full answer (and, held on, one more later, a different one)
    for (const k in this.pointers) {
      const p = this.pointers[k]; if (p.target < 0 || !p.human || p.target === v.you) continue;
      const due = p.answered === 0 ? DWELL : p.answered === 1 ? DWELL + 4.2 : Infinity;
      if (T - p.at >= due) { p.answered++; const tg = this.A(p.target); if (p.answered === 1 || (tg && (!tg.act || tg.act.ended))) this.answer(+k, p); } // (held on: once more, only if he is not busy answering something else)
    }
    // looks between events: grudges and the last one's glare at the first; now and then "I'm watching you"
    const s = v.snap, n = s && s.seats ? s.seats.length : 0, first = n ? s.seats.find((x) => x.place === 1) : null;
    for (const a of this.actors) {
      // inside a light act (waiting on a staller, a standing show): a side-glance at his man now and then
      if (a.act && !a.act.ended && (a.act.pri || 0) < 1.3 && !a.task) {
        const g = this.grudge(a.seat), act = a.act;
        if (act._gUntil && T > act._gUntil) { act.faceTo = null; act._gUntil = 0; act._gNext = T + 1.4 + 2 * a.rnd(); }
        else if (g && !act._gUntil && T > (act._gNext || 0) && act.t > 0.3) { act.faceTo = g.seat === v.you ? -2 : g.seat; act._gUntil = T + 0.7 + 0.5 * a.rnd(); this.note('sideGlance', { seat: a.seat, target: g.seat }); }
        continue;
      }
      if ((a.act && !a.act.ended) || a.task || a.remoteOn) continue;
      if (a.T < a.gaze.until - 1e-6) continue; // he is looking at something already
      const g = this.grudge(a.seat), r = a.rnd();
      let to = -1, glare = false;
      if (g && r < 0.15 + 0.25 * Math.min(1.6, g.w)) { to = g.seat; glare = true; } // (a finger 24 % of his idle looks, a penalty 34 %, an insult 40 %, a stolen ace 55 %)
      else if (a.stand < 0 && first && first.seat !== a.seat && r > 0.82) { to = first.seat; glare = true; }
      if (to < 0) continue;
      const dur = 0.9 + 1.3 * a.rnd();
      a.look(to === v.you ? 'you' : 'seat', to, dur, 0.72);
      if (glare) Object.assign(a.mood, { mouth: a.spec.temper === 'deadpan' ? 'chew' : 'pressed', until: a.T + dur, brow: 0.7, lift: -0.15, lid: 0.3, low: 0.3, open: 0.3, mside: 1, asym: 0.2 });
      this.note('idleLook', { seat: a.seat, target: to, grudge: !!g && g.seat === to });
      if (g && g.seat === to && T - g.since < 40 && T - (this.watchedAt[a.seat] || -99) > 15 && a.rnd() < 0.12) {
        this.watchedAt[a.seat] = T; R.play(a, 'watching', { target: to, seed: hash('w', a.seat, Math.round(T)) % 1e6 }, 0.8); this.note('watching', { seat: a.seat, target: to, why: 'grudge' });
      }
    }
  }
}
export { ACTS, isAct, PROP_ACTS, MOVES, TABLE_Y, THREE };
