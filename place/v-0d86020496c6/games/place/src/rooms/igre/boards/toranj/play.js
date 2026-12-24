// THE TOWER ALIVE on a table of the house. Whoever is on turn has the wood on his own page (turn.js, world.js), so his hand has no delay; the others are told what moved (door.stream, five
// blocks a message) and take the resting tower from the state when the turn is over. A bot's turn runs on the page of the first one awake in the room. What it gives back: build.js PLAYED.
import * as THREE from 'three';
import { Walker } from '../../../../people/walker.js';
import { CAST, CAST_BY_ID } from '../../../../../../mau-mau/src/view/cast.js';
import { TABLE, SEATS, ours } from '../../table/seats.js';
import { HIT } from '../../table/hand.js';
import { Leaner, Own } from './body.js';
import { headOf, lookAt } from '../../table/bot.js';
import { tableSounds } from '../../table/sound.js';
import { N, H, fresh, unpack, pack, sizesOf, takeable } from './blocks.js';
import { driverOf } from '../../table/driver.js';
import { LAW, players } from './rule.js';
import { Wood } from './world.js';
import { Turn } from './turn.js';
import { Fingers } from './fingers.js';
import { Bot } from './bot.js';
import { Look } from './look.js';
import { woodSounds } from './sound.js';
const PI = Math.PI, TURN = -PI / 4, C = Math.cos(TURN), D = Math.sin(TURN), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ease = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const FACES = ['laki', 'gaga', 'deda', 'profa'], PER = 5, GROUPS = Math.ceil(N / PER), REST = [0.12, -0.4, 0.045];
const toT = (x, z) => [x * C + z * D, -x * D + z * C], toW = (x, z) => [x * C - z * D, x * D + z * C];   // the tower's metres -> the table's, and back (it stands with a corner to everybody)
export const PHI = SEATS.map((q) => q.a - TURN);
// what sits round it, for blocks that fly: [x, z, r, from, to]
const BODIES = PHI.map((a) => [Math.sin(a) * (TABLE.hips + 0.06), Math.cos(a) * (TABLE.hips + 0.06), 0.17, -0.2, 0.42]);
let RAP = null; const rapier = () => RAP || (RAP = (async () => { const name = 'rapier', m = await import(name), R = m.default || m; await R.init(); return R; })().catch((e) => { console.warn('toranj: no physics', e); RAP = null; return null; }));
const qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
function mixPose(a, b, k, up = 0) { qa.set(a[3], a[4], a[5], a[6]); qb.set(b[3], b[4], b[5], b[6]); qa.slerp(qb, k); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + up, a[2] + (b[2] - a[2]) * k, qa.x, qa.y, qa.z, qa.w]; }

