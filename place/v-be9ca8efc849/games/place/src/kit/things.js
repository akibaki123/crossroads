// Things rooms are furnished with. Each takes a Pile (p) already standing where it goes; sizes in metres. Everything here is a few hundred triangles.
import * as THREE from 'three';
import { word } from './art.js';
import { closed } from '../plan.js';
const PI = Math.PI;

// the room's shell from the plan: walls with a painted lower half and a rail, floor, ceiling, steps, the cheeks of its doors
// o: { floor: [mat, color], wall: [mat, color], dado: [mat, color, height], ceil: [mat, color], rail, skirt, fine }
export function shell(p, r, o) {
  const F = o.fine || 0.26; p.raw();
  const quad = (a, b, c, d, n, mat, color) => { // a b c d round, seen from the side n points to
    const g = new THREE.BufferGeometry(), U = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), W = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]), nu = Math.max(1, Math.round(U / F)), nv = Math.max(1, Math.round(W / F)), P = [], N = [], T = [], I = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv; for (let k = 0; k < 3; k++) P.push((a[k] * (1 - u) + b[k] * u) * (1 - v) + (d[k] * (1 - u) + c[k] * u) * v); N.push(...n); T.push(0, 0); }
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], cr = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], f = cr[0] * n[0] + cr[1] * n[1] + cr[2] * n[2] > 0;
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = j * (nu + 1) + i, w = q + 1, s = q + nu + 1, t = s + 1; if (f) I.push(q, w, t, q, t, s); else I.push(q, t, w, q, s, t); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); p.add(g, { mat, color, world: true });
  };
  // the plan is in the house's metres and so is this Pile (the light is worked out there): no turning
  for (const f of r.floors) {
    const [x0, z0, x1, z1] = f.r, [fm, fc] = f.mat ? [f.mat, f.color] : o.floor, dn = f.y1 !== f.y;
    if (!dn) quad([x0, f.y, z0], [x1, f.y, z0], [x1, f.y, z1], [x0, f.y, z1], [0, 1, 0], fm, fc);
    else { const n = f.steps, ax = f.along === 'x', up = f.y1 > f.y, [sm, sc] = o.steps || o.floor; for (let i = 0; i < n; i++) { const k = up ? i : n - 1 - i, lo = Math.min(f.y, f.y1), h = Math.abs(f.y1 - f.y) / n, y = lo + h * (k + 1), a = (ax ? x0 : z0) + ((ax ? x1 - x0 : z1 - z0) / n) * i, b = a + (ax ? x1 - x0 : z1 - z0) / n, e = up ? a : b, nn = up ? -1 : 1;
      if (ax) { quad([a, y, z0], [b, y, z0], [b, y, z1], [a, y, z1], [0, 1, 0], sm, sc); quad([e, y - h, z0], [e, y - h, z1], [e, y, z1], [e, y, z0], [nn, 0, 0], sm, sc); } else { quad([x0, y, a], [x1, y, a], [x1, y, b], [x0, y, b], [0, 1, 0], sm, sc); quad([x0, y - h, e], [x1, y - h, e], [x1, y, e], [x0, y, e], [0, 0, nn], sm, sc); }
      if (o.nose) { const c = [(x0 + x1) / 2, y - 0.012, (z0 + z1) / 2]; if (ax) p.box(0.03, 0.03, z1 - z0, { x: e, y: c[1], z: c[2], color: o.nose, mat: 'metal' }); else p.box(x1 - x0, 0.03, 0.03, { x: c[0], y: c[1], z: e, color: o.nose, mat: 'metal' }); } } }
    quad([x0, f.top, z0], [x1, f.top, z0], [x1, f.top, z1], [x0, f.top, z1], [0, -1, 0], (f.ceil || o.ceil)[0], (f.ceil || o.ceil)[1]);
    for (const g of r.floors) if (g !== f && g.top > f.top + 0.01) { // a lower ceiling's edge
      const a0 = Math.max(x0, g.r[0]), a1 = Math.min(x1, g.r[2]), b0 = Math.max(z0, g.r[1]), b1 = Math.min(z1, g.r[3]);
      if (a1 - a0 > 0.01 && Math.abs(b1 - b0) < 0.01) { const nz = g.r[1] > z0 + 0.01 ? 1 : -1; quad([a0, f.top, b0], [a1, f.top, b0], [a1, g.top, b0], [a0, g.top, b0], [0, 0, nz], o.wall[0], o.wall[1]); }
      if (b1 - b0 > 0.01 && Math.abs(a1 - a0) < 0.01) { const nx = g.r[0] > x0 + 0.01 ? 1 : -1; quad([a0, f.top, b0], [a0, f.top, b1], [a0, g.top, b1], [a0, g.top, b0], [nx, 0, 0], o.wall[0], o.wall[1]); }
    }
  }
  for (const w of r.walls) {
    const X = w.nz !== 0, f = w.f, L = X ? w.x1 - w.x0 : w.z1 - w.z0, n = [w.nx, 0, w.nz], y0 = (t) => (f.y1 === f.y ? f.y : f.y + (f.y1 - f.y) * (((f.along === 'x' ? w.x0 + (w.x1 - w.x0) * t : w.z0 + (w.z1 - w.z0) * t) - f.r[f.along === 'x' ? 0 : 1]) / (f.along === 'x' ? f.r[2] - f.r[0] : f.r[3] - f.r[1])));
    const pt = (t, y) => [w.x0 + (w.x1 - w.x0) * t, y, w.z0 + (w.z1 - w.z0) * t], [dm, dc, dh] = o.dado || [null, 0, 0], a0 = y0(0), a1 = y0(1);
    if (w.door && !closed(w.door) && !w.door.hidden) { const d = w.door, T = 0.1, top = d.y + d.h; quad(pt(0, top), pt(1, top), pt(1, f.top), pt(0, f.top), n, ...o.wall); // over the door, and its cheeks half way through the wall
      const s = Math.sin(d.yaw) * T, c = Math.cos(d.yaw) * T, cm = o.cheek || o.wall; const e = (t, y, q) => { const v = pt(t, y); return [v[0] + s * q, y, v[2] + c * q]; };
      if (!d.shut) { quad(e(0, d.y, 0), e(0, d.y, 1), e(0, top, 1), e(0, top, 0), [X ? 1 : 0, 0, X ? 0 : 1], ...cm); quad(e(1, d.y, 0), e(1, d.y, 1), e(1, top, 1), e(1, top, 0), [X ? -1 : 0, 0, X ? 0 : -1], ...cm); quad(e(0, top, 0), e(1, top, 0), e(1, top, 1), e(0, top, 1), [0, -1, 0], ...cm); quad(e(0, d.y, 0), e(1, d.y, 0), e(1, d.y, 1), e(0, d.y, 1), [0, 1, 0], ...o.floor); }
      continue; }
    if (dh) { quad(pt(0, a0), pt(1, a1), pt(1, a1 + dh), pt(0, a0 + dh), n, dm, dc); quad(pt(0, a0 + dh), pt(1, a1 + dh), pt(1, f.top), pt(0, f.top), n, ...o.wall); } else quad(pt(0, a0), pt(1, a1), pt(1, f.top), pt(0, f.top), n, ...o.wall);
    if (a0 === a1) { const m = pt(0.5, 0), ry = X ? 0 : PI / 2; if (o.rail && dh) p.box(L, 0.045, 0.022, { x: m[0] + n[0] * 0.011, y: a0 + dh, z: m[2] + n[2] * 0.011, ry, color: o.rail, mat: 'wood', fine: 0.5 }); if (o.skirt) p.box(L, 0.09, 0.02, { x: m[0] + n[0] * 0.01, y: a0 + 0.045, z: m[2] + n[2] * 0.01, ry, color: o.skirt, mat: 'paint', fine: 0.4 }); }
  }
  p.end();
}
// round a door: its frame, standing on this room's side of the wall
export function doorFrame(p, d, color, o = {}) { if (closed(d)) return; const w = 0.075, t = 0.03; p.raw().at(d.x, d.y, d.z, d.yaw + PI); for (const s of [-1, 1]) p.box(w, d.h + w, t, { x: s * (d.w / 2 + w / 2), y: (d.h + w) / 2, z: t / 2, color, mat: o.mat || 'wood', fine: 0.5 }); p.box(d.w + 2 * w, w, t, { y: d.h + w / 2, z: t / 2, color, mat: o.mat || 'wood', fine: 0.5 }); p.end().end(); }
// a door's leaf in its own frame: hinge at the origin, it runs to +x, 4 cm thick
export function leaf(p, w, h, color, o = {}) {
  const mat = o.mat || 'wood', dk = new THREE.Color(color).multiplyScalar(0.72).getHex(), hi = new THREE.Color(color).multiplyScalar(1.15).getHex(); p.box(w, h, 0.04, { x: w / 2, y: h / 2, color, mat, fine: 0.4 });
  if (o.glass) { const [rect, near, far] = o.glass, W = w - 0.3, H = h - 1.16, y = 0.98 + H / 2; for (const s of [-1, 1]) { p.box(W + 0.08, H + 0.08, 0.012, { x: w / 2, y, z: s * 0.02, color: dk, mat }); p.flat(W, H, { x: w / 2, y, z: s * 0.0275, ry: s < 0 ? PI : 0, mat: 'artglow', rect, color: s > 0 ? far : near }); } }   // (a window of ribbed glass: what light there is behind it)
  for (const s of [-1, 1]) { for (const [y0, y1] of o.glass ? [[0.14, 0.82]] : o.panels || [[0.14, 0.82], [0.98, h - 0.14]]) { p.box(w - 0.24, y1 - y0, 0.008, { x: w / 2, y: (y0 + y1) / 2, z: s * 0.022, color: dk, mat }); p.box(w - 0.32, y1 - y0 - 0.08, 0.012, { x: w / 2, y: (y0 + y1) / 2, z: s * 0.024, color: hi, mat }); }
    p.box(0.045, 0.17, 0.008, { x: w - 0.07, y: 1.0, z: s * 0.024, color: 0xc8a050, mat: 'chrome' }); p.box(0.11, 0.02, 0.02, { x: w - 0.11, y: 1.02, z: s * 0.05, color: 0xd8b060, mat: 'chrome' }); p.cyl(0.009, 0.009, 0.035, 6, { x: w - 0.065, y: 1.02, z: s * 0.035, rx: PI / 2, color: 0xd8b060, mat: 'chrome' }); }
}
export function neon(p, pts, color, o = {}) { const r = o.r || 0.009; p.tube(pts, r, { color, mat: 'glow', pulse: o.pulse || 0, bright: o.bright ?? 3, seg: 5, n: o.n || pts.length * 5, closed: o.closed, tension: o.tension }); }
// letters as a lit sign: its picture on the sheet, a glow round it. w x h metres, on a wall looking +z
export function litSign(p, art, name, text, w, h, col, o = {}) {
  const px = o.px || 256, r = art.pic(name, px, Math.round(px * h / w), (x, W, H) => { x.fillStyle = o.back || '#060406'; x.fillRect(0, 0, W, H); if (o.draw) return o.draw(x, W, H); x.shadowColor = col; x.shadowBlur = H * 0.16; for (let i = 0; i < 3; i++) word(x, text, W / 2, H * 0.53, H * (o.size || 0.62), col, { fit: W * 0.9 }); x.shadowBlur = 0; word(x, text, W / 2, H * 0.53, H * (o.size || 0.62), '#fff8ec', { fit: W * 0.9 }); });
  if (o.box !== 0) p.box(w + 0.03, h + 0.03, o.deep || 0.05, { z: -(o.deep || 0.05) / 2 - 0.001, color: o.frame || 0x1a1614, mat: 'metal' }); p.flat(w, h, { z: 0.002, mat: 'artglow', pulse: o.pulse || 0, rect: r, bright: o.bright ?? 1.7 }); p.halo(w * 2.1, h * 3.4, { z: 0.03, color: o.halo || col, bright: o.glow ?? 0.32, pulse: o.pulse || 0 });
}
// a picture on a wall (looking +z), in a frame or taped
export function poster(p, art, name, w, h, draw, o = {}) { const px = o.px || 180, r = art.pic(name, px, Math.round(px * h / w), draw); if (o.frame) { p.box(w + 0.05, h + 0.05, 0.02, { z: 0.01, color: o.frame, mat: 'wood', gloss: 0.4 }); p.flat(w, h, { z: 0.0215, mat: 'art', rect: r, gloss: 0.5 }); } else { p.flat(w, h, { z: 0.004, rz: o.rz || 0, mat: 'art', rect: r, gloss: 0.15, fine: 0.2 }); if (o.tape !== 0) for (const s of [-1, 1]) p.flat(0.07, 0.02, { x: s * w * 0.47, y: h * 0.48, z: 0.006, rz: s * -0.7, color: 0xd8cfa8, mat: 'paint', gloss: 0.4 }); } }
// a lamp hung from the ceiling on its wire: shade down, bulb in it. y of its rim is 0 here
export function hungLamp(p, up, o = {}) { const R = o.r || 0.24, c = o.color || 0x2c5a3a; p.rod([0, 0.2, 0], [0, up, 0], 0.005, { color: 0x111111, mat: 'paint' }); p.cyl(0.04, 0.045, 0.05, 10, { y: up - 0.025, color: 0x2a2622, mat: 'metal' });
  p.lathe([[R, 0], [R * 0.93, 0.035], [R * 0.7, 0.1], [R * 0.32, 0.16], [0.035, 0.18], [0.03, 0.23], [0, 0.235]], 22, { color: c, mat: 'metal', gloss: 0.7 }); p.lathe([[R * 0.985, 0.002], [R * 0.68, 0.094], [R * 0.3, 0.152], [0, 0.17]].reverse(), 22, { color: o.inside || 0xffe2a8, mat: 'glow', bright: o.bright ?? 1.1, pulse: o.pulse || 0 });
  p.ball(0.036, { y: 0.075, color: 0xfff0c8, mat: 'glow', bright: 3.2, pulse: o.pulse || 0 }, 10, 8); p.halo(R * 3.4, R * 3.4, { y: 0.03, color: o.light || 0xffb050, bright: 0.28, rx: PI / 2, pulse: o.pulse || 0 }); if (o.beam) p.cone(R * 0.95, o.beam[0], o.beam[1], { color: o.light || 0xffb868, bright: o.beam[2] || 0.05, pulse: o.pulse || 0 }); }
