// BACKROOM: a basement back room at night, PS1/PS2-era in its things, better made since round 2: every edge is eased
// (Cozy), and the lamps of the room (LAMPS) are worked out once into every surface: warm over the table, red round the
// neon, blue by the set, amber down the stairs; dark in the corners, soft dark under what stands on the floor. Wood panelling, a worn rug on checked
// lino, a CRT on a cart (hissing static), a mini fridge with a cat on top (its eyes follow the
// puck), a couch, a shelf of paint cans that rattle on a hard hit, cardboard boxes, a dartboard, a
// whiteboard for the tally. Everything is low-poly and flat-shaded, with chunky low-res textures.
// A closed goal is a sawhorse with planks, tape and a CLOSED sign.

import * as THREE from 'three';
import { Mesher, canvasTex, rng, lambert, neonText, spring, soft, markShared } from './gfx.js';
import { drawBoard } from './ui.js';
import { Field, skin } from './clay.js';
import { sheet } from './people-build.js';

const NIGHT = 0xffffff;
const flat = (o = {}) => soft({ color: NIGHT, ...o });
// the room's lamps: where, their colour, how far they reach. Nothing here is a light while the game runs: `bake` works
// them into the surfaces' own colours when the room is built
const LAMPS = [[0, 1.5, 0, 1.5, 1.32, 1.0, 1.75], [-1.0, 0.16, -2.6, 0.95, 0.16, 0.1, 0.62], [-2.05, 0.16, -1.55, 0.22, 0.42, 0.7, 0.8], [2.4, 1.3, 2.45, 1.0, 0.72, 0.36, 1.1], [-2.62, 0.62, -1.55, 0.2, 0.3, 0.6, 0.8], [-2.05, -0.45, 1.2, 0.85, 0.34, 0.08, 0.5], [1.98, -0.1, -2.5, 0.35, 0.33, 0.28, 0.7],
  [-1.9, 0.72, -2.6, 0.42, 0.33, 0.2, 0.75], [0, 0.72, -2.6, 0.42, 0.33, 0.2, 0.75], [1.9, 0.72, -2.6, 0.42, 0.33, 0.2, 0.75], [-1.9, 1.1, 2.6, 0.42, 0.33, 0.2, 0.75], [0, 1.1, 2.6, 0.42, 0.33, 0.2, 0.75], [2.6, 0.95, -0.9, 0.3, 0.24, 0.15, 0.9], [-2.6, 0.95, 0.3, 0.3, 0.24, 0.15, 0.9]];
