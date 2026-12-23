// Where the help's tags stand (pure: no DOM, no three.js; Node runs it in the checks).
// A tag is a rectangle (w x h) that wants to stand next to an anchor point, on the side `dir` (a unit-ish vector: (0,-1) above,
// (1,0) to the right ...). They are first put there, then pushed apart until none overlaps another or a fixed obstacle (a HUD
// button), always inside `bounds`. Deterministic: the same anchors give the same places, so a tag follows its thing smoothly.

const MARGIN = 3; // the air kept between two rectangles (px)

export function overlap(a, b, m = 0) {
  return a.x < b.x + b.w + m && b.x < a.x + a.w + m && a.y < b.y + b.h + m && b.y < a.y + a.h + m;
}

// tags: [{ ax, ay, w, h, dir: [dx, dy], gap }]; obstacles: [{ x, y, w, h }]; bounds: { x, y, w, h }.
// Returns [{ x, y }] (top-left corners) in the order of the tags.
export function placeTags(tags, obstacles, bounds, opts = {}) {
  const iters = opts.iters ?? 80, m = opts.margin ?? MARGIN;
  const P = tags.map((t) => {
    if (t.start) return { x: t.start.x, y: t.start.y, w: t.w, h: t.h }; // (where it stood last frame: a tag that still fits stays put, so nothing flickers)
    const [dx, dy] = t.dir || [0, -1], g = t.gap ?? 10;
    // the rectangle's near edge (or corner) sits `g` away from the anchor, on the side of dir
    let x = t.ax + dx * g - (dx > 0.3 ? 0 : dx < -0.3 ? t.w : t.w / 2);
    let y = t.ay + dy * g - (dy > 0.3 ? 0 : dy < -0.3 ? t.h : t.h / 2);
    return { x, y, w: t.w, h: t.h };
  });
  const clamp = (p) => {
    p.x = Math.max(bounds.x, Math.min(bounds.x + bounds.w - p.w, p.x));
    p.y = Math.max(bounds.y, Math.min(bounds.y + bounds.h - p.h, p.y));
  };
  P.forEach(clamp);
  for (let it = 0; it < iters; it++) {
    let moved = false;
    const fixed = () => {
    for (let i = 0; i < P.length; i++) {
      for (const o of obstacles) {
        if ((o.only && o.only !== tags[i].kind) || !overlap(P[i], o, m)) continue;
        const p = P[i];
        const l = o.x - m - (p.x + p.w), r = o.x + o.w + m - p.x, u = o.y - m - (p.y + p.h), d = o.y + o.h + m - p.y; // the shifts that clear it
        const opts4 = [[l, 0], [r, 0], [0, u], [0, d]].map(([sx, sy]) => ({ sx, sy, c: Math.abs(sx) + Math.abs(sy) + ((p.x + sx < bounds.x || p.x + sx + p.w > bounds.x + bounds.w || p.y + sy < bounds.y || p.y + sy + p.h > bounds.y + bounds.h) ? 1e4 : 0) }));
        opts4.sort((a, b) => a.c - b.c);
        p.x += opts4[0].sx; p.y += opts4[0].sy; moved = true; clamp(p);
      }
    }
    };
    fixed();
    // against each other: both give way, half each, along the smaller overlap
    for (let i = 0; i < P.length; i++) {
      for (let j = i + 1; j < P.length; j++) {
        const a = P[i], b = P[j];
        if (!overlap(a, b, m)) continue;
        const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) + m, oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) + m;
        if (oy <= ox) { const s = (a.y + a.h / 2) <= (b.y + b.h / 2) ? -1 : 1; a.y += s * oy / 2; b.y -= s * oy / 2; }
        else { const s = (a.x + a.w / 2) <= (b.x + b.w / 2) ? -1 : 1; a.x += s * ox / 2; b.x -= s * ox / 2; }
        clamp(a); clamp(b); moved = true;
      }
    }
    fixed();
    if (!moved) break;
  }
  // what the pushing could not settle (a crowded corner): each such tag takes the nearest free place, searched in rings
  const bad = (i, r) => P.some((q, j) => j !== i && overlap(r, q, m)) || obstacles.some((o) => !(o.only && o.only !== tags[i].kind) && overlap(r, o, m));
  for (let i = 0; i < P.length; i++) {
    if (!bad(i, P[i])) continue;
    const p = P[i]; let best = null;
    for (let R = 8; R <= 900 && !best; R += 8) {
      let bd = 1e9;
      for (let k = 0; k < 24; k++) {
        const a = (k / 24) * Math.PI * 2, c = { x: p.x + Math.cos(a) * R, y: p.y + Math.sin(a) * R, w: p.w, h: p.h };
        if (c.x < bounds.x || c.y < bounds.y || c.x + c.w > bounds.x + bounds.w || c.y + c.h > bounds.y + bounds.h || bad(i, c)) continue;
        if (R < bd) { bd = R; best = c; }
      }
    }
    if (best) { p.x = best.x; p.y = best.y; }
  }
  return P.map((p) => ({ x: Math.round(p.x), y: Math.round(p.y) }));
}
// how many pairs of rectangles (tags among themselves, tags against obstacles) still overlap
export function overlaps(rects, obstacles = [], m = 0) {
  let n = 0;
  for (let i = 0; i < rects.length; i++) {
    for (let j = i + 1; j < rects.length; j++) if (overlap(rects[i], rects[j], m)) n++;
    for (const o of obstacles) if (overlap(rects[i], o, m)) n++;
  }
  return n;
}

// the point of a rectangle nearest to (px, py): where a leader line leaves the tag
export function nearestOnRect(r, px, py) {
  return { x: Math.max(r.x, Math.min(r.x + r.w, px)), y: Math.max(r.y, Math.min(r.y + r.h, py)) };
}
