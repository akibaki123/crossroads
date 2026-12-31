// The twelve heads (the looks round, 22 Dec): skull, jaw, cheeks, brow, nose, chin and neck as one surface each
// (sculpt.js), and the hair, hats and glasses on it. One idea a person, the thing you would draw in a caricature:
//
//   Gary    a fire hydrant: no neck, a jaw wider than his skull, a moustache wider than his mouth, four hairs combed over the shine
//   Doris   an owl in a purple cloud: a small face, a chin that isn't there, the perm twice as wide as she is
//   Chad    a chin with a mullet: a square jaw with a cleft, a low forehead, a quiff in front, a curtain behind, shades parked on top
//   Tiny    a mountain with a pebble on it: a small skull that melts down into jowls and a neck wider than the head
//   Karen   an exclamation mark: a long face, cheekbones, a pointed chin, hair pulled so tight it lifts the brows, a bun with two pins
//   Kevin   a giraffe: a long neck with an Adam's apple, ears like a cup's, a tuft through the hole of a cap put on backwards, a plaster
//   Nigel   an egg: all forehead, a long nose, no chin, eleven hairs parted with a ruler
//   Tony    a tomato: a round head on three chins, a nose like a bulb, oiled hair with a widow's peak
//   Jade    a mushroom: a fat beanie down to the eyes, straight black hair out of it, a stud in the nose, a mouth that can't be bothered
//   Gramps  an old turtle: the head low and forward, the biggest ears, a nose that kept growing, a white broom under it
//   Damien  a curtain: a long hollow face between two sheets of black hair, a beard of eleven hairs
//   Chef    a ham actor under a mushroom: a soft leaning hat, a waxed moustache with curls, a tuft on the chin
//
// Units inside: shares of the head's half sizes (rig.js headR3), its middle at 0, his left +x, up +y, the face +z.

import * as THREE from 'three';
import { Field, Clay, placed, shoot, normalAt, columns, clamp, mix, sm, V } from './sculpt.js';
import { NECK } from './more-bodies.js';
import { customOf, kept } from './custom.js';

const PI = Math.PI, TAU = PI * 2;
// bones: 0 body, 1 pelvis, 2 chest, 3 neck, 4 head, 5 jaw, 6 / 7 the cheeks (his left / right), 8 / 9 the shoulders
export const BONES = 10, JAW = 5, CHEEK = 6, SHOULDER = 8;

const D = {
  cran: [0.9, 0.8, 0.88, 0.2, -0.1], face: [0.72, 0.66, 0.72, -0.32, 0.12], chin: [-0.82, 0.52, 0.17, 1.2], cheek: [0.42, -0.34, 0.52, 0.27], bone: 0, brow: 0.09, browY: 0.2, sock: 0.13,
  muz: [0.36, 0.24, 0.24], jowl: 0, neck: [0.4, 0.46], neckZ: -0.1, ear: [0.24, 0.0, 0.5], extra: null,
  nose: { y: -0.32, r: 0.14, w: 1, h: 0.9, len: 0.3, out: 0.5, wing: 0.5, up: 0 },
};
const HEADS = {
  zoki: { cran: [0.86, 0.8, 0.88, 0.2, -0.1], face: [0.94, 0.6, 0.78, -0.38, 0.06], chin: [-0.78, 0.5, 0.26, 1.7], cheek: [0.5, -0.32, 0.5, 0.28], brow: 0.15, browY: 0.24, jowl: 0.3, neck: [0.62, 0.72], muz: [0.46, 0.26, 0.24], ear: [0.25, -0.02, 0.7], nose: { y: -0.3, r: 0.19, w: 1.25, h: 0.85, len: 0.36, out: 0.55, wing: 0.7 } },
  mica: { cran: [0.88, 0.8, 0.86, 0.2, -0.1], face: [0.7, 0.6, 0.74, -0.24, 0.12], chin: [-0.76, 0.42, 0.15, 1.1], cheek: [0.46, -0.32, 0.54, 0.27], brow: 0.05, jowl: 0.14, neck: [0.32, 0.38], ear: [0.2, -0.04, 0.5], nose: { y: -0.3, r: 0.12, w: 1.05, h: 0.9, len: 0.26, out: 0.6, wing: 0.35, up: 0.7 } },
  gaga: { cran: [0.84, 0.74, 0.86, 0.22, -0.1], face: [0.84, 0.64, 0.74, -0.42, 0.1], chin: [-0.86, 0.6, 0.25, 1.75], cheek: [0.46, -0.24, 0.54, 0.2], bone: 0.13, brow: 0.13, browY: 0.2, neck: [0.5, 0.58], ear: [0.21, 0.0, 0.5], cleft: 1, nose: { y: -0.31, r: 0.135, w: 1, h: 0.95, len: 0.44, out: 0.7, wing: 0.5 } },
  baja: { cran: [0.8, 0.76, 0.82, 0.24, -0.1], face: [1.02, 0.6, 0.82, -0.42, 0.04], chin: [-0.74, 0.62, 0.22, 1.35], cheek: [0.56, -0.34, 0.46, 0.34], brow: 0.08, jowl: 0.46, neck: [1.0, 1.25], neckZ: -0.12, muz: [0.38, 0.24, 0.24], ear: [0.21, 0.02, 0.6], nose: { y: -0.27, r: 0.15, w: 1.2, h: 0.85, len: 0.12, out: 0.5, wing: 0.55 }, chins: 1 },
  cica: { cran: [0.86, 0.8, 0.86, 0.2, -0.1], face: [0.64, 0.66, 0.7, -0.32, 0.12], chin: [-0.92, 0.5, 0.115, 1.05], cheek: [0.42, -0.34, 0.5, 0.18], bone: 0.17, brow: 0.05, neck: [0.27, 0.33], muz: [0.3, 0.22, 0.22], ear: [0.18, -0.02, 0.45], nose: { y: -0.31, r: 0.088, w: 0.85, h: 0.95, len: 0.46, out: 0.95, wing: 0.35, up: 0.5 } },
  laki: { cran: [0.84, 0.8, 0.86, 0.2, -0.1], face: [0.62, 0.68, 0.7, -0.34, 0.12], chin: [-0.86, 0.48, 0.14, 1.15], cheek: [0.4, -0.38, 0.5, 0.2], brow: 0.06, neck: [0.25, 0.3], adam: 1, ear: [0.31, 0.0, 1.05], nose: { y: -0.29, r: 0.115, w: 0.95, h: 0.95, len: 0.3, out: 0.8, wing: 0.4, up: 1 } },
  profa: { cran: [0.96, 0.84, 0.9, 0.2, -0.06], face: [0.6, 0.62, 0.7, -0.3, 0.12], chin: [-0.8, 0.34, 0.12, 1.0], cheek: [0.4, -0.32, 0.5, 0.2], brow: 0.07, browY: 0.18, neck: [0.27, 0.32], adam: 0.7, muz: [0.3, 0.2, 0.24], ear: [0.24, -0.04, 0.6], nose: { y: -0.36, r: 0.118, w: 0.85, h: 1.1, len: 0.56, out: 1.15, wing: 0.35 } },
  kum: { cran: [0.88, 0.78, 0.88, 0.2, -0.1], face: [0.96, 0.62, 0.8, -0.36, 0.08], chin: [-0.76, 0.6, 0.2, 1.5], cheek: [0.52, -0.28, 0.52, 0.34], brow: 0.1, jowl: 0.4, neck: [0.72, 0.86], ear: [0.23, -0.02, 0.5], muz: [0.44, 0.24, 0.24], chins: 1, nose: { y: -0.31, r: 0.215, w: 1.12, h: 0.95, len: 0.3, out: 0.5, wing: 0.65 } },
  seka: { cran: [0.9, 0.8, 0.88, 0.2, -0.1], face: [0.7, 0.64, 0.74, -0.3, 0.12], chin: [-0.85, 0.5, 0.14, 1.2], cheek: [0.46, -0.3, 0.52, 0.24], bone: 0.13, brow: 0.05, neck: [0.29, 0.34], muz: [0.34, 0.25, 0.27], ear: [0.19, -0.04, 0.4], nose: { y: -0.31, r: 0.12, w: 1.15, h: 0.85, len: 0.22, out: 0.5, wing: 0.6 } },
  deda: { cran: [0.9, 0.78, 0.88, 0.2, -0.08], face: [0.8, 0.6, 0.72, -0.34, 0.1], chin: [-0.86, 0.6, 0.16, 1.25], cheek: [0.46, -0.24, 0.54, 0.22], brow: 0.13, browY: 0.22, jowl: 0.26, neck: [0.32, 0.42], neckZ: -0.02, adam: 0.8, ear: [0.37, -0.1, 0.75], nose: { y: -0.39, r: 0.2, w: 0.98, h: 1.18, len: 0.42, out: 0.62, wing: 0.55 } },
  zile: { cran: [0.86, 0.8, 0.86, 0.2, -0.1], face: [0.6, 0.7, 0.68, -0.36, 0.12], chin: [-0.93, 0.52, 0.135, 1.25], cheek: [0.42, -0.4, 0.44, 0.1], bone: 0.18, brow: 0.1, browY: 0.2, sock: 0.17, neck: [0.28, 0.34], adam: 0.8, ear: [0.2, -0.02, 0.4], nose: { y: -0.35, r: 0.112, w: 0.85, h: 1.1, len: 0.5, out: 0.95, wing: 0.4 } },
  sef: { cran: [0.88, 0.8, 0.88, 0.2, -0.1], face: [0.82, 0.62, 0.76, -0.34, 0.1], chin: [-0.82, 0.54, 0.18, 1.2], cheek: [0.48, -0.26, 0.55, 0.32], brow: 0.08, jowl: 0.18, neck: [0.4, 0.46], ear: [0.24, -0.02, 0.6], nose: { y: -0.32, r: 0.155, w: 0.95, h: 1.05, len: 0.4, out: 0.8, wing: 0.55, up: 0.3 } },
  bata: { cran: [0.88, 0.82, 0.88, 0.2, -0.1], face: [0.85, 0.64, 0.75, -0.38, 0.08], chin: [-0.87, 0.56, 0.23, 1.75], cheek: [0.46, -0.28, 0.52, 0.21], bone: 0.13, brow: 0.14, browY: 0.21, jowl: 0.13, neck: [0.8, 1.02], muz: [0.38, 0.24, 0.23], ear: [0.19, -0.02, 0.6], nose: { y: -0.31, r: 0.135, w: 1.15, h: 0.9, len: 0.4, out: 0.6, wing: 0.55 } },   // the bouncer, about thirty-five: a fist with eyes
  straza1: { cran: [0.9, 0.84, 0.9, 0.2, -0.1], face: [0.8, 0.66, 0.74, -0.36, 0.1], chin: [-0.85, 0.55, 0.2, 1.55], cheek: [0.45, -0.28, 0.52, 0.22], bone: 0.13, brow: 0.11, browY: 0.21, neck: [0.74, 0.92], muz: [0.4, 0.26, 0.25], ear: [0.2, -0.02, 0.45], nose: { y: -0.31, r: 0.14, w: 1.15, h: 0.9, len: 0.36, out: 0.55, wing: 0.6 } },
  straza2: { cran: [0.89, 0.82, 0.88, 0.2, -0.1], face: [0.86, 0.66, 0.76, -0.36, 0.08], chin: [-0.82, 0.55, 0.21, 1.5], cheek: [0.48, -0.28, 0.52, 0.27], brow: 0.1, jowl: 0.14, neck: [0.76, 0.94], muz: [0.42, 0.26, 0.25], ear: [0.2, -0.02, 0.45], nose: { y: -0.31, r: 0.15, w: 1.18, h: 0.9, len: 0.34, out: 0.55, wing: 0.62 } },
};
export const headOf = (id) => { const h = HEADS[id] || customOf(id)?.head || (NECK[id] ? { ...HEADS.sef, neck: NECK[id] } : HEADS.sef); return { ...D, ...h, nose: { ...D.nose, ...h.nose } }; };

