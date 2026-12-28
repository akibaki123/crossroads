// THE DARTS ALIVE in the hall. The state (rule.js) knows what is left, the darts in the board and the last throw; every page works that dart's flight out for itself, who threw it at once, without waiting for the line. What a hand
// does before the throw goes out by door.stream: sala/pikado_0 .. _3 whoever stands at that place, _b the one from the house (on the first page awake in the hall).
import * as THREE from 'three';
import { Walker } from '../../../people/walker.js';
import { CAST, CAST_BY_ID } from '../../../../../mau-mau/src/view/cast.js';
import { driverOf } from '../../igre/table/driver.js';
import { BOARD, LINE, FROM, G, LAW, launch, at, fly, tidy, seatOf, there } from './rule.js';
import { Hand } from './hand.js';
import { think, BOT } from './bot.js';
import { Thrower } from './body.js';
import { cabinet, faces, Darts, COLS } from './look.js';
import { dartSounds } from './sound.js';
import { WAIT, X } from './index.js';
const PI = Math.PI, HP = PI / 2, V = THREE.Vector3, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, k) => a + (b - a) * k, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), soft = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, FACES = ['kum', 'laki', 'seka', 'baja'], KEY = 'game-review/place/pikado';
const LEAN = 2.06, EYES = 1.62, UP = 1.55;                              // his eyes over the line (from the board's face), how high; how high when he just stands
export async function build(kit0, T) {
  const kit = { ...kit0, T }, r = kit.room; cabinet(kit.pile); await kit.breath();
  const cs = Math.cos(r.yaw), sn = Math.sin(r.yaw), world = (x, z) => [r.x + x * cs + z * sn, r.z - x * sn + z * cs], back = (x, z) => { const dx = x - r.x, dz = z - r.z; return [dx * cs - dz * sn, dx * sn + dz * cs]; };
  const P3 = (rr, y, u, o = new V()) => { const [x, z] = world(X(u), rr); return o.set(x, r.y + y, z); }, dir = (rr, y, u, o = new V()) => { const x = -u, z = rr; return o.set(x * cs + z * sn, y, -x * sn + z * cs).normalize(); };   // (from the thrower's metres: to his right, up, towards him)
  let wrote = null; const door = () => kit0.door(), S = () => kit0.state().pikado, now = () => door().now(), base = `${r.id}/pikado`, G0 = new THREE.Group(), snd = dartSounds(kit0.snd, kit0.heard); G0.position.set(r.x, r.y, r.z); G0.rotation.y = r.yaw - HP; kit.group.add(G0);
  const loose = new THREE.Group(); kit.group.add(loose); const chalk = faces(G0), darts = new Darts(loose), QB = G0.quaternion.clone(), uses = kit.uses.filter((u) => /\/pikado\d$/.test(u.id)), uOf = (use) => use.id.slice(-1);
  let me = null, Tm = 0, drive = false, first = 0; const mine = { f: null, out: false, wait: true, q: [], dom: false, thrown: 0 };
  // everybody at it: H by id ('' the one from the house): { k a dart before his eye, f where the hand is, ar ay where he aims, yaw, pitch, on a dart is in the hand, u, r where he stands, thr: his body }
  const H = new Map(), of = (id) => { let h = H.get(id); if (!h) H.set(id, (h = { id, k: 0, f: 0, ar: 0, ay: 0, yaw: HP, pitch: 0, on: 0, u: LINE + 0.6, r: 0, thr: new Thrower() })); return h; };
  for (const u of uses) u.does = (id) => { const i = id == null ? door().me && door().me.id : id; return i ? of(i).thr.does : null; };
  let saved = null; try { saved = JSON.parse(localStorage.getItem(KEY)); } catch { /* none */ }
  const ready = (q) => q.ph === 'p' && !run && now() >= q.t, turnOf = (q, id) => q.ph === 'p' && q.P[q.turn] && q.P[q.turn].id === id;
  // --- a dart on its way. run: { n, m, h, q (launch), t, from: where it left the hand (the house) }
  let run = null, seen = -1; const O = {}, tip = new V(), tail = new V(), a = new V(), b = new V(), stuck = new Map();   // stuck: dart -> when it went in (for its trembling)
  const start = (n, m, h, from, t = 0) => { run = { n, m, h, q: launch(m), t, from }; if (kit0.inside()) { const [x, z] = world(X(FROM.u), 0); snd.hit('swish', m.v / 8, x, z); } };
  function news(q) { const l = q.last; if (!l || l.n === seen) return; const known = seen >= 0, late = now() - l.t0; seen = l.n; if (run && run.n === l.n) return; if (known && late < l.h.t + 0.6) { const h = [...H.values()].find((x) => q.P[l.by] && x.id === q.P[l.by].id), w = h && bodyOf(h.id); let from = null; if (w && h.thr.C && h.on) { h.thr.dart(w.b, tip, tail); from = tip.clone(); } if (h) h.gone = Tm; start(l.n, l.m, l.h, from, Math.min(late, 0.12)); } }
  const bodyOf = (id) => (id === '' ? folk && folk.w : kit0.body(id));
  function fallen(h, s, o) { const [d] = [h.w === 'f' ? h : null]; if (!d) return false; const u0 = d.u, y0 = BOARD.y + d.y, Tf = Math.max(0.12, Math.sqrt(2 * Math.max(0.01, y0) / G)), k = clamp(s / Tf, 0, 1), g = clamp((s - Tf) / 0.25, 0, 1), y = s < Tf ? y0 - G * s * s / 2 : 0.05 * 4 * g * (1 - g) * (s < Tf + 0.25 ? 1 : 0), e = soft(k * 0.8 + g * 0.2); o.r = mix(d.x, d.fr, e); o.u = mix(u0, d.fu, e); o.y = Math.max(0.008, y + 0.008); const spin = (1 - k) * 5, A = d.fa + (1 - g) * 1.4; o.tr = Math.sin(A) * Math.cos(spin); o.ty = Math.abs(Math.sin(spin)) * (1 - k) + 0.09 * (k >= 1 ? 1 : k); o.tu = Math.cos(A) * Math.cos(spin); return true; }
  // a dart where it ended: s seconds since
  function still(h, i, s) { if (fallen(h, s, O)) { P3(O.r, O.y, O.u, tip); dir(O.tr, O.ty, O.tu, tail); } else { const w = s < 0.7 ? 0.05 * Math.exp(-s * 8) * Math.sin(s * 95) : 0, e = Math.sin(h.x * 991 + h.y * 577) * 0.05; dir(e, -h.up * 0.8 + w + 0.03, 1, tail); P3(h.x, BOARD.y + h.y, h.u, tip).addScaledVector(tail, -0.011); if (h.w === 'b') { P3(h.x, BOARD.y + h.y - 0.001, 0.0012, a); darts.shade(a, QB, 0.075, -h.x * 0.9 + e); } } darts.put(tip, tail, COLS[(h.c || 0) % 4], 1, (h.x + h.y) * 40); }
  function land(h) { const [x, z] = world(X(h.u), h.x); stuck.set(key(h), Tm); if (h.hit) { const w = h.id && kit0.body(h.id); if (w) { w.b.mood = { t: 1.6, mouth: 'howl', lift: 1, brow: -0.3 }; w.b.jolt = 1.2; w.b.bump = 1; setTimeout(() => { const v = kit0.body(h.id); if (v) v.b.sign('point'); }, 650); } snd.hit('ouch', 1, x, z); setTimeout(() => snd.hit('floor', 0.6, x, z), 420); } else if (h.w === 'f') { snd.hit('wood', 0.5, x, z); setTimeout(() => snd.hit('floor', 0.8, x, z), 480); } else snd.hit(h.w === 'b' ? 'stick' : 'wood', 0.8, x, z);
    const q = S(), w = q.last && q.last.n === (run && run.n) && q.P[q.last.by] && bodyOf(q.P[q.last.by].id); if (w && (h.p >= 40 || q.last.bust || h.hit)) w.b.mood = h.p >= 40 && !q.last.bust ? { t: 1.6, mouth: 'laugh', lift: 0.9 } : { t: 1.4, mouth: h.hit ? 'pressed' : 'howl', lift: 0.6 }; if (q.ph === 'over' && drive) door().act(base, { k: 'won' }); }
  const key = (h) => h.x + ',' + h.y + ',' + h.fa;
  function draw(q, dt) {
    darts.begin(); const L = there(q, now()), fly_ = run && run.t < run.h.t;
    L.forEach((h, i) => { if (run && key(h) === key(run.h) && i === L.length - 1 && fly_) return; const t0 = stuck.get(key(h)); still(h, i, t0 == null ? 9 : Tm - t0); }); if (stuck.size > 20) stuck.clear();
    if (run) { run.t += dt; if (run.t < run.h.t) { at(run, run.t, O); P3(O.r, O.y, O.u, tip); dir(-O.dr, -O.dy, -O.du, tail); if (run.from) { const k = soft(run.t / (run.h.t * 0.55)); a.copy(run.from).lerp(tip, k); tip.copy(a); } darts.put(tip, tail, COLS[(run.h.c || 0) % 4], 1, run.t * 9); }
      else { const h = run.h; if (!run.in) { run.in = 1; land(h); } if (q.last && q.last.n === run.n && run.t > h.t + 0.06) run = null; else if (!L.some((d) => key(d) === key(h))) { if (run.t > h.t + 4) run = null; else still(h, 0, run.t - h.t); } } }
    for (const h of H.values()) if (h.on && h.k > 0.03 && (h.id === '' || q.P.some((p) => p.id === h.id))) { const w = bodyOf(h.id); if (!w || !h.thr.C) continue; const k = h.thr.dart(w.b, tip, tail); darts.put(tip, tail, COLS[Math.max(0, seatOf(q, h.id)) % 4], k, 0.4); }
    darts.done();
  }
  // --- where he belongs now: [u, r]; to the board for his darts, to the line, or behind it
  function place(q, id) { const t = now(), g = q.get; if (g && g.by === id && t > g.t0 && t < g.t0 + LAW.HAND + 0.2) return [0.66, 0.02]; const i = seatOf(q, id); if (q.ph !== 'p' || (q.turn === i && (!g || g.by === id || t > g.t0 + LAW.HAND + 0.5))) return i === q.turn || q.P.length < 2 ? [LINE + 0.12, 0] : WAIT[Math.max(0, i) % 4]; return WAIT[Math.max(0, i) % 4]; }
  function go(h, dt, [u, rr], q) { let r1 = rr; if (h.u < LINE - 0.1 && u > LINE + 0.2) r1 = rr < 0 ? -0.42 : 0.42; for (const o of H.values()) if (o !== h && q.P.some((p) => p.id === o.id) && Math.hypot(o.u - h.u, o.r - h.r) < 0.5 && h.u < o.u) r1 += h.r >= o.r ? 0.25 : -0.25; const du = u - h.u, dr = clamp(r1, -0.45, 0.45) - h.r, d = Math.hypot(du, dr), v = Math.min(1.75, d * 4.5); h.vv = mix(h.vv || 0, v, 1 - Math.exp(-dt * 8)); if (d > 1e-4) { const m = Math.min(d, h.vv * dt); h.u += du / d * m; h.r += dr / d * m; } h.far = Math.abs(u - h.u) + Math.abs(rr - h.r); }
  const eyesAt = (h) => { const x = X(h.u) + 0.08, dx = X(0) - x, dy = BOARD.y - UP - (h.u < 1.4 ? 0.05 : 0), dz = -h.r * 0.98; return { x, y: UP, z: h.r, yaw: Math.atan2(dx, dz), pitch: Math.atan2(dy, dx) }; }, leanEye = (h) => ({ x: X(LEAN) + (h.u - LINE - 0.12) * -0.5, y: EYES, z: h.r * 0.5 }), toBoard = (e) => ([ar, ay]) => { const dx = X(0) - e.x, dz = ar - e.z; return [Math.atan2(dx, dz), Math.atan2(BOARD.y + ay - e.y, Math.hypot(dx, dz))]; };
  const reachAt = new V(), told = (h, q) => { const g = q.get, t = now(), go_ = g && g.by === h.id && h.u < 1.05 && t < g.t0 + LAW.HAND + 0.05 && g.d.length; if (!go_) return null; const d = g.d[Math.min(g.d.length - 1, Math.floor((t - g.t0) * 3) % g.d.length)]; return d.w === 'f' ? null : P3(d.x, BOARD.y + d.y, 0.06, reachAt); };
  function dress(h, q, eye) { const C = h.thr.C || (h.thr.C = {}); C.k = h.k; C.f = h.f; C.on = h.on; C.yaw = wrap(h.yaw + r.yaw); C.pitch = h.pitch; C.reach = told(h, q); h.thr.eye = eye; }
  // --- the line: what a hand does
  const say = (k, h) => door().stream(`${base}_${k}`, [h.k, h.f, h.on ? 1 : 0, Math.sin(h.yaw), Math.cos(h.yaw), h.pitch, h.u, h.r]), hear = (k, id, h) => { const f = door().follow(`${base}_${k}`); if (!f || f.v.length < 8 || f.age > 5 || (id && f.id !== id)) return false; const v = f.v; h.k = v[0]; h.f = v[1]; h.on = v[2] > 0.5 && !(h.gone > Tm - 0.35) ? 1 : 0; h.yaw = Math.atan2(v[3], v[4]); h.pitch = v[5]; h.u = v[6]; h.r = v[7]; return true; };
  // who stands in its way: only the thrower's page looks, then it is part of the throw (nobody is hurt: he jumps, and points at somebody else)
  function inWay(m) { const D = door(), q = launch(m); let best = null; for (const p of D.people.values()) { if (D.me && p.id === D.me.id) continue; const w = kit0.body(p.id); if (!w || !w.b) continue; const [x, z] = back(w.b.x, w.b.z), u = -x - BOARD.deep; if (u < 0.3 || u > FROM.u - 0.12) continue; at({ q }, (FROM.u - u - 0.1) / q.vu, O); if (Math.abs(O.r - z) < 0.2 && O.y < 1.74 && Math.abs(w.b.y - r.y) < 0.5 && (!best || u > best.u)) best = { u, id: p.id }; } return best; }
  function fire(q, a_, v, s, as) { const m = { a: a_, v, s }, w = inWay(m); if (w) m.cut = w.u + 0.12; const M = tidy(m), h = fly(M, q.d, q.n); h.c = q.turn; if (w) h.id = w.id; const o = of(q.P[q.turn].id), bw = bodyOf(o.id); let from = null; if (bw && o.thr.C) { o.thr.dart(bw.b, tip, tail); from = tip.clone(); } start(q.n, M, h, from); o.on = 0; o.gone = Tm; door().act(base, { k: 'throw', n: q.n, ...m, ...(w ? { hit: w.id } : {}), ...(as == null ? {} : { as, name: nameOf(q, as) }) }); return h; }
  const nameOf = (q, i) => (q.P[i] ? (q.P[i].bot ? (folk ? CAST_BY_ID[folk.c].name : CAST_BY_ID[who()].name) : q.P[i].name) : '');

  // --- he himself. The mouse's moves come with their own time (a picture is far too coarse for a push of a tenth of a second)
  const onMove = (e) => { if (!document.pointerLockElement) return; mine.dom = true; mine.q.push([0, clamp(e.movementX, -400, 400), clamp(e.movementY, -400, 400), e.timeStamp / 1000]); }, onBtn = (e) => { if (e.button !== 0 || !document.pointerLockElement) return; mine.dom = true; mine.q.push([e.type === 'mousedown' ? 1 : 2, 0, 0, e.timeStamp / 1000]); };
  const listen = (on) => { const f = on ? addEventListener : removeEventListener; f('mousemove', onMove); f('mousedown', onBtn, true); f('mouseup', onBtn, true); };
  const play = {}; for (const u of uses) play[u.id.slice(r.id.length + 1)] = {
    start(use) { me = use; mine.f = new Hand(saved || {}); mine.out = false; mine.wait = true; mine.t = Tm; mine.q.length = 0; mine.dom = false; mine.l = true; mine.thrown = 0; const h = of(door().me.id), [x, z] = back(use.x, use.z); h.u = -x - BOARD.deep; h.r = z; h.k = h.f = h.on = 0; mine.f.need = true; listen(true); door().act(base, { k: 'sit', name: door().me ? door().me.name : '', u: uOf(use) }); },
    hand(dt, i) {
      const q = S(), id = door().me && door().me.id, s = seatOf(q, id), h = of(id), f = mine.f; if (s < 0) { if (!mine.wait || Tm - mine.t > 6) mine.out = true; } else mine.wait = false; const my = s >= 0 && turnOf(q, id), can = my && ready(q) && h.far < 0.12 && Tm - (h.gone ?? -9) > 0.6, t = mine.dom ? performance.now() / 1000 : Tm; go(h, dt, s < 0 ? [h.u, h.r] : place(q, id), q); let ev = null;
      if (!mine.dom) { if (i.l && !mine.l) mine.q.push([1, 0, 0, Tm]); if (i.dx || i.dy) mine.q.push([0, i.dx, i.dy, Tm]); if (!i.l && mine.l) mine.q.push([2, 0, 0, Tm]); } const press = i.l && !mine.l; mine.l = i.l;
      for (const [k, dx, dy, tt] of mine.q) { if (ev) break; if (k === 1) { if (can && !f.need && f.calm <= 0) f.down(tt); } else if (k === 0) { f.feed(dx, dy, tt); ev = f.late(tt); } else ev = f.up(tt); } mine.q.length = 0; if (!ev) ev = f.late(t); if (!can && (f.held || f.wait) && !ev) f.reset();
      if (ev && can) { const a_ = f.aim; mine.last = { ...ev, a: a_, h: fire(q, a_, ev.v, ev.s) }; mine.thrown++; saved = { tempo: f.tempo, count: f.count, pull: f.pull }; try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* not kept */ } }
      if (q.ph === 'over' && !run && press && now() > q.t) door().act(base, { k: 'new', n: q.n });
      const near = my && !(q.get && now() > q.get.t0 && now() < q.get.t0 + LAW.GO - 0.5) && h.far < 0.5 && Tm - (h.gone ?? -9) > 0.6, st = eyesAt(h), le = leanEye(h), e = f.step(dt, i, { my: near, drunk: Math.min(6, (kit0.drunk ? kit0.drunk().show : 0) || 0), stand: st, lean: le, at: toBoard(le) });
      const up = near || f.after < 0.45 ? 1 : 0; h.k += ((up ? (f.held || f.wait || f.after < 0.45 ? 1 : 0.42) : 0) - h.k) * (1 - Math.exp(-dt * (f.held ? 16 : 7))); h.f = f.place; h.on = near && f.after > 0.5 ? 1 : f.after < 0.45 ? 0 : h.on && near ? 1 : 0; h.ar = f.a[0]; h.ay = f.a[1]; h.yaw = e.yaw; h.pitch = e.pitch;
      const [ex, ez] = world(e.x, e.z), [hx, hz] = world(X(h.u), h.r); mine.eye = { x: ex, y: r.y + e.y, z: ez, yaw: wrap(e.yaw + r.yaw), pitch: e.pitch, fov: e.fov }; me.spot = [hx, hz]; me.up = T.up ? T.up(X(h.u), h.r) : [X(h.u), h.r]; me.look = { yaw: mine.eye.yaw, pitch: e.pitch }; me.bare = f.k > 0.25; dress(h, q, me.bare ? mine.eye : null); chalk.look(near && f.k > 0.6 && !i.r ? f.aim : null); say(uOf(me), h);
    },
    frame() { const e = mine.eye, q = S(); me.how = words(q); if (!e) { const h = of(door().me.id), s = eyesAt(h), [x, z] = world(s.x, s.z); return { num: null, done: mine.out, view: { x, y: r.y + s.y, z, yaw: wrap(s.yaw + r.yaw), pitch: s.pitch, fov: 50, roll: 0 } }; } const A = Math.tan(e.fov * PI / 360) * Math.max(0.92, 1.778 / (innerWidth / innerHeight)); return { num: null, done: mine.out, view: { x: e.x, y: e.y, z: e.z, yaw: e.yaw, pitch: e.pitch, fov: Math.atan(A) * 360 / PI, roll: 0 } }; },
    key(code) { if (code !== 'KeyE') return; const q = S(); if (q.ph === 'over') { if (!run) door().act(base, { k: 'new', n: q.n }); } else if (!mine.f || !mine.f.held) door().act(base, { k: 'solo' }); },
    end() { listen(false); door().act(base, { k: 'gone' }); const h = door().me && H.get(door().me.id); if (h) { h.k = h.on = 0; h.thr.eye = null; h.thr.C = null; } if (me) { me.look = null; me.spot = null; me.bare = false; } me = null; mine.f = null; mine.eye = null; chalk.look(null); },
  };
  function words(q) { if (!document.pointerLockElement && !/[?&]film/.test(location.search)) return 'click'; const id = door().me && door().me.id, s = seatOf(q, id); if (s < 0 || run) return ''; if (q.ph === 'over') return 'pk_again'; if (turnOf(q, id) && ready(q)) return mine.thrown < 3 ? 'pk_throw' : mine.thrown < 5 ? 'pk_line' : ''; return q.P.filter((p) => !p.bot).length === 1 && mine.thrown > 2 && mine.thrown < 12 ? (q.solo ? 'pk_house' : 'pk_solo') : ''; }

  // --- who throws for the house
  let folk = null; const bot = { ph: '', n: -1, t: 0 };
  function house(dt, q) {
    const i = q.P.findIndex((p) => p.bot), h = of(''); go(h, dt, place(q, ''), q); const e = eyesAt(h), my = q.turn === i && ready(q) && h.far < 0.15; let f = 0, k = 0; bot.t += dt; const aimed = (m) => toBoard(leanEye(h))(m.a);
    if (bot.ph === 'after') { f = bot.t < 0.3 ? 1 : 1 - soft((bot.t - 0.3) / 0.35); k = 1; h.on = 0; if (bot.t > 0.7) bot.ph = ''; }
    else if (!my) { bot.ph = ''; h.on = 0; }
    else { if (!bot.ph || bot.n !== q.n) { bot.ph = 'look'; bot.n = q.n; bot.t = 0; bot.m = think(q); bot.wait = mix(...BOT.THINK, Math.random()); } k = 1; h.on = 1; const t = bot.t - bot.wait; f = t < 0 ? -0.16 * soft(Math.sin(bot.t * 4) * 0.5) : t < 0.45 ? -soft(t / 0.45) : t < 0.6 ? -1 : -1 + 1.7 * soft((t - 0.6) / 0.17); if (t >= 0.74) { fire(q, bot.m.a, bot.m.v, bot.m.s, i); bot.ph = 'after'; bot.t = 0; } }
    h.k += (k - h.k) * (1 - Math.exp(-dt * 7)); h.f = bot.ph === 'after' ? mix(h.f, f, 1 - Math.exp(-dt * 40)) : f; if (bot.m && k) { const [y, p] = aimed(bot.m); h.yaw = y; h.pitch = p; } else { h.yaw = e.yaw; h.pitch = e.pitch; } say('b', h);
  }
  function who() { const used = new Set([...door().people.values()].map((x) => x.person)); if (folk && !used.has(folk.c)) return folk.c; return [...FACES, ...CAST.map((c) => c.id)].filter((c) => !used.has(c))[0]; }
  let heldS = '', wasGet = null;
  return {
    play, H, mine, bot, snd, darts, chalk, world, get run() { return run; }, get folk() { return folk; }, get drives() { return drive; }, ready: () => ready(S()), aimAt: toBoard,
    see() { if (folk) folk.w.see(kit0.sees(folk.w.b.x, folk.w.b.z, 0.9)); },
    hear(dt, t) { this.frame(dt, t); },
    frame(dt) {
      Tm += dt; const q = S(), d = door(); if (!q || !d || !d.me) return; const in_ = kit0.inside(); G0.visible = loose.visible = in_; if (in_) snd.ahead(); news(q);
      if ((first -= dt) <= 0) { first = 0.5; drive = driverOf(kit0); if (drive) for (const p of q.P) if (!p.bot && !d.people.has(p.id)) d.act(base, { k: 'gone', id: p.id }); for (const k of H.keys()) if (k !== '' && k !== d.me.id && !q.P.some((p) => p.id === k)) H.delete(k); }
      for (const p of q.P) { if (p.bot || p.id === d.me.id) continue; const h = of(p.id); if (hear(p.u, p.id, h)) dress(h, q, null); }
      const hb = q.P.some((p) => p.bot); if (hb) { const h = of(''); if (drive) house(dt, q); else hear('b', null, h); dress(h, q, null); const c = who(); if (folk && folk.c !== c) { folk.w.dispose(); folk = null; } if (!folk) { h.u = Math.max(h.u, LINE + 0.4); folk = { c, w: new Walker(c, CAST_BY_ID[c].name, kit.group, { low: true, seed: 77 }) }; } const [x, z] = world(X(h.u), h.r), e = kit0.eye(); folk.w.far(!in_ || (e && Math.hypot(e.x - x, e.z - z) > 3)); folk.w.move(dt, { x, y: r.y, z, yaw: wrap(h.yaw + r.yaw), pitch: h.pitch }, () => r.y, h.thr.does); } else if (folk) { folk.w.dispose(); folk = null; H.delete(''); }
      draw(q, dt); const g = q.get; if (g && wasGet !== g.t0 && now() > g.t0 + LAW.HAND) { if (wasGet != null && now() < g.t0 + LAW.GO) { const [x, z] = world(X(0), 0); snd.hit('pull', 1, x, z); } wasGet = g.t0; } if (!g) wasGet = wasGet ?? 0;
      if (in_ && !(run && run.t < run.h.t)) { const late = g && !g.old && now() < g.t0 + LAW.HAND, i = late ? seatOf(q, g.by) : -1, v = late && i >= 0 && q.ph === 'p' ? { ...q, turn: i } : q; chalk.show(v, (k) => nameOf(q, k), late && i >= 0 ? g.d : q.d, !!late); const w = v.P.map((p) => p.left).join() + '/' + q.n; if (wrote != null && w !== wrote && q.last && now() - q.last.t0 < 4) { const [x, z] = world(X(0), 0); setTimeout(() => snd.hit('chalk', 1, x, z), 260); } wrote = w; }
    },
  };
}
