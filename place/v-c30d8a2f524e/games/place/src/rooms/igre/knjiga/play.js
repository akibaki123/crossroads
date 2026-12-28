// THE PICTURE BOOK ALIVE: on its shelf, in the hands of whoever reads it (each his own copy, up to four), its cover and its pages turning. Numbers and hands: place.js; what is in it: pages.js. Of a friend's only the page
// he is at comes over the line (door.stream).
import * as THREE from 'three';
import { out } from '../../../plan.js';
import { lang } from '../../../words.js';
import { W, H, T, TILT, AT, VIEW, HOLD, ease, before, hand, spine, turn } from './place.js';
import { PAGES, LAST, picture } from './pages.js';
const PI = Math.PI, M4 = THREE.Matrix4, V = THREE.Vector3, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const EDGE = 0xd9c9a2, BIND = 0x7a2f28;
export function book(kit) {
  const r = kit.room, D = () => kit.door(), uses = kit.uses.filter((u) => u.prica), tex = new Map(), O = [0, 0, 0];
  const pic = (n) => { const en = lang() === 'en' ? 1 : 0, key = n + '/' + en; let t = tex.get(key); if (!t) { t = new THREE.CanvasTexture(picture(n, en)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; tex.set(key, t); } return t; };
  // the shapes: a half with its page on the inside (its part of the spread), a leaf that turns, the spine
  const uv = (g, a, n, f) => { const u = g.attributes.uv; for (let i = a; i < a + n; i++) u.setX(i, f(u.getX(i))); return g; }, half = (q) => uv(new THREE.BoxGeometry(W, H, T).translate(q * W / 2, 0, -T / 2), 16, 4, (u) => (q > 0 ? 0.5 : 0) + u / 2);
  const gL = half(-1), gR = half(1), gF = uv(new THREE.PlaneGeometry(W - 0.003, H - 0.006).translate(W / 2, 0, 0), 0, 4, (u) => 0.5 + u / 2), gB = uv(gF.clone(), 0, 4, (u) => 1 - u), gS = new THREE.BoxGeometry(0.0016, H, 2 * T).translate(-0.0008, 0, 0);
  function copy() {
    const m = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, ...o }), M = { edge: m(EDGE), bind: m(BIND), front: m(0xffffff), left: m(0xffffff), right: m(0xffffff), leaf: m(0xffffff), back: m(0xffffff, { side: THREE.BackSide }) }, base = Object.fromEntries(Object.entries(M).map(([n, q]) => [n, q.color.clone()]));
    const g = new THREE.Group(), L = new THREE.Mesh(gL, [M.edge, M.edge, M.edge, M.edge, M.left, M.front]), R = new THREE.Mesh(gR, [M.edge, M.edge, M.edge, M.edge, M.right, M.bind]), F = new THREE.Group(), S = new THREE.Mesh(gS, M.bind); F.add(new THREE.Mesh(gF, M.leaf), new THREE.Mesh(gB, M.back)); g.add(L, R, F, S); g.matrixAutoUpdate = false; g.visible = false; for (const q of [L, R, S, ...F.children]) q.frustumCulled = false; kit.group.add(g);
    // o: how far open, n: which spread (1..LAST; between two a leaf is on its way)
    return { g, set(X, o, n) {
      const e = ease(o), x = spine(e), i = clamp(Math.floor(n), 1, LAST), f = n - i, j = Math.min(LAST, i + (f > 0 ? 1 : 0)); g.matrix.copy(X); g.matrixWorldNeedsUpdate = true; for (const q of [L, R, F, S]) q.position.x = x; L.rotation.y = PI + (TILT - PI) * e; R.rotation.y = -TILT * e; S.scale.z = Math.max(0.02, 1 - e * 1.4); S.position.z = -T * Math.min(1, e * 1.4); F.visible = f > 0; F.rotation.y = -TILT + (TILT * 2 - PI) * ease(f); F.position.z = 0.0006;
      const put = (m, k) => { const t = k == null ? null : pic(k); if (m.map !== t) { if (!m.map !== !t) m.needsUpdate = true; m.map = t; } }; put(M.front, 0); if (o > 0) { put(M.left, i); put(M.right, j); if (f > 0) { put(M.leaf, i); put(M.back, j); } }
      const a = X.elements; kit.light(a[12], a[13], a[14], -Math.sin(r.yaw), 0.4, -Math.cos(r.yaw), O); const d = Math.max(1, (o > 0 || g.userData.held ? 0.62 : 0.3) / Math.max(0.02, (O[0] + O[1] + O[2]) / 3)); for (const n in M) M[n].color.copy(base[n]).multiply(new THREE.Color(O[0] * d, O[1] * d, O[2] * d));   // (whoever holds it can read it, however dark it is there)
    } };
  }
  const p0 = out(r, AT.x, AT.z), home = (k) => new M4().compose(new V(p0[0], r.y + AT.y + H / 2 * k, p0[1]), new THREE.Quaternion().setFromEuler(new THREE.Euler(-AT.lean, r.yaw + PI, 0, 'YXZ')), new V(k, k, k)), HOME = home(1), shelf = copy();
  // one for each who may read: who, how far out of the shelf k, page pg, o and n on their way to it; X: where it is in his hands
  const Q = uses.map((u) => ({ u, who: null, k: 0, pg: 0, o: 0, n: 1, X: new M4(), E: new V(), c: null })), of = (u) => Q.find((q) => q.u === u), mine = () => D().me && Q.find((q) => q.who === D().me.id); let on = null, sent = 0, t = 0, clicks = 0, ends = false; const rustle = () => kit.sound('paper', AT.x, AT.z - 0.3);
  for (const q of Q) q.u.does = () => ({ kind: 'prica', arm(b, a, i, g) { if (i === 0) { before(b, q.X, q.E); q.yaw = b.yaw; } const go = q.pg ? q.o < 1 || q.n !== q.pg : q.o > 0; return hand(b, i, g, q.X, q.o, go); } });
  function go(q, pg) { if (q.pg === pg) return; q.pg = pg; rustle(); }
  const next = () => { if (!on || ends || on.k < 1) return; const n = turn(on.pg, LAST); if (n) go(on, n); else { ends = true; go(on, 0); } };
  const play = (u) => ({ start() { on = of(u); on.pg = 0; t = 0; clicks = null; ends = false; sent = 0; }, end() { if (on) { go(on, 0); D().stream(u.id, [0]); } on = null; }, key(c) { if (c === 'KeyE') next(); },
    frame(dt, i) {
      t += dt; if (clicks == null) clicks = i.clicks; if (i.clicks !== clicks) { clicks = i.clicks; next(); } if ((sent -= dt) <= 0) { sent = 0.25; D().stream(u.id, [on.pg]); }
      // his eyes over it: from where the way in left them
      const s = Math.sin(u.yaw), c = Math.cos(u.yaw), k = ease(t / 0.35), a = [u.x + s * VIEW.out, u.y + VIEW.y, u.z + c * VIEW.out], E = on.E, there = on.o >= 1 && on.pg && on.n === on.pg;
      return { num: null, view: { x: a[0] + (E.x - a[0]) * k, y: a[1] + (E.y - a[1]) * k, z: a[2] + (E.z - a[2]) * k, yaw: u.yaw + wrap((on.yaw ?? u.yaw) - u.yaw) * k, pitch: -HOLD.down }, learned: there ? PAGES[on.pg].gives : null, done: ends && on.o <= 0 };
    } });
  return { play: Object.fromEntries(uses.map((u) => [u.name, play(u)])), copies: Q, pages: PAGES,
    frame(dt) {
      const P = new Map(); for (const p of D().people.values()) if (p.use) P.set(p.use, p.id); const me = D().me && D().me.id;
      for (const q of Q) { const who = P.get(q.u.id) || null; if (who && !q.who) rustle(); if (!who && q.who && q.k > 0.5) kit.sound('setDown', AT.x, AT.z); q.who = who; if (!who) q.pg = 0; else if (who !== me) { const f = D().follow(q.u.id), v = f && f.v && f.age < 3 ? f.v[0] : 0; q.pg = Number.isInteger(v) ? clamp(v, 0, LAST) : 0; }
        q.k = clamp(q.k + (who ? dt : -dt) / 0.55, 0, 1); q.o = clamp(q.o + (q.pg ? dt : -dt) / 0.6, 0, 1); if (!q.o) q.n = Math.max(1, q.pg); else if (q.pg && q.n !== q.pg) q.n += clamp(q.pg - q.n, -dt / 0.55, dt / 0.55); }
    },
    // the last thing before a picture: the bodies have moved, the book is where their hands are
    see() { let his = false; for (const q of Q) { const on = q.k > 0; if (on && !q.c) q.c = copy(); if (!q.c) continue; q.c.g.visible = on; if (!on) continue; if (q.who && D().me && q.who === D().me.id) q.my = true; else if (q.who) q.my = false; if (q.my) his = true; q.c.g.userData.held = q.k > 0.5; q.c.set(way(q), q.o, q.n); } for (const q of Q) if (q.k <= 0) q.my = false; shelf.g.visible = !his; if (!his) shelf.set(HOME, 0, 1); },
    get mine() { return mine(); } };
  function way(q) { if (q.k >= 1) return q.X; const u = ease(q.k), A = new V(), B = new V(), a = new THREE.Quaternion(), b = new THREE.Quaternion(), s = new V(), s2 = new V(); HOME.decompose(A, a, s); q.X.decompose(B, b, s2); return new M4().compose(A.lerp(B, u), a.slerp(b, u), s.lerp(s2, u)); }
}