// the skin of one head as a field, in shares; the neck goes down to `foot`
export function skullField(H, foot) {
  const F = new Field(), [cw, ch, cd, cy, cz] = H.cran, [fw, fh, fd, fy, fz] = H.face, [kx, ky, kz, kr] = H.cheek, [hy, hz, hr, hw] = H.chin;
  F.ell(0, cy, cz, cw, ch, cd, 0.1);
  F.ell(0, fy, fz, fw, fh, fd, 0.22);
  F.cap([0, -0.55, H.neckZ], [0, foot - 0.1, H.neckZ - 0.06], H.neck[0], H.neck[1], 0.12, { ix: H.neckX });
  F.ell(0, hy, hz, hr * hw, hr * 0.95, hr * 1.05, H.chinK ?? 0.16);
  if (H.cleft) { F.ell(0.1, hy + 0.01, hz + 0.13, 0.115, 0.13, 0.1, 0.07, { m: 1 }); F.cap([0, hy + 0.07, hz + 0.27], [0, hy - 0.1, hz + 0.24], 0.018, 0.018, 0.05, { cut: 1 }); }
  F.ell(kx, ky, kz, kr, kr * 0.92, kr, 0.16, { m: 1 });
  if (H.bone) F.cap([0.4, -0.2, 0.7], [0.72, -0.03, 0.28], H.bone * 0.8, H.bone, 0.13, { m: 1 });           // a cheekbone
  if (H.jowl) F.ell(0.5, -0.66, 0.26, H.jowl, H.jowl * 0.82, H.jowl * 1.1, 0.16, { m: 1 });
  if (H.chins) { F.ell(0, -1.0, 0.28, 0.62, 0.2, 0.5, 0.09); F.ell(0, -1.24, 0.2, 0.7, 0.2, 0.52, 0.09); }
  const [mw, mh, md] = H.muz; F.ell(0, H.muzY ?? -0.6, 0.62, mw, mh, md, 0.16);
  F.cap([0.06, H.browY - 0.02, 0.8], [0.52, H.browY + 0.02, 0.62], H.brow * 1.1, H.brow * 0.8, 0.12, { m: 1 });
  if (H.sock) F.ell(0.36, -0.07, 1.04, 0.25, 0.22, H.sock + 0.12, 0.12, { m: 1, cut: 1 });
  if (H.pad) F.ell(H.pad[0], H.pad[1], H.pad[2], H.pad[3], H.pad[4], H.pad[5], 0.17, { m: 1 });   // (custom.js: skin round an eye that is bigger or further out than a skull has room for)
  if (H.adam) F.ell(0, -1.16, H.neckZ + H.neck[0] * 0.92, 0.07, 0.1, 0.075 * H.adam, 0.07);
  const N = H.nose, z0 = 0.86, zt = z0 + N.r * N.out, r = N.r;
  if (N.len) F.cap([0, N.y + N.len, z0 - 0.06], [0, N.y + r * 0.3, zt - r * 0.25], r * 0.4 * Math.min(1, N.w), r * (N.stem ?? 0.55), 0.07, { tag: 'nose' });
  F.ell(0, N.y + r * 0.25 * N.up, zt, r * N.w * 0.86, r * N.h, r, 0.06, { tag: 'nose' });
  if (N.wing) F.ell(r * N.w * 0.74, N.y - r * N.h * 0.28, zt - r * 0.5, r * 0.62 * N.wing + r * 0.12, r * 0.5 * N.wing + r * 0.14, r * 0.62, 0.045, { m: 1, tag: 'nose' });
  return F;
}

// where the skin is, straight in front of (x, y): a table faces.js reads (the mouth, the brows and the eyes lie on it), the nose left out
const TX = 41, TY = 57;
class Front {
  constructor(f, c, r) {
    this.x0 = -r.x; this.dx = 2 * r.x / (TX - 1); this.y0 = c.y - r.y * 1.25; this.dy = r.y * 2.2 / (TY - 1); this.z = new Float32Array(TX * TY);
    for (let i = 0; i < TY; i++) for (let j = 0; j < TX; j++) { const x = this.x0 + j * this.dx, y = this.y0 + i * this.dy; let z = shoot(f, x, y, c.z - r.z * 0.2, 0, 0, 1, r.z * 1.7, 'nose'); this.z[i * TX + j] = z < 0.002 ? -1 : c.z - r.z * 0.2 + z; }
    // (beside the face there is nothing straight behind (x, y): the table goes on down the cheek's slope, so a moustache's end never jumps)
    const mid = (TX - 1) / 2; for (let i = 0; i < TY; i++) for (const s of [-1, 1]) for (let j = 1; j <= mid; j++) { const a = i * TX + mid + s * j, b = a - s; if (this.z[mid + i * TX] < 0) this.z[mid + i * TX] = 0; if (this.z[a] < this.z[b] - 3 * this.dx) this.z[a] = this.z[b] - 3 * this.dx; }
  }
  at(x, y) {
    let u = (x - this.x0) / this.dx, v = (y - this.y0) / this.dy; u = u < 0 ? 0 : u > TX - 1.001 ? TX - 1.001 : u; v = v < 0 ? 0 : v > TY - 1.001 ? TY - 1.001 : v;
    const i = u | 0, j = v | 0, a = u - i, b = v - j, z = this.z, k = j * TX + i; return (z[k] * (1 - a) + z[k + 1] * a) * (1 - b) + (z[k + TX] * (1 - a) + z[k + TX + 1] * a) * b;
  }
}

