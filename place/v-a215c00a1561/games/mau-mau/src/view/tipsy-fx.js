// The picture drunk and high, in one pass over the finished frame (the improvement round, 22 Dec). tipsy.js says what he feels (one set of numbers,
// P below: all of them 0 or 1 is the picture as it is); this draws it. Nothing here knows about glasses or hits.
//
// How: the frame is drawn as always (same materials, same antialiasing, nothing compiled again), then copied once from the screen into a texture and
// drawn back through one shader. Sober none of it runs. What it costs with everything on, at 1920x1080 (2.07 M pixels; PASSES counts it live):
//   the copy, whole                                        1.0 write, 1 read a pixel
//   soft: a small blurred copy, 320x180, 3 passes          0.08 writes, 0.9 reads a pixel (whatever the screen's size)
//   history (only the wild layer): half size, 1 pass       0.25 writes, 0.5 reads
//   the picture: 1 pass, at most 13 reads (each effect that is off skips its own)   1.0 write
// about 15.5 reads and 2.4 writes a pixel at the very worst: some 32 M reads; a GTX 1650 does about 90 G bilinear reads a second on paper, 30 G in practice: ~1.1 ms.
// KVALITET NIZAK never comes here: tipsy.js draws its own version with overlays and the browser's filter, no copies of the frame.
import * as THREE from 'three';
import { Q } from './mats.js';

// the numbers of a picture (tipsy.js fills them each frame)
export function still() {
  return {
    bulge: 0, swirl: 0,                   // a fish-eye (0.3: faces loom); the middle turned back against the head's roll (rad)
    swim: 0, melt: 0, wave: 0,            // the edges: slow liquid, dripping down, under water (parts of the screen's height)
    dbl: [0, 0, 0], dblRot: 0,            // the second picture: how far off (screen widths, heights), how solid (0..0.5), how tilted
    chroma: 0, smear: 0,                  // colours pulled apart at the edges; the edges dragged toward the middle
    bloom: 0, bloomCol: [1, 0.8, 0.5], soft: 0,   // lights bleed; the edges out of focus
    tint: [1, 1, 1], shade: [0, 0, 0], sat: 1, con: 1, bri: 1, rain: 0, rainAt: 0,   // the colours; shade: added to the darks; rain: hues drifting over the edges
    glow: 0, glowCol: [1, 0.8, 0.5], rise: 0, riseAt: 0,                 // light in the middle; a warm wave going up his throat (0..1 of the way)
    vig: 0, vigCol: [0, 0, 0], tun: 0, tunAt: [0.5, 0.5],                // dark edges; the tunnel (0 open, 1 shut)
    lidT: 0, lidB: 0, lidTilt: 0,                                      // how far each lid is down (1: to the middle)
    smoke: 0, caus: 0, trail: 0, keep: 0, stick: 0, echo: 0, echoRot: 0, // smoke at the edges; light through water; the ghosts of what moves; how long they stay (s); caught in steps, not smeared; the echo tunnel
    hand: [0.5, 0.5], hand2: [0, 0, 0],                                   // his hand on the screen; the second hand: off by, how solid
  };
}
const C0 = [0.5, 0.56], sm = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
// where the picture at screen place (u, v) (0..1, up) comes from: the shader's own bend, so his mouse points at what he sees there
export function bend(P, u, v, asp, out) {
  let x = (u - C0[0]) * asp, y = v - C0[1]; const r2 = x * x + y * y, m = sm(0.12, 0.46, v), R2 = asp * asp * 0.25 + 0.32;
  const k = 1 + m * ((1 + P.bulge * r2) / (1 + P.bulge * R2) - 1); x *= k; y *= k;
  const a = P.swirl * m * (1 - sm(0.12, 0.95, Math.sqrt(r2))), c = Math.cos(a), s = Math.sin(a);
  out[0] = C0[0] + (x * c - y * s) / asp; out[1] = C0[1] + x * s + y * c; return out;
}

