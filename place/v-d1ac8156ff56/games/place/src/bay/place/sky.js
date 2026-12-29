// The evening sky: from a burning horizon up to deep blue, a big low sun over the sea, long clouds, stars, far hills.
import * as THREE from 'three';
import { NOISE, U } from './mat.js';

export const SUN_AT = new THREE.Vector3(-20, 17, 300).normalize();
export function buildSky() {
  const g = new THREE.Group();
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { uTime: U.uTime, uSun: { value: SUN_AT } },
    vertexShader: 'varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }',
    fragmentShader: `varying vec3 vD; uniform float uTime; uniform vec3 uSun;
      ${NOISE}
      float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * ns(p); p *= 2.1; a *= 0.5; } return s; }
      void main() {
        vec3 d = normalize(vD); float y = d.y;
        vec3 c = mix(vec3(1.0, 0.34, 0.11), vec3(1.0, 0.54, 0.19), smoothstep(-0.05, 0.02, y));
        c = mix(c, vec3(0.96, 0.28, 0.2), smoothstep(0.03, 0.12, y)); c = mix(c, vec3(0.55, 0.14, 0.27), smoothstep(0.1, 0.24, y));
        c = mix(c, vec3(0.14, 0.07, 0.34), smoothstep(0.22, 0.46, y)); c = mix(c, vec3(0.022, 0.024, 0.11), smoothstep(0.45, 0.85, y));
        float s = max(0.0, dot(d, uSun));
        c += vec3(1.0, 0.42, 0.12) * pow(s, 24.0) * 0.55 + vec3(1.0, 0.7, 0.3) * pow(s, 220.0) * 0.6;
        vec2 q = vec2(atan(d.x, d.z) * 3.2 + uTime * 0.004, y * 17.0);
        float cl = smoothstep(0.52, 0.78, fbm(q * vec2(0.7, 1.0) + fbm(q * 2.0) * 0.5)) * smoothstep(0.03, 0.12, y) * (1.0 - smoothstep(0.32, 0.55, y));
        float under = smoothstep(0.5, 0.9, fbm(q * vec2(0.7, 1.0) + vec2(0.0, 0.35)));
        c = mix(c, mix(vec3(0.3, 0.09, 0.24), vec3(1.0, 0.45, 0.26), under * (0.4 + 0.6 * pow(s, 3.0))), cl * 0.85);
        vec2 st = vec2(atan(d.x, d.z) * 130.0, y * 130.0); vec2 i = floor(st);
        c += vec3(0.9) * step(0.985, h2(i)) * smoothstep(0.16, 0.03, length(fract(st) - 0.5)) * smoothstep(0.25, 0.55, y) * (0.7 + 0.3 * sin(uTime * 2.0 + h2(i + 3.0) * 30.0));
        c = mix(c, vec3(1.0, 0.82, 0.45) * 1.25, smoothstep(0.9963, 0.9969, s));
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(500, 24, 16), mat); dome.renderOrder = -5; dome.frustumCulled = false;
  dome.onBeforeRender = (r, s, cam) => { dome.position.setFromMatrixPosition(cam.matrixWorld); dome.updateMatrixWorld(); };
  g.add(dome);
  // far hills in the haze, in metres
  const hill = new THREE.MeshBasicMaterial({ color: '#5d3f74', fog: false });
  for (const [x, z, h, r] of [[-150, 210, 24, 46], [95, 250, 34, 60], [-230, -20, 30, 52], [210, 60, 22, 48], [140, 215, 18, 40]]) { const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 9, 3), hill); const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < h / 2 - 1) { const k = 1 + Math.sin(i * 7.3 + x) * 0.18; p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k); } m.position.set(x, h / 2 - 2, z); g.add(m); }
  return g;
}
