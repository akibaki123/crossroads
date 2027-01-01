// THE BOUNCER (his 24 Dec 00:15: "no hair and very slim legs has a tattoo on his shoulder heart and it says MIRA in it. he is also in a wife beater ... 100kg and around
// 1.88m"). He sits out the evening behind the counter in the cloakroom (his 27 Dec), coats at his back. Somebody he hasn't seen yet comes down: he comes out from behind it, stands before the red curtain with his arms
// folded, looks him over, and goes back. Nobody is ever kept out: STARE seconds, and whoever he has seen already, guests, and the pinball room's door he leaves alone.
// Nothing of it is sent: it is a sum of where everybody stands, so each page has him in the same place give or take a step. His body: mau-mau cast.js `bata`.
import * as THREE from 'three';
import { Walker } from './walker.js';
import { out, floorAt, roomAt, wrap } from '../plan.js';
import { KLUB } from '../map.js';

// WAY: from before the curtain round the counter's end to behind it, the cloakroom's own metres. SEES: how far from the curtain he notices a stranger; NEAR: how near he looks him over; FAT: how much of the curtain he fills
export const BOUNCER = { SEES: 7, NEAR: 2.1, STARE: 1.3, SPEED: KLUB ? 1.9 : 1.5, FAT: 0.64, WAY: KLUB ? [[-1.8, 1.8], [-1.0, 1.72], [0.3, 2.05], [0.85, 2.35], [1.02, 2.85], [0.88, 3.28], [0.5, 3.43], [-0.4, 3.43]] : [[0.1, 3.27], [-1.2, 3.08], [-1.98, 2.72], [-2.08, 2.2], [-2.08, 1.45]] };   // (?klub: the counter across the back from the right wall, the curtain on the right; out past the lift, a longer way: he walks faster, and has looked at nobody before he is there)
const B = BOUNCER, PI = Math.PI, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = (k) => k * k * (3 - 2 * k);

// where he is, without a picture (test/house-bouncer.mjs). L: [{ id, x, z }] everybody on his feet near the door. k: 0 before the curtain, 1 behind the counter
export class Post {
  constructor(H) { this.H = H; const r = this.r = H.rooms.get('ulaz'); this.W = B.WAY.map((q) => out(r, ...q)); this.L = [0]; this.W.forEach((q, i) => { if (i) this.L.push(this.L[i - 1] + Math.hypot(q[0] - this.W[i - 1][0], q[1] - this.W[i - 1][1])); }); this.k = 1; this.met = new Map(); this.who = null; this.way = true; this.dist = 9; this.dir = 0; this.put(); }
  put() { const s = ease(this.k) * this.L[this.L.length - 1]; let i = 1; while (i < this.L.length - 1 && this.L[i] < s) i++; const a = this.W[i - 1], b = this.W[i], u = (s - this.L[i - 1]) / (this.L[i] - this.L[i - 1]); this.x = a[0] + (b[0] - a[0]) * u; this.z = a[1] + (b[1] - a[1]) * u; this.dir = Math.atan2(b[0] - a[0], b[1] - a[1]); }
  step(dt, L) {
    let who = null, wd = 4.2, stranger = false; const on = new Set();
    for (const p of L) {
      const d = Math.hypot(p.x - this.W[0][0], p.z - this.W[0][1]); if (d > B.SEES) continue; const rm = roomAt(this.H, p.x, p.z), here = rm && (rm.id === 'ulaz' || rm.id === 'stairs'); on.add(p.id); let m = this.met.get(p.id); if (!m) this.met.set(p.id, m = { t: 0, ok: !!p.guest || !here });   // (whoever he first sees come from inside has been let in long ago)
      const e = Math.hypot(p.x - this.x, p.z - this.z); if (here && e < wd) { wd = e; who = p; } if (m.ok || !here) continue; stranger = true; if (d < B.NEAR && (!KLUB || this.k < 0.12) && (m.t += dt) > B.STARE) m.ok = true;
    }
    if (this.met.size > 60) for (const id of [...this.met.keys()].slice(0, 20)) if (!on.has(id)) this.met.delete(id);
    this.way = !stranger; this.who = who; this.dist = who ? wd : 9; const was = this.k; this.k = clamp(this.k + (stranger ? -1 : 1) * dt * B.SPEED / this.L[this.L.length - 1], 0, 1); this.moving = this.k !== was; if (this.moving) { this.put(); if (stranger) this.dir += PI; }
    return this;
  }
  // he is there: nobody walks through him (a body p { x, z, vx, vz } is put back at his edge). Before the curtain that is the whole way through
  stop(p) { const dx = p.x - this.x, dz = p.z - this.z, d = Math.hypot(dx, dz), R = this.k < 0.12 ? B.FAT : 0.36; if (d >= R || d < 1e-4) return false; const nx = dx / d, nz = dz / d, v = p.vx * nx + p.vz * nz; p.x = this.x + nx * R; p.z = this.z + nz * R; if (v < 0) { p.vx -= v * nx; p.vz -= v * nz; } return true; }
}

