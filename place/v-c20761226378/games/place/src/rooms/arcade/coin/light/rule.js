// STOP THE LIGHT as numbers (pure: test/house-coin-light.mjs). The look and the hands: look.js.
// Played as the real one is (his 28 Dec: "i dont think the real one plays like that at all"): a ring of bulbs under a dome, a number by every bulb, higher and higher towards the one JACKPOT bulb before each
// player. A light runs round; one press, one stop; the bulb it stands on is what he gets. Whatever isn't the jackpot feeds it, and there is ONE jackpot for the whole table: what one feeds another may take.
// OURS: the fuller the jackpot, the faster the light. And it never cheats: the real one skips the bulb till it has earned enough, here a press is judged by the bulb that was lit in the last picture HE was
// shown, on his own page (`shown`), never by the line or by a clock; then the others are told where it stopped.
// NEARLY IMPOSSIBLE, as it should be (his 28 Dec: "you know why that shit is hard irl its almost impossible"): the jackpot holds the light only when the finger came down within HAIR of a bulb round its very middle
// (3 to 2 thousandths of a second; the real one's own setting is 3). Any other press on it slips to the next bulb, a 10. The same for everybody, every time: no counting, no luck.
import { put, ROWS } from '../../punch.js';
export { ROWS };
// N bulbs, a quarter for each side; PAYS: what the bulbs are worth going away from the jackpot; POT: what the jackpot starts with; FEED: what a miss puts in; LAP: s for a round, with a fresh jackpot and with one of FULL
// SOON: s before a light just let go can be stopped; REST: s a stopped light stands before the next one
export const LIGHT = { N: 56, PAYS: [0, 10, 8, 6, 4, 3, 2, 1], POT: 100, FEED: 10, MOST: 990, LAP: [1.4, 0.95], FULL: 600, HAIR: 0.12, SOON: 0.3, REST: 0.8, WIN: 3.4 };
const { N } = LIGHT, int = (v, a, b) => Math.max(a, Math.min(b, Math.floor(+v || 0))), mod = (a) => ((a % N) + N) % N;
export const SEATS = 4, Q = N / SEATS, jackOf = (s) => (s * Q) % N;               // the jackpot bulb right before side s
export const away = (a, b) => { const d = mod(a - b); return Math.min(d, N - d); }, off = (l) => { const d = mod(l) % Q; return Math.min(d, Q - d); };   // (off: how many bulbs from the nearest jackpot)
export const paysOf = (l) => LIGHT.PAYS[off(l)];                                    // 0: the jackpot
export const lapOf = (pot) => { const k = Math.max(0, Math.min(1, (pot - LIGHT.POT) / (LIGHT.FULL - LIGHT.POT))); return LIGHT.LAP[0] + (LIGHT.LAP[1] - LIGHT.LAP[0]) * k; };
// where a light is by the house's clock, for everybody but the one who plays it. q: a seat of the state
export const posAt = (q, now) => (q.on ? mod(q.l + Math.max(0, now - q.t) / lapOf(q.pot) * N) : q.l), lampAt = (p) => Math.floor(p + 0.5) % N;

// ONE MAN AT IT on his own page: his clock, his picture. press(pot) says what to tell the others, or null
export class Run {
  constructor(s) { this.s = s; this.st = 'idle'; this.t = 0; this.pos = mod(jackOf(s) + N / 2); this.pot = LIGHT.POT; this.won = false; this.shown = lampAt(this.pos); }
  get lamp() { return lampAt(mod(this.pos)); }
  get ready() { return this.st === 'idle' || (this.st === 'stop' && this.t >= (this.won ? LIGHT.WIN : LIGHT.REST)); }
  // the picture has just been made of it: what he sees from now on, till the next one
  drawn() { this.shown = this.lamp; return this.shown; }
  step(dt) { dt = Math.min(dt, 0.1); this.t += dt; if (this.st === 'run') this.pos = mod(this.pos + dt / lapOf(this.pot) * N); }   // (a short hitch is time gone by, as his hand counted it; after a long one the light waits for him)
  // late: s between the last picture and his finger (the mouse's own clock)
  press(pot = LIGHT.POT, late = 0) {
    if (this.ready) { this.st = 'run'; this.t = 0; this.pot = pot; this.pos = this.shown = this.lamp; return { k: 'go', s: this.s, l: this.lamp, pot }; }
    if (this.st !== 'run' || this.t < LIGHT.SOON) return null;
    let l = this.shown; const at = mod(this.pos + late / lapOf(this.pot) * N), j = lampAt(at); if (!paysOf(j) && away(at, j) <= LIGHT.HAIR / 2) l = j; else if (!paysOf(l)) l = mod(l + 1);   // (dead on is dead on, also where a slow page had no picture of it yet)
    this.pos = l; this.t = 0; this.st = 'stop'; this.won = !paysOf(l); return { k: 'stop', s: this.s, l };
  }
}
const FIRST = [['Tiny', 520], ['Seka', 430], ['Chad', 340], ['Gary', 260], ['Karen', 190], ['Kevin', 130]];
export const start = () => ({ pot: LIGHT.POT, seat: Array.from({ length: SEATS }, (_, s) => ({ id: null, name: '', on: 0, l: mod(jackOf(s) + N / 2), t: 0, pot: LIGHT.POT, v: null, sum: 0 })), top: FIRST.map(([name, v]) => ({ name, v, bot: 1 })), last: null, n: 0 });
// m: { k: 'go', s, l, pot, name } he lets the light go · { k: 'stop', s, l, name } it stopped on bulb l · { k: 'off', s } he left · { k: 'mine', top, pot } what a browser remembers
export function rule(S, m, id, t) {
  if (m.k === 'mine') { if (Array.isArray(m.top)) for (const q of m.top.slice(0, ROWS)) if (q && q.v >= LIGHT.POT) put(S, q); S.pot = Math.max(S.pot, int(m.pot, 0, LIGHT.MOST)); return; }   // (under 100: records of the game that stood here before)
  const q = S.seat[m.s]; if (!q) return; const l = int(m.l, 0, N - 1), name = String(m.name || '').slice(0, 14);
  if (m.k === 'go') { if (q.id !== id) q.sum = 0; Object.assign(q, { id, name, on: 1, l, t, pot: int(m.pot, LIGHT.POT, LIGHT.MOST), v: null }); }
  else if (m.k === 'off') { if (q.id === id) { if (q.on) q.l = lampAt(posAt(q, t)); q.on = 0; q.t = t; q.id = null; q.v = null; q.sum = 0; } }
  else if (m.k === 'stop') { if (q.id !== id || !q.on) return; const p = paysOf(l), v = p || S.pot; Object.assign(q, { on: 0, l, t, v, sum: Math.min(99999, q.sum + v) }); S.n++; S.last = { s: m.s, id, t, v, won: p ? 0 : 1, place: p ? 0 : put(S, { name: name || q.name, v }) }; S.pot = p ? Math.min(LIGHT.MOST, S.pot + LIGHT.FEED) : LIGHT.POT; }
}
export const keep = (S) => { const top = S.top.filter((r) => !r.bot).map(({ name, v }) => ({ name, v })); return top.length || S.pot > LIGHT.POT ? { top, pot: S.pot } : null; };
