// MUVA: a fly walks round in the bowl; keep the stream on it till it goes down the hole. Everybody has a bladder that fills while he walks about (and from
// nothing it plays 12 seconds). The rule is pure and the same on every screen; the aim itself goes as motion (door.stream), only what counts comes here.
export const FLY = { HOLD: 0.55, FULL: 12, R: 0.13, W: 0.155, H: 0.24, GLASS: 2.6, MOST: 34 };   // s on the fly to sink it; s of stream; how near counts; half the bowl's width and height; s of stream a glass of drink adds; the longest there is
export const fly = {
  start: () => ({ bowl: [{ n: 0, t0: 0, seed: 11 }, { n: 0, t0: 0, seed: 29 }], best: null, last: [], flush: 0, dry: 0 }),
  // m: { k: 'hit', i } the fly of bowl i went down · { k: 'end', i, score, name } he is empty · { k: 'tap' } the chain, the dryer
  rule(s, use, m, id, t) {
    if (use === 'chain') { s.flush++; s.flushAt = t; for (const b of s.bowl) { b.t0 = t; } return; }
    if (use === 'dryer') { s.dry++; s.dryAt = t; return; }
    if (m.k === 'mine') { const score = Math.max(0, Math.min(99, m.score | 0)), name = String(m.name || '').slice(0, 14); if (score && name && (!s.best || score > s.best.score)) s.best = { name, score }; return; }   // (the record a browser remembers from another evening)
    const b = s.bowl[m.i === 1 ? 1 : 0];
    if (m.k === 'hit') { if (m.n !== b.n) return; b.n++; b.t0 = t; }                                                              // (the same fly twice counts once)
    else if (m.k === 'end') { const score = Math.max(0, Math.min(99, m.score | 0)), name = String(m.name || '?').slice(0, 14); if (!score) return; s.last = [{ name, score }, ...s.last].slice(0, 4); if (!s.best || score > s.best.score) s.best = { name, score }; }
  },
  // where the fly is in the bowl (-1..1, -1..1): a walk with stops, a dash when it is stood on; faster every time one went down
  at(b, now, o = {}) {
    const t = Math.max(0, now - b.t0), sp = 0.55 + Math.min(1.3, b.n * 0.12), k = b.seed + b.n * 7.13; const step = t * sp, i = Math.floor(step), f = step - i, h = (q) => { const v = Math.sin(q * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
    const P = (q) => { const a = h(q) * 6.283, r = 0.25 + 0.62 * Math.sqrt(h(q + 0.5)); return [Math.cos(a) * r, Math.sin(a) * r * 0.9]; }, a = P(i), c = P(i + 1), g = f < 0.35 ? 0 : (f - 0.35) / 0.65, e = g * g * (3 - 2 * g); o.x = a[0] + (c[0] - a[0]) * e; o.y = a[1] + (c[1] - a[1]) * e; o.a = Math.atan2(c[1] - a[1], c[0] - a[0]); o.moves = g > 0 && g < 1; o.in = Math.min(1, t / 0.5); return o;
  },
};