// how much a spot of the skin goes with the dropping jaw (shares; my: the mouth's height)
export function jawK(ny, nz, my) { return sm(my + 0.09, my - 0.2, ny) * sm(0.12, 0.46, nz); }
export const CHEEK_AT = [0.5, 0.25, 0.62], CHEEK_R = 0.36;   // (x, how far over the mouth, z), their reach
export function cheekK(nx, ny, nz, my) { const dx = Math.abs(nx) - CHEEK_AT[0], dy = ny - my - CHEEK_AT[1], dz = nz - CHEEK_AT[2]; const d = Math.sqrt(dx * dx + dy * dy * 1.3 + dz * dz) / CHEEK_R; return d < 1 ? (1 - d * d) ** 2 : 0; }

// a crooked face (custom.js only): the nose goes one way, the chin the other, one eye sits higher. k 0 to 1; shares in, shares out
export const bendX = (ny, nx = 0) => 0.1 * Math.exp(-(((ny + 0.3) / 0.17) ** 2) - (nx / 0.26) ** 2) - 0.15 * sm(-0.6, -0.98, ny) * (1 - sm(-1.0, -1.35, ny)), bendY = (nx) => 0.085 * Math.tanh(5 * nx);
const bent = (f, c, r, k) => (x, y, z, skip) => { const w = k * sm(-0.1, 0.6, (z - c.z) / r.z); return w ? f(x - w * r.x * bendX((y - c.y) / r.y, (x - c.x) / r.x), y - w * r.y * bendY((x - c.x) / r.x), z, skip) : f(x, y, z, skip); };

const SHAPES = kept(new Map(), null, true);
// a head's skin, once per person and size: { f (metres, head frame), front, H, eyeZ(x, y) }
export function headShape(id, B, k = B.k || 1) {
  const key = id + '|' + k.toFixed(4); let S = SHAPES.get(key); if (S) return S;
  const H = headOf(id), c = B.headC, r = B.headR3, foot = (-B.neck - c.y) / r.y;
  const F = skullField(H, foot), f0 = placed(F, c, r, B.headR), f = H.bend ? bent(f0, c, r, H.bend) : f0;
  S = { H, F, f, foot, front: new Front(f, c, r) }; SHAPES.set(key, S); return S;
}

// ------------------------------------------------------------------------------------------------
// what is on a head: LOOK.hair (bodies.js) says which. Everything returns into the clay, in the head bone's frame.
export function buildHead(id, B, L, skinHex, hairHex, my, low, uvOf) {
  const S = headShape(id, B), { H, f } = S, c = B.headC, r = B.headR3, R = B.headR, m = new Clay();
  const nk = H.neck[0] * r.x, nz = c.z + (H.neckZ - 0.03) * r.z;
  const W = (x, y, z) => {
    const nx = (x - c.x) / r.x, ny = (y - c.y) / r.y, zz = (z - c.z) / r.z, rho = Math.hypot(x, z - nz) / nk;
    const h = Math.max(sm(-0.6 * B.neck - 0.012, 0.004, y), sm(1.12, 1.5, rho) * sm(-0.55 * r.y, -0.3 * r.y, y));
    if (h < 0.985) { const n = sm(-B.neck - 0.015, -0.35 * B.neck, y), a = (1 - h) * n, b = (1 - h) * (1 - n), j = jawK(ny, zz, my) * h; return [4, h - j, 3, a, 2, b, JAW, j]; }
    const j = jawK(ny, zz, my), ck = cheekK(nx, ny, zz, my) * (1 - j) * 0.9; return [4, 1 - j - ck, JAW, j, nx > 0 ? CHEEK : CHEEK + 1, ck];
  };
  const blush = (x, y, z) => { const nx = (x - c.x) / r.x, ny = (y - c.y) / r.y, zz = (z - c.z) / r.z; const d = Math.hypot((Math.abs(nx) - 0.5) / 0.34, (ny + 0.3) / 0.3), n = Math.hypot(nx / 0.2, (ny - H.nose.y) / 0.22); return clamp(0.35 * sm(-1.6, -0.3, ny) + 0.65 * (zz > 0 ? Math.max(1 - d * d, 1 - n * n, 0) : 0), 0, 1); };
  // ---- the skin: rows from the foot of the neck up over the crown, close together over the face
  const fine = !low && L.fine || 1, rows = [], z0 = 0, N = low ? 0.62 : fine;   // (fine: a head seen as big as the screen, the face editor's)
  const add = (n, a, b) => { n = Math.max(1, Math.round(n * N)); for (let i = 0; i < n; i++) { const t = i / n; rows.push({ y: c.y + mix(a[0], b[0], t) * r.y, el: mix(a[1], b[1], t), z: z0 }); } };
  add(3, [S.foot - 0.12, -0.35], [Math.min(-0.95, S.foot + 0.12), 0]); add(2, [Math.min(-0.95, S.foot + 0.12), 0], [-0.86, -0.42]); add(3, [-0.86, -0.42], [0, -1.12]);
  add(15, [0, -1.12], [0, -0.1]); add(8, [0, -0.1], [0, 0.5]); add(6, [0, 0.5], [0, PI / 2 - 0.02]); rows.push({ y: c.y, el: PI / 2 - 0.004, z: z0 });
  const cols = columns(Math.round(42 * (low ? 0.65 : fine)), L.scalp ? 3.0 : 2.3);
  if (L.scalp) { const a = Math.atan(H.nose.r * H.nose.w * r.x / r.z), n = low ? 4 : 13; for (const s of [-1, 1]) for (let i = 0; i < n; i++) cols.push(s * a * mix(0.55, 1.45, (i + 0.5) / n)); cols.sort((p, q) => p - q); }   // (the side of a nose is steep: more of the grid stands there)
  m.field(f, rows, cols, { far: Math.max(r.x, r.y, r.z) * 2.1, w: W, blush, code: 0, uv: uvOf, reach: R * 0.22, ao: 0.6, color: 0xffffff, keep: L.hair === 'horseshoe' || L.hair === 'bald' || L.scalp ? null : (p) => { const y = (p.y - c.y) / r.y, z = (p.z - c.z) / r.z; return y < 0.8 && (z > -0.35 || y < (L.hair === 'toque' ? 0.62 : 0.25)); } });   // (the scalp under the hair is not drawn)
  // ---- the tools the hair is made with
  const hc = L.hatUp ? V(c.x, c.y + L.hatUp * r.y, c.z) : c;   // (custom.js: a hat sits higher over eyes that do)
  const n3 = V(0, 0, 0), out = (p, by = 0.05) => { for (let i = 0; i < 6; i++) { const d = f(p.x, p.y, p.z); if (d >= by * R) break; normalAt(f, p.x, p.y, p.z, n3); p.addScaledVector(n3, by * R - d + 0.0004); } return p; };
  const P = L.scalp ? (x, y, z) => out(V(hc.x + x * r.x, hc.y + y * r.y, hc.z + z * r.z)) : (x, y, z) => V(c.x + x * r.x, c.y + y * r.y, c.z + z * r.z);   // (custom.js: a strand goes round a cheek, never through it)
  // the spot on the skin in a direction from the head's middle, lifted by `up` (shares of R)
  const on = (x, y, z, up = 0) => { const l = Math.hypot(x, y, z) || 1, dx = x / l, dy = y / l, dz = z / l, t = shoot(f, c.x, c.y, c.z, dx, dy, dz, R * 1.7); const p = V(c.x + dx * t, c.y + dy * t, c.z + dz * t); if (up) { normalAt(f, p.x, p.y, p.z, n3); p.addScaledVector(n3, up * R); } return p; };
  const face = (x, y, up = 0) => { const X = c.x + x * r.x, Y = c.y + y * r.y; const p = V(X, Y, S.front.at(X, Y)); normalAt((a, b, q) => f(a, b, q, 'nose'), p.x, p.y, p.z, n3); return p.addScaledVector(n3, up * R); };
  const hair = new THREE.Color(hairHex), tone = (k, col = hair) => new THREE.Color(col).multiplyScalar(k);
  const lk = (n) => (low ? Math.max(3, Math.round(n * 0.66)) : fine > 1 ? Math.round(n * fine) : n);
  const lock = (pts, w, o = {}) => m.lock(pts, Array.isArray(w) ? w.map((q) => q * R) : (t) => w(t) * R, { code: 5, bone: 4, color: hair, flat: 0.55, ...o, seg: low ? 4 : (o.seg || 5) + (fine > 1 ? 4 : 0), n: lk(Math.max(3, Math.round((o.n || 6) * 0.85))) });
  // a shell of hair or cloth: a field of its own (shares), read from the head's middle; what lies under the skin is not drawn
  const shell = (build, o = {}) => {
    const G = new Field(); build(G); if (o.warp) G.warp = o.warp; const g = placed(G, hc, r, R), rs = [], n = lk(o.rows || 18), e0 = o.from ?? -0.9;
    for (let i = 0; i <= n; i++) rs.push({ y: hc.y + (o.y || 0) * r.y, z: c.z, el: mix(e0, PI / 2 - 0.004, i / n) });
    m.field(g, rs, columns(lk(o.cols || 34), o.front || 1), { far: R * (o.far || 2.2), code: o.code ?? 5, bone: 4, color: o.color ?? hair, reach: R * (o.reach || 0.12), w: o.w, uv: o.uv, shade: o.shade, paint: o.paint, keep: (p) => f(p.x, p.y, p.z) > (o.min ?? -0.0012) });
    return g;
  };
  // ---- ears: a rim, a lobe and a dark hollow
  { const [es0, ey0, eo] = H.ear, hide = L.scalp ? L.earsUnder && es0 < 0.36 : L.hair === 'long' || L.hair === 'beanie' || L.hair === 'perm' || L.hair === 'capback' && false;
    if (!hide || L.hair === 'beanie') for (const sx of [-1, 1]) {
      const q = (H.bend || 0) * sx, es = es0 * (1 + 0.16 * q), ey = ey0 + 0.13 * q, s = es * R;
      const a = on(sx, ey, -0.12, -0.02), out = V(sx * (0.35 + eo * 0.5), 0, -0.65 + eo * 0.1).normalize(), up = V(0, 1, -0.12).normalize();
      const at = (o, u) => a.clone().addScaledVector(out, o * s).addScaledVector(up, u * s), sk = new THREE.Color(skinHex), eb = { code: 0, bone: 4, blush: 0.8 };
      const nn = V(0, 0, 0).crossVectors(out, up).multiplyScalar(sx).negate(); if (nn.z < 0) nn.negate();
      m.lock([at(-0.05, 0.55), at(0.42, 0.98), at(0.95, 0.75), at(1.02, 0.1), at(0.72, -0.5), at(0.3, -0.95), at(-0.05, -0.75)], [s * 0.2, s * 0.24, s * 0.22, s * 0.24, s * 0.1], { ...eb, color: sk, seg: low ? 4 : fine > 1 ? 10 : 6, n: low ? 7 : fine > 1 ? 24 : 12, up: nn, grad: 0.1 });
      m.sheet(fine > 1 ? 14 : 4, 4, (u, v, p) => { const an = u * TAU, q = v * 0.9; p.copy(at(0.42 + Math.cos(an) * 0.5 * q, 0.1 + Math.sin(an) * 0.72 * q)).addScaledVector(nn, -s * 0.05 * (1 - v)); }, { ...eb, color: sk.clone().multiplyScalar(0.62), both: true });
    } }
  dressHead({ id, B, L, m, H, S, f, P, on, face, hair, tone, lock, shell, lk, low, fine, c: hc, c0: c, r, R, skinHex, my, W, uvOf, out });
  return m;
}

