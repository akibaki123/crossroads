// The big town board's wooden frame, on the snow where one comes out of the ice slot: two posts, a frame, a little roof, a lamp under it. What is painted on it hangs in it from outside: ../map/index.js.
import { S, G0, turn } from './lib.js';
// metres: the middle of its foot, which way it looks, the picture (w, h) and how high its lower edge is, how far before the middle the picture hangs
export const MAP_BOARD = { at: [-21.8, G0 * S, 18.05], yaw: -1.592, w: 4.2, h: 2.3625, y: 0.74, z: 0.075 };
export function buildMapBoard(c) {
  const B = MAP_BOARD, P = c.pile('things'), u = (v) => v / S, x = u(B.at[0]), z = u(B.at[2]), W = u(B.w), H = u(B.h), Y = u(B.y), top = Y + H, wood = { m: 'planks' };
  P.at(x, G0, z, B.yaw);
  for (const s of [-1, 1]) { P.box(0.3, top + 0.62, 0.3, '#5a3a22', s * (W / 2 + 0.29), 0, -0.03, wood); P.rock(0.42, '#eef4fb', s * (W / 2 + 0.3), 0.06, 0.12, { m: 'snow', sy: 0.45 }); P.box(0.18, H + 0.02, 0.24, '#8a5a30', s * (W / 2 + 0.07), Y - 0.01, 0.02, wood); }
  P.box(W + 0.3, H + 0.3, 0.1, '#4a2e1a', 0, Y - 0.15, -0.02, wood); P.box(W + 0.32, 0.17, 0.26, '#8a5a30', 0, Y - 0.17, 0.02, wood); P.box(W + 0.32, 0.17, 0.26, '#8a5a30', 0, top, 0.02, wood);
  // the roof, snow on it, the lamp that hangs out over the picture
  P.box(W + 1.5, 0.12, 1.15, '#7a3a2a', 0, top + 0.62, 0.12, { ...wood, rx: 0.16 }); P.box(W + 1.42, 0.13, 0.98, '#f2f7fc', 0, top + 0.735, 0.08, { m: 'snow', rx: 0.16 });
  P.rod([0, top + 0.6, 0.1], [0, top + 0.56, 0.86], 0.045, '#2d2a34', { m: 'metal' }, 6); P.cyl(0.1, 0.42, 0.24, '#2d6a58', 0, top + 0.3, 0.86, { m: 'metal' }, 12); P.ico(0.15, '#ffe2a0', 0, top + 0.3, 0.86, { glow: true }, 1); c.halo && c.halo(...((q) => [q.x, q.y, q.z])(P.world(0, top + 0.28, 0.95)), '#ffc870', 1.1);
  for (const s of [-1, 0, 1]) { const q = P.world(s * W * 0.32, top - 0.4, 1.3); c.lamp(q.x, q.y, q.z, '#ffd08a', 0.6, 6); } { const f = P.world(0, 0.2, 1.8); c.lamp(f.x, f.y + 1, f.z, '#ffd08a', 0.5, 6); }
  P.end();
  c.col.box(...turn(x, z, B.yaw, 0, 0), W + 1.0, 0.6, B.yaw, -2, G0 + top + 0.7);
  return { ...B, foot: B.at };
}
