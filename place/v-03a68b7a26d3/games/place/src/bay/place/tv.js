// Screens that are on: races, a match, the draw. Drawn in the shader, one draw for all of them.
//   c.tv(P, x, y, z, w, h, kind, seed)   the middle of the glass in P's frame, looking +z; kind: 0 horses, 1 dogs, 2 football, 3 lottery balls
import * as THREE from 'three';
import { NOISE, U } from './mat.js';

export function tvsOf(c) { c.tvs = []; c.tv = (P, x, y, z, w, h, kind = 0, seed = 1) => c.tvs.push({ m: P.top.clone().multiply(new THREE.Matrix4().makeTranslation(x, y, z)), w, h, kind, seed }); }
export function buildTvs(list) {
  if (!list.length) return null; const pos = [], uv = [], q = [], idx = []; let n = 0; const v = new THREE.Vector3();
  for (const p of list) { for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { v.set((a - 0.5) * p.w, (b - 0.5) * p.h, 0).applyMatrix4(p.m); pos.push(v.x, v.y, v.z); uv.push(a, b); q.push(p.w / p.h, p.kind, p.seed); } idx.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aQ', new THREE.Float32BufferAttribute(q, 3)); g.setIndex(idx); g.computeBoundingSphere();
  const m = new THREE.ShaderMaterial({ uniforms: { uTime: U.uTime }, vertexShader: 'attribute vec3 aQ; varying vec2 vU; varying vec3 vQ; void main() { vU = uv; vQ = aQ; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vU; varying vec3 vQ; uniform float uTime; ${NOISE}
      float el(vec2 p, vec2 c, vec2 r) { return length((p - c) / r) - 1.0; }
      float seg(vec2 p, vec2 a, vec2 b, float r) { vec2 q = p - a, d = b - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0.0, 1.0)) - r; }
      vec3 dye(float i) { return i < 0.5 ? vec3(0.85, 0.12, 0.1) : i < 1.5 ? vec3(0.12, 0.3, 0.85) : i < 2.5 ? vec3(0.95, 0.78, 0.1) : i < 3.5 ? vec3(0.95) : vec3(0.1, 0.6, 0.25); }
      void main() { float A = vQ.x, k = vQ.y, s = vQ.z, t = uTime + s * 13.7, px = 1.4 * fwidth(vU.y); vec2 p = vec2(vU.x * A, vU.y); vec3 c;
        if (k < 1.5) { // a race seen from the rail: they run on the spot, the course goes by
          bool dogs = k > 0.5; float go = t * 1.5, sky = smoothstep(0.62, 0.64, p.y); vec3 turf = dogs ? vec3(0.72, 0.5, 0.3) : vec3(0.2, 0.5, 0.16); turf *= 0.86 + 0.14 * step(0.5, fract((p.x + go) * 0.55)) + 0.08 * ns(vec2((p.x + go) * 20.0, p.y * 40.0)); c = turf;
          float stand = 0.8 + 0.08 * ns(vec2((p.x + go * 0.25) * 2.0, 1.0)); vec3 folk = vec3(0.35, 0.3, 0.45) + 0.5 * vec3(h2(floor(vec2((p.x + go * 0.25) * 34.0, p.y * 34.0))), h2(floor(vec2((p.x + go * 0.25) * 34.0, p.y * 34.0)) + 3.0), h2(floor(vec2((p.x + go * 0.25) * 34.0, p.y * 34.0)) + 7.0)); c = mix(c, p.y < stand ? folk : vec3(0.55, 0.72, 0.92), sky);
          float rail = abs(p.y - 0.62); c = mix(c, vec3(0.97), 1.0 - smoothstep(0.012, 0.012 + px, rail)); c = mix(c, vec3(0.97), (1.0 - smoothstep(0.02, 0.03, abs(fract((p.x + go) * 1.1) - 0.5) / 1.1)) * step(0.52, p.y) * step(p.y, 0.62));
          for (int j = 4; j >= 0; j--) { float i = float(j), z = 0.16 + i * 0.085, S = dogs ? 0.62 : 1.0, x = A * 0.5 + (sin(t * 0.23 + i * 1.9 + s) * 0.27 + sin(t * 0.61 + i * 3.3) * 0.08) * A * 0.8; vec2 q = (p - vec2(x, z)) / S; float ph = t * (dogs ? 13.0 : 10.0) + i * 1.7, bob = 0.012 * sin(ph); q.y -= bob; vec3 coat = mod(i, 3.0) < 0.5 ? vec3(0.3, 0.15, 0.08) : mod(i, 3.0) < 1.5 ? vec3(0.55, 0.3, 0.14) : vec3(0.62, 0.6, 0.6);
            c = mix(c, c * 0.55, 1.0 - smoothstep(0.0, 0.2, el(q, vec2(0.0, -0.005 - bob), vec2(0.17, 0.02))));
            float d = min(el(q, vec2(0.0, 0.13), vec2(0.13, 0.045)) * 0.045, seg(q, vec2(0.1, 0.14), vec2(0.17, 0.2), 0.022)); d = min(d, seg(q, vec2(0.17, 0.205), vec2(0.215, 0.185), 0.016)); d = min(d, seg(q, vec2(-0.12, 0.14), vec2(-0.2, 0.13 + 0.02 * sin(ph)), 0.01));
            for (int l = 0; l < 4; l++) { float a = ph + float(l) * 0.8 + (l > 1 ? 2.4 : 0.0), hx = l > 1 ? -0.09 : 0.08; vec2 kn = vec2(hx + 0.035 * sin(a), 0.07), ft = kn + vec2(0.05 * sin(a - 0.6), -0.055 + 0.03 * max(0.0, cos(a))); d = min(d, min(seg(q, vec2(hx, 0.115), kn, 0.011), seg(q, kn, ft, 0.008))); }
            c = mix(c, coat, 1.0 - smoothstep(0.0, px / S, d)); vec3 silk = dye(i); if (!dogs) { float r = min(seg(q, vec2(-0.02, 0.18), vec2(0.045, 0.235), 0.024), length(q - vec2(0.07, 0.262)) - 0.024); c = mix(c, silk, 1.0 - smoothstep(0.0, px, r)); } else c = mix(c, silk, (1.0 - smoothstep(0.0, px, el(q, vec2(-0.01, 0.135), vec2(0.075, 0.05)) * 0.05))); } }
        else if (k < 2.5) { // football from the stand
          vec2 q = p + vec2(0.18 * sin(t * 0.3), 0.0); c = vec3(0.13, 0.46, 0.17) * (0.88 + 0.16 * step(0.5, fract(q.x * 3.0))); float L = min(abs(q.x - A * 0.5), abs(length((q - vec2(A * 0.5, 0.45)) * vec2(1.0, 1.7)) - 0.2)); c = mix(c, vec3(0.92), 1.0 - smoothstep(0.006, 0.006 + px, L)); c = mix(c, vec3(0.92), 1.0 - smoothstep(0.006, 0.006 + px, min(abs(p.y - 0.07), abs(p.y - 0.84)))); if (p.y > 0.86) c = vec3(0.3, 0.28, 0.4) + 0.4 * h2(floor(p * 40.0));
          vec2 ball = vec2(A * (0.5 + 0.36 * sin(t * 0.7)), 0.45 + 0.25 * sin(t * 1.13 + 1.0)); for (int j = 0; j < 14; j++) { float i = float(j), hx = fract(i * 0.381 + 0.13), hy = fract(i * 0.617 + 0.31); vec2 at = vec2(A * (0.08 + 0.84 * hx) + 0.09 * sin(t * 0.8 + i * 2.0), 0.13 + 0.62 * hy + 0.05 * sin(t * 1.1 + i)); at += (ball - at) * 0.28 * exp(-dot(ball - at, ball - at) * 6.0); vec2 e = p - at; c = mix(c, c * 0.6, 1.0 - smoothstep(0.0, 0.3, el(e, vec2(0.012, -0.004), vec2(0.03, 0.011)))); float leg = 0.012 * sin(t * 9.0 + i); float d = min(seg(e, vec2(0.0, 0.03), vec2(0.0, 0.055), 0.012), length(e - vec2(0.0, 0.082)) - 0.011); float d2 = min(seg(e, vec2(-0.004, 0.026), vec2(leg, 0.0), 0.005), seg(e, vec2(0.004, 0.026), vec2(-leg, 0.0), 0.005)); vec3 kit = j < 7 ? vec3(0.86, 0.1, 0.12) : vec3(0.95); c = mix(c, vec3(0.9, 0.7, 0.55), 1.0 - smoothstep(0.0, px, d2)); c = mix(c, e.y > 0.07 ? vec3(0.3, 0.18, 0.12) : kit, 1.0 - smoothstep(0.0, px, d)); }
          c = mix(c, vec3(1.0), 1.0 - smoothstep(0.011, 0.011 + px, length(p - ball))); }
        else { // balls in a drum
          c = mix(vec3(0.05, 0.08, 0.3), vec3(0.16, 0.1, 0.42), vU.y); for (int j = 0; j < 12; j++) { float i = float(j), a = t * (1.6 + 0.13 * i) + i * 2.1, r = 0.12 + 0.2 * fract(i * 0.37); vec2 at = vec2(A * 0.5 + cos(a) * r, 0.52 + sin(a * 1.3) * r * 0.9); float d = length(p - at) - 0.062; vec3 b = dye(mod(i, 5.0)) * (0.75 + 0.5 * smoothstep(0.05, -0.05, d + (p.x - at.x) * 0.5 - (p.y - at.y) * 0.5)); c = mix(c, b, 1.0 - smoothstep(0.0, px, d)); c = mix(c, vec3(0.98), 1.0 - smoothstep(0.0, px, length(p - at) - 0.026)); } c = mix(c, vec3(0.8, 0.88, 1.0), (1.0 - smoothstep(0.006, 0.006 + px, abs(length(p - vec2(A * 0.5, 0.52)) - 0.41))) * 0.7); }
        // the line of news below, and the glass
        if (vU.y < 0.1) { c = vec3(0.9, 0.72, 0.08); float w = vU.x * A + t * 0.12, ch = step(0.35, h2(floor(vec2(w * 26.0, 1.0)))) * step(0.03, vU.y) * step(vU.y, 0.075) * step(0.12, fract(w * 3.1)); c = mix(c, vec3(0.08), ch); }
        c *= 0.95 + 0.05 * sin(vU.y * 260.0); vec2 e = abs(vU - 0.5) * 2.0; c *= 1.0 - 0.35 * pow(max(e.x, e.y), 6.0); gl_FragColor = vec4(c * c * 1.12, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const o = new THREE.Mesh(g, m); o.name = 'tvs'; return o;
}
