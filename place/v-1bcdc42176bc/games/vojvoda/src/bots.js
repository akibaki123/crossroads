// WHO PLAYS FOR THE EMPTY SEATS. A bot is given what its seat may see (snapshotFor), never the state, the dice or anybody's cards, and answers with one intent at a time. It doesn't know who is a person: nothing here asks.
//   think(v, level, rand) -> intent     level 0 REGRUT (looks one land ahead, wastes half) · 1 KAPETAN (two ahead) · 2 VOJVODA (plans a whole march, holds its regions, holds the leader back)
// Not ganging up: who has been hit already since his last turn (seats[].hits) is worth less to the next one, and the one far ahead is worth more, whoever he is.
import { near, topo, landsOf, regionOf, reach, bestSet, pairOff, toWin } from './engine.js';

const LV = [
  { deep: 1, wide: 3, noise: 1.5, sure: 0.5, stay: 0.9, cost: 0.02 },
  { deep: 2, wide: 4, noise: 0.45, sure: 0.58, stay: 0.7, cost: 0.06 },
  { deep: 6, wide: 4, noise: 0, sure: 0.62, stay: 0.55, cost: 0.1 },
];

// ---- the odds of a whole battle: a men against d, to the end. [chance to win, how many are left of a when they win]
const ONE = {}; for (let a = 1; a <= 3; a++) for (let d = 1; d <= 2; d++) { const c = {}; let n = 0; const go = (i, L) => { if (i === a + d) { const [x, y] = pairOff(L.slice(0, a).sort((p, q) => q - p), L.slice(a).sort((p, q) => q - p)); c[x + ',' + y] = (c[x + ',' + y] || 0) + 1; n++; return; } for (let v = 1; v <= 6; v++) go(i + 1, [...L, v]); }; go(0, []); ONE[a + '' + d] = Object.entries(c).map(([k, v]) => [...k.split(',').map(Number), v / n]); }
const MEMO = new Map(), CAP = 70;
export function odds(a, d) {
  if (a <= 0) return [0, 0]; if (d <= 0) return [1, a]; const top = Math.max(a, d); if (top > CAP) { const k = CAP / top, r = odds(Math.max(1, Math.round(a * k)), Math.max(1, Math.round(d * k))); return [r[0], r[1] / k]; }
  const key = a * 1000 + d; let r = MEMO.get(key); if (r) return r; let p = 0, left = 0; for (const [x, y, q] of ONE[Math.min(3, a) + '' + Math.min(2, d)]) { const s = odds(a - x, d - y); p += q * s[0]; left += q * s[0] * s[1]; } r = [p, p > 0 ? left / p : 0]; MEMO.set(key, r); return r;
}

// ---- what a land is worth to me now
function worth(v, me, L) {
  const T = topo(v.map), N = v.owner.length, count = v.seats.map(() => 0); for (const o of v.owner) if (o >= 0) count[o]++; const alive = count.filter(Boolean).length, avg = N / Math.max(1, alive), last = v.round > v.rules.rounds, W = Array(N).fill(0);
  const have = T.regs.map((r) => r.lands.filter((i) => v.owner[i] === me).length), foe = T.regs.map((r) => r.lands.reduce((a, i) => a + (v.owner[i] !== me ? v.troops[i] : 0), 0)), whole = T.regs.map((_, k) => regionOf(v, k)), win = toWin(v);
  for (let i = 0; i < N; i++) {
    const o = v.owner[i]; if (o === me) continue; const k = T.reg[i], R = T.regs[k], n = R.lands.length, share = (have[k] + 1) / n; let w = 1 + R.bonus * (0.35 * share * share + (have[k] + 1 === n ? 1.5 : 0)) * (L === LV[0] ? 0.5 : 1) * (1.4 - Math.min(0.8, foe[k] / 40));
    if (o >= 0) { const S = v.seats[o]; if (whole[k] === o) w += R.bonus * (L === LV[0] ? 0.3 : 0.9); const ahead = (count[o] - avg) / avg; if (L !== LV[0] && ahead > 0.35) w += 1.4 * ahead; w -= Math.min(1.6, 0.35 * S.hits); if (count[o] === 1) w += 1.2 + 1.3 * S.hand; else if (count[o] === 2 && L === LV[2]) w += 0.6 * S.hand; if (count[o] >= win - 5) w += 2.5; }
    if (last) w = 1.5 + w * 0.4; if (count[me] >= win - 6) w += 2; W[i] = Math.max(0.1, w);
  }
  return W;
}
// the best march from land i with a men who may go: { val, to: the first land, p }
function march(v, me, W, L, i, a, deep, took, seen) {
  let best = { val: 0, to: -1, p: 0 }; if (a < 1) return best; const J = near(v, i).filter((j) => v.owner[j] !== me && !seen.has(j)).sort((x, y) => W[y] / (v.troops[y] + 2) - W[x] / (v.troops[x] + 2)).slice(0, L.wide), last = v.round > v.rules.rounds;
  for (const j of J) {
    const [p, left] = odds(a, v.troops[j]); if (p < 0.12) continue; let val = p * (W[j] + (took ? 0 : 1.7)) - (last ? 0.4 : 1) * L.cost * (a - p * left); if (deep > 1 && left > 1.5) { seen.add(j); val += p * march(v, me, W, L, j, Math.floor(left) - 1, deep - 1, true, seen).val * 0.92; seen.delete(j); }
    if (val > best.val) best = { val, to: j, p };
  }
  return best;
}
const threat = (v, me, i) => near(v, i).reduce((a, j) => a + (v.owner[j] !== me ? v.troops[j] : 0), 0);

