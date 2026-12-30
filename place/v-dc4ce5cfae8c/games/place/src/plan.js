// The house as numbers: rooms hung on each other's doors, their walls, floors, what is in the way, what can be seen from where.
// Pure (no three.js, no page): the check walks through it in Node. How a room says all this: README.md.
//
// A room's own frame: metres, y up, n = -z, s = +z, e = +x, w = -x. The map turns rooms by quarter turns, so every number here stays a box.

export const WALL = 0.2;            // how thick a wall is: two rooms' floors are this far apart at a door
export const BODY = 0.24;           // a person's radius
export const EYE = { out: 0.13, down: 0.1, near: 0.1 };   // m: how far before his middle his eyes are, how much further when he looks straight down, how near they may come to anything (the camera cuts at 0.045, its picture's corners at 0.075)
const PI = Math.PI, FACE = { s: 0, e: PI / 2, n: PI, w: -PI / 2 };
export const wrap = (a) => { a = (a + PI) % (2 * PI); return (a < 0 ? a + 2 * PI : a) - PI; };
const eq = (a, b) => Math.abs(a - b) < 1e-6;

// map: [{ id?, room, on: 'arcade.wc', by: 'in', ...own words for the room }], rooms: name -> its index.js default. The first line stands at 0 0.
export function planHouse(map, rooms) {
  const R = new Map(), H = { rooms: R, uses: [], errors: [] };
  for (const line of map) {
    const def = rooms[line.room], id = line.id || line.room, S = def.shape;
    const r = { id, room: line.room, line, def, S, x: 0, y: 0, z: 0, q: 0, yaw: 0, doors: {}, floors: [], walls: [], solids: [], rounds: [], lights: [], fences: [], height: S.height || 2.5 };   // (a door with `bricked` is a plain wall until something hangs there: closed())
    if (line.at) [r.x, r.y, r.z] = line.at;   // (hangs on no door: far off, by itself)
    if (line.on) {
      const [aid, an] = line.on.split('.'), A = R.get(aid), a = A && A.doors[an], b = S.doors[line.by || 'in'];
      if (!a || !b) { H.errors.push(`${id}: no door ${line.on} or ${line.by || 'in'}`); continue; }
      if (a.to) { H.errors.push(`${id}: ${line.on} is taken by ${a.to}`); continue; }
      r.q = ((Math.round((a.yaw + PI - FACE[b.face]) / (PI / 2)) % 4) + 4) % 4; r.yaw = r.q * PI / 2;
      const p = turn(r, b.at[0], b.at[1]); r.x = a.x + Math.sin(a.yaw) * WALL - p[0]; r.z = a.z + Math.cos(a.yaw) * WALL - p[1]; r.y = a.y - (b.y ?? floorIn(S, b.at[0], b.at[1]) ?? 0);
      a.to = id; a.toDoor = line.by || 'in'; if (b.kind === 'open') a.kind = 'open';   // (a way with nothing in it, as the casino's: the door it hangs on stands open too)
    }
    for (const f of S.floor) { const [x0, z0, x1, z1] = box(r, f.r); const o = { ...f, r: [x0, z0, x1, z1], y: r.y + (f.y || 0), y1: r.y + (f.y1 ?? f.y ?? 0), top: r.y + (f.top ?? (f.y || 0) + r.height) }; if (f.basin) { const p = out(r, (f.r[0] + f.r[2]) / 2, (f.r[1] + f.r[3]) / 2); o.basin = { x: p[0], z: p[1], y: r.y, L: f.basin }; } if (f.along) { const d = turnDir(r, f.along === 'x' ? 1 : 0, f.along === 'z' ? 1 : 0); o.along = Math.abs(d[0]) > 0.5 ? 'x' : 'z'; if ((o.along === 'x' ? d[0] : d[1]) < 0) { const t = o.y; o.y = o.y1; o.y1 = t; } } r.floors.push(o); }
    for (const n in S.doors) { const d = S.doors[n], p = out(r, d.at[0], d.at[1]); r.doors[n] = { name: n, room: id, ...d, x: p[0], z: p[1], y: r.y + (d.y ?? floorIn(S, d.at[0], d.at[1]) ?? 0), yaw: wrap(FACE[d.face] + r.yaw), w: d.w || 1, h: d.h || 2.05, kind: d.kind || 'door', to: null }; }
    if (line.on) { const [aid, an] = line.on.split('.'), d = r.doors[line.by || 'in']; d.to = aid; d.toDoor = an; }
    for (const s of S.solids || []) { const b = box(r, s); r.solids.push(Object.assign([...b, r.y + (s[4] ?? 2.5), r.y + (s[5] ?? 0)], { shut: s[6], id: s[7] })); }
    r.bends = (S.bends || []).map(([x, z, nx, nz, more, eye]) => { const q = out(r, x, z), n = turnDir(r, nx, nz); return [q[0], q[1], n[0], n[1], more, eye]; });
    r.apart = (S.apart || []).map((b) => box(r, b));   // (where no guest walks or stands: something swings there)
    r.dark = S.dark ? box(r, S.dark) : null;   // (a piece of the room where no light comes: people go dark there too)
    r.fences = (S.fences || []).map(([x0, z0, x1, z1, nx, nz, both, top]) => { const a = out(r, x0, z0), b = out(r, x1, z1), n = turnDir(r, nx, nz); return [a[0], a[1], b[0], b[1], n[0], n[1], both, r.y + (top ?? 99)]; });
    for (const s of S.rounds || []) { const p = out(r, s[0], s[1]); r.rounds.push([p[0], p[1], s[2], r.y + (s[3] ?? 1)]); }
    for (const l of def.lights ? (typeof def.lights === 'function' ? def.lights(line) : def.lights) : []) { const p = out(r, l.at[0], l.at[2]); r.lights.push({ ...l, x: p[0], y: r.y + l.at[1], z: p[1] }); }
    const us = typeof def.uses === 'function' ? def.uses(line) : def.uses || {};
    for (const n in us) { const u = us[n], p = out(r, u.stand[0], u.stand[1]), a = out(r, u.at[0], u.at[2]); H.uses.push({ ...u, id: `${id}/${n}`, name: n, room: id, table: u.table ? `${id}/${u.table}` : undefined, x: p[0], z: p[1], y: r.y + (u.stand[2] || 0), yaw: wrap((u.yaw || 0) + r.yaw), ax: a[0], ay: r.y + u.at[1], az: a[1], size: u.size || 0.5 }); }
    R.set(id, r);
  }
  H.uses = H.uses.filter((u) => !(u.shut && R.get(u.room).doors[u.shut].to) && !(u.leads && !R.get(u.room).doors[u.leads].to));   // (what can only be done at a door that leads nowhere)
  for (const r of R.values()) { r.solids = r.solids.filter((s) => !(s.shut && r.doors[s.shut].to)); r.walls = walls(r); }   // (and what stands before such a door only until it opens)
  return H;
}
export const closed = (d) => !!(d && d.bricked && !d.to);
export const turn = (r, x, z) => { const c = [1, 0, -1, 0][r.q], s = [0, 1, 0, -1][r.q]; return [x * c + z * s, -x * s + z * c]; };
const turnDir = turn;
export const out = (r, x, z) => { const p = turn(r, x, z); return [r.x + p[0], r.z + p[1]]; };
export const into = (r, X, Z) => { const dx = X - r.x, dz = Z - r.z, c = [1, 0, -1, 0][r.q], s = [0, 1, 0, -1][r.q]; return [dx * c - dz * s, dx * s + dz * c]; };
const box = (r, b) => { const p = out(r, b[0], b[1]), q = out(r, b[2], b[3]); return [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1])]; };
function floorIn(S, x, z) { for (const f of S.floor) if (x >= f.r[0] - 1e-6 && x <= f.r[2] + 1e-6 && z >= f.r[1] - 1e-6 && z <= f.r[3] + 1e-6) return heightOn(f, x, z, false); return null; }
export const inDark = (r, x, z) => !!(r && r.dark && x > r.dark[0] && x < r.dark[2] && z > r.dark[1] && z < r.dark[3]);
// a floor's height at a spot: flat, or steps (along x or z from y to y1): smooth for eyes and bodies, real steps for feet
export function heightOn(f, x, z, stepped) {
  if (f.basin) { const B = f.basin, d = Math.hypot(x - B.x, z - B.z); let h = 0; for (const [q, v] of B.L) { if (stepped) { if (d < q) h = v; } else h += (v - h) * Math.min(1, Math.max(0, (q + 0.12 - d) / 0.24)); } return B.y + h; }   // (round steps going down to a middle: [[how far out, how high within it], ...])
  const y = f.y || 0; if (f.y1 == null || eq(f.y1, y)) return y;
  const k = f.along === 'x' ? 0 : 1, a = f.r[k], b = f.r[k + 2]; let t = Math.min(1, Math.max(0, ((k ? z : x) - a) / (b - a)));
  if (stepped && f.steps) { const n = f.steps, up = f.y1 > y; t = up ? Math.min(n, Math.floor(t * n) + 1) / n : Math.min(n, Math.ceil(t * n) - 1) / n; if (up ? t > 1 : t < 0) t = up ? 1 : 0; if (!up) t = Math.max(0, t); }
  return y + (f.y1 - y) * t;
}

