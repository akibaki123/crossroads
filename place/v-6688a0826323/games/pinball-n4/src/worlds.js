// The six worlds that share one table. Everything here is plain data: walls, bumpers, rivers, rotors.
// A ring that is a cage while its world is in the window becomes a sealed vault once that world owns the table.
export const W = 12, H = 20;
export const NAMES = ['BRICK', 'RUBBER', 'RIVER', 'CLOCK', 'UPSIDE', 'BLANK'];
export const RIVER_SPEED = 12;

const wall = (pts, o = {}) => ({ t: 'wall', pts, r: o.r ?? 0.28, e: o.e ?? 0.38, kick: o.kick ?? 0, h: o.h ?? 1.1, ...o });
export function ring(cx, cy, R, n = 6, o = {}) {
  const a0 = o.a0 ?? 0, a1 = o.a1 ?? Math.PI * 2, full = a1 - a0 > 6.28, pts = [], m = full ? n : n;
  for (let i = 0; i <= m; i++) { const a = a0 + (a1 - a0) * i / m; pts.push([cx + Math.cos(a) * R, cy + Math.sin(a) * R]); }
  return wall(pts, { ...o, ring: full ? [cx, cy, R] : null });
}
const bump = (x, y, r, kick = 7, o = {}) => ({ t: 'bump', x, y, r, kick, ...o });
const pop = (x, y, r = 0.36) => ({ t: 'pop', x, y, r });
const river = (pts, w = 1.15) => ({ t: 'river', pts: smooth(pts), w });
const rotor = (x, y, len, arms, om, r = 0.17) => ({ t: 'rotor', x, y, len, arms, om, r });
const gear = (x, y, r, om) => ({ t: 'gear', x, y, r, om });

function smooth(p) { // Catmull-Rom, so a river bends instead of breaking
  const out = [];
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)];
    for (let k = 0; k < 6; k++) { const t = k / 6, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3))); }
  }
  out.push(p[p.length - 1]); return out;
}

const J = { e: 0.9, kick: 4.5, r: 0.32 }; // rubber gives back more than it takes
export const WORLDS = [
  // 0 BRICK: thick closed walls. Nothing gets in unless a window opens them.
  [ ring(-8.2, 9.2, 2.0, 6), ring(7.7, 9.3, 2.0, 4, { a0: Math.PI / 4, a1: Math.PI * 2.25 }),
    wall([[-6.6, 20], [-4.8, 14.6], [4.8, 14.6], [6.6, 20]]),
    wall([[-12, 12.7], [-8.5, 12.7], [-8.5, 20]]),
    bump(-3.7, 12.4, 0.6, 7), bump(3.7, 12.4, 0.6, 7),
    pop(-10.9, 8.3), pop(-10.9, 11.4), pop(-2.2, 9), pop(-1.2, 9.8), pop(11, 8.3), pop(10.9, 10.6), pop(2.2, 9), pop(1.2, 9.8), pop(-3.4, 18), pop(3.4, 18), pop(-1.8, 18.8), pop(1.8, 18.8), pop(-10.3, 18.3), pop(7.9, 18.2), pop(10.9, 18.4) ],
  // 1 RUBBER: every wall throws the ball back.
  [ ring(9, 14.6, 2.05, 14, J), ring(-4.6, 9, 1.95, 14, J), ring(5.2, 17, 1.95, 14, J),
    bump(-9.8, 9.5, 0.8, 9), bump(-6.6, 13, 0.8, 9), bump(9.4, 8.6, 0.7, 9),
    wall([[-6.6, 15.2], [-5, 16.2], [-3.4, 16.1], [-1.9, 16.9]], J), 
    pop(-0.4, 14.8), pop(0.9, 15.3), pop(-9.4, 11.2), pop(-10.7, 12.3), pop(-0.2, 11.4), pop(-10.9, 17.8), pop(-9.2, 18.6), pop(2.6, 8.6), pop(3.4, 9.5), pop(6.2, 13.9), pop(-5.4, 12.9) ],
  // 2 RIVER: currents carry the ball, up as easily as down.
  [ river([[0.4, 7.4], [-2, 8.9], [-5, 11.7], [-9, 13.6], [-10.6, 16.2], [-8.8, 18.1], [-6.3, 17.9], [-3.9, 16.9]]),
    river([[3.6, 7.4], [8, 7.9], [10.7, 10.8], [9.9, 14.6], [6.9, 14.8], [6.2, 12.4], [8.1, 11.7]]),
    ring(-3.2, 18.1, 1.4, 9, { a0: 0.1, a1: 2.7 }), ring(8.6, 11.8, 1.3, 9, { a0: -2.3, a1: 2.3 }),
    ring(1.6, 16.6, 1.95, 7), bump(-3.2, 14.4, 0.6, 7),
    pop(-8.6, 8.4), pop(-10.2, 9.3), pop(-10.9, 11), pop(2.6, 9.4), pop(1.9, 12.6), pop(5.6, 17.9), pop(7.4, 18.5), pop(9.4, 17.6), pop(10.9, 16.6), pop(-6, 15.6) ],
  // 3 CLOCK: walls that turn.
  [ ring(-8.2, 9.8, 2.1, 12), rotor(-8.2, 9.8, 1.3, 3, 2.6), ring(-9.5, 16.4, 2.05, 12), rotor(-9.5, 16.4, 1.2, 2, -3.2),
    gear(-0.6, 15.7, 0.75, 5.5), gear(9.6, 10.2, 1.2, 4.6), gear(-11, 12.9, 0.7, -6),
    rotor(3.3, 13.4, 1.35, 2, 2.4, 0.2), wall([[-6, 20], [-6, 15.5], [-1.7, 15.5], [-1.7, 20]]),
    ring(9, 15.8, 1.95, 12), pop(-7, 13.6), pop(-5.1, 18.9), pop(-2.6, 18.9), pop(4, 18.8), pop(5.6, 15.8), pop(11, 12.4), pop(5.6, 8), pop(-1.9, 12) ],
  // 4 UPSIDE: things fall up.
  [ ring(6.6, 9.8, 2.05, 8), ring(-6.6, 10.2, 2.05, 8), ring(0, 10, 2.0, 8), bump(-3.4, 13.2, 0.6, 7), bump(3.4, 13.2, 0.6, 7), bump(-3.4, 6.8, 0.6, 7), bump(3.4, 6.8, 0.6, 7),
    pop(-10.4, 8.6), pop(-10.6, 10.6), pop(10.4, 8.8), pop(10.6, 11), pop(-1.6, 14.4), pop(1.6, 14.4), pop(0, 15.2), pop(-1.6, 5.9), pop(1.6, 5.9) ],
  // 5 BLANK: nothing at all.
  [],
];

