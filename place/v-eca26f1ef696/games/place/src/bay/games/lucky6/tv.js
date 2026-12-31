// The big screens of SREĆNIH 6: one painted board (paint.js) on all three; the drum and the ball on its way are drawn by the shader over it. One draw for the three of them, the board is painted anew when a ball lands or a second is over.
import * as THREE from 'three';
import * as R from '../../../lucky6/rules.js';
import { TVS, world, SHOP } from './seats.js';
import { board, sheet, BW, BH, DRUM, BIG, HUE } from './paint.js';
export function createTvs({ scene, renderer, w }) {
  const c = sheet(BW, BH), x = c.getContext('2d'), map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const pos = [], uv = [], idx = [], P = new THREE.Vector3(); TVS.forEach((t, i) => { const m = new THREE.Matrix4().makeRotationY(SHOP.yaw + t.yaw); m.setPosition(...world(t.x, t.y, t.z)); for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { P.set((a - 0.5) * t.w * 0.73, (b - 0.5) * t.h * 0.73, 0).applyMatrix4(m); pos.push(...P.toArray()); uv.push(a, b); } const n = i * 4; idx.push(n, n + 1, n + 2, n, n + 2, n + 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeBoundingSphere();
  const U = { uB: { value: map }, uT: { value: 0 }, uFast: { value: 0 }, uPop: { value: 9 }, uCome: { value: 0 }, uC: { value: new THREE.Color() }, uH: { value: HUE.map((h) => new THREE.Color(h)) } };
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `
uniform sampler2D uB; uniform float uT, uFast, uPop, uCome; uniform vec3 uC, uH[8]; varying vec2 v;
void main() { vec2 p = vec2(v.x * ${BW}., (1. - v.y) * ${BH}.), D = vec2(${DRUM.x}., ${DRUM.y}.), B = vec2(${BIG.x}., ${BIG.y}.); float px = fwidth(p.x) + .4; vec2 q = v;
  if (uPop < .4 && abs(p.x - B.x) < 90. && abs(p.y - B.y) < 88.) { float k = 1. + .22 * sin(uPop * 15.7) * (1. - uPop / .4); vec2 z = B + (p - B) / k; q = vec2(z.x / ${BW}., 1. - z.y / ${BH}.); }
  vec3 c = texture2D(uB, q).rgb; float d = length(p - D);
  if (d < ${DRUM.r + 8}.) { for (int i = 0; i < 18; i++) { float f = float(i), a = uT * (1.1 + .09 * f) + f * 2.4, r = ${DRUM.r - 22}. * (.25 + .75 * fract(f * .618)); vec2 o = D + vec2(cos(a) * r, sin(a * 1.27 + f) * r * .96); vec2 e = p - o; if (length(o - D) > ${DRUM.r - 20}.) { o = D + normalize(o - D) * ${DRUM.r - 20}.; e = p - o; }
      float l = length(e); vec3 b = uH[int(mod(f, 8.))] * (1.12 - .5 * smoothstep(0., 22., length(e + vec2(6., 7.)))); c = mix(c, b, 1. - smoothstep(19., 19. + px, l)); c = mix(c, vec3(.95), 1. - smoothstep(9., 9. + px, l)); }
    c = mix(c, vec3(.75, .84, 1.), (1. - smoothstep(3.5, 3.5 + px, abs(d - ${DRUM.r + 2}.))) * .9); c += .10 * smoothstep(60., 0., length(p - D + vec2(48., 58.))); }
  if (uCome > 0.) { vec2 o = D + vec2(0., ${DRUM.r - 20}.) + (B - D - vec2(0., ${DRUM.r - 20}.)) * uCome * uCome; float r = 19. + 52. * uCome * uCome, l = length(p - o); c = mix(c, uC * (1.1 - .5 * smoothstep(0., r, length(p - o + r * .35))), 1. - smoothstep(r, r + px, l)); c = mix(c, vec3(.96), 1. - smoothstep(r * .6, r * .6 + px, l)); }
  vec2 e = abs(v - .5) * 2.; c *= 1.04 - .2 * pow(max(e.x, e.y), 8.); gl_FragColor = vec4(c, 1.);
  #include <colorspace_fragment>
}` })); mesh.name = 'lucky tvs'; scene.add(mesh); let was = '', spin = 0;
  return { mesh, U, get painted() { return was; },
    // t: the real time, near: is he where he can see one, st: what the board needs beside the clock (pot, mine)
    frame(dt, t, near, st) {
      if (mesh.visible = near) { const r = R.roundAt(t), s = R.inRound(t), out = R.ballsOut(s), left = R.TIME.BET - s, code = s >= R.CODE_AT, key = [r, out, left > 0 ? Math.ceil(left) : 0, code, Math.floor(st.pot), st.key].join(); if (key !== was) { was = key; board(x, { r, out, left, code, pot: st.pot, prev: R.draw(r - 1).code, mine: st.mine }, w); map.needsUpdate = true; }
        const drawing = left < R.TIME.LEAD && out < R.DRAWN; U.uFast.value += ((drawing ? 1 : 0) - U.uFast.value) * Math.min(1, dt * 1.5); spin += dt * (0.35 + 1.9 * U.uFast.value); U.uT.value = spin % 4096; U.uPop.value = out ? s - R.ballAt(out) : 9; const next = R.ballAt(out + 1) - s; U.uCome.value = out < R.DRAWN && left <= 0 && next < 0.75 ? Math.max(0.001, 1 - next / 0.75) : 0; if (U.uCome.value) U.uC.value.set(HUE[R.colourOf(R.draw(r).balls[out])]); }
    } };
}
