// Where one can stand and what one can't walk through. Sketch units.
import { clamp, sdPoly, SEA, LAND, ISLE, LOBE, BEACH } from './lib.js';

export class Col {
  constructor() { this.floors = []; this.solids = []; this.grid = new Map(); this.hidden = new Set(); this.fns = []; this.slopes = []; }
  floor(poly, y, id = null) { const xs = poly.map((p) => p[0]), zs = poly.map((p) => p[1]); this.floors.push({ poly, y, id, bb: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)] }); }
  // a floor whose height is a function of the spot (the volcano's path): f(x, z, up) -> the highest height not over `up`, or null
  field(bb, f) { this.floors.push({ bb, f, id: null }); }
  // a slope from a (x, y, z) to b, w wide
  ramp(a, b, w) {
    const dx = b[0] - a[0], dz = b[2] - a[2], l2 = dx * dx + dz * dz || 1e-6, r = w / 2;
    this.field([Math.min(a[0], b[0]) - r, Math.min(a[2], b[2]) - r, Math.max(a[0], b[0]) + r, Math.max(a[2], b[2]) + r], (x, z) => {
      const t = ((x - a[0]) * dx + (z - a[2]) * dz) / l2; if (t < -0.04 || t > 1.04) return null; if (Math.abs((x - a[0]) * dz - (z - a[2]) * dx) / Math.sqrt(l2) > r) return null; return a[1] + (b[1] - a[1]) * clamp(t);
    });
  }
  put(s, x0, z0, x1, z1) { this.solids.push(s); for (let i = Math.floor(x0 / 4); i <= Math.floor(x1 / 4); i++) for (let j = Math.floor(z0 / 4); j <= Math.floor(z1 / 4); j++) { const k = i + ',' + j; let a = this.grid.get(k); if (!a) this.grid.set(k, (a = [])); a.push(s); } }
  circle(x, z, r, y0 = -2, y1 = 60, id = null) { this.put({ c: 1, x, z, r, y0, y1, id }, x - r, z - r, x + r, z + r); }
  box(x, z, w, d, yaw, y0 = -2, y1 = 60, id = null) { const R = Math.hypot(w, d) / 2; this.put({ x, z, hw: w / 2, hd: d / 2, cos: Math.cos(yaw), sin: Math.sin(yaw), y0, y1, id }, x - R, z - R, x + R, z + R); }
  wall(a, b, t = 0.6, y0 = -2, y1 = 60, id = null) { const dx = b[0] - a[0], dz = b[1] - a[1]; this.box((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.hypot(dx, dz), t, -Math.atan2(dz, dx), y0, y1, id); }
  // is there a solid within r of (x, z) for somebody standing at height y
  // slipping: he is on a slope already, what the slope belongs to (f.body) isn't in his way
  hit(x, z, y, r, slipping = false) {
    for (const f of this.fns) if (!(slipping && f.body) && f(x, z, y, r)) return true;
    const lo = y + 0.75, hi = y + 2.4;   // (a step of half a metre is stepped over; a head is 2.4 units up)
    for (let i = Math.floor((x - r) / 4); i <= Math.floor((x + r) / 4); i++) for (let j = Math.floor((z - r) / 4); j <= Math.floor((z + r) / 4); j++) {
      const a = this.grid.get(i + ',' + j); if (!a) continue;
      for (const s of a) {
        if (s.y1 < lo || s.y0 > hi || (s.id && this.hidden.has(s.id))) continue;
        if (s.c) { if (Math.hypot(x - s.x, z - s.z) < s.r + r) return true; continue; }
        const dx = x - s.x, dz = z - s.z, lx = dx * s.cos - dz * s.sin, lz = dx * s.sin + dz * s.cos;
        if (Math.hypot(Math.max(0, Math.abs(lx) - s.hw), Math.max(0, Math.abs(lz) - s.hd)) < r) return true;
      }
    }
    return false;
  }
  // something small at (x, z), exactly at height y (a thrown coin: drops/throw.js): is it in a thing; and how high is the highest thing under it there (null: none). Posts and walls without a height of their own go up for ever
  inside(x, z, y, r) { for (const f of this.fns) if (f(x, z, y - 0.8, r)) return true;   /* (they ask for a man's feet and let him step so high) */ for (const s of this.by(x, z, r)) if (s.y1 > y && s.y0 < y + r) return true; return false; }
  over(x, z, y) { let b = null; for (const s of this.by(x, z, 0)) if (s.y1 <= y && (b === null || s.y1 > b)) b = s.y1; return b; }
  *by(x, z, r) { const seen = r ? new Set() : null; for (let i = Math.floor((x - r) / 4); i <= Math.floor((x + r) / 4); i++) for (let j = Math.floor((z - r) / 4); j <= Math.floor((z + r) / 4); j++) for (const s of this.grid.get(i + ',' + j) || []) { if (s.id && this.hidden.has(s.id)) continue; if (seen) { if (seen.has(s)) continue; seen.add(s); } const dx = x - s.x, dz = z - s.z; if (s.c ? Math.hypot(dx, dz) < s.r + r : Math.hypot(Math.max(0, Math.abs(dx * s.cos - dz * s.sin) - s.hw), Math.max(0, Math.abs(dx * s.sin + dz * s.cos) - s.hd)) <= r) yield s; } }
  // { y, wet } what one stands on coming from height y, or null
  ground(x, z, y) {
    const wet = y < SEA + 0.35, up = y + (wet ? 1.12 : 0.85); let best = null;   // (out of the water a beach is low enough, the quay isn't)
    for (const f of this.floors) {
      if (x < f.bb[0] || x > f.bb[2] || z < f.bb[1] || z > f.bb[3]) continue;
      let h;
      if (f.f) h = f.f(x, z, up); else { if (sdPoly(f.poly, x, z) > 0) continue; h = f.y; }
      if (h == null || h > up) continue;
      if (best == null || h > best) best = h;
    }
    // the skin of something too steep to stand on, for whoever comes down on it: { y, slide: [dx, dz] the way down } (beside ground as high as that one stands on the ground)
    for (const f of this.slopes) { const q = f(x, z, y); if (q && (best == null || q.y > best + 0.16)) return { y: q.y, wet: false, slide: q.slide }; }
    if (best != null && best > SEA + 0.1) return { y: best, wet: false };
    // the sea, where there is no land
    if (Math.hypot(x + 2, z - 27) < 80 && sdPoly(LAND, x, z) > -0.3 && sdPoly(ISLE, x, z) > -0.3 && sdPoly(LOBE, x, z) > -0.3 && sdPoly(BEACH, x, z) > -0.3 && y < 2.2) return { y: SEA, wet: true };
    return best != null ? { y: best, wet: false } : null;
  }
}
