// OVERWOUND, the rules and the physics. No picture in here: it runs the same in Node and in the page.
// One idea carries it: a flipper press is also the table's move. Nothing on the table steps unless he presses.
import { ROOMS, KINDS, buildWave, UPGRADES } from './rooms.js';
export const HW = 14, TOP = 32, R = 0.55, G = 34, DT = 1 / 600;
export const NC = 13, NR = 10, X0 = -12, Y0 = 11;
export const FL = { px: 5.4, py: 4.1, len: 4.7, r0: 0.5, r1: 0.32, rest: -28 * Math.PI / 180, up: 28 * Math.PI / 180, wUp: 30, wDown: 16 };
export const rush = (w) => w >= 10 ? 2 : w >= 5 ? 3 : 0; // every which mark of the clock is a double hop
export const HEAT = 1;                // a flipped ball glows: it breaks toys until it hits a wall. His bar winds it up again, a bumper by one
export const HOT = 13;                 // slower than this the ball only nudges a toy
export const BAR = { len: 5.2, r: 0.3, minY: 8.4, maxY: 30, maxX: 12.4 };
export const HAMMER = { n: 12, r: 3.3, fall: 0.24 };
export const cx = (c) => X0 + 2 * c, cy = (r) => Y0 + 2 * r;
const idx = (c, r) => r * NC + c, inGrid = (c, r) => c >= 0 && c < NC && r >= 0 && r < NR;
const DIRS = [[0, -1], [-1, 0], [1, 0], [0, 1]];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export function rng(seed) { let s = (seed >>> 0) || 1; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

function seg(x1, y1, x2, y2, o = {}) {
  const r = o.r ?? 0.2; return { x1, y1, x2, y2, r, e: o.e ?? 0.5, k: o.k || 'wall', id: o.id, dx: x2 - x1, dy: y2 - y1, l2: (x2 - x1) ** 2 + (y2 - y1) ** 2 || 1e-9,
    ax: Math.min(x1, x2) - r - R - 0.02, bx: Math.max(x1, x2) + r + R + 0.02, ay: Math.min(y1, y2) - r - R - 0.02, by: Math.max(y1, y2) + r + R + 0.02 };
}
export const OUTLINE = (() => {
  const s = []; const A = 6;
  for (const d of [-1, 1]) {
    s.push(seg(d * HW, 11, d * HW, TOP - A, { e: 0.55 })); s.push(seg(d * HW, 11, d * (FL.px + 0.1), FL.py + 0.33, { e: 0.35 }));
    s.push(seg(d * (FL.px + 0.1), FL.py + 0.2, d * (FL.px + 0.1), -4, { e: 0.3 }));
    for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI / 2, b = (i + 1) / 7 * Math.PI / 2; s.push(seg(d * (HW - A + A * Math.cos(a)), TOP - A + A * Math.sin(a), d * (HW - A + A * Math.cos(b)), TOP - A + A * Math.sin(b), { e: 0.62 })); }
  }
  s.push(seg(-(HW - A), TOP, HW - A, TOP, { e: 0.55 })); return s;
})();
export const KEYS = [{ x: -13.7, y: 19 }, { x: 13.7, y: 19 }];

export class Sim {
  constructor(seed = 1, opts = {}) { this.seed = seed; this.opts = opts; this.rand = rng(seed); this.ev = []; this.reset(); }
  emit(t, o = {}) { o.t = t; this.ev.push(o); if (this.ev.length > 400) this.ev.splice(0, 200); }
  reset() {
    this.time = 0; this.acc = 0; this.score = 0; this.over = false; this.ticks = 0; this.phase = 0; this.wave = this.opts.wave || 0; this.uid = 1;
    this.nest = 4; this.loose = []; this.toys = []; this.fly = []; this.bricks = []; this.scorch = []; this.trail = []; this.trailOn = false; this.trailPts = [];
    this.guard = 0; this.up = {}; this.choice = null; this.state = 'play'; this.wait = 0; this.keyLit = [0, 0];
    this.flipKills = 0; this.wind = 4; this.strike = null; this.lastSide = 0; this.stats = this.newStats(); this.total = { kills: 0, stolen: 0, drained: 0, saved: 0, bestFlip: 0, returned: 0, byCause: {}, met: {} };
    this.bar = { x: 0, y: 18, a: Math.PI / 4, flat: false, inv: 1, tilt: Math.PI / 4, side: 1 }; this.barTo = { x: 0, y: 18 }; this.glueHeld = false; this.glueReady = true;
    this.fl = [-1, 1].map((s) => ({ s, ang: FL.rest, down: false, moving: 0, fired: false, ign: 0 }));
    this.order = this.opts.wave ? ROOMS.map((_, i) => i) : [0, ...this.shuffle([1, 2, 3]), ...this.shuffle([4, 5, 6, 7])]; // the first room is always the same, the rest come in a new order each game
    this.ball = null; this.side = this.rand() < 0.5 ? 1 : -1; this.spread = false;
    this.startWave(true); this.newBall(true);
  }
  shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  newStats() { return { direct: 0, bank: 0, chain: 0, hammer: 0, bounce: 0, unwind: 0, flips: 0 }; }
  get roomNo() { return Math.floor(this.wave / 3); }
  startWave(first) {
    const rn = this.roomNo; this.room = ROOMS[this.order[rn % ROOMS.length]]; this.waveIn = this.wave % 3; this.lastStats = this.stats;
    if (this.waveIn === 0 || first) { this.walls = {}; this.block = {}; this.bricks = []; this.scorch = []; this.loose = []; }
    const w = buildWave(this.wave, this.stats, this.rand); this.learn = first ? null : w.learn; this.spread = !!w.spread;
    this.queue = w.list.slice(0, 2).concat(this.shuffle(w.list.slice(2))); this.gap = w.gap; this.sinceSpawn = 0; this.waveSize = w.list.length; this.killsAt = this.total.kills; if (this.waveIn === 0) { this.extra = false; this.stolenAt = this.total.stolen; } this.stats = this.newStats();
    this.toys = []; this.fly = []; this.state = 'play'; this.holeTurn = Math.floor(this.rand() * 3); const pp = [...this.room.pre.slice(0, 1), ...this.shuffle(this.room.pre.slice(1))];
    const pre = Math.min(w.pre, this.queue.length);
    for (let i = 0; i < pre; i++) {
      const [c, r] = pp[i % pp.length];
      if (!this.toyAt(c, r) && !this.blocked(this.phase)[idx(c, r)]) this.addToy(this.queue.shift(), c, r); 
    }
    this.emit('wave', { wave: this.wave, room: this.room.name, first: this.waveIn === 0, learn: this.learn, theme: w.theme });
    this.spawnNext(); this.plan();
  }
  addToy(kind, c, r) {
    const k = KINDS[kind]; const t = { id: this.uid++, kind, c, r, x: cx(c), y: cy(r), fx: cx(c), fy: cy(r), hop: 1, hits: k.hits || 1, carry: 0, hist: [], age: this.uid % 2, load: 0, open: 0, wob: 0, next: [], up: true };
    this.toys.push(t); this.total.met[kind] ??= this.time; this.emit('spawn', { toy: t }); return t;
  }
  toyAt(c, r) { for (const t of this.toys) if (t.c === c && t.r === r) return t; return null; }
  spawnNext() { if (!this.queue.length) { this.peek = null; return; } const h = this.room.holes; this.peek = { hole: h[this.holeTurn % h.length], kind: this.queue[0] }; }

