// THE TURNING DAY (his 1 Jan: "1 hour here is 1 day"): one real hour is one day, read from the clock, so everybody sees the same hour. Here is WHAT the hour looks like
// (KEYS, pure numbers) and D, the uniforms every shader out of doors shares; who sets the lamps, the sun and the fog by it is index.js. Nothing here knows a thing of the town:
// whatever is made of solidMat/glowMat (a new island too) gets its daylight, moonlight, shadow and dimmed lamps by itself.
//   hours: 0..24 of the town's day. 19 = the evening as it always stood here until 2 Jan 2027 (the same colours to the number).
import * as THREE from 'three';

const DEG = Math.PI / 180;
// real minutes of an hour -> the town's hours: a short noon, a long evening and night, a slow dawn. [minute, hour]; minute 0 is the full hour on his watch
export const PACE = [[0, 16], [5, 17.6], [18, 19.9], [24, 21.4], [40, 28.6], [45, 29.8], [49, 31.4], [60, 40]];
export function hourAt(sec) { const m = ((sec / 60) % 60 + 60) % 60; let i = 0; while (m >= PACE[i + 1][0]) i++; const [a, x] = PACE[i], [b, y] = PACE[i + 1]; return (x + (y - x) * (m - a) / (b - a)) % 24; }

// where the sun stands: [hour, azimuth (degrees, atan2(x, z): 0 straight out to sea, + to the left of who looks out from the casino), height (degrees)]. It goes down in the gap one looks out through from the casino's door
const SUN = [[4, 96, -16], [5, 88, -6], [6, 82, 3], [8, 68, 24], [12, 34, 58], [15, 4, 44], [17, -12, 22], [18, -18, 11.5], [19, -23, 3.2], [19.6, -25, -1.6], [21, -30, -14], [28, 96, -16]];
const MOON = [[19, 74, -6], [20.5, 64, 6], [23, 36, 26], [26, 2, 30], [28, -22, 18], [29.6, -38, 4], [31, -48, -8], [43, 74, -6]];
const on = (L, h) => { if (h < L[0][0]) h += 24; let i = 0; while (i < L.length - 2 && h >= L[i + 1][0]) i++; const a = L[i], b = L[i + 1], t = Math.max(0, Math.min(1, (h - a[0]) / (b[0] - a[0]))); return a.slice(1).map((v, k) => v + (b[k + 1] - v) * t); };
const dir = (az, el, v) => v.set(Math.sin(az * DEG) * Math.cos(el * DEG), Math.sin(el * DEG), Math.cos(az * DEG) * Math.cos(el * DEG));

