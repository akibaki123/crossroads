// GUESTS in the house: who thinks for them, how they look at every moment, what a player's hand and pistol do. The rule and the thinking: rule.js; the ways: nav.js;
// arms and the plank: moves.js; pistol, coins, till, sign, plaster: look.js. main.js makes one of these and calls think() and frame().
import * as THREE from 'three';
import { rule, decide, poseOf, GUEST, before, apart, loose, gone, floored, plastered, guestOf } from './rule.js';
import { sees, grow, walled } from './nav.js';
import { Extra, over, THUD } from './moves.js';
import { pistol, MUZZLE, coins, tillScreen, plate, plaster } from './look.js';
import { guestSounds } from './sounds.js';
import { Walker } from '../people/walker.js';
import { on as onCounter, COUNTER, PLATE } from '../rooms/ulaz/index.js';
import { FALL } from '../people/fall.js';
import { wrap, out, floorAt, roomAt, push } from '../plan.js';
const PI = Math.PI, USE = 'house/guests', clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, day = () => Math.floor((Date.now() / 3600000 + 18) / 24);   // (an evening goes on till six in the morning)
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(1, 1, 1), _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3();
export class Guests {
  // o: { H, scene, S, door, crowd, house, snd, puffs, cast: [ids], store, me() -> Walker, walk() -> Walk, mode(), press() }
  constructor(o) {
    Object.assign(this, o); this.apart = apart; this.W = new Map(); this.pos = []; this.asked = new Map(); this.tT = 0; this.ears = guestSounds(() => this.snd); this.swung = -9; this.hitAt = -9; this.side = 1; this.target = null; this.aimed = null; this.aimT = 0; this.picked = new Set(); this.gun = null; this.T = 0; this.now = 0; this.fired = 0; this.saved = ''; this.extra = new WeakMap(); this.over = null; this.thud = 0;
    const A = this.H.rooms.get('ulaz'); this.A = A; this.coin = coins(24); this.scene.add(this.coin); this.flash = new THREE.PointLight(0xffc060, 0, 5, 2);
    if (A) { this.till = tillScreen(); const p = out(A, ...onCounter(-3.17, 2.164)); this.till.position.set(p[0], A.y + 1.245, p[1]); this.till.rotation.set(-0.2, A.yaw + COUNTER.ry + PI, 0, 'YXZ'); this.scene.add(this.till); this.plate = plate(); this.scene.add(this.plate); this.pt = 0; this.pv = 0; this.pistol = pistol(); this.scene.add(this.pistol); }
    this.door.on('act', (m) => { if (m.use === USE) this.on(m); }); this.door.on('leave', ({ id }) => gone(this.S, id, this.door.now()));
  }
  act(m) { this.door.act(USE, m); }
  // --- everybody who stands about: players (not the ones at something) and guests; where they are on this screen
  people() {
    const D = this.door, L = [], t = this.now, my = D.me && D.me.id; for (const p of D.people.values()) { const mine = p.id === my, o = mine ? this.walk() : D.at(p.id, 0); if (!o) continue; const e = mine ? null : this.crowd.W.get(p.id), b = mine ? this.me() && this.me().b : e && e.w.b; L.push({ id: p.id, x: o.x, y: o.y, z: o.z, yaw: o.yaw, use: p.use || null, person: p.person, away: p.away, ok: !p.use && !(mine && this.mode() !== 'walk') && !(b && (b.down || b.lie > 0.05)) && !(this.limp && this.limp(p.id)) && !floored(this.S, p.id, t), b }); }
    return L;
  }
  all(P = this.people()) { return [...P, ...this.S.G.map((g) => { const p = poseOf(g, this.now), e = this.W.get(g.id); return { id: g.id, guest: g, x: p.x, y: e ? e.o.y : 0, z: p.z, yaw: e ? e.o.yaw : p.yaw, ok: loose(g), b: e && e.w.b }; })]; }
  at(id) { const g = guestOf(this.S, id); if (g) return poseOf(g, this.now); if (this.door.me && id === this.door.me.id) return this.walk(); return this.door.at(id, 0); }
  // --- the thinking: the first one awake does it. Two at once do no harm (rule.js), and it goes on under a game
  think(dt) {
    this.now = this.door.now(); if (!this.door.me || (this.tT -= dt) > 0) return; this.tT = 0.12; const D = this.door, t = this.now, L = [...D.people.values()], boss = L.filter((p) => !p.away).sort((a, b) => a.slot - b.slot)[0]; if (boss && boss.id !== D.me.id) return; if (!this.H.net) { this.tT = 0; this.grow = this.grow || grow(this.H); const t0 = performance.now(); while (performance.now() - t0 < 3) if (this.grow.next().done) break; return; }
    let bots = 0; const cast = L.map((p) => p.person); for (const b of this.crowd.bots.values()) { bots++; cast.push(b.w.actor.id); }
    for (const m of decide(this.S, t, { H: this.H, down: this.down, ps: this.people(), people: L.length + bots, cast, all: this.cast, rnd: Math.random })) { const k = (m.as || m.g || m.a || 'house') + ':' + m.n, was = this.asked.get(k); if (was && t - was < 1) continue; this.asked.set(k, t); if (this.asked.size > 60) this.asked = new Map([...this.asked].slice(-20)); this.act(m); }
  }
  // --- what happened, in the keeper's order
  on({ msg: m, id, t }) {
    const S = this.S, sum = S.sum, had = S.G.length, E = this.ears; rule(S, m, id, t, this.H); this.now = Math.max(this.now, t);
    if (m.k === 'slap') { const g = guestOf(S, m.to), q = g ? g.hit : S.hits[m.to]; if (!q || q.t !== t) return; const by = m.as || id, a = this.extraOf(by); if (a && !(by === (this.door.me && this.door.me.id))) { a.swing = Math.min(0.3, Math.max(0, this.door.now() - t)); a.big = m.as ? 1 : 0; if (m.as) { const p = this.at(by); if (p) E.whiff(p.x, p.z); } } const w = this.at(m.to), late = Math.max(0, q.l - (this.door.now() - t)); this.after(late, () => { if (w) E.slap(w.x, w.z); const x = this.extraOf(m.to); if (x) { x.hit = 0; x.hard = m.as ? 1 : 0; x.side = q.s; x.b.mood = { t: 0.95, mouth: 'howl', lift: 1, brow: -0.3 }; } if (this.door.me && m.to === this.door.me.id) { this.hitAt = this.T; this.side = q.s; const k = this.walk(), d = m.as && this.at(m.as), s = Math.sin(k.yaw), c = Math.cos(k.yaw); k.vx += c * 2.6 * q.s; k.vz -= s * 2.6 * q.s; if (d) { const l = Math.hypot(k.x - d.x, k.z - d.z) || 1; k.vx += (k.x - d.x) / l * 1.6; k.vz += (k.z - d.z) / l * 1.6; } if (this.knock && (m.as || this.show() >= FALL.SLAP)) { const f = this.at(by), dx = f ? k.x - f.x : 0, dz = f ? k.z - f.z : 1, l = Math.hypot(dx, dz) || 1; this.knock('slap', dx / l + c * 0.9 * q.s, dz / l - s * 0.9 * q.s); } } }); }
    else if (m.k === 'shot' && S.shot && S.shot.t === t) this.bang(m, id);
    else if (m.k === 'point' && !m.as) { const b = this.extraOf(id); if (b && !(this.door.me && id === this.door.me.id)) b.b.sign('point'); }
    else if (m.k === 'come' && S.G.length > had) { const g = S.G[S.G.length - 1]; if (this.snd.door) this.snd.door('open', g.x, g.z); }
    else if (m.k === 'out' && S.G.length < had) { const e = this.W.get(m.g); if (e && this.snd.door) this.snd.door('shut', e.o.x, e.o.z); }
    else if (m.k === 'pick') { const w = this.at(m.as || id); if (w) E.coin(w.x, w.z); }
    else if (m.k === 'gun' || m.k === 'tap') { const w = this.at(id); if (w) E.click(w.x, w.z); }
    else if (m.k === 'sign' && this.plate) E.plate(this.plate.position.x, this.plate.position.z);
    if (S.sum > sum && this.till && m.k === 'pick') E.till(this.till.position.x, this.till.position.z);
    this.keep();
  }
  after(s, f) { (this.L = this.L || []).push([this.T + s, f]); }
  keep() { const S = this.S, v = { best: S.best, plaster: Object.fromEntries(Object.entries(S.plaster).filter(([p]) => plastered(S, p, day()))), sum: S.sum }, k = JSON.stringify(v); if (k === this.saved || (!v.best && !Object.keys(v.plaster).length)) return; this.saved = k; this.store.set('keep/guests', { ...v, at: Date.now() }); }
  bring() { const v = this.store.get('keep/guests', null); if (v) this.act({ k: 'mine', best: v.best, plaster: v.plaster, sum: Date.now() - v.at < 90000 ? v.sum : 0 }); }   // (tonight's till comes back only after a refresh)
  // --- a body and what it can do beside walking
  extraOf(id) { const e = this.W.get(id), w = e ? e.w : this.door.me && id === this.door.me.id ? this.me() : this.crowd.get(id); if (!w) return null; let x = this.extra.get(w); if (!x) { x = new Extra(w.b); this.extra.set(w, x); } return x; }

