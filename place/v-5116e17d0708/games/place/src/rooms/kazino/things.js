// EVERYTHING ELSE, very plain: each thing of index.js THINGS as a dark lacquer box (or drum, or disc) with a warm line of light round its top; the two stairs and ledges; rugs; the lines of light in
// the floor; strings of bulbs and lanterns. Room metres. `p` is the solid pile, `soft` the house's own (only halos go there), `glow` a list of spots that shine through the air (build.js).
import * as THREE from 'three';
import { THINGS, outlineOf, P, M, FEET, BELLY, STAIR, DECK, ENTRY, PAWN, LEDGE, DOOR, hash } from './index.js';
import { inRoom, TUSK, spineY } from './mammoth.js';
import { ceilY } from './cave.js';

const PI = Math.PI, LACQ = 0x34202a, EDGE = 0xffb45a, GOLD = 0xd9a441, RED = 0x8a1f30, WOOD = 0x4a2a1a, lacq = { color: LACQ, mat: 'lacquer', gloss: 0.7 };
// a warm line from a to b
export const line = (p, a, b, w = 0.028, color = EDGE, bright = 1.5) => { const dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz); p.box(L, w, w, { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, z: (a[2] + b[2]) / 2, ry: Math.atan2(-dz, dx), color, mat: 'glow', bright }); };
// an outline (room [x, z]) stood up from y0 to y1, its top edge lit
export function rim(p, pts, y0, y1, o = lacq) {
  p.shape(pts, y1 - y0, { y: y1, rx: PI / 2, ...o });
  for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; line(p, [a[0], y1, a[1]], [b[0], y1, b[1]]); }
}
const room = (T) => outlineOf(T).map((q) => P(...q));
// a thing's own frame: x along its width, its front (the plan's +d) toward -z
const stand = (p, T) => { const [x, z] = P(...T.at); p.at(x, T.y || 0, z, (T.turn || 0) * PI / 180); };
const local = (w, d) => [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]];

const PLAIN = {
  box: (p, T) => rim(p, room(T), T.y || 0, (T.y || 0) + T.h),
  disc(p, T) { stand(p, T); const R = T.w / 2; rim(p, local(T.w * 0.62, T.d), 0, 0.42); p.cyl(R, R, T.d * 0.34, 36, { y: T.h - R, rx: PI / 2, ...lacq }); for (const s of [-1, 1]) { p.ring(R - 0.03, 0.028, { y: T.h - R, z: s * T.d * 0.175, color: EDGE, mat: 'glow', bright: 1.5 }, 4, 48); p.cyl(0.16, 0.16, 0.08, 14, { y: T.h - R, z: s * T.d * 0.2, rx: PI / 2, color: GOLD, mat: 'metal' }); } p.end(); },
  stove(p, T) { rim(p, room(T), 0, T.h); stand(p, T); p.cyl(0.14, 0.14, 1.9, 12, { x: -T.w * 0.3, y: T.h + 0.95, z: T.d * 0.22, ...lacq }); p.ring(0.15, 0.02, { x: -T.w * 0.3, y: T.h + 1.9, z: T.d * 0.22, rx: PI / 2, color: EDGE, mat: 'glow', bright: 1.5 }, 4, 16); p.end(); },
  sofa(p, T) { rim(p, room(T), 0, T.h); stand(p, T); rim(p, [[-T.w / 2, T.d / 2 - 0.26], [T.w / 2, T.d / 2 - 0.26], [T.w / 2, T.d / 2], [-T.w / 2, T.d / 2]], T.h, 1.05); p.end(); },
  tv(p, T) { stand(p, T); p.box(0.08, 1.15, 0.08, { y: 0.575, ...lacq }); p.box(0.4, 0.05, T.d * 2, { y: 0.025, ...lacq }); rim(p, local(T.w, T.d), 1.15, T.h); p.end(); },
  drum(p, T) { stand(p, T); const R = 0.55; p.cyl(R, R, T.w - 0.2, 18, { y: T.h - R, rz: PI / 2, ...lacq }); for (const s of [-1, 1]) { p.ring(R, 0.025, { x: s * (T.w / 2 - 0.1), y: T.h - R, ry: PI / 2, color: EDGE, mat: 'glow', bright: 1.5 }, 4, 28); for (const q of [-1, 1]) p.rod([s * (T.w / 2 - 0.05), 0, q * T.d * 0.45], [s * (T.w / 2 - 0.05), T.h - R, 0], 0.04, { color: GOLD, mat: 'metal' }); } p.end(); },
  door(p, T) { stand(p, T); rim(p, local(T.w, T.d), 0, T.h); p.box(T.w - 0.46, T.h - 0.3, 0.02, { y: (T.h - 0.3) / 2, z: -T.d / 2 - 0.012, color: 0xffcf88, mat: 'glow', bright: 0.9 }); p.box(0.035, T.h - 0.3, 0.03, { y: (T.h - 0.3) / 2, z: -T.d / 2 - 0.022, ...lacq }); p.end(); },
};
export const plain = (p, T) => (PLAIN[T.kind] || PLAIN.box)(p, T);
export const things = () => Object.entries(THINGS);

