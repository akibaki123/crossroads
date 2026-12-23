// The acts: what a body does in a reaction (DIRECTION.md section 4). Pure math: test/rig-check.mjs and
// test/acts-check.mjs run every act at every size on every character and measure it.
//
// An act writes body adds (lean, bounce, rise, tilt, side, twist, shrugs, head), asks the arms for moves
// (moves.js), sets the face (mouth, brows, lids, squeeze, pop) and the fx (tears, sweat, steam). An arm
// the act does not ask for in a frame goes home by itself, so acts hand arms over cleanly.
//
// Sizes: 1 small, 2 medium, 3 big, 4 huge. Each size is a different SILHOUETTE (not the same pose
// with more tears), and each of the twelve does every size their own way (STY below):
//   small   a smirk and a snort; the body stays in the chair, the eyes slide to the victim
//   medium  an open laugh, the chest shaking, a finger at the victim, the body turned to them
//   big     thrown back in the chair, head back, the free hand hitting the table on the beat, then pointing
//   huge    they lose it, each in their own way (half standing, the chair rocked back, doubled over ...)
// Rules every act keeps: eyes first, then the head, then the body; a pull the other way before a big
// move; a laugh is a rhythm, never a held pose; the face plays to the viewer's seat (aim()).

import { rng } from './gfx.js';
import { PACE, paceFor } from '../pace.js';
import { MOVES } from './moves.js';
import { MOVES as ACT_MOVES } from './acts-moves.js';
import { gimmickActs } from './gimmick-acts.js';
import { funActs } from './fun-acts.js';
// the acts' own arm moves (acts-moves.js), added to the rig's table unless it already has the name
for (const k of Object.keys(ACT_MOVES)) if (!MOVES[k]) MOVES[k] = ACT_MOVES[k];

const PI = Math.PI, TAU = PI * 2;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
// a window: in over `i` from a, out over `o` ending at b
const win = (t, a, b, i = 0.25, o = 0.3) => ease((t - a) / i) * (1 - ease((t - (b - o)) / o));
const env = (t, a, d, b = 0.4) => win(t, 0, d, a, b);
const lerp = (a, b, t) => a + (b - a) * t;
const HOME = {}, HOLD = {};

// A body's springs are soft (actor.js): a shake at laughing speed would be swallowed. How much of a
// sine at f Hz a channel lets through is known, so a rhythm is written that much bigger (capped).
function boost(a, key, f, max = 5) {
  const c = a._boost || (a._boost = {}), id = key + '@' + f;
  if (c[id]) return c[id];
  const head = key[0] === 'h', k = head ? a.kHead : key === 'bounce' ? a.kBody * 3 : a.kBody, d = head ? a.cHead : key === 'bounce' ? a.cBody * 1.4 : a.cBody;
  const wn = Math.sqrt(k), z = d / (2 * wn), r = (TAU * f) / wn;
  return (c[id] = Math.min(max, Math.sqrt((1 - r * r) ** 2 + (2 * z * r) ** 2)));
}
// a short burst (n bounces of sin^2 at f Hz) gets through a spring differently from a steady shake:
// the channel's own spring is run once on that burst and the gain is what makes its peak come out at 1
function burst(a, key, f, n = 2) {
  const c = a._burst || (a._burst = {}), id = key + '@' + f + 'x' + n;
  if (c[id]) return c[id];
  const head = key[0] === 'h', k = head ? a.kHead : key === 'bounce' ? a.kBody * 3 : a.kBody, d = head ? a.cHead : key === 'bounce' ? a.cBody * 1.4 : a.cBody;
  let x = 0, v = 0, peak = 1e-3; const h = 1 / 480;
  for (let t = 0; t < n / f + 0.5; t += h) { const u = t * f, tg = u < n ? Math.sin(Math.PI * (u % 1)) ** 2 : 0; v += (k * (tg - x) - d * v) * h; x += v * h; if (x > peak) peak = x; }
  return (c[id] = Math.min(3.5, 1 / peak));
}
const wn = (a, key) => Math.sqrt(key[0] === 'h' ? a.kHead : key === 'bounce' ? a.kBody * 3 : a.kBody);

// ------------------------------------------------------------------------------------------------
// How each of the twelve laughs and what their free hand reaches for. lw: the laugh's wave, lf: its
// rhythm (Hz), chin: where the head sits while laughing (- up, + tucked), m2: the medium's finger,
// m3: what hits the table (or not) at big, huge: their own way of losing it, did: their flourish.
export const STY = {
  zoki: { lw: 'bark', lf: 2.7, chin: 0.04, m2: 'jab', m3: 'slap', huge: 'stand', did: 'fist', eat: 'rage' },
  mica: { lw: 'cackle', lf: 5.2, chin: -0.3, m2: 'cover', m3: 'cover', huge: 'cackle', did: 'tiny', eat: 'cold' },
  gaga: { lw: 'whoop', lf: 3.1, chin: -0.2, m2: 'gun', m3: 'slap', huge: 'rock', did: 'guns', eat: 'table' },
  baja: { lw: 'wheeze', lf: 1.25, chin: 0.1, m2: 'slow', m3: 'grip', huge: 'heave', did: 'nod', eat: 'stare' },
  cica: { lw: 'titter', lf: 6.0, chin: 0.02, m2: 'neat', m3: 'cover', huge: 'crack', did: 'clap', eat: 'stare' },
  laki: { lw: 'giggle', lf: 5.4, chin: 0.05, m2: 'jab', m3: 'patter', huge: 'flail', did: 'drum', eat: 'table' },
  profa: { lw: 'huff', lf: 2.1, chin: -0.05, m2: 'count', m3: 'slap', huge: 'count', did: 'tap', eat: 'stare' },
  kum: { lw: 'belly', lf: 2.8, chin: -0.24, m2: 'slapPoint', m3: 'pound', huge: 'bang', did: 'throw', eat: 'sky' },
  seka: { lw: 'deadpan', lf: 1.6, chin: 0, m2: 'lazy', m3: 'phone', huge: 'film', did: 'dismiss', eat: 'stare' },
  deda: { lw: 'wheeze', lf: 1.7, chin: 0.08, m2: 'slow', m3: 'slap', huge: 'late', did: 'shrug', eat: 'shrug' },
  zile: { lw: 'bark', lf: 3.3, chin: -0.08, m2: 'jab', m3: 'pound', huge: 'metal', did: 'horns', eat: 'table' },
  sef: { lw: 'belly', lf: 3.4, chin: -0.16, m2: 'flourish', m3: 'headhand', huge: 'drama', did: 'kiss', eat: 'sky' },
};
const BYLAUGH = { bark: 'zoki', cackle: 'mica', whoop: 'gaga', wheeze: 'baja', titter: 'cica', giggle: 'laki', huff: 'profa', belly: 'kum', deadpan: 'seka' };
export const styleOf = (a) => STY[a.spec.id] || STY[BYLAUGH[a.spec.laugh]] || STY.zoki;
export function sizeOf(n) { return n <= 3 ? 1 : n <= 7 ? 2 : n <= 13 ? 3 : 4; }

// The side neighbours sit at the edge of the picture: thrown back in the chair, their head would leave
// it. How much room a body has behind it (k: 1 all of it, 0 none) and which way is into the picture
// (inw: +1 his left). The horizontal field of view is 49 degrees each side of the line from the seat to
// the pile (rig.js CAM, 16:9); the head must stay inside 46.
function roomOf(a, W) {
  const e = a.seatM.elements, bx = -e[8], bz = -e[10], lx = e[0], lz = e[2];
  const cx = W.cam.x, cz = W.cam.z, ax = W.pile.x - cx, az = W.pile.z - cz, al = Math.hypot(ax, az) || 1;
  const th = (x, z) => { const dx = x - cx, dz = z - cz; return Math.acos(clamp((dx * ax + dz * az) / ((Math.hypot(dx, dz) || 1) * al), -1, 1)); };
  const h = a.k.hc, d = Math.hypot(h.x - cx, h.z - cz) || 1, lim = 0.8 - Math.asin(Math.min(0.9, (a.B.headR * 1.25) / d));
  const t0 = th(h.x, h.z), t1 = th(h.x + bx * 0.3, h.z + bz * 0.3);
  return { k: t1 <= lim ? 1 : clamp((lim - t0) / Math.max(1e-3, t1 - t0), 0, 1), inw: th(h.x + lx * 0.1, h.z + lz * 0.1) < t0 ? 1 : -1 };
}

// ------------------------------------------------------------------------------------------------
// acts that leave him sitting as he sits (up to this size): a look, a smirk; the hand under his chin stays there (sit.js)
const SOFT = { Watch: 1, Eat: 1, Stall: 1, Stack: 1, Follow: 1, Noticed: 1, Glare: 1, NodAlong: 1, HitYou: 1, Gasp: 1 };
class Act {
  constructor(a, o, dur) {
    this.a = a; this.o = o; this.size = o.size || 1; this.dur = dur; this.main = dur; this.t = -(o.delay || 0);
    this.rnd = rng((o.seed || 1) * 7 + a.seat * 131 + 17); this.P = {}; this.ended = false; this.did = {};
    this.soft = SOFT[this.constructor.name] >= (o.size || 1); this.target = o.target ?? -1; this.openMin = o.openMin || 0; this.name = o.name || ''; this.sty = styleOf(a); this.gesture = !!o.gesture; // (gesture: a friend's own key: it may take his streamed right hand for its length)
    this.ph0 = this.rnd(); // nobody laughs in step
    this.peak = null; // [t0, t1]: when the face plays to the seat (the check measures it there)
  }
  P_(k) { return this.P[k] || (this.P[k] = {}); }
  // ask an arm for a move this frame (an arm not asked goes home)
  arm(side, mode, key = mode, params = null, antic = 0.35) {
    const a = this.a;
    if (side < 0 && (a.task || (a.remoteOn && !this.gesture))) return false; // a hand busy with a card keeps it; a human's own hand (streamed in, view.setHand) is never the act's, except for his own key's gesture
    if (side > 0 && a.count > 24 && mode !== 'hold') return false; // buried in cards: that hand stays on them
    if (side < 0 && a.gripHold && !GRIP_MOVES.has(mode)) return false;   // (the play round: a hand with a bottle or the bowl in it scratches no chin and slams no table)
    const P = this.P_(key + side); if (params) Object.assign(P, params); this.soft = false;
    if (side > 0 && a.count === 0 && P.shape === 'hold') P.shape = 'fist'; // (no cards in that hand)
    a.setMove(side, mode, P, side < 0 && a.remoteOn ? 0 : antic);
    if (side < 0 && a.remoteOn) { // the streamed hand sets its own move every frame before this: the gesture keeps its own clock
      const g = this._gt || (this._gt = { k: '', t0: 0 }); if (g.k !== key) { g.k = key; g.t0 = this.t; } a.arms[1].t = this.t - g.t0;
    }
    if (side < 0) this.cr = true; else this.cl = true;
    return true;
  }
  free() { return !this.a.task && !this.a.remoteOn; }
  once(k) { if (this.did[k]) return false; this.did[k] = true; return true; }
  // a jolt through a body spring: it overshoots and settles by itself (peak about `amp`)
  kick(key, amp) { const s = this.a.sp[key]; if (s) s.v += 2 * amp * wn(this.a, key); }
  osc(add, key, amp, f, ph = 0) { add[key] += amp * boost(this.a, key, f) * Math.sin(TAU * (this.t * f + this.ph0 + ph)); }
  face(mouth, o = {}) { const m = this.a.mood; m.mouth = mouth; m.until = this.a.T + 0.25; m.brow = o.brow ?? 0; m.lift = o.lift ?? 0; m.lid = o.lid ?? 0; m.low = o.low ?? 0; m.open = o.open ?? 0.5; m.mside = o.side ?? 1; m.asym = o.asym ?? 0; }
  at(seat) { const W = this.a.W; if (!W) return null; if (seat < 0) return W.pile; if (seat === W.you) return W.cam; const o = W.actors[seat]; return o ? o.k.hc : W.pile; }
  yaw(p) { const e = this.a.seatInv.elements; return Math.atan2(p.x * e[0] + p.z * e[8] + e[12], p.x * e[2] + p.z * e[10] + e[14]); }
  // which way the target is, as he sees it: +1 his left, -1 his right
  sideOf(seat) { const p = this.at(seat); return p && this.yaw(p) < 0 ? -1 : 1; }
  // the eyes go to someone now (the head is the act's: aim() turns it)
  eyes(seat, dur = 0.35) { if (this.faceTo != null) seat = this.faceTo; const a = this.a, W = a.W; if (seat >= 0 && W && seat !== W.you) a.look('seat', seat, dur, 0); else if (seat >= 0 || seat === -2) a.look('you', W ? W.you : -1, dur, 0); else a.look('pile', -1, dur, 0); }
  eyesAt(pt, dur = 0.35) { this.a.look('point', -1, dur, 0, pt); }
  // PLAY TO THE SEAT. The chest turns toward the target (never past its limits); the face goes toward
  // them too but never further than `open` (radians) from the viewer's seat, so both eyes stay on
  // camera; the eyes do the rest (they slide to the target). pitch: the face's tilt off the line to the
  // seat (- chin up, + down). k: the head's envelope, kb: the body's (the body follows later).
  aim(add, v, o = {}) {
    const a = this.a, W = a.W; if (!W) return;
    if (this.faceTo != null) v = this.faceTo; // a glance (social.js): the face goes to a neighbour or his camera for a moment
    const k = o.k ?? 1, kb = o.kb ?? k, open = Math.max((o.open ?? 0.5) * (1 - 1.2 * Math.min(0.6, Math.abs(o.pitch || 0))), this.openMin); // (doubled over or thrown back the face is far off the camera already: it turns less to the side) (openMin: a turn to someone that must read from every seat, the hands round: the face may go further off the camera)
    const yc = this.yaw(W.cam), p = v >= 0 && v !== W.you ? this.at(v) : null, yv = p ? this.yaw(p) : yc;
    const yf = clamp(yv, yc - open, yc + open) + (o.yaw || 0);
    const yb = clamp(clamp(yv, yc - 0.9, yc + 0.9) * (o.body ?? 0.5), -0.5, 0.5);
    add.twist += yb * kb;
    add.hYaw += clamp(yf - a.p.twist, -1, 1) * k;
    const hc = a.k.hc, el = Math.atan2(W.cam.y - hc.y, Math.hypot(W.cam.x - hc.x, W.cam.z - hc.z));
    const body = a.p.lean + a.B.leanRest - a.p.tilt + a.p.rise * 0.1;
    add.hPitch += clamp(-el + (o.pitch || 0) - body, -0.6, 0.8) * k;
  }
  release() { const a = this.a; a.squeeze = 0; a.pop = 1; a.sleepy = 0; this.home(true, true); }
  home(r, l) {
    const a = this.a;
    if (r && !a.task && !a.remoteOn) {
      const A = a.arms[1];
      if (a.pointAt >= 0) { a.pointP.at = this.at(a.pointAt); if (A.mode !== 'point' || A.P !== a.pointP) a.setMove(-1, 'point', a.pointP, 0.2); }
      else if (a.count > 24) { if (A.mode !== 'fanTwo') a.setMove(-1, 'fanTwo', HOME, 0.15); }
      else if (A.mode !== 'rest' && !(a.drunk && a.drunk.out && A.mode === 'sprawl') && !(this.soft && a.sit && A.P === a.sit.P)) a.setMove(-1, 'rest', HOME, 0.2); // (soft: a look, a smirk: he stays as he sits)
    }
    if (l && a.arms[0].mode !== 'hold' && !(a.drunk && a.drunk.out && a.arms[0].mode === 'fanDrop') && !(a.count === 0 && a.sit && a.arms[0].P === a.sit.LP)) a.setMove(1, 'hold', HOLD, 0.15); // (no cards in it: it lies on the table, sit.js)
  }
  wait() {}
  // stay in the picture: what a body may not lean back (no room behind it on screen) it leans into the
  // picture instead, sideways, the head kept level
  guard(add, W) {
    if (!W) return;
    const R = this.room || (this.room = roomOf(this.a, W)); if (R.k > 0.999) return;
    const back = Math.max(0, -add.lean) + add.tilt * 1.3, lost = (1 - R.k) * back, in0 = 0.09 * (1 - R.k) * Math.min(1, this.t / 0.4) * Math.min(1, Math.max(0, (this.dur - this.t) / 0.5));
    if (add.lean < 0) add.lean *= R.k; add.tilt *= R.k;
    add.side += R.inw * (lost * 0.85 + in0); add.hRoll -= R.inw * (lost * 0.35 + in0 * 0.5); add.lean += lost * 0.12; add.rise += Math.min(0.4, lost * 1.4); // (what he may not lean back he sits up: an edge seat's big reaction is still a big one) (and any reaction on an edge seat sits a little into the picture)
  }
  step(a, dt, W, add) {
    a.W = W;
    this.t += dt / paceFor(a.you, a.seat, this.pace ?? PACE.actClock);
    if (this.t < 0) { this.wait(add); return false; }
    this.cr = this.cl = false;
    this.run(this.t, add, W);
    this.guard(add, W);
    this.home(!this.cr, !this.cl);
    if (this.t >= this.dur) { if (!this.ended) { this.ended = true; this.release(); } return true; }
    return false;
  }
}

