// GUESTS: people nobody plays as come down the steps, put a coin in, play badly, kick it, go home (his 22 Dec 22:37). Pure: no page, no three.js.
// One state for the house (state.guests), the pseudo-use 'house/guests'. Where a guest is, is a sum of his record and the clock (poseOf), the same on every screen; only
// what changes his mind is sent. `rule` applies it, in the keeper's order. `decide` thinks for them: any page may run it (guests/index.js: the first one awake), every
// decision names the count it was made on (n), so two pages deciding at once, or a keeper who goes, can neither double a guest nor lose one.
import { push, out, wrap, roomAt } from '../plan.js';
import { take, find } from '../drops/rule.js';
import { way, along, lengthOf, sees, fits } from './nav.js';
const PI = Math.PI, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), r2 = (v) => Math.round(v * 100) / 100;
export const GUEST = {
  MAX: 2, ROOM: 5, FIRST: [18, 35], GAP: [60, 115], AFTER: [22, 45], QUIET: [60, 110], LIFE: 330,   // at most two; people and guests together; s to the first, between two, after a shot; s the longest visit
  WALK: 1.05, CROSS: 2.2, RUN: 2.7,                                   // m/s: strolling, going for somebody, running for the steps
  HIT: 0.16, BIG: 0.62, REACH: 1.3, HIS: 0.95, TURN: 1.15, NEXT: 0.95, WAIT: 1.6, AWAY: 3, ROUNDS: 3, CHASE: 3.2,   // s till a player's hand lands, and a guest's, who takes his time; metres a player reaches, a guest; s from the slap until his finger is out (he stands stunned, turns, points), and until it is on the next one; s the blamed one has; times one slap can be passed on; slaps in one row; s he runs after him
  SHOT: 3, SAFE: 2.15, STILL: 0.5, LIE: 5.2, RISE: 2.6, MAN: 3.3,                    // s between two shots of one pistol (gun/arm.js RELOAD: the hands are busy so long); s nobody shoots him again once he stands; s of nothing before he goes over; s until he gets up; s that takes; a player on the floor, all of it
  COIN: 50, PURSE: 3, KEEP: 200, DAYS: 2,
};
const SPOTS = [[-2.6, 1.6], [1.6, 1.0], [2.2, 1.0], [-1.6, 3.4], [5.2, 2.4], [6.9, 4.6], [4.0, 4.4], [-1.4, 0.2]];
const LONG = { coin: 1.3, end: 1.9, ring: 1.0, puzzle: 3.9, huff: 1.7, glad: 2.1, rise: GUEST.RISE, stuck: 1.25, relax: 1.3 };
export const start = () => ({ on: 1, next: 0, n: 0, G: [], coins: [], cn: 0, sum: 0, best: 0, shots: {}, shot: null, panic: 0, quiet: 0, man: {}, hits: {}, plaster: {} });
export const guestOf = (S, id) => S.G.find((g) => g.id === id) || null;
const hash = (a, b = 0) => { let t = Math.imul((a * 1009) | 0, 0x9E3779B1) ^ Math.imul((b + 77) | 0, 0x85EBCA6B); t ^= t >>> 15; t = Math.imul(t, 0x2C1B3C6D); t ^= t >>> 12; return (t >>> 0) / 4294967296; };

