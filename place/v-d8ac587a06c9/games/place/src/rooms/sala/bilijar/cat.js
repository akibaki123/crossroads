// THE CAT RUINS IT (his 24 Dec 01:10: "have cut really come in here sometime and fuck up all the balls and take a shit on table and leave and ruin the game for everyone lol so they have to restart. just random
// event that can happen 1:3"). Pure. rule.js says in which game and after which shot; from there it is a sum of the balls as they lay and a seed: plan() where she is at every moment, Raid the balls with her among them,
// the same on every page. The house's own cat (src/charm/cat.js) does it: play.js lends her this way for as long as it lasts.
import { A, B, R, DT, Table } from './physics.js';
export const CAT = { ODDS: 1 / 3, FROM: 3, TO: 11, IN: 1.7, HOP: 0.5, V: 2.3, RUN: 7.4, SQUAT: 2.5, DIG: 0.9, SMUG: 0.8, OUT: 1.7, BODY: 0.085, POO: 0.066 };   // one game in three; after the so-manieth shot; s; m/s and m of running about; m
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), hyp = (x, z) => Math.sqrt(x * x + z * z), ON = [-A - 0.02, 0.1], OFF = [-A - 0.46, 0.1];   // where she jumps up and down again: the side by the hall's door
// does she come in this game, and after which shot: from the moment it was racked (everybody has the same one). 0: not in this one
export function comes(seed, odds = CAT.ODDS) { let s = (Math.abs(Math.floor(seed)) * 48271 + 11) % 2147483647; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; r(); r(); return r() < odds ? CAT.FROM + Math.floor(r() * (CAT.TO - CAT.FROM + 1)) : 0; }
// her way over the cloth: from ball to ball, the nearest she hasn't been at; then to a free spot near the middle. { L: [[x, z, how far from the start]], t: the moments, sec, poo: [x, z] }
export function plan(P, seed = 1) {
  let s = (seed * 7919 + 3) % 2147483647; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, L = [[...ON, 0]], add = (x, z) => { const p = L[L.length - 1], X = clamp(x, -A + 0.1, A - 0.1), Z = clamp(z, -B + 0.12, B - 0.12), d = hyp(X - p[0], Z - p[1]); if (d > 0.05) L.push([X, Z, p[2] + d]); };
  const todo = P.map((p) => p && p.slice()).filter(Boolean), end = () => L[L.length - 1]; let n = 0; while (end()[2] < CAT.RUN - 0.8 && n++ < 40) { const [x, z] = end(); let b = -1, m = 9; todo.forEach((q, i) => { const d = hyp(q[0] - x, q[1] - z); if (d > 0.12 && d < m) { m = d; b = i; } }); if (b < 0 || n % 3 === 0) add((rnd() * 2 - 1) * A, (rnd() * 2 - 1) * B); else { const q = todo.splice(b, 1)[0]; add(q[0] + (q[0] - x) / m * 0.2, q[1] + (q[1] - z) / m * 0.2); } }
  const poo = [(rnd() - 0.5) * 0.36, (rnd() < 0.5 ? -1 : 1) * (0.16 + rnd() * 0.3)], y = rnd() * 6.283, dir = [Math.sin(y), Math.cos(y)]; add(poo[0] - dir[0] * 0.3, poo[1] - dir[1] * 0.3); { const q = [poo[0] + dir[0] * 0.16, poo[1] + dir[1] * 0.16]; add(...q); }
  const run = end()[2] / CAT.V, t0 = CAT.IN + CAT.HOP, t1 = t0 + run, t2 = t1 + CAT.SQUAT, t3 = t2 + CAT.DIG, t4 = t3 + CAT.SMUG, stop = end().slice(0, 2), back = hyp(stop[0] - ON[0], stop[1] - ON[1]) / CAT.V, t5 = t4 + back, t6 = t5 + CAT.HOP;
  return { L, stop, poo: [stop[0] - dir[0] * 0.19, stop[1] - dir[1] * 0.19], yaw: Math.atan2(dir[0], dir[1]), t: [CAT.IN, t0, t1, t2, t3, t4, t5, t6], sec: t6 + CAT.OUT, plop: t1 + CAT.SQUAT * 0.62 };
}
// where she is on the table t s after she set out: { k: 'in' | 'up' | 'run' | 'squat' | 'dig' | 'smug' | 'back' | 'down' | 'out', x, z, u: 0..1 of that piece, far: m run so far }; the floor (in, out) is play.js's
export function catAt(W, t) {
  const [a, b, c, d, e, f, g, h] = W.t, on = (m) => { const L = W.L; let i = 1; while (i < L.length - 1 && L[i][2] < m) i++; const p = L[i - 1], q = L[i], k = clamp((m - p[2]) / Math.max(1e-6, q[2] - p[2]), 0, 1); return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; }, mid = (p, q, u) => [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u], o = (k, p, u, far = 0) => ({ k, x: p[0], z: p[1], u, far });
  if (t < a) return o('in', OFF, t / a); if (t < b) { const u = (t - a) / (b - a); return o('up', mid(OFF, ON, u), u); }
  if (t < c) { const m = (t - b) * CAT.V, p = [0, 0]; for (let i = -2; i <= 2; i++) { const q = on(m + i * 0.07); p[0] += q[0] / 5; p[1] += q[1] / 5; } return o('run', p, (t - b) / (c - b), m); }   // (the corners cut)
  if (t < d) return o('squat', W.stop, (t - c) / (d - c)); if (t < e) return o('dig', W.stop, (t - d) / (e - d)); if (t < f) return o('smug', W.stop, (t - e) / (f - e)); if (t < g) return o('back', mid(W.stop, ON, (t - f) / (g - f)), (t - f) / (g - f), (t - f) * CAT.V);
  if (t < h) { const u = (t - g) / (h - g); return o('down', mid(ON, OFF, u), u); } return o('out', OFF, clamp((t - h) / CAT.OUT, 0, 1));
}
// the balls with her among them. Runs like a shot (physics.js Table): step() until it is over
export class Raid extends Table {
  constructor(P, seed) { super(P); this.W = plan(P, seed); this.moving = true; this.p = null; this.hits = 0; }
  // something round and heavy at (x, z), going (vx, vz): whatever lies in it is sent off
  shove(x, z, vx, vz, rad, e) { for (let i = 0; i < 16; i++) { const b = this.b[i]; if (!b.on) continue; let dx = b.x - x, dz = b.z - z; const d2 = dx * dx + dz * dz, D = rad + R; if (d2 >= D * D - 1e-8) continue; const d = Math.sqrt(d2) || 1e-6; dx /= d; dz /= d; const vn = (b.vx - vx) * dx + (b.vz - vz) * dz; b.x = x + dx * D; b.z = z + dz * D; if (vn < 0) { b.vx -= (1 + e) * vn * dx; b.vz -= (1 + e) * vn * dz; b.go = true; if (vn < -0.05) { this.hits++; this.ev.push([this.t, 'paw', -vn, b.x, b.z]); } } else b.go = true; } }
  step() {
    const t = this.t + DT; super.step(); this.t = t; const c = catAt(this.W, t), on = c.k !== 'in' && c.k !== 'up' && c.k !== 'down' && c.k !== 'out';
    if (on) { const p = this.p || [c.x, c.z], vx = (c.x - p[0]) / DT, vz = (c.z - p[1]) / DT, v = hyp(vx, vz); let nx = Math.sin(this.W.yaw), nz = Math.cos(this.W.yaw); if (v > 0.2) { nx = vx / v; nz = vz / v; } this.shove(c.x, c.z, vx, vz, CAT.BODY, 0.55); this.shove(c.x + nx * 0.16, c.z + nz * 0.16, vx, vz, CAT.BODY * 0.8, 0.75); this.p = [c.x, c.z]; } else this.p = null;
    if (t > this.W.plop) this.shove(this.W.poo[0], this.W.poo[1], 0, 0, CAT.POO, 0.2);
    this.moving = t < this.W.sec || (t < this.W.sec + 8 && this.b.some((b) => b.on && b.go)); return this.moving;
  }
}
