// BOKSER, the punching machine, as numbers (pure: test/house-fun.mjs). The look and the hands: bokser.js.
// His words (22 Dec 22:48): "make the boxer somehow has skill to it ... translate the feel of having to have muscle in first place and then its also technique".
// THE MOUSE IS HIS FIST. Towards him draws it back; there he holds it. Two parts, 0 to 100, and the number is the one times the other:
//   SNAGA    the arm fills for about two and a half seconds while it shakes harder and harder; the shaking carries the fist off and he has to hold it still with the mouse. Let go
//            early: little in it. Held too long: the arm gives out. How still he held it counts as much as how full it was.
//   TEHNIKA  the bag swings from and to him: it wants the moment it comes at him through the middle, the fist straight on its own line, and a hand that speeds up INTO the
//            bag (thrown through it, not stopped at it). The shape of the throw against his own pull, never the mouse's own speed: mice differ.
export const PUNCH = { HITS: 3, PULL: 200, LEAST: 34, FULL: 2.5, TOP: 0.55, WIDE: 0.17, FAT: 0.06, EDGE: 0.15, BEAT: 1.7, SWING: 0.34, EARLY: 0.115, COME: 0.8, LAZY: 0.45, BASE: 0.94 };
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), TAU = Math.PI * 2;

// Drunk (0 to 1): there is more in the blow and less in the hand; his lucky ones beat what he can do sober, the best there is stays a sober man's. High: nothing changes.

// how far the bag has swung s seconds after it came down (radians, towards him is minus), and how many seconds it is from the best moment (- too soon, + too late)
export const swingAt = (s, n = 0) => (s < 0 ? 0 : -(PUNCH.SWING * (0.78 + 0.22 * Math.exp(-s / 6))) * Math.sin((s / PUNCH.BEAT - (n % 3) * 0.29) * TAU));
export const beatAt = (s, n = 0) => { const u = s / PUNCH.BEAT - (n % 3) * 0.29; return (u - Math.round(u)) * PUNCH.BEAT; };
// how full the arm is after h seconds of holding, and how much it shakes
export const fullAt = (h) => { const { FULL: F, TOP: O } = PUNCH; return h <= 0 ? 0 : h < F ? 0.1 + 0.9 * (h / F) ** 1.25 : h < F + O ? 1 : Math.max(0.22, Math.exp(-(h - F - O) * 1.1)); };
export const strainAt = (h) => clamp(h / PUNCH.FULL, 0, 1) ** 1.6 + 1.1 * clamp((h - PUNCH.FULL - PUNCH.TOP) / 0.8, 0, 1);
export const steadyOf = (err) => 1 / (1 + (Math.max(0, err - 0.09) / 0.62) ** 2);
export const together = (s, q) => Math.min(999, Math.floor(s * q / 10 + 1e-6));

