// THE CROWD, what everybody does. Pure, stepped DT at a time on the house's clock, the same on every page: only + - * / and the root, chance from its own seed, places kept in 1/1024 m. Nothing is sent but what
// frightens or pleases them (inputs with a time); a page that comes later gets save(). A page whose sum differs asks for the keeper's (index.js).
import { hunting, LOST } from './hunt.js';
// (mooch, core/mooch.js: somebody comes up to a player: back towards him, come the last steps, by: he stands beside him; p.mo: [x, y, z of where he stands, x, z of whom he looks at], or 0; the finger or a slap: he stays by for a moment, huff or slapL slapR, and walks off, or runs, soreL soreR: p.mo[5] the hand's side)
//   A person: st  walk idle | ice (frozen by a great cold) | out won (out of a door, glad) | play (at a machine) aside (he has made room for a player) | sit watch work (at a perch) | run freeze fall hold (fear) | back stare (after it) | gone, and what hunt.js adds (hurt people, those who clean up after it)       f 0..1 his fear      x y z, dx dz which way he faces
export const DT = 0.2, LATE = 0.4;     // s a step; how far behind the clock the crowd lives, so a fright reaches every page before it happens
export const CROWD = {
  COUNT: 152, FREE: 2, QUIET: 0.12,                 // people; seats left free at every table
  WALK: [0.9, 1.45], RUN: [3.4, 5.2], BACK: [0.8, 1.15],       // m/s
  COLD: 5, ICED: [4, 6.5],             // m/s a great cold travels; s they stand frozen
  WAVE: 9, REACH: [7, 24],             // m/s a fright travels by itself; m it reaches at strength 0 and 1 more
  NEAR: 4.6, CATCH: 0.17, TELL: 3.2, SPENT: 14,   // m from one to the next; how much of his fear jumps over a step; s he frightens others; s nobody but a new fright can move him again
  ALARM: 0.42, CALM: 0.055,            // from what fear he does something; how much of it goes in a second
  RUNS: 0.62, FREEZES: 0.22,           // of those on their feet; the rest fall (the nearest run more often)
  STARE: [5, 12], STAY: [18, 70],      // s
};
const PROUD = [['bow', 1.1], ['count', 1.8], ['wave', 1.5]];   // what somebody who has won does when he is out of the door, s
const Q = (v) => Math.round(v * 1024) / 1024, len = (x, z) => Math.sqrt(x * x + z * z);

export function graphOf(walks) { // the walks as points and ways between them
  const N = [], at = {}; for (const w of walks) at[w.id] = w.points.map((p, i) => { N.push({ x: p[0], y: p[1], z: p[2], to: [] }); const k = N.length - 1; if (i) join(k - 1, k); return k; });
  function join(a, b) { if (a !== b && !N[a].to.includes(b)) { N[a].to.push(b); N[b].to.push(a); } }
  for (let i = 0; i < N.length; i++) for (let j = 0; j < i; j++) if (len(N[i].x - N[j].x, N[i].z - N[j].z) < 0.6 && Math.abs(N[i].y - N[j].y) < 0.6) join(i, j);   // (chains that share a point)
  const meet = (a, b) => a.some((i) => N[i].to.some((j) => b.includes(j)));
  for (const w of walks) for (const o of w.links || []) { let b = null; if (!at[o] || meet(at[w.id], at[o])) continue; for (const i of at[w.id]) for (const j of at[o] || []) { const d = len(N[i].x - N[j].x, N[i].z - N[j].z) + Math.abs(N[i].y - N[j].y) * 3; if (!b || d < b[0]) b = [d, i, j]; } if (b) join(b[1], b[2]); }
  const ends = N.map((n, i) => i).filter((i) => N[i].to.length === 1), tables = new Map();
  const near = (x, z, y = null) => { let b = -1, bd = 1e9; for (let i = 0; i < N.length; i++) { const d = len(N[i].x - x, N[i].z - z) + (y == null ? 0 : Math.abs(N[i].y - y) * 4); if (d < bd) { bd = d; b = i; } } return b; };
  const way = (goal) => { let T = tables.get(goal); if (T) return T; const D = N.map(() => 1e9), done = N.map(() => false); T = N.map(() => goal); D[goal] = 0; for (;;) { let u = -1; for (let i = 0; i < N.length; i++) if (!done[i] && D[i] < 1e8 && (u < 0 || D[i] < D[u])) u = i; if (u < 0) break; done[u] = true; for (const v of N[u].to) { const d = D[u] + len(N[u].x - N[v].x, N[u].z - N[v].z); if (d < D[v]) { D[v] = d; T[v] = u; } } } T.D = D; tables.set(goal, T); return T; };   // (from each point, the next one towards goal)
  const long = N.map((n, i) => Math.min(0.14, 0.02 * Math.min(...n.to.map((j) => len(n.x - N[j].x, n.z - N[j].z)))));   // (how likely one stops at a point: less where the points lie close)
  return { N, ends: ends.length ? ends : [0], near, way, long };
}

// how much room there is beside every way, worked out once from the place, before any game stands in it, so that every page has the same: { node: [m free round a point], edge: { 'a,b' (a < b): [from, to], m to the right of who walks from a to b } }
export function roomOf(place, r = 0.24) { const g = roomCut(place, r); for (;;) { const q = g.next(); if (q.done) return q.value; } }
export function* roomCut(place, r = 0.24) {   // (the same in bites: crowd/index.js)
  const { N } = graphOf(place.walks), ok = (x, z, y) => !place.blocked(x, z, y, r), node = [], edge = {};
  for (const n of N) { node.push((() => { let c = 0; for (const R of [0.15, 0.3, 0.45, 0.6]) { let all = true; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]]) if (!ok(n.x + a * R, n.z + b * R, n.y)) { all = false; break; } if (!all) break; c = R; } return c; })()); yield; }
  for (const [i, n] of N.entries()) { yield; for (const j of n.to) { if (j < i) continue; const m = N[j], X = m.x - n.x, Z = m.z - n.z, l = len(X, Z) || 1, rx = -Z / l, rz = X / l, free = []; for (let o = -8; o <= 8; o++) { let all = true; for (let s = 0.2; s < l - 0.1; s += 0.35) { const u = s / l; if (!ok(n.x + X * u + rx * o * 0.1, n.z + Z * u + rz * o * 0.1, n.y + (m.y - n.y) * u)) { all = false; break; } } free.push(all); }
    let b = null; for (let o = 0; o <= 16; o++) { if (!free[o]) continue; let e = o; while (e < 16 && free[e + 1]) e++; const near = o > 8 ? o - 8 : e < 8 ? 8 - e : 0; if (!b || near < b[0] || (near === b[0] && e - o > b[2] - b[1])) b = [near, o, e]; o = e; } edge[i + ',' + j] = b ? [Q((b[1] - 8) * 0.1), Q((b[2] - 8) * 0.1)] : [-0.1, 0.1]; } } return { node, edge };
}

