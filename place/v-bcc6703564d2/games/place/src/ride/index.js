// THE BENCH in the house: it looks at the room's state and the clock, says where the bench and everybody on it are this moment, takes his eyes along, and keeps the outside ready while he is
// about the hall. Who sits and when it goes: clock.js. What happens: way.js, ways/ (data). How it looks: looks/. What the house must do for it is few lines in main.js (search `ride`).
//
// THE TRICK: a trap door. The floor falls open under the bench and it goes straight down, as it stands, he looking at the room: the room goes up out of his picture, a dark shaft streams up past
// his face (shaft.js), and out of its bottom he falls over the ride's own world (`far`). Those who stay see the same: the floor opens, the bench drops, the floor claps shut.
import * as THREE from 'three';
import { near } from './near.js';
import { phase, who, WAIT } from './clock.js';
import { Nap, WAKE, lids } from './nap.js';
import { WAYS, wayOf, take } from './ways.js';
import { ease } from './way.js';
import { BENCH } from './bench.js';
import { lookOf } from './looks/index.js';
import { rideSound } from './sound.js';
import { KIT } from '../../../mau-mau/src/view/mats.js';
const PI = Math.PI, KEEP = 180, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const breath = () => new Promise((go) => { let t = 0, q = 0; const f = () => { clearTimeout(t); cancelAnimationFrame(q); go(); }; t = setTimeout(f, 80); q = requestAnimationFrame(() => { clearTimeout(t); t = setTimeout(f, 0); }); });
export class Ride {
  // o: { H, scene, house, door, snd, renderer, cam, state (the house's), params }
  constructor(o) {
    Object.assign(this, o); this.r = [...o.H.rooms.values()].find((r) => r.def.bench) || null; this.t = -1; this.k = 'home'; this.way = null; this.look = { yaw: 0, pitch: 0 }; this.sent = 0; this.usedAt = 0; this.outT = 0; this.sound = rideSound(o.snd); this.cover = document.getElementById('black'); this.napping = null;
    this.sitting = o.H.uses.filter((u) => u.sits); this.seats = this.sitting.filter((u) => u.ride);
    for (const u of this.sitting) u.does = () => this.does(u); if (!this.r) return;
    const P = o.params, B = (this.B = this.r.def.bench), r = this.r; if (P.has('way')) take(P.get('way')); this.wantLook = P.get('ridelook');
    const out = (this.out = (q, x, z) => { const s = Math.sin(q.yaw), c = Math.cos(q.yaw); return [q.x + x * c + z * s, q.z - x * s + z * c]; }), [hx, hz] = out(r, ...B.at); this.D = { x: hx, y: r.y, z: hz };
    this.home = new THREE.Matrix4().makeRotationY(B.yaw + r.yaw).setPosition(hx, r.y, hz); this.homeI = this.home.clone().invert();   // (the bench at its place: he looks along +z)
    this.F = this.home.clone().multiply(new THREE.Matrix4().makeRotationY(-PI)); this.FI = this.F.clone().invert(); this.up = new THREE.Vector3(0, 1, 0).transformDirection(this.F); this.far = new THREE.Group(); this.far.matrixAutoUpdate = false; this.far.matrix.copy(this.F); this.far.visible = false; this.far.matrixWorldNeedsUpdate = true; o.scene.add(this.far); this.far.updateMatrixWorld(true);
    this.M = this.home.clone(); this.C = new THREE.Matrix4(); this.M2 = new THREE.Matrix4(); this.C2 = new THREE.Matrix4(); this.M3 = new THREE.Matrix4(); this.C3 = new THREE.Matrix4(); this.p = {}; this.solid = this.r.solids[B.solid]; this.solid0 = [...this.solid]; this.nap = new Nap(o); for (const u of this.seats) u.when = () => this.k !== 'away';
  }
  get bench() { return this.state[this.r.id].bench; }
  get away() { return this.k === 'away'; }
  wayNow() { const S = this.bench; return wayOf(S.first != null ? S.n : S.n + 1) || Object.values(WAYS)[0]; }
  // --- the outside: built a piece at a time while he is about, let go when nobody has been on it for a while
  async build() {
    if (this.stand || !this.r) return; const W = this.wayNow(), me = (this.stand = { way: W, ready: false, gone: false, G: new THREE.Group(), pieces: [], look: null }); this.far.add(me.G);
    const add = (m, t0 = W.T.out, t1 = W.total) => { m.traverse((q) => { q.frustumCulled = false; }); me.G.add(m); m.visible = false; me.pieces.push({ m, t0, t1 }); return m; };
    try { me.look = await (await lookOf(this.wantLook || W.d.look))({ way: W, THREE, breath, add, gone: () => me.gone }); } catch (e) { console.error('ride', e); } if (me.gone) { if (me.look && me.look.free) me.look.free(); return; }
    if (me.look.inverse) me.look.inverse(this.F.clone().invert());
    // each piece once on the card before anybody rides: a picture of four dots, made like the real one (isXRRenderTarget: three.js builds other shaders for an ordinary target, and then all of them again in the drop).
    // First the shaders are only asked for (the card's driver works beside the page), then the picture brings the rest over
    const R = this.renderer, tgt = new THREE.WebGLRenderTarget(4, 4, { colorSpace: R.outputColorSpace }); tgt.isXRRenderTarget = true; const on = (f) => { const was = R.getRenderTarget(); R.setRenderTarget(tgt); try { return f(); } finally { R.setRenderTarget(was); } };
    const lights = [], stage = new THREE.Scene(); this.scene.traverseVisible((o) => { if (o.isLight) lights.push(o); }); stage.fog = this.scene.fog;   // (the piece alone, in the house's light: with other lights it would be other shaders again. It keeps its place in the house: only listed here)
    for (const q of me.pieces) { if (me.gone) break; await breath(); await Promise.race([on(() => R.compileAsync(q.m, this.cam, this.scene)), new Promise((go) => setTimeout(go, 4000))]).catch((e) => console.warn('ride', e)); if (me.gone) break; await breath(); const v = q.m.visible; q.m.visible = true; this.far.visible = true; stage.children = [q.m, ...lights]; on(() => R.render(stage, this.cam)); q.m.visible = v; } stage.children = []; tgt.dispose(); this.far.visible = !!this.mine && this.t >= 0; if (!me.gone) me.ready = true;
  }
  letGo() { const s = this.stand; if (!s) return; s.gone = true; this.stand = null; this.far.remove(s.G); s.G.traverse((q) => { if (q.geometry && !q.geometry.userData.shared) q.geometry.dispose(); }); if (s.look && s.look.free) s.look.free(); }
  get ready() { return !!(this.stand && this.stand.ready && this.near); }
  // --- every frame, before the people: where everything is. room: where he walks; mine: what he sits on
  tick(dt, { room, mine: at, now }) {
    if (!this.r) return; const mine = at && at.ride ? at : null, S = this.bench, live = this.house.live.get(this.r.id), B = this.B; this.now = now; this.at = at;
    if (!this.near && live && live.ready) { this.near = near(live, this.scene, this.home, B, this.out); this.dim = live.dim; }
    if (at) { const l = this.house.live.get(at.room); if (l && l.ready && !(l.play && l.play[at.name])) l.play = { ...(l.play || {}), [at.name]: { start: () => {}, end: () => {}, frame: (d, m) => this.mouse(m, d) } }; }
    const f = phase(S, now); this.k = f.k; this.t = f.t; const W = (this.way = f.k === 'away' ? wayOf(S.n) : null), t = f.t; this.S = who(S, now); this.mine = !!mine && (!W || t < W.T.cut); this.nap.tick(dt, S, now, W);
    // the outside stands while he is about; on a slow machine the bench waits for it
    const about = room && room.id === this.r.id; if (about || mine) this.usedAt = now; if ((about || mine) && !W) this.sound.ahead(); if ((about || mine) && !this.stand && this.near) this.build(); else if (this.stand && this.stand.ready && !mine && (now - this.usedAt > KEEP || (!W && this.stand.way !== this.wayNow()))) this.letGo();
    if (mine) { const q = S.on[mine.name], me = this.door.me && this.door.me.id; if (q && q.id === me && !q.r && this.ready && now - this.sent > 0.5) { this.sent = now; this.door.act(mine.id, { k: 'ready' }); } if (S.first != null && S.go == null && now > S.first + WAIT && now - this.sent > 1) { this.sent = now; this.door.act(mine.id, { k: 'force' }); } }
    if ((this.lostT = (this.lostT || 0) + dt) > 1) { this.lostT = 0; for (const q of [...Object.values(this.S.on), ...Object.values(this.S.nap)]) if (!this.door.people.has(q.id)) this.door.act(`${this.r.id}/k0`, { k: 'lost', id: q.id }); }   // (his page closed under him)
    for (const u of this.sitting) { u.how = u.ride && this.away ? '' : undefined; u.turn = at === u ? clamp(this.look.yaw, -1.2, 1.2) : 0; u.nod = at === u ? clamp(this.look.pitch, -0.8, 0.8) : null; }
    // where the bench is: for him where the ride has it, for the others in the wall. inHall: there is the hall to be seen
    const p = this.p, seen = (this.seen = !!(W && this.mine)); this.inHall = !W || !seen || W.room(t); this.deep = W && !seen ? W.sunk(t) : 0; this.fallen = seen && t >= W.T.drop;
    if (seen) { W.pose(t, p); _m.compose(_v.set(p.x, p.y, p.z), _q.setFromEuler(_e.set(p.pitch, p.yaw, p.roll, 'YXZ')), _one); this.M.multiplyMatrices(this.F, _m); } else { this.M.copy(this.home).multiply(_m.makeTranslation(0, -this.deep, 0)); }
    this.C.multiplyMatrices(this.M, this.homeI);
    // broken in two: the others' half goes its own way (on every screen he who looks is the one who falls)
    if (mine) { let x = 0; for (const k in S.on) if (k !== mine.name) x += +mine.name[1] - +k[1]; this.them = Math.sign(x) || (mine.name === 'k0' ? -1 : 1); } const q2 = seen ? W.apart(t, _a, 1) : null; this.split = !!q2; if (q2) { _m.compose(_v.set(q2.x, q2.y, q2.z), _q.setFromEuler(_e.set(q2.pitch, q2.yaw, q2.roll, 'YXZ')), _one); this.M2.multiplyMatrices(this.F, _m); this.C2.multiplyMatrices(this.M2, this.homeI); const q3 = W.apart(t, _a, -1); _m.compose(_v.set(q3.x, q3.y, q3.z), _q.setFromEuler(_e.set(q3.pitch, q3.yaw, q3.roll, 'YXZ')), _one); this.M3.multiplyMatrices(this.F, _m); this.C3.multiplyMatrices(this.M3, this.homeI); }   // (who sits on his left, on his right)
    const N = this.near; if (N) {
      N.show(live.group.visible || seen, seen && !this.inHall); const k = !W ? 0 : seen ? (this.fallen ? Math.min(1, (t - W.T.drop) / 0.09) : 0) : W.trap(t); if (k !== this.fl || seen !== this.flMine) N.trap((this.fl = k), (this.flMine = seen)); N.shaft.show(this.fallen && W.far(t) < 90, seen ? W.v(t) : 0);
      if (this.split) { N.seat.visible = false; N.stubs.forEach((m, i) => { m.visible = true; m.matrix.copy(mine && +mine.name[1] === i ? this.M : mine && i > +mine.name[1] ? this.M3 : this.M2); m.matrixWorldNeedsUpdate = true; }); } else if (N.stubs[0].visible) for (const m of N.stubs) m.visible = false;
      { const q = seen ? W.act(t) : null; N.split(this.M, this.them, q && q.act.split && t > W.T.line ? q.u - q.act.split : -1); }
      N.seat.matrix.copy(this.M); N.seat.matrixWorldNeedsUpdate = true; N.dim.value = 1; N.seatDim.value = seen ? 1 + 3 * W.sky(t) : Math.exp(-this.deep / 0.9);
      // the slipper stood on the trap door too: with him, a little its own way; for the others down the hole after the bench. The ladder stays
      for (const q of N.things) { if (q.name !== 'slipper') continue; if (!seen) { q.m.matrix.copy(q.M); q.m.matrix.elements[13] -= this.deep; q.m.matrixWorldNeedsUpdate = true; N.slipDim.value = Math.exp(-this.deep / 0.9); continue; } const o = W.loose(q.name, t, _o); _m.makeTranslation(o.side, -o.down, -o.lift).premultiply(this.F).multiply(this.FI).multiply(q.M); _m2.makeTranslation(0, q.mid, 0).multiply(_m3.makeRotationFromEuler(_e.set(o.spin[0] * o.u, o.spin[1] * o.u, o.spin[2] * o.u, 'YXZ'))).multiply(_m4.makeTranslation(0, -q.mid, 0)); q.m.matrix.multiplyMatrices(_m, _m2); q.m.matrixWorldNeedsUpdate = true; N.slipDim.value = 1 + 4.5 * W.sky(t); }
    }
    this.far.visible = seen && t >= W.T.out; if (this.stand) { for (const q of this.stand.pieces) q.m.visible = this.far.visible && t >= q.t0 && t <= q.t1; if (this.far.visible && this.stand.look) this.stand.look.frame(t, dt, p); }
    // what stands in the way: the bench, while it is there
    if (this.fl > 0 && t < W.T.cut) { const [x0, z0, x1, z1] = this.hole || (this.hole = (() => { const [a, b, c, d] = B.trap, p = this.out(this.r, a, b), q = this.out(this.r, c, d); return [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1])]; })()); this.solid[0] = x0; this.solid[1] = z0; this.solid[2] = x1; this.solid[3] = z1; }   // (whoever stands where the floor opens is pushed aside)
    else if (this.deep > 0.5) this.solid[0] = this.solid[1] = this.solid[2] = this.solid[3] = 1e5; else for (let i = 0; i < 4; i++) this.solid[i] = this.solid0[i];
    if (this.outT > 0) { this.outT -= dt; if (this.outT <= 0 && this.outF) { const g = this.outF; this.outF = null; g(); } } this.over = !!mine && !!W && t >= W.T.cut; this.shade(Math.max(this.outF ? ease(1 - this.outT / 0.16) : 0, this.over ? 1 : 0, this.napping ? this.napping.lid : 0));
    this.sound.tick(dt, { t: W ? t : -1, way: W, mine: seen, at: [this.D.x, this.D.z], v: seen ? W.v(t) : 0 });
  }
  // the black over the picture, and his eyelids
  shade(k) { if (k === this.shaded) return; this.shaded = k; const c = this.cover; if (!c) return; this.lidded = k > 0; c.style.background = k > 0 && !this.napping ? `rgba(0,0,0,${k})` : lids(k); }
  // from the ride's end (or Tab in the middle of it) till he gets up: where he is, what he sees. Main's mode 'nap'
  sleep() { this.look.yaw = 0; this.look.pitch = -0.27; this.napping = { t: 0, lid: 1, n: null }; this.shade(1); return { ...this.nap.spot(1), room: this.nap.r }; }
  // one frame of it: { eye, at, up } up: he may get up now
  slumber(dt, dx, dy) {
    const N = this.napping, id = this.door.me && this.door.me.id, L = this.look; N.t += dt; const n = this.nap.of(id) || (N.t > 4 ? N.n || (N.n = { i: 1, at: this.now - WAKE.black }) : null); if (n) N.n = n; if (!n) return { at: this.nap.spot(1), eye: null, up: false };
    if (!this.house.near(WAKE.room) && N.t < 30) n.at = Math.max(n.at, this.now - WAKE.black + 0.1);   // (the room isn't there yet: his eyes stay shut)
    L.yaw = clamp(L.yaw - dx * 0.0021, -1.9, 1.9); L.pitch = clamp(L.pitch - dy * 0.0021, -1.2, 1.1); const eye = this.nap.eyes(n, L, this.now, N.t), s = this.nap.spot(n.i); N.lid = this.nap.lid; if (!N.clunk && this.now - n.at > WAKE.black + WAKE.open + 1.3) { N.clunk = true; this.sound.under(); } if (!N.tick || this.now - N.tick >= 1) { N.tick = this.now; this.sound.clock((N.tock = !N.tock)); } return { at: { ...s, yaw: s.yaw + clamp(L.yaw, -1.2, 1.2), pitch: clamp(L.pitch, -0.7, 0.7) }, eye, up: this.nap.awake, face: s.yaw };
  }
  wake() { this.napping = null; this.shade(0); this.door.act(`${this.r.id}/k0`, { k: 'wake' }); }
  // he wants out: a blink of black, and he wakes
  leave(f) { if (this.outF) return; this.outT = 0.16; this.outF = f; }
  // the mouse, while he sits: his head, as far round as he likes
  mouse({ dx, dy }, dt = 0.016) { const L = this.look, W = this.way; if (Math.abs(dx) + Math.abs(dy) > 0.4) this.own = 0.5; else this.own = Math.max(0, (this.own || 0) - dt); if (this.fallen && !this.own && W.glance(this.t) > 0) { const g = W.glance(this.t), k = 1 - Math.exp(-dt * 9); L.yaw += (this.them * 0.62 * g - L.yaw) * k; L.pitch += (-0.05 - 0.5 * g - L.pitch) * k; } else if (this.fallen && !this.own && (this.t < W.T.drop + 2 || this.split)) { const k = 1 - Math.exp(-dt * 4); L.yaw -= L.yaw * k; L.pitch += (-0.05 - L.pitch) * k; } L.yaw = Math.atan2(Math.sin(L.yaw - dx * 0.0021), Math.cos(L.yaw - dx * 0.0021)); L.pitch = clamp(L.pitch - dy * 0.0021, -1.35, 1.2); return { bar: 0, num: null, stay: this.away && !!this.seen, eye: { yaw: L.yaw - ((this.at && this.at.gaze) || 0), pitch: L.pitch + 0.08 } }; }
  sat(u) { this.look.yaw = u.gaze || 0; this.look.pitch = -0.08; if (!u.ride) return; this.sent = this.now; this.door.act(u.id, { k: 'sit', r: this.ready ? 1 : 0 }); }
  up_(u) { if (u.ride) this.door.act(u.id, { k: 'up' }); }
  viewOf(u) { const s = Math.sin(u.yaw), c = Math.cos(u.yaw); return { x: u.x + s * 0.17, y: u.y + 1.2, z: u.z + c * 0.17, yaw: u.yaw + (u.gaze || 0), pitch: -0.08, fov: 64 }; }
  // how somebody sits: hands on his knees; when it hangs and falls, hands and feet fly out ahead of him: that is down
  does(u) { const a = u.ride && this.seen ? this.way.arms(this.t) : 0; const he = this.at === u ? 1 : 0, r = this.split && !he ? this.way.reach(this.t) : 0; if (r > 0) return { kind: 'seat', x: u.x, y: u.y, z: u.z, yaw: u.yaw, h: BENCH.h, table: 0.95, reach: 0.34 * r, wide: 0.1, feet: 0.4 }; return { kind: 'seat', x: u.x, y: u.y, z: u.z, yaw: u.yaw, h: BENCH.h, table: 0.5 + a * (he ? 0.75 : 1.15), reach: a * (he ? 0.3 : 0.06), wide: a * (he ? 0.2 : 0.04), feet: a }; }
  rides(p) { return !!(this.away && Object.values(this.S.on).some((q) => q.id === p.id)); }
  // somebody under the blanket: where he is, how he sits
  asleep(p) { return this.r ? this.nap.does(p.id) : null; }
  show(p, v) { const n = this.r && this.nap.of(p.id); if (n) return this.nap.shown(n, this.now) && !!(this.house.vis && this.house.vis.has(WAKE.room)); return this.rides(p) ? this.mine || (v && (this.fl > 0 || this.t < this.way.T.drop)) : v; }
  rightOf(w) { if (!this.at) return false; const b = w.b, u = this.at; return (b.x - u.x) * Math.cos(u.yaw) - (b.z - u.z) * Math.sin(u.yaw) < 0; }
  // a body worked out sitting on the bench at its place, taken to where the bench is
  carry(w, on) {
    if (this.dim) { const b = w.b; let k = 1; if (on && this.inHall) { _v.set(b.x, b.y, b.z).applyMatrix4(this.C); k = this.dim(_v.x, _v.z) * Math.exp(-this.deep / 0.9); } else if (!on && b.y < this.r.y + 0.5 && Math.hypot(b.x - this.D.x, b.z - this.D.z) < 5) k = this.dim(b.x, b.z); this.gloom(w, k); }
    if (!on && !w.carried) return; const R = w.root; w.carried = on; if (on && w.body.bindMode !== THREE.DetachedBindMode) w.body.bindMode = THREE.DetachedBindMode; R.matrixAutoUpdate = false; if (on) R.matrix.copy(this.split && !w.me ? (this.rightOf(w) ? this.C3 : this.C2) : this.C); else R.matrix.identity(); R.matrixWorldNeedsUpdate = true; if (w.tag && !w.me) w.tag.visible = !on; if (on && this.seen && this.way.howl(this.t)) w.b.mood = { t: 0.2, mouth: 'howl', lift: 0.9 };
  }
  // how much of the room's light gets to a body. In the half dark his own copies of his stuffs, turned down, the light along their edges too (the same shaders, so nothing is compiled);
  // in the dark corner nothing at all: black, no outline. What is left of him are his eyes, and the glint on his glasses
  gloom(w, k) {
    k = Math.round(k * 50) / 50; if (k === (w.gloomy ?? 1)) return; w.gloomy = k; const eyes = w.headG.children.slice(0, 2), e = ease((k - 0.35) / 0.65);
    w.root.traverse((m) => {
      if (!m.isMesh || !m.material || eyes.includes(m) || m === w.lens || (m.material.isMeshBasicMaterial && m.material !== BLACK)) return; const M = m.userData.lit0 || (m.userData.lit0 = m.material); if (k >= 1) { m.material = M; return; } if (k <= 0.35) { m.material = BLACK; return; }
      let D = m.userData.dim0; if (!D || D.userData.of !== M) { const u = M.userData; M.userData = {}; D = M.clone(); M.userData = u; D.userData = { ...u, of: M, rim: { value: new THREE.Color() } }; D.onBeforeCompile = function (sh, r) { M.onBeforeCompile.call(M, sh, r); if (sh.uniforms.uKRim) sh.uniforms.uKRim = D.userData.rim; }; D.customProgramCacheKey = () => M.customProgramCacheKey(); m.userData.dim0 = D; }
      D.color.copy(M.color).multiplyScalar(e); if (D.emissive) D.emissive.copy(M.emissive).multiplyScalar(e); D.userData.rim.value.copy(KIT.rim.value).multiplyScalar(e); m.material = D; });
    if (w.tag && !w.me) w.tag.material.opacity = e;
  }
  // his eyes, from the bench at its place to where it is now
  eyes(e) { _q.setFromEuler(_e.set(e.pitch, e.yaw + PI, e.roll || 0, 'YXZ')).premultiply(_q2.setFromRotationMatrix(this.C)); _e.setFromQuaternion(_q, 'YXZ'); _v.set(e.x, e.y, e.z).applyMatrix4(this.C); e.x = _v.x; e.y = _v.y; e.z = _v.z; e.pitch = _e.x; e.yaw = _e.y - PI; e.roll = _e.z; e.fov += 15 * ease(this.way.v(this.t) / 90) + 9 * this.way.mayhem.kick(this.t); }
  // the lamps for the people, out there: the look's sun and its sky. In the hall the house's own go on
  lights(pts, hemi, scene) {
    if (this.inHall) { this.unlight(pts, hemi, scene); return; } if (!this.lit) { this.lit = true; this.bg = scene.background.clone(); } const L = this.stand && this.stand.look && this.stand.look.light(this.t, this.p); if (!L) return;
    const dim = this.way.sky(this.t); scene.background.copy(L.sky); hemi.position.copy(this.up); hemi.color.copy(L.hi).multiplyScalar(PI * dim); hemi.groundColor.copy(L.lo).multiplyScalar(PI * dim); _v.set(this.p.x, this.p.y, this.p.z); pts.forEach((q, i) => { const l = L.lamps[i]; if (!l) { q.intensity = 0; return; } q.position.set(this.p.x + l.dir[0] * 40, this.p.y + l.dir[1] * 40, this.p.z + l.dir[2] * 40).applyMatrix4(this.F); q.color.copy(l.color); q.distance = 0; q.intensity = l.power * PI * 1600 * dim; });
  }
  unlight(pts, hemi, scene) { if (!this.lit) return; this.lit = false; for (const q of pts) q.distance = 9; hemi.position.set(0, 1, 0); scene.background.copy(this.bg); }
  get sight() { return this.fallen ? (this.stand && this.stand.look && this.stand.look.far) || 60 : 60; }   // (how far he sees)
}
const BLACK = new THREE.MeshBasicMaterial({ color: 0x000000, toneMapped: false });
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler(), _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _m3 = new THREE.Matrix4(), _m4 = new THREE.Matrix4(), _v = new THREE.Vector3(), _one = new THREE.Vector3(1, 1, 1), _o = {}, _a = {};
