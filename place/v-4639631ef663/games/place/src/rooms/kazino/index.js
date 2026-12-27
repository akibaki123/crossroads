// THE CASINO (an empty shell, 24 Dec): a blue ice cave at the end of the black passage, a mammoth's skeleton twice real size walking through it, everything that will be a game still a plain dark box.
// All numbers, no three.js. They are the plan's (sketches/casino/plan.py): the plan's metres [x left-right, y depth from the entrance wall] become the room's [x - DX, -y], so the door `in` is at 0 0.
// Heights are over the cave's floor. The door is on a ledge 3 m up. What stops him is `fences` (straight pieces one after another, plan.js): the ice's own foot line and the outlines of the boxes,
// so what is drawn and what is in the way are the same numbers. The floor boxes under them are only for heights and for which room he is in.
export const DX = 1.0;                                             // the door is this far right of the plan's zero (so the cave fits between the PC room and the hall)
export const P = (x, y) => [x - DX, -y];                           // the plan's metres -> the room's
export const LEDGE = 3.0, DOOR = { w: 0.94, h: 2.06 };
export const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

// --- the outline (the plan's OUT), splined as the plan splines it, then cut into pieces of about 0.8 m and roughed up
const OUT = [[-3, 0], [3.6, 0], [5.2, 1.9], [6.2, 4.2], [8.7, 4.8], [12.1, 4.9], [12.4, 7.9], [12.1, 11.0], [10.6, 13.2], [12.1, 15.6], [13.3, 18.3], [13.0, 21.2], [14.1, 23.8], [12.65, 25.82], [9.8, 25.3], [8.4, 22.6], [8.0, 19.6], [6.7, 17.6],
  [5.6, 19.3], [3.9, 21.5], [1.2, 22.0], [-1.6, 22.4], [-4.4, 21.85], [-6.7, 20.4], [-8.1, 18.9], [-10.2, 19.1], [-12.2, 17.8], [-12.5, 15.0], [-11.5, 13.0], [-8.8, 12.7], [-5.9, 11.75], [-9.2, 11.0], [-12.3, 9.9], [-12.6, 6.7], [-10.4, 4.5], [-6.6, 4.45], [-3.6, 3.0]];
