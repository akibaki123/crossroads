// WHAT STIRS AND WHAT IS HEARD: frost drifting down through the lamplight (one draw), the great wheel's flapper against its pegs, the balls knocking in the drum, and now and then the ice itself:
// a drop falling, a long creak out of the wall. All quiet, all from its own spot, only each screen's own business (nothing here matters to anybody else).
import * as THREE from 'three';
import { kitOf } from '../../sound/thump.js';
import { P, FOOT, THINGS, inFoot, hash } from './index.js';

// frost in the air: small points that fall slowly, sway, and catch the light one at a time
export function frost(kit) {
  const pos = [], seed = []; for (let i = 0, got = 0; got < 420 && i < 3000; i++) { const x = -13 + hash(i * 3.3) * 27, y = 1 + hash(i * 5.9) * 25; if (!inFoot(x, y)) continue; const [a, b] = P(x, y); pos.push(a, 0.3 + hash(i * 8.1) * 6, b); seed.push(hash(i * 1.9)); got++; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(seed, 1)); g.computeBoundingSphere(); g.boundingSphere.radius += 2;
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uH: { value: 720 } },
    vertexShader: 'attribute float aS; uniform float uT, uH; varying float vB; void main() { vec3 p = position; p.y = 0.2 + mod(p.y - uT * (0.07 + 0.09 * aS), 6.2); p.x += sin(uT * 0.31 + aS * 40.0) * 0.25; p.z += cos(uT * 0.23 + aS * 90.0) * 0.25; vec4 v = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * v; gl_PointSize = clamp((0.014 + 0.02 * aS) * projectionMatrix[1][1] * uH * 0.5 / max(-v.z, 0.1), 1.0, 7.0); vB = (0.22 + 0.78 * pow(max(0.0, sin(uT * (0.5 + aS) + aS * 60.0)), 8.0)) * smoothstep(0.6, 2.0, -v.z); }',
    fragmentShader: 'varying float vB; void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float a = max(0.0, 1.0 - dot(q, q)); gl_FragColor = vec4(vec3(0.75, 0.9, 1.0) * a * vB * 0.6, 1.0); \n#include <colorspace_fragment>\n }' });
  const m = new THREE.Points(g, mat), size = new THREE.Vector2(); m.name = 'frost'; m.renderOrder = 7; m.onBeforeRender = (gl) => { mat.uniforms.uH.value = gl.getDrawingBufferSize(size).y; };
  return m;
}

export const WHEEL = { rate: 0.32, pegs: 24 };   // (rad/s; its face's pegs: a tick for each that passes the flapper)
export function sounds(kit) {
  if (!kit.snd) return () => {};
  const K = kitOf(kit.snd), r = kit.room, c = Math.cos(r.yaw), s = Math.sin(r.yaw), house = (x, z) => [r.x + x * c + z * s, r.z - x * s + z * c];
  const wheelAt = house(...P(...THINGS.wheel.at)), drumAt = house(...P(...THINGS.drum.at)), walls = FOOT.filter((_, i) => i % 6 === 3).map((q) => house(...P(...q)));
  let peg = -1, ball = 0, drip = 3, creak = 9;
  return (dt, t) => {
    const S = K.ready(), e = kit.eye && kit.eye(); if (!S || !e) return;
    const away = (q) => Math.hypot(q[0] - e.x, q[1] - e.z), go = (q, near, f) => f(S.ctx(), S.spot(q[0], q[1], near), S.ctx().currentTime + 0.003);
    const n = Math.floor(t * WHEEL.rate / (Math.PI * 2 / WHEEL.pegs));
    if (n !== peg) { peg = n; if (away(wheelAt) < 16) go(wheelAt, 2.0, (A, g, T) => { K.hiss(A, g, T, 0.025, 0.11, 2300, 3); K.tone(A, g, 420, T, 0.035, 'triangle', 0.025, 300); }); }
    if ((ball -= dt) < 0) { ball = 0.09 + Math.random() * 0.34; if (away(drumAt) < 9) go(drumAt, 1.1, (A, g, T) => K.hiss(A, g, T, 0.018, 0.05 + Math.random() * 0.05, 1500 + Math.random() * 1700, 5)); }
    const near = () => { const L = walls.filter((q) => away(q) < 12); return L[(Math.random() * L.length) | 0]; };
    if ((drip -= dt) < 0) { drip = 4 + Math.random() * 9; const q = near(); if (q) go(q, 3, (A, g, T) => { const f = 900 + Math.random() * 500; for (const [d, v] of [[0, 0.05], [0.19, 0.016], [0.37, 0.006]]) K.tone(A, g, f, T + d, 0.07, 'sine', v, f * 1.9); }); }
    if ((creak -= dt) < 0) { creak = 22 + Math.random() * 30; const q = near(); if (q) go(q, 4, (A, g, T) => { K.tone(A, g, 74, T, 1.6, 'sawtooth', 0.014, 47); K.hiss(A, g, T + 0.05, 1.4, 0.05, 240, 6, 'bandpass', 130); for (let i = 0; i < 4; i++) K.hiss(A, g, T + 0.2 + Math.random() * 0.9, 0.03, 0.06, 1800 + Math.random() * 1500, 4); }); }
  };
}
