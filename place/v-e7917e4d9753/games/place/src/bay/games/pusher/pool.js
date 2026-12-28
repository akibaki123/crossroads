// THE COIN PUSHER'S PILE, real physics (Rapier) of every coin in the chest. No picture, no money, no clock: rules.js says when to step and counts, look.js draws. Metres in the spot's frame: +z towards the player, y 0 the sand.
// The chest's floor (BED) lies still, on it slides the shelf the sea pushes; what lies on the shelf is held back by the plank behind (BACK) when it goes home, so it falls off its front onto the floor and pushes the rest to
// the edge (EDGE). Past the edge is the bowl; the floor's sides are open for its last piece (GAP): what goes there is the sea's.
// A step is 1/60 s, a wave WAVE steps; the shelf's way is a pure function of the step's number, so every page that starts from the same pile and hears the same coins sees the same thing. At the start of every wave ALL pages, the keeper's too, build their pile anew out of the same letters (Runner.anew): so a coin that came late over the line spoils one wave's picture, never the next.
export const HZ = 60, WAVE = 312, R0 = 0.07, H0 = 0.02;
export const BOX = { W: 0.86, BED: 0.44, EDGE: 0.5, GAP: 0.2, BACK: -0.5, THICK: 0.058, SHELF: [-0.27, 0.0], LIFT: 0.006, TOP: 1.16, LIP: 0.016 };
export const FALL = 0.86, DROPZ = -0.385;    // from how high and where he lets a coin go (over the shelf)
// his arm: from over his right shoulder to the coin; the coin's axis is the arm's way
export const SHOULDER = [1.3, 1.04, 1.05], ARM = (x) => { const d = [SHOULDER[0] - x, SHOULDER[1] - FALL - 0.1, SHOULDER[2] - DROPZ], l = Math.sqrt(d[0] * d[0] + d[1] * d[1] + d[2] * d[2]); return [d[0] / l, d[1] / l, d[2] / l]; };
export const GRIP = (x) => { const [a, b, c] = ARM(x), w = 1 + b, l = Math.sqrt(c * c + a * a + w * w); return [c / l, 0, -a / l, w / l]; };   // (turns y onto the arm)
// what lies there: r, h; worth in coins. A pearl rolls, so it is a little flat; the tooth is a giant's
export const KINDS = [{ id: 'coin', worth: 1, r: R0, h: H0 }, { id: 'pearl', worth: 15, r: 0.056 }, { id: 'tooth', worth: 10, box: [0.045, 0.034, 0.06] }, { id: 'compass', worth: 30, r: 0.092, h: 0.036 }];
export const worth = (L) => L.reduce((s, c) => s + KINDS[c.k].worth, 0);
// the shelf: at rest, the wave lifts and shoves it, holds it a moment, runs back
const ease = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * u * (u * (u * 6 - 15) + 10));
export const PH = { go: 24, there: 114, back: 132, home: 238 };   // steps: the push begins, ends, the way back begins, ends
export const wave = (n) => { const p = ((n % WAVE) + WAVE) % WAVE; return p < PH.back ? ease((p - PH.go) / (PH.there - PH.go)) : 1 - ease((p - PH.back) / (PH.home - PH.back)); };
export const shelfZ = (n) => BOX.SHELF[0] + (BOX.SHELF[1] - BOX.SHELF[0]) * wave(n);
export const lift = (n) => { const p = ((n % WAVE) + WAVE) % WAVE; return BOX.LIFT * ease((p - PH.go) / 30) * (1 - ease((p - PH.back - 70) / 36)); };
export const resting = (n) => { const p = ((n % WAVE) + WAVE) % WAVE; return p < PH.go || p >= PH.home; };

let mod = null; export let RAPIER = null;
export const load = () => mod || (mod = (async () => { const m = await (typeof process === 'object' && process.versions && process.versions.node ? import(new URL('../../../../../../vendor/rapier/rapier.mjs', import.meta.url).href) : import('rapier')), R = m.default && m.default.World ? m.default : m; await R.init(); return (RAPIER = R); })().catch((err) => { console.error('[bay] the pusher has no physics', err); mod = null; return null; }));