// ------------------------------------------------------------------------------------------------ hair, hats, glasses, what hangs on an ear
const fall = (len) => (x, y, z) => y; // (kept for reading: a lock hangs with the head)
function dressHead(X) {
  const { id, B, L, m, H, S, f, P, on, hair, tone, lock, shell, low, fine, c, r, R, skinHex } = X;
  const face = L.hatUp ? (x, y, up) => X.face(x, y + L.hatUp, up) : X.face;
  const az = (x, z) => Math.atan2(x, z), W5 = { code: 5, bone: 4 };
  // hair that hangs past the jaw goes partly with the neck and the chest, so a turned head doesn't drag it through a shoulder
  const hang = (y0, y1) => (x, y, z) => { const t = 0.75 * (1 - sm(c.y + y1 * r.y, c.y + y0 * r.y, y)); return [4, 1 - t, 2, t]; };
  switch (L.hair) {
    case 'horseshoe': {
      shell((G) => { G.ell(0.74, -0.02, -0.36, 0.26, 0.36, 0.52, 0.14, { m: 1 }); G.ell(0, -0.12, -0.76, 0.86, 0.38, 0.3, 0.2); G.ell(0.86, 0.02, 0.02, 0.11, 0.24, 0.14, 0.08, { m: 1 }); }, { rows: 16, cols: 40, from: -0.8, reach: 0.18, warp: (x, y, z) => 0.028 * Math.sin(az(x, z) * 15 + y * 5) + 0.012 * Math.sin(az(x, z) * 31 + 2) });
      // four hairs combed over the shine, from his left ear to his right
      for (let k = 0; k < 4; k++) { const z = 0.28 - k * 0.2; lock([on(0.95, 0.42, z * 0.6 - 0.1, 0.02), on(0.62, 0.9, z, 0.035), on(0.0, 1.1, z + 0.08, 0.03), on(-0.6, 0.86, z + 0.1, 0.025), on(-0.86, 0.52, z + 0.05, 0.005)], [0.035, 0.034, 0.03, 0.022, 0.006], { n: 12, seg: 5, flat: 0.5, up: (t, p) => p.clone().sub(c) }); }
      break;
    }
    case 'perm': { // one cloud, every curl a mass of its own
      let sd = 5; const rn = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
      const g = shell((G) => {
        G.ell(0, 0.34, -0.2, 1.0, 0.86, 0.92, 0.1);
        for (let k = 0; k < 40; k++) { const u = (k + 0.5) / 40, y = 1 - 1.55 * u, a = k * 2.39996, s = Math.sqrt(Math.max(0, 1 - y * y)), x = Math.sin(a) * s, z = Math.cos(a) * s; if (z > 0.3 && y < 0.66) continue; const q = 1.0 + 0.1 * rn(), b = 0.3 + 0.07 * rn(); G.ell(x * 1.08 * q, 0.26 + y * 0.96 * q, -0.16 + z * 0.92 * q, b, b, b, 0.035); }
        for (const x of [0.3, 0.64]) G.ell(x, 0.84 - x * 0.24, 0.66 - x * 0.4, 0.22, 0.2, 0.2, 0.03, { m: 1 });
        G.ell(0, 0.88, 0.7, 0.2, 0.17, 0.18, 0.03); G.ell(0, 0.12, 1.1, 0.62, 0.46, 0.5, 0.05, { cut: 1 });
      }, { rows: 24, cols: 46, front: 1.25, from: -0.75, far: 2.4, reach: 0.22, warp: (x, y, z) => 0.018 * Math.sin(x * 19 + y * 6) * Math.sin(y * 17 + z * 7) * Math.sin(z * 18), shade: (p) => 0.86 + 0.24 * sm(0, 1.1, (p.y - c.y) / r.y) });
      break;
    }
    case 'mullet': {
      shell((G) => { G.ell(0, 0.3, -0.16, 0.96, 0.8, 0.9, 0.1); G.ell(0, 0.0, -0.62, 0.8, 0.6, 0.42, 0.14); G.ell(0, 0.1, 1.1, 0.62, 0.42, 0.6, 0.06, { cut: 1 }); G.ell(0.98, -0.42, 0.28, 0.32, 0.5, 0.52, 0.05, { m: 1, cut: 1 }); }, { rows: 16, cols: 36, warp: (x, y, z) => 0.02 * Math.sin(Math.atan2(x, y + 0.5) * 17) });
      // the quiff: up from the forehead and back over
      for (let k = 0; k < 8; k++) { const u = k / 7 * 2 - 1, x = u * 0.56, e = 1 - u * u; lock([on(x, 0.56, 0.8, -0.04), on(x * 1.12, 0.9, 0.7, 0.16 + 0.1 * e), on(x * 1.08, 1.12, 0.3, 0.3 + 0.13 * e), on(x, 1.2, -0.25, 0.08)], [0.1, 0.17, 0.15, 0.015], { n: 8, seg: 6, flat: 0.72, up: (t, p) => p.clone().sub(c), color: tone(0.92 + 0.3 * ((k * 0.618) % 1)) }); }
      // the curtain behind: long, streaked, flipped out at the ends
      for (let k = 0; k < 11; k++) { const a = PI + (k / 10 * 2 - 1) * 1.38, sx = Math.sin(a), cz = Math.cos(a), len = 1.5 + 0.16 * ((k * 7) % 3); const p0 = on(sx, 0.1, cz, 0.0); lock([p0, P(sx * 1.0, -0.42, cz * 0.92 - 0.04), P(sx * 0.82, -0.95, cz * 0.86 - 0.08), P(sx * 0.98, -len + 0.12, cz * 1.05 - 0.12), P(sx * 1.22, -len, cz * 1.3 - 0.14)], [0.12, 0.17, 0.155, 0.11, 0.006], { n: 9, up: (t, p) => V(sx, 0, cz), color: tone(1.12 + 0.55 * ((k * 0.618) % 1)), w: hang(-0.95, -0.3) }); }
      for (const sx of [-1, 1]) lock([on(sx, 0.2, 0.14, -0.01), on(sx, -0.06, 0.2, 0.012), on(sx, -0.3, 0.26, 0.0)], [0.1, 0.1, 0.05], { flat: 0.4, up: V(sx, 0, 0), n: 4 }); // sideburns
      break;
    }
    case 'buzz': // three millimetres all over and a cowlick his mother still wets
      shell((G) => { G.ell(0, 0.26, -0.12, 0.83, 0.765, 0.84, 0.1); G.ell(0, 0.1, 1.04, 0.68, 0.6, 0.62, 0.05, { cut: 1 }); G.ell(0, -0.52, -0.1, 1.4, 0.5, 1.4, 0.05, { cut: 1 }); }, { rows: 18, cols: 36, front: 1.5, from: -0.4, warp: (x, y, z) => 0.006 * Math.sin(x * 40) * Math.sin(z * 40 + y * 30) });
      for (let k = 0; k < 4; k++) lock([on(0.1 + k * 0.06, 1, 0.32, -0.01), on(0.02 + k * 0.1, 1.05, 0.46, 0.14), on(-0.16 + k * 0.14, 1.0, 0.7, 0.2 - 0.03 * k)], [0.06, 0.06, 0.006], { n: 5, flat: 0.6 });
      break;
    case 'bun': {
      const q = P(0, 1.02, -0.5);
      shell((G) => { G.ell(0, 0.22, -0.12, 0.935, 0.85, 0.94, 0.1); G.ell(0, 0.02, 1.12, 0.66, 0.56, 0.55, 0.05, { cut: 1 }); G.ell(1.05, -0.5, 0.2, 0.36, 0.5, 0.6, 0.05, { m: 1, cut: 1 }); }, { rows: 21, cols: 50, front: 1.6, warp: (x, y, z) => { const dy = y - 1.02, dz = z + 0.5; return 0.011 * Math.sin(Math.atan2(x, dy * -0.77 + dz * 0.64) * 26); } });
      const G = new Field(); G.ell(0, 0, 0, 1, 0.86, 1, 0.1); G.warp = (x, y, z) => 0.05 * Math.sin(Math.atan2(x, z) * 3 + y * 9); const s = R * 0.36, g = placed(G, q, V(s, s, s), s), rs = []; for (let i = 0; i <= X.lk(10); i++) rs.push({ y: q.y, z: q.z, el: mix(-1.2, PI / 2 - 0.01, i / X.lk(10)) });
      // (the field reader starts its rays on the x = 0 line at z: the bun has its own middle)
      m.field(g, rs, columns(X.lk(18), 1), { far: s * 1.6, ...W5, color: hair, reach: s * 0.4 });
      m.sheet(14, 4, (u, v, p) => { const a = -u * TAU, b = v * TAU; p.set(q.x + Math.cos(a) * s * (0.86 + 0.13 * Math.cos(b)), q.y - s * 0.62 + Math.sin(b) * s * 0.13 - Math.cos(a - PI / 2) * 0, q.z + Math.sin(a) * s * (0.86 + 0.13 * Math.cos(b))); }, { bone: 4, code: 1, color: 0xd9a51c, both: true });
      for (const sx of [-1, 1]) { const a = V(q.x + sx * s * 1.5, q.y + s * 0.85, q.z + s * 0.2), b = V(q.x - sx * s * 1.1, q.y - s * 0.5, q.z - s * 0.1); m.lock([a, b], [s * 0.05, s * 0.035], { bone: 4, code: 6, color: 0xc8202e, seg: 5, n: 1 }); m.ball(a, s * 0.14, { bone: 4, code: 6, color: 0xf2c230 }); }
      lock([on(0.9, 0.34, 0.3, 0.02), on(0.92, 0.1, 0.42, 0.04), on(0.86, -0.22, 0.5, 0.05), on(0.8, -0.46, 0.46, 0.12)], [0.03, 0.036, 0.028, 0.004], { n: 8, seg: 4 }); // the one that got away
      break;
    }
    case 'capback': {
      const cap = L.capCol, dk = new THREE.Color(cap).multiplyScalar(0.72);
      shell((G) => { G.ell(0, 0.34, -0.1, 0.99, 0.8, 0.99, 0.1); G.ell(0, -0.42, 0.0, 1.6, 0.74, 1.6, 0.03, { cut: 1 }); }, { rows: 18, cols: 40, from: -0.1, y: 0.2, code: 1, color: cap, min: -0.01, shade: (p) => { const a = az(p.x - c.x, p.z - c.z + 0.1 * R), s = Math.abs(((a / (PI / 3) + 6.5) % 1) - 0.5); return s < 0.05 ? 0.74 : 1; } });
      m.sheet(26, 3, (u, v, p) => { const a = -u * TAU, k = 1.0 + 0.045 * Math.sin(v * PI); p.set(c.x + Math.cos(a) * r.x * 0.975 * k, c.y + r.y * (0.27 + 0.12 * v), c.z + Math.sin(a) * r.z * 0.975 * k - 0.1 * r.z); }, { bone: 4, code: 1, color: dk });
      // the hole over the strap, on his forehead: skin in it, and the tuft that lives there
      m.sheet(10, 3, (u, v, p) => { const a = PI * (1 - u), q = face(Math.cos(a) * 0.3 * v, 0.47 + Math.sin(a) * 0.3 * v, 0); p.set(q.x, q.y, 0); const ex = (q.x - c.x) / r.x / 0.99, ey = ((q.y - c.y) / r.y - 0.34) / 0.8; p.z = c.z - 0.1 * r.z + 0.99 * r.z * Math.sqrt(Math.max(0, 1 - ex * ex - ey * ey)) + R * 0.012; }, { bone: 4, code: 0, color: new THREE.Color(skinHex).multiplyScalar(0.8), both: true });
      m.lock(Array.from({ length: 9 }, (_, i) => { const a = PI * i / 8, x = Math.cos(a) * 0.31, y = 0.47 + Math.sin(a) * 0.31, ey = (y - 0.34) / 0.8, ex = x / 0.99; return V(c.x + x * r.x, c.y + y * r.y, c.z - 0.1 * r.z + 0.99 * r.z * Math.sqrt(1 - ex * ex - ey * ey) + R * 0.02); }), R * 0.028, { bone: 4, code: 1, color: dk, n: 14, seg: 5 });
      if (!L.under) for (let k = 0; k < 7; k++) { const u = k / 6 * 2 - 1; const b = P(u * 0.2, 0.51, 0.83); lock([b, P(u * 0.28, 0.77 - Math.abs(u) * 0.05, 1.02), P(u * 0.36 + 0.05, 0.82 - Math.abs(u) * 0.12, 1.18), P(u * 0.4 + 0.14, 0.56 + 0.1 * ((k * 5) % 3) / 2, 1.24 - 0.06 * Math.abs(u))], [0.06, 0.12, 0.105, 0.012], { n: 8, flat: 0.75, color: tone(0.9 + 0.3 * ((k * 0.618) % 1)) }); }
      // the peak, behind; the button
      m.sheet(8, 5, (u, v, p) => { const x = u * 2 - 1, w = 0.62 * Math.sqrt(1 - 0.35 * v * v); p.set(c.x + x * w * r.x, c.y + r.y * (0.24 - 0.2 * v - 0.12 * x * x), c.z - r.z * (0.88 + 0.72 * v * Math.sqrt(1 - 0.72 * x * x) - 0.24 * x * x)); }, { bone: 4, code: 1, color: cap, both: true, thick: 0.006 });
      m.ball(P(0, 1.14, -0.1), [R * 0.07, R * 0.04, R * 0.07], { bone: 4, code: 1, color: dk });
      if (!L.under) for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) lock([on(sx, 0.16, 0.1 - k * 0.22, 0.0), on(sx, -0.1, 0.06 - k * 0.25, 0.05), on(sx, -0.34 - 0.05 * k, 0.1 - k * 0.3, 0.06)], [0.1, 0.09, 0.005], { flat: 0.45, up: V(sx, 0, 0), n: 4, color: tone(0.85 + 0.15 * k) });
      break;
    }
    case 'parting': {
      shell((G) => { G.ell(0, 0.3, -0.14, 1.0, 0.8, 0.92, 0.1); G.ell(-0.05, 0.12, 1.12, 0.72, 0.52, 0.56, 0.06, { cut: 1 }); G.ell(1.04, -0.55, 0.22, 0.4, 0.55, 0.62, 0.05, { m: 1, cut: 1 }); G.cap([0.5, 0.86, 0.72], [0.42, 1.14, -0.5], 0.03, 0.03, 0.05, { cut: 1 }); }, { rows: 20, cols: 46, front: 1.3, warp: (x, y, z) => 0.012 * Math.sin((z + 0.25 * x) * 24), shade: (p) => (!L.scalp && Math.abs(p.x - c.x) / r.x > 0.82 ? 1.35 : 1) });
      for (let k = 0; k < 6; k++) { const z = 0.66 - k * 0.2; lock([on(0.44, 0.94, z * 0.9, 0.02), on(0.1, 1.0, z, 0.15 - 0.012 * k), on(-0.42, 0.88, z * 1.02, 0.12), on(-0.84, 0.46, z * 0.9 - 0.02, 0.05)], [0.05, 0.11, 0.11, 0.01], { n: 8, flat: 0.6, up: (t, p) => p.clone().sub(c), color: tone(0.94 + 0.22 * ((k * 0.618) % 1)) }); }
      lock([on(0.3, 1, -0.55, 0), on(0.34, 1.1, -0.7, 0.16), on(0.24, 1.0, -1.0, 0.24)], [0.03, 0.03, 0.004], { n: 5, seg: 4 });   // the one the ruler missed
      break;
    }
    case 'slick': {
      shell((G) => { G.ell(0, 0.27, -0.16, 0.95, 0.82, 0.95, 0.1); G.ell(0.34, 0.24, 1.08, 0.4, 0.58, 0.56, 0.05, { m: 1, cut: 1 }); G.ell(1.04, -0.5, 0.26, 0.34, 0.52, 0.56, 0.05, { m: 1, cut: 1 }); }, { rows: 18, cols: 44, front: 1.3, warp: (x, y, z) => 0.017 * Math.sin(Math.atan2(x, y + 0.35) * 20) });
      for (let k = 0; k < 7; k++) { const a = PI + (k / 6 * 2 - 1) * 1.05, sx = Math.sin(a), cz = Math.cos(a); lock([on(sx, -0.05, cz, 0.0), P(sx * 0.98, -0.42, cz * 1.0), P(sx * 1.06, -0.66, cz * 1.16), P(sx * 1.0, -0.62, cz * 1.32)], [0.11, 0.13, 0.09, 0.006], { n: 6, up: V(sx, 0, cz), color: tone(0.9 + 0.35 * ((k * 0.618) % 1)) }); }
      for (const sx of [-1, 1]) lock([on(sx, 0.16, 0.2, 0.0), on(sx, -0.12, 0.26, 0.014), on(sx, -0.36, 0.34, 0.01)], [0.1, 0.11, 0.09], { flat: 0.35, up: V(sx, 0, 0), n: 4 });
      break;
    }
    case 'beanie': {
      const bc = new THREE.Color(L.beanie), dk = bc.clone().multiplyScalar(0.84);
      if (!L.under) for (const sx of [-1, 1]) for (let k = 0; k < 4; k++) { const z = 0.34 - k * 0.3; lock([on(sx * 0.95, 0.24, z, 0.0), P(sx * (1.0 - 0.02 * k), -0.35, z * 0.95), P(sx * (0.92 - 0.02 * k), -0.92, z * 0.86 + 0.02), P(sx * (0.84 + 0.05 * k), -1.5 + 0.08 * ((k * 3) % 2), z * 0.8 + 0.05)], [0.13, 0.17, 0.16, 0.012], { n: 7, seg: 6, up: V(sx, 0, 0.1), flat: 0.42, color: tone(1 + 0.7 * ((k * 0.618) % 1)), w: hang(-0.9, -0.3) }); }
      if (!L.under) for (let k = 0; k < 6; k++) { const u = k / 5 * 2 - 1; lock([face(u * 0.5, 0.62, 0.0), face(u * 0.56, 0.48, 0.05), face(u * 0.6 + 0.05, 0.36 - 0.12 * Math.abs(u), 0.05)], [0.1, 0.11, 0.014], { n: 4, flat: 0.4, color: tone(1 + 0.6 * ((k * 0.37) % 1)) }); }
      if (!L.under) for (let k = 0; k < 4; k++) { const a = PI + (k / 3 * 2 - 1) * 0.8, sx = Math.sin(a), cz = Math.cos(a); lock([on(sx, 0.1, cz, 0), P(sx, -0.5, cz), P(sx * 0.94, -1.35, cz * 0.94)], [0.18, 0.24, 0.02], { n: 5, flat: 0.4, up: V(sx, 0, cz), w: hang(-0.9, -0.3) }); }
      const rib = (x, z) => Math.sin(az(x, z) * 24);
      shell((G) => { G.ell(0, 0.62, -0.16, 1.02, 0.74, 1.0, 0.1); G.ell(-0.1, 1.06, -0.46, 0.68, 0.42, 0.62, 0.3); G.ell(0, -0.32, 0, 1.6, 0.74, 1.6, 0.03, { cut: 1 }); }, { rows: 13, cols: 48, y: 0.45, from: -0.12, code: 3, color: bc, min: -0.01, warp: (x, y, z) => 0.012 * rib(x, z) });
      m.sheet(48, 3, (u, v, p) => { const a = -u * TAU, k = 1.03 + 0.07 * Math.sin(clamp(v * 1.15, 0, 1) * PI) + (Math.round(u * 48) % 2 ? 0.014 : 0) - (v > 0.99 ? 0.1 : 0), y = 0.37 + 0.33 * v; p.set(c.x + Math.cos(a) * r.x * k, c.y + r.y * (y + 0.03 * Math.sin(a)), c.z + Math.sin(a) * r.z * k - 0.05 * r.z); }, { bone: 4, code: 3, color: dk, shade: (u) => (Math.round(u * 48) % 2 ? 1.08 : 0.86) });
      { const q = P(-0.14, 1.5, -0.52); for (let k = 0; k < 9; k++) { const y = 1 - 2 * (k + 0.5) / 9, a = k * 2.4, s = Math.sqrt(1 - y * y); m.ball(V(q.x + Math.cos(a) * s * R * 0.13, q.y + y * R * 0.13, q.z + Math.sin(a) * s * R * 0.13), R * 0.13, { bone: 4, code: 3, color: bc.clone().multiplyScalar(0.9 + 0.25 * ((k * 0.618) % 1)), ws: 5, hs: 4 }); } }
      { const q = face(-0.34, 0.52, 0.2); m.ball(q, [R * 0.1, R * 0.1, R * 0.025], { bone: 4, code: 6, color: 0xffe14a, ws: 10, hs: 5 }); for (const s of [-1, 1]) m.ball(V(q.x + s * R * 0.034, q.y + R * 0.02, q.z + R * 0.026), R * 0.014, { bone: 4, code: 6, color: 0x1a1414, ws: 5, hs: 4 }); m.lock([V(q.x - R * 0.045, q.y - R * 0.03, q.z + R * 0.022), V(q.x + R * 0.045, q.y - R * 0.03, q.z + R * 0.022)], [R * 0.009, R * 0.009], { bone: 4, code: 6, color: 0x1a1414, seg: 4, n: 1 }); } // a badge as bored as she is
      break;
    }
    case 'flatcap': {
      const cap = new THREE.Color(L.capCol), dk = cap.clone().multiplyScalar(0.7);
      if (!L.under) for (const sx of [-1, 1]) for (let k = 0; k < 5; k++) lock([on(sx, 0.2, 0.12 - k * 0.24, 0.0), on(sx, -0.02, 0.08 - k * 0.26, 0.09), on(sx, -0.24 - 0.04 * (k % 2), 0.02 - k * 0.28, 0.13)], [0.1, 0.12, 0.012], { flat: 0.5, up: V(sx, 0, 0), n: 4, color: tone(0.9 + 0.1 * (k % 2)) });
      shell((G) => { G.ell(0, 0.68, -0.2, 1.1, 0.46, 1.02, 0.1); G.ell(0, 0.68, 0.44, 0.88, 0.26, 0.56, 0.24); G.ell(0, -0.3, 0.06, 1.7, 0.74, 1.8, 0.04, { cut: 1 }); }, { rows: 16, cols: 44, y: 0.4, from: -0.2, code: 4, color: cap, min: -0.01, shade: (p) => { const x = Math.abs((p.x - c.x) / r.x); return Math.abs(x - 0.4 - 0.12 * (p.z - c.z) / r.z) < 0.03 && p.y > c.y + r.y * 0.6 ? 0.72 : 1; } });
      m.sheet(fine > 1 ? 30 : 12, 5, (u, v, p) => { const x = u * 2 - 1, k = Math.sqrt(Math.max(0, 1 - 0.55 * x * x)); p.set(c.x + x * 0.8 * r.x, c.y + r.y * (0.55 - 0.05 * v - 0.15 * x * x), c.z + r.z * (0.62 * k + 0.12 + 0.36 * v * k)); }, { bone: 4, code: L.scalp ? 1 : 4, color: dk, both: true, thick: 0.007 });
      m.ball(P(0, 1.14, -0.2), [R * 0.07, R * 0.035, R * 0.07], { bone: 4, code: 4, color: dk });
      break;
    }
    case 'long': {
      shell((G) => { G.ell(0, 0.28, -0.12, 0.97, 0.84, 0.95, 0.1); G.ell(0, -0.1, -0.5, 0.95, 0.8, 0.6, 0.12); G.ell(0, 0.0, 1.14, 0.7, 0.8, 0.66, 0.06, { cut: 1 }); G.cap([0, 1.0, 0.78], [0, 1.18, -0.3], 0.03, 0.02, 0.06, { cut: 1 }); }, { rows: 20, cols: 50, front: 1.2, from: -0.8, warp: (x, y, z) => 0.016 * Math.sin(az(x, z + 0.1) * 22 + Math.sign(x) * y * 2) });
      for (const sx of [-1, 1]) for (let k = 0; k < 8; k++) { // two sheets of it, from the parting past the cheek to the chest; the front ones hang free of the face
        const a = 1.0 + k * 0.29, s = Math.sin(a), z = Math.cos(a), len = 2.0 - 0.1 * ((k * 5) % 4) + (k < 2 ? 0.05 : 0);
        lock([on(sx * 0.1, 1, 0.55 - k * 0.14, 0.0), on(sx * s * 0.8, 0.62, z * 0.95, 0.05), P(sx * s * 1.05, -0.05, z * 1.0), P(sx * s * 1.04, -0.8, z * 0.98), P(sx * (s * 1.0 + 0.04), -1.4, z * 0.9 + 0.12), P(sx * (s * 0.96 + 0.1), -len, z * 0.84 + 0.16)], [0.03, 0.11, 0.15, 0.16, 0.13, 0.006], { n: 12, seg: 5, flat: 0.42, up: V(sx * s, 0, z), color: tone(0.95 + 1.1 * ((k * 0.618) % 1)), w: hang(-1.0, -0.4) });
      }
      break;
    }
    case 'toque': {
      const w = 0xfbfaf6;
      if (!L.under) for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) lock([on(sx, 0.22, 0.06 - k * 0.26, 0.0), on(sx, 0.0, 0.04 - k * 0.28, 0.03), on(sx, -0.22, 0.02 - k * 0.3, 0.0)], [0.11, 0.12, 0.03], { flat: 0.4, up: V(sx, 0, 0), n: 4 });
      m.sheet(34, 4, (u, v, p) => { const a = -u * TAU, k = 0.985 + 0.02 * Math.sin(v * PI); p.set(c.x + Math.cos(a) * r.x * k, c.y + r.y * (0.43 + 0.33 * v), c.z + Math.sin(a) * r.z * k - 0.08 * r.z); }, { bone: 4, code: 1, color: 0xf2efe8, shade: (u, v) => (v < 0.02 ? 0.8 : 1) });
      // the crown: pleats that run up into a soft puff, flopped to one side like a tired cloud
      shell((G) => { G.ell(0, 0.8, -0.08, 0.96, 0.26, 0.96, 0.1); G.ell(0.06, 1.16, -0.12, 1.16, 0.4, 1.12, 0.2); G.ell(0.4, 1.36, -0.02, 0.62, 0.32, 0.62, 0.12); G.ell(-0.36, 1.4, -0.3, 0.62, 0.33, 0.6, 0.12); G.ell(0.12, 1.4, -0.62, 0.5, 0.28, 0.44, 0.1); }, { rows: 16, cols: 48, y: 0.8, from: -0.3, code: 1, color: w, min: -0.02, reach: 0.25, warp: (x, y, z) => 0.026 * Math.sin(az(x, z + 0.08) * 15) * (1 - sm(1.15, 1.7, y)) });
      break;
    }
  }
  if (L.tx) tache({ ...X, face: (x, y, up) => X.face(x * L.tx + (L.mx || 0), y + (L.mTilt || 0) * x, up) }); else tache(X);
  shades(X); if (L.wear) L.wear(X);   // (what else custom.js people have on their heads: games/place/src/face/wear.js)
  // ---- ears and the rest of the hardware
  if (L.hoops) for (const sx of [-1, 1]) { const q = on(sx, -0.3, -0.06, 0.1), s = R * 0.24; m.sheet(14, 5, (u, v, p) => { const a = u * TAU, b = -v * TAU, k = s + Math.cos(b) * R * 0.03; p.set(q.x + sx * R * 0.05 + Math.sin(b) * R * 0.026, q.y - s + Math.cos(a) * k, q.z + 0.35 * sx * 0 + Math.sin(a) * k); }, { bone: 4, code: 9, color: 0xffcc3a }); }
  if (L.earring === 'stud') for (const sx of [-1, 1]) { const q = on(sx, -0.24, -0.04, 0.09); m.ball(q, R * 0.07, { bone: 4, code: 6, color: 0xfaf4e6 }); m.ball(V(q.x, q.y - R * 0.13, q.z + R * 0.02), R * 0.085, { bone: 4, code: 6, color: 0xfaf4e6 }); }
  if (id === 'seka') m.ball(face(-0.1, H.nose.y - 0.0, 0.18), R * 0.026, { bone: 4, code: 9, color: 0xf8f4f0, ws: 6, hs: 4 });
}

