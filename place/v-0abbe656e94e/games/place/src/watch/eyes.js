// THROUGH SOMEBODY ELSE'S EYES: a second, small picture of the house from where he stands and looks, drawn into the corner of the room's own canvas a moment before the room's picture goes over it, and copied out of there. So everything is drawn with
// the same shaders (nothing is made ready anew the first time, no hitch), it costs one more pass with few dots, and only while a hologram is open, `rate` times a second.
// Whose eyes: his own page says where they are while somebody looks (a stream `eye:<id>`: exactly what he sees, lying, leaning over a table, drunk); without it, from his place and his look.
// NO CARD IS EVER IN IT: the house has none but backs (people/crowd.js drawFan), and nothing about anybody's cards is asked for or sent here.
import * as THREE from 'three';
import { roomAt, halfView } from '../plan.js';
import { CAT } from './feel.js';
const PI = Math.PI, V = THREE.Vector3, _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _v = new V(), _turn = new THREE.Quaternion().setFromAxisAngle(new V(0, 1, 0), PI), Q = 20;
export const PIC = { W: 0.42, MAX: 864, MIN: 288, ASPECT: 16 / 9 };   // dots: this much of the screen's width, at most, at least
export const packEye = (cam, flags, was) => { const q = cam.quaternion, s = was && was[3] * q.x + was[4] * q.y + was[5] * q.z + was[6] * q.w < 0 ? -1 : 1; return [cam.position.x, cam.position.y, cam.position.z, q.x * Q * s, q.y * Q * s, q.z * Q * s, q.w * Q * s, cam.fov, flags]; };
export const eyeOf = (v, o = {}) => { o.x = v[0]; o.y = v[1]; o.z = v[2]; o.q = (o.q || new THREE.Quaternion()).set(v[3], v[4], v[5], v[6]).normalize(); o.fov = v[7]; o.flags = Math.round(v[8]); return o; };

