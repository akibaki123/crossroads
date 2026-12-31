// The twelve from the neck down (the looks round, 22 Dec): belly, chest, shoulders and the slope to the neck are ONE surface (sculpt.js), read off the
// same round masses the rig collides with (rig.js makeBuild), so what the checks measure is what is drawn. The cloth's colour, its prints, seams and
// folds are painted on it (skins.js); what stands off it is modelled on top: collars, lapels, plackets, pockets, buttons, chains, a flower.

import * as THREE from 'three';
import { Field, Clay, shoot, normalAt, columns, clamp, mix, sm, V } from './sculpt.js';
import { headShape, SHOULDER } from './heads.js';
import { SEAT_Y } from './rig.js';
import { FAB_OF } from './fabric.js';
import { shapeIdOf, kept } from './custom.js';
import { TEX, css, brush } from './skins.js';
import { MOREOUT, PRINT, CUT, QUILT, HEM } from './more-bodies.js';

const PI = Math.PI, TAU = PI * 2;
const JACKET = { zip: 1, blazer: 1, suit: 1, hood: 1, denim: 1, cardigan: 1, blouse: 1, chef: 1, puffer: 1, biker: 1 };
export const isJacket = (L) => !!JACKET[L.collar];

// how thick the sleeve is at the shoulder: the torso's shoulder ball and the sleeve's first rings agree on it
export const SHOULDER_R = (B, L) => B.armR * (isJacket(L) ? 1.24 : 1.14) * (L.pads ? 1.06 : 1);

const SHAPES = kept(new Map());
export function torsoShape(who, B, L) {
  const key = who + '|' + (B.k || 1).toFixed(4); let S = SHAPES.get(key); if (S) return S; const id = shapeIdOf(who);
  const hip = B.hipY, cj = hip + B.l1, F = new Field(), bc = B.bellyC, br = B.bellyR, cc = B.chestC, cr = B.chestR, sr = SHOULDER_R(B, L), shY = cj + B.shY, nk = headShape(who, B).H.neck[1] * B.headR;
  F.ell(bc.x, hip + bc.y, bc.z, br.x, br.y, br.z, 0.05);
  F.ell(cc.x, cj + cc.y, cc.z, cr.x, cr.y, cr.z, 0.055);
  if (id === 'bata') F.ell(0, SEAT_Y + 0.1, -0.012, br.x * 0.86, 0.1, br.z * 0.86, 0.05); else F.ell(0, SEAT_Y + 0.1, -0.05, Math.max(br.x * 0.94, B.hipR), 0.1, br.z * 0.95 + 0.02, 0.05);   // (he never sits)
  F.ell(B.shW, shY, B.shZ, sr, sr, sr * 0.98, 0.03, { m: 1 });
  F.cap([0.02, cj + B.l2 * 0.9, B.shZ - 0.005], [B.shW * 0.92, shY + sr * 0.18, B.shZ], Math.max(nk * 0.9, sr * 0.9), sr * 0.72, 0.045, { m: 1 });      // the slope from the neck to the shoulder
  if (id === 'mica' || id === 'cica') F.ell(B.shW * 0.42, cj + B.l2 * 0.36, cr.z * 0.62, B.shW * 0.42, B.l2 * 0.3, cr.z * 0.6, 0.05, { m: 1 });
  if (id === 'baja' || id === 'kum') F.ell(B.shW * 0.42, cj + B.l2 * 0.36, cr.z * 0.52, B.shW * 0.44, B.l2 * 0.3, cr.z * 0.6, 0.035, { m: 1 });
  if (id === 'bata') { F.ell(B.shW * 0.44, cj + B.l2 * 0.5, cr.z * 0.5, B.shW * 0.46, B.l2 * 0.33, cr.z * 0.66, 0.03, { m: 1 }); F.cap([B.shW * 0.2, shY + sr * 0.75, B.shZ - 0.03], [B.shW * 0.8, shY + sr * 0.35, B.shZ - 0.01], 0.05, 0.045, 0.05, { m: 1 }); }   // (a chest, and no neck to speak of)
  if (id === 'gaga' || id === 'zoki') F.ell(B.shW * 0.42, cj + B.l2 * 0.5, cr.z * 0.55, B.shW * 0.44, B.l2 * 0.32, cr.z * 0.52, 0.04, { m: 1 });
  if (B.bust) F.ell(B.shW * 0.43, cj + B.l2 * 0.36, cr.z * 0.62, B.shW * 0.42, B.l2 * 0.3, cr.z * (0.42 + 0.2 * B.bust), 0.05, { m: 1 });
  if (B.pecs) F.ell(B.shW * 0.42, cj + B.l2 * 0.5, cr.z * 0.55, B.shW * 0.45, B.l2 * 0.32, cr.z * 0.52 * B.pecs, 0.035, { m: 1 });
  if (B.soft) F.ell(B.shW * 0.42, cj + B.l2 * 0.32, cr.z * 0.52, B.shW * 0.44, B.l2 * 0.28, cr.z * 0.6 * B.soft, 0.035, { m: 1 });
  if (L.pads) F.cap([B.shW * 0.62, shY + sr * 0.62, B.shZ], [B.shW * 1.0, shY + sr * 0.58, B.shZ], sr * 0.55, sr * 0.55, 0.02, { m: 1 });
  // the folds a seated body makes in its shirt: one deep crease over the belly, pulls out of each armpit. They are in the surface, not on it
  const cy = cj - 0.055 + (bc.y - 0.12) * 0.2, wob = id.charCodeAt(1), soft = isJacket(L) ? 1 : 0.8;
  const seam0 = shY - 0.02, puff = L.collar === 'puffer';
  F.warp = (x, y, z) => {
    if (puff) { const t = Math.abs(Math.sin(PI * (y - seam0) / QUILT)), near = sm(shY + sr * 0.6, shY - 0.01, y); return (0.021 * (1 - t ** 0.5) - 0.01) * near; }   // (rolls of down, a seam between them, all the way round)
    if (z < -0.03) return 0; const a = Math.abs(x) / B.shW, fr = sm(-0.03, 0.05, z);
    const y1 = cy + 0.012 * Math.sin(x * 26 + wob) + 0.05 * a * a, y2 = cy - 0.052 + 0.01 * Math.sin(x * 31 + wob * 2) + 0.04 * a * a;
    let d = 0.0085 * Math.exp(-(((y - y1) / 0.017) ** 2)) + 0.005 * Math.exp(-(((y - y2) / 0.018) ** 2));
    const ax = B.shW * 0.86, ay = shY - sr * 0.95, dx = ax - Math.abs(x), dy = y - ay, l = Math.hypot(dx, dy); // the armpit
    if (l < 0.13 && l > 0.01) d += 0.0036 * Math.sin(Math.atan2(dy, dx) * 9 + wob) * sm(0.13, 0.04, l) * sm(0.01, 0.03, l);
    return d * fr * soft;
  };
  const f = (x, y, z) => F.d(x, y, z);
  S = { F, f, cj, hip, sr, shY, nk, seam0 }; SHAPES.set(key, S); return S;
}

