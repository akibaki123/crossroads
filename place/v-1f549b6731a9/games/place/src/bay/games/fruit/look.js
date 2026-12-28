// VOĆKICE as it is seen and played. No panel: he pays on the green board, carries what is offered in his own hand and lets it go over a square; the scale is the doubling, its dial's blue side "lower", its red side "higher".
// What falls is rules.js; where things stand stall.js; what is written boards.js; the seller seller.js.
import * as THREE from 'three';
import { stuffMat, weld } from '../roulette-kit/stuff.js';
import { makePool } from '../treasure/quads.js';
import { KINDS, LADDER, TOP, MIN, MAX, NUMS, hits, points, total, row, fits } from './rules.js';
import { still, MAKE, MANY, LIE, TLIE, OUT, SIDE, CELL, REST, SHELF, TRAY, DIAL, PAN, PLATE, BOWL, SIGNS, NUM, crateX, slope, cell, payAt, payKind } from './stall.js';
import { makeBoards } from './boards.js';
import { createSeller, PEOPLE } from './seller.js';
import { makeHand } from './hand.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ease = (u) => u * u * (3 - 2 * u), Q0 = new THREE.Quaternion(), ONE = V(1, 1, 1);
const VIEW = { at: V(0, 1.88, 1.6), look: V(0, 1.31, 0) }, NEAR = { at: V(0.52, 1.88, 1.02), look: V(0.57, 1.62, -0.2) }, HIDE = V(-0.6, 1.2, -0.62), HOP = 0.17;   // HOP: how high over a square he carries it

