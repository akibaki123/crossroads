// THE PICTURES THE GLASS CAN SHOW, without their looks: names, and what happens in each, when. Pure: seconds of the house's clock in, numbers out, so that every screen, the light in the room, the sounds and the
// shuffle (which never changes a picture in the middle of something) all go by the same. How each looks: screen.js (the first three) and voz.js, mesec.js, div.js beside this. README "Add a place on the screen".
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), soft = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
export const hash = (n) => { const q = Math.sin(n * 127.1) * 43758.5453; return q - Math.floor(q); };
// lightning, the same on every screen: { k how bright now, x where, at: seconds since it struck }
export function flash(t, every = 11) { const n = Math.floor(t / every), at = hash(n) * (every - 1.5), d = t - n * every - at; let k = 0; if (d > 0 && d < 1.1) k = Math.max(0, Math.exp(-d * 7) + 0.8 * Math.exp(-Math.abs(d - 0.23) * 22) + 0.35 * Math.exp(-Math.abs(d - 0.42) * 16)); return { k: Math.min(1.2, k), x: hash(n + 5) * 1.4 - 0.7, at: d, n }; }
// the train: LAND seconds of one country, then a tunnel, and behind it another one. LANDS of them, always in the same order
export const TRAIN = { LAND: 52, TUN: 8, LANDS: 4, V: 11 };
export function train(t) { const P = TRAIN.LAND + TRAIN.TUN, k = Math.floor(t / P), u = t - k * P; return { k, land: k % TRAIN.LANDS, u, left: TRAIN.LAND - u, tun: u > TRAIN.LAND }; }
// the near moon: every EVERY seconds it draws breath and the sand goes up to it. up: 0..1 how much of it is in the air
export const MOON = { EVERY: 104, FROM: 58, LEN: 26 };
export function moon(t) { const k = Math.floor(t / MOON.EVERY), u = t - k * MOON.EVERY - MOON.FROM; return { k, u, up: soft(0, 7, u) * (1 - soft(MOON.LEN - 8, MOON.LEN, u)) }; }
// the giant: he sleeps, he wakes, he comes and looks who is in his box, he goes back. wake 0..1 his eyes open there; near 0..1 how close he has come; look -1..1 where his eye goes; lid 0..1 shut
export const GIANT = { EVERY: 92, WAKE: 44, COME: 49, HERE: 53.5, GO: 66, BACK: 71, SLEEP: 76 };
export function giant(t) { const G = GIANT, k = Math.floor(t / G.EVERY), u = t - k * G.EVERY, near = soft(G.COME, G.HERE, u) * (1 - soft(G.GO, G.BACK, u)), h = u - G.HERE; let look = 0, lid = 0;
  if (h > -1 && u < G.GO + 2) { const S = [[0.6, -0.75], [3.1, 0.7], [5.4, 0.1], [7.6, -0.35], [9.2, 0.45], [11, 0]]; let a = 0; for (const [at, to] of S) { const q = soft(at, at + 0.22, h); a += (to - a) * q; } look = a; for (const b of [2.95, 5.3, 8.6, 8.95]) lid = Math.max(lid, 1 - Math.abs(h - b) / 0.17); }
  return { k, u, near, look, lid: clamp(lid, 0, 1), wake: soft(G.WAKE, G.WAKE + 2.2, u) * (1 - soft(G.SLEEP - 2, G.SLEEP, u)), breath: Math.sin(t * Math.PI * 2 / 5.2) }; }
const by = (every, a, b) => (t) => { const u = ((t % every) + every) % every; return u > a && u < b; };
// loud(t): something is happening in it now that a change would spoil
export const PLACES = [
  { id: 'city', name: ['Grad u kiši', 'City in the rain'], loud: (t) => { const f = flash(t); return f.at > -0.5 && f.at < 4; } },
  { id: 'space', name: ['Stanica', 'The station'], loud: (t) => { const f = flash(t); return f.at > -0.5 && f.at < 1.5; } },
  { id: 'ocean', name: ['Potopljeni grad', 'The drowned city'], loud: (t) => { const k = (t / 95 + 0.32) % 1; return k > 0.36 && k < 0.64; } },   // (the whale before the middle of the glass)
  { id: 'train', name: ['Noćni voz', 'The night train'], loud: by(TRAIN.LAND + TRAIN.TUN, TRAIN.LAND - 1, TRAIN.LAND + TRAIN.TUN + 1.2) },
  { id: 'moon', name: ['Blizak mesec', 'The near moon'], loud: by(MOON.EVERY, MOON.FROM - 1, MOON.FROM + MOON.LEN) },
  { id: 'giant', name: ['Soba diva', "The giant's room"], loud: by(GIANT.EVERY, GIANT.WAKE - 1, GIANT.SLEEP) },
].slice(0, 3);   // (the other three come with the next push)
