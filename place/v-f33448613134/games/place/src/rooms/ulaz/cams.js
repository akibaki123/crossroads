// THE LITTLE SCREEN ON THE DOORMAN'S TABLE (?klub; his 31 Dec: "something to click or see"): what the house's cameras see now, a click: the next camera. It is one choice for the whole house (state.ulaz.cam), the pictures every page
// takes for itself, small and few, and only while he stands near the table. How a second picture of the house is taken: watch/eyes.js.
import * as THREE from 'three';
import { Eyes } from '../../watch/eyes.js';
import { out } from '../../plan.js';
// at, to: the room's own metres (the club's: the house's)
export const CAMS = [
  { room: 'stairs', at: [0.55, 2.12, 0.8], to: [-0.12, 2.25, -3.2], fov: 66, name: 'KAM 1  STEPENICE' },
  { room: 'arcade', at: [-4.2, 3.0, 0.6], to: [2.5, 0.7, 6.0], fov: 78, name: 'KAM 2  FLIPERI' },
  { room: 'klub', house: true, at: [-4.3, 3.1, 5.6], to: [-11.6, 0.4, 1.0], fov: 74, name: 'KAM 3  KLUB' },
];
export const SEE = { NEAR: 3.4, RATE: 8, SNOW: 0.35, W: 320, H: 240 };   // m he may stand from it; pictures a second; s of snow when the camera changes; dots
const _m = new THREE.Matrix4(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _u = new THREE.Vector3(0, 1, 0);
class Lens extends Eyes {
  constructor(h) { super(h); this.cam.aspect = SEE.W / SEE.H; }
  size() { if (!this.wh) { this.wh = [SEE.W, SEE.H]; this.T = [0, 1].map(() => { const t = new THREE.FramebufferTexture(SEE.W, SEE.H); t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; return t; }); } const r = this.h.renderer.domElement; return r.width >= SEE.W && r.height >= SEE.H ? this.wh : null; }
}
export class Cams {
  // h: { H, renderer, scene, house, cam(): which one is on, at(): where he stands { x, z, room } | null, see, back, lamps, stage(): himself and his watch's light out of the way, gives what puts them back }
  constructor(h) { this.h = h; this.lens = new Lens(h); this.E = CAMS.map((c) => { const r = h.H.rooms.get(c.room); if (!r) return null; const w = ([x, y, z], v) => { const q = c.house ? [x, z] : out(r, x, z); return v.set(q[0], y + (c.house ? 0 : r.y), q[1]); }; w(c.at, _a); w(c.to, _b); return { room: c.room, name: c.name, x: _a.x, y: _a.y, z: _a.z, q: new THREE.Quaternion().setFromRotationMatrix(_m.lookAt(_a, _b, _u)), fov: c.fov, flags: 0 }; }); this.due = 0; this.was = -1; this.since = 0; }
  // before the house's own picture is drawn (main.js frame). True: one was taken
  shoot(now) {
    const h = this.h, l = h.house.live.get('ulaz'), tv = l && l.ready && l.tv, a = tv && h.at(); if (!a || !a.room || a.room.id !== 'ulaz' || Math.hypot(a.x - tv.x, a.z - tv.z) > SEE.NEAR) { h.house.tv = null; return false; }
    const i = h.cam() % this.E.length, e = this.E[i]; if (i !== this.was) { this.was = i; this.since = now; tv.name(e ? e.name : 'NEMA SIGNALA'); } const ok = e && h.house.near(e.room); h.house.tv = ok ? [e.room] : null; tv.signal(ok && now - this.since > SEE.SNOW ? 1 : 0);
    if (!ok || now < this.due) return false; this.due = now + 1 / SEE.RATE; const un = h.stage(); if (!this.lens.shoot(e, { see: h.see, lamps: h.lamps, back: () => { un(); h.back(); } })) return false; tv.picture(this.lens.tex); return true;
  }
}