export class Eyes {
  // h: { H, renderer, scene, door, charm, body(id), use(id), seat(u) -> where the eyes go for a thing (main.js viewOf), off(id): he is where the house isn't }
  constructor(h) { this.h = h; this.cam = new THREE.PerspectiveCamera(64, PIC.ASPECT, 0.045, 60); this.T = [null, null]; this.k = 0; this.o = {}; this.cost = { n: 0, ms: 0, calls: 0, tris: 0 }; this.fresh = false; this.game = null; }
  // where his eyes are now: { x y z q fov flags } , { pic: the picture of the game he is in } or { none: why }
  of(id) {
    const { door, charm, H } = this.h, o = this.o; if (id == null) return { none: 'nobody' };
    if (id === CAT) { const c = charm().cat.o; if (!c) return { none: 'cat' }; const lie = !c.go && c.pose !== 'sit' && c.pose !== 'squat', y = lie ? 0.17 : c.pose === 'sit' && !c.go ? 0.36 : 0.29, f = lie ? 0.17 : 0.27, look = lie ? charm().cat.look * charm().cat.up : 0; o.x = c.x + Math.sin(c.yaw) * f; o.y = c.y + y; o.z = c.z + Math.cos(c.yaw) * f; o.q = (o.q || new THREE.Quaternion()).setFromEuler(_e.set(lie ? 0.16 : 0.1, c.yaw + look + PI, 0)); o.fov = 74; o.flags = 0; return o; }   // (low, wide and a little upward: all she sees is legs and undersides)
    const p = door.people.get(id); if (!p) return { none: 'gone' }; if (this.h.off(id)) return { none: 'away' };
    const u = p.use && this.h.use(p.use), S = u && u.game && door.screen(u.id); if (S && S.live) return { pic: S };
    const f = door.follow('eye:' + id); if (f && f.id === id && f.v.length >= 9 && f.age < 1.2) return eyeOf(f.v, o);
    const w = this.h.body(id), a = door.at(id, 0); if (!a) return { none: 'gone' };
    if (u && u.kind !== 'play') { const e = this.h.seat(u); o.x = e.x; o.y = e.y; o.z = e.z; o.fov = e.fov; o.q = (o.q || new THREE.Quaternion()).setFromEuler(_e.set(e.pitch, e.yaw + PI, 0)); o.flags = 1; return o; }
    if (w && !w.b.fresh && Math.hypot(w.b.x - a.x, w.b.z - a.z) < 1.2) { _v.copy(w.b.eye); o.x = _v.x; o.y = _v.y; o.z = _v.z; } else { o.x = a.x + Math.sin(a.yaw) * 0.13; o.y = a.y + 1.5; o.z = a.z + Math.cos(a.yaw) * 0.13; }
    o.q = (o.q || new THREE.Quaternion()).setFromEuler(_e.set(a.pitch, a.yaw + PI, w ? w.b.p.hRoll : 0)); o.fov = 64; o.flags = 1; return o;
  }
  room(e) { return roomAt(this.h.H, e.x, e.z); }
  get tex() { return this.T[this.k]; } get last() { return this.T[1 - this.k]; }
  size() { const r = this.h.renderer.domElement, w = Math.round(Math.min(PIC.MAX, Math.max(PIC.MIN, r.width * PIC.W), r.width) / 16) * 16, h = Math.round(w / PIC.ASPECT); if (h > r.height) return this.wh; if (!this.wh || this.wh[0] !== w) { this.wh = [w, h]; for (const t of this.T) if (t) t.dispose(); this.T = [0, 1].map(() => { const t = new THREE.FramebufferTexture(w, h); t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; return t; }); } return this.wh; }
  // e: what `of` gave. see(sight, room): everything the house draws or leaves out, for these eyes; back(): for his own again. Says if there is a picture
  shoot(e, { see, back, lamps }) {
    const R = this.h.renderer, wh = this.size(), t0 = performance.now(); if (!wh) return false; const room = this.room(e); if (!room) return false;
    const c = this.cam; c.position.set(e.x, e.y, e.z); c.quaternion.copy(e.q); c.fov = e.fov; c.updateProjectionMatrix(); c.updateMatrixWorld(); c.getWorldDirection(_v); _e.setFromQuaternion(c.quaternion); const yaw = Math.atan2(_v.x, _v.z), sight = { x: e.x, z: e.z, yaw, half: Math.min(PI, halfView(e.fov, PIC.ASPECT, Math.asin(Math.max(-1, Math.min(1, _v.y))), _e.z) + 0.03) };
    const vis = see(sight, room), un = lamps(room, e, yaw), p = R.getPixelRatio(), n = R.info.render.calls, m = R.info.render.triangles; this.rooms = [...vis.keys()]; this.k = 1 - this.k;
    R.setViewport(0, 0, wh[0] / p, wh[1] / p); R.setScissor(0, 0, wh[0] / p, wh[1] / p); R.setScissorTest(true); R.render(this.h.scene, c); R.copyFramebufferToTexture(this.T[this.k]); R.setScissorTest(false); R.setViewport(0, 0, R.domElement.width / p, R.domElement.height / p); R.setScissor(0, 0, R.domElement.width / p, R.domElement.height / p);
    this.cost.calls = R.info.render.calls - n; this.cost.tris = R.info.render.triangles - m; un(); back(); R.info.reset();   // (its count of pictures: bodies are bent anew for the next one)
    this.cost.n++; this.cost.ms = performance.now() - t0; return true;
  }
  // the picture of the game he plays
  picture(S) { let G = this.game; if (!G || G.t.image !== S.img) { if (G) G.t.dispose(); const t = new THREE.CanvasTexture(S.img); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; G = this.game = { t, n: -1 }; } if (G.n !== S.n) { G.n = S.n; G.t.needsUpdate = true; } return G.t; }
}