// ------------------------------------------------------------------------------------------------
export function buildTorso(id, B, L, spec, low) {
  const S = torsoShape(id, B, L), { f, cj, hip, sr, shY } = S, m = new Clay(), nb = V(B.neckBase.x, cj + B.neckBase.y, B.neckBase.z), hp = nb.y + B.neck, hs = headShape(id, B);
  const FS = FAB_OF[L.collar] ?? 1, FP = L.collar === 'blazer' || L.collar === 'suit' || L.collar === 'vest' || L.collar === 'chef' ? 4 : 2;
  const W = (x, y, z) => { const c = sm(cj - 0.07, cj + 0.05, y), s = 0.9 * sm(0.52 * B.shW, 0.95 * B.shW, Math.abs(x)) * sm(shY - sr * 1.6, shY - sr * 0.3, y); return [1, 1 - c, 2, c * (1 - s), x > 0 ? SHOULDER : SHOULDER + 1, c * s]; };
  const chestW = { bone: 2 };
  // the head's own shade on the shoulders
  const shadeF = (x, y, z) => Math.min(f(x, y, z), hs.f(x, y - hp, z - nb.z) + 0.004);
  const N = low ? 0.62 : 1, n1 = Math.round(21 * N), n2 = Math.round(12 * N), rows = [], yo = cj + B.l2 * 0.52, zA = Math.min(0.03, B.bellyC.z * 0.45);
  for (let i = 0; i < n1; i++) { const t = i / n1; rows.push({ y: mix(hip - 0.035, yo, t), z: mix(zA, B.shZ, sm(0.2, 1, t)), el: 0 }); }
  for (let i = 0; i <= n2; i++) rows.push({ y: yo, z: B.shZ, el: mix(0, 1.42, i / n2) });
  const fy = rows.map((R) => { const t = shoot(f, 0, R.y, R.z, 0, Math.sin(R.el), Math.cos(R.el), 0.7); return R.y + Math.sin(R.el) * t; });
  const cols = columns(Math.round(40 * N), 1.4), far = Math.max(B.bellyR.z + Math.abs(B.bellyC.z), B.shW + sr) + 0.14;
  const cloth = L.collar === 'tank' ? tankCut(B, S) : null, FO = { far, w: W, code: FS, shadeF, reach: 0.05, uv: (a, b, p, out, th) => { out[0] = th / TAU + 0.5; out[1] = 0.046 + 0.452 * clamp(b, 0, 1); if (cloth) FO.code = cloth(p.x, p.y, p.z) > 0 ? FS : 0; } };   // (an undershirt: skin where there is none of it)
  m.field(f, rows, cols, FO);
  // the picture's map: a spot on his front (metres, x to his left, y up) -> pixels
  const at = (x, y) => { let i = 0; while (i < fy.length - 2 && fy[i + 1] < y) i++; const t = clamp(i + (y - fy[i]) / Math.max(1e-4, fy[i + 1] - fy[i]), 0, fy.length - 1), k = Math.min(rows.length - 2, t | 0), zr = mix(rows[k].z, rows[k + 1].z, t - k), z = Math.max(0.03, front(x, y).p.z - zr); return [(Math.atan2(x, z) / TAU + 0.5) * TEX.W, TEX.H * (0.954 - 0.452 * t / (fy.length - 1))]; };
  // the front of the cloth at (x, y)
  const _p = V(0, 0, 0), _n = V(0, 0, 0), front = (x, y) => { const t = shoot(f, x, y, -0.05, 0, 0, 1, 0.75); _p.set(x, y, -0.05 + t); normalAt(f, _p.x, _p.y, _p.z, _n, 0.003); return { p: _p, n: _n }; };
  const lift = (x, y, h) => { const q = front(x, y); return q.p.clone().addScaledVector(q.n, h); }, nrm = (x, y) => front(x, y).n.clone();
  // cloth laid on cloth: between two lines [[x, y], ...] on his front, h thick, its edges rolled under
  const pl = (A, t) => { const u = clamp(t, 0, 1) * (A.length - 1), i = Math.min(A.length - 2, Math.floor(u)), k = u - i; return [mix(A[i][0], A[i + 1][0], k), mix(A[i][1], A[i + 1][1], k)]; };
  const strip = (A, Bb, h, o = {}) => {
    { const a0 = A[0], a1 = A[A.length - 1], b0 = Bb[0], b1 = Bb[Bb.length - 1], dx = a1[0] + b1[0] - a0[0] - b0[0], dy = a1[1] + b1[1] - a0[1] - b0[1], ex = b0[0] + b1[0] - a0[0] - a1[0], ey = b0[1] + b1[1] - a0[1] - a1[1]; if (dx * ey - dy * ex < 0) { const t = A; A = Bb; Bb = t; } }
    const nu = o.nu || Math.max(2, (A.length - 1) * 3), nv = o.nv || 4;
    return m.sheet(low ? Math.max(2, Math.ceil(nu * 0.6)) : nu, nv, (u, v, p) => {
      const e = Math.min(1, Math.min(v, 1 - v) * nv), w = v < 1 / nv ? v * nv * 0.1 : v > 1 - 1 / nv ? 1 - (1 - v) * nv * 0.1 : 0.1 + (v - 1 / nv) / (1 - 2 / nv) * 0.8, a = pl(A, u), b = pl(Bb, u), q = front(mix(a[0], b[0], w), mix(a[1], b[1], w)), c = o.ends ? Math.min(1, Math.min(u, 1 - u) * nu) : 1;
      p.copy(q.p).addScaledVector(q.n, (h * (1 + (o.puff || 0) * Math.sin(w * PI)) + 0.006) * e * c - 0.006);
    }, { code: FS, w: W, ...o });
  };
  const button = (x, y, r, col, o = {}) => { const n = nrm(x, y), p = lift(x, y, (o.h ?? 0.004) + r * 0.12); m.put(new THREE.SphereGeometry(1, 7, 4), { at: p, dir: n, size: [r, r, r * 0.38], color: col, code: 6, w: W, ...o }); if (!o.plain) m.put(new THREE.CircleGeometry(1, 5), { at: p.clone().addScaledVector(n, r * 0.4), dir: n, size: [r * 0.5, r * 0.5, 1], color: new THREE.Color(col).multiplyScalar(0.55), code: 6, w: W }); };
  // round the neck: a ring that dips in front. fn(a, v) -> [out from the neck, up]
  // where the cloth meets the neck, all the way round: what stands there starts at that line, and nothing of it sinks into the cloth
  const rn = S.nk * 1.03, zn = nb.z - 0.01, foot = []; for (let i = 0; i <= 32; i++) { const a = i / 32 * PI, r = rn + 0.004, x = Math.sin(a) * r, z = zn + Math.cos(a) * r * 1.02; foot.push(nb.y + 0.16 - (0.3 - shoot(f, x, nb.y - 0.14, z, 0, 1, 0, 0.3))); }
  const ringAt = (a, out, up, p) => {
    const fr = Math.cos(a), r = rn + out, q = Math.min(31.999, Math.abs(a) / PI * 32), i = q | 0; p.set(nb.x + Math.sin(a) * r, mix(foot[i], foot[i + 1], q - i) + up, zn + fr * r * 1.02);
    for (let k = 0; k < 4; k++) { const d = f(p.x, p.y, p.z); if (d >= 0.0065) break; normalAt(f, p.x, p.y, p.z, _n, 0.003); p.addScaledVector(_n, 0.0066 - d); } return p;
  };
  const collarRing = (nu, nv, a0, a1, fn, o) => m.sheet(low ? Math.ceil(nu * 0.6) : nu, nv, (u, v, p) => { const a = mix(a0, a1, u), q = fn(a, v, u); ringAt(a, q[0], q[1], p); }, { ...chestW, code: FS, both: true, ...o });
  // a turned-down collar in two wings: it stands up along the neck, folds and falls, longer toward its points in front
  const wings = (o) => { for (const s of [-1, 1]) collarRing(o.nu || 14, 6, s * PI, s * (o.open ?? 0.3), (a, v, u) => { const pt = sm(0.55, 1, u), len = (o.len || 0.03) + (o.point || 0.028) * pt, st = o.stand || 0.024; const w = v < 0.4 ? v / 0.4 : 1; if (v < 0.4) return [0.002 + 0.003 * w, st * w]; const t = (v - 0.4) / 0.6; return [0.006 + (o.out || 0.02) * Math.sin(t * 1.6) + 0.012 * pt * t, st - len * t * t + 0.003 * Math.sin(t * PI)]; }, { color: o.color, code: o.code ?? FS, shade: (u, v) => (v < 0.4 ? 0.8 : 1), paint: o.paint }); };
  const X = { id, B, L, spec, m, f, cj, hip, nb, sr, shY, strip, button, lift, nrm, front, wings, collarRing, ringAt, rn, W, chestW, FS, FP, low, S, at, cr: B.chestR, l2: B.l2, cloth, rows, far };
  (OUT[L.collar] || MOREOUT[L.collar] || OUT.crew)(X);
  legs(X);
  return { clay: m, paint: (x) => paintTorso(x, X), nb, hp, cj, hip };
}

