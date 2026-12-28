// A decent player, for tests and for the screen behind the start: catches the ball on a raised flipper, picks what is lit, waits for the roll, flips.
export const AIM = { // seconds from letting the flipper drop to pressing it, per shot, per flipper (measured by test/aim.mjs)
  l: { cat: 0.425, mam: 0.555, scoop: 0.655, rampR: 0.71, orbR: 0.77 }, r: { scoop: 0.42, mam: 0.55, cat: 0.65, rampL: 0.71, orbL: 0.77 },
};
export class Bot {
  constructor(sim, rules, err = 0.012, seed = 7) { this.s = sim; this.r = rules; this.err = err; this.st = { l: null, r: null }; let a = seed; this.rand = () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; this.miss = 0; this.plT = 0; this.up = { l: 0, r: 0 }; }
  gauss() { return (this.rand() + this.rand() + this.rand() - 1.5) * 1.15; }
  pick(side) { const A = this.r ? this.r.arrows() : {}, has = AIM[side]; const lit = Object.keys(has).filter((k) => A[k] && A[k].length); const o = lit.length ? lit : Object.keys(has); return o[Math.floor(this.rand() * o.length)]; }
  tick(dt) {
    if (this.s.frozen) return;
    const S = this.s, I = S.input, multi = S.balls.filter((b) => !b.held && !b.lane).length > 1;
    for (const b of S.balls) if (b.lane && !b.auto && b.y < 6.2 && Math.abs(b.vy) < 1) { this.plT += dt; if (this.plT > 1.1) { this.plT = 0; S.plunge(0.2 + this.rand() * 0.25); } }
    for (const side of ['l', 'r']) {
      const m = side === 'r', X = (x) => (m ? 21.5 - x : x), f = S.flip[m ? 1 : 0]; let want = false, st = this.st[side];
      const near = S.balls.filter((b) => { if (b.y > 11.5) b.nap = undefined; else if (b.nap === undefined && b.y < 11) b.nap = this.rand() < this.miss; if (Math.hypot(b.vx, b.vy) < 3) b.nap = false; return !b.nap; }).filter((b) => !b.held && !b.tr && !b.air && b.layer === 0 && b.y < 11 && b.y > 4 && X(b.x) > 3.7 && X(b.x) < 11.2).map((b) => ({ b, x: X(b.x), y: b.y, vx: m ? -b.vx : b.vx, vy: b.vy }));
      if (st && st.k === 'aim') { st.t += dt; want = st.t >= st.d; if (st.t > st.d + 0.16) this.st[side] = null; if (!want) { I[side] = false; continue; } }
      else {
        for (const n of near) {
          const sp = Math.hypot(n.vx, n.vy);
          if (n.x > 6.9 && n.x < 7.32 && n.y < 8.8 && sp < 0.4 && f.held) { if (!multi || this.rand() < 0.5) { const s = this.pick(side); this.st[side] = { k: 'aim', t: 0, d: AIM[side][s] + this.gauss() * this.err, s }; want = false; break; } }
          const up = 7.2 + (n.x - 7.2) * 0.5; // the raised flipper's top
          if (n.x > 6.6 && n.x < 10.1 && n.vy < 4 && n.y < up + 1.9) { if (n.x > 9.2 && n.vx > 6 && n.y < 7.3) want = true; else if (sp < 60 && n.y > 7) want = true; else if (n.y < 8 + Math.abs(n.vy) * 0.02) want = true; }
          else if (n.x < 7 && n.y < 10 && n.vy < 0) want = true; // coming down the inlane: catch it
        }
        // summit flippers share the buttons
        const q = S.balls.find((b) => b.layer === 1 && !b.air && b.y < 37.4 && b.vy < 0 && (m ? b.x > 4.6 : b.x <= 4.6)); if (q) want = !want && (Math.floor(S.time * 6) % 2 === 0 || q.y < 36.6);
        const cv = S.balls.find((b) => b.layer === 2 && !b.held && b.y < 18.4 && b.vy < 3 && (m ? b.x > 10.75 : b.x <= 10.75)); if (cv) { const X2 = m ? 21.5 - cv.x : cv.x; want = !I[side] ? (X2 > 9.0 + this.rand() * 0.9 && cv.y < 16.9) || cv.y < 15.6 : true; this.cvT = (this.cvT || 0) + dt; if (this.cvT > 0.22) { want = false; if (this.cvT > 0.3) this.cvT = 0; } }
        if (I[side] && !near.length && !q && !cv) { this.up[side] += dt; want = this.up[side] < 0.12; } else this.up[side] = 0;
      }
      I[side] = want;
    }
  }
}
