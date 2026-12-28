// MAMMOTH: the machine's geometry, in real inches. x right, y up the table, z up from the playfield.
// Shared by the physics (sim.js) and the picture (view/*). The play area is x 0..21.5, the shooter lane 21.5..23.
export const W = 23, PW = 21.5, H = 48, CX = 10.75, R = 0.531; // the ball is 27 mm
export const mir = (x) => PW - x;

// ---- flippers: 3.2 inch from the pivot to the tip, resting 30 degrees down, up 24 degrees
export const FLIPPERS = [
  { id: 'L', side: 'l', layer: 0, x: 7.2, y: 7.0, len: 2.95, r0: 0.42, r1: 0.27, rest: -30, up: 27, dir: 1 },
  { id: 'R', side: 'r', layer: 0, x: 14.3, y: 7.0, len: 2.95, r0: 0.42, r1: 0.27, rest: 210, up: 153, dir: -1 },
  { id: 'SL', side: 'l', layer: 1, x: 2.3, y: 36.4, len: 1.5, r0: 0.3, r1: 0.2, rest: -28, up: 26, dir: 1 },
  { id: 'SR', side: 'r', layer: 1, x: 6.9, y: 36.4, len: 1.5, r0: 0.3, r1: 0.2, rest: 208, up: 154, dir: -1 },
  { id: 'CL', side: 'l', layer: 2, x: 8.3, y: 16.0, len: 1.75, r0: 0.32, r1: 0.21, rest: -28, up: 27, dir: 1 },
  { id: 'CR', side: 'r', layer: 2, x: 13.2, y: 16.0, len: 1.75, r0: 0.32, r1: 0.21, rest: 208, up: 153, dir: -1 },
];
export const SUMMIT_Z = 7.2, CAVE_Z = -3.4, LZ = [0, SUMMIT_Z, CAVE_Z];

// ---- statics. seg: [x1,y1,x2,y2], mat, optional id / gate / rad (thickness radius)
const S = [], P = [], A = [];
const seg = (x1, y1, x2, y2, mat = 'metal', o = {}) => { S.push({ x1, y1, x2, y2, mat, layer: 0, rad: 0, ...o }); return S[S.length - 1]; };
const post = (x, y, r = 0.2, mat = 'rubber', o = {}) => { P.push({ x, y, r, mat, layer: 0, ...o }); return P[P.length - 1]; };
const arc = (x, y, r, a0, a1, mat = 'metal', o = {}) => { A.push({ x, y, r, a0, a1, mat, layer: 0, ...o }); return A[A.length - 1]; };
const line = (pts, mat, o) => { for (let i = 1; i < pts.length; i++) seg(...pts[i - 1], ...pts[i], mat, o); };

// outer walls
seg(0, 26.3, 0, 36.5, 'wood', { show: 'wall' });
arc(11.5, 36.5, 11.5, 0, 180, 'metal', { show: 'wall' });
seg(23, 5, 23, 36.5, 'wood', { show: 'wall' });
seg(21.5, 4.6, 21.5, 35.6, 'wood', { show: 'divider' });
seg(21.5, 5.4, 23, 5.4, 'rubber', { show: 'none', id: 'plungerTip' });
seg(21.55, 35.6, 22.95, 39.6, 'metal', { gate: [-0.943, 0.33], id: 'laneGate', show: 'gate' });

