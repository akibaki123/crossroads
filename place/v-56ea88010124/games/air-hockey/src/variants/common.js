// The game's frame and its rules machinery: dropping pucks, knocking players out, the match, and
// the frame step. The game itself (Crossroads) is in crossroads.js.

import { makePuck, stepArena, puckSDF, settlePuck, DROP_TIME } from '../arena.js';
import { createBot, updateBot, botFeelHits, skillFrom } from '../bot.js';

export const PALETTE = ['#2f6fe0', '#d9363e', '#f08a24', '#d8b21c', '#3fae4a', '#17a8a3', '#8a4fd8', '#e0559b'];

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const TAU = Math.PI * 2;
export const wrap = (a) => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };
export const smooth = (t) => t * t * (3 - 2 * t);

// ---------------------------------------------------------------------------
// shared set-ups

export function dropAt(G, x, y, extra) { const P = makePuck(x, y, extra); G.pucks.push(P); return P; }
export function later(G, delay, fn) { G.queue.push({ at: G.t + delay, fn }); }
export const livePucks = (G) => G.pucks.filter((p) => p.active);

// the evening's tally: matches played, wins by seat, who wears the crown and for how many matches running
export const newSession = () => ({ royales: 0, wins: [0, 0, 0, 0], champ: -1, champRun: 0 });

export function endMatch(G, winner, msg) {
  if (G.match.phase === 'end') return;
  G.match.phase = 'end'; G.match.winner = winner; G.match.msg = msg; G.match.endAt = G.t;
  // the running tally across royales (the board in the room shows it; play.js keeps it)
  if (G.session) {
    const S = G.session; S.royales++;
    if (winner >= 0) {
      S.wins[winner] = (S.wins[winner] || 0) + 1;
      // the crown: whoever won last wears it until somebody else wins (a draw leaves it where it is)
      S.champRun = S.champ === winner ? (S.champRun || 0) + 1 : 1; S.champ = winner;
    }
  }
}

export function eliminate(G, i) {
  const p = G.players[i];
  if (!p.alive) return;
  p.alive = false; p.outAt = G.t;
  G.arena.goals[i].open = false;
  G.mallets[i].on = false; G.mallets[i].offAt = G.t;
  // a puck sitting in that goal's mouth when it turns to wall is put back on the table
  for (const P of G.pucks) if (P.active && P.dropT <= 0 && puckSDF(G, P.x, P.y) > 0) settlePuck(G, P, G.mallets);
  G.bots = G.bots.filter((b) => b.mi !== i);
  G.arenaVer++;
}
export function ordinal(n) { return n + (n % 10 === 1 && n % 100 !== 11 ? 'st' : n % 10 === 2 && n % 100 !== 12 ? 'nd' : n % 10 === 3 && n % 100 !== 13 ? 'rd' : 'th'); }

// ---------------------------------------------------------------------------
// humans: the seats people play (default: seat 0 only); names: a name per seat (online play).
export function createGameFrom(V, cfg, { seed = 1, numbers = {}, humanBot = false, session = null, humans = null, names = null } = {}) {
  const G = {
    id: V.id, V, cfg: Object.create(cfg), v: { ...V.defaults }, seed, rng: mulberry32(seed * 977 + 13),
    t: 0, pucks: [], mallets: [], players: [], bots: [], queue: [], arenaVer: 0,
    match: { phase: 'idle', winner: -1, msg: '' },
    session: session || newSession(),
  };
  for (const k of Object.keys(numbers)) if (k in G.v && Number.isFinite(numbers[k])) G.v[k] = numbers[k];
  V.setup(G);
  if (names) names.forEach((n, i) => { if (n && G.players[i]) G.players[i].name = String(n); });
  if (humans) for (let i = 0; i < G.players.length; i++) setHuman(G, i, humans.includes(i));
  if (humanBot) {
    const sk = skillFrom(cfg, { reactionMs: 140, topSpeed: 4.2, accel: 30, readAhead: 0.9, aimErrorDeg: 4, overcommit: 0.1 });
    G.humanBot = createBot(G, 0, sk, seed * 13 + 5);
  }
  return G;
}

// A person takes a seat (its bot goes) or leaves it (a bot takes over at once, where it stands).
export function setHuman(G, seat, on) {
  const p = G.players[seat]; if (!p) return;
  p.human = !!on;
  if (on) G.bots = G.bots.filter((b) => b.mi !== seat);
  else if (p.alive && !G.bots.some((b) => b.mi === seat) && G.V.makeBot) G.bots.push(G.V.makeBot(G, seat));
}

export function startGame(G) {
  if (G.match.phase !== 'idle') return;
  G.match.phase = 'play';
  G.V.start(G);
}

// One frame: the hands (where each person's mouse has put their mallet), the AI, the physics, the
// rules. `hand` is seat 0's hand, or (online) an array of hands by seat: null where nobody's hand
// has come in yet (that mallet stays where it is).
export function stepGame(G, dt, hand) {
  const events = [];
  const targets = G.mallets.map((m) => ({ x: m.x, y: m.y }));
  const hands = Array.isArray(hand) ? hand : [hand];
  if (G.humanBot) { const t = updateBot(G.humanBot, G, dt); targets[0] = t; if (hands[0]) { hands[0].x = t.x; hands[0].y = t.y; } }
  for (let i = G.humanBot ? 1 : 0; i < hands.length && i < targets.length; i++) { const h = hands[i]; if (h) targets[i] = { x: h.x, y: h.y }; }
  for (const b of G.bots) targets[b.mi] = updateBot(b, G, dt);
  if (G.V.derive) G.V.derive(G, targets, dt);
  if (G.V.pre) G.V.pre(G, dt);
  stepArena(G, targets, dt, events);
  botFeelHits(G.humanBot ? [...G.bots, G.humanBot] : G.bots, G, events);
  if (G.V.post) G.V.post(G, dt, events);
  for (const e of events) if (e.type === 'goal' && G.match.phase === 'play') G.V.onGoal(G, e);
  // things that happen a moment later (a new puck)
  for (let k = G.queue.length - 1; k >= 0; k--) {
    const q = G.queue[k];
    if (G.t >= q.at) { G.queue.splice(k, 1); if (G.match.phase === 'play') q.fn(); }
  }
  if (G.V.tick) G.V.tick(G);
  G.pucks = G.pucks.filter((p) => p.active || (p.gone && p.gone.t < 1.0));
  return events;
}

export { DROP_TIME };
