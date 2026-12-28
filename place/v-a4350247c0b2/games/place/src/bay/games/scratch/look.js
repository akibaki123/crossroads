// SCRATCH CARDS as they are seen and played. All by hand: a click on a roll buys one, the clerk hands it through, he holds it up and rubs the silver off with a coin under the mouse (button held); three alike: a click on the card, or on the
// clerk, hands it back and the clerk counts the money onto the dish; a click there takes it. One that won nothing is thrown away with a click. What wins: rules.js.
import * as THREE from 'three';
import { shineMat, gloss, texOf, canvas } from '../shine-kit/stuff.js';
import { makeLights } from '../shine-kit/lights.js';
import { makeText } from '../shine-kit/text.js';
import { makeCoins } from '../shine-kit/coins.js';
import { makeHand } from '../pusher/hand.js';
import { KINDS, WIN, ALL, won, sum } from './rules.js';
import { faces, under, stamp, FIELD, CW, CH } from './card.js';
import { frame as windowGeo, bulbs, rackAt, RX, MINI, DISH, TOP, SIGN } from './window.js';
import { createClerk } from './clerk.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ease = (u) => u * u * (3 - 2 * u), MW = 256, MH = 360, W = 0.25, H = W * CH / CW, HOLD = V(0, 1.345, 0.585), TILT = -0.54, GX = 12, GY = 9, DONE = 0.58, R = 0.047;   // DONE: so much of a field rubbed off and the rest of it falls; R: the coin's edge, in card widths
const same = (a, b) => !!a && !!b && a.f === b.f && a.k === b.k && a.n === b.n;

