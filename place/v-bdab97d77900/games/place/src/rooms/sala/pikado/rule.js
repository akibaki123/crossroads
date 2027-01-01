// DARTS AS NUMBERS (pure): the flight of a dart, what it hits, the points, the game (301, exactly nothing left, any field ends it), whose turn, the best three.
// Only the throw goes over the line (where he aimed, how fast, how crooked); every page works out the same flight from it. No picture here: look.js draws it.
// The thrower's own metres: r to his right, y up from the floor, u from the board's face towards him. The board's middle: r 0, y BOARD.y, u 0.
export const BOARD = { y: 1.73, bull: 0.00635, ring: 0.0159, t0: 0.099, t1: 0.107, d0: 0.162, d1: 0.17, out: 0.2255, wire: 0.0012, deep: 0.0905 };   // radii of the wires; the whole board; half a wire; how far its face stands off the wall
export const LINE = 2.37, FROM = { u: 1.6, y: 1.6, r: 0.08 };          // the line on the floor; where a dart leaves the hand
export const G = 9.81, V0 = 6.2, VMIN = 4.1, VMAX = 10;                    // V0: the speed that puts it exactly where he looked
export const ORDER = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
export const CASE = { back: 0.28, door: 0.56, deep: 0.035, slope: 0.27 };   // the cabinet round it: half its back, how far out its open doors reach, how far behind the board's face its wood lies, how the doors come out
const PI = Math.PI, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), rnd = (v) => Math.round(v * 1e5) / 1e5, num = (v, a, b) => { v = +v; return v === v ? clamp(v, a, b) : 0; }, sq = Math.sqrt;

// --- what a point of the board (off its middle) is worth: { p, n (the number, 25 the bull), m (1, 2, 3; 0 outside) }
export function worth(x, y) {
  const d = sq(x * x + y * y); if (d <= BOARD.bull) return { p: 50, n: 25, m: 2 }; if (d <= BOARD.ring) return { p: 25, n: 25, m: 1 }; if (d > BOARD.d1) return { p: 0, n: 0, m: 0 };
  const a = Math.atan2(x, y) / (PI / 10), n = ORDER[((Math.round(a) % 20) + 20) % 20], m = d > BOARD.t0 && d <= BOARD.t1 ? 3 : d > BOARD.d0 ? 2 : 1; return { p: n * m, n, m };
}
// a point can't stand on a wire: it slides off, to the side it was on already. So what he sees is what he gets
export function offWire(x, y) {
  const W = BOARD.wire + 0.0006; let d = sq(x * x + y * y); if (d < 1e-6) return [x, y]; for (const R of [BOARD.bull, BOARD.ring, BOARD.t0, BOARD.t1, BOARD.d0, BOARD.d1]) { const e = d - R; if (Math.abs(e) < W) { const q = (e > 0 ? R + W : R - W) / d; x *= q; y *= q; d *= q; } }
  if (d > BOARD.ring && d < BOARD.d1) { const a = Math.atan2(x, y) / (PI / 10), k = Math.floor(a) + 0.5, e = (a - k) * PI / 10 * d; if (Math.abs(e) < W) { const b = (k * PI / 10) + (e >= 0 ? W : -W) / d; x = Math.sin(b) * d; y = Math.cos(b) * d; } } return [x, y];
}
const same = (a, b) => a.n === b.n && a.m === b.m;
// a dart where one already is: it slips in beside it, never into another field
export function beside(x, y, D) { const F = 0.0072, w = worth(x, y), ok = (a, b) => D.every((q) => q.w !== 'b' || (q.x - a) ** 2 + (q.y - b) ** 2 >= F * F * 0.98); if (ok(x, y)) return [x, y]; for (const R of [0.35, 0.7, 1, 1.5, 2]) for (let i = 0; i < 12; i++) { const a = i * PI / 6, X = x + Math.sin(a) * F * R, Y = y + Math.cos(a) * F * R, [p, q] = offWire(X, Y); if (same(worth(p, q), w) && ok(p, q)) return [p, q]; } return [x, y]; }

