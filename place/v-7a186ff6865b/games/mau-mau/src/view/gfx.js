// Copied from games/air-hockey/src/gfx.js for mau mau (never imported across games); the Mesher
// here can also write skin weights, so a whole seated body is one skinned draw call.
// Small drawing helpers shared by the characters and the rooms (15 Dec look round).
// Mesher: piles of primitives with a colour each, merged into ONE geometry (vertex colours, a bit
// of baked bottom-dark shading), so a whole corner of a room costs one draw call. Everything is
// built once; nothing here is called per frame except the spring.

import * as THREE from 'three';
import { MAT, kind } from './mats.js';

const M = new THREE.Matrix4(), N3 = new THREE.Matrix3(), Q = new THREE.Quaternion(), E = new THREE.Euler();
const P = new THREE.Vector3(), S = new THREE.Vector3(), V = new THREE.Vector3(), C = new THREE.Color(), C2 = new THREE.Color();

const toColor = (c, out) => (c && c.isColor ? out.copy(c) : out.set(c));

export class Mesher {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.uv = []; this.idx = []; this.n = 0; this.si = []; this.sw = []; this.mt = []; this.skinned = false; }
  // add any three.js geometry. o: x y z (centre), rx ry rz (radians, applied Z then X then Y),
  // sx sy sz, color, color2 (top colour: the colour runs bottom -> top), grad (0..1: how much darker the bottom is)
  // o.mat: what this part is made of ('wood', 'metal', ...: mats.js KINDS); left out, the mesh's material decides
  // mau mau: o.bone (one bone index for every vertex) or o.skin(x, y, z) -> [boneA, boneB, weightOfB] (a skinned body)
  add(geo, o = {}) {
    const { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, color = 0xffffff, color2 = null, grad = 0.28 } = o;
    P.set(x, y, z); E.set(rx, ry, rz, 'YXZ'); Q.setFromEuler(E); S.set(sx, sy, sz);
    M.compose(P, Q, S); N3.getNormalMatrix(M);
    const pa = geo.attributes.position, na = geo.attributes.normal, ua = geo.attributes.uv;
    geo.computeBoundingBox();
    const y0 = geo.boundingBox.min.y, y1 = geo.boundingBox.max.y, span = Math.max(1e-6, y1 - y0);
    toColor(color, C); toColor(color2 || color, C2);
    if (o.skin || o.bone !== undefined) this.skinned = true;
    const mt = o.mat ? MAT[o.mat] || 0 : 0; if (mt) this.mixed = true;
    for (let i = 0; i < pa.count; i++) {
      this.mt.push(mt); V.fromBufferAttribute(pa, i); const t = (V.y - y0) / span; V.applyMatrix4(M);
      this.pos.push(V.x, V.y, V.z);
      if (o.skin) { const s = o.skin(V.x, V.y, V.z); this.si.push(s[0], s[1], 0, 0); this.sw.push(1 - s[2], s[2], 0, 0); }
      else { this.si.push(o.bone || 0, 0, 0, 0); this.sw.push(1, 0, 0, 0); }
      V.fromBufferAttribute(na, i).applyMatrix3(N3).normalize(); this.nor.push(V.x, V.y, V.z);
      const k = 1 - grad * (1 - t), r = (C.r + (C2.r - C.r) * t) * k, g = (C.g + (C2.g - C.g) * t) * k, b = (C.b + (C2.b - C.b) * t) * k;
      this.col.push(r, g, b);
      this.uv.push(ua ? ua.getX(i) : 0, ua ? ua.getY(i) : 0);
    }
    const ix = geo.index;
    if (ix) for (let i = 0; i < ix.count; i++) this.idx.push(ix.getX(i) + this.n);
    else for (let i = 0; i < pa.count; i++) this.idx.push(i + this.n);
    this.n += pa.count;
    geo.dispose();
    return this;
  }
  box(w, h, d, o) { return this.add(new THREE.BoxGeometry(w, h, d), o); }
  cyl(rt, rb, h, seg, o) { return this.add(new THREE.CylinderGeometry(rt, rb, h, seg || 10), o); }
  sphere(r, o, ws = 12, hs = 8) { return this.add(new THREE.SphereGeometry(r, ws, hs), o); }
  cone(r, h, seg, o) { return this.add(new THREE.ConeGeometry(r, h, seg || 8), o); }
  plane(w, h, o) { return this.add(new THREE.PlaneGeometry(w, h), o); }
  torus(R, r, o, rs = 6, ts = 16, arc = Math.PI * 2) { return this.add(new THREE.TorusGeometry(R, r, rs, ts, arc), o); }
  capsule(r, len, o, cs = 4, rs = 8) { return this.add(new THREE.CapsuleGeometry(r, len, cs, rs), o); }
  // a rod between two points (physics-free, just geometry)
  rod(a, b, r, o = {}) {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], len = Math.hypot(dx, dy, dz);
    V.set(dx, dy, dz).normalize(); Q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), V); E.setFromQuaternion(Q, 'YXZ');
    return this.cyl(r, r, len, o.seg || 6, { ...o, x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, z: (a[2] + b[2]) / 2, rx: E.x, ry: E.y, rz: E.z });
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    if (this.mixed) g.setAttribute('aMat', new THREE.Float32BufferAttribute(this.mt, 1));
    if (this.skinned) {
      g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4));
      g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.sw, 4));
    }
    g.setIndex(this.idx);
    g.computeBoundingSphere();
    return g;
  }
}

