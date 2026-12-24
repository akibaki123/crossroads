// THE BOUNCER (his 24 Dec 00:15: "no hair and very slim legs has a tattoo on his shoulder heart and it says MIRA in it. he is also in a wife beater ... 100kg and around
// 1.88m"; "he stands there blocking door"). He fills the doorway from the stairs to the first room. Whoever comes up to him is looked over, then he stands aside with his back
// to the wall; when nobody is near he goes back. Nobody is ever kept out: somebody new waits STARE seconds, whoever he has seen already goes straight through, guests too.
// Nothing of it is sent: it is a sum of where everybody stands, so each page has him in the same place give or take a step. His body: mau-mau cast.js `bata`.
import * as THREE from 'three';
import { Walker } from './walker.js';
import { out, into, floorAt, roomAt, wrap } from '../plan.js';

export const BOUNCER = { SEES: 3.6, NEAR: 1.75, KNOWN: 2.3, LANE: 0.72, STARE: 1.3, BACK: 1.4, SPEED: 1.15, FAT: 0.52, IN: [-4.0, 1.35], ASIDE: [-4.04, 0.56] };   // m, s; IN and ASIDE in the first room's own metres; LANE: so far beside the door's middle somebody still means to go through it. (Aside is where the plate OTVORENO hangs: he is off it again as soon as nobody is at the door. On the other side he shut the toilets.)
const B = BOUNCER, PI = Math.PI, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = (k) => k * k * (3 - 2 * k);

// where he is, without a picture (test/house-bouncer.mjs). L: [{ id, x, z }] everybody on his feet near the door
export class Post {
  constructor(H) { const r = this.r = H.rooms.get('arcade'); this.a = out(r, ...B.IN); this.b = out(r, ...B.ASIDE); this.x = this.a[0]; this.z = this.a[1]; this.k = 0; this.met = new Map(); this.free = 9; this.who = null; this.way = false; this.last = 0; }
  // the doorway's own middle line: he counts who is before it on either side
  step(dt, L) {
    let who = null, wd = B.SEES, pass = false; const on = new Set();
    for (const p of L) {
      const d = Math.hypot(p.x - this.a[0], p.z - this.a[1]); if (d > B.SEES) continue; on.add(p.id); const m = this.met.get(p.id) || { t: 0, ok: false }; this.met.set(p.id, m);
      if (d < wd) { wd = d; who = p; } const lane = Math.abs(into(this.r, p.x, p.z)[1] - B.IN[1]) < B.LANE; if (lane && d < B.NEAR) { m.t += dt; if (m.t > B.STARE) m.ok = true; } if (lane && (m.ok || p.guest) && d < B.KNOWN) pass = true;
    }
    if (this.met.size > 60) for (const id of [...this.met.keys()].slice(0, 20)) if (!on.has(id)) this.met.delete(id);
    this.free = pass ? 0 : this.free + dt; this.way = this.free < B.BACK; this.who = who; this.dist = who ? wd : 9;
    const far = Math.hypot(this.b[0] - this.a[0], this.b[1] - this.a[1]), was = this.k; this.k = clamp(this.k + (this.way ? 1 : -0.7) * dt * B.SPEED / far, 0, 1); const e = this.k; this.x = this.a[0] + (this.b[0] - this.a[0]) * e; this.z = this.a[1] + (this.b[1] - this.a[1]) * e; this.moving = this.k !== was;
    return this;
  }
  // he is there: nobody walks through him (a body p { x, z, vx, vz } is put back at his edge). In the doorway that is the whole door
  stop(p) { const dx = p.x - this.x, dz = p.z - this.z, d = Math.hypot(dx, dz), R = this.k > 0.55 ? 0.36 : B.FAT; if (d >= R || d < 1e-4) return false; const nx = dx / d, nz = dz / d, v = p.vx * nx + p.vz * nz; p.x = this.x + nx * R; p.z = this.z + nz * R; if (v < 0) { p.vx -= v * nx; p.vz -= v * nz; } return true; }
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
    const w = this.w, o = this.o, b = w.b; o.x = P.x; o.z = P.z; o.y = floorAt(this.H, P.x, P.z) ?? r.y; const stairs = r.yaw - PI / 2;
    // where he looks: at whoever is nearest; alone, up the stairs, and now and then over his shoulder at the room
    let yaw = stairs, pitch = 0; const q = P.who, idle = now % 17; if (q) { yaw = Math.atan2(q.x - o.x, q.z - o.z); pitch = clamp(Math.atan2((q.h ?? 1.55) + (q.y ?? o.y) - (o.y + 1.72), Math.max(0.4, P.dist)), -0.6, 0.4); } else if (idle > 11 && idle < 14.5) yaw = stairs + 1.05 * Math.sin((idle - 11) / 3.5 * PI); else pitch = 0.1;
    // standing aside he keeps his back to the wall: only the head goes with who passes
    const side = r.yaw + PI, body = P.k > 0.5 ? side : null; if (body != null) yaw = side + clamp(wrap(yaw - side), -1.15, 1.15); o.yaw = this.yaw == null ? yaw : wrap(this.yaw + wrap(yaw - this.yaw) * (1 - Math.exp(-dt * 6))); this.yaw = o.yaw; o.pitch = pitch;
    b.mood = q && P.dist < B.NEAR && !P.way ? { t: 0.2, mouth: 'pressed', lift: 0, brow: 0.9 } : { t: 0.2, mouth: 'pressed', lift: P.way && q ? 0.35 : 0, brow: 0.25 };
    w.show(on); if (!on) return; const up = [b.legs[0].up, b.legs[1].up], does = P.moving && P.k > 0.02 && P.k < 0.98 ? null : folded; w.move(dt, o, (x, z) => this.crowd.floor(x, z, o.y), does); for (let i = 0; i < 2; i++) if (up[i] && !b.legs[i].up) this.snd.step(b.legs[i].x, b.legs[i].z, b.v, r.room, false);
    w.far(cam ? Math.hypot(o.x - cam.x, o.z - cam.z) > (w.light ? 4.8 : 5.5) : false); if (cam && b.k.hc.distanceToSquared(cam) < 0.085) w.show(false);
  }
  see(vis) { if (this.w) { const rm = roomAt(this.H, this.o.x, this.o.z); this.w.see(!rm || vis.sees(rm.id, this.o.x, this.o.z, 1.3)); } }
}
