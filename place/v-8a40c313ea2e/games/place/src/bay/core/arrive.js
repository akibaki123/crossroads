// HE COMES OUT OF THE DARK (Akiman, 1 Jan 2027: "like you open and get hit by light for a moment for a moment reality settles in because the view really is spectacular"). The crack in the black passage opens (src/wayin, town.js) and for a
// moment everything out there is far too bright, as for eyes that come out of a dark stairwell; then what is near stands there, then the town, then the sea and the mountains, last the colours. One smooth swell down, never a flicker; he walks
// and looks as he likes all the time. What it is made of, by KVALITET (the moment and its timing are the same on all three):
//   low   the picture's own exposure, the haze drawn close and let go again, one soft sheet of warm light over it
//   mid   + long soft rays in that light, and dust hanging in it at the door
//   high  + the rays are cast by what is really bright in the picture (the sky, lamps, lava, signs), and four times the dust
// Nothing of it is there when it is over: no mesh is drawn, no picture copied. All of it is drawn once while he is still in the dark (warm), so that nothing is made in the moment itself.
import * as THREE from 'three';
// secs: how long; e: how many times too bright at its height; hold: the part of it that stays at its height (the crack is still opening then: 0.72 s); veil: how much of the sheet; fog: does the haze come close; hear: how dull it sounds at the beginning, Hz
export const KINDS = {
  first: { secs: 4.4, e: 8, hold: 0.13, veil: 1, fog: 1, dust: 1, hear: 260, swell: 1 },
  again: { secs: 1.5, e: 3.2, hold: 0.2, veil: 0.42, fog: 0.35, dust: 0.5, hear: 700, swell: 0 },
  soon: { secs: 0.9, e: 1.6, hold: 0.3, veil: 0.16, fog: 0, dust: 0, hear: 0, swell: 0 },
};
export const SOON = 90;   // s: back in so soon after he went out, it is hardly there
const cl = (v) => Math.max(0, Math.min(1, v)), sm = (v) => { v = cl(v); return v * v * v * (v * (v * 6 - 15) + 10); };
// pure: what it is like t seconds in. e: times the picture's exposure; veil, haze 1..0; clear 0..1: how open his ears are; over
export function arriveAt(kind, t) {
  const K = KINDS[kind]; if (!K || t >= K.secs) return { e: 1, veil: 0, haze: 0, clear: 1, over: true }; const u = cl((t / K.secs - K.hold) / (1 - K.hold));
  return { e: 1 + (K.e - 1) * (1 - sm(Math.min(1, u * 1.12))) ** 2.6, veil: K.veil * (1 - sm(u)) ** 1.5, haze: K.fog * (1 - sm(u * 1.05)) ** 1.2, clear: sm(Math.min(1, u * 1.25)), over: false };
}
export const kindOf = (known, ago) => (!known ? 'first' : ago < SOON ? 'soon' : 'again');
const RAYS = 28, WARM = new THREE.Color(1.0, 0.8, 0.52);

