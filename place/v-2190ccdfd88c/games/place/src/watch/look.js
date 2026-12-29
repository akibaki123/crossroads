// HOW THE WATCH LOOKS, and nothing else: a better one swaps in here. A chunky diver's watch a bit bigger than life: strap, case, a ring with teeth, a dark face with one thick orange hand, and under the face the stalk it springs up on.
// Its own metres: y out of the glass, z along the arm to the elbow side, x across. What index.js moves: `ring`, `face` (up out of the case), `hand`. And the hologram: one picture before the eyes, its light out of the face, the name.
import * as THREE from 'three';
import { Mesher, lambert, basic } from '../../../mau-mau/src/view/gfx.js';
const PI = Math.PI, V = THREE.Vector3;
export const WATCH = { R: 0.0305, TOP: 0.0405, RISE: 0.021, BACK: 0.046, BIG: 1.14 };   // m: the case's radius; how high over the arm's middle the glass lies; how far the face springs up; how far behind the wrist it sits; BIG: how much bigger than that it is worn
let GEO = null; const STEEL = 0xaab4bc, DARK = 0x14181d, BLUE = 0x2456a8, CREAM = 0xf6ecd0, ORANGE = 0xff6a1a;
function parts() {
  if (GEO) return GEO; const R = WATCH.R, y0 = WATCH.TOP - 0.0125, out = {};
  { const m = new Mesher(), rx = 0.0335, ry = 0.0295, N = 20, P = [], Q = [], I = [], sec = [[-0.0125, -0.001], [-0.0115, 0.0032], [0.0115, 0.0032], [0.0125, -0.001]];
    for (let i = 0; i <= N; i++) { const a = i / N * PI * 2, c = Math.cos(a), s = Math.sin(a), w = 0.8 + 0.25 * Math.max(0, s); for (const [z, h] of sec) { P.push(c * (rx + h), s * (ry + h), z * w); const l = h > 0 ? 0.94 : 0.2; Q.push(c * l, s * l, Math.sign(z) * Math.sqrt(1 - l * l)); } } for (let i = 0; i < N; i++) for (let j = 0; j < 3; j++) { const a = i * 4 + j, b = a + 4; I.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Q, 3)); g.setIndex(I); m.add(g, { color: 0x20242b, grad: 0 });
    m.cyl(R * 0.98, R * 0.86, 0.0095, 24, { y: y0 + 0.0018, color: STEEL, grad: 0.3 }); for (const s of [-1, 1]) for (const z of [-0.011, 0.011]) m.box(0.013, 0.0065, 0.0055, { x: s * (R + 0.0015), y: y0 + 0.001, z, rz: -s * 0.5, color: STEEL, grad: 0.3 });   // (the four lugs that hold the strap)
    m.cyl(0.0042, 0.0042, 0.0075, 10, { x: 0, y: y0 + 0.0045, z: R + 0.0025, rx: PI / 2, color: 0xc8d0d6, grad: 0 }); m.cyl(R * 0.8, R * 0.8, 0.0006, 24, { y: y0 + 0.0069, color: 0x05070a, grad: 0 }); out.body = m.build(); }   // (the crown; and the dark well the face comes out of)
  { const m = new Mesher(), y = y0 + 0.0105; m.add(new THREE.LatheGeometry([[R * 0.78, 0.0032], [R * 0.84, 0.0036], [R * 1.05, 0.0012], [R * 1.07, -0.0034], [R * 1.0, -0.004]].map((q) => new THREE.Vector2(...q)).reverse(), 30), { y, color: BLUE, grad: 0.25 });
    for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; m.box(0.0052, 0.0052, 0.0042, { x: Math.sin(a) * R * 1.075, y: y - 0.001, z: Math.cos(a) * R * 1.075, ry: a, color: STEEL, grad: 0.2 }); if (i) m.box(i % 3 ? 0.0011 : 0.002, 0.0006, 0.0034, { x: Math.sin(a) * R * 0.94, y: y + 0.0026, z: Math.cos(a) * R * 0.94, ry: a, rx: 0.36, color: CREAM, grad: 0 }); } m.cone(0.0032, 0.0052, 3, { x: 0, y: y + 0.0028, z: -R * 0.94, rx: -PI / 2 + 0.36, color: ORANGE, grad: 0 }); out.ring = m.build(); }
  { const m = new Mesher(), r = R * 0.76; m.cyl(r, r * 0.97, 0.0038, 26, { y: -0.0019, color: 0x8a949c, grad: 0.2 }); m.cyl(0.0036, 0.0046, WATCH.RISE + 0.003, 10, { y: -0.0038 - WATCH.RISE / 2, color: 0xd8b860, grad: 0.3 }); m.cyl(0.0075, 0.0085, 0.0022, 12, { y: -0.0048, color: 0x9a7a34, grad: 0 }); out.face = m.build(); }
  { const m = new Mesher(), r = R * 0.72; m.cyl(r, r, 0.0003, 26, { y: 0.0002, color: DARK, grad: 0 }); for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; m.box(i % 3 ? 0.0014 : 0.0026, 0.0003, i % 3 ? 0.0022 : 0.0044, { x: Math.sin(a) * r * 0.84, y: 0.0005, z: Math.cos(a) * r * 0.84, ry: a, color: i % 3 ? 0x8fb8a0 : 0xd8f4dc, grad: 0 }); } out.dial = m.build(); }   // (it glows a little by itself: it is read in the dark)
  { const m = new Mesher(), l = R * 0.6; m.box(0.0062, 0.0009, l * 0.72, { z: -l * 0.3, y: 0.0014, color: ORANGE, grad: 0 }); m.cone(0.0074, 0.0098, 3, { z: -l * 0.8, y: 0.0014, rx: -PI / 2, sy: 1, color: ORANGE, grad: 0 }); m.box(0.0032, 0.0009, l * 0.34, { z: l * 0.2, y: 0.0014, color: 0xe8e4d8, grad: 0 }); m.cyl(0.0034, 0.0038, 0.0018, 12, { y: 0.0016, color: 0xe8e4d8, grad: 0 }); out.hand = m.build(); }
  return (GEO = out);
}
export const tris = () => Object.values(parts()).reduce((s, g) => s + g.index.count / 3, 0);
let MATS = null; const mats = () => MATS || (MATS = { lit: lambert(), own: basic({ toneMapped: false }) });
export class WatchLook {
  constructor(root) {
    const P = parts(), M = mats(), G = this.g = new THREE.Group(); G.matrixAutoUpdate = false; const put = (g, m, to) => { const q = new THREE.Mesh(g, m); q.frustumCulled = false; to.add(q); return q; };
    put(P.body, M.lit, G); this.ring = put(P.ring, M.lit, G); this.face = put(P.face, M.lit, G); put(P.dial, M.own, this.face); this.hand = put(P.hand, M.own, this.face); root.add(G); this.root = root;
  }
  // on the arm (o: gait.js's out: E elbow, W wrist, Y the back of the hand). ring, hand: rad, clockwise; pop 0..1. Its frame: y out of the glass, z on toward the hand, so held across before him x is up: the dial's twelve
  set(o, k, ring, hand, pop) {
    _f.subVectors(o.W, o.E).normalize(); _y.copy(o.Y).addScaledVector(_f, -o.Y.dot(_f)).normalize(); _x.crossVectors(_y, _f).normalize(); _p.copy(o.W).addScaledVector(_f, -WATCH.BACK * k);
    this.g.matrix.makeBasis(_x, _y, _f).scale(_s.setScalar(k * WATCH.BIG)).setPosition(_p); this.g.matrixWorldNeedsUpdate = true; this.ring.rotation.y = -PI / 2 - ring; this.face.rotation.y = -PI / 2; this.hand.rotation.y = -hand; this.face.position.y = WATCH.TOP - 0.0022 + WATCH.RISE * pop; return this;
  }
  // the dial's own ways: out of the glass, twelve o'clock, three o'clock
  axes() { return [[_y.x, _y.y, _y.z], [_x.x, _x.y, _x.z], [_f.x, _f.y, _f.z]]; }
  // the middle of the face, in the house
  top(v = new V()) { return v.set(0, this.face.position.y, 0).applyMatrix4(this.g.matrix); }
  show(v) { this.g.visible = v; }
  dispose() { this.root.remove(this.g); }
}
const _f = new V(), _y = new V(), _x = new V(), _p = new V(), _s = new V();

