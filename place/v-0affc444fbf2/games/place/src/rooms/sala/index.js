// SALA: the hall for what is played standing, with the hands. Low lamps over each table, dark between them, a bench for who watches. Which tables: tables.js.
import { TABLES } from './tables.js';
import { OUT, DOORS, BENCHES, RIDE, LADDER, RADIATOR, SCONCES, HIGH, LISTA, POLICA } from './places.js';
import * as lista from './lista.js';
import { KLUB } from '../../map.js';
import { gate, frameAt } from '../predsoblje/gore.js';
import { useAt } from '../../kit/frame.js';
import { uses as lobby } from '../predsoblje/index.js';
import { strips, fences } from '../../kit/uneven.js';
import { BENCH, seatsOf } from '../../ride/bench.js';
import { rule as benchRule, start as benchStart } from '../../ride/clock.js';
export const WALL = { wall: ['plaster', 0x6a8a74], dado: ['boards', 0x5a3420, 1.12], rail: 0x3a2214, skirt: 0x241610 };
const turned = (T, x, z) => { const c = [1, 0, -1, 0][T.turn || 0], s = [0, 1, 0, -1][T.turn || 0]; return [T.at[0] + x * c + z * s, T.at[1] - x * s + z * c]; };
const boxed = (T, b) => { const p = turned(T, b[0], b[1]), q = turned(T, b[2], b[3]); return [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1]), ...b.slice(4)]; };
const uses = {}, byUse = new Map();
for (const T of TABLES) for (const n in T.uses) { const u = T.uses[n], s = turned(T, ...u.stand), a = turned(T, u.at[0], u.at[2]), id = T.id + n; byUse.set(id, T); uses[id] = { ...u, table: u.table && T.id, stand: s, at: [a[0], u.at[1], a[1]], yaw: u.yaw + (T.turn || 0) * Math.PI / 2 }; if (u.eyes) { const e = turned(T, u.eyes.to[0], u.eyes.to[2]); uses[id].eyes = { ...u.eyes, to: [e[0], u.eyes.to[1], e[1]] }; } }
uses.lista = { kind: 'play', tap: true, act: 'lista', at: [LISTA.at[0], 1.45, LISTA.at[1]], stand: LISTA.stand, yaw: 0, size: 0.45, reach: 2.0 };
// the benches: E sits one down on any of them, to watch, but only the ride's says so (`still`: no word on the screen; his 27 Dec 21:40). The third, a short one, stands in the corner that no lamp gets to (src/ride/)
Object.assign(uses, seatsOf('zapad', BENCHES.zapad.at, BENCHES.zapad.yaw, BENCH.long, { still: true }), seatsOf('jug', BENCHES.jug.at, BENCHES.jug.yaw, BENCH.long, { still: true }), seatsOf('k', RIDE.at, RIDE.yaw, BENCH.short, { ride: true }));
for (const n in uses) { const u = uses[n]; if (!u.sits) continue; const x = (TABLES[0].at[0] + TABLES[1].at[0]) / 2, z = (TABLES[0].at[1] + TABLES[1].at[1]) / 2, a = Math.atan2(x - u.stand[0], z - u.stand[1]) - u.yaw; u.gaze = u.ride ? 0.6 : Math.max(-0.95, Math.min(0.95, Math.atan2(Math.sin(a), Math.cos(a)))) * 0.92; }   // (whoever sits down looks at the matches)
// the two shut doors: one can knock
uses.fair = { kind: 'play', shut: 'fair', tap: true, act: 'knock', at: [DOORS.fair.at[0], 1.2, DOORS.fair.at[1]], stand: [DOORS.fair.at[0], DOORS.fair.at[1] - 0.45], yaw: 0, size: 0.6 };
uses.later = { kind: 'play', shut: 'later', tap: true, act: 'knock', at: [DOORS.later.at[0], 1.2, DOORS.later.at[1]], stand: [DOORS.later.at[0] + 0.45, DOORS.later.at[1]], yaw: -Math.PI / 2, size: 0.6 };
// ?klub: behind `later` the bookcase that is a door stands before the cosy room (rooms/predsoblje/gore.js); the same red book, in its place on this wall
if (KLUB) uses.knjiga = useAt(frameAt(DOORS.later), { ...lobby.knjiga, leads: 'later' });
// a bench in the room: what of it is in the way
const back = ({ at: [x, z], yaw }, w) => { const s = Math.sin(yaw), c = Math.cos(yaw), d = BENCH.seat + 0.004, a = [x - s * d - c * w / 2, z - c * d + s * w / 2], b = [x + s * (0.42 - d) + c * w / 2, z + c * (0.42 - d) - s * w / 2]; return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1]), 0.46, 0.4]; };
const owner = (use) => TABLES.find((T) => T.id === use) || byUse.get(use);
export default {
  shape: {
    height: 2.6,
    floor: strips(OUT),
    doors: DOORS,
    fences: fences(OUT, DOORS),
    solids: [
      back(RIDE, BENCH.short),                                                        // the bench in the corner (first: `bench.solid`)
      [LADDER[0], LADDER[1], LADDER[2], LADDER[3], 1.5],                              // the ladder under the lamp that is dead
      back(BENCHES.zapad, BENCH.long), back(BENCHES.jug, BENCH.long),
      [RADIATOR.x - 0.62, RADIATOR.z, RADIATOR.x + 0.62, RADIATOR.z + 0.2, 1.0, 0.1],
      ...(POLICA ? [[POLICA.x, POLICA.z[0], POLICA.x + POLICA.d, POLICA.z[1], 1.5]] : []),
      ...TABLES.flatMap((T) => (T.solids || []).map((b) => boxed(T, b))),
    ],
    rounds: [...TABLES.flatMap((T) => (T.rounds || []).map((q) => [...turned(T, q[0], q[1]), ...q.slice(2)])), [...HIGH.at, HIGH.r, 1.08], ...HIGH.stools.map((q) => [...q, 0.17, 0.76])],
  },
  uses, tint: 0x2a2420,
  ambient: { lo: [0.14, 0.104, 0.085], hi: [0.15, 0.122, 0.11] },
  lights: [
    ...TABLES.flatMap((T) => T.lights.map((l) => ({ ...l, at: [...turned(T, l.at[0], l.at[2])].flatMap((v, i) => (i ? [l.at[1], v] : [v])) }))),
    { at: [HIGH.at[0], 1.86, HIGH.at[1]], color: 0xffb468, power: 1.25, down: 0.12, soft: 0.06, size: 0.07, pulse: 1 },   // over the high table
    ...(POLICA ? [{ at: POLICA.lamp, color: 0xffb060, power: 0.62, soft: 0.08, size: 0.06, pulse: 1 }] : []),   // the little lamp beside the bookcase: it falls on the red book
    // the lamps on the walls, all round the room; by the ride's corner one is dead: so that corner is dark
    ...SCONCES.map(([x, z, a]) => ({ at: [x + Math.sin(a) * 0.2, 1.86, z + Math.cos(a) * 0.2], color: 0xff9a44, power: 0.92, soft: 0.07, size: 0.07, pulse: 1 })),
  ],
  bench: { ...RIDE, solid: 0 },   // for ride/index.js
  state: () => ({ ...Object.fromEntries(TABLES.map((T) => [T.id, T.state ? T.state() : {}])), bench: benchStart(), lista: lista.start(), ...(KLUB ? { gore: gate.start() } : {}) }),
  gone(s, id) { lista.gone(s.lista, id); },   // (somebody has left the house: main.js)
  rule(s, use, m, who, t) { if (use === 'knjiga') { if (s.gore) gate.rule(s.gore, m, t); return; } if (/^k[0-2]$/.test(use)) { benchRule(s.bench, use, m, who, t); return; } if (use === 'sala') { for (const T of TABLES) if (T.rule && m && m[T.id]) T.rule(s[T.id], m[T.id], who, t, T.id); return; } if (use === 'lista') { lista.rule(s.lista, m, who); return; } const T = owner(use); if (!T || !T.rule) return; const was = T.id === 'bilijar' && s.bilijar.ph; T.rule(s[T.id], m, who, t, use); if (T.id === 'bilijar') { if (was === 'p' && s.bilijar.ph === 'over') lista.ended(s.lista); if (m && m.k === 'sit' && s.bilijar.seat.some((q) => q && q.id === who)) lista.sat(s.lista, who); } },
  // what each browser remembers of the hall: every table's own, brought along together
  keep: { use: 'sala', get: (s) => { const o = { k: 'mine' }; let any = false; for (const T of TABLES) { const v = T.keep && T.keep(s[T.id]); if (v) { o[T.id] = v; any = true; } } return any ? o : null; } },
  build: () => import('./build.js'),
};
