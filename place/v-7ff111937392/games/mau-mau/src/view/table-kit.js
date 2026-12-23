// THE TABLE'S KIT (the looks round, 22 Dec): what every small thing on the table is built with, so all of it is one material and mostly one draw a thing.
//
//   const B = new Parts();                         a Mesher (gfx.js) whose parts have no picture unless they ask for one
//   turn(B, [[r, y], ...], o, seg)                 a lathe with crisp edges where its outline turns sharply (up the outside, then down the inside)
//   rbox(B, w, h, d, r, o)                         a box with rounded edges       slab(B, outline, layers, o)   an outline lifted through layers (a phone, a radio, a tray)
//   sticker(B, 'jelen', w, h, o)                   a flat picture from the table's one picture sheet   wrap(B, 'jelen', r, h, arc, o)   the same round a bottle
//   new THREE.Mesh(B.build(), tableMat())          one draw
//
// Parts of a kind of their own say so with `mat` ('metal', 'ceramic', 'paper' ... mats.js KINDS).
//
// THE LIQUID (his "rakija can look mor elike its holding a liquid in it"): a part with mat 'liquid' is the whole inside of its glass, and the shader cuts it off
// at a level plane that stays flat in the world however the glass tips. What shows through the cut is the inside of the far wall, painted as the surface.
// So the level needs no new geometry, a tipped glass runs to its lip, and one that is moved sloshes. liquidOf(mesh, {...}) says where the inside is,
// setLevel how full, liquidTick (once a frame) makes it slosh.

import * as THREE from 'three';
import { Mesher, canvasTex } from './gfx.js';
import { kind, bindKit, kitKey, M, MAT } from './mats.js';
import { SHEET, SHEET_SIZE, drawSheet } from './table-art.js';

const PI = Math.PI, TAU = PI * 2, V = THREE.Vector3;

// ------------------------------------------------------------------------------------------------ the one picture sheet
let TEX = null;
export function sheet() {
  if (TEX === null) { try { TEX = canvasTex(SHEET_SIZE, SHEET_SIZE, drawSheet); TEX.anisotropy = 8; } catch { TEX = false; } }   // (no canvas: a headless run without one)
  return TEX || null;
}
const S = SHEET_SIZE, WHITE = [SHEET.white[0] + SHEET.white[2] / 2, SHEET.white[1] + SHEET.white[3] / 2].map((p) => p / S);
// a geometry's own 0..1 uv onto a picture of the sheet
export const remap = (geo, name) => { const [x, y, w, h] = SHEET[name], uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + 0.5 + uv.getX(i) * (w - 1)) / S, 1 - (y + 0.5 + (1 - uv.getY(i)) * (h - 1)) / S); return geo; };

export class Parts extends Mesher {
  add(geo, o = {}) {
    if (o.pic) remap(geo, o.pic);
    else { const n = geo.attributes.position.count, a = new Float32Array(n * 2); for (let i = 0; i < n; i++) { a[i * 2] = WHITE[0]; a[i * 2 + 1] = 1 - WHITE[1]; } geo.setAttribute('uv', new THREE.BufferAttribute(a, 2)); }
    return super.add(geo, o);
  }
}

