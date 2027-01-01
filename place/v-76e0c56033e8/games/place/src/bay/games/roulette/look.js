// The main roulette as it is seen and played: chips on the cloth, the round (bets, the throw, the call, the rake, the pay), his eyes, the boards. What falls is rules.js, how the ball gets there run.js (roulette-kit).
import { rest } from '../../core/breath.js';
import * as THREE from 'three';
import { spring } from '../../core/spring.js';
import { Many } from '../../core/many.js';
import { BETS, ORDER, colorOf, payOf, split } from '../roulette-kit/rules.js';
import { stuffMat, weld, piece, box, rod, ball, spun, canvas, texOf } from '../roulette-kit/stuff.js';
import { makeWheel, bowl } from '../roulette-kit/wheel.js';
import { makeCloth } from '../roulette-kit/cloth.js';
import { makeChips, inChips, inStack } from '../roulette-kit/chips.js';
import { folkBets } from '../roulette-kit/folk.js';
import { makeHand } from '../roulette-kit/hand.js';
import { makeRake } from '../roulette-kit/rake.js';
import { createMan } from '../reddoor/man.js';
import { makeClock, lineX, quadXZ } from '../clock-kit/index.js';
import { body, BOARDS, BOARD, CLOTHS, STANDS, LIFT, RACK, SEATS, SLOT, TOP, WHEEL, sideOf, trayOf } from './table.js';
// the players' colours by chair (clear ones), the house's people's (faded ones)
const MINE = ['#e0342c', '#2f7de0', '#f0b81c', '#27a85a', '#9a4fd6', '#f07a1e', '#17b3b3', '#e65aa0', '#7cc22a'], FOLK = ['#7a4a44', '#4a5a70', '#8a7548', '#4a6a54', '#64506e', '#80604a', '#4a6a6a', '#7a5566', '#66704a'];
const colOf = (seat) => MINE[(seat + (seat > 8 ? 4 : 0)) % 9], folkCol = (seat) => FOLK[(seat + (seat > 8 ? 4 : 0)) % 9], NEAR = (a, b) => { const d = Math.abs(ORDER.indexOf(a) - ORDER.indexOf(b)); return d === 1 || d === 36; };
const ease = (u) => u * u * (3 - 2 * u), WORD = { red: ['crveno', 'red'], black: ['crno', 'black'], green: ['zeleno', 'green'] };