// ------------------------------------------------------------------------------------------------
// A laugh is a rhythm: every character's own wave on the shoulders, the bounce, the head and the jaw.
// i: how hard (0..1.5). Returns the beat (0..1, 1 on each HA) so hands can hit on it.
function laugh(act, t, i, add) {
  const a = act.a, S = act.sty, f = S.lf, kb = a.spec.bounce || 1;
  i *= act.amp || 1; // (two laughers who lock eyes go a size up for a second: fun-acts / social.js)
  if (i <= 0.02) return 0;
  a.wind = Math.min(1, (a.wind || 0) + (a.dt || 0) * 0.42 * Math.max(0, i - 0.35)); // (a real laugh costs breath: actor.js)
  // nobody laughs like a motor: a bout of HAs, then the breath has to come back (the shoulders go up, the chest opens, the mouth gapes), then the next
  // bout, softer or harder than the last. Each his own length (the wheezers and the deadpan have a rhythm that is all breath already)
  let gulp = 0;
  if (i > 0.55 && !act.noBout && S.lw !== 'wheeze' && S.lw !== 'deadpan') {
    const D = 1.25 + 0.75 * act.ph0, u = (t / D + act.ph0 * 0.6) % 1, n = Math.floor(t / D + act.ph0 * 0.6);
    gulp = win(u, 0.76, 1, 0.1, 0.08); i *= (1 + 0.16 * Math.sin(n * 2.4 + act.ph0 * 9)) * (1 - 0.7 * gulp);
    add.shrugL += 0.036 * gulp; add.shrugR += 0.036 * gulp; add.lean -= 0.07 * gulp; add.hPitch -= 0.1 * gulp; add.bounce += 0.01 * gulp;
  }
  const s = Math.sin(TAU * (t * f + act.ph0)), up = Math.max(0, s);
  const B = (key, amp, ff = f, ph = 0) => { add[key] += amp * i * boost(a, key, ff) * Math.sin(TAU * (t * ff + act.ph0 + ph)); };
  let open = 0.55 + 0.45 * up, mouth = 'laugh', sq = i > 0.85 ? 1 : 0, lift = 0.35, low = 0.55;
  switch (S.lw) {
    case 'bark': // HA! HA! each one a jolt: the shoulders pop, the head jerks forward
      add.bounce += 0.012 * kb * i; B('bounce', 0.013 * kb); B('shrugL', 0.024); B('shrugR', 0.024); B('hPitch', 0.11, f, 0.08); B('lean', 0.03, f, 0.1);
      open = 0.3 + 0.8 * Math.sqrt(up); break;
    case 'cackle': // a fast fine shake riding a slow bob, the jaw trembling
      add.bounce += 0.006 * i; B('bounce', 0.006); B('shrugL', 0.014); B('shrugR', 0.014); B('hPitch', 0.04); B('hPitch', 0.055, 1.3); B('hRoll', 0.06, 1.3, 0.25);
      open = 0.85 + 0.15 * s; break;
    case 'whoop': // a swagger: the shoulders take turns, the head rolls side to side
      add.bounce += 0.01 * kb * i; B('bounce', 0.011 * kb); B('shrugL', 0.022); B('shrugR', 0.022, f, 0.5); B('hRoll', 0.12, f / 2); B('side', 0.05, f / 2); B('hPitch', 0.06);
      break;
    case 'wheeze': // silent: the whole bulk heaves slowly, a tremor on top, the mouth stuck open
      add.bounce += 0.016 * i; B('bounce', 0.017); B('shrugL', 0.045); B('shrugR', 0.045); B('lean', 0.075, f, 0.15); B('hPitch', 0.085, f, 0.3); B('hPitch', 0.018, 6.5);
      open = 0.92; sq = i > 0.5 ? 1 : 0; break;
    case 'titter': // small and neat: the shoulders up by her ears, tiny fast shakes
      add.shrugL += 0.022 * i; add.shrugR += 0.022 * i; B('bounce', 0.004); B('shrugL', 0.012); B('shrugR', 0.012); B('hPitch', 0.03); B('hRoll', 0.03, f / 3);
      mouth = i > 0.9 ? 'laugh' : 'smile'; open = 0.45 + 0.35 * up; break;
    case 'giggle': // twitchy: a wiggle through the whole spine
      add.bounce += 0.008 * kb * i; B('bounce', 0.009 * kb); B('shrugL', 0.016); B('shrugR', 0.016, f, 0.5); B('twist', 0.09, f / 2); B('hRoll', 0.08, f / 2, 0.2); B('hPitch', 0.04);
      break;
    case 'huff': // hm-hm: puffs through the nose, the chin tucking on each
      add.bounce += 0.006 * i; B('bounce', 0.01); B('shrugL', 0.028); B('shrugR', 0.028); B('hPitch', 0.075, f, 0.2);
      mouth = i > 0.85 ? 'laugh' : 'smile'; open = 0.35 + 0.45 * up; break;
    case 'belly': // the belly leads: big bounces, the trunk rocking
      add.bounce += 0.016 * kb * i; B('bounce', 0.017 * kb); B('shrugL', 0.03); B('shrugR', 0.03); B('lean', 0.06, f / 2); B('hPitch', 0.07, f, 0.2);
      break;
    case 'deadpan': // air out of the nose; the mouth barely gives
      B('shrugL', 0.014, f); B('shrugR', 0.014, f); B('bounce', 0.004, f);
      mouth = i > 0.95 ? 'smile' : 'chew'; open = 0.5 + 0.5 * Math.sin(t * 7.5); sq = 0; lift = 0.5; low = 0.2; break;
  }
  if (gulp > 0.4) { mouth = 'laugh'; open = 1.1; lift = 0.7; sq = 0; }
  a.squeeze = sq * Math.min(1, i * 1.2); a.pop = 1;
  act.face(mouth, { open: mouth === 'laugh' ? open * Math.min(1.25, 0.45 + i * 0.7) : open, lift: lift * Math.min(1.2, i + 0.2), low: low * Math.min(1, i), brow: -0.15 });
  if (i > 0.9) a.fx.tears = Math.max(a.fx.tears, Math.min(1, i - 0.25));
  return up;
}
// the small one: how each snorts. [bounces, Hz, shrug, nod (+ down), roll, chin (- up), mouth]
const SNORT = {
  zoki: [1, 3.0, 0.045, 0.14, 0, 0, 'smirk'], mica: [1, 2.2, 0.018, 0.05, 0.14, 0.05, 'smile'], gaga: [2, 4.0, 0.04, -0.05, 0.07, -0.14, 'smirk'],
  baja: [1, 1.4, 0.055, 0.08, 0, 0, 'smirk'], cica: [1, 2.5, 0.02, 0, 0.12, -0.08, 'pressed'], laki: [3, 6.0, 0.032, 0.06, 0.09, 0, 'smile'],
  profa: [2, 3.2, 0.03, 0.07, 0, 0.04, 'smirk'], kum: [1, 2.6, 0.05, -0.07, 0, -0.08, 'smile'], seka: [1, 2.0, 0.02, 0, 0.12, 0, 'chew'],
  deda: [1, 1.7, 0.045, 0.08, 0, 0, 'smile'], zile: [2, 3.3, 0.032, 0.14, 0, 0, 'smirk'], sef: [2, 3.6, 0.035, 0, 0.15, -0.08, 'smile'],
};

// ------------------------------------------------------------------------------------------------
// the ones watching someone eat (or mess up)
const WATCH_T = [0, 0.85, 1.65, 2.65, 4.1];
class Watch extends Act {
  constructor(a, o) {
    const s = o.size || 1, S = styleOf(a);
    super(a, o, WATCH_T[s] + (s >= 4 ? 2.2 : 0));
    this.main = WATCH_T[s];
    const late = (a.spec.late || 0) * (s >= 3 ? 1 : 0.4); // Deda gets it late (and laughs on after everyone)
    this.t -= late; if (s >= 4 && late > 0.5) { this.main += 0.6; this.dur += 0.9; }
    // falling onto a neighbour (huge, the ones who do): which side and how far, from the director
    this.fall = (o.lean ?? 1) * (o.leanAmt ?? 0.42);
    this.kind = s >= 4 ? (o.huge || S.huge) : '';
    this.sm = SNORT[a.spec.id] || SNORT[BYLAUGH[a.spec.laugh]] || SNORT.zoki;
    this.peak = s === 1 ? [0.25, 0.7] : s === 2 ? [0.5, 1.2] : s === 3 ? [0.6, 2.0] : (HUGE_PEAK[this.kind] || [1.0, 2.0]);
  }
  wait(add) { const a = this.a; if ((a.spec.late || 0) > 0.5 && this.size >= 3) { a.sleepy = 0.75; add.hPitch += 0.22; add.lean += 0.05; } } // Deda has not noticed yet
  run(t, add) {
    const s = this.size, v = this.target;
    // laughs are for each other (social.js): windows where the face goes to a neighbour (brows up, mouth
    // wide, the finger still on the victim) or to his camera; a lock (two of them looking at each other)
    // puts both a size up for a second
    const g = glanceAt(this, t); this.faceTo = g ? g.seat : null;
    const lk = lockAt(this, t); this.amp = 1 + 0.45 * lk;
    this.eyes(v);
    if (s === 1) this.small(t, add, v);
    else if (s === 2) this.medium(t, add, v);
    else if (s === 3) this.big(t, add, v);
    else if (t < this.main) HUGE[this.kind](this, t, add, v); else this.simmer(t - this.main, add, v);
    if (g && g.seat !== -2) { this.face('laugh', { open: 1.05, lift: 1, low: 0.5, brow: -0.2 }); this.a.squeeze = 0; this.a.pop = Math.max(this.a.pop, 1.12); }
    else if (g) { this.face(s >= 2 ? 'laugh' : 'smirk', { open: 0.9, lift: 0.85, low: 0.4, side: this.sideOf(v), asym: 0.4 }); this.a.squeeze = 0; }
    if (lk > 0) { add.lean -= 0.12 * lk; add.tilt += 0.04 * lk; add.shrugL += 0.03 * lk; add.shrugR += 0.03 * lk; if (s <= 2 && v >= -1 && this.free()) this.arm(-1, this.sty.m2 === 'gun' ? 'gun' : 'point', 'ptL', { at: this.at(v), jab: 1 }); }
  }
  // a smirk and a snort: quick shoulder bounces, the eyes slide to the victim; the body stays put
  small(t, add, v) {
    const a = this.a, T = this.main, [n, f, shr, nod, roll, chin, mouth] = this.sm, e = env(t, 0.14, T, 0.3);
    this.aim(add, v, { k: e * 0.9, kb: 0, open: 0.3, pitch: 0.05 + chin * e });
    const u = (t - 0.1) * f, on = u > 0 && u < n ? Math.sin(PI * (u % 1)) ** 2 : 0;
    const g = burst(a, 'shrugL', f, n), gb = burst(a, 'bounce', f, n);
    add.shrugL += shr * g * on; add.shrugR += shr * g * on; add.bounce += 0.007 * gb * on * (a.spec.bounce || 1);
    add.hPitch += nod * on * burst(a, 'hPitch', f, n); add.hRoll += roll * e * this.sideOf(v);
    const sd = this.sideOf(v);
    this.face(mouth, { side: sd, lift: 0.45 * e, asym: 0.55 * e, lid: 0.22, low: 0.35 * e, open: mouth === 'chew' ? 0.5 + 0.5 * Math.sin(t * 7.5) : 0.5 });
  }
  // an open laugh, the chest shaking, a finger at the victim, the body turned to them
  medium(t, add, v) {
    const a = this.a, T = this.main, S = this.sty, e = env(t, 0.16, T, 0.4);
    this.aim(add, v, { k: ease((t - 0.05) / 0.18) * (1 - ease((t - (T - 0.35)) / 0.35)), kb: win(t, 0.16, T, 0.3, 0.4), open: 0.5, body: 0.75, pitch: S.chin * 0.5 * e });
    add.lean += 0.11 * e - 0.05 * win(t, 0, 0.2, 0.08, 0.12); // a small pull back, then in at them
    laugh(this, t, 0.86 * e, add);
    const at = this.at(v), m = S.m2, on = t > 0.14 && t < T - 0.42;
    if (m === 'cover' && t < 0.6) this.arm(-1, 'cover', 'cv'); // Mica hides it behind her hand first
    else if (m === 'slapPoint' && t < 0.5) this.arm(-1, 'slap', 'sl', { n: 1, per: 0.4 }); // Kum: one bang, then the finger
    else if (m === 'flourish' && t < 0.5) this.arm(-1, 'throw', 'th');
    else if (on) {
      if (m === 'gun') this.arm(-1, 'gun', 'pt', { at });
      else if (m === 'count') this.arm(-1, 'count', 'pt', { at, beat: t * 2.6 }); // Profa wags the finger
      else this.arm(-1, 'point', 'pt', { at, jab: m === 'jab' ? 1 : m === 'slow' || m === 'lazy' ? 0 : 0.5, lazy: m === 'lazy' });
    }
  }
  // thrown back in the chair, head back, mouth wide, the free hand hitting the table on the beat, then
  // pointing; tears
  big(t, add, v) {
    const a = this.a, T = this.main, S = this.sty;
    const an = win(t, 0, 0.2, 0.08, 0.12), e = win(t, 0.12, T, 0.24, 0.5);
    add.lean += 0.08 * an - 0.3 * e; add.tilt += 0.075 * e; if (an > 0.3 && t < 0.14) { a.pop = 1.2; this.face('o', { open: 0.6, lift: 0.8 }); }
    this.aim(add, v, { k: ease((t - 0.04) / 0.2) * (1 - ease((t - (T - 0.4)) / 0.4)), kb: win(t, 0.14, T, 0.35, 0.5), open: 0.42, body: 0.6, pitch: (-0.2 + S.chin * 0.5) * e });
    if (t >= 0.12) laugh(this, t, 1.08 * e, add);
    const at = this.at(v), m = S.m3, per = clamp(1 / S.lf, 0.3, 0.46);
    if (t > 0.3 && t < 1.38) {
      if (m === 'pound') this.arm(-1, 'pound', 'h', { f: 1 / per });
      else if (m === 'clap') this.arm(-1, 'clap', 'h', { f: 3.2 }); // Cica: quick neat claps
      else if (m === 'cover') this.arm(-1, 'hush', 'h'); // (thrown back, her mouth is above her shoulders: the hand over it needs the elbow up to the shoulder line, as in the cackle)
      else if (m === 'grip') this.arm(-1, 'grip', 'h'); // Baja holds on to the table
      else if (m === 'phone') this.arm(-1, 'phone', 'h'); // Seka is already filming
      else if (m === 'headhand') this.arm(-1, 'headhand', 'h');
      else this.arm(-1, 'slap', 'h', { n: 3, per: m === 'patter' ? 0.24 : per });
    } else if (t >= 1.38 && t < T - 0.55) { if (m === 'phone') this.arm(-1, 'phone', 'h'); else if (S.huge === 'metal') this.arm(-1, 'hornsUp', 'hn'); else this.arm(-1, S.m2 === 'gun' ? 'gun' : 'point', 'pt', { at, jab: 1 }); }
    else if (t >= T - 0.55 && t < T - 0.12 && m !== 'phone') this.arm(-1, 'dab', 'w');
  }
  // after the huge one: it will not stop. Chuckles that keep breaking out, a wiped eye, one more look
  simmer(t, add, v) {
    const a = this.a, D = this.dur - this.main, e = win(t, 0, D, 0.2, 0.6), again = win(t, 0.75, 1.75, 0.15, 0.4);
    this.aim(add, v, { k: e, kb: e * 0.6, open: 0.45, body: 0.4, pitch: this.sty.chin * 0.4 * again });
    laugh(this, t + this.main, (0.32 + 0.5 * again) * e, add);
    add.lean -= 0.08 * e;
    if (t < 0.7 && this.kind !== 'film') this.arm(-1, 'dab', 'w2'); else if (this.kind === 'film') this.arm(-1, 'phone', 'ph');
    else if (again > 0.3) this.arm(-1, 'point', 'pt2', { at: this.at(v), lazy: true, jab: 0.5 });
  }
}

