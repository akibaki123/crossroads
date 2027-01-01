// The way in: a door on the street, nine steps down.
export default {
  shape: {
    height: 2.35,
    floor: [
      { r: [-0.75, -3.9, 0.75, -2.7], y: 1.53, top: 3.75 },
      { r: [-0.75, -2.7, 0.75, 0], y: 1.53, y1: 0, along: 'z', steps: 9, top: 3.75 },
      { r: [-0.75, 0, 0.75, 1.0], y: 0, top: 2.3 },
    ],
    doors: {
      street: { at: [0, -3.9], face: 'n', w: 0.95, h: 2.05, kind: 'door', color: 0x2a3a34, leaf: false },
      down: { at: [0, 1.0], face: 's', w: 1.15, h: 2.0, kind: 'curtain' },
    },
    solids: [],
  },
  start: { at: [0, -3.45], yaw: 0 },
  ambient: { lo: [0.1, 0.085, 0.09], hi: [0.1, 0.1, 0.14] }, tint: 0x3a2c22,
  lights: [
    { at: [0, 3.3, -3.72], color: 0x8ab0ff, power: 0.85, soft: 0.25, size: 0.2, free: 1 },          // (cold light from over the street door)
    { at: [0.62, 2.62, -1.5], color: 0xff4a6a, power: 0.5, soft: 0.2, size: 0.12, pulse: 2 },         // the neon arrow
    { at: [0, 2.08, 0.35], color: 0xffb060, power: 0.85, soft: 0.05, size: 0.05, pulse: 1 },          // a bulb at the bottom
  ],
  build: () => import('./build.js'),
};