// one look of the day. Colours are linear [r, g, b]. s: the sky from under the horizon up to the zenith, six of them (skyc below says where each lies); glow: the sky round the sun; disc, rim: the sun itself;
// cloud, lip: a cloud's body and its lit edge; star 0..1; lamp: how much of the lamps one sees (1 as in the evening); sun: the light's colour times how strong; sky, gnd: light from above and from below, times how strong;
// fog; sea: [shallow, deep]; road: the light's road on the water; haze: what far land fades into
export const KEYS = {
  0: { s: [[0.05, 0.075, 0.17], [0.045, 0.085, 0.2], [0.03, 0.06, 0.17], [0.018, 0.036, 0.125], [0.009, 0.018, 0.08], [0.004, 0.008, 0.045]], glow: [0.1, 0.14, 0.22], disc: [1, 1, 1], rim: [1, 1, 1], cloud: [0.036, 0.06, 0.17], lip: [0.15, 0.22, 0.44], star: 1, lamp: 1.1, sun: [0.42, 0.55, 1.0], sky: [0.36, 0.42, 0.95], gnd: [0.2, 0.16, 0.34], fog: [0.03, 0.05, 0.13], sea: [[0.008, 0.07, 0.1], [0.003, 0.02, 0.06]], road: [0.45, 0.55, 0.8], haze: [0.045, 0.075, 0.18] },
  3.4: { s: [[0.075, 0.08, 0.22], [0.075, 0.095, 0.26], [0.042, 0.064, 0.21], [0.021, 0.037, 0.145], [0.009, 0.018, 0.08], [0.004, 0.008, 0.045]], glow: [0.1, 0.14, 0.22], disc: [1, 1, 1], rim: [1, 1, 1], cloud: [0.036, 0.06, 0.17], lip: [0.15, 0.22, 0.44], star: 1, lamp: 1.1, sun: [0.42, 0.55, 1.0], sky: [0.36, 0.42, 0.95], gnd: [0.2, 0.16, 0.34], fog: [0.03, 0.05, 0.13], sea: [[0.008, 0.07, 0.1], [0.003, 0.02, 0.06]], road: [0.45, 0.55, 0.8], haze: [0.045, 0.075, 0.18] },
  5: { s: [[0.6, 0.2, 0.3], [0.66, 0.25, 0.32], [0.36, 0.14, 0.37], [0.13, 0.09, 0.34], [0.035, 0.05, 0.22], [0.01, 0.02, 0.11]], glow: [0.8, 0.28, 0.14], disc: [1.5, 1.1, 0.8], rim: [1.3, 0.6, 0.35], cloud: [0.1, 0.06, 0.22], lip: [0.72, 0.26, 0.34], star: 0.45, lamp: 1.0, sun: [0, 0, 0], sky: [0.54, 0.46, 1.05], gnd: [0.3, 0.2, 0.33], fog: [0.22, 0.11, 0.25], sea: [[0.02, 0.14, 0.18], [0.008, 0.05, 0.11]], road: [0.5, 0.3, 0.3], haze: [0.4, 0.17, 0.3] },
  6.2: { s: [[1.0, 0.5, 0.3], [1.05, 0.66, 0.36], [1.0, 0.46, 0.4], [0.72, 0.38, 0.6], [0.26, 0.32, 0.74], [0.07, 0.16, 0.5]], glow: [1.0, 0.52, 0.22], disc: [1.5, 1.3, 1.0], rim: [1.4, 0.85, 0.45], cloud: [0.5, 0.28, 0.52], lip: [1.35, 0.68, 0.46], star: 0, lamp: 0.55, sun: [2.3, 1.3, 0.75], sky: [0.82, 0.74, 1.35], gnd: [0.5, 0.32, 0.34], fog: [0.62, 0.4, 0.42], sea: [[0.05, 0.34, 0.36], [0.015, 0.12, 0.2]], road: [1.0, 0.7, 0.45], haze: [0.84, 0.48, 0.5] },
  8: { s: [[1.0, 0.8, 0.58], [1.04, 0.87, 0.62], [0.72, 0.8, 0.86], [0.26, 0.6, 0.94], [0.1, 0.38, 0.84], [0.04, 0.2, 0.64]], glow: [0.6, 0.5, 0.35], disc: [1.6, 1.5, 1.3], rim: [1.5, 1.3, 0.9], cloud: [0.66, 0.62, 0.86], lip: [1.34, 1.04, 0.8], star: 0, lamp: 0.16, sun: [2.7, 1.95, 1.18], sky: [1.05, 1.2, 1.6], gnd: [0.75, 0.6, 0.5], fog: [0.56, 0.68, 0.8], sea: [[0.05, 0.42, 0.42], [0.012, 0.15, 0.28]], road: [1.0, 0.9, 0.7], haze: [0.78, 0.74, 0.76] },
  12: { s: [[0.66, 0.87, 0.98], [0.68, 0.9, 1.0], [0.38, 0.72, 1.0], [0.16, 0.5, 0.96], [0.055, 0.3, 0.84], [0.018, 0.16, 0.64]], glow: [0.5, 0.48, 0.4], disc: [1.7, 1.65, 1.5], rim: [1.6, 1.5, 1.2], cloud: [0.7, 0.82, 0.98], lip: [1.28, 1.28, 1.24], star: 0, lamp: 0.08, sun: [3.2, 2.9, 2.4], sky: [1.1, 1.3, 1.65], gnd: [0.82, 0.7, 0.54], fog: [0.48, 0.68, 0.86], sea: [[0.05, 0.48, 0.46], [0.01, 0.17, 0.32]], road: [1.0, 0.95, 0.85], haze: [0.5, 0.72, 0.9] },
  16.4: { s: [[1.0, 0.78, 0.46], [1.05, 0.86, 0.54], [0.72, 0.76, 0.78], [0.33, 0.56, 0.9], [0.12, 0.32, 0.8], [0.045, 0.16, 0.56]], glow: [0.9, 0.62, 0.3], disc: [1.6, 1.45, 1.1], rim: [1.5, 1.15, 0.6], cloud: [0.66, 0.6, 0.82], lip: [1.35, 1.04, 0.72], star: 0, lamp: 0.2, sun: [3.4, 2.5, 1.45], sky: [0.98, 1.0, 1.4], gnd: [0.74, 0.55, 0.44], fog: [0.68, 0.6, 0.58], sea: [[0.05, 0.4, 0.4], [0.012, 0.13, 0.24]], road: [1.0, 0.82, 0.5], haze: [0.82, 0.68, 0.58] },
  18: { s: [[1.0, 0.5, 0.18], [1.05, 0.68, 0.26], [1.05, 0.48, 0.26], [0.78, 0.33, 0.42], [0.3, 0.2, 0.58], [0.065, 0.08, 0.34]], glow: [1.0, 0.52, 0.18], disc: [1.5, 1.3, 0.85], rim: [1.4, 0.85, 0.32], cloud: [0.5, 0.23, 0.46], lip: [1.38, 0.64, 0.32], star: 0, lamp: 0.62, sun: [2.6, 1.35, 0.58], sky: [0.66, 0.58, 1.18], gnd: [0.4, 0.22, 0.22], fog: [0.44, 0.22, 0.26], sea: [[0.036, 0.31, 0.31], [0.009, 0.09, 0.17]], road: [1.0, 0.66, 0.3], haze: [0.72, 0.4, 0.32] },
  19: { s: [[1.0, 0.34, 0.11], [1.0, 0.54, 0.19], [0.96, 0.28, 0.2], [0.55, 0.14, 0.27], [0.14, 0.07, 0.34], [0.022, 0.024, 0.11]], glow: [1.0, 0.42, 0.12], disc: [1.5, 1.25, 0.8], rim: [1.35, 0.68, 0.22], cloud: [0.3, 0.075, 0.24], lip: [0.95, 0.27, 0.22], star: 0.55, lamp: 1, sun: [2.35, 0.8, 0.226], sky: [0.524, 0.44, 1.15], gnd: [0.254, 0.08, 0.1], fog: [0.254, 0.061, 0.138], sea: [[0.03, 0.27, 0.27], [0.008, 0.075, 0.14]], road: [1.0, 0.6, 0.24], haze: [0.72, 0.24, 0.24] },
  20.2: { s: [[0.5, 0.13, 0.16], [0.62, 0.2, 0.18], [0.42, 0.1, 0.24], [0.19, 0.06, 0.25], [0.05, 0.035, 0.2], [0.012, 0.014, 0.08]], glow: [0.7, 0.2, 0.08], disc: [1.3, 0.8, 0.4], rim: [1.2, 0.45, 0.16], cloud: [0.1, 0.035, 0.14], lip: [0.5, 0.12, 0.17], star: 0.5, lamp: 1.1, sun: [0, 0, 0], sky: [0.46, 0.4, 1.05], gnd: [0.24, 0.1, 0.2], fog: [0.12, 0.04, 0.13], sea: [[0.018, 0.16, 0.18], [0.005, 0.045, 0.1]], road: [0.6, 0.3, 0.25], haze: [0.3, 0.1, 0.2] },
  21.6: { s: [[0.1, 0.085, 0.27], [0.1, 0.095, 0.3], [0.055, 0.065, 0.25], [0.026, 0.038, 0.17], [0.011, 0.019, 0.105], [0.005, 0.009, 0.06]], glow: [0.12, 0.13, 0.2], disc: [1, 1, 1], rim: [1, 1, 1], cloud: [0.042, 0.055, 0.17], lip: [0.15, 0.2, 0.42], star: 1, lamp: 1.1, sun: [0.38, 0.48, 0.9], sky: [0.38, 0.42, 0.98], gnd: [0.2, 0.15, 0.33], fog: [0.04, 0.045, 0.14], sea: [[0.009, 0.08, 0.11], [0.003, 0.022, 0.065]], road: [0.45, 0.52, 0.75], haze: [0.07, 0.08, 0.2] },
};
const HOURS = Object.keys(KEYS).map(Number).sort((a, b) => a - b);
const mixed = (a, b, t) => (Array.isArray(a) ? a.map((v, i) => mixed(v, b[i], t)) : a + (b - a) * t);
// the look at an hour, pure: every number of KEYS between its two neighbours
export function lookAt(h) { let i = HOURS.length - 1; while (i > 0 && h < HOURS[i]) i--; const a = HOURS[i], b = i + 1 < HOURS.length ? HOURS[i + 1] : 24 + HOURS[0], t = (h - a) / (b - a), A = KEYS[a], B = KEYS[b % 24], o = {}; for (const k in A) o[k] = mixed(A[k], B[k], t); return o; }

