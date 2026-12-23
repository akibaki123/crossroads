// SALA: the hall for what is played standing, with the hands. Low lamps over each table, dark between them, a bench for who watches. Which tables: tables.js.
import { TABLES } from './tables.js';
const turned = (T, x, z) => { const c = [1, 0, -1, 0][T.turn || 0], s = [0, 1, 0, -1][T.turn || 0]; return [T.at[0] + x * c + z * s, T.at[1] - x * s + z * c]; };
const boxed = (T, b) => { const p = turned(T, b[0], b[1]), q = turned(T, b[2], b[3]); return [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1]), ...b.slice(4)]; };
const uses = {}, byUse = new Map();
for (const T of TABLES) for (const n in T.uses) { const u = T.uses[n], s = turned(T, ...u.stand), a = turned(T, u.at[0], u.at[2]), id = T.id + n; byUse.set(id, T); uses[id] = { ...u, table: u.table && T.id, stand: s, at: [a[0], u.at[1], a[1]], yaw: u.yaw + (T.turn || 0) * Math.PI / 2 }; }
const owner = (use) => TABLES.find((T) => T.id === use) || byUse.get(use);
export default {
  shape: {
    height: 2.6,
    floor: [{ r: [0, -4.4, 11.5, 5.2] }],
    doors: {
      in: { at: [2.1, -4.4], face: 'n', w: 1.7, h: 2.1, kind: 'door' },          // (its leaves: rooms/arcade/index.js `hall`)
      gallery: { at: [5.3, 5.2], face: 's', w: 1.3, h: 2.1, kind: 'door', bricked: true },     // kept for the shooting gallery: a shut roller shutter till then (uskoro.js)
      west: { at: [0, 4.4], face: 'w', w: 0.9, h: 2.05, kind: 'door', bricked: true },          // free: plain wall till a room hangs here
    },
    solids: [
      [6.42, -4.4, 6.78, -4.04, 2.6],                                              // the pillar
      [0, 1.35, 0.42, 3.75, 0.46, 0.4], [6.05, 4.78, 8.45, 5.2, 0.46, 0.4],      // the benches
      [0, -3.9, 0.34, -2.5, 1.0, 0.1],                                               // the radiator
      [10.75, -4.4, 11.5, -3.65, 1.3],                                                // chairs on top of each other
      ...TABLES.flatMap((T) => (T.solids || []).map((b) => boxed(T, b))),
    ],
    rounds: TABLES.flatMap((T) => (T.rounds || []).map((q) => [...turned(T, q[0], q[1]), ...q.slice(2)])),
  },
  uses, tint: 0x2a2420,
  ambient: { lo: [0.1, 0.074, 0.06], hi: [0.105, 0.085, 0.08] },
  lights: [
    ...TABLES.flatMap((T) => T.lights.map((l) => ({ ...l, at: [...turned(T, l.at[0], l.at[2])].flatMap((v, i) => (i ? [l.at[1], v] : [v])) }))),
    // the lamps on the walls: over the benches and by the door
    { at: [0.2, 1.86, 2.55], color: 0xff9a44, power: 0.95, soft: 0.07, size: 0.07, pulse: 1 },
    { at: [7.25, 1.86, 5.0], color: 0xff9a44, power: 0.95, soft: 0.07, size: 0.07, pulse: 1 },
    { at: [0.2, 1.86, -1.35], color: 0xff9a44, power: 0.85, soft: 0.07, size: 0.07, pulse: 1 },
    { at: [11.3, 1.86, 0.4], color: 0xff9a44, power: 0.85, soft: 0.07, size: 0.07, pulse: 1 },
    { at: [9.4, 1.86, -4.2], color: 0xff9a44, power: 0.8, soft: 0.07, size: 0.07, pulse: 1 },
    { at: [3.6, 1.86, -4.2], color: 0xff9a44, power: 0.8, soft: 0.07, size: 0.07, pulse: 1 },
  ],
  state: () => Object.fromEntries(TABLES.map((T) => [T.id, T.state ? T.state() : {}])),
  rule(s, use, m, who, t) { if (use === 'sala') { for (const T of TABLES) if (T.rule && m && m[T.id]) T.rule(s[T.id], m[T.id], who, t, T.id); return; } const T = owner(use); if (T && T.rule) T.rule(s[T.id], m, who, t, use); },
  // what each browser remembers of the hall: every table's own, brought along together
  keep: { use: 'sala', get: (s) => { const o = { k: 'mine' }; let any = false; for (const T of TABLES) { const v = T.keep && T.keep(s[T.id]); if (v) { o[T.id] = v; any = true; } } return any ? o : null; } },
  build: () => import('./build.js'),
};
