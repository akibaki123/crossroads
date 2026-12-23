// The cellar corridor under the flats, behind the arcade's far door: every new room hangs on one of its doors (map.js). Free: games, w2, e2, end.
// Along the walls stand the flats' storage stalls (build.js STALLS); where a door leads nowhere yet, one of them stands before it (`games`: the solid with its name goes by itself when a room hangs there).
export const FRONT = 0.8;      // the stalls' slats, metres off the middle
export default {
  shape: {
    height: 2.35,
    floor: [{ r: [-1.1, 0, 1.1, 12.4] }],
    doors: {
      in: { at: [0, 0], face: 'n', w: 1.3, h: 2.05, kind: 'door', color: 0x7a2a22 },
      wc: { at: [-1.1, 1.6], face: 'w', w: 0.85, h: 2.02, kind: 'door', color: 0x3a6a72 },
      hall: { at: [1.1, 4.6], face: 'e', w: 1.6, h: 2.1, kind: 'door', color: 0x7a2a22 },
      games: { at: [-1.1, 7.0], face: 'w', w: 0.95, h: 2.05, kind: 'door', color: 0x5a4a2a },
      w2: { at: [-1.1, 11.2], face: 'w', w: 0.9, h: 2.02, kind: 'door', color: 0x5a4a34 },
      e2: { at: [1.1, 11.2], face: 'e', w: 0.9, h: 2.02, kind: 'door', color: 0x5a4a34 },
      end: { at: [0, 12.4], face: 's', w: 1.0, h: 2.02, kind: 'door', color: 0x4a4a4a, bricked: true, leaf: false },   // (a plain wall to the eye)
    },
    // the stalls: [x0, z0, x1, z1, top, bottom, 'only while this door leads nowhere'] (the last: the chest under the window)
    solids: [[-1.1, 2.3, -FRONT, 6.15], [-1.1, 6.15, -FRONT, 7.85, 2.5, 0, 'games'], [-1.1, 7.85, -FRONT, 10.5], [FRONT, 0.35, 1.1, 3.55], [FRONT, 5.7, 1.1, 10.5], [-0.47, 12.05, 0.47, 12.4, 0.8, 0, 'end']],
  },
  tint: 0x5a4a3a,
  ambient: { lo: [0.13, 0.095, 0.07], hi: [0.15, 0.115, 0.09] },
  // a warm bulb every few steps; the fifth burns in somebody's stall
  lights: [...[1.4, 4.6, 7.9, 11.1].map((z, i) => ({ at: [0, 2.12, z], color: 0xffa850, power: [1.15, 1.3, 1.15, 1.15][i], soft: 0.06, size: 0.05, pulse: i + 1 })), { at: [-0.93, 1.72, 4.35], color: 0xffc070, power: 0.22, far: 2.6, free: true, shine: 0, pulse: 5 }],
  build: () => import('./build.js'),
};
