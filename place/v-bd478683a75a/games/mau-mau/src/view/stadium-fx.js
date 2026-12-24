// The stadium's fire and light (stadium.js step 5): flares and their smoke in the stands, camera
// flashes, fireworks over the roofs, flame cannons and spark fountains on the pitch edge, and confetti
// over the table. Everything is GPU particles: a particle is written once when it is born (where, how
// fast, how long, what colour) and the vertex shader flies it, so a frame costs one time uniform plus
// whatever is born that frame. Two draws: one glowing (added light), one solid (smoke, confetti).

import * as THREE from 'three';
import { rng, clamp } from './gfx.js';
import { P, CLUBS } from './stadium-bowl.js';

const PI = Math.PI, TAU = PI * 2, WHITE = new THREE.Color(0.8, 0.85, 1), REDD = new THREE.Color(1, 0.22, 0.16);

const VERT = /* glsl */`
  attribute vec4 a0;  // x y z birth
  attribute vec4 a1;  // vx vy vz life
  attribute vec4 a2;  // r g b size
  attribute vec4 a3;  // gravity, drag, grow, kind (0 spark, 1 smoke, 2 confetti, 3 flash, 4 flame)
  uniform float uTime; uniform float uFade;
  varying vec3 vCol; varying float vA; varying vec2 vUv; varying float vKind; varying float vSeed;
  void main(){
    float age = uTime - a0.w, life = a1.w;
    if (age < 0. || age > life) { gl_Position = vec4(2., 2., 2., 1.); return; }
    float f = age / life, kind = a3.w, drag = max(a3.y, 0.001);
    float k = (1. - exp(-drag * age)) / drag;
    vec3 p = a0.xyz + a1.xyz * k;
    p.y -= a3.x * (age - k) / drag;           // gravity with drag (falls at its terminal speed)
    float seed = fract(a0.w * 13.17 + a0.x * 0.71);
    if (kind > 1.5 && kind < 2.5) {           // confetti: flutters down, lies where it lands
      float fl = sin(age * (2.2 + seed * 2.) + seed * 6.28);
      float floorY = length(p.xz) < 0.66 ? 0.752 : 0.02;
      float air = clamp((p.y - floorY) / 0.6, 0., 1.);
      p.x += fl * 0.45 * air; p.z += cos(age * 1.7 + seed * 9.) * 0.35 * air;
      p.y = max(p.y, floorY);
    }
    if (kind > 0.5 && kind < 1.5) { p.x += sin(age * 0.6 + seed * 6.) * age * 0.25; }   // smoke curls
    vec4 mv = modelViewMatrix * vec4(p, 1.);
    float size = a2.w * (1. + a3.z * age);
    vec2 c = position.xy;
    if (kind > 1.5 && kind < 2.5) {           // spin and flip
      float an = age * (3. + seed * 4.) + seed * 6.28, ca = cos(an), sa = sin(an);
      c = vec2(c.x * abs(cos(age * (5. + seed * 5.))) , c.y);
      c = vec2(c.x * ca - c.y * sa, c.x * sa + c.y * ca);
    }
    if (kind > 3.5) size *= 1. - f * 0.6;
    mv.xy += c * size;
    gl_Position = projectionMatrix * mv;
    vUv = position.xy; vKind = kind; vSeed = seed;
    float a;
    if (kind < 0.5) a = pow(1. - f, 1.4);
    else if (kind < 1.5) a = smoothstep(0., 0.12, f) * (1. - f) * 0.85;
    else if (kind < 2.5) a = 1. - smoothstep(0.82, 1., f);
    else if (kind < 3.5) a = 1. - f;
    else a = (1. - f) * smoothstep(0., 0.05, f);
    vA = a * uFade;
    vCol = a2.rgb;
    if (kind > 3.5) vCol = mix(vec3(1., 0.95, 0.7), a2.rgb, smoothstep(0., 0.5, f));  // flame: white-hot, then its colour
  }`;
const FRAG_ADD = /* glsl */`
  varying vec3 vCol; varying float vA; varying vec2 vUv; varying float vKind;
  void main(){
    float r = length(vUv) * 2.;
    if (r > 1.) discard;
    float g = vKind > 2.5 && vKind < 3.5 ? pow(1. - r, 3.) + (1. - smoothstep(0.0, 0.08, abs(vUv.x)) + 1. - smoothstep(0.0, 0.08, abs(vUv.y))) * (1. - r) * 0.6 : pow(1. - r, 1.8);
    gl_FragColor = vec4(vCol * g * vA, 1.);
  }`;
