// WHAT THE WAY INTO THE CASINO TOWN LOOKS LIKE: rough rock and ice, close on both sides, and far ahead one crack of blue light. The first 3.2 m of it stand in the house for everybody (rooms/prolaz/build.js); from where it shuts behind
// him on it is his own (tunnel.js), the same rock going on. Everything in the passage's own metres: z = 0 the opening behind Mammoth, he walks toward -z.
import * as THREE from 'three';
export const ROCK = { P: 8, ROWS: 40, RING: 26, HALF: 0.46, TOP: 2.1 };   // m after which the rock comes again; rows and points of one such piece; half as wide as it is, how high
const fr = (x) => x - Math.floor(x), h2 = (a, b) => fr(Math.sin(a * 127.1 + b * 311.7) * 43758.5453), sm = (t) => t * t * (3 - 2 * t);
const noise = (u, v, nu, nv) => { const i = Math.floor(u), j = Math.floor(v), a = sm(u - i), b = sm(v - j), q = (x, y) => h2(((x % nu) + nu) % nu, ((y % nv) + nv) % nv); return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; };
// one piece of it, z 0..-P; near: only so many metres of it
export function rockGeometry(near = ROCK.P) {
  const { P, ROWS, RING, HALF, TOP } = ROCK, pos = [], idx = [], rows = Math.min(ROWS, Math.round(near / P * ROWS));
  for (let i = 0; i <= rows; i++) for (let k = 0; k < RING; k++) {
    const a = k / RING * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), e = 0.5, X = Math.sign(c) * Math.abs(c) ** e, Y = Math.sign(s) * Math.abs(s) ** e, r = i % ROWS, bump = noise(r / 4, k / RING * 9, ROWS / 4, 9) - 0.5, fine = h2(r + 3, k + 11) - 0.5, up = (Y + 1) / 2;
    const lean = 0.05 * Math.sin(r / ROWS * Math.PI * 4 + 1), w = HALF * (1 - 0.3 * up * up) + 0.17 * bump + 0.07 * fine; let y = up * (TOP - 0.1 * Math.abs(c)) + (up > 0.6 ? 0.2 * bump + 0.08 * fine - 0.05 : 0); if (up < 0.02) y = 0.012 + 0.02 * (fine + 0.5); y = Math.min(2.16, Math.max(0.008, y));
    const m = near < P ? Math.max(0, 1 - i / 2) : 0, X1 = Math.max(-0.485, Math.min(0.485, X * w + lean * up)); y += (Math.max(0.008, up * 2.19) - y) * m;   // (at the very opening it fills it)
    pos.push(X1 + (Math.max(-0.495, Math.min(0.495, X * 0.6)) - X1) * m, y, -i / ROWS * P - (i > 0 && i < rows ? 0.07 * (h2(k + 5, r) - 0.5) * (up > 0.05 ? 1 : 0) : 0));
  }
  for (let i = 0; i < rows; i++) for (let k = 0; k < RING; k++) { const a = i * RING + k, b = i * RING + (k + 1) % RING, c = a + RING, d = b + RING; if ((i + k) % 2) idx.push(a, c, b, b, c, d); else idx.push(a, d, b, a, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeBoundingSphere(); return g;
}
const NOISE = `float h3(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec2 e = vec2(0.0, 1.0); return mix(mix(mix(h3(i), h3(i + e.yxx), f.x), mix(h3(i + e.xyx), h3(i + e.yyx), f.x), f.y), mix(mix(h3(i + e.xxy), h3(i + e.yxy), f.x), mix(h3(i + e.xyy), h3(i + e.yyy), f.x), f.y), f.z); }`;
// the light in it, for whoever looks. uC: where the crack stands (z), how wide (half), how strong; uE: where his eyes are; uB: the light of the room in the opening: where (z), how much; uNear: the little that is seen right beside him
export const light = () => ({ uC: { value: new THREE.Vector3(-12, 0.04, 1) }, uE: { value: new THREE.Vector3(0, 1.5, 0) }, uB: { value: new THREE.Vector2(0, 0) }, uNear: { value: 1 }, uDeep: { value: 0 }, uWarm: { value: 0 } });
export function rockMat(U) {
  U.uIn = U.uIn || { value: new THREE.Matrix4() }; const m = new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide,
    vertexShader: 'uniform mat4 uIn; varying vec3 vP; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = (uIn * w).xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    // (its own metres, wherever in the house the passage stands: uIn turns the house's back into them)
    fragmentShader: `varying vec3 vP; uniform vec3 uC, uE; uniform vec2 uB; uniform float uNear, uDeep, uWarm; ${NOISE}
  void main() {
    vec3 X = dFdx(vP), Y = dFdy(vP), n = normalize(cross(X, Y)), V = uE - vP; float dv = length(V); V /= dv; if (dot(n, V) < 0.0) n = -n; float under = smoothstep(0.7, 0.95, n.y) * smoothstep(0.12, 0.03, vP.y);
    vec3 q = vP; float far = smoothstep(7.0, 2.0, dv), a = n3(q * 5.0), b = n3(q * 17.0), c = mix(0.5, n3(q * 46.0), far), h = a * 0.05 + b * 0.02 + c * 0.006 * far + (dv < 1.7 ? n3(q * 125.0) * 0.0013 * smoothstep(1.7, 0.7, dv) : 0.0);
    vec3 r1 = cross(Y, n), r2 = cross(n, X); float det = dot(X, r1); n = normalize(max(1e-9, abs(det)) * n - (1.0 - 0.7 * under) * sign(det) * (dFdx(h) * r1 + dFdy(h) * r2));
    float ice = smoothstep(0.42, 0.85, n3(q * vec3(2.3, 1.1, 2.3) + 7.0)), vein = smoothstep(0.025, 0.0, abs(a - 0.52)) * ice * ice;
    // the crack: a strip of light as high as a man, so every edge that looks its way catches it
    vec3 L = vec3(0.0, clamp(vP.y, 0.3, 1.8), uC.x) - vP; float d = length(L); L /= d; float I = uC.z * (0.06 + uC.y) * 4.2 / (1.0 + 0.3 * d * d), lam = pow(max(0.0, dot(n, L)), 1.4);
    vec3 cold = mix(vec3(0.16, 0.42, 1.0), vec3(1.0, 0.62, 0.3), uWarm), col = cold * I * lam * (0.18 + 0.75 * b * a + 0.35 * ice * b); vec3 H = normalize(L + V); col += vec3(0.45, 0.75, 1.0) * I * (0.1 + 1.1 * ice * c) * pow(max(0.0, dot(n, H)), 60.0) * 0.55;
    // the ice underfoot: the crack drawn out in it, toward him
    if (under > 0.0) { vec3 R = reflect(-V, normalize(vec3((a - 0.5) * 0.12 + (b - 0.5) * 0.10, 1.0, (b - 0.5) * 0.1))); float t = (uC.x - vP.z) / min(-0.02, R.z), x = vP.x + R.x * t, y = R.y * t, s = uC.y + 0.05 + 0.035 * abs(t); col += under * vec3(0.3, 0.62, 1.0) * uC.z * exp(-x * x / (s * s)) * smoothstep(2.4, 1.4, y) * (0.25 + 0.4 * b) * min(1.0, 0.14 / s + uC.y); }
    // what is right beside him, barely: enough to feel how close it is
    float ahead = uE.z - vP.z, e = exp(-abs(ahead - 0.75) * 0.95); col += uNear * vec3(0.05, 0.12, 0.26) * e * (0.10 + 0.55 * pow(1.0 - abs(dot(n, V)), 2.0) + 0.35 * max(0.0, dot(n, normalize(vec3(0.0, 0.35, -1.0))))) * (0.35 + 0.9 * a * b + 0.5 * ice + 0.35 * vein);
    col += vec3(0.008, 0.03, 0.08) * vein * e * uNear;
    col *= smoothstep(-1.5, -0.1, ahead) * mix(smoothstep(-3.25, -2.3, vP.z), 1.0, uDeep);   // (behind him there is nothing but dark; uDeep: how much of what comes after the short piece in the house is seen already)
    // the room he comes from, as long as it is open
    vec3 M = vec3(0.0, 1.1, uB.x + 0.25) - vP; float dm = length(M); col += vec3(0.62, 0.22, 0.36) * uB.y * (0.35 + 0.65 * max(0.0, dot(n, M / dm))) * 0.15 * (0.12 + 1.1 * a * b + 0.5 * ice * c) / (0.35 + dm * dm);
    col *= smoothstep(0.0, 0.35, vP.y + 0.35) ; gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }` });
  m.customProgramCacheKey = () => 'wayin-rock'; return m;
}
// ---- the crack: how it runs, half as wide as `w` in its middle. -> [[left x, right x, y], ...] from the floor up. The town's picture is cut to the very same line (tunnel.js)
const N = 15, JAG = Array.from({ length: N }, (_, i) => [h2(i, 1) - 0.5, h2(i, 2) - 0.5, h2(i, 3) - 0.5]);
export function crackAt(w) { return JAG.map(([a, b, c], i) => { const v = i / (N - 1), y = 0.02 + v * 2.05 + (i && i < N - 1 ? 0.05 * c : 0), f = w * (0.16 + 0.84 * Math.sin(Math.PI * Math.min(1, v * 0.86 + 0.13)) ** 0.7), m = a * 0.11 * Math.max(0.25, 1 - w * 1.4); return [m - f * (1 + 0.5 * b), m + f * (1 + 0.5 * c), y]; }); }
// the end of it: a dark face of rock and the crack in it, light on the edges, a glow round it over everything
export function crackEnd(U) {
  const g = new THREE.Group(), uW = { value: 0.04 }, uI = { value: 1 }, uWarm = { value: 0 }, rock = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 2.5, 1, 1).translate(0, 1.2, -0.03), new THREE.ShaderMaterial({ uniforms: { uW, uI, uWarm }, vertexShader: 'varying vec2 vU; void main() { vU = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `varying vec2 vU; uniform float uW, uI, uWarm; ${NOISE} void main() { float n = n3(vec3(vU * 7.0, 3.0)), m = n3(vec3(vU * 23.0, 9.0)), d = max(0.0, abs(vU.x) - uW * 0.7); vec3 c = mix(vec3(0.1, 0.3, 0.8), vec3(1.0, 0.55, 0.24), uWarm) * uI * exp(-d / (0.02 + uW * 0.35)) * (0.12 + 1.1 * n * m) * smoothstep(2.5, 1.5, vU.y); gl_FragColor = vec4(c, 1.0);\n#include <colorspace_fragment>\n}` }));
  const fg = new THREE.BufferGeometry(), P = new Float32Array(N * 9), A = new Float32Array(N * 3), I = []; for (let i = 0; i < N; i++) { A[i * 3] = 1; A[i * 3 + 1] = 0; A[i * 3 + 2] = 1; if (i < N - 1) { const a = i * 3; I.push(a, a + 1, a + 3, a + 1, a + 4, a + 3, a + 1, a + 2, a + 4, a + 2, a + 5, a + 4); } } fg.setAttribute('position', new THREE.BufferAttribute(P, 3)); fg.setAttribute('aE', new THREE.BufferAttribute(A, 1)); fg.setIndex(I);
  const fill = new THREE.Mesh(fg, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uI, uWarm }, vertexShader: 'attribute float aE; varying float vE; varying float vY; void main() { vE = aE; vY = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying float vE, vY; uniform float uI, uWarm; void main() { vec3 c = mix(mix(vec3(0.72, 0.93, 1.0), vec3(0.16, 0.5, 1.0), pow(clamp(vE, 0.0, 1.0), 1.6)), vec3(1.0, 0.95, 0.84), uWarm) * (0.75 + 0.3 * smoothstep(0.0, 1.8, vY)) * min(1.0, uI); gl_FragColor = vec4(c, 1.0);\n#include <colorspace_fragment>\n}' })); fill.frustumCulled = false;
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 4.4).translate(0, 1.1, 0.02), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: { uW, uI, uWarm }, vertexShader: 'varying vec2 vU; void main() { vU = position.xy - vec2(0.0, 1.1); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 vU; uniform float uW, uI, uWarm; void main() { float y = max(0.0, abs(vU.y) - 0.75), d = length(vec2(max(0.0, abs(vU.x) - uW * 0.6), y)); float a = 0.26 * exp(-d / 0.07) + 0.055 * exp(-d / 0.45); a *= smoothstep(1.65, 1.0, abs(vU.x)) * smoothstep(2.1, 1.2, abs(vU.y)); gl_FragColor = vec4(mix(vec3(0.12, 0.38, 1.0), vec3(1.0, 0.7, 0.4) * 2.2, uWarm) * a * uI, 1.0);\n#include <colorspace_fragment>\n}' })); halo.renderOrder = 6;
  g.add(rock, fill, halo); [rock, fill, halo].forEach((m, i) => { m.material.customProgramCacheKey = () => 'wayin-crack' + i; });
  return { g, halo, set(w, k, warm = 0) { uW.value = w; uI.value = k; uWarm.value = warm; crackAt(w).forEach(([a, b, y], i) => { P.set([a, y, 0, (a + b) / 2, y, 0, b, y, 0], i * 9); }); fg.attributes.position.needsUpdate = true; } };
}
// how far ahead the crack is for whoever isn't in there yet (town.js says it, from the loading), and how it then stands painted on the end wall of the short piece in the house: small, exactly as large as it would look from his eyes
// (it looks farther than it is, a long way, though it is walked in no time; never farther than 12.6 m. m to walk -> m it is drawn at)
export const sight = (d) => (d <= 1.6 ? d : 1.6 + 11 * (1 - Math.exp(-(d - 1.6) * 1.9 / 11)));
export const AHEAD = { d: 12, open: 0 };
export function houseCave(place) {   // place: Matrix4, the passage's own metres -> the house's
  const U = light(), g = new THREE.Group(), rock = new THREE.Mesh(rockGeometry(3.2), rockMat(U)), end = crackEnd(U); end.halo.material.depthTest = true; /* (somebody who stands before it is black against it) */ U.uIn.value.copy(place).invert(); g.applyMatrix4(place); g.add(rock, end.g);
  return { g, U, frame(x, y, z, from) { // his eyes in the passage's metres; from: where it shuts behind him
    const D = sight(Math.max(1.6, AHEAD.d + z - from)), Z = -3.12, e = Math.max(0.1, z - Z), k = Math.min(1, e / D); end.g.scale.set(k, k, k); end.g.position.set(x * (1 - k), y * (1 - k), Z); end.set(0.035, 1);
    U.uE.value.set(x, y, z); U.uC.value.set(Math.min(Z, z - D), 0.035, 1); U.uB.value.set(0, AHEAD.open); } };
}