export async function build(ctx) {
  const G = ctx.socket, S = ctx.stage, own = [], add = (m) => { G.add(m); own.push(m); return m; }, rnd = ctx.rng, yaw = G.rotation.y, World = (x, y, z) => { const c = Math.cos(yaw), n = Math.sin(yaw); return [ctx.at[0] + x * c + z * n, ctx.at[1] + y, ctx.at[2] - x * n + z * c]; };
  const uni = { uPush: { value: Array.from({ length: 14 }, () => V()) }, uGlow: { value: new Float32Array(14) } }, mat = shineMat(ctx.renderer, { buttons: uni, gloss: 0.9 }), base = add(new THREE.Mesh(windowGeo(), mat)); base.castShadow = base.receiveShadow = true;
  const atlas = texOf(faces(ctx.w), ctx.renderer), uc = canvas(CW, CH), ux = uc.getContext('2d'), utex = texOf(uc, ctx.renderer), mc = canvas(MW, MH), mx = mc.getContext('2d', { willReadFrequently: false }), mtex = texOf(mc, ctx.renderer); mtex.colorSpace = THREE.NoColorSpace; mtex.generateMipmaps = false; mtex.minFilter = THREE.LinearFilter;
  // the card in his hand: the silver lies over what is under it where the mask says, with an edge of its own
  const U = { uA: { value: atlas }, uU: { value: utex }, uM: { value: mtex }, uK: { value: 0 }, uT: { value: 0 }, uWin: { value: 0 }, uP: { value: new THREE.Vector2(0.5, 0.5) } }, held = add(new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `
uniform sampler2D uA, uU, uM; uniform float uK, uT, uWin; uniform vec2 uP; varying vec2 v; float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() { if (!gl_FrontFacing) { gl_FragColor = vec4(.93, .88, .78, 1.); return; } vec2 q = vec2((uK + clamp(v.x, .002, .998)) * .25, v.y); vec3 a = texture2D(uA, q).rgb, u = texture2D(uU, v).rgb; vec2 e = vec2(1. / 256., 1. / 360.); float m = texture2D(uM, v).r, mr = texture2D(uM, v + vec2(e.x * 1.6, -e.y * 1.6)).r, ml = texture2D(uM, v - vec2(e.x * 1.6, -e.y * 1.6)).r;
  float s = smoothstep(.35, .6, m), gl = .5 + .5 * sin((v.x * 1.4 + v.y) * 9. - uT * 1.1 + (uP.x + uP.y) * 3.); a = mix(a, a * (.86 + .3 * pow(gl, 6.)) + .10 * step(.93, h2(floor(v * vec2(200., 280.)))) * gl, s); vec3 c = mix(u, a, s);
  c *= 1. - .42 * clamp((mr - m) * 1.2, 0., 1.); c += .35 * clamp((ml - m) * 1.0, 0., 1.) * s; c += vec3(1., .75, .25) * uWin * (.10 + .10 * sin(uT * 7.) + .25 * pow(max(0., sin((v.x + v.y) * 4. - uT * 5.)), 18.)); gl_FragColor = vec4(c * .96, 1.);
  #include <colorspace_fragment>
}` }))); held.visible = false; held.matrixAutoUpdate = false;
  // small ones: on the rolls, waiting behind the one in his hand, on their way, on the floor
  const MANY = 64, mg = new THREE.PlaneGeometry(1, 1), aK = new THREE.InstancedBufferAttribute(new Float32Array(MANY), 1); mg.setAttribute('aK', aK); const mm = new THREE.MeshBasicMaterial({ map: atlas, toneMapped: false, side: THREE.DoubleSide }); mm.onBeforeCompile = (s) => { s.vertexShader = 'attribute float aK;\n' + s.vertexShader.replace('#include <uv_vertex>', 'vMapUv = vec2((aK + .004 + uv.x * .992) * .25, uv.y);'); s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n if (!gl_FrontFacing) diffuseColor.rgb = vec3(.9, .82, .68);'); }; const minis = add(new THREE.InstancedMesh(mg, mm, MANY)); minis.frustumCulled = false; minis.setColorAt(0, new THREE.Color(1, 1, 1));
  const lamp = ctx.lightAt(...World(0, 1.5, -0.6)), clerk = await createClerk(G, { lamp: lamp.map((x) => 0.16 + x * 0.7) });
  const [arch, sign] = bulbs(), L = makeLights(ctx, G, [{ run: 'arch', at: arch, c: 0xffd88a, r: 0.017 }, { run: 'sign', at: sign, c: 0xffe0a0, r: 0.022 }], [{ at: [0, 0.02, 1.0], size: [1.6, 1.0], c: 0xffa050, k: 0.3 }, { at: [0, TOP + 0.009, 0.22], size: [0.85, 0.22], c: 0xffc060, k: 0.16 }]);
  const X = makeText(ctx, G, { most: 40, words: { sign: ctx.w(['SREĆKE', 'SCRATCH CARDS']) }, wordEdge: '#4a0410', edge: '#4a1206' }); X.word('sign', [SIGN[0], SIGN[1], SIGN[2] + 0.004], 0.25, { wide: 1.34, tint: 0xffe070 }); KINDS.forEach((k, i) => X.num([rackAt(i)[0], TOP + 0.043, 0.3475], 0.058, { rx: -0.3, tint: 0xffe27a }).set(k.price)); const num = X.num([0, TOP + 0.075, 0.345], 0.085, { gold: true, wide: 0.4, rx: -0.5 });
  const money = makeCoins(ctx, G, { most: 70, r: 0.034, floor: TOP + 0.01 }), bits = makeCoins(ctx, G, { most: 60, r: 0.02, floor: 0.01 }); bits.mesh.material.metalness = 0.6;
  const left = makeHand(mat, { pose: 'flat', k: 0.95, sleeve: 0.7 }), right = makeHand(mat, { pose: 'pinch', k: 0.64, sleeve: 0.8 }), coin = add(new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.0045, 26), new THREE.MeshStandardMaterial({ color: 0xffc83a, metalness: 0.9, roughness: 0.25, envMap: gloss(ctx.renderer), emissive: 0x5a3a08 }))); G.add(left.mesh, right.mesh); coin.visible = false;

  // ---- what he has in his hand
  const v = { hand: [], c: null, lo: 0, at: 1, from: null, dead: false, win: false, extra: 0, hot: null, busy: 0 }, grid = new Uint8Array(9 * GX * GY), aim = { on: false, down: false, u: 0.5, y: 0.6, pu: 0, py: 0, rub: 0, t: -9 }, fly = [], litter = []; let T = 0, askT = -9, asked = 0, camK = 0, idle = 0, rubT = 0;
  for (let i = 0; i < 5; i++) litter.push({ k: rnd.int(4), p: V(0.62 + rnd.next() * 0.6, 0.004 + i * 0.002, 0.5 + rnd.next() * 0.75), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, rnd.next() * 6, 'YXZ')) });
  const eye = () => G.worldToLocal(V().copy(ctx.camera.position)).toArray();
  function clearField(i, hard = true) { const [a, b, w, h] = FIELD(i); if (hard) { mx.fillStyle = '#000'; mx.fillRect(a * MW - 3, b * MH - 3, w * MW + 6, h * MH + 6); } grid.fill(1, i * GX * GY, (i + 1) * GX * GY); }
  function load(c) { // another card comes to the front
    v.c = c || null; v.lo = c ? c.o : 0; v.win = false; asked = 0; grid.fill(0); if (!c) return; under(uc, ux, c, ctx.w); mx.fillStyle = '#000'; mx.fillRect(0, 0, MW, MH); mx.fillStyle = '#fff'; for (let i = 0; i < 9; i++) { const [a, b, w, h] = FIELD(i); mx.beginPath(); mx.roundRect(a * MW - 1, b * MH - 1, w * MW + 2, h * MH + 2, 8); mx.fill(); if ((c.o >> i) & 1) clearField(i); } U.uK.value = c.k; mtex.needsUpdate = true; seen(false); utex.needsUpdate = true;
  }
  const three = () => v.c && v.c.m >= 0 && [...v.c.f].filter((d, i) => +d === v.c.m && (v.lo >> i) & 1).length === 3, dead = () => v.c && v.lo === ALL && v.c.m < 0;
  function seen(loud = true) { // three alike? a finished one that won nothing?
    if (three() && !v.win) { v.win = true; [...v.c.f].forEach((d, i) => { if (+d === v.c.m) stamp(ux, v.c, i, 1); }); utex.needsUpdate = true; if (loud) { const m = v.c.m; ctx.sound('scratch_three', World(0, 1.4, 0.5)); L.mood(m >= 4 ? 'big' : 'win', m >= 4 ? 5 : 1.6); bits.spark([HOLD.x, HOLD.y, HOLD.z + 0.05], 16 + m * 5, [0xffffff, 0xffe28a, 0xffb030], 1.5, 0.5); clerk.face(m >= 4 ? 'wow' : m >= 2 ? 'glad' : 'kind', 9); clerk.player(); clerk.go(1, 0.05, TOP + 0.1, 0.1, 0.3, 0.05); if (m >= 4) { ctx.cheer(m === 5 ? 1 : 0.6); } else if (m === 3) ctx.look(0.4); } }
    else if (dead() && loud) { const n = [...v.c.f].filter((d) => +d >= 3).length; clerk.face(n >= 4 ? 'sorry' : 'flat', 1.6); if (n >= 4) clerk.D.shrug(); }
  }
  // the coin's edge goes over the card from one place to another: silver off, bits of it fall
  function rub(u0, y0, u1, y1, quiet) {
    if (!v.c) return; const d = Math.hypot(u1 - u0, (y1 - y0) * MH / MW), n = Math.max(1, Math.ceil(d / 0.02)), was = v.lo; let fresh = 0; mx.fillStyle = '#000'; for (let k = 0; k <= n; k++) { const u = u0 + (u1 - u0) * k / n, y = y0 + (y1 - y0) * k / n; mx.save(); mx.translate(u * MW, y * MH); mx.rotate(rnd.next() * 3); mx.beginPath(); for (let j = 0; j < 9; j++) { const a = j / 9 * 6.283, r = R * MW * (0.78 + rnd.next() * 0.34); mx[j ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } mx.fill(); mx.restore();
      for (let i = 0; i < 9; i++) { if ((v.lo >> i) & 1) continue; const [a, b, w, h] = FIELD(i); if (u < a - R || u > a + w + R || y < b - R || y > b + h + R) continue; let on = 0; for (let g = 0; g < GX * GY; g++) { const q = i * GX * GY + g; if (!grid[q]) { const X = a + (g % GX + 0.5) / GX * w, Y = b + (Math.floor(g / GX) + 0.5) / GY * h; if (Math.hypot(X - u, (Y - y) * MH / MW) < R * 0.95) { grid[q] = 1; fresh++; } } on += grid[q]; } if (on > GX * GY * DONE) { v.lo |= 1 << i; clearField(i); if (!quiet) ctx.sound('scratch_open', World(0, 1.4, 0.5)); const p = cardAt(a + w / 2, b + h / 2, 0.01); bits.spark(p, 6, [0xd8dee8, 0xf4f8ff, 0x9aa4b4], 0.55, 0.32); } } }
    mtex.needsUpdate = true; if (fresh) { const p = cardAt(u1, y1, 0.008); bits.spark(p, Math.min(4, 1 + (fresh >> 2)), [0xd8dee8, 0xf4f8ff, 0x9aa4b4], 0.4, 0.2 + rnd.next() * 0.16); if (T - rubT > 0.13) { rubT = T; ctx.sound('scratch_rub', World(...p)); } } if (v.lo !== was) seen(true);
  }
  const M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), INV = new THREE.Matrix4(), Q = new THREE.Quaternion(), QH = new THREE.Quaternion().setFromEuler(new THREE.Euler(TILT, 0, 0)), P = V(), SC = V(1, 1, 1), E = new THREE.Euler(), pose = { p: HOLD.clone(), q: QH.clone(), s: 1 };
  const cardAt = (u, y, w = 0) => P.set((u - 0.5) * W, (0.5 - y) * H, w).applyMatrix4(held.matrix).toArray();

  // ---- what happened, acted out
  const go = (s, f) => S.go(s, f);
  async function bring(from, secs = 0.34) { const a = V(...from), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.1, 0.5, 0.2)); held.visible = true; await go(secs, (u) => { const k = ease(u); pose.p.lerpVectors(a, HOLD, k); pose.p.y += Math.sin(k * 3.14) * 0.05; pose.q.slerpQuaternions(q, QH, k); pose.s = 0.6 + 0.4 * k; }); }
  async function buy(show, p) {
    const c = show.c, hand = p.state.hand, first = same(hand[0], c) && hand.length === 1; if (v.c && dead() && !same(hand[0], v.c)) toss(v.c); ctx.sound('scratch_buy', World(...DISH)); money.heap([DISH[0], DISH[1] + 0.004, DISH[2]], Math.min(4, 1 + show.c.k), 0.045, 0.006, 0.14); clerk.dish(); if (clerk.is === 'flat') clerk.face(c.k === 3 ? 'sly' : 'flat', 1.5); const [rx, ry, rz] = rackAt(c.k), side = rx > 0 ? 1 : -1, card = { k: c.k, p: V(rx, ry, rz), q: new THREE.Quaternion().setFromEuler(E.set(RX, 0, 0)), s: 1 }; 
    clerk.go(-side, DISH[0] - side * 0.04, DISH[1] + 0.03, DISH[2] - 0.05, 0.22, 0.05); fly.push({ ...card, still: true, ref: card }); await clerk.go(side, rx * 0.55, TOP + 0.2, 0.08, 0.2, 0.06); await go(0.16, (u) => { card.p.set(rx * (1 - 0.6 * ease(u)), ry + 0.1 * ease(u), rz - 0.08 * ease(u)); }); money.clear(); fly.splice(fly.findIndex((f) => f.ref === card), 1); clerk.player(); ctx.sound('scratch_hand', World(0, 1.2, 0.2)); v.hand = hand;
    if (first || !v.c || !same(v.c, hand[0])) { load(hand[0]); await bring(card.p.toArray()); }
  }
  async function opened(show, p) { v.hand = p.state.hand; if (p.who === ctx.me && !p.folk) { const c = p.state.hand[0]; if (c && same(c, v.c)) v.c = { ...v.c, o: c.o }; return; } // somebody else rubs: his coin goes over the fields one by one
    if (!same(p.state.hand[0], v.c)) load({ ...p.state.hand[0], o: show.was }); held.visible = true; for (let i = 0; i < 9; i++) if ((show.o >> i) & 1 && !((v.lo >> i) & 1)) { const [a, b, w, h] = FIELD(i); let u0 = a, y0 = b + h * 0.15; await go(p.folk ? 0.3 : 0.22, (u) => { const x = a + w * (0.5 + 0.5 * Math.sin(u * 19)), y = b + h * (0.1 + 0.8 * u); rub(u0, y0, x, y); u0 = x; y0 = y; }); if (!((v.lo >> i) & 1)) { v.lo |= 1 << i; clearField(i); mtex.needsUpdate = true; seen(true); } } if (p.folk) await S.wait(0.3); }
  const toss = (c) => { ctx.sound('scratch_bin', World(0.8, 0.4, 0.6)); const miss = rnd.next() < 0.45, to = miss ? V(0.6 + rnd.next() * 0.7, 0.006 + rnd.next() * 0.008, 0.5 + rnd.next() * 0.8) : V(0.86, 0.12, 0.62); fly.push({ k: c.k, a: pose.p.clone(), b: to, q: pose.q.clone(), s: 1.25, w: V(3 + rnd.next() * 4, rnd.next() * 5, rnd.next() * 4), t: 0, end: 0.62, miss }); held.visible = false; load(null); };
  async function bin(show, p) { toss(show.c); v.hand = p.state.hand; if (v.hand.length) { await S.wait(0.12); load(v.hand[0]); await bring([-0.12, 1.2, 0.5], 0.22); } else await S.wait(p.folk ? 0.5 : 0.1); }
  async function next(show, p) { v.hand = p.state.hand; load(v.hand[0]); await bring([-0.14, 1.22, 0.52], 0.2); }
  async function cash(show, p) { // the clerk looks at it, says with his face what he thinks, and pays
    const c = show.c, m = c.m, n = sum(c, m); ctx.sound('scratch_hand', World(0, 1.2, 0.2)); if (!v.win) seen(false); const a = pose.p.clone(), qa = pose.q.clone(), b = V(0, 1.19, -0.03), qb = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.9, 0, 0)); clerk.go(1, 0.08, TOP + 0.12, 0.0, 0.25); clerk.go(-1, -0.08, TOP + 0.12, 0.0, 0.25); await go(0.3, (u) => { const k = ease(u); pose.p.lerpVectors(a, b, k); pose.q.slerpQuaternions(qa, qb, k); pose.s = 1 - 0.35 * k; });
    clerk.look(0, 1.12, 0.05); clerk.face('check', 3); await S.wait(m >= 4 ? 0.9 : m >= 2 ? 0.45 : 0.25); held.visible = false; load(null); clerk.player();
    if (m <= 1) clerk.face(m ? 'kind' : 'flat', 2); else if (m === 2) { clerk.face('kind', 2.5); clerk.D.nod(); } else if (m === 3) { clerk.face('glad', 3.5); clerk.D.nod(); } else { clerk.face('wow', 7); clerk.woe = m === 5 ? 3.6 : 1.8; ctx.sound('scratch_big', World(0, 1.6, -0.6)); L.mood('big', m === 5 ? 9 : 4); ctx.cheer(m === 5 ? 1 : 0.7); if (m === 5) ctx.gather(0.9); await S.wait(m === 5 ? 2.6 : 1.3); clerk.face('glad', 6); }
    const k = Math.min(34, 3 + Math.round(Math.sqrt(n) * 0.9)), from = ctx.credit(), secs = [0.35, 0.45, 0.7, 1, 1.8, 3.6][m]; ctx.sound('scratch_pay', World(...DISH)); clerk.dish(); clerk.go(1, 0.1, DISH[1] + 0.12, DISH[2] - 0.04, 0.22, 0.05); let put = 0; await go(secs, (u) => { v.extra = from + Math.round(n * (1 - (1 - u) ** 2)); while (put < k * u) { put++; { const a = put * 2.4, q = 0.085 * Math.sqrt((put % 9) / 9); money.heap([DISH[0] + Math.sin(a) * q, DISH[1] + 0.006 + Math.floor(put / 9) * 0.011, DISH[2] + Math.cos(a) * q], 1, 0, 0, 0.2); }; } }); if (m >= 3) { bits.burst([DISH[0], DISH[1] + 0.1, DISH[2]], 14 + m * 6, { v: 1.2, up: 2.2, spread: 1.2, way: [0, 0, 1] }); L.mood('win', 1.6); }
    v.extra = null; clerk.player(); v.hand = p.state.hand; if (p.folk) { await S.wait(0.5); money.fly([0, 1.2, 1.3]); } if (v.hand.length) { load(v.hand[0]); await bring([-0.12, 1.2, 0.5], 0.24); }
  }
  const DO = { buy, open: opened, cash, bin, next };

  // ---- the mouse
  const ray = new THREE.Ray(), pl = new THREE.Plane(), HIT = V(), box = new THREE.Box3(), N = V(), boxAt = (x, y, z, w, h, d) => { box.min.set(x - w / 2, y - h / 2, z - d / 2); box.max.set(x + w / 2, y + h / 2, z + d / 2); return ray.intersectBox(box, HIT); }, poor = (n) => ctx.gold() + ctx.credit() < n;
  function onCard(out = false) { if (!held.visible || !v.c || v.busy) return false; N.set(0, 0, 1).applyQuaternion(pose.q); pl.setFromNormalAndCoplanarPoint(N, pose.p); if (!ray.intersectPlane(pl, HIT)) return false; HIT.applyMatrix4(M2.copy(held.matrix).invert()); const u = HIT.x / W + 0.5, y = 0.5 - HIT.y / H; aim.u = clamp(u, -0.05, 1.05); aim.y = clamp(y, -0.05, 1.05); return out || (u > 0 && u < 1 && y > 0 && y < 1); }
  const field = () => { for (let i = 0; i < 9; i++) { const [a, b, w, h] = FIELD(i); if (aim.u > a - 0.02 && aim.u < a + w + 0.02 && aim.y > b - 0.015 && aim.y < b + h + 0.015 && !((v.lo >> i) & 1)) return i; } return -1; };
  function point(rc, type) {
    if (!ctx.mine()) { v.hot = null; return null; } INV.copy(G.matrixWorld).invert(); ray.copy(rc.ray).applyMatrix4(INV); aim.t = T; if (type === 'pointerup') { aim.down = false; return null; } if (type === 'back') return null;
    if (aim.down && type === 'pointermove') { const u = aim.u, y = aim.y; if (onCard(true)) rub(u, y, aim.u, aim.y); aim.on = true; return true; }
    v.hot = null; aim.on = onCard(); const press = type === 'pointerdown';
    if (aim.on) { if ((v.win || dead()) && field() < 0) { v.hot = 'card'; return press ? (v.win ? (send(true), { move: { cash: 1 } }) : (send(true), { move: { bin: 1 } })) : true; } if (press) { aim.down = true; rub(aim.u, aim.y, aim.u, aim.y); } return true; }
    if (ctx.credit() > 0 && boxAt(DISH[0], DISH[1] + 0.06, DISH[2], 0.32, 0.16, 0.3)) { v.hot = 'dish'; return press ? { ask: { k: 'out' } } : true; }
    for (let i = 0; i < 4; i++) { const [x, y, z] = rackAt(i); if (boxAt(x, y, z + 0.02, 0.21, 0.27, 0.2)) { v.hot = i; if (!press) return true; if (v.busy) return true; if (poor(KINDS[i].price)) { clerk.face('sorry', 1.6); clerk.player(); clerk.D.shake(); return true; } send(true); return { ask: { k: 'play', bet: { n: KINDS[i].price, on: KINDS[i].id } } }; } }
    if (v.win && boxAt(0, 1.5, -0.2, 0.95, 0.9, 0.5)) { v.hot = 'clerk'; return press ? (send(true), { move: { cash: 1 } }) : true; }
    if (v.hand.length > 1 && held.visible) { for (let j = Math.min(4, v.hand.length - 1); j > 0; j--) { const q = waits(j); if (ray.distanceSqToPoint(q.p) < 0.0022) { v.hot = 'w' + j; return press ? (send(true), { move: { next: j } }) : true; } } } return null;
  }
  // what he has rubbed open is told as one number of bits, told again if it got lost on the way
  function send() { const c = ctx.machine().state.hand[0]; if (!v.c || !same(c, v.c) || c.o === v.lo) return; if (asked === v.lo && T - askT < 0.5) return; asked = v.lo; askT = T; ctx.move({ open: v.lo }); }
  const waits = (j) => { const p = V(-0.135 - j * 0.018, -0.05 - j * 0.012, -0.008 * j).applyQuaternion(pose.q).add(pose.p), q = pose.q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), 0.16 + j * 0.1)); return { p, q }; };

  function frame(dt) {
    T += dt; const d = Math.hypot(ctx.camera.position.x - ctx.at[0], ctx.camera.position.z - ctx.at[2]), my = ctx.mine(); if (!my) { aim.down = aim.on = false; v.hot = null; } if (my) { idle = 0; if (v.lo !== (v.c ? v.c.o : 0) || asked) send(); } else idle += dt;
    clerk.D.near = d < 16; if (clerk.D.near) clerk.frame(dt); else clerk.frame(0);
    M.compose(P.copy(pose.p).add(N.set(0, my && !v.busy ? Math.sin(T * 1.5) * 0.0015 : 0, 0)), pose.q, SC.setScalar(pose.s)); held.matrix.copy(M); held.matrixWorldNeedsUpdate = true; U.uT.value = T % 1000; U.uWin.value += ((v.win ? 1 : 0) - U.uWin.value) * Math.min(1, dt * 8); U.uP.value.set(aim.u, aim.y);
    let n = 0; const put = (k, p, q, s) => { if (n >= MANY) return; aK.array[n] = k; minis.setMatrixAt(n, M.compose(p, q, SC.set(MINI[0] * s, MINI[1] * s, 1))); minis.setColorAt(n, new THREE.Color(1, 1, 1)); n++; };
    if (d < 40) { for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const up = j === 2 && my && !v.busy ? (v.hot === i ? 0.03 : !held.visible ? Math.max(0, Math.sin(T * 3 - i * 0.7)) * 0.009 : 0) : 0, [x, y, z] = rackAt(i, j); P.set(x, y + up, z + up * 0.6); put(i, P, Q.setFromEuler(E.set(RX, 0, (j - 2) * 0.03)), 1); }
      for (const f of litter) put(f.k, f.p, f.q, 0.9); if (held.visible) for (let j = Math.min(4, v.hand.length - 1); j > 0; j--) { const q = waits(j); if (v.hot === 'w' + j) q.p.y += 0.012; put(v.hand[j].k, q.p, q.q, 1.2); }
      for (let i = fly.length - 1; i >= 0; i--) { const f = fly[i]; if (f.ref) { put(f.k, f.ref.p, f.ref.q, 1); continue; } f.t += dt; const u = clamp(f.t / f.end); P.lerpVectors(f.a, f.b, u); P.y += Math.sin(u * 3.14) * 0.28; f.q.multiply(Q.setFromEuler(E.set(f.w.x * dt, f.w.y * dt, f.w.z * dt))); put(f.k, P, f.q, f.s * (1 - 0.35 * u)); if (u >= 1) { fly.splice(i, 1); if (f.miss) { litter.push({ k: f.k, p: f.b, q: new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, rnd.next() * 6)) }); litter.forEach((l, q) => { l.p.y = 0.004 + q * 0.0022; }); if (litter.length > 12) litter.shift(); } } } }
    minis.count = n; minis.instanceMatrix.needsUpdate = aK.needsUpdate = true;
    // his hands: the left under the card, the right with a coin whose edge is where the mouse is
    left.mesh.visible = my && held.visible; if (left.mesh.visible) left.under(held.matrix, 0.002, 0.115, -0.075); const cn = my && held.visible && !v.busy && v.c && !dead() && !(v.win && field() < 0) && (aim.on || aim.down); right.mesh.visible = coin.visible = !!cn; if (cn) { const press = aim.down ? 0 : 0.012, p = V(...cardAt(aim.u, aim.y, 0.003 + press)), hang = V(-0.42, 0.5, -0.76).normalize(), way = V(0.62, -0.62, 0.42).normalize(), c = p.clone().addScaledVector(hang, -0.026); right.over(c, way.toArray(), 0.019, hang.toArray()); coin.position.copy(c); Q.setFromUnitVectors(V(0, 1, 0), way.clone().addScaledVector(hang, -way.dot(hang)).normalize()); coin.quaternion.copy(Q); }
    const cr = v.extra ?? ctx.credit(), folk = ctx.machine().folk; num.set(cr > 0 && !folk ? cr : v.extra ? v.extra : ''); if (cr > 0 && !v.extra && !money.lying && !folk && !v.busy) money.heap([DISH[0], DISH[1] + 0.006, DISH[2]], Math.min(30, 3 + Math.round(Math.sqrt(cr) * 0.9)), 0.075, 0.006, 0.1); uni.uGlow.value[1] = (my && cr > 0 ? 0.08 + 0.08 * Math.sin(T * 4) : 0) + (v.hot === 'dish' ? 0.3 : 0);
    if (my) { if (clerk.is === 'flat' && !v.busy) { if (aim.down) clerk.look(pose.p.x, 1.35, 0.55); else clerk.player(); } } else if (idle > 2 && idle < 2.1) clerk.look(-0.3, 1.0, 0.1);
    X.frame(); L.frame(dt); money.frame(dt); bits.frame(dt); camK += ((held.visible ? 1 : 0) - camK) * (1 - Math.exp(-dt * 5)); const k = ease(clamp(camK)); cam.look = World(0, 1.2 + 0.09 * k, -0.02 + 0.02 * k); 
  }
  const cam = { at: World(0, 1.62, 1.02), look: World(0, 1.2, 0), sway: 0.12 };
  function restore(s) { v.hand = s.hand; v.busy = 0; v.extra = null; fly.length = 0; if (!same(s.hand[0], v.c) || (s.hand[0] && (s.hand[0].o & ~v.lo))) load(s.hand[0]); held.visible = !!v.c; pose.p.copy(HOLD); pose.q.copy(QH); pose.s = 1; }
  restore(ctx.machine().state);
  return {
    cam, point, frame, restore, v, clerk, rub, key: () => null, go: () => null, wheel: () => true, spy: () => ({ hot: v.hot, lo: v.lo, win: v.win, hand: v.hand.length, held: held.visible, busy: v.busy, face: clerk.is, coin: coin.visible, out: money.lying }), at: (u, y) => World(...cardAt(u, y)), FIELD,
    async play(show, who, p) { if (show.k === 'open' && p.who === ctx.me && !p.folk) { opened(show, p); return; } v.busy++; if (show.k !== 'open') aim.down = false; try { await (DO[show.k] || (async () => {}))(show, p); } finally { v.busy = Math.max(0, v.busy - 1); } },
    told(e) { if (e.k === 'out' && e.n) { ctx.sound('scratch_take', World(...DISH)); if (!money.lying) money.heap(DISH, 6, 0.06, 0.006, 0.05); const to = eye(); to[1] -= 0.35; money.fly(ctx.mine() ? to : [0, 1.2, 1.2], 0.5); } if (e.k === 'sit') { clerk.player(); clerk.face('kind', 2); clerk.D.nod(); } if (e.k === 'clear') { money.clear(); load(null); held.visible = false; v.hand = []; } },
    hurt(e) { if (e.who === 'dealer') { if (e.back) clerk.D.replace(); else clerk.D.fall(1); } },
    dispose() { for (const m of own) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); } for (const t of [atlas, utex, mtex]) t.dispose(); clerk.dispose(); L.dispose(); X.dispose(); money.dispose(); bits.dispose(); left.dispose(); right.dispose(); },
  };
}