const C = () => ({ value: new THREE.Vector3() });
// what the shaders share. uSun, uMoon: where they stand (unit, may be under the horizon); uLightAt: where the light and its shadows come from (never so low that a shadow has no end), uLight: how strong, uAmb/uGnd: from above and below
export const D = { uS: { value: Array.from({ length: 6 }, () => new THREE.Vector3()) }, uSun: C(), uMoon: C(), uLightAt: C(), uLight: C(), uAmb: C(), uGnd: C(), uGlow: C(), uDisc: C(), uRimC: C(), uCloud: C(), uLip: C(), uFogC: C(), uSeaA: C(), uSeaB: C(), uRoad: C(), uRoadAt: C(), uHaze: C(), uStar: { value: 0 }, uLamp: { value: 1 }, uNight: { value: 0 }, uTint: C(), uWhite: C(), uRoom: C(), uRoomSun: C(), uOut: C(), uOutSun: C(), uHour: { value: 19 }, uShade: { value: 0 } };   // (uTint: daylight on what has a colour of its own, 1 in the evening it was painted for; uRoom.., uOut..: see index.js, lit)
export const NOW = { h: 19, by: null, sec: 0 };   // (by: an hour set by hand, tests only; sec: the real time in seconds, everybody's: what moves far out goes by it)
export function setDay(h) {
  const L = lookAt(h), v = (u, a) => u.value.set(...a); NOW.h = h; NOW.look = L;
  L.s.forEach((c, i) => D.uS.value[i].set(...c)); v(D.uGlow, L.glow); v(D.uDisc, L.disc); v(D.uRimC, L.rim); v(D.uCloud, L.cloud); v(D.uLip, L.lip); v(D.uFogC, L.fog); v(D.uSeaA, L.sea[0]); v(D.uSeaB, L.sea[1]); v(D.uRoad, L.road); v(D.uHaze, L.haze); v(D.uLight, L.sun); v(D.uAmb, L.sky); v(D.uGnd, L.gnd);
  D.uWhite.value.set(...[0, 1, 2].map((i) => L.sky[i] * 0.5 + L.sun[i] * 0.17 + 0.12));   // (what something white outdoors looks like)
  D.uTint.value.set(...[0.78, 0.48, 0.73].map((e, i) => (L.sky[i] * 0.5 + L.sun[i] * 0.17 + 0.12) / e)); D.uHour.value = h; 
  D.uStar.value = L.star; D.uLamp.value = L.lamp;
  const [sa, se] = on(SUN, h), [ma, me] = on(MOON, h); dir(sa, se, D.uSun.value); dir(ma, me, D.uMoon.value);
  D.uShade.value = Math.max(0, Math.min(1, (D.uSun.value.y - 0.25) / 0.3));   // (the fat clouds' shadows, mat.js and water.js: only under a high sun)
  const sunny = h > 5.0 && h < 20.2; D.uNight.value = sunny ? 0 : 1; dir(sunny ? sa : ma, 30 + 36 * Math.max(0, sunny ? se : me) / 58, D.uLightAt.value); D.uRoadAt.value.copy(sunny ? D.uSun.value : D.uMoon.value);
  return NOW;
}
setDay(19);
// how much of the sun a cloud lets through at a spot (metres), 1 all of it: big soft patches that drift over the sea, the town and the rock by day
export const SHADE = `uniform float uShade; float shade(vec2 p) { return 1.0 - uShade * 0.5 * smoothstep(0.52, 0.72, ns(p * 0.021 + vec2(uTime * 0.021, uTime * 0.009)) * 0.75 + ns(p * 0.06 + vec2(uTime * 0.06, 0.0)) * 0.25); }\n`;
// the sky's own colour at a height y = sin(elevation), without sun, clouds and stars: the dome, the water and the far land all take it from here, so they never part
export const SKYC = `
uniform vec3 uS[6];
vec3 skyc(float y) { vec3 c = mix(uS[0], uS[1], smoothstep(-0.05, 0.02, y)); c = mix(c, uS[2], smoothstep(0.03, 0.12, y)); c = mix(c, uS[3], smoothstep(0.1, 0.24, y)); c = mix(c, uS[4], smoothstep(0.22, 0.46, y)); return mix(c, uS[5], smoothstep(0.45, 0.85, y)); }
`;