// ---- the hologram. mode 0: his own, the picture as it is; 1: what others see of it from any side: light with something moving in it, and nothing to read
const VERT = 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const FRAG = `varying vec2 vU; uniform sampler2D uPic, uName; uniform float uT, uOpen, uSig, uMode, uSolid, uAsp; uniform vec2 uSize; uniform vec3 uCol; uniform vec4 uTag;
float h2(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float ns(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
void main() { vec2 q = (vU - 0.5) * vec2(uAsp, 1.0); float ow = 1.0 - pow(1.0 - clamp(uOpen * 1.6, 0.0, 1.0), 3.0), oh = pow(clamp(uOpen * 1.6 - 0.6, 0.0, 1.0), 0.6);   // (it comes as a line and opens)
  vec2 half_ = vec2(uAsp * 0.5 * ow, 0.5 * max(0.012, oh)) - 0.004; float r = min(0.05, half_.y), d = length(max(abs(q) - half_ + r, 0.0)) - r, e = fwidth(d) + 1e-5, in_ = 1.0 - smoothstep(-e, e, d); if (in_ < 0.004) discard;
  vec2 u = vec2(q.x / uAsp, q.y / max(0.02, oh)) + 0.5; vec3 c; float a = uSolid;
  if (uMode < 0.5) { vec3 pic = texture2D(uPic, u).rgb; float sn = h2(floor(u * vec2(170.0, 96.0)) + floor(uT * 24.0) * 7.3), bar = smoothstep(0.12, 0.0, abs(fract(u.y + uT * 0.31) - 0.5)); vec3 no = uCol * (0.10 + 0.34 * sn * sn + 0.16 * bar); c = mix(no, pic, uSig);
    c = c * 1.06 + uCol * 0.035; c *= 0.965 + 0.035 * sin(u.y * 640.0); vec2 n = (u - uTag.xy) / uTag.zw; if (n.x > 0.0 && n.x < 1.0 && n.y > 0.0 && n.y < 1.0) { vec4 t = texture2D(uName, n); c = mix(c, t.rgb, t.a * oh); } }
  else { float w = ns(u * vec2(5.0, 3.0) + vec2(uT * 0.35, sin(uT * 0.4))) * 0.6 + ns(u * vec2(11.0, 7.0) - uT * 0.5) * 0.4; c = uCol * (0.34 + 1.35 * w * w) + vec3(0.16, 0.2, 0.22) * smoothstep(0.5, 0.8, w); c *= 0.93 + 0.07 * sin(u.y * 300.0 - uT * 9.0); a = 0.7; }
  float ed = smoothstep(-0.022, -0.002, d); c += uCol * ed * 0.75; c += vec3(1.0) * (1.0 - oh) * 0.8; gl_FragColor = vec4(c, max(a, ed) * in_); }`;
