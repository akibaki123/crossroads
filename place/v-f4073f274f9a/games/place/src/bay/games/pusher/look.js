// THE COIN PUSHER as it is seen and played. Everything with the hands: his coin hangs from his fingers over the shelf, the mouse carries it sideways, a click lets it go (held down: one after another), the right button lets it roll to the front;
// what falls into the shell jumps out to him by itself. What lies where: pool.js; whose it is: rules.js; the chest: chest.js; the wave: swell.js.
import { rest } from '../../core/breath.js';
import * as THREE from 'three';
import { shineMat, gloss } from '../shine-kit/stuff.js';
import { makeLights } from '../shine-kit/lights.js';
import { makeText } from '../shine-kit/text.js';
import { makeCoins } from '../shine-kit/coins.js';
import { makePool, makeGlow } from '../treasure/quads.js';
import { KINDS, R0, H0, BOX, FALL, DROPZ, GRIP, HZ, RAPIER, load, unpack, shelfZ, lift, WAVE, PH } from './pool.js';
import { COIN, KEEP, Runner } from './rules.js';
import { chest, MAKE, coinGeo, coinArt, board, studs, LAMPS, LID, lidAt, CLAM, KEG, SHELF, BOWL, clamH } from './chest.js';
import { makeSwell, swellAt } from './swell.js';
import { makeHand } from './hand.js';
import { trove, BIRD, PARROT, PERCH, JAW, EYES, SKULL } from './trove.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), HUES = [0xffc93a, 0xffd452, 0xffbe30, 0xffcf48, 0xffdc70], hue = (id) => HUES[(id * 7) % 5], MANY = 400, LATE = 0.3, HEAP = 44, REACH = BOX.W - 0.1;

