// WHAT HAPPENED, PLAYED OUT: the engine is always ahead; here its events are shown one after another (battle, march, new troops, a land that turns), on every screen the same. When many wait they go quicker; at the end the picture is exactly the state.
import { FEEL } from '../feel.js';
import { pairOff, reach, near } from '../engine.js';
import { lookOf } from '../look.js';
import { pick, t as T } from '../i18n.js';
const wait = (s) => new Promise((r) => setTimeout(r, s * 1000));
export function createShow(B, O, { snd, onShown = () => {}, onEvent = () => {} }) {
  const Q = [], m = B.m; let last = null, running = false, gen = 0; const S = B.S, name = (s) => (last && last.seats && last.seats[s] ? last.seats[s].name : '');
  const legs = (a, b) => { const r = B.LINES.find((q) => q.wrap && ((q.a === m.lands[a].id && q.b === m.lands[b].id) || (q.b === m.lands[a].id && q.a === m.lands[b].id))), A = m.lands[a].at, Z = m.lands[b].at; if (!r) return [[A, Z]]; const w = r.wrap.slice().sort((p, q) => Math.hypot(p[0] - A[0], p[1] - A[1]) - Math.hypot(q[0] - A[0], q[1] - A[1])); return [[A, [w[0][2], w[0][3]]], [[w[1][2], w[1][3]], Z]]; };
  const set = (i, n) => { if (S.troops[i] !== n) { S.troops[i] = n; O.popped(i); B.wake(); } }, men = (n) => Math.max(1, Math.min(7, Math.ceil(n / 3)));
  const go = async (a, b, seat, n, s, stop = 1) => { const L = legs(a, b); for (const l of L) await B.march(l, seat, men(n), s / L.length, { stop: l === L[L.length - 1] ? stop : 1 }); };
  async function fight(e, k) { // men go over, the dice fall, both numbers melt; the land turns, or whoever is left goes home
    const s = FEEL.BATTLE * (0.8 + Math.min(0.55, e.rolls.length * 0.045)) / k, L = legs(e.from, e.to), A = { legs: L, seat: e.seat, k: 0, a: 1 }, to = m.lands[e.to].at, fr = L[L.length - 1][0], P = { i: e.to, seat: e.seat, def: e.def, roll: null, j: [], a: 1 }; const force = e.send === 'half' ? Math.ceil((e.a0 - 1) / 2) : e.a0 - 1;
    O.arrows.add(A); O.wake(); const t0 = performance.now(), grow = setInterval(() => { A.k = Math.min(1, (performance.now() - t0) / 1000 / (s * 0.26)); O.wake(); }, 16); snd('go'); await go(e.from, e.to, e.seat, force, s * 0.3, 0.72); clearInterval(grow); A.k = 1; O.dice.add(P);
    const n = Math.min(e.rolls.length, Math.max(2, Math.round(s / 0.13))); let a = 0, d = 0, at = 0; const c = B.screen(e.to);
    for (let q = 1; q <= n; q++) { const upto = Math.round(e.rolls.length * q / n); for (; at < upto; at++) { const [x, y] = pairOff(...e.rolls[at]); a += x; d += y; } P.roll = e.rolls[upto - 1]; P.j = Array.from({ length: 6 }, () => (Math.random() - 0.5) * 0.34); set(e.from, e.a0 - a); set(e.to, e.d0 - d); O.puff(c[0] + (Math.random() - 0.5) * 30, c[1] - 6, 3); if (q === 1 || q % 3 === 0) snd('clash', 0.5 + Math.min(0.5, force / 40)); O.wake(); await wait(s * 0.48 / n); }
    if (e.la) O.float(e.from, '−' + e.la, lookOf(e.seat).hex === '#d8432c' ? '#ff9a86' : '#ffd9c8'); if (e.ld) O.float(e.to, '−' + e.ld, '#fff');
    if (e.won) { S.troops[e.from] = e.a0 - e.la - e.moved; O.popped(e.from); B.take(e.to, e.seat, [(fr[0] + to[0] * 2) / 3, (fr[1] + to[1] * 2) / 3], 0.5 / k); S.troops[e.to] = e.moved; B.drop(e.to); O.popped(e.to); snd('took'); }
    else { S.troops[e.from] = e.a0 - e.la; S.troops[e.to] = e.d0 - e.ld; O.popped(e.to); B.flash(e.to, 0.25); }
    await wait(s * 0.2); O.arrows.delete(A); O.dice.delete(P); O.wake(); B.wake();
  }
  // the way over own lands from a to b, for a march one can follow
  function way(a, b, own) { const P = new Map([[a, -1]]), q = [a]; while (q.length) { const i = q.shift(); if (i === b) break; for (const j of near(last, i)) if (!P.has(j) && (own.has(j) || j === b)) { P.set(j, i); q.push(j); } } if (!P.has(b)) return [a, b]; const L = []; for (let i = b; i !== -1; i = P.get(i)) L.unshift(i); return L; }
  async function one(e, k) {
    onEvent(e);
    if (e.e === 'fight') return fight(e, k);
    if (e.e === 'put') { if (e.n > 0) { set(e.land, S.troops[e.land] + e.n); B.drop(e.land); O.float(e.land, '+' + e.n, '#fff3b8'); snd('put'); await wait(0.24 / k); } else set(e.land, S.troops[e.land] + e.n); return; }
    if (e.e === 'shift' || e.e === 'move') { const n = Math.abs(e.n), a = e.n > 0 ? e.from : e.to, b = e.n > 0 ? e.to : e.from; set(a, S.troops[a] - n); const own = e.e === 'move' ? new Set([a, ...reach({ map: last.map, roads: last.roads, owner: S.owner }, a)]) : new Set([a, b]), L = way(a, b, own); for (let i = 1; i < L.length; i++) await go(L[i - 1], L[i], e.seat, n, Math.max(0.16, 0.42 / Math.sqrt(L.length - 1)) / k); set(b, S.troops[b] + n); snd('put'); return; }
    if (e.e === 'rise') { if (e.to != null) set(e.to, S.troops[e.to] + S.troops[e.land]); B.take(e.land, e.seat, m.lands[e.land].at, 0.7); S.troops[e.land] = e.n; B.drop(e.land); B.flash(e.land, 1); O.popped(e.land); O.float(e.land, '+' + e.n, '#fff3b8', 2); snd('rise'); await wait(1.1 / k); return; }
    if (e.e === 'region') { const L = m.lands.map((l, i) => i).filter((i) => m.lands[i].reg === m.regions[e.region].id), x = L.reduce((a, i) => a + m.lands[i].at[0], 0) / L.length, y = L.reduce((a, i) => a + m.lands[i].at[1], 0) / L.length; for (const i of L) B.flash(i, 0.8); O.word(x, y, `${pick(m.regions[e.region].name)} +${e.n}`, '#fff3b8', 2.2); snd('region'); await wait(0.5 / k); return; }
    if (e.e === 'down') { snd('down'); await wait(0.7 / k); }
  }
  async function run() {
    if (running) return; running = true; const g = gen;
    while (Q.length && g === gen) { const { e } = Q.shift(), k = Math.min(5, (1 + Math.max(0, Q.length - 3) * 0.3) * C.pace); try { await one(e, k); } catch (err) { console.error('[show]', err); } if (g !== gen) return; if (!Q.length) { running = false; sync(); onShown(e); return; } onShown(e); }
  }
  function sync() { if (!last || !last.owner) return; B.roads = roads(last); B.set(last.owner, last.troops); O.wake(); }
  const roads = (s) => { const ix = (id) => m.lands.findIndex((l) => l.id === id); return { add: s.roads.add.map((p) => p.map((q) => (typeof q === 'string' ? ix(q) : q))), cut: s.roads.cut.map((p) => p.map((q) => (typeof q === 'string' ? ix(q) : q))) }; };
  const C = { pace: 1, asleep: false, get busy() { return running || Q.length > 0; }, get waiting() { return Q.length; },
    // a new state and how it came to be; nothing told (he just came, or the page slept): straight to it
    push(snap, events) { last = snap; if (!events.length && !C.busy) { sync(); return; } if (document.hidden || C.asleep || Q.length > 60) { C.skip(); for (const e of events) { onEvent(e); onShown(e); } return; } for (const e of events) Q.push({ e }); run(); },
    skip() { gen++; Q.length = 0; running = false; O.arrows.clear(); O.dice.clear(); sync(); }, wait };
  void name; void T; return C;
}
