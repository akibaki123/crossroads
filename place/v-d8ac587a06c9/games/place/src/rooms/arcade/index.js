// The arcade: seven machines along the wall, the counter, a carpet, too many posters.
const ROW = ['overwound', 'high-tide', 'knock-on', 'mammoth', 'magnetar', 'noon', 'elsewhere'], X = [-3.2, -2.18, -1.14, 0, 1.14, 2.18, 3.2], Z = -1.98;
import { MACHINES } from '../../kit/machine-list.js';
import { punch } from './punch.js';
import { shake } from './shake.js';
import * as box from './bokser.js';
import { uses as radioUses } from './radio.js';
import { gate } from './gore.js';
import { vault, gone } from './kod.js';
import { padUse } from './pad-use.js';
import { radioRule } from '../../sound/radio.js';
export const row = ROW.map((id, i) => ({ id, x: X[i], z: Z, pulse: i + 1 }));
const uses = {}; for (const m of row) uses[m.id] = { kind: 'machine', game: m.id, title: MACHINES[m.id].title, at: [m.x, 1.2, m.z], stand: [m.x, m.z + 1.03], yaw: Math.PI, size: 0.62, reach: 2.3, hands: { w: m.id === 'mammoth' ? 0.37 : 0.32 }, pulse: m.pulse };
uses.next = { kind: 'play', shut: 'next', tap: true, act: 'knock', at: [-4.35, 1.2, -0.75], stand: [-3.9, -0.75], yaw: -Math.PI / 2, size: 0.6 };
// the fridge: E opens it (it falls shut by itself), then its two shelves can be taken from. FRIDGE s open after the last hand in it
export const FRIDGE = 7, FRIDGE_AT = [-1.11, 2.28];   // (it stands at the end of the bar)
 const open = (s, now) => s.fridge > 0 && now - s.fridge < FRIDGE;
