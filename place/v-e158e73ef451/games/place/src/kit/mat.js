// The one material every room is drawn with: the light is already in the corners' colours (mesh.js), the stuff a thing is made of is drawn here, and what is
// polished shows the lamps in it, moving as you walk (a streak of every machine's colour on the linoleum).
import * as THREE from 'three';

export const MAT = { paint: 0, wood: 1, boards: 2, lino: 3, plaster: 4, brick: 5, tile: 6, metal: 7, chrome: 7, cloth: 8, carpet: 9, lacquer: 10, concrete: 11, dado: 12, art: 13, glow: 20, artglow: 21 };
export const LAMPS = 12, PULSE = 44;

// (the bulbs hang from nails at -4.0, -1.95, 2.0, 4.35 of the first room's x: between them they whip)
const WHIP = 'float cr = cos(uWarnR), sr = sin(uWarnR); vec2 q = w.xz - uShO; float lx = q.x * cr - q.y * sr, lz = q.x * sr + q.y * cr, wy = w.y; if (wy > 2.0 && wy < 2.4 && lz > -1.25 && lz < -0.7 && lx > -4.0 && lx < 4.35) { float a = lx < -1.95 ? (lx + 4.0) / 2.05 : lx < 2.0 ? (lx + 1.95) / 3.95 : (lx - 2.0) / 2.35, s = sin(a * 3.14159) * uGar.x; float b = sin(uGar.y + lx * 2.1) + 0.5 * sin(uGar.y * 1.7 - lx * 3.0), d = cos(uGar.y * 0.83 + lx * 1.4); w.y += s * b * 0.6; w.x += s * d * sr; w.z += s * d * cr; }', WILD = WHIP + ' if (wy > 0.03 && wy < 2.3) for (int i = 0; i < 7; i++) { vec2 e = vec2(lx, lz) - uRow[i].xy; e = vec2(e.x * uRow[i].z - e.y * uRow[i].w, e.x * uRow[i].w + e.y * uRow[i].z); if (abs(e.x) < 0.42 && abs(e.y) < 0.72) w.y += uHop[i] * (1.0 + 0.5 * sin(float(i) * 5.0) * e.y); }';
const VERT = `
attribute vec2 aM; attribute vec3 aScr; varying vec3 vC, vP, vN, vS; varying vec2 vUv, vM;
#include <common>
uniform float uShow, uWarnR, uHop[7]; uniform vec4 uRow[7]; uniform vec2 uShO; uniform vec3 uGar;   // (the show, rooms/arcade/wild.js: how high each of the row's machines is off the floor now; the string of bulbs: how far it whips, when; the room's own middle)
uniform vec4 uJolt[2]; uniform vec2 uJoltV[2], uJoltR[2];   // a cabinet that was shoved: where it stands (x, z, half its size), how far a metre of its height leans now, which way it is turned (cos, sin)
void main() { vC = color; vS = aScr; vUv = uv; vM = aM; vec4 p0 = vec4(position, 1.0); vec3 n0 = normal;
#ifdef USE_INSTANCING
  p0 = instanceMatrix * p0; n0 = mat3(instanceMatrix) * n0;
#endif
#ifdef USE_INSTANCING_COLOR
  vC *= instanceColor;
#endif
  vec4 w = modelMatrix * p0; vec2 lean = vec2(0.0); for (int i = 0; i < 2; i++) { vec2 q = w.xz - uJolt[i].xy; q = abs(vec2(q.x * uJoltR[i].x - q.y * uJoltR[i].y, q.x * uJoltR[i].y + q.y * uJoltR[i].x)); if (q.x < uJolt[i].z && q.y < uJolt[i].w) lean += uJoltV[i]; } w.xz += lean * clamp(w.y - 0.03, 0.0, 2.35); if (uShow > 0.5) { ${WILD} } vP = w.xyz; vN = normalize(mat3(modelMatrix) * n0); gl_Position = projectionMatrix * viewMatrix * w; }`;