  // ---- the table's shape for a given number of clicks
  wallsAt(phase) {
    if (this.state === 'choice') return OUTLINE; // the furniture is folded away while he picks
    const p = ((phase % 8) + 8) % 8; if (this.walls[p]) return this.walls[p];
    const s = OUTLINE.slice(); const rm = this.room;
    for (const w of rm.walls || []) s.push(seg(...w, { e: 0.6, k: 'fix' }));
    (rm.switches || []).forEach((w, i) => { const a = ((p + (w.p || 0)) % 2 ? 1 : -1) * (w.a ?? 45) * Math.PI / 180, l = w.l / 2; s.push(seg(w.x - Math.cos(a) * l, w.y - Math.sin(a) * l, w.x + Math.cos(a) * l, w.y + Math.sin(a) * l, { r: 0.28, e: 0.85, k: 'switch', id: i })); });
    (rm.turns || []).forEach((w, i) => { const a = (22.5 + (w.d || 1) * 45 * p) * Math.PI / 180, l = w.l / 2; s.push(seg(w.x - Math.cos(a) * l, w.y - Math.sin(a) * l, w.x + Math.cos(a) * l, w.y + Math.sin(a) * l, { r: 0.3, e: 0.8, k: 'turn', id: i })); });
    return this.walls[p] = s;
  }
  blocked(phase) {
    const p = ((phase % 8) + 8) % 8; if (this.block[p]) return this.block[p];
    const b = new Uint8Array(NC * NR), ws = this.wallsAt(p);
    const near = (x, y, d) => { for (const w of ws) if (dseg(w, x, y) < d + w.r) return true; for (const q of this.room.posts || []) if (Math.hypot(q.x - x, q.y - y) < q.r + d) return true; return false; };
    for (let r = 0; r < NR; r++) for (let c = 0; c < NC; c++) if (near(cx(c), cy(r), 0.45)) b[idx(c, r)] = 1;
    const n = this.room.nest; b[idx(n[0], n[1])] = 0; for (const h of this.room.holes) b[idx(h[0], h[1])] = 0;
    // a wall between two cells: bit 1 left/right, bit 2 up
    const e = new Uint8Array(NC * NR * 2);
    for (let r = 0; r < NR; r++) for (let c = 0; c < NC; c++) { if (near(cx(c) + 1, cy(r), 0.02)) e[idx(c, r) * 2] = 1; if (near(cx(c), cy(r) + 1, 0.02)) e[idx(c, r) * 2 + 1] = 1; }
    b.edge = e; return this.block[p] = b;
  }
  crossing(b, c, r, d) { const [dx, dy] = DIRS[d]; if (dx) return b.edge[idx(Math.min(c, c + dx), r) * 2]; return b.edge[idx(c, Math.min(r, r + dy)) * 2 + 1]; }
  bars() {
    const l = (this.up.long ? 7.6 : BAR.len) / 2, B = this.bar, a = B.flat ? 0 : B.a; const o = [{ x: B.x, y: B.y, a, l }];
    if (this.up.twin) o.push({ x: -B.x, y: B.y, a: -a, l }); return o;
  }
  barSegs() { return this.bars().map((b) => seg(b.x - Math.cos(b.a) * b.l, b.y - Math.sin(b.a) * b.l, b.x + Math.cos(b.a) * b.l, b.y + Math.sin(b.a) * b.l, { r: BAR.r, e: 0.94, k: 'bar' })); }

