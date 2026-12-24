// SALA: the hall for what is played standing, with the hands. Low lamps over each table, dark between them, a bench for who watches. Which tables: tables.js.
import { TABLES } from './tables.js';
import { BENCH, seatsOf } from '../../ride/bench.js';
import { rule as benchRule, start as benchStart } from '../../ride/clock.js';
export const WALL = { wall: ['plaster', 0x6a8a74], dado: ['boards', 0x5a3420, 1.12], rail: 0x3a2214, skirt: 0x241610 };
const turned = (T, x, z) => { const c = [1, 0, -1, 0][T.turn || 0], s = [0, 1, 0, -1][T.turn || 0]; return [T.at[0] + x * c + z * s, T.at[1] - x * s + z * c]; };
const boxed = (T, b) => { const p = turned(T, b[0], b[1]), q = turned(T, b[2], b[3]); return [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1]), ...b.slice(4)]; };
const uses = {}, byUse = new Map();
for (const T of TABLES) for (const n in T.uses) { const u = T.uses[n], s = turned(T, ...u.stand), a = turned(T, u.at[0], u.at[2]), id = T.id + n; byUse.set(id, T); uses[id] = { ...u, table: u.table && T.id, stand: s, at: [a[0], u.at[1], a[1]], yaw: u.yaw + (T.turn || 0) * Math.PI / 2 }; }
// the benches: E sits one down on any of them, to watch the table. The third, a short one, stands in the far corner that no lamp gets to (src/ride/)
export const DARK = { at: [11.5, -4.4], from: 0.85, to: 2.75 };   // that corner: from black to the room's own light, metres from it
const HP = Math.PI / 2;
export const SCONCES = [[3.5, -4.396, 0], [5.3, -4.396, 0], [7.9, -4.396, 0], [11.496, -0.6, -HP], [11.496, 2.0, -HP], [8.25, 5.196, Math.PI], [6.25, 5.196, Math.PI], [1.05, 5.196, Math.PI], [0.004, 2.55, HP], [0.004, -1.35, HP], [0.004, -3.6, HP]], DEAD = [10.5, -4.396, 0];   // x, z, which way it faces
const B = BENCH.seat + 0.004, CORNER = [11.5, -3.62];
Object.assign(uses, seatsOf('zapad', [B, 2.55], Math.PI / 2, BENCH.long), seatsOf('jug', [7.25, 5.2 - B], Math.PI, BENCH.long), seatsOf('k', [CORNER[0] - B, CORNER[1]], -Math.PI / 2, BENCH.short, { ride: true }));
for (const n in uses) { const u = uses[n]; if (!u.sits) continue; const [x, z] = TABLES[0].at, a = Math.atan2(x - u.stand[0], z - u.stand[1]) - u.yaw; u.gaze = u.ride ? 0.6 : Math.max(-0.95, Math.min(0.95, Math.atan2(Math.sin(a), Math.cos(a)))) * 0.92; }   // (whoever sits down looks at the match)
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
      [11.08, -4.4, 11.5, -2.9, 0.46, 0.4],                                         // the bench in the corner (first: `bench.solid`)
      [6.42, -4.4, 6.78, -4.04, 2.6],                                              // the pillar
      [9.38, -4.4, 10.06, -3.68, 1.5],                                                // the ladder under the lamp that is dead
      [0, 1.35, 0.42, 3.75, 0.46, 0.4], [6.05, 4.78, 8.45, 5.2, 0.46, 0.4],      // the benches
      [0, -2.35, 0.34, -0.95, 1.0, 0.1],                                             // the radiator
      ...TABLES.flatMap((T) => (T.solids || []).map((b) => boxed(T, b))),
    ],
    rounds: TABLES.flatMap((T) => (T.rounds || []).map((q) => [...turned(T, q[0], q[1]), ...q.slice(2)])),
  },
  uses, tint: 0x2a2420,
  ambient: { lo: [0.1, 0.074, 0.06], hi: [0.105, 0.085, 0.08] },
  lights: [
    ...TABLES.flatMap((T) => T.lights.map((l) => ({ ...l, at: [...turned(T, l.at[0], l.at[2])].flatMap((v, i) => (i ? [l.at[1], v] : [v])) }))),
    // the lamps on the walls, all round the room, 2.6 m from one to the next; where the row along the far wall should end one is dead (DEAD): so that corner is dark
    ...SCONCES.map(([x, z, a]) => ({ at: [x + Math.sin(a) * 0.2, 1.86, z + Math.cos(a) * 0.2], color: 0xff9a44, power: 0.92, soft: 0.07, size: 0.07, pulse: 1 })),
  ],
  bench: { at: [CORNER[0] - B, CORNER[1]], yaw: -HP, solid: 0, dead: DEAD, trap: [10.2, -4.4, 11.5, -2.82], dark: DARK },   // for ride/index.js
  state: () => ({ ...Object.fromEntries(TABLES.map((T) => [T.id, T.state ? T.state() : {}])), bench: benchStart() }),
  rule(s, use, m, who, t) { if (/^k[0-2]$/.test(use)) { benchRule(s.bench, use, m, who, t); return; } if (use === 'sala') { for (const T of TABLES) if (T.rule && m && m[T.id]) T.rule(s[T.id], m[T.id], who, t, T.id); return; } const T = owner(use); if (T && T.rule) T.rule(s[T.id], m, who, t, use); },
  // what each browser remembers of the hall: every table's own, brought along together
  keep: { use: 'sala', get: (s) => { const o = { k: 'mine' }; let any = false; for (const T of TABLES) { const v = T.keep && T.keep(s[T.id]); if (v) { o[T.id] = v; any = true; } } return any ? o : null; } },
  build: () => import('./build.js'),
};
