// THE GLASS WALL AND ITS REMOTE, put together: what it shows (rule.js decides, ../screen.js draws), the panel on his own screen (panel.js), the remote as a thing (spots.js, in a hand), its sounds (sounds.js), YouTube (tv.js,
// loaded only when somebody turns it on). build.js makes one and calls frame, see, on.
import * as THREE from 'three';
import { out, into } from '../../../plan.js';
import { Screen, TV } from '../screen.js';
import { shown } from './rule.js';
import { SPOTS, nearest } from './spots.js';
import { Panel } from './panel.js';
import { t } from '../../../words.js';
const PI = Math.PI, _m = new THREE.Matrix4(), _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3(), _p = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), KEY = 'game-review/place/wall';
const kept = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })(), keep = () => { try { localStorage.setItem(KEY, JSON.stringify(kept)); } catch { /* not kept */ } };
export class Wall {
  constructor(kit, G, shape) {
    this.kit = kit; this.r = kit.room; this.screen = new Screen(G, shape, kit.gl && kit.gl()); this.use = kit.uses.find((u) => u.name === 'remote'); this.tube = null; this.tipT = 0; this.was = ''; this.vol = kept.vol ?? 0.7;
    this.panel = new Panel({ send: (m) => this.send(m), state: () => this.S, now: () => kit.door().now(), shut: () => this.shut(), vol: (v) => { if (v != null) { this.vol = kept.vol = v; keep(); if (this.tube) this.tube.loud(); } return this.vol; }, tv: () => (this.tube ? this.tube.words() : { say: '' }), why: (e) => why(e) });
    // the remote: a light thing with buttons in colours and a light of its own
    this.thing = kit.mover(0, -9, 0, 0, (p) => { p.shape([[-0.030, -0.110], [0.030, -0.110], [0.036, -0.10], [0.036, 0.10], [0.030, 0.110], [-0.030, 0.110], [-0.036, 0.10], [-0.036, -0.10]], 0.018, { rx: PI / 2, y: 0.009, bevel: 0.003, color: 0xe9dcc0, mat: 'paint' }); p.box(0.060, 0.003, 0.050, { y: 0.0125, z: -0.076, color: 0x2c2a30, mat: 'lacquer' }); p.cyl(0.0085, 0.0085, 0.008, 12, { x: -0.018, y: 0.015, z: -0.036, color: 0xd8342a, mat: 'lacquer' }); p.cyl(0.0085, 0.0085, 0.008, 12, { x: 0.018, y: 0.015, z: -0.036, color: 0x2f8a5a, mat: 'lacquer' }); for (let i = 0; i < 9; i++) p.box(0.014, 0.007, 0.011, { x: ((i % 3) - 1) * 0.0205, y: 0.015, z: -0.008 + Math.floor(i / 3) * 0.019, color: 0x4a4650, mat: 'paint' }); for (const [x, c] of [[-0.0205, 0x2f6ac0], [0, 0xe8a828], [0.0205, 0xa03a90]]) p.box(0.015, 0.008, 0.015, { x, y: 0.015, z: 0.058, color: c, mat: 'lacquer' }); p.box(0.052, 0.007, 0.013, { y: 0.015, z: 0.084, color: 0x4a4650, mat: 'paint' }); p.cyl(0.012, 0.012, 0.005, 18, { y: 0.0145, z: -0.076, color: 0xffa040, mat: 'glow', bright: 1.6, pulse: 7 }); p.halo(0.17, 0.17, { y: 0.024, z: -0.076, rx: -PI / 2, color: 0xff9a3a, bright: 0.5, pulse: 7 }); p.halo(0.14, 0.14, { y: 0.05, z: -0.076, ry: 0, color: 0xff9a3a, bright: 0.4, pulse: 7 }); }, { light: (x, y, z, nx, ny, nz, q) => { const k = 0.42 + 0.2 * ny; q[0] = k * 1.05; q[1] = k * 0.92; q[2] = k * 0.82; return q; } }); this.thing.matrixAutoUpdate = false; this.at = -1;
    addEventListener('keydown', (e) => this.key(e), true);
  }
  get S() { return this.kit.state().wall; } get id() { const m = this.kit.door().me; return m && m.id; } get mouse() { return this.kit.mouse; }
  tv() { return !!this.S.tv; }
  here() { const m = this.mouse; return !!m && m.room() === this.r.id && m.can(); }
  spot() { const e = this.kit.eye(), p = e ? into(this.r, e.x, e.z) : [0, 0]; return nearest(p[0], p[1]); }
  send(m) { this.kit.door().act(this.r.id + '/remote', { ...m, at: this.spot(), ...(this.S.tv && !['tv', 'off', 'pick', 'mix', 'tap', 'lay'].includes(m.k) ? { n: this.S.tv.n } : {}) }); }
  open() { if (this.panel.on) return; if (this.S.by !== this.id) this.send({ k: 'tap' }); this.panel.open(); this.mouse.loosen(() => this.shut(true)); kept.used = (kept.used || 0) + 1; keep(); this.tipT = 0; }
  // back: the mouse is locked to the room again already
  shut(back) { if (!this.panel.on) return; this.panel.close(); this.send({ k: 'lay' }); if (this.tube) this.tube.touch(false); if (!back) this.mouse.back(); }
  key(e) {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.tagName === 'INPUT') return; const eat = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if (!this.panel.on) { if (e.code === 'KeyQ' && !e.repeat && this.here() && !this.mouse.held()) { eat(); this.open(); } return; }
    if (e.code === 'KeyQ' || e.code === 'Escape') { eat(); if (!e.repeat) this.shut(); return; } if (e.code === 'Tab') { this.shut(); return; } if (this.panel.code(e)) eat();
  }
  on(m, id, now) {
    const kit = this.kit, w = kit.body(id), mine = id === this.id; if (m.k === 'tap' && mine) this.open(); const [x, , z] = SPOTS[this.S.at] ? SPOTS[this.S.at].at : SPOTS[0].at; if (m.k !== 'go' && m.k !== 'len' && m.k !== 'end' && m.k !== 'bad' && m.by !== 0) kit.sound('mouse', x, z);
    if (w && ['pick', 'mix', 'tv', 'off'].includes(m.k)) { const p = kit.door().people.get(id), u = p && p.use && kit.uses.find((q) => q.id === p.use); if (!(u && u.board)) { w.sign('point'); if (w.b.sg) w.b.sg.t = 0.8; } }
    if (this.tube) this.tube.on(m, id, now);
  }
  frame(dt, T) {
    const kit = this.kit, s = this.S, now = kit.door().now(), here = this.here(); if (this.panel.on && !here) this.shut();
    const V = s.tv, q = V ? { p: TV, slow: false } : shown(s, now); this.screen.frame(dt, q, now);
    // which key: for a moment, whenever he has come in, sat down or lain back
    { const m = this.mouse, k = here && !this.panel.on ? m.what() : ''; if (k !== this.was) { this.was = k; this.tipT = !k ? 0 : (kept.used || 0) < 3 ? 9 : m.what() === 'walk' ? 0 : 4; } this.tipT = Math.max(0, this.tipT - dt); this.panel.hint(this.tipT > 0 && this.tipT < 8.4 && !this.mouse.sees(this.use.id)); }
    this.panel.frame(); this.lay(s, T);
  }
  // the remote: in the right hand of whoever has it, else at its spot
  lay(s, T) {
    const o = this.thing, w = s.by && this.kit.body(s.by), L = w && w.b && w.b.arms[1].out; this.kit.pulse[7] = 0.75 + 0.35 * Math.sin(T * 1.6);
    if (L && w.b.arms[1].init) { _z.copy(L.Z).normalize(); _y.copy(L.Y).normalize().negate(); _x.crossVectors(_y, _z).normalize(); _y.crossVectors(_z, _x); _p.copy(L.W).addScaledVector(_z, 0.105).addScaledVector(_y, 0.03); _z.negate(); _x.negate(); o.matrix.makeBasis(_x, _y, _z).setPosition(_p); this.at = -1; o.visible = true; this.use.ay = -99; return; }
    const i = SPOTS[s.at] ? s.at : 0; if (this.at === i) return; this.at = i; const q = SPOTS[i], p = out(this.r, q.at[0], q.at[2]), f = out(this.r, q.from[0], q.from[1]), u = this.use; _m.makeRotationAxis(Y, q.a + this.r.yaw); o.matrix.copy(_m).setPosition(p[0], this.r.y + q.at[1] + 0.012, p[1]); u.ax = p[0]; u.az = p[1]; u.ay = this.r.y + q.at[1] + 0.03; u.x = f[0]; u.z = f[1]; u.yaw = Math.atan2(p[0] - f[0], p[1] - f[1]);
  }
  see() { if (this.tube) this.tube.place(); }
}
export const why = (e) => (e === 101 || e === 150 ? t('w_noembed') : e === 100 ? t('w_gone') : e === 153 ? t('w_noref') : e === 2 ? t('w_nolink') : e === 900 ? t('w_noload') : t('w_err', { e }));