// o.glances: [{ a, b, seat, lock }] in act time (seat -2: his camera). The face goes there inside [a, b]
// (eyes snap, head eases in and out with the act's own envelope); lock windows also raise the laugh
function glanceAt(act, t) { const G = act.o.glances; if (!G) return null; for (const g of G) if (t >= g.a && t < g.b) return g; return null; }
function lockAt(act, t) { const G = act.o.glances; if (!G) return 0; let k = 0; for (const g of G) if (g.lock) k = Math.max(k, win(t, g.a, g.b + 0.5, 0.08, 0.3)); return k; }

// ------------------------------------------------------------------------------------------------
// HUGE: each loses it in their own way. All start with the same beat of disbelief (0..0.25 s: eyes
// pop, mouth to an o, a small lean in), then break. pk: when the face plays to the seat.
const HUGE_PEAK = { stand: [0.8, 2.3], cackle: [1.0, 3.0], rock: [0.5, 1.4], heave: [1.45, 2.2], crack: [2.2, 3.0], flail: [0.5, 1.5], count: [2.5, 3.3], bang: [1.7, 2.8], film: [1.9, 2.9], late: [1.9, 2.7], metal: [2.5, 3.3], drama: [0.6, 1.5] };
function gasp(act, t, add) { const a = act.a, q = win(t, 0, 0.3, 0.08, 0.16); if (t < 0.26) { a.pop = 1 + 0.28 * q; act.face('o', { open: 0.75, lift: 0.9 }); add.lean += 0.09 * q; add.shrugL += 0.03 * q; add.shrugR += 0.03 * q; } return t >= 0.2; }
const HUGE = {
  // Zoki: half out of the chair, the whole arm at the victim, barking; then down, pounding the table
  stand(c, t, add, v) {
    const T = c.main, up = win(t, 0.22, 2.55, 0.32, 0.4), e = win(t, 0.2, T, 0.2, 0.5);
    c.aim(add, v, { k: e, kb: e, open: 0.5, body: 0.8, pitch: -0.05 });
    if (!gasp(c, t, add)) return;
    add.rise += 1.0 * up; add.lean += 0.2 * up - 0.14 * win(t, 2.6, T, 0.3, 0.5);
    laugh(c, t, 1.3 * e, add);
    if (t < 2.5) c.arm(-1, 'point', 'full', { at: c.at(v), jab: 1 });
    else if (t < 3.6) c.arm(-1, 'pound', 'pd', { f: c.sty.lf });
    else if (t < T - 0.1) c.arm(-1, 'dab', 'w');
  },
  // Mica: a tiny smile first; then the head goes right back and she cackles at the sky
  cackle(c, t, add, v) {
    const a = c.a, T = c.main, e = win(t, 0.7, 3.3, 0.22, 0.45), tiny = win(t, 0.22, 0.75, 0.12, 0.1);
    c.aim(add, v, { k: win(t, 0.05, T, 0.2, 0.5), kb: win(t, 0.3, T, 0.3, 0.5), open: 0.4, body: 0.5, pitch: 0.16 * tiny - 0.5 * e });
    if (!gasp(c, t, add)) return;
    if (t < 0.75) { c.face('smile', { lid: 0.3, lift: 0.2, low: 0.4 }); add.lean += 0.05; return; }
    add.lean -= 0.3 * e + 0.05; add.tilt += 0.1 * e; add.rise += 0.25 * e;
    laugh(c, t, 0.4 + 1.0 * e, add);
    if (t < 1.5) c.arm(-1, 'hush', 'cv'); else if (t < 2.7) c.arm(-1, 'slap', 'sl', { n: 4, per: 0.3 }); else if (t < T - 0.15) c.arm(-1, 'dab', 'w');
  },
  // Gaga: the chair rocked back on two legs and caught, both arms up; then finger guns
  rock(c, t, add, v) {
    const a = c.a, T = c.main, e = win(t, 0.2, T, 0.2, 0.5);
    const rock = t < 1.3 ? ease((t - 0.2) / 0.4) : 1 - ease((t - 1.3) / 0.16), caught = win(t, 1.3, 1.75, 0.06, 0.3);
    c.aim(add, v, { k: e, kb: e, open: 0.45, body: 0.5, pitch: -0.12 * e });
    if (!gasp(c, t, add)) return;
    add.tilt += 0.27 * rock; add.lean -= 0.2 * e - 0.25 * caught; // the catch throws him forward
    laugh(c, t, 1.3 * e, add);
    if (caught > 0.4) { a.squeeze = 0; a.pop = 1.25; c.face('o', { open: 0.8, lift: 1 }); }
    if (t < 1.4) { c.arm(-1, 'cheer', 'up', { shape: 'open', f: 13 }); c.arm(1, 'cheer', 'upL', { shape: 'hold', f: 11 }); }
    else if (t < 3.2) { if (t > 1.7) c.arm(-1, 'gun', 'g', { at: c.at(v) }); }
    else if (t < T - 0.1) c.arm(-1, 'chairback', 'cb');
  },
  // Baja: no sound at all. Doubled over the table edge, the whole bulk heaving; up for air; down again
  heave(c, t, add, v) {
    const a = c.a, T = c.main, e = win(t, 0.2, T, 0.3, 0.6), air = win(t, 1.3, 2.4, 0.22, 0.35);
    const down = win(t, 0.25, 3.5, 0.4, 0.5) * (1 - air);
    c.aim(add, v, { k: e, kb: e * 0.5, open: 0.3, body: 0.3, pitch: 0.48 * down - 0.22 * air });
    if (!gasp(c, t, add)) return;
    add.lean += 0.46 * down - 0.2 * air; add.rise += 0.45 * air; add.tilt += 0.06 * air;
    laugh(c, t, 1.45 * e, add);
    if (air > 0.5) c.face('laugh', { open: 1.15, lift: 0.9, low: 0.6 });
    if (t < 2.4) c.arm(-1, 'grip', 'gr'); else if (t < 3.4) c.arm(-1, 'pound', 'pd', { f: c.sty.lf }); else if (t < T - 0.1) c.arm(-1, 'dab', 'w');
  },
  // Cica: bolt upright, one brow, a slow clap... and then her composure goes all at once
  crack(c, t, add, v) {
    const a = c.a, T = c.main, hold = win(t, 0.2, 1.3, 0.2, 0.15), br = win(t, 1.25, 3.5, 0.2, 0.5), fold = win(t, 1.3, 2.1, 0.2, 0.3), up = win(t, 2.05, 3.4, 0.25, 0.5);
    c.aim(add, v, { k: win(t, 0.05, T, 0.2, 0.5), kb: win(t, 0.2, T, 0.3, 0.5), open: 0.4, body: 0.5, pitch: 0.4 * fold - 0.28 * up });
    if (!gasp(c, t, add)) return;
    add.lean += -0.1 * hold + 0.46 * fold - 0.3 * up; add.tilt += 0.14 * up; add.rise += 0.3 * fold;
    if (t < 1.25) { c.arm(-1, 'clap', 'cl', { f: 1.7 }); c.face('wobble', { asym: 0.9, lift: 0.3, lid: 0.25 }); add.shrugL += 0.02 * hold; add.shrugR += 0.02 * hold; return; }
    laugh(c, t, 1.3 * br, add);
    if (t < 2.15) c.arm(-1, 'cover', 'cv'); else if (t < 3.2) c.arm(-1, 'slap', 'sl', { n: 3, per: 0.3 }); else if (t < T - 0.1) c.arm(-1, 'dab', 'w');
  },
  // Laki: bouncing in the chair with both arms up; then he tips over onto whoever is next to him
  flail(c, t, add, v) {
    const a = c.a, T = c.main, e = win(t, 0.2, T, 0.18, 0.5), hop = win(t, 0.22, 1.6, 0.2, 0.3), fall = win(t, 1.55, 3.3, 0.35, 0.45);
    c.aim(add, v, { k: e, kb: e * (1 - fall), open: 0.3, body: 0.4, pitch: -0.06 * hop });
    if (!gasp(c, t, add)) return;
    add.rise += 0.5 * hop; add.bounce += 0.03 * hop * (0.5 + 0.5 * boost(a, 'bounce', 4.2) * Math.sin(TAU * 4.2 * t));
    add.side += c.fall * fall; add.hRoll += 0.25 * Math.sign(c.fall) * fall; add.lean += 0.12 * fall;
    laugh(c, t, 1.3 * e, add);
    if (t < 1.55) { c.arm(-1, 'cheer', 'up', { shape: 'open', f: 19 }); c.arm(1, 'cheer', 'upL', { shape: 'hold', f: 17 }); }
    else if (t < 3.2) c.arm(-1, 'slap', 'sl', { n: 7, per: 0.23 });
    else if (t < T - 0.1) c.arm(-1, 'point', 'pt', { at: c.at(v), jab: 1 });
  },
  // Profa: up out of the chair to count the victim's cards with a finger, out loud; then the total sinks in
  count(c, t, add, v) {
    const a = c.a, T = c.main, up = win(t, 0.22, 2.3, 0.35, 0.35), back = win(t, 2.25, T, 0.3, 0.5);
    c.aim(add, v, { k: win(t, 0.05, T, 0.2, 0.5), kb: win(t, 0.2, T, 0.3, 0.5), open: 0.5 - 0.1 * back, body: 0.8, pitch: 0.12 * up - 0.24 * back });
    if (!gasp(c, t, add)) return;
    add.rise += 0.85 * up; add.lean += 0.22 * up - 0.26 * back; add.tilt += 0.06 * back;
    if (t < 2.25) {
      const b = t * 3.0; c.arm(-1, 'count', 'ct', { at: c.at(v), beat: b });
      add.hPitch += 0.06 * boost(a, 'hPitch', 3.0, 3) * Math.sin(TAU * b); // the head nods each number
      c.face('open', { open: 0.3 + 0.6 * Math.abs(Math.sin(PI * b)), lift: 0.7 + 0.3 * up, asym: 0.2 });
      a.pop = 1.1; return;
    }
    laugh(c, t, 1.3 * back, add);
    if (t < 3.3) c.arm(-1, 'forehead', 'fh'); else if (t < T - 0.1) c.arm(-1, 'slap', 'sl', { n: 2, per: 0.36 });
  },
  // Kum: bangs the table, a belly laugh thrown back with the arms wide; then over onto his neighbour
  bang(c, t, add, v) {
    const a = c.a, T = c.main, e = win(t, 0.2, T, 0.2, 0.5), fwd = win(t, 0.22, 1.5, 0.2, 0.25), back = win(t, 1.45, 3.0, 0.3, 0.4), fall = win(t, 2.9, T, 0.3, 0.5);
    c.aim(add, v, { k: e, kb: e * (1 - fall), open: 0.45, body: 0.5, pitch: -0.26 * back });
    if (!gasp(c, t, add)) return;
    add.lean += 0.17 * fwd - 0.32 * back + 0.08 * fall; add.tilt += 0.13 * back; add.side += c.fall * 0.8 * fall; add.hRoll += 0.2 * Math.sign(c.fall) * fall;
    laugh(c, t, 1.35 * e, add);
    if (t < 1.45) c.arm(-1, 'pound', 'pd', { f: c.sty.lf });
    else if (t < 2.9) { c.arm(-1, 'hug', 'hg'); c.arm(1, 'cheer', 'upL', { shape: 'hold', f: 8 }); }
    else if (t < 3.7) c.arm(-1, 'slap', 'sl', { n: 2, per: 0.36 });
    else if (t < T - 0.1) c.arm(-1, 'dab', 'w');
  },
  // Seka: films it. Up off the chair for the angle, deadpan; then one snort gets out of her
  film(c, t, add, v) {
    const a = c.a, T = c.main, e = win(t, 0.15, T, 0.3, 0.5), up = win(t, 0.9, 3.1, 0.4, 0.5), crack = win(t, 1.8, 3.0, 0.12, 0.5);
    c.aim(add, v, { k: e, kb: e, open: 0.5 - 0.25 * crack, body: 0.7, pitch: 0.04 });
    if (!gasp(c, t, add)) return;
    add.rise += 0.95 * up; add.lean += 0.14 * e + 0.1 * up; add.side += 0.24 * c.sideOf(v) * e; add.hRoll -= 0.18 * c.sideOf(v) * e;
    c.arm(-1, 'phone', 'ph');
    laugh(c, t, 0.5 * e, add);
    if (crack > 0.2) { // it gets through: a real smile at the viewer, two shakes
      c.eyes(-2); c.face('smile', { lift: 0.6, low: 0.7 * crack, asym: 0.3 });
      const u = (t - 1.85) * 3.2, on = u > 0 && u < 2 ? Math.sin(PI * (u % 1)) ** 2 : 0;
      add.shrugL += 0.04 * burst(a, 'shrugL', 3.2, 2) * on; add.shrugR += 0.04 * burst(a, 'shrugR', 3.2, 2) * on; add.bounce += 0.012 * on;
      a.squeeze = on > 0.5 ? 1 : 0;
    }
  },
  // Deda: was dozing; wakes with a start, sees it, and goes; still wheezing when the rest are done
  late(c, t, add, v) {
    const a = c.a, T = c.main, wake = win(t, 0, 0.55, 0.08, 0.2), e = win(t, 0.5, T, 0.3, 0.6), air = win(t, 1.8, 2.9, 0.25, 0.35), down = win(t, 0.6, 3.8, 0.4, 0.5) * (1 - air);
    c.aim(add, v, { k: win(t, 0, T, 0.15, 0.5), kb: e * 0.6, open: 0.42, body: 0.5, pitch: -0.1 * wake + 0.42 * down - 0.2 * air });
    if (t < 0.5) { a.pop = 1 + 0.3 * wake; c.face('o', { open: 0.6, lift: 1 }); add.shrugL += 0.04 * wake; add.shrugR += 0.04 * wake; add.lean -= 0.08 * wake; return; }
    add.lean += 0.4 * down - 0.24 * air; add.tilt += 0.08 * air; add.rise += 0.4 * air;
    laugh(c, t, 1.3 * e, add);
    if (t < 1.8) c.arm(-1, 'slap', 'sl', { n: 3, per: 0.5 }); else if (t < 2.9) c.arm(-1, 'point', 'pt', { at: c.at(v), jab: 0.5 }); else if (t < T - 0.1) c.arm(-1, 'dab', 'w');
  },
  // Zile: headbanging with the horns up, half out of the chair; then both arms up and a roar
  metal(c, t, add, v) {
    const a = c.a, T = c.main, e = win(t, 0.2, T, 0.2, 0.5), bang = win(t, 0.22, 2.4, 0.2, 0.25), roar = win(t, 2.35, 3.5, 0.2, 0.3);
    c.aim(add, v, { k: e, kb: e, open: 0.35, body: 0.5, pitch: 0.1 * bang - 0.14 * roar });
    if (!gasp(c, t, add)) return;
    add.rise += 0.55 * bang + 0.9 * roar; add.lean += 0.1 * bang - 0.12 * roar;
    const hb = Math.sin(TAU * 2.5 * t); // the bang: down hard, up slow
    add.hPitch += 0.34 * bang * boost(a, 'hPitch', 2.5, 3) * hb; add.lean += 0.09 * bang * boost(a, 'lean', 2.5, 3) * hb;
    a.fanLower = 0.9 * bang; // (the head comes down hard: the fan goes aside, or the head bangs into it: rig-check, 17 Dec, 17.6 mm on some seeds)
    laugh(c, t, (0.9 + 0.45 * roar) * e, add);
    if (t < 2.4) c.arm(-1, 'hornsUp', 'hn');
    else if (t < 3.5) { c.arm(-1, 'cheer', 'up', { shape: 'fist', f: 12 }); c.arm(1, 'cheer', 'upL', { shape: 'hold', f: 10 }); }
    else if (t < T - 0.1) c.arm(-1, 'pound', 'pd', { f: 3.3 });
  },
  // Sef: hand on his head, rocked back, he cannot believe it; a chef's kiss for the victim; then he folds
  drama(c, t, add, v) {
    const a = c.a, T = c.main, e = win(t, 0.2, T, 0.2, 0.5), back = win(t, 0.22, 1.65, 0.25, 0.3), kiss = win(t, 1.6, 2.65, 0.2, 0.25), fold = win(t, 2.6, 3.75, 0.3, 0.35);
    c.aim(add, v, { k: e, kb: e, open: 0.45, body: 0.5, pitch: -0.26 * back + 0.05 * kiss + 0.5 * fold });
    if (!gasp(c, t, add)) return;
    add.lean += -0.3 * back + 0.12 * kiss + 0.5 * fold; add.tilt += 0.13 * back;
    laugh(c, t, 1.3 * e, add);
    if (t < 1.6) c.arm(-1, 'headhand', 'hh');
    else if (t < 2.6) c.arm(-1, 'kiss', 'ks');
    else if (t < 3.7) c.arm(-1, 'slap', 'sl', { n: 3, per: 0.32 });
    else if (t < T - 0.1) c.arm(-1, 'dab', 'w');
  },
};

