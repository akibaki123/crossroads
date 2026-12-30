// What a made person has on his head that none of the twelve has: more hair, hair that shows from under a hat, beards that grow on any chin, a fisherman's hat, dark
// glasses, an earring; and what is painted on his skin. heads.js calls wear(X) with its own tools (X: lock, on, P, shell, face ...), skins.js calls marks(X).
import * as THREE from 'three';
import { columns, clamp, mix, sm, V } from '../../../mau-mau/src/view/sculpt.js';
import { JAW, lensSpots, rimPt } from '../../../mau-mau/src/view/heads.js';

const PI = Math.PI, TAU = PI * 2;

export function wearOf(rec, Q) {
  return (X) => {
    const { m, on, P, lock, shell, tone, hair, r, R, c, c0, f, H, my, low, id, B, L, W, lk } = X, tn = (k) => tone(0.88 + 0.36 * ((k * 0.618) % 1));
    // hair below the jaw goes partly with the chest, so a turned head doesn't drag it through a shoulder
    const hang = (y0, y1) => (x, y, z) => { const t = 0.75 * (1 - sm(c0.y + y1 * r.y, c0.y + y0 * r.y, y)); return [4, 1 - t, 2, t]; };
    // ---- what a hat leaves out
    const hy = (L.hair === 'toque' ? 0.36 : 0.5) + 1.15 * L.hatUp, lo = (x, y, z) => P(x, y - L.hatUp, z);   // (it comes out from under the hat, however high that sits)
    if (L.under === 'short' || L.under === 'back') for (const sx of [-1, 1]) for (let k = 0; k < 5; k++) lock([on(sx, hy, 0.12 - k * 0.24, 0), on(sx, 0.16, 0.08 - k * 0.24, 0.04), on(sx, -0.1, 0.06 - k * 0.26, 0.04), on(sx, -0.26 - 0.04 * (k % 2), 0.02 - k * 0.28, 0.02)], [0.12, 0.13, 0.11, 0.012], { flat: 0.4, up: V(sx, 0, 0), n: 6, color: tn(k) });
    if (L.under === 'back') { for (let k = 0; k < 9; k++) { const a = PI + (k / 8 * 2 - 1) * 1.2, sx = Math.sin(a), cz = Math.cos(a), l = 1.25 + 0.1 * ((k * 7) % 3); lock([on(sx, hy, cz, 0), on(sx, 0.05, cz, 0.05), lo(sx * 1.0, -0.45, cz * 0.95 - 0.03), lo(sx * 0.95, -0.95, cz * 0.95 - 0.06), lo(sx * 1.14, -l, cz * 1.16 - 0.08)], [0.14, 0.17, 0.18, 0.15, 0.01], { n: 10, up: V(sx, 0, cz), flat: 0.5, color: tn(k), w: hang(-0.95, -0.3) }); } }
    if (L.under === 'long') for (const sx of [-1, 1]) for (let k = 0; k < 9; k++) { const a = 1.22 + k * 0.235, s = Math.sin(a), z = Math.cos(a), l = 1.38 + 0.09 * ((k * 5) % 3); lock([on(sx * s, hy, z, 0.0), on(sx * s, 0.1, z, 0.06), lo(sx * s * 1.05, -0.4, z * 1.0), lo(sx * s * 1.03, -0.9, z * 0.96 + 0.02), lo(sx * s * 0.99, -l, z * 0.92 + 0.05)], [0.12, 0.155, 0.17, 0.16, 0.012], { n: 10, seg: 6, up: V(sx * s, 0, z), flat: 0.42, color: tn(k), w: hang(-0.9, -0.3) }); }
    if (L.under === 'bush') shell((G) => { G.ell(0, -0.1, -0.5, 0.98, 0.42, 0.62, 0.1); for (let k = 0; k < 40; k++) { const u = (k * 0.618) % 1, a = 1.2 + (k % 20) / 19 * (TAU - 2.4), y = 0.24 - 0.72 * u; G.ell(Math.sin(a) * 1.02, y, Math.cos(a) * 0.98 - 0.05, 0.21, 0.2, 0.21, 0.03); } G.ell(0, 1.0, 0, 2, 0.62, 2, 0.03, { cut: 1 }); G.ell(0, 0, 1.1, 0.7, 1.2, 0.62, 0.04, { cut: 1 }); }, { rows: 20, cols: 54, from: -0.85, reach: 0.2, warp: (x, y, z) => 0.02 * Math.sin(x * 21 + y * 5) * Math.sin(y * 19 + z * 6) * Math.sin(z * 20) });
    // ---- whole heads of hair
    switch (L.under ? null : L.own) {
      case 'buzz': { // three millimetres all over: his own skull again, a little further out
        const line = Math.max(0.5, Q.brow + 0.07), g = (x, y, z) => { const nx = (x - c0.x) / r.x, ny = (y - c0.y) / r.y, nz = (z - c0.z) / r.z, a = Math.atan2(Math.abs(nx), nz), h = a < 1.3 ? mix(line, 0.18, sm(0.6, 1.3, a)) : a < 1.75 ? mix(0.18, 0.26, sm(1.3, 1.7, a)) : mix(0.26, -0.5, sm(1.75, 2.5, a)); return f(x, y, z) - (0.056 * sm(h - 0.09, h + 0.13, ny) - 0.02) * R; };
        const n = lk(30), rs = []; for (let i = 0; i <= n; i++) rs.push({ y: c0.y, z: c0.z, el: mix(-0.55, PI / 2 - 0.004, i / n) });
        m.field(g, rs, columns(lk(44), 1.3), { far: Math.max(r.x, r.y, r.z) * 2.1, code: 5, bone: 4, color: hair, reach: R * 0.1, shade: (p) => 0.9 + 0.12 * Math.sin(p.x / R * 60) * Math.sin(p.y / R * 53 + p.z / R * 47), keep: (p) => f(p.x, p.y, p.z) > 0.0004 }); break; }
      case 'bob': { // to the jaw, a straight fringe
        shell((G) => { G.ell(0, 0.27, -0.12, 1.02, 0.87, 1.0, 0.1); G.ell(0, -0.22, -0.3, 1.12, 0.66, 0.84, 0.16); G.ell(0, -0.2, 1.12, 0.74, 0.66, 0.72, 0.03, { cut: 1 }); G.ell(0, -1.3, -0.1, 2, 0.6, 2, 0.05, { cut: 1 }); }, { rows: 26, cols: 54, front: 1.3, from: -0.72, warp: (x, y, z) => 0.014 * Math.sin(Math.atan2(x, z + 0.1) * 26 + y * 2), shade: (p) => 0.86 + 0.24 * sm(-0.7, 0.8, (p.y - c.y) / r.y) });
        break; }
      case 'pony': { // pulled back tight, and a tail that swings out
        shell((G) => { G.ell(0, 0.22, -0.12, 0.94, 0.86, 0.95, 0.1); G.ell(0, 0.0, 1.12, 0.68, 0.56, 0.55, 0.05, { cut: 1 }); G.ell(1.05, -0.5, 0.2, 0.36, 0.5, 0.6, 0.05, { m: 1, cut: 1 }); }, { rows: 21, cols: 50, front: 1.5, warp: (x, y, z) => 0.011 * Math.sin(Math.atan2(x, (y - 0.6) * -0.9 + (z + 0.9) * 0.4) * 24) });
        const q = P(0, 0.66, -1.0); m.ball(q, [R * 0.17, R * 0.17, R * 0.12], { bone: 4, code: 1, color: 0xd8304a });
        for (let k = 0; k < 6; k++) { const a = k / 6 * TAU, dx = Math.cos(a) * 0.13, dy = Math.sin(a) * 0.1; lock([q.clone(), P(dx * 1.4, 0.74 + dy, -1.36), P(dx * 2.2, 0.2 + dy, -1.62), P(dx * 2.0, -0.55 + dy, -1.5 + 0.05 * (k % 2)), P(dx * 0.8, -1.05 - 0.1 * (k % 3), -1.3)], [0.08, 0.17, 0.2, 0.15, 0.008], { n: 11, up: V(Math.cos(a), Math.sin(a), 0.2), flat: 0.75, color: tn(k), w: hang(-1.3, -0.5) }); }
        break; }
      case 'curls': { // a ball of it
        let sd = 9; const rn = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
        shell((G) => { G.ell(0, 0.36, -0.18, 1.06, 0.9, 0.98, 0.1); for (let k = 0; k < 44; k++) { const u = (k + 0.5) / 44, y = 1 - 1.42 * u, a = k * 2.39996, s = Math.sqrt(Math.max(0, 1 - y * y)), x = Math.sin(a) * s, z = Math.cos(a) * s; if (z > 0.35 && y < 0.55) continue; const b = 0.25 + 0.06 * rn(); G.ell(x * 1.12, 0.32 + y * 0.98, -0.16 + z * 0.98, b, b, b, 0.04); } G.ell(0, 0.0, 1.12, 0.68, 0.56, 0.5, 0.05, { cut: 1 }); }, { rows: 26, cols: 50, front: 1.2, from: -0.6, far: 2.4, reach: 0.22, warp: (x, y, z) => 0.022 * Math.sin(x * 21 + y * 5) * Math.sin(y * 19 + z * 6) * Math.sin(z * 20), shade: (p) => 0.8 + 0.3 * sm(0, 1.2, (p.y - c.y) / r.y) });
        break; }
      case 'mohawk': // a comb of it from the forehead to the nape
        for (let k = 0; k < 13; k++) { const a = 0.62 + k / 12 * 2.5, y = Math.sin(a), z = Math.cos(a), h = 0.5 * Math.sin(clamp((k + 1.5) / 13, 0, 1) * PI) + 0.1; lock([on(0, y, z, -0.03), on(0.05 * (k % 2 ? 1 : -1), y, z, h * 0.6), on(0.02, y, z - 0.12, h)], [0.15, 0.13, 0.008], { n: 6, seg: 6, flat: 0.62, up: V(1, 0, 0.001), color: tn(k) }); }
        break;
    }
    // ---- the fisherman's hat: a pot and a brim that hangs
    if (L.hair === 'bucket') {
      const cc = new THREE.Color(0x7d8a4e), dk = cc.clone().multiplyScalar(0.72);
      shell((G) => { G.ell(0, 0.5, -0.1, 1.04, 0.72, 1.04, 0.1); G.ell(0, 0.86, -0.1, 0.92, 0.36, 0.92, 0.16); G.ell(0, -0.32, 0, 1.7, 0.74, 1.7, 0.03, { cut: 1 }); }, { rows: 15, cols: 44, y: 0.45, from: -0.1, code: 4, color: cc, min: -0.01 });
      m.sheet(low ? 24 : 40, 5, (u, v, p) => { const a = -u * TAU - PI / 2, k = 1.0 + 0.42 * v, sag = 0.02 * Math.sin(a * 5) * v; p.set(c.x + Math.cos(a) * r.x * k, c.y + r.y * (0.46 - 0.2 * v * v - 0.06 * v + sag), c.z + Math.sin(a) * r.z * k - 0.1 * r.z); }, { bone: 4, code: 4, color: cc, both: true, thick: 0.004, shade: (u, v) => 0.86 + 0.14 * v - 0.12 * (Math.abs((v * 4) % 1 - 0.5) < 0.12 ? 1 : 0) });
      m.sheet(low ? 24 : 40, 3, (u, v, p) => { const a = -u * TAU - PI / 2, k = 1.03 + 0.02 * Math.sin(v * PI); p.set(c.x + Math.cos(a) * r.x * k, c.y + r.y * (0.45 + 0.17 * v), c.z + Math.sin(a) * r.z * k - 0.1 * r.z); }, { bone: 4, code: 1, color: dk });
    }
    // ---- a beard: his own skin again, a finger further out where hair grows. It follows any chin, and it moves with the jaw because the skin does
    if (['goatee', 'full', 'long'].includes(rec.beard)) {
      const F = Q.face, full = rec.beard !== 'goatee', T = full ? 0.105 : 0.085, lw = Math.max(0.2, 0.37 * F.mW / Q.W) + 0.03, col = hair, mxs = F.mx;
      const foot = H.chin[0] - H.chin[2] * (full ? 1 : 0.8), mask = (nx, ny, nz) => { // 1 where it grows
        const x = nx - mxs, th = Math.atan2(Math.abs(x), Math.max(nz, 0.001)), hole = Math.hypot(x / lw, (ny - my + 0.015 - F.mTilt * x) / (0.05 + 0.7 * (F.lu + F.ll))), y = ny - my; if (nz < -0.05) return 0;
        const top = full ? mix(0.0, -my + 0.06, sm(0.5, 1.42, th)) : 0.0;
        let a = sm(top + 0.07, top - 0.06, y) * sm(0.86, 1.3, hole); a *= full ? sm(1.78, 1.5, th) : sm(0.56, 0.36, th); return a * sm(foot - 0.32, foot - 0.08, ny); };
      const long = rec.beard === 'long' ? { y: c0.y + (H.chin[0] - 0.46) * r.y, z: c0.z + (H.chin[1] + 0.06) * r.z, a: 0.4 * r.x, b: 0.62 * r.y, d: 0.27 * r.z } : null;
      const g = (x, y, z) => { const nx = (x - c0.x) / r.x, ny = (y - c0.y) / r.y, nz = (z - c0.z) / r.z; let d = f(x, y, z, 'nose'); if (d > 0.09) d -= T * R; else { const a = mask(nx, ny, nz), th = Math.atan2(nx, nz); d -= (T * a + 0.016 * a * Math.sin(th * 34 + ny * 5) + 0.01 * a * Math.sin(ny * 26 + th * 9) - 0.035 * (1 - a)) * R; }
        if (long) { const px = (x - mxs * r.x) / long.a, py = (y - long.y) / long.b, pz = (z - long.z) / long.d, k = Math.hypot(px, py, pz), e = (k - 1) * long.d * 0.9 + 0.012 * R * Math.sin(px * 13 + py * 2), h = clamp(0.5 + 0.5 * (d - e) / (0.12 * R), 0, 1); d = d + (e - d) * h - 0.12 * R * h * (1 - h); } return d; };
      const n = low ? 15 : 44, rs = []; for (let i = 0; i <= n; i++) rs.push({ y: c0.y - 0.12 * r.y, z: c0.z, el: mix(long ? -1.4 : -1.25, 0.16, i / n) });
      const jw = long ? (x, y, z) => { const t = sm(c0.y + (H.chin[0] - 0.1) * r.y, c0.y + (H.chin[0] - 0.3) * r.y, y), w = W(x, y, z); return t > 0.5 ? [4, 0.15, JAW, 0.85] : w; } : W;
      m.field(g, rs, columns(low ? 34 : 90, 1.9), { far: Math.max(r.x, r.y, r.z) * 2.3, code: 5, color: col, reach: R * 0.1, w: jw, shade: (p) => 0.82 + 0.26 * (0.5 + 0.5 * Math.sin(Math.atan2(p.x, p.z) * 34 + (p.y - c0.y) / r.y * 5)), keep: (p) => f(p.x, p.y, p.z) > 0.0006 });
    }
    if (['goatee', 'full', 'long'].includes(rec.beard)) { // and the moustache that goes with it
      const F = Q.face, y0 = H.nose.y - H.nose.r * H.nose.h, top = (y0 + my + F.lu) / 2 + 0.03, w = clamp(0.4 * F.mW / Q.W, 0.24, 0.5), fc = (x, y, u) => X.face(x + F.mx, y + F.mTilt * x, u); for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) lock([fc(sx * 0.015, top + 0.03 - 0.03 * k, 0.03), fc(sx * w * 0.5, top + 0.02 - 0.03 * k, 0.075), fc(sx * w * (1.0 - 0.05 * k), top - 0.07 - 0.03 * k, 0.07), fc(sx * w * (1.16 - 0.06 * k), my - 0.09 - 0.03 * k, 0.05)], [0.045, 0.075, 0.07, 0.03], { n: 7, seg: 5, flat: 0.7, up: V(0, 0.2, 1), color: tn(k), w: (x, y, z) => W(x, y, z) }); }
    // ---- dark glass: solid, a hair behind the clear one heads.js puts there
    if (rec.glasses === 'dark') for (const l of lensSpots(id, B)) m.sheet(20, 3, (u, v, p) => { rimPt(l, u * TAU, 1 - v, p); p.z += l.rx * 0.13 * (1 - (1 - v) * (1 - v)) - 0.0012; }, { bone: 4, code: 6, color: 0x15161c, paint: (u, v) => (Math.sin(u * TAU) * (1 - v) > 0.35 ? 0x3c4658 : 0x15161c) });
    // ---- a ring in one ear
    if (rec.marks.includes('earring')) { const sx = 1, [es0, ey0, eo] = H.ear, q = (H.bend || 0) * sx, s = es0 * (1 + 0.16 * q) * R, a = X.on(sx, ey0 + 0.13 * q, -0.12, -0.02), o = V(sx * (0.35 + eo * 0.5), 0, -0.65 + eo * 0.1).normalize(), p = a.addScaledVector(o, 0.32 * s); p.y -= 1.0 * s; const k = R * 0.12; p.y -= k * 0.7; m.sheet(low ? 10 : 16, 6, (u, v, e) => { const t = u * TAU, b = -v * TAU, w = k + Math.cos(b) * R * 0.022; e.set(p.x + sx * R * 0.012 + Math.sin(b) * R * 0.022, p.y + Math.cos(t) * w, p.z + Math.sin(t) * w); }, { bone: 4, code: 9, color: 0xffcc3a }); }
  };
}

