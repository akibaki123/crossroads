import * as THREE from 'three';
import { shell, doorFrame, poster, pipe, neon } from '../../kit/things.js';
import { word } from '../../kit/art.js';
import { fly, FLY } from './fly.js';
const PI = Math.PI, HAND = '"Segoe Print", "Comic Sans MS", cursive';
const BX = [-0.51, 0.39], BY = 0.74, BZ = -1.49;                       // the two bowls: their back's middle
export function build(kit) {
  const p = kit.pile, r = kit.room, art = kit.art, G = kit.group;
  shell(p, r, { floor: ['tile', 0x6a8a86], wall: ['plaster', 0xb8c8b8], dado: ['tile', 0x9ac0b4, 1.5], ceil: ['plaster', 0x8a9a90], rail: 0x3a6a62, fine: 0.2 }); doorFrame(p, r.doors.in, 0x3a5a5a, { mat: 'paint' });
  const W = { color: 0xf2f4ee, mat: 'lacquer', gloss: 1 };
  BX.forEach((x, i) => { p.at(x, 0, -1.6);
    p.box(0.42, 0.62, 0.05, { y: 0.78, z: 0.025, ...W, fine: 0.1 }); for (const s of [-1, 1]) p.tube([[s * 0.2, 1.08, 0.04], [s * 0.21, 0.85, 0.12], [s * 0.2, 0.6, 0.25], [s * 0.14, 0.48, 0.27]], 0.024, { ...W, n: 14, seg: 8 }); p.tube([[-0.2, 0.62, 0.24], [-0.15, 0.5, 0.29], [0, 0.465, 0.31], [0.15, 0.5, 0.29], [0.2, 0.62, 0.24]], 0.03, { ...W, n: 18, seg: 8 }); p.add(new THREE.SphereGeometry(0.2, 16, 8, 0, PI * 2, PI / 2, PI / 2), { y: 0.58, z: 0.1, sx: 0.98, sy: 0.85, sz: 0.95, ...W }); p.add(new THREE.SphereGeometry(0.19, 18, 8, 0, PI * 2, PI / 2, PI / 2), { y: 0.63, z: 0.125, sx: 1.08, sy: 0.86, sz: 0.98, inside: true, ...W }); p.tube([[-0.2, 1.08, 0.045], [0, 1.115, 0.05], [0.2, 1.08, 0.045]], 0.024, { ...W, n: 10, seg: 8 });
    p.cyl(0.03, 0.03, 0.012, 12, { y: 0.476, z: 0.13, color: 0x3a4444, mat: 'metal' }); p.cyl(0.035, 0.035, 0.03, 12, { x: 0.065, y: 0.498, z: 0.14, color: 0x4ab8ff, mat: 'lacquer' }); pipe(p, [[0, 1.1, 0.04], [0, 1.5, 0.04]], 0.016, 0xc8ccd0); pipe(p, [[0, 0.42, 0.12], [0, 0.3, 0.12], [0, 0.3, 0.0]], 0.022, 0xc8ccd0); p.end(); void i; });
  p.box(0.05, 0.95, 0.46, { x: -0.06, y: 0.92, z: -1.37, color: 0xd8e0d8, mat: 'lacquer', fine: 0.2 });
  p.box(1.15, 0.26, 0.2, { x: -0.06, y: 1.86, z: -1.49, color: 0xe8ece4, mat: 'lacquer', fine: 0.2 }); pipe(p, [[-0.51, 1.5, -1.56], [-0.51, 1.75, -1.52]], 0.016, 0xc8ccd0); pipe(p, [[0.39, 1.5, -1.56], [0.39, 1.75, -1.52]], 0.016, 0xc8ccd0);
  // the stall nobody opens, its feet: somebody is always in it
  p.at(0.87, 0, -0.43); p.box(0.03, 1.8, 1.15, { y: 1.05, z: -0.575, color: 0x3a7a78, mat: 'paint', fine: 0.25 }); p.box(0.63, 1.8, 0.03, { x: 0.315, y: 1.05, color: 0x458886, mat: 'paint', fine: 0.25 }); p.cyl(0.02, 0.02, 0.012, 10, { x: 0.1, y: 1.05, z: 0.02, rx: PI / 2, color: 0xd82a2a, mat: 'glow', bright: 1.2 }); for (const s of [-1, 1]) { p.ball(0.05, { x: 0.32 + s * 0.09, y: 0.05, z: -0.2, sz: 2.1, sy: 0.9, color: 0x5a3018, mat: 'lacquer' }, 10, 7); p.cyl(0.075, 0.07, 0.12, 10, { x: 0.32 + s * 0.09, y: 0.12, z: -0.27, color: 0x3a4a6a, mat: 'cloth' }); } p.end();
  // the sink, a mirror that has seen things
  p.at(-0.32, 0, 1.45, PI); p.box(0.84, 0.05, 0.38, { y: 0.84, z: 0.19, ...W }); p.add(new THREE.SphereGeometry(0.19, 16, 8, 0, PI * 2, PI / 2, PI / 2), { y: 0.866, z: 0.2, sy: 0.7, sx: 1.25, color: 0xe4ebe6, mat: 'lacquer', gloss: 1 }); p.cyl(0.235, 0.235, 0.004, 20, { y: 0.8665, z: 0.2, sz: 0.76, color: 0x7a8a88, mat: 'lacquer' }); p.tube([[0, 0.86, 0.04], [0, 1.0, 0.05], [0, 1.02, 0.14], [0, 0.98, 0.17]], 0.014, { color: 0xd8dce4, mat: 'chrome', n: 12, seg: 7 }); for (const s of [-1, 1]) p.cyl(0.02, 0.016, 0.04, 8, { x: s * 0.1, y: 0.885, z: 0.05, color: 0xd8dce4, mat: 'chrome' }); pipe(p, [[0, 0.75, 0.19], [0, 0.5, 0.19], [0, 0.5, 0.0]], 0.025, 0xb8bcc0);
  p.box(0.72, 0.56, 0.035, { y: 1.52, z: 0.018, color: 0x5a4a34, mat: 'wood' }); { const s = art.pic('ogledalo', 200, 150, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#5a706c'); g.addColorStop(0.45, '#9ab4ac'); g.addColorStop(0.55, '#6a827c'); g.addColorStop(1, '#465a56'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(235,250,245,.8)'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(w * 0.8, 0); x.lineTo(w * 0.66, h * 0.32); x.lineTo(w * 0.74, h * 0.52); x.lineTo(w, h * 0.66); x.moveTo(w * 0.66, h * 0.32); x.lineTo(w * 0.42, h * 0.38); x.stroke(); word(x, 'VIDI GA OVAJ', w * 0.4, h * 0.72, h * 0.17, '#d83a5a', { font: HAND, rot: -0.1, fit: w * 0.68 }); }); p.flat(0.66, 0.5, { y: 1.52, z: 0.037, mat: 'art', rect: s, gloss: 1 }); } p.box(0.3, 0.05, 0.06, { y: 1.88, z: 0.03, color: 0xffe8b8, mat: 'glow', bright: 1.6 }); p.halo(0.9, 0.5, { y: 1.88, z: 0.08, color: 0xffd090, bright: 0.3 }); p.end();
  // the dryer
  p.at(1.5, 1.25, 0.75, -PI / 2); p.box(0.3, 0.26, 0.17, { z: 0.085, color: 0xe8ece8, mat: 'lacquer' }); p.cyl(0.035, 0.035, 0.03, 12, { z: 0.18, rx: PI / 2, color: 0xd8b060, mat: 'chrome' }); p.cyl(0.03, 0.04, 0.08, 10, { y: -0.16, z: 0.1, color: 0xd0d4d8, mat: 'chrome' }); p.end(); p.at(1.495, 1.6, 0.75, -PI / 2); poster(p, art, 'susara', 0.3, 0.12, (x, w, h) => { x.fillStyle = '#f0f0e8'; x.fillRect(0, 0, w, h); word(x, 'NE RADI', w / 2, h * 0.53, h * 0.6, '#b0281e', { font: HAND, fit: w * 0.86 }); }, { rz: -0.04 }); p.end();
  // what people wrote
  { const s = art.pic('zid', 360, 200, (x, w, h) => { x.fillStyle = '#b8c8b8'; x.fillRect(0, 0, w, h); const q = (t, a, b, z, c, o = {}) => word(x, t, w * a, h * b, z, c, { font: HAND, weight: 700, ...o }); q('trpaj kera', 0.25, 0.17, 27, '#2a3a9a', { rot: -0.07 }); q('NEMA DALJE', 0.74, 0.2, 28, '#1a1a1a', { rot: 0.05 }); q('jebi u usta botinu', 0.36, 0.45, 25, '#b0281e', { rot: -0.03 }); q('derbi jadnika', 0.78, 0.55, 22, '#2a3a9a', { rot: 0.08 }); q('ajde sada vuci', 0.27, 0.72, 22, '#1a6a3a', { rot: 0.05 }); q('dok se ne raspadneš', 0.33, 0.86, 22, '#1a6a3a', { rot: 0.05 }); q('VULE 98', 0.8, 0.83, 24, '#3a3a3a', { rot: -0.06 }); }); p.flat(1.15, 0.62, { x: 0.8, y: 1.9, z: 1.445, ry: PI, mat: 'art', rect: s }); }
  p.at(0, 2.27, -0.35); p.box(0.09, 0.05, 1.3, { y: 0.0, color: 0xd8dcd8, mat: 'metal' }); p.cyl(0.018, 0.018, 1.2, 8, { y: -0.04, rx: PI / 2, color: 0xeafff0, mat: 'glow', bright: 2.6, pulse: 1 }); p.halo(0.8, 1.9, { y: -0.03, rx: PI / 2, color: 0xc8ffe0, bright: 0.3, pulse: 1 }); p.end();
  p.cyl(0.055, 0.055, 0.1, 14, { x: 1.4, y: 0.78, z: -0.2, rz: PI / 2, color: 0xf6f2e8, mat: 'cloth' }); p.lathe([[0.1, 0], [0.12, 0.26], [0.125, 0.27], [0.115, 0.27]], 12, { x: 1.3, y: 0, z: 1.25, color: 0x4a6a8a, mat: 'metal' });
  // --- what moves: the chain, the two flies, the streams, the board with the scores
  const chain = kit.mover(-0.06, 1.75, -1.42, 0, (q) => { q.rod([0, 0, 0], [0, -0.3, 0], 0.004, { color: 0xc8ccd0, mat: 'chrome' }); q.cyl(0.02, 0.024, 0.07, 10, { y: -0.34, color: 0xc83a2a, mat: 'lacquer' }); });
  const flies = [0, 1].map(() => kit.mover(0, 0, 0, 0, (q) => { q.ball(0.011, { sy: 1.5, color: 0x1a1a22, mat: 'lacquer' }, 8, 6); q.ball(0.008, { y: 0.019, color: 0x7a1a1a, mat: 'lacquer' }, 7, 5); for (const s of [-1, 1]) q.ball(0.012, { x: s * 0.011, y: -0.006, z: 0.007, sx: 0.55, sy: 1.5, sz: 0.2, rz: s * 0.5, color: 0xb8c8d8, mat: 'lacquer' }, 7, 5); }, { flat: true, up: 0.8 }));
  // a wall point: bowl i, x y in -1..1 -> the room
  const spot = (i, x, y, o, lift = 0.012) => { const lx = BX[i] + x * FLY.W * (1 - 0.18 * Math.max(0, -y)), ly = BY + y * FLY.H, deep = 0.05 + 0.05 * Math.max(0, -y) ** 2, lz = -1.6 + deep + lift, c = Math.cos(r.yaw), s = Math.sin(r.yaw); return o.set(r.x + lx * c + lz * s, r.y + ly, r.z - lx * s + lz * c); };
  const STR = 46, SPL = 7, streams = [0, 1].map(() => { const g = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0055, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffe25a, transparent: true, opacity: 0.85 }), STR); g.frustumCulled = false; g.visible = false; G.add(g); return g; });
  const bc = document.createElement('canvas'); bc.width = 256; bc.height = 176; const bt = new THREE.CanvasTexture(bc); bt.colorSpace = THREE.SRGBColorSpace; const board = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.36), new THREE.MeshBasicMaterial({ map: bt, color: 0xc0ccc4 })); { const c = Math.cos(r.yaw), s = Math.sin(r.yaw), x = 0.98, z = -1.592; void x; board.position.set(r.x + 0.02 * c + -1.588 * s, r.y + 2.13, r.z - 0.02 * s + -1.588 * c); board.rotation.y = r.yaw; board.scale.set(1.35, 0.74, 1); } G.add(board);
  let drawn = ''; const chalk = (S) => { const k = JSON.stringify([S.best, S.last]); if (k === drawn) return; drawn = k; const x = bc.getContext('2d'); x.fillStyle = '#f4f2e6'; x.fillRect(0, 0, 256, 176); x.strokeStyle = '#2a6a5a'; x.lineWidth = 6; x.strokeRect(3, 3, 250, 170); word(x, 'MUVE', 60, 28, 30, '#1a1a1a', { font: HAND }); word(x, S.best ? `REKORD ${S.best.score}  ${S.best.name}` : 'REKORD', 128, 66, 26, '#b0281e', { font: HAND, fit: 230 }); S.last.slice(0, 3).forEach((q, i) => word(x, `${q.name}  ${q.score}`, 128, 100 + i * 28, 22, '#2a3a9a', { font: HAND, fit: 220 })); bt.needsUpdate = true; };
  // --- playing it
  const me = { on: -1, ax: 0, ay: 0, left: 0, score: 0, hold: 0, dir: 0, wob: 0, t: 0 }; let full = FLY.FULL; const F = {}, A = new THREE.Vector3(), Q = new THREE.Vector3(), M = new THREE.Matrix4(), v = new THREE.Vector3(); let flushAt = -9, dryAt = -9, T = 0; const wet = [0, 0], fall = [-9, -9];
  const uid = (i) => `${r.id}/${i ? 'b' : 'a'}`;
  const src = (i, who) => { // where a stream starts: a hand's width in front of whoever stands there
    const u = kit.uses.find((q) => q.id === uid(i)); return v.set(u.x + Math.sin(u.yaw) * 0.22, r.y + (who || 0.8), u.z + Math.cos(u.yaw) * 0.22); };
  const play = {
    // start(use) when he has the place; frame(dt, inp { dx, dy, down }) every frame; end() when he steps back. Returns what the hint shows
    start(u) { me.on = u.bowl; me.ax = 0; me.ay = -0.2; me.score = 0; me.hold = 0; me.left = full; me.t = 0; me.ended = false; },
    frame(dt, inp) {
      const S = kit.state(), D = kit.door(), b = S.bowl[me.on], now = D.now(); me.t += dt; me.ax = Math.max(-1.15, Math.min(1.15, me.ax + inp.dx * 0.0042)); me.ay = Math.max(-1.1, Math.min(1.1, me.ay - inp.dy * 0.0042)); const go = me.left > 0 && me.t > 0.4; if (go) me.left -= dt; full = Math.max(0, me.left);
      const w = 0.05 + 0.1 * (1 - me.left / FLY.FULL); me.sx = me.ax + Math.sin(me.t * 7.3) * w * 0.5 + Math.sin(me.t * 3.1) * w; me.sy = me.ay + Math.sin(me.t * 5.7) * w * 0.7 - (me.left < 1.5 ? (1.5 - Math.max(0, me.left)) * 0.5 : 0); D.stream(uid(me.on), [me.sx, me.sy, go ? 1 : 0]);
      fly.at(b, now, F); const d = Math.hypot((F.x - me.sx) * FLY.W, (F.y - me.sy) * FLY.H); if (go && F.in >= 1 && d < 0.036) { me.hold += dt; if (me.hold > FLY.HOLD) { me.hold = 0; me.score++; me.left = Math.min(FLY.FULL, me.left + Math.max(0, 0.9 - me.score * 0.07));   // (a fly down gives a little back, less every time: nobody stands there for ever)
        D.act(uid(me.on), { k: 'hit', i: me.on, n: b.n }); } } else me.hold = Math.max(0, me.hold - dt * 0.6);
      if (me.left <= 0 && !me.ended) { me.ended = true; me.endT = me.t; D.act(uid(me.on), { k: 'end', i: me.on, score: me.score, name: D.me ? D.me.name : '' }); }
      return { bar: Math.max(0, me.left) / FLY.FULL, num: me.score, done: me.ended && me.t > me.endT + 1.3 };
    },
    end() { const D = kit.door(); if (me.on >= 0) { if (!me.ended && me.score) D.act(uid(me.on), { k: 'end', i: me.on, score: me.score, name: D.me ? D.me.name : '' }); D.stream(uid(me.on), [0, 0, 0]); } me.on = -1; },
  };
  const pulse = kit.pulse;
  return {
    play: { a: play, b: play }, fly: () => ({ me, full }),
    on(use, m, id, t) { if (use === 'chain') flushAt = T; if (use === 'dryer') dryAt = T; if (m.k === 'hit') fall[m.i] = T; },
    since: (k) => T - (k === 'flush' ? flushAt : dryAt),
    frame(dt, t) {
      T += dt; const S = kit.state(), D = kit.door(), now = D ? D.now() : t; if (!S) return; chalk(S); if (me.on < 0) full = Math.min(FLY.FULL, full + dt * 0.55);
      pulse[1] = Math.sin(t * 0.9) > 0.97 && Math.sin(t * 60) > 0 ? 0.35 : 0.97 + 0.03 * Math.sin(t * 47); const pull = Math.max(0, 1 - (T - flushAt) * 2.2); chain.position.y = chain.userData.base.y - 0.07 * Math.sin(Math.min(1, pull * 1.6) * PI); chain.rotation.z = Math.sin(T * 5) * 0.12 * Math.max(0, 1 - (T - flushAt) / 2.5);
      for (let i = 0; i < 2; i++) {
        const b = S.bowl[i], f = flies[i], fd = T - fall[i]; fly.at(b, now, F); const s = me.on === i ? { v: [me.sx, me.sy, me.left > 0 && me.t > 0.4 ? 1 : 0] } : D && D.follow(uid(i)), on = !!(s && s.v[2] > 0.5 && !(s.age > 1.5)); const tw = Math.sin(T * 60 + i) * (F.moves ? 0.25 : 0.05);
        if (fd < 0.5) { const k = fd / 0.5; spot(i, F.x * 0 + Math.sin(k * 9) * 0.3 * (1 - k), -0.4 - 0.6 * k, f.position); f.rotation.set(0, r.yaw, k * 16, 'YXZ'); f.scale.setScalar(1.25 * (1 - k * 0.6)); } else { spot(i, F.x, F.y, f.position); f.rotation.set(0, r.yaw, F.a - PI / 2 + tw, 'YXZ'); f.scale.setScalar(1.5 * F.in); }
        const g = streams[i]; g.visible = on; wet[i] = on ? Math.min(1, wet[i] + dt * 3) : Math.max(0, wet[i] - dt);
        if (on) { const who = D && [...D.people.values()].find((q) => q.use === uid(i)); void who; A.copy(src(i)); spot(i, s.v[0], s.v[1], Q, 0.004); for (let k = 0; k < STR; k++) { const u = (((k - SPL) / (STR - SPL)) + T * 2.6 + 1) % 1, up = 0.055 * 4 * u * (1 - u), j = 0.003 * u; let z = 1.0; v.lerpVectors(A, Q, u); v.y += up; v.x += Math.sin(k * 7.1 + T * 30) * j; v.y += Math.cos(k * 5.3 + T * 26) * j; if (k < SPL) { v.copy(Q); const a = k * 0.9 + T * 9, q = 0.02 + 0.02 * ((T * 6 + k * 0.3) % 1); v.x += Math.cos(a) * q * Math.cos(r.yaw); v.z -= Math.cos(a) * q * Math.sin(r.yaw); v.y += Math.sin(a) * q; z = 0.7; } M.makeScale(z, z * 1.25, z).setPosition(v); g.setMatrixAt(k, M); } g.instanceMatrix.needsUpdate = true; }
      }
    },
  };
}
