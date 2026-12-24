// THE PASSAGE behind Mammoth (arcade.tajna; opened by the code: rooms/arcade/kod.js): straight, narrow, four or five steps, and no light at all. What is behind it is only heard, louder with every step.
// HERE HANGS THE BIG ROOM LATER: the point `dalje` at its end. A line `{ room: '<it>', on: 'prolaz.dalje', by: 'in' }` in map.js and the steel door goes by itself (build.js), and the last step out of the black leads
// straight into it. Its floor is kept free: KEPT.casino in map.js, right behind that point (check.mjs map). While somebody is in the black, looking ahead, the first room is not drawn: that is the moment to
// build and show what comes (house.js builds a room two doors off, so it stands before he gets there).
export const LONG = 3.2, DOOR = { w: 0.94, h: 2.06 };
export default {
  shape: {
    height: 2.2, floor: [{ r: [-0.5, -LONG, 0.5, 0] }], dark: [-0.5, -LONG, 0.5, -0.3],
    doors: { in: { at: [0, 0], face: 's', w: 0.86, h: 2.02, kind: 'door', leaf: false, thick: true }, dalje: { at: [0, -LONG], face: 'n', w: DOOR.w, h: DOOR.h, kind: 'door', leaf: false, thick: true, bricked: true, spill: false } },
    solids: [],
  },
  uses: { vrata: { kind: 'play', leads: 'in', shut: 'dalje', tap: true, act: 'knock', at: [0, 1.45, -LONG + 0.05], stand: [0, -LONG + 0.62], yaw: Math.PI, size: 0.4, reach: 1.25 } },
  ambient: { lo: [0, 0, 0], hi: [0, 0, 0] }, tint: 0x0a0808, lights: [],
  state: () => ({ knock: { t: -99, n: 0 } }), rule(s, use, m, who, t) { if (use === 'vrata' && m && m.k === 'tap' && t - s.knock.t > HATCH.end) { s.knock.t = t; s.knock.n++; } },
  build: () => import('./build.js'),
};
// after a knock: s till the hatch opens, till it shuts, till one may knock again
export const HATCH = { open: 1.5, shut: 5.4, end: 6.2 };
