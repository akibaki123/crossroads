// The zoom drawn. One picture over the whole screen (no light, no geometry: at every spot two looks into the tiles paint.js made, mixed), and the same picture inside the ball of glass when he is far enough out to see
// that it was one. Both use the same lines below, so nothing jumps when the one gives way to the other. A laptop's graphics chip does it with its left hand: that is what the tiles are for.
import * as THREE from 'three';
export const PIC = `
precision highp sampler2DArray; uniform sampler2DArray uT; uniform float uL, uTop, uTime, uRot, uGlass; uniform vec3 uW; uniform vec4 uC;   // uL: log2 of how many tiles' halves half the picture is wide; uC: the ball's middle in the picture, its size there (half widths), the picture's height over its width
vec3 pic(vec2 p) { // p: from the middle, in half widths, y up
  float r = max(length(p), 0.012), l = log(r), a = uRot + uW.x * sin(l * 1.9 + uTime * 0.9), c = cos(a), s = sin(a); p = vec2(p.x * c - p.y * s, p.x * s + p.y * c); a = atan(p.y, p.x);
    float m = max(max(abs(p.x), abs(p.y)), 0.2), k = clamp(uL + log2(m), 0.0, uTop), f = floor(k), n = min(f + 1.0, uTop), w = k - f; vec2 q = vec2(p.x, -p.y) * 0.5;
  vec3 A = texture(uT, vec3(q * exp2(uL - n) + 0.5, n)).rgb, B = texture(uT, vec3(q * exp2(uL - min(n + 1.0, uTop)) + 0.5, min(n + 1.0, uTop))).rgb, o = mix(A, B, w);
  float h = uW.z * sin(l * 1.4 - uTime * 0.8); vec3 ax = vec3(0.57735); o = o * cos(h) + cross(ax, o) * sin(h) + ax * dot(ax, o) * (1.0 - cos(h)); return clamp(o, 0.0, 1.0); }   // (the colours lean towards their neighbours; how bright a thing is stays)
// what the glass does to what is in it: g, where on the ball (0 its middle, 1 its edge)
vec3 glass(vec3 c, vec2 g, float k) { float q = length(g); c *= 1.0 - k * 0.62 * smoothstep(0.62, 1.0, q); c += k * vec3(0.42, 0.36, 0.72) * pow(min(q, 1.0), 9.0) * 0.75;
  vec2 u = g - vec2(0.36, 0.5); u = vec2(u.x * 0.82 + u.y * 0.57, -u.x * 0.57 + u.y * 0.82); float w = smoothstep(0.2, 0.15, abs(u.x + u.y * u.y * 1.6)) * smoothstep(0.13, 0.08, abs(u.y)); w *= 1.0 - 0.75 * smoothstep(0.012, 0.004, abs(u.x)); c += k * w * vec3(0.62, 0.66, 0.85) * 0.55;
  c += k * vec3(1.0, 0.55, 0.22) * 0.5 * smoothstep(0.1, 0.0, abs(q - 0.88)) * smoothstep(0.55, 1.0, dot(normalize(g + 1e-5), normalize(vec2(-0.8, -0.6)))); return c; }`;
