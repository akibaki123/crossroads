// The red plane as it is seen. Everything is worked out anew each picture from what the keeper said (state, bets) and the house's clock, LATE behind it: a page that comes in the middle or was hidden is right at once.
import { rest } from '../../core/breath.js';
import * as THREE from 'three';
import { BET, REST, LATE, RATE, tOf, xAt, cents, worth, others } from './rules.js';
import { flight, ground, away, strip, onStrip, OUT, REV } from './path.js';
import { planeGeo, armGeo, propGeo, stillGeo, chuteGeo, paint, Words3, Smoke, BOARD } from './things.js';
import { createHud } from './ui.js';
import { makeDesk, knobAt } from './desk.js';
import { makeClock, lineX, quadXZ } from '../clock-kit/index.js';
const C = (h) => new THREE.Color(h), COL = { fly: C('#fff3d6'), hot: C('#ffd24a'), gone: C('#ff4a3a'), out: C('#8dff9e'), mine: C('#ffd24a'), smoke: C('#d9cbd6'), dark: C('#3a3038'), white: C('#fff6ee'), fire: C('#ff8a3a') }, TINT = ['#ff8a5a', '#6ad0c0', '#f4e6c4', '#b49aff', '#8fd06a'].map(C), GOLD = C('#ffc22e');
const fx = (c) => (c / 100).toFixed(2), hash = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); }, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

