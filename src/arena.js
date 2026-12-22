// The variant engine: the same air hockey physics as sim.js (swept mallet hits, nearest-legal-
// spot squeezing, speed cap, no lifting), opened up for the crazy variants:
// - any table shape (rounded rectangle or circle), goals anywhere on its edge, owned by anyone
// - any number of mallets, each kept inside its own region
// - any number of pucks, which bounce off each other
// - obstacles the puck bounces off (bumpers that kick, rotating bars, short-lived trails)
// - a force field (a black hole) and per-variant rules on top (in variants.js)
// x across, y along (y < 0 is Akiman's side on rectangle tables; on the ring his goal is at
// the bottom, angle -90 degrees). Metres and seconds.

const MAX_SUB_DT = 0.001, MAX_MALLET_STEP = 0.01, MAX_SUBSTEPS = 4000;
const TRAP_GAP = 0.012, RATTLE_GAP = 0.035, RATTLE_DAMP = 0.3;
export const DROP_TIME = 0.28;

// ---------------------------------------------------------------------------
// shapes
export function sdRoundRect(x, y, hx, hy, r) {
  const qx = Math.abs(x) - (hx - r), qy = Math.abs(y) - (hy - r);
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}
function sdBox(x, y, bx, by) {
  const qx = Math.abs(x) - bx, qy = Math.abs(y) - by;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0);
}
export function sdSegment(px, py, ax, ay, bx, by) {
  const abx = bx - ax, aby = by - ay, apx = px - ax, apy = py - ay;
  const l2 = abx * abx + aby * aby;
  const t = l2 > 0 ? Math.max(0, Math.min(1, (apx * abx + apy * aby) / l2)) : 0;
  return Math.hypot(apx - abx * t, apy - aby * t);
}
function cap(v, max) { const s = Math.hypot(v.x, v.y); if (s > max) { v.x *= max / s; v.y *= max / s; } }

// One piece of a shaped table (or of a seat's area): a circle, a capsule, or a rounded box
// (optionally turned by ang). Distance from its edge, negative inside.
export function partSDF(q, x, y) {
  if (q.k === 'circle') return Math.hypot(x - q.x, y - q.y) - q.r;
  // a fillet: floor that rounds an inside corner where two straight rails meet at (x, y), the
  // corner pointing into the table along (dx, dy) (diagonal units); radius r
  if (q.k === 'fillet') {
    const ux = x - q.x, uy = y - q.y, sx = Math.sign(q.dx), sy = Math.sign(q.dy);
    const box = Math.max(-ux * sx, -uy * sy, ux * sx - q.r, uy * sy - q.r);
    return Math.max(box, q.r - Math.hypot(ux - sx * q.r, uy - sy * q.r));
  }
  if (q.k === 'capsule') return sdSegment(x, y, q.ax, q.ay, q.bx, q.by) - q.r;
  // a convex polygon (points counter-clockwise): the largest distance past any of its edges
  if (q.k === 'poly') return polySDF(q.pts, x, y);
  // floor that rounds the corner at (x, y) where two straight walls leave it along u1 and u2
  // (unit directions, less than half a turn apart): the corner of the wedge between them, minus a
  // disc of radius r touching both walls
  if (q.k === 'wfillet') {
    if (!q.tri) {
      const th = Math.acos(Math.max(-1, Math.min(1, q.u1[0] * q.u2[0] + q.u1[1] * q.u2[1]))), t = q.r / Math.tan(th / 2), d = q.r / Math.sin(th / 2);
      const bx = q.u1[0] + q.u2[0], by = q.u1[1] + q.u2[1], bl = Math.hypot(bx, by);
      q.c = [q.x + (bx / bl) * d, q.y + (by / bl) * d];
      const A = [q.x, q.y], B = [q.x + q.u1[0] * t, q.y + q.u1[1] * t], C = [q.x + q.u2[0] * t, q.y + q.u2[1] * t];
      const cross = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]);
      q.tri = cross > 0 ? [A, B, C] : [A, C, B];
    }
    return Math.max(polySDF(q.tri, x, y), q.r - Math.hypot(x - q.c[0], y - q.c[1]));
  }
  let dx = x - q.x, dy = y - q.y;
  if (q.ang) { const c = Math.cos(q.ang), s = Math.sin(q.ang); const u = dx * c + dy * s; dy = -dx * s + dy * c; dx = u; }
  return sdRoundRect(dx, dy, q.hx, q.hy, q.rc || 0.0005);
}
function polySDF(pts, x, y) {
  let d = -Infinity;
  for (let i = 0; i < pts.length; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length], ex = bx - ax, ey = by - ay, l = Math.hypot(ex, ey) || 1;
    d = Math.max(d, ((x - ax) * ey - (y - ay) * ex) / l); // outward is to the right of a counter-clockwise edge
  }
  return d;
}
// a shape made of pieces (union), minus holes: distance from its edge, negative inside
export function shapeSDF(parts, x, y) {
  let d = Infinity;
  for (const q of parts) { const e = partSDF(q, x, y); if (e < d) d = e; }
  return d;
}

