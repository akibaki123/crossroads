// WHO WORKS IN THE TOWN AND WHAT HE HAS ON. One table for everybody: the crowd's people at their work perches (look.js), the dealers a game draws itself (games/cards-kit/dealer.js) and a game's own people (bingo, treasure).
// A role is: body (bodies.bin by number: who holds the job at the start), a garment PAINTED on him (skin.js: it lies exactly on whoever wears it, so nothing can go through a belly, and no shirt of the crowd shows), and things he wears
// (small shapes, fitted to his own head, face and shoulders, measured off his skin). Who takes a dead man's place keeps his own body and puts the role's outfit on. All of it is numbers in rows and textures: never shader text.
import * as THREE from 'three';

const hex = (h) => new THREE.Color(h).toArray();
// the garments, as skin.js paints them (its PAT, 10 and on): main the cloth, second the shirt under it, trim the buttons, braid, straps
export const CUT = { vest: 10, apron: 11, jacket: 12, double: 13, sailor: 14, stripes: 15, overalls: 16, braces: 17, tails: 19, burnt: 20 };

// ---- the shapes. Each in the space it hangs in: hat: x, z the head's half width and depth, y from brim line to crown = 1. face: 1 = half between the eyes. mouth: 1 = half the mouth. neck, chest, shoulder: metres.
// A part is [geometry, colour]; colour null: the role's own for this thing.
const S = (r, a = 10, b = 7) => new THREE.SphereGeometry(r, a, b), B = (x, y, z) => new THREE.BoxGeometry(x, y, z), C = (a, b, h, n = 14, open = false) => new THREE.CylinderGeometry(a, b, h, n, 1, open), T = (r, t, n = 18, m = 5) => new THREE.TorusGeometry(r, t, m, n), K = (r, h, n = 8) => new THREE.ConeGeometry(r, h, n);
const at = (g, x, y, z) => g.translate(x, y, z), flat = (g) => g.rotateX(Math.PI / 2), dome = (h = 1, r = 1.04, from = 0) => new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(r, h, r).translate(0, from, 0), band = (r, y, h) => at(C(r, r, h, 20, true), 0, y, 0);
const plate = (rx, rz, y, z, t = 0.05) => at(C(1, 1, t, 18).scale(rx, 1, rz), 0, y, z);
export const SHAPES = {
  // ---- on the head
  visor: ['hat', () => [[band(1.07, 0.3, 0.2), 0x14181c], [new THREE.CylinderGeometry(1.45, 1.45, 0.04, 18, 1, false, -1.05, 2.1).rotateX(0.1).translate(0, 0.26, 0.15), null]]],
  tophat: ['hat', () => [[plate(1.55, 1.55, 0.36, 0, 0.09), 0x17131a], [at(C(1.02, 0.92, 1.9, 20), 0, 1.33, 0), 0x17131a], [band(0.985, 0.62, 0.34).scale(1, 1, 1), null], [at(S(0.17, 7, 5).scale(1, 1, 0.5), 0.45, 0.66, 0.89), 0xf2c14e]]],
  tricorn: ['hat', () => { const L = [[dome(1.05, 1.06, 0.12), 0x231a1e]]; for (let i = 0; i < 3; i++) { const a = Math.PI + i * Math.PI * 2 / 3; L.push([B(2.5, 0.62, 0.09).rotateX(0.45).translate(0, 0.42, 1.12).rotateY(a), 0x231a1e], [B(2.5, 0.09, 0.12).rotateX(0.45).translate(0, 0.72, 1.27).rotateY(a), null]); } L.push([at(S(0.27, 8, 6).scale(1, 1, 0.45), 0, 0.82, 1.02), 0xf2eee2], [B(0.62, 0.08, 0.06).rotateZ(0.5).translate(0, 0.55, 1.14), 0xf2eee2], [B(0.62, 0.08, 0.06).rotateZ(-0.5).translate(0, 0.55, 1.14), 0xf2eee2]); return L; }],
  sailor: ['hat', () => [[band(1.05, 0.2, 0.3), 0x1d2f5c], [at(C(1.34, 1.06, 0.42, 20), 0, 0.55, 0), 0xf6f4ee], [at(C(1.1, 1.34, 0.22, 20), 0, 0.86, 0), 0xf6f4ee], [at(S(0.27, 8, 6), 0, 1.14, 0), null]]],
  captain: ['hat', () => [[band(1.07, 0.2, 0.36), 0x1a1c24], [at(C(1.38, 1.07, 0.5, 20), 0, 0.62, 0), null], [at(C(1.2, 1.38, 0.2, 20), 0, 0.96, 0), null], [at(S(1, 12, 6).scale(0.82, 0.07, 0.62), 0, 0.02, 1.06).rotateX(0.1), 0x0e0e12], [at(S(0.2, 8, 6).scale(1, 1.15, 0.4), 0, 0.45, 1.16), 0xf2c14e], [band(1.09, 0.34, 0.08), 0xf2c14e]]],
  flyer: ['hat', () => { const L = [[dome(1.08, 1.09, -0.02), null], [band(1.1, -0.05, 0.14), 0x3a2414]]; for (const s of [-1, 1]) L.push([at(S(1, 10, 7).scale(0.22, 0.85, 0.5), s * 1.06, -0.55, -0.1), null], [at(S(0.14, 6, 4), s * 1.1, -1.25, -0.05), 0x3a2414], [T(0.3, 0.09, 12, 5).translate(s * 0.4, 0.42, 1.02), 0xd8a84a], [at(S(0.28, 10, 6).scale(1, 1, 0.4), s * 0.4, 0.42, 1.0), 0x7fd4ff]); L.push([at(B(1.9, 0.14, 0.1), 0, 0.42, 0.94), 0x2a1a10]); return L; }],
  ushanka: ['hat', () => { const L = [[dome(1.25, 1.12, 0.05), null]]; for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; L.push([at(S(0.3, 7, 5), Math.sin(a) * 1.08, 0.12, Math.cos(a) * 1.08), 0xf2e6cc]); } for (const s of [-1, 1]) L.push([at(S(1, 9, 7).scale(0.28, 0.75, 0.55), s * 1.14, -0.5, 0), 0xf2e6cc]); return L; }],
  miner: ['hat', () => [[dome(1.3, 1.14, 0.08), null], [plate(1.34, 1.42, 0.1, 0.06, 0.12), null], [at(B(0.2, 1.0, 0.1), 0, 0.85, 0.5).rotateX(-0.28), 0x8a6a10], [at(C(0.36, 0.3, 0.3, 12).rotateX(Math.PI / 2), 0, 0.55, 1.14), 0x4a4a52], [at(S(0.26, 8, 6).scale(1, 1, 0.5), 0, 0.55, 1.28), 0xfff6c0]]],
  medic: ['hat', () => [[band(1.09, 0.34, 0.42), 0xffffff], [at(B(0.62, 0.2, 0.1), 0, 0.46, 1.09), 0xe01020], [at(B(0.2, 0.62, 0.1), 0, 0.46, 1.09), 0xe01020], [at(C(1.0, 1.05, 0.5, 18), 0, 0.72, 0), 0xf8f8f6], [at(B(0.95, 0.05, 0.3), 0, 0.98, 0), 0xe01020], [at(B(0.3, 0.05, 0.95), 0, 0.98, 0), 0xe01020]]],
  bowler: ['hat', () => [[dome(1.3, 1.06, 0.12), null], [T(1.3, 0.12, 24, 6).rotateX(Math.PI / 2).translate(0, 0.16, 0), null], [plate(1.3, 1.3, 0.15, 0, 0.06), null], [band(1.075, 0.3, 0.2), 0xb8242c]]],
  boater: ['hat', () => [[plate(1.7, 1.7, 0.3, 0, 0.1), 0xe8ca80], [at(C(1.02, 1.04, 0.72, 20), 0, 0.68, 0), 0xe8ca80], [band(1.055, 0.5, 0.26), null]]],
  paper: ['hat', () => { const L = []; for (let i = 0; i < 10; i++) L.push([new THREE.CylinderGeometry(0.9, 1.06, 1.15, 3, 1, true, i / 10 * Math.PI * 2, Math.PI / 5 + 0.01).translate(0, 0.7, 0), i % 2 ? 0xf6f0e4 : null]); L.push([plate(0.9, 0.9, 1.27, 0, 0.04), 0xf6f0e4]); return L; }],
  rose: ['hat', () => { const L = [[at(S(0.14, 7, 5), 0.93, 0.34, 0.68), 0xffc21a]]; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; L.push([at(S(0.17, 7, 5), 0.93 + Math.cos(a) * 0.19, 0.34 + Math.sin(a) * 0.19, 0.62), null]); } L.push([at(S(1, 7, 5).scale(0.42, 0.14, 0.1), 1.02, -0.02, 0.5).rotateZ(0), 0x2f8a4a]); return L; }],
  singe: ['hat', () => { const L = []; for (let i = 0; i < 11; i++) { const a = i * 2.4, r = 0.2 + (i % 4) * 0.2, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 0.75 + (i % 3) * 0.3; L.push([K(0.16, h, 5).translate(0, h / 2, 0).rotateZ(-x * 0.7).rotateX(z * 0.7).translate(x, 0.82 - r * r * 0.35, z), 0x17120f]); if (i % 2 === 0) L.push([at(S(0.1, 5, 4), x * 1.6, 0.82 - r * r * 0.35 + h * 0.92, z * 1.6), i % 4 ? 0xff7a1a : 0xffc83a]); } return L; }],
  pencil: ['hat', () => [[C(0.075, 0.075, 1.4, 6).rotateX(Math.PI / 2 - 0.25).translate(1.1, -0.35, 0.05), 0xf2c11a], [K(0.075, 0.2, 6).rotateX(Math.PI / 2 - 0.25).translate(1.1, -0.15, 0.82), 0x2a1a10], [C(0.085, 0.085, 0.14, 6).rotateX(Math.PI / 2 - 0.25).translate(1.1, -0.53, -0.66), 0xf08a9a]]],
  // ---- on the eyes
  patch: ['face', () => [[at(S(0.72, 10, 7).scale(1, 0.85, 0.3), -1, 0, 0.2), 0x141014], [B(1.9, 0.12, 0.12).rotateZ(-0.5).translate(-0.15, 0.62, 0.12), 0x141014], [B(1.4, 0.12, 0.12).rotateZ(0.25).translate(-2.05, -0.05, -0.2), 0x141014]]],
  monocle: ['face', () => [[T(0.74, 0.11, 18, 5).translate(1, 0, 0.3), 0xf2c14e], [C(0.035, 0.035, 3.1, 4).rotateZ(-0.22).translate(2.05, -1.9, 0.12), 0xf2c14e]]],
  loupe: ['face', () => [[C(0.46, 0.56, 0.6, 14, true).rotateX(Math.PI / 2).translate(1, 0, 0.4), 0x1a1a20], [T(0.47, 0.11, 14, 5).translate(1, 0, 0.7), 0xf2c14e], [C(0.4, 0.4, 0.06, 12).rotateX(Math.PI / 2).translate(1, 0, 0.66), 0x2a4a68], [C(0.035, 0.035, 2.6, 4).rotateZ(-0.3).translate(1.95, -1.5, 0.1), 0x1a1a20]]],
  // ---- round the mouth
  handlebar: ['mouth', () => { const L = [[at(S(1, 9, 6).scale(0.5, 0.3, 0.35), 0, 0.72, 0.15), null]]; for (const s of [-1, 1]) L.push([at(S(1, 9, 6).scale(0.75, 0.27, 0.3), 0, 0, 0).rotateZ(-s * 0.22).translate(s * 0.62, 0.66, 0.05), null], [T(0.34, 0.09, 10, 5).translate(s * 1.3, 0.92, -0.12), null]); return L; }],
  walrus: ['mouth', () => { const L = [[at(S(1, 10, 6).scale(1.15, 0.42, 0.45), 0, 0.68, 0.06), null]]; for (const s of [-1, 1]) L.push([at(S(1, 8, 6).scale(0.4, 0.75, 0.3), 0, 0, 0).rotateZ(s * 0.5).translate(s * 1.02, 0.2, -0.1), null]); return L; }],
  beard: ['mouth', () => { const L = [[at(S(1, 12, 8).scale(1.35, 1.15, 0.6), 0, -1.45, -0.55), null], [at(S(1, 10, 6).scale(1.1, 0.36, 0.4), 0, 0.66, 0.0), null]]; for (const s of [-1, 1]) L.push([at(S(1, 8, 6).scale(0.55, 1.05, 0.5), s * 1.35, -0.55, -0.85), null]); return L; }],
  cigar: ['mouth', () => [[C(0.2, 0.2, 1.9, 8).rotateX(Math.PI / 2 - 0.1).rotateY(0.5).translate(0.95, -0.05, 0.75), 0x6a3a1c], [at(S(0.22, 8, 6), 1.4, 0.02, 1.62), 0xff8a2a]]],
  // ---- at the neck, on the chest, on a shoulder
  bow: ['neck', () => { const L = [[at(S(0.014, 8, 6), 0, 0, 0.02), null]]; for (const s of [-1, 1]) L.push([K(0.033, 0.06, 6).scale(1, 1, 0.45).rotateZ(s * Math.PI / 2).translate(s * 0.032, 0, 0.016), null]); return L; }],
  tie: ['neck', () => [[at(S(0.018, 8, 6), 0, -0.005, 0.014), null], [K(0.034, 0.17, 4).scale(1, 1, 0.3).rotateZ(Math.PI).translate(0, -0.1, 0.022), null]]],
  kerchief: ['neck', () => [[T(0.062, 0.017, 16, 5).rotateX(Math.PI / 2).scale(1, 1, 0.85).translate(0, 0.005, -0.055), null], [K(0.06, 0.11, 3).scale(1, 1, 0.3).rotateZ(Math.PI).translate(0, -0.055, 0.02), null]]],
  medal: ['chest', () => [[at(B(0.03, 0.045, 0.006), 0, 0.028, 0.008), null], [C(0.03, 0.03, 0.008, 14).rotateX(Math.PI / 2).translate(0, -0.015, 0.012), 0xf2c14e], [S(0.012, 6, 5).translate(0, -0.015, 0.018), 0xfff0b0]]],
  badge: ['chest', () => [[at(B(0.082, 0.042, 0.008), 0, 0, 0.012), 0xf6f0e0], [at(B(0.058, 0.009, 0.004), 0, 0.005, 0.017), null], [at(B(0.04, 0.006, 0.004), 0, -0.009, 0.017), null]]],
  rosette: ['chest', () => { const L = [[C(0.038, 0.038, 0.008, 14).rotateX(Math.PI / 2).translate(0, 0, 0.012), null], [S(0.017, 8, 6).translate(0, 0, 0.018), 0xf2c14e]]; for (const s of [-1, 1]) L.push([B(0.022, 0.07, 0.005).rotateZ(s * 0.3).translate(s * 0.016, -0.055, 0.01), null]); return L; }],
  parrot: ['shoulder', () => [[at(S(1, 10, 8).scale(0.052, 0.08, 0.055), 0.03, 0.08, -0.01), 0xd8281e], [at(S(0.043, 10, 8), 0.03, 0.17, 0.01), 0xd8281e], [at(S(0.022, 7, 5).scale(1, 1, 0.7), 0.012, 0.177, 0.043), 0xf6f4ee], [at(S(0.022, 7, 5).scale(1, 1, 0.7), 0.052, 0.177, 0.043), 0xf6f4ee], [at(S(0.009, 5, 4), 0.012, 0.177, 0.058), 0x101010], [at(S(0.009, 5, 4), 0.052, 0.177, 0.058), 0x101010], [K(0.02, 0.05, 7).rotateX(2.2).translate(0.032, 0.152, 0.06), 0xf2c11a], [at(S(1, 8, 6).scale(0.02, 0.065, 0.045), 0.083, 0.08, -0.015), 0x1f7ad0], [at(S(1, 8, 6).scale(0.02, 0.065, 0.045), -0.02, 0.08, -0.015), 0x1f7ad0], [B(0.03, 0.14, 0.014).rotateX(0.55).translate(0.03, -0.01, -0.075), 0x2f9a4a], [B(0.012, 0.025, 0.012).translate(0.015, 0.006, 0.01), 0x8a7a60], [B(0.012, 0.025, 0.012).translate(0.045, 0.006, 0.01), 0x8a7a60]]],
  towel: ['shoulder', () => [[at(B(0.09, 0.016, 0.12), 0, 0.016, 0), 0xf6f2ea], [at(B(0.09, 0.17, 0.014), 0, -0.065, 0.066), 0xf6f2ea], [at(B(0.092, 0.018, 0.016), 0, -0.11, 0.067), null], [at(B(0.09, 0.12, 0.014), 0, -0.04, -0.064), 0xf6f2ea]]],
  epaulettes: ['shoulders', () => { const L = []; for (const s of [-1, 1]) { L.push([at(S(1, 10, 6).scale(0.33, 0.11, 0.36), s * 0.95, 0.02, 0), 0xf2c14e]); for (let i = -2; i <= 2; i++) L.push([at(C(0.035, 0.035, 0.26, 5), s * 1.22, -0.11, i * 0.13), 0xf2c14e]); } return L; }],
};
export const KINDS = Object.keys(SHAPES);