// the outline of the room's floors, cut open at its doors: [{ x0, z0, x1, z1, nx, nz (into the room), y, top }]
function walls(r) {
  const xs = new Set(), zs = new Set(); for (const f of r.floors) { xs.add(f.r[0]); xs.add(f.r[2]); zs.add(f.r[1]); zs.add(f.r[3]); }
  const X = uniq([...xs]), Z = uniq([...zs]), at = (x, z) => r.floors.find((f) => x > f.r[0] && x < f.r[2] && z > f.r[1] && z < f.r[3]) || null, segs = [];
  const edge = (a0, a1, c, dir, inn, f) => { // dir 'x': the wall runs along x at z = c; inn: +1 / -1 the side the room is on
    let parts = [[a0, a1, null]];
    for (const n in r.doors) { const d = r.doors[n], runs = Math.abs(Math.sin(d.yaw)) > 0.5 ? 'z' : 'x'; if (runs !== dir || Math.abs((dir === 'x' ? d.z : d.x) - c) > 0.02) continue; const m = dir === 'x' ? d.x : d.z, h0 = m - d.w / 2, h1 = m + d.w / 2; parts = parts.flatMap((p) => p[2] || h1 <= p[0] || h0 >= p[1] ? [p] : [[p[0], h0, null], [Math.max(h0, p[0]), Math.min(h1, p[1]), d], [h1, p[1], null]].filter((q) => q[1] - q[0] > 1e-4)); }
    for (const [s, e, d] of parts) segs.push(dir === 'x' ? { x0: s, x1: e, z0: c, z1: c, nx: 0, nz: inn, f, door: d } : { x0: c, x1: c, z0: s, z1: e, nx: inn, nz: 0, f, door: d });
  };
  for (let i = 0; i < X.length - 1; i++) for (let j = 0; j < Z.length - 1; j++) {
    const mx = (X[i] + X[i + 1]) / 2, mz = (Z[j] + Z[j + 1]) / 2, f = at(mx, mz); if (!f) continue;
    if (!at(mx, Z[j] - 0.01)) edge(X[i], X[i + 1], Z[j], 'x', 1, f); if (!at(mx, Z[j + 1] + 0.01)) edge(X[i], X[i + 1], Z[j + 1], 'x', -1, f);
    if (!at(X[i] - 0.01, mz)) edge(Z[j], Z[j + 1], X[i], 'z', 1, f); if (!at(X[i + 1] + 0.01, mz)) edge(Z[j], Z[j + 1], X[i + 1], 'z', -1, f);
  }
  return segs;
}
const uniq = (a) => { a.sort((p, q) => p - q); return a.filter((v, i) => !i || v - a[i - 1] > 1e-5); };

