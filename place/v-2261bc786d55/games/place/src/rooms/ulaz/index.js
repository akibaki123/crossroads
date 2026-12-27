// THE WAY IN (his 27 Dec): a small, tight cloakroom at the foot of the stairs. Coats on the walls, the counter on the right with the bouncer behind it (people/bouncer.js), a red curtain straight ahead (behind it, till the
// club is there, a small lobby: rooms/predsoblje), a lift that is out of order, and on the left, between the coats, an ordinary door: the pinball room's light falls out of it.
import { useAt, boxAt, spot } from '../../kit/frame.js';
import { strips, fences } from '../../kit/uneven.js';
import { uses as radioUses } from './radio.js';
import { radioRule } from '../../sound/radio.js';
const PI = Math.PI;
// the wall, round the room (kit/uneven.js): straight where a door is
export const OUT = [[-0.95, 0], [1.7, 0], [2.4, 0.35], [2.4, 2.95], [1.5, 3.7], [-1.05, 3.7], [-2.45, 2.87], [-2.45, 0.74]];
// THE COUNTER in its own metres, as it always stood in the first room (its middle at -2.43 2.18, whoever buys stands at z 1.4 and looks to +z): everything on it moves with it
export const COUNTER = { x: 0.73, z: 4.02, ry: -PI / 2 }, on = (x, z) => spot(COUNTER, x, z);
export const LIFT = { x: 1.95, z: 3.325, turn: Math.atan2(-0.75, -0.9) };   // (in the slanted wall)
const uses = {}, put = (n, u) => { uses[n] = useAt(COUNTER, { kind: 'play', tap: true, yaw: 0, ...u }); };
put('jar', { act: 'jar', drink: 'joint', at: [-2.1, 1.13, 2.2], stand: [-2.14, 1.45], size: 0.24, reach: 1.7 });
put('bell', { act: 'bell', at: [-2.52, 1.12, 1.95], stand: [-2.52, 1.4], size: 0.3 });
put('gun', { sends: 'gun', act: 'gun', at: [-2.74, 1.07, 2.1], stand: [-2.74, 1.45], size: 0.24, reach: 1.7, when: (s, now, L, all, me) => !all || !all.guests.gun || all.guests.gun === me });   // (guests/: one pistol, on the counter or in a hand)
for (const n in radioUses) uses[n] = useAt(COUNTER, radioUses[n]);
// OTVORENO / ZATVORENO, on the wall behind the counter's far end
export const PLATE = { x: -2.42, z: 2.5, y: 1.72 }; uses.plate = { kind: 'play', tap: true, sends: 'sign', act: 'open', at: [PLATE.x, PLATE.y, PLATE.z], stand: [-0.85, 2.62], yaw: -PI / 2, size: 0.24, reach: 2.1 };
const doors = {
  in: { at: [0, 0], face: 'n', w: 1.15, h: 2.0, kind: 'curtain' },                                          // from the stairs
  levo: { at: [2.4, 1.35], face: 'e', w: 0.95, h: 2.02, kind: 'door', color: 0x4a3a5a },                       // the pinball room
  zavesa: { at: [0.1, 3.7], face: 's', w: 1.7, h: 2.1, kind: 'curtain' },                                    // the red curtain: Mau Mau, the toilets, the red book; later the club
};
export default {
  shape: {
    height: 2.35, floor: strips(OUT), doors, fences: fences(OUT, doors),
    solids: [boxAt(COUNTER, [-3.42, 1.95, -1.42, 2.42, 1.04])],
    rounds: [[...on(-3.02, 1.66), 0.2, 0.62]],
  },
  uses, tint: 0x3a2416,
  ambient: { lo: [0.16, 0.112, 0.085], hi: [0.17, 0.125, 0.1] },
  lights: [
    { at: [-1.42, 1.86, 1.55], color: 0xffa850, power: 1.15, down: 0.12, soft: 0.05, size: 0.06, pulse: 8 },          // over the counter
    { at: [0.95, 2.05, 2.55], color: 0xffa85a, power: 1.15, soft: 0.05, size: 0.06, pulse: 8 },                       // a bulb before the lift and the curtain
    { at: [2.2, 1.0, 1.35], color: 0xa050ff, power: 0.42, soft: 0.25, size: 0.2, far: 3, free: 1, shine: 0 },          // what comes through the door on the left
  ],
  state: () => ({ bell: 0, radio: { on: 0, st: 0, vol: 3 } }),
  rule(s, use, m) { if (radioUses[use]) radioRule(s.radio, radioUses[use].act.slice(2), m); else if (use === 'bell') s.bell++; },
  build: () => import('./build.js'),
};
