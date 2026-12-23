// What stands where. Rows are grown backwards from a giant at the glass, smaller and smaller towards the player,
// so the way small knocks over big can be seen on the table before the shot. Every row is tried out before it is kept.
import { W, YARD, R, HT, RD, PUSH, BLAST_R, stepThings, push } from './sim.js';
export const WORLDS = [
  { id: 'tin', tempo: 0.95 }, { id: 'desk', tempo: 1.03 }, { id: 'city', tempo: 1.14 }, { id: 'space', tempo: 1.25 },
];
export function rng(a) { a = (a * 2654435761) >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const thing = (x, y, c, kind = 'fall') => ({ x, y, c, kind, s: 0, lx: 0, ly: 0, fx: 0, fy: 0, t: 0, d: 0, chain: 0, hit: null, ang: 0, kick: 0, v: 0, row: -1 });
const free = (P, x, y, c, gap, skip) => P.every((q) => q === skip || Math.hypot(q.x - x, q.y - y) > RD[q.c] + RD[c] + gap);

// does tipping the head of the row the way the row runs bring the giant down on the glass?
export function runs(P, head, fx, fy, x0, x1) {
  const C = { props: P.map((p) => ({ ...p })), glass: 999, x0, x1, tempo: 1, ball: null, ev() {}, touch() {} }, i = P.indexOf(head);
  push(C, C.props[i], fx, fy, 1, 1); for (let k = 0; k < 1500; k++) if (!stepThings(C, 1 / 100)) break;
  return 999 - C.glass;
}
// (the small end is turned towards the player, so a shot from the yard can start it)
function row(P, r, gx, gy, x0, x1, sizes, bend) { // sizes from the giant down, e.g. [3,2,1,1,0,0,0]
  for (let tries = 0; tries < 90; tries++) {
    const Q = [thing(gx, gy, sizes[0])]; let x = gx, y = gy, dir = Math.PI / 2 + (r() - 0.5) * 0.7, ok = free(P, gx, gy, sizes[0], 2 * R + 6); const turn = (r() - 0.5) * bend;
    for (let i = 1; i < sizes.length && ok; i++) {
      const c = sizes[i], d = HT[c] * (0.62 + r() * 0.1) + RD[c] * 0.3; dir += turn + (r() - 0.5) * 0.24;
      const lean = i >= sizes.length - 3 ? 0.6 : 1.3; dir = Math.max(Math.PI / 2 - lean, Math.min(Math.PI / 2 + lean, dir)); x += Math.cos(dir) * d; y += Math.sin(dir) * d;
      if (x < x0 + RD[c] + 2 * R + 8 || x > x1 - RD[c] - 2 * R - 8 || y > YARD - RD[c] - 26 || !free(P, x, y, c, 2 * R + 4)) { ok = false; break; }
      Q.push(thing(x, y, c));
    }
    if (!ok) continue;
    const a = Q[Q.length - 1], b = Q[Q.length - 2], l = Math.hypot(b.x - a.x, b.y - a.y), fx = (b.x - a.x) / l, fy = (b.y - a.y) / l, all = [...P, ...Q];
    let good = 0; for (const e of [-0.22, 0, 0.22]) { const c = Math.cos(e), s = Math.sin(e); if (runs(all, a, fx * c - fy * s, fx * s + fy * c, x0, x1) >= PUSH[sizes[0]]) good++; }
    if (good < 2) continue;
    return Q;
  }
  return null;
}
// a world is made in small slices (the page spreads them over frames), kept, and handed out as fresh copies
const made = new Map();
export function makeWorld(n, seed) { for (const _ of slices(n, seed)); return fresh(made.get(seed + '/' + n)); }
export function* slices(n, seed) { const k = seed + '/' + n; if (made.has(k)) return; const g = grow(n, seed); let q; while (!(q = g.next()).done) yield; if (made.size > 40) made.delete(made.keys().next().value); made.set(k, q.value); }
function fresh(w) { const props = w.props.map((p) => ({ ...p })), at = new Map(w.props.map((p, i) => [p, props[i]])), m = (q) => q.map((p) => at.get(p)); return { ...w, props, rows: w.rows.map(m), branches: w.branches.map(m) }; }
function* grow(n, seed) {
  // the first world is the tin toy; after it desk, city, planets, and round again, faster every lap
  const wi = n === 0 ? 0 : 1 + (n - 1) % 3, lap = n === 0 ? 0 : Math.floor((n - 1) / 3), base = WORLDS[wi], r = rng(seed * 31 + n * 977 + 5);
  const w = { n, wi, id: base.id, lap, tempo: Math.min(1.9, base.tempo * Math.pow(1.18, lap)), x0: 0, x1: W, rows: [], props: [], glass: 0 };
  if (wi === 0) { tin(w, r); return w; }
  const plan = {
    desk: { giants: 3, glass: 28, sizes: [[3, 2, 1, 1, 0, 0], [3, 2, 1, 0, 0, 0], [3, 2, 2, 1, 0, 0]], branches: 4, roll: 3, blast: 1, loose: [2, 1] },
    city: { giants: 4, glass: 42, sizes: [[3, 2, 1, 1, 0, 0], [3, 2, 1, 0, 0, 0], [3, 2, 2, 1, 0, 0]], branches: 4, roll: 2, blast: 3, loose: [3, 1] },
    space: { giants: 4, glass: 46, sizes: [[3, 2, 1, 1, 0, 0], [3, 2, 1, 0, 0, 0], [3, 2, 2, 1, 0, 0]], branches: 5, roll: 3, blast: 3, loose: [2, 1] },
  }[w.id];
  let P = [];
  const whole = (all) => w.rows.every((q) => { const a = q[q.length - 1], b = q[q.length - 2], l = Math.hypot(b.x - a.x, b.y - a.y); return runs(all, a, (b.x - a.x) / l, (b.y - a.y) / l, 0, W) >= 16; });
  for (let go = 0; go < 12 && w.rows.length < plan.giants; go++) {
    P = []; w.rows = [];
    // from the second lap a colossus stands among the giants (two from the third): its run is one size longer
    for (let i = 0; i < plan.giants; i++) for (let k = 0; k < 12; k++) {
      yield;
      if (lap && k < 6 && (i === 1 || (lap > 1 && i === 2))) { let C = null; for (let j = 0; j < 8 && !C; j++) C = row(P, r, Math.max(200, Math.min(W - 200, (i + 0.5) / plan.giants * W + (r() - 0.5) * 300)), 120 + r() * 50, 0, W, r() < 0.5 ? [4, 3, 2, 1, 0, 0] : [4, 3, 2, 1, 0], 1.5); if (C && whole([...P, ...C])) { C.forEach((q) => { q.row = i; }); P.push(...C); w.rows.push(C); break; } }
      const gx = (i + 0.5) / plan.giants * W + (r() - 0.5) * 150, Q = row(P, r, Math.max(130, Math.min(W - 130, gx)), 130 + r() * 90, 0, W, plan.sizes[Math.floor(r() * 3)], 0.6);
      if (Q && whole([...P, ...Q])) { Q.forEach((q) => { q.row = i; }); P.push(...Q); w.rows.push(Q); break; }
    }
  }
  // side branches: other ways into the same runs, from other directions
  w.branches = [];
  for (let i = 0, tries = 0; i < plan.branches && tries < 260; tries++) {
    if (tries % 4 === 0) yield;
    const q = w.rows[Math.floor(r() * w.rows.length)], m = 1 + Math.floor(r() * (q.length - 3)), to = q[m], before = q[m + 1]; if (!to || !before || to.c < 1) continue;
    const Q = [], head = Math.atan2(before.y - to.y, before.x - to.x); let dir = head + (r() < 0.5 ? -1 : 1) * (0.45 + r() * 1.0), x = to.x, y = to.y, ok = true;
    const sizes = to.c === 2 ? [1, 0, 0] : r() < 0.5 ? [0, 0, 0] : [0, 0];
    for (const c of sizes) { const d = HT[c] * (0.62 + r() * 0.1) + RD[c] * 0.3 + (Q.length ? 0 : RD[to.c] * 0.5); x += Math.cos(dir) * d; y += Math.sin(dir) * d; dir += (r() - 0.5) * 0.5; if (x < RD[c] + 2 * R + 8 || x > W - RD[c] - 2 * R - 8 || y > YARD - RD[c] - 26 || y < 120 || ![...P, ...Q].every((o) => o === to || o === Q[Q.length - 1] || Math.hypot(o.x - x, o.y - y) > RD[o.c] + RD[c] + 2 * R + 4)) { ok = false; break; } Q.push(thing(x, y, c)); }
    if (!ok) continue; const all = [...P, ...Q], a = Q[Q.length - 1], b = Q[Q.length - 2] || to, l = Math.hypot(b.x - a.x, b.y - a.y); if (runs(all, a, (b.x - a.x) / l, (b.y - a.y) / l, 0, W) < 16 || !whole(all)) continue;
    P.push(...Q); w.branches.push([to, ...Q]); i++;
  }
  const put = (c, kind, y0, y1) => { for (let k = 0; k < 40; k++) { const x = 90 + r() * (W - 180), y = y0 + r() * (y1 - y0); if (!free(P, x, y, c, 2 * R + 8)) continue; const t = thing(x, y, c, kind); if (whole([...P, t])) { P.push(t); return; } } };
  // bombs stand where one run can set them off and where they set off the next: linked runs are the big prize
  for (let i = 0; i < plan.blast + Math.min(2, lap); i++, yield) {
    let best = null, bv = 0; for (let k = 0; k < 90; k++) {
      const x = 120 + r() * (W - 240), y = 250 + r() * 380; if (!free(P, x, y, 1, 2 * R + 6)) continue; const near = new Set(), lit = new Set(); let v = r() * 0.6;
      for (const p of P) { if (p.row < 0) continue; const d = Math.hypot(p.x - x, p.y - y); if (d < BLAST_R - 25) { near.add(p.row); v += p.y < y ? 0.25 * p.c : -0.35 * p.c; } if (p.c && p.c < 3 && d < HT[p.c] * 0.9) lit.add(p.row); }
      v += near.size * 2 + (lit.size ? 2 : 0) + (near.size > 1 && lit.size ? 3 : 0); if (v > bv && whole([...P, thing(x, y, 1, 'blast')])) { bv = v; best = [x, y]; }
    }
    if (best) P.push(thing(best[0], best[1], 1, 'blast'));
  }
  for (let i = 0; i < plan.roll; i++, yield) put(i % 2, 'roll', 420, 740);
  for (const [c, m] of plan.loose.entries()) for (let i = 0; i < m; i++, yield) put(c, 'fall', 260, 745);
  // from the second lap on the worlds are mixed up: each run is made of things from any of them
  for (const p of P) p.id = w.id; if (lap) { const ids = ['tin', 'desk', 'city', 'space']; w.rows.forEach((q) => { const id = ids[Math.floor(r() * 4)]; q.forEach((p) => { p.id = id; }); }); }
  w.big = P.filter((p) => p.c === 4).length; w.props = P; w.glass = plan.glass + w.big * 18 + Math.min(12, lap * 4);
  return w;
}
// the tin toy: a narrow fan where nearly any hit runs up to the giant
function tin(w, r) {
  w.x0 = 330; w.x1 = 1270; const P = w.props, m = r() < 0.5 ? -1 : 1, at = (x, y, c) => { const t = thing(800 + m * (x - 800), y, c); t.row = 0; P.push(t); };
  TIN.forEach((t) => at(...t)); w.glass = 16; w.rows = [P.slice()]; w.branches = []; for (const p of P) p.id = 'tin';
}
// found by a search for the fan in which the most shots bring the giant down
export let TIN = [[800,190,3],[719,381,2],[895,386,2],[611,492,1],[715,539,1],[909,549,1],[1005,517,1],[517,541,0],[576,603,0],[673,606,0],[715,640,0],[768,629,0],[797,554,0],[878,640,0],[959,640,0],[1032,599,0],[1112,539,0],[424,599,0],[549,673,0],[599,692,0],[693,739,0],[758,741,0],[842,686,0],[883,753,0],[889,695,0],[1024,653,0],[1096,679,0],[1129,617,0]];
export function setTin(t) { TIN = t; }