  // ---- what the toys mean to do next: worked out again whenever his bar, the floor or the balls change
  field(targets, out, phase) {
    const b = this.blocked(phase), D = new Float32Array(NC * NR).fill(1e6), cost = new Float32Array(NC * NR).fill(1);
    const bs = this.barSegs();
    for (let r = 0; r < NR; r++) for (let c = 0; c < NC; c++) { const i = idx(c, r); for (const s of bs) if (dseg(s, cx(c), cy(r)) < 1.05) { cost[i] += 9; break; } }
    for (const s of this.scorch) cost[idx(s.c, s.r)] += 2.5;
    for (const k of this.bricks) cost[idx(k.c, k.r)] += 6;
    if (this.spread) for (const t of this.toys) for (const [dx, dy] of DIRS) if (inGrid(t.c + dx, t.r + dy)) cost[idx(t.c + dx, t.r + dy)] += 0.8;
    for (const q of this.room.belts || []) cost[idx(q[0], q[1])] += out ? 7 : -0.6;
    const open = []; for (const [c, r] of targets) { D[idx(c, r)] = 0; open.push(idx(c, r)); }
    while (open.length) {
      let m = 0; for (let i = 1; i < open.length; i++) if (D[open[i]] < D[open[m]]) m = i;
      const i = open[m]; open[m] = open[open.length - 1]; open.pop(); const c = i % NC, r = (i / NC) | 0;
      for (let d = 0; d < 4; d++) { const nc = c + DIRS[d][0], nr = r + DIRS[d][1]; if (!inGrid(nc, nr)) continue; const j = idx(nc, nr); if (b[j] || this.crossing(b, c, r, d)) continue; const v = D[i] + cost[i]; if (v < D[j] - 1e-6) { if (D[j] > 1e5) open.push(j); D[j] = v; } }
    }
    D.cost = cost; return D;
  }
  ballSpots() { const s = this.loose.map((l) => [l.c, l.r]); if (this.nest > 0) s.push(this.room.nest); return s; }
  plan() {
    const ph = this.phase + 1, b = this.blocked(ph), ex = this.room.holes; let spots = this.ballSpots(); const home = !spots.length;
    const IN = this.field(home ? ex : spots, home, ph), OUT = this.field(ex, true, ph); this.IN = IN; this.OUTF = OUT;
    const taken = new Set(this.toys.map((t) => idx(t.c, t.r)));
    const winder = (this.toys.some((t) => t.kind === 'winder') && this.ticks % 2 === 0) || (rush(this.wave) && (this.wind + 1) % rush(this.wave) === 0); this.fast = winder; // from the third room on, the clock's quarters are double hops
    const others = this.toys.some((t) => !KINDS[t.kind].idle);
    const order = this.toys.slice().sort((p, q) => (p.carry ? OUT : IN)[idx(p.c, p.r)] - (q.carry ? OUT : IN)[idx(q.c, q.r)] || p.id - q.id);
    const nk = idx(...this.room.nest);
    for (const t of order) {
      t.next = []; t.nextUp = true; const k = KINDS[t.kind]; let n = k.step ?? 1; const later = t.age + 1;
      if (k.slow && later % 2) n = 0; if (t.kind === 'mole') { t.nextUp = later % 2 === 0; n = t.nextUp ? 0 : 2; }
      if (winder && n && t.kind !== 'winder') n++;
      if (t.carry && this.wave >= 4 && n) n = Math.max(n, 2); // from the fifth wave on, a thief with a ball runs
      if (t.carry && this.wave === 0 && this.ticks % 2) n = 0; // the first wave's thieves carry it slowly: time to see it and do something
      if (t.load) n = 0; let c = t.c, r = t.r; taken.delete(idx(c, r));
      if (b[idx(c, r)] && !k.air) n = Math.max(n, 1); // the furniture turned onto it: it must hop off
      for (let s = 0; s < n; s++) {
        let best = -1, bv = 1e9, D = t.carry ? OUT : IN; const at = idx(c, r); if (D[at] === 0 && !(home && !t.carry)) break;
        if (home && !t.carry && D[at] === 0) break;
        if (t.kind === 'winder') { bv = -Math.hypot(cx(c) - this.barTo.x, cy(r) - this.barTo.y) + (b[at] ? 99 : 0); }
        else if (t.kind === 'mason' && others && this.trailGoal(t)) { const g = this.trailGoal(t); D = null; bv = Math.abs(g[0] - c) + Math.abs(g[1] - r); }
        else if (t.kind === 'cannon' && others && r <= 5) break;
        else bv = k.air ? 1e9 : 1e8;
        for (let d = 0; d < 4; d++) {
          const nc = c + DIRS[d][0], nr = r + DIRS[d][1]; if (!inGrid(nc, nr)) continue; const j = idx(nc, nr); if (taken.has(j)) continue;
          if (!k.air && !k.crush && (b[j] || (!b[at] && this.crossing(b, c, r, d)))) continue;
          if (k.air && (Math.abs(cx(nc)) > 11 && nr > 8)) continue;
          if (this.bricks.length && !k.crush && !k.air && this.brickAt(nc, nr) && t.kind === 'mason') continue;
          let v; if (t.kind === 'winder') { if (nr < 6) continue; v = -Math.hypot(cx(nc) - this.barTo.x, cy(nr) - this.barTo.y); if (this.room.holes.some((h) => h[0] === nc && h[1] === nr)) v += 1.5; }
          else if (!D) { const g = this.trailGoal(t); v = Math.abs(g[0] - nc) + Math.abs(g[1] - nr); }
          else if (k.air) { v = 1e9; for (const g of (t.carry || home ? ex : spots)) v = Math.min(v, Math.abs(g[0] - nc) + Math.abs(g[1] - nr) + 0.01 * Math.abs(g[1] - nr)); }
          else { v = D[j] < D[at] + (b[at] ? 1e7 : 0) - 1e-6 && D[j] < 1e5 ? D[j] + D.cost[j] : 1e9; }
          if (v < bv - 1e-6 && v < 1e5) { bv = v; best = j; }
        }
        if (best < 0) break; c = best % NC; r = (best / NC) | 0; t.next.push([c, r]);
        const bl = !k.air && (this.room.belts || []).find((q) => q[0] === c && q[1] === r);
        if (bl) { const nc = c + bl[2], nr = r + bl[3], j = idx(nc, nr); if (inGrid(nc, nr) && !b[j] && !taken.has(j)) { c = nc; r = nr; t.next.push([c, r]); } }
        if (!t.carry && !home && k.thief !== false && D && D[idx(c, r)] === 0) break;
        if (t.carry && OUT[idx(c, r)] === 0) break;
      }
      taken.add(idx(c, r)); if (t.carry && OUT[idx(c, r)] === 0) taken.delete(idx(c, r)); void nk;
    }
  }
  // the whole way a toy means to go, for the picture
  route(t, n = 14) {
    const D = t.carry ? this.OUTF : this.IN, b = this.blocked(this.phase + 1), out = []; let c = t.c, r = t.r; if (KINDS[t.kind].idle) return t.next.slice();
    for (const q of t.next) { out.push(q); [c, r] = q; }
    while (out.length < n) { let bst = -1, bv = 1e8; const d0 = D[idx(c, r)]; for (let d = 0; d < 4; d++) { const nc = c + DIRS[d][0], nr = r + DIRS[d][1]; if (!inGrid(nc, nr) || b[idx(nc, nr)] || this.crossing(b, c, r, d)) continue; const j = idx(nc, nr), v = D[j] + D.cost[j]; if (D[j] < d0 - 1e-6 && v < bv - 1e-6) { bv = v; bst = j; } } if (bst < 0) break; c = bst % NC; r = (bst / NC) | 0; out.push([c, r]); }
    return out;
  }
  brickAt(c, r) { return this.bricks.find((k) => k.c === c && k.r === r); }
  trailGoal(t) { if (this.bricks.length >= 7) return null; let b = null, bv = 1e9; for (const q of this.trail) { if (this.brickAt(q[0], q[1]) || (q[0] === t.c && q[1] === t.r)) continue; const v = Math.abs(q[0] - t.c) + Math.abs(q[1] - t.r); if (v < bv) { bv = v; b = q; } } return b; }