// which room a spot is in (a door's thickness belongs to the room whose door it is), or null
export function roomAt(H, x, z, hint) {
  if (hint) { const r = H.rooms.get(hint); if (r && inRoom(r, x, z)) return r; }
  for (const r of H.rooms.values()) if (inRoom(r, x, z)) return r;
  return null;
}
const inRoom = (r, x, z) => { for (const f of r.floors) if (x >= f.r[0] && x <= f.r[2] && z >= f.r[1] && z <= f.r[3]) return true; for (const n in r.doors) { const d = r.doors[n]; if (!d.to) continue; const s = Math.sin(d.yaw), c = Math.cos(d.yaw), u = (x - d.x) * s + (z - d.z) * c, v = (x - d.x) * c - (z - d.z) * s; if (u >= 0 && u <= WALL / 2 + 1e-6 && Math.abs(v) <= d.w / 2) return true; } return false; };
export function floorAt(H, x, z, stepped = false, hint = null) {
  const r = roomAt(H, x, z, hint); if (!r) return null;
  for (const f of r.floors) if (x >= f.r[0] && x <= f.r[2] && z >= f.r[1] && z <= f.r[3]) return heightOn(f, x, z, stepped);
  for (const n in r.doors) { const d = r.doors[n]; if (d.to && Math.hypot(x - d.x, z - d.z) < d.w) return d.y; }
  return r.y;
}

