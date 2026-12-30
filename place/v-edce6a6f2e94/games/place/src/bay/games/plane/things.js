// What the red plane is made of. Our own drawing. Everything still or stiff is one mesh each; numbers, smoke and parachutes are one draw a kind.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { strip, DECK, HEAD } from './path.js';
export const BOARD = [0.42, 2.74, 1.96];                                      // the board: its middle, its width (the spot's frame)
export const RED = 0xd3303f, CREAM = 0xfff0d2, WOOD = 0x6b4426, DARK = 0x2a2230, BRASS = 0xd9a441;
export const B = (w, h, d) => new THREE.BoxGeometry(w, h, d), C = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n), Sp = (r, a = 12, b = 8) => new THREE.SphereGeometry(r, a, b);
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
export function piece(g, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) { g = g.index ? g.toNonIndexed() : g; g.applyMatrix4(M.compose(new THREE.Vector3(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), new THREE.Vector3(sx, sy, sz))); g.deleteAttribute('uv'); const n = g.attributes.position.count, k = new THREE.Color(c), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) k.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }
const rod = (a, b, r, c) => { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), l = d.length(), g = C(r, r, l, 6); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); return piece(g, c, A.x + d.x * l / 2, A.y + d.y * l / 2, A.z + d.z * l / 2); };
export const merge = (L) => mergeGeometries(L);
export const paint = (own = 0.3) => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.05 }); m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `totalEmissiveRadiance += diffuseColor.rgb * ${own.toFixed(2)};`); }; m.customProgramCacheKey = () => 'plane' + own; return m; };

// nose +z, the wheels stand on y 0; 4.6 m from tip to tip, 3.5 long
export function planeGeo() {
  const Y = 1.02, L = [], body = new THREE.LatheGeometry([[0.05, -1.95], [0.13, -1.7], [0.24, -1.1], [0.36, -0.4], [0.42, 0.3], [0.43, 1.05]].map((p) => new THREE.Vector2(...p)), 14).rotateX(Math.PI / 2);
  L.push(piece(body, RED, 0, Y, 0), piece(C(0.45, 0.45, 0.34, 16), CREAM, 0, Y, 1.2, Math.PI / 2), piece(C(0.33, 0.45, 0.1, 16), DARK, 0, Y, 1.41, Math.PI / 2), piece(Sp(0.13), BRASS, 0, Y, 1.5, 0, 0, 0, 1, 1, 1.5));
  for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; L.push(piece(C(0.06, 0.06, 0.12, 6), 0x8a8490, Math.cos(a) * 0.47, Y + Math.sin(a) * 0.47, 1.2, 0, 0, a + Math.PI / 2)); }
  const wing = (y, z, half, chord) => { L.push(piece(B(half * 2, 0.07, chord), RED, 0, y, z)); for (const s of [-1, 1]) L.push(piece(C(chord / 2 + 0.01, chord / 2 + 0.01, 0.09, 14), CREAM, s * half, y, z), piece(B(0.34, 0.09, chord + 0.02), CREAM, s * (half - 0.17), y, z)); };
  wing(1.86, 0.42, 1.9, 0.8); wing(0.78, 0.3, 1.78, 0.74);
  for (const s of [-1, 1]) { for (const z of [0.12, 0.62]) L.push(rod([s * 1.5, 0.8, z - 0.08], [s * 1.55, 1.85, z], 0.028, WOOD), rod([s * 0.25, 1.35, z], [s * 0.42, 1.85, z], 0.024, WOOD)); L.push(rod([s * 0.5, 0.8, 0.3], [s * 1.5, 1.84, 0.4], 0.008, DARK), rod([s * 0.5, 1.84, 0.4], [s * 1.5, 0.8, 0.3], 0.008, DARK));
    L.push(rod([s * 0.2, 0.7, 0.75], [s * 0.55, 0.22, 0.85], 0.035, WOOD), rod([s * 0.2, 0.7, 0.35], [s * 0.55, 0.22, 0.85], 0.03, WOOD), piece(C(0.23, 0.23, 0.12, 14), DARK, s * 0.6, 0.23, 0.85, 0, 0, Math.PI / 2), piece(C(0.1, 0.1, 0.14, 10), CREAM, s * 0.6, 0.23, 0.85, 0, 0, Math.PI / 2)); }
  L.push(rod([-0.6, 0.23, 0.85], [0.6, 0.23, 0.85], 0.025, DARK), piece(B(1.5, 0.05, 0.45), RED, 0, Y + 0.05, -1.7), piece(C(0.226, 0.226, 0.07, 14), CREAM, 0.75, Y + 0.05, -1.7), piece(C(0.226, 0.226, 0.07, 14), CREAM, -0.75, Y + 0.05, -1.7), piece(B(0.05, 0.55, 0.45), RED, 0, Y + 0.33, -1.72), piece(C(0.226, 0.226, 0.07, 14), CREAM, 0, Y + 0.6, -1.72, 0, 0, Math.PI / 2), rod([0, 0.95, -1.75], [0, 0.72, -1.95], 0.03, DARK));
  // the hole he sits in, his shoulders, his head in a leather cap, goggles, a scarf that flies behind
  L.push(piece(new THREE.TorusGeometry(0.27, 0.045, 6, 16), WOOD, 0, Y + 0.37, -0.32, Math.PI / 2), piece(C(0.25, 0.25, 0.03, 14), DARK, 0, Y + 0.355, -0.32), piece(Sp(0.23), 0x7a5230, 0, Y + 0.42, -0.32, 0, 0, 0, 1.05, 0.75, 0.8), piece(Sp(0.19, 14, 10), 0xf0b890, 0, Y + 0.76, -0.3), piece(new THREE.SphereGeometry(0.205, 14, 8, 0, 6.3, 0, 1.75), 0x6a4022, 0, Y + 0.78, -0.33, -0.25), piece(B(0.3, 0.045, 0.05), DARK, 0, Y + 0.83, -0.135), piece(Sp(0.03), 0xd89070, 0, Y + 0.74, -0.1), piece(B(0.16, 0.035, 0.02), 0x5a3018, 0, Y + 0.695, -0.125));
  for (const s of [-1, 1]) L.push(piece(C(0.062, 0.062, 0.05, 10), 0x9fe0ff, s * 0.075, Y + 0.83, -0.115, Math.PI / 2), piece(B(0.05, 0.16, 0.1), 0x6a4022, s * 0.19, Y + 0.68, -0.3)); L.push(piece(new THREE.TorusGeometry(0.15, 0.05, 6, 12), CREAM, 0, Y + 0.58, -0.31, Math.PI / 2), piece(B(0.13, 0.03, 0.34), CREAM, 0.1, Y + 0.6, -0.6, 0.15, 0.1), piece(B(0.13, 0.03, 0.3), CREAM, 0.14, Y + 0.63, -0.9, -0.12, 0.2));
  return merge(L);
}
export const armGeo = () => merge([piece(C(0.055, 0.065, 0.42, 8), 0x7a5230, 0, 0.2, 0), piece(Sp(0.08), 0xf0b890, 0, 0.46, 0)]);          // (from the shoulder up)
export const propGeo = () => merge([piece(B(0.13, 1.5, 0.03), WOOD, 0, 0, 0, 0, 0.35), piece(B(0.135, 0.14, 0.034), BRASS, 0, 0.7, 0), piece(B(0.135, 0.14, 0.034), BRASS, 0, -0.7, 0)]);