// one go of the mouse. step(dt, t) lets the arm fill and shake, feed(dx, dy, t) takes the mouse (its own counts, dy towards him +; t in seconds) and answers with the blow at the
// moment the fist is there: { s, x, shape, snap } or null. For the eye: f (-1 drawn back, 0 up, 1 on the bag), ex ey (how far the shaking has carried it, 1 = a lot), full, strain
export class Swing {
  constructor(o = {}) { this.usual = o.usual || PUNCH.PULL; this.rnd = o.rnd || Math.random; this.muscle = o.muscle || 0; this.drunk = o.drunk || 0; this.reset(); }
  reset() { this.y = 0; this.px = 0; this.top = 0; this.h = -1; this.t0 = 0; this.lastBack = 0; this.ex = this.ey = 0; this.sum = 0; this.wt = 0; this.past = []; this.X = this.Y = 0; this.d = 0; this.f = 0; this.full = 0; this.strain = 0; this.x = 0; this.ph = [0, 1, 2, 3, 4, 5].map(() => this.rnd() * TAU); }
  get holding() { return this.h >= 0; }
  get err() { return this.wt ? Math.sqrt(this.sum / this.wt) : 0; }
  step(dt, t) {
    const n = Math.max(1, Math.ceil(dt / 0.012)), k = dt / n; if (this.h >= 0) for (let i = 0; i < n; i++) {
      this.h += k; const P = this.ph, T = this.h, a = this.strain = strainAt(this.h), A = (0.2 + 1.75 * a) * (1 + 0.45 * this.drunk), W = (p, q, r) => (Math.sin(T * 0.62 * TAU + P[p]) + 0.8 * Math.sin(T * 1.13 * TAU + P[q]) + 0.45 * Math.sin(T * 1.9 * TAU + P[r])) / 1.35;
      if (this.d < this.reach * 0.25) { this.ex = clamp(this.ex + W(0, 1, 2) * A * k, -1.7, 1.7); this.ey = clamp(this.ey + W(3, 4, 5) * A * k, -1.7, 1.7); } const w = k * (0.15 + a); this.sum += (this.ex ** 2 + this.ey ** 2) * w; this.wt += w; this.full = fullAt(this.h); }
    const back = clamp(this.y / this.usual, 0, 1), sag = this.h > PUNCH.FULL + PUNCH.TOP ? 1 - this.full : 0; this.back = -back * (1 - 0.45 * sag); if (this.past.length && t - this.past[this.past.length - 1].t > 0.12) { this.d = 0; this.past.length = 0; } const u = clamp((this.d / this.reach - 0.22) / 0.78, 0, 1); this.f = this.back + (1 - this.back) * u * u; return this;
  }
  get reach() { return Math.max(PUNCH.LEAST * 0.8, this.top * 0.8); }                       // how far the hand goes from drawn back to the bag, in his own counts
  feed(dx, dy, t) {
    if (!dx && !dy) return null; const tw = Math.max(this.tw ?? t, t - 0.022); this.tw = t;     // (a mouse that lay still says nothing: the move is as young as its last word)
    if (this.h < 0 && this.y <= 0) { if (dy <= 0) return null; this.reset(); this.t0 = t; }
    const setting = this.h < 0 || (t - this.lastBack < 0.07 && t - this.t0 < 1.3 && !this.set); if (dy > 0) this.lastBack = t; else if (this.h >= 0 && dy < 0) this.set = true;
    if (setting) { this.y = Math.max(0, this.y + dy); this.px += dx; if (this.y > this.top) this.top = this.y; if (this.h < 0) { if (this.y >= Math.max(PUNCH.LEAST, this.usual * 0.6)) { this.h = 0; this.set = false; } else { if (this.y <= 0) this.reset(); return null; } } if (dy >= 0) return null; }
    // held: the mouse holds the fist against the shaking. The throw is seen in what the hand did in the last moments: a whole way forward, from its farthest point back
    const unit = Math.max(24, this.top * 0.5), H = this.past, reach = this.reach; if (!H.length || t - H[H.length - 1].t > 0.03) H.push({ t: tw, X: this.X, Y: this.Y, ex: this.ex, ey: this.ey }); this.X += dx; this.Y += dy; H.push({ t, X: this.X, Y: this.Y, ex: this.ex, ey: this.ey }); while (H.length > 2 && t - H[1].t > PUNCH.LAZY) H.shift();
    let m = 0; for (let i = 1; i < H.length; i++) if (H[i].Y >= H[m].Y) m = i; const d = this.d = H[m].Y - this.Y; for (let i = m; i < H.length - 1; i++) if (H[i].Y >= H[m].Y - reach * 0.15) m = i;   // (the small moves before it, that held the fist still, are no part of the throw)
    const o0 = H[m], way = Math.max(1, o0.Y - this.Y), Y0 = this.Y + d, slant = clamp(-this.px / Math.max(1, this.top), -0.7, 0.7) * 0.8; this.x = clamp(((this.X - o0.X) / way - slant) * PUNCH.WIDE + o0.ex * 0.045, -0.24, 0.24);
    if (d >= reach) { // when he was a tenth, half and all of the way there
      const at = (q) => { const y = Y0 - reach * q; for (let i = m + 1; i < H.length; i++) if (H[i].Y <= y) return H[i - 1].t + (H[i].t - H[i - 1].t) * (H[i - 1].Y - y) / Math.max(1e-6, H[i - 1].Y - H[i].Y); return t; }, a = at(0.15), b = at(0.55), c = at(1), go = Math.max(0.003, c - a);
      const o = { full: fullAt(Math.max(0, this.h - (t - a))), err: this.err, x: this.x, up: o0.ey * 0.045, went: go, h: this.h, shape: clamp(0.62 + 0.38 * ((b - a) / Math.max(0.001, c - b) - 0.45) / 0.65, 0.5, 1), snap: clamp(1 - (go - 0.13) * 1.6, 0.35, 1) };
      const arm = PUNCH.BASE + (1 - PUNCH.BASE) * clamp(this.muscle, 0, 1); o.x = clamp(o.x + 0.035 * this.drunk * (this.rnd() - 0.5), -0.24, 0.24);   // (the arm there is; and a drunk's fist, which lands where it likes)
      o.s = Math.round(1000 * arm * Math.min(1 - 0.045 * this.drunk, o.full * steadyOf(o.err) * (1 + 0.25 * this.drunk))) / 10; this.usual = clamp(this.usual * 0.7 + clamp(this.top * 0.8, 60, 1200) * 0.3, 60, 1200); this.reset(); return o; }
    if (d < reach * 0.25) { this.ex = clamp(this.ex + dx / unit, -1.7, 1.7); this.ey = clamp(this.ey + dy / unit, -1.7, 1.7); } return null;
  }
  // he lets the mouse lie and the hand down: nothing. (the arm that hangs too long gives up by itself)
  get spent() { return this.h > PUNCH.FULL + PUNCH.TOP + 2.2; }
}
// the technique of a blow (0 to 100, one decimal) that lands `beat` seconds off the best moment; and whether it met the bag at all
export function technique(o, beat) { const off = Math.hypot(o.x, o.up * 0.7), time = 0.2 + 0.8 * Math.exp(-((Math.max(0, Math.abs(beat) - 0.012) / PUNCH.EARLY) ** 2)), aim = Math.exp(-((Math.max(0, off - 0.006) / PUNCH.FAT) ** 2)); return { q: Math.abs(o.x) > PUNCH.EDGE ? 0 : Math.round(1000 * time * (0.15 + 0.85 * aim) * o.shape * o.snap) / 10, time, aim }; }