// ------------------------------------------------------------------------------------------------
// the one eating (or the one who messed up). The face is toward the viewer's seat for the part that
// reads. A right hand busy with cards stays busy: the body, the head and the face carry it.
const EAT_T = [0, 1.2, 1.9, 2.8, 4.2];
class Eat extends Act {
  constructor(a, o) {
    const s = o.size || 1; super(a, o, EAT_T[s]);
    this.from = o.from ?? -1; this.mode = s >= 4 ? (o.mode || this.sty.eat) : '';
    this.peak = s === 1 ? [0.2, 0.9] : s === 2 ? [1.1, 1.7] : s === 3 ? [1.7, 2.5] : (this.mode === 'table' ? [2.7, 3.6] : this.mode === 'sky' ? [2.4, 3.6] : [1.9, 3.5]);
  }
  // the roll of the eyes: a point that goes up and round over his head
  rollPt(u) { const a = this.a, p = this._rp || (this._rp = a.k.hc.clone()), W = a.W; p.copy(W ? W.cam : a.k.hc); const ang = PI * (0.1 + 0.8 * u); p.x += Math.cos(ang) * 0.9; p.y += 1.1 * Math.sin(ang) + 0.2; return p; }
  run(t, add) {
    const a = this.a, s = this.size, T = this.main, S = this.sty, hot = S.eat === 'rage';
    a.fx.sweat = Math.max(a.fx.sweat, (s - 1) * 0.4);
    if (hot && s >= 2) return this.rage(t, add, s);
    if (s === 1) { // an eye-roll and a sigh: the shoulders go up with the breath, then drop below where they were
      const e = env(t, 0.15, T, 0.4), roll = clamp((t - 0.1) / 0.6, 0, 1);
      if (t < 0.75) this.eyesAt(this.rollPt(roll), 0.2); else this.eyes(-2);
      this.aim(add, -2, { k: e * 0.75, kb: 0, open: 0.3, pitch: -0.08 * win(t, 0.1, 0.8, 0.2, 0.3) + 0.1 * win(t, 0.7, T, 0.3, 0.3) });
      const inh = win(t, 0, 0.6, 0.25, 0.25), sag = win(t, 0.55, T, 0.3, 0.35);
      add.shrugL += 0.03 * inh - 0.02 * sag; add.shrugR += 0.03 * inh - 0.02 * sag; add.lean += -0.03 * inh + 0.06 * sag;
      this.face(t < 0.7 ? 'o' : 'pressed', { open: 0.3, lid: 0.3, brow: -0.3, lift: 0.5 * (1 - roll) });
      return;
    }
    if (s === 2) { // the head drops, lips pressed; then a look at whoever did it
      const drop = win(t, 0.05, 1.05, 0.22, 0.3), look = win(t, 0.95, T, 0.25, 0.4), f = this.from;
      if (t < 0.95) a.look('own', -1, 0.3, 0); else this.eyes(f >= 0 ? f : -2);
      this.aim(add, f, { k: env(t, 0.15, T, 0.4), kb: look * 0.35, open: 0.32, body: 0.3, pitch: 0.5 * drop + 0.08 * look });
      add.lean += 0.27 * drop + 0.08 * look; add.shrugL -= 0.04 * env(t, 0.3, T, 0.4); add.shrugR -= 0.04 * env(t, 0.3, T, 0.4);
      add.hYaw += 0.13 * boost(a, 'hYaw', 1.3, 2) * Math.sin(TAU * 1.3 * (t - 0.95)) * look; // really? a small slow shake at him
      if (t < 0.95) this.face('pressed', { lid: 0.45, brow: -0.4 }); else this.face('pressed', { brow: 0.75, lid: 0.25, lift: -0.2 });
      return;
    }
    if (s === 3) { // the free hand over the face, the head shaking slowly; then the hand drags down and the eyes come out
      const e = env(t, 0.25, T, 0.5), cover = t > 0.15 && t < 1.6, out = win(t, 1.55, T, 0.25, 0.4);
      this.eyes(-2);
      this.aim(add, -2, { k: e, kb: e * 0.5, open: 0.3, body: 0.3, pitch: 0.14 * (1 - out) + 0.02 });
      add.hYaw += 0.26 * boost(a, 'hYaw', 0.85, 2) * Math.sin(TAU * 0.85 * t) * e * (1 - 0.6 * out);
      add.lean += 0.42 * e - 0.26 * out; add.shrugL -= 0.03 * e; add.shrugR -= 0.03 * e; add.z -= 0.02 * e;
      const hand = cover && this.arm(-1, S.eat === 'sky' ? 'headhand' : 'face', 'f');
      if (out > 0.3 && this.free()) this.arm(-1, 'cover', 'cv2');
      if (!hand && t < 1.6) { add.hPitch -= 0.3 * win(t, 0.2, 1.6, 0.3, 0.3); a.squeeze = win(t, 0.2, 1.5, 0.2, 0.2) > 0.5 ? 1 : 0; } // no hand free: eyes shut at the sky
      this.face(out > 0.4 ? 'frown' : 'wobble', { brow: -0.7, lid: 0.3 + 0.25 * out, lift: 0.2 });
      return;
    }
    // huge: first the shock (thrown back, the cards go up, eyes out), then each their own way down
    a.fx.sweat = 1;
    const sh = win(t, 0, 0.75, 0.07, 0.35);
    add.lean -= 0.3 * sh; add.tilt += 0.08 * sh; add.shrugL += 0.04 * sh; add.shrugR += 0.04 * sh;
    const dive = (this.mode === 'table' || this.mode === 'head') && this.a.count <= 24; // (the forehead goes down on the table from 0.55 s: the hand leaves it first, or the forearm is folded into his chest)
    if (t > 0.04 && t < (dive ? 0.5 : 0.7) && this.mode !== 'sky') this.arm(-1, 'forehead', 'shkR'); // (sky: the hand goes straight to the top of his head; asked for both in one frame the arm was sent two ways at once and flung out)
    EATS[EATS[this.mode] ? this.mode : 'stare'](this, t, add);
    if (t < 0.34) { a.pop = 1.3; a.squeeze = 0; this.face('o', { open: 0.8, lift: 1 }); }
  }
  // Zoki eats cards badly: slams the table, glares at whoever did it, steams
  rage(t, add, s) {
    const a = this.a, T = this.main, f = this.from, e = env(t, 0.12, T, 0.5), k = (s - 1) / 3;
    a.fx.steam = Math.max(a.fx.steam, 0.45 + 0.2 * s);
    const glare = win(t, 0.1, T * 0.55, 0.15, 0.3), you = win(t, T * 0.5, T, 0.25, 0.4);
    if (you > 0.5 || f < 0) this.eyes(-2); else this.eyes(f);
    this.aim(add, you > 0.5 ? -2 : f, { k: e, kb: e * 0.7, open: 0.45, body: 0.6, pitch: 0.1 });
    add.lean += (0.12 + 0.2 * k) * e; add.rise += (s >= 4 ? 0.75 : s === 3 ? 0.35 : 0) * win(t, 0.15, s >= 4 ? 2.2 : 1.3, 0.2, 0.5);
    const hv = Math.sin(TAU * 1.9 * t); add.shrugL += (0.03 + 0.02 * k * hv) * e; add.shrugR += (0.03 + 0.02 * k * hv) * e; add.bounce += 0.006 * k * (1 + hv) * e;
    add.hYaw += 0.05 * k * Math.sin(TAU * 7 * t) * boost(a, 'hYaw', 7, 3) * glare; // shaking with it
    if (t > 0.1 && t < (s >= 4 ? 2.1 : s === 3 ? 1.1 : 0.55)) this.arm(-1, s >= 3 ? 'pound' : 'slap', 'sl', { n: 1, per: 0.5, f: 2.6 });
    else if (t < T - 0.6 && f >= 0 && (s >= 4 || (s === 2 && t < 1.3))) this.arm(-1, 'fist', 'fs', { at: this.at(f) }); // a fist shaken at whoever did it
    else if (t < T - 0.5) this.arm(-1, 'grip', 'gr');
    this.face('grit', { brow: 1, lift: -0.3, low: 0.4 });
    a.red = 1;
  }
}
const EATS = {
  // staring straight at you, dead inside, behind a wall of cards. Nothing moves but what gives it away
  stare(c, t, add) {
    // an edge seat has no room to rock back: there he goes down on the table instead (unless buried in cards)
    if (c.a.count <= 24 && c.a.W && (c.room || (c.room = roomOf(c.a, c.a.W))).k < 0.8) { c.peak = [2.7, 3.6]; return EATS.table(c, t, add); }
    const a = c.a, T = c.main, e = env(t, 0.5, T, 0.6), f = c.from;
    const toHim = win(t, 0.25, 1.3, 0.2, 0.3); // first a slow look at whoever did it, then at you, and it stays there
    if (toHim > 0.5 && f >= 0) c.eyes(f); else { c.eyes(-2); a.nextBlink = Math.max(a.nextBlink, a.T + 0.8); }
    const jolt = win(t, 0, 0.55, 0.07, 0.3), sl = win(t, 0.5, T, 0.9, 0.6); // it hits him; then he slides down the chair and stays there
    c.aim(add, toHim > 0.5 ? f : -2, { k: env(t, 0.12, T, 0.6), kb: 0, open: 0.25, pitch: 0.06 - 0.2 * jolt });
    const rk = (c.room || (c.room = a.W ? roomOf(a, a.W) : { k: 1, inw: 1 })).k; // no room behind him on screen: he sags forward over his cards instead
    add.lean += rk < 0.8 ? 0.5 * sl : -0.36 * sl; /* (one or the other: half of each was nothing) */ add.tilt += 0.11 * sl * rk; add.z += 0.05 * sl * rk; add.shrugL += 0.03 * jolt + 0.02 * sl; add.shrugR += 0.03 * jolt + 0.02 * sl; // rocked back on the chair's back legs, and he stays there
    if (t > 0.9 && t < T - 0.4) c.arm(-1, 'fanTwo', 'f2'); // both hands on the cards
    add.hRoll += 0.07 * win(t, 1.6, T, 0.8, 0.5); // the head tips over, very slowly
    const tw = win(t % 1.3, 0.9, 1.1, 0.04, 0.08) * (t > 1.4 ? 1 : 0); // an eyelid that will not behave
    c.face(c.sty.eat === 'cold' ? 'pressed' : 'line', { lid: 0.42 + 0.3 * tw, brow: c.sty.eat === 'cold' ? 0.5 : -0.25, lift: -0.2, asym: 0.5 * tw });
    a.lookOwn = 0.8 * e; // the cards come up: a wall
    if (t > T - 0.1) a.lookOwn = 0;
  },
  // forehead down on the table; then the head comes up just far enough to look at you
  table(c, t, add) {
    if (c.a.count > 24) return EATS.stare(c, t, add); // buried: both hands stay on the cards
    const a = c.a, T = c.main, no = win(t, 0.05, 0.7, 0.1, 0.2), down = win(t, 0.55, 2.5, 0.4, 0.45), up = win(t, 2.4, T - 0.15, 0.4, 0.55);
    c.eyes(-2);
    c.aim(add, -2, { k: env(t, 0.15, T, 0.5), kb: 0, open: 0.25, pitch: 0.6 * down + 0.2 * up });
    add.hYaw += 0.3 * no * Math.sin(TAU * 3.2 * t) * boost(a, 'hYaw', 3.2, 2.5); // no, no, no
    { const sd = c.ph0 < 0.5 ? 1 : -1; add.side += 0.1 * sd * down; add.hRoll += 0.2 * sd * down; add.twist += 0.1 * sd * down; } // (down on his cheek, not his nose)
    add.lean += 0.63 * down + 0.3 * up; add.shrugL -= 0.02; add.shrugR -= 0.02;
    const sob = 0.011 * down * (1 + boost(a, 'shrugL', 1.6, 3) * Math.sin(TAU * 1.6 * t)); add.shrugL -= sob; add.shrugR -= sob; // the shoulders heave, sobbing into the cloth
    if (down > 0.7 && c.once('thud')) c.kick('bounce', -0.012);
    if (t > 0.3 && t < T - 0.7) c.arm(1, 'fanDown', 'fd', { lift: ease((t - (T - 1.2)) / 0.4) }); // the cards go down flat beside him first, and stay down till he is up again; then they come up off the cloth before they turn back to him (turned where they lay, their corners went through the table)
    c.face(up > 0.4 ? 'frown' : 'wobble', { lid: up > 0.4 ? 0.5 : 0.85, brow: -0.7, lift: up > 0.4 ? 0.35 : 0 });
  },
  // WHY: head back, the free hand on it, at the sky; then everything lets go and he hangs there
  sky(c, t, add) {
    const a = c.a, T = c.main, why = win(t, 0.1, 1.5, 0.22, 0.35), slump = win(t, 1.4, T, 0.5, 0.5);
    c.eyes(-2);
    c.aim(add, -2, { k: env(t, 0.15, T, 0.5), kb: 0, open: 0.25, pitch: -0.5 * why + 0.14 * slump });
    add.lean += -0.26 * why + 0.16 * slump; add.tilt += 0.08 * why; add.shrugL += 0.03 * why - 0.035 * slump; add.shrugR += 0.03 * why - 0.035 * slump;
    if (t > 0.04 && t < 1.5) c.arm(-1, 'headhand', 'hh');
    if (why > 0.5) { a.squeeze = 1; c.face('howl', { open: 1.0, brow: -1, lift: 0.6 }); } // a howl, not a laugh
    else c.face('frown', { lid: 0.5, brow: -0.7, lift: 0.3 });
  },
  // Deda: looks at the cards, at you, and shrugs. What can you do
  shrug(c, t, add) {
    if (c.a.count <= 24 && c.a.W && (c.room || (c.room = roomOf(c.a, c.a.W))).k < 0.8) { c.peak = [2.7, 3.6]; return EATS.table(c, t, add); } // an edge seat: down on the table instead
    const a = c.a, T = c.main, e = env(t, 0.3, T, 0.5), sh = win(t, 1.5, 3.2, 0.25, 0.4);
    if (t < 1.3) a.look('own', -1, 0.3, 0); else c.eyes(-2);
    c.aim(add, -2, { k: e, kb: 0, open: 0.3, pitch: 0.25 * win(t, 0.1, 1.3, 0.3, 0.3) - 0.12 * sh });
    add.tilt += 0.08 * sh; add.lean -= 0.1 * sh;
    add.shrugL += 0.07 * sh - 0.02; add.shrugR += 0.07 * sh - 0.02; add.hRoll += 0.16 * sh; add.lean += 0.22 * win(t, 0.1, 1.4, 0.3, 0.3) - 0.2 * sh - 0.12 * win(t, 3.0, T, 0.4, 0.5);
    if (sh > 0.1) c.arm(-1, 'shrug', 'sg');
    c.face(sh > 0.3 ? 'frown' : 'o', { open: 0.3, lift: 0.7 * sh + 0.2, brow: -0.5, lid: 0.3 });
  },
};
EATS.cold = EATS.stare; EATS.head = EATS.table; EATS.rage = EATS.stare;

