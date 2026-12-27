// WHACK-A-MOLE as numbers (pure: test/house-coin-whack.mjs). The look and the hammer: look.js; how it lies in the hand: grip.js.
// Forty-five seconds, eight holes. Everything that will come up is a sum of the round's number, so only its start and every blow go over the line. A blow is a point. Three kinds:
//   krtica  a mole. One blow
//   lonac   a mole with a pot on its head: the first blow sends the pot flying, the second one is for the mole
//   jez     a hedgehog. Nobody hits it twice: it stays on the hammer by its needles, and till it lets go there is nothing to hit with. The punishment is seen, not written
// A round is begun by hitting the one mole that sits up and waits. A blow on bare wood bounces, higher each time running: more and more lost for who hammers without looking.
// HONEST: whom he hits is judged by the picture he saw when he clicked (`shown`), and a mole that is up by the time the hammer lands counts too; a hedgehog he could not have seen never does.
import { put, ROWS } from '../../punch.js';
export { ROWS };
// LEN: s of a round; GAP: s between two that come up, at the start and at the end; UP: s one stays up, start and end; HOG, POT: how many of them; WOOD: s lost by a blow on wood, by the second, the third running; STUCK: by one on a hedgehog
export const WHACK = { LEN: 45, GAP: [0.95, 0.42], UP: [1.6, 0.82], HOG: 0.2, POT: 0.18, WOOD: [0.34, 0.6, 0.95], STUCK: 1.15 };
const AGAIN = 0.15, FALL = 0.06, RISE = 0.11, SINK = 0.15, SEEN = 0.3, REACH = 0.135, MORE = 0.6;     // s till the next blow; s the hammer needs down; up and down; how far up it can be hit; m round a hole; s a mole stays once its pot is gone
export const HOLES = [[-0.3, 0.25], [0, 0.25], [0.3, 0.25], [-0.165, 0.045], [0.165, 0.045], [-0.3, -0.16], [0, -0.16], [0.3, -0.16]], WAITS = 1, FIELD = [-0.42, -0.24, 0.42, 0.36];
export const holeAt = (x, z) => { let b = -1, d = REACH; HOLES.forEach((h, i) => { const q = Math.hypot(x - h[0], z - h[1]); if (q < d) { d = q; b = i; } }); return b; };
const rng = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }, mix = (a, u) => a[0] + (a[1] - a[0]) * u;
const PLANS = new Map();
// who comes up when: [{ h hole, t, up s, k 'mole' | 'pot' | 'hog' }]
export function plan(seed) {
  let L = PLANS.get(seed); if (L) return L; L = []; const r = rng(seed), free = HOLES.map(() => 0); let t = 0.7, hog = 0, last = -1;
  while (t < WHACK.LEN - 0.5) { const u = t / WHACK.LEN, a = r(), up = mix(WHACK.UP, u) * (0.88 + 0.24 * r()), k = u > 0.09 && hog > 1 && a < WHACK.HOG * 1.35 ? 'hog' : u > 0.27 && a > 1 - WHACK.POT * 1.35 ? 'pot' : 'mole', C = HOLES.map((_, i) => i).filter((i) => i !== last && free[i] + (k === 'hog' ? 0.8 : 0.45) < t); if (C.length) { const h = C[(r() * C.length) | 0]; L.push({ h, t, up, k }); free[h] = t + up + SINK + (k === 'pot' ? MORE : 0); last = h; hog = k === 'hog' ? 0 : hog + 1; } t += mix(WHACK.GAP, u) * (0.75 + 0.5 * r()); }
  if (PLANS.size > 8) PLANS.clear(); PLANS.set(seed, L); return L;
}
const ease = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
// how far up it is (0..1) at t s of the round; b: its blows [when, ...]
export function heightOf(q, t, b) { const pot = q.k === 'pot', n = b ? b.length : 0; if (n && (!pot || n > 1)) { const w = t - b[n - 1]; return w < 0.22 ? 0.55 : 0.55 * (1 - ease((w - 0.22) / 0.16)); } const end = Math.max(q.t + q.up, pot && n ? b[0] + MORE : 0); return t < q.t ? 0 : t < end ? ease((t - q.t) / RISE) : 1 - ease((t - end) / SINK); }
export const downed = (q, b) => !!b && b.length >= (q.k === 'pot' ? 2 : 1);

