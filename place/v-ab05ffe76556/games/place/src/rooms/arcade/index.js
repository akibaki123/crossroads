// The arcade: seven machines along the wall, the counter, a carpet, too many posters.
const ROW = ['overwound', 'high-tide', 'knock-on', 'mammoth', 'magnetar', 'noon', 'elsewhere'], X = [-3.2, -2.18, -1.14, 0, 1.14, 2.18, 3.2], Z = -1.98;
import { MACHINES } from '../../kit/machine-list.js';
import { punch } from './punch.js';
import { shake } from './shake.js';
import * as box from './bokser.js';
import { uses as radioUses } from './radio.js';
import { radioRule } from '../../sound/radio.js';
export const row = ROW.map((id, i) => ({ id, x: X[i], z: Z, pulse: i + 1 }));
const uses = {}; for (const m of row) uses[m.id] = { kind: 'machine', game: m.id, title: MACHINES[m.id].title, at: [m.x, 1.2, m.z], stand: [m.x, m.z + 1.03], yaw: Math.PI, size: 0.62, reach: 2.3, hands: { w: m.id === 'mammoth' ? 0.37 : 0.32 }, pulse: m.pulse };
uses.back = { kind: 'play', tap: true, act: 'knock', at: [4.35, 1.2, 0.35], stand: [3.9, 0.35], yaw: Math.PI / 2, size: 0.6 };
uses.next = { kind: 'play', tap: true, act: 'knock', at: [-4.35, 1.2, -0.75], stand: [-3.9, -0.75], yaw: -Math.PI / 2, size: 0.6 };
// the fridge: E opens it (it falls shut by itself), then its two shelves can be taken from. FRIDGE s open after the last hand in it
export const FRIDGE = 7; const open = (s, now) => s.fridge > 0 && now - s.fridge < FRIDGE;
uses.fridge = { kind: 'play', tap: true, act: 'fridge', at: [3.475, 1.05, 2.3], stand: [3.42, 1.62], yaw: 0, size: 0.45, reach: 1.6, when: (s, now) => !open(s, now) };
uses.beer = { kind: 'play', tap: true, act: 'take', drink: 'beer', at: [3.475, 1.24, 2.42], stand: [3.42, 1.62], yaw: 0, size: 0.36, reach: 1.6, when: open };
uses.rakija = { kind: 'play', tap: true, act: 'take', drink: 'rakija', at: [3.475, 0.58, 2.42], stand: [3.42, 1.62], yaw: 0, size: 0.36, reach: 1.6, when: open };
uses.jar = { kind: 'play', tap: true, act: 'jar', drink: 'joint', at: [-1.95, 1.13, 2.2], stand: [-2.0, 1.45], yaw: 0, size: 0.24, reach: 1.7 };
uses.wanted = { kind: 'play', local: true, act: 'wanted', at: [-4.38, 1.62, 2.31], stand: [-3.86, 2.2], yaw: -Math.PI / 2, size: 0.34 };   // (his own picture, on his own screen: nothing is sent)
uses.bell = { kind: 'play', tap: true, act: 'bell', at: [-2.35, 1.12, 1.95], stand: [-2.35, 1.4], yaw: 0, size: 0.3 };
uses.gun = { kind: 'play', tap: true, sends: 'gun', act: 'gun', at: [-2.74, 1.07, 2.1], stand: [-2.74, 1.45], yaw: 0, size: 0.24, reach: 1.7, when: (s, now, L, all, me) => !all || !all.guests.gun || all.guests.gun === me };   // (guests/: one pistol, on the counter or in a hand)
uses.plate = { kind: 'play', tap: true, sends: 'sign', act: 'open', at: [-4.33, 1.5, 0.56], stand: [-3.8, 0.56], yaw: -Math.PI / 2, size: 0.24 };
uses.bokser = box.use; Object.assign(uses, radioUses);
export default {
  shape: {
    height: 2.5,
    floor: [{ r: [-4.4, -2.75, 4.4, 2.75] }],
    doors: {
      in: { at: [-4.4, 1.35], face: 'w', w: 1.15, h: 2.0, kind: 'curtain' },
      next: { at: [-4.4, -0.75], face: 'w', w: 0.9, h: 2.02, kind: 'door', color: 0x4a5a4a },
      nook: { at: [1.2, 2.75], face: 's', w: 2.5, h: 2.12, kind: 'open' },
      back: { at: [4.4, 0.35], face: 'e', w: 0.95, h: 2.02, kind: 'door', color: 0x7a2a22 },
      wc: { at: [4.4, 1.95], face: 'e', w: 0.85, h: 2.02, kind: 'door', color: 0x3a6a72 },
    },
    solids: [
      ...row.map((m) => [m.x - (m.id === 'mammoth' ? 0.37 : 0.32), Z - 0.68, m.x + (m.id === 'mammoth' ? 0.37 : 0.32), Z + 0.67, 1.06, 0.58]),
      ...row.map((m) => [m.x - (m.id === 'mammoth' ? 0.39 : 0.34), Z - 0.68, m.x + (m.id === 'mammoth' ? 0.39 : 0.34), Z - 0.5, 1.85, 0.6]),
      [-3.55, 1.95, -1.35, 2.42, 1.04],                       // the counter
      [-3.55, 2.58, -1.35, 2.75, 2.2],                        // the shelf behind it
      box.solid,
      [3.2, 2.3, 3.75, 2.75, 1.7],                          // the drinks fridge
    ],
    rounds: [[-3.02, 1.66, 0.2, 0.62]],
  },
  uses, tint: 0x3a1c16,
  ambient: { lo: [0.11, 0.075, 0.062], hi: [0.13, 0.1, 0.105] },
  lights: [
    ...row.map((m) => ({ at: [m.x, 1.5, Z - 0.3], color: MACHINES[m.id].glow, power: m.id === 'mammoth' ? 0.62 : 0.42, soft: 0.22, size: 0.13, pulse: m.pulse, far: 4.2, free: 1 })),
    { at: [-1.62, 1.9, 1.95], color: 0xffa850, power: 1.05, down: 0.12, soft: 0.05, size: 0.06, pulse: 8 },    // over the counter
    { at: [2.9, 1.98, 0.9], color: 0xffa24a, power: 1.05, down: 0.1, soft: 0.05, size: 0.06, pulse: 8 },          // over the way to the doors
    { at: [-0.65, 1.98, 0.85], color: 0xffa24a, power: 1.05, down: 0.1, soft: 0.05, size: 0.06, pulse: 8 },
    { at: [3.47, 1.1, 2.1], color: 0xa8e0ff, power: 0.2, soft: 0.2, size: 0.15, pulse: 9, far: 3, free: 1 },         // the fridge
    box.lamp,
  ],
  state: () => ({ fridge: 0, bell: 0, knock: { back: 0, next: 0 }, bokser: punch.start(), shake: shake.start(), radio: { on: 0, st: 0, vol: 3 } }),
  rule(s, use, m, id, t) { if (use === 'bokser') punch.rule(s.bokser, m, id, t); else if (m.k === 'shake') shake.rule(s.shake, use, m, id, t); else if (radioUses[use]) radioRule(s.radio, radioUses[use].act.slice(2), m); else if (use === 'bell') s.bell++; else if (use === 'fridge' || use === 'beer' || use === 'rakija') s.fridge = t; else if (s.knock[use] != null) s.knock[use]++; },
  keep: { use: 'bokser', get: (s) => { const top = punch.people(s.bokser); return top.length ? { k: 'mine', top } : null; } },   // the punch records each browser remembers
  build: () => import('./build.js'),
};
