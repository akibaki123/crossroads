// THE PINBALL ROOM (his 27 Dec): the pinballs in one curved row, the coin machines round it, big and dark with lights in it. Where everything stands: places.js. What is still a dummy: dummies.js.
import { MACHINES } from '../../kit/machine-list.js';
import { useAt, boxAt, lampAt, turned, spot } from '../../kit/frame.js';
import { strips, fences } from '../../kit/uneven.js';
import { PINS, NEW, BOXER, FRIDGE_STANDS, DUMMIES, OUT } from './places.js';
import { punch } from './punch.js';
import { shake } from './shake.js';
import * as box from './bokser.js';
import { TINT, PULSE0 } from './dummies.js';
import { vault, gone } from './kod.js';
import { padUse } from './pad-use.js';
import { COIN, coinOf } from './coin/list.js';
const PI = Math.PI, T = (q) => ({ x: q.x, z: q.z, ry: q.turn });
export const row = PINS.map((m, i) => ({ ...m, pulse: i + 1 }));   // (row[3] is Mammoth: look.js, wild.js)
const uses = {}, wide = (id) => (id === 'mammoth' ? 0.37 : 0.32); for (const m of row) uses[m.id] = { ...useAt(T(m), { kind: 'machine', game: m.id, title: MACHINES[m.id].title, at: [0, 1.2, 0], stand: [0, 1.03], yaw: PI, size: 0.62, reach: 2.3, hands: { w: m.id === 'mammoth' ? 0.37 : 0.32 }, pulse: m.pulse }) };
uses.next = { kind: 'play', shut: 'next', tap: true, act: 'knock', at: [9.35, 1.2, 2.13], stand: [8.9, 2.13], yaw: PI / 2, size: 0.6 };
// the fridge: E opens it (it falls shut by itself), then its two shelves can be taken from. FRIDGE s open after the last hand in it. Its own metres: its middle at 0 0, its door toward -z
export const FRIDGE = 7, COOL = { x: FRIDGE_STANDS.x, z: FRIDGE_STANDS.z, ry: FRIDGE_STANDS.turn + PI }, FRIDGE_AT = [COOL.x, COOL.z];
const open = (s, now) => s.fridge > 0 && now - s.fridge < FRIDGE, cool = (u) => useAt(COOL, { kind: 'play', tap: true, stand: [-0.03, -0.92], yaw: 0, reach: 1.6, ...u });
uses.fridge = cool({ act: 'fridge', at: [0, 1.05, -0.24], size: 0.45, when: (s, now) => !open(s, now) });
uses.beer = cool({ act: 'take', drink: 'beer', at: [0, 1.24, -0.12], size: 0.36, when: open });
uses.rakija = cool({ act: 'take', drink: 'rakija', at: [0, 0.58, -0.12], size: 0.36, when: open });
uses.slika = { kind: 'play', still: true, tap: true, act: 'slika', at: [9.38, 1.5, 3.05], stand: [8.72, 3.08], yaw: PI / 2, size: 0.34, when: (s) => !!s.slika };   // (the framed picture between the PCs' door and the steel ball, crooked: SLIKA below)
uses.sef = padUse;   // (hanging straight it opens: what is behind it, kod.js, sef.js)
uses.mammoth.when = (s, now) => !gone(s.kod, now);   // (while it is in the ground it isn't there)
export const RING = { x: BOXER.x, z: BOXER.z, ry: BOXER.turn + PI };   // (BOKSER's own metres: its front toward -z)
uses.bokser = useAt(RING, box.use);
for (const C of COIN) for (const n in C.uses) uses[n] = useAt(T(DUMMIES[C.id]), C.uses[n]);   // (the coin machines one plays: coin/list.js)
// what stands slanted: fences round it for whoever walks, small boxes in it for light and bullets
const slant = [
  ...row.filter((m) => m.id !== 'mammoth').flatMap((m) => [turned(T(m), [-0.32, -0.68, 0.32, 0.67, 1.06, 0.58, undefined, m.id]), turned(T(m), [-0.34, -0.68, 0.34, -0.5, 1.85, 0.6, undefined, m.id])]),
  turned(T(NEW), [-NEW.w / 2, -NEW.d / 2, NEW.w / 2, NEW.d / 2, 1.1]), turned(RING, box.solid), turned(T(DUMMIES.claw), [-0.5, -0.5, 0.5, 0.5, DUMMIES.claw.h]),
];
const doors = {
  in: { at: [-4.2, 1.21], face: 'w', w: 0.95, h: 2.02, kind: 'door', color: 0x4a3a5a },                                   // from the cloakroom
  next: { at: [9.4, 2.13], face: 'e', w: 0.9, h: 2.02, kind: 'door', color: 0x4a5a4a },                                  // the PCs
  hall: { at: [3.41, 8.9], face: 's', w: 1.7, h: 2.1, kind: 'door', double: true, color: 0x7a2a22, glass: [0xffb866, 0xd87a5a] },   // two leaves with ribbed glass: the hall's light from here, this room's from there
  tajna: { at: [0, -2.75], face: 'n', w: 0.86, h: 2.02, kind: 'door', leaf: false, thick: true, bricked: true, hidden: true },   // behind Mammoth. Nothing of it is to be seen (`hidden`: the wall is whole) till the code opens it (kod.js, look.js)
};
const front = (q, y, out, o) => { const p = spot(T(q), 0, out); return { at: [p[0], y, p[1]], ...o }; };
// how hard a blow has to be to put the picture crooked, and by how much
const SLIKA = { FROM: 300, TILT: 0.1 }, crooked = (s, n) => { if (!s.slika && !s.kod.on) s.slika = (n % 2 ? 1 : -1) * SLIKA.TILT; };
export default {
  shape: {
    height: 2.5, floor: strips(OUT), doors,
    fences: [...fences(OUT, doors), ...slant.flatMap((q) => q.fences)],
    solids: [
      [-wide('mammoth'), -2.66, wide('mammoth'), -1.31, 1.06, 0.58, undefined, 'mammoth'], [-0.39, -2.66, 0.39, -2.48, 1.85, 0.6, undefined, 'mammoth'],
      boxAt(COOL, [-0.275, -0.23, 0.275, 0.25, 1.7]),
      ...Object.entries(DUMMIES).filter(([n, q]) => q.w && n !== 'claw').map(([, q]) => boxAt(T(q), [-q.w / 2, -q.d / 2, q.w / 2, q.d / 2, q.h])),
      ...slant.flatMap((q) => q.solids),
    ],
    rounds: [[DUMMIES.light.x, DUMMIES.light.z, DUMMIES.light.r, DUMMIES.light.h]],
  },
  uses, tint: 0x3a1c16,
  ambient: { lo: [0.27, 0.2, 0.31], hi: [0.32, 0.26, 0.4] },
  lights: [
    ...row.map((m) => front(m, 1.5, -0.3, { color: MACHINES[m.id].glow, power: m.id === 'mammoth' ? 0.62 : 0.46, soft: 0.22, size: 0.13, pulse: m.pulse, far: 4.2, free: 1 })),
    { at: [1.6, 1.98, 0.75], color: 0xffa24a, power: 0.95, down: 0.1, soft: 0.05, size: 0.06, pulse: 8 },             // the three hung lamps: before the row, by the door, before the shooting
    { at: [-2.75, 1.98, 1.2], color: 0xffa24a, power: 1.0, down: 0.1, soft: 0.05, size: 0.06, pulse: 8 },
    { at: [3.6, 1.98, 6.2], color: 0xffa24a, power: 0.95, down: 0.1, soft: 0.05, size: 0.06, pulse: 8 },
    // tubes of coloured light on the ceiling (build.js), a lamp or two under each
    { at: [6.2, 2.3, 3.4], color: 0x9a6cff, power: 1.7, soft: 0.2, size: 0.05, far: 8, shine: 0.4 }, { at: [8.2, 2.3, 3.0], color: 0x9a6cff, power: 1.1, soft: 0.2, size: 0.05, far: 7, shine: 0 },
    { at: [-3.0, 2.3, 4.4], color: 0xff5ab0, power: 1.3, soft: 0.2, size: 0.05, far: 7, shine: 0.4 }, { at: [-0.5, 2.3, 6.0], color: 0xff5ab0, power: 1.4, soft: 0.2, size: 0.05, far: 7, shine: 0 },
    { at: [7.6, 2.3, 0.8], color: 0x5a9aff, power: 1.1, soft: 0.2, size: 0.05, far: 6, shine: 0.3 },
    { at: [7.4, 2.3, 6.4], color: 0x40d8c0, power: 1.5, soft: 0.2, size: 0.05, far: 7, shine: 0.4 },
    { at: [2.4, 2.3, 3.2], color: 0xb070ff, power: 0.9, soft: 0.2, size: 0.05, far: 7, shine: 0 },
    lampAt(COOL, { at: [0, 1.1, -0.44], color: 0xa8e0ff, power: 0.2, soft: 0.2, size: 0.15, pulse: 9, far: 3, free: 1, shine: 0 }),         // the fridge
    { at: [3.41, 1.45, 8.78], color: 0xffb060, power: 0.34, soft: 0.3, size: 0.2, far: 3.2, free: 1, shine: 0 },   // the hall behind the glass of its doors
    lampAt(RING, box.lamp),
    // each placeholder's own colour, on the floor and on itself (dummies.js)
    ...Object.entries(TINT).map(([n, color], i) => { const q = DUMMIES[n]; return { at: front(q, 0.85, (q.d || q.r * 2) / 2 + 0.3, {}).at, color, power: 0.55, soft: 0.3, size: 0.1, far: 2.6, free: 1, shine: 0.3, pulse: PULSE0 + i }; }),
    // the light under the back half's ceiling (the lines along the tops of its walls: build.js)
    ...[[-3.3, 2.6, 0xff4aa8], [-3.2, 6.6, 0xff4aa8], [0, 6.8, 0xc060ff], [4.6, 8.2, 0x40d8c0], [8.6, 7.4, 0x40d8c0], [8.7, 3.6, 0x4a8aff], [2.2, 1.6, 0x8a5cff], [5.0, 3.6, 0x8a5cff]].map(([x, z, color]) => ({ at: [x, 2.22, z], color, power: 0.6, soft: 0.2, size: 0.05, far: 3.6, free: 1, shine: 0 })),
  ],
  state: () => ({ fridge: 0, knock: { next: 0 }, bokser: punch.start(), shake: shake.start(), slika: 0, kod: vault.start(), ...Object.fromEntries(COIN.map((C) => [C.id, C.start()])) }),
  rule(s, use, m, id, t) { const C = coinOf(use); if (C) { C.rule(s[C.id], m, id, t, use); return; } if (use === 'bokser' && m.k === 'mine' && m.coin) for (const q of COIN) if (m.coin[q.id]) q.rule(s[q.id], { ...m.coin[q.id], k: 'mine' }, id, t, q.id); if (use === 'bokser') { punch.rule(s.bokser, m, id, t); const L = s.bokser.last; if (L && L.t === t && L.id === id && L.v >= SLIKA.FROM) crooked(s, L.v); } else if (m.k === 'shake') { if (shake.rule(s.shake, use, m, id, t) && s.shake.n % 3 === 0) crooked(s, s.shake.n); } else if (use === 'slika') s.slika = 0; else if (use === 'sef') vault.rule(s.kod, m, t, id); else if (use === 'fridge' || use === 'beer' || use === 'rakija') s.fridge = t; else if (s.knock[use] != null) s.knock[use]++; },
  keep: { use: 'bokser', get: (s) => { const top = punch.people(s.bokser), coin = {}; for (const C of COIN) { const v = C.keep && C.keep(s[C.id]); if (v) coin[C.id] = v; } const any = Object.keys(coin).length; return top.length || any ? { k: 'mine', top, ...(any ? { coin } : {}) } : null; } },   // the punch records each browser remembers, and the coin machines' with them
  build: () => import('./build.js'),
};
