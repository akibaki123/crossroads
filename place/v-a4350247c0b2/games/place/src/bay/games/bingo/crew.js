// Who is on the boat besides the players: up to five people of the town at the table (the crowd's own bodies and way of sitting, crowd/look.js, in the boat's metres, so they sail along) and GOCA who calls the balls (cards-kit/dealer.js, dressed here).
// They play for nobody's money: folkOf says who sits and what he plays, the same on every page.
import * as THREE from 'three';
import { CrowdLook, ANGLE } from '../../crowd/look.js';
import { readBodies } from '../../crowd/bodies.js';
import { createDealer } from '../cards-kit/dealer.js';
import { rngOf } from '../../core/rng.js';
import { SEATS, CARDS } from './rules.js';
import { DECK, TOP, CAGE, seatAngle, TAU } from './boat.js';
export const FOLK = 5, FREE = 2;       // of them at most, and chairs always left free for players
const WHO = [9, 1, 4, 7, 2, 10, 8, 0, 6, 3, 5];
// who sits this round and what he plays: [{ seat, b: body, bets: { c0: n, ... } }]
export function folkOf(n, taken = []) {
  const r = rngOf(977 + Math.floor(n / 9) * 31), order = Array.from({ length: SEATS }, (_, i) => i); for (let i = SEATS - 1; i > 0; i--) { const j = r.int(i + 1); [order[i], order[j]] = [order[j], order[i]]; } const off = r.int(WHO.length), most = Math.max(0, Math.min(FOLK, SEATS - FREE - taken.length));
  return order.slice(0, FOLK).filter((s) => !taken.includes(s)).slice(0, most).map((seat) => { const q = rngOf(n * 131 + seat * 17 + 5), bets = {}, chip = [10, 10, 20, 50][q.int(4)]; for (let k = 0; k < CARDS; k++) if (k === seat % 4 || q.next() < 0.5) bets['c' + k] = chip; if (q.next() < 0.5) bets.t3 = 10; if (q.next() < 0.35) bets.t5 = 10; return { seat, b: WHO[(seat + off) % WHO.length], bets }; });
}
export async function createCrew(group, camera) {
  const B = readBodies(await (await fetch(new URL('../../crowd/bodies.bin', import.meta.url))).arrayBuffer()), H = [];
  for (let i = 0; i < SEATS; i++) H.push({ h: 0.455, do: 'sit', seat: i }); const L = Array.from({ length: SEATS }, (_, i) => ({ i, b: 0, st: 'gone', t: 0, home: i, x: 0, y: DECK, z: 0, dx: 0, dz: 1, br: (i * 0.37 + 0.13) % 1, f: 0, tell: 0, act: '', at: 0, dye: -1, gore: 0, job: null, won: 0, sx: 0, sz: 0, hx: 0, sp: 1, v: 0, stamp: -9, joy: -9, tense: 0 }));
  const sim = { L, bodies: B.length, tick: 0, old: -1, beast: null }, look = new CrowdLook(group, sim, B, H, () => [0.42, 0.27, 0.15]); look.scale = 0.24; look.shade.visible = false; const fake = { position: new THREE.Vector3(), matrixWorld: new THREE.Matrix4() }, inv = new THREE.Matrix4(); let T = 0;
  const { CP, CR, HP, HY, UL, OL, LL, UR, OR, LR, OPEN } = ANGLE;
  for (const p of L) look.acts.set(p.i, (g, { t }) => { const st = T - p.stamp, joy = T - p.joy; if (joy < 2.6) { const j = Math.sin(t * 9); g[UL] = 2.7 + j * 0.2; g[UR] = 2.7 - j * 0.2; g[OL] = g[OR] = 0.3; g[LL] = g[LR] = 0.4 + j * 0.15; g[OPEN] = 0.65; g[HP] = -0.15; g[CP] = -0.05; return 13; }
    const up = Math.sin(t * 0.55 + p.i * 2) > 0.1; g[CP] = 0.2 + p.tense * 0.12; g[HP] = up ? -0.02 : 0.34; g[HY] = up ? Math.sin(t * 0.4 + p.i) * 0.25 : Math.sin(t * 0.9 + p.i) * 0.18; g[CR] = Math.sin(t * 0.5 + p.i) * 0.03; g[UL] = 0.7; g[OL] = 0.12; g[LL] = 1.0; g[UR] = 0.75; g[OR] = 0.05; g[LR] = 0.95; g[OPEN] = p.tense * (0.12 + 0.1 * Math.sin(t * 3)); if (st < 0.5) { const k = Math.sin(Math.min(1, st / 0.42) * Math.PI); g[UR] = 0.75 + 0.42 * k; g[LR] = 0.95 - 0.55 * k; g[CP] += 0.08 * k; g[HP] = 0.42; return 18; } return 8; });
  const C = { look, L,
    seat(list, stand = []) { // list: who sits (folkOf); stand: who has given his chair to a player and stands at the rail behind it
      for (const p of L) { const q = list.find((x) => x.seat === p.i), s = stand.find((x) => x.seat === p.i); if (!q && !s) { p.st = 'gone'; continue; } const a = seatAngle(p.i) + (s ? 0.21 : 0), r = s ? 2.86 : 2.2, was = p.st; p.b = (q || s).b; p.st = q ? 'sit' : 'watch'; p.x = Math.cos(a) * r; p.z = Math.sin(a) * r; p.dx = -Math.cos(a); p.dz = -Math.sin(a); if (was === 'gone') { const e = look.P[p.i]; e.x = e.px = e.nx = p.x; e.y = e.py = e.ny = p.y; e.z = e.pz = e.nz = p.z; e.fresh = true; } } look.stepped(); },
    stamp(i) { L[i].stamp = T; }, joy(i) { L[i].joy = T; }, tense(i, k) { L[i].tense = k; }, calm() { for (const p of L) p.tense = 0; },
    frame(dt, near) { T += dt; look.mesh.visible = near; if (!near) return; fake.matrixWorld.multiplyMatrices(inv.copy(group.matrixWorld).invert(), camera.matrixWorld); fake.position.setFromMatrixPosition(fake.matrixWorld); look.frame(dt, 1, fake, []); }, dispose() { look.dispose(); } };
  return C;
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function goca(add, b, nz) { // black hair piled high with a pink band, glasses like a cat's, a ball in each ear, a white boa
  const [hx, hy] = b.hc, R = b.R, hair = 0x32143c, dark = 0xff4fa4, S = (r, a = 10, q = 7) => new THREE.SphereGeometry(r, a, q);
  add(S(R * 1.1, 14, 9).scale(1.02, 1, 0.98).translate(hx, hy + R * 0.2, -R * 0.24), hair, 2); add(S(R * 0.92, 14, 9).scale(1, 0.86, 0.95).translate(hx, hy + R * 0.98, -R * 0.24), hair, 2); add(S(R * 0.36, 10, 7).translate(hx, hy + R * 1.66, -R * 0.3), hair, 2);
  for (const [y, r] of [[0.66, 1.0]]) add(new THREE.TorusGeometry(R * r, R * 0.1, 5, 20).rotateX(Math.PI / 2 - 0.12).translate(hx, hy + R * y, -R * 0.2), dark, 2); for (const s of [-1, 1]) { add(S(R * 0.3).translate(hx + s * R * 0.92, hy - R * 0.1, R * 0.02), hair, 2); add(S(R * 0.2, 10, 7).translate(hx + s * R * 1.12, hy - R * 0.62, R * 0.12), s > 0 ? 0xffd23a : 0x2f8fe8, 2); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; add(S(R * 0.13, 6, 5).translate(hx + R * 0.62 + Math.cos(a) * R * 0.17, hy + R * 0.95 + Math.sin(a) * R * 0.17, R * 0.62), 0xfff0f6, 2); } add(S(R * 0.11, 6, 5).translate(hx + R * 0.62, hy + R * 0.95, R * 0.72), 0xffc21a, 2);
  for (const s of [-1, 1]) { add(new THREE.TorusGeometry(R * 0.25, R * 0.05, 5, 14).scale(1.12, 0.8, 1).rotateZ(s * 0.22).translate(hx + s * R * 0.34, hy + R * 0.08, R * 0.99), 0x18c0b8, 2); add(new THREE.ConeGeometry(R * 0.07, R * 0.22, 4).rotateZ(-s * 1.0).translate(hx + s * R * 0.66, hy + R * 0.27, R * 0.93), 0x18c0b8, 2); } add(new THREE.BoxGeometry(R * 0.18, R * 0.05, R * 0.05).translate(hx, hy + R * 0.1, R * 1.03), 0x18c0b8, 2);
  const ny = hy - R * 1.15; for (let i = 0; i < 17; i++) { const a = i / 17 * TAU, r = 0.125; add(S(0.042 + (i % 3) * 0.006, 6, 5).translate(Math.sin(a) * r * 1.15, ny - 0.03 - (Math.cos(a) > 0 ? 0.035 : 0), Math.cos(a) * r * 0.95 + nz * 0.15), i % 2 ? 0xfff4ff : 0xf0d8f0, 1); } for (const s of [-1, 1]) for (let i = 0; i < 5; i++) add(S(0.04, 6, 5).translate(s * (0.07 + 0.01 * i), ny - 0.1 - i * 0.055, nz + 0.03 - 0.004 * i), i % 2 ? 0xfff4ff : 0xf0d8f0, 1);
}
export const HER = { r: 0.7, y: DECK };
export async function createLady(group) {
  const base = new THREE.Group(); group.add(base); const top = TOP.high + 0.02 - DECK, D = await createDealer(base, { staff: [8], lamp: [0.42, 0.27, 0.16], vest: 0xd81b60, shirt: 0xe8357a, top, wear: goca, rests: { 1: [0.21, top + 0.05, -0.2], [-1]: [-0.21, top + 0.05, -0.2] } });
  const L = { D, a: 0, to: 0, head: V(0, 0, 0), ball: null, joy: 0, hold: V(-0.2, 1.42, -0.2), tall: D.body.hc[1] + D.body.R * 2.05,
    place() { const c = Math.cos(L.a), s = Math.sin(L.a), R = HER.r + 0.6; base.position.set(c * R, HER.y, s * R); base.rotation.y = Math.PI / 2 - L.a; L.head.set(c * HER.r, HER.y + L.tall, s * HER.r); },
    // a point of the boat in her own frame, and back
    in(x, y, z) { const c = Math.cos(L.a), s = Math.sin(L.a), X = x - base.position.x, Z = z - base.position.z; return [X * s - Z * c, y - HER.y, X * c + Z * s]; }, out(x, y, z) { const c = Math.cos(L.a), s = Math.sin(L.a); return [base.position.x + x * s + z * c, y + HER.y, base.position.z - x * c + z * s]; },
    catch_() { D.go(-1, L.hold.x, L.hold.y, L.hold.z, 0.3, 0.02); D.look(-0.2, 1.7, 0.1); }, show() { D.go(-1, -0.17, 1.62, -0.12, 0.22, 0); D.look(0, 1.2, 1.6); }, lay(x, y, z) { const q = L.in(x, y, z); D.go(-1, q[0], q[1] + 0.05, q[2] - 0.03, 0.32, 0.03); D.look(q[0], q[1], q[2]); }, up() { for (const s of [1, -1]) D.go(s, s * 0.3, 1.72, -0.3, 0.3, 0.05); L.joy = 1.6; }, point(x, y, z) { const q = L.in(x, y, z), l = Math.hypot(...q) || 1; D.go(-1, -0.2 + q[0] / l * 0.45, 1.3 + Math.max(0, q[1] / l) * 0.35, -0.55 + Math.max(0.1, q[2] / l) * 0.5, 0.5, 0.1); D.look(...q); },
    pads() { const h = D.H[-1].at; return L.out(h.x, h.y, h.z); }, turn(a) { L.to = L.a + (a - L.a - TAU * Math.round((a - L.a) / TAU)); },
    frame(dt, near) { const d = L.to - L.a, v = Math.max(-1.7, Math.min(1.7, d * 4)); L.a += v * dt; D.legs(Math.min(0.55, Math.abs(v) * 0.8)); if (L.joy > 0) { L.joy -= dt; for (const s of [1, -1]) D.H[s].idle = 0; } L.place(); D.near = near; D.group.visible = true; D.frame(dt); }, dispose() { D.dispose(); base.removeFromParent(); } };
  void CAGE; L.place(); return L;
}