export async function build(ctx) {
  const root = new THREE.Group(), sock = ctx.socket, w = ctx.w; sock.updateMatrix(); root.applyMatrix4(sock.matrix.clone().invert()); sock.add(root);           // (root: the bay's metres, and it sinks with the place)
  const own = [], add = (g, m, o = root) => { const q = new THREE.Mesh(g, m); own.push(q); o.add(q); return q; }, mat = paint(0.3);
  await rest();
  add(stillGeo(sock.matrix), mat); ctx.solid(0, 0, 2.6, 0.95, 3.4);
  await rest();
  const plane = new THREE.Group(); plane.rotation.order = 'YXZ'; root.add(plane); add(planeGeo(), mat, plane); const prop = add(propGeo(), mat, plane), arm = add(armGeo(), mat, plane), disc = add(new THREE.CircleGeometry(0.76, 24), new THREE.MeshBasicMaterial({ color: 0xffe8c8, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide }), plane);
  prop.position.set(0, 1.02, 1.5); disc.position.set(0, 1.02, 1.52); arm.position.set(0.24, 1.5, -0.3);
  await rest();
  const shade = add(new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x140a18, transparent: true, opacity: 0.4, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  await rest();
  const chutes = new THREE.InstancedMesh(chuteGeo(), mat, 20); chutes.frustumCulled = false; chutes.count = 0; own.push(chutes); root.add(chutes); const words = new Words3(150), smoke = new Smoke(130); root.add(words.mesh, smoke.mesh);
  // the clock of the round (../clock-kit/): along the counter's near edge, the seconds to take-off beside his chips
  await rest();
  const clk = makeClock(ctx, { group: sock, full: BET, h: 0.17, w: 0.04, hold: 2, after: ['SLEDEĆI LET', 'NEXT FLIGHT'], place: () => ({ band: lineX(-0.85, 0.85, 1.029, 0.406), cloth: [quadXZ(-1.2, -0.38, 1.2, 0.42, 1.0255)], num: [-1.0, 1.03, 0.33], home: [0, 1.04, 0.32] }) });
  // the board over the stand
  await rest();
  const bc = document.createElement('canvas'); bc.width = 768; bc.height = 368; const bx = bc.getContext('2d'), bt = new THREE.CanvasTexture(bc); bt.colorSpace = THREE.SRGBColorSpace; bt.anisotropy = 4; const board = add(new THREE.PlaneGeometry(BOARD[2], BOARD[2] * 0.479), new THREE.MeshBasicMaterial({ map: bt, toneMapped: false })); board.applyMatrix4(new THREE.Matrix4().multiplyMatrices(sock.matrix, new THREE.Matrix4().makeTranslation(BOARD[0], BOARD[1], -0.3))); let said = '';
  function write(v) { const L = v.last, key = v.big + v.red + v.hot + v.left + v.note + L.join(); if (key === said) return; said = key; bx.fillStyle = '#120a1a'; bx.fillRect(0, 0, 768, 368); bx.textAlign = 'center'; bx.fillStyle = v.red ? '#ff5a4a' : '#ffe9b0'; bx.font = '900 116px "Trebuchet MS", sans-serif'; bx.fillText(v.big, v.left ? 296 : 384, 258); v.note.forEach((s, i) => { let h = i ? 36 : 42; do bx.font = `900 ${h}px "Trebuchet MS", sans-serif`; while (bx.measureText(s).width > (v.left ? 550 : 744) && --h > 20); bx.fillStyle = i ? '#cbbcd8' : v.hot ? '#ffc62e' : '#fff3d6'; bx.fillText(s, v.left ? 296 : 384, 308 + i * 44); });   // (left: his eyes follow the plane then and the board's right end is out of the picture; under the number: what he does now, and what happens if he doesn't)
    for (let i = 0; i < 10; i++) { const c = L[i], X = 12 + (i % 5) * 150, Y = 12 + Math.floor(i / 5) * 74; bx.fillStyle = c === undefined ? '#241830' : c >= 1000 ? '#e8ae34' : c >= 200 ? '#2f9a5a' : '#8a2c3c'; bx.beginPath(); bx.roundRect(X, Y, 144, 64, 12); bx.fill(); if (c === undefined) continue; bx.fillStyle = c >= 1000 && c >= 200 ? '#2a1512' : '#fff'; bx.font = `900 ${c >= 100000 ? 30 : 42}px "Trebuchet MS", sans-serif`; bx.fillText('×' + fx(c), X + 72, Y + 47); } bt.needsUpdate = true; }

  // ---- where the evening stands, LATE behind the keeper
  const V = { now: ctx.now }, P = {}, Z = {}, pose = (S, s, o) => { // where it is at the moment s of the house's clock; false: not known (before what the state tells)
    if (S.ph === 'bet') { ground(s - S.at, o); o.k = 1; o.fly = false; return s >= S.at - 1; }
    if (s < S.off) { ground(s - S.off + BET, o); o.k = 1; o.fly = false; return true; } o.fly = true; if (S.ph === 'fly' || s < S.at) { flight(s - S.off, o); o.k = 1; return true; }
    const a = s - S.at; if (a > REST - 1) { ground(a - REST, o); o.k = clamp((a - REST + 1) * 3); o.fly = false; return true; } away(S.how, a, S.at - S.off, o); if (a > OUT) o.k = 0; return true;
  };
  const shown = (S, s) => { const r = S.ph === 'bet' && s < S.at ? S.r - 1 : S.r; if (S.ph === 'bet') return s < S.at ? { r, ph: 'gone', a: REST + s - S.at, x: S.last[0] || 0 } : { r, ph: 'bet', left: S.at + BET - s, x: 0 }; if (s < S.off) return { r, ph: 'bet', left: S.off - s, x: 0 }; if (S.ph === 'fly' || s < S.at) return { r, ph: 'fly', x: cents(xAt(s - S.off)) }; return { r, ph: 'gone', a: s - S.at, x: S.x }; };

  // ---- his bets, on the screen and in the panel
  let held = [], heldR = -1, N = { r: -1, ph: 'gone', x: 0 }, asked = {}, crew = [], next = 0, chute = [], shout = [], due = [], crewR = -1, saw = 0, wave = 0, T = 0, boardAt = 0; const me = () => ctx.me;
  const bets = () => { const M = ctx.machine(); return M ? M.bets : []; }, coming = (i) => bets().find((b) => b.who === me() && b.on.i === i && b.r > (N.ph === 'bet' ? N.r - 1 : N.r)), running = () => (N.ph === 'fly' ? held.filter((b) => !b.got && !asked[b.r + ':' + b.on.i]) : []);
  function take(i) { const b = running().find((q) => q.on.i === i); if (!b || N.x < 100) return false; const x = N.x; asked[b.r + ':' + i] = x; ctx.ask({ take: i, x }); out(b.who, b.n, x, worth(b.n, x), true, i); return true; }
  // somebody is out: a parachute, a number over his head, and for himself the answer at once
  function out(who, n, x, got, mine, i = 0) {
    const p = flight(tOf(x / 100), {}); drop(p, GOLD, x + (n || 0)); const s = '×' + fx(x); if (mine) { desk.pulled(i, got); ctx.sound('plane_take', [ctx.body.x, ctx.body.y, ctx.body.z]); wave = 1.4; if (x >= 300) ctx.cheer(Math.min(1, 0.15 + x / 4000), [ctx.body.x, ctx.body.y, ctx.body.z], `${N.r}:${who.slice(0, 6)}`); }
    else { const f = ctx.friends().find((q) => q.id === who); if (f) shout.push({ f, s, t: 0, col: COL.mine, big: 1.5 }); }
  }
  const drop = (p, col, seed) => { if (chute.length > 18) chute.shift(); chute.push({ x: p.x, y: Math.max(p.y - 0.6, 2.4), z: p.z, vx: Math.sin(p.yaw) * 4, vz: Math.cos(p.yaw) * 4, col, t: 0, seed: hash(seed) * 6 }); ctx.sound('plane_chute', [p.x, p.y, p.z]); };
  // what lies in each of the two places on the counter: this flight's bet, or the one that waits for the next
  const slot = (i) => { const h = N.ph !== 'bet' && held.find((b) => b.on.i === i), c = coming(i); if (h && !(c && (h.got || N.ph === 'gone'))) { const a = h.got ? h.x : asked[h.r + ':' + i], late = N.ph === 'gone' && N.a > 1.8 && !h.got; return a && !late ? (N.ph === 'gone' && N.a > 1.8 ? { n: 0, st: '' } : { n: h.n, auto: h.on.auto, st: 'won' }) : N.ph === 'gone' ? (N.a > 1.2 ? { n: 0, st: '' } : { n: h.n, auto: h.on.auto, st: 'lost' }) : { n: h.n, auto: h.on.auto, st: 'on', now: worth(h.n, N.x) }; } return c ? { n: c.n, auto: c.on.auto, st: 'wait' } : { n: 0, st: '', auto: 0 }; };
  const desk = makeDesk(ctx, { slot, take, lay: (i, n, a) => ({ ask: { k: 'play', bet: { n, on: { i, auto: a } } } }), back: (i) => ctx.ask({ back: i }), dial: (i, x) => ctx.ask({ dial: i, x }) });
  const hud = createHud(w, { take }), key = (e) => { if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return; const i = e.code === 'KeyF' ? 0 : e.code === 'KeyG' ? 1 : -1; if (i < 0) return; const R = running(); if (!R.length) return; take(R.some((b) => b.on.i === i) ? i : R[0].on.i); }; addEventListener('keydown', key);

  // what the board says under the number, to each what holds for him: before (chips into a ring), waiting, in the air with his money and without, after
  const notes = () => {
    const mine = N.ph === 'bet' ? [0, 1].some((i) => slot(i).n) : false, up = running().length, had = held.length, took = held.some((b) => b.got || asked[b.r + ':' + b.on.i]);
    if (N.ph === 'bet') return mine ? { hot: true, note: w([['ULOG JE STAVLJEN', 'kad poleti, povuci crvenu ručicu'], ['YOUR BET IS IN', 'when it takes off, pull the red lever']]) } : { hot: true, note: w([['STAVI ŽETONE U KRUG', 'pre nego što avion poleti'], ['PUT CHIPS IN A RING', 'before the plane takes off']]) };
    if (N.ph === 'fly') return up ? { hot: true, note: w([['POVUCI RUČICU: uzimaš pare', 'ako prvo odleti, ulog je izgubljen'], ['PULL THE LEVER: take the money', 'if it flies off first, the bet is lost']]) } : took ? { note: w([['UZEO SI NA VREME', 'sledeći let uskoro'], ['YOU TOOK IT IN TIME', 'the next flight is soon']]) } : { note: w([['LETI: što duže, to više para', 'sačekaj sledeći let da uložiš'], ['FLYING: the longer, the more money', 'wait for the next flight to bet']]) };
    return had && !took ? { note: w([['ODLETEO: ulog je izgubljen', 'ručica se vuče dok još leti'], ['FLEW OFF: the bet is lost', 'pull the lever while it still flies']]) } : { note: w([['ODLETEO', 'ko nije uzeo pare, izgubio je ulog'], ['FLEW OFF', 'who had not taken the money lost the bet']]) };
  };

  // ---- everything in the air
  const col = new THREE.Color(), q = {}, m4 = new THREE.Matrix4(), v3 = new THREE.Vector3(), e3 = new THREE.Euler(0, 0, 0, 'YXZ'), qt = new THREE.Quaternion(), sc = new THREE.Vector3(), eyeAt = new THREE.Vector3(); let spin = 0, vis = true;
  // his eyes at the stand (main.js reads `cam`): over the counter; while his money flies they go after the plane, but never so far that the levers leave the picture
  const eyeL = new THREE.Vector3(-0.25, 2.07, 1.78).applyMatrix4(sock.matrix), cam_ = { at: eyeL.toArray(), look: [0, 0, 0], sway: 0.2 }, ang = (x, y, z) => [Math.atan2(x - eyeL.x, z - eyeL.z), Math.atan2(y - eyeL.y, Math.hypot(x - eyeL.x, z - eyeL.z))], KN = [0, 1].map((i) => ang(...v3.set(...knobAt(i)).applyMatrix4(sock.matrix).toArray())), yawM = (KN[0][0] + KN[1][0]) / 2, BASE = [yawM - 0.03, -0.2]; let eyA = BASE[0], eyE = BASE[1];
  function puffs(S, s) {
    smoke.begin(); const GAP = 0.085, j0 = Math.floor(s / GAP);
    for (let j = 0; j < 62; j++) { const tj = (j0 - j) * GAP, age = s - tj; if (!pose(S, tj, q) || q.k <= 0) continue; const air = q.fly, k = age / 5.2; if (!air && age > 1.6) continue; const h = hash(j0 - j), bad = S.ph === 'gone' && tj > S.at, sy = Math.sin(q.yaw), cy = Math.cos(q.yaw); smoke.put(q.x - sy * 1.3 + (h - 0.5) * 0.3 * (1 + age), q.y + 0.75 + age * (0.22 + h * 0.15), q.z - cy * 1.3 + (hash(j0 - j + 0.5) - 0.5) * 0.3 * (1 + age), air ? 0.3 + age * 0.2 : 0.1 + age * 0.22, bad ? COL.dark : COL.smoke, (air ? 0.5 * (1 - k) ** 1.3 : 0.3 * (1 - age / 1.6) * (q.v > 0 || (S.ph === 'bet' && s - S.at > REV) ? 1 : 0)) * Math.min(1, age * 6)); }
    // it coughs when it warms up
    { const a = s - (S.ph === 'bet' ? S.at : S.off - BET) - REV - 0.25; if (a > 0 && a < 1.8) for (let i = 0; i < 7; i++) { const p = strip(1.2 - 0.9 * hash(i) * a, (i % 2 ? 1 : -1) * (0.45 + a * (0.5 + hash(i + 9) * 0.7))); smoke.put(p[0], 1.75 + a * (0.5 + hash(i + 3) * 0.5), p[1], 0.14 + a * 0.36, COL.dark, 0.7 * (1 - a / 1.8)); } }
    if (S.ph !== 'gone' || s < S.at) return smoke.end(); const a = s - S.at, t = S.at - S.off; flight(t, q); const low = q.y < 5, fxx = Math.sin(q.yaw), fzz = Math.cos(q.yaw);
    if (S.how === 0 && !low) { const d = 9.6 * 0.72 + 7 * 0.52; for (let i = 0; i < 18; i++) { const g = clamp(a * 5 - hash(i + 40) * 0.6), n = g * (2 - g), h = i * 2.4, r = 2.6 * Math.sqrt((i + 0.5) / 18), burst = clamp((a - 0.72) * 5) * (1 - clamp((a - 0.72) * 1.2)); smoke.put(q.x + fxx * d + Math.cos(h) * r * (1 + burst * 0.35), q.y + 0.9 + (hash(i) - 0.5) * 1.7 + Math.sin(h) * 0.5, q.z + fzz * d + Math.sin(h) * r * (1 + burst * 0.35), (1.5 + hash(i + 7) * 0.9) * n, COL.white, 0.95 * clamp((2.9 - a) * 1.1)); } }
    else { const n = S.how === 1 || low ? 22 : 9, l = S.how === 1 || low ? 1.9 : 1.2; if (a < l) for (let i = 0; i < n; i++) { const h = i * 2.4, y = 1 - 2 * (i + 0.5) / n, r = Math.sqrt(1 - y * y), d = (n > 9 ? 3.4 : 1.7) * (1 - Math.exp(-a * 4)); smoke.put(q.x + Math.cos(h) * r * d - fxx, Math.max(1.2, q.y + 0.9 + y * d * 0.8 + a * 0.5), q.z + Math.sin(h) * r * d - fzz, 0.35 + d * 0.3, a < 0.14 ? COL.fire : i % 3 ? COL.white : COL.dark, 0.9 * (1 - a / l)); } }
    smoke.end();
  }
  // where a number over a head may stand: on the quay, the strip, over the water before them, never in a yard, a house or up a stair; and never close to the eye
  const onQuay = (o) => o.z > -1 && o.z < 34 && (o.y ?? 0.9) < 1.35, NEAR = 6;
  function people(S, s, dt) { // the crowd's own bets: they shout when they jump out; the higher it gets the more of them look up and point
    const K = ctx.crowd(), L = K && K.look; if (crewR !== N.r) { crewR = N.r; crew = others(N.r, 13); next = 0; saw = 0; if (N.ph !== 'bet') while (next < crew.length && crew[next].x < N.x) next++; }
    if (N.ph === 'fly' || (N.ph === 'gone' && N.a < 0.2)) while (next < crew.length && crew[next].x <= N.x) { const c = crew[next++]; drop(flight(tOf(c.x / 100), {}), TINT[next % TINT.length], c.x); if (L) { const n = L.P.length, i0 = Math.floor(c.who * n); for (let k = 0; k < n; k++) { const e = L.P[(i0 + k) % n]; if (!e.shown || !onQuay(e) || K.sim.L[(i0 + k) % n].st === 'work' || e.wave > L.T) continue; e.wave = L.T + 1.7; shout.push({ e, s: '×' + fx(c.x), t: 0, col: COL.out, big: 1 }); break; } } }
    if (L) { const x = N.ph === 'bet' ? 0 : N.ph === 'gone' && N.a > 1.6 ? 0 : N.x; L.sky = x >= 300 ? { x: P.x, y: P.y, z: P.z, k: clamp(0.1 + (x - 300) / 900) } : null; }
    if (N.ph === 'fly') for (const [lim, st] of [[500, 0.45], [1000, 0.9], [2500, 1], [10000, 1]]) if (N.x >= lim && saw < lim) { const late = N.x > lim * 1.25; saw = lim; if (!late) { ctx.look(st, [-16.5, 0.9, 9], `${N.r}:${lim}a`); if (lim > 500) { ctx.look(st, [2, 0.9, 0], `${N.r}:${lim}b`); ctx.look(st, [27, 0.9, 14], `${N.r}:${lim}c`); } } }
    shout = shout.filter((h) => (h.t += dt) < 1.7); for (const h of shout) { const o = h.e || h.f, y = h.e ? o.y + 1.95 : (o.y ?? 0) + 2.05, d = eyeAt.set(o.x, y, o.z).distanceTo(ctx.camera.position), u = h.t / 1.7; if (d < NEAR || ctx.elsewhere() || !onQuay(o)) continue; words.put(h.s, o.x, y + u * 0.7, o.z, Math.max(0.3, d * 0.03) * h.big * Math.min(1, h.t * 9) * (h.t < 0.2 ? 1.25 : 1), 0.4, h.col, clamp((1 - u) * 3)); }
  }
  // where it is just now: once a picture, and before that when somebody sits on its wing (core/ride.js): he goes with it in the same picture
  let sailed = null, warm = false, tau = -9;
  function sail(S, s) {
    vis = pose(S, s, P) && P.k > 0.01; plane.visible = vis; const n = shown(S, s); tau = n.ph === 'bet' ? BET - n.left : n.ph === 'gone' && n.a > REST - 1 ? n.a - REST : -9; warm = tau > REV;
    if (vis) { const j = warm ? Math.sin(T * 47) * 0.012 : 0; plane.position.set(P.x, P.y + Math.abs(j), P.z); plane.rotation.set(-P.pitch, P.yaw, P.roll + j * 0.8); plane.scale.setScalar(P.k); } return n;
  }
  if (ctx.place) ctx.place.plane = { group: plane, P, get N() { return N; }, how: () => ctx.machine().state.how || 0, sail() { const S = ctx.machine().state; sailed = V.now() - LATE; this.now = sail(S, sailed); } };
  const riding = () => !!(ctx.place && ctx.place.ride && ctx.place.ride.wing);
  function knock() { // whoever stands on the strip: the moving plane throws him into the water, the standing one is just in the way
    const b = ctx.body, rides = ctx.place && ctx.place.ride; if (b.path || ctx.mine() || P.k <= 0 || P.y > 3.2 || b.y > P.y + 1.9 || b.y + 1.7 < P.y + 0.3) return; const dx = b.x - P.x, dz = b.z - P.z, sy = Math.sin(P.yaw), cy = Math.cos(P.yaw), along = dx * sy + dz * cy, side = dx * cy - dz * sy; if (rides && rides.jumped(b, along, side)) return; if (Math.abs(side) > 2.35 || along < -2.1 || along > 1.9) return;
    if (P.v > 0.3) { const [u, lat] = onStrip(b.x, b.z); for (const s of lat < 0 ? [-1, 1] : [1, -1]) for (const far of [5, 6.5, 8]) { const [x, z] = strip(Math.max(u, 1) + sy * 0, lat * 0 + s * far), f = b.P.floorAt(x, z, 0); if (f && f.kind === 'water') { ctx.shake(0.6); ctx.look(0.3, [b.x, b.y, b.z]); b.carry({ points: [['me'], [x, f.y - 0.2, z]], secs: 0.95, arc: 1.7, look: false }); return; } } return; }
    if (Math.abs(side) > 0.55 && (along < -0.15 || along > 0.85)) return; const k = Math.abs(side) > 0.55 ? (along > 0.35 ? [0, 0.88 - along] : [0, -0.18 - along]) : [Math.sign(side || 1) * 0.58 - side, 0], x = b.x + k[0] * cy + k[1] * sy, z = b.z - k[0] * sy + k[1] * cy; if (!b.P.blocked(x, z, b.y, 0.28)) { b.x = x; b.z = z; b.vx = b.vz = 0; }   // (between the wings one can stand; the body and the wings' roots are solid)
  }

  return {
    // AUTO (core/auto.js) lays his bets for each flight, at the dials as they stand now; the money he takes himself, unless a dial takes it
    twice: () => desk.spot('double'), auto: { on: sock, at: [1.0, 1.1, 0.33], rx: -0.95, w: 0.32, h: 0.19, d: 0.03, shown: () => ctx.mine(), take: (L) => L.map(({ n, on }) => ({ n, on: { i: on.i, auto: desk.auto(on.i) } })), skin: { body: '#a01c24', rim: '#e8c987', face: '#10243c', ink: '#ffe0a0', on: '#ffd24a' } },
    clock: V, cam: cam_, get shown() { return N; }, get plane() { return P; }, path: { flight, ground, away },
    desk, slot,
    go() { const R = running(); if (R.length) take(R[0].on.i); else if (desk.purse.sum && !slot(0).n) return desk.lay(0); else return desk.again(); return true; },
    key: (code) => (['KeyF', 'KeyG'].includes(code) ? true : code === 'KeyR' ? desk.again() || true : null), wheel: (d) => desk.wheel(d),
    point(ray, type) { const d = desk.point(ray, type); if (d || desk.hot || type !== 'pointerdown' || !running().length || !P.fly) return d; eyeAt.set(P.x, P.y + 1, P.z); if (ray.ray.distanceToPoint(eyeAt) < Math.max(3, ray.ray.origin.distanceTo(eyeAt) * 0.06)) take(running()[0].on.i); return null; },   // (the plane itself, too)
    told(e) { if (e.k !== 'live') return; if (e.what === 'took') for (const q of e.took) due.push({ ...q, r: ctx.machine().state.r }); },
    async play() {}, restore() {}, idle() {},
    clk,
    frame(dt) {
      T += dt; const M = ctx.machine(); if (!M) return; const S = M.state, s = sailed ?? V.now() - LATE, was = N; sailed = null; N = shown(S, s); if (N.x < 100) N.x = N.ph === 'bet' ? 0 : 100;
      if (N.ph === 'fly' && was.ph === 'bet' && held.length) desk.flown(held); if (heldR !== N.r) { heldR = N.r; held = []; asked = Object.fromEntries(Object.entries(asked).filter(([k]) => parseInt(k, 10) >= N.r)); } { const L = M.bets.filter((b) => b.who === ctx.me && b.r === N.r); if (L.length || (N.ph === 'bet')) held = L; }
      due = due.filter((d) => { if (d.r !== N.r) return false; if (N.ph === 'fly' && N.x < d.x) return true; const k = d.r + ':' + d.i, mine = d.who === ctx.me; if (!(mine && asked[k])) { if (mine) asked[k] = d.x; const b = M.bets.find((o) => o.who === d.who && o.on.i === d.i && o.r === d.r); out(d.who, b ? b.n : 0, d.x, d.got, mine, d.i); } return false; });
      // the plane
      sail(S, s); if (was.ph !== N.ph) { if (N.ph === 'fly') ctx.sound('plane_engine', [P.x, P.y, P.z]); if (N.ph === 'gone') { ctx.sound('plane_gone', [P.x, P.y, P.z]); ctx.sound(['plane_cloud', 'plane_bang'][S.how] || 'plane_gone', [P.x, P.y, P.z]); } if (N.ph === 'bet') { ctx.sound('plane_land', [P.x, P.y, P.z]); } }
      if (vis) { const rps = tau > 4.6 && tau < REV ? 9 : 26; spin += dt * rps; prop.rotation.z = spin * 1.7; disc.visible = rps > 12; if (P.k < 0.99 || plane.position.distanceToSquared(ctx.camera.position) > 700) disc.visible = false; }
      wave = Math.max(0, wave - dt); const hello = (tau > REV + 0.5 && tau < 7.7) || wave > 0; arm.rotation.z += ((hello ? -0.35 + Math.sin(T * 11) * 0.45 : -2.7) - arm.rotation.z) * Math.min(1, dt * 14);
      const low = vis && P.y < 3.4 && (() => { const [u, l] = onStrip(P.x, P.z); return u > -4 && u < 10.2 && Math.abs(l) < 1.5; })(); shade.visible = low; if (low) { const h = P.y - 0.957; shade.position.set(P.x, 0.972, P.z); shade.rotation.y = P.yaw; shade.scale.set(1.9 * (1 - h * 0.18), 1, 1.5 * (1 - h * 0.18)); shade.material.opacity = 0.42 * (1 - h / 2.5); }
      puffs(S, s); words.begin(); const cam = ctx.camera.position; const other = ctx.elsewhere();   // (he sits at another game: no numbers of ours over it; walls, the volcano, houses hide them always)
      // the number that hangs over it, as big on the screen from anywhere
      if (riding() && N.ph !== 'bet') { v3.set(0, 2.62, 5.6).applyEuler(plane.rotation).add(plane.position); col.copy(N.ph === 'gone' ? COL.gone : COL.fly); if (N.ph === 'fly') col.lerp(COL.hot, clamp((N.x - 200) / 800)); words.put(fx(N.x), v3.x, v3.y, v3.z, 0.72, 0, col, 1); }   // (whoever sits on the wing has it before him, over the nose)
      else if (!other && N.ph !== 'bet' && (N.ph === 'fly' || N.a < 2.3)) { const g = N.ph === 'gone'; if (g) flight(S.ph === 'gone' ? S.at - S.off : tOf(N.x / 100), q); const o = g ? q : P, d = Math.hypot(o.x - cam.x, o.y - cam.y, o.z - cam.z), size = Math.max(0.62, d * (N.x >= 1000 ? 0.072 : 0.06)) * (g ? 1 + 0.5 * Math.exp(-N.a * 7) : 1), jig = N.x >= 500 && !g ? 1 + 0.03 * Math.sin(T * 9) : 1; col.copy(g ? COL.gone : COL.fly); if (!g) col.lerp(COL.hot, clamp((N.x - 200) / 800)); words.put(fx(N.x), o.x, o.y + 1, o.z, size * jig, 0.62 + 1.25 / size, col, g ? clamp((2.3 - N.a) * 2) : 1); }
      people(S, s, dt); words.end();
      chute = chute.filter((c) => (c.t += dt) < 9 && c.y > -0.6); let n = 0; for (const c of chute) { const k = Math.exp(-c.t * 1.2); c.x += (c.vx * k + 0.35) * dt; c.z += (c.vz * k + 0.5) * dt; c.y -= dt * (1.7 + 3 * Math.exp(-c.t * 2.5)); const sw = Math.sin(c.t * 2 + c.seed) * 0.28, sz = clamp(c.t * 3.5) * clamp((9 - c.t) * 1.5) * (c.col === GOLD ? 1.25 : 0.9); m4.compose(v3.set(c.x + sw * 0.8, c.y, c.z), qt.setFromEuler(e3.set(sw * 0.5, c.seed, sw)), sc.setScalar(sz)); chutes.setMatrixAt(n, m4); chutes.setColorAt(n++, c.col); } chutes.count = n; chutes.visible = n > 0; if (n) { chutes.instanceMatrix.needsUpdate = true; chutes.instanceColor.needsUpdate = true; }
      // the board, when somebody is near enough to read it
      if ((boardAt -= dt) < 0 && Math.hypot(cam.x - ctx.at[0], cam.z - ctx.at[2]) < 45) { boardAt = 0.1; write({ big: N.ph === 'bet' ? w(['ULOZI', 'BETS']) : '×' + fx(N.x), red: N.ph === 'gone', left: N.ph === 'fly' && ctx.mine(), ...notes(), last: N.ph === 'fly' && S.ph === 'gone' ? S.last.slice(1) : S.last }); }
      if (vis) knock();
      // his screen
      const list = ctx.mine() || N.ph === 'bet' ? [] : held; if (list.length) hud.draw({ x: '×' + fx(N.x), gone: N.ph === 'gone', line: N.ph === 'gone' && N.a > 1.8 && held.some((b) => !b.got && asked[b.r + ':' + b.on.i]) ? w(['linija je bila prespora', 'the line was too slow']) : '', bets: list.map((b) => { const late = !b.got && N.ph === 'gone' && N.a > 1.8, a = b.got ? b.x : late ? 0 : asked[b.r + ':' + b.on.i]; return { i: b.on.i, n: b.n, st: a && a <= N.x ? 'won' : N.ph === 'gone' ? 'lost' : 'on', now: a && a <= N.x ? b.got || worth(b.n, a) : worth(b.n, N.x), at: a ? fx(a) : '' }; }) }); else hud.draw(null);
      { const at = ctx.machine().at; clk.frame(dt, { at, open: at > 0, seat: ctx.mine() ? 0 : -1, mine: ctx.mine() }); }
      desk.frame(dt, Math.hypot(cam.x - ctx.at[0], cam.z - ctx.at[2]) < 26);
      // his eyes at the stand follow it
      { const fly = ctx.mine() && (N.ph === 'fly' || (N.ph === 'gone' && N.a < 1.2)); let a = BASE[0], e = BASE[1]; if (fly) { [a, e] = ang(P.x, P.y + 1.6, P.z); a = clamp(a, yawM - 0.5, yawM + 0.5); e = clamp(e * 0.72, -0.2, 0.36); } if (!ctx.mine()) { eyA = a; eyE = e; } const k = 1 - Math.exp(-dt * 2.6); eyA += (a - eyA) * k; eyE += (e - eyE) * k; cam_.look[0] = eyeL.x + Math.sin(eyA) * Math.cos(eyE) * 6; cam_.look[1] = eyeL.y + Math.sin(eyE) * 6; cam_.look[2] = eyeL.z + Math.cos(eyA) * Math.cos(eyE) * 6; }
      void RATE;
    },
    dispose() { removeEventListener('keydown', key); clk.dispose(); desk.dispose(); hud.dispose(); words.dispose(); smoke.dispose(); const K = ctx.crowd(); if (K && K.look) K.look.sky = null; for (const m of own) { m.geometry.dispose(); m.material.dispose(); if (m.dispose) m.dispose(); } bt.dispose(); sock.remove(root); },
  };
}
