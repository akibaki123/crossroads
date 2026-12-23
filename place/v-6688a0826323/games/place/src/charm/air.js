// What is in the air of a room: dust in a lamp's light, steam, sparks over a fire, a moth. One draw a room; where each speck is, the card works out from the time.
// air(kit, [{ k, n, at, ... }]): dust { r0, r1, h } falls through a cone under `at`; steam { r, h, life }; ember { r, h, life }; moth { r }. at: the room's own metres. color, size (m), a: how bright.
import * as THREE from 'three';
const KIND = { dust: 0, steam: 1, ember: 2, moth: 3 };
export function air(kit, L) {
  const r = kit.room, c = Math.cos(r.yaw), s = Math.sin(r.yaw), P = [], A = [], B = [], C = [], S = [], col = new THREE.Color(); let q = 17; const R = () => (q = (q * 16807) % 2147483647) / 2147483647;
  for (const o of L) for (let i = 0; i < o.n; i++) { const [x, y, z] = o.at; P.push(r.x + x * c + z * s, r.y + y, r.z - x * s + z * c); A.push(KIND[o.k], o.r0 ?? o.r ?? 0.1, o.r1 ?? 0, o.h ?? 0); B.push(o.life || 40, (o.size || 0.004) * (0.7 + 0.6 * R()), (o.a ?? 0.5) * (0.5 + 0.5 * R()), o.lamp ? 1 : 0); S.push(R(), R(), R()); col.set(o.color ?? 0xffc890); C.push(col.r, col.g, col.b); }
  const g = new THREE.BufferGeometry(), at = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); at('position', P, 3); at('aA', A, 4); at('aB', B, 4); at('aS', S, 3); at('color', C, 3);
  const u = { uT: { value: 0 }, uH: { value: 700 }, uLamp: { value: 1 } }, m = new THREE.ShaderMaterial({ uniforms: u, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec4 aA, aB; attribute vec3 aS; uniform float uT, uH, uLamp; varying vec4 vC; varying float vK; float hh(float a) { return fract(sin(a * 91.7) * 4373.5); }
    void main() { vec3 p = position; float t = uT, k = aA.x, a = aB.z, z = aB.y; vK = k;
      if (k < 0.5) { float f = fract(aS.x + t / (aB.x * (0.7 + 0.6 * aS.y))), R = mix(aA.y, aA.z, f) * sqrt(aS.z) * 0.95, an = aS.y * 6.283 + t * 0.06 * (aS.x - 0.5); p += vec3(cos(an) * R + 0.05 * sin(t * 0.31 + aS.x * 30.0), -f * aA.w, sin(an) * R + 0.05 * cos(t * 0.27 + aS.z * 30.0)); a *= sin(f * 3.1416) * (0.45 + 0.55 * sin(t * (0.5 + aS.z) + aS.y * 40.0)); }
      else if (k < 1.5) { float f = fract(aS.x + t / aB.x); p += vec3(sin(f * 5.0 + aS.y * 6.0 + t * 0.4) * aA.y * f, f * aA.w, cos(f * 4.0 + aS.z * 6.0 + t * 0.3) * aA.y * f); z *= 0.35 + 1.7 * f; a *= smoothstep(0.0, 0.2, f) * (1.0 - f) * (1.0 - f); }
      else if (k < 2.5) { float n = aS.x * 9.0 + t / aB.x, f = fract(n), on = step(hh(floor(n) + aS.y * 50.0), 0.4); p += vec3(sin(f * 6.0 + aS.y * 6.0 + n) * 0.09 * f + (aS.y - 0.5) * aA.y, f * aA.w * (0.6 + 0.5 * aS.z), cos(f * 5.0 + n) * 0.09 * f + (aS.z - 0.5) * aA.y); a *= on * (1.0 - f) * (0.6 + 0.4 * sin(t * 23.0 + aS.x * 90.0)); }
      else { float w = t * 2.1; p += aA.y * vec3(sin(w) + 0.4 * sin(w * 2.7 + 1.0), 0.45 * sin(w * 1.63) - 0.2, cos(w * 1.17) + 0.4 * sin(w * 3.1)); a *= 0.55 + 0.45 * sin(t * 61.0); }
      if (aB.w > 0.5) a *= uLamp; vec4 v = viewMatrix * vec4(p, 1.0); float d = max(0.1, -v.z), px = z * uH / d; a *= clamp(px, 0.0, 1.0) * (k < 0.5 ? smoothstep(0.25, 0.9, d) : 1.0); vC = vec4(color, a); gl_PointSize = clamp(px, 1.5, 90.0); gl_Position = projectionMatrix * v; if (a < 0.003) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`,
    fragmentShader: 'varying vec4 vC; varying float vK; void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float r = dot(q, q), a = max(0.0, 1.0 - r); a = vK > 0.5 && vK < 1.5 ? a * a : smoothstep(0.0, 0.7, a); gl_FragColor = vec4(vC.rgb * vC.a * a, 1.0);\n#include <colorspace_fragment>\n}' });
  const o = new THREE.Points(g, m); { g.computeBoundingSphere(); let q = 0.5; for (const a of L) q = Math.max(q, 0.4 + Math.max(a.h || 0, a.r1 || 0, a.r || 0)); g.boundingSphere.radius += q; } o.renderOrder = 7; kit.group.add(o);
  return { o, frame(t, lamp = 1) { u.uT.value = t % 5000; u.uLamp.value = lamp; u.uH.value = innerHeight * 0.8; o.visible = !kit.alone() && kit.inside(); } };   // (too small to be made out from another room)
}
