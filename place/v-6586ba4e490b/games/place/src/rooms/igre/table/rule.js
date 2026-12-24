// THE TABLE'S RULE, the same for every board: any hand may take anything, any time, and put it anywhere; nothing stops it and nothing is said. The state knows how it SHOULD
// stand (`bad`), nobody else does. Pure: every page runs it on the same acts in the same order. What a throw allows is the board's (boards/<name>/index.js).
//   S.at[i] the spot a pawn stands at · die: { v, x, z, by } · held[s] what seat s has in its fingers (-1; the die is number G.pawns) · seat[s] { id, name } or null (a bot has it)
//   turn, ph 't' to throw | 'm' to move | 'o' over, v the throw as it really was, tn counts turns, t since when
//   bad[i] = { s who, from where it belongs, ok where the throw really took it (-1), w what else hangs on it } ; bad.d the die: { s, v what it showed }
//   due: { s, c }: s may carry one of c's pawns home · miss[s] throws he misses · palm: the last slam · log: what nobody caught · over: { s }
export const LAW = { PALM: 1.6, DUE: 25, SLOW: 25, HOLD: 30, LOG: 8, EMPTY: 90 };   // s: a second palm right after the first counts for nothing; how long a pawn may be carried home; after this long the next one may throw; how long somebody may sit on a thing; how long a game waits for people to come back
const int = (v, a, b) => (Number.isInteger(v) && v >= a && v <= b ? v : null), num = (v, m) => (Number.isFinite(v) ? Math.round(Math.max(-m, Math.min(m, v)) * 1e3) / 1e3 : 0), clean = (n) => String(n ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 14);
const roll = (n, t) => { let h = (Math.round((t || 0) * 1000) ^ Math.imul(n + 1, 0x9e3779b1)) | 0; h = Math.imul(h ^ (h >>> 15), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); return 1 + (((h ^ (h >>> 16)) >>> 0) % 6); };

