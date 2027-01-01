// VOĆKICE, the sums. Three squares of 3 x 3; a column of three is offered, he says into which square it goes (each fills from the left); nine columns fill all three. Then the lines count, and with 100 points there is something to double.
// The squares, columns, lines and the scale are read out of github.com/zica39/Vockice; what so many points pay and how high one may double are ours (his 28 Dec: 466% "is a crazy pay"): laid at random it gives back some 5 to 9%, with an eye for lines 71%, with clever
// doubling as well 126%. No draw is touched: only the table of prizes (most of it 2 bets) and the BLOKADA, the scale's last rung at 15 bets (200 in that code). Measured by test/bay-fruit-pay.mjs.
//   state: { bet: what the slate says, ph: 'idle' | 'fill' | 'up', n: the bet it runs on, c: the column offered [top, middle, bottom], q: [[...], [...], [...]] what lies in the squares (three a column), sw: 0 one swap for nothing, 1 one for a bet, 2 none left,
//            i: the rung of the ladder he stands on (up), num: what the scale shows (up) }
export const KINDS = ['cherry', 'orange', 'lemon', 'plum', 'strawberry', 'melon', 'seven', 'star', 'bell', 'bar'], WORTH = [20, 20, 20, 40, 40, 60, 60, 60, 120, 300], NINE = 300;
export const POINTS = [1000, 750, 500, 400, 300, 100], PRIZE = [15, 10, 6, 4, 3, 2], LADDER = [0, 2, 3, 4, 6, 10, 15], TOP = LADDER.length - 1, MIN = 10, MAX = 100, STEP = 10, NUMS = 13;   // (bets 10 to 100 in tens since 1 Jan, 1 to 10 before; every prize is so many bets, so nothing of what it gives back has changed)
export const betOf = (n) => Math.min(MAX, Math.max(MIN, Math.round((+n || 0) / STEP) * STEP));   // (an evening kept from before may have a smaller one on its slate)
export const LINES = [[0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];   // cells of a square: column * 3 + row
const off = (rng) => { const k = rng.int(10); return k === 9 ? rng.int(10) : k; };   // (a BAR is drawn twice: one in a hundred)
export const offer = (rng) => [off(rng), off(rng), off(rng)];
export const hits = (q) => LINES.map((L, i) => (q[L[0]] !== undefined && q[L[0]] === q[L[1]] && q[L[1]] === q[L[2]] ? i : -1)).filter((i) => i >= 0);
export const points = (q) => hits(q).reduce((s, i) => s + WORTH[q[LINES[i][0]]], 0) + (q.length === 9 && q.every((k) => k === q[0]) ? NINE : 0);
export const TIMES = [1, 1, 1.5, 2];                                               // how many squares have a line: one, two, three
export function total(qs) { const p = qs.map(points), w = p.filter(Boolean).length, sum = p[0] + p[1] + p[2]; return { p, w, sum, all: sum * TIMES[w] }; }
export const row = (all) => { return POINTS.findIndex((p) => all >= p); };   // (at least so many points: as the board says; -1 under 100)
export const NEED = POINTS[POINTS.length - 1], lacks = (all) => (all < NEED ? NEED - all : 0);   // (under so many points it pays nothing; how many were missing)
export const fits = (q, c) => { const k = q.length / 3, out = []; if (k > 2) return out; for (const L of LINES) { let ok = k > 0; for (let j = 0; j < k; j++) if (q[L[j]] !== c[L[k] % 3]) ok = false; if (ok) out.push(L.slice(0, k + 1)); } return out; };   // the lines this column would carry on in this square, as cells
export const start = () => ({ bet: MIN, ph: 'idle', n: MIN, c: null, q: [[], [], []], sw: 2, i: 0, num: 0 });
export const cost = (n, s) => (s.ph === 'idle' ? n : 0);
export function roll(rng, bet, s) { // the bet is paid: empty squares, the first column
  if (s.ph !== 'idle') return { pay: 0, show: { k: 'no' }, state: s };
  const c = offer(rng); return { pay: 0, show: { k: 'open', n: bet.n, c, was: s.q }, state: { ...s, ph: 'fill', n: bet.n, c, q: [[], [], []], sw: 0, i: 0, num: 0 } };
}
export const moveCost = (v, s) => (v && v.swap && s.ph === 'fill' && s.sw === 1 ? s.n : 0);
export function move(rng, v, s) {
  if (!v) return null; const shut = { ...s, ph: 'idle', c: null, sw: 2, i: 0, num: 0 };
  if (v.bet !== undefined) return s.ph === 'idle' && Number.isInteger(v.bet) && v.bet === betOf(v.bet) && v.bet !== s.bet ? { pay: 0, show: { k: 'bet', bet: v.bet }, state: { ...s, bet: v.bet } } : null;
  if (s.ph === 'fill') {
    if (v.swap) { if (s.sw > 1) return null; const c = offer(rng); return { pay: 0, show: { k: 'swap', was: s.c, c, paid: s.sw === 1 ? s.n : 0 }, state: { ...s, c, sw: s.sw + 1 } }; }
    const b = v.put; if (!Number.isInteger(b) || b < 0 || b > 2 || s.q[b].length > 8) return null; const q = s.q.map((x, i) => (i === b ? [...x, ...s.c] : x)), show = { k: 'put', b, at: s.q[b].length / 3, put: s.c };
    if (q.some((x) => x.length < 9)) { const c = offer(rng); return { pay: 0, show: { ...show, c }, state: { ...s, q, c } }; }
    const t = total(q), r = row(t.all); show.end = { ...t, row: r }; if (r < 0) return { pay: 0, show, state: { ...shut, q } };
    if (PRIZE[r] === LADDER[TOP]) { show.top = 1; return { pay: PRIZE[r] * s.n, show, state: { ...shut, q } }; }
    const i = LADDER.indexOf(PRIZE[r]), num = 1 + rng.int(NUMS); return { pay: 0, show: { ...show, i, num }, state: { ...s, q, c: null, ph: 'up', i, num } };
  }
  if (s.ph === 'up') {
    if (s.i >= TOP) s = { ...s, i: TOP - 1 };   // (a round kept from before the blokada)
    if (v.take) return { pay: LADDER[s.i] * s.n, show: { k: 'take', win: LADDER[s.i] * s.n, i: s.i }, state: shut };
    if (v.go !== 1 && v.go !== -1 || (v.go < 0 ? s.num === 1 : s.num === NUMS)) return null; let num = 1 + rng.int(NUMS - 1); if (num >= s.num) num++;   // (never the same number twice running)
    const ok = v.go > 0 ? num > s.num : num < s.num, show = { k: 'go', go: v.go, from: s.num, num, ok, i: ok ? s.i + 1 : 0, was: s.i };
    if (!ok) return { pay: 0, show, state: shut }; if (s.i + 1 === TOP) { show.top = 1; return { pay: LADDER[TOP] * s.n, show, state: shut }; } return { pay: 0, show, state: { ...s, i: s.i + 1, num } };
  }
  return null;
}
// he gets up at the scale: what he stands on is his, as if he had taken it (his 29 Dec). A round whose squares aren't full stays as it is
export const leave = (s) => (s.ph === 'up' ? { state: { ...s, ph: 'idle', c: null, sw: 2, i: 0, num: 0 }, back: LADDER[Math.min(s.i, TOP - 1)] * s.n } : { state: s, back: 0 });
// ---- how people play it (the crowd, and what test/bay-fruit-pay.mjs measures). What a square is worth to somebody with an eye for it: what lies on a line that can still come, dear if only one is missing
export const eye = (q) => { const k = q.length / 3; let s = 0; if (!k) return 2; if (k === 3) return points(q) * 2.6; for (const L of LINES) { if (k === 1) s += WORTH[q[L[0]]] * 0.12; else if (q[L[0]] === q[L[1]]) s += WORTH[q[L[0]]]; } return s; };
export function best(s) { let at = -1, top = -1e9, spoils = false; for (let i = 0; i < 3; i++) { if (s.q[i].length > 8) continue; const was = eye(s.q[i]), now = eye([...s.q[i], ...s.c]), x = now - (s.q[i].length ? was : 2) + (s.q[i].length ? 0 : 2); if (x > top) { top = x; at = i; spoils = s.q[i].length === 6 && !now && was > 0; } } return { at, spoils, left: 9 - (s.q[0].length + s.q[1].length + s.q[2].length) / 3 }; }
export function pilot(s, rng) { // somebody of the crowd: he sees most of it, not all, and he is greedy
  if (s.ph === 'fill') { const b = best(s); if (b.spoils && b.left <= 4 && s.sw === 0) return { swap: 1 }; if (rng.next() < 0.18) { const L = [0, 1, 2].filter((i) => s.q[i].length < 9); return { put: L[rng.int(L.length)] }; } return { put: b.at }; }
  if (s.ph === 'up') return rng.next() < 0.3 + s.i * 0.05 ? { take: 1 } : { go: s.num === 7 ? (rng.next() < 0.5 ? 1 : -1) : s.num < 7 ? 1 : -1 };
  return null;
}