uses.fridge = { kind: 'play', tap: true, act: 'fridge', at: [-1.11, 1.05, 2.04], stand: [-1.14, 1.36], yaw: 0, size: 0.45, reach: 1.6, when: (s, now) => !open(s, now) };
uses.beer = { kind: 'play', tap: true, act: 'take', drink: 'beer', at: [-1.11, 1.24, 2.16], stand: [-1.14, 1.36], yaw: 0, size: 0.36, reach: 1.6, when: open };
uses.rakija = { kind: 'play', tap: true, act: 'take', drink: 'rakija', at: [-1.11, 0.58, 2.16], stand: [-1.14, 1.36], yaw: 0, size: 0.36, reach: 1.6, when: open };
uses.jar = { kind: 'play', tap: true, act: 'jar', drink: 'joint', at: [-2.1, 1.13, 2.2], stand: [-2.14, 1.45], yaw: 0, size: 0.24, reach: 1.7 };
uses.wanted = { kind: 'play', local: true, act: 'wanted', at: [-4.38, 1.62, 2.31], stand: [-3.86, 2.2], yaw: -Math.PI / 2, size: 0.34 };   // (his own picture, on his own screen: nothing is sent)
uses.bell = { kind: 'play', tap: true, act: 'bell', at: [-2.52, 1.12, 1.95], stand: [-2.52, 1.4], yaw: 0, size: 0.3 };
uses.gun = { kind: 'play', tap: true, sends: 'gun', act: 'gun', at: [-2.74, 1.07, 2.1], stand: [-2.74, 1.45], yaw: 0, size: 0.24, reach: 1.7, when: (s, now, L, all, me) => !all || !all.guests.gun || all.guests.gun === me };   // (guests/: one pistol, on the counter or in a hand)
uses.plate = { kind: 'play', tap: true, sends: 'sign', act: 'open', at: [-4.33, 1.5, 0.56], stand: [-3.8, 0.56], yaw: -Math.PI / 2, size: 0.24 };
uses.slika = { kind: 'play', still: true, tap: true, act: 'slika', at: [4.38, 1.5, -1.05], stand: [3.72, -1.02], yaw: Math.PI / 2, size: 0.34, when: (s) => !!s.slika };   // (the framed picture by the hall's doors, crooked: SLIKA below)
uses.sef = padUse;   // (hanging straight it opens: what is behind it, kod.js, sef.js)
uses.mammoth.when = (s, now) => !gone(s.kod, now);   // (while it is in the ground it isn't there)
uses.knjiga = { kind: 'play', still: true, leads: 'gore', tap: true, act: 'knjiga', at: [3.807, 1.27, 2.5], stand: [3.82, 1.72], yaw: 0, size: 0.085, reach: 1.2, when: (s) => !s.gore.on };   // (one book in the bookcase: it opens it. still: no hint and no dot give it away, E just works)
uses.bokser = box.use; Object.assign(uses, radioUses);
// how hard a blow has to be to put the picture crooked, and by how much
const SLIKA = { FROM: 300, TILT: 0.1 }, crooked = (s, n) => { if (!s.slika && !s.kod.on) s.slika = (n % 2 ? 1 : -1) * SLIKA.TILT; };
export default {
  shape: {
    height: 2.5,
    floor: [{ r: [-4.4, -2.75, 4.4, 2.75] }],
    doors: {
      in: { at: [-4.4, 1.35], face: 'w', w: 1.15, h: 2.0, kind: 'curtain' },
      next: { at: [-4.4, -0.75], face: 'w', w: 0.9, h: 2.02, kind: 'door', color: 0x4a5a4a, hinge: -1 },   // down to the PCs (its leaf lies against the wall beside the steps: the room is open before him)
      nook: { at: [1.2, 2.75], face: 's', w: 2.5, h: 2.12, kind: 'open' },
      wc: { at: [-3.92, 2.75], face: 's', w: 0.8, h: 2.02, kind: 'door', color: 0x3a6a72 },         // behind the bar: the toilets
      hall: { at: [4.4, 0.45], face: 'e', w: 1.7, h: 2.1, kind: 'door', double: true, color: 0x7a2a22, glass: [0xffb866, 0xd87a5a] },   // two leaves with ribbed glass: the hall's light from here, this room's from there
      gore: { at: [3.95, 2.75], face: 's', w: 0.85, h: 2.05, kind: 'door', leaf: false, thick: true, bricked: true },          // up to the cosy room, behind the bookcase (gore.js, shelf.js)
      tajna: { at: [0, -2.75], face: 'n', w: 0.86, h: 2.02, kind: 'door', leaf: false, thick: true, bricked: true, hidden: true },   // behind Mammoth. Nothing of it is to be seen (`hidden`: the wall is whole) till the code opens it (kod.js, look.js)
    },
    solids: [
      ...row.map((m) => [m.x - (m.id === 'mammoth' ? 0.37 : 0.32), Z - 0.68, m.x + (m.id === 'mammoth' ? 0.37 : 0.32), Z + 0.67, 1.06, 0.58, undefined, m.id]),
      ...row.map((m) => [m.x - (m.id === 'mammoth' ? 0.39 : 0.34), Z - 0.68, m.x + (m.id === 'mammoth' ? 0.39 : 0.34), Z - 0.5, 1.85, 0.6, undefined, m.id]),
      [-3.42, 1.95, -1.42, 2.42, 1.04],                       // the counter
      [-3.42, 2.58, -1.22, 2.75, 2.2],                        // the shelf behind it
      box.solid,
      [-1.385, 2.05, -0.835, 2.75, 1.7],                          // the drinks fridge
    ],
    apart: [[3.15, 1.6, 4.4, 2.75]],                        // where the bookcase swings: no guest stands there
    rounds: [[-3.02, 1.66, 0.2, 0.62]],
  },
  uses, tint: 0x3a1c16,
  ambient: { lo: [0.11, 0.075, 0.062], hi: [0.13, 0.1, 0.105] },
  lights: [
    ...row.map((m) => ({ at: [m.x, 1.5, Z - 0.3], color: MACHINES[m.id].glow, power: m.id === 'mammoth' ? 0.62 : 0.42, soft: 0.22, size: 0.13, pulse: m.pulse, far: 4.2, free: 1 })),
    { at: [-1.62, 1.9, 1.95], color: 0xffa850, power: 1.05, down: 0.12, soft: 0.05, size: 0.06, pulse: 8 },    // over the counter
    { at: [2.9, 1.98, 0.9], color: 0xffa24a, power: 1.05, down: 0.1, soft: 0.05, size: 0.06, pulse: 8 },          // over the way to the doors
    { at: [-0.65, 1.98, 0.85], color: 0xffa24a, power: 1.05, down: 0.1, soft: 0.05, size: 0.06, pulse: 8 },
    { at: [FRIDGE_AT[0], 1.1, 1.84], color: 0xa8e0ff, power: 0.2, soft: 0.2, size: 0.15, pulse: 9, far: 3, free: 1 },         // the fridge
    { at: [4.28, 1.45, 0.45], color: 0xffb060, power: 0.34, soft: 0.3, size: 0.2, far: 3.2, free: 1, shine: 0.3 },   // the hall behind the glass of its doors
    box.lamp,
  ],
  state: () => ({ fridge: 0, bell: 0, knock: { next: 0 }, bokser: punch.start(), shake: shake.start(), radio: { on: 0, st: 0, vol: 3 }, slika: 0, gore: gate.start(), kod: vault.start() }),
  rule(s, use, m, id, t) { if (use === 'bokser') { punch.rule(s.bokser, m, id, t); const L = s.bokser.last; if (L && L.t === t && L.id === id && L.v >= SLIKA.FROM) crooked(s, L.v); } else if (m.k === 'shake') { if (shake.rule(s.shake, use, m, id, t) && s.shake.n % 3 === 0) crooked(s, s.shake.n); } else if (use === 'slika') s.slika = 0; else if (use === 'knjiga') gate.rule(s.gore, m, t); else if (use === 'sef') vault.rule(s.kod, m, t, id); else if (radioUses[use]) radioRule(s.radio, radioUses[use].act.slice(2), m); else if (use === 'bell') s.bell++; else if (use === 'fridge' || use === 'beer' || use === 'rakija') s.fridge = t; else if (s.knock[use] != null) s.knock[use]++; },
  keep: { use: 'bokser', get: (s) => { const top = punch.people(s.bokser); return top.length ? { k: 'mine', top } : null; } },   // the punch records each browser remembers
  build: () => import('./build.js'),
};