// the stand (the spot's frame) and the little gate where the pier begins (the bay's metres); m: the stand's place
export function stillGeo(m) {
  const L = []; L.push(piece(B(2.5, 0.95, 0.7), RED, 0, 0.475, 0), piece(B(2.66, 0.08, 0.9), CREAM, 0, 0.98, 0.02), piece(B(2.56, 0.1, 0.76), WOOD, 0, 0.05, 0)); for (let i = 0; i < 6; i++) L.push(piece(B(0.03, 0.8, 0.02), 0x8a1c28, -1.05 + i * 0.42, 0.5, 0.355));
  // the board hangs from an arm on one post, so the strip and the sky on its left stay open to whoever plays
  { const [x, y, w] = BOARD, h = w * 0.479, q = 0.07; L.push(piece(B(0.13, 3.7, 0.13), WOOD, 1.52, 1.85, -0.44), piece(B(2.3, 0.1, 0.1), WOOD, 0.5, 3.52, -0.44), rod([1.5, 2.9, -0.44], [0.95, 3.5, -0.44], 0.04, WOOD), piece(Sp(0.09), BRASS, 1.52, 3.76, -0.44), piece(Sp(0.07), BRASS, -0.66, 3.52, -0.44)); for (const s of [-1, 1]) L.push(rod([x + s * w * 0.4, y + h / 2, -0.4], [x + s * w * 0.4, 3.5, -0.44], 0.018, BRASS));
    L.push(piece(B(w + 0.06, h + 0.06, 0.1), DARK, x, y, -0.36)); for (const s of [-1, 1]) L.push(piece(B(w + q * 2, q, 0.16), BRASS, x, y + s * (h / 2 + q / 2), -0.34), piece(B(q, h, 0.16), BRASS, x + s * (w / 2 + q / 2), y, -0.34)); }
  // a little plane on a stick on top, so one knows from afar
  L.push(piece(C(0.03, 0.03, 0.4, 6), WOOD, 0, 3.68, -0.44), piece(Sp(0.12), RED, 0, 3.92, -0.36, 0, 0, 0, 2.6, 0.9, 0.9), piece(B(0.18, 0.03, 1.1), CREAM, 0.08, 3.97, -0.36), piece(B(0.1, 0.03, 0.4), CREAM, -0.28, 3.95, -0.36), piece(B(0.1, 0.16, 0.03), RED, -0.28, 4.02, -0.36));
  for (const g of L) g.applyMatrix4(m);
  const y = DECK, U = -3.85, post = (u, lat) => { const [x, z] = strip(u, lat); for (let i = 0; i < 4; i++) L.push(piece(C(0.055, 0.055, 0.24, 8), i % 2 ? RED : CREAM, x, y + 0.12 + i * 0.24, z)); L.push(piece(Sp(0.08), BRASS, x, y + 1.0, z), piece(C(0.15, 0.17, 0.06, 10), DARK, x, y + 0.03, z)); return [x, y + 0.86, z]; };
  for (const s of [-1, 1]) { const a = post(U, s * 2.2), b = post(U, s * 0.72); let was = a; for (let i = 1; i <= 7; i++) { const u = i / 7, p = [a[0] + (b[0] - a[0]) * u, a[1] - Math.sin(u * Math.PI) * 0.16, a[2] + (b[2] - a[2]) * u]; L.push(rod(was, p, 0.028, i % 2 ? RED : CREAM)); was = p; } }
  { const [x, z] = strip(U, 1.46); L.push(piece(C(0.21, 0.21, 0.03, 20), CREAM, x, y + 0.5, z, Math.PI / 2, 0, 0), piece(C(0.18, 0.18, 0.036, 20), RED, x, y + 0.5, z, Math.PI / 2, 0, 0), piece(B(0.26, 0.07, 0.042), CREAM, x, y + 0.5, z), piece(B(0.012, 0.16, 0.012), DARK, x, y + 0.72, z)); void HEAD; }
  return merge(L);
}
// under which he hangs himself (core/ride.js): the same parachute without the box, its cloth in stripes, seen from inside too
export const canopyGeo = () => { const g = chuteGeo(true), c = g.attributes.color, p = g.attributes.position, A = new THREE.Color(0xffc22e), B1 = new THREE.Color(0xe2453a); for (let i = 0; i < c.count; i += 3) if (p.getY(i) + p.getY(i + 1) + p.getY(i + 2) > 2.2 && c.getX(i) > 0.95) { const a = Math.atan2(p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2), p.getX(i) + p.getX(i + 1) + p.getX(i + 2)), q = Math.floor(a / 6.2832 * 12 + 12) % 2 ? A : B1; for (let j = 0; j < 3; j++) q.toArray(c.array, (i + j) * 3); } return g; };
export const cloth = () => { const m = paint(0.42); m.side = THREE.DoubleSide; return m; };
export const chuteGeo = (bare = false) => { const L = [piece(new THREE.SphereGeometry(0.62, 12, 4, 0, 6.3, 0, 1.25), 0xffffff, 0, 0.55, 0), ...(bare ? [] : [piece(B(0.2, 0.24, 0.2), 0x8a6038, 0, -0.72, 0)])]; for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283 + 0.4; L.push(rod([Math.cos(a) * 0.57, 0.72, Math.sin(a) * 0.57], bare ? [Math.cos(a) < 0 ? -0.075 : 0.075, -0.6, 0] : [0, -0.6, 0], bare ? 0.0028 : 0.012, 0xe8dcc0)); } return merge(L); };

