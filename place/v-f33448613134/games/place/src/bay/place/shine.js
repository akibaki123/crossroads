// The light one sees without a lamp of its own: pools on the stones, halos round lamps and flames, their long mirrored streaks on
// wet paving and on the water, beams in the air. Two draws for all of them, moved by the shader. Sketch units.
//   c.halo(x, y, z, colour, size, k)            a soft ball of light round a lamp
//   c.pool(x, y, z, colour, r, k)               light lying on a floor at y (it brightens what lies there, so stones stay stones)
//   c.streak(x, y, z, colour, h, k, water)      a lamp h over the floor y, mirrored in it towards whoever looks
//   c.beam(x, y0, y1, z, colour, r0, r1, k)     a shaft from y1 down to y0, r1 wide at its top, r0 at its foot
import { rest } from '../core/breath.js';
import * as THREE from 'three';
import { NOISE, U } from './mat.js';
import { D } from './day.js';
import { LAND, BEACH, HOUSES, sdPoly, G0, S } from './lib.js';

const BOX = [-62, -20, 124, 62];   // the paving's map: x, z, wide, deep
// where the quay's paving lies bare: a streak or a pool shows only there
async function paved(blocks) {
  const W = 248, H = 124, d = new Uint8Array(W * H), near = blocks.map(([x, z, w, dd, yaw]) => [x, z, w / 2, dd / 2, Math.cos(yaw), Math.sin(yaw)]);
  for (let j = 0; j < H; j++, await rest()) for (let i = 0; i < W; i++) {
    const x = BOX[0] + (i + 0.5) / W * BOX[2], z = BOX[1] + (j + 0.5) / H * BOX[3];
    let k = Math.min(1, Math.max(0, -sdPoly(LAND, x, z) * 1.6 + 0.1)) * Math.min(1, Math.max(0, sdPoly(BEACH, x, z) * 1.6 + 0.5));
    for (const [a, b, w, e, c, s] of near) { const X = x - a, Z = z - b, u = Math.abs(X * c - Z * s) - w, v = Math.abs(X * s + Z * c) - e; if (Math.max(u, v) < 0) k = 0; }
    d[j * W + i] = Math.round(k * 255);
  }
  const t = new THREE.DataTexture(d, W, H, THREE.RedFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
const KIND = { halo: 0, streak: 1, water: 2, beam: 3, pool: 4 };
export function shineOf(c) {
  c.shine = []; const put = (o) => { o.part = c.shinePart || 0; c.shine.push(o); };
  c.halo = (x, y, z, color, size = 2, k = 0.5) => put({ kind: 'halo', at: [x, y, z], size, a: 0, b: 0, color, k });
  c.pool = (x, y, z, color, r = 4, k = 0.6) => put({ kind: 'pool', at: [x, y, z], size: r, a: 0, b: 0, color, k });
  c.streak = (x, y, z, color, h = 4, k = 0.6, water = false) => put({ kind: water ? 'water' : 'streak', at: [x, y, z], size: 1, a: h, b: 0, color, k });
  c.beam = (x, y0, y1, z, color, r0, r1, k = 0.2) => put({ kind: 'beam', at: [x, y1, z], size: r1, a: y1 - y0, b: r0, color, k });
}
export async function buildShine(list, blocks) {
  const g = new THREE.Group(); g.name = 'shine'; const map = await paved(blocks), C = new THREE.Color();
  const make = (L, mat) => {
    if (!L.length) return; const q = new THREE.InstancedBufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); q.setIndex([0, 1, 2, 0, 2, 3]);
    const at = [], p = [], col = []; for (const o of L) { at.push(...o.at, o.size); p.push(KIND[o.kind], o.a, o.b, (((o.at[0] * 0.37 + o.at[2] * 0.61) % 1) + 1) % 1); C.set(o.color); col.push(C.r * o.k, C.g * o.k, C.b * o.k); }
    q.setAttribute('aAt', new THREE.InstancedBufferAttribute(new Float32Array(at), 4)); q.setAttribute('aP', new THREE.InstancedBufferAttribute(new Float32Array(p), 4)); q.setAttribute('aC', new THREE.InstancedBufferAttribute(new Float32Array(col), 3)); q.instanceCount = L.length;
    const m = new THREE.Mesh(q, mat); m.frustumCulled = false; g.add(m); return m;
  };
  const base = { depthWrite: false, transparent: true, toneMapped: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendDst: THREE.OneFactor }, uniforms = { uTime: U.uTime, uLamp: D.uLamp, uMap: { value: map }, uS: { value: S } };
  // what adds itself to the air
  const air = new THREE.ShaderMaterial({ ...base, blendSrc: THREE.OneFactor, side: THREE.DoubleSide, uniforms,
    vertexShader: `attribute vec4 aAt, aP; attribute vec3 aC; uniform float uTime, uS, uLamp; varying vec2 vU; varying vec3 vC, vP; varying float vK;
      void main() { float k = aP.x; vU = position.xy; vC = aC * (aAt.z < -11.9 && aAt.y < 17.0 ? 1.0 : smoothstep(0.22 + 0.6 * aP.w, 0.3 + 0.6 * aP.w, uLamp) * uLamp); vK = k; vec3 cam = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz, p = aAt.xyz;
        if (k < 0.5) { vec3 to = cam - p; float d = length(to); to /= max(d, 1e-3); p += to * min(0.45, d * 0.3); vec3 r = normalize(cross(vec3(0.0, 1.0, 0.0), to)), u = cross(to, r); p += (r * position.x + u * position.y) * aAt.w; vC *= smoothstep(0.6, 4.0, d) * (0.94 + 0.06 * sin(uTime * 5.0 + aP.w * 40.0)); }
        else if (k < 2.5) { vec2 to = cam.xz - p.xz; float D = length(to); to /= max(D, 1e-3); float eh = max(0.3, cam.y - p.y), G = D * aP.y / (aP.y + eh); vec2 side = vec2(-to.y, to.x);
          float len = (k > 1.5 ? 0.5 : 0.34) * min(D, 30.0) * (0.35 + 0.65 * eh / (eh + 2.0)) , w = (k > 1.5 ? 0.22 : 0.16) + G * 0.028; p.xz += to * min(G + position.y * len, D * 0.98) + side * position.x * w; if (G + position.y * len < 0.35) p.xz -= to * (G + position.y * len - 0.35); p.y += k > 1.5 ? 0.09 : 0.025;
          vC *= smoothstep(1.5, 6.0, D) * smoothstep(70.0, 26.0, D) * step(0.2, cam.y - p.y); }
        else { vec2 to = normalize(cam.xz - p.xz), side = vec2(-to.y, to.x); float t = 0.5 - 0.5 * position.y; p.y -= t * aP.y; p.xz += side * position.x * mix(aAt.w, aP.z, t); vC *= smoothstep(0.5, 4.0, distance(cam.xz, aAt.xz)); }
        vP = p; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `varying vec2 vU; varying vec3 vC, vP; varying float vK; uniform float uTime; uniform sampler2D uMap; ${NOISE}
      void main() { float a;
        if (vK < 0.5) { float d = length(vU); if (d > 1.0) discard; float f = 1.0 - d; a = f * f * f * 0.55 + 0.5 * exp(-d * d * 26.0); }
        else if (vK < 1.5) { float e = 1.0 - vU.x * vU.x, l = 1.0 - vU.y * vU.y; vec2 p = vP.xz; float wet = smoothstep(0.36, 0.7, ns(p * 0.17 + 3.0) * 0.7 + ns(p * 0.8) * 0.3); vec2 q = p / vec2(1.15, 0.72); q.x += 0.5 * mod(floor(q.y), 2.0) + 0.25 * ns(vec2(floor(q.y), 3.0)); float stone = 0.55 + 0.6 * h2(floor(q)); vec2 j = min(fract(q), 1.0 - fract(q)); a = e * e * l * (0.16 + 0.84 * wet) * stone * smoothstep(0.0, 0.09, min(j.x, j.y * 0.7)); a *= texture2D(uMap, (p - vec2(${BOX[0]}.0, ${BOX[1]}.0)) / vec2(${BOX[2]}.0, ${BOX[3]}.0)).r; }
        else if (vK < 2.5) { float e = 1.0 - abs(vU.x + 0.5 * sin(vP.x * 2.3 + vP.z * 3.1 + uTime * 2.2)), l = 1.0 - vU.y * vU.y; a = clamp(e, 0.0, 1.0) * l * smoothstep(0.42, 0.62, ns(vP.xz * vec2(1.6, 1.6) + uTime * 0.7)); }
        else { float t = 0.5 - 0.5 * vU.y, e = 1.0 - abs(vU.x); a = smoothstep(0.0, 0.75, e) * (1.0 - t) * smoothstep(0.0, 0.05, t) * (0.65 + 0.5 * ns(vec2(vP.x * 0.5 + vP.z * 0.5 + uTime * 0.12, vP.y * 0.35 - uTime * 0.1))); }
        gl_FragColor = vec4(vC * a, 1.0); }` });
  const A = make(list.filter((o) => o.kind !== 'pool'), air); if (A) { A.renderOrder = 6; A.name = 'shine'; }
  // light on a floor: what lies there times (1 + light)
  const floor = new THREE.ShaderMaterial({ ...base, blendSrc: THREE.DstColorFactor, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, uniforms,
    vertexShader: 'attribute vec4 aAt, aP; attribute vec3 aC; varying vec2 vU, vG; varying vec3 vC; varying float vR; uniform float uTime, uLamp; void main() { vU = position.xy; vC = aC * (aAt.z < -11.9 && aAt.y < 17.0 ? 1.0 : smoothstep(0.22 + 0.6 * aP.w, 0.3 + 0.6 * aP.w, uLamp) * uLamp) * (0.96 + 0.04 * sin(uTime * 4.0 + aP.w * 50.0)); vec3 p = aAt.xyz + vec3(position.x, 0.0, -position.y) * aAt.w; vG = p.xz; vR = abs(aAt.y - ' + G0.toFixed(2) + ') < 0.02 ? 1.0 : 0.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(p + vec3(0.0, 0.022, 0.0), 1.0); }',
    fragmentShader: `varying vec2 vU, vG; varying vec3 vC; varying float vR; uniform sampler2D uMap; void main() { float d = dot(vU, vU); if (d > 1.0) discard; float a = (1.0 - d); a = a * a * 0.8 + 0.35 * exp(-d * 14.0); if (vR > 0.5) a *= texture2D(uMap, (vG - vec2(${BOX[0]}.0, ${BOX[1]}.0)) / vec2(${BOX[2]}.0, ${BOX[3]}.0)).r; gl_FragColor = vec4(vC * a, 1.0); }` });
  const F = make(list.filter((o) => o.kind === 'pool'), floor); if (F) { F.renderOrder = 1; F.name = 'pools'; }
  return g;
}
export const blocksOf = () => HOUSES.map(([x, z, w, , d, , yaw]) => [x, z, w + 0.4, d + 0.4, yaw]);
