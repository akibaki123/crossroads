// VOJVODA: THE RULES. Pure and deterministic: no picture, no page, no clock of its own (every call says what time it is, in seconds), the dice come out of the seed in the state. The state `g` is plain JSON.
//   createGame({ map, seats: [{ name, human, level }], seed, rules })   act(g, seat, intent, now) -> { ok, why, events }   step(g, now) -> events (the clock)   snapshotFor(g, seat): what that seat may see
// INTENTS, only from whoever is on turn:
//   put { land, n }          n of this turn's new troops stand on that land (so a smaller n takes some back); until the first fight
//   trade { cards: [3] }     three alike or three different cards into troops
//   attack { from, to, send }  send: 'all' (to the end, everybody but one) | 'half' | 'one' (one throw)
//   shift { n }              right after a land fell: n of the troops of both lands stand on the new one
//   next                     placing/attacking -> moving -> the next player
//   move { from, to, n }     once, between two of your own lands that hang together; ends the turn
// A map is data (maps/): lands, links, regions. What touches what is asked of the STATE (`near`): g.roads = { add: [[a, b]...], cut: [[a, b]...] } on top of the map's own links, so a map whose roads change during a game only
// has to write there (and say so with an event). g.rules.fog and g.rules.capitals are places kept for later: fog belongs in snapshotFor and seesLand, capitals in dealt() and winner().
import { FEEL } from './feel.js';
import { MAPS } from './maps/index.js';

export const KINDS = 3, HAND = 5, SAME = 6, MIXED = 8, LEAST = 3;             // the three kinds of card; so many at the start of a turn and a set goes by itself; troops for three alike, for three different; the least troops a turn
export const START = { 2: 36, 3: 32, 4: 27, 5: 23, 6: 20 }, LATER = { 2: 3, 3: 2, 4: 2, 5: 2, 6: 2 }, NOBODY = 2;   // troops each begins with; that many more for each place later in the order; what stands on no man's land (two players only)
export const REBEL = (round) => 5 + (round >> 1);                             // how many rise when somebody comes back

// ---- the map as numbers
const TOPO = new Map();
export function topo(id) {
  let t = TOPO.get(id); if (t) return t; const m = MAPS[id], ix = new Map(m.lands.map((l, i) => [l.id, i])), regs = m.regions.map((r) => ({ ...r, lands: [] })), reg = m.lands.map((l) => m.regions.findIndex((r) => r.id === l.reg));
  reg.forEach((r, i) => regs[r].lands.push(i)); const base = m.lands.map(() => new Set()); for (const [a, b] of [...m.links, ...m.sea]) { base[ix.get(a)].add(ix.get(b)); base[ix.get(b)].add(ix.get(a)); }
  t = { m, n: m.lands.length, ix, regs, reg, base: base.map((s) => [...s].sort((a, b) => a - b)) }; TOPO.set(id, t); return t;
}
const ROADS = new WeakMap();
export function near(g, i) { // the lands that touch land i now
  const R = g.roads; if (!R || (!R.add.length && !R.cut.length)) return topo(g.map).base[i];
  const key = JSON.stringify(R); let c = ROADS.get(R); if (!c || c.key !== key) { const L = topo(g.map).base.map((l) => new Set(l)); for (const [a, b] of R.cut) { L[a].delete(b); L[b].delete(a); } for (const [a, b] of R.add) { L[a].add(b); L[b].add(a); } c = { key, L: L.map((s) => [...s]) }; ROADS.set(R, c); } return c.L[i];
}
export const landsOf = (g, s) => { const L = []; for (let i = 0; i < g.owner.length; i++) if (g.owner[i] === s) L.push(i); return L; };
export const regionOf = (g, r) => { const L = topo(g.map).regs[r].lands, o = g.owner[L[0]]; return o >= 0 && L.every((i) => g.owner[i] === o) ? o : -1; };   // whose the whole region is, or -1
export const income = (g, s) => { const T = topo(g.map); let n = Math.max(LEAST, Math.floor(landsOf(g, s).length / 3)); T.regs.forEach((r, k) => { if (regionOf(g, k) === s) n += r.bonus; }); return n; };
export const toWin = (g) => Math.ceil(topo(g.map).n * g.rules.share - 1e-9);
export function reach(g, from) { // every land one can move to from here
  const s = g.owner[from], seen = new Set([from]), q = [from]; while (q.length) for (const j of near(g, q.pop())) if (g.owner[j] === s && !seen.has(j)) { seen.add(j); q.push(j); } seen.delete(from); return seen;
}
export const RISE = (round) => round >> 1;                                     // a set is worth that much more as the war goes on
export const setWorth = (c, round = 0) => (c.length !== 3 ? 0 : c[0] === c[1] && c[1] === c[2] ? SAME + RISE(round) : new Set(c).size === 3 ? MIXED + RISE(round) : 0);
export function bestSet(cards) { let best = null, w = 0; for (let a = 0; a < cards.length; a++) for (let b = a + 1; b < cards.length; b++) for (let c = b + 1; c < cards.length; c++) { const v = setWorth([cards[a], cards[b], cards[c]]); if (v > w) { w = v; best = [a, b, c]; } } return best; }

