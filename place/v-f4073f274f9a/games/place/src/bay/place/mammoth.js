// THE ONE PLACE the mammoth comes from. To swap him: change URL (a .glb with its textures inside), and see that it faces +z,
// stands with its feet at y 0, and is centred on its own middle. HEIGHT is how tall he stands, in sketch units (22.2 = 16.2 m):
// the file is scaled to it, whatever size it was made at.
import { D } from './day.js';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { G0, ICE_DOOR, ICE_YAW, TAU, rng, turn } from './lib.js';

export const URL_ = new URL('./mammoth.glb', import.meta.url).href;
export const HEIGHT = 22.2;
export const YAW = ICE_YAW;
// his middle: the giant ice slot stands 3 units in front of it and 4.8 to the side, past the outside of his front leg
export const AT = (() => { const [x, z] = turn(ICE_DOOR[0], ICE_DOOR[1], YAW, 4.8, -3); return [x, G0, z]; })();
export const lx = (side, fwd) => turn(AT[0], AT[2], YAW, side, fwd);   // a spot beside him: side (+ is his left), forwards

const S = 0.73, FOOT = new THREE.Vector3(AT[0] * S, AT[1] * S, AT[2] * S), FWD = new THREE.Vector3(Math.sin(YAW), 0, Math.cos(YAW));

// the block he froze in, seen from above (side, forwards): from the left, round the front, along the red wall of the betting shop
const BLOCK = [[-9.6, -19], [-10, -12], [-9.4, -5], [-8.6, 0.6], [-7, 2.3], [-3, 2.0], [0.6, 2.7], [4.4, 3.3], [8.9, 3.6], [9.8, -0.6], [10.5, -4], [10.9, -10], [11, -19]];

// what can't be walked through: the body and the front legs, the trunk
export function mammothCol(c) {
  const [bx, bz] = lx(0.4, -7.2); c.col.box(bx, bz, 17.2, 19, YAW, -2, 30);   // the block
  for (let i = 0; i + 1 < BLOCK.length; i++) c.col.wall(lx(...BLOCK[i]), lx(...BLOCK[i + 1]), 0.5, -2, 14);
  for (const s of [-1, 1]) { const [x, z] = lx(s * 3.2, -0.2); c.col.circle(x, z, 1.7, -2, 20); }
  { const [x, z] = lx(0, 6.5); c.col.box(x, z, 1, 3.4, YAW, -2, 6); const [ex, ez] = lx(0, 8.1); c.col.circle(ex, ez, 0.42, -2, 6); }   // (the trunk's end hangs at one's face: one smooth side to slide along)
}
// round the block's foot: broken ice
export function mammothIce(c) {
  const P = c.pile('ice'), r = rng(67);
  for (let i = 0; i < 34; i++) { const t = 0.6 + r() * 0.4, k0 = 0.4 + r() * r() * 1.3, side = 1 + r() * 7, left = i % 4 === 0, [x, z] = left ? lx(-9.4 - r() * 1.6, -9 + r() * 9) : lx(side, 3.2 + r() * 1.0 + side * 0.06);
    if (!left && side > 3.4) continue; P.rock(k0 * t, ['#a8d4ee', '#d8f0fc', '#8cc4e4'][i % 3], x, G0 + k0 * 0.25, z, { m: 'ice', ry: r() * 6, sy: 0.75 }); if (k0 > 0.9) c.col.circle(x, z, k0 * 0.7, -2, G0 + 2); }
}
// how high the ice stands: over his back and his head (his 30 Dec: "his head is not even covered if he is supposed to actually be alive"), lower where it leans over the shop's roof; one hollow where it has melted down to the fur of his back
const MELT = [1.6, -8.2, 2.5], hill = (v) => Math.max(0, 1 - v * v);
const topAt = (s, f) => { const back = 20.9 - (s / 9) ** 2 * 4.2 - Math.max(0, -f - 12) * 0.35 - Math.max(0, s - 6) * 0.45, head = 18.4 + 5.5 * Math.sqrt(hill(s / 6.8)) * Math.sqrt(hill(Math.min(0, f - 2.2) / 9)), m = hill(Math.hypot(s - MELT[0], (f - MELT[1]) * 0.8) / MELT[2]); return (Math.abs(s) < 6.8 && f > -6.8 ? Math.max(back, head) : back) - 3.4 * Math.sqrt(m) + Math.sin(s * 1.3 + f * 0.7) * 0.35; };
// the ice stands out in front over his face: how far the front goes forwards at height y (nothing under UNDER: there one walks, the slot stands there and the end of his trunk hangs free)
const UNDER = 10, FACE = [[UNDER, 0], [UNDER + 0.5, 6.6], [12.5, 7.5], [15.5, 7.2], [18.2, 5.9], [20.6, 4.0], [22.6, 1.6], [24, 0.4]], faceAt = (y) => { if (y <= FACE[0][0]) return 0; for (let i = 1; i < FACE.length; i++) if (y <= FACE[i][0]) { const [a, p] = FACE[i - 1], [b, q] = FACE[i]; return p + (q - p) * (y - a) / (b - a); } return FACE[FACE.length - 1][1]; };

