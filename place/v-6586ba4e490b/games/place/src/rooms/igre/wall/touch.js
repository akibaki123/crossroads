// THE GLASS AS A TOUCH SCREEN: the panel (panel.js) held up in the glass before whoever stands face to it (stand.js), as big from every distance; his look is the pointer. Only his own page has the panel; what everybody has is his finger
// on the glass and the ring of light it leaves (index.js `on`).
import * as THREE from 'three';
import { HALF, vault, glass } from '../pieces.js';
import { into } from '../../../plan.js';
import { Stand, STAND, spotAt } from './stand.js';
import { SHEET } from './panel.js';
const SIDE = 3.05, EACH = 0.0012, clamp = (v, a, b) => Math.min(b, Math.max(a, v));   // SIDE: how far along the glass it may reach (behind that are the books); EACH: metres a unit of the sheet has for each metre between the glass and his eyes: 1000 units are about 57 degrees
// where along the glass he looks from a little further off: there they come, not on the spot nearest to him
const hit = (x, z, yaw) => { const s = Math.sin(yaw), c = Math.cos(yaw); if (c > -0.2) return null; let a = x; for (let i = 0; i < 12; i++) a = x + s / c * (glass(clamp(a, -HALF, HALF)) - z); return a; };
export class Touch {
  constructor(G, room, panel, gl) {
    this.G = G; this.r = room; this.panel = panel; this.stand = new Stand(); this.k = 0; this.hot = null; this.at = null; this.tex = null; this.young = 0;   // (young: how long what is on it has been where it is: a second press meant for what was there a moment ago does nothing)
    this.m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, -0.5, 0), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, map: new THREE.CanvasTexture(panel.c) })); this.m.visible = false; this.m.renderOrder = 7; this.m.frustumCulled = false; G.add(this.m); this.skin();
    const ring = new THREE.RingGeometry(0.82, 1, 36); this.rings = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(ring, new THREE.MeshBasicMaterial({ color: 0xfff0d8, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending })); m.visible = false; m.renderOrder = 8; m.t = 9; G.add(m); return m; });
    if (gl) try { for (const m of [this.m, this.rings[0]]) gl.renderer.compileAsync(m, gl.cam, gl.scene).catch(() => {}); } catch { /* it is made when it is first seen */ }
  }
  skin() { const p = this.panel; p.fresh = false; const t = new THREE.CanvasTexture(p.c); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; this.m.material.map.dispose(); this.m.material.map = this.tex = t; }
  get on() { return this.stand.on; }
  // near enough to ask for them, and he looks at the glass; and he asks
  get near() { return !!this.p && this.stand.near(this.p); } call() { if (!this.p || !this.stand.call(this.p)) return false; this.panel.open(); this.fresh = true; return true; }
  // e: { x, z, v: his middle and how fast he goes, eye: { x, y, z, yaw, pitch }: where he looks from and to }, all of the house; may: on his feet and free; clear: nobody before his nose
  look(dt, e, may, clear, own) {
    const was = this.on; if (!may) { this.stand.step(dt, null, false); this.hot = this.at = this.p = null; return; } const r = this.r, [x, z] = into(r, e.x, e.z), yaw = e.eye.yaw - r.yaw, p = this.p = { x, z, yaw, pitch: e.eye.pitch, v: e.v }, up = this.stand.step(dt, p, true, own); this.hot = this.at = null; if (!up) return; if (!was) this.panel.open(); const first = !was || this.fresh; this.fresh = false;
    // where it is to be: before him wherever he goes along it; while he stands it stands
    const f = this.stand.f, ey = e.eye.y - r.y; if (first || e.v > 0.06) { const s = EACH * Math.max(0.24, Math.min(1.5, f.d - 0.13)), hw = SHEET.W / 2 * s, q = spotAt(clamp(f.d > STAND.NEAR ? hit(x, z, yaw) ?? f.x : f.x, hw - SIDE, SIDE - hw)); this.to = { x: q.x, s, top: Math.min(ey + this.panel.L.closed / 2 * s, vault(Math.min(HALF, Math.abs(q.x) + hw), q.z) - 0.05) }; }
    if (!this.now || (first && this.k < 0.05)) this.now = { ...this.to }; else { const a = 1 - Math.exp(-dt * 9); for (const n in this.to) this.now[n] += (this.to[n] - this.now[n]) * a; }
    const N = this.now, q = spotAt(N.x), hw = SHEET.W / 2 * N.s, off = 0.008 + 0.0787 * hw * hw, C = this.C = { x: q.x + q.nx * off, y: N.top, z: q.z + q.nz * off, nx: q.nx, nz: q.nz };
    // his look, where it meets it
    const [ex, ez] = into(r, e.eye.x, e.eye.z), cp = Math.cos(e.eye.pitch), dx = Math.sin(yaw) * cp, dy = Math.sin(e.eye.pitch), dz = Math.cos(yaw) * cp, n = dx * C.nx + dz * C.nz; if (n > -0.05) return; const l = ((C.x - ex) * C.nx + (C.z - ez) * C.nz) / n, px = ex + dx * l - C.x, py = ey + dy * l, pz = ez + dz * l - C.z, u = (px * C.nz - pz * C.nx) / N.s + SHEET.W / 2, v = (C.y - py) / N.s;
    this.at = { u, v, in: u > 0 && u < SHEET.W && v > 0 && v < this.panel.L.h, x: C.x + px, y: py }; if (clear && this.at.in) { const g = 6, i = this.panel.L.items.find((q) => u > q.x - g && u < q.x + q.w + g && v > q.y - g && v < q.y + q.h + g); if (i) { this.hot = i.id; this.at.k = clamp((u - i.x) / i.w, 0, 1); } }
  }
  // the middle of one of its things, on the glass, in the room's metres
  spot(id) { const i = this.panel.L.items.find((q) => q.id === id), N = this.now; return i && this.C ? { x: this.C.x + (i.x + i.w / 2 - SHEET.W / 2) * N.s * this.C.nz, y: this.C.y - (i.y + i.h * 0.6) * N.s } : null; }
  // big: metres it grows to (before his own nose a small one)
  ring(x, y, big) { const m = this.rings.reduce((a, b) => (b.t > a.t ? b : a)), q = spotAt(clamp(x, -HALF, HALF)); m.t = 0; m.big = big; m.position.set(q.x + q.nx * 0.05, y, q.z + q.nz * 0.05); m.rotation.y = Math.atan2(q.nx, q.nz); }
  frame(dt, tint) {
    this.k = clamp(this.k + (this.on ? dt : -dt) / 0.16, 0, 1); const m = this.m; m.visible = this.k > 0; if (m.visible && this.C) { if (this.on) { this.panel.size(); if (this.panel.fresh) this.skin(); if (this.panel.frame(this.hot, tint)) this.tex.needsUpdate = true; const n = this.panel.L.items.map((q) => q.id).join(); if (n !== this.set) { this.set = n; this.young = 0; } else this.young += dt; } const a = this.at, near = a && a.u > -160 && a.u < SHEET.W + 160 && a.v > -160 && a.v < this.panel.L.h + 160; this.see = (this.see ?? 1) + ((near || !this.on ? 1 : 0.45) - (this.see ?? 1)) * Math.min(1, dt * 6); m.material.opacity = this.k * this.see; const C = this.C, s = this.now.s; m.position.set(C.x, C.y, C.z); m.rotation.y = Math.atan2(C.nx, C.nz); m.scale.set(SHEET.W * s, SHEET.H * s, 1); }   // (looked past, it steps back: he sees the picture through it)
    for (const q of this.rings) { q.t += dt; q.visible = q.t < 0.5; if (q.visible) { const s = q.big * (0.15 + 0.85 * Math.sqrt(q.t / 0.5)); q.scale.set(s, s, 1); q.material.opacity = 0.9 * (1 - q.t / 0.5) ** 1.5; } }
  }
}