// ---- the dice: mulberry32, its state in g.rng (never sent to anybody)
function rnd(g) { g.rng = (g.rng + 0x6d2b79f5) | 0; let t = Math.imul(g.rng ^ (g.rng >>> 15), 1 | g.rng); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const int = (g, n) => Math.floor(rnd(g) * n), dice = (g, n) => Array.from({ length: n }, () => 1 + int(g, 6)).sort((a, b) => b - a);
const mix = (g, L) => { for (let i = L.length - 1; i > 0; i--) { const j = int(g, i + 1); [L[i], L[j]] = [L[j], L[i]]; } return L; };

export function createGame({ map = 'world', seats, seed = 1, rules = {}, now = 0 }) {
  const T = topo(map), n = seats.length;
  const g = { map, rules: { turn: FEEL.TURN, rounds: FEEL.ROUNDS, share: FEEL.SHARE, idle: FEEL.IDLE, fog: false, capitals: false, ...rules }, rng: seed | 0, now, n: 0, extra: 0, phase: 'place', round: 1, turn: 0, first: 0, pool: 0, put: {}, fresh: null, took: 0, endAt: 0, acted: false,
    seats: seats.map((s, i) => ({ seat: i, name: s.name, human: !!s.human, level: s.level ?? 1, cards: [], state: 'in', risen: 0, idle: 0, hits: 0, stat: { took: 0, lost: 0, beat: 0, fell: 0, luck: 0 } })),   // state: in | down (comes back as rebels on his turn) | out
    owner: Array(T.n).fill(-1), troops: Array(T.n).fill(0), roads: { add: [], cut: [] }, film: [], win: null };
  g.first = int(g, n); dealt(g, T, n); g.turn = g.first; film(g); begin(g, now, []); return g;
}
function dealt(g, T, n) { // every land to somebody, in turn, from a shuffled map; whoever goes later has a land or a few troops more
  const L = mix(g, [...Array(T.n).keys()]), order = Array.from({ length: n }, (_, k) => (g.first + k) % n), each = n === 2 ? Math.floor(T.n / 3) : 0; let k = 0;
  if (each) { for (const i of L.slice(each * 2)) g.troops[i] = NOBODY; L.length = each * 2; } while (L.length) { const i = L.pop(); g.owner[i] = order[n - 1 - (k++ % n)]; g.troops[i] = 1; }
  order.forEach((s, p) => { const own = landsOf(g, s); let left = START[n] + LATER[n] * p - own.length; while (left-- > 0) { const i = own[int(g, own.length)]; if (g.troops[i] < 5 || own.every((j) => g.troops[j] >= 5)) g.troops[i]++; else left++; } });
}
const film = (g) => g.film.push(g.owner.map((o) => (o < 0 ? '.' : o)).join(''));

// ---- a turn begins and ends
function begin(g, now, ev) {
  const S = g.seats[g.turn]; g.phase = 'place'; g.put = {}; g.fresh = null; g.took = 0; g.acted = false; S.hits = 0;
  if (S.state === 'down') rise(g, S, ev); if (g.phase === 'over') return;
  g.pool = income(g, g.turn); g.endAt = now + (S.human && S.idle ? g.rules.idle : g.rules.turn); ev.push({ e: 'turn', seat: g.turn, round: g.round, n: g.pool });
  while (S.cards.length >= HAND) { const b = bestSet(S.cards); if (!b) break; trade(g, S, b, ev, true); }
}
function trade(g, S, at, ev, self = false) { const k = at.map((i) => S.cards[i]), w = setWorth(k, g.round); S.cards = S.cards.filter((_, i) => !at.includes(i)); g.pool += w; ev.push({ e: 'trade', seat: S.seat, cards: k, n: w, ...(self ? { self: 1 } : {}) }); }
// HE COMES BACK, ONCE: on his own turn, on a random land of whoever holds the most (so the way back hurts the leader and nobody small). What stood there goes to the owner's next land, not one man is lost
function rise(g, S, ev) {
  const count = g.seats.map((s) => landsOf(g, s.seat).length), top = Math.max(...count), who = mix(g, g.seats.filter((s) => count[s.seat] === top).map((s) => s.seat))[0], L = landsOf(g, who); if (L.length < 2) { S.state = 'out'; ev.push({ e: 'out', seat: S.seat }); return; }
  const i = L[int(g, L.length)], by = near(g, i).filter((j) => g.owner[j] === who), to = (by.length ? by : L.filter((j) => j !== i)).sort((a, b) => g.troops[b] - g.troops[a])[0], n = REBEL(g.round); g.troops[to] += g.troops[i]; g.owner[i] = S.seat; g.troops[i] = n; S.state = 'in'; S.risen = 1; ev.push({ e: 'rise', seat: S.seat, land: i, from: who, to, n });
}
function pass(g, now, ev) {
  const S = g.seats[g.turn]; if (g.took && S.state === 'in') { S.cards.push(int(g, KINDS)); ev.push({ e: 'card', seat: g.turn, kind: S.cards[S.cards.length - 1] }); }
  S.idle = S.human && !g.acted ? S.idle + 1 : 0; film(g);
  for (let k = 0; k < g.seats.length; k++) { g.turn = (g.turn + 1) % g.seats.length; if (g.turn === g.first) g.round++; if (g.seats[g.turn].state !== 'out') break; }
  // THE PEACE: everybody has his fifteen turns; then it may come after anybody's turn, each as likely to be the last (else whoever plays last always takes the war: half of all games, test/sim.mjs)
  if (g.round > g.rules.rounds) { const left = g.seats.filter((s) => s.state !== 'out').length; if (!g.extra) ev.push({ e: 'extra' }); if (int(g, Math.max(1, left - g.extra)) === 0) { over(g, mostLand(g), 'rounds', ev); return; } g.extra++; }
  begin(g, now, ev);
}
export function mostLand(g) { const key = (s) => { const L = landsOf(g, s.seat); return L.length * 1e6 + L.reduce((a, i) => a + g.troops[i], 0) + ((s.seat - g.first + g.seats.length) % g.seats.length) / 10; }; return [...g.seats].sort((a, b) => key(b) - key(a))[0].seat; }   // (as many lands: more troops; as many troops too: whoever went later)
function over(g, seat, why, ev) { g.phase = 'over'; g.win = { seat, why, lands: landsOf(g, seat).length }; g.endAt = 0; g.fresh = null; g.pool = 0; film(g); ev.push({ e: 'win', ...g.win }); }
function winner(g, ev) { const s = g.turn; if (landsOf(g, s).length >= toWin(g)) over(g, s, 'share', ev); }

// ---- a fight: classic. Up to three dice against up to two, highest against highest, a tie is the defender's
export const pairOff = (A, D) => { let a = 0, d = 0; for (let i = 0; i < Math.min(A.length, D.length); i++) if (A[i] > D[i]) d++; else a++; return [a, d]; };
function attack(g, from, to, send, now, ev) {
  const seat = g.turn, def = g.owner[to], S = g.seats[seat], all = g.troops[from] - 1, force = send === 'half' ? Math.ceil(all / 2) : all; let a = force, d = g.troops[to]; const a0 = g.troops[from], d0 = d, rolls = [];
  do { const A = dice(g, Math.min(3, a)), D = dice(g, Math.min(2, d)), [x, y] = pairOff(A, D), E = expected(A.length, D.length); a -= x; d -= y; rolls.push([A, D]); S.stat.luck += y - E[1]; if (def >= 0) g.seats[def].stat.luck += x - E[0]; } while (a > 0 && d > 0 && send !== 'one');
  const la = force - a, ld = d0 - d, won = d === 0; g.troops[from] -= la; g.troops[to] = d; S.stat.fell += la; S.stat.beat += ld; if (def >= 0) { g.seats[def].stat.fell += ld; g.seats[def].stat.beat += la; }
  g.put = {}; g.fresh = null; ev.push({ e: 'fight', seat, def, from, to, a0, d0, send, rolls, la, ld, won, moved: won ? a : 0 }); if (!won) return;
  g.owner[to] = seat; g.troops[to] = a; g.troops[from] -= a; g.took++; S.stat.took++; if (def >= 0) { g.seats[def].stat.lost++; g.seats[def].hits++; } g.fresh = { from, to }; topo(g.map).regs.forEach((r, k) => { if (r.lands.includes(to) && regionOf(g, k) === seat) ev.push({ e: 'region', seat, region: k, n: r.bonus }); });
  if (def >= 0 && !landsOf(g, def).length) { const D = g.seats[def], n = D.cards.length; S.cards.push(...D.cards); D.cards = []; D.state = D.risen ? 'out' : 'down'; ev.push({ e: 'down', seat: def, by: seat, cards: n, out: D.risen ? 1 : 0 }); }
  winner(g, ev);
}
const EXP = {}; function expected(na, nd) { const k = na + '-' + nd; if (EXP[k]) return EXP[k]; let x = 0, y = 0, n = 0; const go = (i, L) => { if (i === na + nd) { const [p, q] = pairOff(L.slice(0, na).sort((a, b) => b - a), L.slice(na).sort((a, b) => b - a)); x += p; y += q; n++; return; } for (let v = 1; v <= 6; v++) go(i + 1, [...L, v]); }; go(0, []); return (EXP[k] = [x / n, y / n]); }

// ---- what somebody wants to do
export function act(g, seat, m, now) {
  const ev = step(g, now), bad = (why) => ({ ok: false, why, events: ev }); if (!m || typeof m !== 'object') return bad('what'); if (g.phase === 'over') return bad('over'); if (seat !== g.turn) return bad('turn');
  const S = g.seats[seat], N = g.owner.length, land = (i) => Number.isInteger(i) && i >= 0 && i < N, mine = (i) => land(i) && g.owner[i] === seat, fine = () => { g.n++; if (!g.acted) { g.acted = true; if (S.idle) { S.idle = 0; g.endAt += g.rules.turn - g.rules.idle; } } return { ok: true, events: ev }; };
  if (m.type === 'put') { if (g.phase !== 'place' || !mine(m.land)) return bad('land'); const was = g.put[m.land] || 0, n = Math.max(0, Math.min(was + g.pool, m.n | 0)); if (n === was) return bad('none'); g.fresh = null; g.pool -= n - was; g.troops[m.land] += n - was; if (n) g.put[m.land] = n; else delete g.put[m.land]; ev.push({ e: 'put', seat, land: m.land, n: n - was }); return fine(); }
  if (m.type === 'trade') { if (g.phase !== 'place' || !Array.isArray(m.cards) || m.cards.length !== 3 || new Set(m.cards).size !== 3 || m.cards.some((i) => !Number.isInteger(i) || i < 0 || i >= S.cards.length) || !setWorth(m.cards.map((i) => S.cards[i]))) return bad('cards'); trade(g, S, m.cards, ev); return fine(); }
  if (m.type === 'attack') { if (g.phase !== 'place') return bad('phase'); if (g.pool > 0) return bad('pool'); if (!mine(m.from) || !land(m.to) || g.owner[m.to] === seat || !near(g, m.from).includes(m.to)) return bad('land'); if (g.troops[m.from] < 2) return bad('few'); attack(g, m.from, m.to, ['half', 'one'].includes(m.send) ? m.send : 'all', now, ev); return fine(); }
  if (m.type === 'shift') { const F = g.fresh; if (!F || g.phase !== 'place') return bad('late'); const all = g.troops[F.from] + g.troops[F.to], n = Math.max(1, Math.min(all - 1, m.n | 0)), was = g.troops[F.to]; if (n === was) return bad('none'); g.troops[F.to] = n; g.troops[F.from] = all - n; ev.push({ e: 'shift', seat, from: F.from, to: F.to, n: n - was }); return fine(); }
  if (m.type === 'next') { if (g.phase === 'place') { if (g.pool > 0) return bad('pool'); g.phase = 'move'; g.fresh = null; g.put = {}; ev.push({ e: 'moving', seat }); return fine(); } fine(); pass(g, now, ev); return { ok: true, events: ev }; }
  if (m.type === 'move') { if (g.phase !== 'move') return bad('phase'); if (!mine(m.from) || !mine(m.to) || m.from === m.to || !reach(g, m.from).has(m.to)) return bad('land'); const n = Math.max(1, Math.min(g.troops[m.from] - 1, m.n | 0)); if (g.troops[m.from] < 2) return bad('few'); g.troops[m.from] -= n; g.troops[m.to] += n; ev.push({ e: 'move', seat, from: m.from, to: m.to, n }); fine(); pass(g, now, ev); return { ok: true, events: ev }; }
  return bad('what');
}
// the clock: a turn whose time is up passes; troops nobody placed stand where the most enemies look at them
export function step(g, now) {
  const ev = []; g.now = Math.max(g.now, now); if (g.phase === 'over' || now < g.endAt) return ev;
  if (g.pool > 0) { const L = landsOf(g, g.turn).map((i) => [near(g, i).reduce((a, j) => a + (g.owner[j] !== g.turn ? g.troops[j] : 0), 0) - g.troops[i] * 0.5, i]).sort((a, b) => b[0] - a[0]); g.troops[L[0][1]] += g.pool; ev.push({ e: 'put', seat: g.turn, land: L[0][1], n: g.pool, self: 1 }); g.pool = 0; }
  ev.push({ e: 'late', seat: g.turn }); g.n++; pass(g, now, ev); return ev;
}
// a seat changes hands (a friend sits down, a bot takes over)
export function setSeat(g, seat, { name, human, level }) { const S = g.seats[seat]; if (name != null) S.name = name; if (human != null) { S.human = !!human; S.idle = 0; } if (level != null) S.level = level; g.n++; if (seat === g.turn && human && g.phase !== 'over') g.endAt = Math.max(g.endAt, g.now + 30); }

// ---- WHAT A SEAT MAY SEE: everything on the map; of the others' cards only how many. The dice's state goes to nobody. (Fog, later: owner and troops of the lands he doesn't see become null here, and the events in eventsFor)
export function snapshotFor(g, seat) {
  const { rng, film: F, seats, ...o } = g; void rng; const all = g.phase === 'over';
  return { ...o, left: Math.max(0, g.endAt - g.now), seats: seats.map((S) => ({ ...S, cards: S.seat === seat ? S.cards.slice() : null, hand: S.cards.length })), owner: g.owner.slice(), troops: g.troops.slice(), put: { ...g.put }, fresh: g.fresh && { ...g.fresh }, roads: { add: g.roads.add.slice(), cut: g.roads.cut.slice() }, film: all ? F.slice() : [], you: seat };
}
export const eventsFor = (ev, seat) => ev.map((e) => (e.e === 'card' && e.seat !== seat ? { ...e, kind: null } : e));