// ---- where those spaces are on a body: { hat, face, mouth, neck, chest, shoulder, shoulders: { p, s, bone } or null (it has a hat of its own) }, measured off its skin
const SPACES = new WeakMap();
export function spacesOf(b) {
  let o = SPACES.get(b); if (o) return o; const s = b.sizes[0], P = s.pos, bone = s.bone, n = P.length / 3, [hx, hy, hz] = b.hc, R = b.R;
  const most = (pick, val, start = -9) => { let m = start; for (let i = 0; i < n; i++) if (pick(P[i * 3], P[i * 3 + 1], P[i * 3 + 2], bone[i * 4])) m = Math.max(m, val(P[i * 3], P[i * 3 + 1], P[i * 3 + 2])); return m; };
  const above = (x, y, z, k) => k === 2 && y > hy + R * 0.28, top = most(above, (x, y) => y - hy, R), wide = most(above, (x) => Math.abs(x - hx), R * 0.6), back = -most(above, (x, y, z) => hz - z, R * 0.6), front = most(above, (x, y, z) => z - hz, R * 0.6);
  const y0 = R * 0.3, hat = b.wear && b.wear.hats ? null : { p: [hx, hy + y0, hz + (front + back) / 2], s: [wide + 0.008, Math.max(top - y0 + 0.006, R * 0.6), (front - back) / 2 + 0.008], bone: 2 };
  const E = b.eyes, ex = E ? Math.abs(E.at[0][0]) : 0, brow = E ? most((x, y, z, k) => k === 2 && Math.abs(Math.abs(x - hx) - ex) < ex * 0.7 && Math.abs(y - E.at[0][1]) < ex * 0.9, (x, y, z) => z, 0) : 0, face = E ? { p: [hx, E.at[0][1], Math.max(E.at[0][2] + E.r[2] * 0.85, brow - 0.004)], s: Array(3).fill(Math.abs(E.at[0][0])), bone: 2 } : null;
  const m = b.mouth && b.mouth.length > 3 ? b.mouth : [hx, hy - R * 0.52, hz + R * 0.9, R * 0.27], mz = most((x, y, z, k) => k === 2 && Math.abs(y - m[1]) < R * 0.2 && Math.abs(x - m[0]) < R * 0.2, (x, y, z) => z, m[2]), mouth = { p: [m[0], m[1], mz], s: Array(3).fill(m[3]), bone: 2 };
  const trunk = (k) => k === 0 || k === 1, ny = hy - R * 1.12, nz = most((x, y, z, k) => trunk(k) && Math.abs(y - ny + 0.02) < 0.04 && Math.abs(x) < 0.05, (x, y, z) => z, 0.04), neck = { p: [0, ny, nz], s: [1, 1, 1], bone: 1 };
  const cx = 0.085, cy = ny - 0.13, cz = most((x, y, z, k) => trunk(k) && Math.abs(y - cy) < 0.05 && Math.abs(x - cx) < 0.05, (x, y, z) => z, 0.05), chest = { p: [cx, cy, cz], s: [1, 1, 1], bone: 1 };
  const J = b.J[3], sx = J[0] * 0.92, sy = most((x, y, z, k) => (k === 1 || k === 3) && Math.abs(x - sx) < 0.035 && y < ny + 0.06, (x, y) => y, J[1]), shoulder = { p: [sx, sy, J[2]], s: [1, 1, 1], bone: 1 }, shoulders = { p: [0, sy, J[2]], s: Array(3).fill(J[0]), bone: 1 };
  o = { hat, face, mouth, neck, chest, shoulder, shoulders }; SPACES.set(b, o); return o;
}

