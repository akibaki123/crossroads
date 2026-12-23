// The mallet and the hands (round 2). The mallet is one turned shape (PROFILE, metres: how far from its middle, how
// high); every hand that holds it is worked out ON that shape: each finger is bent joint by joint until it lies on the
// knob, then the hand is sculpted (clay.js) and the mallet itself is carved out of it, so a finger touches and never
// goes in. test/look-check.mjs measures both. Hands point away from their arm: -Z is forward, +Z is where the wrist is;
// +X is the thumb's other side for a right hand (mirrored for a left one).

import * as THREE from 'three';
import { Field, skin } from './clay.js';
import { Mesher, markShared } from './gfx.js';

const PI = Math.PI;
export const MALLET_R = 0.05;
// rim, the dish inside it, the neck, the round knob (from the table up)
export const PROFILE = [[0.0455, 0], [0.0492, 0.0015], [0.05, 0.005], [0.05, 0.0125], [0.0488, 0.0165], [0.0462, 0.0182], [0.0425, 0.018], [0.0385, 0.0162], [0.034, 0.0148], [0.029, 0.0152], [0.0243, 0.0185], [0.0215, 0.0245],
  [0.0208, 0.032], [0.0218, 0.041], [0.0243, 0.05], [0.0264, 0.058], [0.0268, 0.065], [0.0252, 0.0725], [0.021, 0.0788], [0.0142, 0.0832], [0.007, 0.0851], [0, 0.0856]];
export const KNOB_TOP = 0.0856;
export const DISH = [6, 10]; // the profile's rows that are the dish (painted darker)

// how far a point is from the mallet's skin (negative inside)
export function malletDist(x, y, z) {
  const r = Math.hypot(x, z); let best = 1e9, inside = false; const P = PROFILE, n = P.length;
  for (let i = 0; i < n; i++) {
    const a = i === 0 ? [0, 0] : P[i - 1], b = P[i], ex = b[0] - a[0], ey = b[1] - a[1], t = Math.max(0, Math.min(1, ((r - a[0]) * ex + (y - a[1]) * ey) / (ex * ex + ey * ey || 1e-12)));
    const dx = r - a[0] - ex * t, dy = y - a[1] - ey * t, d = dx * dx + dy * dy; if (d < best) best = d;
    if (a[1] > y !== b[1] > y && r < a[0] + (y - a[1]) / (b[1] - a[1]) * ex) inside = !inside;
  }
  best = Math.sqrt(best); return inside ? -best : best;
}

export function malletGeometry(m, color) {
  const c = new THREE.Color(color), dark = c.clone().multiplyScalar(0.5), pts = PROFILE.map(([r, y]) => new THREE.Vector2(Math.max(r, 1e-5), y));
  const g = new THREE.LatheGeometry(pts, 40), n = g.attributes.position.count, rows = pts.length; m = m || new Mesher();
  const base = m.n; m.add(g, { color: c, grad: 0 });
  for (let i = 0; i < n; i++) { const j = i % rows, k = j >= DISH[0] && j <= DISH[1] ? 0.62 : j === 0 ? 0.5 : j > DISH[1] && j < 13 ? 0.78 : 1; const o = (base + i) * 3; for (let q = 0; q < 3; q++) m.col[o + q] = (j >= DISH[0] && j <= DISH[1] ? dark.toArray()[q] + (c.toArray()[q] - dark.toArray()[q]) * 0.35 : c.toArray()[q]) * k; }
  return m;
}