// both lower sides, mirrored. The lip above each outlane reaches over it, so a ball coming down the side rolls past it into the inlane
const LIP = globalThis.LIP || [3.3, 15.9], TIP = globalThis.TIP || [3.4, 14.4], OW = globalThis.OW || 2.0;
for (const m of [0, 1]) {
  const X = m ? mir : (x) => x, side = m ? 'r' : 'l';
  // the bank wall: a target bank stands in front of this
  seg(X(1.22), 24.3, X(0), 26.3, 'metal', { show: 'low' });
  seg(X(0.25), 18.7, X(1.22), 24.3, 'metal', { show: 'low', id: 'bankBack' + side });
  line([[X(0.25), 18.7], [X(0.15), 18.3]], 'metal', { show: 'low' });
  const LY = 18.3 + (LIP[1] - 18.3) * (OW - 0.15) / (LIP[0] - 0.15); seg(X(0.15), 18.3, X(OW), LY, 'guide', { show: 'low' }); seg(X(OW), LY, X(OW), LIP[1] - 1.0, 'metal', { show: 'none' });
  seg(X(OW), LY, X(LIP[0]), LIP[1], 'guide', { show: 'low', id: 'lip' + side, fast: 40, gate: [m ? -0.61 : 0.61, 0.79] }); seg(X(LIP[0]), LIP[1], X(OW), LIP[1] - 1.0, 'metal', { show: 'low', gate: [m ? -0.61 : 0.61, 0.79], id: 'under' + side, fast: 40 });
  seg(X(OW), LIP[1] - 1.0, X(OW), 5, 'metal', { show: 'low' });
  // lane guide between inlane and outlane, then down to the flipper
  post(X(TIP[0]), TIP[1], 0.1, 'guide');
  seg(X(TIP[0]), TIP[1], X(3.62), 13.2, 'guide', { show: 'guide' }); seg(X(3.62), 13.2, X(3.62), 9.55, 'metal', { show: 'guide' });
  seg(X(3.62), 9.55, X(6.93), 7.64, 'metal', { show: 'guide' });
  // slingshot
  post(X(5.35), 16.2, 0.22, 'rubber'); post(X(5.35), 11.0, 0.2, 'rubber'); post(X(7.45), 10.25, 0.2, 'rubber');
  seg(X(5.15), 16.2, X(5.15), 11.0, 'rubber', { show: 'none' });
  seg(X(5.25), 10.82, X(7.37), 10.07, 'rubber', { show: 'none' });
  seg(X(5.55), 16.25, X(7.65), 10.32, 'sling', { show: 'none', id: 'sling' + side, kick: 62 });
}

// orbits: inner guides
seg(3.0, 28.0, 2.3, 31.0, 'metal', { show: 'rail' }); seg(2.3, 31.0, 2.3, 36.5, 'metal', { show: 'rail' });
arc(11.5, 36.5, 9.2, 104, 180, 'metal', { show: 'rail' });
post(3.05, 27.9, 0.12, 'guide');
seg(18.5, 28.0, 19.2, 30.4, 'metal', { show: 'rail' });
post(18.45, 27.9, 0.12, 'guide');
seg(19.2, 30.4, 19.2, 33.5, 'metal', { gate: [1, 0], id: 'popGate', show: 'gate' });
seg(19.2, 33.5, 19.2, 36.5, 'metal', { show: 'rail' });
arc(11.5, 36.5, 7.7, 0, 34, 'metal', { show: 'rail' });
seg(17.88, 40.8, 17.15, 42.9, 'metal', { show: 'rail' }); post(17.12, 42.98, 0.14);
// the up-post that stops a plunged ball above the lanes
seg(10.2, 45.2, 10.0, 48, 'stop', { id: 'stopPost', gate: [1, 0], active: false, show: 'none' });

// top lanes I C E: three lanes, four dividers
export const LANES = [11.55, 13.25, 14.95].map((x, i) => ({ x, y: 43.0, id: 'lane' + i }));
for (const x of [10.7, 12.4, 14.1, 15.8]) { seg(x, 42.2, x, 43.9, 'metal', { show: 'guide' }); post(x, 43.95, 0.12); post(x, 42.15, 0.12); }
// pop region walls
line([[9.27, 45.43], [10.7, 43.9]], 'metal', { show: 'low' });
line([[10.7, 42.2], [11.9, 38], [12.9, 33.6]], 'rubber', { show: 'low' });
seg(12.9, 33.6, 19.2, 30.4, 'metal', { show: 'low' });
export const POPS = [{ x: 13.8, y: 38.9 }, { x: 17.4, y: 38.9 }, { x: 15.7, y: 35.5 }].map((p, i) => ({ ...p, r: 1.25, id: 'pop' + i }));
for (const p of POPS) post(p.x, p.y, p.r, 'pop', { id: p.id, kick: 68 });

