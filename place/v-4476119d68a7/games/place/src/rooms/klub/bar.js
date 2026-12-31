// THE STOOLS ROUND THE BAR as numbers, who sits on them and what they do there (pure: Node reads it). A gap of the ring faces the curtain, one stool is missing where whoever works behind the bar goes in.
// The guests sit on some of them for good (GUESTS), the others are for whoever comes: two or three side by side in two places, so friends sit together. How they look: build.js, guests.js.
import { ORIGIN, C, STAGE, spot } from './plan.js';
const R = Math.PI / 180, L = ([x, z]) => [x - ORIGIN[0], z - ORIGIN[1]];
// r: how far from the middle; top: the seat; foot: the brass rail along the bar their feet are on, over the floor; counter: the top of the bar
export const STOOL = { r: 3.42, top: 0.76, foot: 0.3, rail: 3.03, counter: 1.0775, wide: 0.19, n: 16, from: 101.25, not: 6 };
// where a guest's drink stands: so far to his left, so far before him; over: how high over the bar a glass is held (its grip is at its foot: a hand can't close on it while it stands)
export const DRINK = { x: 0.17, z: 0.5, over: 0.1 };
export const stools = Array.from({ length: STOOL.n }, (_, k) => { const a = (STOOL.from + k * 360 / STOOL.n) % 360, q = spot(a, STOOL.r), [x, z] = L(q); return { k, a, at: q, x, z, yaw: a * R + Math.PI }; }).filter((s) => s.k !== STOOL.not);
// WHO SITS THERE. on: his stool; with: whoever he talks to; has: what he drinks; the rest is his face and body (face/record.js), names of its lists
const f = (o) => o;
export const GUESTS = [
  { on: 1, with: 1, has: 'beer', rec: { start: 'm', body: 'stan', skin: 'tan', hair: 'slick', hairCol: 'grey', beard: 'broom', eyes: 'brown', marks: ['wrinkles'], shape: f({ headW: 0.62, headH: 0.45, jaw: 0.7, noseW: 0.62, noseL: 0.5, noseOut: 0.4, browSize: 0.7, cheeks: 0.5 }) } },
  { on: 2, with: 0, has: 'glass', rec: { start: 'w', body: 'rosa', skin: 'fair', hair: 'perm', hairCol: 'plum', eyes: 'green', makeup: 'heavy', marks: ['earring'], shape: f({ headW: 0.5, cheeks: 0.55, lips: 0.35, mouthW: 0.5, noseL: 0.1, noseOut: 0.08 }) } },
  { on: 7, with: 3, has: 'beerB', rec: { start: 'm', body: 'suit', skin: 'olive', hair: 'slick', hairCol: 'black', beard: 'goatee', eyes: 'brown', marks: ['earring'], shape: f({ headW: 0.42, headH: 0.6, jaw: 0.6, chin: 0.55, noseL: 0.6, noseW: 0.35 }) } },
  { on: 8, with: 2, has: 'glass', rec: { start: 'w', body: 'tasha', skin: 'warm', hair: 'long', hairCol: 'dark', eyes: 'hazel', makeup: 'light', shape: f({ headW: 0.38, chin: 0.4, eyeSize: 0.6, lips: 0.65 }) } },
  { on: 10, with: null, has: 'beer', rec: { start: 'm', body: 'walter', skin: 'pale', hair: 'horseshoe', hairCol: 'white', beard: 'tache', hat: 'flatcap', eyes: 'blue', marks: ['wrinkles'], shape: f({ headW: 0.4, headH: 0.55, noseL: 0.7, noseW: 0.55, earSize: 0.6, tired: 0.6, lips: 0.15 }) } },
  { on: 12, with: 6, has: 'beer', rec: { start: 'm', body: 'brock', skin: 'fair', hair: 'buzz', hairCol: 'blond', beard: 'full', eyes: 'grey', shape: f({ headW: 0.65, jaw: 0.85, chin: 0.6, browSize: 0.6, noseW: 0.5 }) } },
  { on: 13, with: 5, has: 'beerB', rec: { start: 'w', body: 'roxy', skin: 'fair', hair: 'mohawk', hairCol: 'pink', eyes: 'blue', makeup: 'heavy', marks: ['earring'], shape: f({ headW: 0.42, jaw: 0.35, eyeSize: 0.55, lips: 0.5 }) } },
];
export const taken = new Set(GUESTS.map((g) => g.on)), free = stools.filter((s) => !taken.has(s.k));
// to sit down on a free one: his eyes over the bar on the stage, as high as he would have them; he gets up backwards, away from the bar
export const uses = Object.fromEntries(free.map((s) => ['stolica' + s.k, { kind: 'play', free: true, act: 'sit', stool: s.k, at: [s.x, STOOL.top, s.z], stand: [s.x, s.z], yaw: s.yaw, size: 0.34, reach: 2.2, back: 0.56, how: '', chair: STOOL.top, nod: 0.05, eyes: { y: 1.52, out: 0.12, to: [...((q) => [q[0], STAGE.y + 1.0, q[1]])(L(C))], fov: 62 } }]));
export const rounds = stools.map((s) => [s.x, s.z, 0.17, STOOL.top]);

