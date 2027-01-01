// What the lift is built of: the tower that never moves (its gates and the golden bucket are pushed by number), the glass cab, its two trapdoors, the glass, a pigeon. All of it from the shine kit's stuff.
import * as THREE from 'three';
import { piece, weld, slab, rod, ball, hoop, bar, tube, canvas, texOf } from '../shine-kit/stuff.js';
import { X0, X1, X2, Z0, Z1, CX, CZ, HIGH, FLOORS, BIN, STAIR, H0, LANES, wayOf, yOf, chute, H } from './shape.js';
export const HUE = ['#ffffff', '#12c47e', '#12a8e8', '#7a50ff', '#ff2f8f', '#ffb000'], RED = '#ff1f3a', BLUE = '#1f6bff', CRATE = 13, gateId = (k, s) => k * 2 + s + 1;   // each floor's own colour
const Y = '#ffae0a', G = '#ffb224', K = '#1c0a2a', P0 = '#4a1478';

export function tower() {
  const P = [], b = (w, h, d, c, of, x, y, z, r = 0.025, id = 0) => P.push(piece(slab(w, h, d, r), c, of, x, y, z, 0, 0, 0, id)), pole = (a, c, r = 0.03, col = Y, of = 'lacquer') => P.push(bar(a, c, r, col, of, r > 0.04 ? 7 : 5));
  // posts with couplers, the roof
  for (const x of [X0 - 0.06, X1 + 0.06, X2 + 0.04]) for (const z of [Z0 - 0.06, Z1 + 0.06]) { pole([x, 0, z], [x, HIGH, z], 0.05); b(0.24, 0.06, 0.24, K, 'dark', x, 0.03, z); for (let k = 1; k <= FLOORS; k++) P.push(piece(rod(0.075, 0.09, 8), G, 'gold', x, yOf(k) - 0.35, z)); }
  b(X2 - X0 + 0.4, 0.12, Z1 - Z0 + 0.4, '#c81030', 'lacquer', (X0 + X2) / 2, HIGH + 0.04, CZ, 0.05); b(X2 - X0 + 0.46, 0.05, Z1 - Z0 + 0.46, G, 'gold', (X0 + X2) / 2, HIGH - 0.03, CZ, 0.02);
  // the mast the cab climbs: two rails and a rack
  for (const s of [-1, 1]) pole([CX + s * 0.17, 0.4, Z0 - 0.1], [CX + s * 0.17, HIGH, Z0 - 0.1], 0.032, '#e8e4f0', 'chrome'); for (let y = 1; y < HIGH - 0.1; y += 0.36) P.push(piece(new THREE.BoxGeometry(0.32, 0.05, 0.05), '#e8e4f0', 'chrome', CX, y, Z0 - 0.1));
  for (let k = 1; k <= FLOORS; k++) {
    const y = yOf(k), c = HUE[k], xm = (X1 + X2) / 2 + 0.04;
    // the plate with the number, front of the shaft; the bar a pigeon sits on; braces behind
    b(X1 - X0 - 0.02, 0.44, 0.07, G, 'gold', CX, y - 0.12, Z1 + 0.1, 0.03); b(X1 - X0 - 0.1, 0.34, 0.07, '#2a0a52', 'dark', CX, y - 0.12, Z1 + 0.115, 0.03); P.push(piece(rod(0.62, 0.02, 40), '#fff3d8', 'paint', X0 - 0.27, y + 1.0, CZ, 0, 0, Math.PI / 2), piece(hoop(0.62, 0.03, 6, 40), c, 'lacquer', X0 - 0.262, y + 1.0, CZ, 0, Math.PI / 2)); pole([X0 - 0.06, y + 1.02, Z1 + 0.09], [X1 + 0.06, y + 1.02, Z1 + 0.09], 0.022, '#e8e4f0', 'chrome');
    for (const x of [X0 - 0.06, X1 + 0.06]) pole([x, y - 0.12, Z0 - 0.06], [x, y - 0.12, Z1 + 0.06], 0.03); pole([X0 - 0.06, y - 0.12, Z0 - 0.06], [X2 + 0.04, y - 0.12, Z0 - 0.06], 0.03);
    pole([k % 2 ? X0 - 0.06 : X1 + 0.06, y - H + 0.05, Z0 - 0.09], [k % 2 ? X1 + 0.06 : X0 - 0.06, y - 0.2, Z0 - 0.09], 0.02, '#d87a00'); pole([X0 - 0.09, y - H + 0.05, k % 2 ? Z0 : Z1], [X0 - 0.09, y - 0.2, k % 2 ? Z1 : Z0], 0.02, '#d87a00');
    // the landing
    b(X2 - X1 + 0.06, 0.07, Z1 - Z0 + 0.06, '#8a4a22', 'wood', xm - 0.02, y - 0.035, CZ, 0.015); for (let i = 1; i < 6; i++) P.push(piece(new THREE.BoxGeometry(X2 - X1, 0.004, 0.018), '#3a1a0c', 'dark', xm - 0.04, y + 0.001, Z0 + i * (Z1 - Z0) / 6)); b(X2 - X1 + 0.02, 0.13, 0.05, c, 'lacquer', xm, y - 0.07, Z1 + 0.07); b(0.05, 0.13, Z1 - Z0, c, 'lacquer', X2 + 0.06, y - 0.07, CZ);
    b(X2 - X1 - 0.02, 0.78, 0.035, c, 'lacquer', xm, y + 0.5, Z0 - 0.02, 0.015); pole([X1 + 0.06, y + 1.02, Z0 - 0.06], [X2 + 0.04, y + 1.02, Z0 - 0.06], 0.028); for (const h of [0.5, 1.02]) pole([X1 + 0.06, y + h, Z1 + 0.06], [X2 + 0.04, y + h, Z1 + 0.06], 0.026);
    { const z = LANES[wayOf(k)].z, a = z - 0.42, e = z + 0.42, x = X2 + 0.04; for (const h of [0.5, 1.02]) { if (a > Z0 + 0.05) pole([x, y + h, Z0], [x, y + h, a], 0.026); if (e < Z1 - 0.05) pole([x, y + h, e], [x, y + h, Z1], 0.026); } for (const q of [a, e]) if (q > Z0 && q < Z1) pole([x, y, q], [x, y + 1.06, q], 0.03, c); }
    // over the door: where his money stands; the shelf it falls on
    b(0.06, 0.2, 1.3, K, 'dark', X1 + 0.1, y + 1.8, CZ, 0.02); b(0.05, 0.03, 1.34, G, 'gold', X1 + 0.11, y + 1.69, CZ, 0.01); b(0.34, 0.03, 0.4, G, 'gold', X1 + 0.27, y + 0.9, Z1 - 0.24, 0.012); b(0.3, 0.02, 0.36, '#8a0a24', 'velvet', X1 + 0.27, y + 0.92, Z1 - 0.24, 0.008);
  }
  // the gates of the landings: two leaves each that slide apart when the cab is there
  for (let k = 0; k <= FLOORS; k++) for (const s of [0, 1]) { const z = CZ + (s ? 0.28 : -0.28), y = yOf(k), id = gateId(k, s), x = X1 + 0.05; b(0.03, 0.06, 0.54, k ? HUE[k] : '#ff5a10', 'lacquer', x, y + 1.05, z, 0.01, id); b(0.03, 0.06, 0.54, k ? HUE[k] : '#ff5a10', 'lacquer', x, y + 0.12, z, 0.01, id); for (const q of [-0.24, 0, 0.24]) P.push(piece(new THREE.BoxGeometry(0.022, 0.92, 0.03), '#f4eeff', 'chrome', x, y + 0.58, z + q, 0, 0, 0, id)); }
  // the ground stop, its stairs and rails
  b(X2 - X1 + 0.1, H0 - 0.06, Z1 - Z0 + 0.06, P0, 'lacquer', (X1 + X2) / 2 + 0.03, (H0 - 0.06) / 2, CZ, 0.05); b(X2 - X1 + 0.14, 0.07, Z1 - Z0 + 0.1, G, 'gold', (X1 + X2) / 2 + 0.03, H0 - 0.05, CZ, 0.02); b(X2 - X1, 0.02, Z1 - Z0 - 0.04, '#c81030', 'velvet', (X1 + X2) / 2 + 0.02, H0 - 0.008, CZ, 0.006);
  const n = 6, xs = (STAIR.x0 + STAIR.x1) / 2, run = (STAIR.z1 - STAIR.z0) / n; for (let i = 0; i < n; i++) { const y = H0 * (n - i) / (n + 0.6), z = STAIR.z0 + (i + 0.5) * run; b(1.02, y, run + 0.01, '#c81030', 'lacquer', xs, y / 2, z, 0.02); b(1.04, 0.04, 0.05, G, 'gold', xs, y, z + run / 2 - 0.01, 0.015); }
  for (const x of [STAIR.x0 - 0.02, STAIR.x1 + 0.02]) { pole([x, H0 + 0.95, Z1 + 0.02], [x, 0.98, STAIR.z1 - 0.12], 0.032, G, 'gold'); for (const u of [0.05, 0.5, 0.95]) pole([x, H0 * (1 - u) * 0.9, Z1 + u * (STAIR.z1 - Z1 - 0.12)], [x, H0 * (1 - u) + 0.97 - 0.0 * u, Z1 + u * (STAIR.z1 - Z1 - 0.12)], 0.024, G, 'gold'); P.push(piece(ball(0.07, 10, 8), G, 'gold', x, 1.02, STAIR.z1 - 0.12)); }
  { const x = X2 + 0.04; for (const h of [0.5, 1.02]) { pole([x, H0 + h, Z0], [x, H0 + h, Z1], 0.026); pole([X1 + 0.06, H0 + h, Z0 - 0.06], [x, H0 + h, Z0 - 0.06], 0.026); } }
  b(X2 - X1 + 0.02, 0.4, 0.07, G, 'gold', (X1 + X2) / 2 + 0.05, yOf(1) - 0.32, Z1 + 0.14, 0.03); b(X2 - X1 - 0.06, 0.32, 0.07, '#d0102c', 'lacquer', (X1 + X2) / 2 + 0.05, yOf(1) - 0.32, Z1 + 0.155, 0.03);
  // the builders' container: deep teal, ribs, a gold rim, hooks
  { const { x0, x1, z0, z1, h } = BIN, T = '#00897e', xm = (x0 + x1) / 2, zm = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0; b(w, h, 0.07, T, 'lacquer', xm, h / 2, z1 - 0.035); b(w, h, 0.07, T, 'lacquer', xm, h / 2, z0 + 0.035); b(0.07, h, d, T, 'lacquer', x0 + 0.035, h / 2, zm); b(0.07, h, d, T, 'lacquer', x1 - 0.035, h / 2, zm); b(w - 0.1, 0.06, d - 0.1, '#bfe8e4', 'paint', xm, 0.05, zm);
    for (let i = 0; i < 5; i++) b(0.09, h - 0.1, 0.05, '#00a898', 'lacquer', x0 + 0.2 + i * (w - 0.4) / 4, h / 2 - 0.02, z1 + 0.015, 0.02); b(w + 0.08, 0.08, 0.12, G, 'gold', xm, h, z1 - 0.02, 0.03); b(0.12, 0.08, d + 0.04, G, 'gold', x0 + 0.02, h, zm, 0.03); for (const s of [0.14, 0.86]) P.push(piece(hoop(0.08, 0.02, 6, 14), '#f4eeff', 'chrome', x0 + w * s, h - 0.2, z1 + 0.06)); }
  // the ways down: a rope with knots, the chute (open towards the landings and the street: one steps in, and is seen in it), the golden bucket on its arm
  { const L = LANES.rope, top = yOf(2) + 1.75; pole([X2, top, L.z], [L.x + 0.06, top, L.z], 0.035); P.push(piece(rod(0.028, top - 0.12, 7), '#e8c890', 'velvet', L.x, top / 2 + 0.06, L.z)); for (let y = 0.35; y < top; y += 0.55) P.push(piece(ball(0.05, 8, 6), '#c89a58', 'velvet', L.x, y, L.z)); P.push(piece(rod(0.34, 0.08, 18), '#2a60d8', 'velvet', L.x + 0.1, 0.05, L.z)); }
  { const C = chute(), v = (p) => new THREE.Vector3(...p), up = new THREE.Vector3(0, 1, 0); for (let i = 0; i < C.length - 1; i++) { const a = v(C[i]), e = v(C[i + 1]), d = a.clone().sub(e), l = d.length(), q = new THREE.Quaternion().setFromUnitVectors(up, d.normalize()), g = new THREE.CylinderGeometry(i ? 0.34 : 0.46, 0.38, l + 0.06, 14, 1, true, 0.05, 4.7); g.applyQuaternion(q); P.push(piece(g, i % 2 ? '#ff6a00' : '#ffc400', 'lacquer', ...a.add(e).multiplyScalar(0.5).toArray())); } for (let k = 3; k <= 4; k++) b(0.34, 0.04, 0.6, '#ff6a00', 'lacquer', X2 + 0.18, yOf(k) - 0.02, LANES.chute.z); for (const y of [2.4, 4.4, 6.4, 8.4]) pole([X2, y, LANES.chute.z], [LANES.chute.x - 0.34, y, LANES.chute.z], 0.025); b(0.9, 0.16, 0.9, '#2a60d8', 'velvet', 3.12, 0.08, 0.72, 0.07); }
  { const L = LANES.crate, y = yOf(5); pole([X2, HIGH - 0.35, L.z], [L.x + 0.2, HIGH - 0.35, L.z], 0.045, G, 'gold'); pole([X2, HIGH - 0.95, L.z], [L.x, HIGH - 0.37, L.z], 0.028, G, 'gold');
    const c = (w, h, d, x, h0, z, col = G, of = 'gold') => b(w, h, d, col, of, L.x + x, y + h0, L.z + z, 0.02, CRATE); c(0.72, 0.05, 0.68, 0, 0.02, 0); for (const s of [-1, 1]) { c(0.72, 0.55, 0.04, 0, 0.3, s * 0.32); c(0.72, 0.1, 0.05, 0, 0.42, s * 0.33, '#d0102c', 'lacquer'); } c(0.04, 0.55, 0.68, 0.34, 0.3, 0); for (const s of [-1, 1]) for (const q of [-1, 1]) P.push(piece(rod(0.008, 1.5, 5), '#f4eeff', 'chrome', L.x + s * 0.34, y + 1.3, L.z + q * 0.32, 0, 0, 0, CRATE)); }
  return weld(P);
}
// the cab, its floor's middle at the origin; buttons: 1 chips in, 2 less, 3 more, 4 and 5 the door's leaves
export const BOX = { y: 1.13, z: -0.86, board: -0.985 + 0.02 };   // (board: how far forward the words on the back wall's boards stand; they lay 5 mm inside the boards before, so that from within the cab only the 50 could be read)
export function cab() {
  const P = [], b = (w, h, d, c, of, x, y, z, r = 0.02, id = 0) => P.push(piece(slab(w, h, d, r), c, of, x, y, z, 0, 0, 0, id)), HX = 0.99, HZ = 1.04;
  for (const s of [-1, 1]) { b(0.06, 0.12, HZ * 2, G, 'gold', s * (HX + 0.0), -0.07, 0); b(HX * 2, 0.12, 0.06, G, 'gold', 0, -0.07, s * HZ); for (const q of [-1, 1]) P.push(piece(rod(0.03, 1.95, 8), '#f4eeff', 'chrome', s * HX, 0.95, q * HZ)); }
  b(HX * 2 + 0.06, 0.08, HZ * 2 + 0.06, '#d0102c', 'lacquer', 0, 1.97, 0, 0.03); b(HX * 2 - 0.08, 0.02, HZ * 2 - 0.08, '#6a2a14', 'wood', 0, 1.925, 0, 0.005); for (const s of [-1, 1]) for (const q of [-1, 1]) P.push(piece(rod(0.17, 0.03, 20), G, 'gold', s * 0.5, 1.912, q * 0.52), piece(rod(0.13, 0.04, 20), '#ffe9b0', 'lit', s * 0.5, 1.902, q * 0.52)); P.push(piece(hoop(0.3, 0.02, 6, 28), G, 'gold', 0, 1.912, 0, Math.PI / 2)); b(0.5, 0.0, 0.5, K, 'dark', 0, 2, 0);
  // front board with the seconds (both ways), the board over the door
  b(HX * 2, 0.2, 0.06, K, 'dark', 0, 1.83, HZ - 0.01); b(HX * 2 + 0.02, 0.025, 0.08, G, 'gold', 0, 1.725, HZ - 0.01, 0.008); b(0.05, 0.2, HZ * 2 - 0.1, K, 'dark', HX - 0.01, 1.83, 0); b(0.07, 0.025, HZ * 2 - 0.1, G, 'gold', HX - 0.01, 1.725, 0, 0.008);
  // the back wall: the money box, the ladder of numbers to its left, what he has to its right
  b(HX * 2, 1.86, 0.05, '#ffcf8a', 'paint', 0, 0.93, -HZ); for (const y of [0.04, 1.84]) b(HX * 2, 0.05, 0.07, G, 'gold', 0, y, -HZ + 0.01); for (const s of [-1, 1]) { b(0.5, 1.02, 0.04, G, 'gold', s * 0.71, BOX.y, -HZ + 0.03); b(0.46, 0.98, 0.05, K, 'dark', s * 0.71, BOX.y, -HZ + 0.035); }
  b(HX * 2 - 0.02, 0.2, 0.05, K, 'dark', 0, 1.79, -HZ + 0.035); b(HX * 2, 0.025, 0.07, G, 'gold', 0, 1.685, -HZ + 0.035, 0.008);   // over them all: what to do now
  b(0.74, 0.72, 0.16, '#d0102c', 'lacquer', 0, BOX.y, BOX.z - 0.1, 0.04); b(0.78, 0.05, 0.2, G, 'gold', 0, BOX.y + 0.37, BOX.z - 0.09); b(0.78, 0.05, 0.2, G, 'gold', 0, BOX.y - 0.37, BOX.z - 0.09); b(0.56, 0.29, 0.03, G, 'gold', 0, BOX.y + 0.185, BOX.z - 0.02, 0.01); b(0.52, 0.25, 0.03, K, 'dark', 0, BOX.y + 0.185, BOX.z - 0.013, 0.01);
  P.push(piece(rod(0.172, 0.05, 28), G, 'gold', 0, BOX.y - 0.15, BOX.z - 0.01, Math.PI / 2), piece(rod(0.148, 0.09, 28, 0.135), '#04a83c', 'button', 0, BOX.y - 0.15, BOX.z + 0.03, Math.PI / 2, 0, 0, 1)); for (const s of [-1, 1]) P.push(piece(rod(0.085, 0.04, 18), G, 'gold', s * 0.285, BOX.y - 0.15, BOX.z - 0.01, Math.PI / 2), piece(rod(0.068, 0.08, 18), '#d85000', 'button', s * 0.285, BOX.y - 0.15, BOX.z + 0.02, Math.PI / 2, 0, 0, s < 0 ? 2 : 3));
  for (const [x, c, n] of [[-0.22, '#ff2a4a', 5], [-0.1, '#2a7aff', 3], [0.24, '#ffd23f', 4]]) for (let i = 0; i < n; i++) P.push(piece(rod(0.05, 0.02, 12), i % 2 ? '#fff6e0' : c, 'lacquer', x, BOX.y + 0.405 + i * 0.02, BOX.z - 0.09));
  // the lattice door
  for (const s of [0, 1]) { const z = s ? 0.28 : -0.28, id = 4 + s, x = HX - 0.03; for (const y of [0.05, 0.88, 1.68]) b(0.03, 0.05, 0.55, G, 'gold', x, y, z, 0.01, id); for (const q of [-0.26, 0.26]) b(0.03, 1.68, 0.03, G, 'gold', x, 0.86, z + q, 0.01, id); for (let i = 0; i < 3; i++) for (const q of [-1, 1]) { const g = new THREE.BoxGeometry(0.012, 0.76, 0.02); P.push(piece(g, '#fff0d8', 'chrome', x, 0.33 + i * 0.52, z, q * 0.72, 0, 0, id)); } }
  // what drives it, on the roof: motor, wheels on the rack, a lamp
  b(0.62, 0.2, 0.34, '#ff6a00', 'lacquer', 0, 2.1, -0.8, 0.04); for (const s of [-1, 1]) P.push(piece(rod(0.09, 0.06, 14), '#f4eeff', 'chrome', s * 0.24, 2.08, -1.05, 0, 0, Math.PI / 2)); P.push(piece(ball(0.07, 10, 8), '#ff3a10', 'lit', 0.8, 2.06, 0.85)); return weld(P);
}
// one half of the floor, from its hinge inwards (x 0..1): thick lit glass with a frame, two feet painted on it
export function halfTile(renderer) {
  const c = canvas(256, 512), x = c.getContext('2d'); x.fillStyle = '#b8b8b8'; x.fillRect(0, 0, 256, 512); const g = x.createRadialGradient(128, 256, 20, 128, 256, 270); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#8c8c8c'); x.fillStyle = g; x.fillRect(12, 12, 232, 488);
  x.strokeStyle = 'rgba(0,0,0,.2)'; x.lineWidth = 3; for (let i = 1; i < 8; i++) { x.beginPath(); x.moveTo(12, i * 64); x.lineTo(244, i * 64); x.stroke(); } for (let i = 1; i < 4; i++) { x.beginPath(); x.moveTo(i * 64, 12); x.lineTo(i * 64, 500); x.stroke(); }
  x.strokeStyle = '#fff'; x.lineWidth = 9; x.strokeRect(14, 14, 228, 484); x.fillStyle = 'rgba(0,0,0,.62)'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(128 + s * 34, 238, 19, 34, s * 0.12, 0, 7); x.fill(); x.beginPath(); x.ellipse(128 + s * 30, 296, 14, 17, 0, 0, 7); x.fill(); } return texOf(c, renderer);
}
export function pane() { // the cab's glass: left, front, beside the door; and the little wall between the halves is drawn by the look
  const P = [], q = (w, h, x, y, z, ry) => { const g = new THREE.PlaneGeometry(w, h); g.rotateY(ry); g.translate(x, y, z); P.push(g); }; q(2.05, 1.72, -0.99, 0.86, 0, -Math.PI / 2); q(1.95, 1.72, 0, 0.86, 1.045, 0); for (const s of [-1, 1]) q(0.46, 1.72, 0.995, 0.86, s * 0.8, Math.PI / 2); return P;
}
export function pigeon() { // looks along +z, feet at the origin; wings are 1 and 2
  const P = [], c = '#8a94b8'; const e = (r, sx, sy, sz, col, of, x, y, z, id = 0, rx = 0) => { const g = ball(r, 10, 7); g.scale(sx, sy, sz); P.push(piece(g, col, of, x, y, z, rx, 0, 0, id)); };
  e(0.07, 0.85, 0.85, 1.35, c, 'paint', 0, 0.105, -0.01, 0, -0.35); e(0.042, 1, 1.3, 1, '#2f9a7a', 'lacquer', 0, 0.175, 0.055); e(0.04, 1, 1, 1.05, '#6a7498', 'paint', 0, 0.215, 0.07); for (const s of [-1, 1]) { e(0.009, 1, 1, 1, '#ff7a10', 'lit', s * 0.034, 0.222, 0.088); e(0.065, 0.28, 0.6, 1.5, '#5a6488', 'paint', s * 0.055, 0.115, -0.03, s < 0 ? 1 : 2, -0.35); P.push(bar([s * 0.022, 0.05, 0.01], [s * 0.022, 0, 0.018], 0.005, '#ff5a50', 'paint', 4)); }
  P.push(piece(new THREE.ConeGeometry(0.012, 0.04, 6), '#f4e0b0', 'paint', 0, 0.208, 0.122, Math.PI / 2), piece(slab(0.07, 0.012, 0.1, 0.005), '#4a5478', 'paint', 0, 0.075, -0.115, 0.3)); return weld(P);
}