const FULL = `varying vec2 vU; ${PIC}
void main() { vec2 p = vec2(vU.x, vU.y * uC.w); gl_FragColor = vec4(glass(pic(p), p / uC.z, uGlass), 1.0); }`;
const BALL = `varying vec3 vN, vP; uniform vec3 uO; uniform float uOpen, uIn, uGlow, uYaw, uSize; uniform vec2 uRes; uniform sampler2D uS; ${PIC}
void main() {
  vec3 n = normalize(vN), rd = normalize(vP - cameraPosition), X = normalize(vec3(-rd.z, 0.0, rd.x)), Y = cross(X, rd); X = normalize(X); vec2 v = vec2(dot(n, X), dot(n, Y)); vec3 to = normalize(cameraPosition - uO);
  // smoke: threads on three shells of the glass, each turning at its own pace
  vec3 r2 = refract(rd, n, 0.8); float ch = -2.0 * dot(n, r2), d = 0.0, e = 0.0; for (int i = 0; i < 3; i++) { float f = float(i); vec3 q = n + r2 * ch * (0.06 + f * 0.17); float a = atan(dot(q, X), dot(q, to)); vec2 u = vec2((a + uYaw) * 0.32 + uTime * (0.012 + f * 0.009) + f * 0.37, q.y * (0.42 + f * 0.05) + f * 0.29 + uTime * 0.006 * (f - 1.0)); u += (texture2D(uS, u * 0.6 + vec2(0.3, uTime * 0.007)).gb - 0.4) * 0.16; vec3 t = texture2D(uS, u).rgb; d += t.r * (0.72 - f * 0.12); e += t.g * 0.5; }
  float y = n.y * 0.5 + 0.5 + (e - 0.5) * 0.35; vec3 tint = mix(vec3(0.05, 0.3, 0.95), vec3(0.52, 0.2, 0.98), smoothstep(0.2, 0.62, y)); vec3 c = vec3(0.028, 0.02, 0.085) + tint * (e * 0.34 + d * 0.62) + vec3(0.95, 0.72, 1.0) * pow(clamp(d, 0.0, 1.4), 3.0) * 0.38; c *= uGlow;
  if (uOpen > 0.0) { vec2 p = (gl_FragCoord.xy / uRes * 2.0 - 1.0 - uC.xy) * vec2(1.0, uC.w), g = mix(v, p / uC.z, uIn); float q = length(g), k = smoothstep(uOpen * 1.7, uOpen * 1.7 - 0.45, q + (d - 0.35) * 0.55); c = mix(c, pic(mix(v * uSize, p, uIn)), k); v = mix(v, g, uIn); c = glass(c, v, uGlass); } else c = glass(c, v, 1.0);
  gl_FragColor = vec4(c, 1.0); }`;
export class Zoom {
  // N: a tile's width; C: how many there may be
  constructor(N, most) {
    this.N = N; this.most = most; const T = this.tex = new THREE.DataArrayTexture(null, N, N, most); T.format = THREE.RGBAFormat; T.minFilter = T.magFilter = THREE.LinearFilter; T.wrapS = T.wrapT = THREE.ClampToEdgeWrapping; T.generateMipmaps = false; T.unpackAlignment = 4; T.source.dataReady = false; T.needsUpdate = true;
    const blank = new THREE.DataTexture(new Uint8Array([40, 90, 90, 255]), 1, 1); blank.needsUpdate = true; this.blank = blank;
    const u = this.u = { uT: { value: T }, uL: { value: 0 }, uTop: { value: 1 }, uTime: { value: 0 }, uRot: { value: 0 }, uGlass: { value: 1 }, uW: { value: new THREE.Vector3() }, uC: { value: new THREE.Vector4(0, 0, 1, 0.56) }, uO: { value: new THREE.Vector3() }, uOpen: { value: 0 }, uIn: { value: 0 }, uGlow: { value: 0.8 }, uYaw: { value: 0 }, uSize: { value: 1 }, uRes: { value: new THREE.Vector2(1, 1) }, uS: { value: blank } };
    this.full = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vU; void main() { vU = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: FULL })); this.full.frustumCulled = false; this.stage = new THREE.Scene(); this.stage.add(this.full); this.eye = new THREE.Camera();
    this.glassMat = new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec3 vN, vP; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: BALL });
  }
  // a tile that is ready goes to the graphics card (one at a time, between two pictures)
  put(R, k, bitmap) { const s = new THREE.Texture(bitmap); s.flipY = false; s.generateMipmaps = false; R.copyTextureToTexture(s, this.tex, null, new THREE.Vector3(0, 0, k)); s.dispose(); }
  smoke(img) { const t = new THREE.Texture(img); t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; this.u.uS.value = t; this.smoky = true; }
  draw(R) { R.render(this.stage, this.eye); }
}