// how far inside the undershirt a spot of the trunk is (m, about; under 0: skin): a low scoop before and behind, two straps, deep armholes
function tankCut(B, { cj, shY }) {
  const y0 = shY + 0.05, sw = B.shW; return (x, y, z) => {
    const ax = Math.abs(x), front = z > -0.012, b = front ? 0.2 : 0.135, a = sw * 0.4, u = ax / a, v = y < y0 ? (y0 - y) / b : 0, neck = (Math.hypot(u, v) - 1) * a;
    const q = (sw * 1.2 - ax) / (sw * 0.56), w = y < shY ? (shY - y) / 0.2 : 0, arm = (Math.hypot(Math.max(0, q), w) - 1) * sw * 0.56; return Math.min(neck, arm);
  };
}
const col = (c, k) => new THREE.Color(c).multiplyScalar(k);
// ------------------------------------------------------------------------------------------------ what stands off the cloth
const OUT = {
  polo({ m, L, nb, cj, l2, strip, button, wings, spec, front, lift, nrm, W, rn }) {
    wings({ color: L.collarCol, len: 0.026, point: 0.03, open: 0.42, out: 0.024, paint: (u, v) => (v > 0.88 ? 0xf2efe4 : L.collarCol) });
    const y0 = nb.y - 0.03, y1 = cj + l2 * 0.4; strip([[-0.017, y0], [-0.015, y1]], [[0.017, y0], [0.015, y1]], 0.004, { color: col(spec.shirt, 0.82), nu: 5, ends: 1 });
    button(0, mix(y0, y1, 0.55), 0.0075, 0xf4f1e6, { h: 0.008 }); button(0, mix(y0, y1, 0.86), 0.0075, 0xf4f1e6, { h: 0.008 });
    for (let k = 0; k < 9; k++) { const x = (k / 8 * 2 - 1) * 0.02, a = lift(x, y0 + 0.012 - 0.01 * (k % 2), 0.002), n = nrm(x, y0); m.lock([a, a.clone().add(V(x * 0.4, 0.008, 0.012)), a.clone().add(V(x * 1.1, 0.002 - 0.006 * (k % 3), 0.019))], [0.003, 0.0026, 0.0004], { code: 5, w: W, color: 0x2a1a10, seg: 3, n: 3 }); } // his chest wants out
  },
  blouse({ m, nb, cj, l2, strip, button, wings, spec, lift, W, ringAt, chestW, rn }) {
    wings({ color: 0xfbf7f0, code: 1, len: 0.03, point: 0.012, open: 0.3, out: 0.026, paint: (u, v) => (v > 0.86 ? 0xf2c6da : 0xfbf7f0) });
    const e = [[0.03, nb.y - 0.012], [0.05, cj + l2 * 0.55], [0.034, cj + l2 * 0.2], [0.026, cj - 0.05], [0.03, cj - 0.13]], e2 = e.map(([x, y], i) => [x + 0.024 + (i ? 0 : 0.012), y]);
    for (const s of [-1, 1]) strip(e.map(([x, y]) => [x * s, y]), e2.map(([x, y]) => [x * s, y]), 0.0105, { color: col(spec.shirt, 0.86), nu: 12 });
    for (let k = 0; k < 4; k++) button(-0.044 + 0.004 * k, cj + l2 * 0.42 - k * 0.055, 0.0095, 0xfff0f6, { h: 0.009 });
    for (let k = 0; k < 19; k++) { const a = (k / 18 * 2 - 1) * 1.7, p = ringAt(a, 0.014 + 0.012 * Math.cos(a / 1.7 * PI / 2), -0.004 - 0.026 * Math.cos(a / 1.7 * PI / 2) ** 1.4, V(0, 0, 0)); m.ball(p, 0.0088, { ...chestW, code: 6, color: k % 2 ? 0xfdf6e8 : 0xf3e6d6, ws: 5, hs: 4 }); }
  },
  zip({ m, L, nb, cj, l2, strip, spec, lift, nrm, collarRing, W, ringAt, chestW }) {
    collarRing(26, 4, -PI + 0.0, PI, (a, v) => { const o = sm(0.75, 0.2, Math.abs(a)); return [0.007 + 0.026 * v + 0.03 * o * v, -0.006 + 0.052 * v - 0.055 * o * v]; }, { color: spec.shirt, paint: (u, v) => (v > 0.8 ? 0xf6f4ee : spec.shirt), code: 7 });
    const y0 = nb.y - 0.03, ym = cj + l2 * 0.36, y1 = cj - 0.14;
    for (const s of [-1, 1]) strip([[s * 0.045, y0], [s * 0.026, mix(y0, ym, 0.5)], [s * 0.002, ym]], [[s * 0.066, y0], [s * 0.044, mix(y0, ym, 0.5)], [s * 0.014, ym - 0.01]], 0.006, { color: col(spec.shirt, 0.9), nu: 7 });
    strip([[-0.006, ym], [-0.006, y1]], [[0.006, ym], [0.006, y1]], 0.004, { color: 0xd8dade, code: 9, nu: 8 }); { const p = lift(0, ym - 0.004, 0.01); m.put(new THREE.BoxGeometry(0.011, 0.026, 0.004), { at: p, dir: nrm(0, ym), color: 0xf0f2f4, code: 9, w: W }); }
    if (L.plain) return;
    // the chain, and what hangs on it: a gold ace of spades as big as a coaster
    for (let k = 0; k < 15; k++) { const a = (k / 14 * 2 - 1) * 1.2, h = Math.cos(a / 1.2 * PI / 2), x = Math.sin(a) * 0.052, y = nb.y - 0.012 - 0.062 * h ** 1.2, p = lift(x, y, 0.007); m.put(new THREE.TorusGeometry(0.0085, 0.003, 3, 7), { at: p, dir: k % 2 ? V(1, 0.2, 0.4) : nrm(x, y), color: 0xffc62e, code: 9, w: W }); }
    { const y = nb.y - 0.092, p = lift(0, y, 0.008), n = nrm(0, y); m.put(new THREE.CylinderGeometry(0.021, 0.021, 0.005, 16).rotateX(PI / 2), { at: p, dir: n, color: 0xffc62e, code: 9, w: W }); const q = p.clone().addScaledVector(n, 0.004); for (const s of [-1, 1]) m.ball(V(q.x + s * 0.0055, q.y - 0.002, q.z), [0.0068, 0.0068, 0.002], { code: 6, color: 0x6a3a08, w: W, ws: 7, hs: 4 }); m.put(new THREE.ConeGeometry(0.0115, 0.014, 4), { at: V(q.x, q.y + 0.006, q.z), color: 0x6a3a08, code: 6, w: W, size: [1, 1, 0.2] }); m.put(new THREE.BoxGeometry(0.003, 0.01, 0.002), { at: V(q.x, q.y - 0.01, q.z), color: 0x6a3a08, code: 6, w: W }); }
  },
  // the bouncer's undershirt has nothing that stands off it but his chain
  tank({ m, nb, cj, l2, lift, nrm, W }) { for (let k = 0; k < 21; k++) { const a = (k / 20 * 2 - 1) * 1.25, h = Math.cos(a / 1.25 * PI / 2), x = Math.sin(a) * 0.078, y = nb.y + 0.004 - 0.085 * h ** 1.2; m.put(new THREE.TorusGeometry(0.0088, 0.0034, 3, 7), { at: lift(x, y, 0.006), dir: k % 2 ? V(1, 0.2, 0.4) : nrm(x, y), color: 0xffc62e, code: 9, w: W }); } },
  crew({ spec, collarRing }) { collarRing(26, 5, -PI, PI, (a, v) => { const b = v * PI; return [0.006 + 0.012 * v + 0.004 * Math.sin(b), 0.002 + 0.007 * Math.sin(b) - 0.008 * v]; }, { color: col(spec.shirt, 0.7), both: false, code: 3 }); },
  blazer(X) {
    const { m, L, nb, cj, l2, strip, button, spec, lift, nrm, W, wings } = X, yb = cj - 0.035;
    lapels(X, { w: 0.05, yb, notch: 0.62, color: L.lapel }); wings({ color: 0xfffdf6, code: 7, len: 0.03, point: 0.036, open: 0.36, out: 0.03 });
    button(-0.012, yb - 0.022, 0.014, 0x2a1a10, { h: 0.007 }); button(0.032, yb - 0.022, 0.014, 0x2a1a10, { h: 0.007 });
    { const x = B0(X, 0.62), y = cj + l2 * 0.62, p = lift(x, y, 0.012), n = nrm(x, y); for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; m.ball(V(p.x + Math.cos(a) * 0.014, p.y + Math.sin(a) * 0.014, p.z), 0.0056, { code: 9, color: 0xffd24a, w: W, ws: 6, hs: 4 }); } m.ball(p.clone().addScaledVector(n, 0.002), 0.0105, { code: 6, color: 0x1f9a6a, w: W }); }
  },
  suit(X) {
    const { m, L, nb, cj, l2, strip, button, lift, nrm, W, wings } = X, yb = cj - 0.03;
    lapels(X, { w: 0.062, yb, notch: 0.56, color: L.lapel }); wings({ color: 0xfbf4e6, code: 1, len: 0.034, point: 0.05, open: 0.5, out: 0.034 });
    // the tie gave up an hour ago
    const yk = nb.y - 0.058; strip([[-0.014, yk - 0.006], [-0.03, cj + l2 * 0.1], [-0.026, yb - 0.02]], [[0.012, yk - 0.006], [0.018, cj + l2 * 0.1], [0.022, yb - 0.02]], 0.007, { color: 0xe0a01e, code: 7, puff: 0.3, nu: 9, paint: (u, v) => (((u * 9 + v * 0.8) % 1.5) < 0.45 ? 0x8a1c3a : 0xe0a01e) }); m.ball(lift(0, yk, 0.01), [0.016, 0.014, 0.011], { code: 7, color: 0xe0a01e, w: W });
    button(0, yb - 0.03, 0.013, 0x1a1016, { h: 0.007 });
    const x = B0(X, 0.62), y = cj + l2 * 0.6, p = lift(x, y, 0.016), n = nrm(x, y); // a carnation from somebody's wedding
    for (let k = 0; k < 11; k++) { const a = k * 2.4, r = 0.0035 + 0.0165 * Math.sqrt(k / 11), q = p.clone().add(V(Math.cos(a) * r, Math.sin(a) * r, 0)).addScaledVector(n, 0.007 - r * 0.45); m.put(new THREE.SphereGeometry(1, 6, 4), { at: q, dir: n.clone().add(V(Math.cos(a) * 0.7, Math.sin(a) * 0.7, 0)), size: [0.011, 0.011, 0.0042], color: k % 3 ? 0xe8203a : 0xff4a58, code: 1, w: W }); }
    m.lock([p.clone().add(V(0, -0.012, -0.004)), p.clone().add(V(-0.004, -0.042, -0.004))], [0.0032, 0.0028], { code: 0, color: 0x2f8a35, w: W, seg: 4, n: 2 }); m.put(new THREE.SphereGeometry(1, 6, 4), { at: p.clone().add(V(0.013, -0.028, 0)), dir: n, size: [0.012, 0.006, 0.002], color: 0x2f8a35, w: W });
    { const px = -B0(X, 0.6), py = cj + l2 * 0.42; strip([[px - 0.026, py + 0.002], [px - 0.026, py - 0.009]], [[px + 0.026, py + 0.004], [px + 0.026, py - 0.007]], 0.004, { color: col(L.lapel, 1.1), nu: 2, ends: 1 }); for (const [dx, dy, r] of [[-0.012, 0.016, 0.3], [0.003, 0.021, -0.1], [0.016, 0.014, -0.45]]) m.put(new THREE.ConeGeometry(0.012, 0.03, 4), { at: lift(px + dx, py + dy - 0.006, 0.003), dir: V(-0.1, 0, 1), roll: r, size: [1, 1, 0.3], color: 0xfdf6ea, code: 7, w: W }); }
  },
  hood({ m, nb, cj, l2, strip, spec, collarRing, lift, nrm, W, ringAt, chestW, hip, B }) {
    // the hood lies down his back: a fat roll that is thin in front and a sack behind
    collarRing(22, 7, -PI, PI, (a, v) => { const bk = 0.5 - 0.5 * Math.cos(a), r = 0.011 + 0.026 * bk, b = -0.6 + v * (PI * 1.5); return [0.014 + 0.022 * bk + r * (1 - Math.cos(b)) * 0.9, -0.012 + 0.012 * bk + r * 1.15 * Math.sin(b) - 0.018 * bk * v]; }, { color: spec.shirt, shade: (u, v) => 0.72 + 0.3 * Math.sin(v * PI) });
    for (const s of [-1, 1]) { const a = ringAt(s * 0.34, 0.03, -0.016, V(0, 0, 0)), l = s > 0 ? 0.1 : 0.135, p1 = lift(s * 0.03, nb.y - 0.03 - l * 0.4, 0.008), p2 = lift(s * 0.026, nb.y - 0.03 - l, 0.008); m.lock([a, p1, p2], [0.0036, 0.0036], { code: 1, color: 0xfafafa, w: W, seg: 5, n: 7 }); m.lock([p2.clone().add(V(0, 0.004, 0)), p2.clone().add(V(0, -0.012, 0.001))], [0.0052, 0.005], { code: 9, color: 0xd8dce0, w: W, seg: 5, n: 1 }); }
    const y = cj - 0.04, h = 0.075, w = B.bellyR.x * 0.68; strip([[-w * 0.6, y], [0, y + 0.002], [w * 0.6, y]], [[-w, y - h], [0, y - h - 0.004], [w, y - h]], 0.007, { color: col(spec.shirt, 0.94), nu: 12, ends: 1 });
  },
  vest(X) {
    const { m, L, nb, cj, l2, strip, button, lift, nrm, W, wings, spec, B } = X, yv = cj + l2 * 0.08;
    wings({ color: 0xfcfaf2, code: 1, len: 0.028, point: 0.03, open: 0.24, out: 0.02 });
    for (const s of [-1, 1]) strip([[s * 0.06, nb.y - 0.014], [s * 0.046, cj + l2 * 0.5], [s * 0.0, yv]], [[s * 0.082, nb.y - 0.016], [s * 0.066, cj + l2 * 0.5], [s * 0.008, yv - 0.026]], 0.006, { color: 0x5e6672, code: 3, nu: 10 });
    strip([[-0.014, nb.y - 0.05], [-0.026, yv + 0.02], [-0.024, yv - 0.012]], [[0.014, nb.y - 0.05], [0.026, yv + 0.02], [0.024, yv - 0.012]], 0.006, { color: L.tie, code: 7, puff: 0.3, nu: 9, paint: (u, v) => (((u * 7 + v * 0.7) % 1) < 0.24 ? 0xf0d890 : L.tie) }); m.ball(lift(0, nb.y - 0.05, 0.008), [0.017, 0.016, 0.011], { code: 7, color: L.tie, w: W });
    const px = -B0(X, 0.5), py = cj + l2 * 0.3; strip([[px - 0.024, py], [px - 0.024, py - 0.034]], [[px + 0.024, py], [px + 0.024, py - 0.034]], 0.005, { color: 0xf4f1e8, code: 8, nu: 3, ends: 1 }); // the pens he counts you with
    [0x1c48b8, 0xc8202a, 0x1a7a3a].forEach((c, k) => { const x = px - 0.013 + k * 0.013, a = lift(x, py - 0.012, 0.009), b = lift(x, py + 0.02 + 0.004 * (k % 2), 0.009); m.lock([a, b], [0.0042, 0.0042], { code: 8, color: c, w: W, seg: 6, n: 1 }); m.lock([b.clone().add(V(0, -0.002, 0.005)), b.clone().add(V(0, -0.017, 0.005))], [0.0013, 0.0013], { code: 9, color: 0xe8eaec, w: W, seg: 4, n: 1 }); });
  },
  denim({ m, nb, cj, l2, strip, button, spec, lift, nrm, W, collarRing, B }) {
    // a big sheepskin collar
    for (const s of [-1, 1]) collarRing(16, 6, s * PI, s * 0.3, (a, v, u) => { const pt = sm(0.5, 1, u), b = v * PI, w = 0.03 + 0.012 * pt, bump = 0; return [0.008 + w * (1 - Math.cos(b)) * 0.62 + bump, -0.004 + (0.03 + bump * 2) * Math.sin(b) - (0.03 + 0.034 * pt) * v * v]; }, { color: 0xf6edd6, code: 3, shade: (u, v) => 0.86 + 0.16 * Math.sin(v * PI) });
    const y0 = nb.y - 0.05, y1 = cj - 0.13; strip([[-0.02, y0], [-0.017, y1]], [[0.02, y0], [0.017, y1]], 0.006, { color: col(spec.shirt, 0.94), nu: 9 }); for (let k = 0; k < 4; k++) button(0, mix(y0, y1, 0.16 + 0.25 * k), 0.0085, 0xe0a850, { h: 0.01, code: 9, plain: 1 });
    for (const s of [-1, 1]) { const x = s * B.shW * 0.5, y = cj + l2 * 0.36, w = 0.03; strip([[x - w, y - 0.004], [x - w, y - 0.056]], [[x + w, y - 0.004], [x + w, y - 0.056]], 0.004, { color: col(spec.shirt, 0.97), nu: 3, ends: 1 }); strip([[x - w - 0.003, y + 0.012], [x, y + 0.012], [x + w + 0.003, y + 0.012]], [[x - w - 0.003, y - 0.006], [x, y - 0.02], [x + w + 0.003, y - 0.006]], 0.0075, { color: col(spec.shirt, 0.84), nu: 6, ends: 1 }); button(x, y - 0.007, 0.0062, 0xe0a850, { h: 0.01, code: 9, plain: 1 }); }
    const pin = (x, y, r, c, c2) => { const n = nrm(x, y), p = lift(x, y, 0.006); m.put(new THREE.SphereGeometry(1, 8, 4), { at: p, dir: n, size: [r, r, r * 0.3], color: c, code: 6, w: W }); m.put(new THREE.SphereGeometry(1, 8, 4), { at: p.clone().addScaledVector(n, r * 0.2), dir: n, size: [r * 0.5, r * 0.5, r * 0.16], color: c2, code: 6, w: W }); };
    pin(B.shW * 0.42, cj + l2 * 0.6, 0.012, 0xff4f8a, 0xfff2f6); pin(B.shW * 0.64, cj + l2 * 0.52, 0.0095, 0x35d08a, 0x143a2a); pin(B.shW * 0.5, cj + l2 * 0.46, 0.0085, 0xffe14a, 0xffb020);
  },
  cardigan({ m, L, nb, cj, l2, strip, button, spec, lift, nrm, W, wings, B }) {
    wings({ color: 0xf0ead8, code: 1, len: 0.028, point: 0.03, open: 0.2, out: 0.02, paint: (u, v) => ((u * 12) % 1 < 0.16 || (v > 0.45 && (v * 5) % 1 < 0.2) ? 0xb8c4cc : 0xf0ead8) }); button(0, nb.y - 0.036, 0.0068, 0xfaf6ea, { h: 0.006 });
    const e = [[0.052, nb.y - 0.012], [0.05, cj + l2 * 0.5], [0.014, cj + l2 * 0.08], [0.004, cj - 0.04], [0.004, cj - 0.15]];
    for (const s of [-1, 1]) strip(e.map(([x, y]) => [x * s, y]), e.map(([x, y], i) => [(x + 0.032 - 0.004 * i) * s, y]), s > 0 ? 0.007 : 0.01, { color: col(spec.shirt, 0.72), code: 3, nu: 13 });
    for (let k = 0; k < 3; k++) button(-0.014, cj - 0.0 - k * 0.055 + (k === 1 ? 0.012 : 0), 0.0125, k === 1 ? 0xd8b070 : 0x3a2110, { h: 0.012 });   // the middle one is from another cardigan
    for (const s of [-1, 1]) { const x = s * B.bellyR.x * 0.56, y = cj - 0.055; strip([[x - 0.036, y], [x - 0.036, y - 0.055]], [[x + 0.036, y], [x + 0.036, y - 0.055]], 0.006, { color: col(spec.shirt, 0.92), nu: 3, ends: 1 }); strip([[x - 0.038, y + 0.006], [x + 0.038, y + 0.006]], [[x - 0.038, y - 0.01], [x + 0.038, y - 0.01]], 0.008, { color: col(spec.shirt, 0.72), code: 3, nu: 4, ends: 1 }); }
    { const x = B0({ B }, 0.55), y = cj + l2 * 0.34, a = lift(x, y, 0.008), b = lift(x + 0.004, y + 0.03, 0.01); m.lock([a, b], [0.0045, 0.0045], { code: 8, color: 0x20242c, w: W, seg: 5, n: 1 }); }
  },
  band({ collarRing }) { collarRing(26, 5, -PI, PI, (a, v) => [0.007 + 0.013 * v + 0.004 * Math.sin(v * PI), 0.002 + 0.007 * Math.sin(v * PI) - 0.009 * v], { color: 0x34343e, both: false, code: 3 }); },
  chef({ m, L, nb, cj, l2, strip, button, spec, lift, W, collarRing, ringAt, chestW, B, hip }) {
    collarRing(26, 4, -PI + 0.1, PI - 0.1, (a, v) => [0.008 + 0.006 * v, -0.004 + 0.04 * v], { color: 0xfdfcf8 });
    // the kerchief: a roll round the neck, a knot, two tails
    collarRing(26, 6, -PI, PI, (a, v) => { const b = v * TAU, r = 0.0105 + 0.002 * Math.sin(a * 9); return [0.017 + r * Math.cos(b), 0.0 + r * Math.sin(b)]; }, { color: L.kerchief, both: false, code: 7 });
    { const k = ringAt(0.0, 0.034, -0.006, V(0, 0, 0)); m.ball(k, [0.016, 0.014, 0.012], { ...chestW, code: 7, color: L.kerchief }); for (const s of [-1, 1]) m.lock([k, k.clone().add(V(s * 0.02, -0.018, 0.008)), lift(s * 0.032, nb.y - 0.09, 0.008)], [0.006, 0.014, 0.016], { ...chestW, code: 7, color: col(L.kerchief, s > 0 ? 1 : 0.86), seg: 6, n: 5, flat: 0.3 }); }
    const y0 = nb.y - 0.05, y1 = cj - 0.0; strip([[0.062, y0], [0.054, mix(y0, y1, 0.5)], [0.05, y1 - 0.02]], [[-0.066, y0 - 0.004], [-0.058, mix(y0, y1, 0.5)], [-0.054, y1 - 0.02]], 0.005, { color: 0xffffff, nu: 8 });
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) button(s * (0.047 - 0.003 * k), mix(y0, y1, 0.14 + 0.27 * k), 0.0088, 0x22222a, { h: 0.009, plain: 1 });
    // the apron, tied over it: its band and the towel in it
    const ya = cj - 0.055, w = B.bellyR.x * 0.96; strip([[-w, ya], [-w * 0.5, ya + 0.004], [0, ya + 0.006], [w * 0.5, ya + 0.004], [w, ya]], [[-w, ya - 0.024], [-w * 0.5, ya - 0.02], [0, ya - 0.018], [w * 0.5, ya - 0.02], [w, ya - 0.024]], 0.006, { color: 0x24427e, nu: 14 });
    strip([[-w * 0.62, ya + 0.012], [-w * 0.66, ya - 0.09]], [[-w * 0.36, ya + 0.014], [-w * 0.34, ya - 0.1]], 0.011, { color: 0xf4efe0, nu: 6, puff: 0.3, code: 3, paint: (u) => (u > 0.62 && u < 0.72 || u > 0.8 && u < 0.88 ? 0xc8202a : 0xf4efe0) });
  },
};
const B0 = ({ B }, k) => B.shW * k;
// two lapels rolling out of the collar to the button, a notch, and the jacket's edge below it
function lapels({ strip, nb, cj, l2, hip, B }, o) {
  const y0 = nb.y - 0.006, yn = mix(o.yb, y0, o.notch), c2 = col(o.color, 0.86);
  for (const s of [-1, 1]) {
    strip([[0.05, y0], [0.038, mix(o.yb, y0, 0.55)], [0.004, o.yb]].map(([x, y]) => [x * s, y]), [[0.052 + o.w, yn + 0.012], [0.044 + o.w * 0.62, mix(o.yb, yn, 0.5)], [0.007, o.yb - 0.012]].map(([x, y]) => [x * s, y]), 0.0085, { color: o.color, nu: 12, puff: 0.2 });
    strip([[0.044, y0 + 0.004], [0.05, yn + 0.04]].map(([x, y]) => [x * s, y]), [[0.078, y0 - 0.002], [0.046 + o.w * 0.86, yn + 0.026]].map(([x, y]) => [x * s, y]), 0.01, { color: c2, nu: 5 });
  }
  strip([[0.0, o.yb], [0.002, cj - 0.14]], [[0.012, o.yb], [0.014, cj - 0.14]], 0.006, { color: col(o.color, 0.8), nu: 6 });
}

