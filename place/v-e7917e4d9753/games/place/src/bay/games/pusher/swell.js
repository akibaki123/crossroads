// THE WAVE that pushes the shelf: one sheet of water behind and beside the chest, moved by the same step number as the physics. Out at sea it is the sea itself (nothing is drawn), it stands up, comes in, throws itself against the chest's
// back, shoves, runs up the sand on both sides, and drains away. Metres in the spot's frame; SEA is the calm water there.
import * as THREE from 'three';
import { WAVE, PH } from './pool.js';
export const SEA = -0.436, HIT = -0.7;
const sm = (a, b, x) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
// p: the step in its wave, with parts -> where its front is, how high it stands, how far the water has run up beside the chest
export function swellAt(n) {
  const p = ((n % WAVE) + WAVE) % WAVE, a = p > WAVE / 2 ? p - WAVE : p, come = sm(-92, PH.go, a), hold = 1 - sm(PH.back - 8, PH.home + 16, p > PH.home + 40 ? -1 : p);   // a: -92 .. it rises far out
  const push = a < 0 ? 0 : sm(PH.go - 6, PH.there, a); return { front: -4.4 + (HIT + 4.4) * Math.min(1, Math.max(0, (a + 92) / (92 + PH.go))) ** 1.15, high: a < 0 || a < PH.go ? 0.3 + 0.72 * come : 1.02 * hold + 0.0, on: a <= PH.go ? sm(-92, -50, a) : hold, push, up: a < PH.go ? 0 : Math.max(0, sm(PH.go, PH.go + 60, a) * (1 - sm(PH.go + 95, PH.home + 10, a))), broke: a < PH.go ? 0 : 1 };
}
export function makeSwell(G) {
  const nx = 56, nz = 48, g = new THREE.PlaneGeometry(5.6, 6.0, nx, nz).rotateX(-Math.PI / 2).translate(0, 0, -2.0), U = { uT: { value: 0 }, uFront: { value: -5 }, uHigh: { value: 0 }, uOn: { value: 0 }, uUp: { value: 0 }, uBroke: { value: 0 }, uGlow: { value: new THREE.Color(1, 0.62, 0.3) } };
  const m = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: `
uniform float uT, uFront, uHigh, uOn, uUp, uBroke; varying vec3 vP, vW; varying float vH, vC;
float H(vec2 p) { float x = p.x, z = p.y, side = smoothstep(2.7, 1.5, abs(x)), d = z - uFront, bend = .22 * x * x * .35; d += bend;
  float roll = d > 0. ? exp(-d * d * 14.) : exp(-d * d * .55), body = uHigh * roll;                       // steep before, long behind
  float heap = uHigh * exp(-max(0., ${(HIT - 0.1).toFixed(2)} - z) * .8);                                  // it stands against the chest
  float h = mix(body, heap, uBroke) * side; float beside = smoothstep(${HIT.toFixed(2)}, 1.0, z);
  h = mix(h, (.47 + .05 * uUp) * uUp * smoothstep(-.2 + 1.35 * uUp, -.55 + 1.2 * uUp, z) * side, step(${HIT.toFixed(2)}, z) * uBroke + step(${HIT.toFixed(2)}, z) * (1. - uBroke)); h += beside * 0.;
  return h * uOn + .012 * uOn * sin(x * 7. + uT * 3.) * sin(z * 6. - uT * 4.); }
void main() { vec3 q = position; vC = H(q.xz); q.y = ${SEA.toFixed(3)} + vC; vH = vC; vP = q; vec4 w = modelMatrix * vec4(q, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`, fragmentShader: `
uniform float uT, uFront, uHigh, uOn, uUp, uBroke; uniform vec3 uGlow; varying vec3 vP, vW; varying float vH, vC;
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float ns(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + vec2(1., 1.)), f.x), f.y); }
void main() {
  if (abs(vP.x) < .97 && vP.z > ${(HIT + 0.06).toFixed(2)} && vP.z < 1.3) discard; float edge = smoothstep(2.75, 2.1, abs(vP.x)) * smoothstep(-4.95, -4.0, vP.z), a = smoothstep(.015, .16, vH) * edge * uOn; if (a < .004) discard;
  vec3 N = normalize(cross(dFdx(vW), dFdy(vW))); if (N.y < 0.) N = -N; vec3 V = normalize(cameraPosition - vW); N = normalize(N + .16 * vec3(ns(vP.xz * 9. + uT) - .5, 0., ns(vP.xz * 9. + 7. - uT * 1.3) - .5)); float fr = pow(1. - max(0., dot(N, V)), 3.);
  vec3 c = mix(vec3(.004, .13, .19), vec3(.03, .42, .44), clamp(vH * 1.1, 0., 1.)); c = mix(c, vec3(.75, .36, .38), fr * .75); c += uGlow * pow(max(0., dot(reflect(-V, N), normalize(vec3(-.6, .35, -.7)))), 24.) * .9;
  float n = ns(vP.xz * vec2(5., 7.) + vec2(uT * .4, -uT * 1.6)) * .6 + ns(vP.xz * vec2(13., 17.) - vec2(0., uT * 2.6)) * .4, crest = mix(exp(-pow((vP.z - uFront + .22 * vP.x * vP.x * .35 + .06) * 4.2, 2.)), smoothstep(-2.1, ${HIT.toFixed(2)}, vP.z) * mix(.8, .42, smoothstep(.8, 1.1, abs(vP.x))), uBroke), thin = step(${HIT.toFixed(2)}, vP.z) * (.55 + .45 * smoothstep(.28, .02, vH - .4));
  float wash = step(-.62, vP.z) * step(.97, abs(vP.x)), lace = smoothstep(.5, .72, ns(vP.xz * vec2(9., 8.) + vec2(uT * .5, -uT)) * .6 + ns(vP.xz * 21.) * .4) * wash, foam = mix(smoothstep(.62, .92, n * .75 + max(crest, thin) * .62), lace * .85 + .9 * smoothstep(.12, .03, vH - .4) * smoothstep(.3, .4, vH), wash); c = mix(c, vec3(1., .93, .88), foam); a *= mix(mix(.86, .42, wash), 1., foam); a *= mix(1., smoothstep(0., .3, 1.75 + .6 * ns(vec2(vP.z * 1.7, floor(uT / 5.2))) + .16 * ns(vP.xz * 7.) - abs(vP.x)) * smoothstep(0., .22, .95 - .5 * ns(vec2(vP.x * 2.3, 3.)) + .55 * uUp - 0.45 - vP.z * .5 + .1 * ns(vP.zx * 9.)), wash); gl_FragColor = vec4(c, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 2; G.add(mesh);
  return { mesh, frame(t, w) { U.uT.value = t % 500; U.uFront.value = w.front; U.uHigh.value = w.high; U.uOn.value = w.on; U.uUp.value = w.up; U.uBroke.value = w.broke; mesh.visible = w.on > 0.004; }, dispose() { mesh.removeFromParent(); g.dispose(); m.dispose(); } };
}
