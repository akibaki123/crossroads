// THE COIN'S FLASH AND RING (the coin round, 21 Dec; his 01:00 "coin make it so you can toss on table heads or tails ... a thing people can use to decide
// when something is literally a cointoss situation", his 17 Dec 20:14 "the coin turning make it a little bit more satisfying to fuck with it so when you
// roll it feels nice"). The picture only, drawn on each screen from the toss's one path (src/things/toss.js) and never sent:
//   - in the air: a soft halo behind the coin (the colour of the face that looks at the eye, gold or silver, so the flips alternate), a star-shaped glint at
//     every half turn (the moment the face mirrors the lamp into the eye: flipPhase), and a short trail of the last 0.2 s. In flight the coin crosses the
//     far players' faces and the stadium, and a gold disc 6 cm across was lost against skin and hair; the halo, the flashes and the trail keep it seen;
//   - on landing: two rings run out over the cloth from where it came down, in the colour of the side up (an early, wordless read of the side).
//   - (the looks round) and for 3 s the side up is printed big on the cloth round it (FACE_R across the whole cloth from any seat: the coin itself is 14 x 8 px
//     from his), faintly even through a bottle or a hand that stands before it.
// Cosmetic and pure view: nothing here touches the engine, the toss's path or the physics.
import * as THREE from 'three';
import { COIN_TONES, coinTex } from './thing-looks.js';
import { KINDS } from '../things/kinds.js';
import { CLOTH_Y } from '../things/table.js';

