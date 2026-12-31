// FLOATING (Akiman, 30 Dec: "walking down the stairs in dark when stairs dont even show is a bit annoying ... or i can float in there"; on "you float": "yes sure"). Once the room has turned to space his feet leave the floor:
// he flies where he looks, up and down as well, and drifts to a stop. No steps, walls or stop round the Earth are left out there; only what he can see is solid (the Earth, the Sun, the planets: he slides over them).
// Curtains open (or a game is begun, or he is out cold): he sinks back to a free spot of the floor. Pure: the check flies it in Node. His own page works it out; where he is goes to the others as ever.
import { push, floorAt, BODY } from '../../plan.js';
import { R, NEAREST, smooth } from './index.js';
import { C } from './trip.js';

export const FLY = {
  SPEED: 3.4, FAST: 8.5,     // m/s: as he goes, and with Shift
  GO: 2.8, DRIFT: 1.5,       // how quickly he gets there, and how quickly he stops (1/s)
  LIFT: 0.8,                 // m/s upward as the floor goes: his feet leave it
  EDGE: 24, END: 30,         // m from the middle: from EDGE on he is held back, at END no further
  HEAD: 1.6, CHEST: 0.9,     // m over his feet: the two points of him that don't go into a ball
  ROOM: 0.3,                 // m kept off a ball's skin
};
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, k) => a + (b - a) * k;

