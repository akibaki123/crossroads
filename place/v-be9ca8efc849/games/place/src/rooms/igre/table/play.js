// THE TABLE ALIVE in the house: whose hand is where (mine from my mouse, a friend's from the line, a bot's from the page that thinks for them), what a hand does, the eyes, the people the
// bots are. Everything that decides goes through door.act in one order (rule.js); only what moves is streamed: x, z, height, lean, shake, fingers, the die's face in them.
import { Walker } from '../../../people/walker.js';
import { CAST, CAST_BY_ID } from '../../../../../mau-mau/src/view/cast.js';
import { roomAt } from '../../../plan.js';
import { TABLE, SEATS, ours } from './seats.js';
import { HIT, Hand, HAND, under, nearest } from './hand.js';
import { Sitter } from './body.js';
import { Bot, headOf, lookAt, offLook, freeSpot } from './bot.js';
import { Things } from './view.js';
import { tableSounds } from './sound.js';
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => (v < a ? a : v > b ? b : v), PI = Math.PI;
const COL = ['#d8473e', '#3f82c8', '#e8b036', '#4fa85c'];
const FACES = { a: ['deda', 'seka', 'kum', 'zile'], b: ['profa', 'laki', 'gaga', 'sef'] }, ALL = [...FACES.a, ...FACES.b];   // who sits at 0..3 of a table while nobody plays as them
const GRIP = [0.039, 0.013];                                 // from the foot of a pawn, of the die, to where fingers hold it
// frame: the pit as a place in the house (pieces.js pitIn); at: its middle in the room; look: what else there is to look at, [x, y over the table, z] in the pit's frame
// id: which table; regulars: its bots sit there also when nobody plays
export function tableIn(kit, { id: tid, regulars = true, G, R, piece, frame, at: mid = [0, 0], look = [] }) {
  const r = frame || kit.room, D = G.pawns, NS = G.seats, S = () => kit.state()[tid], door = () => kit.door(), now = () => door().now(), base = `${kit.room.id}/${tid}`, snd = tableSounds({ snd: kit.snd, room: r }), KEY = base + 'bots';
  const sit = SEATS.map((q) => new Sitter(r, q.s)), T = new Things({ ...kit, room: r, sound0: snd.at }, G, piece, mid), hands = SEATS.map((q) => { const [x, z] = ours(q.s, 0.12, -0.4); return { x, z, h: HAND.UP, L: 0, sh: 0, shut: 0, face: 0, yaw: q.yaw, pitch: -0.3 }; });
  const uses = SEATS.map((q) => kit.uses.find((u) => u.id === base + q.s)); uses.forEach((u, s) => { u.does = () => sit[s].does; });
  let Tm = 0, me = null, first = 0; const mine = { s: -1, hand: new Hand(), held: -1, asked: 0, face: 0, ghost: new Map(), l: false };
  const who = () => { const o = Array(NS).fill(null); for (const p of door().people.values()) if (p.use && p.use.startsWith(base)) { const s = +p.use.slice(base.length); if (p.use.length === base.length + 1 && s >= 0 && s < NS) o[s] = p.id; } return o; };
  const act = (m, s) => door().act(base + (s ?? (mine.s >= 0 ? mine.s : 0)), m);
  // --- the bots: thought for by the first one who is in the room and awake
  const env = { look, G, R, S, t: now, act: (s, m) => door().act(base + s, { ...m, as: s }), rnd: Math.random, hands, watched: (s) => { const W = who(); for (let q = 0; q < NS; q++) if (W[q] && q !== s && offLook(headOf(q, hands[q].L), hands[q].yaw, hands[q].pitch, 0, 0, 0) < 0.62) return true; return false; } };
  const bots = SEATS.map((q) => new Bot(q.s, env)); let drive = false, clear = 0;
  const driver = () => { const d = door(); let b = null; for (const p of d.people.values()) { if (p.away) continue; const mineP = d.me && p.id === d.me.id, w = mineP ? kit.body(p.id) : null, o = mineP ? (w && w.b) : d.at(p.id, 0); if (!o) continue; const q = roomAt(kit.H, o.x, o.z); if (!q || q.id !== kit.room.id) continue; if (!b || (p.n ?? 0) < (b.n ?? 0)) b = p; } return b && d.me && b.id === d.me.id; };
  const people = new Map(); let nextBody = 0;
  const cast = () => { const used = new Set([...door().people.values()].map((p) => p.person)), out = [], mineF = FACES[tid] || FACES.a, free = CAST.map((c) => c.id).filter((c) => !used.has(c) && !ALL.includes(c)); if (tid === 'b') free.reverse(); for (let s = 0; s < NS; s++) out.push(used.has(mineF[s]) ? free.shift() || mineF[s] : mineF[s]); return out; };

  // what a hand of mine holds: at once here, whatever the line says a moment later
  const heldBy = (s) => (s === mine.s && me ? mine.held : S().held[s]);
  const holder = (i) => { if (mine.s >= 0 && mine.held === i) return mine.s; const s = S().held.indexOf(i); return s === mine.s ? -1 : s; };
  const things = () => { const s = S(), L = s.at.map((p, i) => (holder(i) >= 0 ? null : mine.ghost.get(i) || G.spots[p])); if (G.die) { const q = T.P[D]; L.push(holder(D) >= 0 || (q.way && q.way.roll) ? null : [s.die.x, s.die.z]); } return L; };
  const spotFor = (i, x, z) => { const s = S(), o = nearest(G.spots, x, z, (k) => G.may(i, k) && !s.at.some((p, j) => j !== i && p === k && G.own(j) === G.own(i))); return o < 0 ? s.at[i] : o; };
  const table = (h) => { const [x, z] = ours(mine.s, h.u, h.f); return [x, z]; };

  function open() { // he lets go
    const h = mine.hand, i = mine.held; if (i < 0) return; const [x, z] = table(h), s = S(); mine.held = -1;
    if (i < D) { const to = spotFor(i, x, z); mine.ghost.set(i, G.spots[to]); mine.gt = Tm; act({ k: 'put', to }); return; }
    const v = mine.face || s.die.v; if (h.thrown) { const [vx, vz] = ours(mine.s, h.vel[0], h.vel[1]), l = Math.hypot(vx, vz) || 1, k = Math.min(0.16, l * 0.12), p = freeSpot(G.spots, s.at, x + vx / l * k, z + vz / l * k); mine.ghost.set(D, p); mine.gt = Tm; act({ k: 'throw', x: p[0], z: p[1] }); mine.waitRoll = Tm; }
    else { const p = freeSpot(G.spots, s.at, x, z); mine.ghost.set(D, p); mine.gt = Tm; act({ k: 'set', v, x: p[0], z: p[1] }); }
  }
  // a palm lands: it sounds, what stands on the table jumps, whoever sits at it feels it
  const blows = []; let felt = 9, fk = 0;
  const land = (dt) => { felt += dt; for (let i = blows.length - 1; i >= 0; i--) { const [t, x, z, s] = blows[i]; if (Tm < t) continue; blows.splice(i, 1); snd.at('palm', x, z, 1); T.jump(x, z); felt = 0; fk = s === mine.s ? 1 : 0.7; for (let k = 0; k < NS; k++) { const id = who()[k], b = id ? kit.body(id) : people.get(k) && people.get(k).w; if (b && k !== s) b.b.jolt = Math.max(b.b.jolt || 0, 0.45); } } };
  // somebody ate it, the one who was caught or the one whose palm was wrong: the table enjoys it, the more the nearer home his pawns had come. after: s till the hand lands
  const parties = [], party = (q, w, after) => { const c = q.palm.ok ? q.palm.c : q.palm.s, near = Math.max(0, ...w.at.map((p, i) => (G.own(i) === c ? G.along(i, p) : 0))); parties.push({ at: Tm + after + 0.12, c, by: q.palm.ok ? q.palm.s : q.palm.c, size: 0.3 + 0.7 * near }); };
  const bodyOf = (k) => { const id = who()[k]; return id ? kit.body(id) : people.get(k) && people.get(k).w; };
  const enjoy = () => { for (let n = parties.length - 1; n >= 0; n--) { const E = parties[n]; if (Tm < E.at) continue; parties.splice(n, 1); const z = E.size, dur = 1.1 + 2.0 * z, L = bodyOf(E.c), h = L && L.b.k.hc; let late = 0; for (let k = 0; k < NS; k++) { const b = bodyOf(k); if (!b) continue; if (k === E.c) { b.b.mood = { t: dur + 0.8, mouth: z > 0.6 ? 'howl' : 'aw', lift: 0.3 }; sit[k].fun = { t: 0, dur: dur + 0.8, k: 'sink', size: z }; continue; } const bot = !who()[k]; b.b.mood = { t: dur, mouth: 'laugh', lift: 0.8 }; sit[k].fun = { t: -late, dur, k: 'laugh', size: k === E.by ? z * 0.6 : z, at: bot && k !== E.by && z > 0.42 && h ? h.clone() : null }; if (kit.snd && kit.snd() && (k !== E.by || z > 0.75)) kit.snd().laugh(b.b.x, b.b.z, b.actor.id, z * (k === E.by ? 0.5 : 1), late); late += 0.16; if (drive && bot) { bots[k].at = ['face', E.c]; bots[k].eyes = now() + dur; } } if (drive) for (const b of bots) b.pause = now() + 0.5 + 1.1 * z; if (E.c === mine.s) { sunk = 0; sz = z; } } };
  let sunk = 9, sz = 0;
  const play = {}; for (const { s } of SEATS) play[s] = {
    start(u) { mine.s = s; mine.held = -1; mine.hand.reset(); mine.ghost.clear(); me = u; mine.l = false; mine.seen = 0; act({ k: 'sit', s, name: door().me ? door().me.name : '' }); },
    // the mouse, before anybody is drawn
    hand(dt, i) {
      const h = mine.hand, ev = h.step(dt, i, mine.held >= 0, mine.held === D); if (ev === 'close' && mine.held < 0) { const [x, z] = table(h), j = under(things(), x, z); if (j >= 0) { mine.held = j; mine.face = 0; mine.asked = Tm; mine.ghost.delete(j); act({ k: 'take', i: j }); snd.at('take', x, z, 0.5); } } else if (ev === 'open') open();
      const H = hands[s], [x, z] = table(h); H.x = x; H.z = z; H.h = h.h + (mine.held >= 0 ? GRIP[mine.held === D ? 1 : 0] - 0.02 : 0); H.L = h.L; H.sh = h.sh; H.shut = i.l || mine.held >= 0 ? 1 : 0; H.palm = h.palm; H.face = mine.held === D ? mine.face : 0; H.yaw = SEATS[s].yaw - h.eyes.yaw; H.pitch = h.eyes.pitch;
      me.look = { yaw: wrap(H.yaw + r.yaw), pitch: H.pitch }; door().stream(base + s, [x, z, H.h, H.L, H.sh, H.shut, H.face]);
    },
    frame() { const e = mine.hand.eyes, [x, z] = ours(s, e.u, e.f), c = Math.cos(r.yaw), n = Math.sin(r.yaw), a = Math.tan(e.fov * PI / 360) * Math.max(0.92, 1.778 / (innerWidth / innerHeight)); mine.seen += 1; const q = fk * Math.exp(-felt * 13) * Math.cos(felt * 60); return { num: null, view: { x: r.x + x * c + z * n, y: r.y + TABLE.pit + e.y - 0.011 * q - 0.045 * sz * Math.min(1, sunk * 5) * Math.max(0, 1 - sunk / 2.6), z: r.z - x * n + z * c, yaw: wrap(SEATS[s].yaw + r.yaw - e.yaw), pitch: e.pitch - 0.011 * q, fov: Math.atan(a) * 360 / PI, roll: 0 } }; },
    key(code) { if (code !== 'KeyE') return; const h = mine.hand; if (mine.held === D) { mine.face = ((mine.face || S().die.v) % 6) + 1; snd.at('take', ...table(h), 0.3); return; } if (mine.held >= 0 || h.palm < 0.5) return; const [x, z] = table(h), i = under(things(), x, z, 0.045); h.slam(); act({ k: 'slam', i, x: Math.round(x * 1e3) / 1e3, z: Math.round(z * 1e3) / 1e3 }); blows.push([Tm + HIT, x, z, s]); },
    end() { if (mine.held >= 0) { mine.hand.vel = [0, 0]; mine.hand.turns.length = 0; open(); } act({ k: 'gone', s }); me.look = null; me = null; mine.s = -1; mine.ghost.clear(); door().stream(base + s, [0, 0, 0, 0, 0, 0, 0]); },
  };
  // the words under his picture: what the buttons do, for as long as he needs it
  function words(s) {
    const q = S(), h = mine.hand; if (mine.held === D) return 'b_die'; if (q.ph === 'o') return ''; if (R.owed(q, s, now()).length) return 'b_owed'; if (q.turn === s) return q.ph === 't' ? 'b_throw' : 'b_move'; return mine.seen < 60 * 40 ? 'b_hand' : ''; void h;
  }

  // at a game's end: who won, and what nobody caught, with names, on the TV
  const SAY = { own: (d) => `${d > 0 ? '+' : ''}${d} ${Math.abs(d) === 1 ? 'polje' : 'polja'}`, other: () => 'pomerio tuđu figuru', die: () => 'okrenuo kocku', twice: () => 'bacio preko reda' }, nameOf = (s, n) => n || (people.get(s) ? CAST_BY_ID[people.get(s).c].name : '');
  function credits() { const q = S(); if (!q || !q.over) return null; const s = q.over.s; return { head: 'NIJE PRIMEĆENO', right: `${nameOf(s, q.over.n)} · KUĆI`, none: 'ništa', rows: q.log.map((l) => [nameOf(l.s, l.n), (SAY[l.p] || SAY.other)(l.d), COL[l.s]]) }; }
  return {
    see() { for (const [i, p] of people) p.w.see(kit.sees(sit[i].x, sit[i].z, 0.9)); },   // (whose bodies are where the eyes look: house.js draw)
    play, mine, credits, bots, hands, sit, things: T, who, people, get drives() { return drive; },
    on(name, m, id, t, was) {
      const q = S(), my = door().me && id === door().me.id && m.as == null, w = JSON.parse(was)[tid], s = m.as ?? w.seat.findIndex((x) => x && x.id === id);
      if (my && m.k === 'take' && mine.held === m.i && q.held[mine.s] !== m.i) { mine.held = -1; }                                     // (somebody was quicker: the fingers close on nothing)
      if (my && (m.k === 'put' || m.k === 'throw' || m.k === 'set')) mine.ghost.clear();
      if (m.k === 'throw' && s >= 0 && w.held[s] === D && q.held[s] < 0) T.roll(D, q.die.x, q.die.z, (t * 7) % 6.28);
      if (m.k === 'set' && s >= 0 && w.held[s] === D) T.P[D].v = q.die.v;
      if (m.k === 'slam' && s >= 0) { if (my) T.wait = Math.max(0, HIT - mine.hand.palm); if (!my && s !== mine.s) { const p = drive && !q.seat[s] ? Math.min(HIT, bots[s].palm) : 0; hands[s].palm = p; T.wait = HIT - p; if (m.x != null) blows.push([Tm + HIT - p, +m.x || 0, +m.z || 0, s]); } if (q.palm && q.palm.t === t) party(q, w, blows.length ? Math.max(0, blows[blows.length - 1][0] - Tm) : 0);  }
      if (drive) for (const i in q.bad) if (!w.bad[i] || w.bad[i].s !== q.bad[i].s || (i !== 'd' && w.at[i] !== q.at[i])) for (const b of bots) if (!q.seat[b.s]) b.sin(i === 'd' ? D : +i, q.bad[i].s);
    },
    frame(dt) {
      Tm += dt; const q = S(), d = door(), W = who(), t = now(); if (!q || !d) return; if (mine.held >= 0 && Tm - mine.asked > 1.2 && q.held[mine.s] !== mine.held) mine.held = -1; if (mine.ghost.size && Tm - mine.gt > 1.5) mine.ghost.clear();
      land(dt); enjoy(); sunk += dt; T.turnOf(q.ph === 'o' || !(regulars || W.some(Boolean)) ? -1 : q.turn, dt);
      if ((first -= dt) <= 0) { first = 0.5; const was = drive; drive = !!driver(); if (drive && !was) for (const b of bots) { b.reset(); const f = d.follow(KEY); if (f && f.v.length >= (b.s + 1) * 9) { [b.x, b.z, b.h] = f.v.slice(b.s * 9, b.s * 9 + 3); } } }
      if (drive) {
        if ((clear -= dt) <= 0) { clear = 1; for (let s = 0; s < NS; s++) { if (q.seat[s] && !d.people.has(q.seat[s].id)) act({ k: 'gone', s, id: q.seat[s].id }, s); else if (q.held[s] >= 0 && t - q.ht[s] > 31) act({ k: 'let', s }, s); } if (q.ph === 'o' && t - q.t > 16) act({ k: 'new', n: q.n }, 0); }
        const awake = regulars || W.some(Boolean), v = []; for (const b of bots) { if (!q.seat[b.s] && !W[b.s] && awake) b.step(dt); else if (b.job) b.reset(); v.push(b.x, b.z, b.h, b.L, b.sh, b.shut, b.hold === D ? b.face * (b.face !== q.die.v ? 1 : 0) : 0, wrap(b.yaw - SEATS[b.s].yaw), b.pitch); } d.stream(KEY, v.slice(0, 36));
      }
      const F = drive ? null : d.follow(KEY);
      for (let s = 0; s < NS; s++) {
        const H = hands[s], X = sit[s].H, id = W[s]; if (s === mine.s && me) { /* mine: hand() has it */ }
        else if (id) { H.palm = (H.palm ?? 9) + dt; const f = d.follow(base + s), o = d.at(id, 0); if (f && f.id === id) [H.x, H.z, H.h, H.L, H.sh, H.shut, H.face] = f.v; if (o) { H.yaw = wrap(o.yaw - r.yaw); H.pitch = o.pitch; } H.face = Math.round(H.face || 0); }
        else { const b = bots[s]; if (drive) { H.x = b.x; H.z = b.z; H.h = b.h; H.L = b.L; H.sh = b.sh; H.shut = b.shut; H.face = b.hold === D && b.sh < 0.1 && b.face !== q.die.v && b.job ? b.face : 0; H.yaw = b.yaw; H.pitch = b.pitch; H.palm = b.palm; } else { H.palm = (H.palm ?? 9) + dt; if (F && F.v.length >= (s + 1) * 9) { const v = F.v.slice(s * 9, s * 9 + 9); [H.x, H.z, H.h, H.L, H.sh, H.shut, H.face] = v; H.face = Math.round(H.face); H.yaw = SEATS[s].yaw + v[7]; H.pitch = v[8]; } } }
        X.x = H.x; X.z = H.z; X.h = H.h; X.L = H.L; X.sh = H.sh; X.shut = heldBy(s) >= 0 ? 1 : H.shut; X.palm = H.palm ?? 9; X.yaw = wrap(H.yaw + r.yaw); X.pitch = H.pitch;
      }
      const hand = (s) => ({ x: hands[s].x, z: hands[s].z, foot: Math.max(0, hands[s].h - GRIP[heldBy(s) === D ? 1 : 0] + 0.004), sh: hands[s].sh, yaw: hands[s].yaw, face: hands[s].face }); hand.holder = holder; T.frame(dt, Tm, q, hand, mine.ghost);
      // the bots' own bodies, one made at a time; whoever plays as one of them has somebody else in the bot's place
      const C = cast(), here = regulars || W.some(Boolean) || (q.alone > 0 && t - q.alone < 25); let made = false; for (let s = 0; s < NS; s++) { let p = people.get(s); const want = W[s] || !here ? null : C[s]; if (p && p.c !== want) { p.w.dispose(); people.delete(s); p = null; } if (!p && want && !made && Tm > nextBody) { made = true; nextBody = Tm + 0.12; p = { c: want, w: new Walker(want, CAST_BY_ID[want].name, kit.group, { low: true, seed: 60 + s }) }; p.w.b.sit = 1; people.set(s, p); } if (p) { const o = { x: sit[s].x, y: sit[s].y, z: sit[s].z, yaw: sit[s].H.yaw, pitch: sit[s].H.pitch }; if (p.w.b.fresh) p.w.b.sit = 1; { const e = kit.eye(); p.w.far(!kit.inside() || (e && Math.hypot(e.x - o.x, e.z - o.z) > (p.w.light ? 2.3 : 2.6))); } p.w.move(dt, o, () => sit[s].y, sit[s].does); } }
      if (me && mine.s >= 0) { // for my eyes alone
        const s = mine.s, i = mine.held, roll = T.P[D] && T.P[D].way && T.P[D].way.roll; me.how = words(s); if (!roll) for (const [p, to] of R.ring(q, s)) if (i < 0 || i === p) { const c = G.spots[to]; T.ring(c[0], c[1], 0.0255, 0xfff2c8, 0.5); }
        for (const p of R.owed(q, s, t)) if (i < 0 || i === p) { const c = i === p ? G.spots[G.yardOf(q.at.map((v, k) => (k === p ? -1 : v)), G.own(p))] : G.spots[q.at[p]]; T.ring(c[0], c[1], 0.027, 0xff6a4a, 0.62); }
        if (q.turn === s && q.ph === 't' && i < 0 && !roll && G.die) T.ring(q.die.x, q.die.z, 0.023, 0xfff2c8, 0.5);
        if (i >= 0 && i < D) { const c = G.spots[spotFor(i, hands[s].x, hands[s].z)]; T.ring(c[0], c[1], 0.0165, 0x140c06, 0.7); }                      // (where it would stand now)
        else if (i < 0) { const L = things(), u = under(L, hands[s].x, hands[s].z); if (u >= 0) T.ring(L[u][0], L[u][1], u === D ? 0.0195 : 0.0185, 0xffffff, 0.5); }  // (what his fingers would close on)
      }
    },
  };
}
