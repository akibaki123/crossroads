// BOKSER as it stands there: the cabinet, the bag on its arm, the number, the lights, the board, his fist and everybody else's. The rules and the swing: punch.js.
import * as THREE from 'three';
import { word } from '../../kit/art.js';
import { litSign } from '../../kit/things.js';
import { PUNCH, Swing, punch, swingAt, beatAt, technique, together, shownAt, climb, NEXT, armOf, blow } from './punch.js';
import { FALL } from '../../people/fall.js';
import { boxSounds } from '../../sound/thump.js';
const PI = Math.PI, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ease = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, mix = (a, b, k) => a + (b - a) * k;
export const AT = { x: 0, z: 0, pivot: [1.78, 0.3], L: 0.37, reach: 0.77 };       // its own metres (its front looks to -z; where it stands in the room: places.js BOXER), where the arm hangs (height, out of its middle), to the bag's middle, from there to the man
export const PULSES = { lamp: 23, step: 15 };                                                                   // the arcade's glow numbers this machine has: 15 to 22 the lights that climb, 23 the lamp in it
export const use = { kind: 'play', act: 'bokser', at: [AT.x, 1.45, AT.z - 0.3], stand: [AT.x, AT.z - AT.pivot[1] - AT.reach], yaw: 0, size: 0.5, reach: 1.7, how: 'swing', nod: -0.1, eyes: { y: 1.53, out: 0.1, to: [AT.x, 1.4, AT.z - AT.pivot[1]], fov: 60 } };
export const solid = [AT.x - 0.35, AT.z - 0.38, AT.x + 0.35, AT.z + 0.29, 2.3];
export const lamp = { at: [AT.x, 1.66, AT.z - 0.42], color: 0xffd8a0, power: 0.34, soft: 0.12, size: 0.08, pulse: PULSES.lamp, far: 2.6, free: 1, shine: 0 };

const SEG = [0b1110111, 0b0100100, 0b1011101, 0b1101101, 0b0101110, 0b1101011, 0b1111011, 0b0100101, 0b1111111, 0b1101111];     // a digit's seven strokes: top, left and right above, middle, left and right below, bottom
function digits(x, s, cx, cy, h, on, off) { const w = h * 0.56, g = h * 0.24, W = s.length * w + (s.length - 1) * g; let X = cx - W / 2; const t = h * 0.13; for (const ch of s) { const m = SEG[+ch] ?? 0, y0 = cy - h / 2, q = (bit, a, b, l, hor) => { x.fillStyle = m >> bit & 1 ? on : off; x.beginPath(); if (hor) { x.moveTo(a + t * 0.6, b); x.lineTo(a + t * 1.1, b - t / 2); x.lineTo(a + l - t * 1.1, b - t / 2); x.lineTo(a + l - t * 0.6, b); x.lineTo(a + l - t * 1.1, b + t / 2); x.lineTo(a + t * 1.1, b + t / 2); } else { x.moveTo(a, b + t * 0.6); x.lineTo(a + t / 2, b + t * 1.1); x.lineTo(a + t / 2, b + l - t * 1.1); x.lineTo(a, b + l - t * 0.6); x.lineTo(a - t / 2, b + l - t * 1.1); x.lineTo(a - t / 2, b + t * 1.1); } x.fill(); };
  q(0, X, y0, w, 1); q(1, X, y0, h / 2); q(2, X + w, y0, h / 2); q(3, X, cy, w, 1); q(4, X, cy, h / 2); q(5, X + w, cy, h / 2); q(6, X, y0 + h, w, 1); X += w + g; } }