// the two ways up: treads as walk.js steps them (index.js ENTRY, PAWN), a red runner, gold along the edges
export function stairs(p, soft) {
  const flat = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  { const [a, , c, d] = ENTRY.ledge, [e, f, g, h] = ENTRY.stair, [lx0] = P(a, 0), [lx1] = P(c, 0), [sx0] = P(e, 0), [sx1] = P(g, 0), zl = -d, n = ENTRY.steps, run = (h - f) / n, rise = LEDGE / n;
    rim(p, flat(lx0, zl, lx1, -0.001), LEDGE - 0.16, LEDGE, { color: WOOD, mat: 'wood', gloss: 0.5 });
    for (const x of [lx0 + 0.1, lx1 - 0.1]) for (const z of [zl + 0.1, -0.12]) p.box(0.18, LEDGE - 0.16, 0.18, { x, y: (LEDGE - 0.16) / 2, z, ...lacq });
    const sw = sx1 - sx0, mx = (sx0 + sx1) / 2;
    for (let i = 0; i < n; i++) { const top = rise * (i + 1), z0 = -h + run * i, z = z0 + run / 2;
      p.box(sw, rise, run, { x: mx, y: top - rise / 2, z, ...lacq }); p.box(sw * 0.66, 0.012, run, { x: mx, y: top + 0.006, z, color: RED, mat: 'carpet', gloss: 0 }); p.box(sw * 0.66, rise, 0.012, { x: mx, y: top - rise / 2, z: z0 - 0.006, color: RED, mat: 'carpet', gloss: 0 });
      line(p, [sx0, top, z0], [sx1, top, z0], 0.02, GOLD, 0.9); if (i) for (const x of [sx0 + 0.02, sx1 - 0.02]) p.box(0.06, top - rise, run, { x, y: (top - rise) / 2, z, ...lacq }); }
    // banisters
    const rail = (pts) => { for (let i = 0; i + 1 < pts.length; i++) p.rod(pts[i], pts[i + 1], 0.045, { color: GOLD, mat: 'metal', seg: 7 }); }, post = (x, y, z) => { p.rod([x, y, z], [x, y + 0.95, z], 0.03, { color: GOLD, mat: 'metal' }); };
    for (const [x, xl] of [[sx0, lx0], [sx1, lx1]]) {
      rail([[x, 0.98, -h], [x, LEDGE + 0.95, -f], [x, LEDGE + 0.95, zl]]); for (let i = 0; i <= n; i += 3) post(x, rise * i, -h + run * i);
      rail([[x, LEDGE + 0.95, zl], [xl, LEDGE + 0.95, zl], [xl, LEDGE + 0.95, -0.05]]); post(xl, LEDGE, zl); post(xl, LEDGE, -0.08); post((x + xl) / 2, LEDGE, zl);
      p.ball(0.13, { x, y: 1.12, z: -h, color: 0xffd9a0, mat: 'glow', bright: 1.8 }, 10, 8); soft.halo(1.3, 1.3, { x, y: 0.03, z: -h, rx: -PI / 2, color: 0xffa040, bright: 0.3 });
    }
    // the way out up there: a gilded portal, wide enough that the cut in the ice never shows, lined in the wall's thickness, two lamps by it, and the runner goes right up to it
    { const w = DOOR.w / 2, top = LEDGE + DOOR.h, M_ = { color: GOLD, mat: 'metal', gloss: 0.4 };
      for (const s of [-1, 1]) {
        p.box(0.36, DOOR.h + 0.1, 0.24, { x: s * (w + 0.19), y: LEDGE + (DOOR.h + 0.1) / 2, z: -0.12, ...lacq }); p.box(0.035, DOOR.h, 0.27, { x: s * (w + 0.012), y: LEDGE + DOOR.h / 2, z: -0.125, ...M_ }); p.box(0.03, DOOR.h + 0.1, 0.03, { x: s * (w + 0.36), y: LEDGE + (DOOR.h + 0.1) / 2, z: -0.245, ...M_ });
        p.box(0.03, DOOR.h, 0.13, { x: s * (w - 0.004), y: LEDGE + DOOR.h / 2, z: 0.055, ...lacq }); p.box(0.46, 0.16, 0.3, { x: s * (w + 0.19), y: LEDGE + 0.08, z: -0.14, ...M_ }); p.box(0.46, 0.1, 0.3, { x: s * (w + 0.19), y: top + 0.13, z: -0.14, ...M_ });
        p.rod([s * (w + 0.19), LEDGE + 1.62, -0.24], [s * (w + 0.19), LEDGE + 1.7, -0.4], 0.022, { color: GOLD, mat: 'metal' }); p.ball(0.095, { x: s * (w + 0.19), y: LEDGE + 1.79, z: -0.42, color: 0xffd9a0, mat: 'glow', bright: 1.7 }, 10, 8); soft.halo(0.95, 0.95, { x: s * (w + 0.19), y: LEDGE + 1.79, z: -0.26, ry: PI, color: 0xffa040, bright: 0.3 });
      }
      p.box(DOOR.w + 0.04, 0.03, 0.13, { y: top - 0.004, z: 0.055, ...lacq }); p.box(DOOR.w + 0.76, 0.14, 0.26, { y: top + 0.25, z: -0.13, ...lacq }); p.box(DOOR.w + 0.1, 0.18, 0.24, { y: top + 0.09, z: -0.12, ...lacq });
      const R = w + 0.4, fan = new THREE.Shape(); fan.absarc(0, 0, R, 0, PI); p.add(new THREE.ExtrudeGeometry(fan, { depth: 0.12, bevelEnabled: false, curveSegments: 14 }), { y: top + 0.32, z: -0.2, ...lacq }); p.add(new THREE.TorusGeometry(R, 0.045, 5, 18, PI), { y: top + 0.32, z: -0.2, ...M_ });
      for (let k = 1; k < 8; k++) { const a = k * PI / 8; p.rod([Math.cos(a) * 0.2, top + 0.32 + Math.sin(a) * 0.2, -0.215], [Math.cos(a) * (R - 0.04), top + 0.32 + Math.sin(a) * (R - 0.04), -0.215], 0.016, { color: GOLD, mat: 'metal' }); } p.ball(0.15, { y: top + 0.4, z: -0.21, color: 0xffd36a, mat: 'glow', bright: 1.1 }, 10, 8);
      p.box(sw * 0.66, 0.012, -zl, { x: mx, y: LEDGE + 0.006, z: zl / 2, color: RED, mat: 'carpet', gloss: 0 }); }
  }
  { const [a, b, c, d] = PAWN.ledge, [, f, g, h] = PAWN.stair, [x0] = P(a, 0), [x1] = P(c, 0), [x2] = P(g, 0), n = PAWN.steps, run = (x2 - x1) / n, rise = PAWN.h / n;
    rim(p, flat(x0, -d, x1, -b), 0, PAWN.h, { color: WOOD, mat: 'wood', gloss: 0.5 });
    for (let i = 0; i < n; i++) { const top = PAWN.h - rise * i; if (top <= 0.01) continue; p.box(run, top, h - f, { x: x1 + run * (i + 0.5), y: top / 2, z: -(f + h) / 2, color: WOOD, mat: 'wood', gloss: 0.5 }); line(p, [x1 + run * (i + 1), top, -h], [x1 + run * (i + 1), top, -f], 0.02, GOLD, 0.9); }
    for (const [u, v] of [[[x1, -b], [x1, -f]], [[x1, -h], [x1, -d]]]) { p.rod([u[0], PAWN.h + 0.95, u[1]], [v[0], PAWN.h + 0.95, v[1]], 0.04, { color: GOLD, mat: 'metal' }); for (const q of [u, v]) p.rod([q[0], PAWN.h, q[1]], [q[0], PAWN.h + 0.95, q[1]], 0.03, { color: GOLD, mat: 'metal' }); }
  }
}