// Distance of a point from the table's edge, for a body of radius r (negative = inside).
function bodySDF(A, x, y, r) {
  if (A.kind === 'circle') return Math.hypot(x, y) - (A.r - r);
  if (A.kind === 'shape') return shapeSDF(A.parts, x, y) + r;
  return sdRoundRect(x, y, A.hw - r, A.hl - r, Math.max(A.rc - r, 0.0005));
}
export function tableSDF(A, x, y) { return bodySDF(A, x, y, 0); }

// Distance of a point from an obstacle's surface (negative = inside it).
export function obstacleSDF(o, x, y) {
  if (o.kind === 'circle') return Math.hypot(x - o.x, y - o.y) - o.r;
  return sdSegment(x, y, o.ax, o.ay, o.bx, o.by) - o.r; // capsule
}
// How fast the obstacle's surface moves at a point (rotating bars).
function obstacleVel(o, x, y) {
  if (o.spin) return { x: -o.spin * (y - o.cy), y: o.spin * (x - o.cx) };
  return { x: o.vx || 0, y: o.vy || 0 };
}

// Legal-spot distance for a puck centre (positive = illegal): inside the table, the open goal
// mouths added, the goal posts and obstacles taken away.
export function puckSDF(G, x, y, ignoreObstacles = false) {
  const A = G.arena, r = G.cfg.puckRadius;
  let d = bodySDF(A, x, y, r);
  // well inside the edge (over 10 cm in), no goal mouth or post can change the answer: skip them
  if (d < -0.1) {
    if (!ignoreObstacles) for (const o of A.obstacles) { if (o.off) continue; const dob = r - obstacleSDF(o, x, y); if (dob > d) d = dob; }
    return d;
  }
  for (const g of A.goals) {
    if (!g.open) continue;
    const ux = x - g.cx, uy = y - g.cy;
    const u = ux * g.nx + uy * g.ny, v = -ux * g.ny + uy * g.nx;
    const u0 = -(r + 0.03), u1 = 0.6;
    const dm = sdBox(u - (u0 + u1) / 2, v, (u1 - u0) / 2, g.w / 2);
    if (dm < d) d = dm;
  }
  for (const g of A.goals) {
    if (!g.open) continue;
    const tx = -g.ny, ty = g.nx;
    for (const s of [-1, 1]) {
      const px = g.cx + tx * s * g.w / 2, py = g.cy + ty * s * g.w / 2;
      const dp = r - Math.hypot(x - px, y - py);
      if (dp > d) d = dp;
    }
  }
  if (!ignoreObstacles) for (const o of A.obstacles) {
    if (o.off) continue;
    const dob = r - obstacleSDF(o, x, y);
    if (dob > d) d = dob;
  }
  return d;
}
function grad(G, x, y) {
  const e = 1e-5;
  const gx = puckSDF(G, x + e, y) - puckSDF(G, x - e, y);
  const gy = puckSDF(G, x, y + e) - puckSDF(G, x, y - e);
  const l = Math.hypot(gx, gy);
  return l < 1e-12 ? { x: -x || 0, y: -y || 1 } : { x: gx / l, y: gy / l };
}

// Which obstacle (if any) is the puck touching at (x, y), and the surface velocity there.
function touchingObstacle(G, x, y) {
  const r = G.cfg.puckRadius;
  let best = null, bd = 0.002;
  for (const o of G.arena.obstacles) {
    if (o.off) continue;
    const d = obstacleSDF(o, x, y) - r;
    if (d < bd) { bd = d; best = o; }
  }
  return best;
}