// ---- the people. cut, main, second (the shirt), trim, legs; wear: [shape, its colour]; hair, skin: dyed too
export const ROLES = {
  // the casino floor
  roulette1: { body: 0, cut: 'tails', main: 0x17151f, second: 0xf4efe2, trim: 0xf2c14e, legs: 0x17151f, wear: [['monocle'], ['handlebar', 0x2a1a10], ['bow', 0xc0182a], ['medal', 0xc0182a]] },
  roulette2: { body: 2, cut: 'jacket', main: 0x8a1030, second: 0xfdf6e8, trim: 0x14101a, legs: 0x14101a, hair: 0x2a120c, wear: [['rose', 0xe0243a], ['bow', 0x14101a], ['rosette', 0xf2c14e]] },
  bj1: { body: 4, cut: 'vest', main: 0xa8182e, second: 0xf6f0e2, trim: 0xf2c14e, legs: 0x1a1620, wear: [['visor', 0x22c46a], ['bow', 0x14101a], ['badge', 0xa8182e]] },
  bj2: { body: 3, cut: 'vest', main: 0x1c3fa0, second: 0xf2ecdc, trim: 0xffd34a, legs: 0x1b1c2a, wear: [['bowler', 0x17181f], ['walrus', 0x23150c], ['bow', 0xd8232c], ['badge', 0x1c3fa0]] },
  bj3: { body: 10, cut: 'jacket', main: 0x0f6a46, second: 0x14121a, trim: 0xd8c070, legs: 0x14121a, wear: [['patch'], ['tie', 0xd8c070], ['rosette', 0x6b2230]] },
  poker: { body: 6, cut: 'braces', main: 0xf2ead6, second: 0xf2ead6, trim: 0x7a1420, legs: 0x22242e, wear: [['visor', 0x1fd07a], ['cigar'], ['bow', 0x17131a]] },
  reddoor: { body: 7, cut: 'tails', main: 0xc8101c, second: 0xfff6e4, trim: 0xffcc33, legs: 0x151018, wear: [['tophat', 0xffc22a], ['handlebar', 0x17100c], ['bow', 0xffc22a], ['rosette', 0xfff1b0]] },
  fireball: { body: 0, cut: 'burnt', main: 0x2b2421, second: 0x2b2421, trim: 0xff7a1a, legs: 0x1c1816, skin: [0.34, 0.17, 0.1], hair: 0x17120f, wear: [['singe'], ['walrus', 0x1c1512]] },
  bigwheel: { body: 3, cut: 'stripes', main: 0xf4ecd8, second: 0x14866a, trim: 0xd8232c, legs: 0x23304a, wear: [['boater', 0xd8232c], ['handlebar', 0x3a2010]] },
  // the bars, the desks, the shops
  bar1: { body: 9, cut: 'vest', main: 0x3a1450, second: 0xfaf4e6, trim: 0xf2c14e, legs: 0x17141c, hat: 0x3a1450, wear: [['bow', 0x3a1450], ['towel', 0x6a2a9a]] },
  bar2: { body: 8, cut: 'apron', main: 0x17627a, second: 0xf6e4c8, trim: 0xf2c14e, legs: 0x2a2430, hat: 0xc8303a, wear: [['kerchief', 0xc8303a], ['towel', 0x17627a]] },
  cashier: { body: 6, cut: 'vest', main: 0x2e5c3a, second: 0xe8e2d0, trim: 0xf2c14e, legs: 0x2a2630, wear: [['visor', 0x2ac860], ['tie', 0x2a2040], ['badge', 0x2e5c3a]] },
  pawn: { body: 9, cut: 'jacket', main: 0x5a3a1e, second: 0xe6d9b8, trim: 0xd8a83a, legs: 0x32281e, wear: [['loupe'], ['bowler', 0x4a2e18], ['pencil'], ['tie', 0x5a1a22]] },
  plane: { body: 0, cut: 'double', main: 0x7a4a22, second: 0x7a4a22, trim: 0xf2c14e, legs: 0x2e3a2c, wear: [['flyer', 0x6a3c1c], ['walrus', 0x6a3c1c], ['kerchief', 0xfaf6ec]] },
  uplata: { body: 6, cut: 'vest', main: 0x20583c, second: 0xf2ecda, trim: 0xf2c14e, legs: 0x22202a, wear: [['visor', 0x22c46a], ['pencil'], ['tie', 0x8a1c2a], ['badge', 0x20583c]] },
  isplata: { body: 2, cut: 'braces', main: 0xf4ecd8, second: 0xf4ecd8, trim: 0x1f4a8a, legs: 0x22304a, wear: [['pencil'], ['bow', 0xd8232c], ['badge', 0x1f4a8a]] },
  scratch: { body: 4, cut: 'jacket', main: 0xd8a010, second: 0xfdf6e8, trim: 0x8a1c2a, legs: 0x241c30, wear: [['rose', 0xd8232c], ['bow', 0x8a1c2a], ['badge', 0xb8142c]] },
  grill: { body: 11, cut: 'apron', main: 0x8a1c1c, second: 0xf2efe6, trim: 0x2a1a14, legs: 0x23222a, hat: 0xf8f6f0, wear: [['kerchief', 0xd8232c]] },
  popcorn: { body: 3, cut: 'stripes', main: 0xfaf4e6, second: 0xd8232c, trim: 0xffd34a, legs: 0x2a3a5e, wear: [['paper', 0xd8232c], ['bow', 0x1d2f5c]] },
  // sent for after the cougar (hunt.js): the medics, and who brings the new one in his cage
  medic: { body: 0, cut: 'double', main: 0xf6f6f2, second: 0xf6f6f2, trim: 0xe01020, legs: 0xf0f0ec, wear: [['medic'], ['badge', 0xe01020]] },
  zoo: { body: 0, cut: 'overalls', main: 0x6a7a34, second: 0xd8b878, trim: 0xf2c14e, legs: 0x6a7a34, wear: [['boater', 0x3a5a22], ['walrus', 0x4a2c14], ['kerchief', 0xd8232c]] },
  miner1: { body: 0, cut: 'overalls', main: 0x2f5484, second: 0xb8552a, trim: 0xf2c14e, legs: 0x2f5484, wear: [['miner', 0xf2b41a], ['walrus', 0x2a1a10]] },
  miner2: { body: 7, cut: 'overalls', main: 0x5a5a34, second: 0x9a2c28, trim: 0xf2c14e, legs: 0x5a5a34, wear: [['miner', 0xe8641a], ['beard', 0x241610]] },
  // the fruit stall's two, the boat's caller
  mica: { body: 9, cut: 'apron', main: 0x2e7a3a, second: 0x9ab0cc, trim: 0xf2e8c8, legs: 0x3a3430, hat: 0x5a4a36, wear: [['pencil'], ['rosette', 0xd8232c]] },
  rada: { body: 1, cut: 'apron', main: 0xa82840, second: 0xf0b4c4, trim: 0xfdf0e0, legs: 0x4a2a44, wear: [['rose', 0xf2c11a], ['badge', 0xa82840]] },
  goca: { body: 8, cut: 'sailor', main: 0xfaf8f2, second: 0x1d2f6c, trim: 0xd81b60, legs: 0x1d2f6c, wear: [['sailor', 0xd81b60]] },
  // the wheel's three in the treasure cave (their scarves and striped shirts are their own: these are the pirate's rest)
  pirate1: { body: 3, cut: 'stripes', main: 0xf4ead6, second: 0xb8242c, trim: 0x2a1a14, legs: 0x3a2a22, wear: [['patch'], ['beard', 0x1c120c]] }, pirate2: { body: 10, cut: 'stripes', main: 0xd8a03c, second: 0x4a2a1a, trim: 0xb8242c, legs: 0x2a2a3a, wear: [['parrot'], ['handlebar', 0x17100c]] }, pirate3: { body: 7, cut: 'stripes', main: 0x4a78b8, second: 0xf4ead6, trim: 0xd8232c, legs: 0x22222a, wear: [['patch'], ['medal', 0xd8232c]] },
};
export const roleWear = (name) => ROLES[name].wear.map(([shape, c]) => ({ shape, c: c === undefined ? 0xffffff : c }));
// what skin.js rowsOf is told of somebody in a role (no print on the chest, no pattern of the crowd's)
export function dressOf(name) {
  const r = ROLES[name], w = { top: hex(r.main), legs: hex(r.legs), patc: hex(r.second), pat: CUT[r.cut], print: false, hat: hex(r.hat !== undefined ? r.hat : r.main), trim: hex(r.trim) }; if (r.hair !== undefined) w.hair = hex(r.hair); if (r.skin) w.skin = r.skin.slice(); return w;
}
// a role's things on a body, as plain geometry in the body's own metres: add(geometry, colour, bone)
export function wearOn(name, b, add) {
  const sp = spacesOf(b); for (const { shape, c } of roleWear(name)) { const [space, parts] = SHAPES[shape], f = sp[space]; if (!f) continue; for (const [g, col] of parts()) { g.scale(...f.s).translate(...f.p); add(g, col === null ? c : col, f.bone); } }
}
