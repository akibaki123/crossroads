// CARDS, CHIPS AND LITTLE SIGNS for the tables of the casino (blackjack; the poker table and the roulettes may use it). One draw each, any number of tables share the pictures. Metres; a table's own frame, y up.
//   lit(material, lamp)        the hall's painted light on a material of ours (lamp: [r, g, b] from ctx.lightAt)
//   new Cards(group, n, lamp)  .make(face) -> { face, x, y, z, yaw, flip, tip, on }: put numbers in it, call .commit() once a frame. flip 0 face up, PI face down; tip: its near edge lifted (radians)
//                              (thick: 26 makes half a pack of it; k: so many times as large)
//   new Chips(group, n, lamp)  .make(gold) -> { n, x, y, z, on, of }: a pile worth n (of: so many chips of just that worth; n 'D': the dealer's button; q: a quaternion, one chip any way up, see commit)
//   new Signs(group, n)        .set(i, text, x, y, z, kind)  a small plate that faces the camera; kind 'n' plain, 'on' his turn, 'bad', 'good'
// The faces are the house's own (games/mau-mau, card-art.js): suit S H D C * 13 + rank 2..A.
import * as THREE from 'three';
import { drawFace, drawBack, drawBlank, W as CW, H as CH } from '../../../../../mau-mau/src/view/card-art.js';
export const CARD = { w: 0.118, h: 0.165, t: 0.0011 }, CHIP = { r: 0.029, h: 0.0075 }, WORTH = [500, 100, 50, 10];
const SUITS = ['S', 'H', 'D', 'C'], RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'], COLS = 11, ROWS = 5, BACK = 52, EDGE = 53, SC = 1.25;
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }, tex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
export function lit(m, lamp, key = '', vertex = null) {
  const U = { value: new THREE.Color(...lamp) }; m.userData.lamp = U;
  m.onBeforeCompile = (s) => { s.uniforms.uLamp = U; s.fragmentShader = 'uniform vec3 uLamp;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * uLamp;'); if (vertex) s.vertexShader = vertex.head + s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n' + vertex.uv); };
  m.customProgramCacheKey = () => 'lit' + key; return m;
}
let ATLAS = null, CHIPART = null;
export function cardAtlas() {
  if (ATLAS) return ATLAS; const c = canvas(COLS * CW * SC, ROWS * CH * SC), x = c.getContext('2d');
  for (let i = 0; i < 54; i++) { x.save(); x.translate((i % COLS) * CW * SC, Math.floor(i / COLS) * CH * SC); x.scale(SC, SC); x.beginPath(); x.rect(0, 0, CW, CH); x.clip(); if (i < 52) drawFace(x, RANKS[i % 13], SUITS[Math.floor(i / 13)]); else if (i === BACK) drawBack(x); else drawBlank(x); x.restore(); }
  return (ATLAS = tex(c));
}
function cardGeo() { // a thin slab with round corners, its face up, its top away from the player (-z)
  const { w, h, t } = CARD, r = 0.0105, R = [], P = [], N = [], U = [], S = [], I = []; for (const [sx, sz, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let k = 0; k <= 3; k++) { const a = (a0 + k / 3) * Math.PI / 2; R.push([sx * (w / 2 - r) + Math.cos(a) * r, sz * (h / 2 - r) + Math.sin(a) * r, Math.cos(a), Math.sin(a)]); }
  const n = R.length, v = (x, y, z, nx, ny, nz, side) => { P.push(x, y, z); N.push(nx, ny, nz); U.push(side === 1 ? 0.5 - x / w : 0.5 + x / w, 0.5 - z / h); S.push(side); return P.length / 3 - 1; };
  for (const [side, y] of [[0, t / 2], [1, -t / 2]]) { const b = P.length / 3; for (const [x, z] of R) v(x, y, z, 0, side ? -1 : 1, 0, side); for (let i = 1; i < n - 1; i++) if (side) I.push(b, b + i, b + i + 1); else I.push(b, b + i + 1, b + i); }
  const b = P.length / 3; for (const [x, z, nx, nz] of R) { v(x, t / 2, z, nx, 0, nz, 2); v(x, -t / 2, z, nx, 0, nz, 2); } for (let i = 0; i < n; i++) { const a = b + i * 2, c = b + ((i + 1) % n) * 2; I.push(a, c, a + 1, c, c + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('aSide', new THREE.Float32BufferAttribute(S, 1)); g.setIndex(I); return g;
}
const HALF = new THREE.Quaternion(1, 0, 0, 0), M4 = new THREE.Matrix4(), E = new THREE.Euler(0, 0, 0, 'YXZ'), Q = new THREE.Quaternion(), V = new THREE.Vector3(), SIZE = new THREE.Vector3();
class Many { // equal things in one draw: only those that are on are written
  constructor(o, g, m, n) { this.mesh = new THREE.InstancedMesh(g, m, n); this.mesh.userData.loose = true; this.mesh.frustumCulled = false; this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.mesh.count = 0; this.n = n; this.L = []; o.add(this.mesh); }
  drop(q) { const i = this.L.indexOf(q); if (i >= 0) this.L.splice(i, 1); }
  clear() { this.L.length = 0; }
  dispose() { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.mesh.dispose(); }
}
export class Cards extends Many {
  constructor(o, n, lamp) {
    const g = cardGeo(), a = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aFace', a);
    super(o, g, lit(new THREE.MeshStandardMaterial({ map: cardAtlas(), roughness: 0.55 }), lamp, 'card', { head: 'attribute float aSide, aFace;\n', uv: `float tile = aSide < 0.5 ? aFace : aSide < 1.5 ? ${BACK}. : ${EDGE}.; vec2 q = aSide < 1.5 ? uv : vec2(0.5); vMapUv = vec2((mod(tile, ${COLS}.) + 0.012 + q.x * 0.976) / ${COLS}., 1.0 - (floor(tile / ${COLS}.) + 0.012 + (1.0 - q.y) * 0.976) / ${ROWS}.);` }), n); this.face = a;
  }
  make(face, p = {}) { const q = { face, x: 0, y: 0, z: 0, yaw: 0, flip: 0, tip: 0, on: true, ...p }; this.L.push(q); return q; }
  commit() { let k = 0; for (const c of this.L) { if (!c.on || k >= this.n) continue; Q.setFromEuler(E.set(c.tip, c.yaw, c.flip)); M4.compose(V.set(c.x, c.y + CARD.t / 2 * (c.thick || 1), c.z), Q, SIZE.set(c.k || 1, c.thick || 1, c.k || 1)); this.mesh.setMatrixAt(k, M4); this.face.array[k++] = c.face < 0 ? EDGE : c.face; } this.mesh.count = k; this.mesh.instanceMatrix.needsUpdate = this.face.needsUpdate = true; }
}
const TINT = ['#6a3aa8', '#1d1b22', '#c42a30', '#2a62b8'];
function chipArt() { // for each worth a column: its top (128 x 128) and under it its edge (128 x 32)
  if (CHIPART) return CHIPART; const c = canvas(640, 256), x = c.getContext('2d'); WORTH.forEach((v, i) => { x.save(); x.translate(i * 128, 0); x.fillStyle = TINT[i]; x.fillRect(0, 0, 128, 256); x.translate(64, 64); x.fillStyle = '#f7efdc'; for (let k = 0; k < 8; k++) { x.save(); x.rotate(k * Math.PI / 4); x.fillRect(-9, -66, 18, 22); x.restore(); } x.beginPath(); x.arc(0, 0, 41, 0, 7); x.fill(); x.lineWidth = 3; x.strokeStyle = TINT[i]; x.beginPath(); x.arc(0, 0, 35, 0, 7); x.stroke(); x.fillStyle = TINT[i]; x.font = `900 ${v > 99 ? 33 : 42}px "Trebuchet MS", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(v, 0, 2); x.restore(); x.fillStyle = '#f7efdc'; for (let k = 0; k < 4; k++) x.fillRect(i * 128 + k * 32 + 9, 134, 14, 52); x.fillStyle = 'rgba(0,0,0,.45)'; x.fillRect(i * 128, 180, 128, 6); });
  x.fillStyle = '#f7f2e4'; x.fillRect(512, 0, 128, 256); x.fillStyle = '#1d1b22'; x.beginPath(); x.arc(576, 64, 52, 0, 7); x.arc(576, 64, 47, 0, 7, true); x.fill(); x.font = '900 74px "Trebuchet MS", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('D', 577, 68);
  return (CHIPART = tex(c));
}
export const count = (n) => WORTH.map((v) => { const k = Math.floor(n / v); n -= k * v; return k; });
export const height = (n) => count(n).reduce((a, b) => a + b, 0) * CHIP.h;
export class Chips extends Many {
  constructor(o, n, lamp) {
    const g = new THREE.CylinderGeometry(CHIP.r, CHIP.r, 1, 16, 1).toNonIndexed(), P = g.attributes.position, N = g.attributes.normal, keep = []; for (let i = 0; i < P.count; i += 3) if (N.getY(i) > -0.5) keep.push(i, i + 1, i + 2);   // (no underside)
    const h = new THREE.BufferGeometry(); for (const [k, s] of [['position', 3], ['normal', 3], ['uv', 2]]) h.setAttribute(k, new THREE.Float32BufferAttribute(keep.flatMap((i) => Array.from(g.attributes[k].array.slice(i * s, i * s + s))), s)); h.translate(0, 0.5, 0); g.dispose();
    const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2); a.setUsage(THREE.DynamicDrawUsage); h.setAttribute('aChip', a);
    super(o, h, lit(new THREE.MeshStandardMaterial({ map: chipArt(), roughness: 0.5 }), lamp, 'chip', { head: 'attribute vec2 aChip; varying vec3 vEdge;\n', uv: 'vEdge = vec3(aChip, normal.y > 0.5 ? -1.0 : position.y * aChip.y); vMapUv = normal.y > 0.5 ? vec2((aChip.x + 0.02 + uv.x * 0.96) / 5.0, 0.51 + uv.y * 0.48) : vec2((aChip.x + 0.01 + fract(uv.x * 2.0) * 0.98) / 5.0, 0.38);' }), n); this.chip = a; const was = this.mesh.material.onBeforeCompile;
    this.mesh.material.onBeforeCompile = (s) => { was(s); s.fragmentShader = 'varying vec3 vEdge;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\nif (vEdge.z >= 0.0) { float e = abs(fract(vEdge.z) - 0.5), w = fwidth(vEdge.z); diffuseColor.rgb *= 1.0 - 0.55 * smoothstep(0.38, 0.5, e) * clamp(1.5 - w * 2.0, 0.0, 1.0); }'); };
  }
  make(n, p = {}) { const q = { n, x: 0, y: 0, z: 0, on: true, ...p }; this.L.push(q); return q; }
  commit() { let k = 0; for (const c of this.L) { if (!c.on || !c.n) continue;
    if (c.q) { // one chip any way up: q its turn, x y z its MIDDLE, k so many times as large; tipped far enough its underside is a second, very thin one
      const s = c.k || 1, i = WORTH.indexOf(c.n), h = CHIP.h * s; for (let f = 0; f < 2 && k < this.n; f++) { if (f) { if (1 - 2 * (c.q.x * c.q.x + c.q.z * c.q.z) > 0.96) break; Q.copy(c.q).multiply(HALF); } else Q.copy(c.q); V.set(0, f ? h / 2 - h * 0.02 : -h / 2, 0).applyQuaternion(Q); V.x += c.x; V.y += c.y; V.z += c.z; M4.compose(V, Q, SIZE.set(f ? s * 0.995 : s, f ? h * 0.03 : h, f ? s * 0.995 : s)); this.mesh.setMatrixAt(k, M4); this.chip.array[k * 2] = i; this.chip.array[k++ * 2 + 1] = 1; } continue; }
    Q.setFromEuler(E.set(0, c.yaw || 0, 0)); let y = c.y; if (c.n === 'D') { if (k < this.n) { M4.compose(V.set(c.x, y, c.z), Q, SIZE.set(1.3, 0.009, 1.3)); this.mesh.setMatrixAt(k, M4); this.chip.array[k * 2] = 4; this.chip.array[k++ * 2 + 1] = 1; } continue; } (c.of ? WORTH.map((v) => (v === c.n ? c.of : 0)) : count(c.n)).forEach((m, i) => { if (!m || k >= this.n) return; M4.compose(V.set(c.x, y, c.z), Q, SIZE.set(1, m * CHIP.h, 1)); y += m * CHIP.h; this.mesh.setMatrixAt(k, M4); this.chip.array[k * 2] = i; this.chip.array[k++ * 2 + 1] = m; }); } this.mesh.count = k; this.mesh.instanceMatrix.needsUpdate = this.chip.needsUpdate = true; }
}
const LOOK = { n: ['rgba(28,15,10,.86)', '#ffeed2'], on: ['#ffc35a', '#1c0f0a'], bad: ['#8a231d', '#ffe6d8'], good: ['#f6e7c4', '#8a231d'] };
export class Signs {
  constructor(o, n = 20) {
    this.n = n; this.c = canvas(1024, Math.ceil(n / 4) * 112); this.x = this.c.getContext('2d'); this.map = tex(this.c); this.map.anisotropy = 4; this.T = Array(n).fill(null); const g = new THREE.PlaneGeometry(1, 0.4375), a = new THREE.InstancedBufferAttribute(new Float32Array(n), 1), rows = Math.ceil(n / 4); g.setAttribute('aFace', a); for (let i = 0; i < n; i++) a.array[i] = i;
    const m = new THREE.MeshBasicMaterial({ map: this.map, transparent: true, depthWrite: false, toneMapped: false }); m.onBeforeCompile = (s) => { s.vertexShader = 'attribute float aFace;\n' + s.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>\nvMapUv = vec2((mod(aFace, 4.0) + uv.x) / 4.0, 1.0 - (floor(aFace / 4.0) + 1.0 - uv.y) / ${rows}.0);`).replace('#include <project_vertex>', 'vec4 mvPosition = modelViewMatrix * vec4(instanceMatrix[3].xyz, 1.0); float grow = instanceMatrix[0][0] * clamp(-mvPosition.z / 1.6, 0.75, 3.0); mvPosition.xy += position.xy * grow; gl_Position = projectionMatrix * mvPosition;'); };
    m.customProgramCacheKey = () => 'signs' + rows; this.mesh = new THREE.InstancedMesh(g, m, n); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5; o.add(this.mesh); for (let i = 0; i < n; i++) this.set(i, '');
  }
  set(i, text, x = 0, y = 0, z = 0, kind = 'n', size = 0.17) {
    if (i >= this.n) return; M4.makeScale(text ? size : 0, text ? size : 0, text ? size : 0).setPosition(x, y, z); this.mesh.setMatrixAt(i, M4); this.mesh.instanceMatrix.needsUpdate = true; const k = text + '|' + kind; if (!text || this.T[i] === k) return; this.T[i] = k;
    const c = this.x, X = (i % 4) * 256, Y = Math.floor(i / 4) * 112; c.clearRect(X, Y, 256, 112); c.font = '900 74px "Trebuchet MS", sans-serif'; const w = Math.min(248, Math.max(110, c.measureText(text).width + 44)); c.fillStyle = LOOK[kind][0]; c.beginPath(); c.roundRect(X + 128 - w / 2, Y + 6, w, 100, 46); c.fill(); c.fillStyle = LOOK[kind][1]; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, X + 128, Y + 60, 226); this.map.needsUpdate = true;
  }
  dispose() { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); this.map.dispose(); this.mesh.material.dispose(); this.mesh.dispose(); }
}