// ---------------------------------------------------------------------------
// mallet regions
export function clampMallet(G, m, x, y) {
  return m.region ? m.region(x, y, m) : { x, y };
}

// Rectangle half for 1v1 tables: side 0 = y < 0 (his), side 1 = y > 0.
export function rectHalfRegion(G, side, extra) {
  return (x, y, m) => {
    const A = G.arena, r = m.r;
    const hx = A.hw - r, hy = A.hl - r, rr = Math.max(A.rc - r, 0);
    const ix = hx - rr, iy = hy - rr;
    let cx = Math.max(-ix, Math.min(ix, x)), cy = Math.max(-iy, Math.min(iy, y));
    let dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy);
    if (d > rr) { x = cx + dx / d * rr; y = cy + dy / d * rr; }
    if (side === 0) y = Math.min(y, -r); else y = Math.max(y, r);
    if (extra) ({ x, y } = extra(x, y, m));
    return { x, y };
  };
}

// Keep a mallet out of a disc (e.g. a black hole's core, a windmill's sweep).
export function avoidDisc(cx, cy, rad) {
  return (x, y, m) => {
    const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy), need = rad + m.r;
    if (d < need) {
      if (d < 1e-9) return { x: cx, y: cy - need };
      return { x: cx + dx / d * need, y: cy + dy / d * need };
    }
    return { x, y };
  };
}

// A fixture between where the mallet is (m) and where it's asked to go (x, y): stop it on its
// own side, so a fast hand can't jump through a post or a thin wall in one frame.
function blockFixtures(A, m, x, y) {
  if (!A.solid || !Number.isFinite(m.x)) return { x, y };
  const r = m.r;
  for (const o of A.obstacles) {
    if (o.off || !o.solid) continue;
    const need = o.r + r;
    if (o.kind === 'circle') {
      const dx = x - m.x, dy = y - m.y, fx = m.x - o.x, fy = m.y - o.y;
      const a = dx * dx + dy * dy, b = 2 * (fx * dx + fy * dy), c = fx * fx + fy * fy - need * need;
      if (a < 1e-12 || c < 0) continue;
      const disc = b * b - 4 * a * c;
      if (disc < 0) continue;
      const t = (-b - Math.sqrt(disc)) / (2 * a);
      if (t > 0 && t < 1) {
        // stop at its edge, then slide round it with what's left of the move
        const cx = m.x + dx * t, cy = m.y + dy * t;
        let nx = cx - o.x, ny = cy - o.y; const nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;
        let rx = x - cx, ry = y - cy; const rn = rx * nx + ry * ny;
        if (rn < 0) { rx -= rn * nx; ry -= rn * ny; }
        x = cx + rx; y = cy + ry;
      }
    } else {
      const ux = o.bx - o.ax, uy = o.by - o.ay, len = Math.hypot(ux, uy) || 1e-9;
      const nx = -uy / len, ny = ux / len;
      const sm = (m.x - o.ax) * nx + (m.y - o.ay) * ny, st = (x - o.ax) * nx + (y - o.ay) * ny;
      if (sm * st >= 0 && Math.abs(st) >= need) continue;
      if (Math.sign(sm) === Math.sign(st) || Math.abs(sm) < 1e-9) continue;
      const t = sm / (sm - st), cx = m.x + (x - m.x) * t, cy = m.y + (y - m.y) * t;
      const along = ((cx - o.ax) * ux + (cy - o.ay) * uy) / len;
      if (along < -need || along > len + need) continue;
      // crossing the wall: stay on this side, at the wall's face
      x = x - (st - Math.sign(sm) * need) * nx; y = y - (st - Math.sign(sm) * need) * ny;
    }
  }
  return { x, y };
}