export class Pile {
  constructor(list = [], n = 0, moving = []) {
    const R = RAPIER, w = this.w = new R.World({ x: 0, y: -9.81, z: 0 }); w.timestep = 1 / HZ; w.numSolverIterations = 6; this.n = n; this.L = []; this.by = new Map(); this.out = []; this.hits = []; this.still = false; const { W, BED, EDGE, GAP, BACK, THICK, TOP, LIP } = BOX;
    const wall = (hx, hy, hz, x, y, z, f = 0.35) => w.createCollider(R.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setFriction(f).setRestitution(0.05));
    wall(W + 0.012, 0.05, (EDGE - BACK + 0.6) / 2, 0, BED - 0.05, (EDGE + BACK - 0.6) / 2, 0.3); wall(W + 0.2, (TOP - BED - THICK) / 2, 0.1, 0, (TOP + BED + THICK) / 2 + 0.012, BACK - 0.1, 0.2);
    w.createCollider(R.ColliderDesc.cuboid(W + 0.012, 0.02, 0.05).setTranslation(0, BED + LIP - 0.02, EDGE - 0.05).setRotation({ x: -0.16, y: 0, z: 0, w: Math.sqrt(1 - 0.0256) }).setFriction(0.3));   // (the worn edge is a little higher than the floor before it)
    for (const s of [-1, 1]) wall(0.1, 0.5, (GAP - BACK + 0.2) / 2, s * (W + 0.1), BED + 0.4, (GAP + BACK - 0.2) / 2, 0.12);
    this.shelf = w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(...this.at(n))); w.createCollider(R.ColliderDesc.cuboid(W - 0.004, THICK / 2, 0.3).setFriction(0.5).setRestitution(0.02), this.shelf);
    const M = new Map(moving.map((m) => [m[0], m])); for (const c of list) { const m = M.get(c.id); this.put(m ? { ...c, v: m.slice(1, 4), a: m.slice(4, 7) } : c); }
  }
  at(n) { return [0, BOX.BED + 0.004 + BOX.THICK / 2 + lift(n), shelfZ(n) - 0.3]; }
  put({ id, k = 0, p, q = [0, 0, 0, 1], v = null, a = null }) { // one more thing in the chest
    const R = RAPIER, K = KINDS[k], b = this.w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(...p).setRotation({ x: q[0], y: q[1], z: q[2], w: q[3] }).setLinearDamping(0.15).setAngularDamping(k === 1 ? 3 : 0.7).setSoftCcdPrediction(0.06).setCanSleep(false));
    const d = K.box ? R.ColliderDesc.cuboid(...K.box) : k === 1 ? R.ColliderDesc.ball(K.r) : R.ColliderDesc.cylinder(K.h / 2, K.r); this.w.createCollider(d.setDensity(k === 1 ? 2200 : 5200).setFriction(0.32).setRestitution(k ? 0.05 : 0.12), b);
    if (v) b.setLinvel({ x: v[0], y: v[1], z: v[2] }, true); if (a) b.setAngvel({ x: a[0], y: a[1], z: a[2] }, true); const c = { id, k, b, calm: 0, vy: 0, a: [...p, ...q], z: [...p, ...q], o: null };   // (a, z: where it was a step ago and is now; o: how far the picture still is from it)
    this.L.push(c); this.by.set(id, c); this.still = false; return c;
  }
  // a coin let go over the shelf: flat, or on its edge and rolling to the front. Everything about it follows from its number, so it is the same on every page
  drop(id, x, roll, k = 0) {
    const h = (id * 2654435761) >>> 0, f = (s) => ((h >>> s) & 255) / 255 - 0.5, X = Math.max(-BOX.W + 0.09, Math.min(BOX.W - 0.09, x));
    if (k) return this.put({ id, k, p: [X, FALL, DROPZ], v: [0, -0.4, 0.1] });
    // as the hand holds it (GRIP): upright, its flat side to where the arm comes from; one that is to roll has its edge to the front
    if (roll) return this.put({ id, p: [X, FALL, DROPZ], q: [0, 0, Math.SQRT1_2, Math.SQRT1_2], v: [f(0) * 0.05, -0.5, 0.95 + f(8) * 0.15], a: [13.6, f(16) * 0.5, 0] });
    return this.put({ id, p: [X, FALL, DROPZ + f(4) * 0.02], q: GRIP(X), v: [f(12) * 0.06, -0.5, 0.03], a: [f(16) * 2, 0, f(20) * 2] });
  }
  gone(c) { this.w.removeRigidBody(c.b); this.L.splice(this.L.indexOf(c), 1); this.by.delete(c.id); }
  // one step. What left the chest is written down in `out` ({ id, k, to: 'bowl' | 'sea', p, v }), a hard landing in `hits`
  step() {
    const n = ++this.n, [x, y, z] = this.at(n), rest = resting(n); if (rest && this.still) { if (!this.set) { this.set = true; for (const c of this.L) c.a = c.z.slice(); } return; } this.set = false; this.shelf.setNextKinematicTranslation({ x, y, z }); this.w.step(); let calm = rest;
    for (let i = this.L.length - 1; i >= 0; i--) { const c = this.L[i], b = c.b, p = b.translation(), v = b.linvel(), g = b.rotation(), { W, BED, EDGE } = BOX;
      if (p.y < BED - 0.09 || p.z > EDGE + 0.5 || Math.abs(p.x) > W + 0.35 || p.y > 3) { const in_ = p.z > EDGE - 0.02 && Math.abs(p.x) < W + 0.05, q = g; this.out.push({ id: c.id, k: c.k, to: in_ ? 'bowl' : 'sea', p: [p.x, p.y, p.z], v: [v.x, v.y, v.z], q: [q.x, q.y, q.z, q.w], n }); this.gone(c); continue; }
      { const t = c.a, z = c.z; c.a = z; c.z = t; t[0] = p.x; t[1] = p.y; t[2] = p.z; t[3] = g.x; t[4] = g.y; t[5] = g.z; t[6] = g.w; }
      if (c.vy < -0.8 && v.y > c.vy * 0.35) this.hits.push({ id: c.id, k: c.k, s: -c.vy, p: [p.x, p.y, p.z] }); c.vy = v.y;
      const w = b.angvel(), s = v.x * v.x + v.y * v.y + v.z * v.z + (w.x * w.x + w.y * w.y + w.z * w.z) * 0.004; c.calm = s < 0.0006 ? c.calm + 1 : 0; if (c.calm < 12) calm = false; } this.still = calm;   // (while the sea is out and nothing falls the whole chest sleeps: nothing trembles, nothing is reckoned)
  }
  get worth() { return worth(this.L); }
  // what isn't lying still just now, with its way and its spin: [id, vx, vy, vz, wx, wy, wz]
  moving() { const r = (x) => Math.round(x * 1000) / 1000, out = []; for (const c of this.L) { const v = c.b.linvel(), w = c.b.angvel(); if (v.x * v.x + v.y * v.y + v.z * v.z + (w.x * w.x + w.y * w.y + w.z * w.z) * 0.004 > 0.0006) out.push([c.id % IDS, r(v.x), r(v.y), r(v.z), r(w.x), r(w.y), r(w.z)]); } return out; }
  dispose() { this.w.free(); this.L = []; }
  list() { return this.L.map((c) => { const p = c.b.translation(), q = c.b.rotation(); return { id: c.id, k: c.k, p: [p.x, p.y, p.z], q: [q.x, q.y, q.z, q.w] }; }); }
}

