// A moving thing seen over a bad line (the online round, 22 Dec): the sender stamps every sample with its own clock, the receiver plays the samples
// back at the sender's own pace, a little late: as late as this line's jitter needs and no later (about 0.09 s on a good one, more when messages
// come in bunches). Until now a sample was played by the moment it ARRIVED, so every hiccup of the line was a jump of the hand. Pure code, no window.
//
//   const T = new HandTrack(); T.push(sample, now)   sample: anything; sample.ts = the sender's ms (it may wrap at WRAP), sample.n = its count
//   const r = T.at(now)      { a, b, u, pre, post, bump } the two samples round the moment played, or null
//   mix(r, place, out)       the place between them on a curve through the neighbours; place(sample, out) puts a sample somewhere
//   glide(st, out, bump, dt) no jump after a hole in the stream: the gap closes over about 0.1 s
export const WRAP = 100000;                 // ms: a stamp is sent modulo this
export const PLAY = {
  EVERY: 0.05,                              // s between two samples of a hand that moves (main.js sends 20 a second)
  MIN: 0.075, MAX: 0.45,                    // s: how late a hand is played, beyond the line's quickest message
  UP: 0.35, DOWN: 0.06,                     // s a second: how fast that lateness may grow and shrink (the hand plays a little slower or faster, never skips)
  AHEAD: 0.1, TAU: 0.05,                    // a hole in the stream: the hand glides on this long, slowing
  KEEP: 60, SHARE: 0.9,                    // the last samples the jitter is read from, and the share of them that must be in time
};
export class PlayClock {
  constructor() { this.off = []; this.lo = Infinity; this.lo1 = Infinity; this.loAt = 0; this.P = null; this.last = null; this.wraps = 0; this.at0 = 0; this.n = null; this.lost = []; }
  // a sample came: its time on the sender's clock, in seconds, unwrapped
  push(ts, now, n = null) {
    let s = ts / 1000 + this.wraps * WRAP / 1000;
    if (this.last != null) { const W = WRAP / 1000; if (s < this.last - W / 2) { s += W; this.wraps++; } else if (s > this.last + W / 2) s -= W; }
    if (this.last != null && (Math.abs(s - this.last) > 20 || now - this.at0 > 20)) { this.off = []; this.lo = this.lo1 = Infinity; this.P = null; this.lost = []; this.last = s; } // (another clock: the person's page was opened again)
    this.last = this.last == null ? s : Math.max(this.last, s); this.at0 = now;
    const o = now - s; this.off.push(o); if (this.off.length > PLAY.KEEP) this.off.shift();
    if (now - this.loAt > 5) { this.lo1 = this.lo; this.lo = Infinity; this.loAt = now; }        // (the quickest message of the last 5 to 10 s)
    this.lo = Math.min(this.lo, o);
    if (n != null) { if (this.n != null && n > this.n + 1 && n < this.n + 50) this.lost.push(now); if (this.n == null || n > this.n || n < this.n - 200) this.n = n; while (this.lost.length && now - this.lost[0] > 4) this.lost.shift(); }
    return s;
  }
  want() { const base = Math.min(this.lo, this.lo1), L = this.off.slice().sort((a, b) => a - b), k = L[Math.min(L.length - 1, Math.floor(L.length * PLAY.SHARE))] ?? base; return base + Math.min(PLAY.MAX, Math.max(PLAY.MIN, k - base + PLAY.EVERY + 0.01 + (this.lost.length > 1 ? PLAY.EVERY * 0.6 : 0))); }
  // the sender's moment played now
  time(now) {
    if (!this.off.length) return null;
    const w = this.want(), dt = this.seen == null ? 0 : Math.max(0, now - this.seen); this.seen = now;
    if (this.P == null || Math.abs(w - this.P) > 0.7) this.P = w;
    else { const e = w - this.P; this.P += e > 0 ? Math.min(e, PLAY.UP * dt) : e < -0.012 ? Math.max(e, -PLAY.DOWN * dt) : 0; }
    return now - this.P;
  }
  // how late (s) a sample is played after the quickest message got here (the checks and the MENI list read it)
  get late() { return this.P == null ? 0 : this.P - Math.min(this.lo, this.lo1); }
}
export class HandTrack {
  constructor() { this.C = new PlayClock(); this.B = []; this.over = false; this.t = -Infinity; }
  push(h, now) {
    const s = Number.isFinite(h.ts) ? this.C.push(h.ts, now, h.n) : this.C.push((now * 1000) % WRAP, now), B = this.B;
    if (B.length && s < this.t - 0.2) return;                 // (long played)
    let i = B.length; while (i > 0 && B[i - 1].s > s) i--;
    if (i > 0 && B[i - 1].s === s) return;
    if (this.over && i === B.length) this.bump = true;        // (the hand had run ahead of what was known)
    B.splice(i, 0, { s, h }); if (B.length > 40) B.shift();
  }
  at(now) {
    const B = this.B, tp = this.C.time(now); if (tp == null || !B.length) return null;
    this.t = tp;
    let i = 0; while (i + 1 < B.length && B[i + 1].s <= tp) i++;
    if (i > 1) { B.splice(0, i - 1); i = 1; }                 // (one before is kept for the curve)
    const a = B[i], b = B[i + 1] || null, pre = i > 0 && a.s - B[i - 1].s < 0.16 ? B[i - 1] : null, bump = !!this.bump; this.bump = false; this.over = !b;
    if (!b) return { a, b: null, u: 0, pre, post: null, ahead: Math.min(PLAY.AHEAD, Math.max(0, tp - a.s)), bump };
    // a hand at rest is sent seldom: it stood still until just before the next sample, it didn't creep there
    const from = Math.max(a.s, (b.h.n != null && a.h.n != null && b.h.n !== a.h.n + 1) ? a.s : b.s - 0.075), post = B[i + 2] && B[i + 2].s - b.s < 0.16 ? B[i + 2] : null;
    return { a, b, u: Math.max(0, Math.min(1, (tp - from) / Math.max(1e-3, b.s - from))), from, pre: from === a.s ? pre : null, post, ahead: 0, bump };
  }
}
const v3 = () => ({ x: 0, y: 0, z: 0 }), _a = v3(), _b = v3(), _p = v3(), _q = v3();
const same = (p, q) => p && q && p.h.where === q.h.where && (p.h.to ?? -1) === (q.h.to ?? -1);
export function mix(r, place, out) {
  place(r.a.h, _a);
  if (!r.b) { // nothing newer yet: on the way it was going, slowing down
    out.x = _a.x; out.y = _a.y; out.z = _a.z;
    if (r.ahead > 0 && same(r.pre, r.a)) { place(r.pre.h, _p); const k = PLAY.TAU * (1 - Math.exp(-r.ahead / PLAY.TAU)) / Math.max(0.03, r.a.s - r.pre.s); out.x += (_a.x - _p.x) * k; out.y += (_a.y - _p.y) * k; out.z += (_a.z - _p.z) * k; }
    return out;
  }
  place(r.b.h, _b);
  const u = r.u, u2 = u * u, u3 = u2 * u, h = r.b.s - r.from, P = same(r.pre, r.a) && same(r.a, r.b), Q = same(r.b, r.post) && same(r.a, r.b);
  if (P) place(r.pre.h, _p); if (Q) place(r.post.h, _q);
  const k1 = u3 - 2 * u2 + u, k2 = u3 - u2, k3 = 3 * u2 - 2 * u3;
  for (const c of ['x', 'y', 'z']) { // a curve through the samples at their own speeds (limited, so it never swings past them by much)
    const d = _b[c] - _a[c], lim = Math.abs(d) * 1.5 + 0.02, cl = (v) => Math.max(-lim, Math.min(lim, v));
    const m0 = P ? cl((_b[c] - _p[c]) / (r.b.s - r.pre.s) * h) : d, m1 = Q ? cl((_q[c] - _a[c]) / (r.post.s - r.a.s) * h) : d;
    out[c] = _a[c] + d * k3 + m0 * k1 + m1 * k2;
  }
  return out;
}
export function glide(st, out, bump, dt) {
  if (bump && st.on) { st.x = st.px - out.x; st.y = st.py - out.y; st.z = st.pz - out.z; }
  const k = Math.exp(-dt / 0.07); st.x = (st.x || 0) * k; st.y = (st.y || 0) * k; st.z = (st.z || 0) * k;
  out.x += st.x; out.y += st.y; out.z += st.z; st.px = out.x; st.py = out.y; st.pz = out.z; st.on = true;
  return out;
}