const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const COMMON = 'precision highp float; varying vec2 vUv;';
const DOWN = COMMON + 'uniform sampler2D tA; uniform vec2 px; void main() { vec3 c = vec3(0.0); for (int i = 0; i < 4; i++) for (int j = 0; j < 4; j++) c += texture2D(tA, vUv + (vec2(float(i), float(j)) - 1.5) * px * 0.25).rgb; gl_FragColor = vec4(c / 16.0, 1.0); }';
const BLUR = COMMON + `uniform sampler2D tA; uniform vec2 px; void main() { vec3 c = texture2D(tA, vUv).rgb * 0.2;
  c += (texture2D(tA, vUv + px * 1.4).rgb + texture2D(tA, vUv - px * 1.4).rgb) * 0.17; c += (texture2D(tA, vUv + px * 3.3).rgb + texture2D(tA, vUv - px * 3.3).rgb) * 0.12;
  c += (texture2D(tA, vUv + px * 5.3).rgb + texture2D(tA, vUv - px * 5.3).rgb) * 0.07; c += (texture2D(tA, vUv + px * 7.4).rgb + texture2D(tA, vUv - px * 7.4).rgb) * 0.04; gl_FragColor = vec4(c, 1.0); }`;
// the history: what was there, a little further out each time (the echo tunnel), and what is there now
const HIST = COMMON + `uniform sampler2D tA, tB; uniform float keep, zoom, rot, asp; void main() { vec2 d = (vUv - vec2(0.5, 0.56)) * vec2(asp, 1.0); float c = cos(rot), s = sin(rot); d = vec2(d.x * c - d.y * s, d.x * s + d.y * c) * zoom;
  gl_FragColor = vec4(mix(texture2D(tA, vUv).rgb, texture2D(tB, vec2(0.5, 0.56) + d / vec2(asp, 1.0)).rgb, keep), 1.0); }`;
