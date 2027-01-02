// The sky at every hour of the turning day (day.js): its colours, a big clean sun, a full moon with its craters, stars with a milky band and now and then a falling one,
// by day fat clouds with flat bottoms and thin streaks over them, towards evening and dawn the big slow ceiling lit from below; and far out what far.js stands there.
import * as THREE from 'three';
import { NOISE, U } from './mat.js';
import { D, SKYC } from './day.js';
import { buildFar } from './far.js';

export const SUN_AT = D.uSun.value;   // (the living vector: it goes with the hour)
const step = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, hsh = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
// worked out once a frame. uKey: what lights the clouds (the sun, and when it is well under, the moon); uFat, uCeil: how much there is of each kind of cloud; uFall*: the falling star's head and tail, how bright
const K = { uKey: { value: new THREE.Vector3() }, uFat: { value: 0 }, uCeil: { value: 1 }, uFallA: { value: new THREE.Vector3() }, uFallB: { value: new THREE.Vector3() }, uFall: { value: 0 } };
const FALL = 47, LASTS = 1.3, ax = new THREE.Vector3(), from = new THREE.Vector3();   // (every so many seconds one may fall)
function hourly(time) {
  const sy = D.uSun.value.y, my = D.uMoon.value.y, a = step(-0.2, -0.1, sy), fat = Math.max(step(0.1, 0.34, sy), 0.8 * step(0.08, 0.3, my) * step(-0.14, -0.22, sy));
  K.uKey.value.copy(D.uMoon.value).lerp(D.uSun.value, a).normalize(); K.uFat.value = fat; K.uCeil.value = 1 - step(0.25, 0.72, fat);
  const n = Math.floor(time / FALL), t = (time - n * FALL - 20 * hsh(n + 5)) / LASTS; K.uFall.value = 0;
  if (t > 0 && t < 1 && D.uStar.value > 0.6 && hsh(n) < 0.75) { const az = (hsh(n + 1) * 2 - 1) * 2.2, el = 0.5 + 0.45 * hsh(n + 2); from.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)); ax.set(hsh(n + 3) - 0.5, 0.15, hsh(n + 4) - 0.5).cross(from).normalize(); if (ax.clone().cross(from).y > 0) ax.negate();
    K.uFallA.value.copy(from).applyAxisAngle(ax, 0.42 * t); K.uFallB.value.copy(from).applyAxisAngle(ax, 0.42 * Math.max(0, t - 0.4 * Math.sin(Math.PI * t))); K.uFall.value = Math.sin(Math.PI * t) * D.uStar.value; }
}

