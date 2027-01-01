// KOŠARKA, the basketball machine, as numbers (pure: test/house-basket.mjs). Its look: look.js; how a hand lies on the ball: grip.js.
// One hoop, five balls that roll back by themselves. He takes a ball, pushes the mouse, lets go: how fast is how far, a crooked push goes crooked. Nothing helps the ball in the air.
// THE SAME FLIGHT ON EVERY SCREEN: everything runs in steps of 1/HZ s counted on the house's clock and uses only + - * / and the root. Only "I took ball i" and "I threw it so" travel, each with its step; the state is the
// machine as it was at the last of them, and each page rolls it on from there (`run`).
// Its own metres: middle 0 0, front toward +z, floor 0.
export const FEEL = {
  FAR: 3.05,     // m/s forward of his usual push: lands in the ring
  HARD: 0.38,    // how much a quicker hand adds (1: twice as quick is twice as far). Smaller: easier to judge
  CROOKED: 0.36, // how much of the push's own crookedness the ball gets (1: all of it)
  LOFT: 3.5,     // m/s upward, always: the arc
  RIM: 0.56,     // how lively the ring and the board are
  RETURN: 0.17,  // how steep the slope is: how soon the balls are back
};
export const HZ = 240, N = 5, GOLD = 0, R = 0.084;                                                        // steps a second; balls; which is the golden one; a ball's radius
export const GAME = { LONG: 45, WILD: 15, AFTER: 1.2, REST: 3, SWAY: 0.15, LAP: 5, TWO: 2, GOLD: 3 };       // s a game; its last part, in which the hoop slides and each basket is worth one more; s a ball that is in the air may still count; s before a throw starts another game; m and s of the sliding; points
export const RING = { y: 1.78, z: -0.86, r: 0.174, t: 0.009 }, BOARD = { w: 0.31, y0: 1.67, y1: 2.17, z: -1.1, d: 0.03 };
export const CAGE = { x: 0.49, back: -1.25, front: 1.25, top: 2.33, low: 0.88 }, HAND = { x: 0.1, y: 1.55, z: 1.1 };   // where the ball leaves the hand
export const slope = (z) => CAGE.low + (CAGE.front - z) * FEEL.RETURN;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), DT = 1 / HZ, NL = Math.sqrt(1 + FEEL.RETURN * FEEL.RETURN), NY = 1 / NL, NZ = FEEL.RETURN / NL;

