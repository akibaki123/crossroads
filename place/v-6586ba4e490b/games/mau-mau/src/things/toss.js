// THE COIN TOSS (the table-life round, 21 Dec; his 01:00 "coin make it so you can toss on table heads or tails ... how it lands and how it throws
// decide also. does need too much i just need it to be a thing people can use to decide when something is literally a cointoss situation").
// The engine draws the side (engine.js 'toss': the coin's own stream); this is how the toss looks, the same on every screen and in the host's world:
// one pure path from the event (from, to, side, k) to a pose at any moment. It goes up off his hand turning over and over (7 to 12 half turns), comes
// down on the cloth, flops flat, slides a few cm and wobbles on its rim, faster and lower, till it lies still with the drawn side up. Nothing in it
// is random at play time: `k` (the engine's) picks the turns, the slide and the wobble, so every screen plays the same toss and ends the same way.
// A pose is [x, y, z, qx, qy, qz, qw]: the coin's middle on the even table (src/things/table.js) and its turn (+y up = GLAVA up). Pure: Node runs it.
import { KINDS } from './kinds.js';
import { CLOTH_Y, tableR } from './table.js';

const G = 9.81, PI = Math.PI;
// (seconds: the flop onto its face, the wobble; the wobble's first tilt (rad); how high over his hand it starts; the coin round, 21 Dec: APEX, how high above his
// hand the toss peaks (m), plus APEX_D per metre of the toss's length; TURNS the half turns in the air, from MIN and up to SPAN more (a half turn is a flash:
// at 30 frames a second a half turn is at least 2.5 frames, so each flip is seen: the first path's 7 to 12 were a blur; and the peak at 57 cm went
// up past the far players' faces, where a gold coin was lost against their skin and hair, 0.42 m peaks over the far edge of the cloth and its cards)
export const TOSS = { FLOP: 0.14, WOBBLE: 0.85, TILT0: 0.34, LIFT: 0.26, APEX: 0.42, APEX_D: 0.08, TURNS_MIN: 5, TURNS_SPAN: 3 };
const qMul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const qAxis = (x, y, z, ang) => { const L = Math.hypot(x, y, z) || 1, s = Math.sin(ang / 2); return [x / L * s, y / L * s, z / L * s, Math.cos(ang / 2)]; };
const sm = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
const hashK = (k, salt) => { let h = (Math.imul((k | 0) ^ 0x2c1b3c6d, 0x297a2d39) + salt * 0x68e31da4) >>> 0; h = Math.imul(h ^ (h >>> 15), 0x85ebca6b) >>> 0; h ^= h >>> 13; return (h >>> 0) / 4294967296; };
// where a toss lands, kept on the cloth (a toss is for the table: past the rim it comes down just inside it)
export function tossTarget(to, n) { const TR = tableR(n), r = Math.hypot(to[0], to[2]), lim = TR - 0.05; const k = r > lim ? lim / r : 1; return [to[0] * k, CLOTH_Y, to[2] * k]; }
// the path of one toss. ev: { from, to, side, k, was } (was: the side up when it left his hand; default 'glava'); n: the table's size
export function tossPath(ev, n) {
  const K = KINDS.coin, h2 = K.h / 2, r = K.r, k = ev.k | 0;
  const end = tossTarget(ev.to || [0, CLOTH_Y, 0], n);
  const from = ev.from ? ev.from.slice() : [end[0] * 1.25, CLOTH_Y + 0.2, end[2] * 1.25];
  from[1] += TOSS.LIFT * 0.15;
  // the slide after it lands: along the way it flew, 2 to 6 cm, so it comes down short of where it rests
  let dx = end[0] - from[0], dz = end[2] - from[2]; const dl = Math.hypot(dx, dz);
  if (dl < 1e-4) { const a = hashK(k, 1) * 2 * PI; dx = Math.cos(a); dz = Math.sin(a); } else { dx /= dl; dz /= dl; }
  const slide = 0.02 + 0.04 * hashK(k, 2), land = [end[0] - dx * slide, CLOTH_Y, end[2] - dz * slide];
  // the flight: up to its peak (TOSS.APEX over his hand, a little more for a longer toss) and down onto the cloth
  const hd = Math.hypot(land[0] - from[0], land[2] - from[2]);
  const yLand = CLOTH_Y + r * Math.sin(0.5) + h2 * Math.cos(0.5);   // (it comes down on its rim, half a radian off flat)
  const rise = Math.max(0.2, TOSS.APEX + TOSS.APEX_D * hd), vy = Math.sqrt(2 * G * rise), Tf = Math.min(0.9, (vy + Math.sqrt(Math.max(0, vy * vy - 2 * G * (yLand - from[1])))) / G);
  const vx = (land[0] - from[0]) / Tf, vz = (land[2] - from[2]) / Tf;
  // the turns: about the axis across its flight (horizontal); an odd count of half turns lands it the other side up from how it left his hand
  const ax = [-dz, 0, dx], was = ev.was === 'pismo' ? 1 : 0, want = ev.side === 'pismo' ? 1 : 0;
  let H = TOSS.TURNS_MIN + Math.floor(hashK(k, 3) * TOSS.TURNS_SPAN); if ((H % 2) !== ((was ^ want) & 1)) H++;
  const q0 = was ? qAxis(1, 0, 0, PI) : [0, 0, 0, 1], total = PI * H, spin = total - 0.5;   // (it turns `spin` in the air, the last half radian as it flops)
  const qEnd = qMul(qAxis(ax[0], ax[1], ax[2], total), q0);
  const psi0 = hashK(k, 4) * 2 * PI, prec = 2.2 + 1.4 * hashK(k, 5);   // (the wobble's start and how fast it races)
  const T = Tf + TOSS.FLOP + TOSS.WOBBLE;
  // the wobble's ticks (the rim touching down as it races round: a tick for every half turn of its tilt, faster and fainter till it stops): [{ t, g }]
  const ticks = [], phase = (u) => prec * u + 3.2 * u * u * u;
  for (let j = 1; j / 2 <= phase(1) + 1e-9; j++) { let lo = 0, hi = 1; for (let i = 0; i < 30; i++) { const mid = (lo + hi) / 2; if (phase(mid) * 2 < j) lo = mid; else hi = mid; } ticks.push({ t: Tf + TOSS.FLOP + hi * TOSS.WOBBLE, g: Math.pow(1 - hi, 0.8) }); }
  function pose(t, out = new Array(7)) {
    let q, x, y, z;
    if (t <= Tf) {
      const u = Math.max(0, t); x = from[0] + vx * u; z = from[2] + vz * u; y = from[1] + vy * u - 0.5 * G * u * u;
      q = qMul(qAxis(ax[0], ax[1], ax[2], spin * (u / Tf)), q0);
    } else if (t <= Tf + TOSS.FLOP) {
      const u = (t - Tf) / TOSS.FLOP, a = 0.5 * (1 - sm(u)), hop = 0.006 * Math.sin(u * PI);   // (it hits on its rim and falls flat: the last half radian)
      q = qMul(qAxis(ax[0], ax[1], ax[2], total - a), q0);
      x = land[0] + (end[0] - land[0]) * 0.35 * u; z = land[2] + (end[2] - land[2]) * 0.35 * u;
      y = CLOTH_Y + r * Math.sin(a) + h2 * Math.cos(a) + hop;
    } else {
      const u = Math.min(1, (t - Tf - TOSS.FLOP) / TOSS.WOBBLE), al = TOSS.TILT0 * Math.pow(1 - u, 1.35) * (u >= 1 ? 0 : 1);   // (the wobble: lower and faster till it lies still)
      const psi = psi0 + 2 * PI * (prec * u + 3.2 * u * u * u), w = qAxis(Math.cos(psi), 0, Math.sin(psi), al);
      q = qMul(w, qEnd);
      const v = 0.35 + 0.65 * (1 - Math.pow(1 - u, 2.2)); x = land[0] + (end[0] - land[0]) * v; z = land[2] + (end[2] - land[2]) * v;
      y = CLOTH_Y + r * Math.sin(al) + h2 * Math.cos(al);
    }
    out[0] = x; out[1] = y; out[2] = z; out[3] = q[0]; out[4] = q[1]; out[5] = q[2]; out[6] = q[3]; return out;
  }
  return { T, Tf, land, end, pose, ticks, ax, half: H, side: want ? 'pismo' : 'glava' };
}
// which side a pose shows up (its +y in the world: up = GLAVA)
export function sideOf(p) { const up = 1 - 2 * (p[3] * p[3] + p[5] * p[5]); return up > 0 ? 'glava' : 'pismo'; }