// folded arms, right over left: hands to the other elbow, the trunk back, his jaw out
const folded = {
  kind: 'post',
  pose(b, p) { p.lean -= 0.05; p.hPitch -= 0.06;  if (b.mood == null) { const F = b.face; F.mouth = 'pressed'; } },
  arm(b, a, i, g, rt) {
    const q = b.B, sd = a.side, up = i ? 0.03 : -0.045, y = b.k.sh[0].y * 0.5 + b.k.sh[1].y * 0.5 - q.upper * 0.7 + up, f = q.chestD + 0.2 + (i ? 0.055 : 0), R = (x, h, z, o) => o.set(x, h, z).applyMatrix4(rt);
    g.on = 1; const mx = (b.k.sh[0].x + b.k.sh[1].x) / 2, mz = (b.k.sh[0].z + b.k.sh[1].z) / 2; R(-sd * 0.045, 0, f, g.W); g.W.x += mx; g.W.z += mz; g.W.y = y; R(-sd, 0.16, -0.32, g.Z).normalize(); R(0, 0.12, 1, g.Y).normalize(); R(sd * 0.75, -0.62, 0.25, g.pole); g.shape = 'rest'; return g;
  },
};

// ---- the tattoo: a red heart with a ribbon, MIRA on it, on the outside of his left shoulder. It is the arm's own skin a hair further out (the same points, so it goes where the arm goes)
const INKED = 0.19996319792436018; let INK = null; function ink() {
  if (INK) return INK; const c = document.createElement('canvas'); c.width = 256; c.height = 256; const x = c.getContext('2d'), blue = '#16283c'; x.lineJoin = x.lineCap = 'round';
  x.translate(128, 128); x.scale(0.86, 0.86); x.translate(-128, -128);   // (nothing of it at the picture's edge, or the edge runs on over his arm)
  x.beginPath(); x.moveTo(128, 226); x.bezierCurveTo(70, 176, 26, 138, 26, 86); x.bezierCurveTo(26, 34, 100, 22, 128, 78); x.bezierCurveTo(156, 22, 230, 34, 230, 86); x.bezierCurveTo(230, 138, 186, 176, 128, 226); x.closePath(); x.fillStyle = 'rgba(178,24,32,.93)'; x.fill(); x.lineWidth = 9; x.strokeStyle = blue; x.stroke();
  x.strokeStyle = 'rgba(255,190,170,.55)'; x.lineWidth = 8; x.beginPath(); x.moveTo(52, 92); x.quadraticCurveTo(50, 62, 78, 56); x.stroke();
  x.beginPath(); x.moveTo(6, 106); x.quadraticCurveTo(128, 84, 250, 106); x.lineTo(250, 172); x.quadraticCurveTo(128, 150, 6, 172); x.closePath(); x.fillStyle = '#ead9b4'; x.fill(); x.lineWidth = 7; x.strokeStyle = blue; x.stroke();
  x.fillStyle = blue; x.font = '900 62px Georgia, "Times New Roman", serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('MIRA', 128, 131, 218);
  INK = new THREE.CanvasTexture(c); INK.colorSpace = THREE.SRGBColorSpace; INK.anisotropy = 8; return INK;
}
function tattoo(tube, spec) { // tube: his left arm (youarm.js ArmSkin: R rings of `sides` points, s 0 the shoulder, 1 the elbow)
  const n = tube.sides, R = tube.R, uv = new Float32Array((R * n + 2) * 2), idx = [], len = 0.31 * spec.arm, half = 0.086, mid = 0.4, J = INKED * n; const r = spec.armR * 1.25;
  for (let i = 0; i < R; i++) for (let j = 0; j < n; j++) { let a = (j - J) / n; a -= Math.round(a); const k = (i * n + j) * 2; uv[k] = 0.5 - a * 2 * PI * r / (half * 2); uv[k + 1] = 0.5 - (tube.rings[i].s - mid) * len / (half * 2); }
  const G = tube.mesh.geometry, ix = G.index.array; for (let t = 0; t < ix.length; t += 3) { const q = [ix[t], ix[t + 1], ix[t + 2]]; if (q.some((v) => v >= R * n)) continue; const U = q.map((v) => uv[v * 2]), V2 = q.map((v) => uv[v * 2 + 1]); if (Math.max(...U) - Math.min(...U) > 1.2 || Math.max(...U) < 0 || Math.min(...U) > 1 || Math.max(...V2) < 0 || Math.min(...V2) > 1) continue; idx.push(...q); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', G.attributes.position); g.setAttribute('normal', G.attributes.normal); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 99);
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: ink(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })); m.frustumCulled = false; m.renderOrder = 1; tube.mesh.add(m); return m;
}

