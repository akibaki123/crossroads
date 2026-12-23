// DUSK: one light for everything out there. The sun low over the sea, a violet sky, haze that takes the colour of the sky behind it, the fire of the crater from below. All of it is reckoned in the
// ride's own metres (the hall may lie any way round), and every stuff is drawn in the shader, sharp however near he comes.
import * as THREE from 'three';
// (uAlt: another sky than the evening's: uSkA at the horizon, uSkB above, uSkC below; uSunK how much of the sun is left)
export const U = { uInv: { value: new THREE.Matrix4() }, uEye: { value: new THREE.Vector3() }, uSun: { value: new THREE.Vector3(0, 1, 0) }, uT: { value: 0 }, uFire: { value: new THREE.Vector4() }, uSea: { value: 0 }, uDark: { value: 0 }, uRed: { value: 0 }, uSpd: { value: 0 }, uAlt: { value: 0 }, uSkA: { value: new THREE.Vector3() }, uSkB: { value: new THREE.Vector3() }, uSkC: { value: new THREE.Vector3() }, uSunK: { value: 1 }, uBang: { value: new THREE.Vector3() }, uHue: { value: new THREE.Vector3(1, 1, 1) } };
export const GL = `
uniform vec3 uEye, uSun; uniform float uT, uSea, uDark, uRed, uSpd; uniform vec3 uBang, uHue, uSkA, uSkB, uSkC; uniform float uAlt, uSunK; uniform vec4 uFire;
float h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 h22(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float ns(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
float fb(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * ns(p); p = p * 2.03 + vec2(17.1, 9.2); a *= 0.5; } return s; }
// cells: distance to the nearest edge, the cell's own number
vec2 cells(vec2 p) { vec2 i = floor(p), f = fract(p); float a = 9.0, b = 9.0, id = 0.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), o = h22(i + g); float d = length(g + o - f); if (d < a) { b = a; a = d; id = h2(i + g + 3.7); } else if (d < b) b = d; } return vec2(b - a, id); }
const vec3 SUN = vec3(3.6, 1.95, 0.92);
vec3 sky(vec3 d) { if (uAlt > 0.5) return (d.y > 0.0 ? mix(uSkA, uSkB, smoothstep(0.0, 0.55, d.y)) : mix(uSkA, uSkC, smoothstep(0.0, -0.45, d.y))) + uBang * 0.12; float s = max(dot(d, uSun), 0.0), y = max(d.y, 0.0); vec3 c = mix(vec3(0.9, 0.36, 0.26), vec3(0.2, 0.13, 0.42), smoothstep(0.0, 0.42, y)); c = mix(c, vec3(0.035, 0.05, 0.2), smoothstep(0.3, 0.95, y)); float w = max(0.0, dot(normalize(vec3(d.x, 0.0, d.z) + 1e-5), normalize(vec3(uSun.x, 0.0, uSun.z)))); c += vec3(1.5, 0.6, 0.16) * pow(w, 3.0) * exp(-y * 5.0) * 0.8; c += vec3(2.2, 1.1, 0.5) * (pow(s, 14.0) * 0.35 + pow(s, 90.0) * 0.9); return c * uHue + uBang * 0.2; }
// what the air does to a colour on its way to his eyes
vec3 air(vec3 c, vec3 p) { vec3 d = p - uEye; float l = length(d); d /= max(l, 1e-3); float k = 1.0 - exp(-l * mix(0.0004, 0.0011, smoothstep(0.35, 0.02, abs(d.y)))); vec3 h = sky(normalize(vec3(d.x, max(abs(d.y) * 0.25, 0.02), d.z))) * 0.8; return mix(c, h, clamp(k, 0.0, 1.0)); }
// sun, sky, fire; sh: how much of the sun gets there; ao: how much of the sky
vec3 lit(vec3 a, vec3 n, vec3 p, float sh, float ao) { float s = max(dot(n, uSun), 0.0) * sh; vec3 L = uFire.xyz - p; float d2 = dot(L, L), f = max(0.0, dot(n, L) / sqrt(d2) * 0.7 + 0.3) * uFire.w / (d2 + 900.0); vec3 amb = mix(vec3(0.17, 0.11, 0.13), vec3(0.3, 0.32, 0.72), n.y * 0.5 + 0.5) * ao; return a * (uBang * 1.3 + uAlt * uSkB * (1.9 + 0.5 * abs(n.x)) + SUN * uSunK * mix(vec3(1.0), vec3(0.62, 0.17, 0.11), uRed) * s + amb * (0.3 + 0.7 * uSunK) * mix(vec3(1.0), vec3(1.5, 0.3, 0.22), uRed) + vec3(3.4, 1.05, 0.2) * f); }`;
// (no pure red anywhere out there, whatever a look does: red that flickers is what makes people ill. tools/ride-flash.py counts it)
export const END = `
  gl_FragColor.rgb *= 1.0 - uDark;
  #include <tonemapping_fragment>
  { float need = gl_FragColor.r * 0.36 - gl_FragColor.g - gl_FragColor.b; if (need > 0.0) gl_FragColor.rgb += vec3(0.0, 0.7, 0.3) * need; }
  #include <colorspace_fragment>`;
