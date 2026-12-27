// The picture one opens, as a use (the room's index.js reads it, in Node too; its look and what it does: sef.js)
const PI = Math.PI;
export const padUse = { kind: 'play', act: 'mamuti', at: [9.38, 1.5, 3.05], stand: [8.7, 3.05], yaw: PI / 2, size: 0.34, eyes: { y: 1.5, out: 0.12, to: [9.45, 1.51, 3.05], fov: 60 }, when: (s) => !s.slika, how: 'k_kod', still: true };   // (still: looked at it says nothing; E just works)