// ------------------------------------------------------------------------------------------------
// the one who did it: sits back, chin up, brows going up and down, and their own flourish. Bigger and
// longer with the size; cockier (o.cocky 0..1) on a streak.
const DID_T = [0, 1.0, 1.7, 2.5, 3.4];
class Did extends Act {
  constructor(a, o) { const s = o.size || 1; super(a, o, DID_T[s] + 0.3 * (o.cocky || 0)); this.peak = [0.4, this.main - 0.4]; this.cocky = o.cocky || 0; }
  // their own flourish with the free hand
  flourish(t, add, v, e, k) {
    const a = this.a, at = this.at(v), s = this.size;
    switch (this.sty.did) {
      case 'guns': this.arm(-1, 'gun', 'fl', { at }); break;
      case 'kiss': this.arm(-1, t % 1.2 < 0.95 ? 'kiss' : 'throw', 'fl' + Math.floor(t / 1.2)); break;
      case 'clap': this.arm(-1, s >= 4 ? 'clap' : 'count', 'fl', { f: 1.0, at, beat: t * 1.6 }); break; // (the break was lost in this comment: Cica fell through into the horns, her arm sent two ways every frame) Cica: a wagged finger; the slow clap is kept for the huge one this.face('smirk', { asym: 0.9, lift: 0.3, lid: 0.3, side: this.sideOf(v) }); break; // Cica: one brow, a slow clap
      case 'horns': this.arm(-1, 'hornsUp', 'fl'); add.hPitch += 0.2 * boost(a, 'hPitch', 2.5, 3) * Math.sin(TAU * 2.5 * t) * e * (0.4 + k); break;
      case 'throw': this.arm(-1, t % 0.9 < 0.6 ? 'throw' : 'pound', 'fl' + Math.floor(t / 0.9), { f: 2.8 }); break; // Kum: the hand thrown wide, a bang on the table
      case 'fist': this.arm(-1, 'fist', 'fl', { at }); break;
      case 'tiny': this.arm(-1, 'forehead', 'fl'); this.face('smile', { lid: 0.35, lift: 0.2, low: 0.4 }); break; // Mica pushes her glasses up. That is all
      case 'nod': this.arm(-1, 'point', 'fl', { at, lazy: true }); add.hPitch += 0.12 * Math.sin(TAU * 1.2 * t) * e; break; // Baja: a slow finger and a slow nod
      case 'drum': this.arm(-1, 'cheer', 'fl', { shape: 'open', f: 24, high: 0.35, wide: 0.9 }); break; // Laki: a little wave of both... of the one free hand, by his ear
      case 'tap': this.arm(-1, 'count', 'fl', { at, beat: t * 2 }); break; // Profa: as calculated
      case 'dismiss': this.arm(-1, 'dismiss', 'fl'); break;
      case 'shrug': this.arm(-1, 'shrug', 'fl'); add.shrugL += 0.04 * e; add.shrugR += 0.04 * e; break; // Deda: who, me?
      default: this.arm(-1, 'point', 'fl', { at, jab: 0.5 });
    }
  }
  run(t, add) {
    const a = this.a, s = this.size, T = this.main, v = this.target, S = this.sty, e = env(t, 0.25, T, 0.45), k = (s - 1) / 3 + 0.3 * this.cocky;
    this.eyes(v >= 0 ? v : -2);
    this.aim(add, v, { k: ease((t - 0.04) / 0.2) * (1 - ease((t - (T - 0.4)) / 0.4)), kb: e * Math.min(1, 0.4 + k), open: 0.36, body: 0.5, pitch: -(0.1 + 0.1 * k) * e });
    const up = s >= 4 ? win(t, 0.2, 1.75, 0.3, 0.4) : 0; // huge: up out of the chair first, arms in the air
    add.lean += 0.05 * win(t, 0, 0.22, 0.08, 0.12) - (0.1 + 0.2 * k) * e * (1 - 0.8 * up); add.tilt += 0.09 * k * e * (1 - up); add.rise += 0.7 * up + (s === 3 ? 0.18 * e : 0); // sits back (the big one: up on his seat a little)
    const bro = t < 0.3 + 0.9 * (0.5 + k) ? 0.5 + 0.5 * Math.sin(TAU * 2.6 * t - 1.2) : 0.25; // the brows: up, down, up, down
    if (s >= 3 && S.lw !== 'deadpan') laugh(this, t, (0.45 + 0.3 * (s - 3)) * e, add);
    else this.face(S.lw === 'deadpan' ? 'chew' : 'smirk', { lift: bro, open: S.lw === 'deadpan' ? 0.5 + 0.5 * Math.sin(t * 7.5) : 0.5, side: this.sideOf(v), lid: 0.25, low: 0.3 });
    if (S.lw === 'deadpan' && s >= 2) { add.lean -= 0.05 * (s - 1) * e; add.tilt += 0.02 * (s - 1) * e; add.hRoll += 0.09 * (s - 1) * e * this.sideOf(v); a.nextBlink = Math.max(a.nextBlink, a.T + 0.4); } // (she gives nothing away: only further back, and the head tips over)
    if (s === 1) return; // small: only the face and the chin
    const on = t > 0.22 && t < T - 0.42; if (!on) return;
    if (up > 0.25) { // both arms up, in their own shape
      const d = S.did, sh = d === 'horns' ? 'horns' : d === 'guns' ? 'gun' : d === 'tiny' || d === 'clap' || d === 'dismiss' ? 'open' : 'fist';
      this.arm(-1, d === 'horns' ? 'hornsUp' : 'cheer', 'vu', { shape: sh, f: 10 }); if (a.count <= 24) this.arm(1, 'cheer', 'vuL', { shape: 'hold', f: 8 });
    } else if (s >= 3 && t > T * 0.6) this.arm(-1, 'chairback', 'cb'); // big: ends with the arm hung over the chair back
    else this.flourish(t, add, v, e, k);
  }
}

// ------------------------------------------------------------------------------------------------
// a stack of 7s building. ONE act per person for the whole build-up: bump(k) on every 7. Each 7 pulls
// every body closer over the table, heads rising, mouths to an o, a held breath. The one it points at
// goes the other way: back in the chair, sweating.
class Stack extends Act {
  constructor(a, o) { super(a, o, o.dur || 2.6); this.k = 0; this.kt = 0; this.lv = { x: 0 }; this.victim = !!o.victim; this.bump(o.size || 1, o.victim, o.target ?? -1); this.peak = [0.5, 1.5]; }
  bump(k, victim, target) { this.k = Math.min(6, k); this.kt = Math.max(0, this.t); this.victim = !!victim; this.target = target ?? this.target; this.dur = Math.max(this.dur, this.t + 2.6); this.ended = false; }
  run(t, add) {
    const a = this.a, k = this.k, bt = t - this.kt, out = 1 - ease((t - (this.dur - 0.35)) / 0.35);
    const dt = Math.min(0.1, Math.max(0, t - (this.pt ?? t))); this.pt = t; this.lv.x += (k - this.lv.x) * (1 - Math.exp(-dt * 6)); // the level eases to the count
    const L = this.lv.x * out, q = win(bt, 0, 0.5, 0.06, 0.4); // q: the jolt of the 7 that just landed
    const dart = (t * 0.9 + this.ph0) % 1 < 0.3 && this.target >= 0; // eyes: the pile... and whoever it is coming for
    if (this.victim) { // dread
      if (dart) a.look('own', -1, 0.3, 0); else a.look('pile', -1, 0.3, 0);
      this.aim(add, -1, { k: out, kb: 0, open: 0.45, pitch: 0.12 });
      add.lean -= 0.05 * L + 0.03 * q; add.shrugL += 0.012 * L; add.shrugR += 0.012 * L; add.z -= 0.006 * L;
      add.hYaw += 0.012 * L * Math.sin(TAU * 6.5 * t) * boost(a, 'hYaw', 6.5, 3);
      a.fx.sweat = Math.max(a.fx.sweat, 0.3 * k); a.pop = 1 + 0.05 * L;
      this.face(k >= 3 ? 'grit' : 'wobble', { lift: 0.5, brow: -0.6, lid: 0 });
      return;
    }
    if (dart) this.eyes(this.target); else a.look('pile', -1, 0.3, 0);
    this.aim(add, -1, { k: out, kb: 0, open: 0.5, pitch: 0.24 - 0.04 * L }); // heads up off the cards, onto the pile
    add.lean += (0.1 + 0.075 * L) + 0.04 * q; add.rise += clamp(0.14 * (L - 1), 0, 0.5); // closer with every 7, and up
    add.shrugL += 0.01 * L + 0.02 * q; add.shrugR += 0.01 * L + 0.02 * q; // the breath held
    if (L > 2.4) add.hYaw += 0.01 * (L - 2) * Math.sin(TAU * 7 * t) * boost(a, 'hYaw', 7, 3); // it trembles
    a.pop = 1 + 0.055 * L + 0.08 * q;
    this.face(L >= 1.5 ? 'o' : 'line', { open: 0.25 + 0.17 * L, lift: 0.22 * L + 0.2 * q, brow: -0.1 });
    const tm = a.spec.temper;
    if (tm === 'metal' && k >= 2) { const hb = Math.sin(TAU * 2.4 * t); add.hPitch += (0.1 + 0.07 * L) * boost(a, 'hPitch', 2.4, 3) * hb * out; if (k >= 3) this.arm(-1, 'hornsUp', 'hn'); } // Zile headbangs as they stack
    else if (tm === 'deadpan' && k >= 3) this.arm(-1, 'phone', 'ph'); // Seka is already filming
    else if (tm === 'twitch' && k >= 2) { add.bounce += 0.006 * L * (1 + Math.sin(TAU * 5 * t)); this.arm(-1, 'drum', 'dr'); }
    else if (k >= 3) this.arm(-1, 'grip', 'gr'); // hands on the table edge
  }
}