export function createSim({ walks, perches = [], count = CROWD.COUNT, bodies = 12, seed = 7, nav = null, room = null }) {
  const G = graphOf(walks), N = G.N, C = CROWD, H = perches.map((p) => ({ ...p, node: p.via ? G.near(p.via[0], p.via[2], p.via[1]) : G.near(p.at[0], p.at[2], p.at[1]), fx: 0, fz: 1 })); H.forEach((h) => { const y = h.yaw; h.fx = Q(Math.sin(y)); h.fz = Q(Math.cos(y)); });
  let r = seed; const rnd = () => (r = (r * 48271) % 2147483647) / 2147483647, span = (a) => a[0] + (a[1] - a[0]) * rnd(), ticks = (s) => Math.max(1, Math.round(s / DT));
  const S = { bodies, tick: 0, L: [], G, H, taken: {}, late: 0, sums: new Map(), done: { scared: 0 } }; let inputs = [];
  const occ = H.map(() => -1), tables = {}; H.forEach((h, i) => { if (h.do === 'sit' && h.spot) (tables[h.spot] = tables[h.spot] || []).push(i); });
  const machine = {}; H.forEach((h, i) => { if (h.do === 'play') machine[h.spot] = i; });
  const part = N.map(() => -1); N.forEach((n, i) => { if (part[i] >= 0) return; const q = [i]; part[i] = i; for (const k of q) for (const j of N[k].to) if (part[j] < 0) { part[j] = i; q.push(j); } });   // (which points one can walk to from which)
  const big = (() => { const n = new Map(); for (const k of part) n.set(k, (n.get(k) || 0) + 1); return [...n].sort((a, b) => b[1] - a[1])[0][0]; })(), quiet = (node) => part[node] !== big;   // (the island: no way leads there, few are there, so that it stays something special: his 29 Dec 18:00)
  H.forEach((h, i) => { if (h.do === 'own') occ[i] = -2; });   // (a dealer the game itself draws: nobody of the crowd stands there)
  const isTaken = (i) => { const h = H[i], s = S.taken[h.spot]; return !!(s && s[h.seat]); }, free = (spot) => tables[spot].reduce((n, i) => n + (occ[i] < 0 && !isTaken(i) ? 1 : 0), 0);
  const sits = (i) => (H[i].do === 'sit' ? 'sit' : H[i].do === 'work' || H[i].do === 'play' ? H[i].do : 'watch');
  const settle = (p, i) => { const h = H[i]; occ[i] = p.i; p.home = i; p.st = sits(i); p.x = Q(h.at[0]); p.y = Q(h.at[1]); p.z = Q(h.at[2]); p.dx = h.fx; p.dz = h.fz; p.t = p.st === 'work' || h.keep !== undefined ? 1e9 : p.st === 'play' ? ticks(420) : ticks(span(C.STAY) * (p.st === 'sit' ? 2.5 : 1)); p.n = h.node; };
  const leave = (p) => { if (p.home >= 0) occ[p.home] = -1; p.home = -1; p.st = 'walk'; p.t = 0; p.goal = -1; };
  const place = (p, k) => { const n = N[k], c = room ? room.node[k] : 0.6; p.n = k; p.p = -1; p.x = Q(n.x + p.ox * c); p.y = Q(n.y); p.z = Q(n.z + p.oz * c); };
  // the room to the left and right of a way, as who walks from a to b has it
  const wide = (a, b) => { if (!room) return [-0.6, 0.6]; const e = room.edge[a < b ? a + ',' + b : b + ',' + a]; return !e ? [-0.2, 0.2] : a < b ? e : [-e[1], -e[0]]; };
  for (let i = 0; i < count; i++) S.L.push({ i, b: Math.floor(rnd() * bodies), st: 'walk', t: 0, home: -1, n: 0, p: -1, goal: -1, x: 0, y: 0, z: 0, dx: 0, dz: 1, ox: Q(rnd() * 2 - 1), oz: Q(rnd() * 2 - 1), sp: Q(span(C.WALK)), v: 0, f: 0, br: Q(rnd()), wait: 0, tell: 0, spent: 0, sx: 0, sz: 0, act: '', at: 0, dye: -1, hx: 0, hz: 0, gx: 0, gz: 0, won: 0, gore: 0, job: null, home2: -1, mo: 0 });
  { // where everybody is when the evening opens
    let k = 0; const next = () => S.L[k++]; H.forEach((h, i) => { if ((h.do === 'work' || h.do === 'play') && k < count) settle(next(), i); });
    H.forEach((h, i) => { if (h.keep != null && h.spot && k < count && free(h.spot) > C.FREE) { const p = next(); p.b = h.keep % bodies; settle(p, i); } });   // (who belongs to his chair)
    for (const s in tables) for (const i of tables[s]) if (k < count && H[i].keep === undefined && free(s) > C.FREE && rnd() < (quiet(H[i].node) ? 0.4 : 0.92)) settle(next(), i); H.forEach((h, i) => { if (h.do === 'sit' && !h.spot && k < count && rnd() < 0.72) settle(next(), i); }); H.forEach((h, i) => { if (h.do === 'watch' && k < count && rnd() < (quiet(h.node) ? C.QUIET : 0.62)) settle(next(), i); });
    const E = []; let all = 0; N.forEach((n, i) => { for (const j of n.to) if (j > i) { all += (len(n.x - N[j].x, n.z - N[j].z) + 0.01) * (quiet(i) ? C.QUIET : 1); E.push([all, i, j]); } });
    while (k < count) { const p = next(), q = rnd() * all, [, a, b] = E.find((e) => e[0] >= q) || [0, 0, 0], u = rnd(); place(p, a); p.p = a; p.n = b; { const X = N[b].x - N[a].x, Z = N[b].z - N[a].z, l = len(X, Z) || 1, [lo, hi] = wide(a, b), o = Math.max(lo, hi * 0.5); p.x = Q(N[a].x - Z / l * o); p.z = Q(N[a].z + X / l * o); } p.x = Q(p.x + (N[b].x - N[a].x) * u); p.y = Q(p.y + (N[b].y - N[a].y) * u); p.z = Q(p.z + (N[b].z - N[a].z) * u); }
  }
  // no twins side by side: who has the same body as somebody near him swaps with one far off
  for (let q = 0; q < 2; q++) for (const p of S.L) { if (p.home >= 0 && H[p.home].keep != null) continue; const twin = (a, b, x, z) => S.L.some((o) => o !== a && o !== p && o.b === b && len(o.x - x, o.z - z) < 4.5); if (!twin(p, p.b, p.x, p.z)) continue; for (let k = 1; k < count; k++) { const o = S.L[(p.i * 7 + k) % count]; if (o.b === p.b || (o.home >= 0 && H[o.home].keep != null) || twin(o, o.b, p.x, p.z) || twin(o, p.b, o.x, o.z)) continue; const b = p.b; p.b = o.b; o.b = b; break; } }
  const dist = (p) => len(p.x - p.sx, p.z - p.sz), face = (p, x, z) => { const d = len(x - p.x, z - p.z); if (d > 0.05) { p.dx = Q((x - p.x) / d); p.dz = Q((z - p.z) / d); } };
  function alarmed(p) { // he has understood: what does he do
    p.tell = ticks(C.TELL); p.spent = ticks(C.SPENT); S.done.scared++; const d = dist(p);
    p.job = null; if (p.st === 'work') { p.act = 'duck'; p.at = ticks(1.6); return; } if (p.st === 'sit') { const q = S.beast && d < 7 ? rnd() : 0; if (q < 0.42) { p.st = 'hold'; p.t = 0; return; } if (q < 0.7) { p.st = 'hide'; p.t = 0; return; } }   // (with a beast in the room not everybody finishes his hand)
    const q = rnd(), run = C.RUNS + (d < 6 ? 0.2 : 0) - p.br * 0.1; if (q < run) toRun(p); else if (q < run + C.FREEZES) { p.st = 'freeze'; p.t = ticks(2 + rnd() * 4); face(p, p.sx, p.sz); } else { p.st = 'fall'; p.t = ticks(1.8 + rnd() * 2.2); }
  }
  function toRun(p) { if (p.home >= 0 && p.st !== 'watch' && H[p.home].do === 'sit') { const h = H[p.home]; if (occ[p.home] === p.i) occ[p.home] = -1; p.home = -1; p.st = 'run'; p.v = Q(span(C.RUN)); p.p = -1; p.n = h.node; return; } p.st = 'run'; p.v = Q(span(C.RUN)); const a = p.home >= 0 ? H[p.home].node : p.n; let b = a, bs = -1e9; for (const k of [a, p.p, ...N[a].to]) { if (k == null || k < 0) continue; const s = len(N[k].x - p.sx, N[k].z - p.sz) - 0.7 * len(N[k].x - p.x, N[k].z - p.z); if (s > bs) { bs = s; b = k; } } if (p.home >= 0) { b = a; } p.p = -1; p.n = b; }
  const alarm = (p, f, x, z) => { if (LOST[p.st] || (S.old === p.i && S.beast) || (p.job && p.job.do === 'work') || (f <= p.f && p.f > C.ALARM) || (p.st === 'out' && p.t)) return; const was = p.f; p.f = Math.min(1, Math.max(p.f, f)); p.sx = Q(x); p.sz = Q(z); if (was < C.ALARM && p.f >= C.ALARM && !p.wait && !['run', 'freeze', 'fall', 'hold', 'hide', 'ice'].includes(p.st)) p.wait = 1 + Math.floor(rnd() * 3); };
  const iced = (p) => { if (p.f || !['walk', 'idle', 'watch', 'home', 'come', 'by'].includes(p.st)) return; p.mo = 0; p.st = 'ice'; p.v = 0; p.act = ''; p.at = 0; p.t = ticks(span(C.ICED)); };
  // who is near whom, for those who walk (a grid of 2 m, made anew every step)
  const GN = 64, cells = new Int32Array(GN * GN), nextOf = new Int32Array(count), cellAt = (x, z) => (Math.floor(x / 2) & (GN - 1)) * GN + (Math.floor(z / 2) & (GN - 1));
  const sortIn = () => { cells.fill(-1); for (const p of S.L) { if (p.st === 'gone' || (p.st === 'out' && p.t)) continue; const c = cellAt(p.x, p.z); nextOf[p.i] = cells[c]; cells[c] = p.i; } };
  // he looks two steps ahead: who comes towards him is passed on the right, who stands is walked round, behind a slower one he slows down. lo, hi: how far he may go to the left and right of his way, at: where he is on it. -> [to the right, how fast]
  const turned = [0, 1];
  function steer(p, ux, uz, sp, lo, hi, at) {
    let side = 0, slow = 1, sides = 0; const rx = -uz, rz = ux, I = Math.floor(p.x / 2), J = Math.floor(p.z / 2);
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let k = cells[((I + a) & (GN - 1)) * GN + ((J + b) & (GN - 1))]; k >= 0; k = nextOf[k]) {
      const q = S.L[k]; if (k === p.i) continue; const x = q.x - p.x, z = q.z - p.z, f = x * ux + z * uz; if (f < -0.15 || f > 1.9 || q.y - p.y > 1.2 || p.y - q.y > 1.2) continue; const l = x * rx + z * rz, L = l < 0 ? -l : l; if (L > 0.72) continue; const go = q.v > 0.25 && q.st !== 'sit', same = go && q.dx * ux + q.dz * uz > 0.35;
      if (same) { if (f > 0.05 && f < 0.95 && L < 0.5) { const s = q.v < sp ? q.v / sp : 1, w = f < 0.6 ? 0.8 * s : s; if (w < slow) slow = w; if (q.v < sp * 0.8 && f < 1.2) side += l > 0 ? -0.5 : 0.5; } continue; }
      const w = (1.95 - (f > 0 ? f : 0)) / 1.95 * (0.78 - L) / 0.5, right = go ? (l > 0.34 ? -1 : 1) : l > 0.02 ? -1 : l < -0.02 ? 1 : (p.i & 1 ? 1 : -1); if (!go && sides * right < 0) { slow = slow < 0.5 ? slow : 0.5; } if (!go) sides = right; side += right * w * 1.5; if (f < 0.5 && f > 0 && L < 0.4 && slow > 0.55) slow = 0.55;
    }
    if (side > 1.6) side = 1.6; if (side < -1.6) side = -1.6; if (side > 0 && at > hi - 0.04) { if (slow > 0.6 && side > 0.5) slow = 0.6; side = at > hi + 0.1 ? -0.4 : 0; } if (side < 0 && at < lo + 0.04) { if (slow > 0.6 && side < -0.5) slow = 0.6; side = at < lo - 0.1 ? 0.4 : 0; } turned[0] = side; turned[1] = slow; return turned;
  }
  // step along the ways; true: he is at p.n (r: from so near it counts, he needn't touch it)
  function go(p, sp, tx, ty, tz, r = 0, lo = 0, hi = 0, at = 0) { const dx = tx - p.x, dz = tz - p.z, d = len(dx, dz), m0 = sp * DT; p.v = sp; if (d <= m0 + 0.02) { p.x = Q(tx); p.y = Q(ty); p.z = Q(tz); return true; } let ux = dx / d, uz = dz / d, m = m0; if (hi > lo) { const [s, w] = steer(p, ux, uz, sp, lo, hi, at); if (s) { const x = ux - uz * s, z = uz + ux * s, l = len(x, z); ux = x / l; uz = z / l; } m = m0 * w; p.v = Q(sp * w); } p.dx = Q(ux); p.dz = Q(uz); p.x = Q(p.x + ux * m); p.z = Q(p.z + uz * m); p.y = Q(p.y + (ty - p.y) * (m < d ? m / d : 1)); return r > 0 && len(tx - p.x, tz - p.z) < r; }
  // everybody keeps to the right of his way, each at his own distance (ox) from the middle
  const along = (p, sp) => { const n = N[p.n], a = p.p >= 0 && p.p !== p.n && n.to.includes(p.p) ? N[p.p] : null; if (!a) return go(p, sp, n.x, n.y, n.z, 0.25, -0.3, 0.3, 0); const X = n.x - a.x, Z = n.z - a.z, l = len(X, Z) || 1, rx = -Z / l, rz = X / l, [lo, hi] = wide(p.p, p.n), c = room ? room.node[p.n] : 0.6; let o = hi > 0.1 ? hi * (0.62 + 0.38 * p.ox) : hi < 0 ? hi : 0; if (o < lo) o = lo; const e = hi < 0 || lo > 0 ? o : o > c ? c : o; return go(p, sp, n.x + rx * e, n.y, n.z + rz * e, 0.2, lo, hi, (p.x - a.x) * rx + (p.z - a.z) * rz); };
  function live(p) {
    if (p.t > 0) p.t--; if (p.at > 0 && --p.at === 0) p.act = ''; if (p.tell > 0) p.tell--; if (p.spent > 0) p.spent--; if (p.f > 0) p.f = Math.max(0, Q(p.f - C.CALM * DT * (p.st === 'run' ? 1 + dist(p) / 25 : 1.3)));
    if (p.wait > 0 && --p.wait === 0) alarmed(p);
    if (E.live(p)) return; if (p.mo && p.st !== 'back' && p.st !== 'come' && p.st !== 'by') p.mo = 0;   // (something else has got hold of him)
    switch (p.st) {
      case 'walk': case 'back': {
        if (S.lane && p.st === 'walk' && inLane(p.n) && p.p >= 0 && !inLane(p.p)) { const k = p.n; p.n = p.p; p.p = k; }
        if (!along(p, p.st === 'walk' ? p.sp : Q(p.sp * 0.82))) break; const at = p.n, L = N[at].to;
        if (p.st === 'back') { if (at !== p.goal) { p.p = at; p.n = G.way(p.goal)[at]; break; } if (p.home >= 0) { p.st = 'home'; break; } if (p.mo) { p.st = 'come'; break; } p.st = 'stare'; p.t = ticks(span(C.STARE)); face(p, p.sx, p.sz); p.v = 0; break; }
        if (rnd() < (S.G.long[at] ?? 0.1)) { p.st = 'idle'; p.t = ticks(2 + rnd() * 6); p.v = 0; const q = L[Math.floor(rnd() * L.length)]; if (q !== undefined) face(p, N[q].x + 3 * (rnd() - 0.5), N[q].z + 3 * (rnd() - 0.5)); }
        else if (rnd() < 0.22) { const o = H.map((h, i) => i).filter((i) => H[i].node === at && !(S.lane && S.tick < S.lane.till && len(H[i].at[0] - S.lane.x, H[i].at[2] - S.lane.z) < S.lane.r) && occ[i] < 0 && H[i].do !== 'work' && H[i].do !== 'play' && H[i].do !== 'own' && !isTaken(i) && (H[i].do !== 'sit' || !H[i].spot || free(H[i].spot) > C.FREE)); if (o.length) { const i = o[Math.floor(rnd() * o.length)]; occ[i] = p.i; p.home = i; p.st = 'home'; break; } }
        const o = S.lane ? L.filter((k) => k !== p.p && !inLane(k)) : L.filter((k) => k !== p.p); p.p = at; p.n = o.length ? o[Math.floor(rnd() * o.length)] : L[0] ?? at; break; }
      case 'out': if (p.t) break; if (!go(p, p.sp, p.hx, N[p.n].y, p.hz)) break; if (p.won === 1) { p.st = 'won'; p.v = 0; p.act = PROUD[0][0]; p.at = ticks(PROUD[0][1]); } else p.st = 'walk'; break;   // (out of a door, to the nearest way)
      case 'won': p.v = 0; if (p.act) break; { const q = PROUD[p.won++]; if (q) { p.act = q[0]; p.at = ticks(q[1] * (0.85 + rnd() * 0.3)); if (q[0] === 'wave') { p.dx = Q(-p.dx); p.dz = Q(-p.dz); } } else { p.won = 0; p.st = 'out'; p.hx = p.gx; p.hz = p.gz; p.sp = Q(span(C.WALK)); } } break;   // (he bows, counts his money, waves up at the house, off he goes)
      case 'idle': p.v = 0; if (!p.t) p.st = 'walk'; break;
      case 'come': if (go(p, p.sp, p.mo[0], p.mo[1], p.mo[2], 0, -0.25, 0.25, 0)) { p.st = 'by'; p.v = 0; p.t = ticks(150); face(p, p.mo[3], p.mo[4]); } break;
      case 'by': p.v = 0; if (!p.t) { if (p.mo[5]) bolt(p); else off(p); } break;   // (nobody has told him to go for so long: that player is gone)
      case 'home': { const h = H[p.home]; if (h.do === 'sit' && isTaken(p.home)) { leave(p); break; } if (go(p, Q(p.sp * 0.8), h.at[0], h.at[1], h.at[2], 0, -0.25, 0.25, 0)) { const late = p.goal >= 0; settle(p, p.home); p.v = 0; p.goal = -1; if (late && p.st === 'watch') { p.act = 'look'; p.at = ticks(span(C.STARE)); } } break; }
      case 'sit': case 'watch': p.v = 0; if (!p.t && !p.f) { const n = H[p.home].node; leave(p); p.p = -1; p.n = n; } break;
      case 'work': p.v = 0; break;
      case 'play': p.v = 0; if (!p.t) stand(p); break;
      case 'aside': if (p.hx || p.hz) { if (go(p, 1.5, p.hx, p.y, p.hz)) { p.hx = p.hz = 0; p.v = 0; face(p, p.gx, p.gz); } } else { p.v = 0; if (!p.t) p.st = 'walk'; } break;
      case 'hold': p.v = 0; if (p.f < 0.18) { p.st = 'sit'; p.act = 'look'; p.at = ticks(3 + rnd() * 5); p.t = Math.max(p.t, ticks(20 + rnd() * 30)); } break;
      case 'ice': p.v = 0; if (!p.t) { if (p.home >= 0) p.st = 'home'; else { p.st = 'idle'; p.t = ticks(1 + rnd() * 2); } p.act = 'look'; p.at = ticks(1.5 + rnd() * 2); } break;   // (the great cold: as he stood)
      case 'freeze': p.v = 0; if (!p.t) { if (p.f > 0.5) toRun(p); else calm(p); } break;
      case 'fall': p.v = 0; if (!p.t) { if (p.f > 0.3) toRun(p); else calm(p); } break;
      case 'run': {
        if (rnd() < 0.004) { p.st = 'fall'; p.t = ticks(1.2 + rnd()); break; } const there = along(p, p.v); if (p.f < 0.2 || (dist(p) > 45 && p.f < 0.6)) { calm(p); break; } if (!there) break;
        const at = p.n, L = N[at].to; let b = -1, bs = -1e9; for (const k of L) { const s = len(N[k].x - p.sx, N[k].z - p.sz) + rnd() * 5 - (k === p.p ? 7 : 0); if (s > bs) { bs = s; b = k; } } if (b < 0 || (L.length === 1 && dist(p) > 14)) { p.st = 'freeze'; p.t = ticks(2 + rnd() * 3); p.f = Math.min(p.f, 0.45); face(p, p.sx, p.sz); break; } p.p = at; p.n = b; break; }
      case 'calm': p.v = 0; if (!p.t) { // breath is back: they come to look, slowly
        p.st = 'back'; if (p.home >= 0) p.goal = H[p.home].node; else { const o = []; let b = p.n, bd = 1e9; for (let k = 0; k < N.length; k++) { if (part[k] !== part[p.n]) continue; const d = len(N[k].x - p.sx, N[k].z - p.sz); if (d > 4 && d < 13) o.push(k); if (d < bd) { bd = d; b = k; } } p.goal = o.length ? o[Math.floor(rnd() * o.length)] : b; } p.sp = Q(span(C.BACK)); p.p = -1; } break;   // (only where a way leads: what frightened them in the middle of the bay sent 80 of the town over the water onto the island, for good, his 30 Dec)
      case 'stare': p.v = 0; if (!p.t) { p.st = 'walk'; p.goal = -1; p.sp = Q(span(C.WALK)); } break;
    }
  }
  S.part = part;
  const inLane = (k) => !!S.lane && S.tick < S.lane.till && len(N[k].x - S.lane.x, N[k].z - S.lane.z) < S.lane.r;
  // who could be at a machine first: m he has to WALK, not as the crow flies (up on the volcano somebody right below is a hundred metres away); who sits gets up for it only if nobody on his feet is near: the volcano is an island with few people, and all of them may sit at the treasure)
  function nearest(h) { const D = G.way(h.node).D; let b = null; for (const p of S.L) if ((p.st === 'walk' || p.st === 'idle' || p.st === 'watch' || p.st === 'sit') && !p.f && !p.wait && part[p.n] === part[h.node]) { const s = len(p.x - h.at[0], p.z - h.at[2]), up = p.y - h.at[1], here = s < 5 && up < 1.5 && up > -1.5, d = (here ? s : len(p.x - N[p.n].x, p.z - N[p.n].z) + D[p.n]) + (p.st === 'sit' ? 20 : p.st === 'watch' && H[p.home].spot !== h.spot ? 6 : 0); if (!b || d < b[0]) b = [d, p]; } return b; }
  // somebody comes up to a player (do: come, to `at`, looking at `face`, by way of the point `node`), does something there (act, for s), goes (go). Who is frightened, called away or gone hears nothing of it
  const off = (p) => { p.mo = 0; p.act = ''; p.at = 0; p.t = 0; if (p.st === 'come' || p.st === 'by') { p.p = -1; p.n = p.goal; } p.st = 'walk'; p.goal = -1; p.sp = Q(span(C.WALK)); };
  // he has been slapped: off he runs, to the nearest point well away from that player, not past him
  function bolt(p) {
    const [, , , x, z, side] = p.mo, n = p.goal; let b = -1, bd = 1e9; for (const past of [false, true]) { for (let k = 0; k < N.length; k++) { const X = N[k].x - p.x, Z = N[k].z - p.z, d = len(X, Z); if (part[k] !== part[n] || len(N[k].x - x, N[k].z - z) < 14 || (!past && X * (p.x - x) + Z * (p.z - z) < 0.3 * d)) continue; if (d < bd) { bd = d; b = k; } } if (b >= 0) break; }
    off(p); if (b < 0) return; p.n = n; p.goal = b; p.st = 'back'; p.sp = 4.3; p.act = side < 0 ? 'soreL' : 'soreR'; p.at = ticks(9); p.sx = Q(x); p.sz = Q(z);
  }
  S.canOut = (i) => { const p = S.L[i]; return !!p && ['walk', 'idle', 'watch', 'stare', 'back', 'home', 'come', 'by'].includes(p.st) && !p.f && !p.wait && !p.job; };   // (who is frightened or hurt has other worries)
  function mooch(e) {
    const p = S.L[e.i]; if (!p) return;
    if (e.do === 'out') { if (!S.canOut(e.i)) return; if (p.home >= 0) stand(p); if (p.st !== 'by' && p.st !== 'come') p.goal = p.n; const slap = e.how === 'slap'; p.mo = [p.x, p.y, p.z, Q(e.face[0]), Q(e.face[1]), slap ? e.side : 0]; p.st = 'by'; p.v = 0; p.t = ticks(slap ? 1.4 : 1.8); p.act = slap ? (e.side < 0 ? 'slapL' : 'slapR') : 'huff'; p.at = p.t + 2; p.sx = p.mo[3]; p.sz = p.mo[4]; face(p, p.sx, p.sz); return; }
    if (e.do === 'come') { if (!['walk', 'idle', 'watch', 'stare'].includes(p.st) || p.f || p.wait || p.job || !N[e.node] || part[p.n] !== part[e.node]) return; if (p.home >= 0) stand(p); p.mo = [...e.at.map(Q), ...e.face.map(Q)]; p.goal = e.node; p.st = 'back'; p.t = 0; p.act = ''; p.at = 0; p.p = -1; p.v = 0; p.sp = Q(1.5 + p.br * 0.25); p.sx = p.mo[3]; p.sz = p.mo[4]; return; }
    if (!p.mo) return; if (e.do === 'go') off(p); else if (p.st === 'by') { p.act = e.act || ''; p.at = e.act ? ticks(e.s || 2) : 0; }
  }
  S.near = (spot) => { const i = machine[spot], b = i === undefined ? null : nearest(H[i]); return b ? b[0] : 1e9; };
  function flee(p, x, z, e) { if (!['walk', 'idle', 'watch', 'back', 'stare', 'home', 'calm', 'aside', 'come', 'by'].includes(p.st)) return; if (p.home >= 0) stand(p); let b = -1, bd = 1e9; for (let k = 0; k < N.length; k++) { const o = len(N[k].x - x, N[k].z - z); if (o < e.r + 0.8 || part[k] !== part[p.n]) continue; const d = len(N[k].x - p.x, N[k].z - p.z); if (d < bd) { bd = d; b = k; } } if (b < 0) return; p.mo = 0; p.goal = b; p.st = 'back'; p.act = ''; p.t = 0; p.v = 0; p.sp = Q(3.3 + p.br * 0.8); p.sx = Q(x); p.sz = Q(z); }
  function calm(p) { p.st = 'calm'; p.v = 0; p.f = Math.min(p.f, 0.2); p.t = ticks(1.5 + rnd() * 4); face(p, p.sx, p.sz); }
  const E = hunting({ S, G, H, occ, rnd, DT, Q, len, alarm, settle, face, nav }); S.nav = nav; S.inRoom = (q) => !!nav && E.inside(q);
  // the ground goes from under everybody at once: whoever is on his feet falls, stands stiff or runs, who sits holds on to the table, who works ducks and goes on
  function jolt(p, x, z) { if (LOST[p.st] || (p.job && p.job.do === 'work') || (S.old === p.i && S.beast) || (p.st === 'out' && p.t)) return; p.f = Math.max(p.f, 0.8); p.sx = Q(x); p.sz = Q(z); p.wait = 0; p.won = 0; const fall = rnd() < 0.62; if (p.st === 'work' || p.st === 'sit' || p.st === 'hold' || !fall) { alarmed(p); return; } p.tell = ticks(C.TELL); p.spent = ticks(C.SPENT); S.done.scared++; p.st = 'fall'; p.v = 0; p.t = ticks(1.3 + rnd() * 2.6); }
  function take(e) {
    if ((e.k === 'cue' && (e.what === 'hunt' || e.what === 'hurt')) || e.prey || e.staff || e.crew || e.fell || e.fled) { E.input(e); return; }
    if (e.k === 'cue') { const [x, , z] = e.at, s = e.s; for (const p of S.L) { if (p.st === 'gone') continue; const d = len(p.x - x, p.z - z); if (p.mo && (e.what === 'cheer' || e.what === 'groan' || e.what === 'look')) continue;
      if (e.out && S.inRoom(p)) continue;   // (the great wave stays outside: nobody in the casino takes fright)
      if (e.what === 'jolt') { jolt(p, x, z); continue; }
      if (e.what === 'scare') { const R = C.REACH[0] + C.REACH[1] * s; if (d < R) waves.push([S.tick + Math.round(d / C.WAVE / DT), p.i, Q(Math.min(1, (0.35 + s) * (1 - d / R * 0.75))), x, z]); }
      else if (e.what === 'clear') { if (p.f || p.wait) continue; if (d < e.r) flee(p, x, z, e); }   // (something comes down here: whoever stands or walks within r goes quickly out of it, nobody walks in until it is over)
      else if (e.what === 'freeze') { if (d < 4 + 18 * s) waves.push([S.tick + 1 + Math.round(d / C.COLD / DT), p.i, -1, x, z]); }   // (a wave of -1: cold, no fright)
      else if (e.what !== 'gather' && d < 5 + 20 * s && !p.f && rnd() < (e.what === 'cheer' ? 0.35 + s * 0.6 : 0.8) && p.act === '') { p.act = (e.what === 'cheer' || e.what === 'groan') && p.st !== 'work' && rnd() < 0.3 + s * 0.6 ? e.what : 'look'; p.at = ticks(1.5 + s * 3 + rnd() * 2) + Math.round(d / 14 / DT); p.sx = Q(x); p.sz = Q(z); if (p.st === 'walk') { p.st = 'idle'; p.t = p.at; p.v = 0; } } } if (e.what === 'clear') S.lane = { x, z, r: e.r, till: S.tick + ticks(e.secs || 10) }; if (e.what === 'gather') gather(e); }
    else if (e.k === 'mooch') mooch(e);
    else if (e.k === 'seats') { S.taken[e.spot] = e.on; const T = tables[e.spot]; if (!T) return; for (const i of T) if (occ[i] >= 0 && isTaken(i)) stand(S.L[occ[i]]); for (let q = T.length - 1; q >= 0 && free(e.spot) < C.FREE; q--) if (occ[T[q]] >= 0) stand(S.L[occ[T[q]]]); }
    else if (e.k === 'play') { // a machine for one: somebody walks up (the nearest on his feet), has had enough, or makes room for a player
      const i = machine[e.spot]; if (i === undefined) return; const h = H[i], o = occ[i];
      if (e.v === 'come' && o < 0) { const b = nearest(h);
        if (b) { const p = b[1]; if (p.home >= 0) stand(p); occ[i] = p.i; p.home = i; p.goal = h.node; p.st = 'back'; p.t = 0; p.act = ''; p.p = -1; p.sp = Q(1.5 + rnd() * 0.4); } }
      else if (e.v !== 'come' && o >= 0) { const p = S.L[o], there = p.st === 'play'; stand(p); if (there && e.v === 'room' && h.off) { p.st = 'aside'; [p.hx, p.hz] = h.off.map(Q); p.gx = Q(h.at[0] + h.fx * 3); p.gz = Q(h.at[2] + h.fz * 3); p.t = ticks(10 + rnd() * 14); } } }
    else if (e.k === 'crowd' && e.put) put(e.put);   // (homes.js)
    else if (e.k === 'crowd') { if (e.come) come(e.come); for (const i of e.out || []) { const p = S.L[i]; if (p && p.st !== 'gone') { if (p.home >= 0) occ[p.home] = -1; p.home = -1; p.st = 'gone'; p.f = p.wait = p.tell = p.gore = p.mo = 0; p.job = null; } } for (const i of e.in || []) { const p = S.L[i]; if (p && p.st === 'gone') { p.st = 'walk'; p.goal = -1; p.act = ''; place(p, N[e.node] ? e.node : G.ends[i % G.ends.length]); p.n = N[p.n].to[0] ?? p.n; } } }
  }
  // somebody who isn't here, or whom nobody looks at, is somewhere else from now on (homes.js): on a chair or where one watches (h), on his feet (node), or on his feet outside on his way in (node and h, or node and to)
  S.open = (i) => { const h = H[i]; return occ[i] === -1 && (h.do === 'watch' || (h.do === 'sit' && !isTaken(i) && (!h.spot || free(h.spot) > C.FREE))) && !(S.lane && S.tick < S.lane.till && len(h.at[0] - S.lane.x, h.at[2] - S.lane.z) < S.lane.r); }; S.closed = (k) => inLane(k);
  function put({ i, node = -1, h = -1, to = -1 }) {
    const p = S.L[i]; if (!p || !['gone', 'walk', 'idle'].includes(p.st) || p.job || (node < 0 && h < 0)) return; if (h >= 0 && !S.open(h)) { if (node < 0) node = H[h].node; else to = H[h].node; h = -1; }
    p.home = p.goal = -1; p.f = p.wait = p.tell = p.gore = p.v = p.won = p.at = p.t = 0; p.act = ''; p.dye = -1; if (node < 0) settle(p, h); else place(p, node);
    if (node < 0 && H[h].keep != null) p.b = H[h].keep % bodies; else for (let k = 0; k < bodies; k++) { const b = (p.b + k) % bodies; if (S.L.some((o) => o !== p && o.st !== 'gone' && o.b === b && len(o.x - p.x, o.z - p.z) < 4.5)) continue; p.b = b; break; } if (p.b >= bodies) p.b = i % bodies;   // (no twins side by side; the big house's own people stay in the town)
    if (node < 0) { if (p.st === 'watch' || p.st === 'sit') p.t = Math.max(p.t, ticks(30)); return; } if (h >= 0 || to >= 0) { if (h >= 0) { occ[h] = i; p.home = h; } p.goal = h >= 0 ? H[h].node : to; p.st = 'back'; p.sp = Q(1.5 + rnd() * 0.4); p.sx = p.x; p.sz = p.z; return; } p.st = 'walk'; p.sp = Q(span(C.WALK)); p.p = node; p.n = N[node].to[Math.floor(rnd() * N[node].to.length)] ?? node;
  }
  // so many come out of a door, two abreast half a second apart, or one by one with `every` s between them (not seen before their turn: t): straight on to the nearest way, then left or right along it
  function come({ who, wear, at, yaw, wait = 0, every = 0, to = null }) {
    const fx = Q(Math.sin(yaw)), fz = Q(Math.cos(yaw)); let b = null; N.forEach((n, i) => { for (const j of n.to) if (j > i && Math.abs(n.y - at[1]) < 1.5) { const m = N[j], dx = m.x - n.x, dz = m.z - n.z, l2 = dx * dx + dz * dz, u = Math.max(0.02, Math.min(0.98, ((at[0] - n.x) * dx + (at[2] - n.z) * dz) / l2)), d = len(n.x + dx * u - at[0], n.z + dz * u - at[2]); if (!b || d < b[0]) b = [d, i, j, u, Math.sqrt(l2)]; } }); if (!b) return;
    { const A = N[b[1]], B = N[b[2]], dx = B.x - A.x, dz = B.z - A.z, D = fx * dz - fz * dx; if (Math.abs(D) > 0.3 * b[4]) { const w = ((A.x - at[0]) * dz - (A.z - at[2]) * dx) / D, v = ((A.x - at[0]) * fz - (A.z - at[2]) * fx) / D; if (w > 0.5 && v > 0.01 && v < 0.99) b[3] = v; } }   // (straight ahead of the door, if the way passes there)
    who.forEach((i, k) => { const p = S.L[i]; if (!p || p.st === 'sit' || p.st === 'work' || LOST[p.st] || p.job || p.mo) return; if (p.home >= 0) { occ[p.home] = -1; p.home = -1; } const [, a, c, u, l] = b, A = N[a], B = N[c], v = Math.max(0.01, Math.min(0.99, u + (rnd() - 0.5) * 0.7 / l)), s = every ? (rnd() - 0.5) * 0.3 : (k % 2 ? 0.34 : -0.34) + (rnd() - 0.5) * 0.12;
      p.st = 'out'; p.f = p.wait = p.tell = 0; p.goal = -1; p.act = ''; p.t = 1 + ticks(wait + (every ? k * every : Math.floor(k / 2) * 0.5) + rnd() * 0.15); p.won = to ? 1 : 0; p.x = Q(at[0] + fz * s); p.y = Q(at[1]); p.z = Q(at[2] - fx * s); p.dx = Q(fx); p.dz = Q(fz); p.sp = Q(1.5 + rnd() * 0.35); p.gx = p.hx = Q(A.x + (B.x - A.x) * v); p.gz = p.hz = Q(A.z + (B.z - A.z) * v); if (to) { [p.hx, p.hz] = to[k % to.length].map(Q); p.sp = Q(1.25 + rnd() * 0.15); } if (rnd() < 0.5) { p.p = a; p.n = c; } else { p.p = c; p.n = a; } { const w = wear[k]; if (w.b >= 0) { p.b = w.b; p.dye = -1; } else { if (p.b >= bodies) p.b = i % bodies; p.dye = w.c; } } });
  }
  // something is on at a spot: people on their feet not too far off go to where one watches it from (as they come back after a fright), quicker than they stroll
  function gather(e) { const [x, , z] = e.at, P = S.L.filter((p) => (p.st === 'walk' || p.st === 'idle') && !p.f && !p.wait && len(p.x - x, p.z - z) < 8 + 22 * e.s).sort((a, b) => len(a.x - x, a.z - z) - len(b.x - x, b.z - z) || a.i - b.i);   // (nobody comes over the water)
    H.forEach((h, i) => { if (h.do !== 'watch' || h.spot !== e.spot || occ[i] >= 0) return; const m = P.findIndex((p) => part[p.n] === part[h.node]); if (m < 0) return; const p = P.splice(m, 1)[0]; occ[i] = p.i; p.home = i; p.goal = h.node; p.st = 'back'; p.t = 0; p.act = ''; p.p = -1; p.sp = Q(1.7 + rnd() * 0.5); }); }
  const stand = (p) => { const n = p.home >= 0 ? H[p.home].node : p.n; leave(p); p.p = -1; p.n = n; };
  let waves = []; const order = S.L.map((p) => p.i);
  S.step = () => {
    S.tick++; const now = inputs.filter((q) => q[0] <= S.tick); if (now.length) { inputs = inputs.filter((q) => q[0] > S.tick); for (const q of now) take(q[1]); }
    if (waves.length) { const W = waves.filter((w) => w[0] <= S.tick); waves = waves.filter((w) => w[0] > S.tick); for (const [, i, f, x, z] of W) if (f < 0) iced(S.L[i]); else alarm(S.L[i], f, x, z); }
    sortIn(); E.step(); for (const p of S.L) if (p.st !== 'gone') live(p);
    // from one to the next, and nobody stands in anybody: along x, only those near enough
    for (let i = 1; i < order.length; i++) { const v = order[i], x = S.L[v].x; let j = i - 1; while (j >= 0 && (S.L[order[j]].x > x || (S.L[order[j]].x === x && order[j] > v))) { order[j + 1] = order[j]; j--; } order[j + 1] = v; }
    for (let i = 0; i < order.length; i++) { const a = S.L[order[i]]; if (a.st === 'gone' || LOST[a.st]) continue; for (let j = i + 1; j < order.length; j++) { const b = S.L[order[j]], dx = b.x - a.x; if (dx > C.NEAR) break; if (b.st === 'gone' || LOST[b.st] || Math.abs(a.y - b.y) > 2) continue; const dz = b.z - a.z, d = len(dx, dz); if (d > C.NEAR) continue;
      if (a.tell && !b.spent && !b.wait) alarm(b, Math.max(b.f, Math.min(a.f, Q(b.f + a.f * C.CATCH * (1.35 - d / C.NEAR) * (1.25 - b.br * 0.5)))), a.sx, a.sz); if (b.tell && !a.spent && !a.wait) alarm(a, Math.max(a.f, Math.min(b.f, Q(a.f + b.f * C.CATCH * (1.35 - d / C.NEAR) * (1.25 - a.br * 0.5)))), b.sx, b.sz);
      if (d < 0.55 && d > 1e-3) { const m = 0.1 / d, A = MOVES[a.st], B = MOVES[b.st]; if (A) { a.x = Q(a.x - dx * m); a.z = Q(a.z - dz * m); } if (B) { b.x = Q(b.x + dx * m); b.z = Q(b.z + dz * m); } } } }
    if (S.tick % 10 === 0) { S.sums.set(S.tick, S.sum()); S.sums.delete(S.tick - 600); }
  };
  const MOVES = { walk: 1, back: 1, run: 1, idle: 1, stare: 1, calm: 1, home: 0, aside: 1, job: 0, come: 1, by: 0 };
  S.sum = () => { let h = r; for (const p of S.L) h = (h * 31 + Math.round(p.x * 1024) * 7 + Math.round(p.z * 1024) + p.st.length) % 1000003; return h; };
  // something from outside at time t on the house's clock; false: too late here, this page has gone past it
  S.input = (e, t) => { const k = Math.floor(t / DT) + 1, ok = k > S.tick; inputs.push([Math.max(k, S.tick + 1), e]); inputs.sort((a, b) => a[0] - b[0]); return ok; };
  S.start = (t) => { S.tick = Math.floor(t / DT); };
  const F = ['st', 't', 'home', 'n', 'p', 'goal', 'x', 'y', 'z', 'dx', 'dz', 'sp', 'v', 'f', 'wait', 'tell', 'spent', 'sx', 'sz', 'act', 'at', 'dye', 'hx', 'hz', 'gx', 'gz', 'won', 'b', 'gore', 'job', 'home2', 'mo'];
  S.save = () => ({ lane: S.lane || null, hunt: E.save(), tick: S.tick, r, taken: S.taken, inputs, waves, order: order.slice(), L: S.L.map((p) => F.map((k) => p[k])) });
  S.load = (d) => { if (!d || d.L.length !== S.L.length) return false; S.tick = d.tick; r = d.r; S.lane = d.lane || null; S.taken = d.taken; inputs = d.inputs.concat(inputs.filter((q) => q[0] > d.tick && !d.inputs.some((o) => JSON.stringify(o) === JSON.stringify(q)))); waves = d.waves; d.order.forEach((v, i) => { order[i] = v; }); H.forEach((h, i) => { occ[i] = h.do === 'own' ? -2 : -1; }); d.L.forEach((a, i) => { const p = S.L[i]; F.forEach((k, j) => { p[k] = a[j]; }); if (p.home >= 0) occ[p.home] = i; if (p.job && p.job.do === 'work') occ[p.job.h] = i; }); E.load(d.hunt); S.sums.clear(); return true; };
  S.count = () => { const o = {}; for (const p of S.L) o[p.st] = (o[p.st] || 0) + 1; return o; }; S.free = free; S.tables = tables;
  S.player = (spot) => { const i = machine[spot]; return i === undefined || occ[i] < 0 ? null : { i: occ[i], there: S.L[occ[i]].st === 'play' }; };   // (who of them is at that machine, or on his way)
  return S;
}