// A wedge of a circular table: player i's seat, between the angles b0 and b1 (counter-
// clockwise) that the variant keeps on G.players[i]. The mallet's edge stops at the wedge's
// sides (like the centre line), so mallets never touch.
export function ringRegion(G, i) {
  return (x, y, m) => {
    const A = G.arena, r = m.r, p = G.players[i];
    ({ x, y } = blockFixtures(A, m, x, y));
    const span = p.b1 - p.b0;
    const lines = span < Math.PI * 2 - 1e-6 ? [
      { nx: -Math.sin(p.b0), ny: Math.cos(p.b0) },
      { nx: Math.sin(p.b1), ny: -Math.cos(p.b1) },
    ] : [];
    for (let it = 0; it < 10; it++) {
      const x0 = x, y0 = y;
      for (const L of lines) {
        const s = x * L.nx + y * L.ny;
        if (s < r) { x += (r - s) * L.nx; y += (r - s) * L.ny; }
      }
      const d = Math.hypot(x, y), lim = A.r - r;
      if (d > lim) { x *= lim / d; y *= lim / d; }
      // fixtures standing on the table (pillars, walls): the mallet goes round them
      for (const o of A.obstacles) {
        if (o.off || !o.solid) continue;
        let cx, cy;
        if (o.kind === 'circle') { cx = o.x; cy = o.y; }
        else {
          const abx = o.bx - o.ax, aby = o.by - o.ay, l2 = abx * abx + aby * aby;
          const t = l2 > 0 ? Math.max(0, Math.min(1, ((x - o.ax) * abx + (y - o.ay) * aby) / l2)) : 0;
          cx = o.ax + abx * t; cy = o.ay + aby * t;
        }
        const dx = x - cx, dy = y - cy, dd = Math.hypot(dx, dy), need = o.r + r;
        if (dd < need) {
          if (dd < 1e-9) { x = cx + need * (cx || 1e-3) / (Math.hypot(cx, cy) || 1); y = cy + need * cy / (Math.hypot(cx, cy) || 1); }
          else { x = cx + dx / dd * need; y = cy + dy / dd * need; }
        }
      }
      if (it > 0 && Math.abs(x - x0) < 1e-9 && Math.abs(y - y0) < 1e-9) break; // settled
    }
    return { x, y };
  };
}

// A seat's own area on a shaped table: G.players[i].area(x, y) is a distance (negative inside).
// The mallet stays wholly inside it (so mallets of neighbouring areas never touch), goes round
// fixtures, and can't jump through one in a frame.
export function areaRegion(G, i) {
  return (x, y, m) => {
    const A = G.arena, r = m.r, area = G.players[i].area;
    ({ x, y } = blockFixtures(A, m, x, y));
    for (let it = 0; it < 6; it++) {
      let moved = false;
      const d = area(x, y) + r;
      if (d > 0) {
        const e = 1e-4, gx = area(x + e, y) - area(x - e, y), gy = area(x, y + e) - area(x, y - e), l = Math.hypot(gx, gy) || 1;
        x -= gx / l * d; y -= gy / l * d; moved = true;
      }
      for (const o of A.obstacles) {
        if (o.off || !o.solid) continue;
        let cx, cy;
        if (o.kind === 'circle') { cx = o.x; cy = o.y; }
        else { const abx = o.bx - o.ax, aby = o.by - o.ay, l2 = abx * abx + aby * aby; const t = l2 > 0 ? Math.max(0, Math.min(1, ((x - o.ax) * abx + (y - o.ay) * aby) / l2)) : 0; cx = o.ax + abx * t; cy = o.ay + aby * t; }
        const dx = x - cx, dy = y - cy, dd = Math.hypot(dx, dy), need = o.r + r;
        if (dd < need && dd > 1e-9) { x = cx + dx / dd * need; y = cy + dy / dd * need; moved = true; }
      }
      if (!moved) break;
    }
    return { x, y };
  };
}

// ---------------------------------------------------------------------------
function feasible(G, x, y, mallets, R) {
  if (puckSDF(G, x, y) > 1e-6) return false;
  for (const m of mallets) if (m.on && Math.hypot(x - m.x, y - m.y) < R(m) - 1e-6) return false;
  return true;
}