function spline(p, k = 10, t = 0.15) {
  const n = p.length, S = []; for (let i = 0; i < n; i++) { const g = (j) => p[(i + j + n) % n], a = g(-1), b = g(0), e = g(1), f = g(2), q = [b[0] + (e[0] - a[0]) * t, b[1] + (e[1] - a[1]) * t], r = [e[0] - (f[0] - b[0]) * t, e[1] - (f[1] - b[1]) * t];
    for (let j = 0; j < k; j++) { const u = j / k; S.push([0, 1].map((m) => (1 - u) ** 3 * b[m] + 3 * (1 - u) ** 2 * u * q[m] + 3 * (1 - u) * u * u * r[m] + u ** 3 * e[m])); } }
  return S;
}
const nearDoor = (p) => [p[1] < 3 ? Math.min(5.3, Math.max(-3.2, p[0])) : p[0], Math.max(0, p[1])];
// the foot of the ice, the plan's metres: from the door's right jamb all the way round to its left one (counterclockwise)
export const FOOT = (() => {
  const path = [[DX + DOOR.w / 2, 0], [3.6, 0], ...spline(OUT).slice(11), [-3, 0], [DX - DOOR.w / 2, 0]].map(nearDoor), L = [0];
  for (let i = 1; i < path.length; i++) L.push(L[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
  const n = Math.round(L[L.length - 1] / 0.82), pts = [];
  for (let k = 0, i = 1; k <= n; k++) { const s = L[L.length - 1] * k / n; while (i < L.length - 1 && L[i] < s) i++; const u = (s - L[i - 1]) / (L[i] - L[i - 1] || 1); pts.push([0, 1].map((m) => path[i - 1][m] + (path[i][m] - path[i - 1][m]) * u)); }
  return pts.map((p, i) => { if (!i || i === n) return p; const a = pts[i - 1], b = pts[i + 1], tx = b[0] - a[0], ty = b[1] - a[1], m = Math.hypot(tx, ty) || 1, amp = p[1] < 1.6 ? 0.03 : p[1] < 3 ? 0.14 : 0.27, k = (hash(i * 3.7) * 2 - 1) * amp; return nearDoor([p[0] - ty / m * k, p[1] + tx / m * k]); });
})();
export const inFoot = (x, y) => { let c = false; for (let i = 0, j = FOOT.length - 1; i < FOOT.length; j = i++) { const a = FOOT[i], b = FOOT[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
export const toFoot = (x, y) => { let d = 1e9; for (let i = 0; i < FOOT.length; i++) { const a = FOOT[i], b = FOOT[(i + 1) % FOOT.length], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); d = Math.min(d, Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t)); } return d; };
// the spot of the ice nearest a plan spot, and the way out of the wall there (into the cave)
export function wallAt(x, y) { let b = 0, d = 1e9; for (let i = 1; i < FOOT.length - 1; i++) { const q = Math.hypot(FOOT[i][0] - x, FOOT[i][1] - y); if (q < d) { d = q; b = i; } } const a = FOOT[Math.max(0, b - 2)], c = FOOT[Math.min(FOOT.length - 1, b + 2)], tx = c[0] - a[0], ty = c[1] - a[1], m = Math.hypot(tx, ty) || 1; return { x: FOOT[b][0], y: FOOT[b][1], nx: -ty / m, ny: tx / m }; }

// --- the mammoth's own frame: u along him from the skull toward the tail, v to his left of that (the plan's M)
export const HEAD = [-0.5, 10.5], TAIL = [4.75, 17.35];
const AL = Math.hypot(TAIL[0] - HEAD[0], TAIL[1] - HEAD[1]); export const LONG = AL, U = [(TAIL[0] - HEAD[0]) / AL, (TAIL[1] - HEAD[1]) / AL];
export const M = (u, v) => [HEAD[0] + U[0] * u - U[1] * v, HEAD[1] + U[1] * u + U[0] * v];
// his feet (u, v): one foreleg ahead. The heap in his ribs and the stair at his hind leg
export const FEET = [{ u: 0.95, v: 1.7, front: true }, { u: 2.2, v: -1.7, front: true }, { u: 7.7, v: 1.6 }, { u: 8.55, v: -1.6 }];
export const BELLY = { u: 5.1, v: 0, a: 1.95, b: 1.45, top: 2.82 }, STAIR = { u: 6.9, v: -2.5, r: 0.98 }, DECK = { y: 3.02, r: 1.3 };

// --- everything that will be a thing one day. ONE LINE EACH: its place in the plan's metres. at: middle; w x d, turned `turn` degrees; or r: round; h: how tall; y: what it stands on.
// A real thing later takes its box's place with one line in build.js (MADE); what stops him stays this line.
const deg = 180 / Math.PI, F = Math.atan2(U[0], -U[1]) * deg;       // (the way across the mammoth)
const bar = () => { const L = [], R = []; for (let i = 0; i <= 6; i++) { const y = 5.2 + i, s = Math.sin(Math.PI * i / 6); L.push([11.4 - 1.45 * Math.max(0, s) ** 0.75, y]); R.push([11.45 - 0.25 * s, y]); } return [...R, ...L.slice(1, -1).reverse()]; };
const slots = () => { const T = []; const right = [[11.3, 14.6], [11.9, 15.7], [12.5, 16.9], [13.0, 18.2], [13.1, 19.5], [12.9, 20.7], [13.1, 21.9]], left = [[8.0, 19.1], [8.2, 20.5], [8.5, 21.8]];
  [...right, ...left].forEach(([x, y], i) => { const q = wallAt(x, y); T.push([`slot${i + 1}`, { at: [q.x + q.nx * 0.6, q.y + q.ny * 0.6], w: 0.9, d: 0.72, turn: Math.atan2(q.ny, q.nx) * deg - 90, h: 1.72, kind: 'slot' }]); }); return T; };
const door = () => { const q = wallAt(-9.1, 19.5); return { at: [q.x + q.nx * 0.3, q.y + q.ny * 0.3], w: 1.8, d: 0.4, turn: Math.atan2(q.ny, q.nx) * deg - 90, h: 2.6, kind: 'door' }; };
// blocks of clear ice standing against the wall nearest a plan spot, their front into the cave
const iced = (x, y, w, h) => { const q = wallAt(x, y); return { at: [q.x + q.nx * 0.5, q.y + q.ny * 0.5], w, d: 0.66, turn: Math.atan2(q.ny, q.nx) * deg - 90, h, kind: 'ice' }; };
export const THINGS = {
  loser1: iced(-4.4, 21.9, 1.05, 2.35), loser2: iced(-5.8, 21.1, 1.05, 2.5), loser3: iced(-7.3, 19.9, 1.0, 1.95), dress: iced(1.55, 22.1, 1.05, 2.7),
  roulette: { at: [-2.6, 7.8], r: 1.95, h: 0.95 },
  blackjack1: { at: M(4.9, 3.95), w: 2.4, d: 1.3, turn: F - 90, h: 0.95 },
  blackjack2: { at: M(4.15, -3.9), w: 2.4, d: 1.3, turn: F + 90, h: 0.95 },
  craps: { at: [5.75, 6.25], w: 3.4, d: 1.65, turn: 14, h: 0.95 },
  bar: { at: [10.7, 8.2], poly: bar(), h: 1.14 },
  wheel: { at: [-1.35, 21.0], w: 4.3, d: 1.0, turn: -3, h: 4.3, kind: 'disc' },
  plinko: { at: [3.05, 20.3], w: 1.9, d: 1.7, turn: -32, h: 1.06 },
  stove: { at: [-10.55, 13.85], w: 1.55, d: 1.1, turn: -84, h: 0.95, kind: 'stove' },
  ...Object.fromEntries(slots()),
  giant: { at: [11.55, 24.2], w: 3.0, d: 1.5, turn: -14, h: 3.4, kind: 'slot' },
  cashier: { at: [3.85, 2.75], w: 1.7, d: 1.7, turn: 0, h: 2.75, kind: 'cage' },
  sofa1: { at: [-9.55, 7.0], w: 2.6, d: 0.95, turn: 90, h: 0.55, kind: 'sofa' },
  sofa2: { at: [-9.9, 5.3], w: 1.7, d: 0.9, turn: 0, h: 0.55, kind: 'sofa' },
  sofa3: { at: [-10.1, 8.75], w: 1.7, d: 0.9, turn: 180, h: 0.55, kind: 'sofa' },
  tv1: { at: [-11.15, 5.75], w: 1.05, d: 0.16, turn: 90, h: 1.95, kind: 'tv' },
  tv2: { at: [-11.6, 7.05], w: 1.12, d: 0.16, turn: 90, h: 1.95, kind: 'tv' },
  tv3: { at: [-11.7, 8.35], w: 1.12, d: 0.16, turn: 90, h: 1.95, kind: 'tv' },
  clerk: { at: [-7.5, 5.45], w: 1.8, d: 0.6, turn: -5, h: 1.05 },
  drum: { at: [-7.25, 9.15], w: 1.3, d: 1.0, turn: 0, h: 1.7, kind: 'drum' },
  pawn: { at: [-10.7, 16.4], w: 0.55, d: 2.1, turn: 0, h: 1.05, y: 1.2 },
  guests: door(),
};
// a thing's outline in the plan's metres, counterclockwise
export function outlineOf(T) {
  if (T.poly) return T.poly;
  if (T.r) return Array.from({ length: 16 }, (_, i) => [T.at[0] + Math.cos(i * Math.PI / 8) * T.r, T.at[1] + Math.sin(i * Math.PI / 8) * T.r]);
  const c = Math.cos(T.turn / deg), s = Math.sin(T.turn / deg); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const x = i * T.w / 2, y = j * T.d / 2; return [T.at[0] + x * c - y * s, T.at[1] + x * s + y * c]; });
}
const oval = (u, v, a, b, n = 16) => Array.from({ length: n }, (_, i) => { const q = i / n * Math.PI * 2; return M(u + Math.cos(q) * a, v + Math.sin(q) * b); });

// --- what stops him: [x0, z0, x1, z1, nx, nz (the good side), both sides, top over the floor]
const fences = [];
const seg = (a, b, nx, ny, both, top) => { const p = P(...a), q = P(...b); fences.push([p[0], p[1], q[0], q[1], nx, -ny, both, top]); };
for (let i = 0; i < FOOT.length - 1; i++) { const a = FOOT[i], b = FOOT[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy) || 1; seg(a, b, -dy / m, dx / m, false, 12); }
const block = (pts, top) => { let A = 0; pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length]; A += a[0] * b[1] - b[0] * a[1]; }); const s = A > 0 ? 1 : -1; pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length], dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy) || 1; seg(a, b, s * dy / m, -s * dx / m, false, top); }); };
for (const T of Object.values(THINGS)) block(outlineOf(T), (T.y || 0) + T.h);
for (const f of FEET) block(oval(f.u, f.v, 0.52, 0.52, 10), 5);
block(oval(BELLY.u, BELLY.v, BELLY.a, BELLY.b), BELLY.top);
block(oval(STAIR.u, STAIR.v, STAIR.r, STAIR.r, 12), 4);
const rail = (a, b, top) => { const dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy) || 1; seg(a, b, -dy / m, dx / m, true, top); };