  // ---- one click of the spring
  tick() {
    this.plan(); this.ticks++; this.phase++; this.stats.flips++; this.flipKills = 0;
    for (let i = 0; i < 2; i++) if (this.keyLit[i] > 0) this.keyLit[i]--;
    for (const s of this.scorch) s.n--; this.scorch = this.scorch.filter((s) => s.n > 0);
    const nest = this.room.nest; let gone = false;
    if (this.state === 'play') for (const t of this.toys.slice()) {
      t.age++; const k = KINDS[t.kind]; const from = [t.c, t.r];
      if (t.kind === 'mole') t.up = t.nextUp;
      if (t.open > 0) t.open--;
      if (t.next.length) {
        t.fx = t.x; t.fy = t.y; t.hop = 0; t.hist.push(from); if (t.hist.length > 12) t.hist.shift();
        for (const q of t.next) { if (k.crush) { const bk = this.brickAt(q[0], q[1]); if (bk) { this.bricks.splice(this.bricks.indexOf(bk), 1); this.emit('brick', { x: cx(q[0]), y: cy(q[1]) }); } } [t.c, t.r] = q; }
      }
      if (t.kind === 'mason' && t.age % 2 === 0 && this.bricks.length < 7) { // drops a brick on the line of his last shot, up to three squares away
        const b = this.blocked(this.phase); let at = null, bv = 9; for (const q of this.trail) { const v = Math.abs(q[0] - t.c) + Math.abs(q[1] - t.r); if (v < 1 || v > 3 || v >= bv || b[idx(q[0], q[1])] || this.brickAt(q[0], q[1]) || this.toyAt(q[0], q[1]) || (Math.abs(q[0] - nest[0]) < 2 && Math.abs(q[1] - nest[1]) < 2) || this.room.holes.some((h) => h[0] === q[0] && h[1] === q[1]) || (this.ball && Math.hypot(this.ball.x - cx(q[0]), this.ball.y - cy(q[1])) < 2.2)) continue; bv = v; at = q; }
        if (at) { this.bricks.push({ c: at[0], r: at[1], id: this.uid++, fx: cx(t.c), fy: cy(t.r) }); this.emit('lay', { x: cx(at[0]), y: cy(at[1]) }); }
      }
      if (!t.carry && !k.idle && t.up) {
        const L = this.loose.find((l) => l.c === t.c && l.r === t.r), atNest = t.c === nest[0] && t.r === nest[1] && this.nest > 0;
        if (t.kind === 'kettle' && (atNest || L)) { this.boom(t, 'self'); continue; }
        if (L) { this.loose.splice(this.loose.indexOf(L), 1); t.carry = 1; this.emit('grab', { x: t.x, y: t.y }); }
        else if (atNest) { const n = Math.min(k.greed || 1, this.nest); this.nest -= n; t.carry = n; this.emit('grab', { x: cx(t.c), y: cy(t.r), nest: true }); }
      }
      const atExit = this.room.holes.some((h) => h[0] === t.c && h[1] === t.r);
      if (atExit && t.carry) { this.total.stolen += t.carry; this.emit('stolen', { x: cx(t.c), y: cy(t.r), n: t.carry }); t.dead = gone = true; }
      else if (atExit && !this.ballSpots().length && !t.next.length && !k.idle && t.age > 3) { t.dead = gone = true; this.emit('leave', { x: cx(t.c), y: cy(t.r) }); }
    }
    if (gone) this.toys = this.toys.filter((t) => !t.dead);
    if (this.state === 'play' && this.queue.length) {
      this.sinceSpawn++; if (this.sinceSpawn >= this.gap || !this.toys.length) { let out = 0;
        for (let i = 0; i < this.room.holes.length; i++) { const h = this.room.holes[(this.holeTurn + i) % this.room.holes.length]; if (this.toyAt(...h)) continue; this.addToy(this.queue.shift(), h[0], h[1]); this.holeTurn += i + 1; this.sinceSpawn = 0; if (++out >= (this.wave >= 14 ? 3 : this.wave >= 8 ? 2 : 1) || !this.queue.length) break; i = -1; }
        this.spawnNext();
      }
    }
    // the hammer: twelve flips wind it up, the twelfth drops it where his bar is
    if (this.state === 'play' && ++this.wind >= HAMMER.n) { this.wind = 0; this.strike = { x: this.barTo.x, y: this.barTo.y, t: HAMMER.fall }; this.emit('hammer', { x: this.strike.x, y: this.strike.y }); }
    this.emit('tick', { n: this.ticks }); this.plan(); this.checkWave();
  }
  unwind(i) {
    this.keyLit[i] = 5; const n = this.up.unwind ? 4 : 2; this.stats.unwind++; let any = 0;
    for (const t of this.toys) { let go = null; for (let s = 0; s < n && t.hist.length; s++) { const q = t.hist[t.hist.length - 1]; const o = this.toyAt(...q); if (o && o !== t) break; t.hist.pop(); go = q; } if (go) { any++; t.fx = t.x; t.fy = t.y; t.hop = 0; [t.c, t.r] = go; if (t.carry && t.c === this.room.nest[0] && t.r === this.room.nest[1]) { this.nest += t.carry; t.carry = 0; } } }
    this.score += 150; this.emit('unwind', { x: KEYS[i].x, y: KEYS[i].y, n: any, side: i }); this.plan();
  }

  // ---- his hands
  press(side) {
    const f = this.fl[side]; if (f.down) return; f.down = true; if (this.over) return; this.emit('flip', { side });
    if (this.state !== 'play') { f.moving = 1; f.fired = false; return; }
    const grace = this.up.oil && this.stats.flips % 3 === 2; 
    if (this.time - (this.lastTick ?? -1) > 0.05) { if (grace) { this.stats.flips++; this.emit('oiled', {}); } else this.tick(); this.lastTick = this.time; }
    f.moving = 1; f.fired = false;
  }
  release(side) { const f = this.fl[side]; if (!f.down) return; f.down = false; f.moving = -1; this.emit('unflip', { side }); }
  setBar(x, y) { this.barTo.x = clamp(x, -BAR.maxX, BAR.maxX); this.barTo.y = clamp(y, BAR.minY, BAR.maxY); }
  // the bar always tips the ball toward the middle of the table; a click tips it the other way
  turnBar() { this.bar.inv = -this.bar.inv; this.setTilt(); this.emit('bar', {}); }
  setTilt() { const B = this.bar; if (B.x < -0.8) B.side = 1; else if (B.x > 0.8) B.side = -1; B.a = B.side * B.inv * B.tilt; }
  trimBar(d) { this.bar.tilt = clamp(this.bar.tilt + d * 7.5 * Math.PI / 180, 15 * Math.PI / 180, 75 * Math.PI / 180); this.setTilt(); }
  setHold(on) { if (this.up.glue) { if (!on && this.ball?.glued) this.unglue(); this.glueHeld = on; this.bar.flat = false; } else this.bar.flat = on; }
  unglue() { const b = this.ball, s = this.barSegs()[b.glued.i], l = Math.sqrt(s.l2), g = b.glued; const nx = -s.dy / l * g.s, ny = s.dx / l * g.s, v = Math.max(g.v, 44); b.vx = nx * v; b.vy = ny * v; b.glued = null; this.glueReady = false; this.emit('unglue', { x: b.x, y: b.y }); }

  newBall(free) {
    this.side = -this.side; this.ball = { x: this.side * 12.2, y: 11.2, vx: -this.side * 3, vy: -1, px: 0, py: 0, born: this.time, launched: false, still: 0, heat: 0, sx: 0, sy: 0, touched: 'none', hotT: 0, out: 0 };
    this.ball.px = this.ball.x; this.ball.py = this.ball.y; this.emit('newball', { x: this.ball.x, y: this.ball.y, free });
  }
  loseBall() {
    const b = this.ball; this.ball = null; this.emit('drain', { x: b.x });
    if ((!b.launched && this.time - b.born < 6) || this.state !== 'play') { this.newBall(true); return; }
    this.total.drained++;
    if (this.nest > 0) this.nest--; else if (this.loose.length) this.loose.pop(); else { const t = this.toys.find((q) => q.carry); if (t) t.carry--; else { this.over = true; this.emit('over', {}); return; } }
    this.newBall(false); this.plan();
  }
  balls() { return this.nest + this.loose.length + this.toys.reduce((s, t) => s + t.carry, 0) + (this.ball ? 1 : 0); }