const AMB = [0.52, 0.49, 0.53];
function lampAt(x, y, z, nx, ny, nz, out) {
  let r = AMB[0], g = AMB[1], b = AMB[2]; for (const [X, Y, Z, R, G, B, reach] of LAMPS) { const dx = X - x, dy = Y - y, dz = Z - z, d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2) + 1e-6, f = (0.45 + 0.55 * Math.max(0, (nx * dx + ny * dy + nz * dz) / d)) / (1 + d2 / (reach * reach) + d2 * d2 / (reach * reach * reach * reach) * 0.35); r += R * f; g += G * f; b += B * f; }
  const low = Math.min(1, Math.max(0, (y + 0.79) / 0.5)), k = 0.72 + 0.28 * low, m = 1.55; out[0] = Math.min(m, r * k); out[1] = Math.min(m, g * k); out[2] = Math.min(m, b * k); return out;
}
const P0 = new THREE.Vector3(), N0 = new THREE.Vector3(), N3 = new THREE.Matrix3(), L3 = [0, 0, 0];
const BAKED = []; // the room is the same every match: worked out once, copied after
export function bake(root) {
  let at = 0; root.updateMatrixWorld(true); root.traverse((o) => {
    if (!o.isMesh || !o.geometry.attributes.color || !o.material.isMeshLambertMaterial || o.userData.lit) return; o.userData.lit = true; N3.getNormalMatrix(o.matrixWorld);
    const g = o.geometry, p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color; if (g.userData.lit) return; g.userData.lit = true; const id = at++, had = BAKED[id]; if (had && had.length === c.array.length) { c.array.set(had); return; }
    for (let i = 0; i < p.count; i++) { P0.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); N0.fromBufferAttribute(n, i).applyMatrix3(N3).normalize(); lampAt(P0.x, P0.y, P0.z, N0.x, N0.y, N0.z, L3); c.setXYZ(i, c.getX(i) * L3[0], c.getY(i) * L3[1], c.getZ(i) * L3[2]); }
    BAKED[id] = Float32Array.from(c.array);
  });
}
// a flat surface cut fine enough to hold the lamps' pools
function litPlane(w, h, step = 0.22) { const g = new THREE.PlaneGeometry(w, h, Math.ceil(w / step), Math.ceil(h / step)); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); return g; }
// the same shapes as Mesher makes, with their edges eased and their rounds rounder
class Cozy extends Mesher {
  box(w, h, d, o = {}) {
    const m = Math.min(w, h, d); if (m < 0.014) return super.box(w, h, d, o);
    const e = Math.min(0.022, m * 0.22), a = w / 2, b = h / 2, c = d / 2, pos = [], nor = [], idx = [], id = {}; const S = [-1, 1];
    for (const x of S) for (const y of S) for (const z of S) { const k = `${x}${y}${z}`; id[k + 'x'] = pos.length / 3; pos.push(x * a, y * (b - e), z * (c - e)); nor.push(x, 0, 0); id[k + 'y'] = pos.length / 3; pos.push(x * (a - e), y * b, z * (c - e)); nor.push(0, y, 0); id[k + 'z'] = pos.length / 3; pos.push(x * (a - e), y * (b - e), z * c); nor.push(0, 0, z); }
    const tri = (i, j, k) => { const u = [0, 1, 2].map((q) => pos[j * 3 + q] - pos[i * 3 + q]), v = [0, 1, 2].map((q) => pos[k * 3 + q] - pos[i * 3 + q]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if (n[0] * (nor[i * 3] + nor[j * 3] + nor[k * 3]) + n[1] * (nor[i * 3 + 1] + nor[j * 3 + 1] + nor[k * 3 + 1]) + n[2] * (nor[i * 3 + 2] + nor[j * 3 + 2] + nor[k * 3 + 2]) < 0) idx.push(i, k, j); else idx.push(i, j, k); }, quad = (p, q, r, s) => { tri(p, q, r); tri(p, r, s); };
    for (const s of S) { quad(id[`${s}-1-1x`], id[`${s}1-1x`], id[`${s}11x`], id[`${s}-11x`]); quad(id[`-1${s}-1y`], id[`1${s}-1y`], id[`1${s}1y`], id[`-1${s}1y`]); quad(id[`-1-1${s}z`], id[`1-1${s}z`], id[`11${s}z`], id[`-11${s}z`]); }
    for (const s of S) for (const t of S) { quad(id[`${s}${t}-1x`], id[`${s}${t}1x`], id[`${s}${t}1y`], id[`${s}${t}-1y`]); quad(id[`${s}-1${t}x`], id[`${s}1${t}x`], id[`${s}1${t}z`], id[`${s}-1${t}z`]); quad(id[`-1${s}${t}y`], id[`1${s}${t}y`], id[`1${s}${t}z`], id[`-1${s}${t}z`]); }
    for (const x of S) for (const y of S) for (const z of S) tri(id[`${x}${y}${z}x`], id[`${x}${y}${z}y`], id[`${x}${y}${z}z`]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return this.add(g, o);
  }
  cyl(a, b, h, seg, o) { return super.cyl(a, b, h, seg <= 4 ? seg : Math.max(seg || 10, Math.max(a, b) > 0.05 ? 18 : 9), o); }
  sphere(r, o, ws, hs) { return super.sphere(r, o, r < 0.03 ? ws : Math.max(ws || 12, 12), r < 0.03 ? hs : Math.max(hs || 8, 8)); }
}

const speck = (x, r, n, w, h, col, a, b, sx = 2, sy = 2) => { for (let k = 0; k < n; k++) { x.fillStyle = `rgba(${col},${a + r() * b})`; x.fillRect(r() * w, r() * h, 1 + r() * sx, 1 + r() * sy); } };
const TEX = {}, once = (k, f) => TEX[k] || (TEX[k] = markShared(f()));
function floorTex() { // checked lino: four by four tiles, no two alike, worn at the joints
  return canvasTex(512, 512, (x, w, h) => {
    const r = rng(2), n = 4, s = w / n;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const lite = (i + j) % 2, v = r() * 12 - 6; x.fillStyle = lite ? `rgb(${176 + v},${161 + v},${128 + v})` : `rgb(${122 + v},${104 + v},${76 + v})`; x.fillRect(i * s, j * s, s, s);
      for (let k = 0; k < 14; k++) { x.strokeStyle = `rgba(${lite ? '120,104,76' : '168,150,118'},${0.05 + r() * 0.1})`; x.lineWidth = 1 + r() * 3; const a = i * s + r() * s, b = j * s + r() * s; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + r() * 40 - 20, b + r() * 40 - 20, a + r() * 70 - 35, b + r() * 70 - 35); x.stroke(); }
      const g = x.createLinearGradient(i * s, j * s, i * s + s, j * s + s); g.addColorStop(0, 'rgba(255,240,210,0.10)'); g.addColorStop(1, 'rgba(20,10,0,0.14)'); x.fillStyle = g; x.fillRect(i * s, j * s, s, s); x.strokeStyle = 'rgba(40,28,18,0.55)'; x.lineWidth = 2; x.strokeRect(i * s, j * s, s, s);
      x.fillStyle = '#6d3126'; x.save(); x.translate(i * s, j * s); x.rotate(Math.PI / 4); x.fillRect(-7, -7, 14, 14); x.restore();
    }
    for (const [cx, cy] of [[w, 0], [0, h], [w, h]]) { x.fillStyle = '#6d3126'; x.save(); x.translate(cx, cy); x.rotate(Math.PI / 4); x.fillRect(-7, -7, 14, 14); x.restore(); }
    speck(x, r, 1300, w, h, '40,26,14', 0.03, 0.12, 3, 2);
  }, { repeat: [2.6, 2.6] });
}
function rugTex() { // a red living-room rug that ended up down here
  return canvasTex(1024, 792, (x, w, h) => {
    const r = rng(8), ring = (d, c) => { x.fillStyle = c; x.fillRect(d, d, w - 2 * d, h - 2 * d); }, edge = (d, step, fn) => { for (let i = d + step / 2; i < w - d; i += step) { fn(i, d, 0); fn(i, h - d, 2); } for (let j = d + step / 2; j < h - d; j += step) { fn(d, j, 3); fn(w - d, j, 1); } };
    ring(0, '#6d2620'); ring(20, '#cfa65a'); ring(32, '#74271f'); ring(92, '#28495a'); ring(100, '#cfa65a'); ring(106, '#28495a'); ring(150, '#cfa65a'); ring(158, '#6d2620');
    edge(62, 48, (a, b) => { x.fillStyle = '#d9b46a'; x.save(); x.translate(a, b); x.rotate(Math.PI / 4); x.fillRect(-11, -11, 22, 22); x.fillStyle = '#74271f'; x.fillRect(-5, -5, 10, 10); x.restore(); }); edge(128, 32, (a, b) => { x.fillStyle = '#86b4ba'; x.beginPath(); x.arc(a, b, 6, 0, 6.3); x.fill(); x.fillStyle = '#28495a'; x.beginPath(); x.arc(a, b, 2.5, 0, 6.3); x.fill(); });
    for (let j = 190; j < h - 180; j += 44) for (let i = 190 + ((j / 44) % 2 | 0) * 22; i < w - 180; i += 44) { x.fillStyle = 'rgba(150,62,46,0.55)'; x.beginPath(); x.arc(i, j, 7, 0, 6.3); x.fill(); }
    for (let j = 0; j < h; j += 3) { x.fillStyle = `rgba(0,0,0,${0.05 + 0.05 * (j % 6 ? 1 : 0)})`; x.fillRect(0, j, w, 1); } speck(x, r, 5200, w, h, '20,8,6', 0.03, 0.13, 5, 1); speck(x, r, 2200, w, h, '255,220,170', 0.02, 0.07, 4, 1);
    for (let k = 0; k < 9; k++) { const a = r() * w, b = r() * h, R = 40 + r() * 90, g = x.createRadialGradient(a, b, 2, a, b, R); g.addColorStop(0, 'rgba(30,12,8,0.16)'); g.addColorStop(1, 'rgba(30,12,8,0)'); x.fillStyle = g; x.fillRect(a - R, b - R, 2 * R, 2 * R); }
    x.fillStyle = '#d8c69a'; for (let j = 2; j < h; j += 9) { x.fillRect(0, j, 13, 4); x.fillRect(w - 13, j, 13, 4); } // fringe at the two ends
  });
}
function wallTex(kind) { // olive wallpaper with a diamond, a picture rail, panelled wood below
  return canvasTex(1024, 512, (x, w, h) => {
    const r = rng(kind === 'far' ? 5 : 6), top = 300;
    x.fillStyle = '#8b8659'; x.fillRect(0, 0, w, top); for (let i = 0; i < w; i += 64) { x.fillStyle = 'rgba(70,72,38,0.34)'; x.fillRect(i, 0, 32, top); x.fillStyle = 'rgba(224,212,150,0.28)'; x.fillRect(i + 32, 0, 2, top); x.fillRect(i - 2, 0, 2, top); }
    for (let j = 34, row = 0; j < top - 20; j += 46, row++) for (let i = (row % 2) * 32 + 16; i < w; i += 64) { x.save(); x.translate(i, j); x.fillStyle = 'rgba(226,212,150,0.5)'; x.beginPath(); x.moveTo(0, -15); x.quadraticCurveTo(3, -3, 11, 0); x.quadraticCurveTo(3, 3, 0, 15); x.quadraticCurveTo(-3, 3, -11, 0); x.quadraticCurveTo(-3, -3, 0, -15); x.fill(); x.fillStyle = 'rgba(94,52,34,0.6)'; x.beginPath(); x.arc(0, 0, 3, 0, 6.3); x.fill(); x.restore(); }
    speck(x, r, 1500, w, top, '40,34,14', 0.03, 0.09, 2, 3);
    const beam = (y, hh, c) => { x.fillStyle = c; x.fillRect(0, y, w, hh); x.fillStyle = 'rgba(255,214,150,0.4)'; x.fillRect(0, y, w, 2); x.fillStyle = 'rgba(0,0,0,0.42)'; x.fillRect(0, y + hh - 2, w, 2); const g = x.createLinearGradient(0, y + hh, 0, y + hh + 14); g.addColorStop(0, 'rgba(0,0,0,0.42)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, y + hh, w, 14); };
    x.fillStyle = '#80532f'; x.fillRect(0, top, w, h - top); beam(0, 20, '#54361f');
    for (let i = 0; i < 260; i++) { x.strokeStyle = `rgba(${r() < 0.5 ? '40,22,10' : '176,122,74'},${0.05 + r() * 0.13})`; x.lineWidth = 0.6 + r() * 1.6; const a = r() * w, b = top + r() * (h - top); x.beginPath(); x.moveTo(a, b); x.bezierCurveTo(a + 2, b + 20, a - 3, b + 40, a + 1, b + 60); x.stroke(); } // the grain
    for (let i = 10; i + 108 <= w; i += 126.75) { const y = top + 26, ph = h - top - 66, ed = (a, b, c, d, up) => { x.fillStyle = up ? 'rgba(255,206,142,0.42)' : 'rgba(0,0,0,0.46)'; x.fillRect(a, b, c, d); }; x.fillStyle = 'rgba(30,14,6,0.32)'; x.fillRect(i, y, 108, ph); ed(i, y, 108, 3, false); ed(i, y, 3, ph, false); ed(i, y + ph - 3, 108, 3, true); ed(i + 105, y, 3, ph, true); x.fillStyle = 'rgba(150,98,58,0.36)'; x.fillRect(i + 16, y + 16, 76, ph - 32); ed(i + 16, y + 16, 76, 3, true); ed(i + 16, y + 16, 3, ph - 32, true); ed(i + 16, y + ph - 19, 76, 3, false); ed(i + 89, y + 16, 3, ph - 32, false); }
    beam(top - 9, 17, '#8a5b36'); beam(h - 32, 32, '#43290f'); speck(x, r, 700, w, h, '20,12,6', 0.03, 0.12, 4, 2);
    if (kind === 'side') for (const [a, b, R] of [[150, 90, 70], [760, 70, 90]]) { const g = x.createRadialGradient(a, b, R * 0.3, a, b, R); g.addColorStop(0, 'rgba(70,46,12,0.18)'); g.addColorStop(0.85, 'rgba(70,46,12,0.24)'); g.addColorStop(1, 'rgba(70,46,12,0)'); x.fillStyle = g; x.fillRect(a - R, 20, 2 * R, b + R - 20); } // water came through once
  });
}
function staticTex() { return canvasTex(32, 32, (x, w, h) => { const r = rng(3); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const v = 90 + r() * 150 | 0; x.fillStyle = `rgb(${v * 0.7 | 0},${v * 0.9 | 0},${v})`; x.fillRect(i, j, 1, 1); } }, { nearest: true, repeat: [1, 1] }); }
function dartTex() {
  return canvasTex(128, 128, (x) => {
    x.fillStyle = '#111'; x.beginPath(); x.arc(64, 64, 62, 0, 6.3); x.fill();
    for (let i = 0; i < 20; i++) for (const [r0, r1, cA, cB] of [[8, 52, '#e7dcb0', '#1a1a1a'], [24, 28, '#c4302b', '#2f7a3a'], [40, 44, '#c4302b', '#2f7a3a']]) { x.fillStyle = i % 2 ? cA : cB; x.beginPath(); x.moveTo(64, 64); x.arc(64, 64, r1, i * 0.314 - 1.57, (i + 1) * 0.314 - 1.57); x.fill(); }
    x.fillStyle = '#c4302b'; x.beginPath(); x.arc(64, 64, 9, 0, 6.3); x.fill(); x.fillStyle = '#2f7a3a'; x.beginPath(); x.arc(64, 64, 4, 0, 6.3); x.fill();
  }, { nearest: true });
}
function signTex(txt, col) { return canvasTex(256, 64, (x, w, h) => { neonText(x, txt, w / 2, h / 2, 40, col, { font: 'system-ui' }); }); }
function placardTex(col, name, she) {
  return canvasTex(256, 192, (x, w, h) => {
    x.fillStyle = '#c9a56a'; x.fillRect(0, 0, w, h); x.strokeStyle = '#6a4a22'; x.lineWidth = 5; x.strokeRect(5, 5, w - 10, h - 10);
    x.fillStyle = col; x.fillRect(5, 5, w - 10, 32); x.fillStyle = '#fff'; x.font = '900 24px system-ui'; x.textAlign = 'center'; x.fillText(name.toUpperCase(), w / 2, 30);
    x.fillStyle = '#2a1a0a'; x.font = '900 52px system-ui'; x.fillText('CLOSED', w / 2, 110); x.font = '800 22px system-ui'; x.fillText(she ? '(she is out)' : '(he is out)', w / 2, 150);
  });
}

// a slatted plastic basket with the week's washing in it (sculpted once: a sleeve hangs out, a sock lies on top)
let WASH = null;
function heap(m, x, y, z, k) {
  if (!WASH) { const q = new Mesher(), f = new Field(), c = [0x3f6f9e, 0xb0503f, 0xd8cda6, 0x5a8a55, 0xe0dccf];
    f.ell(0, 0.27, 0, 0.15, 0.07, 0.15, { color: c[2] }).ell(-0.06, 0.33, 0.03, 0.095, 0.055, 0.075, { color: c[0], k: 0.012, rz: 0.3 }).ell(0.07, 0.32, -0.04, 0.085, 0.06, 0.08, { color: c[1], k: 0.012, rz: -0.4 }).ell(0.02, 0.355, 0.06, 0.07, 0.035, 0.05, { color: c[3], k: 0.01, ry: 0.6 });
    f.rope([[0.11, 0.33, 0.04], [0.17, 0.33, 0.07], [0.195, 0.24, 0.09], [0.2, 0.13, 0.1]], [0.04, 0.036, 0.033, 0.036], { color: c[0], k: 0.01 }).rope([[-0.03, 0.385, -0.02], [0.03, 0.4, -0.01], [0.07, 0.39, 0.035]], [0.022, 0.021, 0.017], { color: c[4], k: 0.006 });
    f.warp = (a, b, d) => 0.005 * Math.sin(a * 58 + d * 31) * Math.sin(d * 47 - b * 40); skin(q, f, { cell: 0.0165, reach: 0.05 });
    for (let r = 0; r < 4; r++) q.torus(0.148 + r * 0.011, 0.0075, { y: 0.035 + r * 0.078, rx: Math.PI / 2, color: 0xe9e4d6, grad: 0 }, 5, 24); for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283; q.rod([Math.sin(a) * 0.146, 0.02, Math.cos(a) * 0.146], [Math.sin(a) * 0.182, 0.275, Math.cos(a) * 0.182], 0.0065, { color: 0xded8c8, seg: 4, grad: 0.2 }); } q.cyl(0.146, 0.146, 0.012, 20, { y: 0.014, color: 0xc8c2b2 }); WASH = markShared(q.build()); }
  const g = WASH.clone(); g.deleteAttribute('uv'); const n0 = m.n; m.add(g, { x, y, z, sx: k, sy: k, sz: k, grad: 0 }); m.col.splice(n0 * 3, WASH.attributes.color.array.length, ...WASH.attributes.color.array);
}