// ---------------------------------------------------------------------------------------------- the grip
// A hand lying over the knob: the palm on its top, four fingers (three in a glove) down its front, the thumb down its side.
// `fat` thickens it (a cartoon glove). Each finger: [angle round the knob, length, radius].
const HANDS = {
  skin: { palm: [0.03, 0.0125, 0.0265], pz: 0.02, lift: 0.0128, root: 0.006, knuckle: 1.22, fingers: [[-0.62, 0.079, 0.0086], [-0.17, 0.086, 0.0091], [0.29, 0.083, 0.0088], [0.78, 0.071, 0.0076]], thumb: [-1.75, 0.066, 0.0099], wrist: 0.0178, k: 0.006 },
  glove: { palm: [0.034, 0.016, 0.03], pz: 0.018, lift: 0.0155, root: 0.008, knuckle: 1.18, fingers: [[-0.55, 0.077, 0.0118], [0.05, 0.083, 0.0124], [0.66, 0.074, 0.0114]], thumb: [-1.8, 0.064, 0.0124], wrist: 0.021, k: 0.005 },
};
// bends one finger over the knob: from its root, three bones, each turned down as far as it goes before it would press in
function curl(root, dir, len, r) {
  const L = [0.42, 0.32, 0.26].map((u) => u * len), pts = [root]; let a = 0.12, p = root;
  for (let j = 0; j < 3; j++) {
    const rad = r * (1 - 0.06 * (j + 1)), at = (an) => [p[0] + dir[0] * Math.cos(an) * L[j], p[1] + Math.sin(an) * L[j], p[2] + dir[1] * Math.cos(an) * L[j]];
    const clear = (an) => { const q = at(an); let m = 1e9; for (let s = 1; s <= 8; s++) { const t = s / 8; m = Math.min(m, malletDist(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t) - rad); } return m; };
    let best = a; for (let an = a; an > a - 1.75; an -= 0.02) { if (clear(an) < -0.0004) break; best = an; }
    a = best; p = at(best); pts.push(p);
  }
  return pts;
}
export function gripFingers(kind) {
  const H = HANDS[kind], y = KNOB_TOP + H.lift, out = [];
  for (const F of [...H.fingers, H.thumb]) {
    const [a, len, r] = F, th = F === H.thumb, dir = [Math.sin(a), -Math.cos(a)], rr = th ? 0.017 : H.root; // (the fingers start well back on the hand, so from behind they are seen lying over the knob)
    out.push({ r, thumb: th, pts: curl([dir[0] * rr * (th ? 1 : 2.6), y - (th ? 0.003 : -0.0015), dir[1] * rr + (th ? 0.014 : 0.004)], dir, len, r) });
  }
  return out;
}
export const WRIST = { at: [0, KNOB_TOP + 0.022, 0.056], dir: [0, 0.42, 0.908] }; // where the arm meets a holding hand, and which way it leaves

function gripField(kind, color, lite = false) {
  const H = HANDS[kind], [a, b, c] = H.palm, y = KNOB_TOP + H.lift, f = new Field(), k = H.k, o = { color, k };
  f.ell(0.001, y - 0.001, H.pz, a, b, c, o);
  f.cap([0, y + 0.001, 0.034], WRIST.at, 0.0195, H.wrist, { color, k: 0.014 });
  if (!lite) f.cap(WRIST.at, [0, WRIST.at[1] + WRIST.dir[1] * 0.03, WRIST.at[2] + WRIST.dir[2] * 0.03], H.wrist, H.wrist * 1.02, { color, k: 0.01 });
  for (const F of gripFingers(kind)) {
    f.rope(F.pts, [F.r * 1.06, F.r * 1.03, F.r * 0.98, F.r * 0.88], { color, k: 0.0026 });
    if (!F.thumb) { const p = F.pts[0], q = F.pts[1]; f.ell(p[0], p[1] + F.r * 0.35, p[2], F.r * H.knuckle, F.r * 0.95, F.r * H.knuckle, { color, k: 0.004 }); // the knuckle, and the cord that runs back from it
      f.cap([p[0], p[1] + F.r * 0.1, p[2]], [p[0] * 0.5, y + b * 0.62, H.pz + c * 0.72], F.r * 0.62, F.r * 0.3, { color, k: 0.006 }); f.ell(q[0], q[1] + F.r * 0.22, q[2], F.r * 1.1, F.r * 1.0, F.r * 1.1, { color, k: 0.004 }); }
  }
  f.warp = null; const base = f.d.bind(f);
  f.d = (x, yy, z) => { const d = base(x, yy, z), m = 0.0003 - malletDist(x, yy, z); return d > m ? d : m; };
  return f;
}
// other shapes a free hand takes, about its own middle: fingers forward along +Z (as the old glove), palm down
const POSES = {
  open: { spread: 0.42, bend: [0.05, 0.1, 0.1], thumb: [1.15, 0.1] },
  rest: { spread: 0.2, bend: [0.45, 0.55, 0.4], thumb: [0.7, 0.4] },
  fist: { spread: 0.06, bend: [1.35, 1.6, 1.1], thumb: [0.25, 1.1] },
  point: { spread: 0.06, bend: [1.35, 1.6, 1.1], thumb: [0.35, 1.0], one: 0 },
  thumb: { spread: 0.06, bend: [1.35, 1.6, 1.1], thumb: [1.5, -0.2] },
};
function freeField(name, color) {
  const P = POSES[name], f = new Field();
  f.ell(0, 0, 0.004, 0.031, 0.0185, 0.034, { color, k: 0.01 }); f.cap([0, 0.001, -0.016], [0, 0.002, -0.05], 0.0205, 0.0205, { color, k: 0.016 });
  [-1, 0, 1].forEach((u, i) => {
    const an = u * P.spread, x = u * 0.0205, L = i === 1 ? 0.05 : 0.045, bend = P.one === i ? [0.02, 0.02, 0.02] : P.bend; let p = [x, 0.001, 0.028], a = 0; const pts = [p];
    for (let j = 0; j < 3; j++) { a += bend[j]; const l = L * [0.42, 0.32, 0.26][j], c = Math.cos(a) * l; p = [p[0] + Math.sin(an) * c, p[1] - Math.sin(a) * l, p[2] + Math.cos(an) * c]; pts.push(p); }
    f.rope(pts, [0.0122, 0.0116, 0.0108], { color, k: 0.0035 });
  });
  const [side, down] = P.thumb, q = [0.022, -0.002, 0.004], r = [q[0] + Math.sin(side) * 0.022, q[1] - 0.004 - 0.012 * Math.max(0, down), q[2] + Math.cos(side) * 0.022], s = name === 'thumb' ? [r[0] + 0.022, r[1] + 0.004, r[2] + 0.002] : [r[0] + (down > 0.8 ? -0.02 : Math.sin(side * 0.6) * 0.018), r[1] - 0.004, r[2] + (down > 0.8 ? 0.01 : 0.016)];
  f.rope([q, r, s], [0.0125, 0.0112], { color, k: 0.004 });
  return f;
}