// ------------------------------------------------------------------------------------------------
// a diamond hunt dragging on. ONE act per watcher for the whole hunt: beat(n) on every card turned
// that is not a diamond. Every beat is bigger than the last: the level L climbs with the count through
// the sizes (about 3, 6, 10, 15) and keeps climbing after 15, when they are out of their chairs.
export const huntLevel = (n) => (n <= 3 ? 0.55 + 0.3 * n : n <= 6 ? 1.45 + 0.3 * (n - 3) : n <= 10 ? 2.35 + 0.22 * (n - 6) : n <= 15 ? 3.23 + 0.16 * (n - 10) : Math.min(5, 4.03 + 0.14 * (n - 15)));
const HUNT_N = [0, 2, 5, 9, 16];
class Hunt extends Act {
  constructor(a, o) { super(a, o, 3); this.n = 0; this.noBout = true; /* (every card turned starts the laugh afresh) */ this.bt = 0; this.lv = 0; this.nb = 0; this.ph1 = this.ph0 * TAU; this.ph00 = this.ph0; this.beat(o.n ?? HUNT_N[o.size || 1], 0); this.peak = [0.3, 1.0]; }
  beat(n, delay = 0) { this.n = n; this.L = huntLevel(n); this.kt = Math.max(0, this.t) + delay; this.nb++; this.dur = Math.max(0, this.t) + 2.6; this.ended = false; this.fresh = true;
    this.ph0 = this.ph00 - this.sty.lf * this.kt; } // the laugh breaks out afresh on every card (his own rhythm, his own phase)
  run(t, add) {
    const a = this.a, v = this.target, S = this.sty, bt = t - this.kt, out = 1 - ease((t - (this.dur - 0.5)) / 0.5);
    if (bt >= 0 && this.fresh) { this.fresh = false; const n = Math.min(24, this.n); this.kick('bounce', 0.004 + 0.0022 * n); this.kick('shrugL', 0.004 + 0.0013 * n); this.kick('shrugR', 0.004 + 0.0013 * n); } // the jolt of each card: bigger by the card
    const dt = Math.min(0.1, Math.max(0, t - (this.pt ?? t))); this.pt = t; this.lv += (this.L - this.lv) * (1 - Math.exp(-dt * 8));
    const L = this.lv * out, q = bt < 0 ? 0 : Math.exp(-bt * 3.2), s2 = ease((L - 1.4) / 0.8), s3 = ease((L - 2.4) / 0.9), s4 = ease((L - 3.3) / 0.8), s5 = clamp((L - 4) / 1, 0, 1);
    // the eyes: on the card as it turns, then on the one drawing
    if (bt >= 0 && bt < 0.45) a.look('hand', v, 0.3, 0); else this.eyes(v);
    this.aim(add, v, { k: out, kb: out * (0.4 + 0.6 * s2), open: 0.5 - 0.08 * s3, body: 0.7, pitch: 0.1 * (1 - s2) + (S.chin * 0.5 - 0.16) * s3 * (1 - 0.5 * s4) });
    // the body: in to see (small), turned and shaking (medium), thrown back (big), up out of the chair (huge and beyond)
    add.lean += 0.12 * L * (1 - s2) + 0.03 * s2 * (1 - s3) - (0.2 + 0.05 * (L - 2.4)) * s3 - 0.1 * s4 + 0.04 * q * L / 4;
    add.tilt += (0.05 + 0.03 * (L - 2.4)) * s3;
    add.rise += (0.32 + 0.14 * s5 + (a.spec.temper === 'heavy' ? 0.9 * Math.max(0, L - 4.35) : 0)) * s4 + (a.spec.temper === 'heavy' ? 0.05 * clamp(L - 1.8, 0, 1.6) : 0) /* (a big man comes up slowly, with every card) */ + 0.2 * q * L / 5;
    add.z -= 0.1 * s4 * (this.room || (this.room = roomOf(a, a.W))).k; // as they come up the chair goes back (where there is room behind them) // up out of the chair; and a surge up on every card, bigger each time
    // past the big laugh they start to rock from side to side, wider with every card
    const bq = Math.max(0, bt), sway = (0.05 * Math.max(0, L - 2.3) + 0.18 * s5) * (0.55 + 0.45 * (this.room || (this.room = roomOf(a, a.W))).k), sw = Math.sin(TAU * 1.25 * bq + this.ph1); // (every card sets the rock off again: the same start each time, his own phase)
    add.side += sway * boost(a, 'side', 1.25, 2.5) * sw; add.hRoll -= 0.5 * sway * sw; add.twist += 0.1 * s5 * boost(a, 'twist', 1.25, 2.5) * Math.cos(TAU * 1.25 * bq + this.ph1); add.bounce += 0.01 * s5 * (1 + Math.sin(TAU * 2.5 * bq + this.ph1));
    add.bounce += 0.004 * L * s4 * (a.spec.bounce || 1) * (1 + boost(a, 'bounce', 3.4, 3) * Math.sin(TAU * 3.4 * Math.max(0, bt) + this.ph1)) * 0.5 + 0.004 * L * q;
    add.hPitch -= 0.05 * q * L; // the head pops up on each card
    if (L < 1.5) { // a smirk, a snort on the card
      const u = bt * 4, on = u > 0 && u < 2 ? Math.sin(PI * (u % 1)) ** 2 : 0;
      add.bounce += 0.004 * L * on; add.hPitch += 0.03 * L * on; add.shrugL += 0.014 * L * L * burst(a, 'shrugL', 4, 2) * on; add.shrugR += 0.014 * L * L * burst(a, 'shrugR', 4, 2) * on;
      this.face('smirk', { side: this.sideOf(v), lift: 0.3 + 0.3 * q, asym: 0.4, low: 0.3 });
    } else laugh(this, t, clamp(0.44 + 0.288 * (L - 1.5), 0, 1.45) * (0.8 + 0.2 * q), add);
    a.pop = 1 + 0.035 * L * q;
    // the hands: counting along; then the table gets it on every card; then the arms go up
    const at = this.at(v), nb = this.nb, tm = a.spec.temper;
    if (tm === 'deadpan' && L >= 2.2) { this.arm(-1, 'phone', 'ph'); return; } // Seka films from the sixth card
    if (L >= 3.85) {
      const hit = bt >= 0 && bt < 0.36;
      if (tm === 'metal') this.arm(-1, 'hornsUp', 'hn');
      else if (tm === 'pedant') this.arm(-1, 'count', 'ct', { at, beat: Math.max(0, bt) * 1.5 });
      else if (hit && (S.m3 === 'pound' || S.m3 === 'slap' || S.m3 === 'patter')) this.arm(-1, S.m3 === 'pound' ? 'pound' : 'slap', 'h' + nb, { n: 1, per: 0.4, f: 2.5 });
      else this.arm(-1, 'cheer', 'up', { shape: nb % 2 ? 'fist' : 'open', f: 12 });
      if (L >= 4.2 && a.count <= 24) this.arm(1, 'cheer', 'upL', { shape: 'hold', f: 10 });
    } else if (L >= 2.75) {
      if (bt >= 0 && bt < 0.36) this.arm(-1, S.m3 === 'pound' ? 'pound' : S.m3 === 'grip' ? 'grip' : S.m3 === 'cover' ? 'cover' : S.m3 === 'clap' ? 'clap' : S.m3 === 'headhand' ? 'headhand' : 'slap', 'h' + nb, { n: 1, per: 0.4, f: 2.5 });
      else this.arm(-1, S.m2 === 'gun' ? 'gun' : 'point', 'pt', { at, jab: 1 });
    } else if (L >= 1.5 || tm === 'pedant') this.arm(-1, 'count', 'ct', { at, beat: Math.max(0, bt) * 1.5 }); // a dip of the finger on every card
  }
}

// the diamond came at last: a groan from everyone but the one drawing. The show is over
class Groan extends Act {
  constructor(a, o) { super(a, o, 1.7); this.big = o.size || 1; this.peak = [0.35, 1.1]; }
  run(t, add) {
    const a = this.a, T = this.main, e = env(t, 0.2, T, 0.5), v = this.target, tm = a.spec.temper;
    this.eyes(v);
    this.aim(add, v, { k: e, kb: e * 0.4, open: 0.45, body: 0.4, pitch: -0.3 * win(t, 0, 0.7, 0.15, 0.3) + 0.2 * win(t, 0.6, T, 0.3, 0.4) }); // the head rolls back, then hangs
    add.lean -= 0.14 * win(t, 0, 0.8, 0.2, 0.3) - 0.06 * win(t, 0.7, T, 0.3, 0.4); add.shrugL += 0.03 * win(t, 0, 0.5, 0.15, 0.2) - 0.035 * e; add.shrugR += 0.03 * win(t, 0, 0.5, 0.15, 0.2) - 0.035 * e;
    this.face(t < 0.8 ? 'open' : 'frown', { open: 0.55, brow: -0.7, lid: 0.4, lift: 0.2 });
    if (t > 0.08 && t < 1.15) this.arm(-1, tm === 'fuse' || tm === 'neat' ? 'dismiss' : tm === 'deadpan' ? 'phone' : tm === 'doze' ? 'shrug' : 'throw', 'th');
  }
}

// stalling: after a while the neighbours turn to look (1); then fingers drum and someone checks a
// wrist (2); then a slow clap (3)
class Stall extends Act {
  constructor(a, o) { super(a, o, o.size >= 3 ? 3.4 : o.size === 2 ? 2.6 : 1.8); this.peak = a.spec.temper === 'doze' && (o.size || 1) <= 2 ? null : [0.5, 1.4]; this.wr = this.rnd() < 0.5; } // (Deda nods off: no face to show)
  run(t, add) {
    const a = this.a, s = this.size, v = this.target, T = this.main, e = env(t, 0.3, T, 0.5), tm = a.spec.temper;
    if (tm === 'doze' && s <= 2) { // Deda nods off instead
      const nod = win(t, 0.2, T, 0.9, 0.25); a.sleepy = 0.85 * nod; add.hPitch += 0.4 * nod; add.lean += 0.1 * nod; add.hRoll += 0.1 * nod; this.face('o', { open: 0.25 + 0.15 * Math.sin(t * 2.2) }); a.look('own', -1, 0.3, 0.3); return;
    }
    const wrist = s === 2 && (this.wr || tm === 'pedant') && tm !== 'twitch', look = wrist ? win(t, 0.5, 1.6, 0.2, 0.25) : 0;
    if (look > 0.5) this.eyesAt(a.arms[1].out.G, 0.3); else this.eyes(v);
    this.aim(add, v, { k: e, kb: e * (s >= 3 ? 0.45 : s === 2 ? 0.7 : 0.3), open: 0.5, body: 0.6, pitch: 0.05 + 0.3 * look });
    add.hRoll += (s >= 3 ? 0.14 : 0.08) * e * this.sideOf(v); if (s >= 3) add.hPitch -= 0.08 * e; else add.lean += 0.04 * e;
    this.face(s >= 3 ? 'smirk' : 'line', { brow: s >= 3 ? 0 : 0.45, lift: s >= 3 ? 0.35 : -0.1, asym: s >= 2 ? 0.6 : 0.2, lid: 0.25, side: this.sideOf(v) });
    const come = MOVES.beckon && !wrist && (tm === 'loud' || tm === 'cocky' || tm === 'drama' || tm === 'metal'); // "come ON" (the looks partner's beckon)
    if (s === 2 && t > 0.2 && t < T - 0.4) this.arm(-1, wrist ? 'watch' : come ? 'beckon' : tm === 'fuse' ? 'tap' : 'drum', 'w');
    if (s >= 3 && t > 0.2 && t < T - 0.3) this.arm(-1, 'clap', 'cl', { f: 1.0 }); // (slower than 1 a second and moves.js clap opens far enough to put Mica's forearm in the table: the rig coder's)
  }
}

// ------------------------------------------------------------------------------------------------
// a taunt on purpose. THE INSULT is the main one (the owner, 17 Dec): a breath in, then he lets them
// have it, leaning in, the head stabbing each word, the free hand doing what that character's hand does;
// then he sits back and lets it land. A laugh and a slow clap are the lighter ones. Each is aimed at one
// player (the body turned to them, eyes on them) or, with no target (-1), played to the whole table
// (the head sweeps round it). Pointing is no taunt any more: it is the mouse over a person.
const INSULT = { fuse: 'fist', ruthless: 'wag', cocky: 'gun', heavy: 'point', neat: 'wag', twitch: 'point', pedant: 'wag', loud: 'throw', deadpan: 'dismiss', doze: 'fist', metal: 'point', drama: 'throw' };
class Taunt extends Act {
  constructor(a, o) { const k = o.kind === 'point' ? 'laugh' : o.kind || 'laugh'; super(a, o, k === 'insult' ? 2.5 : k === 'clap' ? (o.ironic === false ? 1.9 : 3.3) : 1.9); this.kind = k; this.ironic = o.ironic !== false; this.peak = k === 'insult' ? [0.5, 1.5] : [0.4, 1.3]; }
  run(t, add) {
    const a = this.a, v = this.target, k = this.kind, T = this.main, e = env(t, 0.16, T, 0.45), all = v < 0, at = this.at(v), on = t > 0.14 && t < T - 0.42;
    const sweep = all ? 0.45 * Math.sin(TAU * 0.6 * t) * e : 0; // round the table
    if (k === 'insult') {
      const tm = a.spec.temper, g = INSULT[tm] || 'point', breath = win(t, 0, 0.3, 0.1, 0.14), go = win(t, 0.24, 1.55, 0.14, 0.25), land = win(t, 1.5, T, 0.25, 0.45);
      if (all) this.eyes(-2); else this.eyes(v);
      this.aim(add, all ? -2 : v, { k: ease((t - 0.04) / 0.18) * (1 - ease((t - (T - 0.4)) / 0.4)), kb: win(t, 0.12, T, 0.3, 0.45), open: all ? 0.3 : 0.5, body: 0.9, pitch: -0.1 * breath + 0.05 * go - 0.14 * land, yaw: sweep });
      add.lean += -0.08 * breath + 0.2 * go - 0.14 * land; add.tilt += 0.05 * land; add.shrugL += 0.03 * breath; add.shrugR += 0.03 * breath;
      const word = Math.sin(TAU * 3.4 * (t - 0.24)); // every word: the head stabs, the shoulders with it
      add.hPitch += 0.1 * boost(a, 'hPitch', 3.4, 3) * word * go; add.bounce += 0.006 * (1 + word) * go; add.shrugL += 0.012 * boost(a, 'shrugL', 3.4, 4) * word * go; add.shrugR += 0.012 * boost(a, 'shrugR', 3.4, 4) * word * go;
      if (go > 0.15) {
        this.face('open', { open: 0.3 + 0.7 * Math.abs(Math.sin(TAU * 3.4 * (t - 0.24))), brow: tm === 'deadpan' ? 0 : 0.85, lift: tm === 'deadpan' ? 0.3 : 0.05, lid: tm === 'deadpan' ? 0.4 : 0 });
        if (all && g !== 'dismiss') this.arm(-1, 'throw', 'in');
        else if (g === 'wag') this.arm(-1, 'count', 'in', { at, beat: (t - 0.24) * 3.4 }); // a finger wagged at them, a dip on every word
        else if (g === 'point') this.arm(-1, 'point', 'in', { at, jab: 1 });
        else this.arm(-1, g, 'in', { at });
      } else if (land > 0.2) { // sits back; lets it land
        this.face('smirk', { lift: 0.4 + 0.4 * win(t, 1.7, 2.2, 0.1, 0.2), side: this.sideOf(v), lid: 0.3, low: 0.3 });
        if (tm === 'cocky' || a.stand > 0) this.arm(-1, 'chairback', 'cb');
      } else this.face('o', { open: 0.5, lift: 0.7 });
      return;
    }
    if (all) { this.eyes(-2); this.aim(add, -2, { k: e, kb: e * 0.5, open: 0.3, pitch: -0.1 * e, yaw: sweep }); }
    else { this.eyes(v); this.aim(add, v, { k: ease((t - 0.04) / 0.18) * (1 - ease((t - (T - 0.4)) / 0.4)), kb: win(t, 0.15, T, 0.3, 0.45), open: k === 'clap' ? 0.3 : 0.5, body: k === 'clap' ? 0.5 : 0.85, pitch: -0.06 * e }); }
    if (k === 'laugh') {
      add.lean += 0.08 * e - 0.05 * win(t, 0, 0.2, 0.08, 0.12);
      laugh(this, t, 0.85 * e, add);
      if (on) { if (all) this.arm(-1, 'slap', 'sl', { n: 3, per: 0.36 }); else this.arm(-1, this.sty.m2 === 'gun' ? 'gun' : 'point', 'pt', { at, jab: 1 }); }
    } else if (this.ironic) { // the ironic clap: slow, big, deadpan; three or four of them, a slow nod with each
      if (on) this.arm(-1, 'clap', 'cl', { f: 1.0 });
      const dead = a.spec.temper === 'deadpan' || a.spec.temper === 'neat' || a.spec.temper === 'ruthless';
      this.face(dead ? 'line' : 'smirk', { lift: dead ? 0.1 : 0.5, asym: 0.8, lid: 0.45, side: this.sideOf(v) }); a.nextBlink = Math.max(a.nextBlink, a.T + 0.5);
      add.hRoll += 0.13 * e * (all ? 1 : this.sideOf(v)); add.hPitch -= 0.1 * e; add.lean += 0.05 * e;
      add.hPitch += 0.09 * Math.sin(TAU * 1.0 * t - 0.6) * e; // the nod
    } else { // meant: quick and lively, a grin, bouncing with it
      if (on) this.arm(-1, 'clap', 'cl', { f: 3.0 });
      this.face('smile', { lift: 0.7, low: 0.5, open: 0.6 }); add.lean += 0.1 * e;
      add.bounce += 0.008 * (1 + Math.sin(TAU * 3 * t) * boost(a, 'bounce', 3, 3)) * e; add.hPitch += 0.06 * Math.sin(TAU * 3 * t) * boost(a, 'hPitch', 3, 2) * e;
    }
  }
}
// answering a taunt: a look and a gesture of their own, after a beat
const ANSWER = { fuse: 'fist', cocky: 'dismiss', ruthless: 'stare', heavy: 'slow', neat: 'brow', twitch: 'cover', pedant: 'tap', loud: 'throw', deadpan: 'roll', doze: 'shrug', metal: 'horns', drama: 'kiss' };
class Answer extends Act {
  constructor(a, o) { super(a, o, 1.6); this.t -= 0.38; this.g = ANSWER[a.spec.temper] || 'dismiss'; this.peak = [0.4, 1.1]; }
  run(t, add) {
    const a = this.a, v = this.target, T = this.main, e = env(t, 0.18, T, 0.45), g = this.g, at = this.at(v), on = t > 0.2 && t < T - 0.4;
    if (g === 'roll' && t < 0.9) this.eyesAt(a.k.hc.clone().add({ x: 0.4 * Math.cos(t * 3.5), y: 0.9, z: 0 }), 0.2); else this.eyes(v);
    this.aim(add, v, { k: e, kb: e * 0.6, open: 0.5, body: 0.6, pitch: g === 'stare' ? 0.14 : -0.04 });
    const m = { fist: 'fist', dismiss: 'dismiss', throw: 'throw', shrug: 'shrug', horns: 'hornsUp', kiss: 'kiss', tap: 'tap', cover: 'cover' }[g];
    if (m && on) this.arm(-1, m, 'a', { at });
    if (g === 'fist' || g === 'throw') { this.face('grit', { brow: 0.9 }); add.lean += 0.1 * e; }
    else if (g === 'stare' || g === 'slow') { this.face('pressed', { brow: 0.6, lid: 0.35 }); add.hPitch += 0.06 * Math.sin(TAU * 0.9 * t) * e; }
    else if (g === 'brow' || g === 'roll') this.face(g === 'roll' ? 'chew' : 'pressed', { asym: 0.9, lift: 0.2, lid: 0.3, open: 0.5 + 0.5 * Math.sin(t * 7.5) });
    else if (g === 'cover') laugh(this, t, 0.5 * e, add);
    else this.face('smirk', { lift: 0.5, side: this.sideOf(v), asym: 0.4 });
  }
}

