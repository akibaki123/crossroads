// The PC room: two rows of five facing each other, red against blue, and the boss's machine on the step at the end, watching. Dark and neon, but somebody's home too.
// Seen from the door: west (his left) is red, places 0 to 4 from the door on; east is blue, 5 to 9. 10 is the one who watches.
import { wins } from './wins.js';
export const ROW = { X: 1.72, DESK: [0.6, 1.28], TOP: 0.74, SCREEN: 0.84, Z: [1.8, 0.9, 0, -0.9, -1.8], END: 2.3 }, BOSS = { z: -3.98, up: 0.17, desk: [-3.56, -2.98], screen: -3.12 };
export const SCONCE = [1.75, -1.75];
export const PULSE = { RED: 1, BLUE: 2, WARM: 3, IDLE: 4, WALL: 5, KEYS_R: 6, KEYS_B: 7, BOSS: 8, WIN: 9 };
export const spots = [...ROW.Z.map((z) => ({ x: -ROW.X, z, yaw: Math.PI / 2, team: 0 })), ...ROW.Z.map((z) => ({ x: ROW.X, z, yaw: -Math.PI / 2, team: 1 })), { x: 0, z: BOSS.z, yaw: 0, team: null, up: BOSS.up }].map((s, n) => ({ ...s, n }));
const uses = {}; for (const s of spots) { // the monitor is what he looks at; the eyes go close to it (out: how far from his chair's middle)
  const up = s.up || 0, d = s.team == null ? BOSS.screen - BOSS.z : ROW.X - ROW.SCREEN, sx = Math.sin(s.yaw), cz = Math.cos(s.yaw), at = [s.x + sx * d, up + 1.03, s.z + cz * d];
  uses[s.n] = { kind: 'play', act: 'pc', pc: s.n, team: s.team, at, stand: [s.x, s.z, up], yaw: s.yaw, size: 0.36, reach: 2.0, chair: 0.48, back: s.team == null ? 0.46 : 0.55, nod: -0.16, eyes: { y: 1.04, out: d - 0.5, to: at, fov: 42 } };
}
export default {
  shape: {
    height: 2.5,
    floor: [{ r: [-2.8, -2.7, 2.8, 3.95] }, { r: [-2.8, -3.0, 2.8, -2.7], y: BOSS.up, y1: 0, along: 'z', steps: 1, top: 2.5 }, { r: [-2.8, -4.74, 2.8, -3.0], y: BOSS.up, top: 2.5 }],
    doors: { in: { at: [2.8, 2.85], face: 'e', w: 0.9, h: 2.02, kind: 'door', color: 0x4a5a4a } },
    solids: [
      [-ROW.DESK[1], -ROW.END, -ROW.DESK[0], ROW.END, 0.76], [ROW.DESK[0], -ROW.END, ROW.DESK[1], ROW.END, 0.76],
      [-0.85, BOSS.desk[0], 0.85, BOSS.desk[1], 0.76 + BOSS.up],
      [-2.8, 3.1, -0.55, 3.95, 0.42],                                       // the couch, under the lamp
      [-0.42, 3.6, 0.02, 3.95, 0.5],                                       // a little table by it
    ],
    rounds: spots.map((s) => [s.x, s.z, 0.2, (s.up || 0) + 0.5]),
  },
  uses, tint: 0x2a1a2c,
  ambient: { lo: [0.105, 0.074, 0.1], hi: [0.1, 0.084, 0.125] },
  lights: [
    ...[1.2, -1.2].flatMap((z) => [{ at: [-1.45, 2.2, z], color: 0xff5a62, power: 1.15, soft: 0.25, size: 0.16, pulse: PULSE.RED }, { at: [1.45, 2.2, z], color: 0x5a92ff, power: 1.3, soft: 0.25, size: 0.16, pulse: PULSE.BLUE }]),
    ...SCONCE.flatMap((z) => [-1, 1].map((s) => ({ at: [s * 2.6, 1.62, z], color: 0xffa050, power: 0.34, soft: 0.1, size: 0.05, pulse: PULSE.WARM, shine: 0.4 }))),       // small warm ones on the walls behind them
    { at: [-0.22, 1.42, 3.72], color: 0xffa856, power: 1.35, soft: 0.06, size: 0.06, pulse: PULSE.WARM },            // the lamp by the couch
    { at: [2.45, 2.2, 3.0], color: 0xffa860, power: 0.8, soft: 0.08, size: 0.05, pulse: PULSE.WARM },               // over the door: he finds it
    { at: [0.62, 1.3 + BOSS.up, -3.35], color: 0xffb870, power: 0.8, soft: 0.05, size: 0.05, pulse: PULSE.WARM },    // the boss's desk lamp
    { at: [0, 1.9, -4.4], color: 0x9a8aff, power: 0.3, soft: 0.3, size: 0.3, pulse: PULSE.WALL, free: 1 },           // what the big screen throws
  ],
  state: () => ({ wins: wins.start() }), rule(s, use, m, who, t) { if (use === 'wall') wins.rule(s.wins, m, t); },
  keep: { use: 'wall', get: (s) => { const top = wins.people(s.wins); return top.length ? { k: 'mine', top } : null; } },
  build: () => import('./build.js'),
};
