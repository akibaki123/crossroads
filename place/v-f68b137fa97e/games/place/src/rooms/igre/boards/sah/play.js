// CHESS ALIVE on one of the room's tables: whose hand is where, the pieces in fingers and on their way, what is lit on the board, the one from the house who sits across and thinks. Everything that decides goes
// through door.act in one order (table.js); only what moves is streamed: a hand's x z, the lean, the fingers.
import * as THREE from 'three';
import { Walker } from '../../../../people/walker.js';
import { CAST_BY_ID } from '../../../../../../mau-mau/src/view/cast.js';
import { blobTex } from '../../../../../../mau-mau/src/view/people.js';
import { TABLE, SEATS, ours, mine as mineOf, spot as out } from '../../table/seats.js';
import { Hand, HAND, eyesFor } from '../../table/hand.js';
import { Sitter } from '../../table/body.js';
import { headOf, lookAt } from '../../table/bot.js';
import { tableSounds } from '../../table/sound.js';
import { driverOf } from '../../table/driver.js';
import { colourOf, seatOf, own, may } from './table.js';
import { inCheck, kingOf } from './rules.js';
import { think, WHO } from './think.js';
import { F, THICK, TALL, FOOT, GRIP, WOOD, pieceGeo } from './look.js';
const PI = Math.PI, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ease = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, KINDS = ['P', 'R', 'N', 'B', 'Q', 'K'];
export const REST = { pitch: -0.5, fov: 60 };      // sitting back he sees the whole board and who sits across
// a field as a spot of the table, white's side at seat w (0 or 1 of the two)
export const fieldAt = (f, w, two = [0, 2]) => ours(two[w], ((f & 7) - 3.5) * F, ((f >> 3) - 3.5) * F);
export const fieldOf = (x, z, w, two = [0, 2]) => { const [u, v] = mineOf(two[w], x, z), a = Math.round(u / F + 3.5), b = Math.round(v / F + 3.5); return a < 0 || a > 7 || b < 0 || b > 7 ? -1 : b * 8 + a; };
// where a taken piece stands: beside the board, on the right of who took it. n: how many he had before it
export const besideAt = (q, n, two = [0, 2]) => ours(two[q], 0.273 + 0.043 * (n >> 3), -0.19 + 0.0465 * (n & 7));
let GEO = null; const geo = () => GEO || (GEO = Object.fromEntries(KINDS.map((k) => [k, [pieceGeo(k, true), pieceGeo(k, false)]])));
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1), _a = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);