// ---- the pile on the line and in the save: 16 letters a coin
const AB = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', NO = Object.fromEntries([...AB].map((c, i) => [c, i])); export const IDS = 4096;
const cap = (x, a, b, bits) => { const m = 2 ** bits - 1; return Math.max(0, Math.min(m, Math.round((x - a) / (b - a) * m))); }, un = (i, a, b, bits) => a + i / (2 ** bits - 1) * (b - a), F = [[12], [2], [15, -1.3, 1.3], [14, 0.2, 1.7], [15, -1.3, 1.3], [2], [12, -0.70711, 0.70711], [12, -0.70711, 0.70711], [12, -0.70711, 0.70711]];
export function pack(list) {
  let s = ''; for (const c of list) { const q = c.q, m = [0, 1, 2, 3].reduce((a, i) => (Math.abs(q[i]) > Math.abs(q[a]) ? i : a), 0), g = q[m] < 0 ? -1 : 1, r = [0, 1, 2, 3].filter((i) => i !== m).map((i) => q[i] * g), V = [c.id % IDS, c.k, c.p[0], c.p[1], c.p[2], m, ...r]; let acc = 0, left = 6;
    F.forEach(([bits, a, b], i) => { const v = a === undefined ? V[i] : cap(V[i], a, b, bits); for (let k = bits - 1; k >= 0; k--) { acc = acc * 2 + (Math.floor(v / 2 ** k) % 2); if (--left === 0) { s += AB[acc]; acc = 0; left = 6; } } }); }
  return s;
}
export function unpack(s) {
  const out = []; for (let o = 0; o + 16 <= s.length; o += 16) { const B = []; for (let i = 0; i < 16; i++) { const v = NO[s[o + i]] || 0; for (let k = 5; k >= 0; k--) B.push((v >> k) & 1); } let at = 0; const V = F.map(([bits, a, b]) => { let v = 0; for (let k = 0; k < bits; k++) v = v * 2 + B[at++]; return a === undefined ? v : un(v, a, b, bits); }), r = V.slice(6), q = [0, 0, 0, 0], big = Math.sqrt(Math.max(0, 1 - r[0] ** 2 - r[1] ** 2 - r[2] ** 2)); let j = 0; for (let i = 0; i < 4; i++) q[i] = i === V[5] ? big : r[j++]; out.push({ id: V[0], k: V[1], p: [V[2], V[3], V[4]], q }); }
  return out;
}