// moustaches and beards: strands that leave the parting under the nose
function tache({ L, id, m, face, lock, tone, hair, R, r, c, H, my, P }) {
  const y = H.nose.y - H.nose.r * H.nose.h, up = V(0, 0.2, 1), top = (y + my) / 2 + 0.05;
  if (L.tache === 'big') { // Gary's: a black walrus, wider than his mouth
    for (const sx of [-1, 1]) for (let k = 0; k < 4; k++) lock([face(sx * 0.02, top + 0.03 - 0.03 * k, 0.05), face(sx * 0.24, top + 0.05 - 0.05 * k, 0.12), face(sx * (0.5 - 0.03 * k), top - 0.05 - 0.05 * k, 0.09), face(sx * (0.64 - 0.05 * k), top - 0.24 - 0.05 * k, 0.05), face(sx * (0.68 - 0.06 * k), top - 0.38 - 0.03 * k, 0.03)], [0.07, 0.115, 0.1, 0.06, 0.006], { n: 9, seg: 6, flat: 0.75, up, color: tone(0.9 + 0.5 * ((k * 0.618) % 1)) });
  } else if (L.tache === 'white') { // Gramps's: a broom
    for (const sx of [-1, 1]) for (let k = 0; k < 6; k++) { const u = k / 5; lock([face(sx * (0.02 + 0.1 * u), top + 0.07, 0.05), face(sx * (0.1 + 0.3 * u), top + 0.02 - 0.02 * u, 0.13), face(sx * (0.12 + 0.46 * u), top - 0.15 - 0.03 * (k % 2), 0.1), face(sx * (0.13 + 0.54 * u), top - 0.27 + 0.02 * (k % 2), 0.06)], [0.06, 0.1, 0.09, 0.02], { n: 6, seg: 5, flat: 0.7, up, color: tone(0.88 + 0.12 * (k % 2)) }); }
  } else if (L.tache === 'thin') { // the chef's: waxed, with a curl at each end
    for (const sx of [-1, 1]) { const q = face(sx * 0.62, top + 0.06, 0.12), s = R * 0.105, curl = []; for (let i = 0; i <= 6; i++) { const a = -PI * 0.5 + i / 6 * TAU * 0.86, k = 1 - i * 0.09; curl.push(V(q.x + sx * Math.cos(a) * s * k * 0.95, q.y + s + Math.sin(a) * s * k, q.z + R * 0.01 * i)); } lock([face(sx * 0.02, top + 0.02, 0.05), face(sx * 0.2, top + 0.03, 0.09), face(sx * 0.42, top - 0.03, 0.09), ...curl], [0.05, 0.068, 0.056, 0.042, 0.034, 0.028, 0.012], { n: 20, seg: 5, flat: 0.8, up }); }
    for (let k = 0; k < 3; k++) lock([face((k - 1) * 0.06, my - 0.17, 0.02), face((k - 1) * 0.04, my - 0.27, 0.07), P((k - 1) * 0.02, my - 0.4 - (k === 1 ? 0.05 : 0), 0.86)], [0.045, 0.05, 0.005], { n: 4, w: () => [4, 0.1, JAW, 0.9] });
  }
  if (id === 'zile') for (let k = 0; k < 5; k++) { const u = k / 4 * 2 - 1; lock([face(u * 0.1, my - 0.2, 0.0), face(u * 0.09, my - 0.32, 0.04), P(u * 0.07, my - 0.5 - 0.07 * (1 - Math.abs(u)), 0.78)], [0.026, 0.034, 0.003], { n: 4, seg: 4, w: () => [4, 0.1, JAW, 0.9] }); }
}

