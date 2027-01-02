// The sea (it can run out of the bay: uBed), the waterfall, the water from below. In sketch units.
import { rest } from '../core/breath.js';
import * as THREE from 'three';
import { NOISE, U } from './mat.js';
import { D, SKYC, SHADE } from './day.js';
import { SEA, LAND, ISLE, LOBE, BEACH, sdPoly, TAU } from './lib.js';
import { stoneAway } from './stones.js';
import { STACKS } from './lib.js';
import { SEA_ICE } from './frost.js';

export const BAY = { x: -2, z: 27, r: 84 };
const BOX = [-92, -61, 180];   // the shore map's corner and side

async function shoreMap() {
  const N = 180, data = new Uint8Array(N * N);
  for (let j = 0; j < N; j++, await rest()) for (let i = 0; i < N; i++) {
    const x = BOX[0] + (i + 0.5) / N * BOX[2], z = BOX[1] + (j + 0.5) / N * BOX[2];
    const d = Math.min(sdPoly(LAND, x, z), sdPoly(ISLE, x, z), sdPoly(LOBE, x, z), sdPoly(BEACH, x, z), stoneAway(x, z), ...STACKS.map(([a, b, , r]) => { const w = Math.atan2(z - b, x - a + 1); return Math.hypot(x - a + 1, z - b) - r * (1.2 + 0.16 * Math.sin(w * 3 + a) + 0.09 * Math.sin(w * 7 + b)); }));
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

export async function buildSea(lamps) {
  const shore = await shoreMap();
  const uL = Array.from({ length: 24 }, () => new THREE.Vector4(0, -99, 0, 0)), uLc = Array.from({ length: 24 }, () => new THREE.Color(0));
  lamps.slice(0, 24).forEach((l, i) => { uL[i].set(l[0], l[1], l[2], l[4] || 1); uLc[i].set(l[3]); });
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: U.uTime, uLava: U.uLava, uBed: U.uBed, uDark: U.uDark, uS: D.uS, uSeaA: D.uSeaA, uSeaB: D.uSeaB, uRoad: D.uRoad, uRoadAt: D.uRoadAt, uHaze: D.uHaze, uWhite: D.uWhite, uShade: D.uShade, uLamp: D.uLamp, uShore: { value: shore }, uL: { value: uL }, uLc: { value: uLc } },
    vertexShader: 'varying vec3 vP, vW; uniform vec3 uBed; void main() { vP = position; vec4 w = modelMatrix * vec4(position - vec3(0.0, uBed.x * step(position.z, uBed.y), 0.0), 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 vP, vW; uniform float uTime, uLava, uDark, uLamp; uniform vec3 uBed, uSeaA, uSeaB, uRoad, uRoadAt, uHaze, uWhite; uniform sampler2D uShore; uniform vec4 uL[24]; uniform vec3 uLc[24];
      #include <common>
      ${NOISE}
      ${SHADE}
      ${SKYC}
      // k: how much of each size of wave a picture's point can still hold (a wave finer than the point would only twinkle)
      float hgt(vec2 p, vec3 k) { return ns(p * 0.55 + vec2(uTime * 0.35, uTime * 0.21)) * 0.6 * k.x + ns(p * 1.3 - vec2(uTime * 0.5, -uTime * 0.3)) * 0.3 * k.y + ns(p * 3.1 + uTime * 0.7) * 0.12 * k.z + sin(p.x * 0.21 + p.y * 0.33 + uTime * 0.9) * 0.18; }
      void main() {
        vec2 p = vP.xz; float dist = length(cameraPosition - vW); float e = 0.18;
        float foot = max(length(dFdx(p)), length(dFdy(p)));
        vec3 k = 1.0 - smoothstep(vec3(0.3), vec3(1.1), foot * vec3(0.55, 1.3, 3.1));
        float h = hgt(p, k), amp = 0.03 + 0.67 * exp(-dist / 34.0);   // waves near, a calm sea far out
        vec3 n = normalize(vec3(-(hgt(p + vec2(e, 0.0), k) - h) / e * amp, 1.0, -(hgt(p + vec2(0.0, e), k) - h) / e * amp));
        vec3 V = normalize(cameraPosition - vW), R = reflect(-V, n); R.y = abs(R.y);
        float fr = 0.04 + 0.96 * pow(1.0 - clamp(dot(V, n), 0.0, 1.0), 4.0);
        vec2 q = (p - vec2(${BOX[0]}.0, ${BOX[1]}.0)) / ${BOX[2]}.0;
        float d = (q.x > 0.0 && q.x < 1.0 && q.y > 0.0 && q.y < 1.0) ? (texture2D(uShore, q).r * 255.0 - 16.0) / 16.0 : 15.0;
        vec3 body = mix(uSeaA, uSeaB, smoothstep(0.3, 9.0, d));
        body *= 0.85 + 0.4 * h;
        vec3 sky = skyc(R.y);
        vec3 c = mix(body, sky, fr * 0.85);
        float s = max(0.0, dot(R, uRoadAt)); c += uRoad * (pow(s, 90.0) * 1.3 + pow(s, 700.0) * 4.0) * exp(-dist / 90.0);
        // the sun's road on the water: broad and calm, wider towards him, broken into long level strokes that fade into one before they could twinkle
        vec2 to = vW.xz - cameraPosition.xz; float fl = max(length(to), 0.001); vec2 sh = normalize(uRoadAt.xz);
        float off = length(to / fl - sh), wide = 0.045 + 2.6 / (fl + 16.0), road = exp(-off * off / (wide * wide)) * smoothstep(3.0, 40.0, fl);
        float along = dot(vW.xz, sh), across = dot(vW.xz, vec2(-sh.y, sh.x)), fw = fwidth(along) * 0.55 + fwidth(across) * 0.12;
        float stroke = smoothstep(0.42, 0.8, ns(vec2(across * 0.14, along * 0.55 - uTime * 0.45)) * 0.65 + ns(vec2(across * 0.4 + uTime * 0.2, along * 1.3 - uTime * 0.8)) * 0.35);
        stroke = mix(stroke, 0.32, smoothstep(0.2, 0.9, fw));
        float low = smoothstep(-0.07, 0.03, uRoadAt.y) * (1.0 - 0.75 * smoothstep(0.25, 0.7, uRoadAt.y)); road *= low;   // (it ends with the sun, and a high sun only glitters)
        c += uRoad * road * (0.12 + 0.95 * stroke) * smoothstep(20.0, 70.0, fl) + uRoad * road * stroke * 0.25;
        // far out: the water takes the evening's haze, a few wide still patches lie on it, and at the very edge it is nearly the sky's own colour
        float patch_ = ns(vW.xz * vec2(0.022, 0.06) + 7.0) * (1.0 - smoothstep(0.6, 1.6, fwidth(vW.z) * 0.06)) ;
        c = mix(c, uHaze * 0.68, smoothstep(45.0, 260.0, dist) * (0.42 + 0.22 * patch_) * (1.0 - road));
        c = mix(c, mix(uHaze, skyc(0.0), 0.62) * vec3(0.8, 0.84, 0.88) * (1.0 - 0.1 * uShade), smoothstep(230.0, 560.0, dist) * 0.8);
        // by day: the clouds' shadows lie on it, and out where it is open short white caps come and go
        if (uShade > 0.0) { c *= mix(1.0, shade(vW.xz), 0.55); float far_ = smoothstep(14.0, 40.0, dist) * (1.0 - smoothstep(0.5, 1.6, foot * 1.6)) * smoothstep(6.0, 14.0, d); if (far_ > 0.0) { vec2 q = vW.xz * vec2(0.22, 0.75) + vec2(uTime * 0.05, -uTime * 0.16); c = mix(c, uWhite, uShade * far_ * 0.75 * smoothstep(0.83, 0.93, ns(q) * 0.7 + ns(q * 2.7 + 4.0) * 0.3)); } }
        for (int i = 0; i < 24; i++) { vec3 L = uL[i].xyz - vP; float t = dot(L, R); if (t <= 0.0) continue; vec3 m = L - R * t; m.y *= 0.14; float w = uL[i].w * (0.5 + t * 0.012); c += uLc[i] * uLamp * exp(-dot(m, m) / (w * w)) * 0.75 / (1.0 + t * 0.03); }
        { vec3 L = vec3(12.0, 17.0, 54.0) - vP; float t = dot(L, R); if (t > 0.0) { vec3 m = L - R * t; m.y *= 0.2; c += vec3(1.0, 0.25, 0.03) * exp(-dot(m, m) / 18.0) * 0.9 * uLava; } c += vec3(0.5, 0.11, 0.01) * uLava * smoothstep(22.0, 10.0, length(p - vec2(12.0, 54.0))) * (0.35 + 0.65 * ns(p * 0.8 + uTime * 0.4)); }
        float foam = smoothstep(1.5, 0.15, d) * smoothstep(0.25, 0.7, sin(d * 6.5 - uTime * 1.7) * 0.35 + ns(p * 2.2 + uTime * 0.3) * 0.9 - d * 0.18) + smoothstep(0.35, 0.05, d) * 0.6; foam *= smoothstep(-0.4, 0.0, d);
        c = mix(c, uWhite * vec3(0.95, 1.1, 0.97), clamp(foam, 0.0, 0.85));${SEA_ICE}
        // the sea has run off: its bed, wet sand in ribs, the evening in the puddles, foam where the water still goes away
        if (uBed.z > 0.001) { float far_ = d < 14.9 ? d / 15.0 : 1.0 + max(0.0, length(p - vec2(-2.0, 27.0)) - 46.0) / 60.0, edge = uBed.z * 1.05 + 0.1 * (ns(p * 0.22) - 0.5) + 0.05 * (ns(p * 0.9) - 0.5), m = smoothstep(edge, edge - 0.09, far_) * step(p.y, uBed.y);
          if (m > 0.0) { float w1 = ns(p * 0.12) * 5.0, rib = sin(p.y * 4.2 + p.x * 0.8 + w1 * 2.0 + ns(p * 0.6) * 3.0), fade = 1.0 - smoothstep(0.25, 0.9, foot * 1.3), pud = smoothstep(0.5, 0.6, ns(p * 0.16 + 3.0) * 0.7 + ns(p * 0.7) * 0.3 - rib * 0.05 * fade); vec3 nb = normalize(vec3(0.12 * cos(p.y * 4.2 + w1 * 2.0) * fade * (1.0 - pud), 1.0, 0.3 * cos(p.y * 4.2 + p.x * 0.8 + w1 * 2.0) * fade * (1.0 - pud))), Rb = reflect(-V, nb); Rb.y = abs(Rb.y);
            vec3 ev = skyc(Rb.y); float fb = pow(1.0 - clamp(dot(V, nb), 0.0, 1.0), 3.0); vec3 sand = vec3(0.27, 0.155, 0.1) * (0.72 + 0.3 * ns(p * 0.5) + 0.16 * rib * fade + 0.12 * (ns(p * 7.0) - 0.5) * fade); sand = mix(sand, vec3(0.1, 0.16, 0.07), smoothstep(0.66, 0.74, ns(p * 0.45 + 20.0)) * 0.7); sand *= uWhite * vec3(1.35, 1.7, 1.3);
            vec3 b = mix(sand + ev * fb * 0.4, mix(vec3(0.05, 0.1, 0.12), ev, 0.25 + 0.75 * fb), pud * 0.85); b = mix(b, uHaze * 0.68, smoothstep(45.0, 260.0, dist) * 0.5); c = mix(c, b, m); }
          c = mix(c, uWhite * vec3(1.03, 1.2, 1.0), (1.0 - smoothstep(0.0, 0.05, abs(far_ - edge))) * step(p.y, uBed.y) * step(0.12, uBed.z) * 0.8 * (0.5 + 0.5 * ns(p * 1.6 + uTime))); }
        c *= 1.0 - 0.5 * uDark;
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const inner = new THREE.Mesh(disc(0, BAY.r, 24, 96), mat), outer = new THREE.Mesh(disc(BAY.r, 800, 8, 96), mat);
  return { inner, outer, mat };
}

// UNDER THE WATER (his 29 Dec): for the moment his eyes are below its face he sees water and nothing of the map's underside.
// One triangle over the whole picture, drawn last and over everything: the face of the water seen from below with the evening in the
// middle of it, light standing down from it, a sandy bed, the dark between, bubbles. uDeep: m his eyes are under; uIn: s since they went under
export function buildUnder(sunDir) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false, uniforms: { uTime: U.uTime, uDeep: { value: 0.3 }, uIn: { value: 0 }, uSun: { value: sunDir }, uS: D.uS, uTint: D.uTint, uGlow: D.uGlow },
    vertexShader: `varying vec3 vR; varying vec2 vS;
      void main() { vec3 q = vec3(position.x / projectionMatrix[0][0], position.y / projectionMatrix[1][1], -1.0); vR = transpose(mat3(viewMatrix)) * q; vS = q.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: `varying vec3 vR; varying vec2 vS; uniform float uTime, uDeep, uIn; uniform vec3 uSun, uTint, uGlow;
      #include <common>
      ${NOISE}
      ${SKYC}
      void main() {
        vec3 d = normalize(vR); float y = d.y, deep = max(uDeep, 0.05);
        vec3 water = mix(vec3(0.001, 0.014, 0.04), vec3(0.006, 0.095, 0.13), smoothstep(-0.6, 0.05, y)); water = mix(water, vec3(0.02, 0.22, 0.26), smoothstep(0.0, 0.7, y));
        vec3 c = water;
        if (y > 0.02) {   // the face from below: a bright round window straight up, a mirror of the deep round it, both on the move
          float t = deep / y; vec2 h = cameraPosition.xz + d.xz * t;
          float a = ns(h * 1.7 + vec2(uTime * 0.9, uTime * 0.6)), b = ns(h * 3.9 - vec2(uTime * 1.2, -uTime * 0.7)), w = a * 0.65 + b * 0.35;
          float win = smoothstep(0.5, 0.82, y + (w - 0.5) * 0.55);
          vec3 sky = skyc(mix(0.02, 0.45, smoothstep(0.7, 1.0, y))) + uGlow * pow(max(0.0, dot(d, normalize(uSun + vec3(0.0, 0.9, 0.0)))), 14.0) * 0.9;
          vec3 face = mix(vec3(0.012, 0.15, 0.19) + vec3(0.1, 0.42, 0.44) * smoothstep(0.55, 0.85, w), sky, win);
          face += vec3(0.5, 0.8, 0.75) * (1.0 - smoothstep(0.02, 0.09, abs(w - 0.5))) * 0.16;
          c = mix(water, face, exp(-t * 0.14) * smoothstep(0.02, 0.2, y));
        } else if (y < -0.03) {   // the bed, sand with the light's net on it
          float t = max(0.3, 3.2 - deep) / -y; vec2 h = cameraPosition.xz + d.xz * t;
          float n1 = ns(h * 1.3 + vec2(uTime * 0.35, 0.0)), n2 = ns(h * 1.3 * 1.4 - vec2(0.0, uTime * 0.4) + 5.0), net = pow(1.0 - abs(n1 - n2), 9.0);
          vec3 sand = vec3(0.05, 0.085, 0.07) * (0.6 + 0.8 * ns(h * 0.45)) + vec3(0.12, 0.28, 0.22) * net;
          c = mix(water, sand, exp(-t * 0.22) * smoothstep(0.03, 0.25, -y));
        }
        // shafts of light standing down from the face
        vec2 r = d.xz / (abs(y) + 0.9);
        float ray = ns(r * 7.0 + vec2(uTime * 0.35, -uTime * 0.2)) * ns(r * 13.0 - vec2(uTime * 0.25, uTime * 0.3));
        c += vec3(0.07, 0.22, 0.2) * smoothstep(0.22, 0.62, ray) * smoothstep(-0.45, 0.55, y);
        // bubbles going up, most just after he goes in
        float many = 0.975 - 0.17 * exp(-uIn * 2.5);
        for (int i = 0; i < 2; i++) { float z = i == 0 ? 7.0 : 13.0; vec2 q = vS * z + vec2(float(i) * 7.3, -uTime * (i == 0 ? 4.2 : 5.5)); vec2 id = floor(q); float on = step(many, h2(id + 0.7));
          vec2 f = fract(q) - 0.5 - vec2(h2(id) - 0.5, h2(id + 3.1) - 0.5) * 0.45; f.x += sin(uTime * 3.0 + h2(id) * 6.0) * 0.07;
          float rad = 0.07 + 0.13 * h2(id + 9.0), l = length(f); c += on * (vec3(0.35, 0.6, 0.62) * smoothstep(0.035, 0.0, abs(l - rad)) + vec3(0.8) * smoothstep(rad * 0.3, 0.0, length(f - vec2(-0.35, 0.4) * rad)) + vec3(0.03, 0.09, 0.1) * step(l, rad)); }
        c *= (1.0 - 0.25 * smoothstep(0.5, 1.6, length(vS))) * mix(vec3(1.0), uTint, 0.6);
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 1000; m.visible = false; m.name = 'under water'; return m;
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
    transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uTime: U.uTime, uWhite: D.uWhite, uLen: { value: run } },
    vertexShader: `attribute vec3 aF; uniform float uTime; varying vec2 vU; varying vec3 vF;
      #include <fog_pars_vertex>
      void main() { vU = uv; vF = aF; vec3 p = position;
        float q = uv.y * 0.55 - uTime * aF.y * 0.42 + aF.x * 2.1;
        p.x += (sin(q) * 0.22 + sin(q * 2.3 + aF.x) * 0.12) * smoothstep(0.0, 6.0, uv.y);
        vec4 mvPosition = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `varying vec2 vU; varying vec3 vF; uniform float uTime, uLen; uniform vec3 uWhite;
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
        c = mix(c, c * vec3(1.14, 0.87, 0.86), smoothstep(0.45, 1.0, vU.x) * 0.55) * mix(vec3(1.0), uWhite * vec3(1.12, 1.15, 1.08), 0.62);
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
