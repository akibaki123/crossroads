// THE HOLOGRAM WATCH (his design, claude/NEXT.md: a button opens a hologram of what a chosen friend sees in the game right now; again and it closes; others see when somebody uses it). README, "The hologram watch".
//   H      the wrist comes up (and what was open when it went down opens again); again: down, everything shut
//   click  the finger presses the face: it springs up and the hologram is there; again: shut         wheel, right button   the ring turns, a notch a person; the thick hand swings to where that one is and stays on him
// What the house knows of it is one small thing a person, `holo:<id>` = { t: on whom it points, o: is it open }, there as long as his wrist is up (door.holo). Whoever is looked at is told nothing.
// Numbers and sums: feel.js. The arm: arm.js. The model and the light: look.js. The second pair of eyes: eyes.js. Sounds: sound.js.
import * as THREE from 'three';
import { FEEL, RANGE, NAMES, HOLD, CAT, Sway, Swing, ring, next, bearing } from './feel.js';
import { WatchLook, HoloLook, NameLook } from './look.js';
import { Eyes, packEye } from './eyes.js';
import { wristGoal, ways } from './arm.js';
import { watchSounds } from './sound.js';
import { Walker } from '../people/walker.js';
import { CAST_BY_ID } from '../../../mau-mau/src/view/cast.js';
import { push } from '../plan.js';
const V = THREE.Vector3, PI = Math.PI, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), damp = (a, b, r, dt) => a + (b - a) * (1 - Math.exp(-r * dt));
const _top = new V(), _at = new V(), _x = new V(), _u = new V(), _f = new V(), _p = new V(), NOTCH = PI / 6;
const hex = (n) => (typeof n === 'number' ? '#' + n.toString(16).padStart(6, '0') : n);

// one watch on one wrist: how its ring, hand and face stand now
class Piece {
  constructor(root, mine) { this.root = root; this.look = new WatchLook(root); this.holo = mine ? null : new HoloLook(root, false); this.ring = new Swing(420, 26); this.hand = new Swing(70, 9, true); this.pop = new Swing(520, 27); this.n = 0; this.up = false; this.open = false; this.t = null; this.arm = { on: false, mine, eye: null, sway: [0, 0, 0], high: 0, tap: null, near: 9, top: new V() }; this.goal = wristGoal(this.arm); this.beam = 0; }
  // out: the arm it is on; to: where the one it points at is (or null)
  step(dt, out, k, to) {
    if (this.arm.tap && (this.arm.tap.t += dt) > 0.4) this.arm.tap = null; const pop = this.pop.to(this.open ? 1 : 0, dt); this.look.set(out, k, this.ring.to(this.n * NOTCH, dt), this.hand.x, clamp(pop, -0.05, 1.25)); this.look.top(_top); this.arm.top.copy(_top);
    if (to) { const [Y, T, S] = this.look.axes(); this.hand.to(bearing(to.x - _top.x, to.z - _top.z, Y, T, S), dt); } this.beam = clamp(this.beam + (this.open ? dt / 0.24 : -dt / 0.13), 0, 1);
  }
  dispose() { this.look.dispose(); if (this.holo) this.holo.dispose(); }
}

