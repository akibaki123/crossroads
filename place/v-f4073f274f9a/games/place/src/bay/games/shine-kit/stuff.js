// THE SHINE KIT, what a machine is made of: lacquer, gold, chrome, velvet and lit glass in one material and one draw, mirrored in a small room of lamps that is drawn once for the whole bay.
// Every corner carries its colour, its stuff (OF) and the number of the button it belongs to (0: the body): a button moves and lights up without a draw of its own (hands.js sets `buttons`).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
// [metal, rough, light of its own]: `lacquer` is a candy lacquer (its own colour in the mirror), `lit` is glass with a lamp behind it
export const OF = { lacquer: [0.5, 0.2, 0.26], paint: [0.0, 0.42, 0.3], gold: [1, 0.24, 0.05], chrome: [1, 0.1, 0.04], dark: [0.25, 0.35, 0.1], velvet: [0, 0.95, 0.25], wood: [0.1, 0.3, 0.3], button: [0.15, 0.28, 0.3], lit: [0, 0.3, 0.85] };
const rooms = new WeakMap();
export function gloss(renderer) { // what is mirrored: a dark warm hall, a row of white softboxes overhead, golden lamps round it, a cold window behind: chrome needs dark and light side by side
  if (rooms.has(renderer)) return rooms.get(renderer); const s = new THREE.Scene(), add = (g, r, gr, b, x, y, z, look) => { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(r, gr, b), side: THREE.DoubleSide })); m.position.set(x, y, z); if (look) m.lookAt(0, 0, 0); s.add(m); };
  add(new THREE.BoxGeometry(24, 14, 24), 0.12, 0.045, 0.07, 0, 2, 0); add(new THREE.PlaneGeometry(24, 24).rotateX(-Math.PI / 2), 0.05, 0.012, 0.02, 0, -4.8, 0); add(new THREE.PlaneGeometry(24, 24).rotateX(Math.PI / 2), 0.3, 0.13, 0.08, 0, 8.8, 0);
  for (let i = 0; i < 5; i++) add(new THREE.PlaneGeometry(1.5, 9).rotateX(Math.PI / 2), 9, 7.6, 5.8, -8 + i * 4, 8.2, 3); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; add(new THREE.PlaneGeometry(0.9, 3.4), ...(i % 3 ? [5, 2.9, 1.1] : [5, 1.0, 1.4]), Math.cos(a) * 10, 1.2, Math.sin(a) * 10, true); }
  add(new THREE.PlaneGeometry(7, 3), 1.6, 2.4, 4.2, -9, 5, 9, true); add(new THREE.PlaneGeometry(22, 0.7), 3.4, 1.5, 0.7, 0, -2.2, 11, true);
  const P = new THREE.PMREMGenerator(renderer), t = P.fromScene(s, 0.012).texture; P.dispose(); s.traverse((o) => { if (o.geometry) { o.geometry.dispose(); o.material.dispose(); } }); rooms.set(renderer, t); return t;
}
export const BUTTONS = 14;
// o.buttons: hands.js's uniforms { uPush: [vec3], uGlow: [float] }; o.gloss how much is mirrored; o.map: a painted picture on the pieces that keep their uv (pieceMap)
export function shineMat(renderer, o = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, envMap: gloss(renderer), envMapIntensity: o.gloss ?? 1, side: o.side ?? THREE.FrontSide }), U = o.buttons || { uPush: { value: Array.from({ length: BUTTONS }, () => new THREE.Vector3()) }, uGlow: { value: new Float32Array(BUTTONS) } };
  m.userData.uSelf = { value: 1 };   // (how much the whole of it glows by itself: a machine that wins may blaze)
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, { uSelf: m.userData.uSelf });
    s.vertexShader = `attribute vec4 aOf; varying vec4 vOf; varying float vGlow; uniform vec3 uPush[${BUTTONS}]; uniform float uGlow[${BUTTONS}];\n` + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n { int id = int(aOf.w + .5); vOf = aOf; vGlow = id > 0 ? uGlow[id] : 0.; if (id > 0) transformed += uPush[id]; }');
    s.fragmentShader = 'varying vec4 vOf; varying float vGlow; uniform float uSelf;\n' + s.fragmentShader.replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vOf.y;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vOf.x;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * (vOf.z * uSelf + vGlow);');
  };
  m.customProgramCacheKey = () => 'shine'; return m;
}
const col = new THREE.Color();
export function piece(g, c, of, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, id = 0) { // a shape in one colour and one stuff, where it belongs; id: the button it is
  if (g.index) { const q = g.toNonIndexed(); g.dispose(); g = q; } if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); if (rz) g.rotateZ(rz); g.translate(x, y, z); for (const k in g.attributes) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  const n = g.attributes.position.count, C = new Float32Array(n * 3), O = new Float32Array(n * 4), f = OF[of]; col.set(c); for (let i = 0; i < n; i++) { col.toArray(C, i * 3); O.set([f[0], f[1], f[2], id], i * 4); } g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('aOf', new THREE.BufferAttribute(O, 4)); return g;
}
export const weld = (L) => { L = L.flat(9); const g = mergeGeometries(L); for (const q of L) q.dispose(); return g; };
// a block with soft edges, 44 triangles: the edge is what catches the light
export function slab(w, h, d, r = 0.03) {
  r = Math.min(r, w * 0.49, h * 0.49, d * 0.49); const P = [], N = [], H = [w / 2, h / 2, d / 2], v = (s, a) => { const p = [0, 1, 2].map((i) => s[i] * (H[i] - (i === a ? 0 : r))), n = [0, 0, 0]; n[a] = s[a]; return [p, n]; }, tri = (a, b, c) => { const e = (i) => b[0][i] - a[0][i], f = (i) => c[0][i] - a[0][i], x = [e(1) * f(2) - e(2) * f(1), e(2) * f(0) - e(0) * f(2), e(0) * f(1) - e(1) * f(0)], o = x[0] * (a[1][0] + b[1][0] + c[1][0]) + x[1] * (a[1][1] + b[1][1] + c[1][1]) + x[2] * (a[1][2] + b[1][2] + c[1][2]); for (const q of o < 0 ? [a, c, b] : [a, b, c]) { P.push(...q[0]); N.push(...q[1]); } }, quad = (a, b, c, e) => { tri(a, b, c); tri(a, c, e); };
  const S = (a, i, b, j, c, k) => { const s = [0, 0, 0]; s[a] = i; s[b] = j; s[c] = k; return s; };
  for (let a = 0; a < 3; a++) { const b = (a + 1) % 3, c = (a + 2) % 3; for (const i of [-1, 1]) quad(v(S(a, i, b, -1, c, -1), a), v(S(a, i, b, 1, c, -1), a), v(S(a, i, b, 1, c, 1), a), v(S(a, i, b, -1, c, 1), a)); for (const i of [-1, 1]) for (const j of [-1, 1]) quad(v(S(a, i, b, j, c, -1), a), v(S(a, i, b, j, c, -1), b), v(S(a, i, b, j, c, 1), b), v(S(a, i, b, j, c, 1), a)); }
  for (const i of [-1, 1]) for (const j of [-1, 1]) for (const k of [-1, 1]) tri(v([i, j, k], 0), v([i, j, k], 1), v([i, j, k], 2)); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return g;
}
export const rod = (r, l, n = 12, r2 = r) => new THREE.CylinderGeometry(r2, r, l, n), ball = (r, a = 14, b = 10) => new THREE.SphereGeometry(r, a, b), hoop = (r, t, a = 7, b = 32, arc = 6.2832) => new THREE.TorusGeometry(r, t, a, b, arc);
export const spun = (pts, n = 32) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(1e-4, r), y)), n);   // [radius, height] turned round the y axis, from the bottom up
export function bar(a, b, r, c, of, n = 8) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), l = d.length(), g = rod(r, l, n); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.divideScalar(l))); A.add(B).multiplyScalar(0.5); return piece(g, c, of, A.x, A.y, A.z); }
export function tube(pts, r, c, of, n = 24, k = 7, closed = false) { return piece(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), closed, 'centripetal'), n, r, k, closed), c, of); }   // a pipe through points: neon (`lit`), a rail
export const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export const texOf = (c, renderer) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, renderer ? renderer.capabilities.getMaxAnisotropy() : 8); return t; };
// a tilted desk: at(u, v, w) is u to the right, v up along it, w out of it, from its middle; rx as pieces and words take it (minus: it looks up)
export const desk = (x, y, z, rx = 0) => { const c = Math.cos(rx), s = Math.sin(rx); return (u = 0, v = 0, w = 0) => [x + u, y + v * c - w * s, z + v * s + w * c]; };