// ---- the machine: b: the balls [x y z, their speeds, the step it was thrown at in a game (0: not)], n: the step all this is true at, z: how many steps they have lain still (-1: asleep)
export const start = () => ({ n: 0, m: 0, z: -1, b: Array.from({ length: N }, (_, i) => [(i - 2) * 0.19, slope(CAGE.front - R) + R * NL, CAGE.front - R, 0, 0, 0, 0]), h: null, g: null, last: null, top: FIRST.map(([name, v]) => ({ name, v, bot: 1 })) });
// how far the hoop has slid at step n, and how fast it goes
export function hoop(S, n, o) { const g = S.g; o[0] = o[1] = 0; if (!g || g.end) return o; const k = n - g.n0 - (GAME.LONG - GAME.WILD) * HZ; if (k <= 0 || k >= GAME.WILD * HZ) return o; const L = GAME.LAP * HZ; let u = (k % L) / L, s = 1; if (u >= 0.5) { u -= 0.5; s = -1; } o[0] = s * GAME.SWAY * 16 * u * (0.5 - u); o[1] = s * GAME.SWAY * 16 * (0.5 - 2 * u) / GAME.LAP; return o; }
export const left = (S, n) => (S.g && !S.g.end ? clamp(GAME.LONG - (n - S.g.n0) / HZ, 0, GAME.LONG) : 0), wild = (S, n) => !!S.g && !S.g.end && n - S.g.n0 > (GAME.LONG - GAME.WILD) * HZ;
const H = [0, 0];
function hit(b, nx, ny, nz, deep, e, vx, ev, k) { b[0] += nx * deep; b[1] += ny * deep; b[2] += nz * deep; const v = (b[3] - vx) * nx + b[4] * ny + b[5] * nz; if (v >= 0) return; const q = -(1 + (v > -0.3 ? 0 : e)) * v; b[3] += nx * q; b[4] += ny * q; b[5] += nz * q; if (ev && v < -0.25) ev.push([k, -v, b[0], b[1], b[2]]); }
// one step. ev: a list for what is to be heard and seen: [what, how hard, where], or null
function step(S, ev) {
  const n = ++S.n, B = S.b, held = S.h ? S.h.i : -1; hoop(S, n, H);
  if (S.z !== -1) {
    const cx = H[0]; let quick = 0;
    for (let i = 0; i < N; i++) { if (i === held) continue; const b = B[i], y0 = b[1]; b[4] -= 9.81 * DT; b[0] += b[3] * DT; b[1] += b[4] * DT; b[2] += b[5] * DT;
      const dx = b[0] - cx, dz = b[2] - RING.z, h2 = dx * dx + dz * dz;
      if (b[1] > 1.4 && b[2] < -0.4) {
        // the ring, a round rod
        const h = Math.sqrt(h2); if (h > 1e-6) { const qx = dx - dx / h * RING.r, qy = b[1] - RING.y, qz = dz - dz / h * RING.r, d = Math.sqrt(qx * qx + qy * qy + qz * qz), m = R + RING.t; if (d < m && d > 1e-6) { hit(b, qx / d, qy / d, qz / d, m - d, FEEL.RIM, H[1], ev, 'rim'); if (ev) ev.x = b[0] - cx; } }
        // the board
        { const px = clamp(b[0], cx - BOARD.w, cx + BOARD.w), py = clamp(b[1], BOARD.y0, BOARD.y1), pz = clamp(b[2], BOARD.z - BOARD.d, BOARD.z), qx = b[0] - px, qy = b[1] - py, qz = b[2] - pz, d = Math.sqrt(qx * qx + qy * qy + qz * qz); if (d < R && d > 1e-6) hit(b, qx / d, qy / d, qz / d, R - d, FEEL.RIM + 0.06, H[1], ev, 'board'); }
        // through it, and the net that holds it a moment
        if (y0 >= RING.y && b[1] < RING.y && h2 < RING.r * RING.r) { if (ev) ev.push(['in', -b[4], i, b[1], b[2]]); score(S, b, n, i); b[6] = 0; }
        if (b[1] < RING.y && b[1] > RING.y - 0.24 && h2 < RING.r * RING.r) { b[3] -= (b[3] - H[1] + dx * 6) * 7 * DT; b[5] -= (b[5] + dz * 6) * 7 * DT; if (b[4] < -1.2) b[4] -= (b[4] + 1.2) * 9 * DT; }
      }
      if (b[0] > CAGE.x - R) hit(b, -1, 0, 0, b[0] - CAGE.x + R, 0.3, 0, ev, 'net'); else if (b[0] < R - CAGE.x) hit(b, 1, 0, 0, R - CAGE.x - b[0], 0.3, 0, ev, 'net');
      if (b[1] > CAGE.top - R) hit(b, 0, -1, 0, b[1] - CAGE.top + R, 0.1, 0, ev, 'net'); if (b[2] < CAGE.back + R) hit(b, 0, 0, 1, CAGE.back + R - b[2], 0.4, 0, ev, 'floor'); else if (b[2] > CAGE.front - R) hit(b, 0, 0, -1, b[2] - CAGE.front + R, 0.3, 0, ev, 'lip');
      const d = (b[1] - slope(b[2])) * NY - R; if (d < 0) { hit(b, 0, NY, NZ, -d, 0.5, 0, ev, 'floor'); const k = 1 - 0.3 * DT; b[3] *= 1 - 1.2 * DT; b[4] *= k; b[5] *= k; if (b[2] > CAGE.front - R - 0.02) b[3] *= 1 - 3 * DT; }
    }
    for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) { if (i === held || j === held) continue; const a = B[i], b = B[j], x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], d2 = x * x + y * y + z * z; if (d2 >= 4 * R * R || d2 < 1e-9) continue; const d = Math.sqrt(d2), nx = x / d, ny = y / d, nz = z / d, o = (2 * R - d) / 2, v = (b[3] - a[3]) * nx + (b[4] - a[4]) * ny + (b[5] - a[5]) * nz; a[0] -= nx * o; a[1] -= ny * o; a[2] -= nz * o; b[0] += nx * o; b[1] += ny * o; b[2] += nz * o; if (v < 0) { const q = -(v < -0.2 ? 1.55 : 1) * v / 2; a[3] -= nx * q; a[4] -= ny * q; a[5] -= nz * q; b[3] += nx * q; b[4] += ny * q; b[5] += nz * q; if (ev && v < -0.4) ev.push(['ball', -v, b[0], b[1], b[2]]); } }
    for (let i = 0; i < N; i++) { if (i === held) continue; const b = B[i]; if (b[3] * b[3] + b[4] * b[4] + b[5] * b[5] > 0.004) quick = 1; }
    S.z = quick ? 0 : S.z + 1; if (S.z > HZ / 2) { S.z = -1; for (const b of B) b[3] = b[4] = b[5] = b[6] = 0; }
  }
  const g = S.g; if (g && !g.end && n >= g.n0 + (GAME.LONG + GAME.AFTER) * HZ) { g.end = n; const name = g.by.join('+').slice(0, 14); S.last = { v: g.v, name, n, place: put(S, { name, v: g.v }) }; if (ev) ev.push(['end', g.v]); }
}
function score(S, b, n, i) { const g = S.g; if (!g || g.end || !b[6]) return; const v = (i === GOLD ? GAME.GOLD : GAME.TWO) + (b[6] - g.n0 > (GAME.LONG - GAME.WILD) * HZ ? 1 : 0); g.v += v; g.hits++; g.on = n; g.got = v; }
// on to step n. A long time nobody touched it: they have come to rest long before the end of it
export function run(S, n, ev = null) { const g = S.g, busy = () => S.z !== -1 || (g && !g.end); while (S.n < n && busy()) step(S, ev); if (S.n < n) S.n = n; return S; }
export const copy = (S) => ({ ...S, b: S.b.map((b) => b.slice()), h: S.h && { ...S.h }, g: S.g && { ...S.g, by: S.g.by.slice() }, last: S.last && { ...S.last }, top: S.top.slice() });

