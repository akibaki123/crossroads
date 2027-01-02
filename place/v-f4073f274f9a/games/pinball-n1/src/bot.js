// HIGH TIDE: a bot that plays decently: it looks a little ahead with the same physics a player reads by eye.
import { G, REACH } from './sim.js';
export function createBot(S, o = {}) {
  const inp = { mx: 32, my: 20, left: false, right: false, rope: false, drop: false }; let t = 0, holdL = 0, holdR = 0, ropeT = 0, plan = null, wait = 0, r = 7 + S.seed; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  let skip = 0, seen = 0; const late = () => o.human ? rnd() * 0.07 : 0;
  function goal() { // where the ball should go now
    const p = S.place, b = S.ball; if (S.doorsOpen && !o.stay) { const d = S.goHigh === false ? p.doors.low : p.doors.high; return [d.mx, d.my]; }
    let best = null, bd = 1e9; const see = (x, y) => { const d = Math.hypot(x - b.x, y - b.y); if (d < bd) { bd = d; best = [x, y]; } };
    for (const d of p.things) { if (d.type === 'lamp' && !d.lit || d.type === 'charm' && !d.got || d.type === 'bulb' && d.on || d.type === 'sun') see(d.x, d.y - (d.type === 'sun' ? 4 : 0)); if (d.type === 'wheel') see(d.x + 7, d.y); if (d.type === 'stack') for (const k of d.list) if (k.on) see(k.x, k.y); if (d.type === 'ice') for (const l of d.lanterns) if (!l.got) see(l.x, l.y); if (d.type === 'train') for (const c of d.cars) if (c.on && c.i) see(c.x, c.y); if (d.type === 'bell' && p.tune[p.job.have] === d.note) see(d.bx, d.by); }
    return best || [p.W / 2, 30];
  }
  // value of flying free from here: how near the path passes to the goal
  function free(x, y, vx, vy, gl, T = 1.3) { let best = 1e9; const p = S.place; for (let i = 0; i < T * 30; i++) { const g = p.gravity ? p.gravity({ x, y }) : -G; vy += g / 30; x += vx / 30; y += vy / 30; if (i % 3 === 0 && !p.inside(x, y) && y > 9 && Math.hypot(x - gl[0], y - gl[1]) > 3) break; const d = Math.hypot(x - gl[0], y - gl[1]); if (d < best) best = d; if (y < 6) break; } return best; }
  function step(dt) {
    t += dt; const p = S.place, b = S.ball; inp.left = holdL > t && t > holdL - 0.16; inp.right = holdR > t && t > holdR - 0.16; if (S.mode === 'leap' && !o.noRope && S.leap.mast) { const m = S.leap.mast; inp.mx = m.x; inp.my = m.y - 2; if (!m.used && m.x - b.x < 7 && S.aim) inp.rope = true; else if (m.used && !(S.rope && S.rope.t < 1.15)) inp.rope = false; return inp; } if (S.mode !== 'play') { inp.rope = false; return inp; }
    if (S.sinceT !== p) { S.sinceT = p; S.goHigh = o.high ?? rnd() < 0.5; }
    if (S.doorsOpen && S.sinceOpen > 25) S.goHigh = false;
    const gl = goal(), sp = Math.hypot(b.vx, b.vy);
    // flippers: hit when the ball is over the outer half and coming down (or rolling out along it)
    for (const f of p.flips) { const dx = (b.x - f.x) * f.dir, dy = (b.y - f.y) * f.up; const yl = -dx * 0.5 + 1.8, vy = b.vy * f.up; const L = 2.4 + 3.6 * (0.5 + 0.5 * Math.sin(t * 1.7)); if (dx > (sp < 14 ? 3.4 : 1.6) && dx < 8.6 && dy - yl < 0.9 - Math.min(0, vy) * 0.055 && dy > -5 && vy < 7 && !o.noFlip) { if (f.dir > 0) { if (!inp.left && t > holdL + 0.12) if (t > skip) { if (o.human && rnd() < 0.13) skip = t + 0.4; else holdL = t + 0.16 + late(); } } else if (!inp.right && t > holdR + 0.12) if (t > skip) { if (o.human && rnd() < 0.13) skip = t + 0.4; else holdR = t + 0.16 + late(); } } }
    if (o.mash) { inp.left = inp.right = Math.floor(t / 0.15) % 2 === 0; } if (o.noRope) return inp;
    if (S.rope) { ropeT += dt; const now = free(b.x, b.y, b.vx, b.vy, gl); if ((now < (o.human ? 5 : 2.6) && ropeT > (o.human ? 0.2 : 0.08)) || ropeT > 1.9 || (ropeT > 0.9 && now < 6 && b.vy > 0)) { inp.rope = false; wait = t + (o.human ? 0.45 : 0.25); } else { const q = S.rope.post; const ax = q.x - b.x, ay = q.y - b.y, d = Math.hypot(ax, ay) || 1; inp.mx = q.x - ax / d * (S.rope.hand0 + Math.min(5, ropeT * 14)); inp.my = q.y - ay / d * (S.rope.hand0 + Math.min(5, ropeT * 14)); } return inp; }
    inp.rope = false; if (t < wait || !S.hooks) return inp;
    const fl = free(b.x, b.y, b.vx, b.vy, gl), up = p.gravity && p.gravity(b) > 0, low = up ? b.y > p.H - 17 : b.y < 17, danger = low && (up ? b.vy > 8 : b.vy < -8) && p.drains.some((c) => Math.abs(b.x + b.vx * 0.22 - c) < 2.6);
    if (danger && o.human && t > seen + 1) { seen = t; if (rnd() < 0.45) wait = t + 0.6; } if (t < wait) return inp;
    if (danger || (fl > 4 && !low && rnd() < dt * (o.human ? 2.2 : 5) && S.hooks > 1)) { // pick the post whose swing gets nearest the goal
      let best = null, bd = 1e9; for (const q of p.posts) { const dx = b.x - q.x, dy = b.y - q.y, d = Math.hypot(dx, dy); if (d > S.reach || d < 2.5) continue; let c = 1e9; if (!up && q.y < b.y - 2 || up && q.y > b.y + 2) continue; const nx = dx / d, ny = dy / d; let v = -b.vx * ny + b.vy * nx, a = Math.atan2(dy, dx), w = v / d; for (let i = 0; i < 40; i++) { w += (up ? 1 : -1) * G * Math.cos(a) / d / 30; a += w / 30; const x = q.x + Math.cos(a) * d, y = q.y + Math.sin(a) * d; if (y < 6 || x < 1 || x > p.W - 1) break; if (i > 3) c = Math.min(c, free(x, y, -Math.sin(a) * w * d, Math.cos(a) * w * d, gl, 0.8)); } if (c < bd) { bd = c; best = q; } }
      if (best && (danger || bd < fl - 1)) { inp.mx = best.x + 0.1; inp.my = best.y - 1; inp.rope = true; ropeT = 0; }
    }
    return inp;
  }
  return { inp, step };
}