  // ================= his hand
  // who is at the end of his look: { id, guest, d }. reach m, wide: how far beside him still counts
  look(eye, reach, wide = 0.27, need = true) {
    const cp = Math.cos(eye.pitch), fx = Math.sin(eye.yaw) * cp, fy = Math.sin(eye.pitch), fz = Math.cos(eye.yaw) * cp; let b = null, bd = 1e9; for (const q of this.all()) {
      if (this.door.me && q.id === this.door.me.id || (need && !q.ok)) continue; const dx = q.x - eye.x, dz = q.z - eye.z, h = fx * fx + fz * fz; if (h < 0.02) continue; const s = (dx * fx + dz * fz) / h; if (s < 0.1) continue; const d = Math.hypot(dx, dz); if (d > reach) continue; const off = Math.hypot(fx * s - dx, fz * s - dz), y = eye.y + fy * s - q.y; if (off > wide || y < 0.35 || y > 1.9) continue; if (d < bd && sees(this.H, eye.x, eye.z, q.x, q.z)) { bd = d; b = { id: q.id, guest: q.guest, d, y: eye.y + fy * s, x: q.x, z: q.z, q }; } }
    return b;
  }
  get armed() { return !!this.door.me && this.S.gun === this.door.me.id; }
  accuser() { const my = this.door.me && this.door.me.id; return this.S.G.find((g) => g.k === 'blame' && g.b.to === my) || null; }
  // E, or a click, on a person
  use(eye) {
    const T = this.target; if (!T) return false; const me = this.me(), my = this.door.me.id, A = this.accuser(); if (A && T.id !== A.id) { me.sign('point'); this.act(this.passOn(A, T)); return true; }
    if (T.d > GUEST.REACH) return false; if (this.T - this.swung < 0.6) return true; this.swung = this.T; const x = this.extraOf(my); x.swing = 0; x.big = 0; this.ears.whiff(eye.x, eye.z); const q = T.q, side = Math.cos(eye.yaw - q.yaw) > 0 ? 1 : -1; const L = this.all(), v = { id: T.id, x: q.x, z: q.z, yaw: q.yaw }, f = T.guest ? before(this.H, v, L, my) : null, F = f && f !== my ? L.find((k) => k.id === f) : null; this.act({ k: 'slap', to: T.id, side, front: f, ...(T.guest ? apart(this.H, v, eye, F, 1) : {}) }); return true;
  }
  // sign 7 while somebody stares at him
  pointed(eye) { if (!this.accuser()) return; const T = this.look(eye, 5, 0.5, true); if (T && T.id !== this.accuser().id) this.act(this.passOn(this.accuser(), T)); }
  passOn(g, T) { const h = g.hit && this.at(g.hit.by), v = poseOf(g, this.now); return { k: 'point', to: T.id, ...(h && g.hit.by !== T.id ? apart(this.H, v, h, T) : {}) }; }
  shoot(eye) {
    if (!this.armed || this.T - this.fired < GUEST.SHOT + 0.03) return; this.fired = this.T; const T = this.look(eye, 14, 0.3, true), s = Math.sin(eye.yaw), c = Math.cos(eye.yaw), h = this.end(eye), m = { k: 'shot', to: T ? T.id : h.use || null, dx: s, dz: c, x: T ? T.x : h.x, y: T ? T.y : h.y, z: T ? T.z : h.z, day: day() }; if (T && !T.guest) { m.man = 1; m.at = { x: T.x, z: T.z }; } this.act(m); const x = this.extraOf(this.door.me.id); x.back = 0;
  }
  // where a bullet that meets nobody ends: a wall, a machine
  end(eye) { const cp = Math.cos(eye.pitch), fx = Math.sin(eye.yaw) * cp, fy = Math.sin(eye.pitch), fz = Math.cos(eye.yaw) * cp; for (let s = 0.2; s < 14; s += 0.05) { const x = eye.x + fx * s, y = eye.y + fy * s, z = eye.z + fz * s, r = roomAt(this.H, x, z); if (!r || y < (floorAt(this.H, x, z) ?? r.y) || y > r.y + r.height + 1.6 || (r.fences.length && walled(r, x - fx * 0.05, z - fz * 0.05, x, z, r.y + 3))) return { x, y, z }; for (const q of r.solids) if (x > q[0] && x < q[2] && z > q[1] && z < q[3] && y < q[4] && y > q[5]) { const u = this.H.uses.find((k) => k.kind === 'machine' && k.room === r.id && Math.hypot(k.ax - x, k.az - z) < 0.75); return { x, y, z, use: u && u.id }; } } return { x: eye.x + fx * 14, y: eye.y, z: eye.z + fz * 14 }; }
  bang(m, id) {
    const x = this.extraOf(id), E = this.ears, w = this.at(id), mine = this.door.me && id === this.door.me.id; if (x) { if (!mine) x.back = 0; x.aim = 1; } if (w) E.bang(w.x, w.z); this.light = 1; this.boom = id; const u = m.to && this.H.uses.find((q) => q.id === m.to), hit = { x: +m.x, y: +m.y, z: +m.z };
    if (u) { E.clang(u.ax, u.az); const l = this.house.live.get(u.room); if (l && l.jolts) { const r = this.H.rooms.get(u.room), c = Math.cos(r.yaw), s = Math.sin(r.yaw); l.jolts.add(u.name, 0.8, [m.dx * c - m.dz * s, m.dx * s + m.dz * c]); } }
    if (!guestOf(this.S, m.to) && !m.man && Number.isFinite(hit.x)) this.puffs.put(new THREE.Vector3(hit.x, hit.y, hit.z), { x: -m.dx * 0.5, y: 0.4, z: -m.dz * 0.5 }, 5, { speed: 0.5, spread: 0.9, life: 0.7, from: 0.03, to: 0.16, alpha: 0.3, color: [0.42, 0.38, 0.33] });
    const down = guestOf(this.S, m.to) || (m.man && { t: this.S.man[m.to] && this.S.man[m.to].t }); if (m.man && this.door.me && m.to === this.door.me.id && this.knock && this.S.man[m.to] && this.S.man[m.to].t === this.S.shot.t) this.knock('shot', m.dx, m.dz); if (down && !m.man) { const p = this.at(m.to); this.after(Math.max(0, THUD - (this.door.now() - this.S.shot.t)), () => { if (p) E.thud(p.x, p.z); }); }
  }
  toss(eye) { if (this.S.sum < GUEST.COIN || this.T - (this.threw || -9) < 0.7) return false; this.threw = this.T; const d = clamp(eye.pitch < -0.05 ? 1.5 / Math.tan(-eye.pitch) : 5, 1.2, 4.6), s = Math.sin(eye.yaw), c = Math.cos(eye.yaw); let q = null; for (let k = d; k > 0.4; k -= 0.15) { const p = { x: eye.x + s * k, z: eye.z + c * k }, X = p.x, Z = p.z; if (!sees(this.H, eye.x, eye.z, X, Z, 0.2)) continue; push(this.H, p, 0.1); if (roomAt(this.H, p.x, p.z) && Math.hypot(p.x - X, p.z - Z) < 0.3) { q = p; break; } } if (!q) return false; this.act({ k: 'toss', a: [eye.x + s * 0.3, eye.z + c * 0.3], b: [q.x, q.z] }); return true; }
  // on the floor because of a shot (his own page)
  get downed() { return this.door.me ? floored(this.S, this.door.me.id, this.now) : null; }