// where he stands and looks now
const O = {}; export function poseOf(g, t, o = {}) { if (g.pts) { const s = (t - g.t - (g.late || 0)) * g.v; along(g.pts, s, O); o.x = O.x; o.z = O.z; o.yaw = O.len > 0.05 ? O.yaw : g.yaw; o.left = O.left; o.v = O.left > 0.01 && t > g.t + (g.late || 0) ? g.v : 0; if (O.left < 0.04 && g.yaw1 != null) o.yaw = g.yaw1; } else { o.x = g.x; o.z = g.z; o.yaw = g.yaw; o.left = 0; o.v = 0; } return o; }
// may a hand or a bullet reach him
export const loose = (g) => g.k !== 'fall' && g.k !== 'rise' && g.k !== 'wee';
const stop = (g, t) => { const p = poseOf(g, t); g.x = r2(p.x); g.z = r2(p.z); g.yaw = Math.round(p.yaw * 1000) / 1000; g.pts = null; g.v = 0; g.yaw1 = null; g.late = 0; };
const set = (g, k, t, o = {}) => { stop(g, t); g.k = k; g.t = t; g.n++; g.dur = LONG[k] || 0; g.b = null; g.by = null; g.fast = 0; g.coin = 0; Object.assign(g, o); };
const back = (g) => { if (g.k === 'play' || g.k === 'coin') g.was = { k: 'play', u: g.u }; else if (g.k === 'walk' && g.then !== 'out') g.was = { k: g.then, u: g.u }; };   // (what he goes back to when it's over)
// a step to [x, z], `late` s from now, still himself (he looks where the picture says)
const step = (g, to, late, v = 1.7) => { if (!Array.isArray(to) || !Number.isFinite(to[0]) || Math.hypot(to[0] - g.x, to[1] - g.z) > 1.2) return; g.pts = [[g.x, g.z], [r2(to[0]), r2(to[1])]]; g.v = v; g.late = late; };