// What a view makes and what it shares: a view is rebuilt every match, so it frees what it made (see
// createArenaView's dispose) but never the geometry and textures kept for the next one (markShared).
export const SHARED = new WeakSet();
export const markShared = (o) => { if (o) SHARED.add(o); return o; };
let COLLECT = null; // while a view is being built, every canvas texture made goes in its list (so it can free them even when no material holds one at the moment)
export const beginCollect = (list) => { COLLECT = list; };
export const endCollect = () => { COLLECT = null; };

// a canvas drawn once into a texture. draw(ctx, w, h); opts: nearest (chunky texels), repeat [x, y]
export function canvasTex(w, h, draw, opts = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d'); draw(x, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; if (COLLECT) COLLECT.push(t);
  if (opts.nearest) { t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; }
  else t.anisotropy = 4;
  if (opts.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(opts.repeat[0], opts.repeat[1]); }
  return t;
}

// a lit material with vertex colours; o.kind: what it is made of (mats.js; left out: matte)
export const lambert = ({ kind: k, ...o } = {}) => { const m = new THREE.MeshLambertMaterial({ vertexColors: true, ...o }); return k ? kind(m, k) : m; };
export const basic = (o = {}) => new THREE.MeshBasicMaterial({ vertexColors: true, ...o });

// tiny seeded random for decorations (so every visit builds the same room)
export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// a spring on one number (or any object with x and v): underdamped on purpose, it is what makes
// the pupils slosh and the limbs bounce. k = stiffness, c = damping. Stable for any dt.
export function spring(s, target, k, c, dt) {
  const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n;
  for (let i = 0; i < n; i++) { s.v += (k * (target - s.x) - c * s.v) * h; s.x += s.v * h; }
  return s.x;
}
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
// a soft WHITE dot for glows (additive sprites: the sprite's own colour tints it). table-set.js softTex is black with alpha: right for a shadow, but
// black added to a picture is nothing, so every glow drawn with it was invisible. No canvas, so Node builds it too.
let GLOW = null;
export function glowTex() {
  if (GLOW) return GLOW;
  const n = 64, d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const r = Math.min(1, Math.hypot(x - n / 2 + 0.5, y - n / 2 + 0.5) / (n / 2)), a = (1 - r) ** 2 * (1 + 2 * r), i = (y * n + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); }
  GLOW = markShared(new THREE.DataTexture(d, n, n)); GLOW.magFilter = GLOW.minFilter = THREE.LinearFilter; GLOW.needsUpdate = true; return GLOW;
}
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (cur, target, rate, dt) => cur + (target - cur) * (1 - Math.exp(-rate * dt));
export const smoothstep = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

// text with a glow (neon): draws the text a few times, widest blur first
export function neonText(x, txt, px, py, size, color, o = {}) {
  x.save(); x.font = `${o.weight || 900} ${size}px ${o.font || 'system-ui, Arial Black, sans-serif'}`; x.textAlign = o.align || 'center'; x.textBaseline = 'middle';
  x.shadowColor = color; x.fillStyle = color;
  for (const b of [size * 0.5, size * 0.24, size * 0.1]) { x.shadowBlur = b; x.fillText(txt, px, py); }
  x.shadowBlur = 0; x.fillStyle = o.core || '#ffffff'; x.globalAlpha = 0.65; x.fillText(txt, px, py); x.restore();
}
// a glowing line (a neon tube) across a canvas
export function neonLine(x, x0, y0, x1, y1, color, width = 4) {
  x.save(); x.strokeStyle = color; x.lineCap = 'round'; x.shadowColor = color;
  for (const b of [width * 5, width * 2.2]) { x.shadowBlur = b; x.lineWidth = width; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke(); }
  x.shadowBlur = 0; x.strokeStyle = '#ffffff'; x.globalAlpha = 0.6; x.lineWidth = width * 0.4; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke(); x.restore();
}
