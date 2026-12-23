// Online play's wire format: the host's table, 60 times a second, as one Float64Array (full
// precision: a friend's table is the host's to the last bit), and a friend's hand back.
// Pure code (no window, no document): the check runs it in Node.
//
// Everything here is plain numbers. Events carry indexes and puck ids, never live objects.

import { packShelf } from '../shelf.js';

export const MSG_STATE = 1, MSG_HAND = 2;
export const PHASES = ['idle', 'play', 'end'];
export const MODES = ['guard', 'defend', 'attack', 'strike', 'charge', 'clear', 'recover', 'idle'];
const EV = { hit: 1, rail: 2, bump: 2, clack: 3, land: 4, goal: 5, taken: 6, count: 7, golden: 8, bottle: 9 };
const HEAD = 24, SEEN = 17, /* 17: crown, 18: crown's run, 19: level at the end, 20..23: the shelves (-1: no shelves) */ PER_PLAYER = 7, PER_MALLET = 3, PER_BOT = 3, PER_PUCK = 18, PER_EVENT = 8;
export const ECHO_SEQ = 6, ECHO_T = 7; // the per-friend slots (the last hand the host used from that friend)

const num = (v, d = NaN) => (typeof v === 'number' ? v : d);

// The host's table, after a step, with that step's events. Built once a frame; each friend's
// copy only differs in the two echo slots.
export function encodeState(G, seq, royale, events) {
  const np = G.players.length, nm = G.mallets.length, pucks = G.pucks;
  const evs = events.filter((e) => EV[e.type]);
  const n = HEAD + np * PER_PLAYER + nm * PER_MALLET + np * PER_BOT + 1 + pucks.length * PER_PUCK + 1 + evs.length * PER_EVENT;
  const a = new Float64Array(n);
  let k = 0;
  a[k++] = MSG_STATE; a[k++] = seq; a[k++] = G.t; a[k++] = Math.max(0, PHASES.indexOf(G.match.phase)); a[k++] = num(G.match.winner, -1); a[k++] = num(G.match.endAt, -1);
  a[k++] = -1; a[k++] = -1; // echo seq, echo time (per friend)
  a[k++] = royale; a[k++] = G.session ? G.session.royales : 0;
  for (let i = 0; i < 4; i++) a[k++] = G.session ? G.session.wins[i] || 0 : 0;
  a[k++] = np; a[k++] = pucks.length;
  a[k++] = num(G.match.endsAt, -1); // the game time the match's minute ends (-1: no clock)
  a[k++] = G.session ? num(G.session.champ, -1) : -1; a[k++] = G.session ? num(G.session.champRun, 0) : 0; a[k++] = G.match.golden ? 1 : 0;
  const sh = G.shelf ? packShelf(G.shelf) : null; for (let i = 0; i < 4; i++) a[k++] = sh ? sh[i] : -1;
  for (const p of G.players) { a[k++] = p.lives; a[k++] = p.alive ? 1 : 0; a[k++] = num(p.place, 0); a[k++] = num(p.outBy, -2); a[k++] = num(p.points, 0); a[k++] = num(p.scored, 0); a[k++] = num(p.conceded, 0); }
  for (const m of G.mallets) { a[k++] = m.x; a[k++] = m.y; a[k++] = m.on ? 1 : 0; }
  for (let i = 0; i < np; i++) {
    let b = null; for (const x of G.bots) if (x.mi === i) { b = x; break; }
    a[k++] = b && b.focus != null ? b.focus : NaN; a[k++] = b && b.shot && b.shot.victim != null ? b.shot.victim : -1; a[k++] = b ? MODES.indexOf(b.mode) : -1;
  }
  a[k++] = 0; // spare
  for (const P of pucks) {
    const g = P.gone;
    a[k++] = P.id; a[k++] = P.x; a[k++] = P.y; a[k++] = P.vx; a[k++] = P.vy; a[k++] = P.active ? 1 : 0; a[k++] = P.dropT; a[k++] = P.warn || 0;
    a[k++] = P.holdT || 0; a[k++] = num(P.holdSeat, -9); a[k++] = num(P.lastHitBy, -1);
    a[k++] = g ? (g.lift ? 2 : 1) : 0; a[k++] = g ? g.x : 0; a[k++] = g ? g.y : 0; a[k++] = g ? g.vx : 0; a[k++] = g ? g.vy : 0; a[k++] = g ? g.t : 0; a[k++] = 0;
  }
  a[k++] = evs.length;
  for (const e of evs) {
    const pid = e.puck ? e.puck.id : NaN;
    a[k++] = EV[e.type];
    if (e.type === 'hit') { a[k++] = e.mallet; a[k++] = e.side; a[k++] = e.strength; a[k++] = e.speed; a[k++] = e.x; a[k++] = e.y; a[k++] = pid; }
    else if (e.type === 'rail' || e.type === 'bump') { a[k++] = e.strength; a[k++] = e.x; a[k++] = e.y; a[k++] = e.type === 'bump' ? 1 : 0; a[k++] = pid; a[k++] = 0; a[k++] = 0; }
    else if (e.type === 'clack') { a[k++] = e.strength; a[k++] = e.x; a[k++] = e.y; k += 4; }
    else if (e.type === 'land') { a[k++] = e.strength; a[k++] = pid; k += 5; }
    else if (e.type === 'goal') { a[k++] = e.against; a[k++] = e.scorer; a[k++] = e.x; a[k++] = e.y; a[k++] = pid; a[k++] = e.speed || 0; a[k++] = packTell(e); }
    else if (e.type === 'taken') { a[k++] = e.seat; a[k++] = e.x; a[k++] = e.y; k += 4; }
    else if (e.type === 'count') { a[k++] = e.n; k += 6; }
    else if (e.type === 'golden') { a[k++] = e.seats.reduce((n, s) => n | (1 << s), 0); k += 6; }
    else if (e.type === 'bottle') { a[k++] = e.from; a[k++] = e.slot; a[k++] = e.by; a[k++] = e.toSlot; a[k++] = e.fly; a[k++] = e.speed || 0; a[k++] = packTell(e); }
  }
  return a;
}