// HE HAS JUST BEEN INSULTED (the owner: "bots should react more sad or insulted"). Four ways, picked per
// character by the director and varied: hurt, offended, drama (pretend-wounded), sulk. o.big: the second
// one inside ten seconds lands harder. Starts a beat into the insult, lasts 2.6 s (3.2 big).
export const INSULTED = { fuse: ['offended', 'sulk'], ruthless: ['offended', 'sulk'], cocky: ['drama', 'offended'], heavy: ['hurt', 'sulk'], neat: ['offended', 'sulk'], twitch: ['hurt', 'drama'], pedant: ['offended', 'hurt'], loud: ['drama', 'offended'], deadpan: ['sulk', 'offended'], doze: ['hurt', 'sulk'], metal: ['sulk', 'hurt'], drama: ['drama', 'hurt'] };
class Insulted extends Act {
  constructor(a, o) { const big = o.big || o.size >= 2; super(a, o, big ? 3.2 : 2.6); this.big = big ? 1 : 0; this.mode = o.mode || (INSULTED[a.spec.temper] || ['hurt'])[0]; if (o.delay === undefined) this.t -= 0.45; this.peak = this.mode === 'offended' ? [0.5, 1.6] : [0.9, 2.0]; }
  run(t, add) {
    const a = this.a, v = this.target, T = this.main, e = env(t, 0.2, T, 0.5), k = 1 + 0.45 * this.big, m = this.mode, sd = this.sideOf(v);
    const flinch = win(t, 0, 0.4, 0.06, 0.25); // it lands: a small flinch first, whatever comes after
    add.lean -= 0.08 * flinch; add.shrugL += 0.03 * flinch; add.shrugR += 0.03 * flinch;
    if (m === 'hurt') { // lower lip out, eyes down on his cards, shoulders dropped, a sniff; then one look up at him
      const up = win(t, T - 1.0, T, 0.25, 0.4), sn = (u) => (u > 0 && u < 1 ? Math.sin(PI * u) ** 2 : 0), sniff = sn((t - 1.0) * 3.2) + sn((t - 1.75) * 3.2) * (0.6 + 0.4 * this.big);
      if (up > 0.5) this.eyes(v); else a.look('own', -1, 0.3, 0);
      this.aim(add, -2, { k: e, kb: e * 0.5, open: 0.3, body: 0.3, pitch: 0.3 * k * (1 - up) * e + 0.05, yaw: -0.25 * sd * e * (1 - up) });
      add.lean += 0.12 * k * e; add.shrugL -= 0.04 * k * e; add.shrugR -= 0.04 * k * e; add.hRoll += 0.1 * sd * e;
      add.shrugL += 0.03 * burst(a, 'shrugL', 3.2, 1) * sniff; add.shrugR += 0.03 * burst(a, 'shrugR', 3.2, 1) * sniff; add.hPitch -= 0.07 * sniff;
      this.face(up > 0.5 ? 'wobble' : 'pout', { brow: -0.9, lift: 0.35, lid: 0.25, low: 0.75, open: 0.4 }); // the lower lip out (the face artist's pout)
      if (this.big) { a.fx.tears = Math.max(a.fx.tears, 0.7); if (t > 1.0 && t < 2.3) this.arm(-1, 'dab', 'db'); }
    } else if (m === 'offended') { // the head jerks back, a hand to the chest, mouth open in outrage; then the glare
      const jerk = win(t, 0.05, 1.3, 0.1, 0.35), glare = win(t, 1.1, T, 0.25, 0.45);
      this.eyes(v);
      this.aim(add, v, { k: e, kb: e * 0.8, open: 0.42, body: 0.7, pitch: -0.2 * k * jerk + 0.1 * glare });
      add.lean += -0.22 * k * jerk + 0.14 * k * glare; add.tilt += 0.05 * k * jerk; add.shrugL += 0.03 * jerk; add.shrugR += 0.03 * jerk;
      if (t > 0.12 && t < 1.5) this.arm(-1, 'chest', 'ch'); else if (this.big && glare > 0.3 && t < T - 0.4) this.arm(-1, 'fist', 'fs', { at: this.at(v) });
      if (glare < 0.5) { a.pop = 1 + 0.2 * jerk; this.face('open', { open: 0.75 + 0.2 * Math.sin(t * 9), lift: 0.9, brow: -0.2 }); }
      else { this.face(a.spec.temper === 'fuse' ? 'grit' : 'pressed', { brow: 0.95, lid: 0.3, lift: -0.2 }); if (a.spec.temper === 'fuse') a.fx.steam = Math.max(a.fx.steam, 0.5 + 0.4 * this.big); }
    } else if (m === 'drama') { // pretend-wounded: the back of the hand to the forehead, back in the chair; one eye checks who is watching
      const sw = win(t, 0.1, T - 0.5, 0.3, 0.4), peek = win(t, 1.5, 2.1, 0.12, 0.2);
      this.eyes(peek > 0.5 ? v : -2);
      this.aim(add, -2, { k: e, kb: e * 0.4, open: 0.3, body: 0.3, pitch: -0.3 * k * sw, yaw: -0.2 * sd * sw });
      add.lean -= 0.26 * k * sw; add.tilt += 0.08 * k * sw; add.hRoll -= 0.14 * sd * sw;
      if (t > 0.1 && t < T - 0.5) this.arm(-1, 'forehead', 'fh');
      a.squeeze = peek > 0.5 ? 0 : sw > 0.5 ? 1 : 0;
      this.face(peek > 0.5 ? 'pressed' : 'wobble', { brow: -0.9, lift: 0.5, lid: peek > 0.5 ? 0.55 : 0.2, asym: peek > 0.5 ? 0.9 : 0, open: 0.6 });
    } else { // sulk: the arm folded, turned away from him, chin up; one side-eye back
      const sl = win(t, 0.15, T, 0.35, 0.5), back = win(t, 1.6, 2.2, 0.15, 0.25);
      if (back > 0.5) this.eyes(v); else this.eyesAt(this.away(sd), 0.3);
      this.aim(add, -2, { k: e, kb: 0, open: 0.3, pitch: -0.12 * sl, yaw: -0.42 * sd * sl * (1 - 0.4 * back) });
      add.twist -= 0.3 * k * sd * sl; add.lean -= 0.1 * sl; add.shrugL += 0.025 * sl; add.shrugR += 0.025 * sl; add.hRoll -= 0.06 * sd * sl;
      const hand = MOVES.talkHand && (a.spec.temper === 'cocky' || a.spec.temper === 'deadpan' || a.spec.temper === 'neat'); // talk to the hand first
      if (hand && t > 0.15 && t < 1.5) this.arm(-1, 'talkHand', 'th', { at: this.at(v) }); else if (t > 0.2 && t < T - 0.4) this.arm(-1, 'cross', 'cr');
      this.face(this.big ? 'frown' : 'pressed', { brow: 0.6, lid: back > 0.5 ? 0.3 : 0.6, lift: 0.1, low: 0.3, side: -sd });
      if (this.big && sl > 0.5) add.hPitch -= 0.06; // nose in the air
    }
  }
  away(sd) { const a = this.a, p = this._aw || (this._aw = a.k.hc.clone()), e = a.seatM.elements; p.copy(a.k.hc); p.x += (-sd * e[0] + e[8]) * 1.2; p.z += (-sd * e[2] + e[10]) * 1.2; p.y += 0.25; return p; }
}
// someone clapped AT him. Ironic (he has just eaten cards: the engine says so): he knows what it means:
// a glare, an eye-roll, a flat "very funny", a wave of the hand; bigger if he is still eating. Meant:
// he takes it: a bow from the chair, a fist in the air, the chest out.
const CLAPPED = { fuse: 'glare', ruthless: 'flat', cocky: 'wave', heavy: 'flat', neat: 'roll', twitch: 'roll', pedant: 'glare', loud: 'wave', deadpan: 'roll', doze: 'wave', metal: 'glare', drama: 'roll' };
const PROUD = { cocky: 'fist', loud: 'fist', metal: 'fist', twitch: 'fist', drama: 'bow', neat: 'bow', pedant: 'bow', doze: 'bow' };
class Clapped extends Act {
  constructor(a, o) { super(a, o, o.ironic === false ? 2.2 : 2.3 + 0.5 * (o.big ? 1 : 0)); this.ironic = o.ironic !== false; this.big = o.big ? 1 : 0; this.g = o.mode || (this.ironic ? CLAPPED[a.spec.temper] || 'glare' : PROUD[a.spec.temper] || 'chest'); if (o.delay === undefined) this.t -= 0.5; this.peak = [0.5, 1.5]; }
  run(t, add) {
    const a = this.a, v = this.target, T = this.main, e = env(t, 0.2, T, 0.5), g = this.g, sd = this.sideOf(v), k = 1 + 0.5 * this.big, on = t > 0.25 && t < T - 0.45;
    if (!this.ironic) { // proud
      this.eyes(t < 0.9 ? v : -2);
      const bow = g === 'bow' ? win(t, 0.3, 1.5, 0.3, 0.35) : 0;
      this.aim(add, v, { k: e, kb: e * 0.5, open: 0.4, body: 0.4, pitch: -0.14 * e * (1 - bow) + 0.45 * bow });
      add.lean += 0.34 * bow - 0.12 * e * (1 - bow); add.shrugL += 0.02 * e; add.shrugR += 0.02 * e;
      if (g === 'bow') { if (on && bow > 0.2) this.arm(-1, 'chest', 'ch'); }
      else if (g === 'fist') { if (on) this.arm(-1, 'cheer', 'ch', { shape: 'fist', f: 9, high: 0.6 }); add.bounce += 0.01 * e; }
      else add.lean -= 0.08 * e; // chest out, chin up
      this.face('smile', { lift: 0.6, low: 0.5, lid: 0.2 });
      return;
    }
    if (g === 'roll' && t > 0.2 && t < 1.2) { const u = (t - 0.2) / 1.0, p = this._rp || (this._rp = a.k.hc.clone()), W = a.W; p.copy(W ? W.cam : a.k.hc); p.x += Math.cos(PI * (0.1 + 0.8 * u)) * 0.9; p.y += 1.1 * Math.sin(PI * (0.1 + 0.8 * u)) + 0.2; this.eyesAt(p, 0.2); } else this.eyes(v);
    this.aim(add, v, { k: e, kb: e * (g === 'glare' ? 0.8 : 0.4), open: 0.42, body: 0.6, pitch: g === 'glare' ? 0.12 * k : g === 'roll' ? -0.1 * win(t, 0.2, 1.2, 0.2, 0.3) : 0.04 });
    add.lean += (g === 'glare' ? 0.14 : -0.06) * k * e; add.shrugL -= 0.02 * e; add.shrugR -= 0.02 * e; add.hRoll += 0.08 * sd * e;
    if (g === 'wave' && on) this.arm(-1, 'dismiss', 'dm'); else if (g === 'glare' && this.big && on) this.arm(-1, 'grip', 'gr');
    if (g === 'flat') { a.nextBlink = Math.max(a.nextBlink, a.T + 0.5); add.hPitch += 0.07 * Math.sin(TAU * 0.6 * t) * e; } // a slow nod: very funny
    this.face(g === 'glare' ? (a.spec.temper === 'fuse' ? 'grit' : 'pressed') : g === 'flat' ? 'line' : g === 'roll' ? 'pressed' : 'frown', { brow: g === 'glare' ? 0.9 : g === 'flat' ? 0.2 : 0.4, lid: g === 'glare' ? 0.3 : 0.5, lift: g === 'roll' ? 0.4 : -0.1, asym: g === 'flat' ? 0.5 : 0 });
    if (this.big && a.spec.temper === 'fuse') a.fx.steam = Math.max(a.fx.steam, 0.6);
  }
}
// nodding along with someone's applause for a third person: a look, a smile, two nods
class NodAlong extends Act {
  constructor(a, o) { super(a, o, 1.6); this.peak = [0.4, 1.1]; }
  run(t, add) { const a = this.a, v = this.target, e = env(t, 0.2, this.main, 0.4); this.eyes(v); this.aim(add, v, { k: e, kb: e * 0.3, open: 0.45, body: 0.4, pitch: 0.02 }); add.hPitch += 0.1 * Math.sin(TAU * 1.6 * (t - 0.2)) * burst(a, 'hPitch', 1.6, 2) * 0.6 * e; this.face('smile', { lift: 0.5, low: 0.4 }); }
}