// ---- the shots' faces
export const RAMP_L = { ax: 4.05, ay: 25.42, bx: 6.8, by: 26.45 }, RAMP_R = { ax: 14.8, ay: 26.5, bx: 17.45, by: 25.42 };
seg(3.05, 27.8, 4.05, 25.42, 'guide', { show: 'low' }); post(4.05, 25.42, 0.1, 'guide');
post(6.8, 26.45, 0.14); seg(6.8, 26.45, 6.9, 29.2, 'metal', { show: 'low' });
seg(6.9, 29.2, 8.75, 29.4, 'target', { id: 'cat', show: 'none' });
seg(8.75, 29.4, 9.1, 28.3, 'rubber', { show: 'none' });
// the ice block's prow
seg(9.1, 28.3, 10.75, 27.5, 'ice', { id: 'iceL', show: 'none' });
seg(10.75, 27.5, 12.4, 28.3, 'ice', { id: 'iceR', show: 'none' });
// the scoop
seg(12.4, 28.3, 12.75, 31.3, 'dead', { show: 'low' }); seg(12.75, 31.3, 14.65, 31.3, 'dead', { show: 'low' });
seg(14.65, 31.3, 14.75, 26.6, 'dead', { show: 'low' }); post(14.78, 26.5, 0.1, 'dead');
post(17.45, 25.42, 0.1, 'guide'); seg(17.45, 25.42, 18.45, 27.8, 'guide', { show: 'low' });
export const SCOOP = { x: 13.75, y: 30.3, r: 0.95 };
export const GRAB = { x: 10.75, y: 26.75, r: 1.9 };

// ---- targets: left bank of four drops T U S K, right bank of three standups A X E
export const TARGETS = [];
const bank = (n, m, kind, names) => {
  const X = m ? mir : (x) => x, off = 0.28;
  const x1 = 0.25, y1 = 18.7, x2 = 1.22, y2 = 24.3, L = Math.hypot(x2 - x1, y2 - y1), dx = (x2 - x1) / L, dy = (y2 - y1) / L;
  const w = 1.3, gap = kind === 'drop' ? 0.07 : 0.55, tot = n * w + (n - 1) * gap;
  for (let i = 0; i < n; i++) {
    const s0 = (L - tot) / 2 + i * (w + gap), k = m ? i : i;
    const ox = dy * off, oy = -dx * off;
    const a = [x1 + dx * s0 + ox, y1 + dy * s0 + oy], b = [x1 + dx * (s0 + w) + ox, y1 + dy * (s0 + w) + oy];
    TARGETS.push({ id: names[n - 1 - k], kind, x1: X(a[0]), y1: a[1], x2: X(b[0]), y2: b[1], cx: X((a[0] + b[0]) / 2), cy: (a[1] + b[1]) / 2, nx: m ? -dy : dy, ny: -dx });
  }
};
bank(4, 0, 'drop', ['T', 'U', 'S', 'K']); bank(3, 1, 'stand', ['A', 'X', 'E']);
for (const t of TARGETS) seg(t.x1, t.y1, t.x2, t.y2, 'target', { id: 'tgt' + t.id, show: 'none', drop: t.kind === 'drop' });

// ---- the summit (layer 1)
const s1 = { layer: 1, show: 'summit' };
line([[0.4, 37.75], [0.4, 42.2], [2.4, 45.4], [6.8, 45.4], [8.8, 42.2], [8.8, 37.75]], 'rubber', s1);
seg(0.4, 37.75, 2.1, 36.78, 'metal', s1); seg(8.8, 37.75, 7.1, 36.78, 'metal', s1); seg(2.1, 36.78, 2.9, 34.3, 'metal', s1); seg(7.1, 36.78, 6.3, 34.3, 'metal', s1);
export const BELL = { x: 4.6, y: 44.5, r: 0.8 };
post(BELL.x, BELL.y, BELL.r, 'bell', { id: 'bell', layer: 1, kick: 26 });
seg(1.25, 41.4, 2.5, 43.3, 'target', { id: 'peakL', layer: 1, show: 'none' }); seg(7.95, 41.4, 6.7, 43.3, 'target', { id: 'peakR', layer: 1, show: 'none' });
post(1.25, 41.4, 0.15, 'rubber', { layer: 1 }); post(7.95, 41.4, 0.15, 'rubber', { layer: 1 });
seg(2.5, 43.3, 3.9, 44.65, 'rubber', { layer: 1, show: 'summit' }); seg(6.7, 43.3, 5.3, 44.65, 'rubber', { layer: 1, show: 'summit' });
seg(1.25, 41.4, 0.4, 40.6, 'rubber', { layer: 1, show: 'summit' }); seg(7.95, 41.4, 8.8, 40.6, 'rubber', { layer: 1, show: 'summit' });