// ------------------------------------------------------------------------------------------------ shapes
// a lathe: each length of the outline shaded on its own, smooth into the next where the turn is under `crease` radians
export function turnGeo(pts, seg = 20, crease = 0.6, arc = null) {
  const P = pts.filter((p, i) => !i || Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) > 1e-6), n = P.length - 1, N = [];
  for (let i = 0; i < n; i++) { const dr = P[i + 1][0] - P[i][0], dy = P[i + 1][1] - P[i][1], l = Math.hypot(dr, dy); N.push([dy / l, -dr / l, l]); }
  const mix = (a, b) => { const c = a[0] * b[0] + a[1] * b[1]; if (c < Math.cos(crease)) return null; const x = a[0] * a[2] + b[0] * b[2], y = a[1] * a[2] + b[1] * b[2], l = Math.hypot(x, y); return [x / l, y / l]; };
  const pos = [], nor = [], uv = [], idx = [], y0 = Math.min(...P.map((p) => p[1])), y1 = Math.max(...P.map((p) => p[1])), a0 = arc ? -arc / 2 : 0, aa = arc || TAU;
  for (let i = 0; i < n; i++) {
    const na = (i && mix(N[i - 1], N[i])) || N[i], nb = (i < n - 1 && mix(N[i], N[i + 1])) || N[i], b = pos.length / 3;
    for (const [p, q] of [[P[i], na], [P[i + 1], nb]]) for (let k = 0; k <= seg; k++) { const a = a0 + k / seg * aa, s = Math.sin(a), c = Math.cos(a); pos.push(p[0] * s, p[1], p[0] * c); nor.push(q[0] * s, q[1], q[0] * c); uv.push(k / seg, (p[1] - y0) / Math.max(1e-6, y1 - y0)); }
    for (let k = 0; k < seg; k++) { const p = b + k, q = p + 1, r = p + seg + 1, t = r + 1; if (P[i][0] > 1e-6) idx.push(p, q, r); if (P[i + 1][0] > 1e-6) idx.push(q, t, r); }
  }
  return geoOf(pos, nor, uv, idx);
}
function geoOf(pos, nor, uv, idx) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}
export const turn = (B, pts, o = {}, seg = 20) => B.add(turnGeo(pts, seg, o.crease), o);

// a box whose edges are rounded by r (one step round each edge: 108 triangles)
export function rboxGeo(w, h, d, r) {
  const g = new THREE.BoxGeometry(2, 2, 2, 3, 3, 3), p = g.attributes.position, n = g.attributes.normal, H = [w / 2, h / 2, d / 2], v = [0, 0, 0], e = [0, 0, 0]; r = Math.min(r, ...H);
  for (let i = 0; i < p.count; i++) {
    v[0] = p.getX(i); v[1] = p.getY(i); v[2] = p.getZ(i); let l = 0; for (let k = 0; k < 3; k++) { e[k] = Math.abs(v[k]) > 0.99 ? Math.sign(v[k]) : 0; l += e[k] * e[k]; } l = Math.sqrt(l);
    n.setXYZ(i, e[0] / l, e[1] / l, e[2] / l); p.setXYZ(i, ...v.map((t, k) => Math.sign(t) * (H[k] - r) + r * e[k] / l));
  }
  return g;
}
export const rbox = (B, w, h, d, r, o = {}) => B.add(rboxGeo(w, h, d, r), o);

// a rounded rectangle's outline, w x d, corners r, k steps a corner: [[x, z], ...]
export function rrect(w, d, r, k = 4) {
  const out = []; for (const [sx, sz, a0] of [[1, 1, 0], [-1, 1, PI / 2], [-1, -1, PI], [1, -1, PI * 1.5]]) for (let i = 0; i <= k; i++) { const a = a0 + i / k * PI / 2; out.push([sx * (w / 2 - r) + Math.cos(a) * r, sz * (d / 2 - r) + Math.sin(a) * r]); }
  return out;
}
// an outline lifted through layers [[y, how far in it is pulled (m)], ...]: closed at the bottom and the top unless o.open. Edges sharper than 0.7 rad stay crisp
export function slabGeo(line, layers, o = {}) {
  const n = line.length, dir = line.map((p, i) => { const a = line[(i + n - 1) % n], b = line[(i + 1) % n], x = b[1] - a[1], z = -(b[0] - a[0]), l = Math.hypot(x, z) || 1; return [x / l, z / l]; });
  const at = (k, i) => [line[i][0] - dir[i][0] * layers[k][1], layers[k][0], line[i][1] - dir[i][1] * layers[k][1]], pos = [], nor = [], uv = [], idx = [], L = layers.length - 1;
  const N = []; for (let k = 0; k < L; k++) { const dy = layers[k + 1][0] - layers[k][0], din = layers[k + 1][1] - layers[k][1], l = Math.hypot(dy, din) || 1; N.push([dy / l, din / l]); }   // (out, up)
  const mix = (a, b) => { if (!a || !b || a[0] * b[0] + a[1] * b[1] < 0.76) return null; const x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y); return [x / l, y / l]; };
  for (let k = 0; k < L; k++) {
    const b = pos.length / 3; for (const [kk, q] of [[k, mix(N[k - 1], N[k]) || N[k]], [k + 1, mix(N[k], N[k + 1]) || N[k]]]) for (let i = 0; i < n; i++) { pos.push(...at(kk, i)); nor.push(dir[i][0] * q[0], q[1], dir[i][1] * q[0]); uv.push(0, 0); }
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; idx.push(b + i, b + n + i, b + j, b + j, b + n + i, b + n + j); }
  }
  if (!o.open) for (const [k, up] of [[0, -1], [L, 1]]) { const b = pos.length / 3; for (let i = 0; i < n; i++) { pos.push(...at(k, i)); nor.push(0, up, 0); uv.push(0, 0); } const cap = THREE.ShapeUtils.triangulateShape(line.map((_, i) => { const p = at(k, i); return new THREE.Vector2(p[0], p[2]); }), []); for (const [p, q, r] of cap) if (up > 0) idx.push(b + p, b + r, b + q); else idx.push(b + p, b + q, b + r); }
  return geoOf(pos, nor, uv, idx);
}
export const slab = (B, line, layers, o = {}) => B.add(slabGeo(line, layers, o), o);