// how long the number climbs, and when the next bag comes down (s after the hit)
export const climb = (v) => 0.7 + 1.7 * (v / 999), NEXT = 1.7;
export const shownAt = (v, s) => { const T = climb(v), k = clamp((s - 0.12) / T, 0, 1); return Math.round(v * (1 - (1 - k) ** 2.2)); };

// ---- the board: six rows, one a name; the characters hold it until people push them off (as rooms/cards/vuce.js does it)
export const ROWS = 6; const FIRST = [['Tiny', 941], ['Tony', 818], ['Chad', 702], ['Gary', 524], ['Karen', 387], ['Kevin', 246]];
const same = (a, b) => a.name.toLowerCase() === b.name.toLowerCase(), clean = (q) => { const v = Math.floor(+(q && q.v)), name = String((q && q.name) || '').trim().slice(0, 14); return name && v >= 1 && v <= 999 ? { name, v } : null; };
export function put(S, q) { const e = clean(q); if (!e) return 0; const had = S.top.find((r) => !r.bot && same(r, e)); if (had && had.v >= e.v) return 0; const rest = S.top.filter((r) => r !== had); let i = rest.findIndex((r) => e.v > r.v || (e.v === r.v && r.bot)); if (i < 0) i = rest.length; if (i >= ROWS) return 0; rest.splice(i, 0, e); S.top = rest.slice(0, ROWS); return i + 1; }
// his arm: it grows with the blows of many evenings, slowly, a day counts only so many; kept in his own browser. To take it out: GROWS = false
export const GROWS = true, ARM = { DAY: 30, SLOW: 240 }; export const armOf = (n) => (GROWS ? Math.round(100 * (1 - Math.exp(-Math.max(0, n || 0) / ARM.SLOW))) / 100 : 0);
export const blow = (a, day) => { const b = a && a.day === day ? { ...a } : { n: (a && +a.n) || 0, day, today: 0 }; if (b.today < ARM.DAY) { b.today++; b.n++; } return b; };
export const punch = {
  start: () => ({ arm: {}, top: FIRST.map(([name, v]) => ({ name, v, bot: 1 })), by: null, hits: 0, down: 0, last: null, n: 0 }),
  // m: { k: 'go' } somebody stands there: three hits · { k: 'box', s, q, x, name } a hit: SNAGA, TEHNIKA (q 0: past the bag) · { k: 'mine', top } what a browser remembers
  rule(S, m, id, t) {
    if (m.k === 'arm') { S.arm[id] = clamp(+m.m || 0, 0, 1); const L = Object.keys(S.arm); if (L.length > 12) delete S.arm[L[0]]; }
    else if (m.k === 'go') { S.by = id; S.hits = 0; S.down = t; S.n++; }
    else if (m.k === 'box') { if (S.by !== id || S.hits >= PUNCH.HITS || t < S.down) return; const s = clamp(+m.s || 0, 0, 100), q = clamp(+m.q || 0, 0, 100), v = together(s, q); S.hits++; S.last = { v, s, q, x: clamp(+m.x || 0, -0.3, 0.3), name: String(m.name || '').slice(0, 14), id, t, place: put(S, { name: m.name, v }) }; S.n++; S.down = t + climb(v) + NEXT; }
    else if (m.k === 'mine' && Array.isArray(m.top)) for (const q of m.top.slice(0, ROWS)) put(S, q);
  },
  people: (S) => S.top.filter((r) => !r.bot).map(({ name, v }) => ({ name, v })),
  // is a bag hanging there for him now, and since when
  bag: (S, now, busy) => (busy && S.by && S.hits < PUNCH.HITS && now >= S.down ? now - S.down : -1),
};