// held: who holds what (state.held, held/rule.js): several may have a pistol in their hand at once. S.shots: when each of them last shot
const armed = (held, id) => !!held && held[id] === 'gun';
// D: what lies on the floor because a player threw it (drops/rule.js): they run for that too
export function rule(S, m, id, t, H, D = null, held = null) {
  const by = m.as || id, G = (q) => guestOf(S, q);
  switch (m.k) {
    // --- what `decide` thought out
    case 'set': if (m.n === S.n && Number.isFinite(m.next)) { S.next = m.next; S.n++; } return;
    case 'come': if (m.n !== S.n || S.G.length >= GUEST.MAX || !S.on || S.G.some((g) => g.p === m.p)) return; S.n++; S.next = t + (m.gap || GUEST.GAP[0]); S.G.push({ id: 'guest' + S.n, p: String(m.p), n: 0, k: 'look', t, x: r2(m.x), z: r2(m.z), yaw: m.yaw || 0, pts: null, v: 0, dur: 0.7, todo: m.todo || 1, at: t, u: null, was: null, b: null, hit: null, rich: 0 }); return;
    case 'out': { const g = G(m.g); if (!g || g.n !== m.n) return; S.G = S.G.filter((q) => q !== g); S.next = Math.max(S.next, t + (m.gap || GUEST.AFTER[0])); return; }
    case 'do': { const g = G(m.g), q = m.to; if (!g || g.n !== m.n || !q) return; stop(g, t); const b = g.b, was = g.was; g.n++; g.k = q.k; g.t = t; g.dur = q.dur || LONG[q.k] || 0; g.then = q.then || null; g.u = q.u || null; g.v = q.v || 0; g.pts = q.pts || null; g.yaw1 = q.yaw1 ?? null; if (q.yaw != null) g.yaw = q.yaw; g.win = q.win ? 1 : 0; g.b = q.keep ? b : null; g.by = null; g.was = q.keep ? was : null; g.jam = q.jam || (q.then === 'out' ? g.jam : 0); if (q.used) g.todo--; if (q.left) g.left = 1; g.fast = q.fast ? 1 : 0; g.coin = q.coin || 0; if (q.used) g.seen = 1; if (q.k === 'wee') g.seen = 0; if (q.k === 'coin') earn(S, GUEST.COIN); return; }
    // --- a flat hand. front: who stands before the one who got it (as the page of the one who hit sees it)
    case 'slap': {
      const A = m.as ? G(m.as) : null; if (m.as && (!A || A.n !== m.n)) return; const land = m.as ? GUEST.BIG : GUEST.HIT, r = A && A.b ? A.b.r + 1 : 1, g = G(m.to), s = m.side < 0 ? -1 : 1; if (g && (!loose(g) || (g.hit && t - g.hit.t < 0.6))) return; if (!g && S.hits[m.to] && t - S.hits[m.to].t < 0.6) return;
      if (A) { set(A, 'glad', t); A.swing = t; }
      if (!g) { S.hits[m.to] = { t, s, by, l: land }; return; }
      back(g); const front = m.front && m.front !== g.id ? String(m.front) : null; for (const q of S.G) if (q.by === g.id) q.by = null;
      if (r > GUEST.ROUNDS) set(g, 'huff', t); else if (front) { set(g, 'blame', t, { b: { to: front, t: t + land + GUEST.TURN, p: 0, r } }); step(g, m.off, land); told(S, g, front, t, m.off2, land + GUEST.TURN - 0.2); } else { set(g, 'puzzle', t); step(g, m.off, land); }
      g.hit = { t, s, by, l: land }; return; }
    // --- the blamed one points at somebody else
    case 'point': { const g = S.G.find((q) => q.k === 'blame' && q.b.to === by); if (!g || !m.to || m.to === g.id || m.to === by || g.b.p >= GUEST.AWAY || t > g.b.t + GUEST.WAIT + 0.3) return; const a = G(by); if (a) set(a, 'huff', t, { dur: 1.5, was: a.was, tell: { t, to: m.to } }); { const p = poseOf(g, t), q = g.t; stop(g, t); void p; step(g, m.off, t - q + 0.4); } g.b.to = String(m.to); g.b.p++; g.b.t = t + GUEST.NEXT; g.n++; told(S, g, g.b.to, t, m.off2, GUEST.NEXT - 0.2); return; }
    // --- the pistols
    case 'aim': { const g = G(m.to); if (!armed(held, id) || !g || !loose(g)) return; if (m.on) { if (g.k === 'up') return; back(g); const w = g.was; set(g, 'up', t, { was: w, aim: id }); if (t > g.rich) { g.rich = t + 40; spill(S, g, t, GUEST.PURSE, H); } } else if (g.k === 'up' && g.aim === id) set(g, 'relax', t, { was: g.was }); return; }
    case 'shot': {
      S.shots = S.shots || {}; if (!armed(held, id) || t - (S.shots[id] ?? -99) < GUEST.SHOT - 0.2) return; S.shots[id] = t;   // (0.2: the line may bring a shot sooner than the one before)
      const l = Math.hypot(m.dx, m.dz) || 1, g = G(m.to), man = !g && m.man ? String(m.to) : null, w0 = g ? poseOf(g, t) : m.at || null, dir = room4(H, w0, m.dx / l, m.dz / l); S.shot = { t, by: id, to: m.to || null, x: r2(+m.x || 0), y: r2(+m.y || 0), z: r2(+m.z || 0), n: (S.shot ? S.shot.n : 0) + 1 }; S.panic = t; S.quiet = t + GUEST.QUIET[0] + hash(t) * (GUEST.QUIET[1] - GUEST.QUIET[0]); S.next = Math.max(S.next, S.quiet);
      if (g && loose(g)) { back(g); const w = g.was; set(g, 'fall', t, { dir, dur: GUEST.LIE, was: w }); S.plaster[g.p] = m.day | 0; spill(S, g, t + GUEST.STILL + 0.4, 2, H); }
      else if (man && !(S.man[man] && t - S.man[man].t < GUEST.MAN + GUEST.SAFE)) S.man[man] = { t, dir }; return; }
    // --- money
    case 'pick': { if (D && m.as && find(D, m.i)) { take(D, m.i, ''); const g = G(m.as); if (g && g.n === m.n) set(g, 'glad', t); return; } const c = S.coins.find((q) => q.i === m.i); if (!c) return; S.coins = S.coins.filter((q) => q !== c); if (m.as) { const g = G(m.as); if (g && g.n === m.n) set(g, 'glad', t); } else earn(S, GUEST.COIN); return; }
    case 'clash': { const c = D && find(D, m.i); if (c) c.toss = 0; const a = G(m.a), b = G(m.b); if (!a || !b || a.n !== m.n || !loose(a) || !loose(b)) return; set(a, 'blame', t, { b: { to: b.id, t: t + 0.6, p: 0, r: 2 } }); a.hit = { t: t - GUEST.HIT, s: 1, by: b.id, l: GUEST.HIT }; set(b, 'accused', t, { by: a.id }); b.hit = { t: t - GUEST.HIT, s: -1, by: a.id, l: GUEST.HIT }; return; }
    // --- the ground shakes and the lights go (rooms/arcade/kod.js): everybody runs, `at` s from now, and nobody comes for a while
    case 'alarm': S.panic = t + 1.7; S.quiet = Math.max(S.quiet, t + 75); S.next = Math.max(S.next, S.quiet); return;
    case 'sign': S.on = S.on ? 0 : 1; if (S.on) S.next = Math.max(t + 12, S.quiet); return;
    // --- what a browser remembers of the evenings before: the best till, who still wears a plaster, tonight's till if the page was only refreshed
    case 'mine': S.best = Math.max(S.best, clamp(m.best | 0, 0, 1e6)); if (m.sum > S.sum) S.sum = clamp(m.sum | 0, 0, 1e6); for (const p in m.plaster || {}) S.plaster[p] = Math.max(S.plaster[p] || 0, m.plaster[p] | 0); return;
  }
}
// a stiff man needs his length on the floor: as near to where the shot pushes him as there is room for it
function room4(H, w, dx, dz) { if (!H || !w || !Number.isFinite(w.x)) return [r2(dx), r2(dz)]; const x = w.x ?? w[0], z = w.z ?? w[1], p = { x: 0, z: 0 }; let b = [dx, dz], bs = -1; for (const a of [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.5, -1.5, 2, -2, 2.6, -2.6, PI]) { const c = Math.cos(a), s = Math.sin(a), ex = dx * c + dz * s, ez = -dx * s + dz * c; let k = 0; for (const d of [0.4, 0.75, 1.1, 1.45, 1.75]) { p.x = x + ex * d; p.z = z + ez * d; const X = p.x, Z = p.z; if (!roomAt(H, X, Z)) break; push(H, p, 0.16); if (Math.hypot(p.x - X, p.z - Z) > 0.03) break; k++; } if (k > bs) { bs = k; b = [ex, ez]; } if (k === 5) break; } return [r2(b[0]), r2(b[1])]; }
const earn = (S, v) => { S.sum += v; if (S.sum > S.best) S.best = S.sum; };
// the pistol of `id` is down: whoever had his hands up for it
export const calm = (S, t, id) => { for (const g of S.G) if (g.k === 'up' && g.aim === id) set(g, 'relax', t, { was: g.was }); };
const told = (S, g, to, t, off, late = 0.8) => { const h = guestOf(S, to); if (h && loose(h) && h.k !== 'blame' && h.k !== 'charge' && h.k !== 'up') { back(h); const w = h.was; set(h, 'accused', t, { by: g.id, was: w }); step(h, off, late, 1.9); } };
// coins out of his pockets: where each one ends (they roll; never into a wall)
function spill(S, g, t, n, H) { const p = { x: g.x, z: g.z }; for (let i = 0; i < n; i++) { const a = hash(t, i) * 6.28, d = 0.45 + hash(t, i + 9) * 0.8, q = { x: p.x + Math.sin(a) * d, z: p.z + Math.cos(a) * d }; if (H) { push(H, q, 0.07); if (!roomAt(H, q.x, q.z)) { q.x = p.x; q.z = p.z; } } S.coins.push({ i: ++S.cn, a: [p.x, p.z], b: [r2(q.x), r2(q.z)], h: 0.75, t: Math.round((t + i * 0.09) * 100) / 100 }); } S.coins = S.coins.slice(-24); }
export function gone(S, id, t) { calm(S, t, id); if (S.shots) delete S.shots[id]; delete S.hits[id]; delete S.man[id]; }
// on the floor or not yet up from it
export const floored = (S, id, t) => { const q = S.man[id]; return q && t - q.t < GUEST.MAN ? q : null; };
export const plastered = (S, p, day) => S.plaster[p] != null && day - S.plaster[p] < GUEST.DAYS;

