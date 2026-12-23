// A player for the tests and for the screen behind the start. It thinks the way a good player does: where will the ball
// come down, which flipper and which moment sends it where, and what falls if it lands there.
import { stepBall, newHand, foretell, SUB, H, W, R, RD, YARD, G, PUSH } from './sim.js';
import { rng } from './layout.js';
export function createBot(S, { seed = 1, posErr = 10, timeErr = 0.010, plan = true, batch = 60 } = {}) {
  const r = rng(seed + 99), out = { x: 800, y: 1110, l: false, r: false };
  let job = null, press = null, tx = 800;
  const DT = SUB * 2, MARK = 930;
  function tryShot(b0, hx, side, wait) { // play this ball on, with the hand at hx, pressing `wait` after it passes the mark
    const b = { ...b0 }, h = newHand(hx, 1110, S.hand.px); let t = 0, mark = -1;
    for (let k = 0; k < 1400; k++) {
      if (mark < 0 && b.y > MARK) mark = t; const on = mark >= 0 && t - mark >= wait && t - mark < wait + 0.2;
      stepBall(b, h, hx, 1110, on && side === 0, on && side === 1, DT, S.x0, S.x1); t += DT;
      if (b.y > H) return null;
      if (mark >= 0 && b.vy < 0 && b.y < YARD) {
        for (let i = 0; i < S.props.length; i++) { const p = S.props[i]; if (p.s !== 0) continue; const dx = b.x - p.x, dy = b.y - p.y, rr = R + RD[p.c]; if (dx * dx + dy * dy < rr * rr) { const d = Math.hypot(dx, dy), nx = dx / d, ny = dy / d; if (b.vx * nx + b.vy * ny > -170) return { v: -1 }; const f = foretell(S, i, nx, ny, b.vx, b.vy); return { v: S.open ? -2 + f.n * 0.1 : f.crack * 10 + PUSH[Math.max(0, f.top)] * 1.5 + f.n * 0.6 - f.back * 1.2, f }; } }
        if (b.y < R) return { v: S.open ? 1000 : 9 };
      }
      if (mark >= 0 && b.vy > 0 && b.y < YARD) return { v: -1 };
    }
    return null;
  }
  return {
    out,
    step(dt) {
      const b = S.ball; out.l = out.r = false; out.y = 1110;
      if (!b) { job = null; press = null; out.x += Math.max(-1, Math.min(1, (800 - out.x) / 200)) * 900 * dt; return out; }
      if (b.vy < 0 && b.y < 1000) { if (job && job.used) job = null; press = null; }
      if (job && !job.used && S.last !== 'hand' && S.lastT > job.t) job = null; // it was knocked off its line: look again
      if (!job && b.vy > 0 && b.y > YARD - 130) {
        let x = b.x, vx = b.vx; const T = 1062 - b.y, t = (-b.vy + Math.sqrt(b.vy * b.vy + 2 * G * Math.max(0, T))) / G; x += vx * t; const lo = S.x0 + R, hi = S.x1 - R; for (let k = 0; k < 6 && (x < lo || x > hi); k++) x = x < lo ? lo + (lo - x) * 0.6 : hi - (x - hi) * 0.6;
        const L = []; for (const side of [0, 1]) for (const u of [0.45, 0.62, 0.78]) for (const w of [0, 0.025, 0.05, 0.075, 0.1, 0.125, 0.15, 0.18]) L.push([side, u, w]);
        job = { t: S.real, b0: { ...b }, x, L, i: 0, best: null, used: false }; const off = S.hand.px - 0.62 * 127; tx = x < 800 ? x + off : x - off; job.side = x < 800 ? 0 : 1; job.wait = 0.09;
        if (!plan) { job.i = 1e9; }
      }
      if (job && !job.used && job.i < job.L.length) {
        for (let k = 0; k < batch && job.i < job.L.length; k++, job.i++) {
          const [side, u, w] = job.L[job.i], s = side ? -1 : 1, hx = job.x + s * (S.hand.px - u * 127); if (hx < S.x0 + S.hand.px - 14 || hx > S.x1 - S.hand.px + 14) continue;
          const q = tryShot(job.b0, hx, side, w); if (q && (!job.best || q.v > job.best.v)) { job.best = { ...q, side, w, hx }; }
        }
        if (job.best) { tx = job.best.hx; job.side = job.best.side; job.wait = job.best.w; }
      }
      if (job && !job.used && job.err === undefined) { job.err = (r() + r() - 1) * posErr; job.terr = (r() + r() - 1) * timeErr; }
      const goal = tx + (job ? job.err || 0 : 0), mv = 3400 * dt; out.x += Math.max(-mv, Math.min(mv, goal - out.x));
      if (job && b.y > MARK && b.vy > 0 && !job.used) { job.used = true; press = { t: S.t + job.wait + job.terr, side: job.side }; }
      if (press && S.t >= press.t && S.t < press.t + 0.2) { if (press.side) out.r = true; else out.l = true; }
      // it lies on a flipper: let it roll and shoot
      if (press && S.t > press.t + 0.5 && b.y > 1000) { press = null; job = null; }
      return out;
    },
  };
}