// o: { side, blend: 'mix' | 'add', uniforms }
export function stuff(vertex, fragment, o = {}) { return new THREE.ShaderMaterial({ uniforms: { ...U, ...(o.uniforms || {}) }, side: o.side || THREE.FrontSide, transparent: !!o.blend, depthWrite: !o.blend, blending: o.blend === 'add' ? THREE.AdditiveBlending : THREE.NormalBlending, vertexShader: `uniform mat4 uInv; varying vec3 vP, vN; ${vertex}`, fragmentShader: `varying vec3 vP, vN; ${GL} ${fragment}` }); }
// a corner q with its normal n: in the ride's metres, and drawn
export const PLACE = `vec4 w = modelMatrix * vec4(q, 1.0); vP = (uInv * w).xyz; vN = normalize(mat3(uInv) * mat3(modelMatrix) * n); gl_Position = projectionMatrix * viewMatrix * w;`;
// noise for the shapes, reckoned here
export function noise(seed = 1) { const T = new Float32Array(65536); let s = seed * 48271 % 2147483647; for (let i = 0; i < T.length; i++) T[i] = (s = s * 16807 % 2147483647) / 2147483647; const h = (x, y) => T[((x & 255) << 8) | (y & 255)], n = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); return (h(i, j) * (1 - f) + h(i + 1, j) * f) * (1 - g) + (h(i, j + 1) * (1 - f) + h(i + 1, j + 1) * f) * g; }; return { n, fb(x, y, o = 5) { let a = 0.5, v = 0; for (let i = 0; i < o; i++) { v += a * n(x, y); x = x * 2.03 + 11.3; y = y * 2.03 + 5.7; a *= 0.5; } return v; }, ridge(x, y, o = 5) { let a = 0.5, v = 0; for (let i = 0; i < o; i++) { v += a * (1 - Math.abs(2 * n(x, y) - 1)); x = x * 2.07 + 3.1; y = y * 2.07 + 8.3; a *= 0.5; } return v; } }; }
export async function load(name) { const b = await (await fetch(new URL(name, import.meta.url))).arrayBuffer(), v = new DataView(b), nv = v.getUint32(4, true), ni = v.getUint32(8, true), s = v.getFloat32(12, true), g = new THREE.BufferGeometry(), q = 16 + nv * 6, e = q + Math.ceil(nv * 3 / 4) * 4; g.setAttribute('position', new THREE.BufferAttribute(new Int16Array(b, 16, nv * 3), 3, true)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(b, q, nv * 3), 3, true)); g.setIndex(new THREE.BufferAttribute(nv > 65535 ? new Uint32Array(b, e, ni) : new Uint16Array(b, e, ni), 1)); return { g, s }; }
