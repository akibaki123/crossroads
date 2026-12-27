// The casino put together: the ice (cave.js), the mammoth (mammoth.js), everything else (things.js). The house's own pile would work light out with shadows at every corner; this room is big,
// so its light is worked in here, from the same lamps, without shadows. Draws: the ice, the bones, the furniture, the gold, the clear ice, the glow in the air (plus the house's halos).
import * as THREE from 'three';
import { Pile } from '../../kit/mesh.js';
import { THINGS, BELLY, lights } from './index.js';
import { cave } from './cave.js';
import { skeleton, heap, clearIce, deckAndStair, inRoom } from './mammoth.js';
import { MADE, iceBlocks } from './decor.js';
import { frost, sounds } from './life.js';
import { plain, stairs, rugs, floorLines, strings, lanterns } from './things.js';

// A REAL THING takes its box's place with one line in decor.js MADE: name (index.js THINGS) -> (pile, T, spin) that draws it where T says

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lamps = lights.map((l) => ({ x: l.at[0], y: l.at[1], z: l.at[2], p: l.power, c: new THREE.Color(l.color) }));
// light at a corner: a sky (lo from under, hi from over), the lamps, one far light along `key`, a cold one along `back`, the floor's soft dark
const shade = ({ lo, hi, lamp, key, keyC, back, backC, dark = 0.45 }) => (x, y, z, nx, ny, nz, o) => {
  const u = ny * 0.5 + 0.5, ao = 1 - dark * Math.exp(-Math.max(0, y) / 0.35), k = Math.max(0, nx * key[0] + ny * key[1] + nz * key[2]), b = Math.max(0, nx * back[0] + ny * back[1] + nz * back[2]);
  for (let c = 0; c < 3; c++) o[c] = lo[c] + (hi[c] - lo[c]) * u + keyC[c] * k + backC[c] * b;
  for (const l of lamps) { const dx = l.x - x, dy = l.y - y, dz = l.z - z, d2 = dx * dx + dy * dy + dz * dz; if (d2 > 64) continue; const d = Math.sqrt(d2) || 1e-4, a = l.p * lamp * Math.max(0, ((dx * nx + dy * ny + dz * nz) / d + 0.25) / 1.25) / (0.6 + d2 * 0.55) * (1 - d2 / 64); o[0] += a * l.c.r; o[1] += a * l.c.g; o[2] += a * l.c.b; }
  o[0] *= ao; o[1] *= ao; o[2] *= ao; return o;
};
const unit = (x, y, z) => { const m = Math.hypot(x, y, z); return [x / m, y / m, z / m]; };
// (the key comes from over the way in, so he sees the bones lit from where he first stands)
const boneLight = () => {
  const base = shade({ lo: [0.2, 0.11, 0.07], hi: [0.13, 0.18, 0.3], lamp: 0.36, key: unit(0.3, 0.6, 0.75), keyC: [0.72, 0.55, 0.36], back: unit(-0.5, 0.25, -0.8), backC: [0.07, 0.3, 0.62], dark: 0.3 }), gold = inRoom(BELLY.u, 1.6, 0);
  return (x, y, z, nx, ny, nz, o) => { base(x, y, z, nx, ny, nz, o); const dx = gold[0] - x, dy = gold[1] - y, dz = gold[2] - z, d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2) || 1e-4, a = 1.2 * clamp((dx * nx + dy * ny + dz * nz) / d + 0.2) / (1.2 + d2 * 0.5); o[0] += a; o[1] += a * 0.62; o[2] += a * 0.2; const q = 0.86 + 0.28 * Math.abs(Math.sin(x * 5.1 + Math.sin(y * 3.7)) * Math.sin(z * 4.3 + y * 2.2)); o[0] *= q; o[1] *= q; o[2] *= q; return o; };
};
const goldLight = () => shade({ lo: [0.55, 0.29, 0.07], hi: [0.92, 0.6, 0.17], lamp: 0, key: unit(0.5, 0.5, 0.7), keyC: [0.45, 0.28, 0.08], back: unit(-0.6, 0.3, -0.7), backC: [0.12, 0.08, 0.04] });
const roomLight = () => shade({ lo: [0.3, 0.2, 0.22], hi: [0.42, 0.5, 0.72], lamp: 1.1, key: unit(-0.3, 0.8, 0.5), keyC: [0.35, 0.3, 0.25], back: unit(0.6, 0.2, -0.7), backC: [0.1, 0.25, 0.5] });