function squeezeOut(G, px, py, mallets, R, vx, vy) {
  const cands = [];
  const consider = (x, y) => cands.push({ x, y, d: Math.hypot(x - px, y - py) });
  const N = 128, feas = new Array(N);
  for (const m of mallets) {
    if (!m.on) continue;
    const Rm = R(m);
    if (Math.hypot(px - m.x, py - m.y) > Rm + 0.3) continue;
    const Rs = Rm * (1 + 1e-7) + 1e-9;
    for (let k = 0; k < N; k++) { const a = (k / N) * Math.PI * 2; feas[k] = feasible(G, m.x + Math.cos(a) * Rs, m.y + Math.sin(a) * Rs, mallets, R); }
    for (let k = 0; k < N; k++) {
      if (!feas[k]) continue;
      const a = (k / N) * Math.PI * 2;
      consider(m.x + Math.cos(a) * Rs, m.y + Math.sin(a) * Rs);
      for (const nb of [k - 1, k + 1]) {
        const kk = (nb + N) % N;
        if (feas[kk]) continue;
        let good = a, bad = (nb / N) * Math.PI * 2;
        for (let it = 0; it < 24; it++) { const mid = (good + bad) / 2; if (feasible(G, m.x + Math.cos(mid) * Rs, m.y + Math.sin(mid) * Rs, mallets, R)) good = mid; else bad = mid; }
        consider(m.x + Math.cos(good) * Rs, m.y + Math.sin(good) * Rs);
      }
    }
  }
  { // plain push out of walls and obstacles
    let x = px, y = py;
    for (let it = 0; it < 6; it++) { const d = puckSDF(G, x, y); if (d <= 0) break; const g = grad(G, x, y); x -= g.x * d; y -= g.y * d; }
    if (feasible(G, x, y, mallets, R)) consider(x, y);
  }
  if (!cands.length) {
    for (let rad = 0.005; rad < 2 && !cands.length; rad += 0.005) for (let k = 0; k < 48; k++) {
      const a = (k / 48) * Math.PI * 2, x = px + Math.cos(a) * rad, y = py + Math.sin(a) * rad;
      if (feasible(G, x, y, mallets, R)) consider(x, y);
    }
  }
  if (!cands.length) return { x: px, y: py };
  let best = cands[0];
  for (const c of cands) if (c.d < best.d) best = c;
  const close = cands.filter((c) => c.d < best.d + 0.003);
  if (close.length > 1) {
    const sp = Math.hypot(vx, vy);
    let score = -Infinity;
    for (const c of close) {
      const s = sp > 0.03 ? ((c.x - px) * vx + (c.y - py) * vy) / sp : Math.hypot(c.x, c.y) - Math.hypot(px, py);
      if (s > score + 1e-9) { score = s; best = c; }
    }
  }
  return best;
}

function resolve(G, x, y, mallets, R, vx, vy) {
  let wall = false, wnx = 0, wny = 0;
  const touched = new Set();
  for (let it = 0; it < 6; it++) {
    let moved = false;
    const d = puckSDF(G, x, y);
    if (d > 0) { const g = grad(G, x, y); x -= g.x * d; y -= g.y * d; wall = true; wnx = g.x; wny = g.y; moved = true; }
    for (const m of mallets) {
      if (!m.on) continue;
      const Rm = R(m);
      let dx = x - m.x, dy = y - m.y, dist = Math.hypot(dx, dy);
      if (dist < Rm - 1e-9) {
        if (dist < 1e-9) { dx = 0; dy = 1; dist = 1; }
        x = m.x + dx / dist * Rm; y = m.y + dy / dist * Rm; touched.add(m); moved = true;
      }
    }
    if (!moved) break;
  }
  let fallback = false;
  if (!feasible(G, x, y, mallets, R)) { const p = squeezeOut(G, x, y, mallets, R, vx, vy); x = p.x; y = p.y; fallback = true; }
  return { x, y, wall, wnx, wny, touched, fallback };
}

function sweep(d0x, d0y, ddx, ddy, R) {
  const c = d0x * d0x + d0y * d0y - R * R, b = 2 * (d0x * ddx + d0y * ddy);
  if (c <= 0) return b < 0 ? 0 : -1;
  const a = ddx * ddx + ddy * ddy;
  if (a < 1e-18) return -1;
  const disc = b * b - 4 * a * c;
  if (disc < 0) return -1;
  const t = (-b - Math.sqrt(disc)) / (2 * a);
  return t >= 0 && t <= 1 ? t : -1;
}

// ---------------------------------------------------------------------------
export function makePuck(x, y, extra = {}) {
  return { x, y, vx: 0, vy: 0, active: true, dropT: DROP_TIME, gone: null, id: Math.random(), lastHitBy: -1, ...extra };
}

