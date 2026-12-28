// THE 149 RINGS on the sea: lanterns that come up out of the water and light up. One draw for the rings, one for what is written on them.
//   R.rise 0..1 how far they are up · R.lit 0..1 · R.mul what all prizes are times now (rewrites them) · R.flash(i, k) · R.only(i) that one shines, the others go dim (-1: all) · R.frame(dt, t)
import * as THREE from 'three';
import { makeText } from '../shine-kit/text.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RINGS, CAP, D } from './rules.js';
import { SEA, ringAt } from './table.js';
const hue = (v) => (v === D ? '#1fe07a' : v >= 500 ? '#ff4fd8' : v >= 300 ? '#c07bff' : v >= 150 ? '#4fc8ff' : v >= 100 ? '#ffe04a' : v >= 50 ? '#ff9a2a' : '#ff5a26');
export function makeRings(ctx, G) {
  const group = new THREE.Group(), n = RINGS.length, r = SEA.r, disc = new THREE.PlaneGeometry(2 * r, 2 * r), rim = new THREE.CylinderGeometry(r * 0.97, r * 0.86, 0.2, 6, 1, true).rotateX(Math.PI / 2).translate(0, 0, -0.1); G.add(group);
  const g = mergeGeometries([disc.toNonIndexed(), rim.toNonIndexed()]), f = new Float32Array(g.attributes.position.count).fill(1); f.fill(0, 0, 6); g.setAttribute('aPart', new THREE.BufferAttribute(f, 1)); disc.dispose(); rim.dispose();
  const k = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2), u = { uLit: { value: 0 }, uT: { value: 0 } }; g.setAttribute('aK', k);   // aK: its flash, 1 dim .. 0
  const mat = new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, toneMapped: false, uniforms: u, vertexShader: 'attribute float aPart; attribute vec2 aK; varying vec2 vU, vK; varying float vP; varying vec3 vC; void main() { vU = position.xy / ' + r.toFixed(3) + '; vK = aK; vP = aPart; vC = instanceColor; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 vU, vK; varying float vP; varying vec3 vC; uniform float uLit, uT; void main() { float d = length(vU), L = uLit * (1. - .78 * vK.y) + vK.x; vec3 c; if (vP > .5) c = vC * (.16 + .3 * L); else { if (d > 1.) discard; float e = smoothstep(.13, .0, abs(d - .87)); c = mix(vec3(.05, .018, .03), vC * .22, .25 * L) + vC * e * (.18 + 1.1 * L) + vC * vK.x * (1. - d) * .8 + vec3(1.) * smoothstep(.05, 0., abs(d - .87)) * L * .45; } gl_FragColor = vec4(c, 1.);
      #include <colorspace_fragment>
      }` });
  const mesh = new THREE.InstancedMesh(g, mat, n), M = new THREE.Matrix4(), Q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-(Math.PI / 2 - SEA.tilt), Math.PI, 0, 'YXZ')), one = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 0, 1).applyQuaternion(Q), C = new THREE.Color(); mesh.frustumCulled = false; group.add(mesh);
  const X = makeText(ctx, group, { most: 640, order: 3 }), N = RINGS.map((q, i) => { const [x, y, z] = ringAt(i); mesh.setMatrixAt(i, M.compose(new THREE.Vector3(x, y, z), Q, one)); mesh.setColorAt(i, C.set(hue(q.v))); return X.num([x + up.x * 0.012, y + up.y * 0.012, z + up.z * 0.012], 0.62, { rx: -(Math.PI / 2 - SEA.tilt), ry: Math.PI, wide: 0.86, tint: new THREE.Color(hue(q.v)).lerp(new THREE.Color(1, 1, 1), 0.55).getHex() }); });
  let mul = 0, was = ''; const R = {
    group, rise: 0, lit: 0, N, get mul() { return mul; }, set mul(v) { if (v === mul) return; mul = v; RINGS.forEach((q, i) => N[i].set(q.v === D ? '×2' : Math.min(CAP, q.v * v))); },
    flash(i, v = 1) { k.array[i * 2] = Math.max(k.array[i * 2], v); }, only(i) { for (let q = 0; q < n; q++) k.array[q * 2 + 1] = i >= 0 && q !== i ? 1 : 0; was = ''; }, hold: -1,
    frame(dt, t) { const on = R.rise > 0.01; group.visible = on; if (!on) return; group.position.y = (R.rise - 1) * 1.1; u.uLit.value = R.lit * (0.93 + 0.07 * Math.sin(t * 3)); u.uT.value = t; const q = Math.exp(-dt * 2.6); for (let i = 0; i < n; i++) k.array[i * 2] = i === R.hold ? 0.7 + 0.5 * Math.sin(t * 9) : k.array[i * 2] * q; k.needsUpdate = true;
      const w = [R.lit.toFixed(1), k.array[1], k.array[3], R.hold].join(); if (w !== was) { was = w; for (let i = 0; i < n; i++) N[i].look({ k: Math.max(0.15, R.lit) * (k.array[i * 2 + 1] ? 0.3 : 1) }); } X.frame(); },
    dispose() { X.dispose(); mesh.dispose(); g.dispose(); mat.dispose(); group.removeFromParent(); },
  };
  R.mul = 1; return R;
}
