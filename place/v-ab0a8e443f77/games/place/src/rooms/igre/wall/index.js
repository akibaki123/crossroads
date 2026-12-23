// THE GLASS WALL AND ITS REMOTE, put together: what it shows (rule.js decides, ../screen.js draws), the panel on his own screen (panel.js), the remote as a thing (on the arm of the deep sofa, or in the hand of whoever has it), its sounds (sounds.js), people's own screens
// (share.js). build.js makes one and calls frame, see, on.
import * as THREE from 'three';
import { out, into } from '../../../plan.js';
import { Screen, CASTING } from '../screen.js';
import { Share, CHOICES } from './share.js';
import { shown } from './rule.js';
// the remote's one place: x y z of the room, turned by a
const HOME = { at: [0.87, 0.274, 1.04], a: 0.28 };
import { Panel } from './panel.js';
import { Hears } from './sounds.js';
import { t } from '../../../words.js';
const PI = Math.PI, _m = new THREE.Matrix4(), _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3(), _p = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), KEY = 'game-review/place/wall';
const kept = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })(), keep = () => { try { localStorage.setItem(KEY, JSON.stringify(kept)); } catch { /* not kept */ } };
export class Wall {
  constructor(kit, G, shape) {
    this.kit = kit; this.r = kit.room; this.screen = new Screen(G, shape, kit.gl && kit.gl()); this.use = kit.uses.find((u) => u.name === 'remote'); this.tube = null; this.hears = new Hears(kit.snd, (x) => out(kit.room, x * 3, -3.4)); this.vol = kept.vol ?? 0.7;
    this.share = new Share({ door: () => kit.door(), casts: () => this.S.casts, act: (m) => this.send(m), local: /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) }); this.tex = new Map(); this.soft = [[0.1, 0.1, 0.16], [0.1, 0.1, 0.16]]; this.now4 = this.up = 0;
    this.panel = new Panel({ send: (m) => this.send(m), state: () => this.S, now: () => kit.door().now(), me: () => this.id, name: (id) => { const p = kit.door().people.get(id); return p ? p.name : '?'; }, shut: () => this.shut(), vol: (v) => { if (v != null) { this.vol = kept.vol = v; keep(); } return this.vol; }, share: this.share, first: () => CHOICES[kept.q] && CHOICES[kept.q].h <= 1080 ? CHOICES[kept.q] : CHOICES[0], kept: (c) => { if (c.h <= 1080) { kept.q = CHOICES.indexOf(c); keep(); } }, start: (c, take, how) => { const was = this.share.mine; this.share.start(c, take, how).then(() => { const m = this.share.mine; if (m && m !== was && m.a) this.shut(); }); } });
    // the remote: a light thing with buttons in colours and a light of its own
    this.thing = kit.mover(0, -9, 0, 0, (p) => { p.shape([[-0.030, -0.110], [0.030, -0.110], [0.036, -0.10], [0.036, 0.10], [0.030, 0.110], [-0.030, 0.110], [-0.036, 0.10], [-0.036, -0.10]], 0.018, { rx: PI / 2, y: 0.009, bevel: 0.003, color: 0xe9dcc0, mat: 'paint' }); p.box(0.060, 0.003, 0.050, { y: 0.0125, z: -0.076, color: 0x2c2a30, mat: 'lacquer' }); p.cyl(0.0085, 0.0085, 0.008, 12, { x: -0.018, y: 0.015, z: -0.036, color: 0xd8342a, mat: 'lacquer' }); p.cyl(0.0085, 0.0085, 0.008, 12, { x: 0.018, y: 0.015, z: -0.036, color: 0x2f8a5a, mat: 'lacquer' }); for (let i = 0; i < 9; i++) p.box(0.014, 0.007, 0.011, { x: ((i % 3) - 1) * 0.0205, y: 0.015, z: -0.008 + Math.floor(i / 3) * 0.019, color: 0x4a4650, mat: 'paint' }); for (const [x, c] of [[-0.0205, 0x2f6ac0], [0, 0xe8a828], [0.0205, 0xa03a90]]) p.box(0.015, 0.008, 0.015, { x, y: 0.015, z: 0.058, color: c, mat: 'lacquer' }); p.box(0.052, 0.007, 0.013, { y: 0.015, z: 0.084, color: 0x4a4650, mat: 'paint' }); p.cyl(0.012, 0.012, 0.005, 18, { y: 0.0145, z: -0.076, color: 0xffa040, mat: 'glow', bright: 1.6, pulse: 7 }); }, { light: (x, y, z, nx, ny, nz, q) => { const k = 0.42 + 0.2 * ny; q[0] = k * 1.05; q[1] = k * 0.92; q[2] = k * 0.82; return q; } }); this.thing.matrixAutoUpdate = false; this.home = false;
    // the red dot on the glass's frame: somebody shares his screen
    this.dot = kit.mover(2.62, 2.33, -3.045, 0, (p) => { p.ball(0.022, { color: 0xff2418, mat: 'glow', bright: 1.6 }, 12, 8); p.halo(0.11, 0.11, { z: 0.03, color: 0xff2010, bright: 0.45 }); }); this.dot.visible = false;
    addEventListener('keydown', (e) => this.key(e), true);
  }
  get S() { return this.kit.state().wall; } get id() { const m = this.kit.door().me; return m && m.id; } get mouse() { return this.kit.mouse; }
  // is there a screen with its own sound on the wall that he hears (main.js: no radio with it)
  loud() { return !!this.sounding; }
  here() { const m = this.mouse; return !!m && m.room() === this.r.id && m.can(); }
  send(m) { this.kit.door().act(this.r.id + '/remote', m); }
  open() { if (this.panel.on) return; if (this.S.by !== this.id) this.send({ k: 'tap' }); this.panel.open(); this.mouse.loosen(() => this.shut(true)); }
  // back: the mouse is locked to the room again already
  shut(back) { if (!this.panel.on) return; this.panel.close(); this.send({ k: 'lay' }); if (!back) this.mouse.back(); }
  key(e) {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.tagName === 'INPUT') return; const eat = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if (!this.panel.on) { if (e.code === 'KeyQ' && !e.repeat && this.here() && !this.mouse.held()) { eat(); this.open(); } return; }
    if (e.code === 'KeyQ' || e.code === 'Escape') { eat(); if (!e.repeat) this.shut(); return; } if (e.code === 'Tab') { this.shut(); return; } if (this.panel.code(e)) eat();
  }
  on(m, id) {
    const kit = this.kit, w = kit.body(id), mine = id === this.id; if (m.k === 'tap' && mine) this.open(); const [x, , z] = HOME.at; if (m.k !== 'uncast' || id === this.id) kit.sound('mouse', x, z);
    if (w && ['pick', 'mix', 'cast'].includes(m.k)) { const p = kit.door().people.get(id), u = p && p.use && kit.uses.find((q) => q.id === p.use); if (!(u && u.board)) { w.sign('point'); if (w.b.sg) w.b.sg.t = 0.8; } }
  }
  frame(dt, T) {
    const kit = this.kit, s = this.S, now = kit.door().now(), here = this.here(); if (this.panel.on && !here) this.shut();
    const C = s.casts, q = C.length ? { p: CASTING, slow: false } : shown(s, now); this.casting(dt, C); this.screen.frame(dt, q, now); { const h = kit.heard(); this.hears.frame(this.screen, now, h ? 0 : 1, !!C.length); }   // (from outside: only the rain, charm/sounds.js)
    this.panel.frame(); this.lay(s, T);
  }
  // the remote: in the right hand of whoever has it, else at its spot
  lay(s, T) {
    const o = this.thing, w = s.by && this.kit.body(s.by), L = w && w.b && w.b.arms[1].out; this.kit.pulse[7] = 0.75 + 0.35 * Math.sin(T * 1.6);
    if (L && w.b.arms[1].init) { _z.copy(L.Z).normalize(); _y.copy(L.Y).normalize().negate(); _x.crossVectors(_y, _z).normalize(); _y.crossVectors(_z, _x); _p.copy(L.W).addScaledVector(_z, 0.105).addScaledVector(_y, 0.03); _z.negate(); _x.negate(); o.matrix.makeBasis(_x, _y, _z).setPosition(_p); this.home = false; this.use.ay = -99; return; }
    if (this.home) return; this.home = true; const p = out(this.r, HOME.at[0], HOME.at[2]), u = this.use; _m.makeRotationAxis(Y, HOME.a + this.r.yaw); o.matrix.copy(_m).setPosition(p[0], this.r.y + HOME.at[1], p[1]); u.ax = p[0]; u.az = p[1]; u.ay = this.r.y + HOME.at[1] + 0.016;
  }
  // how much of the city's rain there is to be heard through the open door
  get wet() { const s = this.screen, a = s.at === 0 ? 1 : 0, b = s.to === 0 ? 1 : 0; return a + (b - a) * s.k; }
  // people's screens: their pictures as textures, their light as a slow soft colour, their sound by how near the glass he is; and whose page is gone, his goes too
  casting(dt, C) {
    const kit = this.kit, D = kit.door(), e = kit.eye(), in_ = this.mouse && this.mouse.room() === this.r.id, z = e ? into(this.r, e.x, e.z)[1] : 0, near = 1 - 0.45 * Math.min(1, Math.max(0, (z + 1.2) / 3.6)), L = []; this.share.watch(C, in_, this.vol * near * Math.min(1, (this.mouse ? this.mouse.level() : 0.8) / 0.8)); this.sounding = in_ && C.some((c) => this.share.sounds(c)); const snd = kit.snd(); if (this.under !== this.sounding && snd) { this.under = this.sounding; snd.duck(this.sounding ? 0.4 : 1); }
    for (const c of C) { const v = this.share.see(c); let x = this.tex.get(c.n); if (x && x.v !== v) { x.t.dispose(); this.tex.delete(c.n); x = null; } if (v && !x) { const t = new THREE.VideoTexture(v); t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; x = { v, t }; this.tex.set(c.n, x); } L.push(x ? { tex: x.t, asp: x.v.videoWidth / x.v.videoHeight, v } : {}); } for (const [n, x] of this.tex) if (!C.some((c) => c.n === n)) { x.t.dispose(); this.tex.delete(n); }
    { const k = C.length ? 1 : 0; this.lift = Math.max(0, Math.min(1, (this.lift || 0) + (k ? dt : -dt) / 1.6)); this.up = this.lift * this.lift * (3 - 2 * this.lift); } this.dot.visible = C.length > 0; if (C.length) { if ((this.now4 -= dt) <= 0) { this.now4 = 0.25; this.want = average(L.filter((q) => q.v), this.want); } if (this.want) { const k = 1 - Math.exp(-dt / 0.7); for (let s = 0; s < 2; s++) for (let i = 0; i < 3; i++) this.soft[s][i] += (this.want[s][i] - this.soft[s][i]) * k; } this.screen.screens(L, this.soft); }   // (a slow light: whatever flashes over there, the room doesn't)
    this.gone = C.length ? (this.gone || 0) + dt : 0; if (this.gone > 1) { this.gone = 0.01; const P = [...D.people.values()].sort((a, b) => (a.n ?? 0) - (b.n ?? 0)); for (const c of C) { if (D.people.has(c.by)) { (this.miss || (this.miss = new Map())).delete(c.n); continue; } const m = this.miss || (this.miss = new Map()), k = (m.get(c.n) || 0) + 1; m.set(c.n, k); if (k > 3 && P[0] && P[0].id === this.id) this.send({ k: 'uncast', n: c.n }); } }
  }
  see() {}
}
// the colour of the left and the right half of what is on the wall, small and soft
const tiny = typeof document !== 'undefined' && document.createElement('canvas'); let pen = null;
function average(L, was) { if (!L.length) return [[0.06, 0.06, 0.10], [0.06, 0.06, 0.10]]; if (!pen) { tiny.width = 8; tiny.height = 4; pen = tiny.getContext('2d', { willReadFrequently: true }); } const o = [[0, 0, 0], [0, 0, 0]], w = [0, 0]; try { L.forEach((q, i) => { pen.drawImage(q.v, 0, 0, 8, 4); const d = pen.getImageData(0, 0, 8, 4).data; for (let y = 0; y < 4; y++) for (let x = 0; x < 8; x++) { const s = L.length === 1 || L.length > 2 && i === 2 ? (x < 4 ? 0 : 1) : i % 2, k = (y * 8 + x) * 4; for (let c = 0; c < 3; c++) o[s][c] += (d[k + c] / 255) ** 2.2; w[s]++; } }); } catch { return was || null; } return o.map((c, s) => c.map((v, i) => (0.05 + 1.5 * v / Math.max(1, w[s])) * [1, 1, 1.08][i])); }