export function tableRule(G) {
  const D = G.pawns, seats = G.seats, zero = () => Array(seats).fill(0), nobody = () => Array(seats).fill(-1);
  const start = (seat) => ({ g: G.id, n: 0, tn: 0, turn: 0, ph: G.die ? 't' : 'm', v: 0, t: 0, at: G.start(), die: { v: 6, x: 0, z: 0, by: -1 }, seat: seat || Array(seats).fill(null), held: nobody(), ht: zero(), bad: {}, due: null, miss: zero(), palm: null, log: [], over: null, alone: 0 });
  const seatOf = (S, who, m) => { const a = int(m.as, 0, seats - 1); if (a != null) return S.seat[a] ? -1 : a; return S.seat.findIndex((q) => q && q.id === who); };
  const holder = (S, i) => S.held.indexOf(i), isBad = (S, i) => !!S.bad[i];
  const next = (S, t) => { for (let k = 0; k < seats * 3; k++) { S.turn = (S.turn + 1) % seats; if (S.miss[S.turn] > 0) S.miss[S.turn]--; else break; } S.ph = G.die ? 't' : 'm'; S.v = 0; S.tn++; S.t = t; };
  const write = (S, b, p, d) => { S.log.push({ s: b.s, n: b.n, p, d }); if (S.log.length > LAW.LOG) S.log.shift(); };
  // what he did wrong and nobody saw is how it stands from now on
  const settle = (S, s, all) => {
    const B = S.bad; if (B.d && (all || B.d.s === s)) dieGone(S);
    for (const i of Object.keys(B)) { if (i === 'd' || !B[i] || !(all || B[i].s === s)) continue; const b = B[i]; if (b.w == null) write(S, b, b.k || (G.own(+i) === b.s ? 'own' : 'other'), b.k ? 0 : G.steps(+i, b.ok >= 0 ? b.ok : b.from, S.at[i])); delete B[i]; }
  };
  // the die is thrown again: what was wrong with it can't be seen on it any more, only on the pawn it moved
  const dieGone = (S) => { const B = S.bad, d = B.d; if (!d) return; let k = 0; for (const i in B) if (i !== 'd' && B[i].w === 'd') { delete B[i].w; B[i].k = d.k || 'die'; k++; } if (!k) write(S, d, d.k || 'die', 0); delete B.d; };
  const ended = (S, t) => { for (let s = 0; s < seats; s++) if (G.won(S.at, s) && !Object.keys(S.bad).some((i) => i !== 'd' && G.own(+i) === s)) { settle(S, 0, true); S.over = { s, n: S.seat[s] ? S.seat[s].name : '' }; S.ph = 'o'; S.t = t; S.due = null; return true; } return false; };
  const home = (S, i) => { S.at[i] = -1; S.at[i] = G.yardOf(S.at, G.own(i)); };
  const knock = (S, i, spot) => { if (G.many && G.many(spot)) return -1; const j = S.at.findIndex((p, k) => k !== i && p === spot); if (j < 0) return -1; const from = S.at[j]; home(S, j); return [j, from]; };

  function put(S, s, i, to, t) {
    const from = S.at[i]; if (to == null || to === from || !G.may(i, to)) return; const o = G.many && G.many(to) ? -1 : S.at.findIndex((p, k) => k !== i && p === to), B = S.bad; if (o >= 0 && (G.own(o) === G.own(i) || holder(S, o) >= 0)) return;
    if (S.due && S.due.s === s && G.own(i) === S.due.c && G.out(from) && G.waits(to, S.due.c)) { S.at[i] = to; delete B[i]; S.due = null; return; }                      // the price, by his own hand
    if (B[i] && (to === B[i].from || to === B[i].ok)) { S.at[i] = to; if (o >= 0) home(S, o); delete B[i]; ended(S, t); return; }                  // put right again
    const his = s === S.turn && S.ph === 'm' && G.own(i) === s, right = his && !B[i] ? G.to(S.at, i, S.v) : -1, name = S.seat[s] ? S.seat[s].name : '';
    if (his && to === right && !(B.d && B.d.s === s)) { knock(S, i, to); S.at[i] = to; if (!ended(S, t)) next(S, t); return; }
    const hit = knock(S, i, to), was = B[i]; S.at[i] = to; B[i] = { s, n: name, from: was ? was.from : from, ok: right, ...(his && B.d && B.d.s === s && to === right ? { w: 'd' } : {}) }; if (hit !== -1 && !B[hit[0]]) B[hit[0]] = { s, n: name, from: hit[1], ok: -1, w: i };
    if (his) next(S, t);
  }
  // back to where it belongs, with everything that hung on it
  function back(S, i) { const b = S.bad[i]; if (!b) return; delete S.bad[i]; const o = S.at.findIndex((p, k) => k !== i && p === b.from); if (o >= 0 && b.from !== S.at[i]) { if (G.own(o) === b.s || G.own(o) === G.own(i)) home(S, i); else { home(S, o); S.at[i] = b.from; } } else S.at[i] = b.from; for (const j of Object.keys(S.bad)) if (S.bad[j] && S.bad[j].w === i) back(S, +j); }
  const price = (S, s, c, t) => { if (S.at.some((p, i) => G.own(i) === c && G.out(p))) S.due = { s, c, t }; else S.miss[c] = Math.min(2, S.miss[c] + 1); };

  function slam(S, s, i, t, bot) {
    if (S.due || S.ph === 'o' || i == null || (S.palm && t - S.palm.t < LAW.PALM) || holder(S, i) >= 0) return; const die = i === D, b = die ? S.bad.d : S.bad[i];
    if (b) { if (b.s === s) return; const c = b.s;
      if (die) { delete S.bad.d; S.die.v = b.v; for (const j of Object.keys(S.bad)) if (S.bad[j] && S.bad[j].w === 'd') back(S, +j); if (b.ph && S.turn === c && S.ph === 'm') { S.ph = 't'; S.v = 0; S.t = t; } } else back(S, i);
      S.palm = { s, c, i, ok: 1, t }; price(S, s, c, t); return; }
    const c = die ? S.die.by : G.own(i); if (bot || c < 0 || c === s) return;   // (a bot whose palm came a blink too late is not made to pay)
    S.palm = { s, c, i, ok: 0, t }; price(S, c, s, t);
  }
  // nobody is left waiting for what can't be done: a throw that takes nothing anywhere any more (a palm put a pawn back), a price with nothing left to carry
  const tidy = (S, t) => { if (S.ph === 'o') return; if (S.due && S.held.every((i) => i < 0 || i === D || G.own(i) !== S.due.c) && !owed(S, S.due.s, t).length) S.due = null; if (S.ph === 'm' && !S.due && S.held[S.turn] < 0 && !Object.keys(S.bad).some((i) => i !== 'd' && G.own(+i) === S.turn) && !G.moves(S.at, S.turn, S.v).length) next(S, t); };
  function rule(S, use, m, who, t) { act(S, use, m, who, t); if (m && typeof m === 'object' && S && S.at && Number.isFinite(t)) tidy(S, t); }
  function act(S, use, m, who, t) {
    if (!m || typeof m !== 'object' || !S || !S.at) return; t = Number.isFinite(t) ? t : 0; if (S.due && t - S.due.t > LAW.DUE) S.due = null; const k = m.k;
    if (k === 'sit') { const s = int(m.s, 0, seats - 1); if (s == null || (S.seat[s] && S.seat[s].id !== who)) return; for (let q = 0; q < seats; q++) if (S.seat[q] && S.seat[q].id === who) { S.seat[q] = null; S.held[q] = -1; } S.seat[s] = { id: String(who).slice(0, 24), name: clean(m.name) }; S.held[s] = -1; if (S.seat.filter(Boolean).length === 1 && !(S.alone > 0 && t - S.alone < LAW.EMPTY)) { const n = S.n, o = start(S.seat); Object.assign(S, o); S.n = n; S.turn = s; S.t = t; } S.alone = 0; if (S.turn === s) S.t = t; S.n++; return; }   // (the first to sit down finds a new game laid out)
    if (k === 'gone') { const s = int(m.s, 0, seats - 1); if (s == null || !S.seat[s] || (S.seat[s].id !== who && S.seat[s].id !== m.id)) return; S.seat[s] = null; S.held[s] = -1; if (!S.seat.some(Boolean)) S.alone = Math.max(1e-3, t); if (S.turn === s) S.t = t; S.n++; return; }
    if (k === 'new') { if (S.ph !== 'o' || m.n !== S.n) return; const w = S.over ? S.over.s : 0, n = S.n, o = start(S.seat); Object.assign(S, o); S.n = n + 1; S.turn = (w + 1) % seats; S.t = t; return; }
    if (k === 'let') { const s = int(m.s, 0, seats - 1); if (s != null && S.held[s] >= 0 && t - S.ht[s] > LAW.HOLD) { S.held[s] = -1; S.n++; } return; }   // (somebody sits on a thing for good: it is let go where it was)
    const s = seatOf(S, who, m); if (s < 0 || S.ph === 'o') return;
    if (k === 'take') { const i = int(m.i, 0, G.die ? D : D - 1); if (i == null || holder(S, i) >= 0 || S.held[s] >= 0) return; S.held[s] = i; S.ht[s] = t; S.n++; return; }     // (the later hand closes on nothing)
    if (k === 'slam') { slam(S, s, int(m.i, 0, G.die ? D : D - 1), t, m.as != null); S.n++; return; }
    if (k !== 'put' && k !== 'throw' && k !== 'set') return; const i = S.held[s]; if (i < 0) return; if (m.tn != null && m.tn !== S.tn && k === 'throw') { S.held[s] = -1; return; }
    S.held[s] = -1; S.n++;
    if (i < D) { if (k === 'put') put(S, s, i, int(m.to, 0, G.spots.length - 1), t); return; } if (k === 'put') return;
    const was = S.die.v; S.die.x = num(m.x, 0.44); S.die.z = num(m.z, 0.44); const name = S.seat[s] ? S.seat[s].name : '';
    if (k === 'set') { const v = int(m.v, 1, 6); if (v == null || v === was) return; const own = s === S.turn && S.ph === 't'; if (own) { settle(S, s); if (ended(S, t)) return; } S.bad.d = { s, n: name, v: S.bad.d ? S.bad.d.v : was, ...(own ? { ph: 1 } : {}) }; S.die.v = v; S.die.by = s; if (own) { S.v = v; S.ph = 'm'; S.t = t; if (!G.moves(S.at, s, v).length) next(S, t); } return; }
    const v = roll(S.n, t); let own = s === S.turn && S.ph === 't'; if (!own && t - S.t > LAW.SLOW && s === (S.turn + 1) % seats && !S.miss[s]) { next(S, t); own = true; }   // (he fell asleep: the next one goes on)
    if (own) { settle(S, s); if (ended(S, t)) return; dieGone(S); S.die.v = v; S.die.by = s; S.v = v; S.ph = 'm'; S.t = t; if (!G.moves(S.at, s, v).length) next(S, t); return; }
    S.bad.d = { s, n: name, k: 'twice', v: S.bad.d ? S.bad.d.v : was }; S.die.v = v; S.die.by = s;
  }
  // where the throw really takes the pawns of seat s, for his eyes alone: [[pawn, spot]]
  const ring = (S, s) => (S.ph === 'm' && S.turn === s ? G.moves(S.at, s, S.v) : []);
  // the pawns seat s may carry home
  const owed = (S, s, t) => (S.due && S.due.s === s && t - S.due.t < LAW.DUE ? S.at.map((p, i) => [i, p]).filter(([i, p]) => G.own(i) === S.due.c && G.out(p) && holder(S, i) < 0).map(([i]) => i) : []);
  return { start, rule, ring, owed, D };
}