// ---- WHAT THEY DO, out of the house's clock alone, so everybody sees the same and nothing is sent. They live in turns of a few seconds (a couple shares its turns); what happens in one comes out of its number.
// The show has moments (dancer: the parts of her minute): then most of them look up and somebody shouts.
const h01 = (a, b) => { let x = Math.imul(a + 1, 374761393) ^ Math.imul(b + 7, 668265263); x = Math.imul(x ^ (x >>> 13), 1274126177); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
const s1 = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); }, bump = (t, a, b, r) => s1((t - a) / r) * (1 - s1((t - b) / r));
export const TURN = 9, SIP = { from: 1.2, up: 0.75, hold: 1.5 }, ROUND = 26;   // s: one turn; when in it he drinks, how long the glass goes up, stays at his lips; after so many turns there is a full one before him
// F: { a, d, k, total } the parts of her show (moves.js tourParts), show: how far into it. -> { on: 'her' | 'mate' | 'room', look: turned so much more, u: how near his lips the drink is, full, say: 0..1 his mouth moves, cheer: 0..1, g: a sign or null, gt: how long ago it began, lean }
export function act(i, now, F) {
  const G = GUESTS[i], pair = G.with == null ? i + 20 : Math.min(i, G.with), first = G.with == null || i < G.with, T = now / TURN + h01(pair, 3) * 5, n = Math.floor(T), t = (T - n) * TURN, w = h01(pair, n), mine = h01(i + 40, n), sip = h01(i + 90, n) < 0.42;
  const o = { on: 'her', turn: 0, u: 0, full: 1, say: 0, cheer: 0, g: null, gt: 0, nod: 0 };
  // two of them talk: one says something, the other one answers, then back to the show
  if (G.with != null && w < 0.42) { const a = bump(t, 0.4, TURN - 1.6, 0.6); o.turn = a; if (a > 0.5) { const half = TURN * 0.5, my = (t < half) === (first === h01(pair, n + 9) < 0.5); o.say = my ? bump(t, t < half ? 0.9 : half + 0.2, t < half ? half - 0.3 : TURN - 1.9, 0.2) : 0; o.nod = my ? 0 : bump(t % 2.3, 0.2, 0.7, 0.2); } if (a > 0) o.on = 'mate'; }
  else if (mine > 0.86) { o.on = 'room'; o.turn = bump(t, 1, 5, 0.7) * (mine > 0.93 ? 1 : -1); }
  // a sip: not while he talks
  if (sip && !(G.with != null && w < 0.42)) { const e = SIP, t0 = e.from + h01(i, n + 5) * 3; o.u = bump(t, t0, t0 + e.up + e.hold, e.up); }
  { const k = Math.floor(T / ROUND) * ROUND; let d = 0; for (let q = k; q < n; q++) if (sipOf(i, pair, q)) d++; o.full = Math.max(0.08, 1 - d * 0.085); if (n === k && k) o.full = Math.max(0.08, o.full); }
  // the big moments of the show
  if (F) { const p = now % F.total; [[F.a * 0.5, 2.6], [F.a - 1.2, 2.4], [F.d + 4, 2.4], [F.k + 1.4, 3.0]].forEach(([at, long], m) => { const late = h01(i, m + 60) * 0.7, x = p - at - late, r = h01(i + 7, Math.floor(now / F.total) * 4 + m); if (x < 0 || x > long || r > 0.72) return; const b = bump(x, 0, long - 0.4, 0.25); o.on = 'her'; o.turn = 0; o.say = 0; o.u *= 1 - bump(x, 0, long - 0.4, 0.4); o.cheer = b; if (r < 0.5 && long > 2) { const beer = G.has !== 'glass'; o.g = r < 0.26 && beer ? 'clap' : r < 0.36 ? 'wave' : 'raise'; o.gt = x; } }); }
  return o;
}
const sipOf = (i, pair, n) => h01(i + 90, n) < 0.42 && !(GUESTS[i].with != null && h01(pair, n) < 0.42);
