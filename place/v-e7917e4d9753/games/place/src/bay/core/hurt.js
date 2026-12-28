// Something gets HIM (a cougar; later the ice, an earthquake, a mammoth): he goes down, sees it over him, it goes dark, he opens his eyes lying before the casino with a plaster on his nose and gets up. About five seconds. He loses nothing by it (keeper: `taken`).
//   hurt.start({ me, dir: [x, z] the way he is thrown, face: () => ({ at: [x, y, z], from: { x, z, yaw } }) what he looks at or null, floor(x, z, y), wake: { at, yaw }, up: () => called when he is awake })      hurt.on      frame(dt, cam) after the page has set its camera
import * as THREE from 'three';
const T = { fall: 0.3, dark: 1.15, black: 0.12, wake: 2.5, open: 0.9, lie: 3.6, up: 1.3, plaster: 11 }, ease = (u) => { u = Math.min(1, Math.max(0, u)); return u * u * (3 - 2 * u); };
const css = `position:fixed;inset:0;pointer-events:none;z-index:20;opacity:0;`;
export class Hurt {
  constructor() { this.on = false; this.t = 0; this.bandage = 0; this.o = null; this.at = new THREE.Vector3(); this.look = new THREE.Vector3(); this.M = new THREE.Matrix4(); this.Q = new THREE.Quaternion(); this.E = new THREE.Euler(0, 0, 0, 'YXZ'); this.red = null; }
  dom() { const d = (s, html = '') => { const e = document.createElement('div'); e.style.cssText = s; e.innerHTML = html; document.body.appendChild(e); return e; }; this.red = d(css + 'background:radial-gradient(ellipse at center,rgba(140,0,8,0) 25%,rgba(120,0,8,.55) 62%,rgba(70,0,4,.95) 100%)'); this.lid = [d(css + 'background:#050103;bottom:auto;height:50.5%;opacity:1;transform:translateY(-101%)'), d(css + 'background:#050103;top:auto;height:50.5%;opacity:1;transform:translateY(101%)')];
    this.plaster = d('position:fixed;left:50%;bottom:-4.5vh;width:34vh;height:12vh;margin-left:-17vh;pointer-events:none;z-index:4;opacity:0;filter:blur(.8px);transform:rotate(-7deg)', `<svg viewBox="0 0 340 120" width="100%" height="100%"><rect x="4" y="14" width="332" height="92" rx="46" fill="#e2a878"/><rect x="104" y="14" width="132" height="92" fill="#eec09a"/>${[[44, 40], [70, 62], [44, 82], [296, 40], [270, 62], [296, 82], [84, 34], [84, 88], [256, 34], [256, 88]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#b97f52"/>`).join('')}</svg>`); }
  start(o) { if (this.on) return; if (!this.red) this.dom(); this.on = true; this.t = 0; this.o = o; this.moved = this.told = false; this.x0 = o.me.x; this.z0 = o.me.z; }
  eyes(k) { this.lid[0].style.transform = `translateY(${-101 * k}%)`; this.lid[1].style.transform = `translateY(${101 * k}%)`; }   // (1 open)
  frame(dt, cam) {
    if (this.bandage > 0) { this.bandage -= dt; this.plaster.style.opacity = Math.min(1, this.bandage / 2) * 0.92; } if (!this.on) return; const o = this.o, me = o.me, t = this.t += dt;
    if (t < T.dark + T.black) { // down, and it is over him
      const u = ease(t / T.fall), f = o.face(), fy = o.floor(me.x, me.z, me.y); let ex = this.x0 + o.dir[0] * 0.5 * u, ez = this.z0 + o.dir[1] * 0.5 * u; const ey = me.y + 1.64 + (0.24 - 1.64) * u;
      if (f) { const y = f.from ? f.from.yaw : Math.atan2(o.dir[0], o.dir[1]), bx = f.from ? f.from.x : f.at[0], bz = f.from ? f.from.z : f.at[2]; ex += (bx + Math.sin(y) * 1.42 - ex) * u; ez += (bz + Math.cos(y) * 1.42 - ez) * u; this.look.set(f.at[0] * 0.5 + (bx + Math.sin(y) * 0.7) * 0.5, Math.max(f.at[1] + 0.12, fy + 0.34), f.at[2] * 0.5 + (bz + Math.cos(y) * 0.7) * 0.5); } else this.look.set(ex - o.dir[0], ey + 1.6 * u, ez - o.dir[1]);
      this.at.set(ex, Math.max(ey, fy + 0.2), ez); this.M.lookAt(this.at, this.look, THREE.Object3D.DEFAULT_UP); this.Q.setFromRotationMatrix(this.M); cam.position.lerp(this.at, Math.max(u, 0.3)); cam.quaternion.slerp(this.Q, Math.max(u, 0.35)); cam.rotation.z += 0.34 * u + Math.sin(t * 43) * 0.035 * u; cam.position.y += Math.sin(t * 37) * 0.012 * u; me.vx = me.vz = 0;
      this.red.style.opacity = 0.9 * ease(t / 0.5); this.eyes(1 - ease((t - T.dark) / T.black)); return; }
    this.red.style.opacity = 0; if (!this.moved) { this.moved = true; const w = o.wake; if (w) { [me.x, me.y, me.z] = w.at; me.y = o.floor(me.x, me.z, me.y); me.yaw = w.yaw; me.pitch = 0; } me.vx = me.vy = me.vz = 0; me.on = true; me.wet = false; this.bandage = T.plaster; }
    const s = t - T.wake, up = ease((t - T.lie) / T.up); if (s < 0) { this.eyes(0); return; } if (!this.told) { this.told = true; o.up && o.up(); }
    this.eyes(s < T.open ? Math.max(0, ease(s / 0.35) * 0.45 - ease((s - 0.4) / 0.14) * 0.45 + ease((s - 0.52) / 0.38)) : 1); // (he blinks once)
    this.E.set(me.pitch * up + (1 - up) * (0.62 + Math.sin(t * 1.3) * 0.02), me.yaw + Math.PI + Math.sin(up * Math.PI) * 0.12, (1 - up) * 0.5); cam.quaternion.setFromEuler(this.E); cam.position.set(me.x, me.y + 0.26 + (1.64 - 0.26) * up - Math.sin(up * Math.PI) * 0.1, me.z); if (up >= 1) { this.on = false; this.eyes(1); }
  }
}
