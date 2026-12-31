// A CLOWN'S HEAD, A THING OF ITS OWN: it hangs on nothing. It can turn, look, be frightened, be hidden, or be put anywhere in the house: `put(parent, x, y, z, yaw, light)` stands it there and takes the light of that place; the booth goes on without it.
// const h = new Head('buca', mat)   mat: the room's material (its lamps show in the glass and the wet teeth)
//   h.yaw nod tilt open lid eyes fear air tint .. set what is to be seen, then h.show(dt)
import * as THREE from 'three';
import { shape, paint, LOOKS, EYE } from './face.js';
import { HEAD } from './rule.js';
import { LAMPS } from '../../../../kit/mat.js';
const V3 = THREE.Vector3, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const VERT = `attribute vec3 aP, color; varying vec3 vC, vP, vN; varying vec2 vUv; varying float vG; uniform float uJaw; uniform vec2 uEye[2]; uniform vec4 uLid;
vec3 rx(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(p.x, p.y * c - p.z * s, p.y * s + p.z * c); } vec3 ry(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c); }
void main() { vC = color; vUv = uv; vG = aP.z; vec3 p = position, n = normal; int k = int(aP.x + 0.5);
  if (k == 0) { float w = aP.y, a = 0.44 * uJaw; vec3 h = vec3(0.0, -0.012, -0.025), q = rx(p - h, a) + h + vec3(0.0, -0.078, 0.004) * uJaw; p = mix(p, q, w); p.x *= 1.0 - 0.1 * uJaw * w * smoothstep(0.02, 0.1, abs(p.x)); n = normalize(mix(n, rx(n, a), w)); }
  else { int i = (k - 1) - ((k - 1) / 2) * 2; vec3 e = vec3(i == 0 ? -${EYE.x} : ${EYE.x}, ${EYE.y}, ${EYE.z}); vec2 q = i == 0 ? uEye[0] : uEye[1]; p -= e; if (k < 3) { p = ry(rx(p, -q.y), q.x); n = ry(rx(n, -q.y), q.x); } else { float a = k < 5 ? (i == 0 ? uLid.x : uLid.y) : (i == 0 ? uLid.z : uLid.w); p = rx(p, a); n = rx(n, a); } p += e; }
  vec4 w = modelMatrix * vec4(p, 1.0); vP = w.xyz; vN = normalize(mat3(modelMatrix) * n); gl_Position = projectionMatrix * viewMatrix * w; }`;
