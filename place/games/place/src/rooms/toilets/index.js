// The toilets: what a room that plugs in looks like. Two urinals with a fly in each, a chain that flushes.
import { fly, FLY } from './fly.js';
const bowl = (i, x) => ({ kind: 'play', act: 'fly', bowl: i, title: 'MUVA', at: [x, 0.95, -1.5], stand: [x, -0.98], yaw: Math.PI, size: 0.4, eye: 1, aim: [x, 0.62, -1.42] });
export default {
  shape: {
    height: 2.3,
    floor: [{ r: [-1.5, -1.6, 1.5, 1.45] }],
    doors: { in: { at: [-1.5, 0.75], face: 'w', w: 0.85, h: 2.02, kind: 'door', color: 0x3a6a72 } },
    solids: [[-0.72, -1.6, -0.3, -1.28, 1.02, 0.42], [0.18, -1.6, 0.6, -1.28, 1.02, 0.42], [-0.09, -1.6, -0.03, -1.12, 1.35, 0.5], [0.85, -0.45, 1.5, -0.41, 1.95, 0.15], [0.85, -1.6, 0.89, -0.45, 1.95, 0.15], [1.0, -1.6, 1.38, -1.0, 0.42], [-0.75, 1.05, 0.1, 1.45, 0.86, 0.6]],
  },
  // the stall: quick and loud, everybody sees his legs (his 22 Dec 22:33). Only from Loose up: sober it is a door
  uses: { a: bowl(0, -0.51), b: bowl(1, 0.39), stall: { kind: 'play', sick: true, act: 'stall', at: [1.18, 1.1, -0.43], stand: [1.16, 0.02], inside: [1.19, -0.72], yaw: Math.PI, size: 0.36, when: (s, now, L) => L.stage >= 3 }, chain: { kind: 'play', tap: true, act: 'flush', at: [-0.06, 1.62, -1.5], stand: [-0.06, -0.95], yaw: Math.PI, size: 0.17, reach: 1.3 }, dryer: { kind: 'play', tap: true, act: 'dry', at: [1.4, 1.25, 0.75], stand: [1.0, 0.75], yaw: Math.PI / 2, size: 0.3 } },
  tint: 0x8a9a98,
  ambient: { lo: [0.075, 0.085, 0.08], hi: [0.11, 0.13, 0.13] },
  lights: [{ at: [0, 2.2, -0.35], color: 0xe8ffe8, power: 1.25, soft: 0.3, size: 0.12, pulse: 1 }, { at: [-0.32, 1.95, 1.3], color: 0xffd8a0, power: 0.3, soft: 0.1, size: 0.05 }],
  state: fly.start, rule: fly.rule, keep: { use: 'a', get: (s) => (s.best ? { k: 'mine', ...s.best } : null) },
  build: () => import('./build.js'),
};
