// FROM THE ROOF TO THE EARTH in one shader over the whole picture: at every spot the look goes down to a round Earth whose top is the roof of this house, and there it finds the map (data/*.webp as tiles, each twice as wide as the one
// before; two of them always make the picture). Far out the colours are worked out just as the globe in the tower does it (rooms/kula/space.js `globe`), so when this gives way to the real one nothing changes.
// The roof has a hole, the pinball room's own shape: the real room is seen through it, and from CAP metres up a picture of it, taken in passing.
import * as THREE from 'three';
import { SITE } from './place.js';
import { R, CORE, TILES, PICS, DAY, turnOf } from './way.js';
export const HOLE = 16, CAP = 22;       // m: half the mask of the hole; how high the picture of the room is taken
const V3 = () => new THREE.Vector3(), PI = Math.PI, r5 = (v) => v.toFixed(5);
// uE: the eyes, metres / R from the middle of the roof (x east, y north, z up); uBx uBy uBz: the picture's right, up, and the way against the look, in the same ways
export const GEO = `
precision highp sampler2DArray; uniform sampler2DArray uG; uniform sampler2D uHole, uCap, uEarth, uNight; uniform vec3 uE, uBx, uBy, uBz, uSunG; uniform vec4 uCapA; uniform vec2 uCapB; uniform float uTanX, uTopG, uCapOn, uBare, uLitK, uGoneG, uDayG; uniform vec3 uRoomG, uUpG; uniform mat3 uGlobe;
vec3 eotf(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
vec3 earthly(vec3 t, vec3 n, vec3 e, vec2 uv) { float sea = smoothstep(0.02, 0.1, t.b - t.r * 1.05), nv = max(0.0, dot(n, e)); t = pow(max(t, 0.0), vec3(0.86)) * vec3(1.12, 1.1, 1.08); float s = dot(n, uSunG), lit = mix(1.0, smoothstep(-0.12, 0.55, s), uLitK);
  vec3 c = t * (0.3 + 1.35 * lit) + vec3(1.0, 0.72, 0.36) * min(1.0, texture2D(uNight, uv).r * 5.5) * (1.0 - smoothstep(-0.2, 0.12, s)) * 1.1 * uLitK + vec3(1.0, 0.86, 0.66) * sea * pow(max(0.0, dot(reflect(-uSunG, n), e)), 42.0) * 0.55 * uLitK + vec3(0.18, 0.42, 1.0) * pow(1.0 - nv, 3.0) * (0.2 + 0.8 * lit) * mix(0.15, 1.0, uLitK);
  c = mix(c, t * mix(1.65, 0.72 + 0.6 * max(0.0, dot(n, uRoomG)) + 0.12 * dot(n, uUpG), uLitK) + vec3(0.18, 0.42, 1.0) * pow(1.0 - nv, 3.0) * mix(0.15, 0.35, uLitK), uDayG);   // (the curtains open: the globe lies in the light of the room)
  return linearToOutputTexel(vec4(toneMapping(c), 1.0)).rgb; }
float hs(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
// p: a spot of the picture, in half widths from its middle. a: how much of this is to be seen there
vec4 geo(vec2 p) {
  vec3 d = normalize(uBx * p.x * uTanX + uBy * p.y * uTanX - uBz), o = vec3(uE.xy, 1.0 + uE.z); float b = dot(o, d), c = dot(uE.xy, uE.xy) + 2.0 * uE.z + uE.z * uE.z, q = b * b - c;
  if (q < 0.0 || b > 0.0) { float m = sqrt(max(0.0, dot(o, o) - b * b)), h = b < 0.0 ? exp(-max(0.0, m - 1.0) * 26.0) : 0.0; vec2 g = floor(p * 90.0), f = fract(p * 90.0) - 0.5; float st = step(0.985, hs(g)) * smoothstep(0.25, 0.0, length(f)) * hs(g + 3.0); return vec4(vec3(0.004, 0.007, 0.018) + vec3(0.2, 0.42, 0.85) * h * 0.55 + vec3(0.7, 0.8, 1.0) * st * 0.7, uBare); }
  float t = c / (-b + sqrt(q)); vec2 s = uE.xy + d.xy * t; vec3 n = normalize(vec3(s, sqrt(max(1e-6, 1.0 - dot(s, s))))), g = uGlobe * n; vec2 uv = vec2(fract(atan(-g.z, g.x) / 6.2831853 + 0.5), asin(clamp(g.y, -1.0, 1.0)) / 3.1415927 + 0.5);
  float half0 = ${r5(CORE)} / ${r5(R)}, r = max(max(abs(s.x), abs(s.y)), 0.2 * uTanX * uE.z), k = clamp(log2(max(r, 1e-9) / half0) + 0.12, 0.0, uTopG), f = floor(k), w = k - f; vec2 m = vec2(s.x, -s.y) * 0.5 / half0; float n1 = min(f + 1.0, uTopG), n2 = min(f + 2.0, uTopG);
  vec3 A = texture(uG, vec3(m * exp2(-n1) + 0.5, n1)).rgb, B = texture(uG, vec3(m * exp2(-n2) + 0.5, n2)).rgb;
  float da = smoothstep(${DAY[0].toFixed(2)}, ${DAY[1].toFixed(2)}, n1), db = smoothstep(${DAY[0].toFixed(2)}, ${DAY[1].toFixed(2)}, n2); vec3 col;
  if (da + db > 0.0) { vec3 e = normalize(o - (o + d * t)); float rim = smoothstep(0.68, 0.8, r); vec3 far = rim > 0.0 ? textureGrad(uEarth, uv, vec2(1.0 / 4096.0, 0.0), vec2(0.0, 1.0 / 2048.0)).rgb : vec3(0.0); vec3 L = mix(mix(eotf(A), eotf(B), db > 0.5 && da > 0.5 ? w : 1.0), far, rim), E = earthly(L, n, e, uv); col = da > 0.5 ? E : mix(A, E, w); } else col = mix(A, B, w);
  float a = mix(1.0, uBare, smoothstep(0.62, 0.8, r)) * (1.0 - uGoneG * (1.0 - uBare));
  if (max(abs(s.x), abs(s.y)) < ${r5(HOLE)} / ${r5(R)}) { vec2 x = s * ${r5(R)}; float h = texture2D(uHole, vec2(x.x, x.y) / ${r5(HOLE * 2)} + 0.5).r; if (h > 0.0) { if (uCapOn > 0.5) { vec2 v = x - uCapA.xy; col = mix(col, texture2D(uCap, vec2(dot(v, vec2(uCapB.y, -uCapB.x)), dot(v, uCapB)) * uCapA.zw + 0.5).rgb, h); } else a = 1.0 - h; } }
  return vec4(col, a); }`;