// uAmb: the light of the place from six sides; uFoot: the little lamps before the heads (x y z, how strong)
const LIGHT = `uniform vec3 uAmb[6]; uniform vec4 uFoot; uniform vec3 uFootC; uniform vec4 uL[${LAMPS}]; uniform vec3 uLc[${LAMPS}]; uniform float uDim;
vec3 lit(vec3 n) { vec3 a = n * n, l = a.x * (n.x > 0.0 ? uAmb[0] : uAmb[1]) + a.y * (n.y > 0.0 ? uAmb[2] : uAmb[3]) + a.z * (n.z > 0.0 ? uAmb[4] : uAmb[5]); vec3 q = uFoot.xyz - vP; float d2 = dot(q, q); return l + uFootC * uFoot.w * max(0.0, dot(q, n) / sqrt(d2) * 0.85 + 0.15) / (0.35 + d2 * 9.0); }
vec3 lamps(vec3 n, float gl) { vec3 V = normalize(cameraPosition - vP), R = reflect(-V, n); float fr = 0.05 + 0.75 * pow(1.0 - clamp(dot(n, V), 0.0, 1.0), 4.0), ro = 0.04 + 0.34 * (1.0 - gl); vec3 s = vec3(0.0); for (int i = 0; i < ${LAMPS}; i++) { vec3 L = uL[i].xyz - vP; float t = dot(L, R); if (t <= 0.0) continue; vec3 q = L - R * t; float w = uL[i].w + ro * t, d = dot(q, q) / (w * w); s += uLc[i] * uL[i].w * uL[i].w / (w * w) / (1.0 + d * d * 2.0); } { vec3 L = uFoot.xyz - vP; float t = dot(L, R); vec3 q = L - R * t; float w = 0.03 + ro * max(t, 0.0), d = dot(q, q) / (w * w); if (t > 0.0) s += uFootC * uFoot.w * 0.6 * 0.0016 / (w * w) / (1.0 + d * d * 2.0); } return s * fr * gl; }`;
const FRAG = `varying vec3 vC, vP, vN; varying vec2 vUv; varying float vG; uniform sampler2D uMap; ${LIGHT} uniform vec3 uTint;
#include <common>
void main() { vec4 t = texture2D(uMap, vUv); vec3 n = normalize(vN), c = vC * t.rgb * uTint; float h = dot(t.rgb, vec3(0.33));
  if (vG < 0.6) { vec3 dx = dFdx(vP), dy = dFdy(vP); float hx = dFdx(h), hy = dFdy(h); vec3 a = cross(dy, n), b = cross(n, dx); float D = dot(dx, a); n = normalize(abs(D) * n - 0.0022 * sign(D) * (hx * a + hy * b) + 1e-9 * n); }   // (the cracks are deep, the chips have an edge)
  float gl = vG * (0.55 + 0.6 * h); vec3 o = c * lit(n) + lamps(n, clamp(gl, 0.0, 1.0)) * (vG > 0.9 ? 2.2 : 1.0); gl_FragColor = vec4(o * uDim, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
// the rubber: see-through where it is thin, dark round its edge, a shine that slides
const BVERT = `varying vec3 vP, vN; varying float vY; uniform vec2 uWob; void main() { vec3 p = position; vY = p.y; p.xz += uWob * p.y * p.y; vec4 w = modelMatrix * vec4(p, 1.0); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`;
const BFRAG = `varying vec3 vP, vN; varying float vY; ${LIGHT} uniform vec3 uCol; uniform float uFull;
#include <common>
void main() { vec3 n = normalize(vN), V = normalize(cameraPosition - vP); float e = 1.0 - clamp(dot(n, V), 0.0, 1.0); vec3 c = mix(uCol, mix(uCol, vec3(1.0, 0.86, 0.8), 0.5), uFull * (1.0 - e)) * mix(1.0, 0.5, e * e); vec3 back = lit(-n) * 0.5; vec3 o = c * (lit(n) + back * (0.3 + 0.7 * uFull)) + lamps(n, 0.9) * 2.0; gl_FragColor = vec4(o * uDim, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const GEO = new Map(); let BALLOON = null;
const balloon = () => { if (BALLOON) return BALLOON; const pts = [[0.0, 0.0], [0.07, 0.0], [0.09, 0.03], [0.06, 0.07]]; for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI, y = 1.06 - Math.cos(a), r = Math.sin(a) * (1 - 0.13 * Math.max(0, Math.cos(a))); pts.push([Math.max(i < 14 ? 0.07 : 0, r), 0.08 + y]); } BALLOON = new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), 18); BALLOON.userData.tris = BALLOON.index.count / 3; return BALLOON; };
export const sizeOf = (n) => (n <= 0 ? 0 : 0.036 + 0.098 * (1 - Math.exp(-(n - 0.4) / 4.6)));                              // half as wide as it is with n balls in it, m
export class Head {
  constructor(id, mat) {
    this.id = id; this.L = LOOKS[id]; let g = GEO.get(id); if (!g) { const c = paint(id), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; GEO.set(id, (g = { g: shape(id), t })); }
    const M = mat.uniforms, amb = Array.from({ length: 6 }, () => new V3(0.3, 0.25, 0.3)), own = { uAmb: { value: amb }, uFoot: { value: new THREE.Vector4(0, 0, 0, 0) }, uFootC: { value: new V3(1, 0.62, 0.32) }, uL: M.uL, uLc: M.uLc, uDim: M.uDim }; this.amb = amb; this.u = { ...own, uMap: { value: g.t }, uJaw: { value: 0 }, uEye: { value: [new THREE.Vector2(), new THREE.Vector2()] }, uLid: { value: new THREE.Vector4() }, uTint: { value: new V3(1, 1, 1) } };
    this.obj = new THREE.Group(); this.obj.rotation.order = 'YXZ'; this.mesh = new THREE.Mesh(g.g, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: this.u })); this.obj.add(this.mesh); this.mesh.scale.set(this.L.sx, 1, 1);
    this.bu = { ...own, uCol: { value: new THREE.Color(this.L.balloon) }, uFull: { value: 0 }, uWob: { value: new THREE.Vector2() } }; this.rubber = new THREE.Mesh(balloon(), new THREE.ShaderMaterial({ vertexShader: BVERT, fragmentShader: BFRAG, uniforms: this.bu })); this.rubber.position.y = HEAD.b + 0.036; this.rubber.frustumCulled = false; this.rubber.visible = false; this.obj.add(this.rubber);
    this.yaw = this.nod = this.tilt = this.open = this.fear = this.size = this.sv = 0; this.look = [0, 0]; this.lid = this.L.lid; this.blink = 0; this.shut = [0, 0]; this.jerk = [0, 0, 0]; this.on = true; this.home = { x: 0, y: 0, z: 0, yaw: 0 };
  }
  get tris() { return GEO.get(this.id).g.userData.tris + BALLOON.userData.tris; }
  // it stands at x y z of the house, its straight ahead `yaw`; light: kit.light of the room it is in (rooms' build.js), foot: [x y z, how strong] or nothing
  put(parent, x, y, z, yaw, light, foot = null) { if (this.obj.parent !== parent) parent.add(this.obj); Object.assign(this.home, { x, y, z, yaw }); if (light) { const o = [0, 0, 0]; [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].forEach((n, i) => { light(x + n[0] * 0.2, y + n[1] * 0.26, z + n[2] * 0.2, ...n, o); this.amb[i].set(...o); }); } if (foot) this.u.uFoot.value.set(...foot); else this.u.uFoot.value.w = 0; return this; }
  hide(k = true) { this.on = !k; this.obj.visible = this.on; return this; }
  // to: the size the balloon goes to (it wobbles there)
  show(dt, to = 0) {
    const h = this.home, J = this.jerk, f = this.fear, n = Math.max(1, Math.ceil(Math.min(dt, 0.1) / 0.01)), s = Math.min(dt, 0.1) / n; for (let i = 0; i < n; i++) { this.sv += ((to - this.size) * 260 - this.sv * 13) * s; this.size += this.sv * s; } if (to === 0 && this.size < 0.012) this.size = this.sv = 0;
    this.obj.position.set(h.x + J[0], h.y + J[1], h.z + J[2]); this.obj.rotation.set(this.nod, h.yaw + this.yaw, this.tilt); this.u.uJaw.value = clamp(this.open, -0.06, 1.1);
    for (const i of [0, 1]) this.u.uEye.value[i].set(clamp(this.look[0], -0.75, 0.75), clamp(this.look[1], -0.5, 0.5)); const b = Math.max(this.blink, 0), up = -0.5 + this.lid * 1.3 - f * 0.55 - this.look[1] * 0.4, lo = 0.62 + f * 0.16; this.u.uLid.value.set(up + (0.62 - up) * Math.max(b, this.shut[0]), up + (0.62 - up) * Math.max(b, this.shut[1]), lo - 0.25 * b, lo - 0.25 * b);
    const z = this.size; this.rubber.visible = z > 0.004; if (this.rubber.visible) { this.rubber.scale.set(z, z * 1.12, z); this.bu.uFull.value = clamp((z - 0.05) / 0.09, 0, 1); }
  }
}