export async function build(ctx) {
  const G = ctx.socket, S = ctx.stage, me = PEOPLE[ctx.spot] || PEOPLE.fruit, yaw = G.rotation.y, W = (p) => { const c = Math.cos(yaw), n = Math.sin(yaw); return [ctx.at[0] + p.x * c + p.z * n, ctx.at[1] + p.y, ctx.at[2] - p.x * n + p.z * c]; }, lamp = ctx.lightAt(...W(V(0, 1.7, -0.8)));
  const stuff = stuffMat(ctx.renderer, { self: 0.2, gloss: 0.75 }), base = new THREE.Mesh(weld(still(me.cloth, me.seed)), stuff), pool = makePool(MAKE, MANY, stuff), boards = makeBoards(ctx, ctx.w(me.name)), hand = makeHand(stuff); base.castShadow = base.receiveShadow = true; G.add(base, pool.mesh, boards.mesh, hand.mesh);
  const him = await createSeller(G, { who: PEOPLE[ctx.spot] ? ctx.spot : 'fruit', lamp: lamp.map((x) => 0.12 + x * 0.6), rng: ctx.rng, w: ctx.w });
  // ---- what stands there now
  const v = { ph: 'idle', bet: 1, n: 1, c: null, q: [[], [], []], sw: 2, i: 0, num: 0, credit: 0, pts: [null, null, null], sum: null, lost: false, hot: null, says: '' }, lift = [0, 1, 2].map(() => Array.from({ length: 9 }, () => ({ h: 0, s: 0 }))), tray = { p: TRAY.at.clone(), q: TLIE.clone(), on: false }, fly = [], mouse = { b: -1, held: false, p: null, touched: 0 };
  let T = 0, busy = 0, cover = 1, needle = NUM(1), turn = 0, bag = 1, bagP = 0, pile = 0, camK = 0, bark = 6 + ctx.rng.next() * 12, still0 = 0, flash = [0, 0, 0], shown = false, handK = 0, seenCredit = 0;
  const mine = () => ctx.mine(), tally = () => { v.pts = v.q.map((q) => (q.length === 9 ? points(q) : null)); }, near = () => { const c = ctx.camera.position; return Math.hypot(c.x - ctx.at[0], c.z - ctx.at[2]); };
  const coins = (k, a, b, o = {}) => { for (let i = 0; i < k; i++) fly.push({ a: a.clone().add(V((ctx.rng.next() - 0.5) * 0.06, 0, (ctx.rng.next() - 0.5) * 0.06)), b: b.clone().add(V((ctx.rng.next() - 0.5) * 0.09, 0.01, (ctx.rng.next() - 0.5) * 0.07)), t: -i * (o.gap ?? 0.035), s: o.s ?? 0.34, arc: o.arc ?? 0.28 }); }, heap = (n) => Math.min(30, Math.ceil(2 + Math.sqrt(n) * 1.5));
  const home = () => { tray.p.copy(TRAY.at); tray.q.copy(TLIE); };
  const fresh = () => S.go(0.2, (u) => { const k = 1 - ease(u); tray.p.copy(TRAY.at).add(V(0, 0.05 * k, -0.2 * k)); tray.q.copy(TLIE); });   // (he pushes the next one over)

  // ---- what happened, acted out
  async function open(show, p) {
    tally(); v.sum = null; v.lost = false; const own = v.credit >= show.n; coins(Math.min(4, show.n), own ? BOWL.clone().add(V(0, 0.06, 0)) : V(-0.15, 1.45, 1.35), V(-0.5, SHELF + 0.03, -0.3), { s: 0.3 }); ctx.sound('fruit_pay', ctx.at); him.grab(); him.say('open', 1.4);
    v.n = show.n; v.ph = 'open'; const was = v.q; v.q = [[], [], []]; v.pts = [null, null, null]; for (const q of was) if (q.length) { ctx.sound('fruit_tip', ctx.at); break; } tray.on = true; home(); v.c = null; await S.go(0.22, (u) => { cover = 1 - ease(u); }); cover = 0; v.c = show.c; him.offer(); await fresh(); v.ph = 'fill'; v.sw = 0; void p;
  }
  async function swap(show) {
    ctx.sound('fruit_swap', ctx.at); if (show.paid) { coins(Math.min(4, show.paid), v.credit >= show.paid ? BOWL.clone().add(V(0, 0.06, 0)) : V(-0.15, 1.45, 1.35), V(-0.5, SHELF + 0.03, -0.3), { s: 0.3 }); him.grumble('paid'); } else him.grumble('swap'); const a = tray.p.clone(), q = tray.q.clone(); him.offer();
    await S.go(0.2, (u) => { const k = ease(u); tray.p.lerpVectors(a, TRAY.at, k).add(V(0, 0.1 * k, -0.3 * k)); tray.q.slerpQuaternions(q, TLIE, k); }); v.c = show.c; v.sw++; await fresh();
  }
  async function put(show, p) {
    const { b, at } = show, over = cell(b, at * 3 + 1, HOP * 0.7), a = tray.p.clone(), q = tray.q.clone(), far = a.distanceTo(over); if (far > 0.03) await S.go(clamp(far * 0.35, 0.08, 0.3), (u) => { const k = ease(u); tray.p.lerpVectors(a, over, k); tray.p.y += Math.sin(k * Math.PI) * 0.1 * far; tray.q.slerpQuaternions(q, LIE, k); });
    v.q = v.q.map((x, i) => (i === b ? [...x, ...show.put] : x)); for (let i = 0; i < 3; i++) lift[b][at * 3 + i] = { h: HOP * 0.7, s: -0.4 - i * 0.25 }; v.c = null; ctx.sound('fruit_drop', W(over)); mouse.held = false; const full = v.q[b].length === 9;
    const back = S.go(0.16, (u) => { const k = ease(u); tray.p.lerpVectors(over, TRAY.at, k).add(V(0, Math.sin(k * Math.PI) * 0.12, -0.1 * k)); tray.q.slerpQuaternions(LIE, TLIE, k); });
    if (full) { await back; const pt = points(v.q[b]); tally(); if (pt) { flash[b] = 1.2; ctx.sound(pt >= 120 ? 'fruit_line_big' : 'fruit_line', W(over)); if (pt >= 300) { ctx.look(0.35); him.shrug(); } await S.wait(0.22); } } else await back;
    if (!show.end) { v.c = show.c; him.offer(); await fresh(); return; }
    // all three are full: count
    tray.on = false; cover = 0; const E = show.end; v.ph = 'count'; v.c = null; v.sum = { sum: E.sum, all: E.all, w: E.w, step: false, row: -1 }; await S.wait(E.sum ? 0.45 : 0.15); if (E.w > 1) { ctx.sound('fruit_times', ctx.at); flash = [1, 1, 1]; v.sum = { ...v.sum, step: true }; await S.wait(0.6); } v.sum = { ...v.sum, step: true, row: E.row };
    if (E.row < 0) { ctx.sound('fruit_lose', ctx.at); him.lose(E.all >= 75 ? 'near' : 'lose'); await close(0.3); return; }
    if (show.top) { await toTop(p, 'Z'); return; }
    ctx.sound('fruit_win', ctx.at); him.win(show.i >= 4 ? 1 : 0); if (show.i >= 4) ctx.cheer(0.35); await S.wait(0.5); v.i = show.i; pile = 0; him.count(); await S.wait(0.2); pile = heap(LADDER[v.i] * v.n); await S.wait(0.3); await weigh(show.num, 0.7); v.ph = 'up'; v.num = show.num;
  }
  // he puts another bag on the scale; the needle swings and settles
  async function weigh(num, secs) { ctx.sound('fruit_scale', W(PAN)); him.weigh(); await S.go(0.15, (u) => { bagP = u; }); bag = (bag + 1) % 2; const a = needle, b = NUM(num); turn = 1; await S.go(0.12, (u) => { bagP = 1 - u; }); bagP = 0; await S.go(secs, (u) => { const k = 1 - Math.exp(-u * 6.5) * Math.cos(u * 17); needle = clamp(a + (b - a) * k, NUM(1) - 0.12, NUM(NUMS) + 0.12); }); needle = b; turn = 0; }
  async function go(show, p) {
    v.hot = null; await weigh(show.num, 0.95); await S.wait(0.12);
    if (show.ok) { v.i = show.i; v.num = show.num; ctx.sound('fruit_up', ctx.at); pile = heap(LADDER[v.i] * v.n); if (show.top) { await toTop(p); return; } if (show.i >= 4) { him.win(1); ctx.cheer(show.i >= 5 ? 0.5 : 0.3); } else him.say('up', 1.5); return; }
    v.lost = true; v.ph = 'idle'; v.num = show.num; ctx.sound('fruit_fell', ctx.at); him.sweep(); await S.wait(0.2); pile = 0; him.fell(); if (show.was >= 9) ctx.groan(0.5); else if (show.was >= 6) ctx.look(0.3); await S.wait(0.95); v.lost = false; v.num = 0; v.i = 0; await close(0.1);
  }
  async function take(show, p) { him.take = 1; him.say('take', 1.8); ctx.sound('fruit_take', ctx.at); v.ph = 'paid'; const k = pile; pile = 0; coins(k, PLATE.clone().add(V(0, 0.05, 0)), BOWL.clone().add(V(0, 0.05, 0)), { gap: 0.02, s: 0.42, arc: 0.4 }); if (show.i >= 4) ctx.cheer(show.i >= 9 ? 0.55 : 0.35); await S.wait(0.42 + k * 0.02); if (!p.folk) v.credit = ctx.machine().credit; v.num = 0; v.i = 0; v.ph = 'idle'; await close(0.05); }
  async function toTop(p) { v.i = TOP; him.win(2); ctx.sound('fruit_top', ctx.at); ctx.cheer(0.9); pile = 30; for (let i = 0; i < 4; i++) { flash = [1, 1, 1]; coins(14, V(PAN.x - 0.2, 1.7, -0.3), BOWL.clone().add(V((i - 1.5) * 0.02, 0.05, 0)), { gap: 0.03, s: 0.7, arc: 0.55 }); await S.wait(0.5); } pile = 0; await S.wait(0.5); if (!p.folk) v.credit = ctx.machine().credit; v.num = 0; v.i = 0; v.ph = 'idle'; await close(0.05); }
  async function close(s) { v.ph = 'idle'; v.sw = 2; v.c = null; v.n = v.bet = ctx.machine().state.bet; tray.on = true; home(); await S.go(0.25, (u) => { cover = ease(u); }); cover = 1; if (s) await S.wait(s); }

  // ---- the mouse: a ray in the stall's own metres against flat places and round ones
  const inv = new THREE.Matrix4(), O = V(), D = V(), H = V(), N = V(), box = new THREE.Box3(), sph = new THREE.Sphere();
  const sign = (k, m = 0.012) => { const [x, y, z, w, h, a] = SIGNS[k]; N.set(0, -Math.sin(a), Math.cos(a)); const t = ((x - O.x) * N.x + (y - O.y) * N.y + (z - O.z) * N.z) / D.dot(N); if (!(t > 0)) return null; H.copy(O).addScaledVector(D, t); const u = H.x - x, q = (H.y - y) * Math.cos(a) + (H.z - z) * Math.sin(a); return Math.abs(u) < w / 2 + m && Math.abs(q) < h / 2 + m ? [u / w, q / h] : null; };
  const flat = (h) => { const c = slope(0, SIDE / 2, h), t = c.sub(O).dot(OUT) / D.dot(OUT); if (!(t > 0)) return null; return H.copy(O).addScaledVector(D, t); }, along = (p) => p.clone().sub(slope(0, 0, 0)).dot(V(0, Math.sin(0.68), -Math.cos(0.68)));
  const crate = () => { const p = flat(0.06); if (!p) return -1; const s = along(p); if (s < -0.03 || s > SIDE + 0.02) return -1; for (let b = 0; b < 3; b++) if (Math.abs(p.x - crateX(b)) < SIDE / 2 + 0.035) return b; return -1; };
  const ball = (p, r) => { sph.center.copy(p); sph.radius = r; ray.ray.origin.copy(O); ray.ray.direction.copy(D); return ray.ray.intersectsSphere(sph); }, ray = { ray: new THREE.Ray() }, onTray = () => { box.min.set(-0.14, SHELF, -0.46); box.max.set(0.14, 1.76, 0.17); ray.ray.origin.copy(O); ray.ray.direction.copy(D); return ray.ray.intersectsBox(box); };
  function what() { // what lies under the mouse and can be done now: [name, what to ask for]
    if (sign('credit') || ball(V(BOWL.x, BOWL.y + 0.04, BOWL.z), 0.13)) return v.credit > 0 ? ['out', { ask: { k: 'out' } }] : null;
    if (v.ph === 'idle') { const s = sign('slate'); if (s && Math.abs(s[0]) > 0.17) { const d = s[0] > 0 ? 1 : -1, b = v.bet + d; return b >= MIN && b <= MAX ? ['b' + d, { move: { bet: b } }] : null; } return sign('plank') || onTray() ? ['go', 'pay'] : null; }
    if (v.ph === 'fill') { const b = crate(); if (b >= 0) return v.q[b].length < 9 ? ['put' + b, { move: { put: b } }] : null; if (sign('plank') && v.sw < 2) return ['go', 'swap']; return onTray() ? ['tray', 'hold'] : null; }
    if (v.ph === 'up') { H.set(DIAL.at.x, DIAL.at.y, DIAL.at.z); if (ball(H, DIAL.r)) { const t = (DIAL.at.z - O.z) / D.z, x = O.x + D.x * t - DIAL.at.x, y = O.y + D.y * t - DIAL.at.y, a = Math.atan2(x, y), g = v.num === 1 ? 1 : v.num === NUMS ? -1 : a > NUM(v.num) ? 1 : -1; return [g, { move: { go: g } }]; } if (sign('plate') || ball(V(PLATE.x, PLATE.y + 0.06, PLATE.z), 0.13)) return ['take', { move: { take: 1 } }]; }
    return null;
  }
  const poor = (n) => ctx.gold() + v.credit < n, does = (a) => (a === 'pay' ? (poor(v.bet) ? (him.refuse(), true) : { ask: { k: 'play', bet: { n: v.bet } } }) : a === 'swap' ? (v.sw > 1 ? null : v.sw === 1 && poor(v.n) ? (him.refuse(), true) : { move: { swap: 1 } }) : a === 'hold' ? ((mouse.held = !mouse.held), true) : a);
  const up = () => { if (!mine() || busy || !mouse.held || !mouse.drag) return; mouse.drag = false; if (mouse.b >= 0 && v.ph === 'fill' && v.q[mouse.b].length < 9) ctx.move({ put: mouse.b }); }; addEventListener('pointerup', up);   // (carried with the button down: let go over a square)
  function point(r, type) {
    if (busy || !mine()) { v.hot = null; mouse.b = -1; return null; } inv.copy(G.matrixWorld).invert(); O.copy(r.ray.origin).applyMatrix4(inv); D.copy(r.ray.direction).transformDirection(inv); const h = what(); v.hot = h ? h[0] : null; mouse.b = h && /^put/.test(h[0]) ? +h[0][3] : -1; const p = flat(HOP); mouse.p = p ? p.clone() : null; mouse.touched = T;
    if (type === 'back') { mouse.held = false; return null; } if (type === 'pointerdown' && h) { mouse.drag = h[1] === 'hold'; return does(h[1]); } return h ? true : null;
  }

  // ---- a picture of it
  const M = new THREE.Matrix4(), P = V(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), E = new THREE.Euler(), SC = V(), Z1 = V(0, 0, 1), item = (k, p, q, s = 1) => pool.put(k, M.compose(p, q, SC.setScalar(s))), want = V(), wantQ = new THREE.Quaternion(), wireQ = [0, Math.PI / 4, -Math.PI / 4].map((a) => LIE.clone().multiply(new THREE.Quaternion().setFromAxisAngle(Z1, a)));
  function frame(dt, t) {
    T += dt; const my = mine(), can = my && !busy; if (!my) { v.hot = null; mouse.b = -1; mouse.held = false; } if (!busy) { const c = ctx.machine(); v.credit = c.folk ? 0 : c.credit; }
    // where the board with the fruit is: on the shelf, or in his hand
    const b = v.ph === 'fill' && can ? mouse.b : -1, carry = v.ph === 'fill' && can && (b >= 0 || mouse.held) && v.c; if (v.ph === 'fill' && !busy) { if (b >= 0) { want.copy(cell(b, v.q[b].length + 1, HOP * 0.7 + Math.sin(T * 5) * 0.006)); wantQ.copy(LIE); } else if (carry && mouse.p) { want.set(clamp(mouse.p.x, -0.72, 0.72), clamp(mouse.p.y, 1.1, 1.6), clamp(mouse.p.z, 0, 0.7)); wantQ.copy(LIE); } else { want.copy(TRAY.at); want.y += my && T - still0 > 2.2 ? Math.max(0, Math.sin(T * 3.4)) * 0.02 : 0; wantQ.copy(TLIE); } const k = 1 - Math.exp(-dt * 22); tray.p.lerp(want, k); tray.q.slerp(wantQ, k); } if (!can || v.ph !== 'fill' || carry) still0 = T;
    // the fruit in the squares; what would go on with the offered column hops a little
    const say = v.ph === 'fill' && v.c && !busy; for (let c = 0; c < 3; c++) {
      const q = v.q[c], hop = say ? new Set(fits(q, v.c).flatMap((L) => L.slice(0, -1))) : null; flash[c] = Math.max(0, flash[c] - dt);
      const won = q.length === 9 ? hits(q) : [], lit = new Set(won.flatMap((i) => [[0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]][i]));
      for (let i = 0; i < q.length; i++) { const L = lift[c][i]; if (L.h > 0 || L.s) { L.s -= 14 * dt; L.h += L.s * dt; if (L.h <= 0) { L.h = 0; L.s = L.s < -0.9 ? -L.s * 0.3 : 0; } } const j = hop && hop.has(i), y = j ? Math.abs(Math.sin(T * 6)) * 0.03 : lit.has(i) && flash[c] > 0 ? Math.abs(Math.sin(flash[c] * 9)) * 0.05 : 0; Q.copy(LIE); if (j) Q.multiply(Q2.setFromAxisAngle(Z1, Math.sin(T * 12) * 0.13)); item(KINDS[q[i]], cell(c, i, REST + L.h + y), Q, j ? 1.1 : lit.has(i) ? 1.08 : 1); }
      for (const i of won) if (flash[c] <= 0 || Math.sin(flash[c] * 22) > -0.3) { P.copy(cell(c, 4, 0.168)); if (i < 3) P.copy(cell(c, 3 + i, 0.168)); item(i < 3 ? 'wireR' : 'wireD', P, wireQ[i < 3 ? 0 : i === 3 ? 2 : 1]); }
      if (v.ph === 'fill' && can && q.length < 9 && (b === c || (b < 0 && T - still0 > 2.2 && Math.sin(T * 3.4) > 0))) item('frame', cell(c, q.length + 1, 0.036), LIE);
    }
    if (tray.on) { item('tray', tray.p, tray.q); M.compose(tray.p, tray.q, ONE); if (carry) hand.under(M); if (v.c) for (let i = 0; i < 3; i++) { P.set(0, (1 - i) * CELL, REST).applyQuaternion(tray.q).add(tray.p); item(KINDS[v.c[i]], P, tray.q); }
      if (cover > 0.02) { const u = 1 - cover, hop = can && v.ph === 'idle' ? Math.max(0, Math.sin(T * 3.2)) * (v.hot === 'go' ? 0.035 : 0.018) : 0; P.copy(TRAY.at).lerp(HIDE, u); P.y += Math.sin(u * Math.PI) * 0.25 + hop; Q.copy(TLIE).multiply(Q2.setFromAxisAngle(Z1, u * 1.4)); item('cover', P, Q, 1 - u * 0.45); } }
    hand.mesh.visible = !!carry;
    // the scale, the money, the board of what a line is worth
    Q.setFromEuler(E.set(DIAL.tip, 0, 0)); Q.multiply(Q2.setFromAxisAngle(Z1, -needle)); item('needle', DIAL.at, Q); const sink = turn ? 0.012 * Math.sin(T * 24) : 0; P.copy(PAN); P.y -= 0.004 + sink; item('panT', P, Q0); P.copy(PAN).add(V(0.1 * bagP, 0.012 - sink + bagP * 0.3, -0.32 * bagP)); item('bag', P, Q.setFromAxisAngle(V(0, 1, 0), bag * 0.9 - 0.3), 0.85 + bag * 0.12);
    const stack = (n, at, r0, r1) => { for (let i = 0; i < n; i++) { const c = i % 6, a = c * 2.4 + 0.5, r = c ? r0 : 0, h = Math.floor(i / 6); P.set(at.x + Math.cos(a) * r + Math.sin(i * 5) * 0.002, at.y + r1 + h * 0.0077, at.z + Math.sin(a) * r * 0.85 + Math.cos(i * 3) * 0.002); item('coin', P, Q.setFromAxisAngle(V(0, 1, 0), i)); } }; stack(pile, PLATE, 0.056, 0.005); if (v.credit !== seenCredit) seenCredit = v.credit; stack(Math.min(24, v.credit ? Math.ceil(1 + Math.sqrt(v.credit) * 1.2) : 0), BOWL, 0.056, 0.012);
    for (let i = fly.length - 1; i >= 0; i--) { const f = fly[i]; f.t += dt; if (f.t < 0) continue; const u = f.t / f.s; if (u >= 1) { fly.splice(i, 1); continue; } P.lerpVectors(f.a, f.b, u); P.y += Math.sin(u * Math.PI) * f.arc; item('coin', P, Q.setFromEuler(E.set(u * 9, i, 0))); }
    if (near() < 14) for (let i = 0; i < 10; i++) item(KINDS[payKind(i)], payAt(i), Q0, 0.5);
    pool.done(); him.D.near = near() < 22; if (him.D.near) him.frame(dt); v.says = him.says; const cq = ctx.camera.quaternion; G.getWorldQuaternion(Q2).invert(); Q.multiplyQuaternions(Q2, cq); if (him.sayK > 0.03 && near() < 12) { boards.say(P.set(him.head.x + (camK > 0.5 ? 0.0 : 0), him.head.y + 0.3, him.head.z + 0.2), Q, him.sayK * clamp(near() / 2.4, 0.75, 1.6)); shown = true; } else if (shown) { boards.say(P, Q, 0); shown = false; }
    if (v.ph === 'fill' && my && !busy && him.left <= 0) carry ? him.look(tray.p.x, tray.p.y, tray.p.z) : him.player();
    boards.draw(v, ctx.w(['sr', 'en'])); const upK = v.ph === 'up' || v.lost || (v.ph === 'count' && v.i > 0) ? 1 : 0; camK += (upK - camK) * (1 - Math.exp(-dt * 5)); const mix = (k) => W(VIEW[k].clone().lerp(NEAR[k], ease(clamp(camK)))); cam.at = mix('at'); cam.look = mix('look');
  }
  const cam = { at: W(VIEW.at), look: W(VIEW.look), sway: 0.22 };
  function restore(s) { Object.assign(v, { ph: s.ph, bet: s.bet, n: s.n, c: s.c, q: s.q.map((x) => x.slice()), sw: s.sw, i: Math.min(s.i, TOP - 1), num: s.num, lost: false, hot: null, sum: null }); if (s.ph === 'idle') { v.n = s.bet; if (s.q.every((x) => x.length === 9)) { const E = total(s.q); v.sum = { ...E, step: true, row: row(E.all) }; } } tally(); for (const L of lift) for (const c of L) { c.h = 0; c.s = 0; } cover = s.ph === 'idle' ? 1 : 0; tray.on = s.ph !== 'up'; home(); needle = NUM(s.num || 1); turn = 0; bagP = 0; pile = s.ph === 'up' ? heap(LADDER[v.i] * s.n) : 0; fly.length = 0; mouse.held = false; busy = 0; }
  // the slate's bet says what the board of prizes pays
  const DO = { open, swap, put, go, take, async bet(show) { v.bet = v.n = show.bet; v.sum = null; ctx.sound('fruit_chalk', ctx.at); }, async no() {} };
  restore(ctx.machine().state);
  return {
    cam, point, frame, restore, v, him, tray,
    async play(show, who, p) { busy++; try { const f = () => (DO[show.k] || DO.no)(show, p || {}); await (show.top ? f() : S.part(f, true)); } finally { busy = Math.max(0, busy - 1); mouse.touched = T; still0 = T; } },
    idle(dt) { if ((bark -= dt) > 0) return; bark = 14 + ctx.rng.next() * 16; if (v.ph === 'idle' && !mine() && near() < 9) { him.say('call', 2.4); him.look(Math.sin(T) * 2, 1.6, 3); ctx.sound('fruit_call', ctx.at); } },
    told(e) { if (e.k === 'out' && e.n) { coins(heap(e.n), BOWL.clone().add(V(0, 0.05, 0)), V(-0.2, 1.3, 1.5), { gap: 0.015, s: 0.35 }); } if (e.k === 'sit') { bark = 8; him.player(); } },
    go: () => (busy ? true : v.ph === 'idle' ? does('pay') : v.ph === 'up' ? { move: { take: 1 } } : v.ph === 'fill' && v.sw === 0 ? does('swap') : true),   // (Space: the real one's own keys, quietly: X C V into a square, N M lower and higher, B another one)
    key(c) { if (busy) return null; const b = ['KeyX', 'KeyC', 'KeyV'].indexOf(c) >= 0 ? ['KeyX', 'KeyC', 'KeyV'].indexOf(c) : ['Digit1', 'Digit2', 'Digit3'].indexOf(c); if (b >= 0) return v.ph === 'fill' && v.q[b].length < 9 ? { move: { put: b } } : true; if (c === 'KeyB') return v.ph === 'fill' ? does('swap') || true : true; if (c === 'KeyN' || c === 'KeyM') return v.ph === 'up' ? { move: { go: c === 'KeyM' ? 1 : -1 } } : true; return null; },
    hurt(e) { if (e.who !== 'dealer') return; if (e.back) him.D.replace(); else him.D.fall(e.dir[0] * Math.cos(yaw) - e.dir[1] * Math.sin(yaw) < 0 ? 1 : -1); },
    spy: () => ({ ...v, busy, carry: hand.mesh.visible, camK, tray: tray.p.toArray(), needle, pile, fly: fly.length }),
    dispose() { removeEventListener('pointerup', up); him.dispose(); boards.dispose(); pool.dispose(); hand.dispose(); base.removeFromParent(); base.geometry.dispose(); stuff.dispose(); },
  };
}
