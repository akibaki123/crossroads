// WHO PLAYS FOR THE HOUSE: he looks for a ball of his that goes into a pocket, sees how hard it is, and shoots as a person does: the easy one mostly, the long cut seldom (pure).
import { A, B, R, POCKETS, reach, free, play, SPOT } from './physics.js';
import { left } from './rule.js';
// aim, hard: how far he is off (rad for one like most; the part of the speed); eye: how gladly he takes a hard one
export const BOT = { AIM: 0.0135, HARD: 0.1, THINK: [2.2, 4.4], STROKE: 1.5 };
const gauss = (rnd) => Math.sqrt(-2 * Math.log(Math.max(1e-9, rnd()))) * Math.cos(6.2831853 * rnd());
// is the way of a ball from a to b free of all but those left out
const clear = (P, ax, az, bx, bz, no) => { const ex = bx - ax, ez = bz - az, l2 = ex * ex + ez * ez || 1e-9; for (let i = 1; i < 16; i++) { const p = P[i]; if (!p || no === i) continue; const u = Math.max(0, Math.min(1, ((p[0] - ax) * ex + (p[1] - az) * ez) / l2)), dx = ax + ex * u - p[0], dz = az + ez * u - p[1]; if (dx * dx + dz * dz < 4 * R * R * 0.98) return false; } return true; };
// every pot there is from the white at (x, z): [{ i, k (pocket), d: [dx, dz], cut, l1, l2, ease 0..1 }], the easiest first
export function pots(P, x, z, list) { const L = []; for (const i of list) { const p = P[i]; if (!p) continue; for (let k = 0; k < 6; k++) { const q = POCKETS[k], tx = q.x * (q.side ? 0.97 : 0.985), tz = q.z * (q.side ? 1 : 0.985), ex = tx - p[0], ez = tz - p[1], l2 = Math.sqrt(ex * ex + ez * ez); if (l2 < 1e-6) continue; const ux = ex / l2, uz = ez / l2; if (q.side && Math.abs(uz) > 0.72) continue; if (!q.side && Math.min(Math.abs(ux), Math.abs(uz)) < 0.05 && l2 > 0.5) { /* along the cushion: he may try */ }
    const gx = p[0] - ux * 2 * R, gz = p[1] - uz * 2 * R; if (Math.abs(gx) > A - R * 0.98 || Math.abs(gz) > B - R * 0.98) continue; const dx = gx - x, dz = gz - z, l1 = Math.sqrt(dx * dx + dz * dz); if (l1 < 1e-4) continue; const cut = (dx * ux + dz * uz) / l1; if (cut < 0.28) continue; if (!clear(P, x, z, gx, gz, i) || !clear(P, p[0], p[1], tx, tz, i)) continue;
    const room = (q.side ? 0.03 : 0.034) / (l2 + 0.05), need = room * cut / (l1 / (2 * R) + 1) * (q.side ? 1 : 1); L.push({ i, k, d: [dx / l1, dz / l1], cut, l1, l2, ease: Math.min(1, need / 0.02) }); } } return L.sort((a, b) => b.ease - a.ease); }
const speedFor = (o) => Math.min(5, 0.5 + 0.45 * o.l1 + (0.7 + 0.75 * o.l2) / Math.max(0.35, o.cut));
const off = (d, a) => { const c = Math.cos(a), s = Math.sin(a); return [d[0] * c + d[1] * s, -d[0] * s + d[1] * c]; };
// his shot: { p: the white, d, v, s }. skill 1 as BOT says, more is worse
export const choose = (...a) => { const g = think(...a); for (;;) { const q = g.next(); if (q.done) return q.value; } };
export function* think(S, rnd = Math.random, skill = 1) {   // (a piece between two yields: a few ms)
  const P = S.b.slice(), me = S.turn, list = left(S, me); let p = P[0];
  if (S.hand || !p) { let best = null; const n = 26; for (let j = 0; j < n; j++) { const x = (rnd() * 2 - 1) * (A - 0.12), z = (rnd() * 2 - 1) * (B - 0.12); if (!free(P, x, z)) continue; const q = pots(P, x, z, list)[0], e = q ? q.ease * (q.l1 > 0.2 ? 1 : 0.4) : 0; if (!best || e > best.e) best = { e, x, z }; } p = P[0] = best ? [best.x, best.z] : [...SPOT.cue]; }
  if (S.brk) { const a = gauss(rnd) * 0.008, x = 0; return { p, d: off([x, 1], a), v: 6.6 + rnd() * 1.1, s: [0, 0.05] }; }
  // what may go wrong with it, if he is a little off to either side: the 8 too early (never gladly), the white
  const early = !list.includes(8), risk = function* (d, v, s) { let k = 0; for (const a of [0, -0.6, 0.6, -1.3, 1.3]) { const r = play(P, { d: off(d, a * BOT.AIM), v, s }); if (r.pots.includes(8) && early) k += 3; if (r.pots.includes(0)) k += list[0] === 8 ? 3 : 1; if (!r.first) k += 1; yield; } return k; };
  const L = pots(P, p[0], p[1], list).slice(0, 5); let o = null, d, v, s = [0, 0.1], best = 9;
  for (const q of L.filter((q) => rnd() < 0.55 + q.ease * 0.45).concat(L.slice(0, 1)).slice(0, 3)) { const w = speedFor(q); for (const [x, y] of [[w, 0.1], [w * 0.85, 0.3], [w, -0.3]]) { const k = yield* risk(q.d, x, [0, y]); if (k < best) { best = k; o = q; d = q.d; v = x; s = [0, y]; } if (!k) break; } if (!best) break; }
  if (best >= 3) o = null;
  if (!o) { // nothing goes: he plays one of his that he can see, else off a cushion; and not so that the 8 falls
    const C = []; for (const i of list) { const q = P[i], dx = q[0] - p[0], dz = q[1] - p[1], l = Math.sqrt(dx * dx + dz * dz), r = reach(P, p[0], p[1], dx / l, dz / l); if (r.i === i) for (const a of [0, 0.5, -0.5]) C.push([off([dx / l, dz / l], a * 2 * R / l), 1.1 + l * 0.8 + rnd() * 0.6]); }
    if (!C.length) for (let j = 0; j < 72; j++) { const a = j * 0.0873, q = [Math.sin(a), Math.cos(a)], r = play(P, { d: q, v: 2.2, s: [0, 0] }); yield; if (list.includes(r.first) && !r.pots.includes(0)) { C.push([q, 2.2]); if (C.length > 3) break; } }
    if (!C.length) for (let i = 1; i < 16; i++) if (P[i]) { const dx = P[i][0] - p[0], dz = P[i][1] - p[1], l = Math.sqrt(dx * dx + dz * dz); if (reach(P, p[0], p[1], dx / l, dz / l).i === i) C.push([[dx / l, dz / l], 1]); }
    let e = 99; d = [0, 1]; v = 2; for (const [q, w] of C.slice(0, 9)) { const k = yield* risk(q, w, [0, 0]); if (k < e) { e = k; d = q; v = w; s = [0, 0]; if (!k) break; } } }
  return { p, d: off(d, gauss(rnd) * BOT.AIM * skill * (0.55 + 0.3 * (o ? o.l1 : 0.5))), v: Math.max(0.5, v * (1 + gauss(rnd) * BOT.HARD * skill)), s, o: o ? { i: o.i, k: o.k, ease: o.ease } : null };
}
