// THE LAYER OF CHARM: the small things that live in the whole house and not in one room. The cat (cat.js), wet soles that dry on the way in from the snow, breath at the street door, what hangs and swings (sway.js).
// A room's own touches are in its build.js, made with air.js (dust, steam, sparks), street.js (the snow and the feet outside) and sway.js. Nothing of it is sent: it comes from the clock and from where everybody is.
import * as THREE from 'three';
import { Cat } from './cat.js';
import { charmSounds } from './sounds.js';
import { tick } from './sway.js';
import { floorAt, roomAt } from '../plan.js';
const PRINTS = 72, DRY = 26, SOLES = 22;      // how many at most; s till one is gone; how many steps the snow lasts
export class Charm {
  // lips(w, v): where somebody's mouth is; puffs: people/smoke.js
  constructor({ H, scene, house, snd, puffs, lips }) {
    this.H = H; this.house = house; this.puffs = puffs; this.lips = lips; this.snd = charmSounds(() => snd); this.cat = new Cat(H, scene, this.snd); this.wet = new WeakMap(); this.br = new WeakMap(); this.k = 0; this.L = []; this.t = 0; this.v = new THREE.Vector3();
    const g = this.g = new THREE.BufferGeometry(), n = PRINTS * 4, I = []; this.p = new Float32Array(n * 3); this.a = new Float32Array(n); const uv = new Float32Array(n * 2); for (let i = 0; i < PRINTS; i++) { uv.set([-1, -1, 1, -1, 1, 1, -1, 1], i * 8); I.push(i * 4, i * 4 + 2, i * 4 + 1, i * 4, i * 4 + 3, i * 4 + 2); } g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('aA', new THREE.BufferAttribute(this.a, 1)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(I);
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, side: THREE.DoubleSide, vertexShader: 'attribute float aA; varying vec2 vU; varying float vA; void main() { vU = uv; vA = aA; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 vU; varying float vA; void main() { vec2 q = vU; float s = length(vec2(q.x * 1.12 / (0.86 + 0.14 * q.y), (q.y - 0.32) / 0.68)), h = length(vec2(q.x * 1.35, (q.y + 0.66) / 0.33)), d = min(s, h), a = smoothstep(1.0, 0.8 - 0.3 * (1.0 - vA), d + (1.0 - vA) * 0.45); if (a < 0.01) discard; gl_FragColor = vec4(0.012, 0.010, 0.014, a * 0.5 * smoothstep(0.0, 0.35, vA)); }' })); this.m.frustumCulled = false; this.m.renderOrder = 3; this.m.visible = false; scene.add(this.m);
  }
  // a foot came down (x, z) of the body b (gait.js)
  step(b, x, z, room) {
    if (!room) return; const y = floorAt(this.H, x, z, true); if (y == null) return; if (room.room === 'stairs' && y > 1.45) this.wet.set(b, SOLES); const w = this.wet.get(b) || 0; if (!w) return; this.wet.set(b, w - 1);
    const i = this.k++ % PRINTS, c = Math.cos(b.yaw), s = Math.sin(b.yaw), hw = 0.05, hl = 0.125; let j = 0; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const X = x + u * hw * c + v * hl * s + s * 0.03, Z = z - u * hw * s + v * hl * c + c * 0.03; this.p.set([X, y + 0.0045, Z], i * 12 + 3 * j++); } this.L[i] = { t: this.t, k: 0.35 + 0.65 * w / SOLES, x, z, r: room.id }; this.g.attributes.position.needsUpdate = true;
  }
  // now: the clock everybody shares; pos: everybody in the house, mine: me among them; bodies: everybody's walker; vis: what is seen (house.vis)
  frame(dt, now, pos, mine) { this.t += dt; this.pos = pos; tick(dt); this.now = now; this.cat.step(dt, now, pos, mine); }
  draw(dt, vis, bodies) {
    this.cat.draw(dt, this.t, this.house.alone ? () => false : vis && vis.sees, (id) => { const m = this.house.live.get(id); return m && m.ready && m.light; }); let any = false; for (let i = 0; i < this.L.length; i++) { const q = this.L[i], k = q ? Math.max(0, 1 - (this.t - q.t) / DRY) * q.k : 0; for (let j = 0; j < 4; j++) this.a[i * 4 + j] = k; if (k > 0 && (!vis || vis.has(q.r))) any = true; } this.m.visible = any; if (any) this.g.attributes.aA.needsUpdate = true;
    // up at the street door it is cold: one sees them breathe
    for (const w of bodies) { if (!w || w.b.y < 0.75) continue; const r = roomAt(this.H, w.b.x, w.b.z); if (!r || r.room !== 'stairs') continue; const n = this.br.get(w) ?? this.t + 0.6; if (this.t < n) { this.br.set(w, n); continue; } this.br.set(w, this.t + 3.1 + Math.random() * 0.7); this.lips(w, this.v); const s = Math.sin(w.b.yaw), c = Math.cos(w.b.yaw); this.v.x += s * 0.05; this.v.z += c * 0.05; this.puffs.put(this.v, { x: s, y: -0.12, z: c }, 5, { speed: 0.42, spread: 0.3, life: 1.5, from: 0.03, to: 0.2, alpha: 0.085 * Math.min(1, w.b.y), up: 0.06, drag: 2.2, over: 0.5, color: [0.42, 0.46, 0.54] }); }
  }
}