// pointing at someone, held: a clear point first, a lazy one after a couple of seconds. The pointer sells
// it (the fun round): a pull back, then he leans in, head and eyes locked on the target, the fan hand down
// toward the table. A POINT DUEL: when the one he points at points back at him, both lean in, more and
// more, faces pushing closer
class Point extends Act {
  constructor(a, o) { super(a, o, o.dur || 30); this.peak = [0.4, 1.4]; this.duel = 0; }
  run(t, add) {
    const a = this.a, v = this.target, W = a.W, o = W && v >= 0 && v !== W.you ? W.actors[v] : null;
    const back = o && o.act && o.act.tag === 'pointAnswer' && o.act.mode === 'pointBack' && o.act.target === a.seat && !o.act.ended;
    this.duel = back ? Math.min(1, this.duel + 1 / 120 * 0.8) : Math.max(0, this.duel - 1 / 60);
    const d = ease(this.duel), lazy = t > 2.2 && d < 0.1, e = env(t, 0.2, this.dur, 0.3) * (lazy ? 0.6 : 1);
    this.eyes(v); this.aim(add, v, { k: e, kb: e, open: 0.55 + 0.1 * d, body: lazy ? 0.5 : 0.9, pitch: 0.04 * d });
    add.lean += (lazy ? 0.06 : 0.14) * e - 0.06 * win(t, 0, 0.2, 0.07, 0.12) + 0.14 * d; add.shrugR += 0.02 * e;
    if (this.lowering) { a.fanLower = 0; return; } // the point is over: the hand goes home, the head lingers a moment (reactions.point)
    a.fanLower = (lazy ? 0.2 : 0.55) * e; // the other hand goes down toward the table
    this.arm(-1, 'point', 'pt', { at: this.at(v), lazy, jab: lazy ? 0 : 0.5 + 0.5 * d });
    if (d > 0.2) this.face('open', { open: 0.3 + 0.6 * Math.abs(Math.sin(TAU * 3 * t)), brow: 0.9, lift: 0.1 }); // you! no, YOU!
    else if (!lazy) this.face('smirk', { lift: 0.4, side: this.sideOf(v) });
  }
  release() { this.a.fanLower = 0; super.release(); }
}

// the viewer just got hit: every head turns to him, one beat of the table leaning in at him
class HitYou extends Act {
  constructor(a, o) { super(a, o, 1.1); this.t = -this.rnd() * 0.12; this.peak = [0.2, 0.7]; }
  run(t, add) { const a = this.a, e = env(t, 0.12, this.dur, 0.5); this.eyes(-2); this.aim(add, -2, { k: e, kb: e * 0.5, open: 0.2, body: 0.6, pitch: 0 }); add.lean += 0.26 * e; a.pop = 1 + 0.25 * e; this.face('o', { open: 0.7, lift: 0.8 }); }
}

// POSLEDNJA KARTA: one finger up, mouth open, brows up
class LastCard extends Act {
  constructor(a, o) { super(a, o, 1.4); this.peak = [0.3, 1.0]; }
  run(t, add) { const e = env(t, 0.15, this.dur, 0.4); this.eyes(-2); this.aim(add, -2, { k: e, kb: 0, open: 0.4, pitch: -0.1 }); if (t < this.dur - 0.35) { if (MOVES.fingerUp) this.arm(-1, 'fingerUp', 'u'); else this.arm(-1, 'cheer', 'u', { shape: 'point', f: 0 }); } this.face('open', { open: 0.5 + 0.4 * Math.sin(t * 12), lift: 0.9 }); add.lean += 0.05 * e; }
}

// the round's winner celebrates, each in their own way (bigger on a streak); the others take it
class Win extends Act {
  constructor(a, o) { super(a, o, o.dur || 6); this.cocky = Math.min(1, (o.streak || 0) / 3); this.peak = [0.6, 2.4]; }
  run(t, add) {
    const a = this.a, tm = a.spec.temper, T = this.dur, e = env(t, 0.25, T, 0.7), c = this.cocky, up = win(t, 0.15, 2.6 + c, 0.3, 0.5);
    this.eyes(-2); this.aim(add, -2, { k: e, kb: e * 0.5, open: 0.3, body: 0.5, pitch: -0.14 * e, yaw: 0.35 * Math.sin(TAU * 0.45 * t) * e }); // to the whole table
    laugh(this, t, (0.95 + 0.25 * c) * e, add);
    add.rise += (0.6 + 0.4 * c) * up; add.lean -= 0.12 * e * (1 - up); add.bounce += 0.012 * up * (1 + Math.sin(TAU * 2.6 * t) * boost(a, 'bounce', 2.6, 2));
    const m = tm === 'metal' ? 'hornsUp' : tm === 'cocky' ? (t % 3 < 1.6 ? 'gun' : 'chairback') : tm === 'drama' ? 'kiss' : tm === 'loud' ? 'hug' : tm === 'neat' ? 'dismiss' : tm === 'deadpan' ? 'phone' : tm === 'pedant' ? 'count' : 'cheer';
    if (t < T - 0.5) this.arm(-1, m, 'w' + m, { at: a.W ? a.W.cam : null, shape: 'fist', f: 9, beat: t * 2 });
    if (t < 2.6 + c && a.count <= 24) this.arm(1, 'cheer', 'uL', { shape: 'hold', f: 8 });
    if (tm === 'metal') add.hPitch += 0.3 * boost(a, 'hPitch', 2.5, 3) * Math.sin(TAU * 2.5 * t) * up;
  }
}
const LOSE = { fuse: 'dismiss', loud: 'throw', drama: 'headhand', neat: 'clap', doze: 'shrug', twitch: 'face' };
class Lose extends Act {
  constructor(a, o) { super(a, o, o.dur || 5); this.m = this.rnd() < 0.5 ? 'frown' : 'pressed'; this.peak = [0.8, 2.0]; }
  run(t, add) {
    const a = this.a, T = this.dur, e = env(t, 0.4, T, 0.6), v = this.target, g = LOSE[a.spec.temper];
    this.eyes(v); this.aim(add, v, { k: e, kb: e * 0.4, open: 0.45, body: 0.4, pitch: 0.2 * win(t, 0, 1.2, 0.3, 0.4) + 0.06 });
    add.lean += 0.08 * e - 0.1 * win(t, 1.2, T, 0.5, 0.6); add.shrugL -= 0.03 * e; add.shrugR -= 0.03 * e;
    this.face(this.m, { brow: g === 'dismiss' ? 0.7 : -0.4, lid: 0.3, asym: g === 'clap' ? 0.8 : 0 });
    if (g && t > 0.9 && t < Math.min(T - 0.5, 2.9)) this.arm(-1, g, 'g', { f: 0.8 });
  }
}

// standing, between events (the director plays these now and then): the leader's little show, the last
// one's worry
class Cocky extends Act {
  constructor(a, o) { super(a, o, 3.2 + (o.size || 1) * 0.4); this.peak = [0.8, 2.2]; }
  run(t, add) {
    const a = this.a, T = this.dur, e = env(t, 0.5, T, 0.7), v = this.target, k = 0.6 + 0.2 * this.size;
    this.eyes(v >= 0 ? v : -2); this.aim(add, v, { k: e, kb: e * 0.5, open: 0.45, body: 0.4, pitch: -0.14 * k * e });
    add.lean -= 0.14 * k * e; add.tilt += 0.05 * k * e; add.hRoll += 0.07 * e * this.sideOf(v);
    a.nextBlink = Math.max(a.nextBlink, a.T + 0.4);
    this.face('smirk', { lid: 0.42, lift: 0.3 + 0.4 * win(t % 1.4, 0.2, 0.7, 0.12, 0.2), low: 0.3, side: this.sideOf(v), asym: 0.3 });
    if (t > 0.3 && t < T - 0.6) this.arm(-1, 'chairback', 'cb');
  }
}
class Fret extends Act {
  constructor(a, o) { super(a, o, 2.6); this.peak = [0.5, 1.8]; }
  run(t, add) {
    const a = this.a, T = this.dur, e = env(t, 0.4, T, 0.6), W = a.W;
    const g = Math.floor(t / 0.42) % 3; // quick glances: one neighbour, own cards, the other
    if (g === 1) a.look('own', -1, 0.3, 0); else this.eyes(W ? (a.seat + (g ? 1 : a.n - 1)) % a.n : -1);
    this.aim(add, -1, { k: e, kb: 0, open: 0.5, pitch: 0.2, yaw: 0.22 * (g - 1) * e });
    add.lean += 0.1 * e; add.shrugL += 0.025 * e; add.shrugR += 0.025 * e;
    this.face('frown', { brow: -0.5, lid: 0.1, lift: 0.3 });
    if (t > 0.3 && t < T - 0.5) this.arm(-1, 'drum', 'dr');
  }
}

export const ACTS = {
  watch: { sizes: [1, 2, 3, 4], make: (a, o) => new Watch(a, o) },
  eat: { sizes: [1, 2, 3, 4], make: (a, o) => new Eat(a, o) },
  eatStare: { sizes: [4], make: (a, o) => new Eat(a, { ...o, mode: 'stare' }) },
  eatHead: { sizes: [4], make: (a, o) => new Eat(a, { ...o, mode: 'table' }) },
  eatSky: { sizes: [4], make: (a, o) => new Eat(a, { ...o, mode: 'sky' }) },
  did: { sizes: [1, 2, 3, 4], make: (a, o) => new Did(a, o) },
  stack: { sizes: [1, 2, 3, 4], make: (a, o) => new Stack(a, o) },
  stackVictim: { sizes: [2, 4], make: (a, o) => new Stack(a, { ...o, victim: true }) },
  hunt: { sizes: [1, 2, 3, 4], make: (a, o) => new Hunt(a, o) },
  huntLong: { sizes: [4], make: (a, o) => new Hunt(a, { ...o, n: 24 }) },
  groan: { sizes: [1], make: (a, o) => new Groan(a, o) },
  stall: { sizes: [1, 2, 3], make: (a, o) => new Stall(a, o) },
  taunt: { sizes: [1], make: (a, o) => new Taunt(a, o) },
  tauntInsult: { sizes: [1], make: (a, o) => new Taunt(a, { ...o, kind: 'insult' }) },
  tauntClap: { sizes: [1], make: (a, o) => new Taunt(a, { ...o, kind: 'clap' }) },
  tauntGeneral: { sizes: [1], make: (a, o) => new Taunt(a, { ...o, target: -1 }) },
  tauntInsultAll: { sizes: [1], make: (a, o) => new Taunt(a, { ...o, kind: 'insult', target: -1 }) },
  tauntClapAll: { sizes: [1], make: (a, o) => new Taunt(a, { ...o, kind: 'clap', target: -1 }) },
  answer: { sizes: [1], make: (a, o) => new Answer(a, o) },
  insulted: { sizes: [1, 2], make: (a, o) => new Insulted(a, o) },
  insultedOffended: { sizes: [1, 2], make: (a, o) => new Insulted(a, { ...o, mode: 'offended' }) },
  insultedDrama: { sizes: [1, 2], make: (a, o) => new Insulted(a, { ...o, mode: 'drama' }) },
  insultedSulk: { sizes: [1, 2], make: (a, o) => new Insulted(a, { ...o, mode: 'sulk' }) },
  insultedHurt: { sizes: [1, 2], make: (a, o) => new Insulted(a, { ...o, mode: 'hurt' }) },
  clapped: { sizes: [1], make: (a, o) => new Clapped(a, o) },
  clappedBig: { sizes: [1], make: (a, o) => new Clapped(a, { ...o, big: true }) },
  clappedProud: { sizes: [1], make: (a, o) => new Clapped(a, { ...o, ironic: false }) },
  clappedBow: { sizes: [1], make: (a, o) => new Clapped(a, { ...o, ironic: false, mode: 'bow' }) },
  clappedFist: { sizes: [1], make: (a, o) => new Clapped(a, { ...o, ironic: false, mode: 'fist' }) },
  tauntClapMeant: { sizes: [1], make: (a, o) => new Taunt(a, { ...o, kind: 'clap', ironic: false }) },
  nodAlong: { sizes: [1], make: (a, o) => new NodAlong(a, o) },
  point: { sizes: [1], make: (a, o) => new Point(a, { ...o, dur: o.dur || 4 }) },
  hitYou: { sizes: [1], make: (a, o) => new HitYou(a, o) },
  lastcard: { sizes: [1], make: (a, o) => new LastCard(a, o) },
  win: { sizes: [1], make: (a, o) => new Win(a, { ...o, dur: o.dur || 4 }) },
  lose: { sizes: [1], make: (a, o) => new Lose(a, { ...o, dur: o.dur || 3 }) },
  cocky: { sizes: [1, 3], make: (a, o) => new Cocky(a, o) },
  fret: { sizes: [1], make: (a, o) => new Fret(a, o) },
};
export const isAct = (act, name) => !!act && (act.tag === name || act.constructor === ({ stack: Stack, hunt: Hunt, point: Point, watch: Watch, eat: Eat, did: Did, cocky: Cocky, fret: Fret }[name]));
export { Act };   // (view/small-life.js: a sneeze, a hiccup)
// the fun round's acts (fun-acts.js), built on this file's base class
const FUN = funActs({ Act, laugh, win, env, ease, clamp, TAU });
for (const k in FUN.NEW) if (!ACTS[k]) ACTS[k] = FUN.NEW[k];
export const PROP_ACTS = FUN.PROPS, FUN_ACTS = Object.keys(FUN.NEW);
// the gimmicks' acts (gimmick-acts.js): what a friend's or a bot's click on a prop looks like on the other screens
export const GIM_ACTS = gimmickActs({ Act, env, ease, clamp, TAU, laugh }).SPECIAL;
const GRIP_MOVES = new Set(['swig', 'pour', 'toast', 'show', 'bowlToss', 'dangle', 'tipUp', 'reachTo', 'chipEat', 'phone']);
export const ACT_KIT = { Act, env, ease, clamp };   // (the play round: play-acts.js builds on the same base)