export class HoloWatch {
  // h: what main.js gives: { H, scene, renderer, cam, house, door, snd, charm(), crowd, me(), use(id), seat(u), off(id), away(id), lamps(room, at, yaw), see(sight, room), back(), t, name(id), params, eyes, wall(q, y): the town's own (held/bay.js) }
  constructor(h) {
    this.h = h; this.snd = watchSounds(() => h.snd); this.sway = new Sway(); this.S = new Map(); this.up = false; this.open = false; this.t = null; this.was = false; this.later = []; this.T = 0; this.sig = 0; this.due = 0; this.uses = 0; this.P = null; this.dbl = null; this.eye = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 }; this.sent = null; this.told = ''; this.gone = 0; this.near = 9;
    this.eyes = h.eyes || new Eyes({ H: h.H, renderer: h.renderer, scene: h.scene, door: h.door, charm: h.charm, body: (id) => h.crowd.get(id), use: h.use, seat: h.seat, off: h.off }); this.holo = new HoloLook(h.scene, true); this.name = new NameLook(h.scene);
    if (h.params.has('feel')) addEventListener('keydown', (e) => { if (e.code === 'KeyP' && e.target.tagName !== 'INPUT' && this.up) this.panel(); });
  }
  list() { const D = this.h.door; return ring(D.people.values(), D.me && D.me.id, !!(this.h.charm().cat.way)); }
  here(id) { return id === CAT || this.h.door.people.has(id); }
  // ---- what he does with it
  // (H and the wheel: held/ says when it is on his wrist's way up; what was open opens again)
  toggle() { if (this.h.toggle) this.h.toggle(); else if (this.up) this.put(); else this.raise(); }
  put() { if (this.up) { this.was = this.open; this.lower(); } }
  raise() { if (this.up) return; const L = this.list(); if (!L.length) return; this.up = true; this.uses++; if (!L.includes(this.t)) this.t = L[0]; const at = this.spot(); this.snd.cloth(at.x, at.z); this.tell(); if (this.was) this.wait(0.42, () => { if (this.up && !this.open) this.press(true); }); }
  lower() { if (!this.up) return; const at = this.spot(); if (this.open) this.snd.shut(at.x, at.z); else this.snd.cloth(at.x, at.z); this.up = this.open = false; this.later.length = 0; this.tell(); }
  press(self) { if (!this.up || (this.P && this.P.arm.tap && !this.P.arm.tap.ring && this.P.arm.tap.t < 0.2)) return; if (!self && this.P) this.P.arm.tap = { t: 0, ring: false }; this.wait(self ? 0 : 0.12, () => { if (!this.up) return; this.open = !this.open; const at = this.spot(); this.snd[this.open ? 'open' : 'shut'](at.x, at.z); this.due = 0; this.sig = 0; this.tell(); }); }
  turn(by) { if (!this.up || !this.P) return; const tap = this.P.arm.tap; if (!tap || tap.t > 0.12) this.P.arm.tap = { t: tap && tap.ring && tap.t < 0.3 ? 0.1 : 0, ring: true }; const L = this.list(), id = next(L, this.t, by); if (L.length < 2 && id === this.t) by = Math.sign(by); this.point(id, by); }
  point(id, by = 1) { this.t = id; this.P.n += by; this.sig = 0; this.due = 0; this.gone = 0; const at = this.spot(); this.snd.notch(at.x, at.z); this.tell(); }
  wait(s, f) { this.later.push([this.T + s, f]); }
  spot() { return this.eye; }
  tell() { const v = this.up ? { t: this.t, o: this.open ? 1 : 0 } : null, k = JSON.stringify(v); if (k === this.told) return; this.told = k; this.h.door.holo(v); }
  // where somebody is, for the hand
  where(id) { if (id === CAT) return this.h.charm().cat.o || null; const D = this.h.door; if (D.me && id === D.me.id) return this.eye; const e = this.h.crowd.W.get(id); return (e && e.o) || D.at(id, 0); }
  // the words under the dot: only the first times
  word(t) { return this.up && this.uses < 4 ? `<span class="cap">${t('w_click')}</span> ${t(this.open ? 'w_shut' : 'w_open')} &nbsp; <span class="cap">${t('w_wheel')}</span> ${t('w_who')} &nbsp; <span class="cap">H</span> ${t('w_down')}` : ''; }

  // ---- a frame, before anybody is moved. o: { can: he may have his wrist up, eye: his eyes the way they will be, walk, ph, dyaw, dpitch, drunk, hit, shut }
  step(dt, o) {
    this.T += dt; while (this.later.length && this.later[0][0] <= this.T) this.later.shift()[1](); if (this.up && !o.can) this.lower(); Object.assign(this.eye, o.eye); const me = this.h.me(), w = o.walk;
    this.sway.step(dt, { v: w.v, vx: w.vx, vz: w.vz, ph: o.ph, yaw: w.yaw, dyaw: o.dyaw, dpitch: o.dpitch, drunk: o.drunk, hit: o.hit, land: w.landed || 0 }, FEEL);
    if (me && (!this.P || this.P.root !== me.root)) { if (this.P) this.P.dispose(); this.P = new Piece(me.root, true); } const P = this.P; if (!P) return;
    // the one it points at has left the house: the light dies, the face shuts, the ring goes on to the next
    if (this.up && !this.here(this.t)) { if (!this.gone) { this.gone = this.T; if (this.open) this.snd.lost(this.eye.x, this.eye.z); } else if (this.T - this.gone > 0.9) { if (this.open) { this.open = false; this.snd.shut(this.eye.x, this.eye.z); } this.point(this.list()[0]); } } else this.gone = 0;
    // a wall right before him: he holds it closer
    { const s = Math.sin(this.eye.yaw), c = Math.cos(this.eye.yaw); let n = 0.25; if (this.up) for (const d of [0.46, 0.4, 0.34, 0.28]) { const q = { x: this.eye.x + s * d, z: this.eye.z + c * d }, x = q.x, z = q.z; if (this.h.wall) this.h.wall(q, this.eye.y - 0.15); else push(this.h.H, q, 0.03, o.shut, this.eye.y - 0.15); if (Math.hypot(q.x - x, q.z - z) < 0.01) { n = d; break; } } else n = 0.46; this.near = damp(this.near > 1 ? n : this.near, n, 9, dt); }
    const q = clamp(this.eye.pitch, HOLD.DOWN, HOLD.UP); this.view = { ...this.eye, pitch: q }; Object.assign(P.arm, { on: this.up, eye: this.view, sway: this.sway.a, high: FEEL.high, near: this.near - 0.1 }); P.up = this.up; P.open = this.open; me.b.wrist = P.goal;
    this.others(dt);
  }
  // everybody else's: from what the house knows of them
  others(dt) {
    const D = this.h.door, C = this.h.crowd; for (const [id, e] of C.W) { const v = D.holoOf(id); let s = this.S.get(id); if (s && s.root !== e.w.root) { s.dispose(); this.S.delete(id); s = null; } if (!v && !s) continue; if (!s) { s = new Piece(e.w.root, false); this.S.set(id, s); e.w.b.wrist = s.goal; } const p = e.w.b;
      if (v) { if (!s.up) this.snd.cloth(p.x, p.z); if (s.t !== v.t) { if (s.up && s.t != null) { s.n++; this.snd.notch(p.x, p.z); s.arm.tap = { t: 0, ring: true }; } s.t = v.t; } if (s.open !== !!v.o) { s.open = !!v.o; this.snd[s.open ? 'open' : 'shut'](p.x, p.z); s.arm.tap = { t: 0.06, ring: false }; } s.up = true; s.idle = 0; } else if (s.up) { if (s.open) this.snd.shut(p.x, p.z); s.up = s.open = false; } else if ((s.idle = (s.idle || 0) + dt) > 1.5) { s.dispose(); e.w.b.wrist = null; this.S.delete(id); continue; } s.arm.on = s.up; }
    for (const [id, s] of this.S) if (!C.W.has(id)) { s.dispose(); this.S.delete(id); }
  }
  worn(s, w, dt) { const out = w.b.arms[0].out, k = w.b.B.handScale || 1; s.step(dt, out, k, s.t != null ? this.where(s.t) : null); s.look.show(w.b.arms[0].w > 0.02); if (!s.holo) return; const h = w.b.k.hc, d = _f.subVectors(h, _top); d.y *= 0.35; d.normalize(); _x.set(d.z, 0, -d.x).normalize(); _u.crossVectors(d, _x).normalize(); _at.copy(_top).addScaledVector(_u, 0.2 + 0.01 * Math.sin(this.T * 1.3)).addScaledVector(d, -0.05); s.holo.set(_at, _x, _u, 0.42, _top, s.beam, this.T); }

  // ---- after everybody has moved and the camera stands: the watches on their arms, the light before his eyes. at: his place as the others get it; floor(x, z)
  after(dt, cam, at, floor) {
    for (const [id, s] of this.S) { const w = this.h.crowd.get(id); if (w) this.worn(s, w, dt); /* (gone this very moment: `others` takes it off) */ } const P = this.P, me = this.h.me(); if (!P || !me) return; const w = me.b.arms[0].w;
    P.t = this.t; P.step(dt, me.b.arms[0].out, me.b.B.handScale || 1, this.t != null ? this.where(this.t) : null); P.look.show(w > 0.02 || this.eye.pitch < -0.45);
    // the hologram: before his eyes, square to them, where the arm holds it, softer than the arm
    const V0 = this.view, half = Math.tan(cam.fov * PI / 360), k = FEEL.size, H = this.sway.h; ways(V0.yaw, V0.pitch, _x, _u, _f); const D = HOLD.H[2]; let W = 2 * half * cam.aspect * D * k; W = Math.min(W, 2 * half * D * 0.64 * 16 / 9);
    _at.copy(cam.position).addScaledVector(_x, HOLD.H[0] + H[0] * 1.5).addScaledVector(_u, HOLD.H[1] + FEEL.high + H[1] * 1.5).addScaledVector(_f, D); const r = H[2], c = Math.cos(r), s = Math.sin(r); _p.copy(_x).multiplyScalar(c).addScaledVector(_u, s); _u.multiplyScalar(c).addScaledVector(_x, -s); _x.copy(_p);
    const U = this.holo.u; U.uSolid.value = FEEL.solid; U.uSig.value = damp(U.uSig.value, this.sig, 16, dt); if (P.beam <= 0.01) this.holo.hide(); else this.holo.set(_at, _x, _u, W, P.arm.top, P.beam, this.T);
    if (this.t != null && (this.up || P.beam > 0)) { const [n, c2] = this.who(this.t); this.name.write(n, c2); U.uName.value = this.name.t; const h = 0.078; U.uTag.value.set(0.028, 0.05, h * 9 / 16 * 384 / 72, h); }
    _p.copy(P.arm.top).addScaledVector(_u, 0.062); this.name.set(_p, _x, _u, 0.021, this.up ? clamp((w - 0.7) * 4, 0, 1) * (1 - Math.min(1, P.beam * 3)) : 0);
    this.stream(cam, me); this.twin(dt, at, floor);
  }
  who(id) { const n = this.h.name(id); if (id === CAT) return [n, '#f09a3e']; const p = this.h.door.people.get(id), e = this.h.crowd.W.get(id), c = p && CAST_BY_ID[p.person]; return [n, hex((c && c.color) || (e && e.w.actor.spec.shirt) || '#8fe0ff')]; }
  // somebody has his eyes in his watch: they are told to the house, 20 times a second
  spied() { const D = this.h.door; if (!D.me) return false; for (const p of D.people.values()) { if (p.id === D.me.id) continue; const v = D.holoOf(p.id); if (v && v.o && v.t === D.me.id) return true; } return false; }
  stream(cam, me) { const D = this.h.door; if (!this.spied()) { this.sent = null; return; } this.sent = packEye(cam, me && me.shown && !me.legsOnly && !me.bare ? 1 : 0, this.sent); D.stream('eye:' + D.me.id, this.sent); }
  // himself, whole, as the others see him: only in the hologram, when the one he looks through sees him
  twin(dt, at, floor) {
    const D = this.h.door; if (!this.open || !D.me) { if (this.dbl && this.P.beam <= 0) { this.dblP.dispose(); this.dbl.dispose(); this.dbl = this.dblP = null; } return; } if (!this.dbl) { const p = D.people.get(D.me.id) || D.me; this.dbl = new Walker(p.person, p.name, this.h.scene, { low: true, seed: 2 }); this.dblP = new Piece(this.dbl.root, false); this.dbl.b.wrist = this.dblP.goal; }
    const w = this.dbl, s = this.dblP; w.b.drunk = this.h.me().b.drunk; w.b.low = this.h.me().b.low; s.arm.on = s.up = this.up; s.open = this.open; s.t = this.t; s.n = this.P.n; w.move(dt, at, floor, null); w.show(false); this.worn(s, w, dt);
  }

  // ---- the picture in it, before the house's own is drawn (main.js frame)
  get wants() { return this.open && this.P && this.t != null; }
  shoot(now) {
    const h = this.h, q = !this.wants && this.witness ? this.S.get(this.witness) : null, W0 = this.shown; if (W0 && W0 !== q) { W0.holo.u.uMode.value = 1; this.shown = null; }
    if (q && q.open && q.holo && q.t != null) { this.shown = q; q.holo.u.uMode.value = 0; q.holo.u.uSolid.value = FEEL.solid; this.through(now, q.t, q.holo.u); q.holo.u.uSig.value = this.sig; return; }   // (somebody at his table cheats: his hologram is a real one for whoever sits there. seated.js)
    if (!this.wants) { h.house.peek = null; h.house.wants = null; return; } this.through(now, this.t, this.holo.u);
  }
  // the picture of what `t` sees, into the hologram U
  through(now, t, U) {
    const h = this.h, D = h.door, own = !!D.me && t === D.me.id; if (now < this.due) return; const e = own ? { x: h.cam.position.x, y: h.cam.position.y, z: h.cam.position.z, q: h.cam.quaternion, fov: h.cam.fov, flags: 0 } : this.eyes.of(t);
    if (e.none) { this.sig = 0; h.house.peek = null; this.due = now + 0.1; return; } if (e.pic) { h.house.peek = null; U.uPic.value = this.eyes.picture(e.pic); this.sig = 1; this.due = now + 0.05; return; }
    // nothing is drawn of a room that isn't built yet: it is asked for, snow till then
    const r = h.at(e.x, e.z); if (!r) { this.sig = 0; this.due = now + 0.1; return; } h.house.wants = r.id; if (!h.house.near(r.id)) { this.sig = 0; this.due = now + 0.15; return; }
    this.due = Math.max(now + 0.6 / FEEL.rate, this.due + 1 / FEEL.rate); const W = t !== CAT && !own && h.crowd.W.get(t), un = this.stage(W, t); if (this.bare) this.bare(true);   /* (a game's own: what only the hologram shows, seated.js) */ const ok = this.eyes.shoot(e, { see: (v, rm) => { const vis = h.see(v, rm); if (this.dbl) this.dbl.show(vis.has((h.at(this.eye.x, this.eye.z) || {}).id)); if (W) W.w.see(!!(e.flags & 1)); return vis; }, lamps: h.lamps, back: () => { un(); h.back(); } }); if (this.bare) this.bare(false);
    if (ok) { h.house.peek = this.eyes.rooms; U.uPic.value = this.eyes.tex; this.sig = 1; }
  }
  // what is different while the picture is taken: he has no head before his own eyes and no name over it; my hands and my light aren't there, I am; and if he looks at me through his, he sees what I see: it goes on into itself
  stage(W, t = this.t) {
    const me = this.h.me(), my = me.shown, L = [this.holo.m, this.holo.b, this.name.m].map((m) => [m, m.visible]); me.show(false); for (const [m] of L) m.visible = false; let un = () => {};
    if (W) { const w = W.w, B = w.bones2, keep = [3, 4, 5, 6, 7].map((i) => B[i].matrixWorld.clone()), head = w.headG.visible, tag = w.tag.visible, s = this.S.get(t); w.headG.visible = w.tag.visible = false; for (const i of [3, 4, 5, 6, 7]) B[i].matrixWorld.copy(w.bw[2]).multiply(_m.makeTranslation(0, w.b.B.neckBase.y - 0.05, w.b.B.neckBase.z)).multiply(_m2.makeScale(0, 0, 0)); const D = this.h.door, both = s && s.holo && s.t === (D.me && D.me.id), u = both && s.holo.u; if (both) { u.uMode.value = 0; u.uPic.value = this.eyes.tex || u.uPic.value; u.uSig.value = this.eyes.tex ? 1 : 0; }
      un = () => { [3, 4, 5, 6, 7].forEach((i, k) => B[i].matrixWorld.copy(keep[k])); w.headG.visible = head; w.tag.visible = tag; if (both) { u.uMode.value = 1; u.uSig.value = 0; } }; }
    return () => { un(); if (this.dbl) this.dbl.show(false); me.show(my); for (const [m, v] of L) m.visible = v; };
  }

  // ---- the sliders: ?feel in the address, P with the wrist up
  panel() {
    if (this.box) { this.box.remove(); this.box = null; return; } const D = document, b = this.box = D.createElement('div'); b.style.cssText = 'position:fixed;right:16px;top:16px;z-index:60;width:250px;padding:14px 16px;background:#0c1a26;color:#e8f6ff;font:14px/1.3 system-ui,sans-serif;border:2px solid #6cdcff;border-radius:10px;user-select:none'; if (D.pointerLockElement && this.h.loosen) this.h.loosen();
    for (const k of Object.keys(NAMES)) { const l = D.createElement('label'), v = D.createElement('span'), i = D.createElement('input'), set = () => { v.textContent = (+i.value).toFixed(k === 'rate' ? 0 : 2); }; l.style.cssText = 'display:block;margin-bottom:9px'; l.textContent = NAMES[k] + ' '; v.style.cssText = 'float:right;font-variant-numeric:tabular-nums'; i.type = 'range'; [i.min, i.max] = RANGE[k]; i.step = k === 'rate' ? 1 : 0.01; i.value = FEEL[k]; i.dataset.feel = k; i.style.cssText = 'display:block;width:100%;margin:3px 0 0;accent-color:#ff6a1a'; set(); i.oninput = () => { FEEL[k] = +i.value; set(); }; l.append(v, i); b.append(l); }
    const c = D.createElement('button'); c.textContent = 'Copy settings'; c.style.cssText = 'width:100%;padding:8px;border:0;border-radius:6px;background:#6cdcff;color:#0c1a26;font:600 14px system-ui,sans-serif;cursor:pointer'; c.onclick = async () => { const s = 'watch: ' + JSON.stringify(FEEL); try { await navigator.clipboard.writeText(s); c.textContent = 'Copied'; } catch { c.textContent = s; } setTimeout(() => { c.textContent = 'Copy settings'; }, 1500); }; b.append(c); D.body.append(b);
  }
}
const _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4();