export class Bouncer {
  // o: { H, scene, crowd, snd, low }
  constructor(o) { Object.assign(this, o); this.post = new Post(this.H); this.w = null; this.o = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 }; this.T = 0; this.yaw = null; }
  get pos() { return this.w ? [this.o] : []; }
  frame(dt, now, L, vis, cam) {
    const P = this.post.step(dt, L), r = P.r; this.T += dt; const on = !vis || vis.has(r.id) || vis.has('stairs'); if (!on && !this.w) return; if (!this.w) { this.w = new Walker('bata', '', this.scene, { low: this.low, seed: 11 }); this.w.tag.visible = false; this.ink = tattoo(this.w.tubes[0], this.w.actor.spec); }
    const w = this.w, o = this.o, b = w.b; o.x = P.x; o.z = P.z; o.y = floorAt(this.H, P.x, P.z) ?? r.y; const stairs = r.yaw + (KLUB ? 2.3 : PI), room = r.yaw + (KLUB ? PI : PI / 2);
    // where he looks: at whoever is nearest; before the curtain with nobody by, up the stairs; behind the counter over the room, now and then at the stairs. On his way, where he goes
    let yaw = P.k > 0.5 ? room : stairs, pitch = 0.05; const q = P.who, idle = now % 17, walks = P.moving && P.k > 0.02 && P.k < 0.98; if (walks) yaw = P.dir; else if (q) { yaw = Math.atan2(q.x - o.x, q.z - o.z); pitch = clamp(Math.atan2((q.h ?? 1.55) + (q.y ?? o.y) - (o.y + 1.72), Math.max(0.4, P.dist)), -0.6, 0.4); } else if (idle > 11 && idle < 14.5) yaw += 0.8 * Math.sin((idle - 11) / 3.5 * PI);
    // behind the counter he keeps his back to the coats: only the head goes with who passes
    if (P.k > 0.98) yaw = room + clamp(wrap(yaw - room), -1.15, 1.15); o.yaw = this.yaw == null ? yaw : wrap(this.yaw + wrap(yaw - this.yaw) * (1 - Math.exp(-dt * 6))); this.yaw = o.yaw; o.pitch = pitch;
    b.mood = q && P.dist < 2.6 && !P.way ? { t: 0.2, mouth: 'pressed', lift: 0, brow: 0.9 } : { t: 0.2, mouth: 'pressed', lift: P.way && q ? 0.35 : 0, brow: 0.25 };
    w.show(on); if (!on) return; const up = [b.legs[0].up, b.legs[1].up], does = walks ? null : folded; w.move(dt, o, (x, z) => this.crowd.floor(x, z, o.y), does); for (let i = 0; i < 2; i++) if (up[i] && !b.legs[i].up) this.snd.step(b.legs[i].x, b.legs[i].z, b.v, r.room, false);
    w.far(cam ? Math.hypot(o.x - cam.x, o.z - cam.z) > (w.light ? 4.8 : 5.5) : false); if (cam && b.k.hc.distanceToSquared(cam) < 0.085) w.show(false);
  }
  see(vis) { if (this.w) { const rm = roomAt(this.H, this.o.x, this.o.z); this.w.see(!rm || vis.sees(rm.id, this.o.x, this.o.z, 1.3)); } }
}
