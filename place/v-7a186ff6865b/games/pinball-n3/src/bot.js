// A decent player through the same doors as a person: flippers, one hand, human-like limits. Modes: 'good', 'flip' (no mouse), 'mash', 'idle', 'nobuild' (mouse but never builds)
import { bounds, reachOf, strength, FLOOR, rng } from './sim.js';
export function createBot(S, mode = 'good', seed = 7) {
  const rnd = rng(seed), hand = { x: 0, y: 9, tx: 0, ty: 9 }; let job = null, wait = 0, t = 0, clickCd = 0, burnCd = 0; let aimU = 0.6; const held = {};
  const speed = 34;
  function go(x, y, dt) { const dx = x - hand.x, dy = y - hand.y, d = Math.hypot(dx, dy), m = speed * dt; if (d <= m) { hand.x = x; hand.y = y; } else { hand.x += dx / d * m; hand.y += dy / d * m; } S.move(hand.x, hand.y); return d <= m; }
  const place = () => { const b = bounds(S.stage); let best = null, bs = -1e9; for (let i = 0; i < 26; i++) { const x = b.x0 + 2 + rnd() * (b.x1 - b.x0 - 4), y = FLOOR + 1.5 + rnd() * (b.y1 - FLOOR - 3); const n = S.nearest(x, y, 1.0); if (!n) continue; let s = -Math.abs(n[1] - 13) * 0.1 - (S.parts.some((p) => S.landAt(p.x, p.y) === S.landAt(...n)) ? 1.4 : 0); for (const p of S.parts) s -= Math.max(0, 4.5 - Math.hypot(p.x - n[0], p.y - n[1])) * 0.35; const l = S.landAt(...n); if (l === 'gold') s += 1.5; if (l === 'echo' || l === 'hive') s += 0.8; if (s > bs) { bs = s; best = n; } } return best; };
  function plan() {
    if (S.hand.part || S.hand.offer) return;
    const sun = S.power / S.cap;
    if (S.dusk > 0 && S.dusk < 5) { if (burnCd <= 0 && S.parts.length > 4) { const p = S.parts.slice().sort((a, b) => strength(a) - strength(b))[0]; burnCd = 4; return { k: 'burn', p }; } }
    if (S.offers.length) {
      let bi = -1, bs = 0, to = null;
      S.offers.forEach((o, i) => { const c = S.price(o) / S.cap; if (S.phase === 'play' && sun - c < 0.2) return; let s = 1 - c * 2, tgt = null; const same = S.parts.filter((p) => Object.keys(o.traits).some((k) => k in p.traits) && S.canFuse(p, o)).sort((a, b) => strength(b) - strength(a))[0]; if (S.parts.length >= S.D().sockets || (same && rnd() < 0.4)) { tgt = same || S.parts.filter((p) => S.canFuse(p, o)).sort((a, b) => strength(b) - strength(a))[0]; if (!tgt) return; if (same) s += 0.5; } if (s > bs) { bs = s; bi = i; to = tgt; } });
      if (bi >= 0) return { k: 'buy', o: S.offers[bi], to };
    }
  }
  return {
    hand, step(dt) {
      t += dt; wait -= dt; clickCd -= dt; burnCd -= dt;
      const b = S.ball;
      if (S.phase === 'win') { S.goOn(); return; }
      if (S.phase === 'choice') { if (S.choice.t > 1.2) S.choose(Math.floor(rnd() * S.choice.opts.length)); return; }
      if (S.phase === 'start') { if (mode === 'good' || t > 1) { if (S.offers.length && t > 0.5) { S.grab(Math.floor(rnd() * S.offers.length)); S.move(-3 + rnd() * 6, 10 + rnd() * 3); S.release(); } } return; }
      if (S.lesson && mode !== 'idle' && mode !== 'mash' && mode !== 'flip') { if (S.lesson.t > 0.6) { const L = S.lesson; if (L.kind === 'knock' || L.kind === 'fire') { hand.x = L.x; hand.y = L.y; S.press(L.x, L.y); S.release(); } else S.lesson = null; } return; }
      // flippers
      S.left = S.right = false;
      if (mode === 'idle') return;
      if (mode === 'mash') { S.left = (t % 0.36) < 0.18; S.right = !S.left; return; }
      if (b && !b.held) for (const f of S.flippers) {
        const s = f.side === 'L' ? 1 : -1; const u = (b.x - f.px) * s / f.len, dy = b.y - f.py + u * 1.15; const key = f.side === 'L' ? 'left' : 'right';
        held[f.px] = Math.max(0, (held[f.px] || 0) - dt);
        if (u > aimU - 0.12 && u < 1.12 && dy > -0.5 && dy < 0.95 + Math.max(0, -b.vy) * 0.035 && b.vy < 6) { if (!held[f.px]) { held[f.px] = 0.16; aimU = 0.35 + rnd() * 0.5; } }
        if (held[f.px] > 0) S[key] = true;
      }
      if (mode === 'flip') return;
      // the hand: a save first, then the caught ball, then clicks on hits, then building
      if (b && !b.held && b.y < 3.2 && b.y > -1.6 && b.vy < -2 && Math.abs(b.x) < 1.15 && S.knockCd <= 0) { if (wait <= 0) { if (rnd() < 0.72) { hand.x = b.x - 0.25 + rnd() * 0.5; hand.y = b.y - 1.3; if (S.hand.part || S.hand.offer) { S.release('belt'); job = null; } S.press(hand.x, hand.y); S.release(); } wait = 0.5; } return; }
      if (b && b.held && b.held.traits.cannon && !S.hand.part && !S.hand.offer) { const c = S.parts.filter((p) => p !== b.held && !p.asleep).sort((a, q) => (S.inBeam(q.x, q.y) * 3 + strength(q) / 50 + q.fresh) - (S.inBeam(a.x, a.y) * 3 + strength(a) / 50 + a.fresh))[0]; if (go(c ? c.x : 0, c ? c.y : 20, dt) && b.heldT > 0.4) { S.press(hand.x, hand.y); S.release(); } return; }
      if (b && b.held && b.held.traits.warp) { const c = S.parts.filter((p) => p !== b.held).sort((a, q) => q.y - a.y)[0]; if (c) go(c.x + 0.4, c.y + 2.2, dt); return; }
      if (S.bird && !S.hand.part && !S.hand.offer && (S.bird.part || S.bird.sit)) { if (go(S.bird.x, S.bird.y, dt) && clickCd <= 0) { S.press(hand.x, hand.y); S.release(); clickCd = 0.4; } return; }
      if (S.hand.part || S.hand.offer) {
        if (!job) { S.release(); return; }
        if (job.k === 'burn') { if (go(-30, 12, dt)) { S.release('sun'); job = null; } return; }
        const T = job.to && S.parts.includes(job.to) ? [job.to.x, job.to.y] : job.at || (job.at = place()) || [0, 13]; if (go(T[0], T[1], dt)) { S.release(); job = null; wait = 0.4; } return;
      }
      if (S.meteor && S.meteor.t > 0.6) { const p = S.parts.find((q) => Math.hypot(q.x - S.meteor.x, q.y - S.meteor.y) < q.R + 1.1); if (p) { if (go(p.x, p.y, dt)) { S.press(p.x, p.y, true); const m = S.meteor; let at = null; for (let i = 0; i < 20 && !at; i++) { const q = place(); if (q && Math.hypot(q[0] - m.x, q[1] - m.y) > 4) at = q; } job = { k: 'move', at }; } return; } }
      if (b && !b.held && clickCd <= 0 && mode !== 'nofire') { for (const p of S.parts) { const d = Math.hypot(p.x - b.x, p.y - b.y); if (p.hitT < 0.05 || d < reachOf(p) + 0.9 && (b.vx * (p.x - b.x) + b.vy * (p.y - b.y)) > 0) { clickCd = 0.35; if (rnd() < 0.5) { hand.x = p.x; hand.y = p.y; S.press(p.x, p.y); S.release(); } break; } } }
      if (mode === 'nobuild') return;
      if (!job && wait <= 0) { job = plan(); wait = 0.5; if (!job) for (const p of S.parts) if (p.bank > S.cap * 0.12) { S.press(p.x, p.y); S.release(); break; } }
      if (job) { if (job.k === 'burn') { if (!S.parts.includes(job.p)) { job = null; return; } if (go(job.p.x, job.p.y, dt)) S.press(job.p.x, job.p.y, true); return; } if (job.k === 'buy') { if (go(bounds(S.stage).x1 + 4, 14, dt)) { const i = S.offers.indexOf(job.o); if (i < 0 || !S.grab(i)) job = null; } } }
    },
  };
}