// two: which two of the table's four play
export function chessAt(kit, { id: tid, two: SEATS_OF, frame: r, look, fresh, others }) {
  const S = () => kit.state()[tid], door = () => kit.door(), now = () => door().now(), base = `${kit.room.id}/${tid}`, KEY = base + 'sah', snd = tableSounds({ snd: kit.snd, room: r }), Y = r.y + TABLE.pit + TABLE.top, uses = SEATS_OF.map((s) => kit.uses.find((u) => u.id === base + s));
  const sit = SEATS_OF.map((s) => new Sitter(r, s)), hands = SEATS_OF.map((s) => { const [x, z] = ours(s, 0.12, -0.4); return { x, z, h: 0.05, L: 0, shut: 0, yaw: SEATS[s].yaw, pitch: -0.3 }; });
  let Tm = 0, me = null, drive = false, first = 0, clear = 0, on = false; const mine = { q: -1, hand: new Hand(REST), held: -1, asked: 0, ghost: null, seen: 0 };
  const who = () => { const o = [null, null]; for (const p of door().people.values()) for (const q of [0, 1]) if (p.use === base + SEATS_OF[q]) o[q] = p.id; return o; };
  const act = (m, q) => door().act(base + SEATS_OF[q ?? Math.max(0, mine.q)], m);
  // --- the pieces: six kinds, near and far, one drawing each; under them their shadows
  const G = geo(), L0 = [0, 0, 0], sets = [0, 1].map((far) => Object.fromEntries(KINDS.map((k) => { const m = new THREE.InstancedMesh(G[k][far], kit.mat, 18); m.frustumCulled = false; m.count = 0; m.visible = false; m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(54), 3); kit.group.add(m); return [k, m]; })));
  kit.light(r.x, Y + 0.12, r.z, 0, 1, 0, L0); const wood = WOOD.map((c) => { const q = new THREE.Color(c); return [q.r * L0[0], q.g * L0[1], q.b * L0[2]]; });
  const sh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: blobTex(), transparent: true, depthWrite: false, opacity: 0.8 }), 32); sh.frustumCulled = false; sh.renderOrder = 1; sh.visible = false; kit.group.add(sh);
  const P = Array.from({ length: 32 }, () => ({ x: 0, y: 0, z: 0, way: null, in: -1, to: null, fall: null, born: 0 }));
  // --- what is lit on the board: a field, a dot, a ring; and the light before whose move it is
  const plane = new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), dot = new THREE.CircleGeometry(0.5, 24).rotateX(-PI / 2), ringG = new THREE.RingGeometry(0.41, 0.5, 30).rotateX(-PI / 2), lit = [], pool = { field: plane, dot, ring: ringG }; let used = 0;
  const light = (kind, x, z, size, color, op, up = 0) => { let m = lit[used]; if (!m) { m = new THREE.Mesh(plane, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false })); m.frustumCulled = false; m.renderOrder = 2; kit.group.add(m); lit.push(m); } used++; m.geometry = pool[kind]; m.visible = true; m.material.color.set(color); m.material.opacity = op; m.scale.set(size, 1, size); m.rotation.y = r.yaw; const p = out(r, x, z); m.position.set(p[0], Y + THICK + 0.0009 + used * 4e-5 + up, p[1]); return m; };
  const strip = SEATS_OF.map((s) => { const m = new THREE.Mesh(new THREE.BoxGeometry(F * 8, 0.0035, 0.008), new THREE.MeshBasicMaterial({ color: 0xffd9a0 })); const p = out(r, ...ours(s, 0, -(F * 4 + 0.011))); m.position.set(p[0], Y + THICK + 0.001, p[1]); m.rotation.y = r.yaw + SEATS[s].a; m.visible = false; kit.group.add(m); return m; });
  const heldBy = (q) => (q === mine.q && me ? mine.held : S().held[q]), holder = (i) => { if (mine.q >= 0 && mine.held === i) return mine.q; const q = S().held.indexOf(i); return q === mine.q ? -1 : q; };
  // where piece i belongs now
  const spot = (i, s = S()) => { if (mine.ghost && mine.ghost.i === i) return fieldAt(mine.ghost.f, s.white, SEATS_OF); if (s.at[i] >= 0) { if (s.over && s.over.w < 0 && s.ty[i] === 'K') return ours(SEATS_OF[s.white], 0.034 * (own(i) ? 1 : -1), 0); return fieldAt(s.at[i], s.white, SEATS_OF); } const c = own(i); let n = 0; for (const j of s.took) { if (j === i) break; if (own(j) === c) n++; } return besideAt(seatOf(s, 1 - c), n, SEATS_OF); };
  const standing = (i, s = S()) => (s.at[i] < 0 ? 0 : THICK);                                   // (the board is that thick, a taken piece stands on the table)
  // which way a king falls: where the fewest stand in the way, rather to the side and back, so that both see him lie (off the board there is always room). An angle of the table
  const fallTo = (i) => { const s = S(), w = seatOf(s, own(i)), [cx, cz] = spot(i, s); let b = 0, bs = 1e9; for (let k = 0; k < 8; k++) { const a = SEATS[SEATS_OF[w]].a + k * PI / 4, dx = Math.sin(a), dz = Math.cos(a); let c = [0.5, 0.05, 0.2, 0.3, 0.7, 0.3, 0.2, 0.1][k]; for (let j = 0; j < 32; j++) { if (j === i || s.at[j] < 0) continue; const [x, z] = spot(j, s); for (const d of [0.035, 0.065, 0.095]) if (Math.hypot(cx + dx * d - x, cz + dz * d - z) < 0.034) c += 1; } if (c < bs) { bs = c; b = a; } } return b; };
  // how high the tallest piece round a spot stands: a hand goes over it
  const tall = (x, z, but) => { const s = S(); let h = 0; for (let i = 0; i < 32; i++) { if (i === but || P[i].in >= 0) continue; const d = Math.hypot(P[i].x - x, P[i].z - z); if (d < 0.052) h = Math.max(h, TALL[s.ty[i]] * ease((0.052 - d) / 0.026) + standing(i, s)); } return h; };
  const under = (x, z, c) => { const s = S(); let b = -1, bd = 0.036; for (let i = 0; i < 32; i++) { if (own(i) !== c || s.at[i] < 0 || holder(i) >= 0) continue; const d = Math.hypot(P[i].x - x, P[i].z - z); if (d < bd) { bd = d; b = i; } } return b; };

  // --- one from the house: plain, with the same hand and the same acts
  const bots = [0, 1].map((q) => ({ q, x: hands[q].x, z: hands[q].z, L: 0, shut: 0, yaw: hands[q].yaw, pitch: -0.4, job: null, wait: 0, tw: null, at: 'board', eyes: 0, lean: 0 }));
  const castOf = (q) => { const s = S(), used = new Set([...door().people.values()].map((p) => p.person)); for (const c of others()) used.add(c); const L = Object.keys(WHO), n = L.length, k = (s.n0 * 5 + q * 6 + (tid === 'b' ? 3 : 0)) % n; for (let i = 0; i < n; i++) { const c = L[(k + i * 5) % n]; if (!used.has(c)) return c; } return L[k]; };
  const people = [null, null];
  function* play$(b) {
    const s = S(), c = people[b.q] ? people[b.q].c : 'kum', [lvl, a, z] = WHO[c], g = s.game, n = s.P.h + s.took.length * 200, t0 = Tm, still = () => { const x = S(); return x && x.game === g && !x.over && colourOf(x, b.q) === x.P.s; }; let r0 = null; const back = s.last && s.took.length && s.at.indexOf(s.last[1]) >= 0, pace = (a + Math.random() * (z - a)) * (n < 6 ? 0.6 : 1); void back;
    b.lean = WHO[c][3]; for (const m of think(s.P, lvl)) { if (m) r0 = m; else yield 0; if (!still()) { b.lean = 0; return; } } while (Tm - t0 < pace) { yield 0.1; if (!still()) { b.lean = 0; return; } } if (!r0) return;
    const i = S().at.indexOf(r0[0]); b.at = 'hand'; b.eyes = Tm + 3; const go = function* (x, y, dur) { const d = Math.hypot(x - b.x, y - b.z); b.tw = { x0: b.x, z0: b.z, x, z: y, t: 0, dur: Math.max(dur, d / 0.95) }; yield b.tw.dur + 0.03; };
    yield* go(P[i].x, P[i].z, 0.42); b.shut = 1; act({ k: 'take', i, as: b.q }, b.q); for (let k = 0; k < 14 && S() && S().held[b.q] !== i; k++) yield 0.05; if (!S() || S().held[b.q] !== i || !still()) { b.shut = 0; b.lean = 0; return; } yield 0.14; const [x, y] = fieldAt(r0[1], S().white, SEATS_OF); yield* go(x, y, 0.5); yield 0.08; act({ k: 'put', to: r0[1], as: b.q }, b.q); b.shut = 0; yield 0.12; b.lean = 0; const [hx, hz] = ours(SEATS_OF[b.q], 0.14, -0.4); yield* go(hx, hz, 0.4);
  }
  function botStep(b, dt, human) {
    const s = S(), s4 = SEATS_OF[b.q]; if (!b.job && !s.over && colourOf(s, b.q) === s.P.s && human && fresh() > 1.6 && people[b.q] && people[b.q].w.b.sit > 0.9) { b.job = play$(b); b.wait = 0; } if (s.over && b.job) { b.job = null; b.shut = 0; b.lean = 0; const [x, z] = ours(s4, 0.14, -0.4); b.tw = { x0: b.x, z0: b.z, x, z, t: 0, dur: 0.6 }; }
    if (b.job) { b.wait -= dt; const t0 = performance.now(); while (b.job && b.wait <= 0) { const q = b.job.next(); if (q.done) b.job = null; else b.wait += q.value; if (performance.now() - t0 > 3.5) break; } if (b.wait < 0) b.wait = 0; }   // (thinking: a few ms of every picture, never more)
    if (b.tw) { const w = b.tw; w.t += dt; const k = ease(w.t / w.dur); b.x = w.x0 + (w.x - w.x0) * k; b.z = w.z0 + (w.z - w.z0) * k; if (w.t >= w.dur) b.tw = null; }
    const f = mineOf(s4, b.x, b.z)[1]; b.L += ((f > -0.345 ? 0.8 : b.lean) - b.L) * (1 - Math.exp(-dt * 4)); const c = people[b.q] ? people[b.q].c : 'kum', turn = colourOf(s, b.q) === s.P.s;
    if (Tm > b.eyes) { const x = Math.random(); b.at = turn ? (x < 0.82 ? 'board' : 'face') : x < 0.5 ? 'board' : x < 0.5 + WHO[c][4] * 0.8 ? 'face' : 'far'; b.eyes = Tm + 1.2 + Math.random() * 2.6; b.eye = [(Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.3]; }
    const h = headOf(s4, b.L), o = hands[1 - b.q], busy = b.tw || b.shut, w = busy ? [b.x, 0.05, b.z] : b.at === 'face' ? headOf(SEATS_OF[1 - b.q], o.L) : b.at === 'far' && look.length ? look[0] : s.held[1 - b.q] >= 0 ? [o.x, 0.05, o.z] : [(b.eye || [0, 0])[0], 0, (b.eye || [0, 0])[1]], g = lookAt(h, ...w), k = 1 - Math.exp(-dt * 7), y0 = SEATS[s4].yaw; b.yaw = y0 + wrap(b.yaw - y0) + (clamp(wrap(g[0] - y0), -1.5, 1.5) - wrap(b.yaw - y0)) * k; b.pitch += (g[1] - b.pitch) * k;
  }

  // --- his own hand
  const play = {}; SEATS_OF.forEach((s4, q) => { play[s4] = {
    start(u) { mine.q = q; mine.held = -1; mine.ghost = null; mine.hand.reset(); me = u; mine.seen = 0; act({ k: 'sit', name: door().me ? door().me.name : '' }, q); },
    hand(dt, i) {
      const s = S(), h = mine.hand; if (!s) return; const ev = h.step(dt, i, mine.held >= 0, false), [x, z] = ours(s4, h.u, h.f), c = colourOf(s, q); mine.x = x; mine.z = z;
      if (ev === 'close') { if (s.over) { if (now() - s.over.t > 1.4) act({ k: 'new', n: s.game }); } else if (mine.held < 0) { const j = under(x, z, c); if (j >= 0) { mine.held = j; mine.asked = Tm; mine.ghost = null; mine.can = may(s, j); act({ k: 'take', i: j }); snd.at('take', x, z, 0.6); } } }
      else if (ev === 'open' && mine.held >= 0) { const j = mine.held, f = fieldOf(x, z, s.white, SEATS_OF), ok = f >= 0 && may(s, j).some((m) => m[0] === f); mine.held = -1; mine.ghost = ok ? { i: j, f, t: Tm } : null; act({ k: 'put', to: ok ? f : -1 }); }
      const H = hands[q]; H.x = x; H.z = z; H.L = h.L; H.shut = i.l || mine.held >= 0 ? 1 : 0; H.yaw = SEATS[s4].yaw - h.eyes.yaw; H.pitch = h.eyes.pitch; me.look = { yaw: wrap(H.yaw + r.yaw), pitch: H.pitch }; door().stream(base + s4, [x, z, H.L, H.shut]);
    },
    frame() { const e = mine.hand.eyes, [x, z] = ours(s4, e.u, e.f), c = Math.cos(r.yaw), n = Math.sin(r.yaw), a = Math.tan(e.fov * PI / 360) * Math.max(0.92, 1.778 / (innerWidth / innerHeight)); mine.seen += 1; return { num: null, view: { x: r.x + x * c + z * n, y: r.y + TABLE.pit + e.y, z: r.z - x * n + z * c, yaw: wrap(SEATS[s4].yaw + r.yaw - e.yaw), pitch: e.pitch, fov: Math.atan(a) * 360 / PI, roll: 0 } }; },
    key(code) { if (code === 'KeyE' && mine.held >= 0 && S().ty[mine.held] === 'K') { mine.held = -1; act({ k: 'tip' }); } },   // (his own king in his fingers, and over it goes: he gives up)
    end() { mine.held = -1; mine.ghost = null; act({ k: 'gone' }, q); me.look = null; me = null; mine.q = -1; door().stream(base + s4, [0, 0, 0, 0]); },
  }; });
  const words = () => { const s = S(); if (s.over) return now() - s.over.t > 1.4 ? 'c_new' : ''; if (mine.held >= 0) return s.ty[mine.held] === 'K' ? 'c_king' : ''; return mine.seen < 60 * 25 && mine.hand.L < 0.3 ? 'c_hand' : ''; };
  let party = null;
  const enjoy = () => { const s = S(); if (!party || Tm < party.at) return; const { w, z } = party; party = null; if (w < 0) return; const q = seatOf(s, w); for (const k of [0, 1]) { const id = who()[k], b = id ? kit.body(id) : people[k] && people[k].w; if (!b) continue; const won = k === q, dur = 1.4 + 2.2 * z; b.b.mood = { t: dur, mouth: won ? 'laugh' : z > 0.6 ? 'howl' : 'aw', lift: won ? 0.9 : 0.2 }; sit[k].fun = { t: 0, dur, k: won ? 'laugh' : 'sink', size: z, at: null }; if (won && kit.snd && kit.snd()) kit.snd().laugh(b.b.x, b.b.z, b.actor.id, z, 0.1); } };
  const send = (q, to, y, dur, arc) => { q.way = { x0: q.x, y0: q.y, z0: q.z, x: to[0], y, z: to[1], t: 0, dur, arc }; };
  return {
    id: tid, play, mine, sit, hands, people, bots, P, who, wire() { uses.forEach((u, q) => { u.does = () => sit[q].does; }); }, see() { people.forEach((p, q) => { if (p) p.w.see(kit.sees(sit[q].x, sit[q].z, 0.9)); }); }, cast: () => people.filter(Boolean).map((p) => p.c), credits: () => null, taken: (s4) => { const q = SEATS_OF.indexOf(s4); return q >= 0 && !!(who()[q] || people[q]); },
    on(name, m, id, t, was) {
      const s = S(), w = JSON.parse(was)[tid], my = door().me && id === door().me.id && m.as == null; if (!s || !w || !w.P) return; if (my && m.k === 'take' && mine.held === m.i && s.held[mine.q] !== m.i) mine.held = -1; if (my && m.k === 'put') mine.ghost = null;
      if (s.over && !w.over) { party = { at: Tm + (s.over.w < 0 ? 0.2 : 0.75), w: s.over.w, z: s.over.why === 'mate' ? 0.85 : 0.5 }; } if (m.k === 'new' && s.game !== w.game) for (const q of P) { q.fall = null; }
    },
    // away: the game has left this table
    hide() { on = false; for (const A of sets) for (const k of KINDS) A[k].visible = false; sh.visible = false; for (const m of lit) m.visible = false; for (const m of strip) m.visible = false; people.forEach((p, q) => { if (p) { p.w.dispose(); people[q] = null; } }); for (const b of bots) { b.job = null; b.shut = 0; b.tw = null; } for (const q of P) { q.to = null; q.way = null; q.fall = null; } },
    frame(dt) {
      const s = S(), d = door(); if (!s || !s.P || !d) return; Tm += dt; const W = who(), t = now(); if (!on) { on = true; this.wire(); } if (mine.held >= 0 && Tm - mine.asked > 1.2 && s.held[mine.q] !== mine.held) mine.held = -1; if (mine.ghost && Tm - mine.ghost.t > 1.5) mine.ghost = null; enjoy(); const human = W.some(Boolean);
      if ((first -= dt) <= 0) { first = 0.5; const was = drive; drive = driverOf(kit); if (drive && !was) for (const b of bots) { b.job = null; b.tw = null; const f = d.follow(KEY); if (f && f.v.length >= 12) [b.x, b.z] = f.v.slice(b.q * 6, b.q * 6 + 2); } }
      if (drive) {
        if ((clear -= dt) <= 0) { clear = 1; for (const q of [0, 1]) { if (s.seat[q] && !d.people.has(s.seat[q].id)) act({ k: 'gone', id: s.seat[q].id }, q); else if (s.held[q] >= 0 && t - s.ht[q] > 41) act({ k: 'let' }, q); else if (!s.seat[q] && s.held[q] >= 0 && !bots[q].job) act({ k: 'put', to: -1, as: q }, q); } }
        const v = []; for (const b of bots) { if (!s.seat[b.q] && !W[b.q] && human) botStep(b, dt, human); else if (b.job || b.shut) { b.job = null; b.shut = 0; } v.push(b.x, b.z, b.L, b.shut, wrap(b.yaw - SEATS[SEATS_OF[b.q]].yaw), b.pitch); } d.stream(KEY, v);
      }
      const fl = drive ? null : d.follow(KEY);
      for (const q of [0, 1]) {
        const H = hands[q], X = sit[q].H, id = W[q], s4 = SEATS_OF[q]; if (q === mine.q && me) { /* his own: hand() */ }
        else if (id) { const f = d.follow(base + s4), o = d.at(id, 0); if (f && f.id === id) [H.x, H.z, H.L, H.shut] = f.v; if (o) { H.yaw = wrap(o.yaw - r.yaw); H.pitch = o.pitch; } }
        else if (drive) { const b = bots[q]; H.x = b.x; H.z = b.z; H.L = b.L; H.shut = b.shut; H.yaw = b.yaw; H.pitch = b.pitch; } else if (fl && fl.v.length >= 12) { const v = fl.v.slice(q * 6, q * 6 + 6); [H.x, H.z, H.L, H.shut] = v; H.yaw = SEATS[s4].yaw + v[4]; H.pitch = v[5]; }
        // how high it is: over what stands there, down to the piece it closes on, and up with it
        const i = heldBy(q), over = tall(H.x, H.z, i), near = i >= 0 ? -1 : under(H.x, H.z, colourOf(s, q)), want = i >= 0 ? Math.max(THICK + 0.012, over + 0.008) + GRIP[s.ty[i]] : H.shut > 0.5 && near >= 0 ? THICK + GRIP[s.ty[near]] : Math.max(0.05, over + 0.016); H.h += (want - H.h) * (1 - Math.exp(-dt * (i >= 0 ? 15 : 20)));
        X.x = H.x; X.z = H.z; X.h = H.h; X.L = H.L; X.sh = 0; X.shut = i >= 0 ? 1 : H.shut; X.palm = 9; X.yaw = wrap(H.yaw + r.yaw); X.pitch = H.pitch;
      }
      // --- the pieces
      const age = fresh(), e = kit.eye(), far = !(e && kit.inside() && Math.hypot(e.x - r.x, e.z - r.z) < 1.9), A = sets[far ? 1 : 0], B = sets[far ? 0 : 1], n = { P: 0, R: 0, N: 0, B: 0, Q: 0, K: 0 }; for (const k of KINDS) { A[k].visible = true; B[k].visible = false; } sh.visible = true;
      for (let i = 0; i < 32; i++) {
        const q = P[i], h = holder(i), ty = s.ty[i], y0 = standing(i, s); let born = 1; if (age < 1.5) { born = clamp((age - 0.42 - (i % 16) * 0.022) / 0.34, 0, 1); }
        if (h >= 0) { const H = hands[h], k = 1 - Math.exp(-dt * 38); q.in = h; q.way = null; q.to = null; q.x += (H.x - q.x) * k; q.z += (H.z - q.z) * k; q.y += (Math.max(y0, H.h - GRIP[ty]) - q.y) * k; }
        else { const to = spot(i, s), was = q.in; q.in = -1; if (!q.to || Math.hypot(q.to[0] - to[0], q.to[1] - to[1]) > 1e-4) { if (!q.to && was < 0) { q.x = to[0]; q.z = to[1]; q.y = y0; } else { const l = Math.hypot(q.x - to[0], q.z - to[1]); send(q, to, y0, was >= 0 && l < 0.06 ? 0.1 : 0.3 + l * 0.7, was >= 0 && l < 0.06 ? 0 : 0.09 + l * 0.1); } q.to = to; }
          if (q.way) { const w = q.way; w.t += dt; const u = clamp(w.t / w.dur, 0, 1), k = w.arc ? ease(u) : u; q.x = w.x0 + (w.x - w.x0) * k; q.z = w.z0 + (w.z - w.z0) * k; q.y = w.y0 + (w.y - w.y0) * k + Math.sin(PI * k) * w.arc; if (u >= 1) { snd.at('put', q.x, q.z, ty === 'P' ? 0.8 : 1.15); q.way = null; q.y = w.y; } } }
        const c = own(i), p = out(r, q.x, q.z), face = r.yaw + SEATS[SEATS_OF[seatOf(s, c)]].yaw; _q.setFromAxisAngle(UP, face + (ty === 'N' ? (i === 1 || i === 30 ? 0.7 : -0.7) : 0)); let y = q.y;   // (the knights look outward, so that who sits behind them sees a horse and no slab)
        if (s.over && s.over.w === 1 - c && ty === 'K' && s.at[i] >= 0) { // it falls
          if (q.fall == null) { q.fall = t - s.over.t > 3 ? 9 : 0; q.dir = fallTo(i); } q.fall += dt; const u = q.fall - 0.18, a = u <= 0 ? 0 : u < 0.42 ? 1.47 * (u / 0.42) ** 2.2 : 1.47 - 0.16 * Math.exp(-(u - 0.42) * 9) * Math.abs(Math.sin((u - 0.42) * 19)); if (u > 0.42 && !q.thud) { q.thud = true; if (q.fall < 3) { snd.at('put', q.x, q.z, 1.8); snd.at('tock', q.x, q.z, 1.2); } } const ax = r.yaw + q.dir; _q2.setFromAxisAngle(_a.set(Math.cos(ax), 0, -Math.sin(ax)), a); _q.premultiply(_q2); y += FOOT.K * Math.sin(a) * 0.82; } else { q.fall = null; q.thud = false; }
        if (born < 1) { const k = ease(born); _p.set(r.x + (p[0] - r.x) * k, Y + 0.06 * (1 - k) + (y + Math.sin(PI * k) * 0.1) * Math.min(1, k * 3), r.z + (p[1] - r.z) * k); } else _p.set(p[0], Y + y, p[1]); _s.setScalar(born <= 0 ? 1e-4 : 1); const M = A[ty], j = n[ty]++; if (j < 18) { M.setMatrixAt(j, _m.compose(_p, _q, _s)); const w = wood[c]; M.instanceColor.setXYZ(j, w[0], w[1], w[2]); }
        const up = clamp(y - y0, 0, 0.2), k = FOOT[ty] * 3.1 * (1 + up * 4) * (born < 1 ? 1e-3 : 1); sh.setMatrixAt(i, _m.compose(_p.set(p[0], Y + y0 + 0.0014 + i * 1e-5, p[1]), _q.identity(), _s.set(k, 1, k)));
      }
      for (const k of KINDS) { A[k].count = Math.min(18, n[k]); A[k].instanceMatrix.needsUpdate = true; A[k].instanceColor.needsUpdate = true; } sh.instanceMatrix.needsUpdate = true;
      // --- the light on the board: the last move, a king in check, whose move it is; for his own eyes where a piece may go and which one his fingers would close on
      used = 0; const play1 = age > 1.4; if (play1) {
        if (s.last) for (const f of s.last) light('field', ...fieldAt(f, s.white, SEATS_OF), F * 0.97, 0xffb648, 0.42); if (inCheck(s.P) && !(s.over && s.over.w < 0)) light('field', ...fieldAt(kingOf(s.P, s.P.s), s.white, SEATS_OF), F * 0.99, 0xff2a18, 0.5 + 0.14 * Math.sin(Tm * 6));
        if (me && mine.q >= 0) { me.how = words(); const i = mine.held, H = hands[mine.q]; if (i >= 0) { const f = fieldOf(H.x, H.z, s.white, SEATS_OF); light('field', ...fieldAt(s.at[i], s.white, SEATS_OF), F * 0.97, 0xffffff, 0.16); for (const [to, x] of mine.can || []) { const at = fieldAt(to, s.white, SEATS_OF); if (to === f) light('field', ...at, F * 0.98, 0x9fe08a, 0.62); if (x) light('ring', ...at, F * 0.96, 0x7fd070, 0.95); else light('dot', ...at, F * 0.32, 0x7fd070, 0.8); } }
          else if (!s.over) { const j = under(H.x, H.z, colourOf(s, mine.q)); if (j >= 0) light('ring', P[j].x, P[j].z, F * 0.92, 0xffffff, colourOf(s, mine.q) === s.P.s ? 0.75 : 0.3); } }
      } for (let i = used; i < lit.length; i++) lit[i].visible = false;
      strip.forEach((m, q) => { const his = play1 && !s.over && human && colourOf(s, q) === s.P.s; m.visible = his; if (his) m.material.color.setHex(inCheck(s.P) ? 0xff5a3a : 0xffd9a0).multiplyScalar(1.05 + 0.35 * Math.sin(Tm * 3)); });
      // --- who the house sends: only while somebody sits across
      for (const q of [0, 1]) { let p = people[q]; const want = !W[q] && !s.seat[q] && human ? (p && !others().includes(p.c) && ![...d.people.values()].some((x) => x.person === p.c) ? p.c : castOf(q)) : null; if (p && p.c !== want) { p.w.dispose(); p = people[q] = null; } if (!p && want) p = people[q] = { c: want, w: new Walker(want, CAST_BY_ID[want].name, kit.group, { low: true, seed: 60 + q }) };
        if (p) { const o = { x: sit[q].x, y: sit[q].y, z: sit[q].z, yaw: sit[q].H.yaw, pitch: sit[q].H.pitch }; p.w.far(!kit.inside() || (e && Math.hypot(e.x - o.x, e.z - o.z) > (p.w.light ? 2.3 : 2.6))); p.w.move(dt, o, () => sit[q].y, sit[q].does); } }
    },
  };
}
void HAND; void eyesFor;