  // ---- breaking toys
  kill(t, dx, dy, v, cause) {
    if (t.dead) return; t.dead = true; this.toys.splice(this.toys.indexOf(t), 1); const k = KINDS[t.kind];
    this.flipKills++; this.total.kills++; this.stats[cause]++; this.total.byCause[cause] = (this.total.byCause[cause] || 0) + 1; this.total.bestFlip = Math.max(this.total.bestFlip, this.flipKills);
    const pts = k.pts * this.flipKills * (cause === 'bank' ? 2 : 1); this.score += pts; // off his bar: double
    const c = t.c, r = t.r; if (!this.scorch.some((s) => s.c === c && s.r === r) && !this.room.holes.some((h) => h[0] === c && h[1] === r)) { this.scorch.push({ c, r, n: 14 }); }
    // the shields learn where the blow came from
    const g = Math.abs(dy) > Math.abs(dx) * 1.1 ? (dy > 0 ? 0 : 3) : (dx > 0 ? 1 : 2); if (g !== this.guard && cause !== 'chain' && cause !== 'hammer') { this.guard = g; this.emit('guard', { g }); }
    this.emit('kill', { x: t.x, y: t.y, kind: t.kind, dx, dy, v, n: this.flipKills, pts, cause, id: t.id });
    if (t.carry) { this.drop(t.c, t.r, t.carry); t.carry = 0; }
    if (t.kind === 'kettle') this.boom(t, cause, true);
    else { const s = clamp(v * 0.62, 17, 34); this.fly.push({ id: t.id, kind: t.kind, x: t.x, y: t.y, vx: dx * s, vy: dy * s, life: this.up.spring ? 0.85 : 0.42, hit: 0 }); }
    if (this.flipKills === 8 && !this.extra) { this.extra = true; this.nest = Math.min(9, this.nest + 1); this.emit('extra', { x: t.x, y: t.y }); } // eight in one flip: a ball, once a room
    if (this.up.blast && this.flipKills === 3) this.blast(t.x, t.y, 3.4);
    this.plan(); this.checkWave();
  }
  drop(c, r, n) { const q = [[c, r]], seen = new Set(); while (n && q.length) { const [a, b] = q.shift(), i = idx(a, b); if (!inGrid(a, b) || seen.has(i)) continue; seen.add(i); if (!this.blocked(this.phase)[i] && !this.loose.some((l) => l.c === a && l.r === b) && !this.room.holes.some((h) => h[0] === a && h[1] === b) && !(a === this.room.nest[0] && b === this.room.nest[1])) { this.loose.push({ c: a, r: b, id: this.uid++, t: this.time }); this.emit('drop', { x: cx(a), y: cy(b) }); n--; } for (const [dx, dy] of DIRS) q.push([a + dx, b + dy]); } this.nest += n; }
  blast(x, y, rad, cause = 'chain') {
    if (cause !== 'hammer') this.emit('boom', { x, y, rad });
    for (const o of this.toys.slice()) { const d = Math.hypot(o.x - x, o.y - y); if (d < rad && !o.dead) { const ux = (o.x - x) / (d || 1), uy = (o.y - y) / (d || 1); this.hurt(o, ux, uy, 40, cause); } }
    for (const k of this.bricks.slice()) if (Math.hypot(cx(k.c) - x, cy(k.r) - y) < rad) { this.bricks.splice(this.bricks.indexOf(k), 1); this.emit('brick', { x: cx(k.c), y: cy(k.r) }); }
  }
  boom(t, cause, already) {
    if (!already) { t.dead = true; this.toys = this.toys.filter((o) => o !== t); this.emit('kill', { x: cx(t.c), y: cy(t.r), kind: t.kind, dx: 0, dy: 1, v: 10, n: 0, pts: 0, cause: 'self', id: t.id }); }
    const n = this.room.nest; if (Math.hypot(cx(n[0]) - cx(t.c), cy(n[1]) - cy(t.r)) < 3.3 && this.nest > 0) { const m = Math.min(3, this.nest); this.nest -= m; this.drop(n[0], n[1], m); }
    this.blast(cx(t.c), cy(t.r), 3.4);
  }
  hurt(t, dx, dy, v, cause) { if (t.dead) return; if (t.hits > 1) { t.hits--; t.wob = 1; this.score += 100; this.emit('dent', { x: t.x, y: t.y, kind: t.kind, left: t.hits }); return; } this.kill(t, dx, dy, v, cause); }
  shielded(t, nx, ny) { if (t.kind !== 'lid') return false; const g = [[0, -1], [-1, 0], [1, 0], [0, 1]][this.guard]; return nx * g[0] + ny * g[1] > 0.5; }

