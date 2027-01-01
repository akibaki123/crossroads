// The PC room (27 Dec, plan/nova): low, dark, warm, uneven. Five steps up from the pinballs and a padded door; two curved desks, red against blue, five inside each curve and the screens back to back,
// so nobody sees a rival's screen; the boss one step up under the big screen; a sofa by the door to watch from; a cockpit that stands switched off.
// EVERY PLACE IN THE ROOM IS HERE, measured from AT and OUT: move a thing here and its picture, what stops him and what the check looks at move with it.
// The room's own frame: metres, y up, +x = east (the way in), +z = south; 0 0 is about the middle. Its floor stands UP above the door `in`: the steps are the room's own.
// Red is +z (seats 0 to 4, west to east), blue -z (5 to 9, west to east), 10 the boss. Walls are not the floor's boxes: they are OUT, drawn by decor.js and stopped at by `fences`.
import { powered } from './power.js';
import { wins } from './wins.js';
import { GAMES } from '../../door/games.js';
const theirs = Object.values(GAMES).find((G) => G.room && !G.soon); export const own = theirs ? await import('./' + theirs.room) : null;   // (a game that isn't ours, with files of its own here: only if it is in the list)
const PI = Math.PI;
export const UP = 0.85, HIGH = 2.45;   // the floor over the door `in`; the ceiling over the floor
// the walls, counterclockwise from over the door (the plan's outline, the door's side made straight). The way out is between the last point and the first
export const OUT = [[4.95, -0.45], [4.64, -2.8], [4.33, -3.25], [3.75, -3.58], [3.46, -3.59], [2.65, -3.3], [1.51, -3.67], [-0.26, -3.76], [-1.58, -3.52], [-3.74, -2.91], [-4.27, -2.53], [-4.69, -2.01], [-4.92, -1.47], [-5.03, -0.8], [-4.99, 0.18],
  [-4.37, 3.37], [-3.89, 3.94], [-3.2, 4.34], [-2.37, 4.55], [-1.34, 4.6], [0.39, 4.44], [1.95, 3.7], [3.04, 3.67], [3.74, 3.45], [4.33, 3.01], [4.68, 2.14], [4.95, 0.65]];
export const STEPS = { n: 5, x0: 4.95, x1: 6.55, z0: -0.45, z1: 0.65 };   // the five steps up: from the door `in` (x1) to the padded door (x0)
export const PADDED = { x: 4.95, hinge: -0.42, w: 1.04, h: 2.05 };
export const ROW = { R: 2.12, TOP: 0.74, D: 0.9, IN: 2.56, OUT: 3.3, ENDS: 57 * PI / 180, TH: [-47.3, -23.67, 0, 23.67, 47.3].map((a) => a * PI / 180), CAGE: [2.7, 3.16], CY: 1.9 };   // chairs' and desks' radii about the curve's middle; how far the screen stands from the chair's middle; the hanging cage
export const DESKS = [{ team: 0, cx: -1.45, cz: 4.05, s: -1 }, { team: 1, cx: 0.1, cz: -3.25, s: 1 }];   // each curve's middle; s: which way (in z) its people face
export const polar = (d, R, a) => [d.cx + R * Math.sin(a), d.cz + d.s * R * Math.cos(a)];   // the spot on a desk's curve: a from the middle of the row, + toward the east
export const BOSS = { x: -3.95, z: -0.55, up: 0.17, d: 0.86, pod: [-4.8, -1.5, -3.25, 0.45], desk: [-3.53, -1.4, -2.95, 0.3] };
export const SCREEN = { x: -4.66, z: -0.55, w: 2.6, h: 0.95, y: 1.92 };
export const SOFA = { x: 2.45, z: 1.3, r: [0.62, 1.12], a: [-55 * PI / 180, 95 * PI / 180], seats: [8 * PI / 180, 58 * PI / 180], up: [2.45, 1.3], h: 0.42 };
export const LAMP = { x: 4.05, z: 2.55 };      // the one warm lamp, a floor lamp by the sofa
export const COCKPIT = { x: 3.5, z: -2.35, yaw: 3 * PI / 4 };
export const PULSE = { RED: 1, BLUE: 2, WARM: 3, IDLE: 4, WALL: 5, KEYS_R: 6, KEYS_B: 7, BOSS: 8, WIN: 9 };
export const spots = [...DESKS.flatMap((D) => ROW.TH.map((a) => { const [x, z] = polar(D, ROW.R, a); return { x, z, yaw: Math.atan2(Math.sin(a), D.s * Math.cos(a)), team: D.team, up: UP, d: ROW.D, a, desk: D }; })),
  { x: BOSS.x, z: BOSS.z, yaw: PI / 2, team: null, up: UP + BOSS.up, d: BOSS.d }].map((s, n) => ({ ...s, n }));
