// THE GLASS WALL, put together: what it shows (rule.js decides, ../screen.js draws), the settings that come up on it before whoever stands face to it (stand.js, touch.js, panel.js), its sounds (sounds.js), people's own screens
// (share.js). build.js makes one and calls frame, see, on; main.js tells it where he stands and looks (`look`) and when he presses (`click`).
import * as THREE from 'three';
import { out, into } from '../../../plan.js';
import { glass } from '../pieces.js';
import { Screen, CASTING } from '../screen.js';
import { Share, CHOICES } from './share.js';
import { shown } from './rule.js';
import { Panel } from './panel.js';
import { Touch } from './touch.js';
import { Hears } from './sounds.js';
import { Big } from './big.js';
import { t } from '../../../words.js';
const KEY = 'game-review/place/wall';
const kept = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })(), keep = () => { try { localStorage.setItem(KEY, JSON.stringify(kept)); } catch { /* not kept */ } };
export class Wall {
  constructor(kit, G, shape) {
    this.kit = kit; this.r = kit.room; this.screen = new Screen(G, shape, kit.gl && kit.gl()); this.hears = new Hears(kit.snd, (x) => out(kit.room, x * 3, -3.4)); this.vol = kept.vol ?? 0.7;
    this.share = new Share({ door: () => kit.door(), casts: () => this.S.casts, act: (m) => this.send(m), local: /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) }); this.tex = new Map(); this.soft = [[0.1, 0.1, 0.16], [0.1, 0.1, 0.16]]; this.now4 = this.up = 0;
    this.panel = new Panel({ send: (m) => this.send(m), state: () => this.S, now: () => kit.door().now(), me: () => this.id, name: (id) => { const p = kit.door().people.get(id); return p ? p.name : '?'; }, vol: (v) => { if (v != null) { this.vol = kept.vol = v; keep(); } return this.vol; }, share: this.share, first: () => CHOICES[kept.q] && CHOICES[kept.q].h <= 1080 ? CHOICES[kept.q] : CHOICES[0], kept: (c) => { if (c.h <= 1080) { kept.q = CHOICES.indexOf(c); keep(); } }, start: (c, take, how) => this.ask(() => this.share.start(c, take, how)), big: () => this.big.open(), more: (kind) => this.ask(() => this.share.more(kind), !!(this.share.mine && this.share.mine.a)) });
    this.touch = new Touch(G, this.r, this.panel, kit.gl && kit.gl());
    this.big = new Big({ casts: () => this.S.casts.filter((c) => c.by !== this.id), see: (c) => this.share.see(c), name: this.panel.o.name, may: () => this.mouse.room() === this.r.id && this.mouse.watch(), spot: () => this.mouse.spot(), mouse: { still: () => this.mouse.still(), back: () => this.mouse.back() }, t });
    // the red dot on the glass's frame: somebody shares his screen
    this.dot = kit.mover(2.62, 2.33, -3.045, 0, (p) => { p.ball(0.022, { color: 0xff2418, mat: 'glow', bright: 1.6 }, 12, 8); p.halo(0.11, 0.11, { z: 0.03, color: 0xff2010, bright: 0.45 }); }); this.dot.visible = false;
    addEventListener('keydown', (e) => this.key(e), true);
  }
  get S() { return this.kit.state().wall; } get id() { const m = this.kit.door().me; return m && m.id; } get mouse() { return this.kit.mouse; }
  // is there a screen with its own sound on the wall that he hears (main.js: no radio with it)
  loud() { return !!this.sounding; }
  send(m) { this.kit.door().act(this.r.id + '/wall', m); }
  // the browser is about to ask him something of its own (which screen): it needs his press, so f runs inside it, and the mouse, which the room lets go for the question and takes back after. quiet: it won't ask
  ask(f, quiet) { const S = this.share, let_ = !quiet && !S.fake && S.can && !S.busy; if (let_) this.mouse.loosen(() => {}); f().catch((e) => console.warn('[wall]', e)).then(() => { if (let_) this.mouse.back(); }); }
  // where he stands and looks (main.js, every picture he is in this room). e: null when he isn't; free: on his feet, nothing in the way of his hands; clear: nobody stands before his nose
  look(dt, e, free, clear, own) { this.touch.look(dt, e, !!e && free && this.mouse.can(), clear, own); this.by = this.touch.near ? (this.by || 0) + dt : 0; }
  // the settings from a little further off, on E; and the words for both, under his look: only where the glass is what he looks at, and F only for a few seconds
  call() { return !this.big.on && this.touch.call(); }
  tip(feet) { const k = (c) => `<span class="cap">${c}</span> `, a = [], b = this.big; if (b.on || this.touch.on) return ''; const E = feet && this.touch.near && this.by < 6; if (E) a.push(k('E') + t('w_set')); if (b.word > 0 || (E && b.list.length)) a.push(k('F') + t('w_big')); return a.join(' &nbsp; '); } get over() { return !!this.touch.hot; }
  // he presses. true: it was for the glass
  click() { const T = this.touch, id = T.hot; if (!T.on || !T.at || !T.at.in) return false; if (id && T.young > 0.35) this.press(id, T.at, T.at.k); return true; }
  press(id, p, u) { if (p) this.send({ k: 'touch', x: +p.x.toFixed(3), y: +p.y.toFixed(3) }); this.panel.press(id, u); }
  key(e) { if (this.big.on) return; const d = /^(?:Digit|Numpad)(\d)$/.exec(e.code); if (!d || !this.touch.on || e.ctrlKey || e.metaKey || e.altKey || e.target.tagName === 'INPUT') return; e.preventDefault(); e.stopImmediatePropagation(); const id = !e.repeat && this.panel.by(+d[1]); if (id) this.press(id, this.touch.spot(id)); }   // (a number on the panel, not a sign of his hand)
  // somebody's finger on the glass, for everybody
  on(m, id) { if (m.k !== 'touch' || !Number.isFinite(m.x) || !Number.isFinite(m.y)) return; const x = Math.max(-3.6, Math.min(3.6, m.x)), y = Math.max(-0.3, Math.min(2.8, m.y)), z = glass(x), p = out(this.r, x, z), w = this.kit.body(id); this.touch.ring(x, y, id === this.id ? 0.022 : 0.13); this.kit.sound('mouse', x, z); if (w) w.sign('touch', { x: p[0], y: this.r.y + y, z: p[1] }); }
  frame(dt) {
    const kit = this.kit, s = this.S, now = kit.door().now();
    const C = s.casts, q = C.length ? { p: CASTING, slow: false } : shown(s, now); this.casting(dt, C); this.screen.frame(dt, q, now); { const h = kit.heard(); this.hears.frame(this.screen, now, h ? 0 : 1, !!C.length); }   // (from outside: only the rain, charm/sounds.js)
    { const L = this.screen.L; this.big.frame(dt); this.touch.frame(dt, [0, 1, 2].map((i) => (L[0][i] + L[1][i]) / 2)); }
  }
  // how much of the city's rain there is to be heard through the open door
  get wet() { const s = this.screen, a = s.at === 0 ? 1 : 0, b = s.to === 0 ? 1 : 0; return a + (b - a) * s.k; }
  // people's screens: their pictures as textures, their light as a slow soft colour, their sound by how near the glass he is; and whose page is gone, his goes too
  casting(dt, C) {
    const kit = this.kit, D = kit.door(), e = kit.eye(), in_ = this.mouse && this.mouse.room() === this.r.id, z = e ? into(this.r, e.x, e.z)[1] : 0, near = this.big.on ? 1 : 1 - 0.45 * Math.min(1, Math.max(0, (z + 1.2) / 3.6)), L = []; this.share.watch(C, in_, this.vol * near * Math.min(1, (this.mouse ? this.mouse.level() : 0.8) / 0.8)); this.sounding = in_ && C.some((c) => this.share.sounds(c)); const snd = kit.snd(); if (this.under !== this.sounding && snd) { this.under = this.sounding; snd.duck(this.sounding ? 0.4 : 1); }
    for (const c of C) { const v = this.share.see(c); let x = this.tex.get(c.n); if (x && x.v !== v) { x.t.dispose(); this.tex.delete(c.n); x = null; } if (v && !x) { const t = new THREE.VideoTexture(v); t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; x = { v, t }; this.tex.set(c.n, x); } L.push(x ? { tex: x.t, asp: x.v.videoWidth / x.v.videoHeight, v } : {}); } for (const [n, x] of this.tex) if (!C.some((c) => c.n === n)) { x.t.dispose(); this.tex.delete(n); }
    { const k = C.length ? 1 : 0; this.lift = Math.max(0, Math.min(1, (this.lift || 0) + (k ? dt : -dt) / 1.6)); this.up = this.lift * this.lift * (3 - 2 * this.lift); } this.dot.visible = C.length > 0; if (C.length) { if ((this.now4 -= dt) <= 0) { this.now4 = 0.25; this.want = average(L.filter((q) => q.v), this.want); } if (this.want) { const k = 1 - Math.exp(-dt / 0.7); for (let s = 0; s < 2; s++) for (let i = 0; i < 3; i++) this.soft[s][i] += (this.want[s][i] - this.soft[s][i]) * k; } this.screen.screens(L, this.soft); }   // (a slow light: whatever flashes over there, the room doesn't)
    this.gone = C.length ? (this.gone || 0) + dt : 0; if (this.gone > 1) { this.gone = 0.01; const P = [...D.people.values()].sort((a, b) => (a.n ?? 0) - (b.n ?? 0)); for (const c of C) { if (D.people.has(c.by)) { (this.miss || (this.miss = new Map())).delete(c.n); continue; } const m = this.miss || (this.miss = new Map()), k = (m.get(c.n) || 0) + 1; m.set(c.n, k); if (k > 3 && P[0] && P[0].id === this.id) this.send({ k: 'uncast', n: c.n }); } }
  }
  see() {}
}
// the colour of the left and the right half of what is on the wall, small and soft
const tiny = typeof document !== 'undefined' && document.createElement('canvas'); let pen = null;
function average(L, was) { if (!L.length) return [[0.06, 0.06, 0.10], [0.06, 0.06, 0.10]]; if (!pen) { tiny.width = 8; tiny.height = 4; pen = tiny.getContext('2d', { willReadFrequently: true }); } const o = [[0, 0, 0], [0, 0, 0]], w = [0, 0]; try { L.forEach((q, i) => { pen.drawImage(q.v, 0, 0, 8, 4); const d = pen.getImageData(0, 0, 8, 4).data; for (let y = 0; y < 4; y++) for (let x = 0; x < 8; x++) { const s = L.length === 1 || L.length > 2 && i === 2 ? (x < 4 ? 0 : 1) : i % 2, k = (y * 8 + x) * 4; for (let c = 0; c < 3; c++) o[s][c] += (d[k + c] / 255) ** 2.2; w[s]++; } }); } catch { return was || null; } return o.map((c, s) => c.map((v, i) => (0.05 + 1.5 * v / Math.max(1, w[s])) * [1, 1, 1.08][i])); }