const V = THREE.Vector3, Q = THREE.Quaternion;
export const FX = { HALO: 1.9, HALO_A: 0.3, STAR: 2.6, TRAIL: 0.2, TRAIL_N: 14, GLINT_POW: 2.2, RING_S: 0.55, RING_R0: 1.3, RING_R1: 5.2, RING_GAP: 0.13, FACE_R: 0.05, FACE_S: 3 };
const LAMP = new V(0.3, 1, 0.35).normalize();   // (where the lamp is, for the glint: overhead, a little to one side)
const _n = new V(), _e = new V(), _H = new V(), _b = new V(), _ax = new V(), _up = new V(0, 1, 0), _qp = new Q(), _c = new THREE.Color(), _gold = new THREE.Color(0xfff0b8);
let TEX = null;
// the soft round halo and the four-point star, as canvas textures (shared by every coin); null where there is no canvas (a headless run)
function textures() {
  if (TEX) return TEX;
  TEX = { soft: null, star: null };
  if (typeof document === 'undefined') return TEX;
  try {
    const mk = (draw) => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); if (!x || !x.createRadialGradient) return null; draw(x); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
    TEX.soft = mk((x) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
    TEX.star = mk((x) => {
      const g = x.createRadialGradient(32, 32, 0, 32, 32, 14); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
      x.fillStyle = 'rgba(255,255,255,0.95)';
      for (const [w, h] of [[64, 4], [4, 64]]) { x.beginPath(); x.moveTo(32 - w / 2, 32); x.lineTo(32, 32 - h / 2); x.lineTo(32 + w / 2, 32); x.lineTo(32, 32 + h / 2); x.closePath(); x.fill(); }
    });
  } catch { TEX.soft = TEX.star = null; }
  return TEX;
}
// the flip's phase: 0 the instant the face the coin shows mirrors the lamp into the eye, rising to 1 a half turn later (every half turn is one flash, either face).
// path: the toss's tossPath (its flip axis `ax` and its pose, the even table's); t: seconds into the toss; pos: where the coin is drawn (this screen's frame); eye:
// the camera's position; dth: how far this screen turns the even table about the vertical at that spot (things.js place: toScreen's dth). From the path and dth,
// not from the drawn group, which a blend into the path and the upright turn of a coin passing flat both bend.
export function flipPhase(path, t, pos, eye, dth) {
  const pp = path.pose(t), c = Math.cos(dth), s = Math.sin(dth), turn = (v) => v.set(v.x * c + v.z * s, v.y, -v.x * s + v.z * c);
  _ax.set(path.ax[0], 0, path.ax[2]).normalize(); turn(_ax);
  _b.crossVectors(_ax, _up);   // (the flip turns the coin's +y from up toward this)
  _qp.set(pp[3], pp[4], pp[5], pp[6]); _n.set(0, 1, 0).applyQuaternion(_qp); turn(_n);
  _e.copy(eye).sub(pos).normalize(); _H.copy(_e).add(LAMP).normalize();
  const phi = Math.atan2(_n.dot(_b), _n.dot(_up)), phiH = Math.atan2(_H.dot(_b), _H.dot(_up));
  let x = (phi - phiH) / Math.PI; x -= Math.floor(x);
  return x;
}
export const glintOf = (phase) => Math.pow(1 - phase, FX.GLINT_POW);
// per coin: its flash and ring objects, made when the coin is first tossed
export class CoinFx {
  constructor(root) {
    this.root = root; this.grp = new THREE.Group(); this.grp.name = 'coin-fx'; root.add(this.grp);
    const T = textures(), add = (map, order) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); sp.renderOrder = order; sp.visible = false; this.grp.add(sp); return sp; };
    this.halo = add(T.soft, 8); this.star = add(T.star, 9); this.trail = []; for (let i = 0; i < FX.TRAIL_N; i++) this.trail.push(add(T.soft, 7));
    this.hist = []; this.rings = [];
    for (let i = 0; i < 2; i++) { const m = new THREE.Mesh(new THREE.RingGeometry(0.78, 1, 40), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, side: THREE.DoubleSide, toneMapped: false })); m.rotation.x = -Math.PI / 2; m.renderOrder = 4; m.visible = false; this.grp.add(m); this.rings.push({ m, t0: -9 }); }
    this.big = []; this.bigT = -9; const tex = coinTex();
    if (tex) for (const thru of [0, 1]) { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 36), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false, depthTest: !thru, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, toneMapped: false })); m.rotation.order = 'YXZ'; m.rotation.x = -Math.PI / 2; m.renderOrder = thru ? 9 : 3; m.visible = false; this.grp.add(m); this.big.push(m); }
    this.glint = 0; this.air = false;
  }
  // one frame of a coin in the air: its drawn group g, the path, seconds in, the camera, the drawn scale
  flight(g, path, t, cam, dt, now, dth = 0) {
    const sc = g.scale.x, d = 2 * KINDS.coin.r * sc;   // (the coin's drawn width)
    this.air = true; this.yaw = Math.atan2(cam.position.x - g.position.x, cam.position.z - g.position.z);   // (turned to this eye)
    const ph = flipPhase(path, t, g.position, cam.position, dth); this.phase = ph; this.glint = glintOf(ph);
    _e.copy(cam.position).sub(g.position).normalize(); _n.set(0, 1, 0).applyQuaternion(g.quaternion);
    const face = _n.dot(_e), k = Math.min(1, Math.abs(face) * 2.5);   // (the face toward the eye: GLAVA gold, PISMO silver; edge on, a warm white)
    const gold = face >= 0 ? 1 : 0, tone = COIN_TONES[gold ? 'gold' : 'silver'][0];
    _c.setHex(tone); _c.lerp(_gold, 1 - k);
    this.halo.visible = true; this.halo.material.color.copy(_c); this.halo.position.copy(g.position).addScaledVector(_e, -d * 0.7); this.halo.scale.setScalar(d * FX.HALO * (1 + 0.25 * this.glint)); this.halo.material.opacity = FX.HALO_A + 0.4 * this.glint;
    this.star.visible = this.glint > 0.04; this.star.position.copy(g.position).addScaledVector(_e, d * 0.5); this.star.scale.setScalar(d * FX.STAR * (0.35 + 0.65 * this.glint)); this.star.material.opacity = Math.min(1, this.glint * 1.1);
    this.star.material.rotation = 0.35 + 0.7 * Math.floor(t / (path.Tf / path.half));   // (a new angle for each flash)
    this.star.material.color.setHex(0xfff6dc);
    this.hist.push({ p: g.position.clone(), t: now }); while (this.hist.length > 2 && now - this.hist[1].t > FX.TRAIL) this.hist.shift();
    this.trailDraw(now, d);
  }
  trailDraw(now, d) {
    const H = this.hist;
    for (let i = 0; i < this.trail.length; i++) {
      const sp = this.trail[i], age = (i + 0.5) / this.trail.length * FX.TRAIL; let p = null;
      const tt = now - age;
      for (let j = H.length - 1; j > 0; j--) if (H[j - 1].t <= tt && tt <= H[j].t) { const u = (tt - H[j - 1].t) / Math.max(1e-6, H[j].t - H[j - 1].t); p = _b.copy(H[j - 1].p).lerp(H[j].p, u); break; }
      if (!p) { sp.visible = false; continue; }
      const f = 1 - age / FX.TRAIL; sp.visible = true; sp.position.copy(p); sp.scale.setScalar(d * (0.35 + 0.8 * f)); sp.material.color.setHex(0xffe6a0); sp.material.opacity = 0.5 * f * f;
    }
  }
  // the coin came down: the flash goes, two rings run out over the cloth where it landed, in the colour of the side up
  land(g, side, now) {
    this.air = false; this.hist.length = 0; for (const sp of this.trail) sp.visible = false;
    const tone = COIN_TONES[side === 'pismo' ? 'silver' : 'gold'][0];
    this.rings.forEach((R, i) => { R.t0 = now + i * FX.RING_GAP; R.m.material.color.setHex(i ? 0xffffff : tone); R.m.position.set(g.position.x, CLOTH_Y + 0.0015 + 0.0004 * i, g.position.z); R.s = g.scale.x; });
    const h = side === 'pismo' ? 1 : 0; this.bigT = now; this.g = g;
    for (const m of this.big) { const uv = m.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) { const a = i ? (i - 1) / 36 * Math.PI * 2 : 0, q = i ? 0.49 : 0; uv.setXY(i, (h + 0.5 + Math.cos(a) * q) / 2, (16 + 256 * (0.5 + Math.sin(a) * q)) / 272); } uv.needsUpdate = true; m.position.set(g.position.x, CLOTH_Y + 0.0021, g.position.z); m.rotation.y = this.yaw || 0; }
  }
  // every frame: the flash fades after the landing, the rings run, the big face pops up and goes
  step(now) {
    if (this.g && now - this.bigT < FX.FACE_S && this.big[0] && (Math.hypot(this.g.position.x - this.big[0].position.x, this.g.position.z - this.big[0].position.z) > 0.04 || this.g.position.y > CLOTH_Y + 0.03)) this.bigT = -9;   // (taken or knocked away: it goes with the coin)
    { const u = now - this.bigT, on = !this.air && u >= 0 && u < FX.FACE_S; if (on || (this.big[0] && this.big[0].visible)) this.big.forEach((m, i) => { m.visible = on; if (!on) return; const k = Math.min(1, u / 0.28); m.scale.setScalar(Math.max(0.001, FX.FACE_R * (1 + 0.25 * Math.sin(k * Math.PI)) * k)); m.material.opacity = (i ? 0.3 : 0.95) * Math.min(1, (FX.FACE_S - u) / 0.5); }); }
    if (!this.air) this.halo.visible = this.star.visible = false;
    for (const R of this.rings) {
      const u = (now - R.t0) / FX.RING_S; if (u < 0 || u >= 1) { R.m.visible = false; continue; }
      const e = 1 - Math.pow(1 - u, 2.4), r = KINDS.coin.r * (FX.RING_R0 + (FX.RING_R1 - FX.RING_R0) * e) * (R.s || 1);
      R.m.visible = true; R.m.scale.setScalar(r); R.m.material.opacity = 0.85 * Math.pow(1 - u, 1.5);
    }
  }
  dispose() { this.grp.removeFromParent(); }
}