const RAKE = 2.1;   // how long a croupier's rake is
export async function build(ctx) {
  const G = ctx.socket, S = ctx.stage, at = ctx.at, w2 = ctx.w, mat = stuffMat(ctx.renderer), own = [], add = (m) => { own.push(m); G.add(m); return m; };
  const wheel = makeWheel({ R: WHEEL, renderer: ctx.renderer, mat }); wheel.group.position.y = TOP + LIFT; G.add(wheel.group);
  await rest();
  const st = body(); for (const g of bowl(WHEEL, wheel.L)) { g.translate(0, TOP + LIFT, 0); st.push(g); } add(new THREE.Mesh(weld(st), mat)).receiveShadow = true;
  await rest();
  const cloth = makeCloth({ cloths: CLOTHS, renderer: ctx.renderer, px: ctx.quality ? 470 : 300, words: { even: w2(['PAR', 'EVEN']), odd: w2(['NEPAR', 'ODD']) } }); G.add(cloth.mesh, cloth.lights);
  await rest();
  const chips = makeChips({ renderer: ctx.renderer }); chips.floor = CLOTHS[0].y; G.add(chips.mesh, chips.shade); const Y = CLOTHS[0].y + 0.001;
  // the loose things in one draw: the ball, two rakes (a stick, a head), two markers
  await rest();
  const geo = [piece(ball(wheel.ballR, 14, 10), '#fbf4e4', 'ivory'), piece(rod(0.014, RAKE, 8).translate(0, RAKE / 2, 0).rotateX(Math.PI / 2), '#8a4a20', 'polish'), weld([piece(box(0.86, 0.045, 0.016), '#5a2411', 'polish', 0, 0.026, 0), piece(box(0.86, 0.008, 0.02), '#d8a03c', 'brass', 0, 0.05, 0), piece(rod(0.02, 0.03, 8), '#d8a03c', 'brass', 0, 0.062, 0)]), piece(spun([[0, 0.12], [0.018, 0.115], [0.022, 0.1], [0.012, 0.085], [0.014, 0.05], [0.03, 0.03], [0.052, 0.012], [0.054, 0]], 16), '#f0c860', 'brass')];
  let nv = 0; for (const g of geo) nv += g.attributes.position.count; const bits = add(new Many(7, nv, 0, mat)); bits.frustumCulled = false; bits.sortObjects = false; bits.perObjectFrustumCulled = false; const gid = geo.map((g) => { const i = bits.addGeometry(g); g.dispose(); return i; }), it = [0, 1, 1, 2, 2, 3, 3].map((k) => bits.addInstance(gid[k])), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), V = new THREE.Vector3(), Z1 = new THREE.Vector3(0, 0, 1), I0 = new THREE.Quaternion();
  // the boards
  const bc = canvas(1024, Math.round(1024 * BOARD)), bx = bc.getContext('2d'), bt = texOf(bc, ctx.renderer), BH = bc.height, bp = [], bu = [], bi = []; BOARDS.forEach(([x, y, z, w, turn, tilt], i) => { const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(tilt, turn, 0)).setPosition(x, y, z), h = w * BOARD; for (const [a, b] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) { V.set(a * w / 2, b * h / 2, 0).applyMatrix4(m); bp.push(V.x, V.y, V.z); bu.push((a + 1) / 2, (b + 1) / 2); } bi.push(i * 4, i * 4 + 2, i * 4 + 1, i * 4 + 2, i * 4 + 3, i * 4 + 1); });
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(bu, 2)); g.setIndex(bi); add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: bt, toneMapped: false }))); }
  let last = [], said = ''; function board(low, hot) { // the number that fell, the twelve before it, one line under them
    const k = JSON.stringify([last, low, hot]); if (k === said) return; said = k; const x = bx, INK = { red: '#c8202a', black: '#0c0a0a', green: '#12804a' }; x.fillStyle = '#1d0c07'; x.fillRect(0, 0, 1024, BH); x.textAlign = 'center'; x.textBaseline = 'middle';
    const field = (n, X, y, w, h, size) => { x.fillStyle = INK[colorOf(n)]; x.fillRect(X, y, w, h); x.strokeStyle = '#b98a3a'; x.lineWidth = 3; x.strokeRect(X, y, w, h); x.fillStyle = '#fbeecb'; x.font = `bold ${size}px Georgia, serif`; x.fillText(String(n), X + w / 2, y + h / 2 + size * 0.04); };
    if (last.length) field(last[0], 16, 14, 226, 190, 168); if (hot && last.length) { x.strokeStyle = '#ffd36a'; x.lineWidth = 12; x.strokeRect(16, 14, 226, 190); } for (let i = 1; i < Math.min(13, last.length); i++) field(last[i], 256 + ((i - 1) % 6) * 126, i < 7 ? 14 : 112, 118, 92, 74);
    x.fillStyle = '#ffcf6a'; const big = last.length ? 142 : 150; x.font = `bold ${big}px Georgia, serif`; const wd = x.measureText(low).width; x.save(); x.translate(512, last.length ? BH - 78 : BH / 2); x.scale(Math.min(1, 960 / wd), 1); x.fillText(low, 0, 0); x.restore(); bt.needsUpdate = true; }

  // ---- chips lying on the cloth. A bet here: { seat, who, on: 'a:s17', n, folk }
  let shown = [], folk = [], folkK = -1, opened = 0, betsWas = null, shut = false, mood = 'idle', piles = new Map(), flights = [], trays = [], side = null, T = 0, glow = 0, winAt = null, mark = [0, 0], markAt = [null, null], callAt = 0;
  const all = () => shown.concat(folk.filter((b) => b.on_)), where = (on) => { const [c, k] = split(on), [x, z] = cloth.spot(c, k); return [x, z, c]; }, big = () => ctx.machine();
  function lay(list) { // the piles as they are: mine on top of everybody's
    for (const p of piles.values()) chips.drop(p); piles = new Map(); const by = new Map(); for (const b of list) { if (!by.has(b.on)) by.set(b.on, []); by.get(b.on).push(b); }
    for (const [on, L] of by) { L.sort((a, b) => (a.who === ctx.me) - (b.who === ctx.me) || (a.folk ? 0 : 1) - (b.folk ? 0 : 1)); const [x, z] = where(on), k = L.flatMap((b) => inChips(b.n, L.length > 3 ? 3 : 7).map((v) => [v, b.folk ? folkCol(b.seat) : colOf(b.seat)])), p = chips.add(x, Y, z, k.slice(-10)); p.on = on; piles.set(on, p); } }
  const from = (seat) => { const [x, z] = SEATS[seat], [a, b] = trayOf(seat); return [a + (x - a) * 0.2, b + (z - b) * 0.2]; };
  function changed(now, was) { // what is new flies in from its owner (mine drops from the pointer); what is gone is gone
    for (const f of flights) { chips.drop(f.p); f.dead = true; } flights = []; const old = new Map(was.map((b) => [b.seat + '|' + b.on, b.n])), less = []; for (const b of now) { const n = b.n - (old.get(b.seat + '|' + b.on) || 0); if (n > 0 && flights.length < 24) { const [x, z] = where(b.on), me = b.who === ctx.me, [x0, z0] = me ? [x, z] : from(b.seat), under = piles.get(b.on), y1 = Y + (under ? under.k.length : 0) * chips.h, p = chips.add(x0, y1, z0, inChips(n, 4).map((v) => [v, b.folk ? folkCol(b.seat) : colOf(b.seat)])), f = { p }; flights.push(f); S.go(me ? 0.11 : 0.34, (u) => { const e = me ? u * u : ease(u); p.x = x0 + (x - x0) * e; p.z = z0 + (z - z0) * e; p.y = me ? y1 + 0.16 * (1 - e) : Math.max(Y, y1) * u + Y * (1 - u) + Math.sin(u * Math.PI) * 0.05; chips.touch(); }).then(() => { if (f.dead) return; chips.drop(p); flights.splice(flights.indexOf(f), 1); lay(all()); }); if (b.n > n) less.push({ ...b, n: b.n - n }); } else less.push(b); }
    lay(less); if (flights.length) ctx.sound('bet', at); }
  const pts = (on) => { const [x, z] = where(on); return [x, z]; };

  // ---- his chips and what he does with them (roulette-kit/hand.js): a row at the table's front edge, as near to his chair as his eyes see it
  const seatOf = () => Math.max(0, big().seats.indexOf(ctx.me)), open = () => !shut && ctx.mine(), midOf = () => { const q = side ? 1 : -1, [x, z] = SEATS[seatOf()]; return q * (z > 1 ? Math.min(3.35, Math.max(2.35, Math.abs(x))) : 2.75); };
  const hand = makeHand(ctx, { group: G, chips, cloth, cols: colOf, y: TOP + 0.002, r: 0.062, size: 0.19, at: (i) => [midOf() + (i - 2.75) * 0.147, 1.128], tag: (on) => BETS[split(on)[1]].pays + ' : 1', most: 5000, look: () => ({ open: open(), seat: seatOf(), id: side, piles, mine: shown.filter((b) => b.who === ctx.me) }) });
  // the clock of the round (../clock-kit/): along the near edge of his cloth, the seconds left of his money
  const clk = makeClock(ctx, { group: G, full: 18, h: 0.21, place: () => { const C = CLOTHS[side || 0], x0 = C.dir > 0 ? C.x - C.cu - 0.075 : C.x - 13 * C.cu - 0.075, x1 = x0 + 14 * C.cu + 0.15, m = midOf(); return { band: lineX(Math.max(x0, m - 0.8), Math.min(x1, m + 0.8), TOP + 0.009, 1.017), cloth: [quadXZ(x0, -1.015, x1, 1.045, TOP + 0.0052)], num: [m - 0.9, TOP + 0.02, 1.16], home: [m, TOP + 0.02, 1.128] }; } });

  // ---- his eyes: over his cloth, over the wheel, near the ball
  const [ax, ay, az] = at, eye = { at: [0, 0, 0], look: [0, 0, 0], sway: 0.35 }, cur = new Float32Array(6), vel = new Float32Array(6); let seen = 'cloth', fresh = true;
  const VIEW = { cloth: (s) => { const q = s ? 1 : -1; return [q * 2.72, 3.02, 1.34, q * 2.72, 0.98, 0.3]; }, wheel: () => [0.12, 3.0, 1.5, 0.02, 1.02, 0.24], ball: () => { const b = wheel.ball; return [b.x * 0.4, 2.3, b.z * 0.4 + 0.92, b.x * 0.6, 1.05, b.z * 0.6 + 0.14]; } };
  function eyes(dt) { const to = VIEW[seen](side); if (fresh) { cur.set(to); vel.fill(0); fresh = false; } const k = seen === 'ball' ? 3 : 3.6; spring(cur, vel, to, k, dt, 6); eye.at[0] = ax + cur[0]; eye.at[1] = ay + cur[1]; eye.at[2] = az + cur[2]; eye.look[0] = ax + cur[3]; eye.look[1] = ay + cur[4]; eye.look[2] = az + cur[5]; }

  // ---- the croupiers' work
  // two of them, one behind each cloth, each with a rake in his fist (roulette-kit/rake.js)
  const men = await Promise.all([0, 1].map((s) => { const q = s ? 1 : -1; return createMan(G, S, 'roulette' + (s + 1), { home: [q * STANDS[0], 0, STANDS[1]], top: TOP, bend: 0.85, side: q }); }));
  const rakes = men.map((man, s) => { const q = s ? 1 : -1; return makeRake({ stage: S, chips, top: Y + 0.003, L: RAKE, wide: 0.86, side: q, man, from: q * STANDS[0], to: q * 2.72, slot: SLOT[s], end: [q * 2.02, -0.97], back: 0.8, held: true, rest: { at: [q * 3.08, Y + 0.003, -1.03], up: [0, 1, 0] }, lanes: [2.0, 3.0, 4.0].map((x) => q * x), half: 0.5 }); });
  const sweep = (s, lost, kept) => rakes[s].sweep(lost, kept, () => ctx.sound('roulette_rake', at));   // the losers down the slit, round the chips that stay
  // no more bets: a flat hand goes over the cloth; then he watches the ball
  async function nomore(s) { const q = s ? 1 : -1, m = men[s]; m.look(q * 2.4, TOP, 0); m.hold(-q); await m.to(-q, q * 1.95, TOP + 0.13, -1.12, 0.4); await m.to(-q, q * 2.75, TOP + 0.13, -1.05, 0.7, 0.02); m.D.H[-q].idle = 1; m.look(0, TOP, 0); }
  async function payOut(s, W) { // a stack from the rack to each bet that won, then both to whoever laid it
    const out = []; await Promise.all(W.map(async (b, i) => { await S.wait(i * 0.13); const [x, z] = pts(b.on), gain = payOf(b.on, b.n, winAt) - b.n, c = b.folk ? folkCol(b.seat) : colOf(b.seat), L = inStack(gain), dx = s ? 0.1 : -0.1, a = chips.add(RACK[s][0], Y, RACK[s][1], L.map((v) => [v, c])); out.push([a, b]); ctx.sound('roulette_pay', at); await S.go(0.42, (u) => { const e = ease(u); a.x = RACK[s][0] + (x + dx - RACK[s][0]) * e; a.z = RACK[s][1] + (z - RACK[s][1]) * e; a.y = Y + Math.sin(u * Math.PI) * 0.14; chips.touch(); }); }));
    if (!out.length) return; await S.wait(0.55); const stake = [...piles.values()].filter((p) => W.some((b) => b.on === p.on)); const go = out.map(([p, b]) => [p, b.seat]); for (const p of stake) go.push([p, W.find((b) => b.on === p.on).seat]); const n = {}; await S.go(0.55, (u) => { const e = ease(u); for (const g of go) { const [p, seat] = g; if (!g[2]) { const k = n[seat] = (n[seat] ?? -1) + 1, me = ctx.mine() && seat === seatOf(), [tx, tz] = me ? hand.home(k) : trayOf(seat), end = Math.abs(SEATS[seat][0]) > 5; g[3] = me; g[2] = me ? [p.x, p.z, tx, tz, 0] : [p.x, p.z, tx + (end ? 0 : ((k % 5) - 2) * 0.1), tz + (end ? ((k % 5) - 2) * 0.1 : 0), Math.floor(k / 5)]; if (g[2][4]) p.k = []; } const [x0, z0, x1, z1] = g[2]; p.x = x0 + (x1 - x0) * e; p.z = z0 + (z1 - z0) * e; p.y = Y + Math.sin(u * Math.PI) * 0.1; } chips.touch(); }); for (const [p, , , me] of go) { p.on = null; if (me) chips.drop(p); else trays.push(p); } }

  const V0 = {
    auto: { at: () => [midOf() + 1.09, TOP + 0.09, 1.14], rx: -0.95, w: 0.34, h: 0.2, d: 0.03, shown: () => ctx.mine(), skin: { body: '#5a2411', rim: '#d8a03c', face: '#1d0c07', ink: '#ffcf6a', on: '#ffb52e' } },   // (AUTO, core/auto.js: at the right end of his chips)
    hand, get cam() { return eye; }, get shut() { return shut; }, go: () => hand.go(), wheel: (d) => hand.wheel(d), point: (ray, type) => (type === 'pointerdown' && clk.tap(ray) ? {} : hand.point(ray, type)),
    key(code) { if (code === 'KeyV') { side = 1 - side; hand.over(null); return true; } return hand.key(code); },   // (V: the other cloth)
    async play(show, who, p) {
      const real = (p.bets || []).map((b) => ({ ...b })), mine = real.filter((b) => b.who === ctx.me), house = folk.filter((b) => b.on_), list = real.concat(house), win = show.win; shut = true; mood = 'spin'; hand.closed(mine); for (const f of flights) { f.dead = true; chips.drop(f.p); } flights = []; shown = real; lay(list); for (const t of trays) chips.drop(t); trays = []; winAt = null; callAt = 0; markAt = [null, null];
      wheel.aim(show.seed, win, !!show.back); wheel.start(); nomore(0); nomore(1); ctx.sound('roulette_push', at); const run = wheel.run; for (const [t, hard, kind] of run.hits) S.wait(wheel.THROW + t).then(() => { if (!S.fast) ctx.sound(kind === 'stop' ? 'roulette_stop' : kind === 'pocket' || kind === 'floor' ? 'roulette_hop' : 'roulette_wood', at, { vol: Math.min(1, hard) }); });
      await S.wait(wheel.THROW); ctx.sound('roulette_ball', at); await S.wait(Math.max(0, run.drop - 2.7)); seen = 'wheel'; ctx.look(0.6); await S.wait(run.rest - Math.max(0, run.drop - 2.7) - 0.9); seen = 'ball'; await S.wait(0.95);
      // it lies: the call, the board, the lamp under it
      winAt = win; callAt = T; mood = 'call'; last = [win, ...(p.state.last || []).slice(1)]; board(`${win}  ${w2(WORD[colorOf(win)]).toUpperCase()}`, true); ctx.sound('roulette_call', at); const stake = {}, won = {}; for (const b of list) { stake[b.seat] = (stake[b.seat] || 0) + b.n; const q = payOf(b.on, b.n, win); if (q) won[b.seat] = (won[b.seat] || 0) + q; }
      const seats = [...new Set(real.map((b) => b.seat))], best = Math.max(0, ...seats.map((s) => (won[s] || 0) / stake[s])), lucky = real.some((b) => b.n >= 1 && BETS[split(b.on)[1]].pays >= 17 && BETS[split(b.on)[1]].nums.includes(win)), close = real.some((b) => /:s/.test(b.on) && NEAR(+b.on.slice(3), win)), fl = house.some((b) => BETS[split(b.on)[1]].pays >= 17 && payOf(b.on, 1, win));
      if (best >= 9) ctx.cheer(1); else if (lucky || best >= 2.5) ctx.cheer(0.65); else if (best > 1) ctx.cheer(0.35); else if (seats.length) ctx.groan(close ? 0.7 : 0.4); else if (fl) ctx.cheer(0.4); else if (house.length) ctx.groan(0.3);
      const got = won[mine.length ? mine[0].seat : -1] || 0, put = mine.reduce((s, b) => s + b.n, 0); await S.wait(got >= put * 9 && got ? 2.4 : 1.5); seen = 'cloth';
      // the marker on the number, the losers down the slit, the winners paid
      mood = 'pay'; for (const s of [0, 1]) markAt[s] = CLOTHS[s].id + ':s' + win; await S.wait(0.45); await Promise.all([0, 1].map(async (s) => { const id = CLOTHS[s].id, W = list.filter((b) => split(b.on)[0] === id && payOf(b.on, b.n, win)), on = new Set(W.map((b) => b.on)), here = [...piles.values()].filter((q) => split(q.on)[0] === id), lost = here.filter((q) => !on.has(q.on)); if (lost.length) await sweep(s, lost, here.filter((q) => on.has(q.on))); if (W.length) await payOut(s, W); }));
      if (got) { hand.won(got); ctx.sound(got >= put * 9 ? 'roulette_big' : 'roulette_win', at); await S.wait(got >= put * 9 ? 1.2 : 0.35); } if (S.fast) seen = 'cloth'; for (const q of piles.values()) if (!trays.includes(q)) chips.drop(q); piles = new Map(); newRound(); },
    clk,
    frame(dt) {
      T += dt; const M = big(), now = ctx.now(); const s = seatOf(), here = ctx.mine(); if (here) { if (side === null) { side = sideOf(s); fresh = true; } } else if (side !== null) { side = null; hand.over(null); }
      { const near = ctx.camera.position.distanceTo(P.set(...at)) < 30; for (const q of [0, 1]) { rakes[q].frame(dt); men[q].frame(dt, near); } } wheel.frame(dt); if (!shut) wheel.think(M.state.seed || 1);
      if (!shut) { // bets lie open: the players' as the keeper has them, the house's people's as they make up their minds
        if (folkK !== M.state.k && ctx.sitters) { folkK = M.state.k; folk = folkBets(folkK, ctx.sitters().filter((q) => !M.seats[q]), 15).map((b) => ({ ...b, on: CLOTHS[sideOf(b.seat)].id + ':' + b.on, folk: true, on_: false })); opened = now; }
        let ch = false; for (const b of folk) if (!b.on_ && now - opened > b.at) { b.on_ = true; ch = true; } for (const b of folk) if (b.on_ && M.seats[b.seat]) { b.on_ = false; b.at = 1e9; ch = true; }   // (a player took that chair)
        if (ch || M.bets !== betsWas) { const was = shown.concat(folk.filter((b) => b.on_ && b.lies)); betsWas = M.bets; shown = M.bets.map((b) => ({ ...b })); const next = all(), a = JSON.stringify(was.map((b) => [b.seat, b.on, b.n])), b = JSON.stringify(next.map((b) => [b.seat, b.on, b.n])); for (const q of folk) q.lies = q.on_; if (a !== b) changed(next, was); if (M.bets.length || ch) markAt = [null, null]; }
        board(w2(['ULOZITE', 'PLACE YOUR BETS']), false);
      } else if (mood === 'spin') board(w2(['NEMA VIŠE ULOGA', 'NO MORE BETS']), false);
      // the lights: under the pointer everything it covers; the number that fell
      const F = [], pul = 0.5 + 0.5 * Math.sin(T * 6); const hover = hand.hover; if (hover) { const [c, k] = split(hover), b = BETS[k]; for (const n of b.nums) F.push([c, 's' + n, 0.24, 0.17, 0.05]); if (b.box) F.push([c, k, 0.3, 0.22, 0.07]); } if (winAt !== null && (mood === 'pay' || mood === 'call')) for (const c of CLOTHS) { const v = Math.round((0.18 + 0.3 * pul) * 20) / 20; F.push([c.id, 's' + winAt, v, v * 0.75, v * 0.25]); } cloth.light(F);
      const L = here ? shown.filter((b) => b.who === ctx.me) : shown, cov = new Set(L.flatMap((b) => { const q = BETS[split(b.on)[1]].nums; return q; })); wheel.lit((n) => (winAt === n && wheel.t !== null ? 0.9 + 0.9 * Math.round(pul * 8) / 8 : cov.has(n) && (shut || L.length) ? 0.75 : 0));
      // the loose things
      const b = wheel.ball, k = wheel.seen ? wheel.lift : 0; bits.setMatrixAt(it[0], M4.compose(P.set(b.x, TOP + LIFT + b.y, b.z), I0, V.setScalar(Math.max(1e-4, k))));
      for (const q of [0, 1]) { bits.setMatrixAt(it[1 + q], rakes[q].stick); bits.setMatrixAt(it[3 + q], rakes[q].head);
        const on = markAt[q]; mark[q] += ((on ? 1 : 0) - mark[q]) * (1 - Math.exp(-dt * 9)); const top = on && piles.get(on), idle = [RACK[q][0] + (q ? 0.86 : -0.86), Y, -1.08], to = on ? pts(on) : null; if (to) V0.mk[q] = [to[0], top ? Y + top.k.length * chips.h : Y, to[1]]; const e = mark[q], t = V0.mk[q] || idle; bits.setMatrixAt(it[5 + q], M4.compose(P.set(idle[0] + (t[0] - idle[0]) * e, idle[1] + (t[1] - idle[1]) * e + Math.sin(Math.min(1, e) * Math.PI) * 0.25, idle[2] + (t[2] - idle[2]) * e), I0, V.set(1, 1, 1))); }
      let sh = null; if (k > 0.5) { const r = Math.hypot(b.x, b.z) / WHEEL, on = r > 0.66, y = on ? 0.012 + (Math.min(0.9, r) - 0.665) * 0.357 : r > 0.53 ? 0.004 - (0.655 - r) * 0.24 : -0.064, sl = on ? -0.34 : r > 0.53 ? -0.235 : 0, c = b.x / (r * WHEEL), z = b.z / (r * WHEEL); sh = [b.x, TOP + LIFT + (y + 0.006) * WHEEL, b.z, wheel.ballR * 3.1, V.set(c * sl, 1, z * sl).normalize().toArray()]; }
      clk.frame(dt, { at: M.at, open: !shut, seat: here ? s : -1, mine: here }); hand.frame(dt); chips.frame(sh); if (here) eyes(dt); },
    hurt(e) { const m = e.who === 'dealer' && men[e.n]; if (!m) return; if (e.back) m.D.replace(); else m.D.fall(e.dir[0] < 0 ? 1 : -1); }, men, rakes,
    landed: () => { if (!wheel.seen) return -1; const a = Math.atan2(wheel.ball.z, wheel.ball.x) - wheel.th; return ORDER[((Math.round(a / (Math.PI * 2 / 37)) % 37) + 37) % 37]; },   // (for the tests: the number the ball really lies in)
    spy: () => ({ t: wheel.t, x: wheel.ball.x, y: wheel.ball.y, z: wheel.ball.z, th: wheel.th }),
    restore(state) { last = (state.last || []).slice(); wheel.put(last.length ? last[0] : -1); for (const t of trays) chips.drop(t); trays = []; for (const r of rakes) r.rest(); newRound(); if (last.length) { markAt = CLOTHS.map((c) => c.id + ':s' + last[0]); mark = [1, 1]; } },
    mk: [null, null], dispose() { for (const m of own) { m.removeFromParent(); m.geometry.dispose(); if (m.material !== mat) { if (m.material.map) m.material.map.dispose(); m.material.dispose(); } if (m.isBatchedMesh) m.dispose(); } mat.dispose(); wheel.dispose(); cloth.dispose(); hand.dispose(); chips.dispose(); clk.dispose(); for (const m of men) m.dispose(); },
  };
  function newRound() { shut = false; mood = 'idle'; seen = 'cloth'; shown = []; folk = []; folkK = -1; betsWas = null; for (const f of flights) { f.dead = true; chips.drop(f.p); } flights = []; for (const q of piles.values()) if (!trays.includes(q)) chips.drop(q); piles = new Map(); }
  return V0;
}