// the height over his head at a spot: the ceiling there, or the lintel of a doorway he stands in or under (r: how far his head reaches). A curtain or a leaf hangs under it: he comes through, but he doesn't jump through
export function roofAt(H, x, z, hint = null, r = 0.16) {
  const R = roomAt(H, x, z, hint); if (!R) return Infinity; let top = R.y + R.height; for (const f of R.floors) if (x >= f.r[0] && x <= f.r[2] && z >= f.r[1] && z <= f.r[3]) { top = f.top; break; }
  for (const n in R.doors) { const d = R.doors[n]; if (!d.to) continue; const s = Math.sin(d.yaw), c = Math.cos(d.yaw), u = (x - d.x) * s + (z - d.z) * c, v = (x - d.x) * c - (z - d.z) * s; if (u > -r && u < WALL + r && Math.abs(v) < d.w / 2 + 0.02) top = Math.min(top, d.y + d.h); }
  return top;
}

// a person's circle pushed out of walls, furniture and shut doors. shut(door) -> true: that door is in the way. Changes p, says what it touched
// eye: p is not his feet but his eyes, this high: what ends under them or begins over them is not in their way
export function push(H, p, rad = BODY, shut = null, eye = null) {
  let hit = null;
  for (let it = 0; it < 6; it++) {   // (between a thing and a wall where he doesn't fit, the wall has the last word)
    let moved = false;
    for (const r of H.rooms.values()) {
      if (!near(r, p, 1.2)) continue;
      for (const w of r.walls) {
        if (w.door && w.door.to && !(shut && shut(w.door))) { // an open door: its two cheeks through the wall
          const d = w.door, s = Math.sin(d.yaw), c = Math.cos(d.yaw), v = (p.x - d.x) * c - (p.z - d.z) * s, u = (p.x - d.x) * s + (p.z - d.z) * c, k = d.w / 2 - rad;
          if (u > -0.001 && u < WALL + 0.001 && Math.abs(v) < d.w / 2 + 0.12 && Math.abs(v) > k) { const t = (Math.sign(v) * k - v); p.x += c * t; p.z -= s * t; moved = true; hit = hit || w; }
          continue;
        }
        const cx = Math.min(w.x1, Math.max(w.x0, p.x)), cz = Math.min(w.z1, Math.max(w.z0, p.z)), dx = p.x - cx, dz = p.z - cz, side = dx * w.nx + dz * w.nz, d = Math.hypot(dx, dz);
        if (d >= rad || side < -rad) continue;
        const flat = w.nx ? cz === p.z : cx === p.x;
        if (flat) { const t = rad - side; if (t > 1e-6) { p.x += w.nx * t; p.z += w.nz * t; moved = true; hit = w; } }
        else if (d > 1e-6 && side >= 0) { p.x += dx / d * (rad - d); p.z += dz / d * (rad - d); moved = true; hit = w; }
      }
      // fences: straight pieces that stand any way (a cave's wall, a slanted table): [x0, z0, x1, z1, nx, nz (its good side), both sides, top]
      if (it < 5) for (const f of r.fences) {
        if ((f[0] < f[2] ? f[0] : f[2]) - rad > p.x || (f[0] > f[2] ? f[0] : f[2]) + rad < p.x || (f[1] < f[3] ? f[1] : f[3]) - rad > p.z || (f[1] > f[3] ? f[1] : f[3]) + rad < p.z) continue; if (eye != null && f[7] < eye - rad) continue; const dx = f[2] - f[0], dz = f[3] - f[1], t = ((p.x - f[0]) * dx + (p.z - f[1]) * dz) / (dx * dx + dz * dz || 1), u = t < 0 ? 0 : t > 1 ? 1 : t, ex = p.x - f[0] - dx * u, ez = p.z - f[1] - dz * u, d = Math.hypot(ex, ez);
        if (d >= rad) continue; const k = f[6] && ex * f[4] + ez * f[5] < 0 ? -1 : 1, side = (ex * f[4] + ez * f[5]) * k;
        if (u === t) { p.x += f[4] * k * (rad - side); p.z += f[5] * k * (rad - side); } else { if (side < 0 || d < 1e-6) continue; p.x += ex / d * (rad - d); p.z += ez / d * (rad - d); }
        moved = true; hit = f;
      }
      for (const b of r.bends) { if (!within(r, p)) break; const d = (p.x - b[0]) * b[2] + (p.z - b[1]) * b[3], t = (eye == null ? rad + b[4] : b[5]) - d; if (t > 1e-6) { p.x += b[2] * t; p.z += b[3] * t; moved = true; hit = b; } }   // (a wall that is bent: straight pieces one after another, every one of them leaves the whole room on its good side)
      if (it > 3) continue; for (const L of r.blocks ? [r.solids, r.blocks] : [r.solids]) for (const s of L) { if (s.off) continue;   // (blocks: what stands in the way only for a while; off: not now. rooms/arcade/vault.js)
        if (eye != null && (s[4] < eye - rad || s[5] > eye + rad)) continue; const cx = Math.min(s[2], Math.max(s[0], p.x)), cz = Math.min(s[3], Math.max(s[1], p.z)); let dx = p.x - cx, dz = p.z - cz; const d = Math.hypot(dx, dz);
        if (d >= rad) continue;
        if (d > 1e-6) { p.x += dx / d * (rad - d); p.z += dz / d * (rad - d); }
        else { const a = [p.x - s[0], s[2] - p.x, p.z - s[1], s[3] - p.z], m = a.indexOf(Math.min(...a)); if (m === 0) p.x = s[0] - rad; else if (m === 1) p.x = s[2] + rad; else if (m === 2) p.z = s[1] - rad; else p.z = s[3] + rad; }
        moved = true; hit = s;
      }
      for (const L of r.swing ? [r.rounds, r.swing] : [r.rounds]) for (const s of L) { /* swing: posts of something that moves, rooms/arcade/gore.js */ if (eye != null && s[3] < eye - rad) continue; const dx = p.x - s[0], dz = p.z - s[1], d = Math.hypot(dx, dz) || 1e-6, m = s[2] + rad; if (d < m) { p.x += dx / d * (m - d); p.z += dz / d * (m - d); moved = true; hit = s; } }
    }
    if (!moved) break;
  }
  return hit;
}
const within = (r, p) => near(r, p, 0.12);
const near = (r, p, m) => { const b = r.bound || (r.bound = r.floors.reduce((a, f) => [Math.min(a[0], f.r[0]), Math.min(a[1], f.r[1]), Math.max(a[2], f.r[2]), Math.max(a[3], f.r[3])], [1e9, 1e9, -1e9, -1e9])); return p.x > b[0] - m && p.x < b[2] + m && p.z > b[1] - m && p.z < b[3] + m; };

