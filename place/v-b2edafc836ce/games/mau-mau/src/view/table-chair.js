// The white plastic garden chair every yard in the Balkans has, in the seat frame (+z toward the table, the
// seat's top at y = SEAT_Y = 0.45, the backrest's front face at about z = -0.215 = CHAIR_BACK_Z in rig.js).
// A moulded seat with slots and a rolled front lip, four splayed legs with a stretcher each way, two
// curved back posts, and a SLATTED back: five horizontal slats with gaps, curved round the sitter, a thick
// rolled top rail. One merged geometry, shared by every chair (people.js scales it sideways for a wide sitter).
// Same outer size as the chair it replaces (bodies.js chairGeo), so nobody sits differently: seat 0.46 x 0.44,
// back from y 0.46 to 0.93, curved panel's width 0.45.
// (the looks round, 22 Dec: moulded, not stacked: a thin dished shell with a rolled lip and slots cut through it, legs of one tapering section, every slat and
// the top rail one bent surface; the same outer size, and an arm hung over its back still finds it: grips, moves.js CHAIR_BACK_Z)
import * as THREE from 'three';
import { Mesher, markShared } from './gfx.js';
import { bar } from './room/joints.js';
import { mouldedSeat, plasticLeg } from './room/seats.js';

let CHAIR = null;

export function gardenChair(seatY = 0.45) {
  if (CHAIR) return CHAIR;
  const m = new Mesher(), y = seatY, W = { color: 0xeeece3, color2: 0xffffff, grad: 0, mat: 'plastic' }, R = 0.42, cz = 0.19;    // the back is an arc of a circle of radius 0.42 whose centre is 0.19 ahead
  mouldedSeat(m, { w: 0.45, d: 0.445, y });
  for (const s of [-1, 1]) { plasticLeg(m, [s * 0.19, y - 0.03, 0.18], [s * 0.224, 0.008, 0.206], 0.029, 0.021); plasticLeg(m, [s * 0.2, y - 0.03, -0.188], [s * 0.236, 0.008, -0.215], 0.029, 0.021); }
  for (const [a, b] of [[[-0.21, 0.17, 0.2], [0.21, 0.17, 0.2]], [[-0.22, 0.17, -0.207], [0.22, 0.17, -0.207]], [[-0.21, 0.17, 0.2], [-0.215, 0.17, -0.2]], [[0.21, 0.17, 0.2], [0.215, 0.17, -0.2]]]) m.rod(a, b, 0.0105, { ...W, seg: 7 });
  const at = (a, h) => [Math.sin(a) * R, y + h, cz - Math.cos(a) * R - h * 0.09];
  for (let i = 0; i < 5; i++) { const h = 0.125 + i * 0.081; bar(m, (t) => at((t - 0.5) * 1.1, h), 0.0245, 0.0075, W, { n: 9, seg: 6, side: [0, 1, 0], sq: 0.8 }); }                                // five slats
  for (const s of [-1, 1]) bar(m, (t) => { const p = at(s * 0.545, -0.02 + t * 0.505); return [p[0], p[1], p[2] + 0.01 * (1 - t)]; }, 0.024, 0.018, W, { n: 7, seg: 9 });                       // two posts
  bar(m, (t) => { const p = at((t - 0.5) * 1.12, 0.488); p[1] += 0.012 * Math.sin(t * Math.PI); return p; }, 0.0225, 0.019, { ...W, color: 0xf8f6ee }, { n: 14, seg: 8, side: [0, 1, 0] });              // the rolled top rail
  for (const a of [-0.28, 0.28]) bar(m, (t) => { const p = at(a, 0.06 + t * 0.42); p[0] *= 1.02; p[2] -= 0.007; return p; }, 0.0125, 0.0065, W, { n: 4, seg: 7, sq: 0.7 });                          // two ribs behind them
  CHAIR = markShared(m.build()); return CHAIR;
}
void THREE;
