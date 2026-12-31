// A FRIEND'S CHIPS as he plays with them, on everybody else's page: what rack.js packs some ten times a second. It is only a picture: how much he has says the keeper's state, and a message that doesn't add up to it isn't drawn (his plain stack is).
// His loose chips lie where he sees them, but for one thing: his stacks stand further out on his own page (his cards are larger there), so what lies by them comes in with them (`seen`).
import { Quaternion } from 'three';
import { WORTH, CHIP } from '../cards-kit/cards.js';
import { at, yawOf, D, TOP } from './seats.js';
import { BIG, slotsOf } from './rack.js';
import { TRICKS } from './tricks.js';
const Q = new Quaternion(), Y = { x: 0, y: 1, z: 0 }, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), num = (v, m) => (Number.isFinite(v) ? clamp(v, -m, m) : 0), list = (L, n) => (Array.isArray(L) ? L.slice(0, n) : []);
const seen = (x, z) => { const u = clamp((-z - 0.25) / 0.1, 0, 1); return x - 0.075 * (1 - u) * (x > 0.1 ? 1 : 0); };
export class Theirs {
  constructor(chips, s) { this.chips = chips; this.s = s; this.G = new Map(); this.m = null; this.a = null; this.p = null; this.t = 0; this.pile = null; }
  hear(m) { // checked: it comes from somebody else's page
    if (!m || typeof m !== 'object') return; const four = (L) => [0, 1, 2, 3].map((i) => clamp(Math.floor(num(L && L[i], 200)), 0, 200)); const M = { n: num(m.n, 1e9), h: four(m.h), f: four(m.f), l: list(m.l, 60).filter((q) => Array.isArray(q) && WORTH[q[1]]).map((q) => q.slice(0, 9).map((v) => num(v, 9999))), p: Array.isArray(m.p) ? m.p.slice(0, 3).map((v) => num(v, 900) / 1000) : null };
    if (Array.isArray(m.a) && Object.hasOwn(TRICKS, m.a[1])) { const [id, name, x, y, z, t, ...v] = m.a; M.a = { id: num(id, 1e4), name, x: num(x, 900) / 1000, y: num(y, 900) / 1000, z: num(z, 900) / 1000, t: num(t, 900) / 100, v: v.slice(0, 10).filter((k) => WORTH[k]) }; }
    const all = [...M.l.map((q) => q[1]), ...(M.a ? M.a.v : [])].reduce((s, v) => s + WORTH[v], 0) + [...M.h.entries(), ...M.f.entries()].reduce((s, [v, k]) => s + WORTH[v] * k, 0); if (all !== M.n) return; this.m = M; this.t = 0; this.fresh = true;
    if (M.a && (!this.a || this.a.id !== M.a.id)) { this.endAct(); this.a = { ...M.a, it: M.a.v.map((v) => this.chips.make(WORTH[v], { q: new Quaternion(), k: 1 })) }; } else if (!M.a) this.endAct();
  }
  endAct() { if (this.a) for (const i of this.a.it) this.chips.drop(i); this.a = null; }
  clear() { for (const g of this.G.values()) this.chips.drop(g.i); this.G.clear(); this.endAct(); if (this.pile && !this.pile.gone && this.pile.vis) { this.pile.vis = null; this.pile.set(); } this.m = null; this.p = null; }
  // pile: his plain stack (piles.js)
  frame(dt, pile) {
    this.t += dt; const M = this.m; if (!M) return; if (!pile || pile.n !== M.n || this.t > 40) { this.pile = pile; this.clear(); return; } this.pile = pile; const [X, Z] = at(this.s, 0), yaw = yawOf(this.s), co = Math.cos(yaw), si = Math.sin(yaw); Q.setFromAxisAngle(Y, yaw);
    const k = JSON.stringify(M.h); if (!pile.vis || pile.visK !== k) { pile.vis = M.h.slice(); pile.visK = k; pile.set(); }
    if (this.fresh) { this.fresh = false; const want = new Map(); for (const [id, v, x, y, z, a, b, c, d] of M.l) want.set(id, [v, seen(x / 1000, z / 1000), y / 1000 / BIG, z / 1000, a / 100, b / 100, c / 100, d / 100]); const S = slotsOf(this.s).in; M.f.forEach((n, v) => { for (let i = 0; i < Math.min(n, 60); i++) want.set(`f${v}/${i}`, [v, S[v][0], (i + 0.5) * CHIP.h, -S[v][1], 0, 0, 0, 1]); });
      for (const [id, g] of this.G) if (!want.has(id) || want.get(id)[0] !== g.v) { this.chips.drop(g.i); this.G.delete(id); }
      for (const [id, w] of want) { let g = this.G.get(id); if (!g) { const o = M.a || this.last; g = { v: w[0], i: this.chips.make(WORTH[w[0]], { q: new Quaternion(), k: 1 }), x: o && !String(id).startsWith('f') ? o.x : 0.215, y: 0.03, z: o && !String(id).startsWith('f') ? o.z : -D.stack, q: new Quaternion() }; this.G.set(id, g); } g.w = w; } this.last = M.a || null; }
    const e = 1 - Math.exp(-dt * 13), T = new Quaternion(), draw = (i, x, y, z, q) => { i.x = X + x * co + z * si; i.z = Z - x * si + z * co; i.y = TOP + y; i.q.copy(Q).multiply(q); };
    for (const g of this.G.values()) { g.x += (g.w[1] - g.x) * e; g.y += (g.w[2] - g.y) * e; g.z += (g.w[3] - g.z) * e; T.set(g.w[4], g.w[5], g.w[6], g.w[7]).normalize(); g.q.slerp(T, e); draw(g.i, g.x, g.y, g.z, g.q); }
    if (M.p) { const w = [seen(M.p[0], M.p[2]), M.p[1] / BIG, M.p[2]]; if (!this.p) this.p = w; else w.forEach((v, i) => { this.p[i] += (v - this.p[i]) * e; }); } else this.p = null;
    if (this.a) { const a = this.a, K = TRICKS[a.name], o = { q: T }; a.t += dt; if (a.t > K.secs(a.it.length) + 0.4) { this.endAct(); return; } a.it.forEach((i, n) => { K.at(a.t, a.it.length, CHIP.r, CHIP.h, n, o); draw(i, o.x + seen(a.x, a.z), o.y + a.y / BIG, o.z + a.z, o.q); }); }
  }
  hands() { const a = this.a; if (a) { const o = TRICKS[a.name].hands(a.t, a.it.length, CHIP.r, CHIP.h), put = (q) => q && { ...q, at: [q.at[0] + seen(a.x, a.z), q.at[1] + a.y / BIG, q.at[2] + a.z] }; return { R: put(o.R), L: put(o.L) }; } return this.p ? { R: { do: 'pinch', at: this.p, a: 1 }, L: null } : null; }
}
// THE ARMS THAT DO IT: for a friend's body (people/gait.js: `arm`, `pose` of what he is at). now() -> { R, L } as above in the world's metres, or null
const SHAPE = { pinch: 'cigar', tip: 'point', flick: 'point', claw: 'restIn' };
export function bodyOf(now) {
  return {
    arm(b, a, i, g) { const h = now(), q = h && (i ? h.R : h.L); if (!q || q.a < 0.05) return undefined; const S = b.k.sh[i], [x, y, z] = q.at, dx = x - S.x, dz = z - S.z, d = Math.hypot(dx, dz) || 1, down = q.do === 'tip' ? -1.5 : q.do === 'claw' ? -0.75 : -0.5; g.on = 1; g.fast = 1; g.Z.set(dx / d, down, dz / d).normalize(); g.W.set(x, y + (q.do === 'claw' ? 0.025 : 0.012), z).addScaledVector(g.Z, -0.165 * (b.B.handScale || 1)); g.Y.set(dx / d * 0.4, 1, dz / d * 0.4).normalize(); g.shape = SHAPE[q.do] || 'rest'; return g; },
    pose(b, p) { const h = now(), q = h && (h.R || h.L); const d = q ? Math.hypot(q.at[0] - b.x, q.at[2] - b.z) : 0; b.toChips = (b.toChips || 0) + (clamp(q ? (d - 0.45) * 1.25 : 0, 0, 0.62) - (b.toChips || 0)) * 0.12; p.lean += b.toChips; p.hPitch += b.toChips * -0.2 + (q ? 0.22 : 0); },
  };
}