export function towerAt(kit, { id: tid, frame, at: mid = [0, 0], others = () => [] }) {
  const r = frame || kit.room, S = () => { const q = kit.state()[tid]; return q && q.g === 'toranj' ? q : null; }, door = () => kit.door(), now = () => door().now(), base = `${kit.room.id}/${tid}`, KEY = base + 'bots', Y = r.y + TABLE.pit + TABLE.top, thud = tableSounds({ snd: kit.snd, room: r }), snd = woodSounds(kit), IDX = [0, 1, 2, 3];
  const L = new Look(); L.group.position.set(r.x, Y, r.z); L.group.rotation.y = r.yaw + TURN; kit.group.add(L.group);
  const sit = SEATS.map((q) => new Leaner(r, q.s)), hands = SEATS.map((q) => { const [x, z] = ours(q.s, REST[0], REST[1]); return { x, z, h: REST[2], L: 0, shut: 0, A: 0, yaw: q.yaw, pitch: -0.3, palm: 9 }; });
  const own = [null, null, null, null], uses = IDX.map((s) => kit.uses.find((u) => u.id === base + s)), wire = () => uses.forEach((u, s) => { if (u) u.does = (id) => (id == null && own[s] ? own[s].does : sit[s].does); });
  const strip = SEATS.map((q) => { const m = kit.mover(mid[0], Y - kit.room.y, mid[1], q.a + r.yaw - kit.room.yaw, (p) => { p.box(0.4, 0.004, 0.008, { y: 0.0005, z: 0.392, color: 0xffb860, mat: 'glow', bright: 0.9 }); p.halo(0.52, 0.09, { y: 0.003, z: 0.385, rx: -PI / 2, color: 0xffa040, bright: 0.3 }); }); m.visible = false; return m; });
  const house = (x, z) => { const [a, b] = toT(x, z), c = Math.cos(r.yaw), n = Math.sin(r.yaw); return [r.x + a * c + b * n, r.z - a * n + b * c]; };   // the tower's metres -> the house's
  const NONE = new Set(), PALM = 0.12; let vis = true, Tm = 0, me = null, first = 0, drive = false, clear = 0; const mine = { s: -1, f: null, taps: 0, seen: 0, laid: 0 };
  const who = () => { const o = [null, null, null, null]; for (const p of door().people.values()) if (p.use && p.use.startsWith(base) && p.use.length === base.length + 1) { const s = +p.use.slice(base.length); if (s >= 0 && s < 4) o[s] = p.id; } return o; };
  const act = (m, s) => door().act(base + (s ?? (mine.s >= 0 ? mine.s : 0)), m);

  // --- the wood: the state's (at rest), mine (alive), or what the line says
  let R = null, wood = null, turn = null, tn = -1, gn = -1, n0 = null, seed = -1, since = 0, Z = sizesOf(1), rest = fresh(1), V = rest.map((p) => p.slice()), can = new Set(), from = null, mixT = 9, mixD = 0.35, rise = false, told = false, high = N / 3 * H, atK = null;
  const cut = (d = 0.35) => { from = V.map((p) => p.slice()); mixT = 0; mixD = d; };
  const runs = (q) => (q.seat[q.turn] ? !!me && mine.s === q.turn && !!door().me && q.seat[q.turn].id === door().me.id : drive && players(q).length > 0);
  function news(q) { // the state has gone on: another turn, another tower
    const k = q.n0 + ':' + q.n + ':' + q.tn; if (k === atK) return; const laid = q.n0 !== n0 && now() - q.t0 < 4, fell = laid || (gn >= 0 && q.n !== gn), one = gn < 0 || q.n0 !== n0; n0 = q.n0; atK = k; tn = q.tn; gn = q.n; since = now(); turn = null; told = false; if (q.seed !== seed) { seed = q.seed; Z = sizesOf(seed); L.tan(seed); if (wood) wood.seed(seed); }
    rest = (q.at && unpack(q.at)) || fresh(seed); if (laid) { const [x, z] = toW(0.6, 0.6); V = rest.map((p, i) => [x + (i % 3) * 0.03, -0.32 + (i % 7) * 0.02, z, 0, 0, 0, 1]); } if (one && !laid) V = rest.map((p) => p.slice()); else { cut(fell ? 1.9 : 0.3); rise = fell; } can = takeable(rest);
  }
  function wake(q) { // his turn on this page
    if (turn || rise || q.ph !== 'p' || !runs(q)) return; if (!R) { if (!wake.asked) { wake.asked = true; rapier().then((m) => { R = m; wake.asked = false; }); } return; } if (!wood) wood = new Wood(R, { bodies: BODIES, turn: -TURN, half: TABLE.half, down: -TABLE.top, seed }); turn = new Turn(wood, rest); turn.tn = tn;
  }
  // --- what moved goes out: thirty times a second at most, five blocks a message, each a few times after it stopped, and now and then again for who has just come
  const out = Array.from({ length: GROUPS }, () => ({ n: 0, v: null, ever: false })), last = Array.from({ length: N }, () => [0, 0, 0, 0, 0, 0, 1]); let sentT = 0, round = 0, tick = 0;
  function tell(dt) {
    if ((sentT += dt) < 0.031) return; sentT = 0; tick++; const d = door(); for (let g = 0; g < GROUPS; g++) { const o = out[g], v = []; let moved = false; for (let i = g * PER; i < Math.min(N, (g + 1) * PER); i++) { const p = V[i], l = last[i], f = l[3] * p[3] + l[4] * p[4] + l[5] * p[5] + l[6] * p[6] < 0 ? -1 : 1; if (Math.abs(p[0] - l[0]) + Math.abs(p[1] - l[1]) + Math.abs(p[2] - l[2]) > 0.00006 || Math.abs(Math.abs(l[3] * p[3] + l[4] * p[4] + l[5] * p[5] + l[6] * p[6]) - 1) > 1e-6) moved = true; v.push(p[0] * 100, p[1] * 100, p[2] * 100, p[3] * f * 10, p[4] * f * 10, p[5] * f * 10, p[6] * f * 10); }
      if (moved) { o.n = 5; o.ever = true; for (let i = g * PER, k = 0; i < Math.min(N, (g + 1) * PER); i++, k++) last[i] = [v[k * 7] / 100, v[k * 7 + 1] / 100, v[k * 7 + 2] / 100, v[k * 7 + 3] / 10, v[k * 7 + 4] / 10, v[k * 7 + 5] / 10, v[k * 7 + 6] / 10]; } else if (o.ever && tick % 45 === g) o.n = Math.max(o.n, 1); if (o.n > 0) { o.n--; d.stream(`${base}w${g}`, v); } } void round;
  }
  function heard(q) { // what the others' pages say about it: [pose] by block, or null
    const d = door(), t = now(), o = [], id = q.seat[q.ph === 'f' ? -1 : q.turn]; for (let g = 0; g < GROUPS; g++) { const f = d.follow(`${base}w${g}`); if (!f || t - f.age < since - 0.02 || (id && f.id !== id.id)) continue; const n = Math.min(PER, N - g * PER); if (f.v.length < n * 7) continue; for (let k = 0; k < n; k++) { const v = f.v.slice(k * 7, k * 7 + 7), l = Math.hypot(v[3], v[4], v[5], v[6]) || 1; o[g * PER + k] = [v[0] / 100, v[1] / 100, v[2] / 100, v[3] / l, v[4] / l, v[5] / l, v[6] / l]; } } return o;
  }
  const vel = new Float32Array(N); let rubV = 0, rubP = [0, 0];
  function show(dt, q) {
    mixT += dt; const W = V, live = turn && turn.ready && turn.tn === tn, h = live ? null : heard(q), hits = []; V = W.map((_, i) => (live ? wood.pose(i) : h[i] || rest[i]));
    if (rise) { const all = mixD, one = 0.55; V = V.map((p, i) => { const k = clamp((mixT - (i / N) * (all - one)) / one, 0, 1); if (k >= 1 && !(from[i].in)) { from[i].in = 1; if (i % 3 === 0) hits.push([0.7, ...house(p[0], p[2]), 1]); } return k >= 1 ? p : mixPose(from[i], p, ease(k), Math.sin(PI * ease(k)) * 0.14); }); if (mixT > all) { rise = false; since = now(); } }
    else if (mixT < mixD) { const k = ease(mixT / mixD); V = V.map((p, i) => mixPose(from[i], p, k)); }
    high = 0; let vm = 0; for (let i = 0; i < N; i++) { const p = V[i], o = W[i], v = Math.hypot(p[0] - o[0], p[1] - o[1], p[2] - o[2]) / Math.max(dt, 0.004); if (p[1] > high && Math.hypot(p[0], p[2]) < 0.08 && !(live && wood.out === i)) high = p[1]; if (!live && !rise && mixT > mixD && vel[i] > 0.35 && v < vel[i] * 0.45) hits.push([vel[i], ...house(p[0], p[2]), p[1] > 0.05 ? 1 : 0]); vel[i] = v; if (v > vm && v < 0.6 && p[1] < high + 0.3) { vm = v; rubP = [p[0], p[2]]; } } high += H / 2;
    if (live) { for (const c of wood.hits) hits.push([c[0], ...house(c[1], c[3]), c[4]]); wood.hits.length = 0; } snd.hits(hits);
    const g = live ? wood.grip : null, busy = live ? (g && g.tap == null ? 1 : 0) : q.ph === 'p' && !rise && hands[q.turn].shut > 0.6 && high > vel.length * 0 && !(h && h.some((p) => p && p[1] > high + 0.01)) ? 1 : 0; rubV += ((busy ? Math.min(vm, 0.3) : 0) - rubV) * (1 - Math.exp(-dt * 25)); snd.rub(...house(...rubP), rubV > 0.004 ? rubV : 0, live && g ? Math.min(1, Math.hypot(wood.force[0], wood.force[2]) / 1.4) : 0.4);
  }
  // --- those who aren't there
  const env = { W: () => wood, rnd: Math.random, drunk: () => 0, loose: () => { const i = turn ? turn.loose : -1; if (turn) turn.loose = -1; return i; } }, bots = IDX.map((s) => { const b = new Bot([Math.sin(PHI[s]), Math.cos(PHI[s])], env, [1, 0.85, 1.2, 1][s]); b.act = (k, i) => { if (k === 'tap') tapped(s, i); }; b.yaw = SEATS[s].yaw; b.pitch = -0.3; b.eyes = 0; b.at = null; return b; });
  let tapN = 0; const heardTap = [0, 0, 0, 0, 0]; function tapped(s, i) { const p = wood.pose(i), loose = wood.load(i) < 0.3 ? 1 : 0; tapN = (tapN + 2) % 1000; tapN = tapN - (tapN % 2) + loose; if (s === mine.s) mine.taps = tapN; snd.tap(...house(p[0], p[2]), loose); }
  const people = new Map(); let nextBody = 0;
  const cast = () => { const used = new Set([...[...door().people.values()].map((p) => p.person), ...others()]), free = CAST.map((c) => c.id).filter((c) => !used.has(c) && !FACES.includes(c)); return IDX.map((s) => (used.has(FACES[s]) ? free.shift() || FACES[s] : FACES[s])); };
  const bodyOf = (k) => { const id = who()[k]; return id ? kit.body(id) : people.get(k) && people.get(k).w; };
  // a palm lands: it sounds, whoever sits at it feels it, and so does the tower
  const blows = []; let felt = 9, fk = 0; const land = (dt) => { felt += dt; for (let i = blows.length - 1; i >= 0; i--) { const [t, x, z, s] = blows[i]; if (Tm < t) continue; blows.splice(i, 1); thud.at('palm', x, z, 1); felt = 0; fk = s === mine.s ? 1 : 0.7; if (turn && turn.ready) turn.slam(-Math.sin(PHI[s]), -Math.cos(PHI[s]), PALM); for (let k = 0; k < 4; k++) { const b = bodyOf(k); if (b && k !== s) b.b.jolt = Math.max(b.b.jolt || 0, 0.45); } } };
  // it fell: whoever did it sinks, the others enjoy it, the more the higher it stood
  let party = null, sunk = 9, crash = 9; const enjoy = () => { if (!party || Tm < party.at) return; const { c, z } = party; party = null; const dur = 2.2 + 2.2 * z, B = bodyOf(c), h = B && B.b.k.hc; let late = 0; for (const k of IDX) { const b = bodyOf(k); if (!b) continue; if (k === c) { b.b.mood = { t: dur + 0.8, mouth: 'howl', lift: 0.3 }; sit[k].fun = { t: 0, dur: dur + 0.8, k: 'sink', size: z }; continue; } const bot = !who()[k]; b.b.mood = { t: dur, mouth: 'laugh', lift: 0.8 }; sit[k].fun = { t: -late, dur, k: 'laugh', size: z, at: bot && h ? h.clone() : null }; if (kit.snd && kit.snd()) kit.snd().laugh(b.b.x, b.b.z, b.actor.id, z, late); late += 0.16; if (bot) { bots[k].at = ['face', c]; bots[k].eyes = Tm + dur; } } if (c === mine.s) sunk = 0; };

  const play = {}; for (const s of IDX) play[s] = {
    start(u) { mine.s = s; me = u; mine.f = new Fingers(PHI[s]); mine.seen = 0; u.bare = true; own[s] = new Own(r, s); own[s].H = sit[s].H; act({ k: 'sit', name: door().me ? door().me.name : '' }); rapier().then((m) => { R = R || m; }); },
    hand(dt, i) { // the mouse, before anybody is drawn
      const f = mine.f, q = S(), my = q.ph === 'p' && q.turn === s && !!turn && turn.ready && turn.tn === q.tn && !turn.res, dk = kit.drunk ? kit.drunk().show : 0;
      const ev = f.step(dt, i, { turn: my, W: my ? wood : null, P: V, Z, can: my && wood.laid < 0 ? can : NONE, top: high, drunk: Math.min(6, dk || 0), loose: turn ? turn.loose : -1 }); f.palm += 0;
      if (ev === 'tap') tapped(s, f.over ? f.over.i : turn.last); else if (ev === 'free') { if (turn) turn.loose = -1; snd.knock(...house(f.tip[0], f.tip[2]), 0.05, 1); } else if (ev === 'let' && wood.fly) mine.laid++; else if (ev === 'miss') { const h = f.over; if (h) tapped(s, h.i); }
      const Hd = hands[s], [rx, rz] = ours(s, REST[0], REST[1]), k = f.L, [tx, tz] = toT(f.tip[0], f.tip[2]), K = my ? 1 - Math.exp(-dt * 40) : 1 - Math.exp(-dt * 7), g = my ? 1 : 0; Hd.x += ((g ? tx : rx) - Hd.x) * K; Hd.z += ((g ? tz : rz) - Hd.z) * K; Hd.h += ((g ? f.tip[1] : REST[2]) - Hd.h) * K; Hd.L = k * 0.8; Hd.shut = f.shut; Hd.A = f.A; Hd.palm = f.palm;
      { const e = f.e.pos, p = house(e[0], e[2]); own[s].eye = { x: p[0], y: Y + e[1], z: p[1], yaw: wrap(f.e.yaw - f.look.yaw + TURN + r.yaw) }; } Hd.yaw = f.e.yaw + TURN; Hd.pitch = f.e.pitch; me.look = { yaw: wrap(Hd.yaw + r.yaw), pitch: Hd.pitch }; door().stream(base + s, [Hd.x, Hd.z, Hd.h, Hd.L, Hd.shut, Hd.A, mine.taps]);
    },
    frame() { const e = mine.f.e, p = house(e.pos[0], e.pos[2]), a = Math.tan(e.fov * PI / 360) * Math.max(0.92, 1.778 / (innerWidth / innerHeight)), q = fk * Math.exp(-felt * 13) * Math.cos(felt * 60) + 0.8 * Math.exp(-crash * 5) * Math.sin(crash * 47); mine.seen++; return { num: null, view: { x: p[0], y: Y + e.pos[1] - 0.011 * q - 0.05 * Math.min(1, sunk * 5) * Math.max(0, 1 - sunk / 2.6), z: p[1], yaw: wrap(e.yaw + TURN + r.yaw), pitch: e.pitch - 0.011 * q, fov: Math.atan(a) * 360 / PI, roll: 0 } }; },
    key(code) { if (code !== 'KeyE') return; const q = S(), f = mine.f; if (q.ph !== 'p' || q.turn === s || q.shook[s] === q.tn || f.palm < 0.6) return; f.palm = 0; const [x, z] = ours(s, 0.1, -0.33); act({ k: 'slam', x, z }); blows.push([Tm + HIT, x, z, s]); },
    end() { const q = S(); if (turn && turn.ready && q.turn === s && q.ph === 'p' && !told && (turn.res === 'fell' || wood.fallen(turn.was, turn.last ?? -1).length || wood.vm > 0.25)) { told = true; act({ k: 'fell', tn: q.tn, by: 'hand' }); } act({ k: 'gone' }); me.look = null; own[s] = null; me = null; mine.s = -1; door().stream(base + s, [0, 0, 0, 0, 0, 0, 0]); if (q.turn === s) turn = null; },
  };
 
  function words(q, s) { if (!document.pointerLockElement && !/[?&]film/.test(location.search)) return 'click'; if (q.ph !== 'p' || rise) return ''; if (q.turn !== s) return q.shook[s] !== q.tn && mine.seen < 60 * 60 ? 't_wait' : ''; if (!turn || !turn.ready) return ''; return wood.fly ? (mine.laid < 3 ? 't_over' : '') : wood.laid >= 0 || mine.laid > 2 ? '' : 't_take'; }   // (three turns and he knows)
  const gaze = (s, dt) => { const b = bots[s], q = S(), h = headOf(s, hands[s].L); if (Tm > b.eyes) { const x = Math.random(), P = players(q).filter((k) => k !== s); b.at = q.turn === s || x < 0.62 ? ['hand', q.turn] : x < 0.9 && P.length ? ['face', P[(Math.random() * P.length) | 0]] : ['top']; b.eyes = Tm + 1.2 + Math.random() * 2.4; } const A = q.turn === s && q.ph === 'p' ? ['hand', s] : b.at || ['top']; let g; if (A[0] === 'hand') { const o = hands[A[1]]; g = lookAt(h, o.x, o.h, o.z); } else if (A[0] === 'face') { const o = headOf(A[1], hands[A[1]].L); g = lookAt(h, o[0], o[1], o[2]); } else g = lookAt(h, 0, high * 0.8, 0); const k = 1 - Math.exp(-dt * 7), o = clamp(wrap(g[0] - SEATS[s].yaw), -1.6, 1.6), c = wrap(b.yaw - SEATS[s].yaw); b.yaw = SEATS[s].yaw + c + (o - c) * k; b.pitch += (g[1] - b.pitch) * k; };
  return {
    id: tid, play, mine, bots, hands, sit, people, who, look: L, credits: () => null, cast: () => [...people.values()].map((p) => p.c), taken: (s) => !!(who()[s] || people.get(s)),
    show() { L.group.visible = vis = true; wire(); },
    // the box is closed: everything goes with it
    hide() { L.group.visible = vis = false; for (const m of strip) m.visible = false; for (const p of people.values()) p.w.dispose(); people.clear(); for (const b of bots) b.reset(); turn = null; gn = -1; atK = null; n0 = null; rise = false; party = null; blows.length = 0; if (wood) { wood.free(); wood = null; } snd.rub(0, 0, 0, 0); }, get turn() { return turn; }, get wood() { return wood; }, get V() { return V; }, get high() { return high; }, get drives() { return drive; }, get rises() { return rise; },
    see() { for (const [i, p] of people) p.w.see(kit.sees(sit[i].x, sit[i].z, 0.9)); },
    on(name, m, id, t, was) { const q = S(), w = JSON.parse(was)[tid]; if (!q || !w || w.g !== 'toranj') return; const my = door().me && id === door().me.id && m.as == null, s = m.as ?? w.seat.findIndex((x) => x && x.id === id); if (m.k === 'slam' && s >= 0 && !my && q.slam && q.slam.t === t) { hands[s].palm = 0; blows.push([Tm + HIT, +m.x || 0, +m.z || 0, s]); } if (w.ph === 'p' && q.ph === 'f') { crash = 0; party = { at: Tm + 0.55, c: q.lost.s, z: 0.55 + 0.45 * clamp(q.laid / 18, 0, 1) }; } },
    frame(dt) {
      Tm += dt; const q = S(), d = door(), t = now(), W = who(); if (!q || !d) return; news(q); land(dt); enjoy(); sunk += dt; crash += dt;
      if ((first -= dt) <= 0) { first = 0.5; const was = drive; drive = driverOf(kit); if (drive && !was) for (const b of bots) b.reset(); }
      wake(q); const P = players(q);
      if (drive && (clear -= dt) <= 0) { clear = 1; for (const s of IDX) if (q.seat[s] && !d.people.has(q.seat[s].id)) act({ k: 'gone', id: q.seat[s].id }, s); if (q.ph === 'f' && t - q.t > LAW.LAUGH) act({ k: 'new', n: q.n }, 0); }
      // the bot on turn moves, then the wood
      if (drive) for (const s of IDX) { const b = bots[s], on = q.ph === 'p' && !q.seat[s] && q.turn === s && !!turn && turn.ready && !turn.res; if (P.includes(s) && !q.seat[s]) b.step(dt, on); else if (b.job) b.reset(); }
      if (turn && turn.tn === tn) { const res = turn.step(dt); if (res && !told && q.ph === 'p') { told = true; const as = q.seat[q.turn] ? {} : { as: q.turn }; act(res === 'done' ? { k: 'done', tn: q.tn, at: pack(wood.poses()), ...as } : { k: 'fell', tn: q.tn, by: turn.by, ...as }, q.turn); } }
      show(dt, q); if (turn && turn.ready) tell(dt);
      const F = drive ? null : d.follow(KEY), v = [];
      for (const s of IDX) {
        const h = hands[s], X = sit[s].H, id = W[s], [rx, rz] = ours(s, REST[0], REST[1]); if (s === mine.s && me) { /* mine: hand() has it */ } else if (id) { h.palm += dt; const f = d.follow(base + s), o = d.at(id, 0); if (f && f.id === id) { [h.x, h.z, h.h, h.L, h.shut, h.A] = f.v; hearTap(s, f.v[6], h); } if (o) { h.yaw = wrap(o.yaw - r.yaw); h.pitch = o.pitch; } }
        else if (drive) { const b = bots[s], on = q.ph === 'p' && q.turn === s && (b.job || b.busy), k = 1 - Math.exp(-dt * (on ? 30 : 6)), [tx, tz] = on ? toT(b.tip[0], b.tip[2]) : [rx, rz]; h.x += (tx - h.x) * k; h.z += (tz - h.z) * k; h.h += ((on ? b.tip[1] : REST[2]) - h.h) * k; h.L += ((on ? 0.7 : 0) - h.L) * (1 - Math.exp(-dt * 4)); h.shut = b.shut; h.palm += dt; gaze(s, dt); h.yaw = b.yaw; h.pitch = b.pitch; }
        else { h.palm += dt; if (F && F.v.length >= 33) { const w = F.v.slice(s * 8, s * 8 + 8); [h.x, h.z, h.h, h.L, h.shut, h.A] = w; h.yaw = SEATS[s].yaw + w[6]; h.pitch = w[7]; if (q.turn === s) hearTap(4, F.v[32], h); } }
        v.push(h.x, h.z, h.h, h.L, h.shut, h.A, wrap(h.yaw - SEATS[s].yaw), h.pitch); X.x = h.x; X.z = h.z; X.h = h.h; X.L = h.L; X.sh = 0; X.shut = h.shut; X.palm = h.palm; X.yaw = wrap(h.yaw + r.yaw); X.pitch = h.pitch; X.side = h.A; X.at = q.ph === 'p' && q.turn === s && h.L > 0.25;
      }
      if (drive) d.stream(KEY, [...v, tapN]);
      for (const s of IDX) strip[s].visible = vis && q.ph === 'p' && !rise && P.length > 0 && s === q.turn;
      const f = mine.f, my = me && f && f.on, on = my ? (f.press ? f.press.i : f.over && can.has(f.over.i) && wood && wood.laid < 0 ? f.over.i : -1) : -1; L.frame(V, on, my && f.press ? 0.35 : 1, high); { const y = wood && turn && wood.fly; L.place(my && y && y.ph !== 'up' ? wood.place() : null, y ? (wood.under() + 0) : 0, y ? y.yaw : 0); }
      // the bodies of those who aren't there, one made at a time
      const CC = cast(), here = P.length > 0 || (q.alone > 0 && t - q.alone < 25 && q.tn > 0), Q = P.length ? P : [0, 1, 2]; let made = false; for (const s of IDX) { let p = people.get(s); const want = W[s] || !here || !Q.includes(s) || (P.length === 0 && !p) ? null : CC[s]; if (p && p.c !== want) { p.w.dispose(); people.delete(s); p = null; } if (!p && want && !made && Tm > nextBody) { made = true; nextBody = Tm + 0.12; p = { c: want, w: new Walker(want, CAST_BY_ID[want].name, kit.group, { low: true, seed: 80 + s }) }; p.w.b.sit = 1; people.set(s, p); } if (p) { const o = { x: sit[s].x, y: sit[s].y, z: sit[s].z, yaw: sit[s].H.yaw, pitch: sit[s].H.pitch }; if (p.w.b.fresh) p.w.b.sit = 1; const e = kit.eye(); p.w.far(!kit.inside() || (e && Math.hypot(e.x - o.x, e.z - o.z) > (p.w.light ? 2.3 : 2.6))); p.w.move(dt, o, () => sit[s].y, sit[s].does); } }
      if (me && mine.s >= 0) me.how = words(q, mine.s);
    },
  };
  function hearTap(k, v, h) { if (Math.abs(v - Math.round(v)) > 1e-4 || v === heardTap[k]) return; const a = heardTap[k]; heardTap[k] = v; if (a !== undefined && v > 0) snd.tap(...houseT(h.x, h.z), v % 2 ? 1 : 0); }
  function houseT(x, z) { return house(...toW(x, z)); }
}