// ---- what a message does. n: the step it happened at on the page of whoever did it
//   { k: 'take', i }  ball i is in his hand · { k: 'throw', f, a }  he let go: how fast forward (m/s), which way (radians, + to his left) · { k: 'drop' }  he went away with it · { k: 'on' }  the clock ran out: nothing but the time · { k: 'mine', top }  what a browser remembers
export const inReach = (b) => b[2] > 0.55 && b[1] < 1.35;
export function reach(S, x) { let m = -1, d = 9; if (S.h) return -1; S.b.forEach((b, i) => { if (!inReach(b)) return; const q = Math.abs(b[0] - x) + (CAGE.front - R - b[2]) * 0.7; if (q < d) { d = q; m = i; } }); return m; }
const lay = (S) => { if (!S.h) return; const b = S.b[S.h.i]; b[0] = 0; b[1] = 1.2; b[2] = CAGE.front - R - 0.01; b[3] = b[4] = b[5] = b[6] = 0; S.h = null; S.z = 0; };
export function rule(S, m, id, t) {
  if (m.k === 'mine') { if (Array.isArray(m.top)) { let k = 0; for (const q of m.top.slice(0, ROWS)) k += put(S, q); if (k) S.m++; } return; }   /* (m counts it: look.js draws from a copy, and takes a new one only when m has moved on. Without it his records stood here and not on the board, 30 Dec and 1 Jan) */
  const now = Math.floor(t * HZ), n = Math.max(S.n, Math.min(Math.floor(+m.n) || now, now + HZ)); run(S, n); S.m++;
  if (m.k === 'take') { const i = m.i | 0; if (S.h && S.h.id !== id) lay(S); if (S.h || !S.b[i] || !inReach(S.b[i])) return; S.h = { i, id }; S.b[i][6] = 0; S.z = Math.max(0, S.z); }
  else if (m.k === 'drop') { if (S.h && S.h.id === id) lay(S); }
  else if (m.k === 'throw' && S.h && S.h.id === id) {
    const b = S.b[S.h.i], f = clamp(+m.f || 0, 0, 7), a = clamp(+m.a || 0, -0.7, 0.7); S.h = null; S.z = 0; b[0] = HAND.x; b[1] = HAND.y; b[2] = HAND.z;
    // the straight line from his hand to the middle of the ring, turned by a (a turn without a sine: small angles, and the same on every machine)
    const L = HAND.z - RING.z, l = Math.sqrt(HAND.x * HAND.x + L * L), sx = -HAND.x / l, sz = -L / l, c = 1 / Math.sqrt(1 + a * a), s = a * c, up = f > 1.6 ? 1 : f / 1.6; b[3] = (sx * c + sz * s) * f; b[5] = (sz * c - sx * s) * f; b[4] = FEEL.LOFT * up; b[6] = 0;
    if (up < 1) return;                                                                                         // (only let down: no throw)
    if (!S.g || (S.g.end && n - S.g.end > GAME.REST * HZ)) S.g = { n0: n, v: 0, by: [], end: 0, hits: 0, shots: 0, on: 0, got: 0 };
    const g = S.g; if (g.end || n >= g.n0 + GAME.LONG * HZ) return; b[6] = n; g.shots++; const w = String(m.name || '').trim().slice(0, 14); if (w && !g.by.includes(w) && g.by.length < 3) g.by.push(w);   // (whoever takes over plays the same game on: both names)
  }
}

