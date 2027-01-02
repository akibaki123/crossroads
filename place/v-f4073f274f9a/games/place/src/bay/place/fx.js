// What moves by itself and costs one draw each: soft puffs (spray, mist, ash cloud, chimney smoke), the rocks the volcano
// throws, and the lava. Everything is moved by the shader from the clock.
import * as THREE from 'three';
import { NOISE, U } from './mat.js';
import { D } from './day.js';
import { rng, TAU } from './lib.js';

// list: { at: [x, y, z], size, color, a (how thick), kind: 0 spray that churns, 1 mist rising, 2 the ash cloud, 3 thin smoke, 4 drops thrown up, phase }
export function buildPuffs(list, scale) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const at = [], p = [], col = [], C = new THREE.Color(), r = rng(5);
  for (const q of list) { at.push(...q.at, q.size); p.push(q.kind, q.phase ?? r(), q.a ?? 0.5, r()); C.set(q.color); col.push(C.r, C.g, C.b); }
  g.setAttribute('aAt', new THREE.InstancedBufferAttribute(new Float32Array(at), 4)); g.setAttribute('aP', new THREE.InstancedBufferAttribute(new Float32Array(p), 4)); g.setAttribute('aC', new THREE.InstancedBufferAttribute(new Float32Array(col), 3)); g.instanceCount = list.length;
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: true, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uTime: U.uTime, uWhite: D.uWhite, uLamp: D.uLamp, uS: { value: scale } },
    vertexShader: `attribute vec4 aAt, aP; attribute vec3 aC; uniform float uTime, uS; varying vec2 vU; varying vec3 vC; varying float vA, vK, vR;
      #include <fog_pars_vertex>
      void main() {
        vec3 c = aAt.xyz; float size = aAt.w, k = aP.x, ph = aP.y, a = aP.z; vU = position.xy; vC = aC; vK = k; vR = aP.w;
        if (k < -0.5) { float t = fract(uTime * (0.016 + 0.01 * aP.w) + ph); c.x += (t - 0.5) * 9.0; c.z += sin(ph * 31.0 + t * 4.0) * 1.2; size *= 0.8 + 0.4 * t; a *= sin(3.14159 * t); }   // (-1: cold mist that crawls)
        else if (k > 6.5) { float f = sin(uTime * 11.0 + ph * 50.0) * 0.5 + sin(uTime * 17.0 + ph * 90.0) * 0.5; c.x += 0.05 * size * f; size *= 0.94 + 0.08 * f; }
        else if (k > 5.5) { float t = fract(uTime * (0.045 + 0.03 * ph) + ph * 7.0); c.y -= t * 11.0; c.x += sin(uTime * 0.6 + ph * 40.0) * 0.8 + t * 1.6; c.z += cos(uTime * 0.5 + ph * 23.0) * 0.6; a *= smoothstep(0.0, 0.1, t) * smoothstep(1.0, 0.93, t); }
        else if (k > 4.5) { float t = fract(uTime * (0.13 + 0.1 * ph) + ph * 9.0); c.y += t * (3.0 + 6.0 * aP.w); c.x += sin(uTime * 1.3 + ph * 40.0) * 0.5 * (0.3 + t) - t * t * 1.5; c.z += cos(uTime * 1.1 + ph * 31.0) * 0.5 * (0.3 + t); a *= smoothstep(0.0, 0.08, t) * (1.0 - t); size *= 1.0 - 0.5 * t; }
        else if (k > 3.5) { float t = fract(uTime * (1.1 + ph * 0.5) + ph * 7.0); vec2 d = vec2(sin(aP.w * 61.0), cos(aP.w * 43.0)); c.x += d.x * t * 2.6; c.z += abs(d.y) * t * 1.8; c.y += (t * 4.2 - t * t * 4.4) * (0.5 + aP.w); a *= 1.0 - t * t; }
        else if (k < 0.5) { c.y += sin(uTime * 3.0 + ph * 20.0) * 0.25; size *= 0.85 + 0.3 * sin(uTime * 2.3 + ph * 31.0); }
        else if (k < 1.5) { float t = fract(uTime * 0.11 + ph); c.y += t * 6.0; c.x += sin(ph * 17.0 + t * 3.0) * 1.5; size *= 0.5 + t * 1.4; a *= sin(3.14159 * t); }
        else if (k < 2.5) { float t = fract(uTime * 0.028 + ph); c.x += -t * t * 22.0 + sin(ph * 91.0) * (1.0 + t * 5.0); c.y += t * 24.0 - t * t * 4.0; c.z += cos(ph * 57.0) * (1.0 + t * 4.0) - t * 4.0; size *= 0.5 + t * 2.6; a *= smoothstep(0.0, 0.06, t) * (1.0 - t * t); vC = mix(vec3(1.0, 0.28, 0.04), aC, smoothstep(0.0, 0.17, t)); }
        else { float t = fract(uTime * 0.09 + ph); c.y += t * 5.0; c.x -= t * t * 2.0; size *= 0.3 + t; a *= sin(3.14159 * t); }
        vA = a;
        vec4 mvPosition = modelViewMatrix * vec4(c, 1.0); mvPosition.xy += position.xy * size * uS * (k > 6.5 ? vec2(0.62, 1.0) : k < -0.5 ? vec2(1.9, 0.42) : vec2(1.0)); if (k < -0.5) vA *= smoothstep(1.5, 7.0, -mvPosition.z); gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `varying vec2 vU; varying vec3 vC; varying float vA, vK, vR; uniform float uTime, uLamp; uniform vec3 uWhite;
      #include <common>
      #include <fog_pars_fragment>
      ${NOISE}
      void main() {
        if (vK > 6.5) { vec2 q = vU; q.x += 0.22 * (q.y + 1.0) * (ns(vec2(q.x * 1.5 + vR * 9.0, q.y * 1.6 - uTime * 3.2)) - 0.5) * 2.0; float y = q.y * 0.5 + 0.5, wd = 1.55 * pow(max(y, 0.001), 0.5) * pow(max(0.0, 1.0 - y), 1.15) + 0.015, e = 1.0 - abs(q.x) / wd; if (e < 0.0 || y > 0.99) discard; float h = clamp(e * 1.3 + 0.25 - y * 0.55, 0.0, 1.0); vec3 fc = mix(vec3(1.0, 0.2, 0.03), vec3(1.0, 0.6, 0.12), smoothstep(0.05, 0.4, h)); fc = mix(fc, vec3(1.0, 0.94, 0.62), smoothstep(0.45, 0.95, h)); gl_FragColor = vec4(fc, smoothstep(0.0, 0.28, e) * 0.95);
        #include <colorspace_fragment>
          return; }
        if (vK > 4.5) { float d = length(vU); if (d > 1.0) discard; gl_FragColor = vec4(vC, vA * mix(0.25, 1.0, min(uLamp, 1.0)) * (vK > 5.5 ? smoothstep(1.0, 0.3, d) : 0.45 * (1.0 - d) + smoothstep(0.4, 0.2, d)));
        #include <colorspace_fragment>
          return; }
        float d = length(vU); float w = ns(vU * 2.2 + vR * 40.0 + uTime * 0.15) * 0.65 + ns(vU * 5.5 - vR * 13.0) * 0.35;
        float al = vA * smoothstep(1.0, 0.25, d + (w - 0.5) * 0.9);
        if (al < 0.01) discard;
        vec3 c = vC * (0.75 + 0.45 * w) * mix(vec3(1.0), uWhite * 1.3, 0.75);
        if (vK > 1.5 && vK < 2.5) { float g = dot(c, vec3(0.34)); c = mix(vec3(g) * vec3(1.02, 0.98, 1.0), c, clamp(uLamp + 2.0 * (c.r - c.b), 0.25, 1.0)); } if (vK > 1.5 && vK < 2.5) c *= 1.0 + 0.45 * smoothstep(0.4, -0.8, vU.y);
        gl_FragColor = vec4(c, al);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 4; return mesh;
}

