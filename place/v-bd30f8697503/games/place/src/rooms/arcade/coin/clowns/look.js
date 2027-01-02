// NAHRANI KLOVNA as it stands there: the heads at work, the ball in his hand and in everybody else's, the screens, what bursts and what flies off. The game: rule.js; a head: head.js; the booth: booth.js; the hand on the ball: grip.js.
// THE HEADS SAY IT ALL: the mouth is the target, the balloon is the money, the eyes are the warning. They look at whoever looks at them, on every page at its own man, a little too long.
import * as THREE from 'three';
import { word } from '../../../../kit/art.js';
import { made } from '../../../../sound/made/player.js';
import { recs } from '../light/rec.js';
import { TINT, PULSE0 } from '../../dummies.js';
import { clownYaw } from '../../wave.js';
import { R, HAND, STAND, EYE, HEAD, NOSE, MOUTH, PLANE, FEEL, GAME, ROWS, LEARN, DT, THREE_OF, Flick, Pull, launch, fly, turnOf, openOf, fearOf, worth, copy, rule, live } from './rule.js';
import { Head, sizeOf } from './head.js';
import { booth, BENCH, COUNTER, FOOT, POTS, TOTAL, LIST, HEAP } from './booth.js';
import { gripOf, inHand } from './grip.js';
const PI = Math.PI, V3 = THREE.Vector3, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, k) => a + (b - a) * k, ease = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const PULSE = PULSE0 + Object.keys(TINT).indexOf('clowns'), KEY = 'game-review/place/basket', AIM = [-0.68, 0.98, 0.68, 1.72], INK = ['#ff6a70', '#ffd050', '#6ae09a'];
export const MADE = { thunk: 'thunk', teeth: 'teeth', gulp: 'gulp', strain: 'strain', bang: 'bang', honk: 'honk', cash: 'cash', cackle: 'cackle', jaw: 'jaw', take: 'palm' };
const TAKES = { throw: { f: ['throw_1', 'throw_2', 'throw_3', 'throw_4'], dB: -22, near: 1.8 }, record: { f: ['clap_lively_1', 'clap_lively_2'], dB: -20, near: 2.4 } };

