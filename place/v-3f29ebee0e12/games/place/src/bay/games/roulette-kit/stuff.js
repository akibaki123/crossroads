// THE ROULETTE KIT, what things are made of: one material for wood, brass, felt and leather in one draw (each corner says how metal, how rough, how much grain), and the pieces that are welded into it.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
// [metal, rough, grain]: grain 1 wood, 2 leather or felt, 0 plain
export const OF = { wood: [0.0, 0.34, 1], polish: [0.05, 0.2, 1], brass: [0.95, 0.26, 0], felt: [0, 0.95, 2], leather: [0, 0.5, 2], steel: [0.9, 0.2, 0], ivory: [0, 0.3, 0], paint: [0, 0.45, 0], glow: [0, 1, 3] };
let env = null, envOf = null;
export function gloss(renderer) { // a small warm room with lamps, only to be mirrored in the brass
  if (env && envOf === renderer) return env; const s = new THREE.Scene(), add = (g, c, x, y, z) => { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); m.position.set(x, y, z); s.add(m); return m; };
  add(new THREE.BoxGeometry(20, 10, 20), 0x3a1a14, 0, 2, 0); add(new THREE.PlaneGeometry(20, 20).rotateX(-Math.PI / 2), 0x35100f, 0, -2.9, 0); add(new THREE.PlaneGeometry(20, 20).rotateX(Math.PI / 2), 0x6a3c1c, 0, 6.8, 0);
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; add(new THREE.SphereGeometry(0.75, 8, 6), new THREE.Color(9, 6.6, 3.6), Math.cos(a) * 5.5, 5.2, Math.sin(a) * 5.5); add(new THREE.BoxGeometry(0.5, 2.2, 0.5), new THREE.Color(2.2, 1.3, 0.6), Math.cos(a + 0.3) * 8.6, 1.5, Math.sin(a + 0.3) * 8.6); }
  const P = new THREE.PMREMGenerator(renderer); env = P.fromScene(s, 0.03).texture; envOf = renderer; P.dispose(); s.traverse((o) => { if (o.geometry) { o.geometry.dispose(); o.material.dispose(); } }); return env;
}
export function stuffMat(renderer, o = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, envMap: gloss(renderer), envMapIntensity: o.gloss ?? 0.9, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.vertexShader = 'attribute vec3 aOf; varying vec3 vOf, vAt;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vOf = aOf; vAt = position;');
    s.fragmentShader = `varying vec3 vOf, vAt;
float rk2(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float rkn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(rk2(i), rk2(i + vec2(1, 0)), f.x), mix(rk2(i + vec2(0, 1)), rk2(i + vec2(1, 1)), f.x), f.y); }
` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float gr = vOf.z; float fine = clamp(1.3 - fwidth(vAt.x + vAt.z + vAt.y) * 40., 0., 1.);
      if (gr > .5 && gr < 1.5) { float a = rkn(vec2(vAt.x * 2.2 + vAt.y * 9., vAt.z * 15. + rkn(vAt.xz * 2.) * 3.)), b = rkn(vec2(vAt.x * 7. + vAt.y * 30., vAt.z * 85. + vAt.y * 60.)); diffuseColor.rgb *= .72 + .42 * a + (b - .5) * .34 * fine; }
      else if (gr > 1.5 && gr < 2.5) diffuseColor.rgb *= .9 + .2 * rkn(vAt.xz * 90. + vAt.y * 70.) * fine;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vOf.y;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vOf.x;')
      .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance += vOf.z > 2.5 ? diffuseColor.rgb * 1.4 : diffuseColor.rgb * ${(o.self ?? 0.1).toFixed(2)};`);
  };
  m.customProgramCacheKey = () => 'roulette-stuff' + (o.self ?? 0.1); return m;
}
const col = new THREE.Color();
export function piece(g, c, of, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { // a geometry in one colour, one stuff, put where it belongs
  if (g.index) { const q = g.toNonIndexed(); g.dispose(); g = q; } if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); if (rz) g.rotateZ(rz); g.translate(x, y, z); for (const k in g.attributes) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  const n = g.attributes.position.count, C = new Float32Array(n * 3), O = new Float32Array(n * 3); col.set(c); for (let i = 0; i < n; i++) { col.toArray(C, i * 3); O.set(OF[of], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('aOf', new THREE.BufferAttribute(O, 3)); return g;
}
export const weld = (L) => { const g = mergeGeometries(L.flat(9)); for (const q of L.flat(9)) q.dispose(); return g; };
export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), rod = (r, l, n = 8, r2 = r) => new THREE.CylinderGeometry(r2, r, l, n), ball = (r, a = 10, b = 7) => new THREE.SphereGeometry(r, a, b);
export const spun = (pts, n = 64) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(1e-4, r), y)), n);
// a bar from a to b
export function bar(a, b, r, c, of, n = 6) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), l = d.length(), g = rod(r, l, n); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.divideScalar(l))); A.add(B).multiplyScalar(0.5); return piece(g, c, of, A.x, A.y, A.z); }
export const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export const texOf = (c, renderer) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, renderer ? renderer.capabilities.getMaxAnisotropy() : 8); return t; };
