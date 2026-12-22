// Small drawing helpers shared by the characters and the rooms (15 Dec look round).
// Mesher: piles of primitives with a colour each, merged into ONE geometry (vertex colours, a bit
// of baked bottom-dark shading), so a whole corner of a room costs one draw call. Everything is
// built once; nothing here is called per frame except the spring.

import * as THREE from 'three';

const M = new THREE.Matrix4(), N3 = new THREE.Matrix3(), Q = new THREE.Quaternion(), E = new THREE.Euler();
const P = new THREE.Vector3(), S = new THREE.Vector3(), V = new THREE.Vector3(), C = new THREE.Color(), C2 = new THREE.Color();

const toColor = (c, out) => (c && c.isColor ? out.copy(c) : out.set(c));

export class Mesher {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.uv = []; this.idx = []; this.n = 0; }
  // add any three.js geometry. o: x y z (centre), rx ry rz (radians, applied Z then X then Y),
  // sx sy sz, color, color2 (top colour: the colour runs bottom -> top), grad (0..1: how much darker the bottom is)
  add(geo, o = {}) {
    const { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, color = 0xffffff, color2 = null, grad = 0.28 } = o;
    P.set(x, y, z); E.set(rx, ry, rz, 'YXZ'); Q.setFromEuler(E); S.set(sx, sy, sz);
    M.compose(P, Q, S); N3.getNormalMatrix(M);
    const pa = geo.attributes.position, na = geo.attributes.normal, ua = geo.attributes.uv;
    geo.computeBoundingBox();
    const y0 = geo.boundingBox.min.y, y1 = geo.boundingBox.max.y, span = Math.max(1e-6, y1 - y0);
    toColor(color, C); toColor(color2 || color, C2);
    for (let i = 0; i < pa.count; i++) {
      V.fromBufferAttribute(pa, i); const t = (V.y - y0) / span; V.applyMatrix4(M);
      this.pos.push(V.x, V.y, V.z);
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

export const lambert = (o = {}) => new THREE.MeshLambertMaterial({ vertexColors: true, ...o });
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

// Skin, cloth and hair (round 2): the plain lit surface with vertex colours, and a thin light round its edge (the lamp
// behind them), so a person stands off a dark wall. One program for everybody.
const RIM = (sh) => {
  sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `{ float rimF = 1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))); rimF *= rimF * rimF; outgoingLight += (diffuseColor.rgb * 0.55 + vec3(0.05, 0.038, 0.026)) * rimF * (0.55 + 0.45 * normalize(vNormal).y); }
  #include <opaque_fragment>`);
};
export function soft(o = {}) { const m = new THREE.MeshLambertMaterial({ vertexColors: true, ...o }); m.onBeforeCompile = RIM; m.customProgramCacheKey = () => 'soft-rim'; return m; }

// What stands or moves over the table lays a soft flat shadow on it (round 2): the same shape pressed onto the table
// along the lamp's light, one flat grey however many layers, cut off at the table's edge. of(mesh) makes it, place()
// puts it (mesh null: its points are already in the room).
const FLAT = new THREE.Matrix4(), SHX = -0.16, SHZ = 0.1, SHY = 0.0021; FLAT.set(1, SHX, 0, -SHX * SHY, 0, 0, 0, SHY, 0, SHZ, 1, -SHZ * SHY, 0, 0, 0, 1);
export function tableShadow(G, alpha = 0.2) {
  const b = G.arena.bbox, end = Math.max(b.x1, b.y1) - 0.05, half = (G.arena.parts && G.arena.parts[0] && G.arena.parts[0].hx) || end;
  const mat = new THREE.MeshBasicMaterial({ color: 0x141a2c, transparent: true, opacity: alpha, depthWrite: false }); // (only the faces that look up: one layer)
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.cut = { value: new THREE.Vector2(half, end) };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vFlat;').replace('#include <project_vertex>', '#include <project_vertex>\nvFlat = (modelMatrix * vec4(transformed, 1.0)).xz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vFlat; uniform vec2 cut;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n vec2 aF = abs(vFlat); if (max(aF.x, aF.y) > cut.y || min(aF.x, aF.y) > cut.x) discard;');
  };
  mat.customProgramCacheKey = () => 'table-shadow';
  let soft4 = null; // (for an arm that fades out: its shadow fades with it, by the alpha in its colours)
  const fading = () => { if (!soft4) { soft4 = mat.clone(); soft4.vertexColors = true; soft4.color.set(0x30384c); soft4.onBeforeCompile = mat.onBeforeCompile; soft4.customProgramCacheKey = () => 'table-shadow-fade'; } return soft4; };
  return { mat,
    of(mesh, fade = false) { const m = new THREE.Mesh(mesh.geometry, fade ? fading() : mat); m.matrixAutoUpdate = false; m.frustumCulled = false; m.renderOrder = 6; return m; },
    place(m, from) { if (from) { from.updateMatrix(); m.matrix.multiplyMatrices(FLAT, from.matrix); } else m.matrix.copy(FLAT); m.matrixWorldNeedsUpdate = true; } };
}