const MAIN = COMMON + `
uniform sampler2D tA, tSoft, tHist, tNoise; uniform float asp, T, bulge, swirl, swim, melt, wave, dblRot, chroma, smear, bloom, soft, sat, con, bri, rain, rainAt, glow, rise, riseAt, vig, tun, lidT, lidB, lidTilt, smoke, caus, trail, echo;
uniform vec3 dbl, bloomCol, tint, shade, glowCol, vigCol, hand2; uniform vec2 tunAt, hand;
float lum(vec3 c) { return dot(c, vec3(0.3, 0.59, 0.11)); }
vec3 hue(float h) { return clamp(abs(fract(h + vec3(0.0, 0.667, 0.333)) * 6.0 - 3.0) - 1.0, 0.0, 1.0); }
vec2 bend(vec2 uv, float calm) {
  vec2 d = (uv - vec2(0.5, 0.56)) * vec2(asp, 1.0); float r2 = dot(d, d), r = sqrt(r2), m = smoothstep(0.12, 0.46, uv.y), R2 = asp * asp * 0.25 + 0.32;
  d *= 1.0 + m * ((1.0 + bulge * r2) / (1.0 + bulge * R2) - 1.0);
  float a = swirl * m * (1.0 - smoothstep(0.12, 0.95, r)), c = cos(a), s = sin(a); d = vec2(d.x * c - d.y * s, d.x * s + d.y * c);
  vec2 q = vec2(0.5, 0.56) + d / vec2(asp, 1.0);
  if (swim > 0.0) q += calm * swim * vec2(sin(uv.y * 9.0 + T * 0.9) + 0.5 * sin(uv.y * 17.0 - T * 0.6), sin(uv.x * 11.0 + T * 0.7) + 0.5 * sin(uv.x * 19.0 + T * 0.5)) * vec2(0.6, 0.8);
  if (wave > 0.0) q += calm * wave * vec2(sin(uv.y * 14.0 + T * 1.3 + 2.0 * sin(uv.x * 5.0 + T * 0.4)), cos(uv.x * 12.0 - T * 1.0 + 2.0 * sin(uv.y * 6.0 + T * 0.3)));
  if (melt > 0.0) { float n = 0.5 + 0.5 * sin(uv.x * 38.0 + sin(uv.x * 9.0 + T * 0.13) * 2.5 + T * 0.11), n2 = 0.5 + 0.5 * sin(uv.x * 83.0 + T * 0.17); q.y += calm * melt * (0.25 + 0.75 * n * n + 0.3 * n2 * n) * (0.75 + 0.25 * sin(T * 0.45 + uv.x * 4.0)); q.x += calm * melt * 0.25 * sin(uv.y * 8.0 + T * 0.35); }
  return q;
}
vec3 at(vec2 q) { return texture2D(tA, clamp(q, 0.001, 0.999)).rgb; }
void main() {
  vec2 uv = vUv, e = (uv - 0.5) * vec2(asp, 1.0); float r = length(e), edge = smoothstep(0.3, 1.0, r);
  vec2 hd = (uv - hand) * vec2(asp, 1.0); float near = smoothstep(0.08, 0.32, length(hd)), fan = smoothstep(0.16, 0.42, uv.y);   // (where his hand is and over his own cards the picture stays put)
  float pile = smoothstep(0.07, 0.24, length((uv - vec2(0.485, 0.39)) * vec2(asp * 0.75, 1.0)));   // (the pile's top card is the game: it stays the most solid)
  float calm = near * fan * smoothstep(0.12, 0.62, r);
  vec2 q = bend(uv, calm); vec3 c = at(q), sf = vec3(0.0);
  if (bloom + soft + glow > 0.0) sf = texture2D(tSoft, q).rgb;
  if (chroma > 0.0) { vec2 k = e / vec2(asp, 1.0) * chroma * (0.25 + 0.75 * edge) * (0.3 + 0.7 * fan); c.r = at(q + k).r; c.b = at(q - k).b; }
  if (smear > 0.0) { vec2 k = (vec2(0.5, 0.52) - q) * smear * edge; c = (c * 1.5 + at(q + k * 0.33) + at(q + k * 0.66) * 0.8 + at(q + k) * 0.6) / 3.9; }
  if (dbl.z > 0.0) { float s = sin(dblRot), k = mix(0.35, 1.0, fan); vec2 o = dbl.xy * k + vec2(-e.y * s / asp, e.x * s) * k; c = mix(c, at(q + o), dbl.z * mix(0.6, 1.0, fan) * mix(0.55, 1.0, pile)); }
  if (hand2.z > 0.0) { float k = hand2.z * (1.0 - smoothstep(0.16, 0.34, length((uv - hand - hand2.xy - vec2(0.0, -0.05)) * vec2(asp, 1.0)))); c = mix(c, at(q - hand2.xy), k); }
  if (trail > 0.0) {
    vec3 h = texture2D(tHist, q).rgb, d = h - c; float mv = smoothstep(0.03, 0.22, length(d)); vec3 rb = hue(T * 0.06 + uv.x * 0.5 - uv.y * 0.35 + lum(h) * 0.5);
    vec3 g = mix(h, (0.3 + lum(h)) * (0.35 + 0.95 * rb), 0.7); c = mix(c, mix(g, max(c, g), 0.62), mv * trail * mix(0.3, 1.0, pile) * mix(0.35, 1.0, near) * mix(0.25, 1.0, fan));
    // (a ghost lights up what is behind it and hardly covers what is there now: his friends keep their faces)
    if (echo > 0.0) c = mix(c, max(c, h * (0.7 + 0.5 * rb)), echo * smoothstep(0.1, 0.55, r) * fan);
  }
  if (soft > 0.0) c = mix(c, sf, soft * smoothstep(0.32, 0.85, length((uv - vec2(0.5, 0.45)) * vec2(asp * 0.8, 1.0))) * fan);
  if (bloom > 0.0) { vec3 b = max(sf - 0.36, 0.0) * 2.2; c = 1.0 - (1.0 - c) * (1.0 - clamp(bloom * (b * bloomCol + 0.10 * bloomCol * lum(sf)), 0.0, 1.0)); }
  float l = lum(c); c = mix(vec3(l), c, sat); c = (c - 0.45) * con + 0.45; c = c * tint * bri + shade * (1.0 - l) * (1.0 - l);
  if (rain > 0.0) { vec3 rb = hue(rainAt + 0.35 * r + 0.12 * sin(uv.x * 5.0 + T * 0.2) + 0.12 * sin(uv.y * 6.0 - T * 0.17)); c = mix(c, (0.18 + 0.95 * lum(c)) * (0.45 + 0.9 * rb), rain * smoothstep(0.2, 0.95, r) * fan); }
  if (glow > 0.0) c += glow * glowCol * (0.35 * smoothstep(0.95, 0.0, r) + 0.65 * sf) * (1.0 - 0.6 * c);
  if (caus > 0.0) { vec2 w = q * vec2(asp, 1.0) * 7.0; float a = sin(w.x + T * 0.7 + 1.8 * sin(w.y * 0.9 + T * 0.5)), b = sin(w.y * 1.25 - T * 0.6 + 1.8 * sin(w.x * 0.8 - T * 0.4)), k = 1.0 - abs(a + b) * 0.5; k *= k; k *= k; k *= k; c += caus * k * vec3(0.5, 1.0, 0.95) * (0.14 + 0.9 * lum(c)) * mix(0.25, 1.0, fan) * mix(0.35, 1.0, smoothstep(0.1, 0.5, r)); }
  if (rise > 0.0) { float b = (uv.y - riseAt * 1.5 + 0.25) / 0.3; c += rise * vec3(1.0, 0.62, 0.22) * exp(-b * b) * (0.35 + 0.65 * edge); }
  if (smoke > 0.0) { vec2 s = uv * vec2(asp, 1.0); float n = texture2D(tNoise, s * 0.42 + vec2(T * 0.012, -T * 0.035)).r * 0.6 + texture2D(tNoise, s * 1.05 + vec2(-T * 0.02, -T * 0.06)).g * 0.4;
    float a = smoothstep(0.46, 0.8, n + 0.22 * edge) * smoothstep(0.34, 0.95, length(e * vec2(0.85, 1.05))) * fan * near; c = mix(c, vec3(0.80, 0.84, 0.82) * (0.55 + 0.45 * n) * mix(vec3(1.0), tint, 0.5), smoke * a); }
  if (vig > 0.0) c = mix(c, c * vigCol, vig * smoothstep(0.38, 1.02, length(e * vec2(0.92, 1.1))));
  if (tun > 0.0) { vec2 t = (uv - tunAt) * vec2(asp * 0.8, 1.0); float w = 0.03 * sin(atan(t.y, t.x) * 3.0 + T * 0.4) + 0.02 * sin(atan(t.y, t.x) * 5.0 - T * 0.3), R = mix(0.95, 0.03, tun); c *= 1.0 - smoothstep(R * 0.62, R * 1.12 + 0.03, length(t) + w * (1.0 - tun)) * min(1.0, tun * 3.5); }
  if (lidT > 0.0 || lidB > 0.0) { float x = e.x / asp * 2.0, tl = lidTilt * x, yt = 1.02 - lidT * (0.56 + tl) - 0.10 * lidT * x * x, yb = -0.02 + lidB * (0.50 - 0.4 * tl) + 0.10 * lidB * x * x;
    float a = lidT > 0.0 ? smoothstep(yt - 0.035, yt + 0.015, uv.y) : 0.0, b = lidB > 0.0 ? smoothstep(yb + 0.035, yb - 0.015, uv.y) : 0.0, k = max(a, b); c = mix(c, vec3(0.085, 0.022, 0.018) * (1.0 - 0.75 * smoothstep(0.02, 0.2, max(uv.y - yt, yb - uv.y))), k); }
  gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
}`;

