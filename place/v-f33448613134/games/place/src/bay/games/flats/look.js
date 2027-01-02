// The flats as they are seen: a block of eleven floors on an entrance, its three lowest floors the reels (blinds fall, go up on neighbours), all of it the bonus (the power goes out, lights come on from the ground up).
// Everything here only acts out what rules.js decided. A window is floor * 5 + column, floor 0 the lowest; the reels are floors 0 to 2 (row 0 of the rules is the top one).
import { rest } from '../../core/breath.js';
import * as THREE from 'three';
import { makeHype } from '../hype-kit/index.js';
import { Many } from '../../core/many.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SUMS, TIMES, FLOORS, COLS, BLIND, MONEY, LINES, lineWin, cell, colPay } from './rules.js';
import { bodies, WHO, part, box, cyl, rod, ball } from './people.js';
import { front, TIER, rooms, cards, slats, ROOM } from './art.js';
import { makeBoard, SOLID } from './desk.js';
import { winSecs } from '../shine-kit/hands.js';
// metres, in the socket's frame: +z the street
const W = 4.38, DEEP = 2.4, PX = 0.73, PY = 0.765, G = 1.95, H = G + PY * FLOORS + 0.2, Z = DEEP / 2, OW = 0.6, OH = 0.58, OY = 0.1;
const D = { W, D: DEEP, H, PX, PY, floor: (f) => G + f * PY, col: (c) => 0.17 + (c - 2) * PX };
const VIEWS = { play: [[0.1, 3.25, 4.75], [0.1, 2.32, Z]], cut: [[1.2, 8.4, 9.9], [0, 6.0, 0]] };   // where the eyes float, what they look at
const N = FLOORS * COLS, REEL = 15, winOf = (i) => (2 - (i % 3)) * COLS + Math.floor(i / 3), ORDER = [...SUMS.map((s) => s[0])], FIG = Object.fromEntries(WHO.map((k, i) => [k, i]));
const BLINDS = ['#b8a890', '#a89c94', '#c0ae88'], LURE = '#ff4a3a', GLOW = [0xffb040, 0xffb040, 0xffc840, 0xff9030, 0xff6a30, 0xff4a4a, 0xff50a0, 0xffffff];
const tier = (n) => (n < 6 ? 0 : n - 4);

