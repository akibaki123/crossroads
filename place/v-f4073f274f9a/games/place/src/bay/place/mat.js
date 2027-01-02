// The two materials of the place. Solid things: three's Lambert (so the sun and its shadows work), with the stuff drawn by the
// shader from where a point is, the lamps' light already in the corners, cold light on the ice side and the volcano's glow.
// Glowing things: their own colour, some of them blinking. Both can drop a whole part (uHide).
import * as THREE from 'three';
import { COLD, FROST } from './frost.js';
import { PARTS, PIVOTS } from './pile.js';
import { S } from '../spots.js';
import { HOME, FELT } from '../core/wave.js';
import { D, SKYC, SHADE } from './day.js';

export const U = { uTime: { value: 0 }, uHide: { value: new Array(PARTS).fill(0) }, uLava: { value: 1 }, uQuake: { value: new THREE.Vector3() }, uPivots: { value: null }, uWet: { value: 0 }, uDark: { value: 0 }, uBed: { value: new THREE.Vector3(0, 9e3, 0) } };   // uWet: all is wet (the great wave has been over it), uDark: it stands before the sun, uBed: how far the sea has gone down, up to which z, how far it has run out
//   // uQuake: how far what hangs swings (radians), how high what is loose hops, how much it rattles
// the pivots as a picture of one row (made when the piles are done)
export function pivots() { const n = Math.max(1, PIVOTS.length), W = 256, H = Math.ceil(n / W), a = new Float32Array(W * H * 4); PIVOTS.forEach((p, i) => a.set(p, i * 4)); const t = new THREE.DataTexture(a, W, H, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; U.uPivots.value = t; }

const HIDE_V = `attribute vec3 aM; uniform float uHide[${PARTS}];\n`, LOOSE_V = `uniform vec3 uQuake; uniform highp sampler2D uPivots;
`;
// what hangs swings about where it hangs, what is loose hops, each in its own time, and by how near it is to the earthquake (core/wave.js felt, here in sketch units)
const LOOSE = (time) => `if (aM.z > 0.5 && uQuake.x + uQuake.y + uQuake.z > 0.0001) { int li = int(aM.z - 0.5); vec4 l = texelFetch(uPivots, ivec2(li % 256, li / 256), 0); float ph = fract(l.x * 0.37 + l.z * 0.61) * 6.283; vec3 qk = uQuake * (l.z < -11.8 && l.y > 2.4 && l.x > -18.0 && l.x < 27.0 ? ${FELT.room.toFixed(3)} : ${FELT.least.toFixed(3)} + ${FELT.most.toFixed(3)} * exp(-pow(distance(l.xz, vec2(${(HOME[0] / S).toFixed(3)}, ${(HOME[1] / S).toFixed(3)})) / ${(FELT.far / S).toFixed(3)}, 1.5)));
  if (l.w > 3.5) { transformed.y += (l.w - 4.0) * (qk.y * (0.7 + 0.1 * ph) + qk.z * 0.07 * abs(sin(${time} * (15.0 + ph) + ph * 7.0))); transformed.x += (l.w - 4.0) * qk.z * 0.03 * sin(${time} * 31.0 + ph * 5.0); }
  else { float a = (l.w - 2.0) * qk.x, h = l.y - transformed.y; transformed.x += h * a * sin(${time} * (2.3 + 0.12 * ph) + ph); transformed.z += h * a * 0.7 * cos(${time} * (2.0 + 0.1 * ph) + ph * 3.0); } }`;
// a height made into light and shade, without a picture (h in sketch units)
const RELIEF = `vec3 relief(vec3 n, float h, float k) { vec3 a = dFdx(vP), b = dFdy(vP), r1 = cross(b, n), r2 = cross(n, a); float d = dot(a, r1); vec3 g = sign(d) * (dFdx(h) * r1 + dFdy(h) * r2); return normalize(abs(d) * n - g * k); }\n`;
const HIDE = `if (uHide[int(aM.y + 0.5)] > 0.5) transformed = vec3(0.0);`;

export const NOISE = `
float h2(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float ns(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
float ln(float x, float w) { float d = abs(fract(x - 0.5) - 0.5), e = fwidth(x); return (1.0 - smoothstep(w, w + e * 1.2, d)) * clamp(w * 2.0 / max(e, 1e-5) + 0.15, 0.0, 1.0); }
`;
// p: where (sketch units, 1 = 0.73 m), n: which way the face looks
const STUFF = `
  vec3 p = vP, n = normalize(vNw); int m = int(vM + 0.5);
  vec2 uv = abs(n.y) > 0.7 ? p.xz : (abs(n.x) > abs(n.z) ? p.zy : p.xy);
  float far = clamp(1.0 - fwidth(uv.x + uv.y) * 3.0, 0.0, 1.0); vec3 c = diffuseColor.rgb; vec3 shine = vec3(0.0); float wet = 0.0; bool room = p.z < -11.9 && p.y < 11.9 && p.x > -17.6 && p.x < 26.6;
  if (m == 0) { c *= 0.94 + 0.12 * ns(uv * 1.3); }
  else if (m == 1) { // worn plaster: patches, streaks under the eaves, damp at the foot, here and there the brick
    float a = ns(uv * 0.55), b = ns(uv * 2.6), d = ns(uv * 9.0); c *= 0.84 + 0.2 * a + 0.1 * b + 0.07 * d * far;
    float streak = ns(vec2(uv.x * 3.1, uv.y * 0.22)); c *= 1.0 - 0.22 * smoothstep(0.55, 0.85, streak) * (abs(n.y) < 0.5 ? 1.0 : 0.0);
    float chip = room ? 0.0 : smoothstep(0.75, 0.78, ns(uv * 0.42 + 7.3) * 0.75 + b * 0.25);
    if (chip > 0.0 && abs(n.y) < 0.5) { vec2 t = vec2(uv.x / 0.55, uv.y / 0.22); t.x += 0.5 * mod(floor(t.y), 2.0); float mort = max(ln(t.x, 0.05), ln(t.y, 0.09)); vec3 br = mix(vec3(0.33, 0.10, 0.06) * (0.7 + 0.7 * h2(floor(t))), vec3(0.36, 0.3, 0.24), mort); c = mix(c, br, chip); }
    c *= mix(0.62, 1.0, smoothstep(0.6, 3.2, p.y + 0.6 * a)); }
  else if (m == 2) { // wet paving stones
    vec2 t = p.xz / vec2(1.15, 0.72); t.x += 0.5 * mod(floor(t.y), 2.0) + 0.25 * ns(vec2(floor(t.y), 3.0)); vec2 i = floor(t); float j = max(ln(t.x, 0.035), ln(t.y, 0.055));
    c *= 0.78 + 0.44 * h2(i) + 0.12 * (ns(p.xz * 6.0) - 0.5) * far; c *= 1.0 - 0.45 * j;
    c = mix(c, c * vec3(1.12, 0.94, 0.84), step(0.72, h2(i + 7.0)) * 0.7); wet = smoothstep(0.36, 0.7, ns(p.xz * 0.17 + 3.0) * 0.7 + ns(p.xz * 0.8) * 0.3) * (1.0 - 0.6 * j); c *= 1.0 - 0.42 * wet;
    // snow by the ice, thinning out along the street
    float cover = clamp((-23.0 - p.x + (p.z - 14.0) * 0.55) / 13.0, 0.0, 1.0); float sn = smoothstep(1.02 - cover, 1.1 - cover, ns(p.xz * 0.33) * 0.62 + ns(p.xz * 1.5) * 0.26 + j * 0.3 + 0.02) * step(0.001, cover);
    { vec2 L[6]; L[0] = vec2(-43.9, 21.4); L[1] = vec2(-40.2, 23.0); L[2] = vec2(-36.4, 22.0); L[3] = vec2(-32.0, 18.4); L[4] = vec2(-28.2, 14.4); L[5] = vec2(-24.4, 10.6); float e = 9.0; if (cover > 0.0) for (int k = 0; k < 5; k++) { vec2 a = L[k], b = L[k + 1] - a; e = min(e, length(p.xz - a - b * clamp(dot(p.xz - a, b) / dot(b, b), 0.0, 1.0))); } float tro = 1.0 - smoothstep(1.35, 1.75, e + 0.35 * (ns(p.xz * 2.2) - 0.5)); sn *= 1.0 - tro * (0.86 + 0.14 * ns(p.xz * 5.0)); wet = max(wet, tro * 0.85); }
    if (sn > 0.0) { vec3 snow = vec3(0.6, 0.72, 0.86) * (0.9 + 0.13 * ns(p.xz * 0.6) + 0.05 * ns(p.xz * 3.0)); c = mix(c, snow, sn); wet *= 1.0 - sn; shine += vec3(0.4) * step(0.988, h2(floor(p.xz * 9.0))) * sn * far; } }
  else if (m == 3) { float b = floor(uv.x / 0.42), g = ns(vec2(uv.x * 11.0, uv.y * 0.7 + b * 7.3)); c *= (0.74 + 0.36 * g) * (0.82 + 0.34 * h2(vec2(b, 3.1))); c *= 1.0 - 0.55 * ln(uv.x / 0.42, 0.035); c *= 1.0 - 0.4 * ln(uv.y / 3.1 + h2(vec2(b, 1.0)), 0.006); }
  else if (m == 4) { float y = p.y + ns(p.xz * 0.11) * 2.6 + ns(p.xz * 0.5) * 0.7; c *= 0.82 + 0.3 * ns(vec2(y * 0.9, 1.0)) + 0.16 * (ns(uv * 1.7) - 0.5) + 0.1 * (ns(uv * 7.0) - 0.5) * far; c *= 1.0 - 0.3 * ln(y / 2.3, 0.03) * ns(uv * 0.4); }
  else if (m == 5) { c *= 0.9 + 0.16 * ns(p.xz * 0.35) + 0.2 * (ns(p.xz * 11.0) - 0.5) * far; c *= 1.0 + 0.07 * sin(p.x * 2.4 + p.z * 1.1 + ns(p.xz * 0.5) * 6.0); }
  else if (m == 6) { float a = ns(uv * 0.5), b = ns(uv * 2.2 + 4.0); c *= 0.86 + 0.24 * a + 0.1 * b; c += vec3(0.05, 0.09, 0.12) * smoothstep(0.62, 0.9, ns(uv * vec2(3.0, 0.6))); if (abs(n.y) > 0.7) { vec2 q = uv * 0.42 + 0.35 * vec2(ns(uv * 0.7), ns(uv * 0.7 + 9.0)), i = floor(q), f = fract(q); float d1 = 9.0, d2 = 9.0; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 g = vec2(x, y), o = vec2(h2(i + g), h2(i + g + 31.7)); float d = length(g + o - f); if (d < d1) { d2 = d1; d1 = d; } else d2 = min(d2, d); } float e = d2 - d1; c = mix(c, c * vec3(0.72, 0.86, 0.98), smoothstep(0.5, 0.1, e) * 0.6); c += vec3(0.2, 0.22, 0.24) * (1.0 - smoothstep(0.0, 0.035, e)) * far; wet = 0.6; } else wet = 0.35; }
  else if (m == 7) { vec2 t = vec2(uv.x / 0.5, (abs(n.y) > 0.7 ? p.z + p.x * 0.3 : p.y) / 0.36); t.x += 0.5 * mod(floor(t.y), 2.0); c *= 0.8 + 0.34 * h2(floor(t)); c *= 1.0 - 0.45 * ln(t.y, 0.1); c *= 1.0 - 0.25 * ln(t.x, 0.06); }
  else if (m == 8) { vec2 t = uv / 1.6; vec2 q = abs(fract(t) - 0.5); float d = q.x + q.y; c *= 1.0 + 0.55 * (1.0 - smoothstep(0.02, 0.06, abs(d - 0.34))) + 0.35 * (1.0 - smoothstep(0.08, 0.12, d)); c *= 0.9 + 0.2 * ns(uv * 14.0) * far; }
  else if (m == 9) { vec2 t = vec2(uv.x / 0.72, uv.y / 0.3); t.x += 0.5 * mod(floor(t.y), 2.0); float s = max(ln(t.x, 0.03), ln(t.y, 0.08)); c *= mix(0.7 + 0.6 * h2(floor(t)), 1.2, s); }
  else if (m == 10) { vec2 q = room ? vec2(p.x + p.z, p.x - p.z) * 0.7071 : p.xz; vec2 t = q / (room ? 1.55 : 1.7), i = floor(t), f = fract(t); float k = mod(i.x + i.y, 2.0), a = h2(i); c = k > 0.5 ? c * 1.02 : (room ? vec3(0.155, 0.075, 0.07) : c * 0.6);
    vec2 w = q * 0.8 + a * 17.0 + vec2(a * 3.0, 0.0); w += 0.9 * vec2(ns(w * 0.9), ns(w * 0.9 + 5.0)); float v = pow(1.0 - abs(2.0 * ns(w * vec2(0.6, 1.5)) - 1.0), 9.0) * 0.6 + pow(1.0 - abs(2.0 * ns(w * vec2(2.6, 1.7) + 3.0) - 1.0), 14.0) * 0.4; c = mix(c, k > 0.5 ? c * vec3(0.72, 0.6, 0.52) : c * 2.4 + vec3(0.09, 0.05, 0.03), v * (0.35 + 0.65 * far)); c *= 0.93 + 0.12 * a;
    vec2 e = min(f, 1.0 - f); if (room) { float co = e.x + e.y; c = mix(c, vec3(0.6, 0.36, 0.12), smoothstep(0.15, 0.13, co)); } c *= 1.0 - 0.45 * max(ln(t.x, 0.009), ln(t.y, 0.009)); wet = room ? 0.45 : 0.3; }
  else if (m == 11) { c *= 0.92 + 0.16 * ns(uv * 16.0) * far; }
  else if (m == 12) { c *= 0.85 + 0.25 * ns(vec2(uv.x * 0.7, uv.y * 14.0)); wet = 0.45; }
  else if (m == 13) { c *= 0.86 + 0.18 * ns(uv * 0.7) + 0.3 * (ns(uv * 9.0) - 0.5) * far; }
  else if (m == 14) { float a = ns(p.xz * 0.3), b = ns(p.xz * 1.6); c *= 0.9 + 0.13 * a + 0.05 * b; c = mix(c, c * vec3(0.8, 0.9, 1.1), smoothstep(0.45, 0.75, a)); shine += vec3(0.5) * step(0.985, h2(floor(p.xz * 9.0))) * far * step(0.7, n.y); }
  else if (m == 15) { c *= 0.66 + 0.6 * ns(uv * 3.4) + 0.3 * (ns(uv * 9.0) - 0.5) * far; }
  else if (m == 16) { float s = ns(vec2((p.x + p.z) * 3.2, p.y * 0.42 + ns(uv * 0.6) * 1.2)); c *= 0.6 + 0.75 * s; }
  else if (m == 17) { wet = 0.6; }
  else if (m == 18) { vec2 t = vec2(uv.x / 1.5, uv.y / 0.8); t.x += 0.5 * mod(floor(t.y), 2.0); float s = max(ln(t.x, 0.025), ln(t.y, 0.05)); c *= (0.75 + 0.45 * h2(floor(t)) + 0.14 * (ns(uv * 5.0) - 0.5)) * (1.0 - 0.45 * s); }
  else if (m == 19) { float y = p.y + ns(p.xz * 0.4) * 1.1; c *= 0.8 + 0.3 * ns(vec2(y * 2.1, 2.0)) + 0.22 * (ns(uv * 1.5) - 0.5) + 0.12 * (ns(uv * 6.0) - 0.5) * far; c *= mix(0.75, 1.0, smoothstep(0.1, 1.2, p.y)); { vec2 s = uv * 0.42 + 0.6 * vec2(ns(uv * 0.5), ns(uv * 0.5 + 7.0)); float v = 1.0 - abs(2.0 * ns(s * 2.0) - 1.0), hot = smoothstep(0.66, 0.86, ns(uv * 0.21 + 5.0)), gold = 0.7 * smoothstep(0.68, 0.88, ns(uv * 0.27 + 21.0)); shine += (vec3(1.6, 0.34, 0.03) * pow(v, 30.0) * 1.5 + vec3(0.4, 0.05, 0.0) * pow(v, 8.0)) * hot * step(0.6, p.y); c = mix(c, vec3(0.95, 0.62, 0.14), pow(1.0 - abs(2.0 * ns(s * 3.0 + 9.0) - 1.0), 22.0) * gold); } }
  else if (m == 24) { wet = 0.8; c *= 0.7 + 0.6 * ns(uv * 2.0); shine += c * (0.9 + 0.5 * sin(p.x * 3.0 + p.y * 5.0)); }
  else if (m == 20) { // the hall's ceiling: deep coffers with a gold edge, a small rosette in each corner
    vec2 t = (p.xz - vec2(-14.0, -34.0)) / 5.0 + 0.5, f = abs(fract(t) - 0.5), q = abs(fract(t * 2.0) - 0.5); float a = max(f.x, f.y), b = max(q.x, q.y), g = ns(vec2(uv.x * 3.0, uv.y * 0.6)); vec3 wood = vec3(0.17, 0.062, 0.035) * (0.75 + 0.5 * g);
    c = mix(vec3(0.27, 0.03, 0.055) * (0.85 + 0.3 * ns(p.xz * 2.0)), wood, step(0.36, b)); c = mix(c, vec3(0.75, 0.46, 0.14), (1.0 - smoothstep(0.012, 0.022, abs(b - 0.355))) + (1.0 - smoothstep(0.006, 0.013, abs(b - 0.3))) * 0.6); c *= 1.0 - 0.45 * smoothstep(0.44, 0.355, b) * step(0.36, b); c = mix(c, wood * 1.35, step(0.452, a)); c = mix(c, vec3(0.8, 0.5, 0.16), 1.0 - smoothstep(0.004, 0.009, abs(a - 0.452)));
    vec2 r = (fract(t * 2.0) - 0.5); float ro = length(r) - 0.11 - 0.035 * cos(atan(r.y, r.x) * 8.0); c = mix(c, vec3(0.78, 0.48, 0.15), (1.0 - smoothstep(0.0, 0.012, abs(ro))) * step(0.12, abs(max(f.x, f.y) - 0.0)) * 0.8); }
  else if (m == 23) { // raised panels of dark wood with a gilded bead round each
    float along = dot(p.xz, normalize(vec2(-n.z, n.x) + 1e-5)), y = p.y - 2.4; vec2 t = vec2(fract(along / 1.55) - 0.5, 0.0) * 1.55; float g = ns(vec2(along * 9.0, p.y * 0.8)), big = max(abs(t.x) - 0.56, abs(y - 1.0) - 0.62), top = max(abs(t.x) - 0.56, abs(y - 2.06) - 0.2), b = min(big, top); c = mix(vec3(0.15, 0.052, 0.028), vec3(0.25, 0.09, 0.045), g) * (0.9 + 0.2 * h2(vec2(floor(along / 1.55), 2.0)));
    float w = fwidth(b) + 0.004; c = mix(c, vec3(0.72, 0.42, 0.13), (1.0 - smoothstep(0.012, 0.012 + w, abs(b))) * 0.9); c = mix(c, c * (0.45 + 1.3 * step(0.0, y - 1.0)), 1.0 - smoothstep(0.02, 0.02 + w, abs(b + 0.12))); c = mix(c, c * 1.4, smoothstep(0.0, w, -b - 0.16)); wet = 0.35; }
  else if (m == 21) { c *= 0.9 + 0.1 * ns(uv * 1.1) + 0.08 * ns(uv * 5.0) * far; float v = pow(1.0 - abs(2.0 * ns(vec2(uv.x * 0.9 + uv.y * 0.35, uv.y * 0.5) + ns(uv * 0.8)) - 1.0), 12.0); c = mix(c, c * vec3(0.8, 0.68, 0.6), v * 0.5); wet = 0.12; }
  else if (m == 22) { // the hall's walls: flowers of a darker and a gilded thread, row over row
    float along = dot(p.xz, normalize(vec2(-n.z, n.x) + 1e-5)); vec2 t = vec2(along / 0.92, p.y / 1.36); t.x += 0.5 * mod(floor(t.y), 2.0); vec2 q = (fract(t) - 0.5) * vec2(1.15, 1.7); float an = atan(q.x, q.y), r = length(q * vec2(1.0, 0.8)), leaf = r - (0.2 + 0.1 * cos(an * 5.0) + 0.05 * cos(an * 10.0)), stem = abs(abs(q.x) - 0.42 * cos(q.y * 1.848)) - 0.018; float w = fwidth(r) + 0.004;
    c *= 0.86 + 0.2 * ns(uv * vec2(22.0, 3.0)) * far; c = mix(c, c * 0.62, 1.0 - smoothstep(0.0, w, leaf)); c = mix(c, vec3(0.5, 0.2, 0.09), (1.0 - smoothstep(0.0, w, abs(leaf) - 0.01)) * 0.5); c = mix(c, vec3(0.52, 0.22, 0.09), (1.0 - smoothstep(0.0, w, stem)) * 0.42); c = mix(c, vec3(0.6, 0.3, 0.12), (1.0 - smoothstep(0.0, w, r - 0.05)) * 0.6); }
  if (uWet > 0.001) { float w = uWet * (0.55 + 0.45 * ns(p.xz * 0.5 + p.y)) * mix(1.0, smoothstep(8.0, 3.5, length(p.xz - vec2(3.0, -11.5))), smoothstep(-10.0, -13.0, p.z) * smoothstep(20.0, 12.0, p.y) * smoothstep(-19.0, -15.0, p.x) * smoothstep(29.0, 25.0, p.x)); c *= 1.0 - 0.3 * w; wet = max(wet, w * 0.8); }
  diffuseColor.rgb = c;
  ${FROST} diffuseColor.rgb = c;   // (the snow and the rime round the mammoth)
  // the light's two sides: cold by the ice, warm towards the volcano
  float cold = smoothstep(-24.0, -46.0, p.x) * smoothstep(-22.0, -6.0, p.z), inside = smoothstep(-10.0, -13.0, p.z) * smoothstep(20.0, 12.0, p.y) * smoothstep(-19.0, -15.0, p.x) * smoothstep(29.0, 25.0, p.x);
  diffuseColor.rgb *= mix(vec3(1.0), vec3(0.82, 0.96, 1.22), cold);
  diffuseColor.rgb *= mix(vec3(1.0), vec3(1.1, 0.98, 0.9), smoothstep(-10.0, 30.0, p.x) * (1.0 - inside));
`;

export function solidMat() {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U, { uS: D.uS, uLamp: D.uLamp, uAmb: D.uAmb, uRoom: D.uRoom, uRoomSun: D.uRoomSun, uOut: D.uOut, uOutSun: D.uOutSun, uShade: D.uShade });
    sh.vertexShader = HIDE_V + LOOSE_V + 'uniform float uTime; attribute vec3 aLamp; varying vec3 vP, vNw, vLamp; varying float vM;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n vP = position; ${LOOSE('uTime')}\n${HIDE}\n vNw = normal; vLamp = aLamp; vM = aM.x;`);
    sh.fragmentShader = 'varying vec3 vP, vNw, vLamp; varying float vM; uniform float uTime, uLava, uWet, uDark, uLamp; uniform vec3 uAmb, uRoom, uRoomSun, uOut, uOutSun;\n' + SKYC + NOISE + SHADE + COLD + RELIEF + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>\n${STUFF}`)
      // (the scene's lights are those of where he stands, index.js lit: what is on the other side of the door has its own)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.indirectDiffuse *= mix(uOut, uRoom, inside); reflectedLight.directDiffuse *= mix(uOutSun * (uShade > 0.0 ? shade(vP.xz * 0.73) : 1.0), uRoomSun, inside);')
      // indoors the sun and the sky don't reach: what is there is the lamps'
      .replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, outgoingLight * 0.62, inside);\n if (m == 19) outgoingLight -= (outgoingLight - totalEmissiveRadiance) * 0.55;\n#include <opaque_fragment>\n gl_FragColor.rgb *= 1.0 - 0.42 * uDark * (1.0 - inside * 0.6);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        if (m == 4 || m == 19 || m == 7 || m == 18 || m == 5) { vec3 nW = normalize(vNw); float near = 1.0 - smoothstep(12.0, 34.0, length(vViewPosition)); if (near > 0.0) { vec3 gn = abs(normalize(cross(dFdx(vP), dFdy(vP)))); vec2 q = gn.y > 0.7 ? vP.xz : (gn.x > gn.z ? vP.zy : vP.xy); vec2 fq = fwidth(q); near *= 1.0 - smoothstep(0.03, 0.1, max(fq.x, fq.y));   // (one side per face, and nothing where a pixel covers more than the grain)
          float h = m == 5 ? 0.06 * ns(q * 2.6) + 0.02 * sin(q.x * 9.0 + 3.0 * ns(q * 1.3)) : m == 7 ? 0.06 * abs(fract(q.y / 0.36) - 0.5) : m == 18 ? 0.04 * ns(q * 4.0) : 0.3 * ns(vec2(q.x * 0.8, q.y * 0.6) + 3.0) + 0.1 * ns(q * vec2(2.2, 2.9)) + 0.045 * ns(q * 7.0) - 0.1 * (1.0 - smoothstep(0.0, 0.05, abs(ns(q * vec2(0.9, 0.55) + 11.0) - 0.5))) - 0.07 * (1.0 - smoothstep(0.0, 0.06, abs(ns(q * vec2(0.45, 1.5) + 5.0) - 0.5)));
          vec3 nb = relief(nW, h, near), v0 = normalize((viewMatrix * vec4(nW, 0.0)).xyz), v1 = normalize((viewMatrix * vec4(nb, 0.0)).xyz); normal = dot(v0, normal) < 0.0 ? -v1 : v1; diffuseColor.rgb *= clamp(1.0 + 1.5 * dot(nb - nW, normalize(vec3(0.35, 0.8, 0.45))), 0.45, 1.7); } }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += diffuseColor.rgb * vLamp * mix(uLamp * (1.0 - 0.45 * smoothstep(0.1, 0.5, cold)), 1.6, inside) + shine;
        { vec3 q = vec3(12.0, 16.0, 54.0) - p; float d = length(q); float near = 1.0 / (1.0 + d * d / 380.0); totalEmissiveRadiance += diffuseColor.rgb * vec3(1.5, 0.42, 0.08) * near * (0.25 + max(0.0, dot(n, q / d))) * uLava * mix(0.4, 1.0, min(uLamp, 1.0)) * smoothstep(-14.0, 4.0, p.z) * (m == 19 ? 0.0 : 1.0);
          if (m == 4 && p.z > 40.0) { vec2 s = vec2(atan(p.z - 54.0, p.x - 12.0) * 9.0, p.y * 0.55); s += 0.8 * vec2(ns(s * 0.7), ns(s * 0.7 + 4.0)); float v = 1.0 - abs(2.0 * ns(s * vec2(1.1, 0.8)) - 1.0), hot = ns(s * 0.33 + 11.0); totalEmissiveRadiance += (vec3(1.5, 0.3, 0.03) * pow(v, 26.0) * 1.6 + vec3(0.55, 0.06, 0.01) * pow(v, 7.0)) * smoothstep(0.42, 0.7, hot) * uLava * smoothstep(1.0, 4.0, p.y); totalEmissiveRadiance += diffuseColor.rgb * vec3(0.5, 0.28, 0.3) * (uAmb / vec3(0.524, 0.44, 1.15)) * (0.4 + 0.6 * max(0.0, dot(n, vec3(-0.5, 0.3, -0.8)))); } }
        if (m == 10 && inside > 0.5) { vec3 V = normalize((vec4(vViewPosition, 0.0) * viewMatrix).xyz), R = reflect(-V, n); float fr = 0.1 + 0.9 * pow(1.0 - clamp(dot(V, n), 0.0, 1.0), 4.0); if (R.y > 0.02) { float t = (11.5 - p.y) / R.y; vec2 q = p.xz + R.xz * t, g = (fract((q + vec2(14.0, 34.0)) / 5.0 + 0.5) - 0.5) * 5.0, h = q - vec2(3.4, -20.0); float blur = 0.55 + t * 0.03, dome = length(h), in_ = step(8.8, dome) * step(-36.0, q.y) * step(q.y, -13.0) * step(-16.5, q.x) * step(q.x, 24.5);
          vec3 L = vec3(1.0, 0.72, 0.4) * (exp(-dot(g, g) / (blur * blur)) * 1.5 * in_ + exp(-pow(max(0.0, abs(dome - 3.2)) / 0.9, 2.0)) * 1.1) + vec3(0.16, 0.035, 0.03) * in_; totalEmissiveRadiance += L * fr * 0.95; } }
        if (wet > 0.0) { vec3 V = normalize((vec4(vViewPosition, 0.0) * viewMatrix).xyz), R = reflect(-V, n); float fr = pow(1.0 - clamp(dot(V, n), 0.0, 1.0), 3.0); vec3 sky = skyc(R.y) * 0.75; totalEmissiveRadiance += sky * fr * wet * (1.0 - inside) * 0.7 + vLamp * mix(uLamp, 1.0, inside) * fr * wet * 0.5; }`);
  };
  m.customProgramCacheKey = () => 'bay-solid';
  return m;
}
export function glowMat() {
  return new THREE.ShaderMaterial({
    uniforms: { ...U, uLamp: D.uLamp, ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog) }, fog: true, side: THREE.DoubleSide, vertexColors: true,
    vertexShader: HIDE_V + LOOSE_V + `varying vec3 vC; uniform float uTime, uLamp;
      #include <fog_pars_vertex>
      void main() { vec3 transformed = position; ${LOOSE('uTime')} ${HIDE}
        float u = aM.x; float k = 1.0;
        if (u > 0.5 && u < 1.5) k = 0.86 + 0.14 * sin(uTime * 7.0 + position.x * 3.1 + position.z * 2.3) * sin(uTime * 3.3 + position.y);
        else if (u > 1.5 && u < 2.5) k = 0.45 + 0.75 * step(0.55, fract((position.x + position.y * 1.3 + position.z) * 0.33 - uTime * 0.9));
        vC = color.rgb * k * (position.z < -11.9 && position.y < 17.0 ? 1.0 : mix(0.42, 1.0, min(uLamp, 1.0)));   // (a lamp that burns by day)
        vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0); gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `varying vec3 vC;
      #include <common>
      #include <fog_pars_fragment>
      void main() { gl_FragColor = vec4(vC * 1.05, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
}
// the sun's shadows drop a hidden part too
export function depthMat() {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, U); sh.vertexShader = HIDE_V + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n${HIDE}`); };
  return m;
}
