// THE LOBBY BEHIND THE RED CURTAIN: only till the club is built (his 27 Dec). What used to hang on the first room's far wall hangs here in the same places: the arch to the card table, the bookcase that is a door
// (gore.js, shelf.js: this room's own metres are theirs), the toilets, the wanted poster.
import { gate } from './gore.js';
import { KLUB } from '../../map.js';
const PI = Math.PI, uses = {};
uses.wanted = { kind: 'play', local: true, act: 'wanted', at: [1.2, 1.62, 0.37], stand: [1.2, 0.95], yaw: PI, size: 0.34 };   // (his own picture, on his own screen: nothing is sent)
uses.knjiga = { kind: 'play', still: true, leads: 'gore', tap: true, act: 'knjiga', at: [3.807, 1.27, 2.5], stand: [3.82, 1.72], yaw: 0, size: 0.085, reach: 1.2, when: (s) => !s.gore.on };   // (one book in the bookcase: it opens it. still: no hint and no dot give it away, E just works)
export default {
  shape: {
    height: 2.4,
    floor: [{ r: [-1.0, 0.35, 4.4, 2.75] }],
    doors: {
      in: { at: [-1.0, 1.55], face: 'w', w: 1.7, h: 2.1, kind: 'curtain', ...(KLUB ? { w: 1.1, kind: 'door', color: 0x4a3a2c } : {}) },   // (?klub: it hangs on the hall's spare door)
      nook: { at: [1.2, 2.75], face: 's', w: 2.5, h: 2.12, kind: 'open' },
      wc: { at: [4.4, 0.95], face: 'e', w: 0.8, h: 2.02, kind: 'door', color: 0x3a6a72 },
      gore: { at: [3.95, 2.75], face: 's', w: 0.85, h: 2.05, kind: 'door', leaf: false, thick: true, bricked: true },          // up to the cosy room, behind the bookcase (gore.js, shelf.js)
    },
    solids: [], apart: [[3.15, 1.6, 4.4, 2.75]],                        // where the bookcase swings: no guest stands there
  },
  uses, tint: 0x3a1c16,
  ambient: { lo: [0.1, 0.066, 0.055], hi: [0.12, 0.085, 0.08] },
  lights: [
    { at: [2.9, 1.92, 1.0], color: 0xffa24a, power: 1.0, down: 0.1, soft: 0.05, size: 0.06, pulse: 8 },
    { at: [0.1, 1.92, 1.35], color: 0xffa850, power: 0.8, down: 0.1, soft: 0.05, size: 0.06, pulse: 8 },
  ],
  state: () => ({ gore: gate.start() }),
  rule(s, use, m, id, t) { if (use === 'knjiga') gate.rule(s.gore, m, t); },
  build: () => import('./build.js'),
};