// painted on the skin (skins.js paintHead). at(x, y): shares of the head -> the picture
export function marksOf(rec, Q) {
  const F = Q.face, has = (m) => rec.marks.includes(m);
  return ({ b, side, u, my, H, sk, deep, warm, css, lerp }) => {
    const ex = F.ex, ey = (s) => F.ey + s * F.dy, er = F.er / 0.29, tired = rec.shape.tired;
    for (const s of [-1, 1]) b.glow(s * ex, ey(s) + 0.05, 58 * u * er, 50 * u * er, deep, 0.24 + 0.14 * tired);
    if (Q.mk) for (const s of [-1, 1]) b.glow(s * ex, ey(s) + 0.2 * er, 50 * u * er, 30 * u * er, Q.mk > 1 ? 0x6a58b0 : 0xa06a5a, Q.mk > 1 ? 0.5 : 0.28);
    const bag = 0.1 + 0.55 * tired; for (const s of [-1, 1]) { const y = ey(s) - 0.33 * er; b.line([[s * (ex - 0.2 * er), y + 0.08 * er], [s * ex, y], [s * (ex + 0.2 * er), y + 0.07 * er]], 4 * u, css(deep, bag), 1.4 * u); if (tired > 0.6) b.line([[s * (ex - 0.16 * er), y - 0.02], [s * ex, y - 0.07], [s * (ex + 0.18 * er), y - 0.01]], 3 * u, css(deep, bag * 0.7), 1.2 * u); }
    if (has('wrinkles')) { for (let k = 0; k < 3; k++) { const y = Math.min(0.72, Q.brow + 0.09) + k * 0.08, w = 0.46 - 0.07 * k; b.line([[-w, y - 0.03], [-w * 0.5, y + 0.02], [0, y - 0.01], [w * 0.5, y + 0.02], [w, y - 0.03]], 4 * u, css(deep, 0.5 - 0.08 * k), 1.1 * u); } for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const x = ex + 0.3 * er; b.line([[s * x, ey(s) - k * 0.06], [s * (x + 0.12), ey(s) + 0.07 - k * 0.12]], 3.4 * u, css(deep, 0.55), 0.8 * u); } }
    if (has('freckles')) { let z = 77; const rn = () => { z = (z * 16807) % 2147483647; return z / 2147483647; }; const c = lerp(sk, 0x7a3a14, 0.62); for (let k = 0; k < 58; k++) { const s = k % 2 ? 1 : -1, q = rn(); b.dot(s * (0.1 + 0.62 * q), my + 0.38 - 0.3 * rn() + 0.06 * q, (1.8 + 2.6 * rn()) * u, (1.6 + 2 * rn()) * u, css(c, 0.62)); } }
    if (has('scar')) { const p = [[-0.72, my + 0.42], [-0.56, my + 0.26], [-0.5, my + 0.06], [-0.4, my - 0.06]], l = lerp(sk, 0xffe0cc, 0.6); b.line(p, 9 * u, css(deep, 0.5), 2 * u); b.line(p, 4.5 * u, css(l, 0.95), 0.6 * u); for (const [x, y] of [[-0.63, my + 0.33], [-0.53, my + 0.18], [-0.46, my + 0.02]]) b.line([[x - 0.06, y - 0.03], [x + 0.06, y + 0.03]], 2.6 * u, css(deep, 0.75), 0.5 * u); }
    if (has('blackeye')) { const s = 1, k = er; b.glow(s * ex, ey(s) - 0.05, 80 * u * k, 74 * u * k, 0xb0a030, 0.45); b.glow(s * ex, ey(s) - 0.04, 62 * u * k, 58 * u * k, 0x4a2468, 0.95); b.glow(s * (ex + 0.05), ey(s) - 0.26 * k, 40 * u * k, 22 * u * k, 0x701830, 0.7); }
    if (has('mole')) { const p = [0.42, my + 0.2]; b.dot(p[0], p[1], 6.4 * u, 6.4 * u, css(0x2c1410, 0.95)); b.dot(p[0] - 0.008, p[1] + 0.012, 2 * u, 1.6 * u, css(0x8a5a48, 0.8)); }
  };
}