// ---- HIS HAND: the push. feed(dx, dy, t): the mouse's counts (dy toward him +), t in seconds; let(t): { f, a } of the throw, at whatever moment of the push he let go. s: how far forward the hand is now (-1 .. 1), for the eye
// Mice differ: his first dozen throws ever settle what "his usual push" is (his own browser keeps it), after that the same push is always the same throw.
export const USUAL = 9000, LEARN = 12;
export class Push {
  constructor(o = {}) { this.u = o.u || USUAL; this.c = o.c || 0; this.reset(); }
  reset() { this.L = []; this.s = 0; this.x = 0; }
  feed(dx, dy, t) { this.L.push([t, dx, dy]); while (this.L.length && t - this.L[0][0] > 0.4) this.L.shift(); const w = this.u * 0.06; this.s = clamp(this.s - dy / w, -1, 1); this.x = clamp(this.x + dx / w, -1, 1); }
  // the quickest twentieth of a second of the last fifth: letting go a little late or a little early is the same throw
  let(t) {
    const W = 0.05, L = this.L.filter((q) => t - q[0] < 0.2); let top = 0, at = 0; for (let i = 0; i < L.length; i++) { let y = 0; for (let j = i; j < L.length && L[j][0] < L[i][0] + W; j++) y -= L[j][2]; if (y > top) { top = y; at = L[i][0]; } }
    let X = 0, Y = 0; for (const q of L) if (q[0] > at - 0.045 && q[0] < at + W + 0.045) { X += q[1]; Y -= q[2]; }
    const v = top / W; this.reset(); if (v < this.u * 0.13) return { f: 0.35, a: 0, v };                          // (hardly moved: he lets it down)
    if (this.c < LEARN) { this.c++; this.u *= (v / this.u) ** (1 / (this.c + 0.6)); }
    return { f: clamp(FEEL.FAR * (v / this.u) ** FEEL.HARD, 1.7, 6), a: clamp(-FEEL.CROOKED * Math.atan2(X, Math.max(1, Y)), -0.6, 0.6), v };
  }
}

// ---- the board: six rows, one a name; the characters hold it until people push them off (as punch.js does it)
export const ROWS = 6; const FIRST = [['Chad', 58], ['Tony', 46], ['Gary', 37], ['Tiny', 28], ['Karen', 19], ['Kevin', 9]];
const same = (a, b) => a.name.toLowerCase() === b.name.toLowerCase(), clean = (q) => { const v = Math.floor(+(q && q.v)), name = String((q && q.name) || '').trim().slice(0, 14); return name && v >= 1 && v <= 199 ? { name, v } : null; };
export function put(S, q) { const e = clean(q); if (!e) return 0; const had = S.top.find((r) => !r.bot && same(r, e)); if (had && had.v >= e.v) return 0; const rest = S.top.filter((r) => r !== had); let i = rest.findIndex((r) => e.v > r.v || (e.v === r.v && r.bot)); if (i < 0) i = rest.length; if (i >= ROWS) return 0; rest.splice(i, 0, e); S.top = rest.slice(0, ROWS); return i + 1; }
export const keep = (S) => { const top = S.top.filter((r) => !r.bot).map(({ name, v }) => ({ name, v })); return top.length ? { top } : null; };