export async function build(ctx) {
  const G = ctx.socket, own = [], add = (m) => { G.add(m); own.push(m); return m; }, yaw = G.rotation.y, W = (x, y, z) => { const c = Math.cos(yaw), n = Math.sin(yaw); return [ctx.at[0] + x * c + z * n, ctx.at[1] + y, ctx.at[2] - x * n + z * c]; };
  const uni = { uPush: { value: Array.from({ length: 14 }, () => V()) }, uGlow: { value: new Float32Array(14) } }, mat = shineMat(ctx.renderer, { buttons: uni, gloss: 0.9 }); await rest(); const birds = trove(); await rest(); const body = add(new THREE.Mesh(chest(birds), mat)); await rest(); body.castShadow = body.receiveShadow = true;
  await rest();
  const art = coinArt(ctx.renderer, String(COIN)), cm = new THREE.MeshStandardMaterial({ ...art, metalness: 0.82, roughness: 0.25, envMap: gloss(ctx.renderer), envMapIntensity: 1.7, normalScale: new THREE.Vector2(0.9, 0.9) }); cm.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * diffuseColor.rgb * vec3(.42, .38, .24);'); };
  await rest();
  const coins = add(new THREE.InstancedMesh(coinGeo(R0, H0), cm, MANY)); coins.frustumCulled = false; coins.receiveShadow = true; coins.setColorAt(0, new THREE.Color(1, 1, 1)); const gems = makePool({ ...MAKE, ...BIRD }, { pearl: 5, tooth: 5, compass: 5, bird: 1, beak: 1, wing: 2 }, mat); G.add(gems.mesh);
  await rest();
  const sheet = add(new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.5625), new THREE.MeshStandardMaterial({ map: board(ctx.renderer, [1, 2, 3].map((k) => [KINDS[k].id, KINDS[k].worth * COIN])), transparent: true, alphaTest: 0.4, roughness: 0.85, emissive: 0xffffff, emissiveIntensity: 0.32 }))); sheet.material.emissiveMap = sheet.material.map; sheet.position.set(...lidAt(0, LID.d * 0.49, 0.032)); sheet.rotation.x = LID.rx;
  await rest();
  const [front, rim] = studs(), L = makeLights(ctx, G, [{ run: 'front', at: front, c: 0xffd070, r: 0.018 }, { run: 'lid', at: rim, c: 0xffd070, r: 0.021 }], [{ at: [0, 0.012, 1.5], size: [2.4, 1.3], c: 0xffa040, k: 0.3 }, { at: [0, BOX.BED + 0.3, BOX.BACK + 0.01], size: [1.7, 0.4], c: 0xffc050, wall: true, k: 0.16 }]);
  await rest();
  const X = makeText(ctx, G, { most: 24, edge: '#4a1206' }), plus = X.num([0, 0.5, CLAM.z + 0.24], 0.27, { gold: true, big: 0, rx: -0.5 }), num = X.num([0, 0.258, BOX.EDGE + 0.063], 0.125, { tint: 0xffe27a, wide: 0.5, rx: -0.12 }), sparks = makeCoins(ctx, G, { most: 60, r: 0.05, floor: 0.02 }), glow = makeGlow(96); G.add(glow.mesh); const sea = makeSwell(G), hand = makeHand(mat, { k: 1.15, sleeve: 2.3 }); G.add(hand.mesh);
  load();
  // ---- the pile this page shows: the keeper's own, or one of its own that hears of every coin
  let R = null, mine = false, still = null, stillOf = '', T = 0, nearAt = -9, waiting = null, fixed = 0;
  function pile(t) {
    const S = ctx.machine().state; if (!S.run || !RAPIER) { if (R && !mine) { R = null; } else if (R) { R.dispose(); R = null; } if (stillOf !== S.pile) { stillOf = S.pile; const gone = new Set(S.gone); still = unpack(S.pile).filter((c) => !gone.has(c.id)).map((c) => ({ ...c, a: [...c.p, ...c.q], z: [...c.p, ...c.q], o: null })); } return null; }
    if (KEEP.run && KEEP.run.t0 === S.run.t0 && t - KEEP.at < 1.5) { if (R && R !== KEEP.run && mine) R.dispose(); R = KEEP.run; mine = false; R.to(t); return R; }
    if (!R || !mine || R.t0 !== S.run.t0) { R = new Runner(S); mine = true; waiting = null; }
    const behind = (t - LATE - R.t0) * HZ - R.P.n; if (behind > WAVE + 60) { R.dispose(); R = new Runner(S); waiting = null; }
    R.to(t - LATE, behind > 30 ? 14 : 6, () => { if (waiting && R.P.n >= waiting.n) { const f = R.anew(waiting, waiting.inn); if (f > 0.01) fixed++; waiting = null; } }); return R;
  }
  // ---- what lies in the shell, what falls into it, what is thrown about: only seen
  const heap = [], fly = [], rnd = ctx.rng, spot = (i) => { const lay = Math.floor(i / 15), a = i * 2.39996, q = Math.sqrt((i % 15 + 0.6) / 15) * (0.66 - lay * 0.07), x = Math.sin(a) * CLAM.rx * q, z = CLAM.z + Math.cos(a) * CLAM.rz * q * 0.9; return { x, z, y: Math.max(clamH(x, z), CLAM.y + 0.01) + 0.03 + lay * 0.027 }; };
  const layIn = (k = 0, id = rnd.int(4000)) => { if (heap.length >= HEAP) { const i = heap.findIndex((c) => !c.k); heap.splice(i < 0 ? 0 : i, 1)[0]; } const used = new Set(heap.map((c) => c.i)); let i = 0; while (used.has(i)) i++; const p = spot(i), r = 0.3 + 0.35 * Math.hypot(p.x / CLAM.rx, (p.z - CLAM.z) / CLAM.rz), q = new THREE.Quaternion().setFromEuler(new THREE.Euler((p.z - CLAM.z) / CLAM.rz * -r + (rnd.next() - 0.5) * 0.3, rnd.next() * 6, p.x / CLAM.rx * r + (rnd.next() - 0.5) * 0.3)); const c = { i, k, id, p: V(p.x, p.y + (k === 1 ? 0.03 : 0), p.z), q, hid: false }; heap.push(c); return c; };
  const LIES = 0.55, toHim = () => { const w = ctx.machine().seats[0], f = w && !ctx.mine() && ctx.friends().find((q) => q.id === w); return f ? G.worldToLocal(V(f.x, f.y + 1.2, f.z)) : ctx.mine() ? V(KEG[0], KEG[1] + 0.1, KEG[2]) : V(0, 1.2, 2.2); };   // s a coin lies in the shell before it is his
  let shown = 0, wins = 0, winT = 0, had = 0, blaze = 0; const tmp = V(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), P = V(), M4 = new THREE.Matrix4(), ONE = V(1, 1, 1), SC = V(), C = new THREE.Color(), INV = new THREE.Matrix4();
  function left(o) { // something has gone over the edge
    const at = W(...o.p); if (o.to === 'sea') { fly.push({ k: o.k, id: o.id, sea: 1, p: V(...o.p), v: V(...o.v).multiplyScalar(0.8), q: new THREE.Quaternion(...o.q), w: V(rnd.next() * 6, 2, 3), t: 0 }); ctx.sound('pusher_sea', at); return; }
    const c = layIn(o.k, o.id); c.hid = true; const p = V(...o.p), v = V(...o.v), y = c.p.y, t = (v.y + Math.sqrt(v.y * v.y + 2 * 9.81 * Math.max(0.02, p.y - y))) / 9.81; fly.push({ k: o.k, id: o.id, to: c, p, v: V((c.p.x - p.x) / t, v.y, (c.p.z - p.z) / t), q: new THREE.Quaternion(...o.q), w: V(4 + rnd.next() * 7, rnd.next() * 3, (rnd.next() - 0.5) * 6), t: 0, end: t, hop: 0 });
    wins += KINDS[o.k].worth; winT = 1.1; joy = Math.min(1.6, joy + 0.12 + KINDS[o.k].worth * 0.04); pop = 1; chew = 0.5 + Math.min(1.6, wins * 0.07); if (wins >= 12 && wins - KINDS[o.k].worth < 12) { L.mood('big', 2.4); blaze = 1; for (const q of [-0.5, 0, 0.5]) sparks.burst([q, 0.62, 0.5], 9, { v: 1.3, up: 2.6, spread: 0.8 }); }
    if (o.k) { L.mood('big', 3.2); blaze = 1; ctx.sound('pusher_pearl', at); ctx.cheer(o.k === 3 ? 0.55 : 0.4); setTimeoutish(t, () => sparks.spark([c.p.x, c.p.y + 0.05, c.p.z], 26, [0xffffff, 0xffe28a, 0xff9ac0], 2.4, 0.5)); } else if (winT > 0 && wins >= 5) L.mood('win', 1.2); if (wins >= 12 && wins - KINDS[o.k].worth < 12) ctx.look(0.4);
  }
  const later = [], setTimeoutish = (s, f) => later.push([T + s, f]);
  // ---- his hand
  const aim = { mine: 0, over: false, x: 0, on: false, down: false, t: 0, held: 0, pad: 1, roll: 0, touched: -9 }, ray = new THREE.Ray(), H = V(), plane = new THREE.Plane(), at = V(0, FALL, DROPZ), poor = () => ctx.gold() < COIN;
  const let_ = (r) => { if (aim.pad < 0.35) return null; aim.pad = 0; aim.t = 0; aim.roll = r; ctx.sound('pusher_drop', W(at.x, at.y, at.z)); return { x: Math.round(at.x * 1000) / 1000, r }; };
  function point(rc, type) {
    if (!ctx.mine()) return null; INV.copy(G.matrixWorld).invert(); ray.copy(rc.ray).applyMatrix4(INV); aim.touched = T; if (type === 'pointerup') { aim.down = false; return null; }
    { plane.setFromNormalAndCoplanarPoint(P.set(0, 0, 1), tmp.set(0, 0, DROPZ)); if (ray.intersectPlane(plane, H)) { aim.x = clamp(H.x, -REACH, REACH); aim.on = true; aim.over = Math.abs(H.x) < REACH + 0.04; } }
    if (type === 'pointerdown') { aim.down = true; aim.held = 0; at.x = aim.x; if (poor()) { aim.pad = 0.36; return { ask: { k: 'play', bet: { n: COIN, on: { x: 0, r: 0 } } } }; } const on = let_(0); if (on) aim.mine = on.x; return on ? { ask: { k: 'play', bet: { n: COIN, on } } } : true; }
    if (type === 'back') { at.x = aim.x; if (poor()) return true; const on = let_(1); return on ? { ask: { k: 'play', bet: { n: COIN, on } } } : true; } return true;
  }
  const put = (i, k, p, q, s, id) => { M4.compose(p, q, SC.setScalar(s)); if (k) { gems.put(KINDS[k].id, M4); return i; } if (i >= MANY) return i; coins.setMatrixAt(i, M4); coins.setColorAt(i, C.set(hue(id))); return i + 1; };
  let was = null, puff = 0, tookT = -9, joy = 0, pop = 0, chew = 0, lookAt = 0;
  // ---- the parrot on the chest's side: looks at the coin in the hand, hops at what falls, beats its wings when much falls; else it preens and dozes
  const BM = new THREE.Matrix4(), BQ = new THREE.Quaternion(), BE = new THREE.Euler(), B = { yaw: 0.6, hx: 0, hy: 0, y: 0, flap: 0 };
  function parrot(dt, my) {
    const s = Math.min(1, dt * 7), busy = joy > 0.08, doze = !my && !busy ? 1 : 0, peck = Math.max(0, Math.sin(T * 0.37) - 0.9) * 10; joy = Math.max(0, joy - dt * 0.42);
    lookAt += ((my ? at.x : Math.sin(T * 0.31) * 0.8) - lookAt) * s; B.yaw += ((my ? 1.1 : 0.75) + (busy ? 0.3 * Math.sin(T * 6) : 0) - B.yaw) * s; const aim_ = my ? clamp(0.55 - lookAt * 0.5, -0.5, 1.1) : Math.sin(T * 0.53) > 0.2 ? 0.5 : -0.5; B.hy += (aim_ * (1 - peck) - 1.9 * peck - B.hy) * s; B.hx += ((my ? -0.12 : 0.1 + doze * 0.18 * Math.sin(T * 0.7)) + 0.45 * peck - B.hx) * s;
    const jump = busy ? Math.abs(Math.sin(T * 9)) * 0.055 * Math.min(1, joy * 1.6) : 0; B.flap += ((joy > 0.55 ? 1 : joy > 0.2 ? 0.35 : 0) - B.flap) * Math.min(1, dt * 10); BM.compose(P.set(PERCH[0], PERCH[1] + jump, PERCH[2]), BQ.setFromEuler(BE.set(0.05 * Math.sin(T * 1.7), B.yaw, 0.03 * Math.sin(T * 1.1), 'YXZ')), SC.setScalar(1.5)); gems.put('bird', BM);
    M4.compose(P.set(...PARROT.neck), BQ.setFromEuler(BE.set(B.hx + (busy ? 0.18 * Math.sin(T * 13) : 0), B.hy, 0.12 * Math.sin(T * 0.9), 'YXZ')), ONE).premultiply(BM); gems.put('beak', M4); const w = B.flap * (1.35 + 0.95 * Math.sin(T * 27)); for (const q of [-1, 1]) { M4.compose(P.set(q * PARROT.wing[0], PARROT.wing[1], PARROT.wing[2]), BQ.setFromEuler(BE.set(0.25 * (1 - B.flap), q < 0 ? Math.PI : 0, 0.1 + w, 'YXZ')), SC.set(1, 1 + 0.45 * B.flap, 1)); gems.put('wing', M4.premultiply(BM)); }
  }
  function frame(dt) {
    T += dt; const cam = ctx.camera.position, d = Math.hypot(cam.x - ctx.at[0], cam.z - ctx.at[2]), t = ctx.now(); if (d > 48) { G.visible = false; return; } G.visible = true; if (d < 26 && T - nearAt > 2.5) { nearAt = T; ctx.ask({ near: 1 }); }
    const r = pile(t), P_ = r ? r.P : null, S = ctx.machine().state, n = r ? P_.n + clamp((t - (mine ? LATE : 0) - r.t0) * HZ - P_.n, 0, 1) - 1 : S.sn, k = r ? n + 1 - P_.n : 1, my = ctx.mine(); if (r) for (const o of r.seen.splice(0)) left(o);
    uni.uPush.value[SHELF].set(0, BOX.BED + 0.004 + BOX.THICK / 2 + lift(n), shelfZ(n)); const w = swellAt(n); sea.frame(T, w); const ph = ((n % WAVE) + WAVE) % WAVE;
    if (r && was !== null) { const hit = (a) => was < a && ph >= a && ph - a < 30; if (hit(PH.go)) { ctx.sound('pusher_shove', W(0, 0.5, -0.4)); puff = 0.5; } if (hit(WAVE - 80)) ctx.sound('pusher_wave', W(0, 0, -3)); if (hit(PH.there + 60) && wins && winT <= 0) wins = 0; } was = ph;
    if (puff > 0) { puff -= dt; for (let i = 0; i < 2; i++) sparks.spark([(rnd.next() - 0.5) * 2.1, 0.74 + rnd.next() * 0.1, -0.78 - rnd.next() * 0.2], 1, [0xffffff, 0xd8f4ff, 0xffe8dc], 1.5, 0.35); }
    // every coin where it is now
    let i = 0, tw = 0; const list = r ? P_.L : still || []; for (const c of list) { const a = c.a, z = c.z; P.set(a[0] + (z[0] - a[0]) * k, a[1] + (z[1] - a[1]) * k, a[2] + (z[2] - a[2]) * k); if (c.o) { const e = Math.exp(-dt * 9); for (let j = 0; j < 3; j++) c.o[j] *= e; P.x += c.o[0]; P.y += c.o[1]; P.z += c.o[2]; if (Math.abs(c.o[0]) + Math.abs(c.o[1]) + Math.abs(c.o[2]) < 1e-4) c.o = null; } Q.set(a[3], a[4], a[5], a[6]); Q2.set(z[3], z[4], z[5], z[6]); Q.slerp(Q2, k); i = put(i, c.k, P, Q, 1, c.id);
      if (d < 6 && P.z > BOX.EDGE - 0.03 && P.y > BOX.BED - 0.05) glow.at(P.x, P.y + 0.02, P.z + 0.02, 0.1, '#fff0a0', 0.34 + 0.3 * Math.sin(T * 10 + c.id));   // (it hangs over the edge: any moment now)
      if (d < 9) { if (c.k) glow.at(P.x, P.y + 0.03, P.z, 0.2 + 0.03 * Math.sin(T * 3 + c.id), c.k === 1 ? '#ffd8f0' : '#ffd060', 0.3); const s = Math.sin(T * 0.9 + c.id * 2.7); if (s > 0.985 && tw < 30) { tw++; glow.at(P.x + ((c.id * 13) % 7 - 3) * 0.012, P.y + 0.015, P.z + ((c.id * 5) % 7 - 3) * 0.012, 0.05 * (1 + (s - 0.985) * 60), '#fff2c0', (s - 0.985) * 66); } } }
    if (r) for (const h of r.hits.splice(0)) if (h.s > 1.4) { ctx.sound('pusher_land', W(...h.p)); if (d < 8) sparks.spark([h.p[0], h.p[1] + 0.03, h.p[2]], 3, [0xfff0b0], 0.9, 0.28); }
    for (let j = later.length - 1; j >= 0; j--) if (T >= later[j][0]) later.splice(j, 1)[0][1]();
    // over the edge: into the shell with a small hop, or into the sand
    for (let j = fly.length - 1; j >= 0; j--) { const f = fly[j]; f.t += dt; f.v.y -= 9.81 * dt; f.p.addScaledVector(f.v, dt); Q.setFromAxisAngle(tmp.copy(f.w).normalize(), f.w.length() * dt); f.q.premultiply(Q); if (f.sea) { const u = clamp((f.t - 0.42) / 0.5); if (f.p.y < 0.03) { f.p.y = 0.03 - u * 0.07; f.v.set(0, 0, 0); f.w.multiplyScalar(0.7); } if (u >= 1) { fly.splice(j, 1); continue; } i = put(i, f.k, f.p, f.q, 1 - u * 0.5, f.id); continue; }
      if (f.back) { const u = clamp(f.t / f.end); f.p.lerpVectors(f.from, f.back, f.s ? u : u * u * (3 - 2 * u)); f.p.y += Math.sin(u * 3.14) * 0.35; if (u >= 1) { fly.splice(j, 1); continue; } i = put(i, f.k, f.p, f.q, f.s || 1 - 0.3 * u, f.id); continue; }
      if (f.t >= f.end) { if (!f.hop) { ctx.sound('pusher_fall', W(f.p.x, f.p.y, f.p.z)); if (d < 9) sparks.spark([f.to.p.x, f.to.p.y + 0.02, f.to.p.z], 4, [0xffffff, 0xffe28a], 1.2, 0.3); } if (f.hop++ < 1 && !f.k) { f.p.copy(f.to.p); f.v.set(0, 0.9, 0); f.t = 0; f.end = 0.183; f.w.multiplyScalar(0.5); } else { f.to.hid = false; fly.splice(j, 1); i = put(i, f.k, f.to.p, f.to.q, 1, f.id); continue; } } else if (f.hop) f.q.slerp(f.to.q, 1 - Math.exp(-dt * 16)); i = put(i, f.k, f.p, f.q, 1, f.id); }
    { let took = false; for (let j = heap.length - 1; j >= 0; j--) { const c = heap[j]; if (c.hid) continue; if ((c.t = (c.t || 0) + dt) > LIES) { heap.splice(j, 1); took = true; fly.push({ k: c.k, id: c.id, back: toHim(), from: c.p, p: c.p.clone(), q: c.q, v: V(), w: V(6, 3, 2), t: -rnd.next() * 0.12, end: 0.45 }); } i = put(i, c.k, c.p, c.q, 1, c.id); } if (took && T - tookT > 0.25) { tookT = T; ctx.sound('pusher_take', W(0, 0.2, CLAM.z)); } }
    // his own coins on the keg, as many as he has, more or less
    const g = my ? ctx.gold() : 0, own_ = Math.min(34, g < COIN ? 0 : Math.ceil(2 + Math.sqrt(g / COIN) * 1.7)); had += (own_ - had) * Math.min(1, dt * 9); for (let j = 0; j < Math.round(my ? had : 9); j++) { const h = Math.floor(j / 4), a = (j % 4) * 1.571 + h * 0.55; P.set(KEG[0] + Math.sin(a) * 0.092, KEG[1] + 0.005 + H0 / 2 + h * (H0 + 0.001), KEG[2] + Math.cos(a) * 0.092); Q.setFromAxisAngle(tmp.set(0, 1, 0), j * 1.9); i = put(i, 0, P, Q, 1, j * 11); }
    // the coin in his fingers
    aim.pad = Math.min(1, aim.pad + dt * 6.2); const ready = my && !poor(); at.x += (aim.x - at.x) * (1 - Math.exp(-dt * 26)); hand.mesh.visible = my && d < 6; if (my && aim.down) { aim.held += dt; if (aim.held > 0.32 && !poor() && ctx.stage) { const on = let_(0); if (on) { aim.held = 0.32 - 0.17; ctx.send({ ask: { k: 'play', bet: { n: COIN, on } } }); } } } if (!my) { aim.down = false; aim.on = false; }
    if (hand.mesh.visible) { const u = 1 - aim.pad, bob = Math.sin(T * 2.6) * 0.006 * (aim.pad > 0.99 ? 1 : 0); tmp.set(at.x, FALL + bob + 0.05 * Math.sin(Math.min(1, u * 1.6) * 3.14), DROPZ + (aim.roll ? 0.1 : 0) * Math.sin(u * 3.14)); hand.over(tmp); const q = GRIP(at.x); if (ready && aim.pad > 0.3) { const e = (aim.pad - 0.3) / 0.7; Q.set(...q); P.copy(tmp); P.y += 0.05 * (1 - e); i = put(i, 0, P, Q, 0.55 + 0.45 * e, 3); }
      glow.at(at.x, BOX.BED + BOX.THICK + 0.03, DROPZ, 0.17 + 0.012 * Math.sin(T * 5), '#fff0b0', 0.55, 1); }
    parrot(dt, my); chew = Math.max(0, chew - dt); uni.uPush.value[JAW].set(0, chew > 0 ? -0.034 * Math.abs(Math.sin(T * 15)) : 0, 0); uni.uGlow.value[EYES] = chew > 0 ? 1.1 : 0.05 + 0.1 * Math.sin(T * 1.3); if (chew > 0) for (const q of [-1, 1]) glow.at(SKULL[0] + q * 0.047, SKULL[1] + 0.05, SKULL[2] + 0.13, 0.13, '#ff2030', 0.7 * Math.min(1, chew * 3));
    coins.count = i; coins.instanceMatrix.needsUpdate = true; coins.instanceColor.needsUpdate = true; gems.done();
    // what is in the shell, and the lights
    const c = ctx.money(); shown += (c - shown) * Math.min(1, dt * 12); if (Math.abs(c - shown) < 0.6) shown = c; num.set(ctx.machine().seats[0] ? String(Math.round(shown)) : ''); num.look({ big: 1 + 0.25 * clamp(winT) }); { pop = Math.max(0, pop - dt * 4.5); const v = winT > -0.5 && wins ? Math.min(1, (winT + 0.5) * 4) : 0; if (wins && v) plus.set('+' + wins * COIN); plus.look({ big: v * (0.62 + 0.5 * clamp(wins / 22) + 0.22 * pop) }); } winT -= dt; if (winT < -1.5) wins = 0; blaze = Math.max(0, blaze - dt * 0.5); uni.uGlow.value[BOWL] = (heap.length ? 0.2 : 0) + blaze * 0.25; if (heap.length) for (let j = 0; j < 2; j++) glow.at(Math.sin(j * 3 + 1) * 0.4, 0.2, CLAM.z, 0.4, '#ffb050', 0.14);
    { const k = 0.1 + 0.02 * Math.sin(T * 1.9) + blaze * 0.22 + 0.1 * clamp(joy); glow.at(0, 0.66, -0.34, 0.95, '#ffa030', k); glow.at(-0.45, 0.62, 0.05, 0.6, '#ffb848', k * 0.6); glow.at(0.45, 0.62, 0.05, 0.6, '#ffb848', k * 0.6); }   // (the gold lights its own box)
    for (const [x, y, z] of LAMPS) glow.at(x, y, z, 0.42 + 0.02 * Math.sin(T * 9 + x), '#ff9a30', 0.55); X.frame(); L.frame(dt); sparks.frame(dt); glow.done();
  }
  const VIEW = { at: W(0, 1.66, 1.72), look: W(0, 0.5, 0.02), sway: 0.16 };
  return {
    // AUTO (core/auto.js): his hand lets one go after another over the place where he let the last one go himself, or where the mouse is over the shelf
    auto: { at: [1.24, 0.3, 0.78], rx: -0.6, w: 0.34, h: 0.2, d: 0.04, shown: () => ctx.mine(), skin: { body: '#5a2f18', rim: '#ffc850', face: '#2a120a', ink: '#ffe27a', on: '#ffb52e' },
      next: () => (aim.down || aim.pad < 0.99 ? null : { gap: 0.9, cost: COIN, go() { at.x = aim.x = clamp((aim.over ? aim.x : aim.mine) + (rnd.next() - 0.5) * 0.12, -REACH, REACH); if (!aim.over) aim.mine = clamp(aim.mine, -REACH, REACH); const on = let_(0); return on ? { ask: { k: 'play', bet: { n: COIN, on } } } : null; } }) },
    cam: VIEW, point, frame, spy: () => ({ heap: heap.length, fly: fly.length, aim: { ...aim }, x: at.x, n: R ? R.P.n : -1, own: mine, coins: coins.count, fixed, still: !!still }), get run() { return R; },
    restore() {}, async play() { L.mood('spin', 0.6, 'front'); await ctx.wait(0.7); }, key: () => null, go: () => { const on = !poor() && let_(0); return on ? { ask: { k: 'play', bet: { n: COIN, on } } } : null; }, wheel: () => true,
    told(e) {
      if (e.k === 'live' && e.what === 'pile') { const S = ctx.machine().state; if (e.d && R && mine) R.q.push(...e.d); if (e.full && S.run && R && mine && R.t0 === S.run.t0) waiting = { n: S.sn, pile: S.pile, mv: S.mv, inn: S.inn.slice() }; if (e.d && !ctx.mine()) for (const q of e.d) if (!q[3]) { const s = R ? (q[4] - R.P.n) / HZ : 0; if (s > 0.12 && s < 2) fly.push({ k: 0, id: q[0], back: V(q[1], FALL, DROPZ), from: V(0.2, 1.05, 1.62), p: V(), q: new THREE.Quaternion(), v: V(), w: V(9, 2, 1), t: 0, end: s, s: 1 }); }   // (somebody else throws one in)
        if (e.d) for (const q of e.d) if (q[3]) { ctx.sound('pusher_gift', W(q[1], 0.6, DROPZ)); L.mood('tease', 1.2, 'lid'); puff = 0.7; } }
      if (e.k === 'sit') { aim.pad = 0; aim.x = at.x = 0; }
    },
    dispose() { if (R && mine) R.dispose(); for (const m of own) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); } gems.dispose(); L.dispose(); X.dispose(); sparks.dispose(); glow.dispose(); sea.dispose(); hand.dispose(); },
  };
}