// what a goal was, in one number: own, off the keeper, revenge; who went alone on top; rails; how many in a row
const packTell = (e) => (e.own ? 1 : 0) | (e.off ? 2 : 0) | (e.revenge ? 4 : 0) | (((e.lead ?? -1) + 1) << 3) | (Math.min(31, e.banks || 0) << 6) | (Math.min(31, e.run || 0) << 11);
const openTell = (v) => ({ own: !!(v & 1), off: !!(v & 2), revenge: !!(v & 4), lead: ((v >> 3) & 7) - 1, banks: (v >> 6) & 31, run: (v >> 11) & 31 });

// Read a state into plain fields (no game needed).
export function decodeState(buf) {
  const a = buf instanceof Float64Array ? buf : new Float64Array(buf);
  if (a.length < HEAD || a[0] !== MSG_STATE) return null;
  let k = 0;
  const s = { seq: a[1], t: a[2], phase: PHASES[a[3]] || 'play', winner: a[4], endAt: a[5], echoSeq: a[6], echoT: a[7], royale: a[8], royales: a[9], wins: [a[10], a[11], a[12], a[13]] };
  const np = a[14], npk = a[15];
  s.endsAt = a[16]; s.champ = a[SEEN]; s.champRun = a[SEEN + 1]; s.golden = a[SEEN + 2] === 1;
  s.shelf = a[SEEN + 3] >= 0 ? [a[SEEN + 3], a[SEEN + 4], a[SEEN + 5], a[SEEN + 6]] : null;
  k = HEAD;
  s.players = []; for (let i = 0; i < np; i++) { s.players.push({ lives: a[k], alive: a[k + 1] === 1, place: a[k + 2], outBy: a[k + 3], points: a[k + 4], scored: a[k + 5], conceded: a[k + 6] }); k += PER_PLAYER; }
  s.mallets = []; for (let i = 0; i < np; i++) { s.mallets.push({ x: a[k], y: a[k + 1], on: a[k + 2] === 1 }); k += PER_MALLET; }
  s.bots = []; for (let i = 0; i < np; i++) { s.bots.push({ focus: Number.isNaN(a[k]) ? null : a[k], victim: a[k + 1], mode: a[k + 2] >= 0 ? MODES[a[k + 2]] : null }); k += PER_BOT; }
  k++;
  s.pucks = [];
  for (let i = 0; i < npk; i++) {
    const g = a[k + 11];
    s.pucks.push({ id: a[k], x: a[k + 1], y: a[k + 2], vx: a[k + 3], vy: a[k + 4], active: a[k + 5] === 1, dropT: a[k + 6], warn: a[k + 7], holdT: a[k + 8], holdSeat: a[k + 9] === -9 ? undefined : a[k + 9], lastHitBy: a[k + 10],
      gone: g ? { x: a[k + 12], y: a[k + 13], vx: a[k + 14], vy: a[k + 15], t: a[k + 16], lift: g === 2 } : null });
    k += PER_PUCK;
  }
  const ne = a[k++];
  s.events = [];
  for (let i = 0; i < ne; i++) {
    const c = a[k];
    let e = null;
    if (c === 1) e = { type: 'hit', mallet: a[k + 1], side: a[k + 2], strength: a[k + 3], speed: a[k + 4], x: a[k + 5], y: a[k + 6], puckId: a[k + 7] };
    else if (c === 2) e = { type: a[k + 4] ? 'bump' : 'rail', strength: a[k + 1], x: a[k + 2], y: a[k + 3], puckId: a[k + 5] };
    else if (c === 3) e = { type: 'clack', strength: a[k + 1], x: a[k + 2], y: a[k + 3] };
    else if (c === 4) e = { type: 'land', strength: a[k + 1], puckId: a[k + 2] };
    else if (c === 5) e = { type: 'goal', against: a[k + 1], scorer: a[k + 2], x: a[k + 3], y: a[k + 4], puckId: a[k + 5], speed: a[k + 6], ...openTell(a[k + 7]) };
    else if (c === 7) e = { type: 'count', n: a[k + 1] };
    else if (c === 8) e = { type: 'golden', seats: [0, 1, 2, 3].filter((i) => a[k + 1] & (1 << i)) };
    else if (c === 9) e = { type: 'bottle', from: a[k + 1], slot: a[k + 2], by: a[k + 3], to: a[k + 4] >= 0 ? a[k + 3] : -1, toSlot: a[k + 4], fly: a[k + 5], speed: a[k + 6], ...openTell(a[k + 7]) };
    else if (c === 6) e = { type: 'taken', seat: a[k + 1], x: a[k + 2], y: a[k + 3] };
    if (e) s.events.push(e);
    k += PER_EVENT;
  }
  return s;
}

// A copy of a state for one friend, with the echo of the last hand the host used from them.
export function withEcho(a, seq, t) { const b = a.slice(); b[ECHO_SEQ] = seq; b[ECHO_T] = t; return b; }

// A friend's hand: where they want their mallet (table metres), its number, when they sent it
// (their own clock, echoed back so they can time the round trip), and the royale it's for.
export function encodeHand(seq, x, y, t, royale) { return new Float64Array([MSG_HAND, seq, x, y, t, royale]); }
export function decodeHand(buf) {
  let a;
  try { a = buf instanceof Float64Array ? buf : new Float64Array(buf); } catch { return null; }
  if (a.length !== 6 || a[0] !== MSG_HAND) return null;
  const [, seq, x, y, t, royale] = a;
  if (![seq, x, y, t, royale].every(Number.isFinite)) return null;
  return { seq, x, y, t, royale };
}