const uses = {}; for (const s of spots) { // the monitor is what he looks at; the eyes go close to it (out: how far from his chair's middle; eyes.to's height counts from the floor under him, at's from the door's)
  const at = [s.x + Math.sin(s.yaw) * s.d, s.up + 1.03, s.z + Math.cos(s.yaw) * s.d];
  uses[s.n] = { kind: 'play', act: 'pc', pc: s.n, team: s.team, at, stand: [s.x, s.z, s.up], yaw: s.yaw, size: 0.36, reach: 2.0, chair: 0.48, back: s.team == null ? 0.46 : 0.55, nod: -0.16, eyes: { y: 1.04, out: s.d - 0.5, to: [at[0], 1.03, at[2]], fov: 42 } };
}
// two places on the sofa: he sits back and watches the big screen
SOFA.seats.forEach((a, i) => {
  const r = 0.86, x = SOFA.x + r * Math.cos(a), z = SOFA.z + r * Math.sin(a), yaw = Math.atan2(SCREEN.x - x, SCREEN.z - z), at = [x - Math.cos(a) * 0.3, UP + 0.55, z - Math.sin(a) * 0.3];
  uses['sofa' + i] = { kind: 'play', act: 'sit', sofa: i, at, stand: [x, z, UP], yaw, size: 0.42, reach: 2.0, chair: SOFA.h, nod: -0.05, up: SOFA.up, eyes: { y: 1.12, out: 0.06, to: [SCREEN.x, SCREEN.y - 0.25, SCREEN.z], fov: 58 } };
});

