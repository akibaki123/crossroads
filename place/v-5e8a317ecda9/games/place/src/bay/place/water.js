// The sea, the waterfall and the wall the sea stands in when the place drops. In sketch units.
import * as THREE from 'three';
import { NOISE, U } from './mat.js';
import { SEA, LAND, ISLE, LOBE, BEACH, sdPoly, TAU } from './lib.js';

export const BAY = { x: -2, z: 27, r: 84 };
const BOX = [-92, -61, 180];   // the shore map's corner and side

function shoreMap() {
  const N = 180, data = new Uint8Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = BOX[0] + (i + 0.5) / N * BOX[2], z = BOX[1] + (j + 0.5) / N * BOX[2];
    const d = Math.min(sdPoly(LAND, x, z), sdPoly(ISLE, x, z), sdPoly(LOBE, x, z), sdPoly(BEACH, x, z));
    data[j * N + i] = Math.max(0, Math.min(255, Math.round(d * 16 + 16)));
  }
  const t = new THREE.DataTexture(data, N, N, THREE.RedFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

function disc(r0, r1, rings, seg) {
  const pos = [], idx = [];
  for (let i = 0; i <= rings; i++) { const r = r0 + (r1 - r0) * (i / rings) ** (r0 ? 2 : 1); for (let j = 0; j <= seg; j++) { const a = j / seg * TAU; pos.push(BAY.x + Math.cos(a) * r, SEA, BAY.z + Math.sin(a) * r); } }
  for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeBoundingSphere(); return g;
}

export function buildSea(lamps, sunDir) {
  const uL = Array.from({ length: 24 }, () => new THREE.Vector4(0, -99, 0, 0)), uLc = Array.from({ length: 24 }, () => new THREE.Color(0));
  lamps.slice(0, 24).forEach((l, i) => { uL[i].set(l[0], l[1], l[2], l[4] || 1); uLc[i].set(l[3]); });
  const mat = new THREE.ShaderMaterial({
    fog: true,
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uTime: U.uTime, uLava: U.uLava, uShore: { value: shoreMap() }, uL: { value: uL }, uLc: { value: uLc }, uSun: { value: sunDir } },
    vertexShader: `varying vec3 vP, vW; 
      #include <fog_pars_vertex>
      void main() { vP = position; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `varying vec3 vP, vW; uniform float uTime, uLava; uniform sampler2D uShore; uniform vec4 uL[24]; uniform vec3 uLc[24]; uniform vec3 uSun;
      #include <common>
      #include <fog_pars_fragment>
      ${NOISE}
      float hgt(vec2 p) { return ns(p * 0.55 + vec2(uTime * 0.35, uTime * 0.21)) * 0.6 + ns(p * 1.3 - vec2(uTime * 0.5, -uTime * 0.3)) * 0.3 + ns(p * 3.1 + uTime * 0.7) * 0.12 + sin(p.x * 0.21 + p.y * 0.33 + uTime * 0.9) * 0.18; }
      void main() {
        vec2 p = vP.xz; float dist = length(cameraPosition - vW); float e = 0.18, h = hgt(p);
        float calm = 1.0 / (1.0 + dist * 0.035);
        vec3 n = normalize(vec3(-(hgt(p + vec2(e, 0.0)) - h) / e * (0.2 + 0.5 * calm), 1.0, -(hgt(p + vec2(0.0, e)) - h) / e * (0.2 + 0.5 * calm)));
        vec3 V = normalize(cameraPosition - vW), R = reflect(-V, n); R.y = abs(R.y);
        float fr = 0.04 + 0.96 * pow(1.0 - clamp(dot(V, n), 0.0, 1.0), 4.0);
        vec2 q = (p - vec2(${BOX[0]}.0, ${BOX[1]}.0)) / ${BOX[2]}.0;
        float d = (q.x > 0.0 && q.x < 1.0 && q.y > 0.0 && q.y < 1.0) ? (texture2D(uShore, q).r * 255.0 - 16.0) / 16.0 : 15.0;
        vec3 body = mix(vec3(0.03, 0.27, 0.27), vec3(0.008, 0.075, 0.14), smoothstep(0.3, 9.0, d));
        body *= 0.85 + 0.4 * h;
        vec3 sky = mix(vec3(1.0, 0.42, 0.16), vec3(0.62, 0.17, 0.27), smoothstep(0.02, 0.2, R.y)); sky = mix(sky, vec3(0.1, 0.065, 0.3), smoothstep(0.18, 0.5, R.y));
        vec3 c = mix(body, sky, fr * 0.85);
        float s = max(0.0, dot(R, uSun)); c += vec3(1.0, 0.6, 0.22) * (pow(s, 90.0) * 1.3 + pow(s, 700.0) * 4.0);
        for (int i = 0; i < 24; i++) { vec3 L = uL[i].xyz - vP; float t = dot(L, R); if (t <= 0.0) continue; vec3 m = L - R * t; m.y *= 0.14; float w = uL[i].w * (0.5 + t * 0.012); c += uLc[i] * exp(-dot(m, m) / (w * w)) * 0.75 / (1.0 + t * 0.03); }
        { vec3 L = vec3(12.0, 17.0, 54.0) - vP; float t = dot(L, R); if (t > 0.0) { vec3 m = L - R * t; m.y *= 0.2; c += vec3(1.0, 0.25, 0.03) * exp(-dot(m, m) / 18.0) * 0.9 * uLava; } c += vec3(0.5, 0.11, 0.01) * uLava * smoothstep(22.0, 10.0, length(p - vec2(12.0, 54.0))) * (0.35 + 0.65 * ns(p * 0.8 + uTime * 0.4)); }
        float foam = smoothstep(1.5, 0.15, d) * smoothstep(0.25, 0.7, sin(d * 6.5 - uTime * 1.7) * 0.35 + ns(p * 2.2 + uTime * 0.3) * 0.9 - d * 0.18) + smoothstep(0.35, 0.05, d) * 0.6;
        c = mix(c, vec3(0.72, 0.62, 0.7), clamp(foam, 0.0, 0.85));
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  const inner = new THREE.Mesh(disc(0, BAY.r, 24, 96), mat), outer = new THREE.Mesh(disc(BAY.r, 800, 8, 96), mat);
  // the sea as a wall round the place when it has dropped: it stands over the edge like a wave that doesn't break. dr: out from the edge, kd: share of the drop, kc: share of the crest
  const PRO = [[-0.6, 1.02, 0], [-0.5, 0.5, 0.02], [-0.6, 0, 0.3], [-0.5, 0, 0.66], [-1.5, 0, 0.92], [-3.4, 0, 0.98], [-1.2, 0, 1.06], [3, 0, 0.8], [12, 0, 0.2], [26, 0, -0.02]], SEG = 180, wp = [], wa = [], wi = [];
  PRO.forEach((q, j) => { for (let i = 0; i <= SEG; i++) { const a = i / SEG * TAU; wp.push(Math.cos(a), j, Math.sin(a)); wa.push(...q); if (j && i) { const k = j * (SEG + 1) + i; wi.push(k - SEG - 2, k - SEG - 1, k, k - SEG - 2, k, k - 1); } } });
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3)); wg.setAttribute('aW', new THREE.Float32BufferAttribute(wa, 3)); wg.setIndex(wi);
  const wall = new THREE.Mesh(wg, new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: { uTime: U.uTime, uH: { value: 0 } },
    vertexShader: `attribute vec3 aW; uniform float uH, uTime; varying vec3 vP; varying float vA, vJ;
      ${NOISE.replace(/float ln[^\n]*\n/, '')}
      void main() { float a = atan(position.z, position.x), k = smoothstep(0.0, 1.0, uH / 4.1), w = 0.72 + 0.5 * ns(vec2(a * 7.0 + 20.0, uTime * 0.35)) + 0.16 * sin(a * 31.0 + uTime * 1.3), c = 7.5 * k * w, r = ${BAY.r}.0 + aW.x * mix(1.0, w, step(0.3, aW.z)); vA = a * 84.0; vJ = position.y;
        vP = vec3(position.x * r, -uH * aW.y + c * aW.z, position.z * r); gl_Position = projectionMatrix * modelViewMatrix * vec4(vP, 1.0); }`,
    fragmentShader: `varying vec3 vP; varying float vA, vJ; uniform float uTime, uH; ${NOISE}
      #include <common>
      void main() { float f = ns(vec2(vA * 0.55, vJ * 1.6 - uTime * 1.1)) * 0.6 + ns(vec2(vA * 2.1, vJ * 4.0 - uTime * 2.2)) * 0.4, s = ns(vec2(vA * 1.4, vJ * 0.35 - uTime * 0.7));
        float up = vJ / 5.0; vec3 c = mix(vec3(0.004, 0.05, 0.12), vec3(0.03, 0.42, 0.46), smoothstep(0.15, 0.95, up)); c *= 0.7 + 0.75 * s;   // deep and dark at its foot, the light comes through near the top
        c += vec3(0.9, 0.36, 0.2) * smoothstep(0.62, 1.0, up) * 0.3 * (0.5 + f);
        c = mix(c, vec3(0.82, 0.78, 0.86), clamp(smoothstep(0.63, 0.75, f) * 0.55 * smoothstep(5.5, 3.0, vJ) + smoothstep(3.6, 5.2, vJ + f * 1.5) * smoothstep(7.8, 6.2, vJ) + smoothstep(0.9, 0.0, vJ - f * 0.7), 0.0, 0.92));
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })); wall.frustumCulled = false;
  wall.position.set(BAY.x, SEA, BAY.z); wall.visible = false;
  return { inner, outer, wall, mat };
}

// the water off the rock: ragged ribbons from the crest, over the lip, down into the bay
export function buildFall(lip, stream) {
  const path = stream.map((v) => [v[0], v[1] + 0.35, v[2]]);
  const end = path[path.length - 1], zz = Math.max(end[2] + 0.9, 6.6), n = 34;
  for (let i = 1; i <= n; i++) { const t = i / n; path.push([lerp(end[0], -14, Math.min(1, t * 2)), end[1] + (SEA - end[1]) * t ** 1.28, end[2] + (zz - end[2]) * Math.min(1, t * 2.4)]); }
  const g = new THREE.BufferGeometry(), pos = [], uv = [], fl = [], idx = []; let base = 0, run = 0; const L = [0];
  for (let i = 1; i < path.length; i++) { run += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1], path[i][2] - path[i - 1][2]); L.push(run); }
  // off the middle, nearer, width at the lip and at the foot, speed, how solid: the core first, then the loose strands
  const STRANDS = [[0, 0, 2.7, 5.4, 9, 1], [-1.15, 0.3, 1.5, 3.0, 11.5, 0.6], [1.2, -0.3, 1.4, 3.2, 7.5, 0.55], [0.35, 0.65, 1.0, 2.6, 13.5, 0.4], [-2.1, -0.2, 0.55, 1.7, 6.5, 0.2], [2.15, 0.25, 0.5, 1.6, 10, 0.2], [-0.5, 0.95, 0.7, 2.0, 15.5, 0.15]];
  STRANDS.forEach(([off, dz, w0, w1, speed, solid], k) => {
    for (let i = 0; i < path.length; i++) {
      const t = i / (path.length - 1), c = path[i], w = lerp(w0, w1, t * t) * (1 + 0.16 * Math.sin(L[i] * 0.33 + k * 2.3) + 0.1 * Math.sin(L[i] * 0.91 + k)), x = c[0] + off * (0.8 + 0.9 * t * t) + 0.3 * Math.sin(L[i] * 0.21 + k * 1.7);
      pos.push(x - w / 2, c[1], c[2] + dz, x + w / 2, c[1], c[2] + dz); uv.push(0, L[i], 1, L[i]); fl.push(k, speed, solid, k, speed, solid);
    }
    for (let i = 0; i < path.length - 1; i++) { const a = base + i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    base += path.length * 2;
  });
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aF', new THREE.Float32BufferAttribute(fl, 3)); g.setIndex(idx); g.computeBoundingSphere();
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uTime: U.uTime, uLen: { value: run } },
    vertexShader: `attribute vec3 aF; uniform float uTime; varying vec2 vU; varying vec3 vF;
      #include <fog_pars_vertex>
      void main() { vU = uv; vF = aF; vec3 p = position;
        float q = uv.y * 0.55 - uTime * aF.y * 0.42 + aF.x * 2.1;
        p.x += (sin(q) * 0.22 + sin(q * 2.3 + aF.x) * 0.12) * smoothstep(0.0, 6.0, uv.y);
        vec4 mvPosition = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `varying vec2 vU; varying vec3 vF; uniform float uTime, uLen;
      #include <common>
      #include <fog_pars_fragment>
      ${NOISE}
      void main() { float k = vF.x, solid = vF.z, v = vU.y / uLen;
        // it falls faster further down, and that is worked into the distance, never into the clock: a clock times something that differs from place to place squeezes the
        // pattern a little more every second until it lies in stripes and climbs (his 29 Dec 00:58). Its speed here is vF.y * (0.75 + 0.6 v), at any hour
        float fall = uLen / 0.6 * log(0.75 + 0.6 * v) - uTime * vF.y;
        // the edge: torn in and out by long tongues that travel down with the water
        float side = vU.x < 0.5 ? 0.0 : 17.0;
        float torn = ns(vec2(fall * 0.34 + side, k * 5.0)) * 0.6 + ns(vec2(fall * 1.15 + side, k * 9.0 + vU.x * 3.0)) * 0.4;
        float d = abs(vU.x - 0.5) * 2.0;
        float edge = smoothstep(1.0, 0.35, d + (torn - 0.42) * 1.25) * smoothstep(1.0, 0.82, d);
        // streaks: drawn out long, finer ones over coarse
        float a = ns(vec2(vU.x * 5.0 + k * 7.0, fall * 0.16)), b = ns(vec2(vU.x * 13.0 + k * 3.0, fall * 0.42)), c2 = ns(vec2(vU.x * 31.0, fall * 0.95));
        float f = a * 0.5 + b * 0.33 + c2 * 0.17;
        float body = smoothstep(0.62 - solid * 0.34, 0.8 - solid * 0.2, f + (1.0 - d) * 0.2 * solid);
        float al = edge * clamp(body * (0.55 + solid * 0.45) + solid * solid * (1.0 - d * d) * 0.62, 0.0, 0.96);
        al = mix(al, max(al, edge * 0.85 * smoothstep(0.3, 0.65, f + 0.12)), smoothstep(0.82, 1.0, v));
        al *= smoothstep(0.0, 0.06, v);
        if (al < 0.012) discard;
        float white = smoothstep(0.4, 0.74, f) * 0.85 + v * v * 0.55 + (1.0 - d) * 0.15 * solid;
        vec3 c = mix(vec3(0.17, 0.46, 0.66), vec3(0.9, 0.93, 1.0), clamp(white, 0.0, 1.0));
        c = mix(c, c * vec3(1.14, 0.87, 0.86), smoothstep(0.45, 1.0, vU.x) * 0.55);
        gl_FragColor = vec4(c, al);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(g, mat); mesh.renderOrder = 3;
  return { mesh, foot: [-14, SEA, zz] };
}
const lerp = (a, b, t) => a + (b - a) * t;