const FRAG_ALPHA = /* glsl */`
  varying vec3 vCol; varying float vA; varying vec2 vUv; varying float vKind; varying float vSeed;
  void main(){
    if (vKind > 1.5) {   // confetti: a solid little square
      gl_FragColor = vec4(vCol, vA);
      #include <colorspace_fragment>
      return;
    }
    float r = length(vUv) * 2.;
    if (r > 1.) discard;
    float n = 0.75 + 0.25 * sin(vUv.x * 9. + vSeed * 20.) * sin(vUv.y * 7. - vSeed * 13.);
    float a = (1. - smoothstep(0.25, 1., r)) * n * vA;
    gl_FragColor = vec4(vCol, a);
    #include <colorspace_fragment>
  }`;

class Particles {
  constructor(root, cap, additive) {
    this.cap = cap; this.head = 0; this.lo = cap; this.hi = -1;
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    this.a = {};
    for (const k of ['a0', 'a1', 'a2', 'a3']) { const at = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); at.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, at); this.a[k] = at; }
    // everything starts dead
    for (let i = 0; i < cap; i++) { this.a.a0.array[i * 4 + 3] = -1e6; this.a.a1.array[i * 4 + 3] = 0; }
    this.A0 = this.a.a0.array; this.A1 = this.a.a1.array; this.A2 = this.a.a2.array; this.A3 = this.a.a3.array;
    g.instanceCount = cap;
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);
    this.uniforms = { uTime: { value: 0 }, uFade: { value: 1 } };
    const m = new THREE.ShaderMaterial({ uniforms: this.uniforms, vertexShader: VERT, fragmentShader: additive ? FRAG_ADD : FRAG_ALPHA, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = additive ? 6 : 5;
    root.add(this.mesh);
  }
  // one particle: p (x y z), v (x y z), life, colour (THREE.Color), size, gravity, drag, grow, kind
  spawn(x, y, z, vx, vy, vz, life, c, size, g, drag, grow, kind) {
    const i = this.head; this.head = (this.head + 1) % this.cap;
    const t = this.uniforms.uTime.value, o = i * 4, A = this.A0, B = this.A1, Cc = this.A2, D = this.A3;
    A[o] = x; A[o + 1] = y; A[o + 2] = z; A[o + 3] = t;
    B[o] = vx; B[o + 1] = vy; B[o + 2] = vz; B[o + 3] = life;
    Cc[o] = c.r; Cc[o + 1] = c.g; Cc[o + 2] = c.b; Cc[o + 3] = size;
    D[o] = g; D[o + 1] = drag; D[o + 2] = grow; D[o + 3] = kind;
    if (i < this.lo) this.lo = i; if (i > this.hi) this.hi = i;
  }
  kill() { const a = this.a.a1.array; for (let i = 0; i < this.cap; i++) a[i * 4 + 3] = 0; this.lo = 0; this.hi = this.cap - 1; }
  flush() {
    if (this.hi < 0) return;
    for (const k in this.a) {
      const at = this.a[k]; at.clearUpdateRanges(); at.addUpdateRange(this.lo * 4, (this.hi - this.lo + 1) * 4); at.needsUpdate = true;
    }
    this.lo = this.cap; this.hi = -1;
  }
}

const FLARE_COLS = [new THREE.Color(1, 0.18, 0.1), new THREE.Color(1, 0.12, 0.35), new THREE.Color(1, 0.4, 0.08)];

