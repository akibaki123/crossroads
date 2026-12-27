// A LITTLE FROST on the floor before Mammoth: it creeps out from under him over the carpet, thickest by his feet, gone after a step. Nobody says why it is cold there. It ends where the ground opens (kod.js PIT).
import * as THREE from 'three';
import { MID } from './places.js';
import { PIT } from './kod.js';
const Z0 = PIT[3] + 0.005, D = 1.05, W = 1.9, Y = 0.0165;
export function frost(kit) {
  const r = kit.room, u = { uK: { value: 1 } }, g = new THREE.PlaneGeometry(W, D); g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, uniforms: u, vertexShader: 'varying vec2 vU; varying float vD; void main() { vU = vec2(position.x, uv.y); vec4 p = modelViewMatrix * vec4(position, 1.0); vD = length(p.xyz); gl_Position = projectionMatrix * p; }',
    fragmentShader: `varying vec2 vU; varying float vD; uniform float uK; float h2(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float ns(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
    // fine needles only near by: from afar they would crawl
    void main() { float z = (1.0 - vU.y) * ${D.toFixed(2)}, e = ns(vec2(vU.x * 3.1 + 4.0, z * 2.4)) * 0.6 + ns(vec2(vU.x * 9.0, z * 7.0 + 3.0)) * 0.4, reach = 0.95 - 1.0 * vU.x * vU.x - z * 1.15 + (e - 0.5) * 0.9, a = smoothstep(0.0, 0.75, reach), fine = 1.0 - smoothstep(1.2, 3.2, vD), n = abs(ns(vec2(vU.x * 60.0 + z * 25.0, z * 60.0 - vU.x * 20.0)) - 0.5) * 2.0; n = mix(0.5, n, fine); a *= 0.30 + 0.42 * smoothstep(0.35, 0.95, n + 0.25 * e); gl_FragColor = vec4(vec3(0.34, 0.50, 0.62) * uK, a * 0.62 * smoothstep(0.0, 0.03, z) * smoothstep(0.0, 0.12, ${(W / 2).toFixed(2)} - abs(vU.x)));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` })); const c = Math.cos(r.yaw), s = Math.sin(r.yaw), z = Z0 + D / 2; m.position.set(r.x + MID * c + z * s, r.y + Y, r.z - MID * s + z * c); m.rotation.y = r.yaw; m.renderOrder = 1; kit.group.add(m); return { light(k) { u.uK.value = k; } };
}
