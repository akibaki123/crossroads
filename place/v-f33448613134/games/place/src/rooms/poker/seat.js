// ONE TABLE OF THE CLUB'S POKER on this page: the casino's look (bay/games/poker/look.js) with the house behind it instead of the casino's keeper, and what one does on its chairs: the mouse is a hand on the cloth, the keys, the watch.
import * as THREE from 'three';
import { build as buildLook } from '../../bay/games/poker/look.js';
import { Machine } from '../../bay/core/show.js';
import { sound } from '../../bay/core/sounds.js';
import { lang } from '../../words.js';
import { wearOf } from '../../bay/core/mine.js';
import { SeatedWatch, POINT } from '../../watch/seated.js';
import { TableWheel } from '../../held/table.js';
import { seatOf, SEATS } from './club.js';
import { TOP, SEATH, chairOf } from './lay.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), w = (q) => q[lang() === 'en' ? 1 : 0], V3 = THREE.Vector3;
export class Table {
  constructor(kit, L, b, panel, scene) { this.kit = kit; this.L = L; this.b = b; this.panel = panel; this.scene = scene; this.own = null; this.mine = null; this.seen = -1; this.T = 0; this.lastF = -9; }
  get S() { return this.L.state(this.kit.state()); } get t() { return this.S.t[this.b]; } get me() { const d = this.kit.door(); return d.me && d.me.id; }
  ask(v, more) { this.kit.door().act(this.L.room + '/club', { k: 'ask', v, ...more }); }
  async build() {
    if (this.kit.door().me) wearOf(this.kit.door().me.person); const kit = this.kit, r = kit.room, { at: [x, z], ry = 0 } = this.L.tables[this.b], c = Math.cos(r.yaw), s = Math.sin(r.yaw), G = this.G = new THREE.Group(); G.position.set(r.x + x * c + z * s, r.y, r.z - x * s + z * c); G.rotation.y = r.yaw + ry; kit.group.add(G); G.updateMatrixWorld(true); const at = G.position.toArray(), me = this, cam = kit.gl().cam;
    const m = this.m = new Machine('poker', { seats: 8, steps: true }), hush = () => m.quiet || m.stage.fast || !me.heard, none = () => {};
    const ctx = { club: { skip: [0, 7], ...(this.L.lamps ? { hang: false } : {}), felt: this.b ? '#4a1226' : '#0f4650', ...this.L.look, words: [this.b ? 'OPEN TABLE  50 / 100' : 'KNOCKOUT', w(['bez ograničenja', 'no limit']), ['', '']] }, socket: G, spot: 'poker', at, stage: m.stage, camera: cam, machine: () => ({ seats: me.t.S.ch.map((q) => (q && q.hu ? q.id : null)), state: me.t.S, n: me.t.n, lateAt: me.t.late }), who: (s) => { const q = me.t.S.ch[s], p = q && q.hu && kit.door().people.get(q.id); return p ? p.name : null; }, get me() { return me.me; }, now: () => kit.door().now(), wait: (q) => m.stage.wait(q), lightAt: () => [0.36, 0.3, 0.25], w, say: (q) => { if (q && !/200/.test(q)) me.word = q; }, sound: (n, p, o) => { if (!hush()) sound(n, p, o); }, gold: () => 0, mine: () => !!me.mine, show: (d) => kit.door().ev('pkchips', { b: me.b, d }), own: () => me.own, askOwn: () => me.ask('own'), move: (v) => me.ask(v), folk: () => null, act: none, look: none, cheer: none };
    m.view = this.V = await buildLook(ctx); this.V.poor = true; m.state = this.t.S; this.V.restore(this.t.S); this.seen = this.t.n; m.at = kit.door().now();
    this.watch = new SeatedWatch({ watch: kit.gl().watch, door: kit.door(), body: (id) => kit.body(id), mates: () => this.mates(), cam, pic: (on) => { if (this.V) this.V.pic(on); } }); this.ring = new TableWheel({ held: kit.gl().held, up: () => this.watch.up, set: (on) => this.watch.set(on) });
  }
  // what the arms of whoever sits on chair s do (chips). His own body's arm keeps under the table while the hand he sees is at his chips
  body(s) { const v = this.V, h = v && v.armsOf(s), me = this; if (!h) return null; return this.mine && this.mine.s === s ? { arm(b, a, i, g, rt) { if (!b.mine || !me.V.handsOwn.busy) return undefined; g.on = g.fast = 1; g.W.set(a.side * 0.2, 0, 0.12).applyMatrix4(rt); g.W.x += b.x; g.W.z += b.z; g.W.y = b.y + 0.62; g.Z.set(0, -0.2, 1).applyMatrix4(rt).normalize(); g.Y.set(0, 1, 0); g.shape = 'rest'; return g; } } : h; }
  mates() { const L = []; for (const p of this.kit.door().people.values()) { const q = seatOf(p.use); if (q && q.b === this.b && p.id !== this.me) L.push(p.id); } return L; }
  // the keeper has said something of this table
  heardOf(m, id, t) { if (m.k !== 'T' || m.b !== this.b || !this.V) return; this.seen = this.t.n; if (m.show) { this.m.add({ show: m.show, who: id, state: this.t.S, n: this.t.n }, t); } else this.m.state = this.t.S; }
  spy(x) { this.V && this.V.spy(x && x.b === this.b ? x.s : -1, x && x.b === this.b ? x.c : null); }
  frame(dt, T) {
    const V = this.V, m = this.m; if (!V) return; const now = this.kit.door().now(); this.heard = this.kit.eye() && Math.hypot(this.kit.eye().x - this.G.position.x, this.kit.eye().z - this.G.position.z) < 9; if (T - this.lastF > 1.5 && m.awake) m.sleep(now - (T - this.lastF)); this.lastF = T; if (this.seen !== this.t.n) { this.seen = this.t.n; m.q = []; m.put(this.t.S); } if (!m.awake && !m.catching) m.wake(now, T);
    // (the table goes by the house's clock, not by the pictures: a slow computer sees fewer of them, never an old hand; more than a few plays behind it jumps)
    let left = clamp(now - (this.wasT ?? now), 0, 1.5); this.wasT = now; if (m.q.length > 2 && m.now) m.stage.rush(); do { const d = Math.min(0.1, left); m.frame(d, T); left -= d; } while (left > 0.001);
  }
  // ---- a chair's play object (main.js: start, hand, frame, digit, key, wheel, end)
  play(name, s) {
    const me = this; return {
      get watch() { return me.mine ? me.watch : null; },
      start(u) { me.mine = { u, s, k: 0, cur: [0, -0.35], l: false, r: false, yaw: 0, pitch: 0, wk: 0, wheel: 0 }; me.watch.eye = null; u.bare = false; }, end() { me.ring.cancel(); me.watch.down(); if (me.mine) me.mine.u.bare = false; me.mine = null; me.panel.show(null); if (me.V) me.V.lift(false); },
      sure() { return !me.V || me.out || me.V.sure(); }, hand(dt, i) { me.hand(dt, i); }, frame(dt, i) { return me.eyes(dt, i); }, digit(code) { return me.key(code); }, up(code) { if (code === 'KeyQ') me.ring.close(); }, off() { me.ring.cancel(); }, wheel(d) { me.wheel(d); }, aside: (id, o) => o,
    };
  }
  ray(cur) { const r = this._r || (this._r = new THREE.Raycaster()); r.setFromCamera(new THREE.Vector2(cur[0], cur[1]), this.kit.gl().cam); return r; }
  say(h) { if (h && h.move) this.ask(h.move); }
  get out() { const D = this.S.drag; return !!D && D.id === this.me && this.kit.door().now() - D.t0 < 14; }
  hand(dt, i) {
    const M = this.mine; if (!M || !this.V) return; const W = this.watch, Q = this.ring;
    if (Q.q) { Q.move(i.dx, i.dy); if (i.l && !M.l) Q.down(); Q.step(dt); M.l = i.l; M.r = i.r; return; } if (Q.eat) { M.l = i.l; M.r = i.r; if (!i.l) Q.release(); return; }   // (the wheel's: neither cards nor chips hear of it)
    if (W.up) { M.yaw = clamp(M.yaw - i.dx * 0.0021, -1.5, 1.5); M.pitch = clamp(M.pitch - i.dy * 0.0021, -0.7, 0.7); if (i.l && !M.l) W.click(); M.l = i.l; M.r = i.r; W.aim(0, 0); return; } M.yaw *= 1 - Math.min(1, dt * 5); M.pitch *= 1 - Math.min(1, dt * 5);
    const asp = innerWidth / innerHeight; M.cur[0] = clamp(M.cur[0] + i.dx * 0.0028 / asp * 1.2, -0.98, 0.98); M.cur[1] = clamp(M.cur[1] - i.dy * 0.0028, -0.98, 0.98); W.aim(...M.cur); if (this.out) return; const r = this.ray(M.cur);
    if (i.dx || i.dy) this.V.point(r, 'pointermove'); if (i.l && !M.l) this.say(this.V.point(r, 'pointerdown')); if (!i.l && M.l) this.say(this.V.point(r, 'pointerup')); if (i.r && !M.r) this.say(this.V.point(r, 'back')); M.l = i.l; M.r = i.r;
  }
  wheel(d) { const M = this.mine; if (!M) return; const t = performance.now(); if (t - M.wheel < 70) return; M.wheel = t; if (this.ring.q) return; if (this.watch.up) this.watch.wheel(d > 0 ? 1 : -1); else this.V.wheel(d < 0 ? 1 : -1); }
  key(code) {
    const M = this.mine, T = this.t; if (!M || !this.V || code === 'KeyE' || code === 'Tab') return false; if (this.out) return true; if (code === 'KeyQ') { this.ring.open(); return true; } if (code === POINT) { const at = this.watch.at; if (at) { this.ask('point', { at }); const me = this.kit.body(this.me); if (me) me.sign('point'); } return true; }
    if (!T.on && !this.b) { if (code === 'Space') this.ask('start'); if (code === 'KeyB') this.ask('bots'); return code === 'Space' || code === 'KeyB'; } if (code === 'KeyB') { this.ask('buy'); return true; }
    const h = this.V.key(code); if (h && h.move) this.say(h); return !!h;
  }
  eyes(dt, i) {
    const M = this.mine, kit = this.kit, me = kit.body(this.me); if (!M || !this.V) return { num: null }; const e = this.V.eye(), W = this.watch; this.V.wrist = W.up; M.k = Math.min(1, M.k + dt / 0.6); M.wk = clamp(M.wk + (W.up ? dt : -dt) / 0.35, 0, 1); M.u.bare = W.up || M.wk > 0; const k = M.k * M.k * (3 - 2 * M.k), q = M.wk * M.wk * (3 - 2 * M.wk);
    const c = chairOf(this.L, this.b, M.s), r = kit.room, b = me && me.b.eye, sit = b && me.b.sit > 0.9 ? [b.x + Math.sin(c.yaw + r.yaw) * 0.1, b.y, b.z + Math.cos(c.yaw + r.yaw) * 0.1] : e.at, dx = e.look[0] - e.at[0], dy = e.look[1] - e.at[1], dz = e.look[2] - e.at[2], y0 = Math.atan2(dx, dz), p0 = Math.atan2(dy, Math.hypot(dx, dz)), mix = (a, d, u) => a + (d - a) * u;
    const V = { x: mix(e.at[0], sit[0], q), y: mix(e.at[1], sit[1], q), z: mix(e.at[2], sit[2], q), yaw: y0 + wrap(c.yaw + r.yaw - y0) * q + M.yaw - (1 - q) * M.cur[0] * 0.1, pitch: mix(p0, -0.12, q) + M.pitch + (1 - q) * M.cur[1] * 0.09, fov: 64 }, E = i.eye, view = {}; for (const n of ['x', 'y', 'z', 'pitch', 'fov']) view[n] = mix(E[n], V[n], k); view.yaw = E.yaw + wrap(V.yaw - E.yaw) * k; W.eye = { ...view }; W.frame();
    const p = W.at && kit.door().people.get(W.at); this.panel.show({ S: this.S, b: this.b, me: this.me, name: (id) => { const p = kit.door().people.get(id); return p ? p.name : (this.S.book[id] || {}).name || '?'; }, cursor: W.up ? null : M.cur, watch: W.up, aim: p && p.name, turn: this.V.myTurn(), lifted: this.S.t[this.b].S.pk.includes(M.s), now: kit.door().now() });
    return { num: null, view, stay: true };
  }
}
void V3; void SEATS; void TOP; void SEATH;