export const flight = () => ({ on: false, sink: null, v: [0, 0, 0], at: [0, 0, 0], slung: 0, home: 0 });
// FAR OUT AND STILL GOING OUTWARD he is carried on to the next level (the lever is pulled for him, for everybody). AT: m from the middle; HOLD: s of going on; TO: where he drifts back in to while the sizes change, over FOR s
export const CARRY = { AT: 19, WARN: 14, HOLD: 1.2, TO: 9, FOR: 6 };
// well: a black hole { x, y, z, core, reach, g, turn, kick, axis } (play.js HOLE), its strength already in g: carries him round and in, faster the nearer; at its middle it throws him out. His keys stay his (he can fly out of it)
function fall(F, dt, w, B) {
  F.slung = Math.max(0, F.slung - dt);
  const p = [w.x - B.x, w.y + FLY.CHEST - B.y, w.z - B.z], d = Math.hypot(...p); if (d >= B.reach || B.g <= 0 || F.slung) return;
  const n = d > 1e-4 ? p.map((v) => v / d) : [1, 0, 0], A = B.axis, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  if (d < B.core) { let t = cross(A, n); const l = Math.hypot(...t) || 1; t = t.map((v) => v / l); for (let i = 0; i < 3; i++) F.v[i] = (n[i] * 0.45 + t[i]) * B.kick / 1.1; F.slung = 1.4; return; }
  // (moved along the spiral, not pushed: a push with his drifting would leave him circling for ever)
  const q = 1 - d / B.reach, k = B.g / 5.5, an = B.turn * 4 * q / (0.5 + 0.5 * d) * k * dt, near = 1 - (0.1 + 0.4 * q) * k * dt / d, c = Math.cos(an), s = Math.sin(an), x = cross(A, p), along = (A[0] * p[0] + A[1] * p[1] + A[2] * p[2]) * (1 - c), to = p.map((v, i) => (v * c + x[i] * s + A[i] * along) * near);
  w.x += to[0] - p[0]; w.y += to[1] - p[1]; w.z += to[2] - p[2];
}
// out of the balls (balls: [x, y, z, r] in the house's metres), and no speed left into them
function solid(w, F, balls) {
  for (let it = 0; it < 2; it++) for (const b of balls) for (const h of [FLY.HEAD, FLY.CHEST]) {
    const dx = w.x - b[0], dy = w.y + h - b[1], dz = w.z - b[2], d = Math.hypot(dx, dy, dz), m = b[3] + FLY.ROOM; if (d >= m) continue;
    const nx = d > 1e-5 ? dx / d : 0, ny = d > 1e-5 ? dy / d : 1, nz = d > 1e-5 ? dz / d : 0; w.x += nx * (m - d); w.y += ny * (m - d); w.z += nz * (m - d);
    const into = F.v[0] * nx + F.v[1] * ny + F.v[2] * nz; if (into < 0) { F.v[0] -= nx * into; F.v[1] -= ny * into; F.v[2] -= nz * into; }
  }
}
// where on the floor he comes down: under him if it is free, never in the wall, the basin's middle or a thing
export function landing(H, r, x, z, yaw) {
  const dx = x - r.x, dz = z - r.z, d = Math.hypot(dx, dz), a = d > 0.05 ? Math.atan2(dz, dx) : Math.atan2(-Math.cos(yaw), -Math.sin(yaw)), q = clamp(d, NEAREST + 0.4, R - 0.6), p = { x: r.x + Math.cos(a) * q, z: r.z + Math.sin(a) * q };
  push(H, p, BODY + 0.04); return { x: p.x, z: p.z, y: floorAt(H, p.x, p.z, false, r.id) ?? r.y };
}
// one step. w: his Walk (x y z yaw pitch are read and set); r: the room; want: is there nothing underfoot; k: { f, r, u: -1..1, fast }; balls: what is solid out there. -> true: he is off the floor (walk.js is not asked)
export function flyStep(F, dt, w, H, r, want, k, balls, well = null) {
  dt = Math.min(dt, 0.1);
  if ((F.on || F.sink) && Math.hypot(w.x - F.at[0], w.y - F.at[1], w.z - F.at[2]) > 0.6) { F.on = false; F.sink = null; }   // (somebody else has moved him: the way home, the ball, a place)
  if (want) {
    if (!F.on) { F.on = true; F.sink = null; F.slung = F.home = 0; F.v = [w.vx || 0, FLY.LIFT, w.vz || 0]; }
    const cp = Math.cos(w.pitch), s = Math.sin(w.yaw), c = Math.cos(w.yaw), m = [s * cp * k.f - c * k.r, Math.sin(w.pitch) * k.f + k.u, c * cp * k.f + s * k.r], l = Math.hypot(...m), top = k.fast ? FLY.FAST : FLY.SPEED;
    if (l > 1) for (let i = 0; i < 3; i++) m[i] /= l;
    const a = (1 - Math.exp(-dt * (l > 0.01 ? FLY.GO : FLY.DRIFT))) * (F.slung ? 0.12 : 1); for (let i = 0; i < 3; i++) F.v[i] += (m[i] * top - F.v[i]) * a;
    if (well) fall(F, dt, w, well);
    if (F.home > 0) { F.home -= dt; const p = [w.x - r.x, w.y + FLY.CHEST - r.y - C[1], w.z - r.z], d = Math.hypot(...p); if (d > CARRY.TO) { const q = Math.min(1, dt * 0.6) * (d - CARRY.TO) / d; w.x -= p[0] * q; w.y -= p[1] * q; w.z -= p[2] * q; } }
    // far out it holds him back, more and more, never with a knock
    { const p = [w.x - r.x, w.y + FLY.CHEST - r.y - C[1], w.z - r.z], d = Math.hypot(...p); if (d > FLY.EDGE) { const out = (F.v[0] * p[0] + F.v[1] * p[1] + F.v[2] * p[2]) / d; if (out > 0) { const q = out * smooth(FLY.EDGE, FLY.END, d); for (let i = 0; i < 3; i++) F.v[i] -= p[i] / d * q; } } }
    w.x += F.v[0] * dt; w.y += F.v[1] * dt; w.z += F.v[2] * dt; solid(w, F, balls);
  } else if (F.on) {   // (the floor is coming back: from wherever he is)
    const to = landing(H, r, w.x, w.z, w.yaw), x0 = w.x - r.x, z0 = w.z - r.z, x1 = to.x - r.x, z1 = to.z - r.z, far = Math.hypot(to.x - w.x, to.y - w.y, to.z - w.z), r0 = Math.hypot(x0, z0), r1 = Math.hypot(x1, z1), a1 = Math.atan2(z1, x1), a0 = r0 > 0.05 ? Math.atan2(z0, x0) : a1;
    F.on = false; F.sink = { t: 0, T: clamp(1.2 + far / 7, 1.3, 4.5), r0, r1, a0, da: Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0)), y0: w.y, y1: to.y, to };
  }
  if (F.sink) {
    const S = F.sink; S.t += dt; const u = Math.min(1, S.t / S.T), h = smooth(0, 0.62, u), a = S.a0 + S.da * h, q = mix(S.r0, S.r1, h);   // (out from over or under the Earth first, then down or up)
    w.x = r.x + Math.cos(a) * q; w.z = r.z + Math.sin(a) * q; w.y = mix(S.y0, S.y1, smooth(0, 1, u)); F.v = [0, 0, 0]; solid(w, F, balls);
    if (u >= 1) { F.sink = null; w.x = S.to.x; w.y = S.to.y; w.z = S.to.z; w.vx = w.vy = w.vz = w.v = 0; w.up = false; return false; }
  }
  if (!F.on && !F.sink) return false;
  F.at = [w.x, w.y, w.z]; w.vx = F.v[0]; w.vz = F.v[2]; w.v = Math.hypot(...F.v); w.vy = 0; w.up = false; w.low = false; w.air = 0; w.landed = 0; return true;
}