// the glow round bulbs and lanterns in the air: a dot that turns to him, one draw for all
function airGlow(spots) {
  const pos = [], col = [], size = []; for (const [x, y, z, r, g, b, s] of spots) { pos.push(x, y, z); col.push(r, g, b); size.push(s); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('aC', new THREE.Float32BufferAttribute(col, 3)); geo.setAttribute('aS', new THREE.Float32BufferAttribute(size, 1)); geo.computeBoundingSphere();
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uH: { value: 720 } },
    vertexShader: 'attribute vec3 aC; attribute float aS; uniform float uH; varying vec3 vC; void main() { vec4 v = modelViewMatrix * vec4(position, 1.0); float d = max(-v.z, 0.05); v.xyz *= 1.0 - min(0.18, d * 0.5) / d; gl_Position = projectionMatrix * v; gl_PointSize = min(aS * projectionMatrix[1][1] * uH * 0.5 / d, uH * 0.22); vC = aC * smoothstep(0.25, 1.6, d); }',
    fragmentShader: 'varying vec3 vC; void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float a = max(0.0, 1.0 - dot(q, q)); gl_FragColor = vec4(vC * (a * a * a * 0.3), 1.0); \n#include <colorspace_fragment>\n }' });
  const m = new THREE.Points(geo, mat), size2 = new THREE.Vector2(); m.name = 'air glow'; m.renderOrder = 6; m.onBeforeRender = (gl) => { mat.uniforms.uH.value = gl.getDrawingBufferSize(size2).y; }; return m;
}

export async function build(kit) {
  const r = kit.room, soft = kit.pile, glow = [], G = new THREE.Group(); G.position.set(r.x, r.y, r.z); G.rotation.y = r.yaw; G.name = 'kazino'; kit.group.add(G);
  const solid = async (name, pile, light) => { await pile.bake(light, kit.breath); const m = new THREE.Mesh(pile.geometry(null), kit.mat); m.name = name; G.add(m); return m; };   // (the light a few ms at a time, as the house does it)
  // what turns: a pile about its own middle, set where it stands, turned about `axis` (the wheel's face z, the roulette's y)
  const turning = [], spin = (x, y, z, ry, axis, rate) => { const pile = new Pile(); turning.push({ pile, x, y, z, ry, axis, rate }); return pile; };
  G.add(await cave(kit)); await kit.breath();
  { const p = new Pile(); await skeleton(p, kit.breath); deckAndStair(p); await solid('mammoth', p, boneLight()); } await kit.breath();
  { const p = new Pile(); await heap(p, kit.breath); await kit.breath(); await solid('gold', p, goldLight()); G.add(clearIce()); } await kit.breath();
  { const p = new Pile(); let n = 0; for (const [name, T] of Object.entries(THINGS)) { (MADE[name] || plain)(p, T, spin); if (++n % 5 === 0) await kit.breath(); }
    await kit.breath(); stairs(p, soft); rugs(p); floorLines(p, soft); await kit.breath(); strings(p, glow); lanterns(p, glow); await solid('things', p, roomLight()); } await kit.breath();
  for (const q of turning) { const c = Math.cos(q.ry), s = Math.sin(q.ry), lit = roomLight();   // (lit where it stands; it looks alike all the way round, so the light may stay on it)
    q.mesh = await solid('turning', q.pile, (x, y, z, nx, ny, nz, o) => lit(q.x + x * c + z * s, q.y + y, q.z - x * s + z * c, nx * c + nz * s, ny, -nx * s + nz * c, o)); q.mesh.position.set(q.x, q.y, q.z); q.mesh.rotation.set(0, q.ry, 0, 'YXZ'); await kit.breath(); }
  G.add(iceBlocks()); G.add(airGlow(glow));
  const snow = frost(kit); G.add(snow); const heard = sounds(kit);
  // warm pools on the floor under the lamps that hang low enough
  for (const l of lights) if (l.at[1] < 3.5) soft.halo(5.2, 5.2, { x: l.at[0], y: 0.025, z: l.at[2], rx: -Math.PI / 2, color: l.color, bright: 0.11 });
  // and the lit air under the great ones: the roulette, the bar, the wheel, the craps
  for (const [x, z, y, rb, color] of [[-3.6, -7.8, 4.4, 2.1, 0xffb050], [9.2, -8.2, 3.6, 1.6, 0xff9c3a], [-2.3, -20.0, 6.0, 2.4, 0xffc870], [4.75, -6.3, 4.2, 1.5, 0xffb060]]) soft.cone(0.12, rb, y - 0.1, { x, y, z, color, bright: 0.035 });
  // the shaders made ready before he steps out
  const gl = kit.gl && kit.gl(); if (gl && gl.renderer && gl.renderer.compile) { await kit.breath(); gl.renderer.compile(G, gl.cam, gl.scene); }
  return {
    frame(dt, t) {
      for (const q of turning) q.mesh.rotation[q.axis] = typeof q.rate === 'function' ? q.rate(t) : (q.axis === 'y' ? q.ry : 0) + t * q.rate;
      snow.material.uniforms.uT.value = t % 3600; heard(dt, t);
      for (let i = 0; i < 6; i++) kit.pulse[1 + i] = 0.55 + 0.75 * Math.max(0, Math.sin(t * 2.6 - i * Math.PI / 3)) ** 4;   // (the floor's light runs to the belly)
      for (let i = 0; i < 8; i++) kit.pulse[10 + i] = 0.8 + 1.6 * Math.max(0, Math.sin(t * (1.1 + i * 0.17) + i * 2.1)) ** 24;    // (a coin catches the light)
      for (let i = 0; i < 4; i++) kit.pulse[20 + i] = 0.92 + 0.08 * Math.sin(t * (1.7 + i * 0.6) + i) + 0.05 * Math.sin(t * 7.3 + i * 4);   // (bulbs breathe)
    },
  };
}