  checkWave() {
    if (this.state !== 'play' || this.toys.length || this.queue.length || this.over) return;
    this.state = 'clear'; this.wait = 1.5; const back = this.loose.length; this.nest += back; for (const l of this.loose) this.emit('fetch', { x: cx(l.c), y: cy(l.r) }); this.loose = [];
    const share = Math.min(1, (this.total.kills - this.killsAt) / this.waveSize), bonus = Math.round(share * (500 * (this.wave + 1) + 250 * this.nest) / 50) * 50; this.score += bonus; this.emit('clear', { wave: this.wave, bonus, share, last: this.waveIn === 2 });
    if (this.wave === 23) { this.score += 50000; this.emit('won', {}); }
  }
  afterClear() {
    if (this.waveIn < 2) { this.wave++; this.startWave(); return; }
    if (this.total.stolen === this.stolenAt) { this.nest = Math.min(9, this.nest + 1); this.emit('gift', {}); }
    const pool = UPGRADES.filter((u) => !this.up[u.id]); for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(this.rand() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    if (!pool.length) { this.nextRoom(); return; }
    this.state = 'choice'; this.bricks = []; this.scorch = []; const xs = pool.length >= 3 ? [-7.5, 0, 7.5] : pool.length === 2 ? [-6, 6] : [0];
    this.choice = xs.map((x, i) => ({ x, y: Math.abs(x) > 1 ? 21 : 24, r: 2.1, u: pool[i] })); this.emit('choice', {});
  }
  nextRoom() { this.choice = null; this.wave++; this.startWave(); this.emit('room', { name: this.room.name }); }

  // ---- physics
  advance(dt) {
    if (this.over) return; const n0 = this.acc + dt; let n = Math.floor(n0 / DT + 1e-9); this.acc = n0 - n * DT; if (n > 60) n = 60;
    const B = this.bar, x0 = B.x, y0 = B.y; this.bvx = (this.barTo.x - x0) / (n * DT || 1); this.bvy = (this.barTo.y - y0) / (n * DT || 1);
    for (let i = 1; i <= n; i++) { B.x = x0 + (this.barTo.x - x0) * i / n; B.y = y0 + (this.barTo.y - y0) * i / n; this.setTilt(); this.step(); if (this.over) break; } B.x = this.barTo.x; B.y = this.barTo.y; this.setTilt();
  }
  stepFlipper(f, h) {
    f.ign = Math.max(0, f.ign - h);
    if (f.moving > 0) { f.ang += FL.wUp * h; if (f.ang >= FL.up) { f.ang = FL.up; f.moving = 0; } } else if (f.moving < 0) { f.ang -= FL.wDown * h; if (f.ang <= FL.rest) { f.ang = FL.rest; f.moving = 0; } }
  }
  ballFlipper(b, f) {
    if (f.ign > 0) return false; const s = f.s, ca = Math.cos(f.ang), sa = Math.sin(f.ang), ux = -s * ca, uy = sa; const rx = b.x - s * FL.px, ry = b.y - FL.py;
    const t = clamp((rx * ux + ry * uy) / FL.len, 0, 1), qx = rx - ux * t * FL.len, qy = ry - uy * t * FL.len, rr = FL.r0 + (FL.r1 - FL.r0) * t, d = Math.hypot(qx, qy); if (d >= rr + R) return false;
    let nx = qx / (d || 1), ny = qy / (d || 1); const above = rx * (s * sa) + ry * ca >= 0; // the up side of the flipper
    if (f.moving > 0 && above && !f.fired) {
      f.fired = true; f.ign = 0.09; const raw = (rx * ux + ry * uy) / FL.len, k = clamp((raw - 0.12) / 0.9, 0, 1), a = (-36 + 92 * k) * Math.PI / 180, v = 58 + 7 * Math.sin(k * Math.PI);
      b.vx = -s * Math.sin(a) * v; b.vy = Math.cos(a) * v; b.y += 0.1; return 'launch';
    }
    b.x += nx * (rr + R - d); b.y += ny * (rr + R - d); const vn = b.vx * nx + b.vy * ny; if (vn < 0) { const e = vn < -6 ? 0.32 : 0; b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny; return vn < -6 ? 'touch' : false; } return false;
  }
  hitSeg(b, w) {
    if (b.x < w.ax || b.x > w.bx || b.y < w.ay || b.y > w.by) return 0; let t = ((b.x - w.x1) * w.dx + (b.y - w.y1) * w.dy) / w.l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
    const qx = b.x - w.x1 - w.dx * t, qy = b.y - w.y1 - w.dy * t, d2 = qx * qx + qy * qy, m = w.r + R; if (d2 >= m * m) return 0;
    const d = Math.sqrt(d2) || 1e-6, nx = qx / d, ny = qy / d, vn = b.vx * nx + b.vy * ny; b.x += nx * (m - d); b.y += ny * (m - d); if (vn >= 0) return 0; const e = vn < -3 ? w.e : 0; b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny; return -vn;
  }
  step() {
    const h = DT; this.time += h; for (const f of this.fl) this.stepFlipper(f, h);
    for (const t of this.toys) { if (t.hop < 1) { t.hop = Math.min(1, t.hop + h / 0.15); t.x = t.fx + (cx(t.c) - t.fx) * t.hop; t.y = t.fy + (cy(t.r) - t.fy) * t.hop; } if (t.wob > 0) t.wob = Math.max(0, t.wob - h * 3); }
    this.stepFly(h); if (this.strike && (this.strike.t -= h) <= 0) { const q = this.strike; this.strike = null; this.emit('strike', q); for (const t of this.toys) if (Math.hypot(t.x - q.x, t.y - q.y) < HAMMER.r + 0.3) t.hits = 1; this.blast(q.x, q.y, HAMMER.r + 0.3, 'hammer'); }
    if (this.wait > 0) { this.wait -= h; if (this.wait <= 0 && this.state === 'clear') this.afterClear(); }
    const b = this.ball; if (!b) return; b.px = b.x; b.py = b.y;
    if (b.glued) { const s = this.barSegs()[b.glued.i], l = Math.sqrt(s.l2), g = b.glued; b.x = (s.x1 + s.x2) / 2 - s.dy / l * g.s * (R + BAR.r); b.y = (s.y1 + s.y2) / 2 + s.dx / l * g.s * (R + BAR.r); g.t -= h; if (g.t <= 0) this.unglue(); return; }
    if (b.held) { const t = b.held; b.x = t.x; b.y = t.y; b.heldT -= h; if (b.heldT <= 0 || t.dead) this.fire(t); return; }
    b.vy -= G * h; b.x += b.vx * h; b.y += b.vy * h;
    for (const w of this.wallsAt(this.phase)) { const v = this.hitSeg(b, w); if (v > 3) { if (v > 6 && b.heat > 0) { b.heat--; if (!b.heat) this.emit('cold', { x: b.x, y: b.y }); } if (b.touched === 'none' || b.touched === 'air') b.touched = 'bounce'; this.emit('wall', { x: b.x, y: b.y, v, k: w.k }); this.endTrail(); } }
    for (const f of this.fl) { const c = this.ballFlipper(b, f); if (c === 'launch') { b.launched = true; b.heat = HEAT; b.touched = 'air'; this.lastSide = f.s; this.trail = []; this.trailOn = true; this.trailPts = [[b.x, b.y]]; this.glueReady = true; this.shotFrom = this.time; this.emit('launch', { side: f.s, x: b.x, y: b.y, v: Math.hypot(b.vx, b.vy) }); if (b.returned) { this.total.returned++; b.returned = false; } } else if (c === 'touch') this.emit('wall', { x: b.x, y: b.y, v: 8, k: 'flip' }); }
    if (this.trailOn) { const c = Math.round((b.x - X0) / 2), r = Math.round((b.y - Y0) / 2); if (b.vy < 0) this.endTrail(); else if (inGrid(c, r) && !this.trail.some((q) => q[0] === c && q[1] === r)) this.trail.push([c, r]); if (Math.hypot(b.x - this.trailPts.at(-1)[0], b.y - this.trailPts.at(-1)[1]) > 0.7) this.trailPts.push([b.x, b.y]); }
    if (b.y > BAR.minY - 1.5) this.ballBar(b);
    for (const p of this.room.posts || []) if (this.state !== 'choice' || !p.kick) this.ballPost(b, p);
    this.ballKeys(b); this.ballToys(b); this.ballThings(b);
    const sp = Math.hypot(b.vx, b.vy), mx = this.up.hot ? 92 : 78; if (sp > mx) { b.vx *= mx / sp; b.vy *= mx / sp; }
    // a ball that found somewhere to sit is popped free (never one he is holding on a flipper)
    if (Math.hypot(b.x - b.sx, b.y - b.sy) > 0.9) { b.sx = b.x; b.sy = b.y; b.still = 0; } else if (b.y > 7.4 || (!this.fl[0].down && !this.fl[1].down)) { b.still += h; if (b.still > 1.1) { b.still = 0; const u = this.toys.find((t) => Math.hypot(t.x - b.x, t.y - b.y) < 2.2); if (u && b.y > 7.4) this.hurt(u, 0, -1, 20, 'bounce'); b.vy = 14; b.vx = (b.x > 0 ? -1 : 1) * 7; b.noBar = 0.9; this.emit('pop', { x: b.x, y: b.y }); } }
    if (b.y < 8 && b.vy < 0) b.heat = 0;
    if (b.y < 0.6) this.loseBall();
  }
  endTrail() { this.trailOn = false; }
  ballBar(b) {
    if (b.noBar > 0) b.noBar -= DT; const S = this.barSegs(); let in1 = false;
    for (let i = 0; i < S.length; i++) {
      const s = S[i]; const d = dseg(s, b.x, b.y); if (d >= R + s.r) continue; in1 = true; if (b.inBar || b.noBar > 0) continue;
      const vx = b.vx, vy = b.vy, v0 = Math.hypot(vx, vy), x = b.x, y = b.y; const hit = this.hitSeg(b, s);
      const px = b.x - x, py = b.y - y, pl = Math.hypot(px, py) || 1, tw = i ? -1 : 1, push = (tw * (this.bvx || 0) * px + (this.bvy || 0) * py) / pl;
      if (hit && push > (b.vx * px + b.vy * py) / pl + 0.5) { b.inBar = true; b.x = x; b.y = y; if (hit < 8) { b.vx = vx; b.vy = vy; continue; } } // the hand is faster than the ball leaves: it passes on through
      if (!hit) { b.x = x; b.y = y; b.inBar = true; continue; }  // the bar caught it from behind: it only ever turns the ball, it never carries it
      if (this.up.glue && this.glueHeld && this.glueReady) { const l = Math.sqrt(s.l2), sd = ((x - s.x1) * -s.dy + (y - s.y1) * s.dx) > 0 ? 1 : -1; b.glued = { i, s: sd, v: v0, t: 2.5 }; b.touched = 'bank'; b.heat = HEAT; this.emit('glue', { x: b.x, y: b.y }); return; }
      if (this.up.hot && v0 > 10) { const v1 = Math.hypot(b.vx, b.vy), k = Math.min(92, v0 * 1.3) / v1; b.vx *= k; b.vy *= k; }
      if (hit > 2) { if (b.launched && v0 > HOT && b.y > 9.5) b.heat = HEAT; b.touched = 'bank'; this.endTrail(); this.emit('barhit', { x: b.x, y: b.y, v: hit }); }
      if (b.vx === vx && b.vy === vy) b.inBar = true;
    }
    if (!in1) b.inBar = false;
  }
  ballPost(b, p) {
    const dx = b.x - p.x, dy = b.y - p.y, d = Math.hypot(dx, dy) || 1e-6, m = p.r + R; if (d >= m) return; const nx = dx / d, ny = dy / d, vn = b.vx * nx + b.vy * ny; b.x = p.x + nx * m; b.y = p.y + ny * m; if (vn >= 0) return;
    const out = p.kick ? Math.max(33, -vn * 0.9) : -vn * 0.6; b.vx += (out - vn) * nx; b.vy += (out - vn) * ny; if (b.touched === 'none' || b.touched === 'air') b.touched = 'bounce'; this.endTrail(); this.emit(p.kick ? 'bumper' : 'wall', { x: b.x, y: b.y, v: -vn, p, k: 'post' }); if (p.kick) { this.score += 25; if (b.launched) b.heat = Math.max(1, b.heat); }
  }
  ballKeys(b) { for (let i = 0; i < 2; i++) { const k = KEYS[i]; if (Math.abs(b.y - k.y) < 1.7 && Math.abs(b.x - k.x) < R + 0.75 && Math.hypot(b.vx, b.vy) > 8 && this.keyLit[i] <= 0 && this.state === 'play') this.unwind(i); } }
  toyR(t) { return KINDS[t.kind].r || 0.85; }
  ballToys(b) {
    for (const t of this.toys) {
      if (!t.up) continue; const dx = b.x - t.x, dy = b.y - t.y, m = this.toyR(t) + R, d = Math.hypot(dx, dy) || 1e-6; if (d >= m) continue;
      const nx = dx / d, ny = dy / d, vn = b.vx * nx + b.vy * ny, sp = Math.hypot(b.vx, b.vy); if (vn >= 0 && sp > 3) continue;
      const guarded = this.shielded(t, nx, ny);
      if (sp < HOT || guarded || !b.heat) { b.x = t.x + nx * m; b.y = t.y + ny * m; const e = guarded && b.heat ? 1 : 0.6; if (vn < 0) { b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny; } t.wob = 1; this.endTrail(); if (vn < -2) this.emit(guarded && b.heat ? 'clang' : 'nudge', { x: b.x, y: b.y, v: -vn, nx, ny }); return; }
      if (t.kind === 'cannon' && t.open <= 0) { t.load = 1; b.held = t; b.heldT = 0.75; b.inSpeed = sp; this.endTrail(); this.emit('caught', { x: t.x, y: t.y }); return; }
      const cause = b.touched === 'air' || b.touched === 'none' ? 'direct' : b.touched; this.endTrail();
      const tough = t.hits > 1; if (tough) { b.x = t.x + nx * m; b.y = t.y + ny * m; b.vx -= 1.75 * vn * nx; b.vy -= 1.75 * vn * ny; } else if (!this.up.heavy) { b.vx -= 0.34 * vn * nx; b.vy -= 0.34 * vn * ny; }
      this.hurt(t, -nx, -ny, sp, cause); return;
    }
  }
  fire(t) { const b = this.ball; b.held = null; t.load = 0; t.open = 7; const s = this.lastSide || 1, tx = s * 3.2, ty = 4.6, d = Math.hypot(tx - t.x, ty - t.y), v = Math.max(30, b.inSpeed * 0.95); b.vx = (tx - t.x) / d * v; b.vy = (ty - t.y) / d * v; b.x = t.x + b.vx / v * 1.7; b.y = t.y + b.vy / v * 1.7; b.touched = 'bounce'; b.heat = HEAT; b.returned = true; this.emit('fire', { x: t.x, y: t.y, v }); }
  ballThings(b) {
    for (const l of this.loose) if (Math.hypot(b.x - cx(l.c), b.y - cy(l.r)) < 1.35 && this.time - l.t > 0.12) { this.loose.splice(this.loose.indexOf(l), 1); this.nest++; this.score += 300; this.total.saved++; this.emit('saved', { x: cx(l.c), y: cy(l.r) }); this.plan(); break; }
    for (const k of this.bricks) { const x = cx(k.c), y = cy(k.r), qx = clamp(b.x, x - 0.85, x + 0.85), qy = clamp(b.y, y - 0.85, y + 0.85), dx = b.x - qx, dy = b.y - qy, d = Math.hypot(dx, dy); if (d >= R) continue; const v = Math.hypot(b.vx, b.vy); let nx, ny; if (d > 1e-4) { nx = dx / d; ny = dy / d; } else { nx = 0; ny = b.y > y ? 1 : -1; } const vn = b.vx * nx + b.vy * ny; b.x = qx + nx * R; b.y = qy + ny * R; if (vn < 0) { b.vx -= 1.6 * vn * nx; b.vy -= 1.6 * vn * ny; } if (v > HOT) { this.bricks.splice(this.bricks.indexOf(k), 1); this.score += 50; this.emit('brick', { x, y }); this.plan(); } this.endTrail(); break; }
    if (this.choice) for (const c of this.choice) if (Math.hypot(b.x - c.x, b.y - c.y) < c.r + R * 0.6) { this.up[c.u.id] = true; this.emit('upgrade', { x: c.x, y: c.y, u: c.u }); this.nextRoom(); break; }
  }
  stepFly(h) {
    for (const f of this.fly) {
      f.life -= h; f.x += f.vx * h; f.y += f.vy * h; for (const w of OUTLINE) { const o = { x: f.x, y: f.y, vx: f.vx, vy: f.vy }; if (this.hitSeg(o, w)) { f.x = o.x; f.y = o.y; f.vx = o.vx * 1.2; f.vy = o.vy * 1.2; } }
      for (const t of this.toys) { if (!t.up) continue; const dx = t.x - f.x, dy = t.y - f.y, d = Math.hypot(dx, dy) || 1; if (d < 1.5 && dx * f.vx + dy * f.vy > 0 && t.id !== f.last) { f.last = t.id; const v = Math.hypot(f.vx, f.vy); this.hurt(t, dx / d, dy / d, v * 1.45, 'chain'); f.vx *= 0.6; f.vy *= 0.6; f.life = Math.min(f.life, this.up.spring ? 0.4 : 0.12); break; } }
      if (f.life <= 0 || f.y < 5) { f.dead = true; this.emit('burst', { x: f.x, y: f.y, kind: f.kind, vx: f.vx, vy: f.vy, id: f.id }); }
    }
    if (this.fly.some((f) => f.dead)) this.fly = this.fly.filter((f) => !f.dead);
  }

  // ---- "if he pressed now": the same physics run ahead, the toys already on the cells they will hop to
  predict(side, maxT = 0.95) {
    const b0 = this.ball, f0 = this.fl[side]; if (!b0 || b0.held || b0.glued || f0.down || this.over || b0.y > 9) return null;
    const b = { x: b0.x, y: b0.y, vx: b0.vx, vy: b0.vy }, f = { s: f0.s, ang: f0.ang, moving: 1, fired: false, ign: 0 }; let ok = false;
    const oil = this.state !== 'play' || (this.up.oil && this.stats.flips % 3 === 2), ws = this.wallsAt(this.phase + (oil ? 0 : 1)); const slope = ws.slice(0, 4);
    for (let i = 0; i < 26; i++) { this.stepFlipper(f, DT); b.vy -= G * DT; b.x += b.vx * DT; b.y += b.vy * DT; for (const w of slope) this.hitSeg(b, w); if (this.ballFlipper(b, f) === 'launch') { ok = true; break; } if (!f.moving) break; }
    if (!ok) return null;
    const pts = [[b.x, b.y]], H = DT * 2, bs = this.barSegs(), toys = this.state === 'play' ? this.toys.map((t) => { const n = !oil && t.next.length ? t.next.at(-1) : [t.c, t.r]; return { t, x: cx(n[0]), y: cy(n[1]), up: oil ? t.up : t.nextUp }; }).filter((q) => q.up) : [];
    const v0 = [b.vx, b.vy]; let heat = HEAT, bank = 0, inBar = false; const near = bs.filter(() => true);
    const P = { side, pts, toy: null, bank: 0, key: -1, v0, bumps: 0 };
    for (let T = 0; T < maxT; T += H) {
      b.vy -= G * H; b.x += b.vx * H; b.y += b.vy * H; let turned = false;
      for (const w of ws) { const v = this.hitSeg(b, w); if (v > 3) { turned = true; P.bumps++; if (v > 6) heat--; } }
      if (b.y > BAR.minY - 1.5) { let in1 = false; for (const s of near) { if (dseg(s, b.x, b.y) >= R + s.r) continue; in1 = true; if (inBar) continue; const q0 = Math.hypot(b.vx, b.vy), x = b.x, y = b.y; if (this.hitSeg(b, s)) { bank++; if (b.y > 9.5) heat = HEAT; turned = true; if (this.up.hot) { const k = Math.min(92, q0 * 1.3) / Math.hypot(b.vx, b.vy); b.vx *= k; b.vy *= k; } } else { b.x = x; b.y = y; inBar = true; } } if (!in1) inBar = false; }
      for (const p of this.room.posts || []) { const dx = b.x - p.x, dy = b.y - p.y, d = Math.hypot(dx, dy); if (d < p.r + R) { const nx = dx / d, ny = dy / d, vn = b.vx * nx + b.vy * ny; b.x = p.x + nx * (p.r + R); b.y = p.y + ny * (p.r + R); if (vn < 0) { const o = p.kick ? Math.max(33, -vn * 0.9) : -vn * 0.6; b.vx += (o - vn) * nx; b.vy += (o - vn) * ny; turned = true; P.bumps++; if (p.kick) heat = Math.max(1, heat); } } }
      if (heat <= 0) { pts.push([b.x, b.y]); break; } // cold from here on
      for (let i = 0; i < 2; i++) if (Math.abs(b.y - KEYS[i].y) < 1.7 && Math.abs(b.x - KEYS[i].x) < R + 0.75 && this.keyLit[i] <= (oil ? 0 : 1) && Math.hypot(b.vx, b.vy) > 8 && this.state === 'play') { P.key = i; pts.push([b.x, b.y]); P.end = [b.x, b.y]; P.bank = bank; return P; }
      for (const k of this.bricks) if (Math.abs(b.x - cx(k.c)) < 1.35 && Math.abs(b.y - cy(k.r)) < 1.35) { P.brick = true; pts.push([b.x, b.y]); P.end = [b.x, b.y]; P.bank = bank; return P; }
      for (const l of this.loose) if (Math.hypot(b.x - cx(l.c), b.y - cy(l.r)) < 1.35) P.save = true;
      if (this.choice) for (const c of this.choice) if (Math.hypot(b.x - c.x, b.y - c.y) < c.r + R * 0.6) { P.pick = c; pts.push([b.x, b.y]); P.end = [b.x, b.y]; return P; }
      for (const q of toys) { const dx = b.x - q.x, dy = b.y - q.y, d = Math.hypot(dx, dy); if (d < this.toyR(q.t) + R) { const nx = dx / d, ny = dy / d; pts.push([b.x, b.y]); P.toy = q.t; P.at = [q.x, q.y]; P.dir = [-nx, -ny]; P.bank = bank; P.end = [b.x, b.y]; P.blocked = this.shielded(q.t, nx, ny); return P; } }
      const l = pts.at(-1); if (turned || Math.hypot(l[0] - b.x, l[1] - b.y) > 0.9) pts.push([b.x, b.y]);
      if (b.y < 7 && b.vy < 0) break;
    }
    P.bank = bank; P.end = [b.x, b.y]; return P;
  }
}
export function dseg(w, x, y) { let t = ((x - w.x1) * w.dx + (y - w.y1) * w.dy) / w.l2; t = t < 0 ? 0 : t > 1 ? 1 : t; return Math.hypot(x - w.x1 - w.dx * t, y - w.y1 - w.dy * t); }
