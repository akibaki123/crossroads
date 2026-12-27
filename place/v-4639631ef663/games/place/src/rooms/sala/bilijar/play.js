// BILLIARDS ALIVE in the hall. The state (rule.js) knows how the balls lie and the last shot; every page rolls that shot out for itself (physics.js), who shot at once, without waiting for the line. What a hand does before
// the shot goes out by door.stream: sala/bilijar_0, _1 the two sides; a bot's runs on the page of the first one awake in the hall. What a table gives back to the room: hokej/build.js is the other example.
import * as THREE from 'three';
import { Walker } from '../../../people/walker.js';
import { CAST, CAST_BY_ID } from '../../../../../mau-mau/src/view/cast.js';
import { driverOf } from '../../igre/table/driver.js';
import { A, B, R, POCKETS, DT, Table, play as rollOut, reach, SPOT } from './physics.js';
import { LAW, left, kindFor, seatOf, place } from './rule.js';
import { Hand, CUE } from './hand.js';
import { CAT, Raid, plan, catAt } from './cat.js';
import { cueLine, standFor, spot, nearestU, away, faceTo, OUT } from './stance.js';
import { Player } from './body.js';
import { think, BOT } from './bot.js';
import { table, cue, rest, Balls, Sight, board, inRack } from './look.js';
import { poolSounds } from './sound.js';
import { TOP, LAMP, RACK_RY } from './index.js';
import { floorAt } from '../../../plan.js';
const PI = Math.PI, V = THREE.Vector3, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, k) => a + (b - a) * k, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), soft = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, FACES = ['laki', 'baja', 'kum', 'seka'], UP = new V(0, 1, 0);
export async function build(kit0, T) {
  const kit = { ...kit0, T }, p = kit.pile, r = kit.room; table(kit, p, kit.art); await kit.breath();
  const cs = Math.cos(r.yaw), sn = Math.sin(r.yaw), world = (x, z) => { const X = T.at[0] + x, Z = T.at[1] + z; return [r.x + X * cs + Z * sn, r.z - X * sn + Z * cs]; }, back = (x, z) => { const dx = x - r.x, dz = z - r.z; return [dx * cs - dz * sn - T.at[0], dx * sn + dz * cs - T.at[1]]; };
  const Y = r.y + TOP, door = () => kit0.door(), S = () => kit0.state().bilijar, now = () => door().now(), base = `${r.id}/bilijar`, snd = poolSounds(kit0.snd, kit0.heard), wall = board(kit, T, world), at3 = (q) => { const [x, z] = world(q.x, q.z); return new V(x, Y + q.y, z); };
  const balls = new Balls(kit.group, [-0.62, 0, 0.62].map((z) => { const [x, y] = world(0, z); return new V(x, r.y + LAMP, y); })), sight = new Sight(kit.group), cues = [0, 1].map((i) => kit.mover(T.at[0] + 0.85, 1.0, T.at[1], 0, (q) => cue(q, i ? 3 : 0), { flat: true })), prop = kit.mover(T.at[0], 1.0, T.at[1], 0, (q) => rest(q), { flat: true }); prop.visible = false;
  const P = [new Player(Y), new Player(Y)], uses = kit.uses.filter((u) => /\/bilijar\d[ab]$/.test(u.id)), mine = { s: -1, u: null, f: null, shots: 0 }; let me = null, Tm = 0, drive = false, first = 0;
  for (const u of uses) u.does = (id) => { const s = id == null ? mine.s : seatOf(S(), id); return s >= 0 ? P[s].does : null; };
  // --- the balls: what lies there (the state's), or what rolls (run). `run`: { n, T, t (how far it has rolled), acc, sec }
  let run = null, seen = -1, gen = -1, lay = S().b.map((q) => (q ? q.slice() : null)), glide = null, diff = 0; const Q = Array.from({ length: 16 }, (_, i) => new THREE.Quaternion().setFromEuler(new THREE.Euler(i * 1.3, i * 2.1, i * 0.7))), qd = new THREE.Quaternion(), ax = new V();
  const rolling = () => !!run, ready = (q) => q.ph === 'p' && !run && !glide && now() >= q.t - LAW.LOOK * 0.7;
  const startRun = (n, from, m, off) => { run = { n, T: new Table(from).shoot(m.d[0], m.d[1], m.v, m.s[0], m.s[1]), ev: 0, acc: 0, from }; if (off > 0) { while (run.T.t < off && run.T.moving) run.T.step(); run.ev = run.T.ev.length; } };
  // the cat (cat.js): what she has made of it is worked out once a game; `gone`: she has been, the balls lie as she left them
  const mess = { g: -1, end: null, W: null, seen: -1, gone: -1 }, of = (q) => { if (mess.g !== q.g) { const T = new Raid(q.b, q.mess.seed); mess.g = q.g; mess.W = T.W; while (T.step()) if (T.t > 60) break; mess.end = T.at(); } return mess; }, bs = (q) => (q.mess && mess.gone === q.g ? mess.end : q.b);
  const lies = (q) => bs(q).map((v) => (v ? v.slice() : null));
  function news(q) { const s = q.shot; if (s && s.n !== seen) { const late = now() - s.t0, known = seen >= 0 || gen >= 0; seen = s.n; if (!(run && run.n === s.n) && late < s.sec) { lay = s.from.map((v) => (v ? v.slice() : null)); startRun(s.n, s.from, s, !known || late > 0.7 ? late : 0); } }
    if (q.mess && mess.seen !== q.g && !run && now() >= q.mess.t0) { const m = of(q), late = now() - q.mess.t0; mess.seen = q.g; if (late > m.W.sec + 4) { mess.gone = q.g; lay = lies(q); } else { run = { n: -1, T: new Raid(q.b, q.mess.seed), ev: 0, acc: 0, from: q.b.map((v) => (v ? v.slice() : null)), mess: q.g }; if (late > 0.5) { while (run.T.t < late && run.T.step()); run.ev = run.T.ev.length; } else shock(q, 'howl', 5); } }
    if (gen !== q.g && !run) { if (gen >= 0) { const o = lay; lay = lies(q); glide = { t: 0, from: lay.map((v, i) => (o[i] ? [o[i][0], 0, o[i][1]] : [OUT[0] * 0.6, -0.1, B * 0.6])) }; } else lay = lies(q); gen = q.g; } }
  const spin = (i, w, dt) => { const l = Math.hypot(w.wx, w.wy, w.wz); if (l < 1e-4) return; Q[i].premultiply(qd.setFromAxisAngle(ax.set(w.wx * cs + w.wz * sn, w.wy, -w.wx * sn + w.wz * cs).divideScalar(l), l * dt)); };
  function roll(dt, q) {
    if (glide) { glide.t += dt; if (glide.t > 0.75) glide = null; }
    if (!run) { if (q.shot && q.shot.n === seen && !glide && gen === q.g) { const Z = bs(q); for (let i = 0; i < 16; i++) lay[i] = Z[i] ? (lay[i] ? [mix(lay[i][0], Z[i][0], 0.2), mix(lay[i][1], Z[i][1], 0.2)] : Z[i].slice()) : null; } else if (!q.shot && !glide) lay = lies(q); return; }
    run.acc += Math.min(dt, 0.25); let n = 0; while (run.acc >= DT && n++ < 160) { run.acc -= DT; if (!run.T.step()) break; } for (const b of run.T.b.keys()) { const w = run.T.b[b]; if (w.on && w.go) spin(b, w, dt); } if (run.T.moving && n >= 160) run.acc = 0;
    for (; run.ev < run.T.ev.length; run.ev++) { const e = run.T.ev[run.ev], [x, z] = world(e[3], e[4]); if (kit0.alone()) continue; if (e[1] === 'paw') { snd.hit('ball', e[2] * 0.7, x, z); continue; } if (!run.mess && e[1] === 'ball' && run.T.ev[run.ev - 1] && e[2] > 4 && run.from.filter((v, i) => i && v && v[1] > B / 2 - 0.05 && Math.abs(v[0]) < 0.18).length > 13) snd.hit('break', e[2], x, z); snd.hit(e[1], e[2], x, z); }
    if (!run.T.moving) { const e = run.T.at(); lay = e; run.last = run.T.t; const s = q.shot; if (run.mess != null) mess.gone = run.mess; if (s && s.n === run.n && gen === q.g) { diff = 0; e.forEach((v, i) => { const w = q.b[i]; if (!!v !== !!w) diff = 9; else if (v) diff = Math.max(diff, Math.hypot(v[0] - w[0], v[1] - w[1])); }); } const T0 = run.T; run = null; sunk.push(...T0.b.map((b, i) => (b.pt != null && T0.t - b.pt < 0.4 ? [i, b, Tm - (T0.t - b.pt)] : null)).filter(Boolean)); settle(q); }
  }
  const sunk = [];   // balls on their way down when the rest already lay still
  const bodyOf = (s) => { const q = S().seat[s]; return q ? kit0.body(q.id) : folk[s] && folk[s].w; };
  const shock = (q, mouth, t) => { for (const s of [0, 1]) { const w = bodyOf(s); if (w) w.b.mood = { t, mouth, lift: mouth === 'howl' ? 1 : 0, brow: mouth === 'howl' ? 0 : 1 }; } };
  function settle(q) { if (q.ph !== 'over' || q.mess) return; const w = bodyOf(q.win), l = bodyOf(1 - q.win); if (w) w.b.mood = { t: 3, mouth: 'laugh', lift: 0.9 }; if (l) l.b.mood = { t: 3, mouth: 'howl', lift: 0.7 }; if (drive) door().act(base, { k: 'won' }); }
  const fall = (i, b, t) => { const k = POCKETS[b.pk], u = clamp(t / 0.16, 0, 1), [x, z] = world(mix(b.x, k.x, soft(u)), mix(b.z, k.z, soft(u))); if (t < 0.34) balls.put(i, x, Y + R - 4.9 * Math.max(0, t - 0.015) ** 2, z, Q[i]); };
  function draw(q) {
    balls.begin(); const put = mine.s >= 0 && mine.f && mine.f.p && q.turn === mine.s ? mine.f.p : null, h = q.hand && !run && q.ph === 'p' ? put || (H[q.turn] && H[q.turn].put ? [H[q.turn].wx, H[q.turn].wz] : null) : null; let hang = null;
    for (let i = 0; i < 16; i++) { const b = run && run.T.b[i]; let x, z, y = R; if (run) { if (!b.on) { if (b.pt != null) fall(i, b, run.T.t - b.pt); continue; } x = b.x; z = b.z; } else { const v = i === 0 && h ? h : lay[i]; if (!v) continue; [x, z] = v; if (glide) { const f = glide.from[i], k = soft(glide.t / 0.7); x = mix(f[0], x, k); z = mix(f[2], z, k); y = R + 0.09 * Math.sin(PI * k) + f[1] * (1 - k); } if (i === 0 && h) { y += 0.012; hang = true; } } const [X, Z] = world(x, z); balls.put(i, X, Y + y, Z, Q[i], Y); if (!run && !glide && q.ph === 'p' && q.kind && i && marks.has(i)) balls.mark(X, Y, Z); }
    for (let k = sunk.length - 1; k >= 0; k--) { const [i, b, t] = sunk[k]; if (Tm - t > 0.36) sunk.splice(k, 1); else fall(i, b, Tm - t); } void hang; balls.done(0.3 + 0.08 * Math.sin(Tm * 2.2));
  }
  let marks = new Set();
  // --- a hand: what is known of each side, his own from the mouse, a friend's and a bot's from the line. { k bent, aim, back, sx, sy, wx, wz the white, put, x, z where he stands }
  const H = [0, 1].map((s) => ({ on: false, k: 0, aim: 0, back: 0, sx: 0, sy: 0, wx: 0, wz: -B / 2, put: 0, x: s ? OUT[0] : -OUT[0], z: 0, u: s ? 0.9 : 5.4, off: 0.25, yaw: 0, pitch: -0.4, walk: 0 }));
  const lineK = `${base}_`, say = (s) => { const h = H[s]; door().stream(lineK + s, [h.k, Math.sin(h.aim), Math.cos(h.aim), h.back, h.sx, h.sy, h.wx, h.wz, h.put ? 1 : 0, h.x, h.z, Math.sin(h.yaw), Math.cos(h.yaw), h.pitch]); };
  const hear = (s, id) => { const f = door().follow(lineK + s), h = H[s]; if (!f || f.v.length < 14 || (id && f.id !== id) || f.age > 6) return false; const v = f.v; h.k = v[0]; h.aim = Math.atan2(v[1], v[2]); [h.back, h.sx, h.sy, h.wx, h.wz] = v.slice(3, 8); h.put = v[8] > 0.5; h.x = v[9]; h.z = v[10]; h.yaw = Math.atan2(v[11], v[12]); h.pitch = v[13]; return true; };
  // where he goes: round the table to the place the shot wants, or a step back out of the other one's way
  function go(s, dt, want, off) { const h = H[s], o = H[1 - s]; let d = want == null ? 0 : away(h.u, want); if (want == null && o.on) { const w = away(o.u, h.u); if (Math.abs(w) < 1.6) d = Math.sign(w || 1) * (1.65 - Math.abs(w)); } const v = clamp(d * 5, -2.4, 2.4); h.vu = mix(h.vu || 0, v, 1 - Math.exp(-dt * 9)); h.u += h.vu * dt; h.walk = Math.abs(d); h.off += (off - h.off) * (1 - Math.exp(-dt * 5)); const a = spot(h.u), b = spot(h.u + 0.02), l = Math.hypot(b.x - a.x, b.z - a.z) || 1; h.x = a.x + (b.z - a.z) / l * h.off; h.z = a.z - (b.x - a.x) / l * h.off; }
  const aimAt = (q, w) => { if (q.brk) return 0; const list = left(q, q.turn); let best = null; for (const i of list) { const v = q.b[i]; if (!v) continue; const dx = v[0] - w[0], dz = v[1] - w[1], l = Math.hypot(dx, dz), c = reach(q.b, w[0], w[1], dx / l, dz / l); if (c.i === i && (!best || l < best[0])) best = [l, Math.atan2(dx, dz)]; } if (best) return best[1]; const v = list.length ? q.b[list[0]] : SPOT.foot; return Math.atan2(v[0] - w[0], v[1] - w[1]); };
  // the shot: worked out here and now, rolled at once on this page, sent on
  function fire(q, m, as) { const from = lies(q); from[0] = m.p.slice(); const o = rollOut(from, m); lay = from.map((v) => (v ? v.slice() : null)); startRun(q.n, from, m, 0); seen = q.n; door().act(base, { k: 'shot', n: q.n, p: m.p, d: m.d, v: m.v, s: m.s, first: o.first, pots: o.pots, at: o.at, sec: o.sec, ...(as == null ? {} : { as }) }); return o; }

  // --- the cat's own way for as long as she is at it: from where she is in the hall (or in through its door), over the floor, up, and out again. And what she leaves on the cloth
  const asks = /[?&]macka\b/.test(location.search) ? { cat: 1 } : /[?&]bezmacke\b/.test(location.search) ? { cat: 0 } : {};   // (?macka: she comes after the first shot of every game he starts; ?bezmacke: never; the tests)
  const poo = kit.mover(T.at[0], TOP, T.at[1], 0.4, (q) => { const c = { color: 0x3c2c10, top: 0x64481c, mat: 'lacquer', gloss: 0.6 }; for (const [r0, y, w] of [[0.026, 0.013, 0.0145], [0.017, 0.033, 0.013], [0.0075, 0.05, 0.0105]]) { const P2 = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * PI * 2; P2.push([Math.cos(a) * r0, y + 0.011 * i / 14, Math.sin(a) * r0]); } q.tube(P2, w, { ...c, n: 18, seg: 7 }); } q.tube([[0.004, 0.056, 0], [0.002, 0.07, 0.003], [0.009, 0.079, 0.006]], 0.0065, { ...c, n: 6, seg: 6 }); q.tube([[-0.05, 0.009, 0.02], [-0.062, 0.009, -0.004], [-0.055, 0.009, -0.028]], 0.0095, { ...c, n: 8, seg: 6 }); }, { flat: true }); poo.visible = false;
  // the floor between the hall's door and the place where she jumps, in the hall's metres
  const FLOOR = [...T.way, [T.at[0] - A - 0.46, T.at[1] + 0.1]], hall = (x, z) => [r.x + x * cs + z * sn, r.z - x * sn + z * cs];
  function raid(q, W, cat) {
    const t0 = q.mess.t0, own = (t) => { const o = cat.way && cat.way.at(t); return o && o.room === r.id ? [o.x, o.z] : null; }, line = (at) => { const L = FLOOR.map((p) => hall(...p)); if (at) { let k = 0, m = 9; L.slice(0, 3).forEach((p, i) => { const d = Math.hypot(p[0] - at[0], p[1] - at[1]); if (d < m) { m = d; k = i; } }); L.splice(0, k, at); if (k === 0) L.unshift(at); } const D = [0]; for (let i = 1; i < L.length; i++) D.push(D[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1])); return (u) => { const m = clamp(u, 0, 1) * D[D.length - 1]; let i = 1; while (i < L.length - 1 && D[i] < m) i++; const k = clamp((m - D[i - 1]) / Math.max(1e-6, D[i] - D[i - 1]), 0, 1); return [mix(L[i - 1][0], L[i][0], k), mix(L[i - 1][1], L[i][1], k), m]; }; };
    const in_ = line(own(t0)), out_ = line(own(t0 + W.sec)), fy = (x, z) => floorAt(kit0.H, x, z) ?? r.y;
    const spotAt = (t) => { const c = catAt(W, clamp(t, 0, W.sec)); if (c.k === 'in' || c.k === 'out') { const [x, z, m] = c.k === 'in' ? in_(c.u) : out_(1 - c.u); return { c, x, z, y: fy(x, z), far: c.k === 'in' ? m : -m }; } const [x, z] = world(c.x, c.z), h = c.k === 'up' ? c.u : c.k === 'down' ? 1 - c.u : 1; return { c, x, z, y: c.k === 'up' || c.k === 'down' ? mix(r.y, Y, h) + 0.2 * 4 * h * (1 - h) : Y, far: c.far }; };
    return (now) => { const t = now - t0; if (t < 0 || t > W.sec) return null; const o = spotAt(t), k = o.c.k, a = spotAt(t - 0.05), b = spotAt(t + 0.05), dx = b.x - a.x, dz = b.z - a.z, still = k === 'squat' || k === 'dig' || k === 'smug', from = W.t[k === 'squat' ? 2 : k === 'dig' ? 3 : 4], to = W.t[k === 'squat' ? 3 : k === 'dig' ? 4 : 5];
      return { raid: k, i: -1, room: r.id, x: o.x, y: o.y, z: o.z, yaw: still ? W.yaw + r.yaw : Math.atan2(dx, dz), go: still && k !== 'dig' ? 0 : 1, u: k === 'dig' ? t * 6.5 : k === 'squat' || k === 'smug' ? t : o.far / 0.62, pose: k === 'squat' ? 'squat' : k === 'smug' ? 'sit' : 'stand', still: t - from, left: to - t, hop: k === 'up' || k === 'down' ? o.c.u : null, up: k === 'up' ? 1 : k === 'down' ? -1 : 0, steep: 0 }; };
  }
  let lent = -1, shat = -1;
  function cats(q) {
    const C = kit0.charm && kit0.charm(), cat = C && C.cat, on = q.mess && now() >= q.mess.t0 - 0.2; if (cat && on && lent !== q.g) { lent = q.g; cat.raid = raid(q, of(q).W, cat); } if (cat && !q.mess && lent >= 0) { lent = -1; cat.raid = null; }
    const W = on ? of(q).W : null, t = W ? now() - q.mess.t0 - W.plop : -1; poo.visible = t > 0; if (t > 0) { const [x, z] = world(...W.poo), k = soft(t / 0.7); poo.position.set(x, Y + 0.0015, z); poo.scale.set(0.8 + 0.6 * k, 1.4 * k, 0.8 + 0.6 * k); if (shat !== q.g) { shat = q.g; if (t < 1) shock(q, 'aw', 2.5); } }
  }
  // --- he himself
  const keys = {}, onKey = (e) => { if (mine.s >= 0 && !e.repeat) keys[e.code] = e.type === 'keydown'; }; addEventListener('keydown', onKey); addEventListener('keyup', onKey); addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
  const play = {}; for (const u of uses) play[u.id.slice(r.id.length + 1)] = {
    start(use) { mine.u = me = use; mine.s = -1; mine.f = new Hand(0); mine.t = Tm; mine.was = null; mine.out = false; mine.done = false; for (const k in keys) keys[k] = false; const [x, z] = back(use.x, use.z); mine.u0 = nearestU(x, z); door().act(base, { k: 'sit', ...asks, name: door().me ? door().me.name : '', u: use.id.slice(use.id.lastIndexOf('bilijar') + 7) }); use.bare = false; },
    hand(dt, i) {
      const q = S(), id = door().me && door().me.id, s = seatOf(q, id); if (s < 0) { if (mine.s >= 0 || Tm - mine.t > 6) mine.out = true; mine.wait = true; const f = mine.f; f.step(dt, i, { my: false, P: lay, white: [0, 0], stand: upEye(use0()) }); return; }
      if (mine.s !== s) { mine.s = s; H[s].on = true; H[s].u = mine.u0; H[s].off = 0.12; H[s].k = 0; P[s].v = [0.7, -0.25, 0, 0]; } const h = H[s], f = mine.f, my = q.turn === s && ready(q);
      if (my && mine.was !== q.n) { mine.was = q.n; const w = q.hand || !q.b[0] ? place(q) : null; f.turn(w ? 0 : aimAt(q, q.b[0]), w); if (w) f.turn(Math.atan2(-spot(h.u).x, -spot(h.u).z), w); mine.white = w ? null : q.b[0].slice(); }
      const w = f.p || mine.white || q.b[0] || [0, 0], dk = kit0.drunk ? kit0.drunk().show : 0, ev = f.step(dt, { ...i, w: keys.KeyW, s: keys.KeyS, a: keys.KeyA, d: keys.KeyD }, { my, P: q.b, white: w, drunk: Math.min(6, dk || 0), stand: upEye(h) });
      if (ev && ev.k === 'put') { mine.white = ev.p.slice(); f.yaw = aimAt(q, ev.p); f.aim = f.yaw; f.into = 0.7; }
      else if (ev) { mine.shots++; mine.P = q.b; fire(q, { p: mine.white, d: [Math.sin(f.aim), Math.cos(f.aim)], v: ev.v, s: [f.sx, f.sy] }); mine.last = { v: ev.v, tip: ev.tip, aim: f.aim }; }
      if (q.ph === 'over' && !run && i.l && !mine.l && Tm - (mine.press || 0) > 0.5) { mine.press = Tm; door().act(base, { k: 'new', n: q.n, ...asks }); } mine.l = i.l;
      const low = my || f.stay > 0, st = low && !f.p ? standFor(w, f.aim, h.u) : null; if (st && (mine.st == null || Math.abs(away(mine.st, st.u)) > 0.12 || !my)) mine.st = st.u; if (!st) mine.st = null; if (my || !run) mine.P = q.b; go(s, dt, f.stay > 0 && !my ? h.u : st ? mine.st : null, st ? 0 : 0.22);
      const bent = low && !f.p && h.walk < 0.5 ? 1 : 0; h.k += (bent - h.k) * (1 - Math.exp(-dt * 6)); h.aim = f.aim; h.back = f.back; h.sx = f.sx; h.sy = f.sy; h.wx = w[0]; h.wz = w[1]; h.put = !!f.p && my;
      const e = f.e, [ex, ez] = world(e.x, e.z); mine.eye = { x: ex, y: Y + e.y, z: ez, yaw: wrap(e.yaw + r.yaw), pitch: e.pitch, fov: e.fov }; const [hx, hz] = world(h.x, h.z); me.spot = [hx, hz]; me.up = T.up ? T.up(h.x, h.z) : [T.at[0] + h.x, T.at[1] + h.z]; if (h.k > 0.5) { h.yaw = faceTo(h.x, h.z, w, f.aim); h.pitch = -0.35; } else { h.yaw = low ? Math.atan2(w[0] - h.x, w[1] - h.z) : wrap(e.yaw); h.pitch = low ? -0.5 : e.pitch; } me.look = { yaw: wrap(h.yaw + r.yaw), pitch: h.pitch }; me.bare = f.k > 0.2; P[s].eye = me.bare ? mine.eye : null; say(s);
      const show = my && !f.p && f.k > 0.7 && !i.r; if (show) { const c = reach(q.b, w[0], w[1], Math.sin(f.aim), Math.cos(f.aim)), [x, z] = world(w[0], w[1]); let g = null; if (c.i) { const v = q.b[c.i], dx = v[0] - c.x, dz = v[1] - c.z, l = Math.hypot(dx, dz) || 1, [X, Z] = world(v[0] + dx / l * R, v[1] + dz / l * R); g = [X, Z, wrap(Math.atan2(dx, dz) + r.yaw), 0.075]; } sight.set(x, Y + 0.0022, z, wrap(f.aim + r.yaw), c.d, g); } else sight.hide();
    },
    frame() { const f = mine.f, e = mine.eye || upWorld(), q = S(); me.how = words(q); const a = Math.tan(e.fov * PI / 360) * Math.max(0.92, 1.778 / (innerWidth / innerHeight)); void f; return { num: null, done: mine.out, view: { x: e.x, y: e.y, z: e.z, yaw: e.yaw, pitch: e.pitch, fov: Math.atan(a) * 360 / PI, roll: 0 } }; },
    key(code) { if (code !== 'KeyE') return; const q = S(); if (q.ph === 'over' && !run) door().act(base, { k: 'new', n: q.n, ...asks }); },
    end() { const s = mine.s; door().act(base, { k: 'gone' }); if (s >= 0) { H[s].on = false; P[s].eye = null; P[s].C = null; } me.look = null; me.spot = null; me.bare = false; me = null; mine.s = -1; mine.f = null; mine.eye = null; sight.hide(); },
  };
  const use0 = () => { const [x, z] = back(me.x, me.z); return { x, z }; }, upEye = (h) => { const y = Math.atan2(-h.x * 0.7, -h.z * 0.7); return { x: h.x + Math.sin(y) * 0.13, y: 1.5 - TOP, z: h.z + Math.cos(y) * 0.13, yaw: y, pitch: -0.52 }; }, upWorld = () => { const e = upEye(use0()), [x, z] = world(e.x, e.z); return { x, y: Y + e.y, z, yaw: wrap(e.yaw + r.yaw), pitch: e.pitch, fov: 62 }; };
  function words(q) { if (!document.pointerLockElement && !/[?&]film/.test(location.search)) return 'click'; const s = mine.s; if (s < 0 || run) return ''; if (q.ph === 'over') return 'bl_again'; if (q.turn !== s || !ready(q)) return ''; return mine.f.p ? 'bl_put' : mine.shots < 3 ? 'bl_aim' : mine.shots < 7 ? 'bl_tip' : ''; }

  // --- who plays for the house: his thinking in small pieces, then the same cue as anybody's
  const bots = [0, 1].map(() => ({ ph: '', n: -1, t: 0 })), folk = [null, null]; let nextBody = 0, clear = 0;
  function bot(s, dt, q) {
    const b = bots[s], h = H[s], my = q.turn === s && ready(q); h.on = true; h.put = 0;
    if (!my) { if (b.after > 0) { b.after -= dt; go(s, dt, h.u, 0); h.k += (1 - h.k) * (1 - Math.exp(-dt * 6)); } else { b.ph = ''; h.back = 0; go(s, dt, null, 0.22); h.k += (0 - h.k) * (1 - Math.exp(-dt * 4)); } }
    else if (b.n !== q.n || !b.ph) { b.n = q.n; b.ph = 'think'; b.t = 0; b.m = null; b.wait = mix(...BOT.THINK, Math.random()); b.gen = think({ ...q, b: lies(q) }, Math.random, 1); }
    else if (b.ph === 'think') { b.t += dt; const t0 = performance.now(); while (!b.m && performance.now() - t0 < 3) { const o = b.gen.next(); if (o.done) { b.m = o.value; b.yaw = Math.atan2(b.m.d[0], b.m.d[1]); h.wx = b.m.p[0]; h.wz = b.m.p[1]; h.aim = b.yaw + (Math.random() - 0.5) * 0.12; h.sx = h.sy = 0; b.st = standFor(b.m.p, b.yaw, h.u).u; } }
      if (b.m) { h.put = q.hand ? 1 : 0; const d = Math.abs(away(h.u, b.st)); go(s, dt, b.st, d < 0.5 ? 0 : 0.18); const in_ = d < 0.4; h.k += ((in_ ? 1 : 0) - h.k) * (1 - Math.exp(-dt * 5)); if (in_ && h.k > 0.7) { h.aim += wrap(b.yaw + 0.02 * Math.exp(-b.t) * Math.sin(b.t * 2.3) - h.aim) * (1 - Math.exp(-dt * 2.6)); h.back = 0.03 + 0.025 * Math.sin(b.t * 5); if (b.t > b.wait && Math.abs(wrap(b.yaw - h.aim)) < 0.012) { b.ph = 'stroke'; b.t = 0; b.b0 = h.back; } } } else go(s, dt, null, 0.2); }
    else if (b.ph === 'stroke') { b.t += dt; const m = b.m, far = 0.07 + 0.2 * Math.min(1, m.v / 6), t1 = 0.75, t2 = 0.95, t3 = t2 + Math.max(0.05, 2.2 * (far + CUE.REST) / Math.max(1, m.v / 2.15 * 1.6)); h.aim += wrap(b.yaw - h.aim) * (1 - Math.exp(-dt * 9)); h.sx = m.s[0]; h.sy = m.s[1]; go(s, dt, b.st, 0); h.back = b.t < t1 ? mix(b.b0, far, soft(b.t / t1)) : b.t < t2 ? far : mix(far, -CUE.REST, clamp((b.t - t2) / (t3 - t2), 0, 1) ** 2); if (b.t >= t3) { h.aim = b.yaw; b.ph = ''; b.after = 0.8; fire(q, m, s); } }
    h.yaw = h.k > 0.5 ? faceTo(h.x, h.z, [h.wx, h.wz], h.aim) : gaze(h, q); h.pitch = h.k > 0.5 ? -0.35 : -0.45; say(s);
  }
  const gaze = (h, q) => { const w = run ? run.T.b[0].on ? [run.T.b[0].x, run.T.b[0].z] : [0, 0] : lay[0] || [0, 0]; void q; return Math.atan2(w[0] * 0.7 - h.x, w[1] * 0.7 - h.z); };
  // --- the cue in the hands of side s: upright beside him, or along its line; and the body told
  const tipV = new V(), endV = new V(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), M = [0, 1].map(() => ({ pos: new V(), q: new THREE.Quaternion(), fresh: true })), dirV = new V();
  function hold(s, dt, body) {
    const h = H[s], pl = P[s], m = M[s], o = cues[s], q = S(); if (own_(s) && mine.f.p) { pl.C = null; o.visible = false; return; } if (!body || !h.on) { const [x, y, z] = inRack(s), [X, Z] = world(x, z); m.pos.set(X, r.y + y, Z); m.q.setFromAxisAngle(ax.set(Math.cos(r.yaw + RACK_RY), 0, -Math.sin(r.yaw + RACK_RY)), -0.045); m.fresh = true; pl.C = null; o.position.copy(m.pos); o.quaternion.copy(m.q); o.visible = !!kit0.inside(); return; }
    const P0 = run ? run.from : q.b, k = body.B.handScale || 1, own = s === mine.s && !!pl.eye, L = cueLine([h.wx, h.wz], h.aim, h.sx, h.sy, h.back, P0, pl.gh(k), { x: h.x, z: h.z }), e = soft((h.k - 0.15) / 0.7);
    // upright: beside his right foot, a little ahead; before his own eyes further out, and it goes up and down there, never across what he looks at
    const c = Math.cos(body.yaw), n = Math.sin(body.yaw), sx = own ? -0.46 : -0.3, sz = own ? -0.02 : 0.2; endV.set(body.x + sx * c + sz * n, r.y + 0.004, body.z - sx * n + sz * c); qa.identity(); tipV.copy(at3(L.tip)); const bt = at3(L.butt); qb.setFromUnitVectors(UP, dirV.subVectors(tipV, bt).normalize()); const kk = own ? soft((mine.f.k - 0.25) / 0.55) : e, tx = m.pos.copy(endV).lerp(bt, kk); m.q.copy(qa).slerp(qb, kk); if (own) { const w = 0.3 * Math.sin(Math.PI * kk); tx.x -= w * c; tx.z += w * n; } if (h.back <= 0 && h.k > 0.6) { /* it follows through a hand's width */ if (run && run.T.t < 0.5) m.pos.addScaledVector(dirV, 0.09 * soft(run.T.t / 0.1) * (1 - soft((run.T.t - 0.3) / 0.2))); } o.position.copy(tx); o.quaternion.copy(m.q); o.visible = true;
    const on = (l) => dirV.set(0, CUE.LONG - l, 0).applyQuaternion(m.q).add(m.pos).clone(), grip = mix(CUE.LONG - 1.08, L.grip ? L.grip.s : 1.08, kk), C = pl.C || (pl.C = { k: 0 }); C.k = kk; C.yaw = wrap(h.aim + r.yaw); C.look = { yaw: C.yaw, pitch: -0.32 }; C.line = { tip: on(0), grip: on(grip), bridge: on(L.bridge.s), hold: L.rest && !own ? at3(L.hold) : null };
    if (L.rest && h.k > 0.4) { const a = at3(L.bridge), b = L.hold ? at3(L.hold) : a; prop.userData.want = own ? null : [a, b]; if (own) { const e2 = pl.eye, y = C.yaw; prop.userData.want = [a, new V(e2.x + Math.cos(y) * 0.22, a.y - 0.01, e2.z - Math.sin(y) * 0.22)]; } prop.userData.on = Tm; }
  }
  const own_ = (s) => s === mine.s && !!mine.f, pv = new V();
  return {
    play, bots, H, P, mine, folk, snd, balls, get run() { return run; }, get diff() { return diff; }, get lay() { return lay; }, get drives() { return drive; }, world, back, prop,
    see() { for (const f of folk) if (f) f.w.see(kit0.sees(f.w.b.x, f.w.b.z, 0.9)); },
    hear(dt, t) { this.frame(dt, t); },
    frame(dt) {
      Tm += dt; const q = S(), d = door(), t = now(); if (!q || !d) return; if (kit0.inside()) snd.ahead(); news(q); roll(dt, q); cats(q); marks = new Set(q.kind && ready(q) ? left(q, q.turn) : []);
      if ((first -= dt) <= 0) { first = 0.5; drive = driverOf(kit0); } const people = q.seat[0] || q.seat[1], going = q.ph !== 'idle' && (people || (q.alone && t - q.alone < LAW.ALONE));
      if (drive && (clear -= dt) <= 0) { clear = 1; for (const s of [0, 1]) if (q.seat[s] && !d.people.has(q.seat[s].id)) d.act(base, { k: 'gone', id: q.seat[s].id }); }
      for (const s of [0, 1]) { const id = q.seat[s] && q.seat[s].id, h = H[s]; if (id) { const my = me && mine.s === s && d.me && id === d.me.id; if (!my) h.on = hear(s, id) || h.on; } else if (going) { if (drive) bot(s, dt, q); else h.on = hear(s, null) || h.on; } else { h.on = false; h.k = 0; } }
      // the bodies of those who aren't there, one made at a time
      for (const s of [0, 1]) { const want = !q.seat[s] && going ? who(s) : null; let f = folk[s]; if (f && f.c !== want) { f.w.dispose(); folk[s] = f = null; } if (!f && want && Tm > nextBody && H[s].on) { nextBody = Tm + 0.15; f = folk[s] = { c: want, w: new Walker(want, CAST_BY_ID[want].name, kit.group, { low: true, seed: 90 + s }) }; } if (f) { const h = H[s], [x, z] = world(h.x, h.z), e = kit0.eye(); f.w.far(!kit0.inside() || (e && Math.hypot(e.x - x, e.z - z) > (f.w.light ? 2.6 : 3))); f.w.move(dt, { x, y: r.y, z, yaw: wrap(h.yaw + r.yaw), pitch: h.pitch }, () => r.y, P[s].does); } }
      for (const s of [0, 1]) { const w = bodyOf(s); hold(s, dt, w && w.b); }
      { const on = Tm - (prop.userData.on ?? -9) < 0.1 && prop.userData.want; prop.visible = !!on; if (on) { const [a, b] = on; prop.position.copy(a); prop.position.y -= 0.036; prop.quaternion.setFromUnitVectors(UP, pv.subVectors(b, a).normalize()); } }
      draw(q); const nm = (s) => (q.seat[s] ? q.seat[s].name : folk[s] ? CAST_BY_ID[folk[s].c].name : '...'), b0 = run ? run.from.map((v, i) => (run.T.b[i].on ? v : null)) : bs(q); wall(q.ph === 'idle' || (!people && !going) ? null : q.mess && (mess.gone === q.g || (run && run.mess != null && run.T.t > run.T.W.plop)) ? 'NEREŠENO' : [0, 1].map((s) => ({ name: nm(s), on: q.ph === 'p' && !run && q.turn === s, won: q.ph === 'over' && !run && q.win === s, kind: kindFor(q, s), up: b0.map((v, i) => (v && i ? i : 0)).filter(Boolean) }))); kit0.pulse[10] = 1;
    },
  };
  function who(s) { const used = new Set([...door().people.values()].map((x) => x.person)); if (folk[s] && !used.has(folk[s].c)) return folk[s].c; const o = folk[1 - s] && folk[1 - s].c, L = [...FACES, ...CAST.map((c) => c.id)].filter((c) => !used.has(c) && c !== o); return L[0]; }
}