// the rocks thrown out of the mouth at (x, y, z), sketch units
export function buildBombs(x, y, z, n = 34) {
  const base = new THREE.IcosahedronGeometry(1, 0), g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', base.attributes.position); const s = [], r = rng(31);
  for (let i = 0; i < n; i++) s.push(r() * TAU, 1.4 + r() * 3.4, 8.5 + r() * 7, r());
  g.setAttribute('aS', new THREE.InstancedBufferAttribute(new Float32Array(s), 4)); g.instanceCount = n;
  const m = new THREE.ShaderMaterial({
    uniforms: { uTime: U.uTime, uAt: { value: new THREE.Vector3(x, y, z) } },
    vertexShader: `attribute vec4 aS; uniform float uTime; uniform vec3 uAt; varying float vH; varying vec3 vL;
      void main() { float T = 2.9, t = fract(uTime / T + aS.w) * T; float a = aS.x, v = aS.y, up = aS.z;
        vec3 c = uAt + vec3(cos(a) * (1.0 + v * t), up * t - 5.6 * t * t, sin(a) * (0.8 + v * t));
        float ang = t * 7.0 + a; mat2 R = mat2(cos(ang), sin(ang), -sin(ang), cos(ang));
        vec3 p = position; p.xy = R * p.xy; p.yz = R * p.yz; vL = position; vH = 1.0 - t / T;
        p *= (0.12 + 0.17 * fract(aS.w * 13.0)) * smoothstep(1.5, 9.0, distance((modelMatrix * vec4(c, 1.0)).xyz, cameraPosition));   // (none flies into one's face)
        gl_Position = projectionMatrix * modelViewMatrix * vec4(c + p, 1.0); }`,
    fragmentShader: `varying float vH; varying vec3 vL; void main() { float q = fract(sin(dot(floor(vL * 2.4 + 9.0), vec3(12.9, 78.2, 37.7))) * 43758.5); vec3 c = mix(vec3(0.07, 0.03, 0.035), vec3(1.0, 0.24, 0.03), clamp(vH * 1.5 - q * 1.1 + 0.15, 0.0, 1.0)); gl_FragColor = vec4(c, 1.0);
      #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; return mesh;
}

// lava: a flow is a ribbon along points, w wide (uv.y runs down it); crust drifts on the melt
const ACROSS = [[-1, -0.7], [-0.72, 0.1], [-0.3, 0.32], [0.3, 0.32], [0.72, 0.1], [1, -0.7]];   // (its edges run into the rock, its middle stands out)
export function lavaGeo(flows, pools = []) {
  const pos = [], uv = [], ed = [], idx = []; let n = 0; const K = ACROSS.length;
  for (const { pts, w } of flows) {
    let run = 0;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], t = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), nr = new THREE.Vector3(p[3], p[5] ?? 0.35, p[4]).normalize(), side = t.clone().cross(nr).normalize(), up = side.clone().cross(t).normalize(), k = (typeof w === 'function' ? w(i / (pts.length - 1)) : w) / 2 * (1 + 0.16 * Math.sin(i * 1.9) + 0.1 * Math.sin(i * 3.7)); if (up.dot(nr) < 0) up.negate();
      if (i) run += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1], p[2] - pts[i - 1][2]);
      for (const [u, h] of ACROSS) { const o = h * Math.min(1, k * 1.6); pos.push(p[0] + side.x * k * u + up.x * o, p[1] + side.y * k * u + up.y * o, p[2] + side.z * k * u + up.z * o); uv.push(u * k + 3, run); ed.push(Math.abs(u)); }
    }
    for (let i = 0; i < pts.length - 1; i++) for (let q = 0; q < K - 1; q++) { const a = n + i * K + q, b = a + K; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    n += pts.length * K;
  }
  for (const [x, y, z, rx, rz] of pools) { const seg = 24; pos.push(x, y + 0.06, z); uv.push(x, z); ed.push(0); for (let i = 0; i <= seg; i++) { const a = i / seg * TAU, q = 1 + 0.1 * Math.sin(i * 2.3); pos.push(x + Math.cos(a) * rx * q, y - 0.1, z + Math.sin(a) * rz * q); uv.push(x + Math.cos(a) * rx, z + Math.sin(a) * rz); ed.push(1); } for (let i = 0; i < seg; i++) idx.push(n, n + 2 + i, n + 1 + i); n += seg + 2; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aE', new THREE.Float32BufferAttribute(ed, 1)); g.setIndex(idx); g.computeBoundingSphere(); return g;
}
export function lavaMat() {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: { uTime: U.uTime },
    vertexShader: 'attribute float aE; varying vec2 vU; varying vec3 vP; varying float vE; void main() { vU = uv; vE = aE; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vU; varying vec3 vP; varying float vE; uniform float uTime; ${NOISE}
      void main() { float e = vE, t = uTime * 0.34; vec2 s = vec2(vU.x, vU.y - t); s.x += 0.22 * (ns(s * 1.1) - 0.5);
        // long threads of heat run with the stream, slow broad swells under them; the banks cool to a dull red and then to rock; a few dark flakes ride along
        float thread = ns(vec2(s.x * 6.0, s.y * 0.7)) * 0.6 + ns(vec2(s.x * 15.0, s.y * 1.6 + 3.0)) * 0.4, swell = ns(s * vec2(1.4, 0.45) + 4.0), grain = ns(s * 9.0);
        float heat = 1.05 - e * e * 0.95 + (swell - 0.5) * 0.5 + (thread - 0.5) * 0.75; float flake = smoothstep(0.7, 0.78, ns(s * vec2(3.6, 2.2) + 8.0) + (grain - 0.5) * 0.16) * smoothstep(0.15, 0.5, e);
        vec3 c = mix(vec3(0.02, 0.004, 0.004), vec3(0.38, 0.016, 0.002), smoothstep(0.05, 0.42, heat)); c = mix(c, vec3(0.95, 0.12, 0.004), smoothstep(0.38, 0.8, heat)); c = mix(c, vec3(1.0, 0.36, 0.022), smoothstep(0.85, 1.25, heat)); c = mix(c, vec3(0.09, 0.008, 0.004), flake * 0.85); c *= 0.94 + 0.06 * sin(uTime * 2.0 + vP.y);
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });
}