// ice one sees into
export function iceMat() {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.FrontSide,
    vertexShader: 'attribute float aO; varying vec3 vN, vV, vQ; varying float vO; void main() { vQ = (modelMatrix * vec4(position, 1.0)).xyz; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = -mv.xyz; vO = aO; gl_Position = projectionMatrix * mv; }',
    fragmentShader: `varying vec3 vN, vV, vQ; varying float vO; void main() { vec3 n = normalize(vN), V = normalize(vV); float f = pow(1.0 - abs(dot(n, V)), 2.0); float s = pow(max(0.0, dot(reflect(-V, n), normalize(vec3(0.3, 0.7, 0.4)))), 24.0);
      vec3 c = mix(vec3(0.16, 0.45, 0.7), vec3(0.75, 0.92, 1.0), f) + s * 0.55; 
      float w1 = sin(vQ.x * 0.9 + sin(vQ.y * 0.7) * 1.6 + vQ.z * 0.6), w2 = sin(vQ.z * 1.3 - vQ.y * 0.8 + sin(vQ.x * 1.1) * 1.3), milk = 0.5 + 0.5 * w1 * w2, crack = smoothstep(0.035, 0.0, abs(w1 + w2 * 0.55)) * 0.55;
      c = mix(c, vec3(0.8, 0.94, 1.0), milk * 0.3 + crack); gl_FragColor = vec4(c, clamp(vO * (0.45 + 1.5 * f + milk * 0.22) + crack * 0.4 * min(1.0, vO) + s * 0.35, 0.0, 0.88));
      #include <colorspace_fragment>
      }`,
  });
}
// the ice that grew on him: icicles where his fur, chin, belly and tusks hang, thick ice round his feet and up his flanks. In sketch units, his own middle at 0.
function iceOn(m, k) {
  const r = rng(29), pos = [], nor = [], op = [], a = new THREE.Vector3(), b = new THREE.Vector3(), v = new THREE.Vector3(), n = new THREE.Vector3();
  const tri = (p, q, s, o) => { a.subVectors(q, p); b.subVectors(s, p); a.cross(b).normalize(); for (const e of [p, q, s]) { pos.push(e.x, e.y, e.z); nor.push(a.x, a.y, a.z); op.push(typeof o === 'function' ? o(e) : o); } };
  const icicle = (x, y, z, len, w) => { const N = 6, w0 = r() * 6, ring = (yy, ww) => Array.from({ length: N }, (_, i) => new THREE.Vector3(x + Math.cos(w0 + i / N * TAU) * ww, yy, z + Math.sin(w0 + i / N * TAU) * ww)), R = [ring(y + w * 1.2, w * 0.7), ring(y, w), ring(y - len * 0.4, w * 0.55)], tip = new THREE.Vector3(x + (r() - 0.5) * w * 0.4, y - len, z);
    for (let j = 0; j < 2; j++) for (let i = 0; i < N; i++) { const i1 = (i + 1) % N; tri(R[j][i], R[j][i1], R[j + 1][i], 1.1); tri(R[j][i1], R[j + 1][i1], R[j + 1][i], 1.1); }
    for (let i = 0; i < N; i++) tri(R[2][i], R[2][(i + 1) % N], tip, 1.2); };
  const base = new THREE.IcosahedronGeometry(1, 1).toNonIndexed().attributes.position;
  const lump = (x, y, z, sx, sy, sz, o) => { const sd = r() * 9, yw = r() * 6, P = []; for (let i = 0; i < base.count; i++) { const e = new THREE.Vector3().fromBufferAttribute(base, i); e.multiplyScalar(1 + 0.24 * Math.sin(e.x * 7 + sd) * Math.sin(e.y * 5 + sd * 2) + 0.12 * Math.sin(e.z * 9 + sd)); e.applyAxisAngle(new THREE.Vector3(0, 1, 0), yw); P.push(new THREE.Vector3(x + e.x * sx, y + e.y * sy, z + e.z * sz)); } for (let i = 0; i < P.length; i += 3) tri(P[i], P[i + 1], P[i + 2], o); };
  m.updateMatrixWorld(true);
  const hang = [], side = [];
  m.traverse((o) => { if (!o.isMesh || /eye|lid/i.test(o.name + (o.parent?.name || ''))) return; const p = o.geometry.attributes.position, q = o.geometry.attributes.normal;
    for (let i = 0; i < p.count; i += 3) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); n.fromBufferAttribute(q, i).transformDirection(o.matrixWorld); if (n.y < -0.62 && v.y > 3.4) hang.push([v.x, v.y, v.z]); else if (Math.abs(n.y) < 0.6 && v.y < 13) side.push([v.x, v.y, v.z, n.x, n.z]); } });
  const pick = (list, near, max, fn) => { const got = []; for (let t = 0; t < 6000 && got.length < max && list.length; t++) { const e = list[Math.floor(r() * list.length)], d = near(e); if (d > 0 && got.every((g) => (g[0] - e[0]) ** 2 + (g[2] - e[2]) ** 2 + ((g[1] - e[1]) * 0.5) ** 2 > d * d)) { got.push(e); fn(e); } } };
  const free = ([x, y, z]) => y < UNDER - 0.4 && z > 3.4 || z > 10.4 || (Math.abs(x) > 5 && z > 5);   // (what is out of the ice: the tusks, the end of the trunk; and his belly between the legs is in it)
  const drip = ([x, y, z]) => { const q = r(), [wx, wz] = lx(x, z), sight = wx * S > -33 && wx * S < -25 && wz * S > 16.5, len = Math.min(y - 3.1, sight ? 0.9 : 99, 0.5 + q * q * 3.4); if (len > 0.3) icicle(x, y + 0.1, z, len, 0.1 + len * 0.075); };
  pick(hang.filter(free), () => 0.5, 110, drip);   // tusks and trunk (sight: over the ice fishing they stay short, one looks past them at its wheel)
  pick(side.filter((e) => e[2] > 3.4 && e[1] > 3.6 && e[1] < 7), () => 1.1, 11, ([x, y, z, nx, nz]) => { const w = 0.34 + r() * 0.3; lump(x - nx * w * 0.4, y, z - nz * w * 0.4, w, w * (1.1 + r() * 0.9), w, 0.7); });   // the trunk's end
  { // the block: its side cut in rough facets, then its top
    const O = []; for (let i = 0; i + 1 < BLOCK.length; i++) { const A = BLOCK[i], B = BLOCK[i + 1], l = Math.hypot(B[0] - A[0], B[1] - A[1]), front = i > 3 && i < 8, N = Math.max(1, Math.round(l / (front ? 1.1 : 2.3))); for (let q = 0; q < N; q++) O.push([A[0] + (B[0] - A[0]) * q / N, A[1] + (B[1] - A[1]) * q / N, i >= 8]); } O.push([...BLOCK[BLOCK.length - 1], true]);
    const YS = [0, 3.4, 6.8, UNDER, UNDER + 0.5, 12.5, 15.5, 18.2, 20.6, 1], L = YS.length - 1, G = O.map(([s0, f0, shop]) => { const bell = Math.sqrt(hill(s0 / 7.2)), h = topAt(s0, f0 + 1.6 * bell); return YS.map((y0, j) => { const y = j === L ? h : Math.min(y0, h - (L - j) * 0.12), t = y / h, out_ = !shop || y > 6.6, w = j ? (out_ ? 1 : 0) : 0.35, d = Math.hypot(s0, f0 + 8) || 1, push = faceAt(y) * bell, k = push > 0.5 ? 0.45 : 1, out = (r() - 0.5) * 1.7 * w * k - t * t * 0.8 + (shop && y > 6.6 ? 1.6 : 0) * (1 - bell); return new THREE.Vector3(s0 * (1 - 0.12 * Math.min(1, push / 6)) + s0 / d * out, y - 0.3, f0 + (f0 + 8) / d * out + push); }); });
    // (thin and clear before his face, thicker towards the sides and down the block)
    const thin = (p) => { const k = Math.max(0, Math.min(1, (p.z - 0.5) / 4.5)) * Math.max(0, Math.min(1, (p.y - UNDER + 2) / 2)) * Math.max(0, Math.min(1, (8 - Math.abs(p.x)) / 2.5)); return 1.3 - 1.0 * k * k * (3 - 2 * k); };
    for (let i = 0; i + 1 < G.length; i++) for (let j = 0; j < L; j++) { const A = G[i][j], B = G[i + 1][j], C = G[i + 1][j + 1], D = G[i][j + 1]; if ((i + j) % 2) { tri(A, B, C, thin); tri(A, C, D, thin); } else { tri(A, B, D, thin); tri(B, C, D, thin); } }
    for (let i = 0; i + 1 < G.length; i++) { const e = G[i][4]; if (e.z > 6 && r() < 0.75) icicle(e.x, e.y, e.z - 0.25, 0.6 + r() * r() * 1.6, 0.13 + r() * 0.08); }   // (along the edge over his trunk)
    const M = 5, mid = new THREE.Vector3(0.4, 0, -8), ring = (i, q) => { const e = G[i][L], k = q / M; const v0 = new THREE.Vector3(e.x + (mid.x - e.x) * k, 0, e.z + (mid.z - e.z) * k); v0.y = e.y + (topAt(v0.x, v0.z) + 0.4 - e.y) * Math.min(1, k * 1.6) + Math.sin(i * 2.3 + q * 4.1) * 0.35 * (k > 0 && k < 1 ? 1 : 0); return v0; };
    for (let i = 0; i + 1 < G.length; i++) for (let q = 0; q < M; q++) { tri(ring(i, q), ring(i + 1, q), ring(i, q + 1), 2); if (q < M - 1) tri(ring(i + 1, q), ring(i + 1, q + 1), ring(i, q + 1), 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aO', new THREE.Float32BufferAttribute(op, 1)); g.computeBoundingSphere();
  const o = new THREE.Mesh(g, iceMat()); o.name = 'mammoth-ice'; o.renderOrder = 2; return o;
}

// the .glb itself: resolves to { group, openEye(side, k) }, or null where there is nothing to load it with (the node check)
export async function loadMammoth(root) {
  if (typeof document === 'undefined') return null;
  let gltf; try { gltf = await new GLTFLoader().loadAsync(URL_); } catch (e) { console.warn('the mammoth did not load', e); return null; }
  const g = new THREE.Group(), m = gltf.scene, box = new THREE.Box3().setFromObject(m), k = HEIGHT / (box.max.y - box.min.y);
  m.scale.setScalar(k); m.position.set(-(box.min.x + box.max.x) / 2 * k, -box.min.y * k, -(box.min.z + box.max.z) / 2 * k);
  g.add(m); g.position.set(AT[0], AT[1] - 0.05, AT[2]); g.rotation.y = YAW; root.add(g);
  const crust = iceOn(m, k); g.add(crust);   // (its own object: it falls off him the day he breaks out)
  const lids = {};
  m.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true; o.receiveShadow = true;
      const mat = o.material; if (mat.name === 'body') { mat.normalMap = null; light(mat); }   // (its normal map draws a white zig-zag down the trunk and a tusk: left out)
      if (/^eye/.test(o.name) || /^eye/.test(o.parent?.name || '')) o.castShadow = false;
    }
    if (/^lid_/.test(o.name)) lids[o.name.slice(4)] = o;
  });
  // a lid's pole looks along (yaw, pitch): closed it looks where the eye does, open it has rolled up over it
  const openEye = (side, amount) => {
    const l = lids[side]; if (!l) return; const { yaw = 0, closed = 0, open = 1.72 } = l.userData, pit = closed + (open - closed) * Math.max(0, Math.min(1, amount));
    const d = [Math.sin(yaw) * Math.cos(pit), Math.sin(pit), Math.cos(yaw) * Math.cos(pit)], w = 1 + d[1], x = d[2], z = -d[0], n = Math.hypot(w, x, z);
    l.quaternion.set(x / n, 0, z / n, w / n);
  };
  openEye('left', 0); openEye('right', 0);
  return { group: g, openEye, ice: crust };
}
// his own light: a little of his paint always, a warm rim from the fire in the sea and a cold one off the ice
function light(mat) {
  mat.emissive = new THREE.Color(1, 1, 1); mat.emissiveMap = mat.map; mat.emissiveIntensity = 0.3;
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vIce, vIceN;').replace('#include <project_vertex>', '#include <project_vertex>\nvIce = (modelMatrix * vec4(transformed, 1.0)).xyz; vIceN = normalize(mat3(modelMatrix) * objectNormal);');
    sh.uniforms.uLight = D.uLight; sh.uniforms.uFoot = { value: FOOT }; sh.uniforms.uFwd = { value: FWD };
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vIce, vIceN; uniform vec3 uFoot, uFwd, uLight;
      float iceN(vec3 p) { return sin(p.x * 1.7 + sin(p.y * 1.3) * 1.4) * sin(p.y * 2.1 + sin(p.z * 1.6)) * 0.5 + sin(p.z * 4.3 + p.y * 1.1) * sin(p.x * 5.1 - p.y * 3.7) * 0.3 + sin(p.y * 11.0 + p.x * 9.0) * sin(p.z * 12.0) * 0.12; }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
      { vec3 q = vIce - uFoot; float n = iceN(vIce), f = dot(q, uFwd), low = smoothstep(5.2, 0.6, q.y + n * 2.2), top = smoothstep(0.25, 0.8, vIceN.y + n * 0.35), back = smoothstep(0.5, -5.0, f + n * 2.4);
        float ice = clamp(low * 0.92 + top * 0.85 + back * 0.75, 0.0, 0.94);
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.16, 0.42, 0.72), vec3(0.5, 0.78, 1.0), clamp(0.5 + n * 0.8 + top * 0.4, 0.0, 1.0)), ice); vFrost = ice; }`)
      .replace('void main() {', 'float vFrost;\nvoid main() {').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance = mix(totalEmissiveRadiance, diffuseColor.rgb * 0.22, vFrost);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `
      { vec3 V = normalize(vViewPosition); float rim = pow(1.0 - clamp(dot(normal, V), 0.0, 1.0), 2.2);
        vec3 wn = normalize((vec4(normal, 0.0) * viewMatrix).xyz);
        float warm = clamp(dot(wn, normalize(vec3(0.75, 0.15, 0.62))), 0.0, 1.0), cool = clamp(dot(wn, normalize(vec3(-0.8, 0.45, -0.2))), 0.0, 1.0);
        outgoingLight += diffuseColor.rgb * (uLight * vec3(0.98, 1.12, 1.55) * (warm * 0.55 + rim * warm * 1.6) * (1.0 - vFrost * 0.85) + vec3(0.35, 0.75, 1.5) * (cool * 0.45 + rim * cool)) + rim * vec3(0.05, 0.03, 0.06); }
      #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => 'bay-mammoth';
}
