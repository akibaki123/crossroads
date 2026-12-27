// The picture each of the twelve is painted with (the looks round, 22 Dec): one canvas a person, his face in the upper half (warm cheeks and nose,
// stubble, lines, freckles, a plaster, a hairline), his front in the lower half (clothes.js paints that). It is wrapped round the sculpted
// surfaces of heads.js / clothes.js, so a print or a wrinkle follows the body under it. Drawn once a person, kept for the next match.

import * as THREE from 'three';
import { markShared } from './gfx.js';
import { headShape } from './heads.js';
import { clamp } from './sculpt.js';
import { kept } from './custom.js';

const PI = Math.PI, TAU = PI * 2;
export const TEX = { W: 1024, H: 1024, HEAD: 512 };
export const css = (c, a = 1) => { const q = c && c.isColor ? c : new THREE.Color(c), h = q.getHex(); return `rgba(${h >> 16},${(h >> 8) & 255},${h & 255},${a})`; };
const lerp = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t);

// where a spot of the head is in the picture
export function headMap(B, foot) {
  const c = B.headC, r = B.headR3, y1 = c.y + r.y * 1.04, y0 = c.y + (foot - 0.14) * r.y;
  return { y0, y1, uv: (a, b, p, out, th) => { out[0] = th / TAU + 0.5; out[1] = 0.5 + 0.5 * clamp((p.y - y0) / (y1 - y0), 0.002, 0.999); } };
}

// brush tools over a canvas context; at(x, y) -> [px, py], one share of size = k pixels at that spot
export function brush(x, at) {
  const B = {
    line(pts, w, col, blur = 0) { const q = pts.map((p) => at(p[0], p[1])); x.save(); x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = col; x.lineWidth = w; if (blur) x.filter = `blur(${blur}px)`; x.beginPath(); x.moveTo(q[0][0], q[0][1]); if (q.length === 2) x.lineTo(q[1][0], q[1][1]); else { for (let i = 1; i < q.length - 1; i++) { const mx = (q[i][0] + q[i + 1][0]) / 2, my = (q[i][1] + q[i + 1][1]) / 2; x.quadraticCurveTo(q[i][0], q[i][1], mx, my); } x.lineTo(q[q.length - 1][0], q[q.length - 1][1]); } x.stroke(); x.restore(); },
    shape(pts, col, blur = 0) { x.save(); if (blur) x.filter = `blur(${blur}px)`; x.fillStyle = col; x.beginPath(); pts.forEach((p, i) => { const q = at(p[0], p[1]); if (i) x.lineTo(q[0], q[1]); else x.moveTo(q[0], q[1]); }); x.closePath(); x.fill(); x.restore(); },
    // a soft spot: rx, ry in pixels
    glow(px, py, rx, ry, col, a) { const q = at(px, py); x.save(); x.translate(q[0], q[1]); x.scale(rx, ry); const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, css(col, a)); g.addColorStop(0.55, css(col, a * 0.55)); g.addColorStop(1, css(col, 0)); x.fillStyle = g; x.fillRect(-1, -1, 2, 2); x.restore(); },
    dot(px, py, rx, ry, col, rot = 0) { const q = at(px, py); x.save(); x.translate(q[0], q[1]); x.rotate(rot); x.fillStyle = col; x.beginPath(); x.ellipse(0, 0, rx, ry, 0, 0, TAU); x.fill(); x.restore(); },
  };
  return B;
}