// a flat picture lying on something (up +y, its top toward -z); o.up: standing, facing +z
export function sticker(B, pic, w, h, o = {}) { const g = new THREE.PlaneGeometry(w, h); if (!o.up) g.rotateX(-PI / 2); return B.add(g, { color: 0xffffff, grad: 0, mat: 'paper', ...o, pic }); }
// a round picture (its corners never drawn)
export function disc(B, pic, r, seg, o = {}) { const g = new THREE.CircleGeometry(r, seg); g.rotateX(-PI / 2); return B.add(g, { color: 0xffffff, grad: 0, mat: 'paper', ...o, pic }); }
// a flat picture cut to an outline [[x, z], ...] round the origin (the outline's box is the whole picture)
export function plate(B, pic, line, o = {}) {
  const xs = line.map((p) => p[0]), zs = line.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), pos = [], nor = [], uv = [], idx = [];
  for (const [x, z] of line) { pos.push(x, 0, z); nor.push(0, 1, 0); uv.push((x - x0) / (x1 - x0), 1 - (z - z0) / (z1 - z0)); } for (let i = 1; i < line.length - 1; i++) idx.push(0, i + 1, i);
  return B.add(geoOf(pos, nor, uv, idx), { color: 0xffffff, grad: 0, mat: 'paper', ...o, pic });
}
// a picture wrapped round an upright cylinder, its middle toward +z; arc in radians
export function wrap(B, pic, r, h, arc, o = {}, seg = 18) { return B.add(new THREE.CylinderGeometry(r, r, h, seg, 1, true, -arc / 2, arc), { color: 0xffffff, grad: 0, mat: 'paper', ...o, pic }); }
// a soft bar along points (a wire, a string, a roll of paper): rings of n round it, r a number or a list
export function tubeGeo(pts, r, n = 6, cap = true) {
  const P = pts.map((p) => new V(...p)), pos = [], nor = [], uv = [], idx = [], t = new V(), u = new V(), w = new V(), up = new V(0, 1, 0), q = new V();
  P.forEach((p, i) => {
    t.copy(P[Math.min(P.length - 1, i + 1)]).sub(P[Math.max(0, i - 1)]).normalize(); if (!i) { u.crossVectors(t, Math.abs(t.y) > 0.9 ? q.set(1, 0, 0) : up).normalize(); } else u.addScaledVector(t, -u.dot(t)).normalize(); w.crossVectors(t, u);
    const R = Array.isArray(r) ? r[i] : r; for (let k = 0; k < n; k++) { const a = k / n * TAU, c = Math.cos(a), s = Math.sin(a); q.set(0, 0, 0).addScaledVector(u, c).addScaledVector(w, s); nor.push(q.x, q.y, q.z); pos.push(p.x + q.x * R, p.y + q.y * R, p.z + q.z * R); uv.push(0, 0); }
  });
  for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < n; k++) { const a = i * n + k, b = i * n + (k + 1) % n; idx.push(a, b, a + n, b, b + n, a + n); }
  if (cap) for (const [i, s] of [[0, -1], [P.length - 1, 1]]) { t.copy(P[Math.min(P.length - 1, i + 1)]).sub(P[Math.max(0, i - 1)]).normalize().multiplyScalar(s); const b = pos.length / 3; for (let k = 0; k < n; k++) { const j = (i * n + k) * 3; pos.push(pos[j], pos[j + 1], pos[j + 2]); nor.push(t.x, t.y, t.z); uv.push(0, 0); } for (let k = 1; k < n - 1; k++) if (s < 0) idx.push(b, b + k + 1, b + k); else idx.push(b, b + k, b + k + 1); }
  return geoOf(pos, nor, uv, idx);
}
export const tube = (B, pts, r, o = {}, n = 6) => B.add(tubeGeo(pts, r, n, o.cap !== false), o);