// ---- the ice cave (layer 2): under the middle of the table, the floor slides open above it
const c2 = { layer: 2, show: 'cave' };
line([[5.4, 17.7], [5.4, 22.3], [7.3, 25.0], [14.2, 25.0], [16.1, 22.3], [16.1, 17.7]], 'rubber', c2); seg(5.4, 17.7, 8.05, 16.38, 'metal', c2); seg(16.1, 17.7, 13.45, 16.38, 'metal', c2);
export const CRYSTALS = [[6.75, 20.3], [8.35, 22.7], [10.75, 21.0], [13.15, 22.7], [14.75, 20.3]].map(([x, y], i) => ({ x, y, r: 0.42, id: 'cry' + i }));
for (const p of CRYSTALS) post(p.x, p.y, p.r, 'crystal', { id: p.id, layer: 2, kick: 30 });
// the heart won: s the four signs stand in the ice before the floor shuts, and till the ball is on its way up (view/cave.js; signs.js knows which four)
export const SHOWN = { first: 1.0, each: 1.0, shut: 7.0, up: 7.8 };
// a billion without the heart: the ice takes the whole table and shows the same four. s from the stop: the floor opens, the signs' own clock (SHOWN) starts, it all cracks, play goes on
export const FROST = { at: 1e9, open: 0.9, signs: 1.2, crack: 9.2, end: 9.8, save: 8 };
export const HEART = { x: 10.75, y: 24.0 }; seg(9.7, 23.75, 11.8, 23.75, 'rubber', { layer: 2, id: 'heartGate', show: 'none' }); seg(9.7, 23.75, 9.5, 25, 'metal', c2); seg(11.8, 23.75, 12.0, 25, 'metal', c2);
export const HOLE = [[8.3, 10.75], [13.2, 10.75], [16.0, 16.8], [16.0, 21.1], [5.5, 21.1], [5.5, 16.8]]; // the opening in the playfield

export const SEGS = S, POSTS = P, ARCS = A;