const FULL = (picked) => `varying vec2 vU; uniform float uAsp; ${GEO} ${picked}`;

// an array of one black spot: what the shaders hold while the tiles aren't needed (some 70 MB each on the card: only for who stands at a ball)
export const none = (() => { const t = new THREE.DataArrayTexture(new Uint8Array([0, 0, 0, 255]), 1, 1, 1); t.needsUpdate = true; return t; })();
export class Geo {
  // sky: the room under the roof (way.js skylight), N: a tile's width
  constructor(S, N) {
    this.S = S; this.N = N; const T = this.tex = new THREE.DataArrayTexture(null, N, N, TILES); T.format = THREE.RGBAFormat; T.minFilter = T.magFilter = THREE.LinearFilter; T.wrapS = T.wrapT = THREE.ClampToEdgeWrapping; T.generateMipmaps = false; T.unpackAlignment = 4; T.source.dataReady = false; T.needsUpdate = true;
    const blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); blank.needsUpdate = true; this.blank = blank; this.got = 0; this.left = []; this.cap = null; const val = (value) => ({ value });
    this.u = { uG: val(none), uHole: val(this.hole()), uCap: val(blank), uEarth: val(blank), uNight: val(blank), uE: val(V3()), uBx: val(V3()), uBy: val(V3()), uBz: val(V3()), uSunG: val(new THREE.Vector3(0, 0, 1)), uCapA: val(new THREE.Vector4(0, 0, 1, 1)), uCapB: val(new THREE.Vector2(0, 1)), uTanX: val(1), uTopG: val(TILES - 1), uCapOn: val(0), uBare: val(0), uLitK: val(0), uGoneG: val(0), uDayG: val(0), uRoomG: val(new THREE.Vector3(0, 0, 1)), uUpG: val(new THREE.Vector3(0, 1, 0)), uGlobe: val(new THREE.Matrix3()), uAsp: val(0.56) };
    this.full = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vU; void main() { vU = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: FULL('void main() { vec4 c = geo(vec2(vU.x, vU.y * uAsp)); if (c.a < 0.002) discard; gl_FragColor = c; }') })); this.full.frustumCulled = false; this.stage = new THREE.Scene(); this.stage.add(this.full); this.eye = new THREE.Camera();
    // the map's own ways, and where they lie on the globe (its picture's metres: rooms/kula/index.js pointOf)
    const a = SITE.lat * PI / 180, b = SITE.lon * PI / 180, up = new THREE.Vector3(Math.cos(a) * Math.cos(b), Math.sin(a), -Math.cos(a) * Math.sin(b)), e = new THREE.Vector3(-Math.sin(b), 0, -Math.cos(b)), n = V3().crossVectors(up, e); this.on = { e, n, up }; this.u.uGlobe.value.set(e.x, n.x, up.x, e.y, n.y, up.y, e.z, n.z, up.z);
  }
  // the room's own floor, cut out of the roof
  outline(c, half, N, grow = 0) { const { c: C, s: Q } = turnOf(), y = this.S.yaw, k = N / 2 / half; c.save(); c.setTransform(k * C, k * Q, -k * Q, k * C, N / 2, N / 2); c.rotate(-y); c.beginPath(); for (const P of this.S.ways) { P.forEach(([x, z], i) => (i ? c.lineTo(x, z) : c.moveTo(x, z))); c.closePath(); } if (grow) { c.lineWidth = grow * 2; c.lineJoin = 'round'; c.stroke(); } c.fill(); c.restore(); }
  hole() { const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 1024, 1024); x.fillStyle = x.strokeStyle = '#fff'; this.outline(x, HOLE, 1024); const t = new THREE.CanvasTexture(c); t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t; }
  // the pictures come (only now: nobody who never looks into the ball fetches them), and are cut into tiles
  async load() { this.u.uG.value = this.tex; if (this.asked) return this.asked; return (this.asked = Promise.all(PICS.map(async (h) => { const r = await fetch(new URL(`./data/${h}.webp`, import.meta.url)); if (!r.ok) throw new Error('map ' + h + ' ' + r.status); return createImageBitmap(await r.blob()); })).then((L) => { this.pics = L; for (let k = 0; k < TILES; k++) this.left.push(k); }).catch((e) => { this.asked = null; this.bad = (this.bad || 0) + 1; console.warn('atom', e); })); }
  get ready() { return this.got >= TILES; }
  // one tile a picture
  tend(renderer) {
    if (!this.left.length) return; const k = this.left.shift(), N = this.N, h = CORE * 2 ** k, i = PICS.findIndex((p) => p >= h * 0.999), P = this.pics[i], q = h / PICS[i], c = this.cv || (this.cv = Object.assign(document.createElement('canvas'), { width: N, height: N })), x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(P, P.width * (1 - q) / 2, P.height * (1 - q) / 2, P.width * q, P.height * q, 0, 0, N, N);
    if (k < 8) this.frame(x, h, N); const s = new THREE.Texture(c); s.flipY = false; s.generateMipmaps = false; renderer.copyTextureToTexture(s, this.tex, null, new THREE.Vector3(0, 0, k)); s.dispose(); this.got++; if (this.ready) { for (const p of this.pics) p.close(); this.pics = this.cv = null; }
  }
  // round the hole: a kerb of lead, light of the room on the tiles beside it
  frame(x, h, N) { const px = N / 2 / h; x.save(); x.globalCompositeOperation = 'lighter'; for (let i = 0; i < 22; i++) { const g = 0.4 + 3.2 * (i / 21) ** 1.6; x.fillStyle = x.strokeStyle = `rgba(200,110,255,${(0.02 * (1 - i / 24)).toFixed(4)})`; this.outline(x, h, N, g); } x.restore(); if (px < 0.8) return; x.fillStyle = x.strokeStyle = '#17141f'; this.outline(x, h, N, 0.42); x.fillStyle = x.strokeStyle = '#6a5f86'; this.outline(x, h, N, 0.34); x.fillStyle = x.strokeStyle = '#2c2740'; this.outline(x, h, N, 0.24); x.fillStyle = x.strokeStyle = '#d8a8ff'; this.outline(x, h, N, 0.06); }
  // the room as it looks from over the roof, out of the picture on the screen now (e, n: where the eyes stand, h: how high over the roof, up: the picture's up on the map, tan: half its height)
  take(renderer, { e, n, h, ue, un, tan }) { const s = renderer.getDrawingBufferSize(new THREE.Vector2()), S = Math.min(s.y, s.x), t = this.cap && this.cap.image.width === S ? this.cap : (this.cap && this.cap.dispose(), this.cap = new THREE.FramebufferTexture(S, S)); t.minFilter = t.magFilter = THREE.LinearFilter; renderer.copyFramebufferToTexture(t, new THREE.Vector2(Math.floor((s.x - S) / 2), Math.floor((s.y - S) / 2))); this.u.uCap.value = t; const half = h * tan * S / s.y, l = Math.hypot(ue, un); this.u.uCapA.value.set(e, n, 0.5 / half, 0.5 / half); this.u.uCapB.value.set(ue / l, un / l); this.u.uCapOn.value = 1; }
  draw(renderer, aspect) { this.u.uAsp.value = 1 / aspect; renderer.render(this.stage, this.eye); }
  // the card gets its memory back; the next look fetches the map again (the browser has it)
  forget() { if (!this.ready) return; this.u.uG.value = none; this.tex.dispose(); this.got = 0; this.asked = null; this.left = []; if (this.cap) { this.cap.dispose(); this.cap = null; this.u.uCap.value = this.blank; } this.u.uCapOn.value = 0; }
}