function substepPuck(G, P, h, a, b, events) {
  const cfg = G.cfg, mallets = G.mallets;
  const R = (m) => cfg.puckRadius + m.r;
  if (P.dropT > 0) {
    P.dropT -= h;
    if (P.dropT <= 0) {
      P.dropT = 0;
      const r = resolve(G, P.x, P.y, mallets.map((m, i) => ({ ...m, x: b[i].x, y: b[i].y })), R, 0, 0);
      P.x = r.x; P.y = r.y; P.vx = 0; P.vy = 0;
      events.push({ type: 'land', puck: P, strength: 1 });
    }
    return;
  }
  const x0 = P.x, y0 = P.y, v = { x: P.vx, y: P.vy };
  // forces (a black hole) and glide
  if (G.force) { const f = G.force(P.x, P.y, P, v.x, v.y); v.x += f.x * h; v.y += f.y * h; }
  const sp = Math.hypot(v.x, v.y);
  if (sp > 0) { const ns = Math.max(0, sp - (cfg.puckFriction + cfg.puckDrag * sp) * h); v.x *= ns / sp; v.y *= ns / sp; }
  const maxV = G.maxSpeed || cfg.puckMaxSpeed;
  cap(v, maxV);
  // sweep against every mallet; take the first contact
  let tHit = 2, hi = -1;
  for (let i = 0; i < mallets.length; i++) {
    if (!mallets[i].on) continue;
    const t = sweep(x0 - a[i].x, y0 - a[i].y, v.x * h - (b[i].x - a[i].x), v.y * h - (b[i].y - a[i].y), R(mallets[i]));
    if (t >= 0 && t < tHit) { tHit = t; hi = i; }
  }
  let x, y;
  const now = mallets.map((m, i) => ({ on: m.on, r: m.r, x: b[i].x, y: b[i].y }));
  if (hi >= 0) {
    const t = tHit;
    const px = x0 + v.x * h * t, py = y0 + v.y * h * t;
    const mx = a[hi].x + (b[hi].x - a[hi].x) * t, my = a[hi].y + (b[hi].y - a[hi].y) * t;
    let nx = px - mx, ny = py - my; const nd = Math.hypot(nx, ny);
    if (nd < 1e-9) { nx = 0; ny = 1; } else { nx /= nd; ny /= nd; }
    const vmx = (b[hi].x - a[hi].x) / h, vmy = (b[hi].y - a[hi].y) / h;
    const svx = vmx * cfg.hitShare, svy = vmy * cfg.hitShare;
    const rvx = v.x - svx, rvy = v.y - svy, vn = rvx * nx + rvy * ny, inx = v.x, iny = v.y;
    if (vn < 0) {
      let e = cfg.malletBounce, grip = cfg.hitGrip;
      const ws = puckSDF(G, px, py);
      if (Math.hypot(vmx, vmy) < 0.5 && ws > -RATTLE_GAP) { const g = grad(G, px, py); if (nx * g.x + ny * g.y > 0.3) e *= RATTLE_DAMP; }
      if (vmx * nx + vmy * ny > 0.05) {
        if (ws > -TRAP_GAP) { const g = grad(G, px, py); if (nx * g.x + ny * g.y > 0.3) { e = 0; grip = 0; } }
        for (let j = 0; j < mallets.length; j++) {
          if (j === hi || !mallets[j].on) continue;
          const o = b[j], od = Math.hypot(o.x - px, o.y - py);
          if (od < R(mallets[j]) + TRAP_GAP && ((o.x - px) * nx + (o.y - py) * ny) / od > 0.3) { e = 0; grip = 0; }
        }
      }
      v.x -= (1 + e) * vn * nx; v.y -= (1 + e) * vn * ny;
      const tx = rvx - vn * nx, ty = rvy - vn * ny;
      v.x -= grip * tx; v.y -= grip * ty;
      cap(v, maxV);
      P.lastHitBy = mallets[hi].owner;
      events.push({ type: 'hit', side: mallets[hi].owner, mallet: hi, strength: -vn, speed: Math.hypot(v.x, v.y), inx, iny, puck: P, x: px, y: py }); // inx, iny: how the puck was going before it
    }
    x = px + v.x * h * (1 - t); y = py + v.y * h * (1 - t);
  } else { x = x0 + v.x * h; y = y0 + v.y * h; }

  const r = resolve(G, x, y, now, R, v.x, v.y);
  x = r.x; y = r.y;
  const anyMallet = r.touched.size > 0;
  if (r.fallback || (r.wall && anyMallet)) {
    v.x = (x - x0) / h; v.y = (y - y0) / h;
    let push = 0;
    for (let i = 0; i < mallets.length; i++) if (mallets[i].on) push = Math.max(push, Math.hypot(b[i].x - a[i].x, b[i].y - a[i].y) / h);
    cap(v, Math.min(maxV, 2.5 * push + 0.15));
  } else {
    if (r.wall) {
      const ob = touchingObstacle(G, x, y);
      const ov = ob ? obstacleVel(ob, x, y) : { x: 0, y: 0 };
      const vn = (v.x - ov.x) * r.wnx + (v.y - ov.y) * r.wny;
      if (vn > 0) {
        let e = ob && ob.bounce !== undefined ? ob.bounce : cfg.railBounce;
        for (let i = 0; i < mallets.length; i++) {
          if (!mallets[i].on) continue;
          const m = b[i], dx = m.x - x, dy = m.y - y, d = Math.hypot(dx, dy);
          if (d < R(mallets[i]) + RATTLE_GAP && d > 1e-9) {
            const vmx = (b[i].x - a[i].x) / h, vmy = (b[i].y - a[i].y) / h;
            const pressing = -(vmx * dx + vmy * dy) / d > 0.05, behind = -(r.wnx * dx + r.wny * dy) / d > 0.3;
            if (behind && pressing && d < R(mallets[i]) + TRAP_GAP) e = 0;
            else if (behind && Math.hypot(vmx, vmy) < 0.5) e = Math.min(e, cfg.railBounce * RATTLE_DAMP);
          }
        }
        v.x -= (1 + e) * vn * r.wnx; v.y -= (1 + e) * vn * r.wny;
        const vt = { x: v.x - (v.x * r.wnx + v.y * r.wny) * r.wnx, y: v.y - (v.x * r.wnx + v.y * r.wny) * r.wny };
        v.x -= vt.x * cfg.railGrip; v.y -= vt.y * cfg.railGrip;
        if (ob && ob.kick) { v.x -= r.wnx * ob.kick; v.y -= r.wny * ob.kick; ob.flash = 1; }
        events.push({ type: ob ? 'bump' : 'rail', strength: vn, obstacle: ob, puck: P, x, y });
      }
    }
    for (const m of r.touched) {
      const i = now.indexOf(m);
      const dx = x - m.x, dy = y - m.y, d = Math.hypot(dx, dy) || 1, nx = dx / d, ny = dy / d;
      const vmx = (b[i].x - a[i].x) / h, vmy = (b[i].y - a[i].y) / h;
      const rel = (v.x - vmx) * nx + (v.y - vmy) * ny;
      if (rel < 0) { v.x -= rel * nx; v.y -= rel * ny; }
    }
    cap(v, maxV);
  }
  P.x = x; P.y = y; P.vx = v.x; P.vy = v.y;

  // goal: the puck's centre is past a goal mouth
  for (const g of G.arena.goals) {
    if (!g.open) continue;
    const ux = x - g.cx, uy = y - g.cy;
    const u = ux * g.nx + uy * g.ny, vv = -ux * g.ny + uy * g.nx;
    if (u > 0 && Math.abs(vv) < g.w / 2) {
      P.active = false;
      P.gone = { x, y, vx: v.x, vy: v.y, t: 0 };
      events.push({ type: 'goal', against: g.owner, goal: g, scorer: P.lastHitBy, puck: P, x, y });
      break;
    }
  }
}

