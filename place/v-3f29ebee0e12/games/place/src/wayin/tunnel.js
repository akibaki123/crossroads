// HIS OWN WAY THROUGH THE DARK (town.js calls it): it shuts behind him, then rock and ice close by on both sides and one crack of light ahead. The rock goes on for ever; how far off the crack is comes from the loading (`far(k)`), so a slow
// loading is a longer way and never a stop. When the town is there and he comes to the crack, the town's page is cut to the crack's own outline and grows with it (`clip`), until there is nothing else.
import * as THREE from 'three';
import { WALK } from '../walk.js';
import { into, wrap } from '../plan.js';
import { ROCK, rockGeometry, rockMat, light, crackEnd, crackAt, sight } from './cave.js';
export const DARK = {
  IN: 1.9,                          // m from the opening: from here on, walking in, it shuts behind him
  JAW: 1.0, SHUT: 0.85, OPEN: 0.75, HOLD: 0.32,   // m from the opening, where the rock comes together; s it takes; s to open again on the way back, after so long in the dark
  NEAR: 4.2, MORE: 8, STEP: 1.2,    // m to the crack once the town is ready; how many more at the very beginning of the loading; it always starts so much farther than it may come
  DOOR: 1.6, THROUGH: 0.72,         // m before the crack he goes through by himself; s
  HASTE: 2,                         // the crack comes so much faster than his steps while it is still far and the town is ready
  EYE: 1.55, ROOM: 0.08,            // m; how far he can go to the side
};
export const far = (k) => (k >= 1 ? DARK.NEAR : DARK.NEAR + 0.6 + DARK.MORE * (1 - k));
const S = (k) => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };
// the way itself, pure (the check walks it): d m to the crack, z how far he has come
export class Way {
  constructor(k, v = 0) { this.d = far(k) + (k >= 1 ? 0 : DARK.STEP); this.v = v; this.ready = k >= 1; }
  // go: m/s toward the crack (less than 0: back). -> true when he is at it and the town is ready
  step(dt, go, k) { this.ready = k >= 1; const least = this.ready ? DARK.DOOR : far(k), m = go * dt; if (m > 0) this.d = Math.max(Math.min(this.d, least), this.d - m * (this.ready && this.d > DARK.NEAR ? 1 + DARK.HASTE : 1)); else this.d = Math.min(DARK.NEAR + DARK.MORE + 2, this.d - m); return this.ready && m > 0 && this.d <= DARK.DOOR + 1e-6; }
}
export class Tunnel {
  constructor(r, renderer, sound) {
    this.r = r; this.gl = renderer; this.snd = sound; this.on = false; this.jaw = null; const U = this.U = light(), sc = this.scene = new THREE.Scene(), g = this.g = new THREE.Group(); g.position.set(r.x, r.y, r.z); g.rotation.y = r.yaw; g.updateMatrixWorld(true); const m = rockMat(U); U.uIn.value.copy(g.matrixWorld).invert(); sc.add(g);
    const geo = rockGeometry(); this.rock = [0, 1, 2, 3].map(() => { const q = new THREE.Mesh(geo, m); q.frustumCulled = false; g.add(q); return q; }); this.end = crackEnd(U); g.add(this.end.g);
    // the two halves that come together behind him: rough edges that fit into each other
    this.jaws = [-1, 1].map((s) => { const P = [], n = 12; for (let i = 0; i <= n; i++) { const y = i / n * 2.4 - 0.05, e = 0.09 * Math.sin(i * 2.1) + 0.05 * Math.sin(i * 5.3 + 1), z = 0.05 * Math.sin(i * 3.7); P.push([e, y, z]); } const pos = [], idx = []; P.forEach(([e, y, z]) => { pos.push(e, y, z, s * 0.8, y, -0.06, e, y, 0.35); }); for (let i = 0; i < n; i++) { const a = i * 3; idx.push(a, a + 1, a + 3, a + 1, a + 4, a + 3, a, a + 3, a + 2, a + 2, a + 3, a + 5); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setIndex(idx); const j = new THREE.Mesh(q, m); j.frustumCulled = false; j.position.z = -DARK.JAW; g.add(j); return j; });
    // splinters of ice in the air: they hang still, he goes through them; and his breath
    { const n = 150, P = new Float32Array(n * 3), A = new Float32Array(n), R = Math.random; for (let i = 0; i < n; i++) { P[i * 3] = (R() - 0.5) * 0.8; P[i * 3 + 1] = 0.15 + R() * 1.9; P[i * 3 + 2] = R() * 5; A[i] = R(); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(P, 3)); q.setAttribute('aS', new THREE.BufferAttribute(A, 1)); this.D = { uZ: { value: 0 }, uT: { value: 0 }, uH: { value: 800 }, uI: { value: 1 } }; this.dust = new THREE.Points(q, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: this.D, vertexShader: 'attribute float aS; uniform float uZ, uT, uH, uI; varying float vA; void main() { vec3 p = position; float a = mod(p.z + uZ, 5.0); p.z = uZ - a; p.x += 0.03 * sin(uT * 0.7 + aS * 40.0); p.y += 0.04 * sin(uT * 0.5 + aS * 70.0); vec4 q = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * q; float d = max(0.12, -q.z); gl_PointSize = clamp(uH * (0.0022 + 0.003 * aS) / d, 1.0, 9.0); vA = uI * smoothstep(0.15, 0.5, d) * smoothstep(5.0, 3.0, a) * (0.4 + 0.6 * sin(uT * (1.0 + aS * 2.0) + aS * 90.0)) ; }', fragmentShader: 'varying float vA; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vec3(0.35, 0.65, 1.0) * max(0.0, vA) * smoothstep(1.0, 0.2, d) * 0.5, 1.0);\n#include <colorspace_fragment>\n}' })); this.dust.frustumCulled = false; this.dust.material.customProgramCacheKey = () => 'wayin-dust'; g.add(this.dust); }
    this.puff = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: { uA: { value: 0 }, uS: { value: 0 } }, vertexShader: 'varying vec2 vU; void main() { vU = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `varying vec2 vU; uniform float uA, uS; float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); } void main() { float d = length(vU), k = n(vU * 2.2 + uS) * 0.65 + n(vU * 5.0 - uS) * 0.35; float a = smoothstep(1.0, 0.0, d + (k - 0.5) * 0.5) * (0.45 + 0.55 * k) * uA; gl_FragColor = vec4(vec3(0.16, 0.27, 0.46), a);\n#include <colorspace_fragment>\n}` })); this.puff.renderOrder = 8; this.puff.material.customProgramCacheKey = () => 'wayin-puff'; g.add(this.puff);
    this.e = { x: 0, y: DARK.EYE, z: 0, yaw: 0, pitch: 0, roll: 0, fov: 64 }; this.T = 0;
  }
  warm(cam) { if (this.warmed) return; this.warmed = true; this.end.set(0.035, 1); try { this.gl.compile(this.scene, cam); } catch { /* it is made when it is drawn */ } }
  // he is past the point: eye: his eyes in the house; walk: his legs
  start(eye, walk, k) {
    const r = this.r, p = into(r, eye.x, eye.z), c = Math.cos(r.yaw), s = Math.sin(r.yaw); this.on = true; this.through = 0; this.t = 0; this.shut = false; this.walked = 0; this.half = 0; this.jolt = 0; this.puffAt = 1.6; this.pT = 9; this.way = new Way(k); this.x = p[0]; this.z = p[1]; this.eyeH = eye.y - r.y; this.vx = walk.vx * c - walk.vz * s; this.vz = walk.vx * s + walk.vz * c; this.snd.grind(DARK.SHUT);
  }
  // keys: { f, r, hurry }; k: how far the town is made, 0..1. -> 'door' in the step in which he comes to the crack and may go through
  step(dt, keys, walk, k) {
    const T = (this.T += dt), e = this.e; this.t += dt; if (!this.shut && this.t >= DARK.SHUT) { this.shut = true; this.jolt = 1; this.snd.thud(); } this.jolt *= Math.exp(-dt * 5.5); const yaw = wrap(walk.yaw - this.r.yaw), s = Math.sin(yaw), c = Math.cos(yaw); let out = '';
    if (this.through) { // by himself, straight through it, no slower than he came
      this.through = Math.min(1, this.through + dt / DARK.THROUGH); const v = (DARK.DOOR - 0.3) / DARK.THROUGH; this.way.d = DARK.DOOR - (DARK.DOOR - 0.3) * this.through; this.vz = -v; this.vx = 0; this.x *= Math.exp(-dt * 6);
    } else {
      let mx = s * keys.f - c * keys.r, mz = c * keys.f + s * keys.r; const l = Math.hypot(mx, mz), top = keys.hurry && keys.f > 0 ? WALK.fast : WALK.slow * (keys.f < 0 ? 0.8 : 1), a = 1 - Math.exp(-dt * (l > 0.01 ? WALK.up : WALK.down)); if (l > 1) { mx /= l; mz /= l; } this.vx += (mx * top - this.vx) * a; this.vz += (mz * top - this.vz) * a;
      this.x += this.vx * dt; if (Math.abs(this.x) > DARK.ROOM) { this.x = Math.sign(this.x) * DARK.ROOM; this.vx = 0; } if (this.way.step(dt, -this.vz, k) && c < -0.5) out = 'door';
    }
    this.z += this.vz * dt; const v = Math.hypot(this.vx, this.vz); if (v < 0.03 && !keys.f && !keys.r) this.vz = this.vx = 0; this.v = v; this.walked += v * dt; { const n = Math.floor(this.walked / (0.7 + 0.12 * v)); if (n !== this.half) { this.half = n; this.snd.step(v); } }
    const d = this.way.d, u = this.through, near = S(1 - (d - DARK.DOOR) / (DARK.NEAR - DARK.DOOR)); this.w = 0.035 + (this.way.ready ? 0.16 * near : 0) + 0.85 * u * u; const zc = this.zc = this.z - sight(d), I = 1 + 0.7 * near; this.end.g.position.z = zc; this.end.set(this.w, I, S(u / 0.7)); this.snd.frame(S(1 - (d - DARK.DOOR) / (far(0) - DARK.DOOR)));
    const gap = this.shut ? 0 : 1 - (this.t / DARK.SHUT) ** 1.7; this.gap = gap; this.setJaws(gap); const i0 = Math.floor(-this.z / ROCK.P); this.rock.forEach((q, i) => { q.position.z = -(i0 - 1 + i) * ROCK.P; q.visible = q.position.z <= 0 && q.position.z > zc - 0.2; }); this.dust.visible = this.puff.visible = this.end.g.visible = true;
    // the eyes: a little with every step, colder and closer than upstairs
    const ph = this.walked / (0.7 + 0.12 * v) * Math.PI, b = Math.min(1, v / 1.5), j = this.jolt; this.eyeH += (DARK.EYE - this.eyeH) * (1 - Math.exp(-dt * 6)); e.x = this.x + 0.012 * b * Math.sin(ph); e.y = this.eyeH + 0.02 * b * Math.abs(Math.sin(ph)) - 0.012 * b + 0.02 * j * Math.sin(T * 71); e.z = this.z; e.yaw = walk.yaw + 0.006 * j * Math.sin(T * 49); e.pitch = walk.pitch + 0.012 * j * Math.sin(T * 67); e.roll = 0.004 * b * Math.sin(ph) + 0.01 * j * Math.sin(T * 43); e.fov = 64 + Math.min(1.3, Math.max(0, v - 1.7)) * 3;
    const U = this.U; U.uE.value.set(e.x, e.y, e.z); U.uC.value.set(zc, this.w, I * (1 + 1.6 * S(u / 0.5))); U.uWarm.value = S(u / 0.6); U.uB.value.set(-DARK.JAW + 0.2, gap); U.uDeep.value = S(this.t / 0.9); this.D.uZ.value = e.z; this.D.uT.value = T; this.D.uH.value = innerHeight * this.gl.getPixelRatio(); this.D.uI.value = 0.5 + near;
    if (this.t > this.puffAt) { this.puffAt = this.t + 2.7 - 0.4 * b; this.pT = 0; this.snd.breath(); } this.pT += dt; { const q = this.pT / 1.5, P = this.puff; P.visible = q < 1; if (q < 1) { const f = 0.45 + 0.2 * q, ce = Math.cos(e.pitch); P.position.set(e.x + s * ce * f, e.y - 0.17 + 0.09 * q + Math.sin(e.pitch) * f, e.z + c * ce * f); P.rotation.set(e.pitch, yaw + Math.PI, 0, 'YXZ'); P.scale.setScalar(0.14 + 0.42 * q); P.material.uniforms.uA.value = 0.22 * Math.sin(Math.PI * q ** 0.6); P.material.uniforms.uS.value = this.half * 0.37; } }
    return out;
  }
  setJaws(gap) { this.jaws.forEach((q, i) => { q.visible = gap < 1; q.position.x = (i ? 1 : -1) * 0.62 * gap; }); }
  // the way back: it opens before him, over the house's own picture. t: s since he stands there; -> false when it is open
  opening(dt) { if (this.jaw == null) return false; const was = this.jaw; this.jaw += dt; const u = (this.jaw - DARK.HOLD) / DARK.OPEN; if (was < DARK.HOLD && this.jaw >= DARK.HOLD) this.snd.grind(DARK.OPEN, true); this.setJaws(S(u)); for (const q of [...this.rock, this.end.g, this.dust, this.puff]) q.visible = false; this.U.uB.value.set(0.6, 0.4); this.U.uNear.value = 0; if (u >= 1) { this.jaw = null; this.U.uNear.value = 1; this.snd.stop(0.8); return false; } return true; }
  // eyes in the house's metres
  eyes() { const { r, e } = this, c = Math.cos(r.yaw), s = Math.sin(r.yaw); return { ...e, x: r.x + e.x * c + e.z * s, y: r.y + e.y, z: r.z - e.x * s + e.z * c }; }
  draw(cam, over, among) { /* over: over the picture of the house; among: between its walls */ const g = this.gl, a = g.autoClear; g.autoClear = !over; if (over && !among) g.clearDepth(); g.render(this.scene, cam); g.autoClear = a; }
  // the outline of the crack on his screen, for the town's page
  clip(cam) {
    const V = new THREE.Vector3(), L = crackAt(this.w), zc = this.zc, pt = (x, y) => { V.set(x, y, zc).applyMatrix4(this.g.matrixWorld).applyMatrix4(cam.matrixWorldInverse); const z = Math.max(0.04, -V.z), h = Math.tan(cam.fov * Math.PI / 360); let X = V.x / z / h / cam.aspect, Y = V.y / z / h; const o = S((this.through - 0.72) / 0.28) * 3; X += Math.sign(x) * o; Y += (y > 1 ? 1 : -1) * o * Math.abs(y - 1); return `${((X + 1) * 50).toFixed(2)}% ${((1 - Y) * 50).toFixed(2)}%`; };
    return `polygon(${[...L.map(([a, , y]) => pt(a, y)), ...L.slice().reverse().map(([, b, y]) => pt(b, y))].join(',')})`;
  }
}