// ------------------------------------------------------------------------------------------------ the material
// everything opaque on the table. Its liquid parts are cut at the level plane uLP (world: xyz up, w height); uLS the surface's colour, uLF: [m the world's metre is drawn as, foam (m), how light the edge, 0]
const HOOK = `
if (vKB.y > 0.75) {
  float lh = dot(vLW, uLP.xyz) - uLP.w;
  if (lh > 0.0) discard;
  if (!gl_FrontFacing) { normal = normalize((viewMatrix * vec4(uLP.xyz, 0.0)).xyz); diffuseColor.rgb = uLS; kA.z *= 0.6; }
  else { float le = -lh / uLF.x; diffuseColor.rgb = mix(diffuseColor.rgb, uLS, le < uLF.y ? 1.0 : (1.0 - smoothstep(uLF.y, uLF.y + 0.0035, le)) * uLF.z);
    if (le >= uLF.y) { float lv = saturate(dot(normal, normalize(vViewPosition))); diffuseColor.rgb *= mix(vec3(0.42, 0.26, 0.16), vec3(1.12, 1.16, 1.25), smoothstep(0.1, 0.85, lv)); } }   // (clear, not milk: thin and light where you look through its middle, deep where it curves away)
  totalEmissiveRadiance += diffuseColor.rgb * 0.22;   // (it holds light, in his shaded hand too)
}`;
export function tableMat(o = {}) {
  const { base = 'plastic', ...rest } = o, m = kind(new THREE.MeshLambertMaterial({ vertexColors: true, map: sheet(), alphaTest: 0.45, side: THREE.DoubleSide, ...rest }), base);
  const L = m.userData.liq = { uLP: { value: new THREE.Vector4(0, 1, 0, 99) }, uLS: { value: new THREE.Color(1, 1, 1) }, uLF: { value: new THREE.Vector4(1, 0, 0.8, 0) } };
  m.onBeforeCompile = (sh) => { bindKit(sh, m, { hook: HOOK }); Object.assign(sh.uniforms, L); sh.fragmentShader = 'uniform vec4 uLP, uLF; uniform vec3 uLS; varying vec3 vLW;\n' + sh.fragmentShader;
    sh.vertexShader = 'varying vec3 vLW;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  vLW = (modelMatrix * vec4(transformed, 1.0)).xyz;'); };   // (its own place in the world: on NIZAK the kit carries none)
  m.customProgramCacheKey = () => kitKey('table'); return m;
}
// clear glass with a colour and a thickness per vertex (Clear below)
export const glassMat = (o = {}) => M.glass({ color: 0xffffff, opacity: 1, vertexColors: true, ...o });
// a Mesher for clear glass: o.alpha how solid the part is (0..1)
export class Clear extends Mesher {
  constructor() { super(); this.al = []; }
  add(geo, o = {}) { const n = geo.attributes.position.count; super.add(geo, { grad: 0, ...o }); for (let i = 0; i < n; i++) this.al.push(o.alpha ?? 0.25); return this; }
  build() { const g = super.build(), c = new Float32Array(this.n * 4); for (let i = 0; i < this.n; i++) { c[i * 4] = this.col[i * 3]; c[i * 4 + 1] = this.col[i * 3 + 1]; c[i * 4 + 2] = this.col[i * 3 + 2]; c[i * 4 + 3] = this.al[i]; } g.setAttribute('color', new THREE.BufferAttribute(c, 4)); g.deleteAttribute('aMat'); g.deleteAttribute('uv'); return g; }
}