// Each stage: the world that owns the table, the world in the window, what must be hit there, and how many windows he can leave behind.
// hp: hits it takes; hard: only a fast ball cracks it.
const s = (x, y, hp = 1, o = {}) => ({ x, y, x0: x, y0: y, hp, max: hp, ...o });
// flippers that belong to a world: they answer the same two keys, but only where their world shows
export const UPLEN = 2.1;
export const UPPER = [ { w: 0, side: -1, x: -5.7, y: 10.9 }, { w: 0, side: 1, x: 5.4, y: 10.9 }, { w: 1, side: -1, x: -10.9, y: 14.8 }, { w: 1, side: 1, x: 6.6, y: 11 }, { w: 2, side: -1, x: -7.9, y: 9.6 }, { w: 2, side: 1, x: 5, y: 11.2 }, { w: 3, side: -1, x: -4.8, y: 10.6 }, { w: 3, side: 1, x: 3.6, y: 9.4 } ];
export const STAGES = [
  { outer: 0, inner: 1, pins: 0, seeds: [s(-8.2, 9.2), s(7.7, 9.3), s(9, 14.6, 2), s(0, 16.4)] },
  { outer: 1, inner: 2, pins: 1, seeds: [s(-4.6, 9), s(9, 14.7), s(8.6, 11.8), s(5.2, 17), s(-3.2, 17.9)] },
  { outer: 2, inner: 3, pins: 1, seeds: [s(-8.2, 9.8, 3), s(1.6, 16.8), s(-9.5, 16.4, 3), s(4.6, 12.2, 1, { sway: [2.4, 0.6, 0.9] }), s(9, 15.8, 3), s(5.3, 17, 1, { sway: [1.1, 0.3, 1.1] })] },
  { outer: 3, inner: 4, pins: 2, seeds: [s(6.6, 9.8, 2), s(-3.85, 17.1), s(9, 15.8, 1, { hard: 1 }), s(3, 17, 1, { sway: [1.4, 0, 0.9] }), s(-6.6, 10.2, 2)] },
  { outer: 4, inner: 5, pins: 2, seeds: [s(-6.6, 10.2), s(6.6, 9.8), s(0, 10, 2), s(-3.4, 14.6, 1, { sway: [2.6, 0, 1.2] }), s(3.4, 6, 1, { sway: [2.6, 0, -1.2] })] },
  { outer: 5, inner: 0, pins: 4, any: 1, seeds: [s(-8.2, 9.2, 2, { w: 0 }), s(9, 14.6, 3, { w: 1 }), s(-3.2, 17.9, 1, { w: 2 }), s(-9.5, 16.4, 2, { w: 3 }), s(6.6, 9.8, 2, { w: 4 }), s(1.6, 16.6, 2, { w: 2 })] },
];
const clone = (st) => ({ ...st, seeds: st.seeds.map((q) => ({ ...q, w: q.w ?? st.inner })) });
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// distance from a point to the nearest solid thing of a world
export function clearance(w, x, y) {
  let d = 99;
  for (const p of WORLDS[w]) {
    if (p.t === 'wall') for (let i = 0; i < p.pts.length - 1; i++) d = Math.min(d, segDist(p.pts[i], p.pts[i + 1], x, y) - p.r);
    else if (p.t === 'bump' || p.t === 'gear') d = Math.min(d, Math.hypot(p.x - x, p.y - y) - p.r);
    else if (p.t === 'rotor') d = Math.min(d, Math.hypot(p.x - x, p.y - y) - p.len);
  }
  for (const u of UPPER) if (u.w === w) d = Math.min(d, segDist([u.x, u.y], [u.x - u.side * 1.85, u.y - 1], x, y) - 0.2);
  return d;
}
function segDist(a, b, x, y) { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy; let t = l ? ((x - a[0]) * dx + (y - a[1]) * dy) / l : 0; t = Math.max(0, Math.min(1, t)); return Math.hypot(a[0] + dx * t - x, a[1] + dy * t - y); }