export function buildBackroom(ctx) {
  const { ROOM, FLOOR, root } = ctx, R = ROOM, Y = (h) => FLOOR + h;
  const lit = (t) => soft({ map: t }), wallH = R.top, wy = FLOOR + wallH / 2;
  ctx.add(litPlane(2 * R.x, 2 * R.x), lit(once('floor', floorTex)), { rx: -Math.PI / 2, y: FLOOR });
  ctx.add(litPlane(4.4, 3.4), lit(once('rug', rugTex)), { rx: -Math.PI / 2, y: FLOOR + 0.003, z: -0.2 });
  const far = lit(once('far', () => wallTex('far'))), side = lit(once('side', () => wallTex('side')));
  ctx.add(litPlane(2 * R.x, wallH, 0.16), far, { y: wy, z: R.zFar }); ctx.add(litPlane(2 * R.x, wallH, 0.16), side, { y: wy, x: R.x, ry: -Math.PI / 2 });
  ctx.add(litPlane(2 * R.x, wallH, 0.16), side, { y: wy, x: -R.x, ry: Math.PI / 2 }); ctx.add(litPlane(2 * R.x, wallH, 0.16), far, { y: wy, z: R.zNear, ry: Math.PI });
  // the soft dark under things: the table's own shape on the rug, and a patch under each piece of furniture (two draws)
  { const t = canvasTex(256, 256, (x, w) => { x.filter = 'blur(13px)'; x.fillStyle = 'rgba(6,3,8,0.82)'; const a = w * 0.5 * 0.62 / 1.5, b = w * 0.5 * 1.16 / 1.5; x.fillRect(w / 2 - a, w / 2 - b, 2 * a, 2 * b); x.fillRect(w / 2 - b, w / 2 - a, 2 * b, 2 * a); x.filter = 'none'; });
    const s = ctx.add(new THREE.PlaneGeometry(3, 3), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }), { rx: -Math.PI / 2, y: FLOOR + 0.005 }); s.renderOrder = -2;
    const m = new Mesher(), dot = canvasTex(64, 64, (x) => { const g = x.createRadialGradient(32, 32, 6, 32, 32, 32); g.addColorStop(0, 'rgba(6,3,6,0.8)'); g.addColorStop(0.55, 'rgba(6,3,6,0.42)'); g.addColorStop(1, 'rgba(6,3,6,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
    for (const [x, z, w, d] of [[2.2, -1.55, 0.95, 0.9], [-2.05, -2.0, 0.95, 0.85], [-2.35, -0.95, 1.25, 1.8], [-2.2, -2.35, 1.2, 0.85], [-1.95, 2.47, 0.95, 0.95], [-2.55, 2.47, 0.95, 0.95], [-2.45, 1.2, 0.95, 1.0], [-2.5, 1.85, 0.8, 0.8], [-2.1, 0.8, 0.55, 0.55], [2.3, 0.6, 0.36, 0.36], [2.45, 2.35, 0.85, 0.7], [2.0, 2.4, 0.95, 0.85], [2.5, 1.85, 0.5, 0.5], [-2.6, 0.18, 0.5, 0.5], [-1.6, -2.7, 0.5, 0.3], [-2.15, 0.42, 0.13, 0.13], [-2.03, 0.5, 0.13, 0.13], [-2.2, 0.62, 0.2, 0.14]]) m.plane(w * 1.25, d * 1.25, { x, y: 0, z, rx: -Math.PI / 2, grad: 0 });
    const q = ctx.add(m.build(), new THREE.MeshBasicMaterial({ map: dot, transparent: true, depthWrite: false }), { y: FLOOR + 0.0065 }); q.renderOrder = -1; }

  // ---- the mini fridge in the far-right corner, with the cat on top
  const fx = 2.2, fz = -1.55;
  { const m = new Cozy();
    m.box(0.56, 0.82, 0.52, { x: fx, y: Y(0.41), z: fz, color: 0xcfc7a8, color2: 0xe2dcc0, ry: -0.35 });
    m.box(0.03, 0.3, 0.03, { x: fx - 0.2, y: Y(0.5), z: fz + 0.24, color: 0x3a3a3a, ry: -0.35 });
    m.box(0.12, 0.1, 0.004, { x: fx - 0.05, y: Y(0.6), z: fz + 0.265, color: 0xffe36a, ry: -0.35, grad: 0 });
    root.add(new THREE.Mesh(m.build(), flat())); }
  const cat = new THREE.Group(); cat.position.set(fx, Y(0.84), fz); cat.rotation.y = Math.atan2(-fx, -fz) + 0.2; root.add(cat);
  const orange = 0xe08a3a, cream = 0xf3d9a8;
  { const m = new Cozy();
    m.sphere(0.13, { y: 0.11, z: -0.03, sx: 0.9, sy: 0.95, sz: 1.35, color: orange, color2: 0xf2a85a }, 8, 6);
    for (const sx of [-1, 1]) m.sphere(0.04, { x: sx * 0.06, y: 0.03, z: 0.1, sy: 0.7, sz: 1.3, color: cream }, 6, 4);
    for (let k = 0; k < 3; k++) m.box(0.1, 0.012, 0.02, { y: 0.17 + k * 0.0, x: 0, z: -0.12 + k * 0.08, color: 0x9a5520, grad: 0 }); // stripes
    cat.add(new THREE.Mesh(m.build(), flat())); }
  const tail = new THREE.Group(); tail.position.set(0.02, 0.06, -0.22); cat.add(tail);
  { const m = new Cozy(); for (let k = 0; k < 5; k++) m.sphere(0.03 - k * 0.002, { x: Math.sin(k * 0.55) * 0.05, y: k * 0.045, z: -k * 0.02, color: k > 3 ? 0x5a3a1a : orange, grad: 0 }, 6, 4); tail.add(new THREE.Mesh(m.build(), flat())); }
  const catHead = new THREE.Group(); catHead.position.set(0, 0.25, 0.1); cat.add(catHead);
  const earL = new THREE.Group(), earR = new THREE.Group();
  { const m = new Cozy(); m.sphere(0.095, { color: orange, color2: 0xf2a85a, grad: 0.1 }, 8, 6); m.sphere(0.035, { y: -0.03, z: 0.085, sy: 0.7, color: cream, grad: 0 }, 6, 4); m.sphere(0.012, { y: -0.01, z: 0.115, color: 0xd96a7a, grad: 0 }, 4, 3);
    for (let k = -1; k <= 1; k++) m.box(0.012, 0.05, 0.012, { x: k * 0.03, y: 0.075, z: 0.05, color: 0x9a5520, grad: 0 });
    catHead.add(new THREE.Mesh(m.build(), flat())); }
  for (const [g, sx] of [[earL, -1], [earR, 1]]) { g.position.set(sx * 0.06, 0.075, 0.0); const m = new Cozy(); m.cone(0.04, 0.09, 4, { y: 0.04, color: orange, color2: 0xf2a85a, grad: 0.1 }); m.cone(0.022, 0.05, 4, { y: 0.03, z: 0.016, color: 0xd96a7a, grad: 0 }); g.add(new THREE.Mesh(m.build(), flat())); catHead.add(g); }
  ctx.eyes(catHead, [[-0.04, 0.02, 0.075, 0.03], [0.04, 0.02, 0.075, 0.03]], { white: 0xc8f26a, pupil: 0x0a0a0a, pw: 0.16, ph: 0.82, head: catHead, turn: 0.55 });
  ctx.rattle(earL, { ax: 'z', amp: 0.5, freq: 26, decay: 6 }); ctx.rattle(earR, { ax: 'z', amp: 0.5, freq: 24, decay: 6 });
  // the cat startles on a goal: a hop on anyone's, and a bolt (off the fridge, behind it, gone for a few seconds, then back up) when the goal is on him
  const home = cat.position.clone(), homeYaw = cat.rotation.y, hideAt = new THREE.Vector3(fx + 0.4, FLOOR + 0.02, fz - 0.95);
  const cs = { mode: 'sit', t: 0, dur: 1, arc: 0, wait: 0, puff: 0, from: new THREE.Vector3(), to: new THREE.Vector3(), fy: 0, ty: 0, n: 0 };
  const goTo = (mode, to, dur, arc, yaw) => { cs.mode = mode; cs.t = 0; cs.dur = dur; cs.arc = arc; cs.from.copy(cat.position); cs.to.copy(to); cs.fy = cat.rotation.y; cs.ty = yaw; cat.visible = true; };
  ctx.ticker((T, dt, G, events) => {
    tail.rotation.z = Math.sin(T * 2.1) * 0.5 * (1 - cs.puff * 0.8); tail.rotation.x = Math.sin(T * 1.3) * 0.2 + cs.puff * 0.5;
    for (const e of events) {
      if (e.type !== 'goal' || cs.mode !== 'sit') continue;
      cs.puff = 1; cs.n++;
      if (e.against === (ctx.viewer || 0)) { const dx = hideAt.x - cat.position.x, dz = hideAt.z - cat.position.z; goTo('bolt', hideAt, 0.5, 0.35, Math.atan2(dx, dz)); }
      else goTo('hop', home, 0.42, 0.2, homeYaw);
    }
    cs.puff = Math.max(0, cs.puff - dt * 0.6); tail.scale.setScalar(1 + 0.9 * cs.puff); catHead.scale.setScalar(1 + 0.08 * cs.puff);
    if (cs.mode === 'sit') return;
    cs.t += dt;
    if (cs.mode === 'away') { if (cs.t > cs.dur) goTo('back', home, 0.75, 0.55, homeYaw); return; }
    const u = Math.min(1, cs.t / cs.dur), e = u * u * (3 - 2 * u), k = cs.mode === 'bolt' ? u : e;
    cat.position.set(cs.from.x + (cs.to.x - cs.from.x) * k, cs.from.y + (cs.to.y - cs.from.y) * k + cs.arc * 4 * u * (1 - u), cs.from.z + (cs.to.z - cs.from.z) * k);
    let d = cs.ty - cs.fy; d = Math.atan2(Math.sin(d), Math.cos(d)); cat.rotation.y = cs.fy + d * Math.min(1, u * 3);
    cat.rotation.x = cs.mode === 'hop' ? -0.35 * Math.sin(Math.PI * u) : cs.mode === 'bolt' ? 0.3 * Math.sin(Math.PI * u) : 0;
    if (u >= 1) {
      if (cs.mode === 'bolt') { cs.mode = 'away'; cs.t = 0; cs.dur = 3.5 + (cs.n % 3) * 0.8; cat.visible = false; }
      else { cs.mode = 'sit'; cat.position.copy(home); cat.rotation.set(0, homeYaw, 0); }
    }
  });

  // ---- CRT on a cart, far-left
  const tvx = -2.05, tvz = -2.0;
  const tvScreen = staticTex();
  { const m = new Cozy();
    for (const [lx, lz] of [[-0.24, -0.2], [0.24, -0.2], [-0.24, 0.2], [0.24, 0.2]]) m.box(0.035, 0.7, 0.035, { x: tvx + lx, y: Y(0.35), z: tvz + lz, color: 0x8a8f99 });
    m.box(0.56, 0.03, 0.46, { x: tvx, y: Y(0.7), z: tvz, color: 0x6a6f79, grad: 0 }); m.box(0.56, 0.03, 0.46, { x: tvx, y: Y(0.32), z: tvz, color: 0x6a6f79, grad: 0 });
    m.box(0.46, 0.08, 0.34, { x: tvx, y: Y(0.37), z: tvz, color: 0x33353c }); // VCR
    m.box(0.52, 0.44, 0.46, { x: tvx, y: Y(0.94), z: tvz, color: 0x4b4b55, color2: 0x62626e });
    m.box(0.3, 0.34, 0.3, { x: tvx, y: Y(0.92), z: tvz - 0.34, color: 0x3d3d46 });
    root.add(new THREE.Mesh(m.build(), flat())); }
  const screen = ctx.panel(tvScreen, 0.4, 0.32, { basic: true, x: tvx, y: Y(0.95), z: tvz + 0.235 }); screen.rotation.y = 0.0;
  // on a goal the static gives way for a moment to a card: who scored, who lost a life and how many they have left
  const card = canvasTex(160, 128, (x, w, h) => { x.fillStyle = '#0b1a55'; x.fillRect(0, 0, w, h); }), cardX = card.image.getContext('2d');
  let cardT = 0;
  const drawCard = (e, G) => {
    const x = cardX, w = 160, h = 128, vic = G.players[e.against], sc = e.scorer >= 0 ? G.players[e.scorer] : null, own = e.own ?? e.scorer === e.against;
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#16308f'); g.addColorStop(1, '#070d33'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = `900 ${own ? 27 : 36}px system-ui, Arial Black, sans-serif`; x.fillStyle = '#e8321e'; x.fillText(own ? 'OWN GOAL' : 'GOAL!', w / 2 + 2, 30 + 2); x.fillStyle = '#ffe14a'; x.fillText(own ? 'OWN GOAL' : 'GOAL!', w / 2, 30);
    x.font = '800 19px system-ui, sans-serif'; x.fillStyle = sc && !own ? sc.color : '#cfd6ff'; x.fillText(sc && !own ? sc.name.toUpperCase() : own ? vic.name.toUpperCase() : 'NOBODY', w / 2, 64);
    x.font = '700 14px system-ui, sans-serif'; x.fillStyle = '#9fb0ff'; x.fillText(own ? 'oops' : e.revenge ? 'gets revenge on' : e.banks > 0 ? 'off the wall, on' : 'scores on', w / 2, 82);
    x.font = '800 19px system-ui, sans-serif'; x.fillStyle = vic.color; x.fillText(own ? 'minus one' : vic.name.toUpperCase(), w / 2, 106);
    x.fillStyle = 'rgba(0,0,0,0.28)'; for (let yy = 0; yy < h; yy += 3) x.fillRect(0, yy, w, 1);
    card.needsUpdate = true;
  };
  ctx.ticker((T, dt, G, events) => {
    for (const e of events) if (e.type === 'goal') { drawCard(e, G); cardT = 1.9; }
    if (cardT > 0) { cardT -= dt; if (screen.material.map !== card) screen.material.map = card; screen.material.color.setScalar(0.8); return; }
    if (screen.material.map !== tvScreen) screen.material.map = tvScreen;
    tvScreen.offset.y = (T * 2.7) % 1; tvScreen.offset.x = Math.sin(T * 9) * 0.02; screen.material.color.setScalar(0.62 + 0.25 * Math.sin(T * 31) * Math.sin(T * 4.7));
  });
  ctx.rattle(screen, { ax: 'py', amp: 0.004, freq: 50, decay: 9 });

  // ---- couch on the left wall
  { const m = new Cozy(), cz = -0.95, cx = -2.4;
    m.box(0.8, 0.28, 1.3, { x: cx, y: Y(0.2), z: cz, color: 0x7a4a2a, color2: 0x9a6a3a });
    m.box(0.22, 0.5, 1.3, { x: cx - 0.3, y: Y(0.5), z: cz, color: 0x6a3f24 });
    for (const sz of [-1, 1]) { m.box(0.8, 0.36, 0.14, { x: cx, y: Y(0.3), z: cz + sz * 0.68, color: 0x6a3f24 }); }
    m.box(0.5, 0.1, 0.55, { x: cx + 0.06, y: Y(0.39), z: cz - 0.3, color: 0x8a5a34 }); m.box(0.5, 0.1, 0.55, { x: cx + 0.06, y: Y(0.39), z: cz + 0.3, color: 0x8a5a34 });
    m.box(0.16, 0.16, 0.04, { x: cx + 0.05, y: Y(0.55), z: cz - 0.42, rz: 0.5, color: 0x3a8a8a, grad: 0 }); // a cushion
    root.add(new THREE.Mesh(m.build(), flat())); }

  // ---- shelf of paint cans on the far wall, left of Big Dom
  const shelf = new THREE.Group(); shelf.position.set(-1.0, Y(0.6), R.zFar + 0.12); root.add(shelf);
  { const m = new Cozy(); m.box(0.9, 0.03, 0.24, { grad: 0 }); m.box(0.03, 0.1, 0.2, { x: -0.38, y: -0.07, color: 0x3a3a40 }); m.box(0.03, 0.1, 0.2, { x: 0.38, y: -0.07, color: 0x3a3a40 }); shelf.add(new THREE.Mesh(m.build(), flat({ color: 0xb88a52 }))); }
  [[-0.3, 0xb23a2a], [-0.1, 0x3a7a4a], [0.1, 0xd0a030], [0.3, 0x3a5aa0]].forEach(([x, c], i) => {
    const can = new THREE.Group(); can.position.set(x, 0.1, 0); shelf.add(can);
    const m = new Cozy(); m.cyl(0.065, 0.065, 0.16, 8, { color: 0xc8ccd6, grad: 0.1 }); m.cyl(0.067, 0.067, 0.07, 8, { y: 0.0, color: c, grad: 0 }); can.add(new THREE.Mesh(m.build(), flat()));
    ctx.rattle(can, { ax: 'z', amp: 0.28, freq: 22 + i * 3, decay: 5 }); });
  ctx.rattle(shelf, { ax: 'z', amp: 0.02, freq: 18, decay: 4 });

  // ---- dartboard and a neon OPEN sign on the far wall
  const dart = ctx.panel(dartTex(), 0.46, 0.46, { basic: false, x: 0.98, y: Y(0.78), z: R.zFar + 0.012, transparent: true });
  ctx.rattle(dart, { ax: 'z', amp: 0.09, freq: 17, decay: 3.2 });
  const open = ctx.panel(signTex('OPEN', '#ff4a3a'), 0.5, 0.125, { basic: true, transparent: true, x: -1.0, y: Y(0.95), z: R.zFar + 0.012 }); open.material.blending = THREE.AdditiveBlending;
  let flick = 0;
  ctx.ticker((T, dt, G, events) => { for (const e of events) if (e.type === 'goal' || ((e.type === 'hit' || e.type === 'rail') && (e.strength ?? 0) > 4.5)) flick = 1; flick = Math.max(0, flick - dt * 2); open.material.opacity = flick > 0.02 ? (Math.sin(T * 55) > 0 ? 1 : 0.2) : 0.85 + 0.15 * Math.sin(T * 2.3); });

  // ---- boxes, a water heater, a laundry basket
  const boxes = new THREE.Group(); boxes.position.set(-2.3, FLOOR, -2.35); root.add(boxes);
  { const m = new Cozy(); m.box(0.55, 0.4, 0.45, { y: 0.2, color: 0xb08a58, color2: 0xc8a06a }); m.box(0.5, 0.36, 0.42, { x: 0.05, y: 0.58, z: 0.0, ry: 0.2, color: 0xa88050 }); m.box(0.4, 0.3, 0.36, { x: 0.58, y: 0.15, z: 0.1, ry: -0.2, color: 0xb89260 });
    m.box(0.12, 0.002, 0.45, { x: 0, y: 0.402, color: 0xd8c8a0, grad: 0 }); m.box(0.55, 0.3, 0.45, { x: 0, y: 0.97, z: 0.0, ry: -0.1, color: 0xb08a58 }); boxes.add(new THREE.Mesh(m.build(), flat())); }
  ctx.rattle(boxes, { ax: 'z', amp: 0.03, freq: 15, decay: 4 });
  { const m = new Cozy();
    heap(m, -2.1, Y(0.0), 0.8, 1);
    m.cyl(0.1, 0.09, 0.17, 8, { x: 2.3, y: Y(0.085), z: 0.6, color: 0x3a7a8a }); m.cyl(0.11, 0.11, 0.02, 8, { x: 2.3, y: Y(0.17), z: 0.6, color: 0x2a5a6a, grad: 0 });
    root.add(new THREE.Mesh(m.build(), flat())); }

  // ---- the rest of the room (online, friends stand on the other three sides and face these walls).
  // A basement has a way down, the laundry, the heating; nothing here is near the table, and the
  // part of the room seat 0 sees is as it was.
  // the stairs down into the room, along the right wall at the near end, going up into the dark
  { const m = new Cozy(), n = 9, x0 = 2.02, x1 = 2.78, z0 = 1.3, z1 = 2.78, rise = 2.3 / (n + 1), run = (z1 - z0) / n;
    for (let k = 0; k < n; k++) m.box(x1 - x0 - 0.04, 0.045, run + 0.03, { x: (x0 + x1) / 2, y: Y((k + 1) * rise), z: z0 + (k + 0.5) * run, color: 0x8a6440, color2: 0xa07a50, grad: 0.1 });
    for (const x of [x0, x1]) m.rod([x, Y(-0.02), z0 - 0.06], [x, Y(2.3), z1 + 0.04], 0.04, { color: 0x6a4a2c, seg: 4 });
    // the handrail on the room side, on three posts
    for (const k of [0, 4, 8]) m.rod([x0 - 0.04, Y((k + 1) * rise), z0 + (k + 0.5) * run], [x0 - 0.04, Y((k + 1) * rise + 0.85), z0 + (k + 0.5) * run], 0.018, { color: 0x7a5636, seg: 5 });
    m.rod([x0 - 0.04, Y(rise + 0.85), z0 + 0.5 * run], [x0 - 0.04, Y(9 * rise + 0.85), z0 + 8.5 * run], 0.022, { color: 0x9a7048, seg: 6 });
    // under the stairs: a box of Christmas stuff and a mop bucket
    m.box(0.5, 0.34, 0.4, { x: 2.45, y: Y(0.17), z: 2.35, ry: 0.15, color: 0xb08a58, color2: 0xc8a06a });
    m.box(0.12, 0.002, 0.4, { x: 2.45, y: Y(0.342), z: 2.35, ry: 0.15, color: 0x3a8a3a, grad: 0 });
    m.cyl(0.15, 0.13, 0.26, 8, { x: 2.5, y: Y(0.13), z: 1.85, color: 0xd8c020 }); m.rod([2.5, Y(0.2), 1.85], [2.38, Y(1.0), 1.72], 0.015, { color: 0xb8b0a0, seg: 4 });
    root.add(new THREE.Mesh(m.build(), flat())); }
  // light from upstairs, spilling down the top steps
  { const glow = ctx.panel(canvasTex(32, 64, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,214,150,0.75)'); g.addColorStop(1, 'rgba(255,214,150,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }), 0.76, 0.9, { basic: true, transparent: true, double: true, x: 2.4, y: Y(1.95), z: 2.62 });
    glow.rotation.x = -0.9; glow.material.blending = THREE.AdditiveBlending; }
  // a retro poster on the right wall, beside the stairs
  { const tex = canvasTex(96, 128, (x, w, h) => {
      x.fillStyle = '#1d2c5a'; x.fillRect(0, 0, w, h); x.fillStyle = '#f2c230'; x.fillRect(4, 4, w - 8, 22);
      x.fillStyle = '#1d2c5a'; x.font = '900 15px system-ui, sans-serif'; x.textAlign = 'center'; x.fillText('AIR HOCKEY', w / 2, 20);
      x.fillStyle = '#e8e4d8'; x.beginPath(); x.ellipse(w / 2, 74, 32, 22, 0, 0, 6.3); x.fill(); x.fillStyle = '#d9363e'; x.beginPath(); x.arc(w / 2 - 10, 72, 8, 0, 6.3); x.fill(); x.fillStyle = '#222'; x.beginPath(); x.arc(w / 2 + 12, 78, 5, 0, 6.3); x.fill();
      x.fillStyle = '#f2c230'; x.font = '800 13px system-ui, sans-serif'; x.fillText("CHAMPS '98", w / 2, 116);
    }, { nearest: true });
    ctx.panel(tex, 0.42, 0.56, { x: R.x - 0.012, y: Y(1.35), z: 0.85, ry: -Math.PI / 2 }); }
  // the laundry in the near-left corner (behind the side seats' cameras, so it never looms at a
  // screen's edge): a washer and a dryer with a basket on top
  { const m = new Cozy(), z = R.zNear - 0.33;
    for (const [x, c] of [[-1.95, 0xdcd8cc], [-2.55, 0xd0ccc0]]) {
      m.box(0.58, 0.86, 0.6, { x, y: Y(0.43), z, color: c, color2: 0xeae6da });
      m.box(0.56, 0.1, 0.02, { x, y: Y(0.8), z: z - 0.305, color: 0x9a968c, grad: 0 }); // the control strip
      for (let k = 0; k < 3; k++) m.cyl(0.018, 0.018, 0.02, 8, { x: x - 0.17 + k * 0.08, y: Y(0.8), z: z - 0.32, rx: Math.PI / 2, color: 0x3a3a40, grad: 0 });
    }
    m.cyl(0.2, 0.2, 0.03, 16, { x: -1.95, y: Y(0.45), z: z - 0.3, rx: Math.PI / 2, color: 0x8a96a8, grad: 0 }); m.cyl(0.15, 0.15, 0.035, 16, { x: -1.95, y: Y(0.45), z: z - 0.305, rx: Math.PI / 2, color: 0x3a5a78, grad: 0 }); // the washer's round door
    m.box(0.34, 0.2, 0.02, { x: -2.55, y: Y(0.5), z: z - 0.305, color: 0xb8b4a8, grad: 0 }); // the dryer's door
    heap(m, -2.5, Y(0.86), z, 0.85);
    m.box(0.2, 0.22, 0.12, { x: -1.85, y: Y(0.97), z: z + 0.05, ry: 0.2, color: 0xe2a030 }); // a box of soap
    root.add(new THREE.Mesh(m.build(), flat())); }
  // a small high window on the near wall: night outside, the moon's light on the sill
  { const tex = canvasTex(64, 32, (x, w, h) => { x.fillStyle = '#16264a'; x.fillRect(0, 0, w, h); x.fillStyle = '#d8e4ff'; x.beginPath(); x.arc(46, 11, 5, 0, 6.3); x.fill(); x.fillStyle = 'rgba(160,190,255,0.25)'; for (let i = 0; i < 6; i++) x.fillRect((i * 11) % w, 3 + (i * 7) % 20, 1, 1); x.fillStyle = '#2a3a1a'; for (let i = 0; i < w; i += 3) x.fillRect(i, h - 5 - ((i * 7) % 4), 3, 6); }, { nearest: true });
    ctx.panel(tex, 0.62, 0.3, { basic: true, x: 0.45, y: Y(1.85), z: R.zNear - 0.012, ry: Math.PI });
    const m = new Cozy(); m.box(0.7, 0.04, 0.06, { x: 0.45, y: Y(1.68), z: R.zNear - 0.03, color: 0x7a5434 }); m.box(0.7, 0.04, 0.04, { x: 0.45, y: Y(2.02), z: R.zNear - 0.02, color: 0x7a5434 }); m.box(0.03, 0.3, 0.03, { x: 0.45, y: Y(1.85), z: R.zNear - 0.02, color: 0x7a5434 });
    root.add(new THREE.Mesh(m.build(), flat())); }
  // a pegboard of tools on the near wall, left of the window
  { const m = new Cozy(), zw = R.zNear - 0.02, cx = -0.55;
    m.box(1.0, 0.55, 0.03, { x: cx, y: Y(1.6), z: zw, color: 0xb8925a, grad: 0 });
    m.box(0.04, 0.32, 0.03, { x: cx - 0.32, y: Y(1.6), z: zw - 0.03, color: 0x8a5a2a, grad: 0 }); m.box(0.14, 0.05, 0.04, { x: cx - 0.32, y: Y(1.77), z: zw - 0.03, color: 0x6a6e78, grad: 0 }); // a hammer
    m.box(0.035, 0.3, 0.02, { x: cx - 0.1, y: Y(1.58), z: zw - 0.03, rz: 0.3, color: 0x8a8e98, grad: 0 }); // a wrench
    m.torus(0.08, 0.018, { x: cx + 0.14, y: Y(1.62), z: zw - 0.03, color: 0xd8b21c, grad: 0 }, 5, 12); // a coil of tape
    m.box(0.05, 0.2, 0.03, { x: cx + 0.36, y: Y(1.54), z: zw - 0.03, color: 0xd9363e, grad: 0 }); m.box(0.03, 0.12, 0.02, { x: cx + 0.36, y: Y(1.7), z: zw - 0.03, color: 0x8a8e98, grad: 0 }); // a screwdriver
    root.add(new THREE.Mesh(m.build(), flat())); }
  // a beanbag under the high end of the stairs
  { const m = new Cozy(); m.sphere(0.32, { x: 2.0, y: Y(0.18), z: 2.4, sy: 0.55, color: 0x3f8a4a, color2: 0x56a862 }, 10, 7); m.sphere(0.18, { x: 2.08, y: Y(0.34), z: 2.55, sy: 0.6, color: 0x3f8a4a }, 8, 5); root.add(new THREE.Mesh(m.build(), flat())); }
  // the heating, along the left wall at the near end (seat 0 never sees it): a furnace with its duct and a water heater
  { const m = new Cozy(), fz = 1.2;
    m.box(0.55, 1.15, 0.6, { x: -2.45, y: Y(0.575), z: fz, color: 0x5a6a62, color2: 0x6e8076 });
    for (let k = 0; k < 5; k++) m.box(0.02, 0.025, 0.36, { x: -2.17, y: Y(0.25 + k * 0.05), z: fz, color: 0x2e3632, grad: 0 }); // its grille
    m.box(0.02, 0.1, 0.12, { x: -2.17, y: Y(0.85), z: fz - 0.15, color: 0xd9a020, grad: 0 }); // a warning sticker
    m.box(0.32, 1.2, 0.32, { x: -2.5, y: Y(1.75), z: fz, color: 0xa8acb0, grad: 0.1 }); // the duct up into the dark
    m.cyl(0.24, 0.24, 1.3, 12, { x: -2.5, y: Y(0.65), z: 1.85, color: 0xd6d2c6, color2: 0xe6e2d6 }); m.cyl(0.25, 0.25, 0.06, 12, { x: -2.5, y: Y(1.32), z: 1.85, color: 0x9a968c });
    for (const dx of [-0.08, 0.08]) m.rod([-2.5 + dx, Y(1.32), 1.85], [-2.5 + dx, Y(2.3), 1.85], 0.022, { color: 0xb87333, seg: 5 }); // copper pipes
    root.add(new THREE.Mesh(m.build(), flat())); }

  // ---- dressing (15 Dec, 'the place even better'): everything here is on the walls or in the corners, none of it near
  // the table, nothing hangs over it, nothing is a light. Static props are one mesh; glowing things are one basic mesh.
  { const m = new Cozy(), PI = Math.PI;
    // a window on the left wall with a night view, a frame, a sill and mustard curtains
    const wz = -1.55, wy = Y(1.4), wx = -R.x;
    m.box(0.05, 0.05, 0.9, { x: wx + 0.03, y: wy + 0.3, z: wz, color: 0x7a5434, grad: 0 }); m.box(0.05, 0.05, 0.9, { x: wx + 0.03, y: wy - 0.3, z: wz, color: 0x7a5434, grad: 0 });
    for (const dz of [-0.43, 0, 0.43]) m.box(0.05, 0.6, 0.04, { x: wx + 0.03, y: wy, z: wz + dz, color: 0x7a5434, grad: 0 });
    m.box(0.12, 0.035, 1.0, { x: wx + 0.06, y: wy - 0.34, z: wz, color: 0x8a6440, grad: 0 }); // sill
    m.rod([wx + 0.07, wy + 0.4, wz - 0.62], [wx + 0.07, wy + 0.4, wz + 0.62], 0.014, { color: 0x3a3a40, seg: 5 }); // the curtain rod
    for (const sz of [-1, 1]) { m.box(0.05, 0.66, 0.2, { x: wx + 0.07, y: wy - 0.0, z: wz + sz * 0.5, color: 0xc08a2a, color2: 0xd8a640, grad: 0.1 }); m.box(0.045, 0.66, 0.06, { x: wx + 0.075, y: wy - 0.0, z: wz + sz * 0.46, color: 0xa87420, grad: 0 }); }
    // a skateboard leaning in the far wall, between the cart and the shelf
    m.box(0.2, 0.8, 0.018, { x: -1.6, y: Y(0.4), z: R.zFar + 0.1, rx: -0.14, color: 0x3a8a8a, color2: 0xe8c040, grad: 0 });
    for (const dy of [0.12, 0.58]) for (const dx of [-0.07, 0.07]) m.cyl(0.03, 0.03, 0.025, 8, { x: -1.6 + dx, y: Y(dy), z: R.zFar + 0.14 - (dy - 0.1) * 0.14, rz: PI / 2, rx: -0.14, color: 0xf0e8d0, grad: 0 });
    // three tapes stacked on the CRT, and a marker tray under the whiteboard
    for (const [k, c] of [[0, 0xc03a3a], [1, 0x3a6ab0], [2, 0xd8c040]]) m.box(0.2, 0.026, 0.11, { x: tvx + 0.05 - k * 0.01, y: Y(1.18 + k * 0.027), z: tvz + 0.02, ry: 0.2 - k * 0.18, color: c, grad: 0 });
    m.box(1.2, 0.03, 0.07, { x: 1.98, y: Y(0.28), z: R.zFar + 0.05, color: 0x6a6e78, grad: 0 }); for (const [k, c] of [[-0.3, 0xd9363e], [-0.12, 0x2a4aa0], [0.1, 0x3a8a4a]]) m.rod([1.98 + k - 0.05, Y(0.305), R.zFar + 0.06], [1.98 + k + 0.05, Y(0.305), R.zFar + 0.06], 0.011, { color: c, grad: 0, seg: 5 });
    // on the couch: a pizza box with a slice out; on the floor beside it: soda cans, one on its side
    m.box(0.34, 0.04, 0.34, { x: -2.36, y: Y(0.47), z: -0.3, ry: 0.35, color: 0xd8b878, color2: 0xe6c88a, grad: 0 }); m.box(0.18, 0.012, 0.18, { x: -2.34, y: Y(0.495), z: -0.3, ry: 0.35, color: 0xd9a030, grad: 0 }); m.cyl(0.018, 0.018, 0.004, 8, { x: -2.3, y: Y(0.503), z: -0.27, color: 0xb83a2a, grad: 0 });
    for (const [cx, cz, col, lie] of [[-2.15, 0.42, 0xd04a3a, 0], [-2.03, 0.5, 0x3a6ab0, 0], [-2.2, 0.62, 0xc8ccd6, 1]]) {
      if (lie) m.cyl(0.032, 0.032, 0.115, 8, { x: cx, y: FLOOR + 0.032, z: cz, rz: PI / 2, ry: 0.6, color: col, grad: 0.1 }); else m.cyl(0.032, 0.032, 0.115, 8, { x: cx, y: FLOOR + 0.0575, z: cz, color: col, grad: 0.1 });
    }
    // a potted fern by the couch, at the left edge: pot, and leaves fanning out of it
    { const px = -2.6, pz = 0.18;
      m.cyl(0.12, 0.09, 0.2, 9, { x: px, y: FLOOR + 0.1, z: pz, color: 0xb2623a, color2: 0xc8764a }); m.cyl(0.125, 0.125, 0.03, 9, { x: px, y: FLOOR + 0.2, z: pz, color: 0x8a4a2a, grad: 0 });
      for (let k = 0; k < 17; k++) { const a = k * 2.4, up = 0.95 - (k % 4) * 0.2, L = 0.42 + (k % 3) * 0.07, wd = 0.034 + (k % 2) * 0.008, ca = Math.cos(a), sa = Math.sin(a); // long leaves that rise and fall over, folded down the middle
        sheet(m, 7, 2, (u, v) => { const r = 0.03 + L * (u * (1 - 0.35 * up) + 0.1 * u * u), h = L * up * 1.35 * (u - 0.62 * u * u) * 1.25, w = wd * Math.sin(Math.min(1, u * 0.94 + 0.06) * PI) ** 0.7 * (v * 2 - 1), q = Math.abs(v * 2 - 1) * wd * 0.35; return [px + ca * r - sa * w, FLOOR + 0.2 + h - q, pz + sa * r + ca * w]; }, Object.assign((u, v) => (v === 0.5 ? 0x86c06a : k % 2 ? 0x3c8f45 : 0x2f7a3c), { k: (u) => 0.55 + 0.6 * u }), true); }
    }
    // bunting on the side walls: a rope in swags, a pennant every quarter metre, in the four seats' colours (muted)
    const flagCols = [0x3d6fd6, 0xd9363e, 0xe89a30, 0xe8cc40];
    for (const [wxs, ry, z0, z1] of [[-R.x + 0.04, PI / 2, -0.72, 1.0], [R.x - 0.04, PI / 2, -2.7, 0.95]]) { // (the left one starts past the window)
      const n = Math.round((z1 - z0) / 0.9), seg = (z1 - z0) / n; let fi = 0;
      for (let k = 0; k < n; k++) {
        const za = z0 + k * seg, zb = za + seg, ya = Y(1.86), prev = [wxs, ya, za];
        m.sphere(0.014, { x: wxs, y: ya, z: za, color: 0x5a4a38, grad: 0 }, 4, 3);
        for (let i = 1; i <= 12; i++) {
          const u = i / 12, cur = [wxs, ya - 0.17 * 4 * u * (1 - u), za + seg * u];
          m.rod(prev, cur, 0.005, { color: 0x3a2e22, grad: 0, seg: 3 });
          if (i % 2 === 1 && i < 12) m.cyl(0.095, 0.095, 0.006, 3, { x: wxs + (wxs < 0 ? 0.004 : -0.004), y: cur[1] - 0.05, z: cur[2], rx: PI / 2, ry: ry, color: flagCols[fi++ % 4], grad: 0 });
          prev[0] = cur[0]; prev[1] = cur[1]; prev[2] = cur[2];
        }
      }
    }
    root.add(new THREE.Mesh(m.build(), flat())); }
  // string lights along the far and near walls under the ceiling: bulbs on a sagging wire (unlit colour, a little under full)
  { const m = new Cozy(), cols = [0xffd27a, 0xff8f7a, 0x8fd0ff, 0xb5f08a, 0xffb0e0], dim = (c) => { const k = 0.8; return ((((c >> 16) & 255) * k) << 16) | ((((c >> 8) & 255) * k) << 8) | ((c & 255) * k); };
    let bi = 0;
    for (const [zw, dir, yy] of [[R.zFar + 0.05, 1, 1.46], [R.zNear - 0.05, -1, 1.86]]) { // (the near wall's are higher: the second scoreboard hangs there)
      const n = 6, seg = (2 * R.x - 0.2) / n;
      for (let k = 0; k < n; k++) {
        const xa = -R.x + 0.1 + k * seg, ya = Y(yy), prev = [xa, ya, zw];
        m.sphere(0.014, { x: xa, y: ya, z: zw, color: 0x5a4a38, grad: 0 }, 4, 3);
        for (let i = 1; i <= 10; i++) {
          const u = i / 10, cur = [xa + seg * u, ya - 0.14 * 4 * u * (1 - u), zw];
          m.rod(prev, cur, 0.004, { color: 0x2a2018, grad: 0, seg: 3 });
          if (i % 2 === 0 && i < 10) m.sphere(0.024, { x: cur[0], y: cur[1] - 0.026, z: zw + dir * 0.0, color: dim(cols[bi++ % 5]), grad: 0 }, 5, 4);
          prev[0] = cur[0]; prev[1] = cur[1];
        }
      }
    }
    root.add(new THREE.Mesh(m.build(), new THREE.MeshBasicMaterial({ vertexColors: true }))); }
  // the window's night view (an unlit panel behind the glass bars)
  { const tex = canvasTex(64, 48, (x, w, h) => {
      const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0e1838'); g.addColorStop(1, '#2a3a66'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.fillStyle = '#e0e8ff'; for (const [sx, sy] of [[6, 5], [20, 9], [33, 4], [50, 8], [58, 3], [44, 14]]) x.fillRect(sx, sy, 1, 1);
      x.fillStyle = '#c8d4f0'; x.beginPath(); x.arc(14, 14, 4, 0, 6.3); x.fill();
      x.fillStyle = '#1a2036'; x.fillRect(0, 34, w, 14); for (let i = 0; i < w; i += 9) x.fillRect(i, 28 + (i * 5) % 7, 7, 8);
      x.fillStyle = '#ffd890'; for (const [sx, sy] of [[8, 38], [22, 36], [40, 40], [53, 37]]) x.fillRect(sx, sy, 2, 2);
      x.fillStyle = '#2a2a30'; x.fillRect(46, 18, 1, 18); x.fillStyle = 'rgba(255,224,150,0.55)'; x.beginPath(); x.arc(46, 18, 5, 0, 6.3); x.fill();
    }, { nearest: true });
    const win = ctx.panel(tex, 0.86, 0.56, { basic: true, x: -R.x + 0.012, y: Y(1.4), z: -1.55, ry: Math.PI / 2 }); win.material.color.setScalar(0.85); }

  { // the glow round what shines: the neon on the wall, a small halo a bulb (one draw)
    const dot = canvasTex(64, 64, (x) => { const g = x.createRadialGradient(32, 32, 1, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,0.75)'); g.addColorStop(0.35, 'rgba(255,255,255,0.22)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }), m = new Mesher();
    m.plane(1.0, 0.62, { x: -1.0, y: Y(0.95), z: R.zFar + 0.016, color: 0x8a1c10, grad: 0 }); const cols = [0xffd27a, 0xff8f7a, 0x8fd0ff, 0xb5f08a, 0xffb0e0]; let bi = 0;
    for (const [zw, dir, yy] of [[R.zFar + 0.05, 1, 1.46], [R.zNear - 0.05, -1, 1.86]]) { const n = 6, seg = (2 * R.x - 0.2) / n; for (let k = 0; k < n; k++) for (let i = 2; i < 10; i += 2) { const u = i / 10; m.plane(0.2, 0.2, { x: -R.x + 0.1 + (k + u) * seg, y: Y(yy) - 0.14 * 4 * u * (1 - u) - 0.026, z: zw + dir * 0.02, ry: dir > 0 ? 0 : Math.PI, color: new THREE.Color(cols[bi++ % 5]).multiplyScalar(0.5), grad: 0 }); } }
    ctx.add(m.build(), new THREE.MeshBasicMaterial({ map: dot, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); }
  bake(root);

  return {
    background: 0x0e0b08,
    lamp(grp, col) { // a beacon on a pole: a glass dome in a steel collar, on a heavy foot
      const m = new Cozy(); m.cyl(0.016, 0.016, 0.52, 12, { y: -0.31, color: 0x8b909c, color2: 0xb4b9c4 }); m.add(new THREE.LatheGeometry([[0.0001, 0.05], [0.03, 0.048], [0.05, 0.03], [0.1, 0.014], [0.108, 0.0]].map(([r, y]) => new THREE.Vector2(r, y)).reverse(), 24), { y: -0.588, color: 0x3c404a, grad: 0.2 });
      m.add(new THREE.LatheGeometry([[0.0001, -0.052], [0.022, -0.05], [0.046, -0.03], [0.064, -0.022], [0.066, 0.0], [0.058, 0.006]].map(([r, y]) => new THREE.Vector2(r, y)), 24), { color: 0x9aa0ac, grad: 0.3 });
      const post = new THREE.Mesh(m.build(), flat()); grp.add(post);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.057, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: col })); dome.scale.y = 1.25; dome.position.y = 0.004; grp.add(dome);
      const g = new Mesher(); g.sphere(0.012, { x: -0.022, y: 0.046, z: 0.03, sy: 1.5, color: 0xffffff, grad: 0 }, 8, 6); dome.add(new THREE.Mesh(g.build(), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 }))); return dome;
    },
    barrier(grp, seat) { // a sawhorse with planks across, hazard tape and a CLOSED sign
      const who = ctx.G.players[seat], m = new Cozy(), hw = 0.6;
      for (const sx of [-1, 1]) { m.rod([sx * hw, FLOOR, 0.14], [sx * hw, Y(0.9), 0], 0.025, { color: 0x9a6a3a }); m.rod([sx * hw, FLOOR, -0.14], [sx * hw, Y(0.9), 0], 0.025, { color: 0x9a6a3a }); }
      m.box(2 * hw + 0.2, 0.14, 0.035, { y: Y(0.84), z: 0.03, color: 0xb88a52, color2: 0xd8aa6a });
      m.rod([-hw, Y(0.5), 0.04], [hw, Y(0.84), 0.04], 0.04, { color: 0xa87a44, seg: 4 }); m.rod([-hw, Y(0.84), 0.04], [hw, Y(0.5), 0.04], 0.04, { color: 0xa87a44, seg: 4 });
      for (let i = 0; i < 14; i++) m.box(0.1, 0.07, 0.012, { x: -hw + 0.04 + i * (2 * hw / 13), y: Y(0.7), z: 0.07, rz: 0.4, color: i % 2 ? 0xe8c020 : 0xd9d2a8, grad: 0 }); // tape (pale, not black)
      grp.add(new THREE.Mesh(m.build(), flat()));
      const placard = new THREE.Group(); grp.add(placard);
      ctx.panel(placardTex(who.color, who.name, who.who === 'twitch'), 0.44, 0.33, { y: Y(0.895), z: 0.06, parent: placard, double: true });
      const pm = new Cozy(); pm.rod([0, Y(0.02), 0.02], [0, Y(0.75), 0.02], 0.012, { color: 0x9a6a3a }); placard.add(new THREE.Mesh(pm.build(), flat()));
      grp.userData.placard = placard;
    },
    tally(c) { // the scoreboard screen on the far wall (and a copy on the near wall): live points and the clock
      return {
        w: 768, h: 384,
        make(tex) {
          const bm = new Cozy(); bm.box(1.38, 0.74, 0.05, { color: 0x6d4a2c, color2: 0x8a6038, grad: 0.1 }); const geo = bm.build(); const frame = new THREE.Mesh(geo, flat()); frame.position.set(1.98, Y(0.62), R.zFar + 0.025); root.add(frame);
          const board = ctx.panel(tex, 1.26, 0.62, { x: 1.98, y: Y(0.62), z: R.zFar + 0.053, basic: true }); board.material.color.setScalar(0.92); // a dark screen now (it was the brightest thing as a whiteboard)
          // a second board on the near wall, the same scores, for whoever stands across from him
          const frame2 = new THREE.Mesh(geo, flat()); frame2.position.set(-2.1, Y(1.24), R.zNear - 0.025); root.add(frame2);
          const board2 = ctx.panel(tex, 1.26, 0.62, { x: -2.1, y: Y(1.24), z: R.zNear - 0.053, ry: Math.PI, basic: true }); board2.material.color.setScalar(0.92);
          return board;
        },
        draw: drawBoard, // (ui.js: the same signs as the menu and the results)
      };
    },
  };
}