export async function build(kit, p) {
  const r = kit.room, art = kit.art, cy = Math.cos(r.yaw), sy = Math.sin(r.yaw), uid = `${r.id}/clowns`, U = kit.uses.find((q) => q.id === uid), K = made(kit.snd), rec = recs(kit.snd, r.x, r.z, TAKES), snd = (n, k = 1, x = r.x, z = r.z, at = 0) => K.play(MADE[n], { k, x, z, at }); booth(p, art, PULSE); await kit.breath();
  const out = (v) => { const x = v.x; v.x = r.x + x * cy + v.z * sy; v.z = r.z - x * sy + v.z * cy; v.y += r.y; return v; }, way = (v) => { const x = v.x; v.x = x * cy + v.z * sy; v.z = -x * sy + v.z * cy; return v; }, back = (x, z) => { x -= r.x; z -= r.z; return [x * cy - z * sy, x * sy + z * cy]; };
  const G = new THREE.Group(); G.position.set(r.x, r.y, r.z); G.rotation.y = r.yaw; kit.group.add(G); const P1 = new V3(), P2 = new V3(), P3 = new V3(), Q1 = new THREE.Quaternion(), M = new THREE.Matrix4(), SC = new V3(1, 1, 1);
  // ---- the heads, each its own thing. home(k): back on its pipe. What takes one away (heads[k].put(...), .hide()) sets heads[k].away = true, and the booth leaves it alone and plays on with the others
  const heads = []; for (const [k, q] of THREE_OF.entries()) { const h = new Head(q.id, kit.mat); heads.push(h); home(k); await kit.breath(); }
  function home(k) { const h = heads[k]; out(P1.set(HEAD.X[k], HEAD.Y, HEAD.Z)); out(P2.set(HEAD.X[k] * 0.94, FOOT.y, FOOT.z)); h.put(kit.group, P1.x, P1.y, P1.z, r.yaw, kit.light, [P2.x, P2.y, P2.z, 0.8]); h.hide(false); h.away = false; return h; }
  const E = heads.map(() => ({ gulp: -9, nose: -9, pop: -9, hurt: -9, fear: 0, next: 1, n: 0, gone: 9, from: 0, nodv: 0, nod: 0, mouth: 0, creak: 0, wild: 0 }));
  // ---- what changes: the money under each head, the total over them, the records on the counter's front
  const face = (q, PX) => { const c = document.createElement('canvas'); c.width = PX; c.height = Math.round(PX * q.h / q.w); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const m = new THREE.Mesh(new THREE.PlaneGeometry(q.w, q.h), new THREE.MeshBasicMaterial({ map: t })); m.position.set(0, q.y, q.z); G.add(m); return { x: c.getContext('2d'), t, m, W: PX, H: c.height, k: '' }; };
  const pots = face(POTS, 816), total = face(TOTAL, 720), list = face(LIST, 372);
  // ---- balls: the heap on the counter, the one in a hand, those on their way
  const skin = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#e6dcc4'; x.fillRect(0, 0, 128, 64); x.fillStyle = '#b8242a'; x.fillRect(0, 25, 128, 14); for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(70,40,20,${0.05 + 0.12 * ((i * 37) % 10) / 10})`; x.fillRect((i * 53) % 128, (i * 29) % 64, 2 + (i % 5), 1 + (i % 3)); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const FLY = 5, balls = new THREE.InstancedMesh(new THREE.SphereGeometry(R, 14, 10), new THREE.MeshLambertMaterial({ map: skin }), HEAP.length + FLY + 1); balls.frustumCulled = false; kit.group.add(balls); const B = Array.from({ length: FLY }, () => ({ on: false, b: null, t: 0, own: false, hit: null, s: 1, q: new THREE.Quaternion(), w: new V3(), off: new V3() })); let bi = 0;
  HEAP.forEach((q, i) => { out(P1.set(...q)); balls.setMatrixAt(i, M.compose(P1, Q1.setFromEuler(new THREE.Euler(i * 1.7, i * 2.3, i)), SC)); }); const HELD = HEAP.length + FLY, NONE = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = HEAP.length; i <= HELD; i++) balls.setMatrixAt(i, NONE);
  const held = { at: new V3(), q: new THREE.Quaternion(), on: false };
  // bits of rubber, and the balloon that whizzes off to the total
  const BITS = 30, bits = new THREE.InstancedMesh(new THREE.CircleGeometry(0.017, 5), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), BITS), bit = Array.from({ length: BITS }, () => ({ p: new V3(), v: new V3(), e: new THREE.Euler(), t: 9 })); bits.frustumCulled = false; bits.visible = false; const tint = new THREE.Color(1, 1, 1); for (let i = 0; i < BITS; i++) bits.setColorAt(i, tint); kit.group.add(bits);
  const loose = heads.map((h) => { const m = new THREE.Mesh(h.rubber.geometry, h.rubber.material); m.visible = false; m.frustumCulled = false; kit.group.add(m); return m; });
  // where he looks: a small ring of light on nothing, only on his own page
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.0105, 0.0155, 28), new THREE.MeshBasicMaterial({ color: 0xfff2c8, transparent: true, opacity: 0, depthTest: false, depthWrite: false })); ring.renderOrder = 9; ring.visible = false; G.add(ring);

  // ---- the world here: the state as it came, his own messages that are still on their way
  let T = 0, V = null, S0 = null, m0 = -1, foeId = null, holder = null, play_ = 0, asked = 0, told = null, shine = 0, seenG = null, idle = 0, shown = 0, sumG = null; const pend = [], pull = new Pull(), yaws = [0, 0, 0], opens = [0, 0, 0];
  const hand0 = () => ({ s: 0, x: 0, ax: 0, ay: 1.2, rel: 9, has: false, ph: 1.6, ro: 0, C: new V3(0.2, 1.2, 0.9) });   // ax ay: where he looks; s x: the push; rel: s since he threw; has: a ball lies in it; ph ro: how the wrist is bent and turned (turned in, one sees the ball in it); C: its middle
  const me = { on: false, P: new Flick(), F: hand0(), a: [0, 1.2], dom: false, down: false, calm: 0, last: null, wait: null }, foe = hand0();
  const now = () => kit.door().now(), body = (id) => { const w = kit.body && kit.body(id); return w && w.b ? w.b : null; };
  const send = (m) => { const D = kit.door(); m.t = Math.round(now() * 1e4) / 1e4; pend.push({ m, T }); rule(V, m, D.me.id, m.t); D.act(uid, m); };
  function world() { const S = kit.state().clowns; if (!S) return false; while (pend.length && T - pend[0].T > 3) pend.shift(); if (S !== S0 || S.m !== m0) { S0 = S; m0 = S.m; V = copy(S); for (const q of pend) rule(V, q.m, kit.door().me.id, q.m.t); } return true; }
  const loc = (x, y, z) => out(P1.set(x, y, z));

  // ---- a hand. The ball's middle is at F.C, the wrist turned by F.ph
  const READY = [0.27, 1.32, 0.71], DRAWN = [0.29, 1.4, 0.8], TRAY = [HEAP[6][0] + 0.01, HEAP[6][1] + 0.03, HEAP[6][2]];
  function move(F, dt) {
    F.rel += dt; const q = F.rel; let x, y, z, ph, ro = 0;
    if (q < 0.2) { const u = q / 0.2; x = HAND.x - 0.03 * u; y = HAND.y - 0.16 * u * u; z = HAND.z - 0.1 * Math.sin(u * 2.2); ph = mix(1.65, 0.5, ease(u)); F.has = false; }                     // (after the ball)
    else if (q < 0.46) { const u = ease((q - 0.2) / 0.22); x = mix(HAND.x - 0.03, TRAY[0], u); y = mix(HAND.y - 0.16, TRAY[1], u) + 0.05 * Math.sin(u * PI); z = mix(HAND.z - 0.08, TRAY[2], u); ph = mix(0.5, 0.05, u); }   // (to the next one)
    else { if (!F.has) { F.has = true; F.got = true; } const u = ease((q - 0.46) / 0.26), s = F.s; const to = s > 0 ? [mix(READY[0], HAND.x, s), mix(READY[1], HAND.y, Math.min(1, s * 1.3)), mix(READY[2], HAND.z, s)] : [mix(READY[0], DRAWN[0], -s), mix(READY[1], DRAWN[1], -s), mix(READY[2], DRAWN[2], -s)]; x = mix(TRAY[0], to[0] + F.x * 0.04, u); y = mix(TRAY[1], to[1], u) + 0.05 * Math.sin(u * PI); z = mix(TRAY[2], to[2], u); ph = mix(0.05, s > 0 ? mix(1.5, 1.65, s) : mix(1.5, 1.95, -s), u); ro = (s > 0 ? 1.05 * (1 - s) : 1.05) * u; }
    const k = 1 - Math.exp(-dt * 40); F.C.x += (x - F.C.x) * k; F.C.y += (y - F.C.y) * k; F.C.z += (z - F.C.z) * k; F.ph += (ph - F.ph) * k; F.ro += (ro - F.ro) * k;
  }
  const grip = (b) => gripOf(b.B.handScale || 1), ready = (F) => F.has && F.rel > 0.66;
  U.does = (who) => { const F = who ? foe : me.F, mine = !who; return { kind: 'basket',
    pose(b, q) { const reach = F.rel < 0.2 ? 0.7 : F.rel < 0.7 ? 0.9 : F.s > 0 ? 0.5 * F.s : 0.2; q.lean += mine ? 0.03 + 0.05 * reach : 0.05 + 0.2 * reach; if (mine) q.z = -0.07; q.twist += 0.14 - 0.22 * (F.rel < 0.2 ? 1 : 0) + (F.s < 0 ? -0.12 * F.s : 0); if (!mine) q.hPitch += F.rel > 0.2 && F.rel < 0.6 ? -0.16 : 0.04; },
    arm(b, a, i, g) {
      g.on = 1; if (!i) { out(g.W.set(-0.3, COUNTER.y + 0.05, 0.72)); way(g.Z.set(0.25, -0.06, -1)).normalize(); way(g.Y.set(0, 1, -0.08)).normalize(); way(g.pole.set(-0.9, -0.7, 0.3)); g.shape = 'rest'; return g; }
      const q = grip(b), s = Math.sin(F.ph), c = Math.cos(F.ph), sl = F.x * 0.12; way(g.Z.set(-sl, s, -c)).normalize(); way(g.Y.set(Math.sin(F.ro), c * Math.cos(F.ro), s * Math.cos(F.ro))); g.Y.addScaledVector(g.Z, -g.Y.dot(g.Z)).normalize(); P2.crossVectors(g.Y, g.Z); out(P3.copy(F.C)); g.W.copy(P3).addScaledVector(P2, -q.at[0]).addScaledVector(g.Y, -q.at[1]).addScaledVector(g.Z, -q.at[2]); way(g.pole.set(0.8, -0.8, 0.25)); g.shape = F.has || F.rel > 0.4 ? q.name : 'open'; return g;
    } }; };

  // ---- balls in the air. Whoever threw one is told here what it hit; the others' pages let the same throw fly past the heads they see
  const spawn = (m, t, own, from) => { const o = B[bi = (bi + 1) % FLY]; Object.assign(o, { on: true, b: launch(m), t, own, hit: null, s: 1, dead: 0 }); o.off.set(0, 0, 0); if (from) { loc(o.b[0], o.b[1], o.b[2]); o.off.subVectors(from, P1); } way(o.w.set(-14, 2, 0)); return o; };
  function sail(dt, t) {
    B.forEach((o, i) => { if (!o.on) return; if (o.s < 1 || o.dead) { o.dead += dt; o.s = Math.max(0, 1 - o.dead / 0.12); if (!o.s) { o.on = false; balls.setMatrixAt(HEAP.length + i, NONE); balls.instanceMatrix.needsUpdate = true; return; } }
      let n = 0; while (o.t + DT <= t && n++ < 240) { o.t += DT; const b = o.b, h = fly(b, (k) => (heads[k].away ? null : turnOf(V.c[k], k, o.t, pull.p[k])), (k) => (heads[k].away ? 0 : openOf(V, k, o.t)));
        if (h && !o.hit) { o.hit = h; struck(o, h); if (h.r === 'in') { o.dead = 1e-6; break; } }
        if (b[1] < BENCH.y + 0.012 + R && b[2] < BENCH.z && b[4] < 0) { b[1] = BENCH.y + 0.012 + R; b[4] *= -0.4; b[3] *= 0.8; b[5] = Math.max(b[5] * 0.8, 0.35); } if (Math.abs(b[0]) > 0.68) { b[0] = Math.sign(b[0]) * 0.68; b[3] *= -0.4; } if (b[2] > COUNTER.back - R && b[5] > 0 && b[1] < COUNTER.y) { b[2] = COUNTER.back - R; b[5] *= -0.3; } if (b[1] < 0.42) { if (!o.hit) struck(o, (o.hit = { k: -1, r: 'back', x: b[0], y: b[1], open: 0 })); o.on = false; break; } }   // (fell short, or went where a head is missing: beside is beside)
      if (!o.on) { balls.setMatrixAt(HEAP.length + i, NONE); balls.instanceMatrix.needsUpdate = true; return; }
      const f = clamp(t - o.t, 0, DT); loc(o.b[0] + o.b[3] * f, o.b[1] + o.b[4] * f, o.b[2] + o.b[5] * f).add(o.off.multiplyScalar(Math.exp(-dt * 22))); const a = o.w.length() * dt; if (a > 1e-4) o.q.premultiply(Q1.setFromAxisAngle(P2.copy(o.w).normalize(), a)); balls.setMatrixAt(HEAP.length + i, M.compose(P1, o.q, P3.setScalar(o.s))); balls.instanceMatrix.needsUpdate = true; });
  }
  function struck(o, h) { if (o.own) send({ k: 'hit', i: h.k, r: h.r, x: +h.x.toFixed(4), y: +h.y.toFixed(4), o: +h.open.toFixed(2) }); loc(o.b[0], o.b[1], o.b[2]); if (h.r === 'face') snd(h.open < 0.4 && Math.abs(h.x) < MOUTH.w && Math.abs(h.y + 0.06) < 0.045 ? 'teeth' : 'thunk', 0.9, P1.x, P1.z); else if (h.r === 'back') snd('thunk', 0.3, P1.x, P1.z); way(o.w.set(9 * Math.random(), 6, 9)); }

  // ---- the heads: what the game says (turned, open), what they feel, whom they look at
  function act(dt, t) {
    const C = kit.charm(), all = (C && C.pos) || [], near = all.map((q) => { const [x, z] = back(q.x, q.z); return { id: q.id, x, z }; }), mine = me.on && kit.door().me ? kit.door().me.id : null, eye = kit.eye(), g = V.g, on = live(V), over = g && g.end ? t - g.end : 99; play_ = clamp(play_ + (holder || on ? dt : -dt) * 1.8, 0, 1); const w = ease(play_);
    pull.step(dt, near.filter((q) => !(q.id === holder || (mine && (q.id === 'me' || q.id === mine)) || (holder && Math.hypot(q.x, q.z - STAND) < 0.12))));
    idle += dt; heads.forEach((h, k) => {
      const c = V.c[k], e = E[k], bx = HEAD.X[k]; if (h.away) return; const lazy = clownYaw([bx, HEAD.Z], 0, near.map((q) => [q.x, q.z]), t, k); e.lazy = e.lazy == null ? lazy : e.lazy + wrap(lazy - e.lazy) * Math.min(1, dt * (0.9 + 0.35 * k)); const yaw = mix(e.lazy, turnOf(c, k, t, pull.p[k]), w);
      let open = openOf(V, k, t) * w; if (!holder && !on) { const u = (t * 0.9 + k * 13.7) % 41; open = Math.max(open, u < 3.2 ? 0.3 * Math.sin(u / 3.2 * PI) ** 2 : 0); }                 // (nobody plays: now and then one of them opens his mouth a little, and shuts it again)
      // what just happened to him, on every page
      const c0 = loc(bx, HEAD.Y, HEAD.Z), cx = c0.x, cz = c0.z; if (c.gulp !== e.gulp) { e.gulp = c.gulp; if (t - c.gulp < 1 && c.gulp > 0) { snd('gulp', 1, cx, cz); e.nodv -= 1.6; shine = Math.max(shine, 0.5); } } if (c.nose !== e.nose) { e.nose = c.nose; if (t - c.nose < 1 && c.nose > 0) { snd('honk', 1, cx, cz); e.nodv -= 2.2; if (c.got) { snd('cash', 1, cx, cz, 0.12); e.gone = 0; e.from = h.size || sizeOf(4); h.size = h.sv = 0; shine = 1; } } }
      if (c.pop !== e.pop) { e.pop = c.pop; if (t - c.pop < 1 && c.pop > 0) { snd('bang', 1, cx, cz); burst(k); e.nodv += 3; shine = 1.4; } } if (c.hurt !== e.hurt) { e.hurt = c.hurt; if (t - c.hurt < 1 && c.hurt > 0) e.nodv -= 3.4; }
      const fear = fearOf(V.seed, k, c.b, c.n); e.fear += (fear / 3 - e.fear) * Math.min(1, dt * 5); const f = Math.max(e.fear, t - c.pop < 1.2 ? 1 : 0), angry = c.ang > t ? Math.min(1, (c.ang - t) / 0.8) : 0;
      if (fear && (e.next -= dt) < 0) { e.next = [9, 1.9, 1.05, 0.5][fear] * (0.75 + 0.5 * Math.random()); e.creak = 1; snd('strain', fear / 3, cx, cz); } e.creak = Math.max(0, e.creak - dt * 2.4);
      // it is over: they laugh, all jaw
      if (over < 2.1) open = Math.max(open, (0.42 + 0.42 * Math.sin(over * (58 - over * 11) + k * 2.1)) * (1 - ease((over - 1.6) / 0.5))); if (over < 2) e.nodv += Math.sin(over * 29 + k) * dt * 34;
      e.nodv += (-e.nod * 170 - e.nodv * 13) * Math.min(dt, 0.03); e.nod += e.nodv * Math.min(dt, 0.03); if (open > 0.3 && e.mouth <= 0.3 && holder) snd('jaw', 0.8, cx, cz); e.mouth = open;
      h.yaw = yaw; h.nod = e.nod * 0.55; h.tilt = 0.05 * Math.sin(t * 0.6 + k * 2) + 0.03 * Math.sin(t * 27) * angry; h.open = open; h.fear = f; const sh = 0.0045 * Math.max(0, f - 0.25) + 0.002 * angry; h.jerk[0] = sh * Math.sin(t * 71 + k); h.jerk[1] = sh * Math.sin(t * 83 + k * 2); h.jerk[2] = sh * Math.sin(t * 67);
      // the eyes: on whoever sees this picture, as far as they turn; frightened, up at the balloon again and again
      if (eye) { const dx = eye.x - cx, dz = eye.z - cz, a = wrap(Math.atan2(dx, dz) - r.yaw - yaw), el = Math.atan2((eye.y ?? r.y + 1.5) - (r.y + HEAD.Y + 0.06), Math.hypot(dx, dz)), up = fear > 1 && (t * (0.5 + 0.2 * fear) + k * 0.4) % 1 < 0.36, q = Math.min(1, dt * (up ? 16 : 7)); h.look[0] += (clamp(up ? 0 : a, -0.75, 0.75) - h.look[0]) * q; h.look[1] += (clamp(up ? 0.6 : el - e.nod * 0.5, -0.4, 0.6) - h.look[1]) * q; }
      const every = [4.3, 7.1, 0][k], bl = every ? (t + k * 1.3) % every : 9; h.blink = f > 0.6 ? 0 : bl < 0.18 ? Math.sin(bl / 0.18 * PI) : 0; h.shut[1] = k === 1 && bl > 0.35 && bl < 0.6 ? Math.sin((bl - 0.35) / 0.25 * PI) : 0; h.lid += ((angry ? 0.34 : h.L.lid) - h.lid) * Math.min(1, dt * 6);   // (the middle one shuts one eye after the other; the thin one never)
      h.u.uTint.value.set(1, 1 - 0.32 * angry, 1 - 0.34 * angry); h.bu.uWob.value.set(0.05 * Math.sin(t * 2.1 + k) - e.nodv * 0.01, 0.04 * Math.sin(t * 1.7 + k * 2) + e.nodv * 0.02).multiplyScalar(1).addScalar(0.02 * e.creak * Math.sin(t * 60)); const lag = t - c.gulp < 0.3 && c.n ? c.n - 1 : c.n; h.show(dt, sizeOf(lag) * (1 + 0.05 * e.creak * Math.sin(t * 44)));
      // cashed: it lets go and whizzes to the total
      const L = loose[k]; if (e.gone < 0.7) { e.gone += dt; const u = clamp(e.gone / 0.7, 0, 1), s = e.from * (1 - 0.86 * u); loc(mix(bx, 0, ease(u)) + 0.12 * Math.sin(u * 17) * (1 - u), mix(HEAD.Y + HEAD.b + 0.05, TOTAL.y - 0.05, ease(u)) + 0.1 * Math.sin(u * PI), mix(HEAD.Z, TOTAL.z + 0.1, u) + 0.16 * Math.sin(u * PI)); L.position.copy(P1); L.rotation.set(1.2 * Math.sin(u * 19), 0, 1.4 * Math.cos(u * 15)); L.scale.set(s, s * 1.12, s); L.visible = e.gone < 0.7; if (!L.visible) shine = Math.max(shine, 0.9); } else L.visible = false;
      yaws[k] = yaw; opens[k] = open;
    });
  }
  function burst(k) { loc(HEAD.X[k], HEAD.Y + HEAD.b + 0.05 + heads[k].size, HEAD.Z); const s = Math.max(0.06, heads[k].size); tint.setHex(heads[k].L.balloon); for (let i = 0; i < 10; i++) { const o = bit[k * 10 + i], a = i * 2.4 + k, e = Math.sin(i * 3.7), c = Math.sqrt(1 - e * e); P2.set(Math.cos(a) * c, e, Math.sin(a) * c); o.p.copy(P1).addScaledVector(P2, s * 0.8); o.v.copy(P2).multiplyScalar(1.6 + (i % 3) * 0.5); o.v.y += 1; o.e.set(a, e * 3, a * 2); o.t = 0; bits.setColorAt(k * 10 + i, tint); } bits.instanceColor.needsUpdate = true; heads[k].size = heads[k].sv = 0; }
  function rubbish(dt) { let any = false; bit.forEach((o, i) => { if (o.t > 1.3) { bits.setMatrixAt(i, NONE); return; } any = true; o.t += dt; o.v.y -= 5.5 * dt; o.v.multiplyScalar(Math.exp(-dt * 2.2)); o.p.addScaledVector(o.v, dt); o.e.x += dt * 13; o.e.y += dt * 9; if (o.p.y < r.y + BENCH.y + 0.02) { o.p.y = r.y + BENCH.y + 0.02; o.v.set(0, 0, 0); } bits.setMatrixAt(i, M.compose(o.p, Q1.setFromEuler(o.e), P3.set(1, 1.7, 1).multiplyScalar(1 - ease((o.t - 1) / 0.3)))); }); if (any || bits.visible) bits.instanceMatrix.needsUpdate = true; bits.visible = any; }

  // ---- the screens
  function money(t) {
    const blink = Math.floor(t * 6) % 2, k = V.c.map((c, i) => [c.n, t - c.pop < 1.3 ? 'b' + blink : t - c.nose < 1.1 && c.got ? 'c' + c.got : '', fearOf(V.seed, i, c.b, c.n) > 2 ? blink : 0].join()).join('|') + live(V); if (pots.k === k) return; pots.k = k; const { x, W: w, H: h } = pots; x.fillStyle = '#12080c'; x.fillRect(0, 0, w, h);
    V.c.forEach((c, i) => { const X = w * (0.5 + HEAD.X[i] / POTS.w), pop = t - c.pop < 1.3, got = t - c.nose < 1.1 && c.got; if (pop || got) { x.fillStyle = pop ? (blink ? '#e02020' : '#5a0c0c') : INK[i]; x.fillRect(X - 128, 6, 256, h - 12); } x.lineWidth = 4; x.strokeStyle = c.n || pop || got ? INK[i] : '#3a2428'; x.strokeRect(X - 128, 6, 256, h - 12); word(x, pop ? 'BUM!' : got ? '+' + c.got : c.n ? String(worth(c.n)) : '0', X, h * 0.54, h * 0.74, pop ? '#fff0d0' : got ? '#2a0a10' : c.n ? INK[i] : '#4a3034', { fit: 220 }); }); pots.t.needsUpdate = true;
  }
  function sum(t) {
    const g = V.g, on = live(V), fin = g && g.end && t - g.end < 7, L = V.last, place = fin && L ? L.place : 0, H_ = g && (on || fin) ? g.hit : null, fresh = H_ && t - H_.t < 1.6, blink = Math.floor(t * 4) % 2, goal = on || fin ? g.v : V.top[0].v; if (g && g.t !== sumG) { sumG = g.t; shown = goal; } if (on || fin) shown += (goal - shown) * 0.16; else shown = goal; if (Math.abs(goal - shown) < 0.6) shown = goal; const n = Math.round(shown), head = place ? `${place}. MESTO` : on || fin ? '' : Math.floor(t / 3) % 2 ? 'REKORD' : V.top[0].name, k = [n, g && g.miss, on, fin, fresh && [H_.t], head, place && blink].join(); if (total.k === k) return; total.k = k;
    const { x, W: w, H: h } = total; x.fillStyle = '#12080c'; x.fillRect(0, 0, w, h);
    // left: three noses, one goes out with every miss
    if (!head) for (let i = 0; i < GAME.MISSES; i++) { const X = 46 + i * 62, lost = g.miss > i; x.beginPath(); x.arc(X, h / 2, 24, 0, 7); x.fillStyle = lost ? '#2a1418' : '#e0202a'; x.fill(); if (lost) { x.lineWidth = 7; x.strokeStyle = '#7a3038'; x.beginPath(); x.moveTo(X - 15, h / 2 - 15); x.lineTo(X + 15, h / 2 + 15); x.moveTo(X + 15, h / 2 - 15); x.lineTo(X - 15, h / 2 + 15); x.stroke(); } else { x.beginPath(); x.arc(X - 8, h / 2 - 9, 6, 0, 7); x.fillStyle = 'rgba(255,220,210,.8)'; x.fill(); } }
    if (head) { word(x, head, 26, h * 0.54, 60, place && blink ? '#ffffff' : '#ffb43a', { align: 'left', fit: 330 }); word(x, String(n), w - 30, h * 0.55, h * 0.82, '#ffe6a8', { align: 'right', fit: 280 }); } else word(x, String(n), w / 2 + 8, h * 0.55, h * 0.88, on ? '#fff0d0' : '#ffb43a', { fit: 230 });
    // right: where the last ball struck: his mouth as wide as it was, his nose, the ball. (Why he missed, without a word)
    if (H_ && !head) { const X = w - 92, Y = h / 2 - 8, q = h * 1.7, my = MOUTH.top - H_.o * MOUTH.deep / 2 - 0.004, good = H_.r === 'in' || H_.r === 'nose'; x.save(); x.beginPath(); x.rect(w - 180, 0, 180, h); x.clip(); x.strokeStyle = '#5a4448'; x.lineWidth = 4; x.beginPath(); x.ellipse(X, Y + 0.03 * q, HEAD.a * q, 0.25 * q, 0, 0, 7); x.stroke(); x.fillStyle = '#7a1c24'; x.beginPath(); x.arc(X, Y - NOSE.y * q + 4, NOSE.r * q, 0, 7); x.fill(); x.strokeStyle = '#ffd8b0'; x.lineWidth = 4; x.beginPath(); x.ellipse(X, Y - my * q, MOUTH.w * q, Math.max(3, H_.o * MOUTH.deep / 2 * q), 0, 0, 7); x.stroke(); if (H_.i >= 0) { x.beginPath(); x.arc(X + H_.x * q, Y - clamp(H_.y, -0.27, 0.27) * q, R * q, 0, 7); x.fillStyle = good ? '#6ae09a' : '#ff4030'; x.fill(); } else { word(x, '✕', X, h / 2, h * 0.8, '#ff4030'); } x.restore(); }
    total.t.needsUpdate = true;
  }
  function records(t) { const pl = V.last && V.last.place && t - V.last.t < 9 && Math.floor(t * 4) % 3 ? V.last.place - 1 : -1, k = JSON.stringify(V.top) + pl; if (list.k === k) return; list.k = k; const { x, W: w, H: h } = list; x.fillStyle = '#1c0c10'; x.fillRect(0, 0, w, h); x.fillStyle = '#e8b050'; x.fillRect(0, 0, w, 46); word(x, 'REKORDI', w / 2, 25, 34, '#5a1014'); for (let i = 0; i < ROWS; i++) { const q = V.top[i], y = 70 + i * 43; if (!q) continue; if (i === pl) { x.fillStyle = '#e8b050'; x.fillRect(6, y - 19, w - 12, 38); } word(x, q.name, 18, y, 29, i === pl ? '#2a0a10' : q.bot ? '#b89a88' : '#fff6e0', { align: 'left', fit: 230 }); word(x, String(q.v), w - 18, y, 31, i === pl ? '#2a0a10' : '#ff8a5a', { align: 'right' }); } list.t.needsUpdate = true; }

  // ---- his own hand: the mouse. Without the button it turns his eyes; with it, it is the ball's
  const kept = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, drunk = () => clamp((kit.drunk ? kit.drunk().show : 0) / 5, 0, 1);
  const grab = () => { if (ready(me.F) && !me.P.going) { me.down = true; me.P.reset(); } }, loosen = (t) => { if (me.down) { me.down = false; me.P.up(t); } };
  const feed = (dx, dy, t) => { if (me.down || me.P.going) me.P.feed(dx, dy, t); else if (me.calm <= 0) { me.a[0] = clamp(me.a[0] + dx * FEEL.EYES, AIM[0], AIM[2]); me.a[1] = clamp(me.a[1] - dy * FEEL.EYES, AIM[1], AIM[3]); } };
  function toss(o) {
    me.last = o; if (!o.f || !ready(me.F)) return; const d = drunk(), D = kit.door(); if (d) { o.a += (Math.random() - 0.5) * 0.08 * d; o.f *= 1 + (Math.random() - 0.5) * 0.1 * d; } const g = V.g; if ((g && g.end && now() - g.end < GAME.REST) || (g && g.air && now() - g.on < 3)) return;
    const m = { k: 'throw', x: +me.F.ax.toFixed(4), y: +me.F.ay.toFixed(4), f: +o.f.toFixed(4), a: +o.a.toFixed(5), s: 1 + ((Math.random() * 1e9) | 0), name: D.me ? D.me.name : '' }, from = held.on ? held.at.clone() : null; send(m); me.F.rel = 0; me.F.has = false; me.calm = 0.22; spawn(m, m.t, true, from); rec.play('throw', 0.9); try { if (me.P.c <= LEARN) localStorage.setItem(KEY, JSON.stringify({ u: me.P.u, c: me.P.c })); } catch { /* not kept */ }
  }
  const locked = () => !!document.pointerLockElement, onMove = (e) => { if (!locked()) return; me.dom = true; feed(clamp(e.movementX, -600, 600), clamp(e.movementY, -600, 600), e.timeStamp / 1000); }, onDown = (e) => { if (e.button === 0 && locked()) { me.dom = true; grab(); } }, onUp = (e) => { if (e.button === 0) loosen(e.timeStamp / 1000); };
  const play = {
    start() { const o = kept(); me.P = new Flick({ u: o.u > 500 && o.u < 1e5 ? o.u : 0, c: o.c | 0 }); me.on = true; me.dom = me.down = false; me.F = Object.assign(hand0(), { rel: 0.3 }); me.a = [0, 1.22]; me.calm = 0.25; addEventListener('mousemove', onMove); addEventListener('mousedown', onDown); addEventListener('mouseup', onUp); },
    frame(dt, d) {
      const F = me.F, D = kit.door(); if (!V) return { num: null, bar: 1 }; if (!me.dom && (d.dx || d.dy)) feed(d.dx, d.dy, T); me.calm -= dt; { const o = me.P.done(me.dom ? performance.now() / 1000 : T); if (o) toss(o); }
      const w = drunk() * 0.03, t = T, ax = me.a[0] + w * (Math.sin(t * 1.3) + 0.5 * Math.sin(t * 2.9)), ay = me.a[1] + w * (Math.sin(t * 1.1 + 2) + 0.5 * Math.sin(t * 3.3)); F.ax = ax; F.ay = ay; const grip_ = me.down || me.P.going; F.s += ((grip_ ? clamp(me.P.s || -0.35, -1, 1) : 0) - F.s) * (1 - Math.exp(-dt * 40)); F.x += ((grip_ ? me.P.x : 0) - F.x) * (1 - Math.exp(-dt * 30)); if (F.got) { F.got = false; snd('take', 0.7); }
      D.stream(uid, [+ax.toFixed(3), +ay.toFixed(3), 0, +F.s.toFixed(2), +F.x.toFixed(2)]); ring.position.set(ax, ay, PLANE + 0.02); ring.scale.setScalar(me.down ? 0.8 : 1); ring.material.opacity += ((ready(F) ? 0.95 : 0.35) - ring.material.opacity) * Math.min(1, dt * 14); ring.visible = true;   // (his eyes go only part of the way with the ring, so the money under them and the total over them stay in the picture)
      loc(0, EYE.y, EYE.z); const dz = EYE.z - PLANE, yaw = wrap(PI - Math.atan2(ax * 0.7, dz) + r.yaw), pitch = mix(-0.215, Math.atan2(ay - EYE.y, Math.hypot(ax, dz)), 0.35); U.look = { yaw, pitch: pitch * 0.6 }; const A = Math.tan(60 * PI / 360) * Math.max(0.92, 1.778 / ((globalThis.innerWidth || 16) / (globalThis.innerHeight || 9)));
      return { num: null, bar: 1, view: { x: P1.x, y: P1.y, z: P1.z, yaw, pitch, fov: Math.atan(A) * 360 / PI, roll: 0 } };
    },
    end() { me.on = false; U.look = null; ring.visible = false; removeEventListener('mousemove', onMove); removeEventListener('mousedown', onDown); removeEventListener('mouseup', onUp); if (V && V.g && kit.door().me && V.g.air === kit.door().me.id && !B.some((o) => o.on && o.own && !o.hit)) send({ k: 'off' }); me.down = false; me.P.reset(); me.F.has = false; },
  };
  gripOf(1); const api = {
    play: { clowns: play }, me, foe, heads, home, world: () => V, balls: B, pull, state: () => ({ yaws, opens }), press: (v) => (v ? grab() : loosen(T)), feed: (dx, dy) => feed(dx, dy, T), aim: (x, y) => { me.a = [x, y]; }, time: () => T, held, grip,
    on(m, id, t) { const D = kit.door(), own = D.me && id === D.me.id; if (own) { const i = pend.findIndex((q) => q.m.k === m.k && q.m.t === m.t); if (i >= 0) pend.splice(i, 1); return; } void t;
      if (m.k === 'throw') { const from = held.on ? held.at.clone() : null; foe.rel = 0; foe.has = false; if (V || world()) spawn({ x: +m.x || 0, y: +m.y || 1.2, f: +m.f || FEEL.FAR, a: +m.a || 0 }, now(), false, from); rec.play('throw', 0.8); }
      else if (m.k === 'hit') { const o = B[bi]; if (o && o.on && !o.own) { if (!o.hit) struck(o, (o.hit = { k: m.i | 0, r: m.r, x: +m.x || 0, y: +m.y || 0, open: +m.o || 0 })); if (m.r === 'in') o.dead = o.dead || 1e-6; else if (o.dead) { o.dead = 0; o.s = 1; } } } },   // (his page is the judge: what it says is what one sees here)
    frame(dt) {
      T += dt; const D = kit.door(); if (!D || !world()) return; const t = now(), e = kit.eye(); if (e && Math.hypot(e.x - r.x, e.z - r.z) < 7) { if (!api.warm) api.warm = K.ahead(...Object.values(MADE)); rec.ahead(); }
      holder = null; for (const q of D.people.values()) if (q.use === uid) { holder = q.id; break; } const mine = me.on && D.me, id = mine ? D.me.id : holder;
      if (holder && !(D.me && holder === D.me.id)) { if (foeId !== holder) { foeId = holder; Object.assign(foe, hand0(), { rel: 0.3 }); } const f = D.follow(uid), v = f && !(f.age > 6) ? f.v : [0, 1.2, 0, 0, 0], k = 1 - Math.exp(-dt * 18); foe.ax += (v[0] - foe.ax) * k; foe.ay += (v[1] - foe.ay) * k; foe.s += ((v[3] || 0) - foe.s) * k; foe.x += ((v[4] || 0) - foe.x) * k; move(foe, dt); } else foeId = null; if (mine) move(me.F, dt);
      act(dt, t); sail(dt, t); rubbish(dt);
      // the ball in a hand goes where the hand was drawn
      { const F = mine ? me.F : foeId ? foe : null, w = F && F.has ? body(id) : null, u = w && w.arms[1].out; if (u) { inHand(u, grip(w), P1); Q1.setFromRotationMatrix(u.hand); held.at.copy(P1); held.on = true; balls.setMatrixAt(HELD, M.compose(P1, Q1, SC)); } else if (held.on) { held.on = false; balls.setMatrixAt(HELD, NONE); } balls.instanceMatrix.needsUpdate = true; }
      // nobody throws any more: it is over (whoever is nearest in time says so)
      if (live(V) && t - V.g.on > GAME.LEAVE && D.me) { if (told !== V.g.t) { told = V.g.t; asked = T + (mine ? 0 : 0.8 + Math.random()); } if (T >= asked) { asked = T + 3; D.act(uid, { k: 'over', t }); } }
      if (V.g && V.g.end && seenG !== V.g.t) { seenG = V.g.t; if (t - V.g.end < 2) { snd('cackle', 1); if (V.last && V.last.place) rec.play('record'); } } if (live(V)) seenG = null;
      money(t); sum(t); records(t); const P = kit.P(), lamps = P && P.lamps < 1 ? P.lamps : 1; shine *= Math.exp(-dt * 4); const fl = 0.9 + 0.07 * Math.sin(t * 13) * Math.sin(t * 7.3) + 0.03 * Math.sin(t * 41); kit.pulse[PULSE] = kit.pulse[PULSE] * fl * (live(V) ? 1.12 : 1) + shine * 0.7; heads.forEach((h) => { if (!h.away) h.u.uFoot.value.w = 0.8 * Math.min(1.9, kit.pulse[PULSE]) * lamps; }); for (const q of [pots, total, list]) q.m.material.color.setScalar((q === list ? 0.8 : 1) * lamps); balls.material.color.setScalar(0.3 + 0.7 * lamps);
    },
  };
  return api;
}