// rugs: old red carpets with borders and a medallion, under every table and down the way in, so that most of where one walks is warm and soft. [plan x, y, w, d, turned (degrees)]
const RUGS = [[1.15, 7.0, 2.6, 2.5, 0], [5.75, 6.25, 4.8, 3.0, 14], [1.6, 9.9, 2.4, 1.6, -28], [-9.5, 14.0, 2.6, 3.4, 6], [1.0, 18.3, 5.6, 2.0, -3], [9.7, 9.0, 1.7, 4.6, 4], [11.0, 17.2, 1.9, 3.8, -12], [11.3, 21.9, 2.1, 3.0, 6], [3.95, 2.95, 2.3, 2.4, 0]];
function carpet(p, x, y, w, d, turn, k) {
  const [X, Z] = P(x, y); p.at(X, 0.004 + (k % 4) * 0.0015, Z, turn * PI / 180);
  const layer = (a, b, h, color) => p.flat(a, b, { y: h, rx: -PI / 2, color, mat: 'carpet', gloss: 0 }), main = k % 3 === 1 ? 0x5a1030 : 0x6e141c;
  layer(w, d, 0, 0x2a0a18); layer(w - 0.1, d - 0.1, 0.003, 0xb8862c); layer(w - 0.18, d - 0.18, 0.006, main); layer(w - 0.52, d - 0.52, 0.009, 0xc89838); layer(w - 0.58, d - 0.58, 0.012, k % 3 === 2 ? 0x14284a : main);
  const m = Math.min(w, d) * 0.3, dia = (a, b, r, h, color) => p.add(new THREE.CircleGeometry(r * 0.71, 4).rotateX(-PI / 2), { x: a, y: h, z: b, color, mat: 'carpet', gloss: 0 });
  dia(0, 0, m, 0.015, 0xc89838); dia(0, 0, m * 0.7, 0.018, 0x16305a); dia(0, 0, m * 0.34, 0.021, 0xd8a840);
  const n = Math.max(3, Math.round((w - 0.4) / 0.34)), q = Math.max(3, Math.round((d - 0.4) / 0.34));
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) dia(-(w - 0.35) / 2 + (w - 0.35) * i / (n - 1), s * (d - 0.35) / 2, 0.09, 0.015, i % 2 ? 0xd8a840 : 0x1a3a6a);
  for (let i = 1; i < q - 1; i++) for (const s of [-1, 1]) dia(s * (w - 0.35) / 2, -(d - 0.35) / 2 + (d - 0.35) * i / (q - 1), 0.09, 0.015, i % 2 ? 0xd8a840 : 0x1a3a6a);
  p.end();
}
export function rugs(p) {
  const rug = (x, y, rx, ry) => { const [X, Z] = P(x, y); for (const [k, color, h] of [[1, 0x6e1a2a, 0.006], [0.86, GOLD, 0.008], [0.8, 0x551224, 0.01]]) p.cyl(1, 1, 0.012, 28, { x: X, y: h, z: Z, sx: rx * k, sz: ry * k, color, mat: 'carpet', gloss: 0 }); };
  rug(-9.6, 7.0, 2.7, 2.6); rug(-2.6, 7.8, 2.85, 2.85);
  RUGS.forEach((r, k) => carpet(p, ...r, k));
}