export function think(v, level, rand) {
  const me = v.you, L = LV[level] || LV[1], own = landsOf(v, me), S = v.seats[me], T = topo(v.map), last = v.round > v.rules.rounds, jig = () => (L.noise ? (rand() - 0.5) * 2 * L.noise : 0);
  if (v.phase === 'place') {
    const set = bestSet(S.cards || []); if (set && (level > 0 || S.cards.length > 3)) return { type: 'trade', cards: set };
    const F = v.fresh; if (F && level > 0) { // a land has just fallen: who stays behind
      const back = threat(v, me, F.from), front = threat(v, me, F.to); if (back && !front && v.troops[F.from] === 1 && v.troops[F.to] > 2) return { type: 'shift', n: 1 };
      if (level === 2 && !last && back > 2 && front && v.troops[F.from] === 1 && v.troops[F.to] > 7 && regionOf(v, T.reg[F.from]) === me) return { type: 'shift', n: v.troops[F.to] - Math.min(4, v.troops[F.to] >> 2) }; }
    const W = worth(v, me, L), edge = own.filter((i) => near(v, i).some((j) => v.owner[j] !== me)); if (!edge.length) return v.pool > 0 ? { type: 'put', land: own[0], n: v.pool } : { type: 'next' };
    if (v.pool > 0) {
      if (level === 0) { const i = edge[Math.floor(rand() * edge.length)], n = Math.max(1, Math.ceil(v.pool * (0.4 + rand() * 0.6))); return { type: 'put', land: i, n: (v.put[i] || 0) + n }; }
      let best = null; for (const i of edge) { const m = march(v, me, W, L, i, v.troops[i] - 1 + v.pool, L.deep, v.took > 0, new Set()); let val = m.val + jig(); if (level === 2) { const k = T.reg[i]; if (regionOf(v, k) === me) val += Math.min(2.2, T.regs[k].bonus * 0.12 * Math.max(0, threat(v, me, i) - v.troops[i]) / 4); } if (!best || val > best.val) best = { val, i }; }
      let n = v.pool; if (level === 2 && !last && v.pool >= 8) { const hole = edge.filter((i) => i !== best.i && regionOf(v, T.reg[i]) === me && threat(v, me, i) > v.troops[i] * 1.6).sort((a, b) => v.troops[a] - v.troops[b])[0]; if (hole != null && !v.put[hole]) return { type: 'put', land: hole, n: Math.min(v.pool >> 2, 5) }; }
      return { type: 'put', land: best.i, n: (v.put[best.i] || 0) + n };
    }
    let best = null; for (const i of edge) { const a = v.troops[i] - 1; if (a < 1) continue; const m = march(v, me, W, L, i, a, L.deep, v.took > 0, new Set()); if (m.to < 0) continue; const val = m.val + jig(), ok = m.p >= (last ? 0.45 : v.took ? L.sure : L.sure - 0.08) && (last || val > L.stay + (v.took ? 0.45 : 0)) && (a > 1 || v.troops[m.to] === 1 || last); if (ok && (!best || val > best.val)) best = { val, from: i, to: m.to }; }
    if (best && !(level === 0 && v.took > 1 && rand() < 0.4)) return { type: 'attack', from: best.from, to: best.to, send: 'all' }; return { type: 'next' };
  }
  // one move: the biggest heap that stands behind the lines goes where it is needed most
  if (level === 0 && rand() < 0.5) return { type: 'next' };
  const heaps = own.filter((i) => v.troops[i] > 1 && !threat(v, me, i)).sort((a, b) => v.troops[b] - v.troops[a]); let move = null;
  for (const i of heaps.slice(0, 3)) for (const j of reach(v, i)) { const t = threat(v, me, j); if (!t) continue; const k = T.reg[j], val = (v.troops[i] - 1) * (1 + Math.min(2, t / (v.troops[j] + 2)) + (regionOf(v, k) === me ? 1 : 0)); if (!move || val > move.val) move = { val, from: i, to: j }; }
  if (move) return { type: 'move', from: move.from, to: move.to, n: v.troops[move.from] - 1 };
  if (level === 2) { const need = own.filter((i) => threat(v, me, i)).sort((a, b) => threat(v, me, b) / v.troops[b] - threat(v, me, a) / v.troops[a])[0]; if (need != null) { const R = reach(v, need), from = own.filter((i) => i !== need && R.has(i) && v.troops[i] - threat(v, me, i) > 3 && v.troops[i] > v.troops[need] + 2).sort((a, b) => v.troops[b] - v.troops[a])[0]; if (from != null) { const n = Math.min(v.troops[from] - 1, Math.ceil(v.troops[from] - threat(v, me, from))); if (n > 0 && threat(v, me, need) > v.troops[need]) return { type: 'move', from, to: need, n }; } } }
  return { type: 'next' };
}
