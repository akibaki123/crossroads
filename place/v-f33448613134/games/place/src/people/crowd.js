// Everybody else in the house: a Walker each, moved by what the door says about him; whoever sits holds his cards (backs only), bots sit down on free chairs.
import * as THREE from 'three';
import { Walker } from './walker.js';
import { FAR } from './far.js';
import { floorAt, roomAt, inDark, wrap } from '../plan.js';
import { level, unpackHold } from '../drunk.js';
import { customOf, isCustom, forget } from '../../../mau-mau/src/view/custom.js';
import { bodySteps } from '../../../mau-mau/src/view/bodies.js';

let BACKS = null; const backMat = () => { if (BACKS) return BACKS; const c = document.createElement('canvas'); c.width = 64; c.height = 90; const x = c.getContext('2d'); x.fillStyle = '#fbf4e4'; x.fillRect(0, 0, 64, 90); x.fillStyle = '#a8242c'; x.fillRect(5, 5, 54, 80); x.strokeStyle = '#f0c878'; x.lineWidth = 2; for (let i = -90; i < 90; i += 11) { x.beginPath(); x.moveTo(5, i); x.lineTo(59, i + 54); x.moveTo(59, i); x.lineTo(5, i + 54); x.stroke(); } x.fillStyle = '#fbf4e4'; x.fillRect(0, 0, 64, 5); x.fillRect(0, 85, 64, 5); x.fillRect(0, 0, 5, 90); x.fillRect(59, 0, 5, 90); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (BACKS = new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide })); };
const cardGeo = new THREE.PlaneGeometry(0.075, 0.108), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1), _e = new THREE.Euler();
export function fanOf(w) { const f = new THREE.InstancedMesh(cardGeo, backMat(), 14); f.frustumCulled = false; f.count = 0; w.root.add(f); w.fan = f; return f; }
// the cards stand up out of his left fist, spread; the backs look away from him
export function drawFan(w, n) {
  if (!n) { if (w.fan) w.fan.visible = false; return; } const f = w.fan || fanOf(w), a = w.b.arms[0], o = a.out; f.visible = a.w > 0.6; f.count = Math.min(14, n); const st = Math.min(0.2, 1.25 / f.count), k = 0.05;
  for (let i = 0; i < f.count; i++) { const an = ((f.count - 1) / 2 - i) * st; _e.set(0, 0, an); _q.setFromEuler(_e); _p.set(-Math.sin(an) * 0.1, Math.cos(an) * 0.1, i * 0.0012); _m.compose(_p, _q, _s); _q.setFromRotationMatrix(new THREE.Matrix4().makeBasis(o.X, o.Z, new THREE.Vector3().copy(o.Y).negate())); _p.copy(o.W).addScaledVector(o.Z, 0.1).addScaledVector(o.Y, -0.02 + k * 0); f.setMatrixAt(i, _m.premultiply(new THREE.Matrix4().compose(_p, _q, _s))); }
  f.instanceMatrix.needsUpdate = true;
}
// who stands in for the game's own player on side k: somebody nobody in the house is
const castOf = (us, k, D) => { const L = us.slice().sort((a, b) => a.seat - b.seat).map((u) => u.bot), used = new Set([...D.people.values()].map((p) => p.person)), free = [...L, 'zile', 'deda', 'kum', 'mica', 'zoki', 'gaga', 'cica', 'sef'].filter((c) => !used.has(c)); return !used.has(L[k]) ? L[k] : free.filter((c) => !L.includes(c))[k % 4] || free[0]; };
export class Crowd {
  constructor(H, scene, door, useOf, o = {}) { this.H = H; this.scene = scene; this.door = door; this.useOf = useOf; this.o = o; this.W = new Map(); this.pos = []; this.bots = new Map(); this.n = 0; this.made = new Map(); }
  // a made person's body takes a moment: made a step at a time between the pictures, and he stands there once it is done (6 s at most: then at once)
  ready(id) { if (!isCustom(id) || !this.door.idle) return true; let S = this.made.get(id); if (!S) { S = { t: performance.now(), done: false }; this.made.set(id, S); const low = !!this.o.low; this.door.idle(function* () { const P = customOf(id); yield 20; if (P) yield* bodySteps(P.spec, low); S.done = true; }); } return S.done || performance.now() - S.t > 6000; }
  // somebody has gone (or has another face now): what was made for him alone goes too, unless one of us still wears it
  letGo(id) { if (!isCustom(id)) return; const D = this.door; if ((D.me && D.me.person === id) || [...this.W.values()].some((e) => e.person === id)) return; this.made.delete(id); forget(id); }
  // what somebody is at, for gait.js
  does(u, who, tab) {
    if (!u) return null; if (u.does) return u.does(who && who.id); if (u.kind === 'machine') return { kind: 'machine', ...u.hands }; if (u.kind === 'seat') { const k = tab && tab.who ? tab.who.findIndex((q) => q.chair === u.seat) : -1, q = k >= 0 ? tab.who[k] : null; return { kind: 'seat', x: u.x, y: u.y, z: u.z, yaw: u.yaw, h: u.chair, table: 0.755, cards: q ? q.cards : 0, turn: q ? tab.turn === k : false }; } if (u.bowl != null) return { kind: 'wee' }; if (u.sick) return { kind: 'sick' }; return null; }
  floor(x, z, y) { const f = floorAt(this.H, x, z, true); /* (y: his feet, or as high over the floor as he is in a hop) */ return f == null || Math.abs(f - y) > 0.9 ? y : f; }
  // who stands where the eyes look, asked again when they are where this picture is taken from
  see(vis) { const one = (w, x, z) => { const rm = roomAt(this.H, x, z); w.see(!rm || vis.sees(rm.id, x, z, 1.3)); }; for (const [id, e] of this.W) if (e.o) { if (this.o.ride && this.o.ride.rides({ id })) e.w.see(true); else one(e.w, e.o.x, e.o.z); } for (const b of this.bots.values()) if (b.u) one(b.w, b.u.x, b.u.z); }
  update(dt, vis, cam) {
    const D = this.door, seen = new Set(); this.pos.length = 0; let made = false;
    for (const p of D.people.values()) {
      if ((D.me && p.id === D.me.id) || (D.inBay && D.inBay(p.id))) continue; /* (in the casino town: in no room of the house) */ let o = D.at(p.id, dt); if (!o) continue; if (this.o.aside) o = this.o.aside(p.id, o);   /* (out of the way of who aims, on his own screen) */ seen.add(p.id); let e = this.W.get(p.id);
      if (e && e.person !== p.person) { e.w.dispose(); this.W.delete(p.id); this.letGo(e.person); e = null; } if (!e) { if (made || !this.ready(p.person)) continue; made = true; e = { w: new Walker(p.person, p.name, this.scene, { low: this.o.low, seed: 3 + this.n++ }), person: p.person, step: 0 }; this.W.set(p.id, e); }
      const u = p.use ? this.useOf(p.use) : null, tab = u && u.table ? D.table(u.table) : null, B0 = this.o.ride, zz = B0 && B0.asleep(p), rm = roomAt(this.H, o.x, o.z), v0 = !vis || !rm || vis.has(rm.id), v = B0 ? B0.show(p, v0) : v0, off = B0 && B0.rides(p); e.w.show(v); e.o = o; e.u = u; if (!off) this.pos.push(o); e.away = p.away;
      const far = cam ? Math.hypot(o.x - cam.x, o.z - cam.z) : 0; e.acc = (e.acc || 0) + dt; if (!v && ++e.step % 6) continue; if (!off) e.w.dim(inDark(rm, o.x, o.z)); { const [i, o2] = vis && vis.size > 2 ? [FAR.WIN, FAR.WOUT] : D.people.size > FAR.FREE + 1 ? [FAR.IN, FAR.OUT] : [FAR.AWAY, FAR.BACK]; e.w.far(far > (e.w.light ? o2 : i)); }
      { const B = e.w.b, S = this.o.state ? this.o.state() : null, L = level(S && S.drink[p.id], D.now()), h = unpackHold(o.hold | 0); B.drunk = L.show; B.limp = this.o.limp ? this.o.limp(p.id, e.w) : null; B.down = L.down && !B.limp ? 1 : 0; B.low = o.go & 4 ? 1 : 0; B.four = o.go & 16 ? 1 : 0; B.float = !!(o.go & 32); B.up = !!(o.go & 8); B.cock = o.go & 64 ? Math.min(1, (B.cock || 0) + e.acc / 0.16) : Math.max(0, (B.cock || 0) - e.acc / 0.2); B.air = B.float ? 0.3 : B.up ? Math.max(0, o.y - (floorAt(this.H, o.x, o.z) ?? o.y)) : 0; // what he drank, what is in his hand
        if (!h) B.hold = null; else { if (!B.hold || B.hold.kind !== h.kind) B.hold = { kind: h.kind, u: 0, full: h.full, low: 0, k: 0, from: B.arms[0].out.W.clone(), v: h.v }; const H2 = B.hold; H2.k = Math.min(1, H2.k + e.acc / 0.45); H2.u = Math.max(0, Math.min(1, H2.u + (h.up ? e.acc : -e.acc) / 0.32)); H2.full = h.full; } }
      const up = [e.w.b.legs[0].up, e.w.b.legs[1].up], d = zz || this.does(u, p, tab); e.w.move(e.acc, zz ? { ...o, x: zz.x, y: zz.y, z: zz.z, yaw: zz.yaw + Math.max(-1.2, Math.min(1.2, wrap(o.yaw - zz.yaw))) } : o, (x, z) => (e.w.b.float ? o.y : this.floor(x, z, o.y)), d); if (B0) B0.carry(e.w, !!off); e.acc = 0; drawFan(e.w, d && d.cards); { const q = this.o.lost && this.o.lost(p.id); if (q || e.w.lost) e.w.vanish(q); } if (cam && e.w.b.k.hc.distanceToSquared(cam) < 0.085) e.w.show(false);   // (his eyes would be inside that head: not drawn for the moment he goes through)
      if (this.o.onStep && !e.w.b.lw) for (let i = 0; i < 2; i++) if (up[i] && !e.w.b.legs[i].up) this.o.onStep(e.w.b.legs[i], e.w.b.v, rm, false, e.w.b);
    }
    for (const [id, e] of this.W) if (!seen.has(id)) { e.w.dispose(); this.W.delete(id); this.letGo(e.person); }
    // the bots of a table that is being played, on the chairs nobody has
    const want = new Map(); for (const u of this.H.uses) { if (!u.table) continue; if (!want.has(u.table)) want.set(u.table, []); want.get(u.table).push(u); }
    const keep = new Set(); for (const [tid, us] of want) { const tab = D.table(tid), side = us[0].kind !== 'seat'; if (!tab || !tab.who || (side && !tab.play && !D.sitting(tid).length)) continue;   // (side: they stand round it, each at his own; gone when nobody plays)
      const taken = new Set([...D.people.values()].map((p) => p.use)), free = us.filter((u) => !taken.has(u.id) && !tab.who.some((q) => q.chair === u.seat)); tab.who.forEach((q, k) => { if (q.human || q.chair >= 0) return; if (side) { const u = us.find((o) => o.seat === k), f = (o) => o && Math.hypot(o.x - u.x, o.z - u.z) < 0.62; if (f(cam) || this.pos.some(f)) return; }   // (somebody stands there himself, getting up or about to take the side: nobody inside him)
      const body = side ? castOf(us, k, D) : q.cast, key = tid + '/' + k + body, was = this.bots.get(key), at = side ? free.find((u) => u.seat === k) : was && free.includes(was.u) ? was.u : free.find((u) => ![...this.bots.values()].some((b) => b.u === u)); if (!at) return; let b = was; if (!b) { if (made) { return; } made = true; b = { w: new Walker(body, q.name, this.scene, { low: true, seed: 40 + k }), u: at }; this.bots.set(key, b); } b.u = at; keep.add(key); const rm = at.room, v = !vis || vis.has(rm); b.w.show(v); if (!v) return; if (side) { b.w.move(dt, { x: at.x, y: at.y, z: at.z, yaw: at.yaw, pitch: at.nod ?? -0.4 }, () => at.y, this.does(at, { id: 'bot' + k }, tab)); return; } const d = { kind: 'seat', x: at.x, y: at.y, z: at.z, yaw: at.yaw, h: at.chair, table: 0.755, cards: q.cards, turn: tab.turn === k }; if (b.w.b.fresh) b.w.b.sit = 1; b.w.move(dt, { x: at.x, y: at.y, z: at.z, yaw: at.yaw + Math.sin(b.w.b.T * 0.4 + k) * 0.4, pitch: -0.25 }, () => at.y, d); drawFan(b.w, d.cards); }); }
    for (const [k, b] of this.bots) if (!keep.has(k)) { b.w.dispose(); this.bots.delete(k); }
  }
  sign(id, g, at) { const e = this.W.get(id); if (e) e.w.sign(g, at); }
  get(id) { const e = this.W.get(id); return e && e.w; }
}