export function buildFx(root, crowd) {
  const R = rng(555);
  const add = new Particles(root, 9000, true), alpha = new Particles(root, 5000, false);
  const C = new THREE.Color(), C2 = new THREE.Color();
  const flares = [];     // { x y z t life col }
  const shells = [];     // { x y z vx vy vz fuse kind col }
  const fountains = [];  // { x z t life kind }
  const S = { t: 0, flash: 0, flashCol: new THREE.Color(), confetti: 0, rate: { flashes: 0 } };
  // seats he can see from the table (the far end and the far halves of the sides) for flares and flashes
  const seen = crowd.all.filter((s) => s.z < -18);
  const farLow = crowd.all.filter((s) => s.stand === 'far' && s.tier === 'low' && Math.abs(s.x) > 23.5); // never under the screen: the smoke would cover it
  const sideSeen = crowd.all.filter((s) => (s.stand === 'left' || s.stand === 'right') && s.z < -14);
  const pick = (arr) => arr[Math.floor(R() * arr.length)];

  function lightFlare(where) {
    if (flares.length >= 8) return null;
    const s = where || pick(R() < 0.6 ? farLow : sideSeen);
    const f = { x: s.x, y: s.y + 2.3, z: s.z, t: 0, life: 9 + R() * 6, col: FLARE_COLS[Math.floor(R() * FLARE_COLS.length)], acc: 0, sacc: 0 };
    flares.push(f); return f;
  }
  function burst(x, y, z, kind, col) {
    const n = kind === 'ring' ? 110 : kind === 'willow' ? 150 : 170, sp = kind === 'willow' ? 15 : 21;
    C2.copy(col);
    for (let i = 0; i < n; i++) {
      let dx, dy, dz;
      if (kind === 'ring') { const a = (i / n) * TAU; dx = Math.cos(a); dy = Math.sin(a) * 0.35; dz = Math.sin(a); }
      else { const u = R() * 2 - 1, a = R() * TAU, r = Math.sqrt(1 - u * u); dx = r * Math.cos(a); dy = u; dz = r * Math.sin(a); }
      const v = sp * (0.85 + R() * 0.3);
      if (kind === 'willow') C.setRGB(1, 0.72, 0.3); else C.copy(C2).offsetHSL(0, 0, (R() - 0.5) * 0.15);
      add.spawn(x, y, z, dx * v, dy * v, dz * v, kind === 'willow' ? 3.2 + R() : 1.6 + R() * 0.7, C, kind === 'willow' ? 1.3 : 1.7, kind === 'willow' ? 5 : 7, kind === 'willow' ? 1.6 : 2.1, -0.15, 0);
    }
    // the white core flash and a few crackles later
    add.spawn(x, y, z, 0, 0, 0, 0.25, C.setRGB(1, 1, 0.95), 26, 0, 1, 1, 3);
    S.flash = Math.min(1.2, S.flash + 0.55); S.flashCol.copy(col);
  }
  function launch(x, z, kind, col, h) {
    const y = P.roofY + 1;
    const T = 1.25 + R() * 0.35; // time to the top
    shells.push({ x, y, z, vx: (R() - 0.5) * 3 - x * 0.03, vy: (h - y) / T + 0.5 * 9.8 * T * 0.6, vz: (R() - 0.5) * 3 - z * 0.03, fuse: T, kind, col: col.clone() });
  }
  // low bursts over the pitch, in the strip he sees from the table
  function mine(x, z, col) {
    const T = 0.9, h = 7 + R() * 3;
    shells.push({ x, y: 0.5, z, vx: 0, vy: h / T + 0.5 * 9.8 * T, vz: 0, fuse: T, kind: 'peony', col: col.clone(), small: true });
  }

  const api = {
    add, alpha, flares, S,
    lightFlare,
    flares01: () => flares.length,
    // a burst of camera flashes for a second or two
    flashes(n) { S.rate.flashes = Math.max(S.rate.flashes, n); },
    // fireworks: a volley of n shells from the roofs
    volley(n, hot = 1) {
      for (let i = 0; i < n; i++) {
        const side = R();
        const x = side < 0.5 ? (R() - 0.5) * 60 : (R() < 0.5 ? -1 : 1) * (P.W + 22), z = side < 0.5 ? -(P.L + 22) - R() * 6 : -10 - R() * 40;
        const kinds = ['peony', 'ring', 'willow', 'peony'];
        const col = pick([new THREE.Color(1, 0.25, 0.2), new THREE.Color(0.3, 0.6, 1), new THREE.Color(1, 0.85, 0.3), new THREE.Color(0.4, 1, 0.5), new THREE.Color(1, 0.4, 0.9), new THREE.Color(1, 1, 1)]);
        launch(x, z, kinds[Math.floor(R() * kinds.length)], col, 46 + R() * 22 * hot);
      }
    },
    mines(n) { for (let i = 0; i < n; i++) mine((R() - 0.5) * 50, -P.L + 2 + R() * 18, pick([new THREE.Color(0.3, 0.6, 1), new THREE.Color(1, 1, 1), new THREE.Color(1, 0.8, 0.3)])); },
    // flame cannons along the far boards and spark fountains on the far corners
    cannons(n) { for (let i = 0; i < n; i++) fountains.push({ x: -26 + (52 * (i + 0.5)) / n, z: -(P.L + P.board - 0.6), t: 0, life: 0.9, kind: 'flame' }); },
    fountains(n, life = 4) { for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1; fountains.push({ x: s * (8 + Math.floor(i / 2) * 9), z: -(P.L + P.board - 0.8), t: 0, life, kind: 'gerb' }); } },
    confetti(sec, pitch = false) { S.confetti = Math.max(S.confetti, sec); S.cPitch = pitch; },
    // a goal: the light of the whole bowl jumps in the scorers' colour, and the ball leaves fire behind it (trail)
    goalLight(team) { S.flash = 1.1; S.flashCol.copy(team ? WHITE : REDD); },
    trail(x, y, z, hot, dt) { S.tr = (S.tr || 0) + dt * 90; while (S.tr > 1) { S.tr--; const k = R(); add.spawn(x + (R() - 0.5) * 0.14, y + (R() - 0.5) * 0.14, z + (R() - 0.5) * 0.14, (R() - 0.5) * 0.7, (R() - 0.3) * 0.7, (R() - 0.5) * 0.7, 0.22 + 0.3 * hot * k, C.setRGB(1, 0.35 + 0.45 * k, 0.08 + 0.3 * k * k), 0.55 + 0.55 * hot * (1 - k), 0, 1, -0.6, 0); } },
    kill() { add.kill(); alpha.kill(); shells.length = 0; fountains.length = 0; S.confetti = 0; },
    fade(v) { add.uniforms.uFade.value = v; alpha.uniforms.uFade.value = v; },
    update(dt, ex) {
      S.t += dt; add.uniforms.uTime.value = S.t; alpha.uniforms.uTime.value = S.t;
      // flares: a hot core that flickers, sparks spitting out, thick smoke rising and leaning in the wind
      const fu = crowd.uniforms.uFlares.value;
      for (let i = flares.length - 1; i >= 0; i--) {
        const f = flares[i]; f.t += dt;
        if (f.t > f.life) { flares.splice(i, 1); continue; }
        const life01 = f.t / f.life, k = clamp(f.t * 3, 0, 1) * (1 - clamp((life01 - 0.85) / 0.15, 0, 1));
        // the glow (one short-lived particle a frame: a flicker for free)
        add.spawn(f.x, f.y + (R() - 0.5) * 0.2, f.z, 0, 0, 0, 0.07, C.copy(f.col).multiplyScalar(0.9 + R() * 0.5), (7 + R() * 3) * k, 0, 1, 0, 0);
        add.spawn(f.x, f.y + 1.5, f.z, 0, 0, 0, 0.07, C.copy(f.col).multiplyScalar(0.3), 9 * k, 0, 1, 0, 0);
        add.spawn(f.x, f.y, f.z, 0, 0, 0, 0.06, C.setRGB(1, 0.9, 0.75), 1.8 * k, 0, 1, 0, 0);
        f.acc += dt * 40 * k;
        while (f.acc > 1) { f.acc--; add.spawn(f.x, f.y, f.z, (R() - 0.5) * 5, 1.5 + R() * 4, (R() - 0.5) * 5, 0.5 + R() * 0.5, C.copy(f.col).lerp(C2.setRGB(1, 0.9, 0.6), 0.5), 0.45, 6, 1.2, 0, 0); }
        f.sacc += dt * 4.5 * k;
        while (f.sacc > 1) { f.sacc--; const g = 0.07 + R() * 0.04; alpha.spawn(f.x + (R() - 0.5) * 0.6, f.y + 0.6, f.z + (R() - 0.5) * 0.6, Math.sign(f.x || 1) * (0.5 + R() * 0.5), 2.2 + R() * 1.2, -f.z * 0.003 + (R() - 0.5) * 0.4, 4 + R() * 2, C.setRGB(g + f.col.r * 0.2, g * 0.9 + f.col.g * 0.06, g * 0.7), 1.5 + R() * 0.7, -0.05, 0.3, 0.45, 1); }
      }
      for (let i = 0; i < 8; i++) {
        const f = flares[i];
        if (f) { const k = clamp(f.t * 3, 0, 1) * (1 - clamp((f.t / f.life - 0.85) / 0.15, 0, 1)) * (0.85 + Math.sin(S.t * 31 + i) * 0.1 + Math.sin(S.t * 17.3 + i * 2) * 0.08); fu[i].set(f.x, f.y, f.z, k); }
        else fu[i].w = 0;
      }
      if (flares[0]) crowd.uniforms.uFlareCol.value.copy(flares[0].col);
      // fireworks: trails up, then the burst
      for (let i = shells.length - 1; i >= 0; i--) {
        const s = shells[i];
        s.vy -= 9.8 * 0.6 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; s.fuse -= dt;
        add.spawn(s.x, s.y, s.z, (R() - 0.5) * 0.6, -1, (R() - 0.5) * 0.6, 0.5, C.setRGB(1, 0.75, 0.4), s.small ? 0.5 : 0.9, 1, 1, 0, 0);
        if (s.fuse <= 0) {
          if (s.small) { // a small low burst
            for (let j = 0; j < 110; j++) { const u = R() * 2 - 1, a = R() * TAU, r = Math.sqrt(1 - u * u), v = 11 + R() * 3; add.spawn(s.x, s.y, s.z, r * Math.cos(a) * v, u * v, r * Math.sin(a) * v, 1.1 + R() * 0.6, C.copy(s.col).offsetHSL(0, 0, (R() - 0.5) * 0.2), 1.15, 6, 1.8, -0.2, 0); }
            add.spawn(s.x, s.y, s.z, 0, 0, 0, 0.2, C.setRGB(1, 1, 1), 9, 0, 1, 1, 3); S.flash = Math.min(1.2, S.flash + 0.2); S.flashCol.copy(s.col);
          } else burst(s.x, s.y, s.z, s.kind, s.col);
          shells.splice(i, 1);
        }
      }
      // flame cannons and spark fountains
      for (let i = fountains.length - 1; i >= 0; i--) {
        const f = fountains[i]; f.t += dt;
        if (f.t > f.life) { fountains.splice(i, 1); continue; }
        if (f.kind === 'flame') {
          for (let j = 0; j < 14; j++) add.spawn(f.x + (R() - 0.5) * 0.5, 0.9, f.z + (R() - 0.5) * 0.5, (R() - 0.5) * 1.5, 13 + R() * 6, (R() - 0.5) * 1.5, 0.45 + R() * 0.35, C.setRGB(1, 0.42 + R() * 0.2, 0.08), 1.5 + R() * 1.2, 2, 2.6, 1.4, 4);
          S.flash = Math.min(1.2, S.flash + dt * 2.2); S.flashCol.setRGB(1, 0.55, 0.15);
          if (R() < dt * 3) alpha.spawn(f.x, 3.5, f.z - 1.5, 0, 1.2, -0.6, 2.2, C.setRGB(0.14, 0.12, 0.11), 2.2, -0.1, 0.5, 0.5, 1);
        } else {
          for (let j = 0; j < 9; j++) { const a = R() * TAU, s = R() * 2.2; add.spawn(f.x, 1.0, f.z, Math.cos(a) * s, 10 + R() * 4, Math.sin(a) * s + 0.8, 1.3 + R() * 0.6, C.setRGB(1, 0.85 + R() * 0.15, 0.55 + R() * 0.3), 0.35, 9, 0.6, 0, 0); }
        }
      }
      S.lone = (S.lone ?? 14) - dt; if (S.lone <= 0) { S.lone = 24 + R() * 26; if (flares.length < 3) lightFlare(); }
      // camera flashes in the stands he can see: more the more excited
      const rate = (ex > 0.55 ? (ex - 0.55) * 60 : 0) + S.rate.flashes * 30;
      S.rate.flashes = Math.max(0, S.rate.flashes - dt);
      let nf = rate * dt; while (nf > 0) { if (R() < nf) { const s = pick(seen); add.spawn(s.x + (R() - 0.5) * 0.4, s.y + 2.2, s.z, 0, 0, 0, 0.09, C.setRGB(1, 1, 1), 1.8 + R() * 1.2, 0, 1, 0, 3); } nf -= 1; }
      // confetti over the table (it starts high and flutters down into the picture)
      if (S.confetti > 0) {
        S.confetti -= dt;
        const n = Math.round(dt * 300 + R());
        for (let i = 0; i < n; i++) {
          const a = R() * TAU, r = S.cPitch ? 6.5 + Math.sqrt(R()) * 11 : 0.4 + Math.sqrt(R()) * 9;
          const x = Math.sin(a) * r, z = Math.cos(a) * r - 2.5;
          const hue = [[1, 0.25, 0.25], [1, 0.85, 0.2], [0.3, 0.6, 1], [1, 1, 1], [0.4, 1, 0.5], [1, 0.45, 0.85]][Math.floor(R() * 6)];
          alpha.spawn(x, 2.6 + R() * 4.5, z, (R() - 0.5) * 1, -0.8, (R() - 0.5) * 1, 7 + R() * 4, C.setRGB(hue[0], hue[1], hue[2]), 0.07 + R() * 0.035, 1.7, 1.5, 0, 2);
        }
      }
      // the bowl lit by the bursts
      S.flash = Math.max(0, S.flash - dt * 2.6);
      crowd.uniforms.uFlash.value.set(S.flashCol.r, S.flashCol.g, S.flashCol.b, S.flash);
      add.flush(); alpha.flush();
    },
  };
  return api;
}