// ------------------------------------------------------------------------------------------------ the legs: one tube of cloth each, a shoe that is a shoe
function legs({ m, B, L, FP, low, cj, hip }) {
  const tr = B.seatLeg || clamp(B.bellyR.x * 0.36, 0.058, 0.1), lx = Math.max(tr + 0.012, Math.max(B.bellyR.x, B.hipR) * 0.5), feet = m.feet = [], pc = new THREE.Color(L.pants), o = { bone: 0, code: FP, color: pc, seg: low ? 7 : 10 };
  for (const s of [-1, 1]) {
    const y = SEAT_Y + tr * 0.92, kz = 0.36 + B.belly * 0.25, az = kz + 0.06, ax = s * (lx + 0.02);
    m.lock([V(s * lx, y, -0.08), V(s * (lx + 0.006), y, kz * 0.55), V(s * (lx + 0.012), y - tr * 0.12, kz - tr * 0.1), V(s * (lx + 0.014), y - tr * 1.15, kz + tr * 0.32), V(ax, 0.24, az - 0.01), V(ax, 0.095, az)], [tr, tr * 1.02, tr * 0.98, tr * 0.88, tr * 0.8, tr * 0.86], { ...o, n: low ? 9 : 12, up: (t) => (t < 0.5 ? V(0, 1, 0.3) : V(0, 0.2, 1)), grad: 0.25, shade: (t, a) => 1 - 0.12 * Math.max(0, Math.sin(t * 70)) * (t > 0.42 && t < 0.62 ? 1 : t > 0.88 ? 0.9 : 0) });
    // the shoe: a sole, an upper that rises to the ankle, a toe cap; the lace
    const sc = new THREE.Color(L.shoes), dark = sc.clone().multiplyScalar(0.5), z0 = az + 0.07;
    m.ball(V(ax, 0.03, z0), [0.055, 0.052, 0.128], { bone: 0, code: 6, color: sc, ws: 9, hs: 6, grad: 0.3 }); m.ball(V(ax, 0.062, az + 0.01), [0.046, 0.058, 0.066], { bone: 0, code: 6, color: sc, ws: 7, hs: 5 });
    m.ball(V(ax, 0.012, z0), [0.057, 0.012, 0.131], { bone: 0, code: 8, color: L.shoes > 0xc00000 ? 0xd8d4c8 : dark, ws: 9, hs: 4 });
    for (let k = 0; k < 2; k++) m.lock([V(ax - 0.026, 0.086 - k * 0.011, z0 - 0.028 + k * 0.028), V(ax, 0.096 - k * 0.011, z0 - 0.022 + k * 0.028), V(ax + 0.026, 0.086 - k * 0.011, z0 - 0.028 + k * 0.028)], [0.0035, 0.0035], { bone: 0, code: 1, color: L.shoes > 0xc00000 ? 0x5a5a62 : 0xb8b0a0, seg: 4, n: 3 });
    feet.push([ax, z0]);
  }
  // the seat of the trousers, the belt
  if (B.id !== 'bata') m.ball(V(0, SEAT_Y + 0.08, -0.06), [Math.max(B.bellyR.x * 0.9, lx + tr * 0.9, B.hipR * 0.96), 0.085, 0.15], { bone: 1, code: FP, color: pc, ws: 12, hs: 6 });
}