// glasses on the nose, shades on the hair. The lenses are a small mesh of their own (people.js: see-through)
export const EX = 0.36, EY = -0.045;
export function lensSpots(id, B) {
  const S = headShape(id, B), c = B.headC, r = B.headR3, R = B.headR, huge = id === 'mica', er = R * 0.3, out = [];
  const G = customOf(id)?.glass; if (G) { // on the eyes as they are, and clear of the cheeks and the brow under the rim
    for (const sx of [1, -1]) { const x = sx * G.x * r.x, y = c.y + (G.y + sx * G.dy) * r.y, rx = G.rx * R, ry = G.ry * R; let z = S.front.at(x, y) + G.out * R; for (let i = 0; i < 12; i++) { const a = i / 6 * PI, dx = Math.cos(a) * rx; z = Math.max(z, S.front.at(x + dx, y + Math.sin(a) * ry) + 0.05 * R + dx * Math.sin(sx * 0.2)); } out.push({ at: V(x, y, z), rx, ry, sq: G.sq, yaw: sx * 0.2 }); }
    return out;
  }
  for (const sx of [1, -1]) { const x = sx * (huge ? 0.4 : 0.37) * r.x, y = c.y + (EY - 0.0) * r.y; out.push({ at: V(x, y, S.front.at(x * 0.9, y) + R * (huge ? 0.2 : 0.19)), rx: er * (huge ? 1.32 : 1.2), ry: er * (huge ? 1.3 : 0.94), sq: huge ? 2 : 3.4, yaw: sx * 0.2 }); }
  return out;
}
export const rimPt = (l, a, k, p) => { const ca = Math.cos(a), sa = Math.sin(a), e = 2 / l.sq, x = Math.sign(ca) * Math.abs(ca) ** e * l.rx * k, y = Math.sign(sa) * Math.abs(sa) ** e * l.ry * k; return p.set(l.at.x + x * Math.cos(l.yaw), l.at.y + y, l.at.z - x * Math.sin(l.yaw)); };
export function lensGeo(id, B) { // two shallow domes
  const m = new Clay(); for (const l of lensSpots(id, B)) m.sheet(20, 3, (u, v, p) => { rimPt(l, u * TAU, 1 - v, p); p.z += l.rx * 0.13 * (1 - (1 - v) * (1 - v)); }, { color: 0xffffff }); return m.build();
}
function shades({ id, L, m, B, on, P, R, r, c, f, out }) {
  if (L.glasses) {
    const col = L.frame ?? (L.glasses === 'huge' ? 0xa0268e : 0x241c18), t = R * (L.glasses === 'huge' ? 0.052 : 0.042), Ls = lensSpots(id, B), o = { bone: 4, code: 6, color: col };
    for (const l of Ls) m.sheet(24, 6, (u, v, p) => { const b = -v * TAU; rimPt(l, u * TAU, 1 + Math.cos(b) * t / l.rx * 1.0, p); p.z += Math.sin(b) * t * 0.8; }, o);
    for (const l of Ls) { const sx = Math.sign(l.at.x), a = rimPt(l, sx > 0 ? 0.3 : PI - 0.3, 1.03, V(0, 0, 0)), e = on(sx, 0.02, -0.1, 0.05); if (L.scalp) m.lock([a, ...[0.12, 0.3, 0.5, 0.7, 0.86].map((k) => out(a.clone().lerp(e, k).setX(sx * mix(Math.max(Math.abs(a.x), Math.abs(e.x)), Math.abs(e.x), k)), 0.045)), e], [t * 0.75, t * 0.7], { ...o, seg: 5, n: 12 }); else m.lock([a, V(sx * Math.max(Math.abs(a.x), r.x * 0.97), a.y, a.z - R * 0.25), e], [t * 0.75, t * 0.7], { ...o, seg: 5, n: 4 }); }
    { const a = rimPt(Ls[0], PI - 0.35, 1.0, V(0, 0, 0)), b = rimPt(Ls[1], 0.35, 1.0, V(0, 0, 0)), q = a.clone().lerp(b, 0.5); q.y += R * 0.03; q.z += R * 0.04; if (L.scalp) q.z = Math.max(q.z, B.headC.z + shoot(f, q.x, q.y, B.headC.z, 0, 0, 1, R * 2) + t * 0.7); m.lock([a, q, b], [t * 0.8, t * 0.8], { ...o, seg: 5, n: 4 }); }
    if (id === 'mica') for (const l of Ls) { const sx = Math.sign(l.at.x), n = 11, a = rimPt(l, sx > 0 ? 0.3 : PI - 0.3, 1.1, V(0, 0, 0)), pts = []; // the cord of beads that keeps them on her: down past the cheeks to the back of the neck
      for (let i = 0; i <= n; i++) { const t2 = i / n; pts.push(V(mix(a.x + sx * R * 0.06, sx * r.x * 0.62, t2 * t2) + sx * R * 0.05 * Math.sin(t2 * PI), mix(a.y, c.y - r.y * 1.1, Math.sin(t2 * PI / 2)), mix(a.z - R * 0.12, c.z - r.z * 0.45, t2))); }
      pts.forEach((p, i) => m.ball(p, R * 0.034, { code: 6, color: i % 2 ? 0xffd23a : 0x35c2b0, ws: 5, hs: 4, w: () => { const k = 0.6 * i / n; return [4, 1 - k, 2, k]; } })); }
  }
  if (id === 'gaga') { // shades parked in the quiff
    const o = { bone: 4, code: 6, color: 0x15151c }, q = P(0, 0.93, 0.72), t = R * 0.03;
    for (const sx of [1, -1]) { m.sheet(14, 3, (u, v, p) => { const a = u * TAU, k = 1 - v; const x = sx * R * 0.33 + Math.cos(a) * R * 0.27 * k, y = Math.sin(a) * R * 0.2 * k * (Math.sin(a) < 0 ? 1.15 : 0.9); p.set(q.x + x, q.y + y * 0.82, q.z + R * 0.22 - y * 0.5 - Math.abs(x) * 0.22 + R * 0.05 * (1 - k * k)); }, { ...o, code: 6, color: 0x2b1d4e, paint: (u, v) => (Math.sin(u * TAU) * (1 - v) > 0.25 ? 0x7a56d8 : 0x2b1d4e) });
      m.lock([V(q.x + sx * R * 0.6, q.y + R * 0.05, q.z + R * 0.06), on(sx * 0.9, 0.66, 0.42, 0.1), on(sx, 0.4, 0.05, 0.1), on(sx, 0.12, -0.16, 0.05)], [t, t * 0.8], { ...o, seg: 4, n: 7 }); }
    m.lock([V(q.x - R * 0.62, q.y + R * 0.13, q.z + R * 0.04), V(q.x - R * 0.3, q.y + R * 0.17, q.z + R * 0.09), V(q.x + R * 0.3, q.y + R * 0.17, q.z + R * 0.09), V(q.x + R * 0.62, q.y + R * 0.13, q.z + R * 0.04)], [t, t], { ...o, seg: 5, n: 6 });
  }
}