// half the picture's width as an angle round the eye, on the floor plan (what `seen` wants). Looking down or up the picture's corners reach far wider than its middle, up to all round
// (his 22 Dec 22:58: looking down, the stairs went black while their doorway was still in the picture). fov in degrees, roll: the head tipped to a side
export function halfView(fov, aspect, pitch = 0, roll = 0, more = 1.06) {
  const t = Math.tan(fov * PI / 360) * more, h = t * aspect, cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll); let m = 0;
  for (const a of [-1, 1]) for (const b of [-1, 1]) { const x = a * h * cr - b * t * sr, y = a * h * sr + b * t * cr, f = cp - y * sp; if (f <= 0.02) return PI; m = Math.max(m, Math.atan2(Math.abs(x), f)); }
  return Math.min(PI, m + 0.03);
}
// the rooms that can be seen from a spot looking along yaw, half the picture's width = half (radians): through open doors only. open(door) -> 0..1
export function seen(H, x, z, yaw, half, open, start) {
  const got = new Map(), from = start || roomAt(H, x, z); if (!from) return got;
  const go = (r, lo, hi, depth, cameBy) => {
    const g = got.get(r.id); if (g) { g[0] = Math.min(g[0], lo); g[1] = Math.max(g[1], hi); } else got.set(r.id, [lo, hi]);
    if (depth > 5) return;
    for (const n in r.doors) {
      const d = r.doors[n]; if (!d.to || n === cameBy || open(d) < 0.02) continue;
      const s = Math.sin(d.yaw), c = Math.cos(d.yaw), u = (d.x - x) * s + (d.z - z) * c;           // how far the door's plane is, outward
      let a0, a1, two = false;
      if (u < 0.35 && Math.hypot(d.x - x, d.z - z) < d.w) { a0 = lo; a1 = hi; }                       // (standing in it)
      else if (u <= 0) continue;
      else { const A = wrap(Math.atan2(d.x + c * d.w / 2 - x, d.z - s * d.w / 2 - z) - yaw), B = wrap(Math.atan2(d.x - c * d.w / 2 - x, d.z + s * d.w / 2 - z) - yaw); a0 = Math.min(A, B); a1 = Math.max(A, B); two = a1 - a0 > PI; }
      for (const [p, q] of two ? [[a1, PI], [-PI, a0]] : [[a0, a1]]) { const l = Math.max(lo, p), h = Math.min(hi, q); if (l < h) go(H.rooms.get(d.to), l, h, depth + 1, d.toDoor); }   // (two: the door right behind his back)
    }
  };
  go(from, -half, half, 0, null); return got;
}
// how many doors away each room is
export function hops(H, id) { const o = new Map([[id, 0]]), q = [id]; while (q.length) { const r = H.rooms.get(q.shift()); for (const n in r.doors) { const t = r.doors[n].to; if (t && !o.has(t)) { o.set(t, o.get(r.id) + 1); q.push(t); } } } return o; }