// ------------------------------------------------------------------------------------------------ what is painted on the cloth
function paintTorso(x, X) {
  const id = shapeIdOf(X.id), { B, L, spec, at, cj, hip, nb, l2, shY, sr } = X, b = brush(x, at), y0 = TEX.HEAD, W = TEX.W, H = TEX.H, sh = new THREE.Color(spec.shirt), dk = (k) => css(col(sh, k));
  const base = L.collar === 'vest' ? new THREE.Color(0x8c929c) : sh;
  x.fillStyle = css(base); x.fillRect(0, y0, W, H - y0);
  if (X.cloth) { // skin everywhere, then the undershirt read off its cut: worked out on a coarse grid, drawn sharp at every pixel
    const n = X.rows.length, GX = 128, GY = 64, G = new Float32Array((GX + 1) * (GY + 1)), P = V(0, 0, 0), sk = new THREE.Color(spec.skin), top = H * 0.502, tall = H * 0.452, f = X.f;
    for (let j = 0; j <= GY; j++) { const t = (1 - j / GY) * (n - 1), k = Math.min(n - 2, t | 0), q = t - k, A = X.rows[k], Z = X.rows[k + 1], y = mix(A.y, Z.y, q), z = mix(A.z, Z.z, q), el = mix(A.el, Z.el, q), ce = Math.cos(el); for (let i = 0; i <= GX; i++) { const th = (i / GX - 0.5) * TAU, dx = Math.sin(th) * ce, dy = Math.sin(el), dz = Math.cos(th) * ce, d = shoot(f, 0, y, z, dx, dy, dz, X.far); P.set(dx * d, y + dy * d, z + dz * d); G[j * (GX + 1) + i] = X.cloth(P.x, P.y, P.z); } }
    x.fillStyle = css(sk); x.fillRect(0, y0, W, H - y0); const wm = sk.clone().multiply(new THREE.Color(0xc07058)), hc = css(0x2a1c14, 0.75); let sd = 7; const rn = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    b.line([[0, cj + l2 * 0.95], [0, cj + l2 * 0.3]], 9, css(wm, 0.5), 4); for (const s of [-1, 1]) { b.glow(s * B.shW * 0.45, cj + l2 * 0.92, 90, 34, wm, 0.3); b.line([[s * 0.02, nb.y - 0.03], [s * B.shW * 0.4, nb.y - 0.012], [s * B.shW * 0.72, nb.y + 0.0]], 5, css(wm, 0.5), 2.4); }
    for (let k = 0; k < 24; k++) { const px = (rn() * 2 - 1) * 0.06, py = cj + l2 * (0.42 + 0.42 * rn()); b.line([[px, py], [px + 0.007 * (rn() - 0.5), py - 0.006], [px + 0.014 * (rn() - 0.5), py - 0.013]], 1.7, hc); }   // his chest wants out
    const sx = x.canvas.width / W, w = x.canvas.width, h = Math.round(tall * sx), Y = Math.round(top * sx), I = x.getImageData(0, Y, w, h), D = I.data, R8 = (c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255], c0 = R8(sh.getHex());
    for (let j = 0; j < h; j++) { const v = j / (h - 1) * GY, jj = Math.min(GY - 1, v | 0), fv = v - jj; for (let i = 0; i < w; i++) { const u = i / (w - 1) * GX, ii = Math.min(GX - 1, u | 0), fu = u - ii, a = jj * (GX + 1) + ii, d = (G[a] * (1 - fu) + G[a + 1] * fu) * (1 - fv) + (G[a + GX + 1] * (1 - fu) + G[a + GX + 2] * fu) * fv; if (d < -0.012) continue; const o = (j * w + i) * 4; if (d < 0) { const q = 1 - 0.3 * (1 + d / 0.012); D[o] *= q; D[o + 1] *= q; D[o + 2] *= q; continue; } const e = d < 0.011 ? (d > 0.0085 ? 0.8 : 0.93) : 0.97 + 0.03 * Math.sin(i / sx * 1.15); D[o] = c0[0] * e; D[o + 1] = c0[1] * e; D[o + 2] = c0[2] * e; } }
    x.putImageData(I, 0, Y); { const q = at(0.05, cj - 0.03); x.fillStyle = css(0xb87838, 0.3); x.beginPath(); x.ellipse(q[0], q[1], 17, 12, 0.4, 0, TAU); x.fill(); } return;   // (somebody ate a burek)
  }
  const poly = (pts, c, blur) => b.shape(pts, c, blur), mir = (pts) => [...pts, ...pts.slice().reverse().map(([a, y]) => [-a, y])];
  const vee = (w0, yv, c, w1 = 0.5) => poly(mir([[w0, nb.y + 0.03], [w0, nb.y - 0.01], [w0 * (0.4 + w1), mix(nb.y, yv, 0.5)], [0.002, yv]]), c);
  const stitch = (pts, c) => { x.save(); x.setLineDash([7, 5]); b.line(pts, 2.2, c); x.restore(); };
  // the seams every garment has: down the sides, round the armholes, over the shoulders
  for (const s of [-1, 1]) { x.strokeStyle = css(0x000000, 0.22); x.lineWidth = 3; x.beginPath(); x.moveTo(W * (0.5 + s * 0.255), y0 + 170); x.lineTo(W * (0.5 + s * 0.26), H); x.stroke(); b.line([[s * B.shW * 0.8, shY - sr * 0.9], [s * B.shW * 0.7, shY - sr * 0.1], [s * B.shW * 0.72, shY + sr * 0.6]], 3, css(0x000000, 0.28), 0.6); }
  const text = (t, px, py, size, c, o = {}) => { const q = at(px, py); x.save(); x.translate(q[0], q[1]); x.rotate(o.rot || 0); x.scale(o.sx || 1, 1); x.font = `900 ${size}px "Arial Black", Impact, system-ui, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; if (o.line) { x.lineJoin = 'round'; x.lineWidth = o.lw || 8; x.strokeStyle = o.line; x.strokeText(t, 0, 0); } x.fillStyle = c; x.fillText(t, 0, 0); x.restore(); };
  if (CUT[L.collar] || L.print || L.hem) { const q = { x, b, at, cj, hip, nb, l2, shY, sr, B, L, spec, text, vee, css, W, H, y0, dk, S: X.S }; if (L.print) PRINT[L.print](q); if (CUT[L.collar]) CUT[L.collar](q); if (L.hem) HEM(q); }   // (more-bodies.js)
  switch (L.collar) {
    case 'polo': { // a stripe across the chest, a spade where other shirts have an animal
      const y = cj + l2 * 0.24; b.line([[-B.shW, y], [-B.shW * 0.5, y], [0, y], [B.shW * 0.5, y], [B.shW, y]], 34, css(L.collarCol)); b.line([[-B.shW, y - 0.026], [0, y - 0.026], [B.shW, y - 0.026]], 8, css(0xf2efe4));
      const q = at(B.shW * 0.5, cj + l2 * 0.52); x.fillStyle = '#ffd23a'; x.beginPath(); x.moveTo(q[0], q[1] - 13); x.bezierCurveTo(q[0] + 4, q[1] - 4, q[0] + 14, q[1], q[0] + 10, q[1] + 8); x.quadraticCurveTo(q[0] + 4, q[1] + 11, q[0], q[1] + 4); x.quadraticCurveTo(q[0] - 4, q[1] + 11, q[0] - 10, q[1] + 8); x.bezierCurveTo(q[0] - 14, q[1], q[0] - 4, q[1] - 4, q[0], q[1] - 13); x.fill(); x.fillRect(q[0] - 2, q[1] + 3, 4, 12);
      break;
    }
    case 'blouse': {
      poly(mir([[0.05, nb.y + 0.03], [0.045, nb.y - 0.015], [0.066, cj + l2 * 0.55], [0.048, cj + l2 * 0.2], [0.04, cj - 0.05], [0.044, hip - 0.04]]), css(0xfdf9f4));
      for (let k = 0; k < 7; k++) b.line([[0, nb.y - 0.03 - k * 0.028], [0.012, nb.y - 0.034 - k * 0.028]], 3, css(0xe0c8d4)); for (const s of [-1, 1]) for (let k = 0; k < 9; k++) b.dot(s * 0.02, nb.y - 0.03 - k * 0.022, 6, 5, css(0xf2dce6));
      for (const [fx, fy, r, c] of [[0.6, 0.46, 17, 0xfff2f8], [0.78, 0.2, 12, 0xffe27a], [0.52, 0.12, 12, 0xc05ad0], [0.7, -0.24, 15, 0xfff2f8], [0.5, -0.42, 11, 0xffe27a]]) for (const s of [-1, 1]) { const q = at(s * B.shW * fx, cj + l2 * fy); x.strokeStyle = '#4a9a56'; x.lineWidth = 4; x.beginPath(); x.moveTo(q[0], q[1]); x.quadraticCurveTo(q[0] + s * 14, q[1] + 16, q[0] + s * 4, q[1] + 34); x.stroke(); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; x.fillStyle = css(c); x.beginPath(); x.ellipse(q[0] + Math.cos(a) * r * 0.62, q[1] + Math.sin(a) * r * 0.62, r * 0.46, r * 0.46, 0, 0, TAU); x.fill(); } x.fillStyle = '#f0a020'; x.beginPath(); x.ellipse(q[0], q[1], r * 0.36, r * 0.36, 0, 0, TAU); x.fill(); }
      break;
    }
    case 'zip': {
      vee(0.05, cj + l2 * 0.36, css(0xf6f2ea), 0.2);
      for (const s of [-1, 1]) { b.line([[s * B.shW * 0.98, shY + sr * 0.2], [s * B.shW * 0.72, cj + l2 * 0.5], [s * B.shW * 0.66, cj], [s * B.shW * 0.64, hip]], 11, '#f8f6f0'); b.line([[s * B.shW * 0.86, shY + sr * 0.4], [s * B.shW * 0.58, cj + l2 * 0.5], [s * B.shW * 0.53, cj], [s * B.shW * 0.51, hip]], 11, '#f8f6f0'); }
      if (!L.plain) text('ŠAMPION', -B.shW * 0.33, cj + l2 * 0.4, 17, '#ffd23a');   // (he printed it himself)
      break;
    }
    case 'crew': text('MALI', 0, cj + l2 * 0.34, 96, '#fff3c0', { line: '#134a16', lw: 16, sx: 0.94 }); b.line([[-0.09, cj + l2 * 0.02], [0, cj + l2 * 0.0], [0.09, cj + l2 * 0.02]], 7, '#fff3c0'); b.glow(0.0, hip + B.bellyC.y - 0.01, 15, 12, 0x0c3a10, 0.75); b.dot(0.07, cj - 0.07, 13, 9, css(0x7a4a14, 0.45)); b.dot(0.085, cj - 0.082, 6, 5, css(0x7a4a14, 0.45)); break;   // MALI: "Tiny" in Serbian; a spot of what he ate
    case 'blazer': vee(0.055, cj - 0.045, css(0x2a2430), 0.35); for (const s of [-1, 1]) { b.line([[s * B.shW * 0.66, cj + l2 * 0.5], [s * B.shW * 0.56, cj], [s * B.shW * 0.5, hip]], 3, css(0x000000, 0.25), 0.6); b.line([[s * B.shW * 0.36, cj - 0.1], [s * B.shW * 0.95, cj - 0.092]], 14, dk(0.86)); b.line([[s * B.shW * 0.36, cj - 0.108], [s * B.shW * 0.95, cj - 0.1]], 3, css(0x000000, 0.35)); } break;
    case 'suit': vee(0.06, cj - 0.035, css(0xfbf4e6), 0.4); for (let k = 0; k < 40; k++) { x.fillStyle = css(0xd8a8f0, 0.16); x.fillRect(k * 25.6 + 6, y0, 2.4, H - y0); } // chalk stripes
      for (let k = 0; k < 10; k++) { const a = k / 10 * TAU, q = at(0, cj - 0.06); x.strokeStyle = css(k % 2 ? 0x000000 : 0xe0b0f0, k % 2 ? 0.3 : 0.14); x.lineWidth = 6; x.beginPath(); x.moveTo(q[0] + Math.cos(a) * 16, q[1] + Math.sin(a) * 12); x.lineTo(q[0] + Math.cos(a) * 92, q[1] + Math.sin(a) * 30); x.stroke(); } // the button that holds it all
      break;
    case 'hood': b.line([[-B.shW * 0.9, hip + 0.02], [0, hip + 0.012], [B.shW * 0.9, hip + 0.02]], 26, dk(0.82)); if (L.plain) break; { const q = at(-0.05, cj + l2 * 0.36); x.fillStyle = css(0xb8241c, 0.9); x.beginPath(); x.ellipse(q[0], q[1], 14, 11, 0.3, 0, TAU); x.fill(); x.beginPath(); x.ellipse(q[0] + 5, q[1] + 18, 4, 12, 0, 0, TAU); x.fill(); x.beginPath(); x.ellipse(q[0] - 20, q[1] + 6, 4, 4, 0, 0, TAU); x.fill(); } // ketchup
      text('98', B.shW * 0.42, cj + l2 * 0.36, 52, '#ffffff', { line: '#1c5a9a', lw: 9 }); break;
    case 'vest': {
      vee(0.07, cj + l2 * 0.08, css(0xfbf9f2), 0.32);
      const D = (cx, cy, c) => { const q = at(cx, cy), w = 30, h = 44; x.fillStyle = c; x.beginPath(); x.moveTo(q[0], q[1] - h); x.lineTo(q[0] + w, q[1]); x.lineTo(q[0], q[1] + h); x.lineTo(q[0] - w, q[1]); x.fill(); };
      const ys = [cj + l2 * 0.42, cj + l2 * 0.02, cj - 0.1]; ys.forEach((y, j) => { for (let k = -3; k <= 3; k++) { const px = k * 0.052; if (j === 0 && Math.abs(k) < 2) continue; if (Math.abs(px) < B.shW * 0.98) D(px, y, (k + j) % 2 ? css(0x6a5a86) : css(0xb4525a)); } }); // argyle, as his mother knitted it
      for (let k = -3; k <= 3; k++) for (const s of [-1, 1]) stitch([[k * 0.052 - s * 0.06, cj - 0.17], [k * 0.052 + s * 0.02, cj], [k * 0.052 + s * 0.1, cj + l2 * 0.5]], css(0xf0ecd8, 0.75));
      // the armholes: past them it is his shirt, so the sleeve comes out of a knitted edge (white came through the grey in torn patches)
      for (const s of [-1, 1]) { const fr = [[0.9, shY - sr * 1.25], [0.8, shY - sr * 0.8], [0.72, shY - sr * 0.1], [0.7, shY + sr * 0.5], [0.7, shY + sr * 0.95]].map(([q, y]) => at(s * B.shW * q, y)), mid = W * (0.5 + s * 0.25), all = [...fr, ...fr.slice().reverse().map(([px, py]) => [2 * mid - px, py])];
        x.beginPath(); all.forEach(([px, py], i) => (i ? x.lineTo(px, py) : x.moveTo(px, py))); x.closePath(); x.lineJoin = 'round'; x.strokeStyle = css(0x5e6672); x.lineWidth = 20; x.stroke(); x.fillStyle = css(L.sleeveCol); x.fill(); }
      vee(0.05, cj + l2 * 0.1, css(0xfbf9f2), 0.3); b.dot(-B.shW * 0.44, cj + l2 * 0.05, 8, 11, css(0x1c3a9a, 0.8));
      break;
    }
    case 'denim': {
      x.fillStyle = css(0xffffff, 0.05); for (let i = 0; i < 300; i++) x.fillRect((i * 97) % W, y0 + (i * 61) % (H - y0), 26, 5);
      const o = css(0xe8a24a, 0.95); b.line([[-B.shW, cj + l2 * 0.5], [0, cj + l2 * 0.48], [B.shW, cj + l2 * 0.5]], 4, dk(0.62)); stitch([[-B.shW, cj + l2 * 0.5 - 0.006], [0, cj + l2 * 0.48 - 0.006], [B.shW, cj + l2 * 0.5 - 0.006]], o);
      for (const s of [-1, 1]) { for (const d of [0.26, 0.66]) { b.line([[s * B.shW * d, cj + l2 * 0.1], [s * B.shW * (d * 0.8), hip]], 4, dk(0.62)); stitch([[s * B.shW * d + 0.006, cj + l2 * 0.1], [s * B.shW * (d * 0.8) + 0.006, hip]], o); } b.glow(s * B.shW * 0.45, cj - 0.02, 60, 40, 0xc8dcf4, 0.4); }
      b.line([[-B.shW, hip + 0.015], [0, hip + 0.01], [B.shW, hip + 0.015]], 30, dk(0.8)); vee(0.05, cj + l2 * 0.62, css(0xf6f2ea), 0.2);
      break;
    }
    case 'cardigan': {
      vee(0.062, cj + l2 * 0.02, css(0xf0ead8), 0.4); const y1 = cj + l2 * 0.02; x.save(); x.beginPath(); mir([[0.062, nb.y + 0.03], [0.062, nb.y - 0.01], [0.056, mix(nb.y, y1, 0.5)], [0.002, y1]]).forEach((p, i) => { const q = at(p[0], p[1]); if (i) x.lineTo(q[0], q[1]); else x.moveTo(q[0], q[1]); }); x.clip();
      const q = at(0, nb.y); for (let k = -9; k <= 9; k++) { x.fillStyle = css(k % 2 ? 0x6a8aa8 : 0xb05a4a, 0.6); x.fillRect(q[0] + k * 13 - 1.5, y0, 3, 512); x.fillRect(q[0] - 140, q[1] + (k + 9) * 15 - 20, 280, 3); } x.restore();
      for (let j = 0; j < 2; j++) for (const s of [-1, 1]) { const px = s * B.shW * (0.62 + 0.22 * j); for (let k = 0; k < 22; k++) { const yy = cj + l2 * 0.62 - k * 0.016, w = 0.007 * Math.sin(k * 1.1); b.line([[px + w, yy], [px + 0.007 * Math.sin(k * 1.1 + 1.1), yy - 0.017]], 8, dk(0.78)); b.line([[px - w, yy], [px - 0.007 * Math.sin(k * 1.1 + 1.1), yy - 0.017]], 8, dk(1.22)); } } // cables
      break;
    }
    case 'band': bandShirt(x, at, cj, l2, B, text); break;
    case 'chef': {
      const ya = cj - 0.06; for (let k = -9; k <= 9; k++) { const px = k * 0.026; if (Math.abs(px) > B.bellyR.x * 0.95) continue; b.line([[px, ya], [px * 1.03, mix(ya, hip, 0.5)], [px, hip - 0.04]], 9, css(k % 2 ? 0x2c4f96 : 0xf6f4ee)); } b.line([[-B.shW, ya + 0.012], [0, ya + 0.016], [B.shW, ya + 0.012]], 8, css(0x000000, 0.18), 3);
      for (const [px, py, r] of [[0.06, -0.09, 13], [0.082, -0.1, 6], [0.05, -0.115, 5], [-0.02, -0.13, 9]]) b.dot(px, cj + py, r, r * 0.85, css(0xd8341e, 0.9)); b.dot(0.105, cj + l2 * 0.05, 8, 7, css(0xd8341e, 0.75));
      break;
    }
  }
  if (L.collar === 'puffer') return;
  // the light and the shade of the folds, soft
  const cy = cj - 0.055 + (B.bellyC.y - 0.12) * 0.2, wob = id.charCodeAt(1), fl = (d) => Array.from({ length: 9 }, (_, i) => { const px = (i / 8 * 2 - 1) * B.shW * 0.9, a = Math.abs(px) / B.shW; return [px, cy + d + 0.012 * Math.sin(px * 26 + wob) + 0.05 * a * a]; });
  b.line(fl(0), 7, css(0x000000, 0.24), 3); b.line(fl(0.014), 7, css(0xffffff, 0.1), 3); b.line(fl(-0.05), 6, css(0x000000, 0.15), 3);
  { const g = x.createLinearGradient(0, H - 110, 0, H); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.35)'); x.fillStyle = g; x.fillRect(0, H - 110, W, 110); }
}
// PAKAO ("hell"), a band nobody has heard twice: the name in thorns, a skull with a card between its teeth
function bandShirt(x, at, cj, l2, B, text) {
  const q = at(0, cj + l2 * 0.1), k = 1.0; x.save(); x.translate(q[0], q[1]); x.scale(k, k);
  x.fillStyle = '#d8241e'; for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; x.beginPath(); x.moveTo(Math.cos(a - 0.12) * 52, Math.sin(a - 0.12) * 52); x.lineTo(Math.cos(a) * (i % 2 ? 92 : 76), Math.sin(a) * (i % 2 ? 92 : 76)); x.lineTo(Math.cos(a + 0.12) * 52, Math.sin(a + 0.12) * 52); x.fill(); }
  x.fillStyle = '#f2eee2'; x.beginPath(); x.ellipse(0, -8, 47, 44, 0, 0, TAU); x.fill(); x.fillRect(-27, 22, 54, 30); x.fillStyle = '#15151c'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(s * 19, -4, 13, 15, s * 0.2, 0, TAU); x.fill(); } x.beginPath(); x.moveTo(0, 8); x.lineTo(7, 21); x.lineTo(-7, 21); x.fill(); for (let i = -2; i <= 2; i++) x.fillRect(i * 10 - 1.5, 32, 3, 20);
  x.fillStyle = '#ff5a30'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(s * 19, -2, 4, 4, 0, 0, TAU); x.fill(); }
  x.save(); x.rotate(-0.3); x.fillStyle = '#ffffff'; x.fillRect(6, 36, 40, 28); x.strokeStyle = '#15151c'; x.lineWidth = 3; x.strokeRect(6, 36, 40, 28); x.fillStyle = '#d8241e'; x.font = '900 22px Arial Black, sans-serif'; x.fillText('7', 18, 58); x.restore(); x.restore();
  const t = at(0, cj + l2 * 0.52); x.save(); x.translate(t[0], t[1]); x.strokeStyle = '#f2eee2'; x.fillStyle = '#f2eee2'; x.lineWidth = 7; x.lineCap = 'butt'; x.lineJoin = 'miter';
  const G = { P: [[0, 26, 0, -22], [0, -20, 20, -14], [20, -14, 0, 2]], A: [[-2, 26, 12, -24], [12, -24, 26, 26], [4, 8, 21, 8]], K: [[0, 26, 0, -22], [22, -24, 2, 2], [2, 0, 24, 28]], O: [[12, -22, 0, 2], [0, 2, 12, 26], [12, 26, 24, 2], [24, 2, 12, -22]] };
  [...'PAKAO'].forEach((c, i) => { const ox = -86 + i * 36; for (const [a, b, d, e] of G[c]) { x.beginPath(); x.moveTo(ox + a, b); x.lineTo(ox + d, e); x.stroke(); } });
  for (const s of [-1, 1]) { x.beginPath(); x.moveTo(s * 86, -10); x.lineTo(s * 128, -34); x.lineTo(s * 98, 0); x.lineTo(s * 120, 26); x.lineTo(s * 84, 12); x.fill(); } x.restore();
}
