// STOP THE LIGHT as numbers (pure: test/house-coin-light.mjs). The look and the hands: look.js.
// Forty lamps in a ring, one big button in the middle, a place on each of the four sides. Everybody who plays has a light of his own colour and a gate of his own right before him; he presses, his light
// stops, and it must stand in his gate. A hit: the light goes on faster and the gate gets narrower. A miss: his run is over and the lamp it died on stays lit till he, or whoever comes next, starts again.
// MESSING WITH EACH OTHER: whoever hits turns everybody else's light round. It never turns within a quarter of the ring of the gate it is aimed at, so nobody loses a press he had already begun.
// HONEST: a press is judged by the lamp that was lit in the last picture HE was shown, on his own page (`shown`), never by the line or by a clock; then the others are told where it stopped.
import { put, ROWS } from '../../punch.js';
export { ROWS };
// N lamps; LAP: s for the first round; FASTER: each hit takes the lap to this much of it; TOP: the shortest lap there is; WIDE: how many lamps the gate has at each hit (the last stays);
// HOLD: s it stands after a hit; REST: s after a miss before the button takes a new run
export const LIGHT = { N: 40, LAP: 2.1, FASTER: 0.93, TOP: 0.85, WIDE: [6, 6, 5, 5, 4, 4, 4, 3, 3, 3, 2], HOLD: 0.5, REST: 0.9 };
const { N } = LIGHT, int = (v, a, b) => Math.max(a, Math.min(b, Math.floor(+v || 0))), mod = (a) => ((a % N) + N) % N;
export const SEATS = 4, gateOf = (s) => (s * N / SEATS + N - 2) % N;           // the lamp before him, a hand to his left: his own right arm lies over the rest
export const lapOf = (lv) => Math.max(LIGHT.TOP, LIGHT.LAP * LIGHT.FASTER ** lv), wideOf = (lv) => LIGHT.WIDE[Math.min(lv, LIGHT.WIDE.length - 1)];
// the gate as lamps: [first, how many]; is lamp l one of them
export const gate = (s, lv) => [mod(gateOf(s) - Math.floor(wideOf(lv) / 2)), wideOf(lv)], inGate = (s, lv, l) => mod(l - gate(s, lv)[0]) < wideOf(lv);
export const away = (a, b) => { const d = mod(a - b); return Math.min(d, N - d); };
// which way it goes on after the lv-th hit: the first four always the same way, then either way (seen for a whole lap before it matters)
export const wayOf = (n, lv) => (lv < 4 ? 1 : ((n * 7 + lv * 5 + (lv * lv % 3)) % 5) < 2 ? -1 : 1);
// where a light is by the house's clock, for everybody but the one who plays it. q: a seat of the state
export const posAt = (q, now) => (q.on ? mod(q.l + q.d * Math.max(0, now - q.t - q.h) / lapOf(q.lv) * N) : q.l), lampAt = (p) => Math.floor(p + 0.5) % N;

// ONE MAN'S RUN on his own page: his clock, his picture. press() says what to tell the others, or null
export class Run {
  constructor(s) { this.s = s; this.st = 'idle'; this.t = 0; this.pos = gateOf(s) + N / 2; this.lv = 0; this.d = 1; this.n = 0; this.turns = 0; this.shown = lampAt(this.pos); }
  get lamp() { return lampAt(mod(this.pos)); }
  // the picture has just been made of it: what he sees from now on, till the next one
  drawn() { this.shown = this.lamp; return this.shown; }
  step(dt) {
    dt = Math.min(dt, 0.1); this.t += dt;                                          // (a short hitch is time gone by, as his hand counted it; a long one and the light waits for him)
    if (this.st === 'hold' && this.t >= LIGHT.HOLD) { this.st = 'run'; this.t = 0; }
    else if (this.st === 'run') { this.pos = mod(this.pos + this.d * dt / lapOf(this.lv) * N); if (this.turns && away(this.pos, gateOf(this.s)) >= N / 4) { this.turns = 0; this.d = -this.d; return { k: 'turn', s: this.s, l: this.lamp, d: this.d }; } }
    return null;
  }
  shove() { if (this.st === 'run' || this.st === 'hold') this.turns ^= 1; }
  press() {
    if (this.st === 'idle' || (this.st === 'over' && this.t >= LIGHT.REST)) { this.n++; this.st = 'run'; this.t = 0; this.lv = 0; this.turns = 0; this.d = 1; this.pos = mod(gateOf(this.s) + N / 2); this.shown = this.lamp; return { k: 'go', s: this.s, d: this.d }; }
    if (this.st !== 'run' || this.t < 0.12) return null;                             // (0.12: the same press twice)
    const l = this.shown, lv = this.lv, ok = inGate(this.s, lv, l); this.pos = l; this.t = 0; if (ok) { this.lv++; this.st = 'hold'; this.d = wayOf(this.n, this.lv); this.turns = 0; } else this.st = 'over';
    return { k: 'stop', s: this.s, l, lv, d: this.d };
  }
}
const FIRST = [['Tiny', 17], ['Seka', 14], ['Chad', 11], ['Gary', 8], ['Karen', 5], ['Kevin', 3]];
export const start = () => ({ seat: Array.from({ length: SEATS }, (_, s) => ({ id: null, name: '', on: 0, lv: 0, l: mod(gateOf(s) + N / 2), d: 1, t: 0, h: 0 })), top: FIRST.map(([name, v]) => ({ name, v, bot: 1 })), last: null, n: 0 });
// m: { k: 'go', s, name } a run begins at side s · { k: 'stop', s, l, lv, d, name } he pressed: lamp l at his lv-th hit · { k: 'turn', s, l, d } his light was turned round · { k: 'off', s } he left · { k: 'mine', top }
export function rule(S, m, id, t) {
  if (m.k === 'mine') { if (Array.isArray(m.top)) for (const q of m.top.slice(0, ROWS)) put(S, q); return; }
  const q = S.seat[m.s]; if (!q) return; const l = int(m.l, 0, N - 1), d = m.d < 0 ? -1 : 1;
  if (m.k === 'go') Object.assign(q, { id, name: String(m.name || '').slice(0, 14), on: 1, lv: 0, l: mod(gateOf(m.s) + N / 2), d, t, h: 0 });
  else if (m.k === 'turn') { if (q.id === id && q.on) Object.assign(q, { l, d, t, h: 0 }); }
  else if (m.k === 'off') { if (q.id === id) { if (q.on) q.l = lampAt(posAt(q, t)); q.on = 0; q.t = t; } }
  else if (m.k === 'stop') { const lv = int(m.lv, 0, 998), ok = inGate(m.s, lv, l); Object.assign(q, { id, name: String(m.name || '').slice(0, 14) || q.name, on: ok ? 1 : 0, lv: ok ? lv + 1 : lv, l, d, t, h: LIGHT.HOLD }); S.n++; S.last = { s: m.s, id, t, ok: ok ? 1 : 0, v: q.lv, place: ok ? put(S, { name: q.name, v: q.lv }) : 0 }; }
}
export const keep = (S) => { const top = S.top.filter((r) => !r.bot).map(({ name, v }) => ({ name, v })); return top.length ? { top } : null; };