// Put a puck back on a legal spot against the mallets where they are now (b) — for rules
// that move pucks themselves (a rope).
export function settlePuck(G, P, b) {
  const R = (m) => G.cfg.puckRadius + m.r;
  const now = G.mallets.map((m, i) => ({ on: m.on, r: m.r, x: b[i].x, y: b[i].y }));
  const r = resolve(G, P.x, P.y, now, R, P.vx, P.vy);
  P.x = r.x; P.y = r.y;
  if (r.wall) { const vn = P.vx * r.wnx + P.vy * r.wny; if (vn > 0) { P.vx -= vn * r.wnx; P.vy -= vn * r.wny; } }
}

// pucks bounce off each other
function puckPairs(G, events, b) {
  const ps = G.pucks.filter((p) => p.active && p.dropT <= 0);
  const r2 = 2 * G.cfg.puckRadius;
  for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) {
    const A = ps[i], B = ps[j];
    const dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy);
    if (d >= r2 || d < 1e-9) continue;
    const nx = dx / d, ny = dy / d, push = (r2 - d) / 2;
    A.x -= nx * push; A.y -= ny * push; B.x += nx * push; B.y += ny * push;
    const rel = (B.vx - A.vx) * nx + (B.vy - A.vy) * ny;
    if (rel < 0) {
      const j2 = -(1 + 0.9) * rel / 2;
      A.vx -= j2 * nx; A.vy -= j2 * ny; B.vx += j2 * nx; B.vy += j2 * ny;
      const maxV = G.maxSpeed || G.cfg.puckMaxSpeed;
      for (const Q of [A, B]) { const sp = Math.hypot(Q.vx, Q.vy); if (sp > maxV) { Q.vx *= maxV / sp; Q.vy *= maxV / sp; } }
      if (-rel > 0.2) events.push({ type: 'clack', strength: -rel, x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 });
    }
    // a pair shoved into a wall or a mallet: put each back on a legal spot
    settlePuck(G, A, b); settlePuck(G, B, b);
  }
}