// ONE MAN'S ROUND on his own page
export class Round {
  constructor() { this.st = 'wait'; this.t = 0; this.got = 0; this.seed = 0; this.hits = {}; this.next = 0; this.T = 0; this.swing = null; this.stuck = 0; this.wood = 0; this.shown = {}; }
  get plan() { return this.st === 'wait' ? [] : plan(this.seed); }
  begin(seed) { this.st = 'run'; this.seed = seed; this.t = 0; this.got = 0; this.hits = {}; this.shown = {}; }
  height(i) { return heightOf(this.plan[i], this.t, this.hits[i]); }
  // the picture has been made: who is up in it
  drawn() { this.shown = {}; if (this.st === 'run') this.plan.forEach((q, i) => { if (q.t < this.t && q.t + q.up + 1.2 > this.t && !downed(q, this.hits[i])) { const h = this.height(i); if (h >= SEEN) this.shown[q.h] = i; } }); }
  get ready() { return !this.swing && this.T >= this.next; }
  // he clicks with the hammer over x z
  strike(x, z) { if (!this.ready) return false; const h = holeAt(x, z); this.swing = { h, x, z, at: this.T + FALL, i: this.st === 'run' && h >= 0 && this.shown[h] != null ? this.shown[h] : -1, wait: this.st === 'wait' && h === WAITS }; return true; }
  // -> what to tell the others when a hammer lands or the round is over, or null
  step(dt, seed = 1) {
    dt = Math.min(dt, 0.1); this.T += dt; if (this.st !== 'wait') this.t += dt; const w = this.swing;
    if (w && this.T >= w.at) { this.swing = null;
      if (w.wait) { this.begin(seed); this.next = this.T + AGAIN; return { k: 'go', seed }; }
      let i = w.i; if (i < 0 && this.st === 'run' && w.h >= 0) i = this.plan.findIndex((q, j) => q.h === w.h && q.k !== 'hog' && q.t < this.t && !downed(q, this.hits[j]) && this.height(j) >= SEEN);
      if (i < 0) { this.next = this.T + WHACK.WOOD[this.st === 'run' ? Math.min(this.wood++, 2) : 0]; return { k: 'hit', i: -1, x: w.x, z: w.z }; }
      this.wood = 0; const q = this.plan[i], a = Math.round(this.t * 1000) / 1000; (this.hits[i] || (this.hits[i] = [])).push(a); if (q.k === 'hog') { this.stuck = this.T + WHACK.STUCK; this.next = this.stuck; } else { this.got++; this.next = this.T + AGAIN; } return { k: 'hit', i, a, x: w.x, z: w.z }; }
    if (this.st === 'run' && this.t >= WHACK.LEN) { this.st = 'over'; return { k: 'end', v: this.got }; } if (this.st === 'over' && this.t >= WHACK.LEN + 2.2) this.st = 'wait'; return null;
  }
}
const FIRST = [['Tiny', 66], ['Seka', 58], ['Chad', 49], ['Gary', 38], ['Karen', 27], ['Kevin', 17]];
export const start = () => ({ id: null, name: '', on: 0, seed: 0, t0: 0, got: 0, hits: {}, last: null, top: FIRST.map(([name, v]) => ({ name, v, bot: 1 })), n: 0 });
const ends = (S, t) => { S.on = 0; S.last = { v: S.got, name: S.name, t, place: put(S, { name: S.name, v: S.got }) }; };
// m: { k: 'go', seed, name } a round · { k: 'hit', i, a, x, z } a blow: whom (-1 wood), when in the round, where · { k: 'end' } the time is up · { k: 'off' } he left · { k: 'mine', top }
export function rule(S, m, id, t) {
  if (m.k === 'mine') { if (Array.isArray(m.top)) for (const q of m.top.slice(0, ROWS)) put(S, q); return; }
  if (m.k === 'go') { if (S.on && S.id !== id) ends(S, t); Object.assign(S, { id, name: String(m.name || '').slice(0, 14), on: 1, seed: (+m.seed || 1) >>> 0, t0: t, got: 0, hits: {}, n: S.n + 1 }); return; }
  if (!S.on || S.id !== id) return;
  if (m.k === 'hit' && m.i >= 0) { const q = plan(S.seed)[m.i], a = +m.a; if (!q || !(a >= 0 && a < WHACK.LEN + 1)) return; const b = S.hits[m.i] || (S.hits[m.i] = []); if (downed(q, b)) return; b.push(a); S.t0 = t - a; if (q.k !== 'hog') S.got++; }   // (his clock is the round's: the others' follow it at every blow)
  else if (m.k === 'end' || m.k === 'off') ends(S, t);
}
export const keep = (S) => { const top = S.top.filter((r) => !r.bot).map(({ name, v }) => ({ name, v })); return top.length ? { top } : null; };