export function bokser(kit, jolts) {
  const p = kit.pile, art = kit.art, r = kit.room, RED = 0xb01f26, DEEP = 0x5a0f18, GOLD = 0xf0b83a;
  p.at(AT.x, 0, AT.z, PI);
  // the foot, painted; the cheeks with the climbing lights; the hood
  p.box(0.66, 0.86, 0.5, { y: 0.47, z: -0.03, color: RED, mat: 'lacquer', gloss: 0.8, fine: 0.2 }); p.box(0.7, 0.07, 0.56, { y: 0.035, z: -0.01, color: 0x141416, mat: 'metal' }); p.box(0.68, 0.035, 0.53, { y: 0.915, z: -0.025, color: 0xd0d4dc, mat: 'chrome' });
  p.box(0.6, 0.86, 0.04, { y: 1.35, z: -0.255, color: 0x1c1216, mat: 'cloth', fine: 0.2 }); for (const s of [-1, 1]) { p.box(0.075, 0.86, 0.5, { x: s * 0.2925, y: 1.35, z: -0.03, color: DEEP, mat: 'lacquer', gloss: 0.7, fine: 0.2 }); p.box(0.05, 0.8, 0.012, { x: s * 0.2925, y: 1.35, z: 0.224, color: 0x120c0c, mat: 'metal' });
    for (let i = 0; i < 8; i++) { const c = [0x3ad86a, 0x3ad86a, 0x9ae03a, 0xffe03a, 0xffc02a, 0xff8a2a, 0xff4a2a, 0xff2a3a][i]; p.cyl(0.017, 0.017, 0.012, 9, { x: s * 0.2925, y: 1.01 + i * 0.097, z: 0.234, rx: PI / 2, color: c, mat: 'glow', bright: 1.7, pulse: PULSES.step + i }); p.halo(0.12, 0.12, { x: s * 0.2925, y: 1.01 + i * 0.097, z: 0.246, color: c, bright: 0.4, pulse: PULSES.step + i }); } }
  p.box(0.68, 0.5, 0.63, { y: 2.04, z: 0.035, color: RED, mat: 'lacquer', gloss: 0.8, fine: 0.2 }); p.box(0.7, 0.03, 0.65, { y: 1.8, z: 0.035, color: 0xd0d4dc, mat: 'chrome' }); p.box(0.7, 0.03, 0.65, { y: 2.285, z: 0.035, color: 0xd0d4dc, mat: 'chrome' }); p.box(0.4, 0.012, 0.12, { y: 1.782, z: 0.17, color: 0xffe8c0, mat: 'glow', bright: 1.5, pulse: PULSES.lamp });
  p.at(0, 2.208, 0.353); litSign(p, art, 'bokser', 'BOKSER', 0.58, 0.115, '#ffc23a', { px: 300, size: 0.86, box: 0, glow: 0.2, pulse: PULSES.lamp }); p.end(); p.box(0.58, 0.29, 0.012, { y: 1.985, z: 0.352, color: 0x0c0809, mat: 'metal' });
  // the picture on the foot, the slot, the speaker
  { const s = art.pic('bokser-front', 300, 330, (x, w, h) => { x.fillStyle = '#b01f26'; x.fillRect(0, 0, w, h); x.fillStyle = '#f0b83a'; x.beginPath(); for (let i = 0; i < 24; i++) { const a = i / 24 * PI * 2, q = i % 2 ? 0.46 : 0.31; x.lineTo(w / 2 + Math.cos(a) * w * q, h * 0.46 + Math.sin(a) * w * q); } x.fill(); x.fillStyle = '#fff2cc'; x.beginPath(); for (let i = 0; i < 24; i++) { const a = i / 24 * PI * 2, q = i % 2 ? 0.36 : 0.25; x.lineTo(w / 2 + Math.cos(a) * w * q, h * 0.46 + Math.sin(a) * w * q); } x.fill();
      x.save(); x.translate(w / 2, h * 0.46); x.fillStyle = '#c4242c'; x.strokeStyle = '#1a1012'; x.lineWidth = 7; x.lineJoin = 'round'; x.beginPath(); x.moveTo(-38, 62); x.lineTo(-44, 14); x.bezierCurveTo(-74, -22, -48, -70, 4, -68); x.bezierCurveTo(52, -66, 66, -28, 52, 6); x.lineTo(38, 26); x.lineTo(36, 62); x.closePath(); x.fill(); x.stroke(); x.beginPath(); x.moveTo(-43, 12); x.bezierCurveTo(-26, 26, 6, 18, 12, -10); x.bezierCurveTo(14, -30, -12, -34, -18, -14); x.stroke(); x.fillStyle = '#f4ecdc'; x.fillRect(-42, 58, 82, 22); x.strokeRect(-42, 58, 82, 22); x.restore(); word(x, '3 UDARCA', w / 2, h * 0.9, h * 0.11, '#fff2cc', { edge: '#4a0a10', lw: 8, fit: w * 0.8 }); });
    p.flat(0.6, 0.66, { y: 0.5, z: 0.2215, mat: 'art', rect: s, gloss: 0.6 }); }
  p.box(0.09, 0.09, 0.014, { x: 0.25, y: 0.125, z: 0.226, color: 0x9a9ea6, mat: 'chrome' }); p.box(0.01, 0.045, 0.006, { x: 0.25, y: 0.13, z: 0.235, color: 0x0a0a0a, mat: 'paint' }); for (const s of [-1, 1]) for (const y of [1.78, 2.3, 0.92]) p.ball(0.012, { x: s * 0.33, y, z: 0.355 - (y < 1 ? 0.12 : 0), color: GOLD, mat: 'chrome' }, 8, 6);
  p.end();
  // the arm and the bag on it, hanging from the hood
  const bag = kit.mover(AT.x, AT.pivot[0], AT.z - AT.pivot[1], PI, (q) => { q.cyl(0.03, 0.03, 0.09, 12, { rz: PI / 2, color: 0xb8bcc4, mat: 'chrome' }); q.cyl(0.018, 0.018, 0.16, 10, { y: -0.08, color: 0xc8ccd4, mat: 'chrome' }); q.cyl(0.05, 0.04, 0.03, 14, { y: -0.155, color: 0x2a2a30, mat: 'metal' });
    q.lathe([[0, -0.515], [0.04, -0.51], [0.082, -0.485], [0.108, -0.44], [0.116, -0.385], [0.108, -0.32], [0.085, -0.25], [0.058, -0.195], [0.046, -0.165], [0, -0.16]], 18, { color: 0xd0302c, top: 0xe04a3a, mat: 'lacquer', gloss: 0.75 }); for (let i = 0; i < 4; i++) q.tube([[0.118, -0.385], [0.109, -0.445], [0.05, -0.512]].map(([R, y]) => [Math.cos(i * PI / 2 + PI / 4) * R, y, Math.sin(i * PI / 2 + PI / 4) * R]), 0.0035, { color: 0xf0d8a8, mat: 'cloth', seg: 3, n: 6 }); q.ring(0.115, 0.006, { y: -0.36, rx: PI / 2, color: 0xf4ecdc, mat: 'cloth' }, 4, 18); });
  // what changes: the number and the board
  const G = new THREE.Group(), yaw = PI + r.yaw, cy = Math.cos(r.yaw), sy = Math.sin(r.yaw), wx = r.x + AT.x * cy + AT.z * sy, wz = r.z - AT.x * sy + AT.z * cy; G.position.set(wx, r.y, wz); G.rotation.y = yaw; kit.group.add(G);
  const face = (w, h, W, H, y, z) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t })); m.position.set(0, y, z); G.add(m); return { x: c.getContext('2d'), t, m, W, H, k: '' }; };
  const num = face(0.43, 0.178, 256, 106, 2.032, 0.3595), part = face(0.54, 0.09, 512, 85, 1.889, 0.3595), board = face(0.5, 0.74, 256, 378, 1.35, -0.2335); board.m.material.color.setScalar(0.85);
  const showNum = (s, col = '#ff4a2a', dim = '#2a0c08') => { const k = s + col; if (num.k === k) return; num.k = k; const x = num.x; x.fillStyle = '#0a0405'; x.fillRect(0, 0, num.W, num.H); if (/^\d+$/.test(s)) digits(x, s, num.W / 2, num.H / 2, 82, col, dim); else word(x, s, num.W / 2, num.H * 0.53, 46, col, { fit: 232 }); num.t.needsUpdate = true; };
  // under the number what it is made of: SNAGA and TEHNIKA, a bar and a figure each. a, b: 0..100 or null
  const showParts = (a, b) => { const k = a == null ? '-' : `${Math.round(a)} ${b == null ? '-' : Math.round(b)}`; if (part.k === k) return; part.k = k; const x = part.x, W = part.W, H = part.H; x.fillStyle = '#0a0405'; x.fillRect(0, 0, W, H); for (const [i, n, q, c] of [[0, 'SNAGA', a, '#ff8a2a'], [1, 'TEHNIKA', b, '#3ac8ff']]) { const X = 8 + i * 256, on = q != null; word(x, n, X, 24, 33, on ? '#fff2d8' : '#5a4a3c', { align: 'left', fit: 158 }); if (on) word(x, String(Math.round(q)), X + 238, 25, 42, c, { align: 'right', fit: 74 }); x.fillStyle = '#2a1c16'; x.fillRect(X, 54, 238, 22); if (on) { x.fillStyle = c; x.fillRect(X, 54, 238 * Math.min(1, q / 100), 22); } } part.t.needsUpdate = true; };
  const showBoard = (S, lit) => { const k = JSON.stringify(S.top) + lit; if (board.k === k) return; board.k = k; const x = board.x, W = board.W, H = board.H; x.fillStyle = '#1a1014'; x.fillRect(0, 0, W, H); x.fillStyle = '#f0b83a'; x.fillRect(0, 0, W, 58); word(x, 'REKORDI', W / 2, 31, 40, '#5a0f18', { fit: 226 }); S.top.forEach((q, i) => { const y = 86 + i * 50; if (i === lit) { x.fillStyle = '#f0b83a'; x.fillRect(6, y - 23, W - 12, 46); } const c = i === lit ? '#2a0a10' : q.bot ? '#b8a890' : '#fff6e0'; word(x, String(q.v), W - 14, y, 32, i === lit ? '#2a0a10' : '#ff6a3a', { align: 'right' }); x.save(); word(x, q.name, 14, y, 28, c, { align: 'left', fit: 142 }); x.restore(); }); board.t.needsUpdate = true; };

  // ---- how it goes
  const uid = `${r.id}/bokser`, snd = boxSounds(kit.snd, wx, wz), U = kit.uses.find((q) => q.id === uid); let T = 0, hit = null;
  const dark = document.createElement('div'); dark.style.cssText = 'position:fixed;inset:0;pointer-events:none;opacity:0;z-index:4;background:radial-gradient(ellipse at 50% 52%, transparent 28%, rgba(20,4,2,.62) 78%, rgba(10,2,1,.9) 100%)'; document.body.append(dark);   // (the picture closes in while he strains)
  const B = { a: 1.42, av: 0, a0: 0, b: 0, bv: 0, c: 0, cv: 0, hold: 0, kick: [0, 0, 0], stuck: true, down: false, beat: 0 };   // the bag: how far back and up it is (minus: towards him), how far to the side, how far turned
  const me = { on: false, S: new Swing(), t: 0, dom: false, q: [], thrown: null, look: 0, kick: 0, side: 0, k: 0 };
  const fist = { f: 0, x: 0, up: 0, ex: 0, ey: 0, k: 0 }, foe = { f: 0, x: 0, up: 0, ex: 0, ey: 0, k: 0 };      // f as in punch.js, x where it lands, ex ey how far the shaking has it, k how hard it shakes
  const busy = () => { const D = kit.door(); if (!D) return null; for (const q of D.people.values()) if (q.use === uid) return q.id; return null; };
  const onMouse = (e) => { if (!document.pointerLockElement) return; me.dom = true; me.q.push([clamp(e.movementX, -400, 400), clamp(e.movementY, -400, 400), e.timeStamp / 1000]); };
  // the blow lands: h { v, s, q, x }. What it was shows in the bag alone: a weak one only nods it; badly met it is flung aside, turning, and the fist slides off; a good one drives it up into the hood
  const land = (h, mine) => {
    const w = h.q > 0 ? h.s / 100 * (1 - h.q / 100) : 0, sd = h.x > 0 ? -1 : 1, k = h.v / 999; hit = { ...h, w, sd, t: T, mine, n: kit.state().bokser.n, ticks: 0, done: false }; if (!(h.q > 0)) { snd.whiff(); return; }
    B.stuck = B.down = false; B.hold = 0.02 + 0.075 * k ** 1.5; B.a0 = B.a; B.kick = [0.8 + 18.5 * k ** 1.15 + w * 1.5, sd * w * 9, sd * w * 40]; B.av = B.bv = B.cv = 0; jolts.add('bokser', 0.04 + k ** 1.5 * 0.55, [0, 1]); snd.hit(k, w);
  };
  // how strong his arm is from evening to evening (punch.js armOf), and everybody's arm as thick as it is
  const KEY = 'game-review/place/arm'; let arms = null, told = -9; try { arms = JSON.parse(localStorage.getItem(KEY)); } catch { /* none */ } arms = arms || { n: 0 };
  const thick = (S, D) => { if (!D.me) return; const m = armOf(arms.n); if (m > 0.03 && Math.abs((S.arm[D.me.id] || 0) - m) > 0.02 && T - told > 4 && D.people.has(D.me.id)) { told = T; D.act(uid, { k: 'arm', m }); }
    for (const q of D.people.values()) { const k = S.arm[q.id] || 0, w = kit.body && kit.body(q.id), o = w && w.tubes && w.tubes[1] && w.tubes[1].o; if (!o || (w.armK || 0) === k) continue; w.armK = k; const b = w.arm0 || (w.arm0 = [o.rSh, o.rEl, o.top]); o.rSh = b[0] * (1 + 0.42 * k); o.rEl = b[1] * (1 + 0.75 * k); if (b[2]) o.top = b[2] * (1 + 0.3 * k); } };
  const pend = (S) => !!hit && hit.mine && hit.n === S.n && T - hit.t < 3;                                         // (his own blow, on its way to the others and back: here it has landed already)
  // where a fist is, in the man's own frame: [to his left, up from the floor, ahead]
  const arm = (F, mine) => {
    const far = AT.reach - 0.115 - 0.085, up0 = mine ? [-0.13, 1.37, 0.4] : [-0.15, 1.27, 0.34], back = mine ? [-0.215, 1.385, 0.3] : [-0.36, 1.26, -0.17], bag = [-F.x, 1.43 - F.up, far], f = F.f, k = f < 0 ? ease(-f) : clamp(f, 0, 1.3), P = up0.map((v, i) => mix(v, f < 0 ? back[i] : bag[i], k));
    const h = 1 - clamp(f, 0, 1), e = mine ? 0.075 : 0.06, q = F.k * 0.0085 * h; P[0] -= F.ex * e * h - q * Math.sin(T * 71); P[1] -= F.ey * e * 0.8 * h - q * Math.sin(T * 83 + 1); P[2] += q * Math.sin(T * 64 + 2); return P;
  };
  U.does = (who) => { const F = who ? foe : fist, mine = !who; return { kind: 'box',
    pose(b, q) { const w = Math.max(0, -F.f) * (1 + 0.35 * F.k), h = clamp(F.f, 0, 1.2), j = F.k * 0.012; q.twist += (w * (mine ? 0.4 : 0.62) - h * 0.55) * (mine ? 0.4 : 1) + j * Math.sin(T * 59); q.lean += mine ? -0.16 - h * 0.06 : h * 0.2 - w * 0.1; if (!mine) { q.hYaw -= (w * 0.62 - h * 0.55) * 0.75; q.shrugR += w * 0.03; q.hRoll += j * 1.5 * Math.sin(T * 67); } },
    arm(b, a, i, g, rt) { const P = i ? arm(F, mine) : [0.13, mine ? 1.33 : 1.3, (mine ? 0.36 : 0.3) - clamp(F.f, 0, 1) * 0.1]; g.on = 1; g.W.set(P[0], 0, P[2]).applyMatrix4(rt); g.W.x += b.x; g.W.z += b.z; g.W.y = r.y + P[1]; g.Z.set(i ? 0.12 * (1 - clamp(F.f, 0, 1)) : -0.12, i ? 0.05 : 0.2, 1).applyMatrix4(rt).normalize(); g.Y.set(i ? -0.25 : 0.35, 1, 0).applyMatrix4(rt).normalize(); g.pole.set(a.side * 0.8, -0.75, -0.2).applyMatrix4(rt); g.shape = 'fist'; return g; } }; };
  const S_DRUNK = () => (kit.drunk ? kit.drunk().show : 0);   // (drunk, all of his arm and past the bag: he goes after his fist, people/fall.js)
  const play = {
    start() { me.over = 0; me.S.muscle = armOf(arms.n); me.S.drunk = clamp((kit.drunk ? kit.drunk().show : 0) / 5, 0, 1); me.on = true; me.t = 0; me.S.reset(); me.thrown = null; me.look = me.kick = me.k = 0; me.dom = false; me.q.length = 0; addEventListener('mousemove', onMouse); kit.door().act(uid, { k: 'go' }); },
    frame(dt, inp) {
      const S = kit.state().bokser, D = kit.door(), now = D.now(), W = me.S, tm = () => (me.dom ? performance.now() / 1000 : T); me.t += dt; if (!me.dom && (inp.dx || inp.dy)) me.q.push([inp.dx, inp.dy, T]);
      const s = S.by === (D.me && D.me.id) ? punch.bag(S, now, true) : -1, resting = !!me.thrown || pend(S) || !!(hit && hit.mine && now < S.down), ready = s >= PUNCH.COME && !resting, held = W.holding;
      if (!resting) { W.step(dt, tm()); for (const [dx, dy, t] of me.q) {
        const h = W.feed(dx, dy, t); if (!h || !ready) continue; const beat = beatAt(s - clamp(tm() - t, 0, 0.05), S.hits), q = technique(h, beat), v = together(h.s, q.q); me.thrown = { t: T, x: h.x, up: h.up }; me.last = { ...h, beat, ...q, v };
        land({ v, s: h.s, q: q.q, x: h.x }, true); me.kick = v / 999; me.side = hit.w * hit.sd; D.act(uid, { k: 'box', s: h.s, q: q.q, x: h.x, name: D.me ? D.me.name : '' }); if (!q.q && S_DRUNK() >= FALL.MISS[0] && h.s >= FALL.MISS[1]) me.over = T + 0.13; arms = blow(arms, new Date().toDateString()); try { localStorage.setItem(KEY, JSON.stringify(arms)); } catch { /* not kept */ } break; } }
      me.q.length = 0; if (W.spent) W.reset(); if (!held && W.holding) snd.hold(true); if (held && !W.holding) snd.hold(false); snd.strain(W.holding && !me.thrown ? W.strain : 0);
      if (me.thrown && T - me.thrown.t > 0.36) { me.thrown = null; W.reset(); }
      if (me.thrown) { const q = T - me.thrown.t, g = hit ? hit.w : 0, stay = 0.03 + (hit ? 0.06 * hit.v / 999 : 0); fist.up = me.thrown.up; fist.f = q < stay ? 1 : q < 0.13 ? 1 + (q - stay) / (0.13 - stay) * (0.18 + g * 0.1) : (1.18 + g * 0.1) * (1 - ease((q - 0.13) / 0.23)); fist.x = me.thrown.x - (hit ? hit.sd : 0) * g * 0.22 * ease(q / 0.12); fist.ex = fist.ey = fist.k = 0; }
      else { fist.f = W.f; fist.x = W.f > 0 ? W.x : 0; fist.up = 0; fist.ex = W.ex; fist.ey = W.ey; fist.k = W.holding ? W.strain : 0; }
      D.stream(uid, [fist.f, fist.ex, fist.ey, fist.k]);
      // the eyes: the picture closes in while the arm fills, is thrown back by the blow, goes up to the number and comes back for the next bag
      const since = hit && hit.mine ? T - hit.t : 99, left = pend(S) ? 9 : S.down - now, last = S.hits >= PUNCH.HITS, up = since > 0.26 && since < 9 && (last || left > 0.25) ? 1 : 0; me.look += (up - me.look) * (1 - Math.exp(-dt * (up ? 7 : 6))); const L = ease(me.look), sh = since < 0.6 ? Math.exp(-since * 9) * (0.12 + me.kick) : 0, k = fist.k; me.k += (k - me.k) * (1 - Math.exp(-dt * (k > me.k ? 9 : 14)));
      dark.style.opacity = Math.min(1, me.k * 0.8).toFixed(3); const go = clamp(fist.f, -1, 1.18) * 0.05 * (1 - L) - 0.24 * L; U.nod = -0.1 + 0.55 * L; U.how = me.look > 0.2 ? '' : 'swing'; const done = last && hit && hit.mine && since > climb(hit.v) + NEXT + 0.6;
      const fell = me.over && T >= me.over ? [Math.sin(U.yaw) + 0.5 * Math.cos(U.yaw), Math.cos(U.yaw) - 0.5 * Math.sin(U.yaw)] : null; if (fell) me.over = 0; return { num: null, bar: 1, done, fell, eye: { x: Math.sin(U.yaw) * go, z: Math.cos(U.yaw) * go, y: 0.02 * L - sh * 0.012 + k * 0.0016 * Math.sin(T * 61), pitch: 0.7 * L + sh * 0.06 * Math.sin(since * 58) + k * 0.0028 * Math.sin(T * 53), yaw: -sh * 0.03 * Math.cos(since * 47) - (since < 0.5 ? me.side * 0.16 * Math.sin(since / 0.5 * PI) : 0) + k * 0.0028 * Math.sin(T * 67), fov: -me.k * 9 - 11 * L + (since < 0.5 ? me.kick * 9 * Math.exp(-since * 9) : 0) } };
    },
    end() { me.on = false; removeEventListener('mousemove', onMouse); fist.f = fist.ex = fist.ey = fist.k = 0; me.S.reset(); snd.strain(0); dark.style.opacity = '0'; U.nod = -0.1; kit.door().stream(uid, [0, 0, 0, 0]); },
  };
  return {
    play, me: () => ({ ...me, fist, hit, bag: B }), foe,
    on(m, id, t) { const D = kit.door(); if (m.k !== 'box' || (D.me && id === D.me.id)) return; const L = kit.state().bokser.last; if (!L || L.t !== t || L.id !== id) return; hit = null; foe.go = { t: T, L: { v: L.v, s: L.s, q: L.q, x: L.x }, from: foe.f, landed: false }; },
    frame(dt) {
      T += dt; const S = kit.state().bokser, D = kit.door(); if (!S || !D) return; thick(S, D); const now = D.now(), who = busy(), mine = !!(D.me && who === D.me.id);
      // somebody else's fist: how he draws back and shakes comes as motion, the blow itself as what happened
      if (who && !mine) {
        const f = D.follow(uid), v = f && !(f.age > 1.5) ? f.v : [0, 0, 0, 0], g = foe.go;
        if (g) { const q = T - g.t; foe.k = 0; foe.ex *= 0.8; foe.ey *= 0.8; if (q < 0.1) { const u = q / 0.1; foe.f = mix(Math.min(g.from, -0.55), 1, u * u); foe.x = g.L.x * u; } else { if (!g.landed) { g.landed = true; land(g.L, false); } const w = hit ? hit.w : 0; foe.x = g.L.x - (hit ? hit.sd : 0) * w * 0.22 * ease((q - 0.1) / 0.12); foe.f = q < 0.22 ? 1 + (q - 0.1) * 1.6 : 1.19 * (1 - ease((q - 0.22) / 0.3)); if (q > 0.52) foe.go = null; } }
        else { const k = 1 - Math.exp(-dt * 18); foe.f += (Math.min(0.2, v[0]) - foe.f) * k; foe.ex += (v[1] - foe.ex) * k; foe.ey += (v[2] - foe.ey) * k; foe.k += (v[3] - foe.k) * k; foe.x = 0; }
      } else if (!who) { foe.f = foe.ex = foe.ey = foe.k = 0; foe.go = null; }
      // the bag
      const s = pend(S) ? -1 : punch.bag(S, now, !!who), down = s >= 0; if (down && !B.down) { B.down = true; B.stuck = false; B.beat = 0; snd.drop(); } if (!down && !(hit && T - hit.t < 6 && who)) B.down = false;
      const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n, rest = (k) => { B.b *= Math.exp(-h * k); B.c *= Math.exp(-h * k); B.bv = B.cv = 0; };
      for (let i = 0; i < n; i++) {
        if (B.down) { const k = ease(s / PUNCH.COME); B.av += ((swingAt(s, S.hits) * k - B.a) * 420 - B.av * 34) * h * (0.17 + 0.83 * k); rest(8); }
        else if (!who) { B.av += ((1.42 - B.a) * 24 - B.av * 9) * h; rest(5); }
        else if (B.hold > 0) { B.hold -= h; B.a = B.a0 + 0.05; B.av = 0; if (B.hold <= 0) [B.av, B.bv, B.cv] = B.kick; }   // (the blow sits in it for a moment before it goes)
        else if (!B.stuck) { B.av += (-27 * Math.sin(B.a) - B.av * 0.9) * h; B.bv += (-40 * B.b - B.bv * 2) * h; B.b += B.bv * h; B.cv *= Math.exp(-h * 1.6); B.c += B.cv * h; if (Math.abs(B.b) > 0.36) { B.b = 0.36 * Math.sign(B.b); B.bv *= -0.5; } }
        B.a += B.av * h; if (B.a > 1.44) { if (!B.stuck && !B.down && B.av > 1) { snd.latch(Math.min(1, B.av / 14)); B.stuck = true; } B.a = 1.44; B.av = 0; } if (B.stuck) { B.a = 1.44; B.av = 0; rest(8); } }
      bag.rotation.set(B.a, bag.userData.base.ry, B.b + Math.sin(T * 44) * Math.max(0, B.av) * 0.002, 'YXZ'); bag.rotateY(B.c);
      if (B.down && s > 1) { const q = Math.floor(s / PUNCH.BEAT - (S.hits % 3) * 0.29 + 0.4); if (q !== B.beat) { B.beat = q; snd.creak(); } }   // (it creaks at the back of its swing, just before it comes)
      // the number climbs, the lights with it, and what it is made of under it
      const pulse = kit.pulse, P0 = PULSES.step; let lit = -1, v = 0;
      if (hit) { const q = T - hit.t; v = shownAt(hit.v, q); showParts(hit.s * ease((q - 0.35) / 0.5), q > 0.85 ? hit.q * ease((q - 0.85) / 0.5) : null); const step = Math.floor(v / 999 * 26); if (step > hit.ticks) { hit.ticks = step; snd.tick(v / 999); } if (!hit.done && q > climb(hit.v) + 0.12) { hit.done = true; v = hit.v; snd.end(hit.v); } if (q > climb(hit.v) + NEXT + (S.hits >= PUNCH.HITS || !who ? 3 : 0.1)) hit = null; }
      if (!hit) showParts(null);
      if (hit) { const q = T - hit.t, blink = hit.done && q % 0.24 < 0.09 && q < climb(hit.v) + 1.1; showNum(blink ? '   ' : String(v).padStart(3, '0'), v >= 800 ? '#ffe060' : '#ff4a2a'); for (let i = 0; i < 8; i++) pulse[P0 + i] = v / 999 * 8 > i + 0.35 ? (hit.done ? 0.75 + 0.45 * Math.sin(T * 22) : 1.2) : 0.07; const L = S.last; if (hit.done && L && L.place && q < 9) lit = Math.floor(T * 5) % 3 ? L.place - 1 : -1; }
      else if (who) { showNum('000'); for (let i = 0; i < 8; i++) pulse[P0 + i] = i < PUNCH.HITS - S.hits && s >= 0 ? 0.9 : 0.07; }
      else { const c = Math.floor(T / 2.2) % 3; showNum(c === 0 ? 'UDARI' : c === 1 ? 'REKORD' : String(S.top[0].v), c ? '#ffb02a' : '#ff4a2a'); for (let i = 0; i < 8; i++) pulse[P0 + i] = 0.12 + 0.6 * Math.max(0, Math.sin(T * 2.4 - i * 0.55)) ** 4; }
      pulse[PULSES.lamp] = hit && T - hit.t < 0.35 ? 1 + 0.6 * hit.v / 999 * Math.sin(T * 60) * (1 - (T - hit.t) / 0.35) : 1; if (!hit || hit.done) showBoard(S, lit);
      for (const [q, y, z] of [[num, 2.032, 0.3595], [part, 1.889, 0.3595], [board, 1.35, -0.2335]]) { const j = jolts.at('bokser', y); q.m.position.z = z + j[0] * Math.sin(yaw) + j[1] * Math.cos(yaw); }
    },
  };
}
