// The window in the betting shop's counter: a red and gold frame with bulbs, the rack with the four rolls of cards, a brass dish the money lies in, the sign over it. Metres in the spot's frame: the counter's top TOP high, its player's edge at z EDGE.
import * as THREE from 'three';
import { piece, weld, slab, rod, spun } from '../shine-kit/stuff.js';
export const TOP = 1.037, EDGE = 0.4, DISH = [0, TOP + 0.012, 0.2], RACK = [-0.78, -0.37, 0.37, 0.78], RX = -0.62, MINI = [0.17, 0.239], SIGN = [0, 2.52, 0.12], ARCH = { x: 0.53, y0: TOP, y1: 1.98, z: 0.1 };
export const rackAt = (i, j = 0) => [RACK[i], TOP + 0.135 + j * 0.0025, 0.205 + j * 0.0035];
const GOLD = '#ffc040', RED = '#b8142c';
export function frame() {
  const L = [], b = (w, h, d, c, of, x, y, z, rx = 0, rz = 0, id = 0, r = 0.012) => L.push(piece(slab(w, h, d, r), c, of, x, y, z, rx, 0, rz, id));
  // the arch: two posts and a beam, gold edges
  for (const s of [-1, 1]) { b(0.11, ARCH.y1 - TOP, 0.12, RED, 'lacquer', s * (ARCH.x + 0.055), (ARCH.y1 + TOP) / 2, ARCH.z); b(0.016, ARCH.y1 - TOP - 0.02, 0.135, GOLD, 'gold', s * (ARCH.x + 0.004), (ARCH.y1 + TOP) / 2, ARCH.z, 0, 0, 0, 0.004); b(0.15, 0.04, 0.16, GOLD, 'gold', s * (ARCH.x + 0.055), TOP + 0.02, ARCH.z); }
  b(ARCH.x * 2 + 0.26, 0.11, 0.14, RED, 'lacquer', 0, ARCH.y1 + 0.03, ARCH.z); b(ARCH.x * 2 + 0.28, 0.018, 0.155, GOLD, 'gold', 0, ARCH.y1 - 0.024, ARCH.z, 0, 0, 0, 0.004); b(ARCH.x * 2 + 0.28, 0.018, 0.155, GOLD, 'gold', 0, ARCH.y1 + 0.088, ARCH.z, 0, 0, 0, 0.004);
  // the rack: a sloping red back for each roll, a lip, a gold plate with its price (the numbers: look.js)
  for (let i = 0; i < 4; i++) { const [x] = rackAt(i); b(0.205, 0.27, 0.02, '#7a0e22', 'lacquer', x, TOP + 0.125, 0.185, RX, 0, 0); b(0.215, 0.03, 0.05, GOLD, 'gold', x, TOP + 0.03, 0.302, 0, 0, 0, 0.006); b(0.12, 0.062, 0.012, '#2a0a14', 'dark', x, TOP + 0.043, 0.338, -0.3, 0, 0, 0.005); b(0.13, 0.072, 0.008, GOLD, 'gold', x, TOP + 0.043, 0.334, -0.3, 0, 0, 0.004); }
  // the dish
  L.push(piece(spun([[0, 0.004], [0.1, 0.004], [0.135, 0.022], [0.142, 0.022], [0.14, 0.012], [0.105, -0.004], [0, -0.006]], 40), GOLD, 'button', DISH[0], DISH[1], DISH[2], 0, 0, 0, 1));
  // a red mat under all of it, the sign's board over it
  b(1.86, 0.008, 0.34, '#5a0a1c', 'velvet', 0, TOP + 0.003, 0.21, 0, 0, 0, 0.002); b(1.5, 0.36, 0.07, '#8a0e22', 'lacquer', SIGN[0], SIGN[1], SIGN[2] - 0.045); b(1.56, 0.03, 0.09, GOLD, 'gold', 0, SIGN[1] + 0.185, SIGN[2] - 0.045); b(1.56, 0.03, 0.09, GOLD, 'gold', 0, SIGN[1] - 0.185, SIGN[2] - 0.045); for (const s of [-1, 1]) { b(0.03, 0.4, 0.09, GOLD, 'gold', s * 0.765, SIGN[1], SIGN[2] - 0.045); L.push(piece(rod(0.008, 0.72, 6), GOLD, 'gold', s * 0.6, SIGN[1] + 0.55, SIGN[2] - 0.05)); }
  // a basket on the floor for the ones that won nothing
  L.push(piece(spun([[0.12, 0], [0.13, 0.01], [0.165, 0.3], [0.172, 0.3], [0.17, 0.285], [0.126, 0.005]], 20), '#2f6a4a', 'paint', 0.86, 0.0, 0.62)); return weld(L);
}
export const bulbs = () => { const A = []; for (let i = 0; i <= 9; i++) A.push([-ARCH.x - 0.055, TOP + 0.13 + i * 0.09, ARCH.z + 0.068]); for (let i = 0; i <= 11; i++) A.push([-0.53 + i * 1.06 / 11, ARCH.y1 + 0.032, ARCH.z + 0.078]); for (let i = 9; i >= 0; i--) A.push([ARCH.x + 0.055, TOP + 0.13 + i * 0.09, ARCH.z + 0.068]); const S = []; for (let i = 0; i <= 18; i++) S.push([-0.72 + i * 0.08, SIGN[1] + 0.152, SIGN[2] - 0.002]); for (let i = 18; i >= 0; i--) S.push([-0.72 + i * 0.08, SIGN[1] - 0.152, SIGN[2] - 0.002]); return [A, S]; };