// the plan's lines of light, from everywhere to the belly
export function floorLines(p, soft) {
  const B = M(BELLY.u, BELLY.v);
  const L = [[[-2.6, 9.9], [-2.2, 11.4], [-0.7, 12.7], [1.2, 13.7], B], [[4.3, 7.4], [2.9, 9.3], [2.7, 11.6], B], [[-0.6, 17.2], [0.7, 16.3], B], [[5.4, 11.9], [4.2, 13.2], B], [[-0.9, 20.5], [0.2, 19.1], [1.0, 17.6], [1.9, 16.1], B], [[2.1, 19.8], [1.3, 18.7], [1.0, 17.6]],
    [[11.3, 23.6], [10.3, 21.4], [10.7, 18.6], [10.0, 16.0], [8.6, 13.5], [6.6, 12.9], [4.6, 13.8], B], [[-9.6, 13.8], [-7.6, 13.9], [-5.2, 13.0], [-3.0, 12.7], [-0.7, 12.7]], [[-5.6, 9.9], [-4.7, 11.1], [-3.6, 11.6], [-2.2, 11.4]]];
  for (const path of L) {
    const pts = path.map((q) => P(...q)); let gone = 0;
    for (let i = pts.length - 1; i > 0; i--) { const a = pts[i - 1], b = pts[i], dx = b[0] - a[0], dz = b[1] - a[1], m = Math.hypot(dx, dz), n = Math.ceil(m / 0.55);   // (counted from the belly, so the light runs toward it)
      for (let k = 0; k < n; k++) { const t = 1 - (k + 0.5) / n, x = a[0] + dx * t, z = a[1] + dz * t; gone += m / n; if (Math.hypot((x - P(...B)[0]) / 1.6, (z - P(...B)[1]) / 1.6) < 1) continue; const pulse = 1 + (Math.floor(gone / 0.55) % 6);
        p.box(m / n + 0.02, 0.008, 0.055, { x, y: 0.012, z, ry: Math.atan2(-dz, dx), color: 0xffc766, mat: 'glow', bright: 1.35, pulse }); soft.halo(m / n * 2.2, 0.62, { x, y: 0.02, z, rx: -PI / 2, ry: Math.atan2(-dz, dx), color: 0xff9a2a, bright: 0.17, pulse }); } }
  }
}