const BEAM = 'varying vec2 vU; uniform vec3 uCol; uniform float uK, uT; void main() { float s = 1.0 - abs(vU.x * 2.0 - 1.0); gl_FragColor = vec4(uCol * uK * (0.34 * pow(1.0 - vU.y, 1.3) + 0.05) * smoothstep(0.0, 0.35, s) * (0.93 + 0.07 * sin(uT * 31.0)), 1.0); }';
let NONE = null; const none = () => NONE || (NONE = (() => { const t = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1); t.needsUpdate = true; return t; })());
export const GLOW = [0.42, 0.86, 1.0];
export class HoloLook {
  constructor(scene, mine) {
    this.scene = scene; this.mine = mine; this.u = { uPic: { value: none() }, uName: { value: none() }, uT: { value: 0 }, uOpen: { value: 0 }, uSig: { value: 0 }, uMode: { value: mine ? 0 : 1 }, uSolid: { value: 0.93 }, uAsp: { value: 16 / 9 }, uSize: { value: new THREE.Vector2(1, 1) }, uCol: { value: new V(...GLOW) }, uTag: { value: new THREE.Vector4(0.03, 0.045, 0.3, 0.1) } };
    // (his own is before everything there is: a wall or a friend's shoulder never cuts into it; and written as it is, no tone mapping: the picture in it has been through that already)
    this.m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, depthTest: !mine, side: THREE.DoubleSide, toneMapped: false })); this.m.renderOrder = mine ? 40 : 7;
    const g = new THREE.BufferGeometry(); this.p = new Float32Array(12); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.b = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uCol: this.u.uCol, uK: { value: 0 }, uT: this.u.uT }, vertexShader: VERT, fragmentShader: BEAM, transparent: true, depthWrite: false, depthTest: true, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false })); this.b.renderOrder = mine ? 39 : 6;
    for (const q of [this.m, this.b]) { q.frustumCulled = false; q.visible = false; scene.add(q); } this.m.matrixAutoUpdate = false;
  }
  // at: its middle; X U: its way right and up (unit); w: how wide, m; from: the face; open 0..1
  set(at, X, U, w, from, open, t) {
    const h = w / this.u.uAsp.value; this.m.visible = this.b.visible = open > 0.01; if (!this.m.visible) return; _z.crossVectors(X, U); this.m.matrix.makeBasis(_a.copy(X).multiplyScalar(w), _b.copy(U).multiplyScalar(h), _z).setPosition(at); this.m.matrixWorldNeedsUpdate = true; this.u.uOpen.value = open; this.u.uT.value = t % 997; this.b.material.uniforms.uK.value = Math.min(1, open * 1.5);
    const P = this.p, q = 0.012, k = Math.min(1, open * 1.6); [[from, -q, 0], [from, q, 0], [at, w * 0.47 * k, -h * 0.5], [at, -w * 0.47 * k, -h * 0.5]].forEach(([o, x, y], i) => { P[i * 3] = o.x + X.x * x + U.x * y; P[i * 3 + 1] = o.y + X.y * x + U.y * y; P[i * 3 + 2] = o.z + X.z * x + U.z * y; }); this.b.geometry.attributes.position.needsUpdate = true;
  }
  hide() { this.m.visible = this.b.visible = false; }
  dispose() { for (const q of [this.m, this.b]) { this.scene.remove(q); q.geometry.dispose(); q.material.dispose(); } }
}
const _z = new V(), _a = new V(), _b = new V();