// --- the flight. m: { a: [r, y] where he looked (off the board's middle), v (m/s), s (the crookedness, metres to the right for each metre it flies), cut (u where somebody was in its way, or nothing) }
export function launch(m) { const d = FROM.u, T = d / V0, tz = (m.a[0] - FROM.r) / d, ty = (BOARD.y + m.a[1] - FROM.y + G * T * T / 2) / d; return { vu: m.v, vr: m.v * (tz + m.s), vy: m.v * ty }; }   // (the same push at V0 goes exactly to a: faster is higher, slower lower)
export function at(m, t, o = {}) { const q = m.q || launch(m); o.r = FROM.r + q.vr * t; o.y = FROM.y + q.vy * t - G * t * t / 2; o.u = FROM.u - q.vu * t; o.dy = q.vy - G * t; o.dr = q.vr; o.du = -q.vu; return o; }
// where it ends: { w: 'b' board | 'w' the cabinet's wood | 'f' the floor, x, y (off the board's middle), u, t (s of flight), p, n, m, up: how it stands (its slope), fr, fu, fa: where it lies on the floor }
export function fly(m, D = [], seed = 1) {
  const q = launch(m), t = FROM.u / q.vu, P = at({ q }, t), x = P.r, y = P.y - BOARD.y, up = P.dy / q.vu; const h = (k) => { const v = Math.sin((seed + 1) * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
  const down = (r, y0, u0, t1, into = 0.35) => ({ w: 'f', x: rnd(r), y: rnd(y0 - BOARD.y), u: rnd(u0), t: rnd(t1), p: 0, n: 0, m: 0, up: rnd(up), fr: rnd(clamp(r + (h(1) - 0.5) * 0.4, -0.5, 0.5)), fu: rnd(clamp(u0 + into + (h(2) - 0.5) * 0.3, 0.12, 2.2)), fa: rnd(h(3) * 6.283) });
  if (m.cut > 0 && m.cut < FROM.u) { const c = (FROM.u - m.cut) / q.vu, C = at({ q }, c); return { ...down(C.r, C.y, m.cut, c, 0.2), hit: 1 }; }
  if (P.y < 0.02) { const T = (q.vy + sq(q.vy * q.vy + 2 * G * FROM.y)) / G, C = at({ q }, T); return down(C.r, 0.02, Math.max(0.05, C.u), T, 0); }
  if (x * x + y * y <= BOARD.out * BOARD.out) { const [a, b] = offWire(x, y), [c, d] = beside(a, b, D), X = rnd(c), Y = rnd(d); return { w: 'b', x: X, y: Y, u: 0, t: rnd(t), up: rnd(up), ...worth(X, Y) }; }
  if (Math.abs(y) < CASE.back && Math.abs(x) < CASE.door) { const u = Math.abs(x) < CASE.back ? -CASE.deep : -CASE.deep + (Math.abs(x) - CASE.back) * CASE.slope + 0.025, C = at({ q }, (FROM.u - u) / q.vu); return { w: 'w', x: rnd(C.r), y: rnd(C.y - BOARD.y), u: rnd(u), t: rnd((FROM.u - u) / q.vu), up: rnd(up), p: 0, n: 0, m: 0 }; }
  const T = (FROM.u + BOARD.deep) / q.vu, C = at({ q }, T); return down(C.r, C.y, -BOARD.deep, T);   // (the bare wall: it doesn't hold)
}

// a throw as it goes over the line: the same few digits for whoever threw it and for everybody else
export function tidy(m) { const M = { a: [rnd(num(m.a[0], -0.8, 0.8)), rnd(num(m.a[1], -0.9, 0.8))], v: rnd(num(m.v, VMIN, VMAX)), s: rnd(num(m.s, -0.4, 0.4)) }; if (m.cut) M.cut = rnd(num(m.cut, 0.2, FROM.u - 0.05)); return M; }

// --- the game. S: { ph: 'idle' | 'p' | 'over', P: [{ id, name, left, u, bot }], turn, d: the darts of this turn as they are (they stay till somebody goes for them), from (what he had left before it), n, t (when the next may throw), last (the last throw),
//   get: { t0, by (his id, '' the one from the house), d, old: they were there before he came } somebody is at the board pulling them, win, g, top: the best three darts, alone, solo }
export const LAW = { START: 301, MOST: 4, LOOK: 0.55, SEE: 1.2, GO: 3.3, HAND: 1.5, STALE: 90, ALONE: 25, ROWS: 5 };   // LOOK: s from one dart to the next; SEE: s after the third before he goes for them; GO: how long he is gone; HAND: when in it they are out of the board
const FIRST = [['Deda', 121], ['Laki', 100], ['Seka', 85]];
export const start = () => ({ ph: 'idle', P: [], turn: 0, d: [], from: 0, n: 0, t: 0, last: null, get: null, win: -1, g: 0, top: FIRST.map(([name, v]) => ({ name, v, bot: 1 })), alone: 0, solo: 0 });
export const seatOf = (S, id) => S.P.findIndex((q) => q.id === id);
const clean = (n) => String(n ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 14);
export const busy = (S, t) => !!S.get && t < S.get.t0 + LAW.GO;              // somebody is at the board: nobody throws
const fetch = (S, t, by, old = 0) => { S.get = { t0: t, by: S.P[by] ? S.P[by].id : '', d: S.d, old }; S.d = []; S.t = Math.max(S.t, t + LAW.GO); };
const fresh = (S, t, first = 0) => { S.g++; S.ph = 'p'; S.win = -1; S.turn = S.P.length ? first % S.P.length : 0; for (const q of S.P) { q.left = LAW.START; q.n = 0; } S.from = LAW.START; S.n++; S.t = t + 0.4; if (S.d.length) fetch(S, S.t, S.turn, 1); };
const house = (S) => S.P.some((q) => q.bot), bots = (S, t) => { const real = S.P.filter((q) => !q.bot).length; if (real === 1 && !S.solo && !house(S)) S.P.push({ id: '', name: '', left: LAW.START, u: '', bot: 1, n: 0 }); };
export function put(S, name, v, bot = 0) { name = clean(name); v = v | 0; if (!name || v < 1 || v > 180) return 0; const had = S.top.find((q) => !q.bot && q.name.toLowerCase() === name.toLowerCase()); if (had && !bot && had.v >= v) return 0; const R = S.top.filter((q) => q !== had); let i = R.findIndex((q) => v > q.v || (v === q.v && q.bot)); if (i < 0) i = R.length; if (i >= LAW.ROWS) return 0; R.splice(i, 0, bot ? { name, v, bot: 1 } : { name, v }); S.top = R.slice(0, LAW.ROWS); return i + 1; }
const over = (S, t, go = 1) => { S.turn = (S.turn + go) % S.P.length; S.from = S.P[S.turn].left; };
export const sum = (D) => D.reduce((a, q) => a + q.p, 0);
export function rule(S, m, who, t) {
  if (!m || typeof m !== 'object') return; const my = seatOf(S, who);
  if (m.k === 'sit') { if (my >= 0) return; const q = { id: who, name: clean(m.name), left: LAW.START, u: String(m.u ?? '').slice(0, 3), n: 0 }, real = S.P.filter((p) => !p.bot).length; if (real >= LAW.MOST) return;
    if (S.ph !== 'p' || !real) { S.P = [q]; S.solo = 0; bots(S, t); fresh(S, t, 0); }                    // (nobody there: a new game, and he pulls out what the last one left in the board)
    else { const b = S.P.findIndex((p) => p.bot); if (b >= 0) { q.left = S.P[b].left; q.n = S.P[b].n; S.P[b] = q; if (S.turn === b) { S.from = q.left + sum(S.d); S.n++; } } else { q.left = Math.max(...S.P.map((p) => p.left)); S.P.push(q); } }   // (a friend takes over from the one of the house; a third begins where the last one stands)
    S.alone = 0; }
  else if (m.k === 'gone') { const s = m.id != null ? seatOf(S, m.id) : my; if (s < 0) return; const mine = S.turn === s, i = S.turn; S.P.splice(s, 1); const real = S.P.filter((q) => !q.bot).length;
    if (!real) { if (S.ph === 'over') S.win = -1; S.P = []; S.ph = 'idle'; S.turn = 0; S.n++; S.alone = t; return; }           // (his darts stay where they are)
    if (S.ph === 'over') { S.win = s === S.win ? -1 : S.win > s ? S.win - 1 : S.win; return; } S.solo = 0; bots(S, t); if (mine) { S.turn = i % S.P.length; S.from = S.P[S.turn].left; S.n++; if (S.d.length) fetch(S, t, S.turn, 1); } else if (i > s) S.turn--; }
  else if (m.k === 'new') { if (S.ph === 'over' && m.n === S.n && t > S.t && (my >= 0 || m.as != null)) { bots(S, t); fresh(S, t, S.win < 0 ? 0 : S.win + 1); } }
  else if (m.k === 'solo') { if (my < 0 || S.P.filter((q) => !q.bot).length !== 1 || S.ph === 'over') return; S.solo = S.solo ? 0 : 1; if (S.solo) { const T = S.P[my]; if (S.P[S.turn].bot && S.d.length) fetch(S, t, my, 1); S.P = [T]; S.turn = 0; S.from = T.left + (S.d.length ? sum(S.d) : 0); S.n++; } else bots(S, t); }   // (just throwing: the one from the house goes, or comes back)
  else if (m.k === 'throw') {
    const q = S.P[S.turn]; if (S.ph !== 'p' || m.n !== S.n || t < S.t - 0.4 || !q || !(q.bot ? m.as === S.turn : q.id === who) || !Array.isArray(m.a)) return; if (S.d.length > 2) return;
    const M = tidy(m), h = fly(M, S.d, S.n), left = q.left - h.p, bust = left < 0; h.c = S.turn; if (m.hit) h.id = String(m.hit).slice(0, 40);
    S.last = { n: S.n, t0: t, m: M, h, by: S.turn, bust: bust ? 1 : 0, i: S.d.length }; S.d = [...S.d, h]; S.n++; S.t = t + h.t + LAW.LOOK; q.n = (q.n || 0) + 1;
    if (bust) q.left = S.from; else q.left = left; if (S.d.length === 3 && !bust && sum(S.d) > 0) { const pl = put(S, m.name || q.name, sum(S.d), q.bot); if (pl) S.last.place = pl; }
    if (!bust && left === 0) { S.ph = 'over'; S.win = S.turn; S.t = t + h.t + 1.5; return; }
    if (bust || S.d.length === 3) { fetch(S, t + h.t + LAW.SEE, S.turn); over(S, t); } }
}
// what lies or sticks there now: the turn's, or those somebody is just going for
export const there = (S, t) => (S.get && t < S.get.t0 + LAW.HAND ? S.get.d : S.d);
// what ends it: a field for what is left, or the best way there with three darts ([] when there is none)
const FIELDS = (() => { const L = []; for (let n = 20; n; n--) for (const m of [1, 3, 2]) L.push({ n, m, p: n * m }); L.push({ n: 25, m: 1, p: 25 }, { n: 25, m: 2, p: 50 }); return L; })(), HARD = (f) => (f.n === 25 ? (f.m === 2 ? 7 : 4) : f.m === 1 ? 1 : 4);
export function out(left, darts = 3) { let best = null, bw = 99; const go = (l, k, w, L) => { if (w >= bw) return; if (l === 0) { best = L; bw = w; return; } if (!k || l > 60 * k) return; for (const f of FIELDS) if (f.p <= l) go(l - f.p, k - 1, w + HARD(f) + 0.6, [...L, f]); }; for (let k = 1; k <= darts; k++) go(left, k, 0, []); return best || []; }
export const called = (f) => (f.n === 25 ? (f.m === 2 ? 'BULL' : '25') : ['', '', 'D', 'T'][f.m] + f.n);
export const middle = (f) => { if (f.n === 25) return f.m === 2 ? [0, 0] : [0.0111, 0]; const a = ORDER.indexOf(f.n) * PI / 10, r = f.m === 3 ? 0.103 : f.m === 2 ? 0.166 : 0.134; return [Math.sin(a) * r, Math.cos(a) * r]; };
export const keep = (S) => { const T = S.top.filter((q) => !q.bot); return T.length ? { k: 'mine', top: T } : null; };
export function mine(S, m) { if (m && Array.isArray(m.top)) for (const q of m.top.slice(0, LAW.ROWS)) if (q && typeof q === 'object') put(S, typeof q.name === 'string' ? q.name : '', num(q.v, 0, 180)); }