// --- strings of bulbs and lanterns
const WARM = [1, 0.46, 0.08];
export function strings(p, glow) {
  const S = [[[-10.8, 9.2, 5.6], [-2.5, 12.0, 7.2]], [[-2.5, 12.0, 7.2], [8.6, 6.0, 5.8]], [[-10.5, 17.0, 5.4], [-0.5, 14.5, 7.4]], [[-0.5, 14.5, 7.4], [10.8, 12.0, 5.8]], [[-5.5, 20.0, 5.6], [5.0, 19.0, 6.0]], [[-9.0, 5.0, 5.2], [-1.0, 4.0, 6.2]], [[3.5, 3.6, 5.8], [11.0, 10.5, 5.4]], [[8.8, 17.0, 5.0], [12.6, 21.5, 5.2]], [[8.8, 21.0, 5.0], [12.4, 24.4, 5.4]]];
  S.forEach(([a, b], s) => {
    const A = [...P(a[0], a[1])], B = [...P(b[0], b[1])], len = Math.hypot(B[0] - A[0], B[1] - A[1]), n = Math.round(len / 0.55), sag = 0.35 + len * 0.055; let last = null;
    for (let i = 0; i <= n; i++) { const t = i / n, q = [A[0] + (B[0] - A[0]) * t, a[2] + (b[2] - a[2]) * t - sag * 4 * t * (1 - t), A[1] + (B[1] - A[1]) * t];
      if (last) p.rod(last, q, 0.007, { color: 0x1a120c, seg: 3, open: true }); last = q;
      if (i && i < n) { p.add(bulb(), { x: q[0], y: q[1] - 0.06, z: q[2], color: 0xff9a24, mat: 'glow', bright: 1.12, pulse: 20 + ((i + s) % 4) }); glow.push([q[0], q[1] - 0.06, q[2], ...WARM, 0.34]); } }
  });
}
const bulb = () => new THREE.OctahedronGeometry(0.055, 0);
const KINDS = [[0xf08a18, [1, 0.55, 0.16]], [0xd8201c, [1, 0.2, 0.12]], [0xffc870, [1, 0.74, 0.42]]];
// one lantern: a glass of `k`'s colour between two brass caps, on a chain from `top`
function lantern(p, glow, x, y, z, top, k, s = 1) {
  const [col, rgb] = KINDS[k % 3];
  p.rod([x, y + 0.36 * s, z], [x, top, z], 0.008, { color: 0x6a5020, mat: 'metal', seg: 3 });
  p.lathe([[0.02, 0], [0.13, 0.12], [0.15, 0.26], [0.07, 0.4]].map((q) => [q[0] * s, (q[1] - 0.2) * s]), 7, { x, y, z, color: col, mat: 'glow', bright: 0.95, pulse: 20 + (k % 4) });
  p.cyl(0.02 * s, 0.11 * s, 0.14 * s, 7, { x, y: y + 0.27 * s, z, color: GOLD, mat: 'metal' }); p.cyl(0.05 * s, 0.01, 0.09 * s, 7, { x, y: y - 0.25 * s, z, color: GOLD, mat: 'metal' });
  for (const h of [-0.08, 0.06]) p.ring(0.145 * s, 0.009 * s, { x, y: y + h * s, z, rx: PI / 2, color: GOLD, mat: 'metal' }, 3, 7);
  glow.push([x, y, z, ...rgb, 1.0 * s]);
}
export function lanterns(p, glow) {
  let k = 0;
  // from the ceiling, over the places where one will stand: [plan x, y, how high]
  for (const [a, b, y] of [[-3.6, 7.0, 4.3], [-1.7, 8.8, 3.7], [-2.9, 9.4, 4.9], [9.6, 7.0, 3.6], [9.4, 9.6, 4.1], [-8.6, 6.0, 3.4], [-8.9, 8.6, 3.9], [5.6, 6.0, 4.2], [10.7, 15.8, 3.6], [11.2, 19.4, 3.9], [11.5, 22.6, 4.6], [-9.2, 14.6, 4.0], [-1.6, 19.4, 5.4], [3.4, 18.4, 4.6], [0.3, 4.4, 5.6]]) { const [x, z] = P(a, b); lantern(p, glow, x, y, z, ceilY(x, z) + 0.6, k++, 1.15); }
  // from the mammoth: under the tusks and the ribs [u, his z, how high, from how high]
  const C = TUSK[2], D = TUSK[4];
  for (const [u, y, w, top] of [[C[0], 2.3, C[2], C[1]], [C[0], 2.05, -C[2], C[1]], [D[0], 2.9, D[2], D[1]], [D[0], 2.65, -D[2], D[1]], [5.75, 3.7, -0.9, spineY(5.75) - 0.1], [2.9, 3.35, 1.95, spineY(2.9) - 0.6], [2.9, 3.0, -1.95, spineY(2.9) - 0.6], [4.25, 3.9, 0.9, spineY(4.25) - 0.1], [4.7, 4.1, -0.7, spineY(4.7) - 0.1], [6.3, 4.0, 0.8, spineY(6.3) - 0.1]]) { const [x, yy, z] = inRoom(u, y, w); lantern(p, glow, x, yy, z, top, k++, 0.75); }
}