// who stands before somebody: nearest to straight ahead of his eyes. L: [{ id, x, z, ok }]; who hit him counts only if he could see him
export function before(H, v, L, hitter) { let b = null, bs = 1e9; for (const q of L) { if (!q.ok || q.id === v.id) continue; const dx = q.x - v.x, dz = q.z - v.z, d = Math.hypot(dx, dz); if (d > 4.5 || d < 0.05) continue; const a = Math.abs(wrap(Math.atan2(dx, dz) - v.yaw)); if (a > (q.id === hitter ? 1.0 : 1.75)) continue; const s = a + d * 0.12; if (s < bs && sees(H, v.x, v.z, q.x, q.z)) { bs = s; b = q.id; } } return b; }

// so that whoever hit him sees who is blamed (he stands behind him: his back would hide them): the one who was hit steps off the line between them to one side, the blamed
// guest starts back and to the other. -> { off, off2 }: where to, or nothing where there is no room
export function apart(H, v, from, to, side = 1) {
  const o = {}, a = to || v, L = Math.hypot(a.x - from.x, a.z - from.z) || 1, ux = (a.x - from.x) / L, uz = (a.z - from.z) / L, px = uz, pz = -ux, now = (v.x - from.x) * px + (v.z - from.z) * pz;   // (p: across that line)
  let sd = Math.abs(now) > 0.25 ? Math.sign(now) : side; const go = (b, d, k = 0) => { const x = b.x + px * d + ux * k, z = b.z + pz * d + uz * k; return Math.abs(d) + Math.abs(k) > 0.08 && fits(H, b.x, b.z, x, z, 0.2) ? [r2(x), r2(z)] : null; };
  const want = (q) => q * 0.72 - now; o.off = go(v, want(sd)); if (!o.off) { const p = go(v, want(-sd)); if (p) { o.off = p; sd = -sd; } else o.off = go(v, sd * 0.4) || go(v, -sd * 0.4); } if (to && to.guest) o.off2 = go(to, -sd * 0.3, 0.22) || go(to, -sd * 0.3) || go(to, 0, 0.2); return o;
}
// ---- thinking for them. E: { H, down: a machine that isn't there now, ps: [{ id, x, z, use, ok (a hand may reach him), person }], people (players and the card table's bots), cast: [ids], rnd, held (as in `rule`), thrown: what players threw to the floor [{ i, b: [x, z], t }] }. Returns messages for `rule`
export function decide(S, t, E) {
  const R = E.rnd, H = E.H, M = [], thrown = E.thrown || [], rn = (a) => a[0] + R() * (a[1] - a[0]), P = S.G.map((g) => ({ g, ...poseOf(g, t) })), all = [...E.ps, ...P.map((p) => ({ id: p.g.id, x: p.x, z: p.z, ok: loose(p.g), guest: 1 }))], of = (id) => all.find((q) => q.id === id);
  const S0 = H.rooms.get('stairs'), A0 = H.rooms.get('arcade'); if (!S0 || !A0) return M; const top = out(S0, 0, -3.45);
  const freeUse = (u, me) => u.id !== E.down && !E.ps.some((p) => p.use === u.id || (!p.use && Math.hypot(p.x - u.x, p.z - u.z) < 0.75)) && !S.G.some((g) => g !== me && (g.u === u.id || (g.was && g.was.u === u.id)));
  const machines = H.uses.filter((u) => u.kind === 'machine' && u.room === 'arcade'), useOf = (id) => H.uses.find((u) => u.id === id);
  // somebody comes
  if (!S.next) M.push({ k: 'set', n: S.n, next: t + rn(GUEST.FIRST) });
  else if (S.on && t > S.next && t > S.quiet && S.G.length < GUEST.MAX && E.people + S.G.length < GUEST.ROOM && !all.some((q) => Math.hypot(q.x - top[0], q.z - top[1]) < 2.2)) { const used = new Set([...E.cast, ...S.G.map((g) => g.p)]), L = E.all.filter((p) => !used.has(p)); if (L.length) M.push({ k: 'come', n: S.n, p: L[(R() * L.length) | 0], x: top[0], z: top[1], yaw: S0.yaw, gap: rn(GUEST.GAP), todo: 1 + ((R() * 3) | 0) }); }
  const over = E.people + S.G.length > GUEST.ROOM;
  for (const p of P) {
    const g = p.g, el = t - g.t, avoid = all.filter((q) => q.id !== g.id), go = (to) => M.push({ k: 'do', g: g.id, n: g.n, to });
    const walk = (x, z, o) => { const pts = way(H, p.x, p.z, x, z, avoid); if (!pts || pts.length < 2) return false; go({ k: 'walk', pts, v: GUEST.WALK, ...o }); return true; };
    const home = (o = {}) => { if (Math.hypot(p.x - top[0], p.z - top[1]) < 0.35) M.push({ k: 'out', g: g.id, n: g.n, gap: rn(GUEST.AFTER) }); else if (!walk(top[0], top[1], { then: 'out', left: 1, ...o })) go({ k: 'look', dur: 1.5 }); };
    const leave = !S.on || g.left || over && S.G[S.G.length - 1] === g || E.cast.includes(g.p) || t - g.at > GUEST.LIFE;
    // to a thing of the house, or not
    const toUse = (u, then) => u && freeUse(u, g) && walk(u.x, u.z, { then, u: u.id, yaw1: u.yaw });
    const next = () => {
      if (leave) { home(); return; }
      if (g.was && g.was.u && toUse(useOf(g.was.u), g.was.k)) return;
      if (g.todo <= 0) { home(); return; } const c = R();
      if (c < 0.22 && g.seen) { const b = H.uses.filter((u) => u.bowl != null && freeUse(u, g)); if (b.length && toUse(b[(R() * b.length) | 0], 'wee')) return; }
      if (c > 0.9 && toUse(useOf('ulaz/bell'), 'ring')) return;
      const L = machines.filter((u) => freeUse(u, g)); if (L.length && toUse(L[(R() * L.length) | 0], 'play')) return;
      stroll(); };
    const stroll = () => { const q = SPOTS.map((s) => out(A0, s[0], s[1])).filter((s) => avoid.every((o) => Math.hypot(o.x - s[0], o.z - s[1]) > 1)); if (q.length) { const s = q[(R() * q.length) | 0]; if (walk(s[0], s[1], { then: 'look' })) return; } go({ k: 'look', dur: 2 + R() * 2 }); };
    // a shot: everybody who hears it runs, but the one it hit
    if (S.panic && t - S.panic < 4 && g.at < S.panic && loose(g) && !g.fast && t - S.panic > 0.25 && !(g.k === 'stuck')) { home({ v: GUEST.RUN, fast: 1 }); continue; }
    // a coin somebody threw: whoever sees it runs for it, two of them run into each other
    if (!g.fast && ['walk', 'look', 'play', 'coin', 'end', 'puzzle', 'wait', 'huff', 'glad'].includes(g.k)) {
      const mine = g.k === 'walk' && g.coin ? thrown.find((c) => c.i === g.coin) : null;
      if (mine) { const d = Math.hypot(mine.b[0] - p.x, mine.b[1] - p.z), h = P.find((q) => q.g !== g && q.g.coin === g.coin && q.g.k === 'walk'); if (h && Math.hypot(h.x - p.x, h.z - p.z) < 0.62 && d < 1.1) { M.push({ k: 'clash', a: g.id, b: h.g.id, i: mine.i, n: g.n }); break; } if (d < 0.3 || p.left < 0.05) { M.push({ k: 'pick', i: mine.i, as: g.id, n: g.n }); continue; } }
      else if (g.k === 'walk' && g.coin) { next(); continue; }
      else { const c = thrown.find((q) => t - q.t > 0.55 && t - q.t < 25 && Math.hypot(q.b[0] - p.x, q.b[1] - p.z) < 6.5 && sees(H, p.x, p.z, q.b[0], q.b[1], 1.5)); if (c && walk(c.b[0], c.b[1], { v: GUEST.CROSS, then: 'look', coin: c.i })) continue; }
    }
    if (g.k === 'walk') {
      // two at once in the doorway: neither gets through, then both
      if (g.fast && !g.jam) { const d = A0.doors.in, h = P.find((q) => q.g !== g && q.g.fast && !q.g.jam && q.g.k === 'walk'); if (d && h && Math.hypot(p.x - d.x, p.z - d.z) < 0.75 && Math.hypot(h.x - d.x, h.z - d.z) < 1.15) { const c = Math.cos(d.yaw), s = Math.sin(d.yaw); for (const [q, sd] of [[p, 1], [h, -1]]) M.push({ k: 'do', g: q.g.id, n: q.g.n, to: { k: 'stuck', yaw: d.yaw, jam: sd, fast: 1, left: 1, then: 'out', pts: [[r2(q.x), r2(q.z)], [r2(d.x + c * 0.2 * sd - s * 0.05), r2(d.z - s * 0.2 * sd - c * 0.05)]], v: 3, yaw1: d.yaw } }); break; } }
      if (p.left < 0.05) {
        const u = g.u && useOf(g.u);
        if (g.then === 'out') { M.push({ k: 'out', g: g.id, n: g.n, gap: rn(GUEST.AFTER) }); continue; }
        if (g.then === 'look') { go({ k: 'look', dur: 2 + R() * 2.5 }); continue; }
        if (u && !E.ps.some((q) => q.use === u.id)) { go(g.then === 'play' ? { k: 'coin', u: u.id, yaw: u.yaw } : { k: g.then, u: u.id, yaw: u.yaw, dur: g.then === 'wee' ? 6 + R() * 4 : 0 }); continue; } next(); continue;
      }
      if (g.u && E.ps.some((q) => q.use === g.u)) { next(); continue; }                      // (somebody wants the thing he was going to)
      // somebody in his way: round him; if there is no way round he waits a moment, and then goes on (people squeeze past each other)
      if (el > 0.4 && !g.fast) { const a = poseOf(g, t + 0.42 / g.v), o = avoid.find((q) => Math.hypot(q.x - a.x, q.z - a.z) < 0.44 && Math.hypot(q.x - p.x, q.z - p.z) > 0.1); if (o) { const e = g.pts[g.pts.length - 1], pts = way(H, p.x, p.z, e[0], e[1], avoid); go(pts && lengthOf(pts) < p.left + 3 && R() < 0.7 ? { k: 'walk', pts, v: g.v, then: g.then, u: g.u, yaw1: g.yaw1, left: g.left } : { k: 'wait', dur: 0.6 + R() * 0.8, u: g.u, then: g.then, left: g.left, yaw: p.yaw }); } }
      continue;
    }
    if (g.k === 'wait') { if (el > g.dur) { const u = g.u && useOf(g.u); if (g.then === 'out') home(); else if (u) { if (!toUse(u, g.then)) next(); } else stroll(); } continue; }
    if (g.k === 'coin' || g.k === 'play') {
      if (E.ps.some((q) => q.use === g.u)) { const u = useOf(g.u), s = R() < 0.5 ? -1 : 1, c = Math.cos(u.yaw), n = Math.sin(u.yaw); let ok = false; for (const k of [s, -s, 0]) { const x = u.x + c * 0.75 * k + n * -0.7, z = u.z - n * 0.75 * k - c * 0.7; if (walk(x, z, { then: 'look', v: 1.5 })) { ok = true; break; } } if (!ok) next(); continue; }   // (a player wants it: he is out of the way at once)
      if (leave && g.k === 'play') { next(); continue; } if (el > g.dur) go(g.k === 'coin' ? { k: 'play', u: g.u, yaw: g.yaw, dur: 13 + R() * 17 } : { k: 'end', u: g.u, yaw: g.yaw, win: R() < 0.28, used: 1 }); continue;
    }
    if (g.k === 'blame') { if (t > g.b.t + GUEST.WAIT) { const T = of(g.b.to); if (!T || !T.ok) go({ k: 'huff', keep: 1 }); else go({ k: 'charge', pts: chase(p, T), v: GUEST.CROSS, keep: 1 }); } continue; }
    if (g.k === 'charge') {
      const T = of(g.b.to), since = t - (g.b.t + GUEST.WAIT); if (!T || !T.ok || since > GUEST.CHASE) { go({ k: 'huff', keep: 1 }); continue; } const d = Math.hypot(T.x - p.x, T.z - p.z);
      if (d < GUEST.HIS && sees(H, p.x, p.z, T.x, T.z)) { const v = { id: T.id, x: T.x, z: T.z, yaw: T.guest ? P.find((q) => q.g.id === T.id).yaw : 0 }; const f = T.guest ? before(H, v, all.filter((q) => q.id !== g.id), null) || g.id : null; M.push({ k: 'slap', as: g.id, n: g.n, to: T.id, side: -1, front: f, ...(T.guest ? apart(H, T, p, f && f !== g.id ? of(f) : null, -1) : {}) }); }
      else if (p.left < 0.1 || (el > 0.35 && Math.hypot(T.x - g.pts[g.pts.length - 1][0], T.z - g.pts[g.pts.length - 1][1]) > 1.0)) go({ k: 'charge', pts: chase(p, T), v: GUEST.CROSS, keep: 1 }); continue;
    }
    if (g.k === 'accused') { const v = guestOf(S, g.by); if (!v || v.k !== 'blame' && v.k !== 'charge' || v.b.to !== g.id) { next(); continue; } if (v.k === 'blame' && t > v.b.t + 0.95 && v.b.p < GUEST.AWAY && !g.dumb) { const T = before(H, p, all.filter((q) => q.id !== v.id), null); if (T && hash(v.b.t, g.n) < 0.75) { const q = P.find((c) => c.g === v), h = v.hit && of(v.hit.by); M.push({ k: 'point', as: g.id, to: T, n: g.n, ...(h && q && h.id !== T ? apart(H, q, h, of(T)) : {}) }); } } continue; }
    if (g.k === 'up') { if (!armed(E.held, g.aim) || el > 25) go({ k: 'relax', keep: 1 }); continue; }
    if (g.k === 'huff' && g.tell && el < 6 && t - g.tell.t < 7 && S.G.some((q) => q !== g && (q.k === 'blame' || q.k === 'charge') && q.b.to === g.tell.to)) continue;   // (he passed it on: he stays to see who gets it)
    if (el > g.dur) { if (g.k === 'stuck') home({ v: GUEST.RUN, fast: 1, jam: 2 }); else if (g.k === 'fall') go({ k: 'rise', keep: 1, left: R() < 0.5 ? 1 : 0 }); else if (g.k === 'look' && !g.once && g.at === g.t) stroll(); else if (g.k === 'wee' || g.k === 'end' || g.k === 'ring') { if (R() < 0.35) stroll(); else next(); } else next(); }
  }
  return M;
  function chase(p, T) { const d = Math.hypot(T.x - p.x, T.z - p.z) || 1, k = Math.max(0, d - 0.55) / d, q = { x: p.x + (T.x - p.x) * k, z: p.z + (T.z - p.z) * k }; push(H, q, 0.25); const x = q.x, z = q.z; const w = way(H, p.x, p.z, x, z, []); return w && w.length > 1 ? w : [[r2(p.x), r2(p.z)], [r2(x), r2(z)]]; }
}