export async function build(ctx) {
  const root = ctx.socket, own = [], keep = (m, o = root) => { m.frustumCulled = false; own.push(m); o.add(m); return m; }, S = ctx.stage, at = ctx.at, rnd = ctx.rng, M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), V1 = new THREE.Vector3(), K = new THREE.Color(), one = new THREE.Vector3(1, 1, 1), V2 = new THREE.Vector3();
  // ---- the building: one mesh, its picture painted, small things in corner colours on the picture's white strip
  const art = front(D), pos = [], nor = [], uv = [], col = [], face = (a, b, c, d, n, uvs, tint = [1, 1, 1]) => { for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(...[a, b, c, d][i]); nor.push(...n); uv.push(...uvs[i]); col.push(...(Array.isArray(tint[0]) ? tint[i] : tint)); } };
  await rest();
  const wall = (x0, y0, x1, y1, z = Z) => { if (x1 - x0 < 1e-4 || y1 - y0 < 1e-4) return; face([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [0, 0, 1], [[art.u(x0), art.v(y0)], [art.u(x1), art.v(y0)], [art.u(x1), art.v(y1)], [art.u(x0), art.v(y1)]]); };
  const x0 = D.col(0) - PX / 2, x1 = D.col(4) + PX / 2; wall(-W / 2, 0, W / 2, G); wall(-W / 2, G, x0, H); wall(x1, G, W / 2, H); wall(x0, D.floor(FLOORS), x1, H);
  const wt = [art.white, art.white, art.white, art.white], dim = [0.34, 0.26, 0.3], lit = [0.95, 0.9, 0.84];
  for (let f = 0; f < FLOORS; f++) for (let c = 0; c < COLS; c++) {
    const cx = D.col(c), y = D.floor(f), a = cx - PX / 2, b = cx + PX / 2, l = cx - OW / 2, r = cx + OW / 2, u = y + OY, v = u + OH, back = Z - 0.32; wall(a, y, b, u); wall(a, v, b, y + PY); wall(a, u, l, v); wall(r, u, b, v);
    face([l, u, back], [l, u, Z], [l, v, Z], [l, v, back], [1, 0, 0], wt, [dim, lit, lit, dim]); face([r, u, Z], [r, u, back], [r, v, back], [r, v, Z], [-1, 0, 0], wt, [lit, dim, dim, lit]); face([l, u, Z], [r, u, Z], [r, u, back], [l, u, back], [0, 1, 0], wt, [lit, lit, dim, dim]); face([l, v, back], [r, v, back], [r, v, Z], [l, v, Z], [0, -1, 0], wt, [dim, dim, lit, lit]);
    const e = 0.035, z = Z + 0.014, cr = f < 5 ? [1, 0.97, 0.88] : K.set(TIER[f - 3]).toArray(); for (const [p, q, s, t] of [[l - e, u - e, r + e, u], [l - e, v, r + e, v + e], [l - e, u, l, v], [r, u, r + e, v]]) face([p, q, z], [s, q, z], [s, t, z], [p, t, z], [0, 0, 1], wt, cr);
  }
  for (const s of [-1, 1]) { const X = s * W / 2, U = (z) => art.side(-s * z); face([X, 0, s * Z], [X, 0, -s * Z], [X, H, -s * Z], [X, H, s * Z], [s, 0, 0], [[U(s * Z), 0], [U(-s * Z), 0], [U(-s * Z), 1], [U(s * Z), 1]]); } face([W / 2, 0, -Z], [-W / 2, 0, -Z], [-W / 2, H, -Z], [W / 2, H, -Z], [0, 0, -1], [[art.side(-Z), 0], [art.side(Z), 0], [art.side(Z), 1], [art.side(-Z), 1]]); face([-W / 2, H - 0.12, Z], [W / 2, H - 0.12, Z], [W / 2, H - 0.12, -Z], [-W / 2, H - 0.12, -Z], [0, 1, 0], wt, [0.4, 0.33, 0.36]);
  const shell = new THREE.BufferGeometry(); for (const [n, a, k] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]]) shell.setAttribute(n, new THREE.Float32BufferAttribute(a, k));
  const P = [], CR = '#f4e6c4', IR = '#3a2a3c', cols = ['#3f8f6a', '#e0b040', '#c0573f', '#4d8ac0', '#d8c8a8'];
  for (let f = 0; f < FLOORS; f++) for (let c = 0; c < COLS; c++) { const x = D.col(c), y = D.floor(f); P.push(box(f < 5 ? CR : TIER[f - 3], x, y + OY - 0.02, Z + 0.045, OW + 0.1, 0.04, 0.1)); if (f > 2 && (f * 2 + c * 3) % 5 < 3) { const k = cols[(f * 3 + c) % 5]; P.push(box(k, x, y + 0.045, Z + 0.17, OW + 0.06, 0.15, 0.025), box('#b8a48c', x, y - 0.03, Z + 0.09, OW + 0.06, 0.03, 0.18), box(IR, x, y + 0.19, Z + 0.17, OW + 0.06, 0.018, 0.025), box(IR, x - OW / 2 - 0.02, y + 0.08, Z + 0.09, 0.02, 0.2, 0.17), box(IR, x + OW / 2 + 0.02, y + 0.08, Z + 0.09, 0.02, 0.2, 0.17)); } }
  // the top: a kerb, water tank, aerials, a dish, the board's legs; the foot: door, steps, awning, intercom, post boxes, a drain pipe
  for (const [w, d, x, z] of [[W + 0.14, 0.14, 0, Z], [W + 0.14, 0.14, 0, -Z], [0.14, DEEP, W / 2, 0], [0.14, DEEP, -W / 2, 0]]) P.push(box('#7a5a64', x, H + 0.02, z, w, 0.1, d));
  P.push(cyl('#8a5a3a', -1.55, H + 0.35, -0.5, 0.38, 0.38, 0.8, 14), part(new THREE.ConeGeometry(0.44, 0.24, 14), '#6a3a40', -1.55, H + 0.87, -0.5), box('#c89a80', 1.45, H + 0.3, -0.55, 0.9, 0.8, 0.8), box('#5a2c30', 1.45, H + 0.2, -0.14, 0.36, 0.6, 0.03));
  for (const [x, h] of [[-0.6, 1.5], [0.5, 1.75]]) { P.push(rod(IR, [x, H, -0.7], [x, H + h, -0.7], 0.022, 5)); for (let k = 0; k < 4; k++) P.push(rod(IR, [x - 0.3 + k * 0.05, H + h - k * 0.13, -0.7], [x + 0.3 - k * 0.05, H + h - k * 0.13, -0.7], 0.012, 4)); }
  P.push(part(new THREE.SphereGeometry(0.3, 12, 4, 0, 6.2832, 0, 1), '#e8e4dc', -0.95, H + 0.42, 0.55, { rx: 1.9 }), rod(IR, [-0.95, H, 0.5], [-0.95, H + 0.4, 0.5], 0.02, 5)); for (const x of [-1.35, 0, 1.35]) P.push(rod(IR, [x, H, 0.72], [x, H + 1.05, 0.72], 0.03, 5), rod(IR, [x, H, 0.2], [x, H + 0.85, 0.72], 0.02, 5)); P.push(box('#4a2030', 0, H + 0.74, 0.77, 3.1, 0.78, 0.09));
  P.push(box('#b8a090', 0.15, 0.06, Z + 0.08, 1.7, 0.12, 0.16), box(CR, 0.15, 0.72, Z + 0.02, 1.14, 1.3, 0.06), box('#c01028', -0.11, 0.69, Z + 0.05, 0.48, 1.2, 0.05), box('#c01028', 0.41, 0.69, Z + 0.05, 0.48, 1.2, 0.05), box('#ffd98a', -0.11, 0.85, Z + 0.08, 0.32, 0.68, 0.01), box('#ffd98a', 0.41, 0.85, Z + 0.08, 0.32, 0.68, 0.01), rod('#d8b060', [0.11, 0.5, Z + 0.1], [0.11, 0.85, Z + 0.1], 0.014, 5), rod('#d8b060', [0.19, 0.5, Z + 0.1], [0.19, 0.85, Z + 0.1], 0.014, 5), box('#4a2030', 0.15, 1.5, Z + 0.13, 2.36, 0.4, 0.26));
  P.push(box('#c8ccd4', 1.07, 0.98, Z + 0.03, 0.34, 0.6, 0.05), box('#2a2230', 1.07, 1.18, Z + 0.06, 0.24, 0.1, 0.01)); for (let j = 0; j < 6; j++) for (let i = 0; i < 4; i++) P.push(box(i < 2 ? '#fff4dc' : '#e8c050', 0.965 + i * 0.07, 0.75 + j * 0.06, Z + 0.06, 0.045, 0.032, 0.012)); for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) P.push(box((i + j) % 3 ? '#7a90a8' : '#a06a58', -1.6 + i * 0.24, 0.72 + j * 0.2, Z + 0.05, 0.22, 0.18, 0.1), box('#2a2230', -1.6 + i * 0.24, 0.75 + j * 0.2, Z + 0.102, 0.12, 0.016, 0.004));
  P.push(rod('#7a8a90', [W / 2 - 0.09, 0, Z + 0.06], [W / 2 - 0.09, H, Z + 0.06], 0.045, 6)); for (let f = 1; f < 11; f += 2) P.push(box(IR, W / 2 - 0.09, D.floor(f), Z + 0.05, 0.12, 0.03, 0.1));
  for (const [x, y, z, r, c] of [[1.45, H + 0.06, 0.95, 0.14, '#3f8f4a'], [1.75, H + 0.06, 0.95, 0.12, '#4a9a46']]) P.push(cyl('#b4613c', x, y + 0.05, z, 0.09, 0.07, 0.14, 8), part(new THREE.IcosahedronGeometry(r, 0), c, x, y + 0.22, z)); P.push(ball('#30303a', -1.9, H + 0.17, Z, 0.09, 0.11, 0.07, 8, 6), ball('#30303a', -1.9, H + 0.31, Z + 0.02, 0.065, 0.06, 0.06, 8, 6), part(new THREE.ConeGeometry(0.022, 0.06, 4), '#30303a', -1.935, H + 0.37, Z + 0.02), part(new THREE.ConeGeometry(0.022, 0.06, 4), '#30303a', -1.865, H + 0.37, Z + 0.02));
  await rest();
  const small = mergeGeometries(P); { const n = small.attributes.position.count, a = new Float32Array(n * 2); for (let i = 0; i < n; i++) { a[i * 2] = art.white[0]; a[i * 2 + 1] = art.white[1]; } small.setAttribute('uv', new THREE.BufferAttribute(a, 2)); }
  const uGloom = { value: 0 }, stone = new THREE.MeshLambertMaterial({ map: art.map, vertexColors: true, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: art.map, emissiveIntensity: 0.3 }); stone.onBeforeCompile = (s) => { s.uniforms.uGloom = uGloom; s.fragmentShader = 'uniform float uGloom;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', `totalEmissiveRadiance *= diffuseColor.rgb; if (vMapUv.x < ${art.u(-W / 2 + 0.515).toFixed(4)} && vMapUv.y > ${art.v(D.floor(5)).toFixed(4)}) totalEmissiveRadiance += texture2D(map, vMapUv).rgb * uGloom * 0.6;`); };
  await rest();
  const house = keep(new THREE.Mesh(mergeGeometries([shell, small]), stone)); house.receiveShadow = true;

  // ---- flat things, many in one draw: aR says which part of the picture
  const many = (map, n, o = {}, shade = null) => { const g = new THREE.InstancedBufferGeometry(), p = new THREE.PlaneGeometry(1, 1); g.index = p.index; g.attributes.position = p.attributes.position; g.attributes.uv = p.attributes.uv; const R = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), mat = new THREE.MeshBasicMaterial({ map, ...o }); g.setAttribute('aR', R); mat.onBeforeCompile = (s) => { s.vertexShader = 'attribute vec4 aR;\n' + s.vertexShader.replace('#include <uv_vertex>', shade || 'vMapUv = aR.xy + uv * aR.zw;'); }; mat.customProgramCacheKey = () => 'flats' + (shade || ''); const m = keep(new THREE.InstancedMesh(g, mat, n)); m.setColorAt(0, K.set(0xffffff)); m.R = R; return m; };
  const put = (m, i, x, y, z, w, h, c, r, k = 1) => { M4.compose(V.set(x, y, z), Q.identity(), V1.set(w, h, 1)); m.setMatrixAt(i, M4); m.setColorAt(i, K.set(c).multiplyScalar(k)); if (r) m.R.setXYZW(i, ...r); };
  const room = many(rooms(), N), roomAt = (k) => [(k % 4) / 4 + 0.004, 1 - (Math.floor(k / 4) + 1) / 4 + 0.004, 0.242, 0.242];
  await rest();
  const card = cards(), paper = many(card.map, N + COLS + 2, { side: THREE.DoubleSide }); await rest(); { const A = ORDER.map((s) => s); for (let i = 1; i <= A.length; i++) { card.sums(A, i - 1, i); await rest(); } }
  await rest();
  // a blind: aR.x how far up it is; what is up is rolled in its box
  const blind = many(slats(), N, {}, 'vMapUv = vec2(uv.x, (uv.y * (1. - aR.x)) * 8.0);'); { const f = blind.material.onBeforeCompile; blind.material.onBeforeCompile = (s) => { f(s); s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = vec3(position.x, 0.5 - (0.5 - position.y) * (1. - aR.x), position.z);'); }; }
  // who stands in the windows: one draw, somebody else by a number
  await rest();
  const B = bodies(), nFig = N + 22, sum = (k) => B.reduce((a, g) => a + (k === 'v' ? g.attributes.position.count : 0), 0), skin = new THREE.MeshLambertMaterial({ vertexColors: true }); skin.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * 0.62;'); };
  await rest();
  const folk = keep(new Many(nFig, sum('v'), 0, skin)), gid = B.map((g) => folk.addGeometry(g)); for (let i = 0; i < nFig; i++) { folk.addInstance(gid[0]); folk.setVisibleAt(i, false); folk.setColorAt(i, K.set(0xffffff)); } folk.sortObjects = false; B.forEach((g) => g.dispose());
  await rest();
  // fuses, frames of light, bits that fly
  const fuse = keep(new THREE.InstancedMesh(new THREE.CylinderGeometry(0.052, 0.052, 0.17, 10), new THREE.MeshBasicMaterial(), COLS * 3)), hoop = (() => { const s = new THREE.Shape(), q = new THREE.Path(), a = OW / 2 + 0.055, b = OH / 2 + 0.055, c = OW / 2, d = OH / 2; s.moveTo(-a, -b); s.lineTo(a, -b); s.lineTo(a, b); s.lineTo(-a, b); q.moveTo(-c, -d); q.lineTo(-c, d); q.lineTo(c, d); q.lineTo(c, -d); s.holes.push(q); return new THREE.ShapeGeometry(s); })();
  const frame = keep(new THREE.InstancedMesh(hoop, new THREE.MeshBasicMaterial({ blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false }), N));
  await rest();
  const K2 = makeBoard(ctx, root, { W, H, G, PY, Z, x0, x1, D }), { L: LIGHT, coins, shout } = K2;
  const burst = (x, y, z, n, colors, v = 1.6) => coins.spark([x, y, z], n, colors, v, 0.55), up1 = (u) => (u < 1 ? 1 + 2.4 * (u - 1) ** 3 + 1.4 * (u - 1) ** 2 : 1);
  const SPARK = ['#ffe9a0', '#ffffff', '#ffa030'], PARTY = ['#ff5a5a', '#ffd23f', '#5ad0ff', '#8aff8a', '#ffffff', '#ff8ad0'];

  // ---- the windows: what each one is now; frame() draws them
  const WIN = Array.from({ length: N }, (_, w) => ({ w, f: Math.floor(w / COLS), c: w % COLS, room: ROOM.dark, lum: 1, to: 1, fig: -1, up: 1, tint: BLINDS[(w * 7) % 3], sum: -1, glow: 0, glowTo: 0, hue: 0xffc040, lean: 0, leanTo: 0, shake: 0, pots: false, act: 0, ph: (w * 2.399) % 6.28 }));
  const sheets = Array.from({ length: COLS }, () => ({ on: 0, to: 0, y: 0, big: 1 })), fuses = Array.from({ length: COLS * 3 }, () => ({ on: 0, k: 0 })); let T = 0, gloom = 0, board = 0, boardTo = 0, eye = 0, mood = 'idle', betN = 0, big = 0, asked = 0;
  // ---- the bonus (hype-kit/): over the roof, what has been won; the tries are the big lamps under the columns
  const H1 = makeHype(ctx, root, { board: [-4.1, 6.0, Z + 0.6], w: 3.6, center: [0, 5.2, Z + 1.3], cw: 4.6, top: [0, H + 1.6, 0], behind: 3.5, raysZ: -0.3, hot: '#b05000', lamp: [1.1, 0.6, 0.15], rays: '#ffb030', tall: 5 }), heatW = (v, n) => Math.min(1, v / (n * 60)), board1 = (v, n) => ({ hero: v, coin: true, heat: heatW(v, n), left: tries ? Math.max(...tries) : 3, of: 3 }); let tries = null;
  const spot = (w) => [D.col(w % COLS), D.floor(Math.floor(w / COLS)) + OY + OH / 2, Z + 0.3];
  const title = () => card.say(ctx.w(['SOLITER', 'THE FLATS']), false), say = (n) => card.say(card.fmt(n)), sumsFor = (n) => { if (n !== betN) { betN = n; card.sums(ORDER.map((s) => s * n / 4)); } };
  const show1 = (w, s, v) => { const q = WIN[w]; q.pots = false; if (s === MONEY) { q.fig = -1; q.room = ROOM.warm; q.sum = ORDER.indexOf(v); } else { q.sum = -1; q.fig = s; q.room = s; } };
  // the upper floors live a life of their own: who is at home, by a number
  const HOME = [ROOM.dark, ROOM.lamp, ROOM.dark, ROOM.pink, ROOM.blue, ROOM.dark, ROOM.green, ROOM.lamp], at0 = new Map(), life = (w, n) => { const q = WIN[w], k = (w * 13 + n * 7 + (w >> 2)) % 23; q.pots = false; q.sum = -1; q.up = k % 7 === 2 ? 0.35 : 1; q.fig = k % 5 === 1 ? [1, 2, 6, 7, 3, 0][(w + n) % 6] : -1; q.room = q.fig >= 0 ? (q.fig === 2 ? ROOM.dark : ROOM.lamp) : HOME[k % 8]; q.lum = q.to = 1; };
  const lives = () => { for (let w = REEL; w < N; w++) { if (!at0.has(w)) at0.set(w, 0); life(w, at0.get(w)); } };
  const dark = (q) => { q.room = ROOM.dark; q.fig = -1; q.sum = -1; q.to = 0.55; q.up = 1; q.glowTo = 0; q.leanTo = 0; q.pots = false; };
  const stack = (c, f, v, n) => { const q = WIN[f * COLS + c]; q.fig = -1; q.room = ROOM.warm; q.sum = ORDER.indexOf(v); q.lum = q.to = 1; q.up = 1; q.hue = GLOW[tier(n)]; q.glowTo = 0.95; };
  const totalOf = (L) => L.reduce((a, l) => a + colPay(l), 0);
  const hang = (c, n, big1, small, k = 1) => { card.hang(c, big1, small); const s = sheets[c]; s.to = 1; s.y = D.floor(Math.min(n, FLOORS - 1)) + OY + OH / 2; s.big = k; };
  const flash = (q, k = 1) => { q.glow = Math.max(q.glow, k); };
  function dress(b) { // the bonus as it stands
    eye = 1; mood = 'cut'; tries = b.t.slice(); H1.mode(true); H1.plate(board1(totalOf(b.c) * b.n / 4, b.n)); LIGHT.mood('off'); LIGHT.mood('idle', 0, 'roof', 'desk'); K2.hues(0x4a6aff, 0.1); K2.win.set(totalOf(b.c) * b.n / 4); sumsFor(b.n); for (const q of WIN) { dark(q); q.lum = q.to; } b.c.forEach((L, c) => { L.forEach((v, f) => stack(c, f, v, L.length)); for (let k = 0; k < 3; k++) fuses[c * 3 + k].on = b.t[c] > k ? 1 : 0; sheets[c].to = 0; if (!b.t[c]) { if (L.length) closeCol(c, L, b.n); } else if (TIMES[L.length] > 1) hang(c, L.length, '×' + TIMES[L.length]); }); boardTo = 1; say(totalOf(b.c) * b.n / 4);
  }
  function closeCol(c, L, n) { for (let f = 0; f < L.length; f++) { const q = WIN[f * COLS + c]; q.to = 0.8; q.glowTo = 0.18; } const m = TIMES[L.length], p = colPay(L) * n / 4; if (L.length) hang(c, L.length < FLOORS ? L.length : 5, card.fmt(p), m > 1 ? '×' + m : ' ', L.length === FLOORS ? 1.55 : 1.12); }
  function plain(state) { // the reels as they were left
    mood = 'idle'; calm(); sumsFor(state.n || 4); lives(); state.g.forEach((s, i) => { const w = winOf(i), q = WIN[w]; q.up = 1; q.lum = q.to = 1; q.glowTo = 0; q.leanTo = 0; q.tint = BLINDS[(w * 7) % 3]; show1(w, s, state.v[i]); if (s === MONEY) { q.hue = 0xffb040; q.glowTo = 0.4; } }); for (const s of sheets) s.to = 0; for (const f of fuses) f.on = 0;
  }
  async function countUp(from, to, s, loud) { boardTo = 1; await S.go(s, (u) => { const n = Math.round(from + (to - from) * (1 - (1 - u) ** 2)); say(n); K2.win.set(n); if (loud) { shout.set(n); shout.look({ big: up1(Math.min(1, u * s / 0.3)), rz: loud > 1 ? Math.sin(T * 14) * 0.02 : 0 }); } }); say(to); K2.win.set(to); if (loud) shout.set(to); }
  const SHOUT = shout.at.slice(), hush = () => { if (shout.big) S.go(0.16, (u) => shout.look({ big: Math.min(shout.big, 1 - u) })); }, calm = () => { LIGHT.mood('idle'); LIGHT.hue(null); K2.hues(0xff4a9a, 0.2); };

  // which windows won and what each line brings: one after another, joined by a neon, its money beside it
  const beam = keep(new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.055, 0.03), new THREE.MeshBasicMaterial({ color: 0xfff08a, toneMapped: false }), COLS)); beam.visible = false; const tag = K2.X.num([0, 0, 0], 0.36, { gold: true, big: 0, wide: 1.1 });
  const linesOf = (g, bet) => LINES.map((l) => [l, lineWin(l.map((r, c) => g[cell(c, r)]))]).filter((q) => q[1]).map(([l, [, n, q]]) => ({ w: l.slice(0, n).map((r, c) => winOf(cell(c, r))), pay: q * bet / 4 })).sort((a, b) => b.pay - a.pay);
  function oneLine(l, reel) {
    beam.visible = !!l; tag.look({ big: l ? 1 : 0 }); if (!l) return; const on = new Set(l.w), at1 = (w) => [D.col(w % COLS), D.floor(Math.floor(w / COLS)) + OY + OH / 2]; for (const q of reel) { const h = on.has(q.w); q.to = h || q.sum >= 0 ? 1.15 : 0.34; q.leanTo = h ? 1 : 0; q.glowTo = h ? 1.1 : q.sum >= 0 ? 0.4 : 0; if (h) flash(q, 1.5); }
    beam.count = l.w.length - 1; for (let i = 0; i < l.w.length - 1; i++) { const [a, b] = at1(l.w[i]), [c, d] = at1(l.w[i + 1]), n = Math.hypot(c - a, d - b); E.set(0, 0, Math.atan2(d - b, c - a)); M4.compose(V.set((a + c) / 2, (b + d) / 2 - 0.27, Z + 0.1), Q.setFromEuler(E), V1.set(n + 0.03, 1, 1)); beam.setMatrixAt(i, M4); } beam.instanceMatrix.needsUpdate = true;
    const [x, y] = at1(l.w[l.w.length - 1]); tag.set('+' + l.pay).look({ at: [Math.min(x + 0.1, 1.55), y + 0.12, Z + 0.62] });
  }
  async function spin(show, p) {
    mood = 'spin'; hush(); calm(); LIGHT.mood('spin'); K2.win.set(''); sumsFor(p.bet); for (const s of sheets) s.to = 0; if (!asked) ctx.sound('flats_bell', at); asked = 0; ctx.sound('flats_down', at); title();
    const reel = WIN.slice(0, REEL), from = reel.map((q) => q.up); for (const q of reel) { q.glowTo = q.glow = 0; q.leanTo = 0; q.to = 1; q.tint = BLINDS[(q.w * 7) % 3]; }
    await S.go(0.17, (u) => reel.forEach((q, i) => { q.up = from[i] * (1 - Math.min(1, Math.max(0, u * 1.5 - q.c * 0.12)) ** 2); })); for (const q of reel) q.up = 0;
    show.g.forEach((s, i) => { const q = WIN[winOf(i)]; q.lum = 1; if (s === BLIND) { q.fig = -1; q.sum = -1; q.tint = LURE; } else show1(winOf(i), s, show.v[i]); });
    await S.wait(0.16); let money = 0, stood = 0; const cols = [];   // (each column of blinds is a reel: it flies up into its box)
    for (let c = 0; c < COLS; c++) {
      const cells = [0, 1, 2].map((r) => c * 3 + r), tease = money >= 2, L = cells.map((i) => WIN[winOf(i)]), UP = cells.filter((i) => show.g[i] !== BLIND).map((i) => WIN[winOf(i)]), from = tease ? stood : c * 0.15, start = from + (tease ? 0.75 : 0), secs = tease ? 0.3 : 0.2; let open = false;      // two sums are up: the next windows make him wait
      const go = () => { if (open) return; open = true; if (tease) for (const q of L) q.glowTo = 0; ctx.sound('flats_up', at); for (const i of cells) if (show.g[i] === MONEY) { const q = WIN[winOf(i)]; q.hue = 0xffb040; q.glowTo = 0.55; flash(q, 1.5); coins.spark([D.col(q.c), D.floor(q.f) + 0.4, Z + 0.15], 6, SPARK, 1.4, 0.5); } };
      cols.push({ secs: start + secs, tease, from, hold: tease && (() => { LIGHT.mood('tease'); ctx.sound('flats_rattle', at); for (const q of L) { q.hue = 0xff8020; q.glowTo = 0.8; } }), at: (d) => { go(); for (const q of UP) q.up = d > 0 ? Math.max(0, 1 - d) : 1 + d * 0.9; },
        f: (u) => { const t = u * (start + secs) - from; if (t < 0) return; if (tease && t < 0.75) { const k = t / 0.75; L.forEach((q, i) => { q.up = 0.1 * k + 0.035 * Math.sin(k * 60 + i * 2) * k; }); return; } go(); const k = Math.min(1, (t - (tease ? 0.75 : 0)) / secs), e = 1 - (1 - k) ** 3; for (const q of UP) q.up = u >= 1 ? 1 : Math.min(1, e + Math.sin(k * 3.1416) * 0.02); if (tease) for (const q of L) if (!UP.includes(q)) q.up = 0; } });
      stood = start + secs; for (const i of cells) if (show.g[i] === MONEY) money++;
    }
    await S.reels(cols);
    const B1 = show.g.map((s, i) => (s === BLIND ? WIN[winOf(i)] : null)).filter(Boolean);
    if (B1.length) { let open = false; const go = () => { if (open) return; open = true; for (const q of B1) { q.fig = q.room = show.turn; flash(q, 1.2); q.hue = 0xff6050; } ctx.sound('flats_up', at); }; for (const q of B1) q.up = 0; ctx.sound('flats_rattle', at);
      await S.reels([{ secs: 0.54, tease: true, haste: true, from: 0, at: (d) => { go(); for (const q of B1) q.up = d > 0 ? Math.max(0, 1 - d) : 1 + d * 0.9; }, f: (u) => { const t = u * 0.54; if (t < 0.32) { B1.forEach((q, i) => { q.up = Math.abs(Math.sin(t / 0.32 * 26 + i)) * 0.05; }); return; } go(); const k = (t - 0.32) / 0.22, e = 1 - (1 - k) ** 3; for (const q of B1) q.up = u >= 1 ? 1 : Math.min(1, e + Math.sin(k * 3.1416) * 0.02); } }]); }
    if (show.win.length) { await S.part(async () => {
      const times = p.pay / p.bet, L = show.win.map((i) => WIN[winOf(i)]), hot = new Set(L); for (const q of reel) { q.to = hot.has(q) || q.sum >= 0 ? 1.12 : 0.4; } for (const q of L) { q.hue = 0xffd040; q.glowTo = 1; q.leanTo = 1; }
      mood = 'win'; LIGHT.mood(times >= 10 ? 'big' : times > 1 ? 'win' : 'idle'); K2.hues(0xffc040, times >= 10 ? 0.55 : 0.35); ctx.sound(times >= 10 ? 'flats_big' : 'flats_win', at); if (times >= 10) ctx.cheer(times >= 50 ? 1 : times >= 20 ? 0.6 : 0.35); if (times >= 10) for (const q of L) { burst(D.col(q.c), D.floor(q.f) + 0.5, Z + 0.15, 4, PARTY, 2); coins.burst([D.col(q.c), D.floor(q.f) + 0.3, Z + 0.1], 5, { v: 1.3, up: 2.0, spread: 0.7 }); } else if (times > 1) for (const q of L.slice(0, 5)) coins.burst([D.col(q.c), D.floor(q.f) + 0.3, Z + 0.1], 2, { v: 1.1, up: 1.6, spread: 0.6 });
      { const LN = linesOf(p.state.g, p.bet), T1 = Math.max(winSecs(times), 0.46 * Math.min(6, LN.length)); let was = -1; const c = countUp(0, p.pay, T1, times >= 10 ? 2 : times >= 4 ? 1 : 0); S.go(T1, (u) => { const i = Math.min(LN.length - 1, Math.floor(u * T1 / 0.46)); if (i !== was && i < LN.length) { was = i; oneLine(LN[i], reel); } }); await c; } }); await S.part(() => S.wait(p.pay >= p.bet * 10 ? 1.3 : p.pay >= p.bet * 2 ? 0.55 : 0.3)); oneLine(null); hush(); if (!show.cut) for (const q of reel) q.to = 1;
    }
    if (show.cut) await cut(show, p); else { if (p.pay >= p.bet * 10) await H1.share(); mood = 'rest'; calm(); }
  }
  async function cut(show, p) { // three sums: the power goes
    const M = Object.keys(show.v).map((i) => WIN[winOf(+i)]); for (const q of WIN.slice(0, REEL)) { q.leanTo = 0; q.glowTo = 0; } await H1.hush();
    for (let k = 0; k < M.length; k++) { const q = M[k]; q.hue = 0xffa030; q.glowTo = 1; flash(q, 2.4); q.act = 1; H1.mark(spot(q.w), 0.68, k * 2); await ctx.wait(0.45); } await ctx.wait(0.3);
    title(); mood = 'cut'; LIGHT.mood('off'); LIGHT.mood('idle', 0, 'roof', 'desk'); K2.hues(0x4a6aff, 0.1); K2.win.set(''); ctx.sound('flats_cut', at); ctx.look(0.7); boardTo = 0; S.go(2.0, (u) => { eye = u * u * (3 - 2 * u); });
    await S.go(0.95, (u) => { for (const q of WIN) if (!M.includes(q) && u * 12 > FLOORS - 1 - q.f + (q.ph % 1)) { if (q.room !== ROOM.dark) { dark(q); q.lum = 1.3; } } }); for (const q of WIN) if (!M.includes(q)) dark(q); await S.wait(0.35);
    // the sums that started it drop to the lowest floors of their columns
    const b = p.state.b, falls = []; for (let c = 0; c < COLS; c++) { const L = [0, 1, 2].filter((f) => WIN[f * COLS + c].sum >= 0); L.forEach((f, k) => { if (f !== k) falls.push((async () => { for (let y = f; y > k; y--) { const a = WIN[y * COLS + c]; dark(a); a.lum = 0.8; stack(c, y - 1, b.c[c][k], 1); flash(WIN[(y - 1) * COLS + c], 1); await S.wait(0.13); } })()); else WIN[k * COLS + c].hue = GLOW[0]; }); } await Promise.all(falls);
    for (let k = 0; k < 3; k++) { for (let c = 0; c < COLS; c++) { fuses[c * 3 + k].on = 1; fuses[c * 3 + k].k = 1; } ctx.sound('flats_on', at); await S.wait(0.13); } boardTo = 1; say(totalOf(b.c) * b.n / 4); H1.unmark(); H1.mode(true); await H1.slam({ big: '3', under: ctx.w(['POKUŠAJA', 'TRIES']) }, 2); tries = b.t.slice(); H1.plate(board1(totalOf(b.c) * b.n / 4, b.n));
  }
  async function round(show, p) { // one try of every column that still has one: a light runs down the dark windows
    mood = 'cut'; const n = show.n, full = [], before = show.hit.map((h, c) => show.c[c].length - (h > 0 ? 1 : 0)), sum = (upTo) => show.c.reduce((a, L, c) => a + colPay(L.slice(0, upTo[c])), 0) * n / 4, have = before.slice(); let hits = 0; H1.mode(true); H1.plate(board1(sum(have), n)); H1.unmark(); const last = !!tries && Math.max(...tries) === 1; if (last) { H1.last(); await ctx.wait(0.9); } ctx.sound('flats_fall', at);
    await S.part(() => Promise.all(show.hit.map(async (h, c) => {
      if (h < 0) return; await S.wait(c * (last ? 0.5 : 0.09)); const to = before[c], top = FLOORS - 1;
      for (let f = top; f >= to; f--) { const q = WIN[f * COLS + c]; if (q.sum < 0) { q.room = ROOM.warm; q.lum = 1; q.to = 0.55; S.wait(0.07).then(() => { if (q.sum < 0) { q.room = ROOM.dark; q.lum = 0.9; } }); } await S.wait((0.028 + 0.022 * (top - f) / 10) * (last ? 2.6 : 1)); }
      if (h > 0) {
        have[c]++; const L = show.c[c], m = TIMES[L.length]; stack(c, to, h, L.length); const q = WIN[to * COLS + c]; flash(q, 2.4); q.act = 1; ctx.sound('flats_on', at); LIGHT.mood('win', m > 1 ? 1.2 : 0.35, 'edge', 'roof'); burst(D.col(c), D.floor(to) + 0.4, Z + 0.1, m > 1 ? 10 : 4, SPARK, m > 1 ? 1.8 : 1.1, 0.6); for (let k = 0; k < 3; k++) { fuses[c * 3 + k].on = 1; fuses[c * 3 + k].k = 1; }
        if (m > 1) { for (let f = 0; f < to; f++) { const a = WIN[f * COLS + c]; a.hue = q.hue; flash(a, 1); } if (L.length < FLOORS) hang(c, L.length, '×' + m); if (L.length >= 8) ctx.look(0.25 + (L.length - 8) * 0.15); } say(sum(have)); K2.win.set(sum(have)); H1.mark(spot(to * COLS + c), 0.9, hits); H1.grow(board1(sum(have), n), hits++); if (L.length === FLOORS) full.push(c);
      } else {
        const q = WIN[to * COLS + c], k = show.t[c]; q.room = ROOM.warm; q.lum = 0.5; await S.wait(0.06); q.room = ROOM.dark; q.lum = 0.8; fuses[c * 3 + k].on = 0; fuses[c * 3 + k].k = -1; ctx.sound('flats_fuse', at); burst(D.col(c) + (k - 1) * 0.17, G - 0.12, Z + 0.12, 5, SPARK, 1.0, 0.35); if (!k) { await S.wait(0.12); closeCol(c, show.c[c], n); }
      }
    })), true); tries = show.t.slice(); H1.set({ left: Math.max(...tries) }); await S.wait(hits ? 0.45 : 0.12); H1.unmark(); if (last && !show.end) H1.mode(true);   // (a click: the lights are down at once)
    for (const c of full) { // a full column: everybody comes out and bangs pots
      await H1.slam({ big: '×100', under: ctx.w(['PUN SPRAT', 'FULL COLUMN']) }, 1.4); H1.plate(board1(sum(have), n)); ctx.sound('flats_pots', at); ctx.cheer(1); ctx.look(1); ctx.shake(0.25); LIGHT.mood('big', 3); for (let k = 0; k < 6; k++) S.wait(k * 0.25).then(() => coins.burst([D.col(c), H - 0.4 - k, Z + 0.2], 9, { v: 2, up: 2.6, spread: 1.1 })); for (let k = 0; k < 3; k++) fuses[c * 3 + k].on = 0;
      for (let f = 0; f < FLOORS; f++) { const q = WIN[f * COLS + c]; q.sum = -1; q.fig = [1, 0, 3][(f + c) % 3]; q.room = [ROOM.lamp, ROOM.pink, ROOM.green][f % 3]; q.pots = true; q.lean = 0; q.leanTo = 1; q.lum = q.to = 1.1; q.hue = 0xffe080; flash(q, 2.5); q.glowTo = 0.9; burst(D.col(c), D.floor(f) + 0.4, Z + 0.3, 6, PARTY, 2.6, 2); await S.wait(0.09); }
      await S.wait(0.5); hang(c, 5, card.fmt(colPay(show.c[c]) * n / 4), '×100', 1.55); await S.wait(2.6);
    }
    if (!show.end) return; const times = p.pay / n; for (let c = 0; c < COLS; c++) { for (let k = 0; k < 3; k++) fuses[c * 3 + k].on = 0; if (show.t[c]) closeCol(c, show.c[c], n); }
    ctx.sound(times >= 20 ? 'flats_big' : 'flats_win', at); big = 1; LIGHT.mood('big'); K2.hues(0xffc040, 0.6); H1.unmark(); say(p.pay); K2.win.set(p.pay); await H1.total(p.pay, ctx.w(['UKUPNO', 'TOTAL']), { secs: Math.min(3.5, 1.2 + times * 0.012), big: times >= 60 }); if (times >= 20) ctx.cheer(times >= 300 ? 1 : times >= 80 ? 0.7 : 0.4); if (times >= 40) for (let k = 0; k < 3; k++) { burst((k - 1) * 1.3, H + 0.9, 0.9, 14, PARTY, 3.2); } K2.spout(60, 1.3); await S.wait(times >= 40 ? 1 : 0.2); big = 0; H1.off(); tries = null; hush(); await S.wait(0.2); shout.look({ at: SHOUT, h: 0.85, wide: 3.4 }); calm();
    // the power comes back, from the ground up
    ctx.sound('flats_back', at); const st = p.state; for (const s of sheets) s.to = 0; S.go(1.9, (u) => { eye = 1 - u * u * (3 - 2 * u); }); await S.go(0.9, (u) => { for (const q of WIN) if (!q.back && u * 13 > q.f + (q.ph % 1)) { q.back = true; q.glowTo = 0; if (q.f > 2) life(q.w, at0.get(q.w)); else { const r = 2 - q.f, i = q.c * 3 + r; q.leanTo = 0; show1(q.w, st.g[i], st.v[i]); q.to = 1; } q.lum = 1.8; } }); for (const q of WIN) q.back = false; plain(st); boardTo = 1; say(p.pay); K2.win.set(p.pay); await S.wait(0.6);
  }
  const TV = (q) => (q.fig === FIG.tv || q.room === ROOM.blue ? 0.86 + 0.14 * Math.sin(T * 9 + q.ph) * Math.sin(T * 3.7 + q.ph * 2) : 1);
  let lifeAt = 3; const wx = (x, z, y) => { V.set(x, y, z).applyQuaternion(root.getWorldQuaternion(Q)); return [at[0] + V.x, at[1] + V.y, at[2] + V.z]; };
  let run = 0; async function act(show, p) { if (show.hit) { if (mood !== 'cut') dress({ n: show.n, c: show.c.map((L, c) => (show.hit[c] > 0 ? L.slice(0, -1) : L)), t: show.t.map((k, c) => (show.hit[c] === 0 ? k + 1 : k || (show.hit[c] > 0 ? 1 : 0))) }); await round(show, p); } else await spin(show, p); }
  lives(); title();
  return {
    auto: { at: [-2.05, 0.86, 1.98], rx: -0.5, w: 0.56, h: 0.46, d: 0.1, two: { by: [0, 0.52] }, skin: { body: '#00858e', rim: '#f8ae28', face: '#0a0a18', ink: '#ffe08a' } },
    sway: 0.35, hands: K2.H, point: K2.H.point, told: K2.H.told, solid: SOLID, spy: K2.spy,
    eye() { const k = eye, a = VIEWS.play, b = VIEWS.cut, L = (i, j) => a[i][j] + (b[i][j] - a[i][j]) * k; return { at: wx(L(0, 0), L(0, 2), L(0, 1) + Math.sin(k * 3.1416) * 0.6), look: wx(L(1, 0), L(1, 2), L(1, 1)) }; },
    press(down) { K2.H.press(down); if (down && mood !== 'cut') { ctx.sound('flats_bell', at); asked = 1; } },
    async play(show, who, p) { run++; K2.H.saw(p.bet); try { await act(show, p); } finally { run--; } },
    idle(dt) { if (mood === 'cut') return; lifeAt -= dt; if (lifeAt < 0) { lifeAt = 1.6 + rnd.next() * 3; const w = REEL + rnd.int(N - REEL); at0.set(w, at0.get(w) + 1); life(w, at0.get(w)); } },
    frame(dt) {
      T += dt; const e = (r) => 1 - Math.exp(-dt * r); let pots = N;
      for (const q of WIN) {
        q.lum += (q.to - q.lum) * e(7); q.glow += (q.glowTo - q.glow) * e(6); q.lean += (q.leanTo - q.lean) * e(9); q.act = Math.max(0, q.act - dt * 3);
        const x = D.col(q.c), y = D.floor(q.f) + OY, tv = TV(q), pulse = mood === 'win' && q.leanTo ? 0.75 + 0.35 * Math.sin(T * 11) : 1; put(room, q.w, x, y + OH / 2, Z - 0.31, OW + 0.02, OH + 0.02, 0xffffff, roomAt(q.room), q.lum * tv);
        blind.R.setXYZW(q.w, Math.min(1, Math.max(0, q.up)), 0, 0, 0); put(blind, q.w, x, y + OH / 2, Z - 0.02, q.up > 0.995 ? 0 : OW, OH, q.tint, null, q.tint === LURE ? 0.95 + 0.25 * Math.sin(T * 14 + q.c) : 0.7);
        const cu = q.sum >= 0, z1 = 1 + q.act * 0.06; if (cu) put(paper, q.w, x, y + OH / 2, Z - 0.13, OW * z1, OH * z1, 0xffffff, card.sum(q.sum), Math.min(1.15, q.lum * (1 + q.act * 0.2))); else put(paper, q.w, 0, 0, 0, 0, 0, 0);
        M4.makeTranslation(x, y + OH / 2, Z + 0.024); frame.setMatrixAt(q.w, M4); frame.setColorAt(q.w, K.set(q.hue).multiplyScalar(Math.max(0, q.glow * pulse)));
        const on = q.fig >= 0 && !cu && q.up > 0.04; folk.setVisibleAt(q.w, on); if (on) {
          const l = q.lean, a = T * (q.pots ? 13 : 9) + q.ph, i = q.fig, thing = i > 3, bob = Math.abs(Math.sin(a)) * 0.05 * l; folk.setGeometryIdAt(q.w, gid[i]);
          E.set(thing ? 0 : 0.16 * l + 0.05 * l * Math.sin(a * 2), Math.sin(T * 0.7 + q.ph) * 0.12 * (1 - l) * (thing ? 0.4 : 1) + (thing ? 0 : Math.sin(a) * 0.2 * l), Math.sin(a) * (thing ? 0.09 : 0.1) * l); M4.compose(V.set(x, y + 0.012 + bob * (thing ? 0.6 : 1), Z - 0.17 + 0.06 * l - 0.12 * (1 - Math.min(1, q.up * 1.6))), Q.setFromEuler(E), V1.setScalar(1 + 0.07 * l)); folk.setMatrixAt(q.w, M4); folk.setColorAt(q.w, K.setScalar(Math.min(1.25, q.lum * (i === FIG.tv ? tv : 1))));
          if (q.pots && pots < nFig - 1) { const hit = Math.max(0, Math.sin(a)); E.set(0.9, 0, 0.2); M4.compose(V.set(x - 0.17, y + 0.215, Z + 0.09), Q.setFromEuler(E), one); folk.setGeometryIdAt(pots, gid[FIG.pot]); folk.setMatrixAt(pots, M4); folk.setVisibleAt(pots++, true); E.set(0.2, 0, 1.25 - hit * 0.8); M4.compose(V.set(x + 0.13, y + 0.2 + hit * 0.05, Z + 0.16), Q.setFromEuler(E), one); folk.setGeometryIdAt(pots, gid[FIG.spoon]); folk.setMatrixAt(pots, M4); folk.setVisibleAt(pots++, true); }
        }
      }
      for (; pots < nFig; pots++) folk.setVisibleAt(pots, false);
      gloom += ((mood === 'cut' ? 1 : 0) - gloom) * e(5); stone.color.setRGB(1 - 0.5 * gloom, 1 - 0.46 * gloom, 1 - 0.3 * gloom); uGloom.value = gloom; stone.emissiveIntensity = 0.3 - 0.24 * gloom;
      sheets.forEach((s, c) => { s.on += (s.to - s.on) * e(12); const h = 0.52 * s.big; put(paper, N + c, D.col(c), s.y + (1 - s.on) * h / 2, Z + 0.215, s.on < 0.02 ? 0 : 0.62 * (s.big > 1.3 ? 1.12 : 1) * Math.min(1, s.on * 2), h * s.on, 0xffffff, card.sheet(c)); });
      board += (boardTo - board) * e(8); const bl = (mood === 'cut' ? 0.35 : 0.85) + (mood === 'cut' ? 0.65 : 0.15) * board * (big ? 0.85 + 0.25 * Math.sin(T * 12) : 1); put(paper, N + COLS, 0, H + 0.74, 0.825, 3.0, 0.69, 0xffffff, card.board, bl); put(paper, N + COLS + 1, 0.15, 1.5, Z + 0.266, 1.5, 0.35, 0xffffff, card.board, bl);
      fuses.forEach((f, i) => { f.k *= Math.exp(-dt * 5); const c = Math.floor(i / 3), k = i % 3; M4.compose(V.set(D.col(c) + (k - 1) * 0.17, G - 0.115, Z + 0.075), Q.identity(), V1.set(1, 1, 1).multiplyScalar(1 + Math.abs(f.k) * 0.5).multiply(V2.set(mood === 'cut' ? 1.6 : 1, mood === 'cut' ? 3.2 : 1, mood === 'cut' ? 1.6 : 1))); fuse.setMatrixAt(i, M4); fuse.setColorAt(i, f.on ? K.set(0x7aff6a).multiplyScalar(1 + Math.max(0, f.k)) : mood === 'cut' ? K.set(f.k < -0.1 ? 0xff5020 : 0x33262c) : K.set(0xb8a8a0)); });
      H1.frame(dt, T); const st = ctx.machine().state; K2.frame(dt, { busy: run > 0, bet: st.b ? st.b.n : 0, dark: mood === 'cut' && !big ? 1 : 0 });
      for (const m of [room, blind, paper, frame, fuse]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; if (m.R) m.R.needsUpdate = true; }
    },
    restore(state) { asked = 0; oneLine(null); shout.look({ big: 0, at: SHOUT, h: 0.85, wide: 3.4 }); K2.win.set(''); for (const q of WIN) { q.back = false; q.act = 0; q.pots = false; } big = 0; if (state.b) dress(state.b); else { H1.off(); eye = 0; boardTo = 0; plain(state); title(); } },
    dispose() { H1.dispose(); K2.dispose(); for (const m of own) { root.remove(m); m.geometry && m.geometry.dispose(); if (m.material.map) m.material.map.dispose(); m.material.dispose(); if (m.dispose) m.dispose(); } },
  };
}