// what he can use: the nearest thing in reach that he faces. Returns the use, or null
export function facing(H, x, z, y, yaw, pitch, reach = 1.9, ok = null) {
  const cp = Math.cos(pitch), fx = Math.sin(yaw) * cp, fy = Math.sin(pitch), fz = Math.cos(yaw) * cp; let best = null, bs = 1e9;
  for (const u of H.uses) {
    if (u.when && !(ok && ok(u))) continue;   // (only while its room says so: a shelf of an open fridge)
    const dx = u.ax - x, dy = u.ay - y, dz = u.az - z, d = Math.hypot(dx, dz); if (d > (u.reach || reach)) continue;
    const along = dx * fx + dy * fy + dz * fz; if (along < 0.05) continue;
    const off = Math.hypot(dx - fx * along, dy - fy * along, dz - fz * along); let k = off / u.size; if (k > 1) continue;
    if (u.flat) { const s = Math.sin(u.yaw), c = Math.cos(u.yaw), t = (dx * s + dz * c) / Math.max(1e-6, fx * s + fz * c), a = Math.abs((fx * t - dx) * c - (fz * t - dz) * s) / (u.flat[0] / 2), b = Math.abs(fy * t - dy) / (u.flat[1] / 2); if (t < 0 || a > 1.35 || b > 1.35) continue; k = Math.max(a, b) * 0.5; }   // (a button on a panel: where the look meets the panel, its own width and height)
    const s = k + d * 0.25; if (s < bs) { bs = s; best = u; }
  }
  return best;
}