// ---- ramps and rails: centre lines [x,y,z,halfWidth]; w = half width of the ball's freedom (0 = wire rail)
const RAIL = 0.02;
export const TRACKS = {
  // left ramp: up, round behind the mammoth, over the pops, down the right side to the right inlane
  L: { mouth: RAMP_L, k: 0.35, kr: 1.05, pts: [[5.425, 25.94, 0, 0.82], [4.7, 28.4, 0.75, 0.62], [4.15, 31, 1.75, 0.42], [4.5, 34, 2.9, 0.38], [6.4, 37.6, 3.8, 0.38], [9.4, 40.2, 4.15, 0.36], [13, 41.2, 4.2, 0.2], [16.8, 40.4, 4.1, RAIL], [19.6, 37.2, 3.9, RAIL], [20.75, 32.5, 3.6, RAIL], [20.8, 26, 3.15, RAIL], [20.35, 20.5, 2.75, RAIL], [18.6, 16.9, 2.2, RAIL], [17.2, 14.9, 1.5, RAIL], [17.05, 13.4, 1.0, RAIL]] },
  // right ramp: steeper, crosses high over the left one, down the left side to the left inlane
  R: { mouth: RAMP_R, k: 0.35, kr: 1.05, pts: [[16.075, 25.94, 0, 0.82], [16.8, 28.4, 0.95, 0.62], [17.3, 31, 2.1, 0.42], [16.9, 34, 3.6, 0.38], [14.6, 36.9, 4.9, 0.38], [11, 38.3, 5.6, 0.36], [7.4, 38.4, 5.7, 0.2], [3.8, 37.0, 5.5, RAIL], [1.3, 33.4, 5.0, RAIL], [0.75, 28.5, 4.4, RAIL], [0.75, 24, 3.7, RAIL], [1.3, 19.8, 2.9, RAIL], [2.9, 16.9, 2.2, RAIL], [4.3, 14.9, 1.5, RAIL], [4.45, 13.4, 1.0, RAIL]] },
  // summit's way down, joining the left rail
  S: { k: 1.0, kr: 1.05, pts: [[4.6, 34.2, 7.0, 0.3], [4.2, 32.6, 6.4, RAIL], [2.9, 30.6, 6.2, RAIL], [2.2, 28, 5.9, RAIL], [2.0, 24, 5.3, RAIL], [2.5, 20, 4.5, RAIL], [3.6, 17.2, 3.6, RAIL], [4.35, 14.9, 2.6, RAIL], [4.45, 13.4, 1.9, RAIL]] },
};
export function buildTrack(t) { // even samples every 0.1 inch with tangent, curvature (left positive) and height slope
  const P0 = t.pts, n = P0.length, cat = (i, u, c) => {
    const g = (k) => P0[Math.max(0, Math.min(n - 1, k))][c], a = g(i - 1), b = g(i), d = g(i + 1), e = g(i + 2);
    return 0.5 * (2 * b + (d - a) * u + (2 * a - 5 * b + 4 * d - e) * u * u + (3 * b - a - 3 * d + e) * u * u * u);
  };
  const fine = [];
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < 60; k++) fine.push([0, 1, 2, 3].map((c) => cat(i, k / 60, c)));
  fine.push(P0[n - 1].slice());
  const cum = [0]; for (let i = 1; i < fine.length; i++) cum.push(cum[i - 1] + Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1], fine[i][2] - fine[i - 1][2]));
  const len = cum[cum.length - 1], N = Math.round(len / 0.1), ds = len / N, q = []; let j = 0;
  for (let i = 0; i <= N; i++) { const s = i * ds; while (j < cum.length - 2 && cum[j + 1] < s) j++; const f = (s - cum[j]) / (cum[j + 1] - cum[j] || 1); q.push(fine[j].map((v, c) => v + (fine[j + 1][c] - v) * Math.min(1, f))); }
  const tx = [], ty = [], dz = [], dh = [], kap = [];
  for (let i = 0; i <= N; i++) { const a = q[Math.max(0, i - 2)], b = q[Math.min(N, i + 2)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, l3 = Math.hypot(l, b[2] - a[2]); tx.push((b[0] - a[0]) / l); ty.push((b[1] - a[1]) / l); dz.push((b[2] - a[2]) / l3); dh.push((b[2] - a[2] + 0.1132 * (b[1] - a[1])) / l3); }
  for (let i = 0; i <= N; i++) { const a = Math.max(0, i - 3), b = Math.min(N, i + 3); kap.push(Math.asin(Math.max(-1, Math.min(1, tx[a] * ty[b] - ty[a] * tx[b]))) / ((b - a) * ds)); }
  return { ...t, q, tx, ty, dz, dh, kap, len, ds, N };
}

// ---- sensors: circles on a layer
export const SENSORS = [
  ...LANES.map((l) => ({ id: l.id, x: l.x, y: 42.9, r: 0.55, layer: 0 })),
  { id: 'orbL', x: 1.15, y: 30.5, r: 0.9, layer: 0 }, { id: 'orbR', x: 20.35, y: 29.0, r: 0.9, layer: 0 },
  { id: 'orbTop', x: 5.0, y: 45.0, r: 1.35, layer: 0 }, { id: 'orbTopR', x: 20.2, y: 42.6, r: 1.6, layer: 0 },
  { id: 'inL', x: 4.4, y: 12.6, r: 0.6, layer: 0 }, { id: 'inR', x: mir(4.4), y: 12.6, r: 0.6, layer: 0 },
  { id: 'outL', x: 2.81, y: 12.4, r: 0.6, layer: 0 }, { id: 'outR', x: mir(2.81), y: 12.4, r: 0.6, layer: 0 },
];