export class Arrive {
  // sun: where the light comes from (a direction); door: [x, y, z] of the opening, yaw: the way out of it; fogged(): false when somebody else has the haze just now (the great wave)
  constructor({ scene, cam, renderer, quality, sun, door, yaw }) {
    Object.assign(this, { scene, cam, renderer, Q: quality, sun, on: false, t: 0, kind: '', last: null }); this.exp = renderer.toneMappingExposure; const high = quality > 1, mid = quality > 0;
    this.u = { uC: { value: new THREE.Vector2() }, uA: { value: 0 }, uG: { value: 0 }, uAsp: { value: 1 }, uT: { value: 0 }, uP: { value: null } };
    const mat = new THREE.ShaderMaterial({ uniforms: this.u, depthTest: false, depthWrite: false, transparent: true, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, toneMapped: false,
      vertexShader: 'varying vec2 vU; void main() { vU = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `varying vec2 vU; uniform vec2 uC; uniform float uA, uG, uAsp, uT; uniform sampler2D uP;
      float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } float n1(float a, float N, float k, float m) { float x = a * N + m, i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(h(vec2(mod(i, N), k)), h(vec2(mod(i + 1.0, N), k)), f); }
      void main() {
        vec2 d = (vU - uC) * vec2(uAsp, 1.0); float r = length(d), near = exp(-r * 0.75), a = atan(d.y, d.x); vec3 warm = vec3(1.0, 0.86, 0.62), c = vec3(0.0);
        float sheet = uA * (0.2 + 0.8 * near) + 1.25 * smoothstep(0.45, 1.0, uA);
        ${mid ? `float q1 = a / 6.2831853 + 0.5, ray = n1(q1, 37.0, 1.0, uT * 0.12) * 0.5 + n1(q1, 83.0, 2.0, -uT * 0.2) * 0.32 + n1(q1, 211.0, 3.0, uT * 0.3) * 0.18; sheet *= 1.0 + (ray - 0.5) * 2.3 * smoothstep(0.0, 0.6, r) * (1.0 - 0.4 * uA);` : ''}
        ${high ? `if (uG > 0.0) { vec2 p = vU * 0.5 + 0.5, s = (uC * 0.5 + 0.5 - p) * 0.62 / float(${RAYS}); p += s * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); float w = 1.0, W = 0.0; for (int i = 0; i < ${RAYS}; i++) { vec2 e = smoothstep(vec2(0.0), vec2(0.03), p) * smoothstep(vec2(0.0), vec2(0.03), 1.0 - p); vec3 q = texture2D(uP, p).rgb; float l = max(q.r, max(q.g, q.b)); c += q * smoothstep(0.62, 1.05, l) * w * e.x * e.y; W += w; w *= 0.93; p += s; } c *= uG / W * vec3(1.0, 0.86, 0.7); }` : ''}
        float k = 1.0 - exp(-1.7 * sheet - 0.9 * sheet * sheet); k += (h(gl_FragCoord.xy + 7.0) - 0.5) / 160.0 * step(0.004, k); gl_FragColor = vec4(mix(warm, vec3(1.0, 0.97, 0.9), k * k) * k + c * (1.0 - k), k);
      }` }); mat.customProgramCacheKey = () => 'arrive' + quality;
    this.sheet = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)), mat); this.sheet.frustumCulled = false; this.over = new THREE.Scene(); this.over.add(this.sheet); this.flat = new THREE.Camera(); this.high = high;
    // the dust: round the opening and out along his way; each grain is brighter the nearer it hangs to the line from his eyes to the light
    if (mid) {
      const N = high ? 720 : 180, P = new Float32Array(N * 3), A = new Float32Array(N); let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647, c = Math.cos(yaw), q = Math.sin(yaw);
      for (let i = 0; i < N; i++) { const x = (R() - 0.5) * 7, z = -0.6 + R() * 7.5; P[i * 3] = door[0] + x * c + z * q; P[i * 3 + 1] = door[1] + 0.2 + R() * 3.6; P[i * 3 + 2] = door[2] - x * q + z * c; A[i] = R(); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aS', new THREE.BufferAttribute(A, 1)); this.d = { uT: { value: 0 }, uA: { value: 0 }, uH: { value: 700 }, uSun: { value: sun } };
      this.dust = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: this.d, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
        vertexShader: 'attribute float aS; uniform float uT, uA, uH; uniform vec3 uSun; varying float vA; void main() { vec3 p = position + vec3(sin(uT * 0.31 + aS * 41.0), sin(uT * 0.23 + aS * 67.0) - uT * 0.06, cos(uT * 0.27 + aS * 53.0)) * 0.16; vec4 q = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * q; float d = max(0.2, -q.z); gl_PointSize = clamp(uH * (0.0035 + 0.008 * aS * aS) / d, 1.0, 26.0); float f = max(0.0, dot(normalize(p - cameraPosition), uSun)); vA = uA * smoothstep(0.25, 0.9, d) * (0.3 + 1.3 * f * f) * (0.55 + 0.45 * sin(uT * (0.6 + aS) + aS * 90.0)); }',
        fragmentShader: 'varying float vA; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vec3(1.0, 0.82, 0.5) * max(0.0, vA) * (0.35 * smoothstep(1.0, 0.0, d) + 0.65 * smoothstep(0.45, 0.0, d)), 1.0); }' })); this.dust.frustumCulled = false; this.dust.material.customProgramCacheKey = () => 'arrive-dust'; this.dust.visible = false; scene.add(this.dust);
    }
  }
  size() { const s = this.renderer.getDrawingBufferSize(this.sz || (this.sz = new THREE.Vector2())); if (this.pic && this.pic.image.width === s.x && this.pic.image.height === s.y) return; if (this.pic) this.pic.dispose(); this.pic = new THREE.FramebufferTexture(s.x, s.y); this.pic.minFilter = this.pic.magFilter = THREE.LinearFilter; this.u.uP.value = this.pic; }
  // once, unseen: its shaders, the picture it copies
  warm() { if (this.dust) this.dust.visible = true; if (this.high) this.size(); this.u.uA.value = this.u.uG.value = 0.001; this.on = true; this.renderer.render(this.scene, this.cam); this.draw(); this.on = false; if (this.dust) this.dust.visible = false; }
  begin(kind, t = 0) { if (!KINDS[kind]) return; if (this.on) this.end(); const f = this.scene.fog; this.on = true; this.kind = kind; this.t = t; if (this.high) this.size(); this.was = f ? { near: f.near, far: f.far, c: f.color.clone() } : null; if (this.dust) this.dust.visible = KINDS[kind].dust > 0; this.frame(0); }
  end() { this.on = false; this.renderer.toneMappingExposure = this.exp; if (this.dust) this.dust.visible = false; const f = this.scene.fog, w = this.was; if (f && w) { f.near = w.near; f.far = w.far; f.color.copy(w.c); } this.was = null; }
  // every picture, before it is drawn. busy: the great wave has the haze's colour
  frame(dt, busy = false) {
    if (!this.on) return; this.t += dt; const q = this.q = arriveAt(this.kind, this.t), f = this.scene.fog, w = this.was; if (q.over) { this.end(); return; }
    this.renderer.toneMappingExposure = this.exp * q.e; if (f && w) { const k = q.haze; f.near = w.near * (1 - k) + 1.5 * k; f.far = w.far * (1 - k) ** 2 + 26 * (1 - (1 - k) ** 2); if (!busy) f.color.copy(w.c).lerp(WARM, 0.75 * k); }
    const u = this.u; u.uA.value = q.veil; u.uG.value = this.high ? 1.35 * q.veil ** 0.33 * (1 - 0.8 * q.veil) : 0; u.uT.value = this.t; u.uAsp.value = this.cam.aspect; if (this.dust) { this.d.uT.value = this.t; this.d.uA.value = KINDS[this.kind].dust * Math.min(1, q.veil * 1.6 / KINDS[this.kind].veil) ; this.d.uH.value = this.renderer.domElement.height; }
  }
  // over the picture, right after it is drawn. The light stands where the sun is, or at the edge of his picture on that side
  draw() {
    if (!this.on) return; const V = this.V || (this.V = new THREE.Vector3()), R = this.renderer, e = this.cam.matrixWorldInverse.elements, s = this.sun; V.set(e[0] * s.x + e[4] * s.y + e[8] * s.z, e[1] * s.x + e[5] * s.y + e[9] * s.z, e[2] * s.x + e[6] * s.y + e[10] * s.z);
    { const h = Math.tan(this.cam.fov * Math.PI / 360), a = Math.atan2(V.x, -V.z), x = Math.max(-1.25, Math.min(1.25, Math.abs(a) < 1.4 ? Math.tan(a) / h / this.cam.aspect : Math.sign(a) * 9)), y = Math.max(-0.9, Math.min(0.9, V.y / Math.max(0.35, Math.hypot(V.x, V.z)) / h)); this.u.uC.value.set(x, y); }
    if (this.high) R.copyFramebufferToTexture(this.pic); const a = R.autoClear; R.autoClear = false; R.render(this.over, this.flat); R.autoClear = a;
  }
}