// inside a closed place of its own world a star can't be reached by a shot: only a caged star with its nest may lie there
export function sealed(w, x, y) { return WORLDS[w].some((p) => p.ring && Math.hypot(p.ring[0] - x, p.ring[1] - y) < p.ring[2]) || w === 0 && (y > 14.4 && Math.abs(x) < 6.8 || x < -8.4 && y > 12.5) || w === 3 && y > 15.3 && x > -6.2 && x < -1.5; }
// After the six come laps: the same worlds in pairs he has never seen together, with new places to hit.
export const MODES = { twin: ['TWINS', 'two windows, one hand'], split: ['CURTAIN', 'the hand carries a whole half'], ring: ['EYE', 'a hole in the window'] };
export function stage(n, seed = 1) {
  if (n < STAGES.length) return clone(STAGES[n]);
  const R = rng(seed * 977 + n * 131), seeds = [], lowY = (x) => 5.4 + Math.max(0, Math.abs(x) - 3.1) * 0.5, add = (q, d = 3.2) => { if (seeds.every((o) => Math.hypot(o.x - q.x, o.y - q.y) > d)) seeds.push(q); };
  if (n === STAGES.length) { // every world at once, turning; the window is a hole in all of them
    add(s((R() < 0.5 ? -1 : 1) * 3.3, 9 + R() * 2, 1, { w: 4 })); // the upside-down world has its open ground between its rings
    for (let w = 0; w < 4; w++) for (let i = 0; i < 4000 && seeds.length < w + 2; i++) { const x = (R() * 2 - 1) * 6.5, y = 7.5 + R() * 5; if (y > lowY(x) + 1.2 && clearance(w, x, y) > 1.45 && !sealed(w, x, y)) add(s(x, y, 1, { w }), 2.6); }
    return clone({ outer: 6, inner: 5, pins: 2, seeds });
  }
  const k = n - STAGES.length - 1, mode = ['twin', 'split', 'ring'][k % 3], pairs = [[0, 3], [1, 4], [2, 0], [3, 1], [4, 2], [0, 4], [1, 3], [2, 5], [3, 5], [4, 0], [0, 2], [1, 5]], [outer, inner] = pairs[k % pairs.length];
  const topY = (x) => outer === 4 ? 20 - lowY(x) : 18.4, ok = (x, y) => y > lowY(x) + 1 && y < topY(x), W2 = (i) => mode === 'split' && i % 2 ? outer : inner;
  if (mode !== 'split') { for (const p of WORLDS[inner]) if (p.ring && ok(p.ring[0], p.ring[1]) && clearance(outer, p.ring[0], p.ring[1]) > -0.6 && !(outer === 0 && p.ring[0] < -8.9)) add(s(p.ring[0], p.ring[1], 2)); if (mode === 'twin') seeds.length = Math.min(seeds.length, 2);
    for (const p of WORLDS[outer]) if (seeds.length < 4 && p.ring && ok(p.ring[0], p.ring[1]) && clearance(inner, p.ring[0], p.ring[1]) > 1.35 && !sealed(inner, p.ring[0], p.ring[1])) add(s(p.ring[0], p.ring[1], 2)); }
  for (let i = 0; i < 6000 && seeds.length < 7; i++) { const x = (R() * 2 - 1) * 9, y = 7 + R() * 9, w = W2(i); if (ok(x, y) && clearance(w, x, y) > 1.45 && !sealed(w, x, y)) add(s(x, y, 1, { w, ...(i % 2 ? { sway: [1.3, 0.5, 1.2] } : {}) })); }
  return clone({ outer, inner, mode, pins: mode === 'split' ? 0 : 2, seeds: seeds.slice(0, 7) });
}