// ---- the name: a line of light over the shut watch, and in the corner of the hologram
export class NameLook {
  constructor(scene) { const c = this.c = document.createElement('canvas'); c.width = 384; c.height = 72; this.t = new THREE.CanvasTexture(c); this.t.colorSpace = THREE.NoColorSpace; this.t.generateMipmaps = false; this.t.minFilter = THREE.LinearFilter; this.key = '';
    this.m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: { uT: { value: this.t }, uK: { value: 0 } }, vertexShader: VERT, fragmentShader: 'varying vec2 vU; uniform sampler2D uT; uniform float uK; void main() { vec4 t = texture2D(uT, vU); gl_FragColor = vec4(t.rgb, t.a * uK); }', transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, toneMapped: false })); this.m.matrixAutoUpdate = false; this.m.frustumCulled = false; this.m.visible = false; this.m.renderOrder = 41; scene.add(this.m); }
  write(name, color) { const k = name + color; if (k === this.key) return; this.key = k; const x = this.c.getContext('2d'), W = 384, H = 72; x.clearRect(0, 0, W, H); let s = 46; const font = () => { x.font = `900 ${s}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`; }; font(); while (s > 18 && x.measureText(name).width > W - 66) { s -= 2; font(); } const w = this.w = Math.min(W, x.measureText(name).width + 58); x.fillStyle = 'rgba(4,16,24,.78)'; x.beginPath(); x.roundRect(2, 6, w - 4, H - 12, 14); x.fill(); x.fillStyle = color; x.beginPath(); x.arc(25, H / 2, 9, 0, 7); x.fill(); x.fillStyle = '#d8f6ff'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(name, 43, H / 2 + 2); this.t.needsUpdate = true; }
  set(at, X, U, h, k) { this.m.visible = k > 0.01; if (!this.m.visible) return; const w = h * 384 / 72; _z.crossVectors(X, U); _p.copy(at).addScaledVector(X, w * (0.5 - (this.w || 384) / 768)); this.m.matrix.makeBasis(_a.copy(X).multiplyScalar(w), _b.copy(U).multiplyScalar(h), _z).setPosition(_p); this.m.matrixWorldNeedsUpdate = true; this.m.material.uniforms.uK.value = k; }
}
