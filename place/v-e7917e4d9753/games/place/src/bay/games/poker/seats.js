// WHERE THINGS ARE on the poker table: a racetrack with the dealer in the middle of one long side and eight chairs round the rest. Metres, the dealer's own frame (cards-kit/dealer.js): he stands behind z = -0.27, +z towards the hall,
// the table's middle at CZ. Chair 0 is at his left hand, then on round with the clock (as the cards go), chair 7 at his right. Pure.
export const TOP = 0.87, A = 0.75, R = 0.72, CZ = R - 0.27, GAP = 1.16, CHAIR = 0.43, SEATH = 0.62;   // half its straight side, its round ends, the dealer's gap; the middle of a chair outside the rim, the height of its seat
const LEN = 4 * A + 2 * Math.PI * R, STEP = (LEN - GAP) / 8;
// the rim at s metres from the dealer's middle, going to his left -> [x, z, outwards x, outwards z]
export function rim(s) { s = ((s % LEN) + LEN) % LEN; if (s < A) return [s, CZ - R, 0, -1]; s -= A; const q = Math.PI * R; if (s < q) { const a = s / R; return [A + Math.sin(a) * R, CZ - Math.cos(a) * R, Math.sin(a), -Math.cos(a)]; } s -= q; if (s < 2 * A) return [A - s, CZ + R, 0, 1]; s -= 2 * A; if (s < q) { const a = s / R; return [-A - Math.sin(a) * R, CZ + Math.cos(a) * R, -Math.sin(a), Math.cos(a)]; } return [-A + s - q, CZ - R, 0, -1]; }
const E = Array.from({ length: 8 }, (_, i) => rim(GAP / 2 + STEP * (i + 0.5)));
// before chair i: d metres in from the rim (less than 0: outside), u to that player's right
export const at = (i, d, u = 0) => { const [x, z, nx, nz] = E[i]; return [x - nx * d + nz * u, z - nz * d - nx * u]; };
export const yawOf = (i) => Math.atan2(E[i][2], E[i][3]);   // things turned so that he reads them
export const D = { stack: 0.17, cards: 0.2, bet: 0.4 }, BOARD = [0, 0.33], DECK = [0.2, -0.02], BURN = [0.36, 0.03], MUCK = [0.36, -0.13], SLOT = [-0.36, -0.19];   // m in from the rim; the five cards' middle; the pack, burnt cards, thrown ones; the house's slot
// HOW IT LIES FOR WHOEVER LOOKS. Every page draws the shared cards, the pot and the print for its own player: large, upright, before him, their far edge raised a little (tip); from the hall as for somebody who stands before the table.
// d: m in from his rim, u: to his right (so that they cover nobody's chips; worked out against all eight places): the five cards, the pot, the print
const FOR = [[0.68, 0.3, 0.98, 0.3, 1.2, 0.72], [0.76, -0.05, 1.06, -0.06, 0.53, 0], [0.84, -0.35, 1.14, -0.34, 0.62, -0.16], [0.58, -0.05, 0.86, -0.06, 0.66, -0.96], [0.58, 0.05, 0.86, 0.06, 0.66, 0.96], [0.84, 0.35, 1.14, 0.34, 0.62, 0.16], [0.76, -0.05, 1.06, -0.06, 0.53, 0], [0.58, -0.3, 0.86, -0.3, 1.2, -0.72]];
export function layOf(s) {
  if (s < 0) return { s, yaw: 0, k: 1.3, tip: 0.3, step: 0.162, c: BOARD, pot: [-0.6, 0.2], side: (j) => [-0.6 - (j - 1) % 2 * 0.17, 0.4 + Math.floor((j - 1) / 2) * 0.17], text: [0, 0.545] };
  // (on the round ends the neighbours sit further forward: there one looks over their heads)
  const [d, u, e, v, f, h] = FOR[s], round = [1, 2, 5, 6].includes(s), back = round ? -0.18 : -0.34; return { s, yaw: yawOf(s), k: 1.75, tip: 0.42, step: 0.215, c: at(s, d, u), pot: at(s, e, v), side: (j) => at(s, e + 0.05 * (j > 2), v + (j % 2 ? 0.24 : -0.24) * Math.ceil(j / 2)), text: at(s, f, h), eye: at(s, back, u * 0.6), look: at(s, back + 1.17, u * 0.8), high: round ? 1.06 : 0.92 };
}
