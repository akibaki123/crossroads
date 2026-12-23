// WHERE THE REMOTE LIES when nobody has it: by every place somebody lies or sits, one step from the way in too. at: x y z of the room, turned by a; from: where one stands to pick it up. The state says which (rule.js `at`):
// whoever puts it down leaves it at the one nearest to him.
import { DOWN, HIGH, SOFA, BERTH, ROUND, NEST, TABLES } from '../pieces.js';
export const SPOTS = [
  { at: [SOFA.x1 - 0.08, SOFA.y + SOFA.seat + 0.222, 1.04], a: 0.28, from: [1.0, 0.45] },              // the arm of the deep sofa
  { at: [-2.36, HIGH.y + HIGH.seat + 0.062, 2.94], a: 0.35, from: [-0.8, 2.85] },              // on the high sofa, between the two who lie there
  { at: [2.76, BERTH.y + 0.2, 0.42], a: -0.4, from: [2.3, -0.1] },                         // the berth's edge
  { at: [ROUND.x - 0.42, ROUND.y + 0.335, ROUND.z + 0.12], a: 0.9, from: [ROUND.x - 0.7, ROUND.z + 0.7] },   // the round cushion
  { at: [NEST[0] + 1.06, DOWN.ring + 0.058, NEST[1] + 1.06], a: 0.8, from: [NEST[0] + 1.35, NEST[1] + 1.4] },   // the corner of the hollow
  { at: [TABLES[1].at[0] + 0.02, DOWN.ring + 0.012, TABLES[1].at[1] + 1.0], a: 2.2, from: [-1.7, -1.4] },  // on the rug by the second table
  { at: [SOFA.x0 + 0.62, SOFA.y + SOFA.seat + 0.062, 1.02], a: 2.8, from: [-1.7, 0.5] },            // the deep sofa's other end, where the ride's people wake
];
export const nearest = (x, z) => { let b = 0, d = 1e9; SPOTS.forEach((q, i) => { const e = Math.min(Math.hypot(q.at[0] - x, q.at[2] - z), Math.hypot(q.from[0] - x, q.from[1] - z)); if (e < d) { d = e; b = i; } }); return b; };