const KEEP = {};
const mirror = (g) => { const p = g.attributes.position, n = g.attributes.normal, ix = g.index.array; for (let i = 0; i < p.count; i++) { p.setX(i, -p.getX(i)); n.setX(i, -n.getX(i)); } for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } g.computeBoundingSphere(); return g; };
// a hand holding a mallet: kind 'skin' (his) or 'glove', hand +1 right, -1 left
export function gripHand(kind, hand = 1, color = kind === 'skin' ? 0xe6ae88 : 0xf6f5ee, lite = false) { // lite: for its shadow
  const key = 'grip' + kind + hand + color + lite; if (KEEP[key]) return KEEP[key];
  const m = new Mesher(), f = gripField(kind, color, lite), knob = new Field().cap([0, 0.02, 0], [0, 0.06, 0], 0.021, 0.0262);
  skin(m, f, { cell: lite ? 0.0105 : kind === 'skin' ? 0.0049 : 0.0068, reach: 0.014, ao: lite ? 0 : 0.95, occ: [knob], soft: 0.3,
    paint: kind === 'skin' ? (p, n, c) => { const y = p.y; const tip = Math.max(0, Math.min(1, (0.062 - y) / 0.03)), kn = Math.max(0, 1 - Math.abs(p.z + 0.004) / 0.012) * Math.max(0, n.y) * 0.8, red = Math.min(1, tip + kn); c[1] *= 1 - 0.13 * red; c[2] *= 1 - 0.16 * red; } : null });
  const g = m.build(); return (KEEP[key] = markShared(hand < 0 ? mirror(g) : g));
}
export function freeHand(name, hand = 1, color = 0xf6f5ee) {
  const key = name + hand + color; if (KEEP[key]) return KEEP[key];
  const m = new Mesher(); skin(m, freeField(name, color), { cell: 0.0066, reach: 0.014, ao: 0.95, soft: 0.3 }); const g = m.build();
  return (KEEP[key] = markShared(hand < 0 ? mirror(g) : g)); // (as built its thumb is at +X with the fingers forward and the palm down: a right hand seen from behind has it at -X)
}
export const FREE_POSES = Object.keys(POSES);

// for the check: how far each finger's bones are from the mallet (0 = lying on it), and how deep the finished skin goes in
export function measureGrip(kind) {
  const F = gripFingers(kind).map((q) => { let near = 1e9; for (let i = 0; i + 1 < q.pts.length; i++) for (let s = 0; s <= 10; s++) { const t = s / 10, a = q.pts[i], b = q.pts[i + 1]; near = Math.min(near, malletDist(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t) - q.r); } return near; });
  const g = gripHand(kind, 1), p = g.attributes.position; let deep = 0, touch = 0, floor = 1e9;
  for (let i = 0; i < p.count; i++) { const d = malletDist(p.getX(i), p.getY(i), p.getZ(i)); deep = Math.min(deep, d); if (d < 0.0012) touch++; floor = Math.min(floor, p.getY(i)); }
  return { fingers: F, deep, touch, count: p.count, tris: g.index.count / 3, floor };
}
