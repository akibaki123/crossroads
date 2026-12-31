// The picture one opens, as a use (the room's index.js reads it, in Node too; its look and what it does: sef.js)
const PI = Math.PI;
export const padUse = { kind: 'play', act: 'mamuti', at: [9.38, 1.5, 3.05], stand: [8.84, 3.05], yaw: PI / 2, size: 0.34, eyes: { y: 1.52, out: -0.03, to: [9.45, 1.43, 3.05], fov: 56 }, when: (s) => !s.slika, still: true };   // (still: looked at it says nothing; E just works)