export class TipsyFx {
  constructor() { this.ok = true; this.built = false; this.PASSES = { draws: 0, writes: 0, reads: 0 }; this.fresh = true; this.sz = new THREE.Vector2(); this.pos = new THREE.Vector2(); }
  get on() { return this.ok && !Q.low; }
  build(renderer) {
    const mk = (frag, u) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: frag, uniforms: Object.fromEntries(Object.entries(u).map(([k, v]) => [k, { value: v }])), depthTest: false, depthWrite: false, toneMapped: false });
    const o = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, stencilBuffer: false, generateMipmaps: false };
    this.s1 = new THREE.WebGLRenderTarget(320, 180, o); this.s2 = new THREE.WebGLRenderTarget(320, 180, o);
    let half = false; try { half = !!renderer.extensions.has('EXT_color_buffer_float') || !!renderer.extensions.has('EXT_color_buffer_half_float'); } catch (e) { /* bytes then */ }
    this.h = [0, 1].map(() => new THREE.WebGLRenderTarget(4, 4, { ...o, type: half ? THREE.HalfFloatType : THREE.UnsignedByteType }));
    this.down = mk(DOWN, { tA: null, px: new THREE.Vector2(1 / 320, 1 / 180) }); this.blur = mk(BLUR, { tA: null, px: new THREE.Vector2() });
    this.hist = mk(HIST, { tA: null, tB: null, keep: 0, zoom: 1, rot: 0, asp: 1 });
    const P = still(), u = { tA: null, tSoft: this.s1.texture, tHist: null, tNoise: noiseTex(), asp: 1, T: 0 };
    for (const k in P) if (k !== 'keep' && k !== 'stick' && k !== 'echoRot') u[k] = Array.isArray(P[k]) ? (P[k].length === 3 ? new THREE.Vector3() : new THREE.Vector2()) : 0;
    this.main = mk(MAIN, u);
    this.scene = new THREE.Scene(); this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.scene.matrixWorldAutoUpdate = false;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
    this.tri = new THREE.Mesh(g, this.main); this.tri.frustumCulled = false; this.scene.add(this.tri); this.built = true;
  }
  // the shaders made ready before the first sip (index.js, a few seconds into a game), so his first glass doesn't hitch
  prime(renderer) { if (this.built || !this.on) return; try { this.build(renderer); for (const m of [this.down, this.blur, this.hist, this.main]) { this.tri.material = m; renderer.compile(this.scene, this.cam); } } catch (e) { this.fail(e); } }
  fail(e) { this.ok = false; if (typeof console !== 'undefined') console.warn('tipsy: the light version (no copies of the frame):', String(e && e.message || e)); }
  pass(R, mat, to, k, reads) { this.tri.material = mat; R.setRenderTarget(to); R.render(this.scene, this.cam); this.PASSES.draws++; this.PASSES.writes += k; this.PASSES.reads += k * reads; }
  // the frame is on the screen: copy it, draw it back through the shader. P: still()'s numbers; dt since the last drawn frame, s
  draw(R, P, T, dt) {
    if (!this.on) return false;
    const ac = R.autoClear, was = R.getRenderTarget(), auto = R.shadowMap.autoUpdate;
    try {
      if (!this.built) this.build(R);
      const s = R.getDrawingBufferSize(this.sz), w = s.x, h = s.y, C = this.PASSES, U = this.main.uniforms; C.draws = C.writes = C.reads = 0;
      if (!(w > 1 && h > 1)) return false;
      R.autoClear = false; R.shadowMap.autoUpdate = false;
      if (!this.shot || this.shot.image.width !== w || this.shot.image.height !== h) {
        if (this.shot) this.shot.dispose(); this.shot = new THREE.FramebufferTexture(w, h); this.shot.minFilter = this.shot.magFilter = THREE.LinearFilter; this.shot.generateMipmaps = false;
        const d = Q.level > 1 ? 2 : 3; for (const t of this.h) t.setSize(Math.max(4, Math.round(w / d)), Math.max(4, Math.round(h / d))); this.fresh = true; this.asked = false;
      }
      const first = !this.asked, gl = R.getContext(); if (first) for (let i = 0; i < 8 && gl.getError(); i++);   // (an older error is not ours)
      R.copyFramebufferToTexture(this.shot, this.pos.set(0, 0)); C.writes += 1; C.reads += 1;
      if (first) { this.asked = true; const e = gl.getError(); if (e) throw new Error('the frame can\'t be copied here (' + e + ')'); }
      const px = w * h, k = 320 * 180 / px;
      if (P.bloom + P.soft + P.glow > 0) {
        this.down.uniforms.tA.value = this.shot; this.pass(R, this.down, this.s1, k, 16);
        const B = this.blur.uniforms; B.tA.value = this.s1.texture; B.px.value.set(1 / 320, 0); this.pass(R, this.blur, this.s2, k, 9); B.tA.value = this.s2.texture; B.px.value.set(0, 1 / 180); this.pass(R, this.blur, this.s1, k, 9);
      }
      if (P.trail > 0) {
        const H = this.hist.uniforms, hk = this.h[0].width * this.h[0].height / px, st = Math.min(0.1, dt || 1 / 60);
        H.tA.value = this.shot; H.tB.value = this.h[1].texture; { const b = Math.max(0, Math.sin(2 * Math.PI * T / 0.55)) ** 8, rate = st / Math.max(0.02, P.keep) * (1 + P.stick * (3.6 * b - 1)); H.keep.value = this.fresh ? 0 : Math.exp(-rate); } H.zoom.value = 1 - 0.55 * P.echo * st; H.rot.value = P.echoRot * st; H.asp.value = w / h;
        this.pass(R, this.hist, this.h[0], hk, 2); this.h.reverse(); this.fresh = false; U.tHist.value = this.h[1].texture;
      } else this.fresh = true;
      for (const n in P) { const q = U[n]; if (!q) continue; const v = P[n]; if (typeof v === 'number') q.value = v; else if (v.length === 3) q.value.set(v[0], v[1], v[2]); else q.value.set(v[0], v[1]); }
      U.tA.value = this.shot; U.asp.value = w / h; U.T.value = T % 3600;
      this.pass(R, this.main, null, 1, 1 + (P.bloom + P.soft + P.glow > 0 ? 1 : 0) + (P.chroma > 0 ? 2 : 0) + (P.smear > 0 ? 3 : 0) + (P.dbl[2] > 0 ? 1 : 0) + (P.hand2[2] > 0 ? 1 : 0) + (P.trail > 0 ? 1 : 0) + (P.smoke > 0 ? 2 : 0));
      return true;
    } catch (e) { this.fail(e); return false; } finally { R.setRenderTarget(was); R.autoClear = ac; R.shadowMap.autoUpdate = auto; }
  }
  idle() { this.fresh = true; }   // (sober again: the next trails start clean)
}
// two soft noises that tile, 128 px, made once
function noiseTex() {
  const N = 128, d = new Uint8Array(N * N * 4), f = [];
  const layer = (n, sd) => { const g = new Float32Array(n * n); for (let i = 0; i < g.length; i++) { const s = Math.sin((i + 1) * 12.9898 + sd * 78.233) * 43758.5453; g[i] = s - Math.floor(s); } return (x, y) => { const u = x / N * n, v = y / N * n, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b), G = (p, q) => g[(q % n) * n + (p % n)]; return (G(i, j) * (1 - s) + G(i + 1, j) * s) * (1 - t) + (G(i, j + 1) * (1 - s) + G(i + 1, j + 1) * s) * t; }; };
  for (let k = 0; k < 2; k++) f.push([layer(4, 1 + k * 7), layer(8, 2 + k * 7), layer(16, 3 + k * 7), layer(32, 4 + k * 7)]);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const o = (y * N + x) * 4; for (let k = 0; k < 2; k++) { const L = f[k]; d[o + k] = 255 * (L[0](x, y) * 0.42 + L[1](x, y) * 0.3 + L[2](x, y) * 0.18 + L[3](x, y) * 0.1); } d[o + 3] = 255; }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
