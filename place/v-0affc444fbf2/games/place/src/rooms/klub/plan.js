// THE CLUB as numbers, in the house's own metres (x east, z towards the back of the house), as it was drawn with him on 30 Dec ("Club 11 - map", way in 1: straight in from the entrance). Pure.
// Made bigger on 31 Dec, his words on the first one: "a bit bigger ... when you get in here its already too close to you, the whole spin around can be a bit wider": the bar half as far again from the curtain, the way round it 0.9 wider, bar and stages as they were.
// Now only the empty room, to walk through and judge its size (his 31 Dec): what comes later has its place here already.
const R = Math.PI / 180;
export const ORIGIN = [-2.65, 3.0], HIGH = 3.4, LOW = 2.6;   // the curtain's middle; the ceiling; the ceiling in the toilets' passage
// the wall, round the room: the club, then the way to the toilets (PASS: from its left corner round to its right one), then on to the curtain
export const PASS = [[-8.23, 10.1], [-8.23, 11.7], [-9.03, 11.7], [-9.03, 13.1], [-5.88, 13.1], [-5.88, 11.7], [-6.98, 11.7], [-6.98, 10], [-7.1, 8.89]];
export const OUT = [
  [-2.73, 1.3], [-2.74, 0.63], [-2.78, 0.19], [-2.86, -0.25], [-2.98, -0.68], [-3.17, -1.09], [-3.4, -1.47], [-3.7, -1.82], [-4.03, -2.11], [-4.42, -2.35], [-4.83, -2.57], [-5.26, -2.73], [-5.68, -2.87], [-6.1, -2.99],
  [-6.5, -3.11], [-6.87, -3.24], [-7.23, -3.38], [-7.57, -3.54], [-7.92, -3.74], [-8.24, -3.96], [-8.57, -4.19], [-8.92, -4.45], [-9.28, -4.69], [-9.66, -4.94], [-10.07, -5.14], [-10.49, -5.29], [-10.92, -5.38], [-11.36, -5.4],
  [-11.8, -5.33], [-12.21, -5.18], [-12.65, -4.96], [-13.11, -4.62], [-13.56, -4.25], [-13.94, -3.87], [-14.18, -3.59], [-14.25, -3.53], [-14.34, -3.5], [-14.41, -3.51], [-14.6, -3.55], [-14.71, -3.59], [-14.92, -3.69], [-15.14, -3.79],
  [-15.71, -4.08], [-15.94, -4.17], [-16.19, -4.21], [-16.36, -4.18], [-16.71, -4.03], [-16.89, -3.92], [-17.18, -3.65], [-17.45, -3.35], [-18.12, -2.55], [-18.37, -2.23], [-18.59, -1.9], [-18.67, -1.7], [-18.75, -1.33], [-18.75, -1.16],
  [-18.67, -0.91], [-18.54, -0.7], [-18.41, -0.53], [-17.85, 0.21], [-17.66, 0.52], [-17.6, 0.61], [-17.52, 0.75], [-17.46, 0.88], [-17.26, 1.36], [-17.42, 1.72], [-17.59, 2.14], [-17.8, 2.62], [-17.98, 3.12], [-18.17, 3.59],
  [-18.3, 4.01], [-18.43, 4.45], [-18.53, 4.88], [-18.56, 5.34], [-18.55, 5.78], [-18.46, 6.21], [-18.3, 6.63], [-18.07, 7], [-17.78, 7.33], [-17.43, 7.62], [-17.05, 7.87], [-16.66, 8.07], [-16.26, 8.27], [-15.87, 8.43],
  [-15.5, 8.6], [-15.14, 8.78], [-14.81, 8.97], [-14.49, 9.19], [-14.19, 9.43], [-13.89, 9.69], [-13.58, 9.98], [-13.27, 10.28], [-12.94, 10.56], [-12.57, 10.85], [-12.19, 11.07], [-11.78, 11.26], [-11.36, 11.38], [-10.92, 11.42],
  [-10.49, 11.38], [-10.05, 11.27], [-9.64, 11.09], [-9.25, 10.85], [-8.89, 10.6],
  ...PASS,
  [-6.52, 8.36], [-6.01, 7.86], [-5.52, 7.35], [-5.06, 6.81], [-4.6, 6.24], [-4.17, 5.65], [-3.74, 4.99], [-3.38, 4.29], [-2.65, 3.85], [-2.65, 2.15],
];
export const HALL = [...OUT.filter((q) => !PASS.slice(1, -1).includes(q))];   // (the club alone, its mouth to the passage straight across)
export const MOUTH = [PASS[0], PASS[PASS.length - 1]], ENDS = { mid: [-7.45, 13.1], women: { q: [-9.03, 12.4], n: [1, 0] }, men: { q: [-5.88, 12.4], n: [-1, 0] } };
// round the middle: a spot at `a` degrees (0: towards the back, 90: towards the entrance), r out
export const C = [-10.7, 3], spot = (a, r) => [C[0] + Math.sin(a * R) * r, C[1] + Math.cos(a * R) * r];
// THE ROUND STAGE and THE BAR round it: a ring from BAR.in to BAR.out, open where whoever works there goes in (`gate`, half as wide as `half`, degrees)
export const STAGE = { r: 1.6, y: 0.95 }, BAR = { in: 2.45, out: 2.95, h: 1.05, gate: 240, half: 11 };
// THE BAND'S STAGE, out through the wall on the far side: p along its front, d how deep
const BA = 230 * R, U = [Math.sin(BA), Math.cos(BA)], V = [U[1], -U[0]], FR = 6.55;
export const BAND = { y: 0.6, U, V, at: (p, d) => [C[0] + U[0] * (FR + d) + V[0] * p, C[1] + U[1] * (FR + d) + V[1] * p], deep: ([x, z]) => (x - C[0]) * U[0] + (z - C[1]) * U[1] - FR, side: ([x, z]) => (x - C[0]) * V[0] + (z - C[1]) * V[1], front: Array.from({ length: 15 }, (_, i) => { const p = -2.5 + 5 * i / 14; return [p, 0.15 - 0.45 * (1 - (p / 2.5) ** 2)]; }), rest: [[2.4, 0.6], [1.93, 2.45], [1.7, 2.62], [-1.7, 2.62], [-1.93, 2.45], [-2.4, 0.6]] };
// THE FOUR TABLES (tables.js) and what comes later, and where: the two Mau Mau tables (0.78 round, chairs 1.04 out), the two poker tables (rooms/poker, their dealers' backs to the round stage; `ry` how they are turned): as far in
// that one walks behind every chair and between the dealers and the bar; the dancer in the middle of the
// round stage, and the way the bouncer drags whoever cheated: past the bar and out through the curtain
export const LATER = { mau: [-2, 295].map((a) => spot(a, 6.15)), poker: [[124, 5.9, 136], [186, 5.9, 190]].map(([a, r, t]) => ({ at: spot(a, r), ry: t * R })), dancer: [C[0], STAGE.y, C[1]], out: [spot(122, 4.3), spot(95, 4.9), [-3.6, 3.0], ORIGIN] };
// the big radio's two loudspeakers in here (rooms/arcade/speakers.js; heard: main.js): high on the wall, between the poker signs and between the band and the Mau Mau sign; in the room's metres
export const LOUD = [[-7.63, -3.58, -0.52], [-17.75, 2.51, 1.16]].map(([x, z, turn]) => ({ x: x - ORIGIN[0], z: z - ORIGIN[1], y: 2.75, turn }));
// the floor in rows no wider than the room is there; cut exactly at the curtain, so its opening is on the edge of the floor, and where the entrance comes close
export function rows(step = 0.5) {
  const Z = OUT.map((q) => q[1]), cuts = [Math.min(...Z), 1.45, ORIGIN[1] - 0.85, ORIGIN[1] + 0.85, PASS[1][1], Math.max(...Z)], L = [];
  for (let c = 0; c < cuts.length - 1; c++) { const n = Math.ceil((cuts[c + 1] - cuts[c]) / step); for (let i = 0; i < n; i++) L.push([cuts[c] + (cuts[c + 1] - cuts[c]) * i / n, cuts[c] + (cuts[c + 1] - cuts[c]) * (i + 1) / n]); }
  return L.map(([a, b]) => { let x0 = 1e9, x1 = -1e9; OUT.forEach((p, k) => { const q = OUT[(k + 1) % OUT.length], lo = Math.min(p[1], q[1]), hi = Math.max(p[1], q[1]); if (hi <= a + 1e-9 || lo >= b - 1e-9) return; for (const z of [Math.max(lo, a), Math.min(hi, b)]) { const x = p[0] + (q[0] - p[0]) * (z - p[1]) / (q[1] - p[1]); x0 = Math.min(x0, x); x1 = Math.max(x1, x); } }); return { r: [x0, a, x1, b], y: 0, top: a >= PASS[1][1] - 1e-9 ? LOW : HIGH }; });
}