const FRAG = `
varying vec3 vC, vP, vN, vS; varying vec2 vUv, vM; uniform vec3 uScr[2]; uniform vec4 uScrX;   // a big screen's light: what it throws to the left and to the right now; where its middle is (x z of the way along it, and how far) 
uniform vec4 uL[${LAMPS}]; uniform vec3 uLc[${LAMPS}]; uniform float uPulse[${PULSE}]; uniform sampler2D uArt; uniform float uTime, uDim; uniform vec3 uTint; uniform vec4 uGone, uHole; uniform vec3 uGoneC; uniform vec4 uHalf; uniform vec3 uHalfK[2]; uniform vec4 uFire; uniform vec3 uFireC; uniform vec4 uBall; uniform vec3 uBallNo; uniform float uBallA; uniform float uShow, uWarnA[4], uWarnR; uniform vec4 uWarn[4], uRed, uGlowL[3], uBlade; uniform vec3 uGlowC[3], uSpot; uniform vec2 uShO; uniform vec3 uCutA[3], uCutB[3];   // (rooms/arcade/look.js: warning lights that turn, a red light out of a hole in the wall; pieces of floor and wall that are open now)
#include <common>
float h2(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float ns(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
float line(float x, float w) { float d = abs(fract(x - 0.5) - 0.5), e = fwidth(x); return (1.0 - smoothstep(w, w + e * 1.2, d)) * clamp(w * 2.0 / max(e, 1e-5) + 0.15, 0.0, 1.0); }
void main() {
  // uHole: x0 z0 x1 z1 of the floor that is open (ride/near.js)
  if (vP.x > uHole.x && vP.x < uHole.z && vP.z > uHole.y && vP.z < uHole.w && vN.y > 0.9 && vM.x < 2.5 && vM.x > 1.5) discard;
  int m = int(vM.x + 0.5); if (uShow > 0.5) { bool fl = vN.y > 0.9 && (m == 3 || m == 9), wl = (m == 4 || m == 5 || m == 12 || m <= 1); if (fl && all(greaterThan(vP, uCutA[0])) && all(lessThan(vP, uCutB[0]))) discard; if (wl) for (int i = 1; i < 3; i++) if (all(greaterThan(vP, uCutA[i])) && all(lessThan(vP, uCutB[i]))) discard; }
  vec3 c = vC + vS * mix(uScr[0], uScr[1], smoothstep(-1.0, 1.0, (dot(vP.xz, uScrX.xy) - uScrX.z) * uScrX.w)); float gl = vM.y; vec3 n = normalize(vN); vec2 u = vUv;
  // the walls dissolve (somebody sat down): uGone = the spot that stays, how far it has gone; an edge of light eats its way in from far off
  float edge = 0.0; if (uGone.w > 0.0) { float r = length((vP - uGone.xyz) * vec3(1.0, 0.75, 1.0)), left = 1.0 - uGone.w * 0.96, q = r + ((ns(vP.xz * 2.6 + vP.y * 3.1) - 0.5) * 0.9 + (ns(vP.xy * 9.0 + vP.z * 7.0) - 0.5) * 0.3) * left, k = mix(9.0, 0.93, uGone.w); if (q > k) discard; edge = smoothstep(k - 0.32 * left - 0.02, k, q) * left; }
  if (m >= 20) { float p = uPulse[int(vM.y + 0.5)]; if (m == 21) c *= texture2D(uArt, u).rgb; gl_FragColor = vec4(c * p, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    return; }
  vec3 hk = mix(uHalfK[0], uHalfK[1], smoothstep(-uHalf.w, uHalf.w, dot(vP.xz, uHalf.xy) - uHalf.z)); c *= hk; gl *= min(1.0, max(hk.r, max(hk.g, hk.b)));   // (a room's two halves, each with its own colour over the light worked in: the PCs)
  if (uShow > 0.5) { // (light that isn't worked in: the surface's own colour is what the worked-in light left of it)
    vec3 al = vC / (max(vC.r, max(vC.g, vC.b)) + 0.06) * 0.5, L = vec3(0.0); float cr = cos(uWarnR), sr = sin(uWarnR);
    for (int i = 0; i < 4; i++) { vec3 q = uWarn[i].xyz - vP; float d2 = dot(q, q), an = uWarnA[i]; vec2 h = vec2(q.x * cr - q.z * sr, q.x * sr + q.z * cr); float be = pow(abs(dot(normalize(h + 1e-4), vec2(cos(an), sin(an)))), 12.0); L += vec3(1.0, 0.40, 0.085) * uWarn[i].w * (0.16 + 1.9 * be) * (max(0.0, dot(q, n) / sqrt(d2)) * 0.8 + 0.2) / (0.55 + d2 * 0.3); }
    { vec3 q = uRed.xyz - vP; float d2 = dot(q, q); L += vec3(1.0, 0.075, 0.02) * uRed.w * (max(0.0, dot(q, n) / sqrt(d2)) * 0.85 + 0.15) * 1.1 / (0.55 + d2); }
    // light out of the hole, sparks, a lamp that swings (the last one shines only down its own axis); the blade of light through the crack in the wall: half its width at the wall, how far it reaches, how strong
    for (int i = 0; i < 3; i++) if (uGlowL[i].w > 0.001) { vec3 q = uGlowL[i].xyz - vP; float d2 = dot(q, q), D = sqrt(d2), k = i == 2 ? smoothstep(0.55, 0.85, dot(-q / D, uSpot)) + 0.04 : 1.0; L += uGlowC[i] * uGlowL[i].w * k * (max(0.0, dot(q, n) / D) * 0.85 + 0.15) / (0.35 + d2 * (i == 0 ? 0.35 : 0.8)); }
    if (uBlade.z > 0.001) { vec2 q = vP.xz - uShO; float lx = abs(q.x * cr - q.y * sr - uBlade.w), d = q.x * sr + q.y * cr + 2.75, h = uBlade.x + d * 0.16; if (d > 0.0 && n.y > -0.5) { float e = smoothstep(0.08, 0.5, d) * smoothstep(h + 0.02 + 0.07 * d, h, lx) * smoothstep(uBlade.y, uBlade.y - 0.7, d); L += vec3(1.0, 0.07, 0.025) * uBlade.z * e * 2.4 * (max(0.0, n.y) * 0.8 + 0.2) / (1.0 + d * 0.28); } }
    c += al * L; }
  if (uFire.w != 0.0) { vec3 q = uFire.xyz - vP; float d2 = dot(q, q); c *= 1.0 + uFireC * uFire.w * max(0.0, dot(q, n) / sqrt(d2) * 0.7 + 0.3) * 1.7 / (0.9 + d2); }   // (a fire in the room: what it lights breathes with it. w: how far it is from its usual now, -1 .. 1)
  if (uBall.w > 0.0 && m != 8) { // (not on cloth: the billiard table is to be read)
   // (a mirror ball: the specks it throws, on what is lit already. w: how strong; uBallA: how far it has turned, in turns; uBallNo: x z of a spot it leaves alone, and how far round it)
    vec3 q = vP - uBall.xyz; float D = length(q); vec3 d = q / D; float la = asin(clamp(d.y, -1.0, 1.0)) / 0.157, row = floor(la), k = max(4.0, floor(6.28318 * cos((row + 0.5) * 0.157) / 0.157)), lo = (atan(d.z, d.x) / 6.28318 + uBallA) * k; vec2 i = vec2(mod(floor(lo), k), row), e = vec2(fract(lo), fract(la)) - 0.5 - (vec2(h2(i + 3.0), h2(i + 8.0)) - 0.5) * 0.45;
    float a = step(h2(i + 21.0), 0.42) * smoothstep(0.2, 0.09, length(e)) * smoothstep(0.02, 0.35, -dot(d, n)) * smoothstep(0.35, 1.2, D) * smoothstep(uBallNo.z, uBallNo.z + 1.1, distance(vP.xz, uBallNo.xy)); c += (c * 1.5 + dot(c, vec3(0.5)) * vec3(1.0, 0.82, 0.58)) * a * uBall.w; }
  float far = clamp(1.0 - fwidth(u.x + u.y) * 14.0, 0.0, 1.0);
  if (m == 1) { float g = ns(vec2(u.x * 3.0, u.y * 38.0) + ns(u * 2.3) * 3.0); c *= 0.8 + 0.34 * g; gl *= 0.6 + 0.6 * g; }
  else if (m == 2) { float b = floor(u.x / 0.115), g = ns(vec2(u.x * 40.0, u.y * 2.6 + b * 7.3) + ns(vec2(u.x * 9.0, u.y) + b) * 1.6); c *= (0.72 + 0.4 * g) * (0.86 + 0.28 * h2(vec2(b, 3.1))); float s = line(u.x / 0.115, 0.03); c *= 1.0 - 0.6 * s; gl *= (1.0 - s) * (0.6 + 0.5 * g); }
  else if (m == 3) { vec2 t = u / 0.34, i = floor(t); float k = mod(i.x + i.y, 2.0); c *= mix(vec3(1.0), uTint, k); c *= 0.9 + 0.2 * h2(i + 1.7); float sp = h2(floor(u * 150.0)); c *= 1.0 + far * (step(0.93, sp) * 0.45 - step(sp, 0.08) * 0.3); float s = max(line(t.x, 0.008), line(t.y, 0.008)); c *= 1.0 - 0.5 * s; float w = ns(u * 1.7) * 0.6 + ns(u * 7.0) * 0.4; c *= 0.82 + 0.3 * w; gl *= (0.35 + 0.95 * w) * (1.0 - 0.7 * s); n.xz += (vec2(h2(i), h2(i + 9.0)) - 0.5) * 0.02; }
  else if (m == 4) { float w = ns(u * 2.2) * 0.6 + ns(u * 9.0) * 0.25 + ns(u * 60.0) * 0.15 * far; c *= 0.82 + 0.34 * w; }
  else if (m == 5) { vec2 t = vec2(u.x / 0.24, u.y / 0.075); t.x += 0.5 * mod(floor(t.y), 2.0); vec2 i = floor(t); float s = max(line(t.x, 0.025), line(t.y, 0.075)); c *= mix(0.62 + 0.62 * h2(i), 1.25, s) * (0.8 + 0.4 * ns(u * 45.0)); c = mix(c, vec3(dot(c, vec3(0.33))) * 0.95, s * 0.7); }
  else if (m == 6) { vec2 t = u / 0.105, i = floor(t), f = fract(t) - 0.5; float s = max(line(t.x, 0.028), line(t.y, 0.028)); c *= 0.9 + 0.18 * h2(i); c *= 1.0 - 0.45 * s; gl *= 1.0 - s; n += (h2(i + 4.0) - 0.5) * 0.05; }
  else if (m == 7) { c *= 0.86 + 0.24 * ns(vec2(u.x * 2.0, u.y * 90.0)); }
  else if (m == 8) { float w = sin(u.x * 900.0) * sin(u.y * 900.0); c *= 0.9 + 0.1 * w * clamp(1.0 - (fwidth(u.x) + fwidth(u.y)) * 260.0, 0.0, 1.0) + 0.12 * (ns(u * 14.0) - 0.5); }
  else if (m == 9) { c *= 0.7 + 0.5 * ns(u * 130.0) * far + 0.2 * ns(u * 6.0); }
  else if (m == 11) { float w = ns(u * 1.4) * 0.5 + ns(u * 6.0) * 0.3 + ns(u * 40.0) * 0.2; c *= 0.7 + 0.5 * w; gl *= w; }
  else if (m == 12) { float w = ns(u * 3.0) * 0.6 + ns(u * 24.0) * 0.4; c *= 0.86 + 0.22 * w; n += (vec3(w) - 0.5) * 0.05; }
  else if (m == 13) { vec4 t = texture2D(uArt, u); c *= t.rgb; }
  if (gl > 0.02) {
    vec3 V = normalize(cameraPosition - vP), R = reflect(-V, n); float nv = clamp(dot(n, V), 0.0, 1.0), fr = 0.045 + 0.7 * pow(1.0 - nv, 4.0), ro = 0.05 + 0.34 * (1.0 - gl); vec3 s = vec3(0.0);
    for (int i = 0; i < ${LAMPS}; i++) { vec3 L = uL[i].xyz - vP; float t = dot(L, R); if (t <= 0.0) continue; vec3 q = L - R * t; float w = uL[i].w + ro * t; q.y *= 0.45; float d = dot(q, q) / (w * w); s += uLc[i] * uL[i].w * uL[i].w / (w * w) / (1.0 + d * d * 2.0); }
    c += s * fr * gl * (m == 7 ? 3.0 : 1.0) * (0.35 + 0.65 * clamp(dot(vC, vec3(1.5)), 0.0, 1.0));
  }
  gl_FragColor = vec4(c * uDim + uGoneC * edge * edge, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const shared = { uTime: { value: 0 }, uGone: { value: new THREE.Vector4(0, 0, 0, 0) }, uGoneC: { value: new THREE.Color(0xffffff) } };
export const gone = (x, y, z, k, color) => { shared.uGone.value.set(x, y, z, k); if (color != null) shared.uGoneC.value.set(color).multiplyScalar(1.6); };
export const time = (t) => { shared.uTime.value = t; };
export function roomMat(art, tint = 0x2a2420) {
  const u = { uL: { value: Array.from({ length: LAMPS }, () => new THREE.Vector4(0, -99, 0, 0.0001)) }, uLc: { value: Array.from({ length: LAMPS }, () => new THREE.Vector3()) }, uPulse: { value: new Array(PULSE).fill(1) }, uArt: { value: art }, uTime: shared.uTime, uGone: shared.uGone, uGoneC: shared.uGoneC, uHole: { value: new THREE.Vector4() }, uDim: { value: 1 }, uHalf: { value: new THREE.Vector4(1, 0, 0, 1) }, uHalfK: { value: [new THREE.Vector3(1, 1, 1), new THREE.Vector3(1, 1, 1)] }, uScr: { value: [new THREE.Vector3(), new THREE.Vector3()] }, uScrX: { value: new THREE.Vector4(1, 0, 0, 0.4) }, uFire: { value: new THREE.Vector4(0, 0, 0, 0) }, uFireC: { value: new THREE.Vector3(1, 0.62, 0.3) }, uBall: { value: new THREE.Vector4(0, 0, 0, 0) }, uBallNo: { value: new THREE.Vector3(0, 0, 0) }, uBallA: { value: 0 }, uShow: { value: 0 }, uWarnA: { value: [0, 0, 0, 0] }, uHop: { value: new Array(7).fill(0) }, uRow: { value: Array.from({ length: 7 }, () => new THREE.Vector4(0, 0, 1, 0)) }, uJoltR: { value: [new THREE.Vector2(1, 0), new THREE.Vector2(1, 0)] }, uGar: { value: new THREE.Vector3() }, uShO: { value: new THREE.Vector2() }, uSpot: { value: new THREE.Vector3(0, -1, 0) }, uBlade: { value: new THREE.Vector4() }, uGlowL: { value: [0, 1, 2].map(() => new THREE.Vector4()) }, uGlowC: { value: [0, 1, 2].map(() => new THREE.Vector3(1, 1, 1)) }, uWarnR: { value: 0 }, uWarn: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) }, uRed: { value: new THREE.Vector4() }, uCutA: { value: [0, 1, 2].map(() => new THREE.Vector3()) }, uCutB: { value: [0, 1, 2].map(() => new THREE.Vector3()) }, uJolt: { value: [new THREE.Vector4(), new THREE.Vector4()] }, uJoltV: { value: [new THREE.Vector2(), new THREE.Vector2()] }, uTint: { value: new THREE.Color(tint) } };
  const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: u, vertexColors: true }); return m;
}
// what glows over the rest: halos round lamps, light in the air
export function glowMat(from) {
  return new THREE.ShaderMaterial({
    uniforms: { uPulse: from.uniforms.uPulse, uDim: from.uniforms.uDim, uGone: shared.uGone, uShow: from.uniforms.uShow, uWarnR: from.uniforms.uWarnR, uShO: from.uniforms.uShO, uGar: from.uniforms.uGar }, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `attribute vec2 aM; uniform float uShow, uWarnR; uniform vec2 uShO; uniform vec3 uGar; varying vec3 vC, vV, vW; varying vec2 vUv, vM; varying float vD; void main() { vec4 w = modelMatrix * vec4(position, 1.0); if (uShow > 0.5) { ${WHIP} } vW = w.xyz; vC = color; vUv = uv; vM = aM; vec4 p = viewMatrix * w; vD = -p.z; vV = p.xyz; gl_Position = projectionMatrix * p; }`,
    fragmentShader: `varying vec3 vC, vV, vW; varying vec2 vUv, vM; varying float vD; uniform float uPulse[${PULSE}], uDim; uniform vec4 uGone; void main() { float p = uPulse[int(vM.y + 0.5)], a; if (vM.x > 0.5) { float f = abs(dot(normalize(cross(dFdx(vV), dFdy(vV))), normalize(vV))); a = pow(vUv.y, 1.6) * smoothstep(0.0, 0.8, vD - 0.3) * f * f * 1.6; } else { vec2 q = vUv * 2.0 - 1.0; float d = max(0.0, 1.0 - dot(q, q)); a = d * d * d; } gl_FragColor = vec4(vC * a * p * uDim * (1.0 - uGone.w * smoothstep(0.75, 1.15, length((vW - uGone.xyz) * vec3(1.0, 0.75, 1.0)))), 1.0);
      #include <colorspace_fragment>
    }`,
  });
}
