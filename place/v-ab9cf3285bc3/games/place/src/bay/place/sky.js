// The evening sky: from a burning horizon up to deep blue, a low sun over the sea, big slow clouds, stars, and far out what far.js stands there.
import * as THREE from 'three';
import { NOISE, U } from './mat.js';
import { buildFar } from './far.js';

export const SUN_AT = new THREE.Vector3(-20, 17, 300).normalize();
export function buildSky() {
  const g = new THREE.Group();
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { uTime: U.uTime, uDark: U.uDark, uSun: { value: SUN_AT } },
    vertexShader: 'varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }',
    fragmentShader: `varying vec3 vD; uniform float uTime, uDark; uniform vec3 uSun;
      ${NOISE}
      float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * ns(p); p *= 2.1; a *= 0.5; } return s; }
      void main() {
        vec3 d = normalize(vD); float y = d.y;
        vec3 c = mix(vec3(1.0, 0.34, 0.11), vec3(1.0, 0.54, 0.19), smoothstep(-0.05, 0.02, y));
        c = mix(c, vec3(0.96, 0.28, 0.2), smoothstep(0.03, 0.12, y)); c = mix(c, vec3(0.55, 0.14, 0.27), smoothstep(0.1, 0.24, y));
        c = mix(c, vec3(0.14, 0.07, 0.34), smoothstep(0.22, 0.46, y)); c = mix(c, vec3(0.022, 0.024, 0.11), smoothstep(0.45, 0.85, y));
        float s = max(0.0, dot(d, uSun));
        c += vec3(1.0, 0.42, 0.12) * pow(s, 24.0) * 0.5 + vec3(1.0, 0.62, 0.24) * pow(s, 180.0) * 0.55 + vec3(1.0, 0.8, 0.45) * pow(s, 900.0) * 0.6;
        // big slow clouds on a flat ceiling (so they lie in depth, and there is no seam behind one), lit from below along their near edges
        if (y > 0.05 && y < 0.6) {
          vec2 q = d.xz / (y + 0.13) * vec2(1.0, 1.35) + vec2(uTime * 0.006, uTime * 0.002);
          float w = fbm(q * 2.3), here = fbm(q * 0.95 + w * 0.55), under = fbm(q * 0.95 * 1.075 + w * 0.55);
          float fade = smoothstep(0.05, 0.15, y) * (1.0 - smoothstep(0.36, 0.6, y));
          float cl = smoothstep(0.5, 0.68, here) * fade, lip = clamp((here - under) * 7.0 + 0.12, 0.0, 1.0);
          vec3 body = mix(vec3(0.36, 0.085, 0.23), vec3(0.13, 0.05, 0.27), smoothstep(0.15, 0.45, y));
          vec3 lit = mix(vec3(0.95, 0.27, 0.22), vec3(1.35, 0.62, 0.22), pow(s, 3.0));
          c = mix(c, mix(body, lit, lip * (0.6 + 0.4 * smoothstep(0.72, 0.52, here))), cl * 0.9);
        }
        vec2 st = vec2(atan(d.x, d.z) * 130.0, y * 130.0); vec2 i = floor(st);
        c += vec3(0.9) * step(0.985, h2(i)) * smoothstep(0.16, 0.03, length(fract(st) - 0.5)) * smoothstep(0.25, 0.55, y) * (0.7 + 0.3 * sin(uTime * 2.0 + h2(i + 3.0) * 30.0));
        // the sun: whole, just over the water, brightest in the middle
        float sd = length(d - uSun) / 0.047;
        c = mix(c, mix(vec3(1.5, 1.25, 0.8), vec3(1.35, 0.68, 0.22), smoothstep(0.35, 1.0, sd)), 1.0 - smoothstep(0.93, 1.05, sd));
        c = mix(c, c * vec3(0.52, 0.46, 0.56), uDark);   // (the great wave stands before the sun)
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(500, 24, 16), mat); dome.renderOrder = -5; dome.frustumCulled = false;
  dome.onBeforeRender = (r, s, cam) => { dome.position.setFromMatrixPosition(cam.matrixWorld); dome.updateMatrixWorld(); };
  g.add(dome);
  g.add(buildFar(SUN_AT));   // what stands out on the sea
  return g;
}