  // ================= a frame, after the others have moved
  see(vis) { for (const e of this.W.values()) { const x = e.w.b.x, z = e.w.b.z, rm = roomAt(this.H, x, z); e.w.see(!rm || vis.sees(rm.id, x, z, 1.4)); } }
  frame(dt, eye, vis) {
    this.T += dt; this.now = this.door.now(); const S = this.S, t = this.now, L = this.L || []; for (let i = L.length - 1; i >= 0; i--) if (L[i][0] <= this.T) { const f = L[i][1]; L.splice(i, 1); f(); }
    this.pos.length = 0; let made = false; const seen = new Set();
    for (const g of S.G) {
      seen.add(g.id); let e = this.W.get(g.id); if (!e) { if (made) continue; made = true; const w = new Walker(g.p, '', this.scene, { low: true, seed: 71 + S.n }); w.tag.visible = false; w.tag.scale.setScalar(0); e = { w, o: { x: g.x, y: 0, z: g.z, yaw: g.yaw, pitch: 0 }, n: -1, y: null }; this.W.set(g.id, e); }
      if (plastered(S, g.p, day()) && !e.pl && g.k !== 'fall') { e.pl = plaster(e.w.b.spec, e.w.b.B); e.w.headG.add(e.pl); } e.cam = eye; this.body(e, g, t, dt, vis); this.pos.push(e.o);
    }
    for (const [id, e] of this.W) if (!seen.has(id)) { if (e.pl) { e.w.headG.remove(e.pl); e.pl.material.dispose(); } e.w.dispose(); this.W.delete(id); }
    // players: a slap taken, a shot, the pistol
    for (const p of this.door.people.values()) { const x = this.extraOf(p.id); if (!x) continue; x.step(dt); x.gun = S.gun === p.id && !p.use ? 1 : 0; { const A = S.G.find((g) => g.k === 'blame' && g.b.to === p.id), k = A ? t - A.b.t : -1; x.act = k > 0 && !x.gun ? Object.assign(x.act || {}, { a: 'notme', t: k }) : null; if (x.act) x.b.mood = { t: 0.2, mouth: 'aw', lift: 1 }; }   // (a blamed player throws his hands up by himself, for everybody and before his own eyes)
      const w = x.b, f = floored(S, p.id, t), mine = this.door.me && p.id === this.door.me.id; w.felled = null; if (x.gun && !mine) { const o = this.door.at(p.id, 0); x.aim = o && this.S.G.some((g) => g.k === 'up') ? 1 : x.back < 1 ? 1 : 0; } if (f && t - f.t < 1.2) w.mood = { t: 0.2, mouth: 'o', lift: 1 }; }
    this.shine(dt, t, vis);
  }
  body(e, g, t, dt, vis) {
    const w = e.w, b = w.b, x = this.extraOf(g.id), p = poseOf(g, t), o = e.o, el = t - g.t, E = this.ears, first = e.n !== g.n; if (first) { e.n = g.n; e.k0 = e.k; e.k = g.k; e.done = 0; b.sg = null; x.act = null; }
    x.step(dt); let yaw = p.yaw, pitch = 0, does = null, act = null; const u = g.u && this.H.uses.find((q) => q.id === g.u), face = (id) => { const q = this.at(id); if (q) { yaw = Math.atan2(q.x - p.x, q.z - p.z); return true; } return false; }, once = (k, at, f) => { if (el >= at && !(e.done & (1 << k))) { e.done |= 1 << k; if (el < at + 0.6) f(); } };
    if (g.pts && g.k !== 'walk' && g.k !== 'charge') yaw = g.yaw;   // (a step aside, or back: he goes on looking where he looked)
    if (g.k === 'look') { yaw += Math.sin(el * 1.7) * 0.75 * Math.min(1, el * 2); pitch = 0.05 + Math.sin(el * 1.1) * 0.12; }
    else if (g.k === 'coin') { act = { a: 'coin', t: el }; pitch = -0.4; once(0, 0.4, () => E.slot(p.x, p.z)); }
    else if (g.k === 'play') { does = { kind: 'machine', ...(u ? u.hands : { w: 0.32 }) }; pitch = -0.45; const c = Math.floor(el / 2.7 + b.spec.shW * 9); if (c % 4 === 1) b.bump = Math.max(b.bump, 0.35 * Math.max(0, Math.sin(el * 9))); }
    else if (g.k === 'end') { if (g.win) { act = { a: 'cheer', t: el }; b.mood = { t: 0.2, mouth: 'laugh', lift: 0.9 }; pitch = 0.1; } else { b.mood = { t: 0.2, mouth: 'grit', lift: 0, brow: 1 }; pitch = -0.3; act = el > 0.3 ? { a: 'mad', t: el } : null; does = el < 0.3 ? { kind: 'machine', w: u ? u.hands.w : 0.32 } : null; once(1, 0.65, () => { x.kick = 0; }); once(2, 0.93, () => { E.kick(p.x, p.z); const l = u && this.house.live.get(u.room); if (l && l.jolts) l.jolts.add(u.name, 0.45, [0, -1]); }); } }
    else if (g.k === 'wee') { does = { kind: 'wee' }; pitch = -0.7; }
    else if (g.k === 'ring') { act = { a: 'ring', t: el }; pitch = -0.4; once(3, 0.4, () => this.snd.bell && this.snd.bell(u ? u.ax : p.x, u ? u.az : p.z)); }
    else if (g.k === 'blame') { // stunned a moment, he turns; then the finger is there, high beside his head and the whole man behind it: seen from behind too, where the one who did it stands
      const k = t - (g.b.t - 0.12), land = g.hit ? g.hit.t + g.hit.l : g.t, turn = g.b.p ? g.b.t - 0.5 : land + 0.5; if (t > turn) { face(g.b.to); e.yw = yaw; } else yaw = g.b.p ? e.yw ?? yaw : g.yaw; if (k > 0) act = { a: 'you', t: k }; b.mood = t < turn && !g.b.p ? { t: 0.2, mouth: 'o', lift: 1 } : { t: 0.2, mouth: 'snarl', lift: 0, brow: 1 }; }
    else if (g.k === 'charge') { face(g.b.to); b.mood = { t: 0.2, mouth: 'snarl', lift: 0, brow: 1 }; act = { a: 'mad', t: el }; }
    else if (g.k === 'accused') { const v = guestOf(this.S, g.by), k = v && v.b ? t - v.b.t : -1; yaw = g.yaw; if (k > -0.25) face(g.by); if (k > 0) { act = { a: 'notme', t: k }; b.mood = { t: 0.2, mouth: 'aw', lift: 1 }; } }
    else if (g.k === 'huff') { if (g.tell && t - g.tell.t < 1.45) { face(g.tell.to); act = { a: 'you', t: t - g.tell.t - 0.15 }; b.mood = { t: 0.2, mouth: 'grin', lift: 0.6 }; } else if (g.tell && t - g.tell.t < 7 && el > 1.4) { face(g.tell.to); b.mood = { t: 0.2, mouth: 'grin', lift: 0.6 }; } else { if (first) b.sign('wag'); b.mood = { t: 0.2, mouth: 'pressed', lift: 0, brow: 0.8 }; } }
    else if (g.k === 'glad') { if (g.hit || g.swing) b.mood = { t: 0.2, mouth: 'grin', lift: 0.5 }; if (el > (g.swing && t - g.swing < 3 ? 1.35 : 0.4) && !(e.done & 16)) { e.done |= 16; b.sign('clap'); } }
    else if (g.k === 'puzzle') { // he turns right round, looks at one side, at the other, scratches his head: everybody is suspect
      const k = ease((el - 0.35) / 0.4), q = el > 1 && el < 1.9 ? 0.75 : el >= 1.9 && el < 2.8 ? -0.8 : 0; e.pz = (first ? 0 : e.pz || 0) + (q - (e.pz || 0)) * (1 - Math.exp(-dt * 8)); yaw += (g.hit && g.hit.s > 0 ? 1 : -1) * PI * k + e.pz; b.mood = { t: 0.2, mouth: el < 0.9 ? 'howl' : 'pressed', lift: el < 0.9 ? 1 : 0.2, brow: el < 0.9 ? 0 : 0.9 }; if (el > 1.7) act = { a: 'scratch', t: el }; }
    else if (g.k === 'up') { if (this.S.gun) face(this.S.gun); act = { a: 'up', t: el }; b.mood = { t: 0.2, mouth: 'aw', lift: 1 }; if (first && el < 1) once(5, 0, () => E.coin(p.x, p.z, 1.2)); }
    else if (g.k === 'relax') { b.mood = { t: 0.2, mouth: 'pressed', lift: 0.3 }; act = el < 0.5 ? { a: 'up', t: el } : null; }
    else if (g.k === 'rise') { act = { a: 'sore', t: el }; b.mood = { t: 0.2, mouth: 'howl', lift: 0.5, brow: 0.3 }; yaw += Math.sin(el * 2.2) * 0.35; }
    else if (g.k === 'stuck') { act = { a: 'run', t: el }; yaw = p.yaw + g.jam * 0.35 + Math.sin(el * 23) * 0.16; b.mood = { t: 0.2, mouth: 'howl', lift: 1 }; const j = Math.sin(el * 19 + g.jam) * 0.035; p.x += Math.sin(p.yaw) * j; p.z += Math.cos(p.yaw) * j; }
    else if (g.k === 'walk' && g.fast) { act = { a: 'run', t: el }; b.mood = { t: 0.2, mouth: 'howl', lift: 1 }; }
    else if (g.k === 'walk' && g.left && plastered(this.S, g.p, day()) && el < 3 && this.S.shot && t - this.S.shot.t < 20) { b.mood = { t: 0.2, mouth: 'pressed', lift: 0, brow: 1 }; }
    // whoever stands about looks at the one who is blamed; at a machine only his head turns
    { const B = this.S.G.find((q) => q !== g && q.k === 'blame' && t > q.b.t - 0.1 && q.b.to !== g.id), T = B && this.at(B.b.to), near = T && Math.hypot(T.x - p.x, T.z - p.z) < 6; if (near && ['look', 'wait', 'end'].includes(g.k)) yaw = Math.atan2(T.x - p.x, T.z - p.z); const h = near && g.k === 'play' ? wrap(Math.atan2(T.x - p.x, T.z - p.z) - b.yaw) : 0; x.heed = (x.heed || 0) + (h - (x.heed || 0)) * (1 - Math.exp(-dt * 9)); }
    x.act = act ? Object.assign(x.act && x.act.a === act.a ? x.act : {}, act) : null;
    if (g.k === 'fall') { b.felled = { dir: g.dir, k: over(el) }; if (el < 0.12) b.face.mouth = 'o'; } else b.felled = null;
    const y = floorAt(this.H, p.x, p.z) ?? o.y; e.y = e.y == null ? y : e.y + (y - e.y) * (1 - Math.exp(-dt * 18)); o.x = p.x; o.z = p.z; o.y = e.y; o.yaw = wrap(yaw); o.pitch = pitch;
    const rm = roomAt(this.H, p.x, p.z), v = !vis || !rm || vis.has(rm.id); w.show(v); const up = [b.legs[0].up, b.legs[1].up]; w.move(dt, o, (X, Z) => this.crowd.floor(X, Z, o.y), does); if (!b.felled) for (let i = 0; i < 2; i++) if (up[i] && !b.legs[i].up) this.snd.step(b.legs[i].x, b.legs[i].z, b.v, rm && rm.room, false);
    if (e.cam && b.k.hc.distanceToSquared(e.cam) < 0.085) w.show(false); if (rm !== e.rm) { if (e.rm && rm && (e.rm.room === 'stairs') !== (rm.room === 'stairs') && this.snd.beads) this.snd.beads(p.x, p.z); e.rm = rm; }
  }
  // pistol, coins, the till, the sign
  shine(dt, t, vis) {
    const S = this.S, A = this.A; if (!A) return; const here = !vis || vis.has('ulaz'); this.till.visible = this.plate.visible = here; if (here) { const b = S.best > S.sum && Math.floor(t / 4) % 3 === 2; this.till.userData.say(b ? 'REKORD' : 'VEČERAS', b ? S.best : S.sum); }
    { const want = S.on ? 0 : PI, h = Math.min(dt, 0.05); this.pv += ((want - this.pt) * 60 - this.pv * 9) * h; this.pt += this.pv * h; const q = out(A, PLATE.x + 0.17 * Math.abs(Math.sin(this.pt)), PLATE.z), y = A.yaw + PI / 2 + this.pt; this.plate.position.set(q[0], A.y + PLATE.y, q[1]); this.plate.rotation.y = y; }
    const g = this.pistol, by = S.gun, x = by && this.extraOf(by); g.visible = here || !!by; if (!by) { const q = out(A, ...onCounter(-2.74, 2.13)); g.position.set(q[0], A.y + 1.053, q[1]); g.rotation.set(0, A.yaw + COUNTER.ry + 2.25, PI / 2, 'YXZ'); g.scale.setScalar(1); }
    else if (x) { const a = x.b.arms[1], o = a.out, k = x.b.mine ? 0.92 : 1.12; _z.copy(o.Z); _y.set(0, 1, 0).addScaledVector(_z, -_z.y); if (_y.lengthSq() < 0.01) _y.copy(o.X); _y.normalize(); _x.crossVectors(_y, _z); _m.makeBasis(_x, _y, _z); g.quaternion.setFromRotationMatrix(_m); g.position.copy(o.W).addScaledVector(_z, 0.085).addScaledVector(_y, 0.012).addScaledVector(o.Y, -0.02); g.scale.setScalar(k); g.visible = x.gun > 0 && a.w > 0.5; if (this.boom === by) { this.boom = null; g.updateMatrixWorld(true); _v.set(...MUZZLE).applyMatrix4(g.matrixWorld); this.puffs.put(_v, { x: _z.x, y: _z.y, z: _z.z }, 1, { speed: 0.3, spread: 0, life: 0.09, from: 0.3, to: 0.12, alpha: 0.95, hard: 0, jit: 0, color: [3, 1.9, 0.6] }); this.puffs.put(_v, { x: _z.x, y: 0.25 + _z.y, z: _z.z }, 7, { speed: 0.55, spread: 0.5, life: 1.0, from: 0.04, to: 0.2, alpha: 0.2, color: [0.4, 0.4, 0.42] }); } }
    const C = this.coin, L = S.coins; C.count = 0; let n = 0; const my = this.mode() === 'walk' && this.door.me ? this.walk() : null; for (const c of L) {
      const s = t - c.t; if (s < 0) continue; const d = Math.hypot(c.b[0] - c.a[0], c.b[1] - c.a[1]), T1 = c.toss ? 0.55 : 0.42, T2 = T1 + 0.45 + d * 0.18, k = Math.min(1, s / T1), fly = 0.72, y0 = floorAt(this.H, c.b[0], c.b[1]) ?? A.y; let q = k < 1 ? k * fly : fly + (1 - fly) * (1 - (1 - Math.min(1, (s - T1) / (T2 - T1))) ** 2), h = k < 1 ? c.h * (1 - k * k) + (c.toss ? 0.55 : 0.15) * 4 * k * (1 - k) : 0.07 * Math.max(0, Math.sin((s - T1) * 17)) * Math.exp(-(s - T1) * 7), roll = s < T2 ? 1 : Math.exp(-(s - T2) * 7);
      const px = c.a[0] + (c.b[0] - c.a[0]) * q, pz = c.a[1] + (c.b[1] - c.a[1]) * q; _e.set(roll * (PI / 2 + (k < 1 ? s * 24 : 0)), Math.atan2(c.b[0] - c.a[0], c.b[1] - c.a[1]) + PI / 2 + (s < T2 ? 0 : 1), s > T2 && roll > 0.02 ? Math.sin(s * 40) * 0.3 * roll : 0, 'YXZ'); C.setMatrixAt(n++, _m.compose(_v.set(px, y0 + 0.02 + h + 0.03 * roll, pz), _q.setFromEuler(_e), _s)); if (!c.rang && k >= 1) { c.rang = 1; if (s < 1) this.ears.coin(px, pz, 0.8); }
      if (my && s > T2 && !this.picked.has(c.i) && Math.hypot(my.x - px, my.z - pz) < 0.42 && !this.downed) { this.picked.add(c.i); this.act({ k: 'pick', i: c.i }); if (!this.told && !this.threw) { this.told = 1; this.say('toss'); } } }
    C.count = n; C.visible = n > 0; if (n) C.instanceMatrix.needsUpdate = true;
  }
  // --- his own screen: who is before him, the pistol comes up at a guest, the picture thrown by a slap, tipped over by a shot
  mine(dt, eye, walking) {
    const x = this.me() && this.extraOf(this.door.me.id); this.target = null; if (!x) return; if (walking) { const T = this.look(eye, this.accuser() ? 5 : GUEST.REACH, this.accuser() ? 0.4 : 0.27); this.target = T; }
    if (this.armed && walking) { const T = this.look(eye, 9, 0.34, false), g = T && T.guest && loose(T.guest) ? T.guest : null; x.aim = T && (g || T.q.ok) ? 1 : 0; if (g) { if (this.aimed !== g.id && (this.aimT += dt) > 0.12) { if (this.aimed) this.act({ k: 'aim', to: this.aimed, on: 0 }); this.aimed = g.id; this.act({ k: 'aim', to: g.id, on: 1 }); this.aimT = 0; } else if (this.aimed === g.id) { this.aimT = 0; const k = guestOf(this.S, g.id); if (k && k.k !== 'up' && k.k !== 'fall' && this.now - k.t > 1.5) this.aimed = null; } } else if (this.aimed && (this.aimT += dt) > 0.7) { this.act({ k: 'aim', to: this.aimed, on: 0 }); this.aimed = null; this.aimT = 0; } } else { x.aim = 0; if (this.aimed && !this.armed) this.aimed = null; }
    const u = this.T - this.hitAt; if (u < 1.4) { const h = (u < 0.05 ? u / 0.05 : Math.exp(-(u - 0.05) * 3.6)) * Math.cos(Math.max(0, u - 0.05) * 5.5) * (this.limp && this.limp(this.door.me.id) ? 0.3 : 1);   /* (his legs went too: the picture is thrown less) */ eye.roll += this.side * h * 0.5; eye.yaw += this.side * h * 0.42; eye.pitch -= h * 0.1; }
  }
}