export function chair(p, o = {}) { // a bent kafana chair; its front is +z
  const c = o.color || 0x5a3218, m = { color: c, mat: 'wood', gloss: 0.5 }, h = 0.45; p.cyl(0.2, 0.19, 0.028, 18, { y: h - 0.014, ...m }); p.cyl(0.175, 0.18, 0.02, 18, { y: h + 0.006, color: o.seat || 0x7a2a22, mat: 'cloth' });
  for (const [x, z] of [[-1, 1], [1, 1]]) p.rod([x * 0.13, h - 0.02, z * 0.12], [x * 0.18, 0, z * 0.17], 0.015, m); for (const s of [-1, 1]) p.rod([s * 0.14, h - 0.02, -0.13], [s * 0.17, 0, -0.2], 0.015, m);
  p.tube([[-0.165, h - 0.03, -0.13], [-0.18, 0.72, -0.2], [-0.12, 0.9, -0.235], [0, 0.945, -0.245], [0.12, 0.9, -0.235], [0.18, 0.72, -0.2], [0.165, h - 0.03, -0.13]], 0.0145, { ...m, n: 20, seg: 5 }); p.tube([[-0.1, h - 0.01, -0.15], [-0.085, 0.7, -0.2], [0, 0.82, -0.225], [0.085, 0.7, -0.2], [0.1, h - 0.01, -0.15]], 0.01, { ...m, n: 14, seg: 5 }); p.ring(0.15, 0.008, { y: 0.2, rx: PI / 2, ...m }, 3, 14); }
export function pipe(p, pts, r, color, o = {}) { p.tube(pts, r, { color, mat: o.mat || 'metal', gloss: 0.3, seg: 8, n: pts.length * 5, tension: 0.02 }); }
export function bottle(p, x, y, z, color, o = {}) { const h = o.h || 0.24, r = o.r || 0.032; p.lathe([[0, 0], [r, 0.004], [r, h * 0.55], [r * 0.85, h * 0.66], [r * 0.38, h * 0.78], [r * 0.36, h * 0.97], [r * 0.42, h], [0, h]], 7, { x, y, z, color, mat: 'lacquer', gloss: 0.9 }); if (o.label) p.cyl(r * 1.02, r * 1.02, h * 0.24, 7, { x, y: y + h * 0.3, z, color: o.label, mat: 'paint', open: true }); }
export function box3(p, x, y, z, w, h, d, color, o = {}) { p.box(w, h, d, { x, y: y + h / 2, z, color, mat: 'paint', ...o }); }