// ---- what stops him: straight pieces [x0, z0, x1, z1, nx, nz (the side he may be on), both, top]
const fence = (a, b, to, top) => { let nx = b[1] - a[1], nz = a[0] - b[0]; const m = Math.hypot(nx, nz); nx /= m; nz /= m; if ((to[0] - (a[0] + b[0]) / 2) * nx + (to[1] - (a[1] + b[1]) / 2) * nz < 0) { nx = -nx; nz = -nz; } return [a[0], a[1], b[0], b[1], nx, nz, 0, top]; };
const inside = (x, z) => { let c = false; for (let i = 0, j = OUT.length - 1; i < OUT.length; j = i++) { const a = OUT[i], b = OUT[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
export const inRoomOutline = inside;
export const wallFences = () => OUT.slice(1).map((b, i) => { const a = OUT[i], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; let nx = b[1] - a[1], nz = a[0] - b[0]; const L = Math.hypot(nx, nz); nx /= L; nz /= L; const s = inside(m[0] + nx * 0.05, m[1] + nz * 0.05) ? 1 : -1; return [a[0], a[1], b[0], b[1], nx * s, nz * s, 0]; });
// a curved piece of furniture between radii R0 and R1 (at(R, angle) its points): its two faces and its two ends
export const arcFences = (at, R0, R1, a0, a1, n, top) => { const F = [], mid = at((R0 + R1) / 2, (a0 + a1) / 2); for (let i = 0; i < n; i++) { const p = a0 + (a1 - a0) * i / n, q = a0 + (a1 - a0) * (i + 1) / n; for (const [R, out] of [[R0, -1], [R1, 1]]) { const A = at(R, p), B = at(R, q), c = at(R + out, (p + q) / 2); F.push(fence(A, B, c, top)); } } for (const [a, o] of [[a0, -0.3], [a1, 0.3]]) F.push(fence(at(R0, a), at(R1, a), at((R0 + R1) / 2, a + o), top)); return F; };
export const sofaAt = (R, a) => [SOFA.x + R * Math.cos(a), SOFA.z + R * Math.sin(a)];
const fences = [...wallFences(),
  ...DESKS.flatMap((D) => arcFences((R, a) => polar(D, R, a), ROW.IN, ROW.OUT, -ROW.ENDS, ROW.ENDS, 8, UP + 0.76)),
  ...arcFences(sofaAt, SOFA.r[0], SOFA.r[1], SOFA.a[0], SOFA.a[1], 7, UP + 0.8)];

const lamp = (x, z, y, color, power, pulse, o = {}) => ({ at: [x, UP + y, z], color, power, pulse, soft: 0.1, size: 0.06, ...o });
const room = {
  shape: {
    height: HIGH,
    floor: [{ r: [BOSS.pod[0], BOSS.pod[1], BOSS.pod[2], BOSS.pod[3]], y: UP + BOSS.up, top: UP + HIGH }, { r: [-5.1, -3.85, STEPS.x0, 4.68], y: UP, top: UP + HIGH },
      { r: [STEPS.x0, STEPS.z0, STEPS.x1, STEPS.z1], y: UP, y1: 0, along: 'x', steps: STEPS.n, top: UP + HIGH - 0.2 }],
    doors: { in: { at: [STEPS.x1, (STEPS.z0 + STEPS.z1) / 2], face: 'e', w: 0.9, h: 2.02, kind: 'open', color: 0x4a1a20 } },   // (nothing at the foot of the steps: the padded door at their head is the door, and it is this room's)
    fences,
    solids: [[BOSS.desk[0], BOSS.desk[1], BOSS.desk[2], BOSS.desk[3], UP + BOSS.up + 0.76, UP]],
    rounds: [...spots.map((s) => [s.x, s.z, 0.2, s.up + 0.5]), [LAMP.x, LAMP.z, 0.2, UP + 0.4], [COCKPIT.x, COCKPIT.z, 0.34, UP + 0.6], [COCKPIT.x + 0.5, COCKPIT.z - 0.5, 0.36, UP + 1.0]],
  },
  uses, tint: 0x24182a,
  gapOut: 8000,   // (house.js: ten seated people are most of the draws here)
  ambient: { lo: [0.19, 0.134, 0.162], hi: [0.185, 0.146, 0.188] },
  lights: [
    ...[[-2.55, 1.6], [-0.35, 1.6]].map(([x, z]) => lamp(x, z, 2.1, 0xff5a62, 1.0, PULSE.RED, { soft: 0.25, size: 0.16 })),
    ...[[-1.0, -0.8], [1.2, -0.8]].map(([x, z]) => lamp(x, z, 2.1, 0x5a92ff, 1.15, PULSE.BLUE, { soft: 0.25, size: 0.16 })),
    lamp(-1.45, 3.7, 2.0, 0xff4a52, 0.45, PULSE.RED), lamp(0.1, -2.9, 2.0, 0x4a80ff, 0.5, PULSE.BLUE),   // in the huddles
    lamp(LAMP.x - 0.12, LAMP.z - 0.12, 1.36, 0xffa856, 1.6, PULSE.WARM, { size: 0.07 }),                    // the warm lamp
    lamp(-3.2, -1.15, BOSS.up + 1.24, 0xffb870, 0.6, PULSE.WARM, { soft: 0.05, size: 0.05 }),                // the boss's desk lamp
    lamp(5.7, 0.1, 2.1, 0xffa860, 0.6, PULSE.WARM, { shine: 0 }),                                          // over the steps
    lamp(-4.35, SCREEN.z, 1.9, 0x9a8aff, 0.35, PULSE.WALL, { soft: 0.3, size: 0.3, free: 1 }),              // what the big screen throws
    // what the idle screens throw on the chairs, and a little warm light in the back half: nothing of the room is plain black
    ...spots.slice(0, 10).map((s) => lamp(s.x + Math.sin(s.yaw) * (s.d - 0.3), s.z + Math.cos(s.yaw) * (s.d - 0.3), 1.2, s.team ? 0x86a8ff : 0xff8aa0, 0.3, PULSE.IDLE, { soft: 0.2, size: 0.1, far: 1.7, free: 1, shine: 0 })),
    ...[[-2.9, -1.9], [-3.6, 2.4], [-0.4, -2.3], [-1.9, 2.3], [2.6, -2.2], [2.2, 3.0]].map(([x, z]) => lamp(x, z, 2.2, 0xd89a78, 0.5, PULSE.IDLE, { soft: 0.3, size: 0.2, far: 3.2, free: 1, shine: 0 })),
    lamp(6.35, 0.1, -0.2, 0xa060ff, 0.55, PULSE.IDLE, { far: 3, free: 1, shine: 0 }),   // the pinball room's violet, on the lowest steps
    lamp(2.3, -3.05, 1.6, 0xffa050, 0.3, PULSE.WARM, { shine: 0.3 }), lamp(-3.55, 3.25, 1.6, 0xffa050, 0.28, PULSE.WARM, { shine: 0.3 }), lamp(3.0, 3.25, 1.6, 0xffa050, 0.28, PULSE.WARM, { shine: 0.3 }), lamp(-3.5, -2.5, 1.6, 0xffa050, 0.28, PULSE.WARM, { shine: 0.3 }),   // small ones on the wood
  ],
  state: () => ({ wins: wins.start() }), rule(s, use, m, who, t) { if (use === 'wall') wins.rule(s.wins, m, t); },
  keep: { use: 'wall', get: (s) => { const top = wins.people(s.wins); return top.length ? { k: 'mine', top } : null; } },
  build: () => import('./build.js'),
};
export default powered(room);   // (a button on every PC, on or off for everybody: power.js, boot.js)