// --- the ledges and their steps (the plan's metres: x0, y0, x1, y1)
export const ENTRY = { ledge: [DX - 1.95, 0, DX + 1.95, 1.45], stair: [DX - 1.45, 1.45, DX + 1.45, 5.65], steps: 15 };   // (both about the door's middle: his 24 Dec 22:48 "entrance door is not alligned")
export const PAWN = { h: 1.2, ledge: [-12.9, 14.8, -9.6, 18.4], stair: [-9.6, 15.45, -8.05, 16.65], steps: 6 };
{ const [a, b, c, d] = ENTRY.ledge, [e, , g, h] = ENTRY.stair; rail([a, 0], [a, d], LEDGE + 1); rail([c, 0], [c, d], LEDGE + 1); rail([a, d], [e, d], LEDGE + 1); rail([g, d], [c, d], LEDGE + 1); rail([e, d], [e, h], LEDGE + 1); rail([g, d], [g, h], LEDGE + 1); }
{ const [a, b, c, d] = PAWN.ledge, [, f, g, h] = PAWN.stair, top = PAWN.h + 1; rail([c, b], [c, f], top); rail([c, h], [c, d], top); rail([a, b], [c, b], top); rail([a, d], [c, d], top); rail([c, f], [g, f], top); rail([c, h], [g, h], top); }