// ------------------------------------------------------------------------------------------------ the liquid
const _u = new V(), _p = new V();
// mesh: a tableMat mesh with a 'liquid' part; y0..y1: where it lies from empty to full, r: how wide, surf: its surface's colour, foam (m), edge: how much lighter its rim
export function liquidOf(mesh, { y0, y1, r, surf = 0xffffff, foam = 0, edge = 0.8, level = 1 }) {
  const L = { ...mesh.material.userData.liq, y0, y1, r, f: level, tx: 0, tz: 0, vx: 0, vz: 0, at: null, v: null };
  L.uLS.value.set(surf); L.uLF.value.set(1, foam, edge, 0);
  mesh.onBeforeRender = () => plane(L, mesh.matrixWorld);
  // a ray (a mouse, a check of what hides what) meets only the liquid that is drawn: nothing above the level. Such a hit is marked `liquid`
  mesh.raycast = (rc, out) => { const n = out.length, am = mesh.geometry.attributes.aMat; THREE.Mesh.prototype.raycast.call(mesh, rc, out); if (out.length === n || !am) return; plane(L, mesh.matrixWorld); const w = L.uLP.value; let k = n; for (let i = n; i < out.length; i++) { const h = out[i]; if (am.getX(h.face.a) === MAT.liquid) { if (h.point.x * w.x + h.point.y * w.y + h.point.z * w.z > w.w) continue; h.liquid = true; } out[k++] = h; } out.length = k; };
  return L;
}
export function plane(L, mw) {
  const e = mw.elements, s = Math.hypot(e[4], e[5], e[6]) || 1, c = e[5] / s, q = Math.sqrt(Math.max(0, 1 - c * c)), k = (L.y1 - L.y0) * (L.f - 0.5);
  // (upright the level is up the axis, lying it is across it, upside down it is measured from the other end)
  _p.set(0, (L.y0 + L.y1) / 2 + k * c, 0).applyMatrix4(mw); _u.set(L.tx, 1, L.tz).normalize();
  L.uLP.value.set(_u.x, _u.y, _u.z, L.f < 0.015 ? -99 : _u.dot(_p) + 2 * L.r * s * (L.f - 0.5) * q * 0.9); L.uLF.value.x = s;
}
export function setLevel(L, f) { L.f = Math.max(0, Math.min(1, f)); }
// the slosh: the surface leans away from where the glass is pushed and swings back
export function liquidTick(L, grp, dt) {
  const e = grp.matrixWorld.elements; if (!L.at) { L.at = new V(e[12], e[13], e[14]); L.v = new V(); return; }
  if (dt <= 0) return; const vx = (e[12] - L.at.x) / dt, vz = (e[14] - L.at.z) / dt, jump = Math.hypot(vx, vz) > 12;
  const ax = jump ? 0 : (vx - L.v.x) / dt, az = jump ? 0 : (vz - L.v.z) / dt; L.at.set(e[12], e[13], e[14]); L.v.set(jump ? 0 : vx, 0, jump ? 0 : vz);
  const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n, cl = (x) => Math.max(-6, Math.min(6, x));
  for (let i = 0; i < n; i++) { L.vx += (-190 * L.tx - 5.5 * L.vx + cl(ax) * 14) * h; L.tx += L.vx * h; L.vz += (-190 * L.tz - 5.5 * L.vz + cl(az) * 14) * h; L.tz += L.vz * h; }
  L.tx = Math.max(-0.5, Math.min(0.5, L.tx)); L.tz = Math.max(-0.5, Math.min(0.5, L.tz));
}
