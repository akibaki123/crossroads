// THE CODE BEHIND THE PICTURE. The mammoth's picture by the hall's doors opens like a cupboard; behind it four rings of old ice, six signs on each, and a handle; the right four and a pull, and Mammoth goes into the ground, the wall behind it parts.
// Here only what happens and when, pure (test/house-kod.mjs): one small state for everybody and `pose(state, clock)`, how everything stands at a moment. So all see the same at the same moment, and who comes
// later finds it as it is. The lock's look is sef.js, the show's look.js, its sounds kod-sound.js; what a page does about it (who is thrown out of the game, who is in the way): vault.js.
import { SIGNS, four } from '../../../../pinball-classic-opus/src/signs.js';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), S = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, up = (u, a, b) => S((u - a) / (b - a));
// which four are right: the pinball's signs.js `four()` alone knows (it shows them in the ice; the book will read them there too)
export const RINGS = 4, SIGN_N = SIGNS.length, right = (r) => four().every((v, i) => r[i] === v);
// where the rings come to rest when the way has shut, the n-th time: the same on every screen, never the right four
export const scatter = (n) => { let h = (n + 3) * 7919 % 1296; for (;;) { const r = [0, 1, 2, 3].map((i) => Math.floor(h / 6 ** i) % 6); if (!right(r)) return r; h = (h + 431) % 1296; } };
// s of the show, from the pull of the handle. row: when the first machine dies, how long to the next; lamps: when the room goes; warn: the warning lights; quake: the floor; roar; bolts; sink: goes, sticks, goes on, is down; plate; wall; boom: the last shock; calm: when the lights begin to come back, and how long the machines take
export const T = { row: [0.22, 0.13], lamps: 1.06, warn: [2.0, 14.9], quake: 3.0, eyes: 2.5, roar: [3.5, 5.7], bolts: [5.9, 6.25, 6.6, 6.95], sink: [7.5, 9.3, 9.85, 12.1], plate: [12.0, 12.8], wall: [13.0, 14.7], boom: 14.7, calm: [16.2, 18.6], end: 18.6 };
export const AGAIN = { within: 600, quick: 1.35 }, IN = { sink: 2.4, plate: 0.6, wall: 1.3 }, BACK = { wall: 2.0, plate: [2.1, 2.9], rise: [2.9, 7.0], end: 8.2 };   // opened again within so many s: the same, so much quicker; from inside: short; the way back
export const DEEP = 2.5;                         // how far Mammoth goes down
export const start = () => ({ on: 0, t: -99, n: 0, kind: '', a: [0, 0], last: -9999, r: scatter(0), bad: -99, cat: 0, wait: 0, by: '' });
const rate = (V) => (V.kind === 'again' ? AGAIN.quick : 1);
const shown = (V) => V.kind === 'show' || V.kind === 'again';
export const lengthOf = (V) => (!V.on ? BACK.end : shown(V) ? T.end / rate(V) : IN.sink + IN.plate + IN.wall);
// m: how far Mammoth is down 0..1; plate: the steel over it; wall: how far it has parted; hole: is the floor open; u: s of the show (its own time), or -1
export function pose(V, now) {
  const q = Math.max(0, now - V.t), o = { m: 0, plate: 0, wall: 0, hole: false, u: -1, dark: 0, warn: 0, quake: 0, eyes: 0, roar: 0, bolts: 0, red: 0, smoke: 0, trunk: 0, shaft: 0, blade: 0, blow: 0, back: -1, row: 1, lamps: 1 };
  if (V.on && shown(V)) {
    const u = o.u = q * rate(V), K = T.sink; o.m = u < K[0] ? 0 : u < K[1] ? 0.44 * ((u - K[0]) / (K[1] - K[0])) ** 1.5 : u < K[2] ? 0.44 : 0.44 + 0.56 * S((u - K[2]) / (K[3] - K[2])); o.plate = up(u, ...T.plate); o.wall = heavy((u - T.wall[0]) / (T.wall[1] - T.wall[0])); o.hole = u > T.bolts[3] && o.plate < 1; o.bolts = T.bolts.filter((b) => u >= b).length;
    const back = up(u, ...T.calm), late = up(u, T.end + 1, T.end + 7); o.lamps = u < T.lamps ? 1 : 0.5 * back + 0.5 * late; o.dark = u < T.lamps ? 0 : 1 - 0.55 * back - 0.45 * late;   // (it stays open the whole evening: the room has its light back)
    o.row = u; o.warn = up(u, T.warn[0], T.warn[0] + 0.5) * (1 - up(u, T.warn[1], T.warn[1] + 1.1)); o.eyes = up(u, T.eyes, T.eyes + 0.35) * (o.m < 1 ? 1 : 0); o.roar = u > T.roar[0] && u < T.roar[1] ? Math.sin((u - T.roar[0]) / (T.roar[1] - T.roar[0]) * Math.PI) ** 0.5 : 0;
    // how hard the floor shakes: it swells, jumps at every bolt, at the jolt, when Mammoth is down, when the wall is home
    o.quake = 0.34 * up(u, T.quake, 5.5) * (1 - up(u, 13.6, 14.7)); for (const [t, k, l] of [[T.lamps, 0.25, 0.25], ...T.bolts.map((b) => [b, 0.4, 0.22]), [K[1], 0.75, 0.4], [K[2], 0.5, 0.35], [K[3], 0.6, 0.35], [T.wall[0], 0.4, 0.3], [T.boom, 1, 0.55]]) if (u >= t) o.quake += k * Math.exp(-(u - t) / l); o.quake = Math.min(1, o.quake) * (u < T.end ? 1 : 0);
    // the two big blows: it sticks; the wall is home. The trunk goes up for the roar and stays up till it is under. The light out of the ground; the blade of light through the crack
    for (const [t, k] of [[K[1], 0.8], [T.boom, 1]]) if (u >= t && u < t + 3) o.blow = Math.max(o.blow, k * Math.exp(-(u - t) / 0.42)); o.trunk = up(u, T.roar[0] - 0.35, T.roar[0] + 0.15); o.shaft = u < T.bolts[0] ? 0 : (0.22 * o.bolts / 4 + 0.78 * up(u, K[0] + 0.1, K[0] + 1.2)) * (1 - o.plate); o.blade = up(u, T.wall[0] + 0.12, T.wall[0] + 1.5) * (1 - 0.94 * up(u, T.boom + 1.6, T.end + 0.6));
    o.red = up(u, T.bolts[0], K[0]) * 0.5 + 0.5 * up(u, ...T.wall); o.smoke = u < T.wall[0] ? 0.16 * up(u, T.bolts[0], K[1]) : 0.16 + 0.84 * up(u, T.wall[0], T.wall[1] + 1.2) - 0.55 * up(u, 21, 40) - 0.15 * up(u, 40, 70);
  } else if (V.on) { const k = q / IN.sink, s = V.a[0] >= 1 ? q + IN.sink + IN.plate * (V.a[1] > 0 ? 1 : 0) : q; o.m = V.a[0] + (1 - V.a[0]) * S(k); o.plate = V.a[0] >= 1 && V.a[1] > 0 ? 1 : up(s, IN.sink, IN.sink + IN.plate); o.wall = V.a[1] + (1 - V.a[1]) * heavy((s - IN.sink - IN.plate) / IN.wall); o.hole = o.plate < 1; o.red = 1; o.smoke = 0.3; o.row = 99; }
  else if (V.n) { o.back = q; o.wall = V.a[1] * (1 - S(q / BACK.wall)); o.plate = V.a[0] >= 1 ? 1 - up(q, ...BACK.plate) : 0; o.m = V.a[0] * (1 - S((q - BACK.rise[0]) / (BACK.rise[1] - BACK.rise[0]))); o.hole = o.m > 0 && o.plate < 1; o.red = (1 - up(q, 0, BACK.wall)) + 0.4 * (o.hole ? 1 : 0); o.smoke = 0.3 * (1 - up(q, 0, 5)); o.row = 99; }   // (no drama: the light stays, nothing shakes)
  return o;
}
const heavy = (k) => { k = clamp(k, 0, 1); return S(k ** 1.5); };
// is the machine there to be played, and is the thing busy with itself (rings and handle are stuck fast then)
export const gone = (V, now) => !!V.on || (V.n > 0 && now - V.t < BACK.end && V.a[0] > 0), busy = (V, now) => (V.on ? !!V.wait || now - V.t < lengthOf(V) : gone(V, now)), picture = (V) => !!V.on && shown(V);   // (picture: it stands open, the lock in sight, as long as the way does)
// is machine i of the row (0..5, from the lock's side) alight; Mammoth isn't one of them
export const alive = (P, i) => (P.row >= 99 || P.u < 0 ? 1 : P.u < T.row[0] + i * T.row[1] ? 1 : up(P.u, T.calm[0] + 0.3 + i * 0.32, T.calm[0] + 0.5 + i * 0.32));
export const vault = {
  start,
  // turn: ring i was left with sign v in front; pull: the handle; in: somebody inside comes up to the shut wall; hold: it shuts and somebody is in the way; shut: the handle was pulled again on the right four (`wait`) and nobody is in there
  // (n: which time is meant). Only the lock closes it (his 23 Dec 19:14). The rings stay as they were left; when the way shuts they roll away from the answer
  rule(V, m, t, id = '') {
    const k = m && m.k, go = (on, kind, a) => { V.on = on; V.kind = kind; V.a = a; V.t = t; V.n++; V.wait = kind === 'in' ? t : 0; if (!on) V.r = scatter(V.n); }, now = () => { const p = pose(V, t); return [Math.round(p.m * 1000) / 1000, Math.round(p.wall * 1000) / 1000]; };
    if (k === 'turn') { if (!busy(V, t) && Number.isInteger(m.i) && m.i >= 0 && m.i < RINGS && Number.isInteger(m.v) && m.v >= 0 && m.v < SIGN_N) V.r[m.i] = m.v; }
    else if (k === 'pull') {
      if (busy(V, t) || t - V.bad < 0.9) return;
      if (!right(V.r)) V.bad = t; else if (V.on) { V.wait = t; V.by = id; } else { const near = t - V.last < AGAIN.within; V.last = t; if (!V.cat || t - V.cat > 430) V.cat = t + 2.6; go(1, near ? 'again' : 'show', [0, 0]); }
    }
    else if (k === 'in' && !V.on) go(1, 'in', now()); else if (k === 'hold' && !V.on && m.n === V.n && pose(V, t).wall > 0.03) go(1, 'in', now());
    else if (k === 'shut' && V.on && V.wait && m.n === V.n && t - V.t >= lengthOf(V)) go(0, '', now());
  },
};
// the ground it goes through and the wall that parts (the first room's own metres, x from Mammoth's own middle: places.js MID)
export const PIT = [-0.5, -2.73, 0.5, -1.2], WALL = { w: 0.86, h: 2.02, z: -2.75 };
// in its way when it shuts (the same metres); who comes up to the shut wall from inside
export const inWay = (x, z) => Math.abs(x) < 0.75 && z < -0.95 && z > -3.6, inside = (x, z) => Math.abs(x) < 0.6 && z < -2.8 && z > -4.6;
