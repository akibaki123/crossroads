// Billiards in the hall: eight-ball, in the room itself, two at it and the others round them. physics.js the balls · rule.js whose turn, who won · hand.js the mouse, his eyes · stance.js where the cue lies and he
// stands · body.js both hands on it · bot.js who plays for the house · play.js all of it alive · look.js · sound.js.
import { A, B } from './physics.js';
import { WOOD } from './stance.js';
import { start, rule, seatOf } from './rule.js';
export const TOP = 0.8;                                                   // the cloth over the floor
const X = A + WOOD.w, Z = B + WOOD.w, OFF = 0.3, uses = {}, PI = Math.PI;
// six places to walk up to, each twice: two may stand at the same side. Who sits where is the rule's (its `seat`), not the place's
[[-1, -0.6, PI / 2], [-1, 0.6, PI / 2], [1, -0.6, -PI / 2], [1, 0.6, -PI / 2], [0, -1, 0], [0, 1, PI]].forEach(([s, w, yaw], i) => { for (const v of ['a', 'b']) uses[i + v] = { kind: 'play', free: true, act: 'bilijar', at: s ? [s * (X - 0.2), TOP, w] : [0, TOP, w * (Z - 0.25)], stand: s ? [s * (X + OFF), w] : [0, w * (Z + OFF)], yaw, size: 0.62, reach: 2.0, eyes: { y: 1.5, out: 0.13, to: [0, TOP, 0], fov: 62 },
  when: (st, t, L, all, me) => { const S = st.bilijar, two = S.seat[0] && S.seat[1], u = i + v; return (!two || (S.ph === 'over' && !(S.mess && t < S.t)) || seatOf(S, me) >= 0) && !S.seat.some((q) => q && q.u === u && q.id !== me) && (v === 'a' || S.seat.some((q) => q && q.u === i + 'a' && q.id !== me)); } }; });
export const LAMP = 1.63;
// in the table's own frame: the rack of cues and which way it faces; the board on the wall [x, z, facing]
export const RACK = [1.7, -1.65], RACK_RY = -Math.PI / 2, BOARD = [1.67, 2.25, -Math.PI / 2 - 0.34];
export default {
  id: 'bilijar', uses, rule, state: start,
  solids: [[-X, -Z, X, Z, TOP + 0.038, 0.5]], rounds: [[RACK[0], RACK[1], 0.2, 1.5]],
  lights: [...[-0.62, 0.62].map((z) => ({ at: [0, LAMP - 0.02, z], color: 0xffdca8, power: 0.95, down: 0.1, soft: 0.12, size: 0.13, pulse: 10 })), { at: [0, TOP - 0.03, 0], color: 0x7ad090, power: 0.3, soft: 0.5, size: 0.3, pulse: 10, far: 4, free: 1, shine: 0 }],
  build: (kit, T) => import('./play.js').then((m) => m.build(kit, T)),
};