// ---- all the numbers in the air: one draw, always turned to whoever looks
const CH = '0123456789.×+ ', WIDE = { '.': 0.34, ' ': 0.4, '×': 0.62 };
export class Words3 {
  constructor(max) {
    const c = document.createElement('canvas'); c.width = 64 * CH.length; c.height = 96; const x = c.getContext('2d'); x.font = '900 82px "Trebuchet MS", sans-serif'; x.textAlign = 'center'; x.lineJoin = 'round'; [...CH].forEach((q, i) => { x.save(); x.beginPath(); x.rect(i * 64, 0, 64, 96); x.clip(); x.strokeStyle = '#000'; x.lineWidth = 15; x.strokeText(q, i * 64 + 32, 77); x.fillStyle = '#fff'; x.fillText(q, i * 64 + 32, 77); x.restore(); });
    const t = this.tex = new THREE.CanvasTexture(c); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; const g = new THREE.InstancedBufferGeometry(), p = new THREE.PlaneGeometry(1, 1); g.index = p.index; g.setAttribute('position', p.attributes.position); g.setAttribute('uv', p.attributes.uv);
    const A = (n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * n), n); a.setUsage(THREE.DynamicDrawUsage); return a; }; g.setAttribute('iAt', this.at = A(4)); g.setAttribute('iOff', this.off = A(3)); g.setAttribute('iCol', this.col = A(4)); g.instanceCount = 0; this.max = max; this.g = g;
    this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: t } }, vertexShader: `attribute vec4 iAt, iCol; attribute vec3 iOff; varying vec2 vU; varying vec4 vC; void main() { vC = iCol; vU = vec2((uv.x + iOff.z) / ${CH.length}.0, uv.y); vec4 q = modelViewMatrix * vec4(iAt.xyz, 1.0); q.xy += (iOff.xy + position.xy * vec2(0.667, 1.0)) * iAt.w; gl_Position = projectionMatrix * q; }`,
      fragmentShader: 'uniform sampler2D uT; varying vec2 vU; varying vec4 vC; void main() { vec4 t = texture2D(uT, vU); if (t.a < 0.02) discard; gl_FragColor = vec4(mix(vec3(0.03, 0.01, 0.03), vC.rgb, t.r), t.a * vC.a);\n#include <colorspace_fragment>\n}' });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 8; this.n = 0;
  }
  begin() { this.n = 0; }
  put(s, x, y, z, size, up, col, a = 1) { let w = 0; for (const q of s) w += WIDE[q] ?? 0.56; let o = -w / 2; for (const q of s) { if (this.n >= this.max) return; const k = WIDE[q] ?? 0.56, i = this.n++; this.at.setXYZW(i, x, y, z, size); this.off.setXYZ(i, o + k / 2, up, CH.indexOf(q)); this.col.setXYZW(i, col.r, col.g, col.b, a); o += k; } }
  end() { this.g.instanceCount = this.n; this.mesh.visible = this.n > 0; for (const a of [this.at, this.off, this.col]) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * a.itemSize); a.needsUpdate = true; } }
  dispose() { this.g.dispose(); this.mat.dispose(); this.tex.dispose(); }
}
export class Smoke {
  constructor(max) {
    const g = new THREE.InstancedBufferGeometry(), p = new THREE.PlaneGeometry(2, 2); g.index = p.index; g.setAttribute('position', p.attributes.position); const A = () => { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); a.setUsage(THREE.DynamicDrawUsage); return a; }; g.setAttribute('iAt', this.at = A()); g.setAttribute('iCol', this.col = A()); this.g = g; this.max = max; this.n = 0;
    this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'attribute vec4 iAt, iCol; varying vec2 vP; varying vec4 vC; varying float vR; void main() { vP = position.xy; vC = iCol; vR = fract(iAt.x * 7.13 + iAt.z * 3.7) * 6.28; vec4 q = modelViewMatrix * vec4(iAt.xyz, 1.0); q.xy += position.xy * iAt.w; gl_Position = projectionMatrix * q; }',
      fragmentShader: 'varying vec2 vP; varying vec4 vC; varying float vR; void main() { float a = atan(vP.y, vP.x), r = length(vP) * (1.08 + 0.05 * sin(a * 5.0 + vR) + 0.03 * sin(a * 9.0 - vR)); float k = smoothstep(1.0, 0.72, r); if (k < 0.01) discard; float up = 0.5 + 0.5 * vP.y / max(0.3, length(vP)) * min(1.0, r * 1.4); gl_FragColor = vec4(vC.rgb * mix(vec3(0.62, 0.5, 0.68), vec3(1.1, 1.0, 0.94), up), vC.a * k);\n#include <colorspace_fragment>\n}' });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 7;
  }
  begin() { this.n = 0; } put(x, y, z, r, col, a) { if (this.n >= this.max || a < 0.01) return; this.at.setXYZW(this.n, x, y, z, r); this.col.setXYZW(this.n++, col.r, col.g, col.b, a); }
  end() { this.g.instanceCount = this.n; this.mesh.visible = this.n > 0; for (const a of [this.at, this.col]) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * 4); a.needsUpdate = true; } } dispose() { this.g.dispose(); this.mat.dispose(); }
}