// ------------------------------------------------------------------------------------------------ the faces
const rnd = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
export function paintHead(x, id, B, L, skinHex, hairHex, my, S) {
  const { H, front } = S, c = B.headC, r = B.headR3, map = headMap(B, S.foot), W = TEX.W, HH = TEX.HEAD, rn = rnd(id.charCodeAt(0) * 131 + id.charCodeAt(1));
  const at = (nx, ny) => { const X = c.x + nx * r.x, Y = c.y + ny * r.y, th = Math.atan2(X, Math.max(0.02, front.at(X, Y))); return [(th / TAU + 0.5) * W, HH - HH * (Y - map.y0) / (map.y1 - map.y0)]; };
  // (a spot round the side or the back: by its angle)
  const side = (th, ny) => [(th / TAU + 0.5) * W, HH - HH * (c.y + ny * r.y - map.y0) / (map.y1 - map.y0)];
  const b = brush(x, at), sk = new THREE.Color(skinHex), warm = lerp(sk, 0xd8402c, 0.4), deep = sk.clone().multiply(new THREE.Color(0xc86a58)), hair = new THREE.Color(hairHex), u = W / 1024;
  x.fillStyle = css(sk); x.fillRect(0, 0, W, HH);
  { const g = x.createLinearGradient(0, 0, 0, HH), hi = lerp(sk, 0xfff0d8, 0.16); g.addColorStop(0, css(hi, 0.9)); g.addColorStop(0.42, css(sk, 0)); g.addColorStop(0.8, css(deep, 0.08)); g.addColorStop(1, css(deep, 0.24)); x.fillStyle = g; x.fillRect(0, 0, W, HH); }
  const rosy = { kum: 0.4, zoki: 0.28, mica: 0.5, deda: 0.4, sef: 0.32, baja: 0.3, cica: 0.25, laki: 0.32 }[id] ?? L.rosy ?? 0.18;
  for (const s of [-1, 1]) b.glow(s * 0.52, my + 0.26, 64 * u, 46 * u, warm, rosy);                                   // the cheeks
  b.glow(0, H.nose.y - 0.02, 40 * u * (0.7 + H.nose.r * 2), 34 * u * (0.7 + H.nose.r * 2), id === 'kum' || id === 'deda' ? 0xd8342a : warm, id === 'kum' ? 0.55 : id === 'deda' ? 0.55 : 0.34);
  for (const s of [-1, 1]) { const q = side(s * PI * 0.53, 0); x.fillStyle = css(warm, 0.22); x.beginPath(); x.ellipse(q[0], q[1], 34 * u, 60 * u, 0, 0, TAU); x.fill(); }
  // the sockets: a warmer shade round the eyes, and what a night at this table leaves under them
  if (!L.marks) for (const s of [-1, 1]) b.glow(s * 0.37, 0.02, 58 * u, 50 * u, deep, id === 'zile' ? 0.34 : 0.26);
  const bag = { zoki: 0.45, deda: 0.6, kum: 0.5, seka: 0.3, zile: 0.3, profa: 0.35, sef: 0.25, baja: 0.3, mica: 0.3 }[id] || 0;
  if (bag) for (const s of [-1, 1]) { b.line([[s * 0.16, -0.29], [s * 0.34, -0.395], [s * 0.56, -0.31]], 4 * u, css(deep, bag), 1.2 * u); if (id === 'deda' || id === 'kum') b.line([[s * 0.2, -0.36], [s * 0.36, -0.45], [s * 0.54, -0.38]], 3 * u, css(deep, bag * 0.7), 1 * u); }
  // the fold from the nose to the corner of the mouth; lines of age and of temper
  const fold = { zoki: 0.4, deda: 0.75, kum: 0.55, mica: 0.4, sef: 0.45, profa: 0.35, cica: 0.14, zile: 0.3, baja: 0.35, gaga: 0.3, bata: 0.12 }[id] ?? L.fold ?? 0.14;
  for (const s of [-1, 1]) b.line([[s * (H.nose.r * H.nose.w + 0.03), H.nose.y - 0.0], [s * 0.36, my + 0.17], [s * 0.48, my + 0.0], [s * 0.5, my - 0.1]], 6 * u, css(deep, fold * 0.8), 2.8 * u);
  if (L.marks) L.marks({ x, b, at, side, u, my, H, sk, deep, warm, hair, css, lerp });   // (custom.js: a mole, freckles, a black eye, the sockets where his eyes are)
  const brow = (y, w, a, wob = 0.02) => b.line([[-w, y - 0.03], [-w * 0.5, y + wob], [0, y - wob * 0.4], [w * 0.5, y + wob], [w, y - 0.03]], 4 * u, css(deep, a), 1.1 * u);
  if (id === 'zoki') { brow(0.46, 0.5, 0.5); brow(0.58, 0.44, 0.42); brow(0.7, 0.34, 0.3); for (const s of [-1, 1]) b.line([[s * 0.06, 0.13], [s * 0.075, 0.24], [s * 0.05, 0.36]], 5 * u, css(deep, 0.7), 1 * u); }
  if (id === 'deda') { brow(0.36, 0.46, 0.5, 0.03); for (const s of [-1, 1]) { for (let k = 0; k < 3; k++) b.line([[s * 0.68, 0.02 - k * 0.06], [s * 0.8, 0.09 - k * 0.12]], 3.5 * u, css(deep, 0.55), 0.8 * u); b.line([[s * 0.62, -0.3], [s * 0.68, -0.55], [s * 0.58, -0.8]], 6 * u, css(deep, 0.5), 2 * u); } for (let k = 0; k < 5; k++) b.dot(0.5 + 0.28 * rn(), 0.2 - 0.6 * rn(), 5 * u, 4 * u, css(0x9a5a34, 0.3)); }
  if (id === 'mica') { brow(0.44, 0.34, 0.22); for (const s of [-1, 1]) for (let k = 0; k < 3; k++) b.line([[s * 0.72, -0.02 - k * 0.06], [s * 0.84, 0.05 - k * 0.12]], 3 * u, css(deep, 0.35), 0.8 * u); b.dot(-0.3, my + 0.13, 4.5 * u, 4.5 * u, css(0x5a2c22, 0.9)); }
  if (id === 'cica') { for (const s of [-1, 1]) b.line([[s * 0.72, -0.2], [s * 0.54, -0.4], [s * 0.4, -0.52]], 22 * u, css(lerp(deep, 0x8a2a2a, 0.3), 0.13), 10 * u); b.dot(0.34, my + 0.16, 4 * u, 4 * u, css(0x3a1c1a, 0.95)); b.line([[-0.05, 0.16], [-0.055, 0.28]], 3 * u, css(deep, 0.5), 0.8 * u); b.line([[0.05, 0.16], [0.055, 0.28]], 3 * u, css(deep, 0.5), 0.8 * u); }
  if (id === 'zile') for (const s of [-1, 1]) { b.line([[s * 0.66, -0.3], [s * 0.5, -0.52], [s * 0.46, -0.74]], 26 * u, css(deep, 0.22), 9 * u); b.glow(s * 0.36, -0.06, 46 * u, 36 * u, 0x120a14, 0.34); b.line([[s * 0.36, -0.26], [s * 0.38, -0.44], [s * 0.36, -0.52]], 5 * u, css(0x120a14, 0.55), 1 * u); }   // the make-up has run
  if (id === 'kum') { for (const s of [-1, 1]) for (let k = 0; k < 9; k++) { const px = s * (0.42 + 0.24 * rn()), py = my + 0.34 - 0.24 * rn(); b.line([[px, py], [px + 0.06 * (rn() - 0.5), py + 0.05 * (rn() - 0.5)]], 1.8 * u, css(0xa01c20, 0.5)); } brow(0.42, 0.46, 0.35); }
  if (id === 'bata') { for (const s of [-1, 1]) b.line([[s * 0.07, 0.12], [s * 0.08, 0.22]], 4 * u, css(deep, 0.4), 1 * u); b.line([[0.42, 0.34], [0.5, 0.5], [0.46, 0.66]], 5 * u, css(lerp(sk, 0xffe0cc, 0.6), 0.85), 0.8 * u); }   // (an old scar over his left eye)
  if (id === 'sef') brow(0.24 + 0.1, 0.4, 0.3);
  if (id === 'profa') { brow(0.4, 0.36, 0.3); brow(0.52, 0.32, 0.26); }
  if (id === 'baja') { b.line([[-0.5, -0.93], [0, -1.02], [0.5, -0.93]], 6 * u, css(deep, 0.6), 2 * u); }
  // freckles, a spot, a plaster; nostrils
  if (id === 'laki') { for (let k = 0; k < 54; k++) { const s = k % 2 ? 1 : -1, q = rn(); b.dot(s * (0.12 + 0.6 * q), -0.2 - 0.3 * rn() + 0.06 * q, (1.8 + 2.6 * rn()) * u, (1.6 + 2 * rn()) * u, css(0xa85a26, 0.6)); } b.glow(0.3, -0.88, 12 * u, 12 * u, 0xe02a20, 0.9); b.dot(0.3, -0.88, 2.6 * u, 2.6 * u, css(0xfff0c0, 0.95)); const p = at(-0.6, -0.42); x.save(); x.translate(p[0], p[1]); x.rotate(-0.5); x.fillStyle = 'rgba(120,60,30,0.35)'; x.fillRect(-29 * u, -9 * u, 60 * u, 22 * u); x.fillStyle = '#f0cf9e'; x.beginPath(); if (x.roundRect) x.roundRect(-30 * u, -11 * u, 60 * u, 22 * u, 9 * u); else x.rect(-30 * u, -11 * u, 60 * u, 22 * u); x.fill(); x.fillStyle = '#e2b884'; x.fillRect(-10 * u, -11 * u, 20 * u, 22 * u); for (let i = 0; i < 6; i++) { x.fillStyle = 'rgba(140,90,50,0.6)'; x.fillRect((-25 + (i % 3) * 5 + (i > 2 ? 34 : 0)) * u, (-4 + (i % 2) * 7) * u, 2 * u, 2 * u); } x.restore(); }
  if (id === 'seka') b.dot(0.3, my + 0.2, 4 * u, 4 * u, css(0x3a1a14, 0.9));
  { const N = H.nose; if (!N.far) for (const s of [-1, 1]) b.glow(s * N.r * N.w * 0.5, N.y - N.r * N.h * 0.85, 11 * u * (0.5 + N.r * 4), 5 * u * (0.5 + N.r * 4), 0x3a1410, 0.5); b.glow(0, N.y - N.r * N.h - 0.07, 14 * u, 10 * u, deep, 0.25); }
  // stubble: a blue shadow and the hairs in it
  if (L.stubble || L.shadow) {
    const k = L.stubble ? 1 : L.shadow, sc = lerp(hair, 0x2c3448, 0.6), jaw = (nx, ny) => clamp((my + 0.18 - ny) / 0.22, 0, 1) * clamp((ny + 1.32) / 0.3, 0, 1);
    x.save(); for (let i = 0; i < 26; i++) { const th = (i / 25 * 2 - 1) * 1.75; for (let j = 0; j < 12; j++) { const ny = my + 0.24 - j * 0.075, a = jaw(0, ny + 0.16 * Math.max(0, Math.abs(th) - 0.7) * -1); if (a <= 0) continue; const q = side(th, ny + 0.3 * Math.max(0, Math.abs(th) - 0.55)); x.fillStyle = css(sc, 0.036 * a * k); x.beginPath(); x.ellipse(q[0], q[1], 36 * u, 26 * u, 0, 0, TAU); x.fill(); } }
    for (let i = 0; i < 1500; i++) { const th = (rn() * 2 - 1) * 1.7, ny = my + 0.2 - rn() * 0.8, a = jaw(0, ny); if (rn() > a) continue; const q = side(th, ny + 0.3 * Math.max(0, Math.abs(th) - 0.55)); x.fillStyle = css(hair, 0.5 * k); x.fillRect(q[0], q[1], 1.5 * u, 2.6 * u); } x.restore();
  }
  // the scalp's shadow under the hairline
  const bald = L.hair === 'horseshoe' || L.hair === 'bald' || L.bare;
  if (!bald) { const g = x.createLinearGradient(0, 0, 0, HH * 0.3); g.addColorStop(0, css(hair, 0.85)); g.addColorStop(0.62, css(hair, 0.35)); g.addColorStop(1, css(hair, 0)); x.fillStyle = g; x.fillRect(0, 0, W * 0.27, HH * 0.3); x.fillRect(W * 0.73, 0, W * 0.27, HH * 0.3); }
  if (!bald) for (const [x0, w] of [[0, 0.21], [0.79, 0.21]]) { const g = x.createLinearGradient(0, 0, 0, HH * 0.66); g.addColorStop(0, css(hair, 0.9)); g.addColorStop(0.8, css(hair, 0.8)); g.addColorStop(1, css(hair, 0)); x.fillStyle = g; x.fillRect(x0 * W, 0, w * W, HH * 0.66); }   // (behind the ears down to the nape)
  else { for (const ny of [0.55]) b.glow(0.1, ny + 0.2, 80 * u, 40 * u, 0xfff2dc, 0.35); }
}

// ------------------------------------------------------------------------------------------------ one picture a person
const PICS = kept(new Map(), (t) => t && t.dispose());
export function personTex(id, B, L, skinHex, hairHex, my, paintBody, low) {
  const key = id + (low ? 'L' : ''); let t = PICS.get(key); if (t) return t; if (typeof document === 'undefined') return null;   // (a check in Node, no picture needed)
  const k = low ? 0.5 : 1, c = document.createElement('canvas'); c.width = TEX.W * k; c.height = TEX.H * k; const x = c.getContext('2d'); if (k !== 1) x.scale(k, k);
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, TEX.W, TEX.H);
  x.save(); x.beginPath(); x.rect(0, 0, TEX.W, TEX.HEAD); x.clip(); paintHead(x, id, B, L, skinHex, hairHex, my, headShape(id, B)); x.restore();
  x.save(); x.beginPath(); x.rect(0, TEX.HEAD, TEX.W, TEX.H - TEX.HEAD); x.clip(); paintBody(x); x.restore();
  x.fillStyle = '#ffffff'; x.fillRect(0, TEX.H - 44, 44, 44);   // (everything that is not a painted surface reads this corner)
  t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; markShared(t); PICS.set(key, t); return t;
}