// Advance one frame. targets[i] = where mallet i should be at the frame's end.
export function stepArena(G, targets, dt, events) {
  const ms = G.mallets;
  const from = ms.map((m) => ({ x: m.x, y: m.y }));
  const to = targets.map((t, i) => (ms[i].on ? clampMallet(G, ms[i], t.x, t.y) : { x: ms[i].x, y: ms[i].y }));
  if (!(dt > 0)) return;
  if (G.beforeStep) G.beforeStep(dt, events);
  let maxDisp = 0;
  for (let i = 0; i < ms.length; i++) maxDisp = Math.max(maxDisp, Math.hypot(to[i].x - from[i].x, to[i].y - from[i].y));
  const n = Math.min(MAX_SUBSTEPS, Math.max(1, Math.ceil(dt / (G.subDt || MAX_SUB_DT) - 1e-9), Math.ceil(maxDisp / MAX_MALLET_STEP)));
  const h = dt / n;
  for (let i = 0; i < ms.length; i++) { ms[i].vx = (to[i].x - from[i].x) / dt; ms[i].vy = (to[i].y - from[i].y) / dt; }
  const a = ms.map(() => ({ x: 0, y: 0 })), b = ms.map(() => ({ x: 0, y: 0 }));
  for (let k = 0; k < n; k++) {
    const t0 = k / n, t1 = (k + 1) / n;
    for (let i = 0; i < ms.length; i++) {
      a[i].x = from[i].x + (to[i].x - from[i].x) * t0; a[i].y = from[i].y + (to[i].y - from[i].y) * t0;
      b[i].x = from[i].x + (to[i].x - from[i].x) * t1; b[i].y = from[i].y + (to[i].y - from[i].y) * t1;
    }
    if (G.obstacleStep) G.obstacleStep(h);
    for (const P of G.pucks) if (P.active) substepPuck(G, P, h, a, b, events);
    if (G.pucks.length > 1) puckPairs(G, events, b);
    if (G.afterSub) G.afterSub(h, b, events);
  }
  for (let i = 0; i < ms.length; i++) { ms[i].x = to[i].x; ms[i].y = to[i].y; }
  for (const P of G.pucks) if (P.gone) P.gone.t += dt;
  G.t += dt;
}

// Every frame: is every live puck on a legal spot? (for the check)
export function arenaInvariants(G) {
  const cfg = G.cfg;
  for (const P of G.pucks) {
    if (!P.active || P.dropT > 0) continue;
    for (const v of [P.x, P.y, P.vx, P.vy]) if (!Number.isFinite(v)) return 'NaN';
    const s = Math.hypot(P.vx, P.vy), maxV = G.maxSpeed || cfg.puckMaxSpeed;
    if (s > maxV + 1e-6) return `speed ${s.toFixed(2)} over cap`;
    const d = puckSDF(G, P.x, P.y);
    if (d > 2e-4) return `puck ${(d * 1000).toFixed(2)} mm into a wall at (${P.x.toFixed(3)},${P.y.toFixed(3)})`;
    for (const m of G.mallets) {
      if (!m.on) continue;
      const dd = Math.hypot(P.x - m.x, P.y - m.y);
      if (dd < cfg.puckRadius + m.r - 2e-4) return `puck ${((cfg.puckRadius + m.r - dd) * 1000).toFixed(2)} mm inside a mallet`;
    }
  }
  return null;
}