// --- the floor boxes: the ledges and steps first (the first box a spot is in gives its height), then the cave cut into metre strips
const HIGH = 9.2, box = ([x0, y0, x1, y1], more) => ({ r: [x0 - DX, -y1, x1 - DX, -y0], top: HIGH, ...more });
const floor = [
  box(PAWN.stair, { y: PAWN.h, y1: 0, along: 'x', steps: PAWN.steps }), box(PAWN.ledge, { y: PAWN.h }),      // (the pawn shop's: down to the right)
  box(ENTRY.ledge, { y: LEDGE }), box(ENTRY.stair, { y: 0, y1: LEDGE, along: 'z', steps: ENTRY.steps }),   // (the way in: up toward the door, the room's +z)
];
for (let y = 0; y < 27; y++) { let from = null; for (let i = 0; i <= 30; i++) { const x = -14 + i, cx = x + 0.5, cy = y + 0.5, on = i < 30 && (inFoot(cx, cy) || toFoot(cx, cy) < 1.0);
  if (on && from == null) from = x; if (!on && from != null) { let a = from, b = x; if (y < 3) { a = Math.max(a, -3.35); b = Math.min(b, 5.5); } floor.push(box([a, y, b, y + 1], { y: 0 })); from = null; } } }

// --- the lamps (they light whoever walks here; the cave's own colours are worked from the same spots in cave.js). warm: amber where the bar, the roulette and the den will stand
const lamp = (x, y, h, color, power, size = 0.14, shine = 1) => ({ at: [x - DX, h, -y], color, power, size, shine, soft: 0.2, far: 11 });
export const lights = [
  lamp(-2.6, 7.8, 3.0, 0xffaa4a, 2.4), lamp(10.2, 8.2, 2.7, 0xff9c3a, 2.2), lamp(-10.0, 7.0, 2.6, 0xffa050, 2.0), lamp(5.75, 6.3, 2.9, 0xffb060, 1.6),
  lamp(...M(5.1, 0), 2.6, 0xffc04a, 2.2, 0.14, 0), lamp(10.9, 18.8, 2.7, 0xffb058, 1.7), lamp(11.3, 23.2, 3.0, 0xffa844, 1.8), lamp(-10.4, 16.4, 3.4, 0xffac5a, 1.4),
  lamp(DX, 2.2, 6.0, 0xffd8a8, 1.6, 0.1, 0.6), lamp(-1.4, 19.6, 4.0, 0xffb868, 1.5), lamp(-4, 14, 6.5, 0x7ab8ff, 2.2, 0.3, 0.5), lamp(5, 9.5, 6.8, 0x8ac8ff, 2.0, 0.3, 0.5),
];

export default {
  shape: {
    height: HIGH, floor, fences,
    doors: { in: { at: [0, 0], face: 's', w: DOOR.w, h: DOOR.h, kind: 'open', y: LEDGE } },
    solids: [],
  },
  ambient: { lo: [0.07, 0.085, 0.13], hi: [0.13, 0.19, 0.3] }, tint: 0x0a1c30, lights,
  build: () => import('./build.js'),
};