export function buildSky(quality) {
  const g = new THREE.Group();
  const made = (defines) => new THREE.ShaderMaterial({
    defines, side: THREE.BackSide, depthWrite: false, uniforms: { uTime: U.uTime, uDark: U.uDark, uS: D.uS, uSun: D.uSun, uMoon: D.uMoon, uGlow: D.uGlow, uDisc: D.uDisc, uRimC: D.uRimC, uCloud: D.uCloud, uLip: D.uLip, uStar: D.uStar, uHour: D.uHour, ...K },
    vertexShader: 'varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }',
    fragmentShader: `varying vec3 vD; uniform float uTime, uHour, uDark, uStar, uFat, uCeil, uFall; uniform vec3 uSun, uMoon, uGlow, uDisc, uRimC, uCloud, uLip, uKey, uFallA, uFallB;
      ${NOISE}
      ${SKYC}
      float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * ns(p); p *= 2.1; a *= 0.5; } return s; }
      // one size of stars: k cells on each side of a cube, so none is drawn out anywhere. Never smaller than a pixel: a smaller one is dimmer instead, so nothing flickers when the head turns
      vec3 stars(vec2 q, float face, float k, float many, float size, float px) {
        vec2 t = q * k, i = floor(t); float a = h2(i + face * 37.0 + k); if (a > many) return vec3(0.0);
        float b = h2(i + 71.3 + face * 11.0), e = h2(i + 19.7 + k); size *= 0.6 + 0.8 * b * b;
        vec2 o = (fract(t) - 0.5 - (vec2(b, e) - 0.5) * 0.6) / k; float g = 1.0 + dot(q, q), r = max(size, px * 0.8), l = length(o - q * dot(q, o) * (1.0 - 1.0 / sqrt(g)) / max(g - 1.0, 1e-4)) / sqrt(g), v = exp(-l * l / (r * r)) * size * size / (r * r) + 0.1 * exp(-l / (r * 2.2)) * step(0.0032, size);
        vec3 tint = e < 0.25 ? vec3(1.0, 0.78, 0.55) : e < 0.65 ? vec3(0.66, 0.8, 1.0) : vec3(1.0, 0.97, 0.93);
        return tint * v * (0.45 + 0.55 * b) * (0.78 + 0.22 * sin(uTime * (1.0 + 2.5 * e) + b * 40.0));
      }
      // a ring of fat clouds: n of them round, heaps of balls on a flat bottom. Gives [how much, height in the cloud], and which way its surface looks
      vec2 fat(vec2 p, float n, float seed, float size, float low, out vec3 nn) {
        nn = vec3(0.0, 0.0, 1.0); float x = p.x * n / 6.28319 + uTime * 0.0011 + (uHour - 19.0) / 24.0 * n, id = mod(floor(x), n), h = h2(vec2(id + 1.0, seed)); vec2 q = vec2((fract(x) - 0.5) * 6.28319 / n, p.y - low - 0.05 * h);
        size *= (0.75 + 0.25 * uFat) * (0.45 + 0.65 * h2(vec2(id + 3.0, seed + 2.0))); float there = smoothstep(h * 0.75, h * 0.75 + 0.35, uFat); if (h > 0.82 || there <= 0.0 || q.y < -0.3 * size || q.y > 2.4 * size) return vec2(0.0);
        // (the outline and the light both go over small round lumps: the folded noise)
        vec2 r0 = q + id * 1.7, r1 = r0 * 3.6 / size, r2 = r0 * 8.5 / size; float l1 = 1.0 - abs(2.0 * ns(r1) - 1.0), l2 = 1.0 - abs(2.0 * ns(r2 + 5.0) - 1.0), lump = 0.2 * l1 * l1 + 0.1 * l2 * l2, al = 0.0, all = 0.0; nn = vec3(0.0);
        for (int i = 0; i < 9; i++) {
          float k = float(i), a = h2(vec2(k + id * 9.0, seed + 5.0)), b = h2(vec2(k + id * 9.0, seed + 9.0)), top = step(5.5, k), t = top > 0.5 ? (k - 7.0) * 0.5 + (h - 0.4) * 0.9 : k / 2.5 - 1.0, m = 1.0 - min(t * t, 1.0) * 0.8;
          float r = size * mix(0.2 + 0.4 * m, 0.36 + 0.24 * b, top) * (0.8 + 0.4 * b); vec2 o = vec2((t * 1.35 + (a - 0.5) * 0.3) * size, r * 0.35 + top * size * (0.4 + 0.6 * a) * m), e = (q - o) / r; float l = length(e) + lump - 0.06;
          al = max(al, smoothstep(1.0, 1.0 - 0.06 * size / r, l));
          if (l < 1.0) { float z = sqrt(1.0 - l * l), w = exp(9.0 * (z * r / size + 0.2 * (1.0 - a) - 0.25 * top)) * z; nn += vec3(e, z) * w; all += w; }
        }
        nn = all > 0.0 ? normalize(nn / all + vec3((0.6 - l1) * 0.35, (0.6 - l2) * 0.3 + (0.6 - l1) * 0.35, 0.0)) : vec3(0.0, 0.0, 1.0);
        return vec2(there * al * smoothstep(-0.03, 0.08, q.y / size + lump * 0.25 - 0.03), q.y / size);
      }
      vec3 fatLit(vec3 c, vec3 d, vec3 n, vec2 a, float s, float haze) {
        vec3 side = normalize(vec3(-d.z, 0.0, d.x)); vec3 k = vec3(dot(uKey, side), uKey.y, -dot(uKey, d)); float l = dot(normalize(n + vec3(0.0, 0.25, 0.0)), normalize(k + vec3(0.0, 0.35, 0.25)));
        float lit = smoothstep(-0.05, 0.5, l) * (0.35 + 0.65 * smoothstep(0.0, 0.75, a.y)) * (0.6 + 0.4 * smoothstep(-0.35, 0.55, n.y)), thin = smoothstep(0.55, 0.15, n.z) * pow(s, 4.0);
        vec3 w = mix(uCloud, uLip, lit); w = mix(w, mix(uCloud, uS[2], 0.4) * 0.93, 0.5 * smoothstep(0.4, 0.0, a.y)) + uGlow * (thin * 0.5 + 0.22 * pow(s, 14.0)); return mix(c, mix(w, skyc(max(d.y, 0.02)), haze), a.x);
      }
      void main() {
        vec3 d = normalize(vD); float y = d.y, px = length(dFdx(d)) + 1e-5; vec3 c = skyc(y);
        float s = max(0.0, dot(d, uSun)), out_ = smoothstep(-0.27, -0.06, uSun.y), lowSun = 1.0 - smoothstep(0.06, 0.45, uSun.y), sea = smoothstep(-0.012, 0.0, y), az = atan(d.x, d.z);
        float md = length(d - uMoon) / 0.056, moon = step(-0.07, uMoon.y) * (1.0 - smoothstep(1.0 - px * 20.0, 1.0 + px * 20.0, md)) * sea;
        // the sun's glow in the air: wide and soft when it is low, and a while after it has gone under
        if (out_ > 0.0) {
          c += out_ * (uGlow * pow(s, mix(90.0, 24.0, lowSun)) * 0.5 * lowSun + (uRimC * pow(s, 180.0) * 0.48 + uDisc * pow(s, 900.0) * 0.45) * lowSun * smoothstep(-0.05, 0.0, uSun.y));
          c = mix(c, uS[1] * 1.05, (1.0 - lowSun) * 0.4 * pow(s, 22.0)); c = mix(c, uDisc * 0.75, (1.0 - lowSun) * 0.5 * pow(s, 220.0));
          if (lowSun > 0.0 && y > -0.02) c += out_ * lowSun * uGlow * 0.16 * pow(0.5 + 0.5 * dot(normalize(d.xz), normalize(uSun.xz)), 5.0) * exp(-max(y, 0.0) * 5.0);
        }
        // the night: the milky band, stars in three sizes, the falling one
        #ifdef STARS
        if (uStar > 0.01 && y > 0.0) {
          float up = uStar * uStar * smoothstep(0.02, 0.3, y) * (1.0 - moon) * (1.0 - 0.75 * exp(-md * 0.28));
          float b = dot(d, normalize(vec3(0.62, -0.42, 0.66))), band = exp(-b * b * 22.0); vec2 mq = d.xy * 3.0 + d.z * vec2(2.1, -1.3);
          if (band > 0.02 && uStar > 0.6) { float w = ns(mq * 1.3), f = 0.55 * ns(mq * 2.2 + w) + 0.45 * ns(mq * 5.3 - w); band *= smoothstep(0.15, 0.8, f) * (1.0 - 0.75 * exp(-pow((b + 0.09 * (w - 0.5)) * 17.0, 2.0)) * smoothstep(0.3, 0.6, f)); c += up * smoothstep(0.6, 1.0, uStar) * band * mix(vec3(0.03, 0.08, 0.22), vec3(0.135, 0.15, 0.285), f * f * 1.4); }
          vec3 a = abs(d); float face = a.x > a.y && a.x > a.z ? 1.0 + step(0.0, d.x) : a.y > a.z ? 3.0 : 4.0 + step(0.0, d.z); vec2 q = face < 2.5 ? d.yz / a.x : face < 3.5 ? d.xz / a.y : d.xy / a.z;
          c += up * (stars(q, face, 46.0, 0.16 + 0.5 * band, 0.0013, px) * 1.1 + stars(q, face, 19.0, 0.2, 0.0021, px) * 1.5 + stars(q, face, 6.5, 0.34, 0.0036, px) * 2.0);
          if (uFall > 0.0) { vec3 e = uFallA - uFallB; float t = clamp(dot(d - uFallB, e) / max(dot(e, e), 1e-6), 0.0, 1.0), l = length(d - uFallB - e * t), r = max(0.0026 * t, px); c += up * uFall * vec3(0.85, 0.95, 1.2) * 1.6 * t * t * exp(-l * l / (r * r)); }
        }
        // the moon: full, a few soft seas and craters, and the air round it
        if (uMoon.y > -0.2 && uStar > 0.01) {
          float in_ = smoothstep(-0.1, 0.05, uMoon.y) * uStar; c += in_ * uLip * (0.9 * exp(-max(md - 0.9, 0.0) * 1.5) + 0.4 * exp(-md * 0.3));
          if (moon > 0.0) {
            vec3 sx = normalize(vec3(-uMoon.z, 0.0, uMoon.x)), sy = cross(sx, uMoon); vec2 m = vec2(dot(d, sx), dot(d, sy)) / 0.056; float dark = 0.0, rim = 0.0;
            vec3 P[7]; P[0] = vec3(-0.36, 0.34, 0.42); P[1] = vec3(0.28, 0.42, 0.34); P[2] = vec3(0.14, -0.06, 0.3); P[3] = vec3(-0.45, -0.3, 0.15); P[4] = vec3(0.56, -0.16, 0.14); P[5] = vec3(0.1, -0.6, 0.17); P[6] = vec3(-0.08, 0.72, 0.1);
            for (int i = 0; i < 7; i++) { vec2 e = (m - P[i].xy) / P[i].z; float l = length(e); dark = max(dark, smoothstep(1.06, P[i].z > 0.2 ? 0.5 : 0.86, l) * (0.55 + 0.25 * dot(e, vec2(-0.6, 0.6)))); rim = max(rim, step(P[i].z, 0.2) * smoothstep(0.16, 0.0, abs(l - 1.05)) * smoothstep(-0.2, 1.0, dot(e, vec2(0.7, -0.7)))); }
            vec3 f = mix(vec3(0.94, 0.86, 0.66), vec3(0.26, 0.33, 0.5), dark * 0.85) + rim * 0.12 * (1.0 - dark); f *= 1.0 - 0.22 * md * md * md; c = mix(c, mix(c + f * 0.25, f, in_), moon);
          }
        }
        #endif
        // big slow clouds on a flat ceiling (so they lie in depth, and there is no seam behind one), lit from below along their near edges: dawn, evening, dusk
        #ifdef CEIL
        if (uCeil > 0.01 && y > 0.05 && y < 0.6) {
          vec2 q = d.xz / (y + 0.13) * vec2(1.0, 1.35) + vec2(uTime * 0.006, uTime * 0.002);
          float w = fbm(q * 2.3), here = fbm(q * 0.95 + w * 0.55), under = fbm(q * 0.95 * 1.075 + w * 0.55);
          float cl = smoothstep(0.5, 0.68, here) * smoothstep(0.05, 0.15, y) * (1.0 - smoothstep(0.36, 0.6, y)) * uCeil, lip = clamp((here - under) * 7.0 + 0.12, 0.0, 1.0);
          vec3 body = mix(uCloud * vec3(1.2, 1.13, 0.96), mix(uCloud, uS[4], 0.5) * vec3(0.6, 0.7, 0.93), smoothstep(0.15, 0.45, y)), lit = mix(uLip, uRimC * vec3(1.0, 0.91, 1.0), pow(s, 3.0) * out_);
          c = mix(c, mix(body, lit, lip * (0.6 + 0.4 * smoothstep(0.72, 0.52, here))), cl * 0.9);
        }
        #endif
        // high thin streaks
        #ifdef FAT
        float day = uFat * out_;
        if (day > 0.01 && y > 0.2) { vec2 q = d.xz / (y + 0.3); q = vec2(q.x * 0.8 + q.y * 0.6, q.y * 0.8 - q.x * 0.6) + uTime * 0.0012; float w = ns(q * 1.7), f = ns(vec2(q.x * 1.1, q.y * 6.5 + w * 2.5)) * 0.65 + ns(vec2(q.x * 3.0, q.y * 17.0 + w * 5.0)) * 0.35; c = mix(c, mix(uS[1], uLip, 0.45), day * 0.6 * smoothstep(0.45, 0.9, f) * smoothstep(0.35, 0.7, w) * smoothstep(0.2, 0.45, y)); }
        #endif
        // the sun: whole, clean, brightest in the middle
        float sd = length(d - uSun) / 0.047; if (sd < 1.1 && uSun.y > -0.06) c = mix(c, mix(uDisc, uRimC, smoothstep(0.35, 1.0, sd)), (1.0 - smoothstep(0.93, 1.05, sd)) * sea);
        // the fat clouds of the day, and a few by moonlight: a far ring of small ones, a near one of big ones
        #ifdef FAT
        if (uFat > 0.01 && y > 0.02 && y < 0.62) {
          vec3 n; vec2 p = vec2(az, asin(y)), a = fat(p, 13.0, 3.0, 0.095, 0.085, n); float l = max(s * out_, max(0.0, dot(d, uMoon)) * uStar);
          if (a.x > 0.0) c = fatLit(c, d, n, a, l, 0.35);
          a = fat(p, 7.0, 21.0, 0.195, 0.2, n); if (a.x > 0.0) c = fatLit(c, d, n, a, l, 0.08);
        }
        #endif
        c = mix(c, c * vec3(0.52, 0.46, 0.56), uDark);   // (the great wave stands before the sun)
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const geo = new THREE.SphereGeometry(500, 24, 16), ALL = made({ STARS: '', CEIL: '', FAT: '' }), dome = new THREE.Mesh(geo, ALL); dome.renderOrder = -5; dome.frustumCulled = false;
  // the same picture for less: a shader without what this hour hasn't got (not every graphics card skips an 'if'). The whole one draws until the lean one is ready, so nothing ever waits
  const LEAN = new Map();
  const lean = (r, s, cam) => {
    const d = {}; if (D.uStar.value > 0.01) d.STARS = ''; if (K.uCeil.value > 0.01) d.CEIL = ''; if (K.uFat.value > 0.01) d.FAT = ''; const key = Object.keys(d).join(); let L = LEAN.get(key);
    if (!L) { L = { mat: key === 'STARS,CEIL,FAT' ? ALL : made(d), ready: false }; LEAN.set(key, L); if (L.mat === ALL) L.ready = true; else setTimeout(() => r.compileAsync(new THREE.Mesh(geo, L.mat), cam, s).then(() => { L.ready = true; }, () => {}), 0); }
    dome.material = L.ready ? L.mat : ALL;
  };
  dome.onBeforeRender = (r, s, cam) => { dome.position.setFromMatrixPosition(cam.matrixWorld); dome.updateMatrixWorld(); hourly(U.uTime.value); lean(r, s, cam); };
  g.add(dome);
  g.add(buildFar(quality));   // what stands out on the sea
  return g;
}
