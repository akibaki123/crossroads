// MAGNETAR — the table and its physics. No rendering here, so it runs headless in the check.
// World: x 0..1600, y 0..1000, y grows DOWN the table (gravity +y). Ball radius 14.
export const W = 1600, H = 1000, R = 16;
export const CORE = { x: 800, y: 250, r: 28 };
export const MOON_ORBIT = 118, MOON_R = 36, MOON_SWAY = 50;
export const PORTALS = [{ x: 470, y: 440 }, { x: 1130, y: 440 }];
export const PORTAL_R = 32, WARPS_FOR_ZERO = 4, ZERO_TIME = 10;
export const MAGNET_R = 300, PUNCH_R = 230, PUNCH_COST = 20;
export const CANNON = { x: 800, y: 512 };
export const STAR_SPOTS = [
  [520, 230], [1080, 230], [380, 580], [1220, 580], [800, 455], [560, 110], [1040, 110],
  [620, 520], [980, 520], [170, 260], [1430, 260], [800, 90], [420, 330], [1180, 330], [300, 600], [1300, 600],
];
export const SPINNERS = [{ x0: 44, x1: 125, y: 540 }, { x0: W - 125, x1: W - 44, y: 540 }];
export const KICKERS = [{ x: 58, y: 938 }, { x: W - 58, y: 938 }];
export const PITS = [420, 1180];
export const ROCKS = [[440, 170], [590, 335], [1160, 170], [1010, 335]], ROCK_R = 20;

const G = 1150, SUB = 1 / 480, VMAX = 2800;
export const TUNE = { wUp: 20.5, acc: 1000, fe: 0.3, fmu: 0.1 };
const TAU = Math.PI * 2;
const mx = (p) => [W - p[0], p[1]];
function arc(cx, cy, r, a0, a1, n) { const o = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; o.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return o; }
function mulberry32(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ---------- the table's shape (also read by the view) ----------
export const OUTER = [[40, 965], [40, 300], ...arc(300, 300, 260, Math.PI, 1.5 * Math.PI, 22).slice(1), [1300, 40], ...arc(1300, 300, 260, 1.5 * Math.PI, TAU, 22).slice(1), [1560, 965]];
// the solids run on below the drain line (y 1000), so nothing can be dragged round the foot of a wall
const leftBlock = [[110, 1070], [110, 620], [140, 590], [170, 640], [170, 800], [295, 868], [295, 1070]];
const island = [[545, 1070], [545, 868], [670, 800], [670, 640], [800, 555], [930, 640], [930, 800], [1055, 868], [1055, 1070]];
const rightBlock = leftBlock.map(mx).reverse();
const slingL = (cx) => ({ pts: [[cx - 200, 670], [cx - 200, 782], [cx - 132, 820]], kick: 2 });
const slingR = (cx) => ({ pts: [[cx + 200, 670], [cx + 132, 820], [cx + 200, 782]], kick: 0 });
function bar(mirror) {
  const a = [230, 470], b = [310, 320], n = [0.8824, 0.4706], h = 11;
  let pts = [[a[0] - n[0] * h, a[1] - n[1] * h], [b[0] - n[0] * h, b[1] - n[1] * h], [b[0] + n[0] * h, b[1] + n[1] * h], [a[0] + n[0] * h, a[1] + n[1] * h]];
  const tg = [];
  for (let i = 0; i < 3; i++) {
    const c = 35 + i * 50, d = [0.4706, -0.8824], o = 15;
    const cx = a[0] + d[0] * c + n[0] * o, cy = a[1] + d[1] * c + n[1] * o;
    tg.push([[cx - d[0] * 20, cy - d[1] * 20], [cx + d[0] * 20, cy + d[1] * 20]]);
  }
  if (mirror) { pts = pts.map(mx).reverse(); for (const t of tg) { t[0] = mx(t[0]); t[1] = mx(t[1]); } }
  return { pts, tg };
}
const barL = bar(false), barR = bar(true);
export const SOLIDS = [
  { pts: leftBlock, kind: 'block' }, { pts: island, kind: 'island' }, { pts: rightBlock, kind: 'block' },
  { ...slingL(PITS[0]), kind: 'sling' }, { ...slingR(PITS[0]), kind: 'sling' }, { ...slingL(PITS[1]), kind: 'sling' }, { ...slingR(PITS[1]), kind: 'sling' },
  { pts: barL.pts, kind: 'bar' }, { pts: barR.pts, kind: 'bar' },
];
export const TARGETS = [...barL.tg, ...barR.tg]; // 6 short segments
export const FLIPPER_LEN = 100, FLIPPER_R = 8, FLIP_REST = 0.52, FLIP_UP = -0.50;

function buildSegs() {
  const segs = [];
  const add = (a, b, kind = 'wall', idx = -1) => { const len2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2; if (len2 > 0) segs.push({ ax: a[0], ay: a[1], bx: b[0], by: b[1], len2, kind, idx }); };
  for (let i = 0; i < OUTER.length - 1; i++) add(OUTER[i], OUTER[i + 1]);
  add([40, 965], [110, 965]); add([W - 110, 965], [W - 40, 965]);
  SOLIDS.forEach((s, si) => {
    const n = s.pts.length;
    for (let i = 0; i < n; i++) {
      const a = s.pts[i], b = s.pts[(i + 1) % n];
      if (a[1] >= 1070 && b[1] >= 1070) continue;
      add(a, b, s.kind === 'sling' && s.kick === i ? 'sling' : 'wall', si);
    }
  });
  TARGETS.forEach((t, i) => add(t[0], t[1], 'target', i));
  return segs;
}

export function createSim(seed = (Math.random() * 2 ** 32) >>> 0) {
  const rnd = mulberry32(seed);
  const segs = buildSegs();
  const flippers = [];
  for (const cx of PITS) {
    flippers.push({ px: cx - 120, py: 882, s: 1, a: FLIP_REST, w: 0, tx: 0, ty: 0 });
    flippers.push({ px: cx + 120, py: 882, s: -1, a: FLIP_REST, w: 0, tx: 0, ty: 0 });
  }
  const S = {
    t: 0, state: 'attract', // attract | play | over
    balls: [], ballsLeft: 3, ballNo: 0, score: 0, mult: 1, stars: 0, starList: [], lastStar: -1, zeroT: 0, warpN: 0,
    targets: [0, 0, 0, 0, 0, 0], core: 'closed', // closed | open | jackpot
    multiball: false, saveT: 0, queue: 0, queueT: 0, waitLaunch: false, waitT: 0,
    charge: 100, magOn: false, magX: 800, magY: 500, magPull: 0, handVX: 0, handVY: 0, aim: undefined,
    moonA: 0, moons: [0, 1, 2].map(() => ({ x: 0, y: 0, flash: 0, ox: 0, oy: 0, vx: 0, vy: 0 })),
    spin: [{ a: 0, w: 0 }, { a: 0, w: 0 }], rockFlash: [0, 0, 0, 0], magBlock: 0, magLatch: false, warpCd: 0,
    flippers, segs, events: [], jackValue: 25000, jackpots: 0, warps: 0, best: 0, bonus: 0, lead: 0,
  };
  const ev = (type, x, y, v = 0, extra) => S.events.push({ type, x, y, v, ...extra });
  const add = (pts, x, y, label) => { const n = pts * S.mult * (S.multiball ? 2 : 1); S.score += n; if (label) ev('score', x, y, n, { label }); return n; };
  const gain = (c) => { S.charge = Math.min(100, S.charge + c); };

  // the moons ride their orbit on springs: a hit makes them recoil, and the hand's magnet tugs them off line
  function placeMoons(dt = 0, inp) {
    for (let i = 0; i < 3; i++) {
      const m = S.moons[i], a = S.moonA + i * TAU / 3, bx = CORE.x + Math.cos(a) * MOON_ORBIT, by = CORE.y + Math.sin(a) * MOON_ORBIT;
      let ax = -60 * m.ox - 5.5 * m.vx, ay = -60 * m.oy - 5.5 * m.vy;
      if (S.magOn && inp) { const dx = inp.mx - (bx + m.ox), dy = inp.my - (by + m.oy), d = Math.hypot(dx, dy); if (d < MAGNET_R && d > 1) { const f = 3000 * (1 - d / MAGNET_R); ax += dx / d * f; ay += dy / d * f; } }
      m.vx += ax * dt; m.vy += ay * dt; m.ox += m.vx * dt; m.oy += m.vy * dt;
      const l = Math.hypot(m.ox, m.oy);
      if (l > MOON_SWAY) { const ux = m.ox / l, uy = m.oy / l, vn = m.vx * ux + m.vy * uy; m.ox = ux * MOON_SWAY; m.oy = uy * MOON_SWAY; if (vn > 0) { m.vx -= vn * ux; m.vy -= vn * uy; } }
      m.x = bx + m.ox; m.y = by + m.oy;
      if (m.y < 112) { m.oy += 112 - m.y; m.y = 112; if (m.vy < 0) m.vy = 0; } // always room for a ball under the top wall
    }
  }
  placeMoons();

  function spawn(aim) {
    // never perfectly straight: a dead-vertical ball would bounce between the core and the island's peak
    const an = (aim === undefined ? (rnd() - 0.5) * 0.18 : Math.max(-1.15, Math.min(1.15, aim))) + (rnd() < 0.5 ? -1 : 1) * (0.012 + rnd() * 0.012), sp = 1780 + rnd() * 80;
    const b = { x: CANNON.x, y: CANNON.y, vx: Math.sin(an) * sp, vy: -Math.cos(an) * sp, hold: null, cd: 0, coreCd: 0, age: 0, still: 0, py: CANNON.y, skill: aim !== undefined, id: (S.ballNo * 100 + S.balls.length + Math.floor(rnd() * 1e6)) };
    S.balls.push(b); ev('launch', b.x, b.y, 1);
    return b;
  }
  // one star normally; five at once while gravity is off
  function fillStars() {
    const want = S.zeroT > 0 ? 5 : 1;
    while (S.starList.length < want) { let i; do { i = Math.floor(rnd() * STAR_SPOTS.length); } while (i === S.lastStar || S.starList.some((o) => o.i === i)); S.starList.push({ i, t: 0 }); }
    if (S.starList.length > want) S.starList.length = want;
  }

  S.start = () => {
    Object.assign(S, { state: 'play', balls: [], ballsLeft: 3, ballNo: 0, score: 0, mult: 1, stars: 0, targets: [0, 0, 0, 0, 0, 0], core: 'closed', multiball: false, charge: 100, queue: 0, jackpots: 0, warps: 0, bonus: 0, zeroT: 0, warpN: 0, starList: [], lastStar: -1 });
    fillStars(); nextBall(); ev('start', 800, 500);
  };
  function nextBall() { S.ballNo++; S.waitLaunch = true; S.waitT = 0; S.mult = 1; S.stars = 0; ev('ready', CANNON.x, CANNON.y); }
  // the first ball of a turn is aimed: pass the angle from straight up (radians, right is positive)
  S.launch = (aim) => { if (S.state === 'play' && S.waitLaunch) { S.waitLaunch = false; spawn(aim); S.saveT = 14; } };

  function collideSeg(b, s) {
    const abx = s.bx - s.ax, aby = s.by - s.ay;
    let t = ((b.x - s.ax) * abx + (b.y - s.ay) * aby) / s.len2; t = t < 0 ? 0 : t > 1 ? 1 : t;
    const qx = s.ax + abx * t, qy = s.ay + aby * t;
    let dx = b.x - qx, dy = b.y - qy; const d2 = dx * dx + dy * dy;
    if (d2 >= R * R) return;
    let d = Math.sqrt(d2);
    if (d < 1e-6) { dx = -aby; dy = abx; d = Math.hypot(dx, dy); }
    const nx = dx / d, ny = dy / d;
    b.x = qx + nx * R; b.y = qy + ny * R;
    const vn = b.vx * nx + b.vy * ny;
    if (vn >= 0) return;
    const imp = -vn;
    let e = imp < 70 ? 0 : 0.48;
    if (s.kind === 'target') e = 0.35;
    b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny;
    // a little grip along the wall, in proportion to how hard it was hit
    { const tx = -ny, ty = nx, vt = b.vx * tx + b.vy * ty, k = Math.min(Math.abs(vt), 0.06 * (1 + e) * imp) * Math.sign(vt); b.vx -= tx * k; b.vy -= ty * k; }
    if (s.kind === 'sling' && imp > 140 && t > 0.1 && t < 0.9) {
      b.vx += nx * 780; b.vy += ny * 780 - 120; add(50, qx, qy); gain(2); ev('sling', qx, qy, imp, { idx: s.idx });
    } else if (s.kind === 'target' && imp > 60) {
      hitTarget(s.idx, qx, qy);
    } else if (imp > 160) ev('wall', qx, qy, imp);
  }
  function hitTarget(i, x, y) {
    if (S.multiball) { // in multiball any green target lights the core for one jackpot
      S.targets[i] = 1; if (S.targets.every((v) => v)) S.targets.fill(0);
      add(500, x, y, 'TARGET'); gain(8); ev('target', x, y, 0, { idx: i });
      if (S.core === 'closed') { S.core = 'jackpot'; ev('jackLit', CORE.x, CORE.y); }
      return;
    }
    if (S.targets[i]) { add(100, x, y); ev('targetDud', x, y, 0, { idx: i }); return; }
    S.targets[i] = 1; gain(8); add(500, x, y, 'TARGET'); ev('target', x, y, 0, { idx: i });
    const bank = i < 3 ? 0 : 3;
    if (S.targets[bank] && S.targets[bank + 1] && S.targets[bank + 2]) { add(3000, x, y - 30, 'BANK'); ev('bank', x, y, 0, { bank }); }
    if (S.targets.every((v) => v) && S.core === 'closed') { S.core = 'open'; ev('coreOpen', CORE.x, CORE.y); }
  }
  function collideCircle(b, cx, cy, cr, kick, e) {
    const dx = b.x - cx, dy = b.y - cy, rr = cr + R, d2 = dx * dx + dy * dy;
    if (d2 >= rr * rr) return 0;
    const d = Math.sqrt(d2) || 1, nx = dx / d, ny = dy / d;
    b.x = cx + nx * rr; b.y = cy + ny * rr;
    const vn = b.vx * nx + b.vy * ny;
    if (vn >= 0) return 0;
    b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny;
    if (-vn > 40) { b.vx += nx * kick; b.vy += ny * kick; return -vn; }
    return 0;
  }
  function collideFlipper(b, f) {
    const abx = f.tx - f.px, aby = f.ty - f.py;
    let t = ((b.x - f.px) * abx + (b.y - f.py) * aby) / (FLIPPER_LEN * FLIPPER_LEN); t = t < 0 ? 0 : t > 1 ? 1 : t;
    const qx = f.px + abx * t, qy = f.py + aby * t;
    let dx = b.x - qx, dy = b.y - qy; const rr = R + FLIPPER_R, d2 = dx * dx + dy * dy;
    if (d2 >= rr * rr) return;
    let d = Math.sqrt(d2);
    if (d < 1e-6) { dx = 0; dy = -1; d = 1; }
    const nx = dx / d, ny = dy / d;
    b.x = qx + nx * rr; b.y = qy + ny * rr;
    const rx = qx - f.px, ry = qy - f.py;
    const svx = f.w * f.s * -ry, svy = f.w * f.s * rx;
    const rvx = b.vx - svx, rvy = b.vy - svy;
    const vn = rvx * nx + rvy * ny;
    if (vn >= 0) return;
    const e = -vn < 120 ? 0 : TUNE.fe;
    b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny;
    const tx = -ny, ty = nx, vt = (b.vx - svx) * tx + (b.vy - svy) * ty, k = Math.min(Math.abs(vt), TUNE.fmu * (1 + e) * -vn) * Math.sign(vt);
    b.vx -= k * tx; b.vy -= k * ty;
    if (-vn > 260) ev('flipHit', qx, qy, -vn);
  }

  function eject(b) { b.hold = null; b.x = CORE.x; b.y = CORE.y; b.vx = (rnd() - 0.5) * 700; b.vy = 520 + rnd() * 200; b.coreCd = 0.9; ev('eject', b.x, b.y); }

  function sub(dt, inp) {
    S.t += dt;
    // flippers
    for (const f of S.flippers) {
      const on = f.s === 1 ? inp.left : inp.right;
      // the coil takes a moment to get the bat up to speed: that is what lets timing aim the shot
      const target = on ? FLIP_UP : FLIP_REST;
      if (on) f.w = Math.max(-TUNE.wUp, Math.min(f.w, 0) - TUNE.acc * dt); else f.w = Math.min(13, Math.max(f.w, 0) + 500 * dt);
      let a = f.a + f.w * dt;
      if (on && a <= target) { a = target; f.w = 0; }
      if (!on && a >= target) { a = target; f.w = 0; }
      f.a = a; f.tx = f.px + f.s * Math.cos(a) * FLIPPER_LEN; f.ty = f.py + Math.sin(a) * FLIPPER_LEN;
    }
    // the moons go round the core; faster in multiball
    S.moonA += dt * (S.multiball ? 1.15 : 0.55); placeMoons(dt, inp);
    for (const m of S.moons) if (m.flash > 0) m.flash -= dt * 4;
    for (let i = 0; i < 4; i++) if (S.rockFlash[i] > 0) S.rockFlash[i] -= dt * 4;
    if (S.magBlock > 0) S.magBlock -= dt;
    if (S.warpCd > 0) S.warpCd -= dt;
    for (const sp of S.spin) { sp.a += sp.w * dt; sp.w *= Math.exp(-1.4 * dt); }
    // magnet: on while held and there is charge; cuts out at zero until it is back to 10
    // run dry and it stays off until the button is let go and pressed again (no stutter while he keeps holding)
    if (!inp.mag) S.magLatch = false;
    const want = inp.mag && S.state === 'play' && S.magBlock <= 0 && !S.magLatch;
    if (want && !S.magOn && S.charge >= 10) { S.magOn = true; ev('magOn', inp.mx, inp.my); }
    if (S.magOn && (!want || S.charge <= 0)) { S.magOn = false; if (S.charge <= 0) S.magLatch = true; ev(S.charge <= 0 ? 'magDead' : 'magOff', inp.mx, inp.my); }
    S.magX = inp.mx; S.magY = inp.my; S.magPull = 0;

    for (let bi = S.balls.length - 1; bi >= 0; bi--) {
      const b = S.balls[bi];
      b.age += dt; if (b.cd > 0) b.cd -= dt; if (b.coreCd > 0) b.coreCd -= dt;
      if (b.hold) {
        b.hold.t -= dt; b.vx = b.vy = 0;
        if (b.hold.t <= 0) {
          if (b.hold.kind === 'kick') {
            b.vx = 0; b.vy = -1600 - rnd() * 80;
            // with gravity off a full-power kick would ride the whole rim into the other lane and loop: lob it into the field instead
            if (S.zeroT > 0) { b.vy = -(900 + rnd() * 200); b.lob = true; }
            ev('kick', b.x, b.y); b.hold = null;
          }
          else if (b.hold.kind === 'reload') { const an = (rnd() < 0.5 ? -1 : 1) * (0.05 + rnd() * 0.3), sp = 1800; b.hold = null; b.vx = Math.sin(an) * sp; b.vy = -Math.cos(an) * sp; ev('launch', b.x, b.y, 1); }
          else eject(b);
        }
        continue;
      }
      const g = S.zeroT > 0 ? G * 0.1 : G;
      if (b.lob && b.y < 575) { b.lob = false; b.vx += (b.x < 800 ? 1 : -1) * (380 + rnd() * 260); } // clear of the lane: now lean into the field
      b.vy += g * dt;
      if (S.magOn) {
        const dx = inp.mx - b.x, dy = inp.my - b.y, d = Math.hypot(dx, dy);
        if (d < MAGNET_R) {
          let wx = dx * 16, wy = dy * 16; const wl = Math.hypot(wx, wy);
          if (wl > 1650) { wx *= 1650 / wl; wy *= 1650 / wl; }
          let ax = (wx - b.vx) * 12, ay = (wy - b.vy) * 12 - g; const al = Math.hypot(ax, ay);
          const amax = 7200 * Math.min(1, 1.3 - d / MAGNET_R);
          if (al > amax) { ax *= amax / al; ay *= amax / al; }
          b.vx += ax * dt; b.vy += ay * dt; S.magPull = Math.max(S.magPull, 1 - d / MAGNET_R);
        }
      }
      const sp = Math.hypot(b.vx, b.vy); if (sp > VMAX) { b.vx *= VMAX / sp; b.vy *= VMAX / sp; }
      b.py = b.y;
      b.x += b.vx * dt; b.y += b.vy * dt;
      for (const s of S.segs) {
        // cheap reject
        if (b.x < Math.min(s.ax, s.bx) - R || b.x > Math.max(s.ax, s.bx) + R || b.y < Math.min(s.ay, s.by) - R || b.y > Math.max(s.ay, s.by) + R) continue;
        collideSeg(b, s);
      }
      if (b.y > 780) for (const f of S.flippers) collideFlipper(b, f);
      // moons (pop bumpers)
      for (let i = 0; i < 3; i++) {
        const m = S.moons[i];
        const hit = collideCircle(b, m.x, m.y, MOON_R, 640, 0.6);
        if (hit) { const d = Math.hypot(b.x - m.x, b.y - m.y) || 1; m.vx -= (b.x - m.x) / d * 240; m.vy -= (b.y - m.y) / d * 240; m.flash = 1; add(100, m.x, m.y); gain(3); ev('bumper', m.x, m.y, hit, { idx: i }); }
      }
      for (let i = 0; i < ROCKS.length; i++) {
        const hit = collideCircle(b, ROCKS[i][0], ROCKS[i][1], ROCK_R, 430, 0.6);
        if (hit) { S.rockFlash[i] = 1; add(150, ROCKS[i][0], ROCKS[i][1]); gain(2); ev('rock', ROCKS[i][0], ROCKS[i][1], hit, { idx: i }); }
      }
      // the core
      if (b.coreCd <= 0) {
        if (S.core === 'closed') { const hit = collideCircle(b, CORE.x, CORE.y, CORE.r, 300, 0.6); if (hit) { add(250, CORE.x, CORE.y); ev('coreBonk', CORE.x, CORE.y, hit); } }
        else if ((b.x - CORE.x) ** 2 + (b.y - CORE.y) ** 2 < 26 * 26) {
          b.x = CORE.x; b.y = CORE.y;
          if (S.core === 'open') { b.hold = { kind: 'lock', t: 1.6 }; S.core = 'closed'; S.targets.fill(0); S.jackValue = 25000; S.multiball = true; S.queue += 2; S.queueT = 2.0; S.saveT = Math.max(S.saveT, 12); add(10000, CORE.x, CORE.y - 40, 'MULTIBALL'); ev('multiball', CORE.x, CORE.y); }
          else { b.hold = { kind: 'jack', t: 0.7 }; S.jackpots++; const n = add(S.jackValue, CORE.x, CORE.y - 40, 'JACKPOT'); S.jackValue += 10000; S.core = 'closed'; gain(25); ev('jackpot', CORE.x, CORE.y, n); }
          continue;
        }
      }
      // wormholes keep the ball's speed and heading
      if (b.cd <= 0 && S.warpCd <= 0) for (let i = 0; i < 2; i++) {
        const p = PORTALS[i], dx = b.x - p.x, dy = b.y - p.y;
        if (dx * dx + dy * dy < 24 * 24) {
          const q = PORTALS[1 - i]; ev('warpIn', p.x, p.y, 0, { idx: i });
          b.x = q.x + dx; b.y = q.y + dy; b.cd = 0.7; S.warps++; S.warpCd = S.zeroT > 0 ? 1 : 3.5; // the pair needs a moment to open again
          const v = Math.hypot(b.vx, b.vy); if (v < 500) { const k = 500 / (v || 1); b.vx *= k; b.vy *= k; }
          add(750, q.x, q.y - 40, 'WARP'); gain(6); ev('warpOut', q.x, q.y, 0, { idx: 1 - i });
          // three warps switch gravity off for a while: the magnet runs free and the stars come out
          if (S.zeroT <= 0 && ++S.warpN >= WARPS_FOR_ZERO) { S.warpN = 0; S.zeroT = ZERO_TIME; fillStars(); ev('zeroG', 800, 500); }
          break;
        }
      }
      // spinners
      for (let i = 0; i < 2; i++) {
        const s = SPINNERS[i];
        if (b.x > s.x0 && b.x < s.x1 && (b.py - s.y) * (b.y - s.y) < 0) { S.spin[i].w += b.vy * 0.03; const n = Math.min(12, Math.ceil(Math.abs(b.vy) / 180)); add(60 * n, (s.x0 + s.x1) / 2, s.y, n > 3 ? 'SPIN' : ''); gain(n * 0.8); ev('spin', (s.x0 + s.x1) / 2, s.y, Math.abs(b.vy), { idx: i, n }); }
      }
      // a ball that comes to rest balanced on the island's peak drops into the cannon and is fired again
      if (Math.abs(b.x - CANNON.x) < 9 && Math.abs(b.y - (555 - R)) < 5 && b.vx * b.vx + b.vy * b.vy < 90 * 90) {
        b.x = CANNON.x; b.y = CANNON.y; b.hold = { kind: 'reload', t: 0.35 }; add(500, CANNON.x, CANNON.y - 40, 'RELOAD'); ev('kickCatch', CANNON.x, CANNON.y);
        continue;
      }
      // side lanes end in a kicker, not a drain
      if (b.y > 915 && b.vy >= 0 && (b.x < 110 || b.x > W - 110)) {
        const k = KICKERS[b.x < 800 ? 0 : 1]; b.x = k.x; b.y = k.y; b.hold = { kind: 'kick', t: 0.32 }; add(1000, k.x, k.y - 50, 'KICKBACK'); gain(8); ev('kickCatch', k.x, k.y);
        continue;
      }
      // the star: steer the ball through it
      for (let k = S.starList.length - 1; k >= 0; k--) {
        const so = S.starList[k], s = STAR_SPOTS[so.i], dx = b.x - s[0], dy = b.y - s[1];
        if (dx * dx + dy * dy < 42 * 42) {
          S.starList.splice(k, 1); S.lastStar = so.i;
          S.stars++; add(2500, s[0], s[1] - 30, 'STAR'); gain(15);
          // an aimed launch that takes a far star before anything else: skill shot
          if (b.skill && b.age < 1.2 && Math.hypot(s[0] - CANNON.x, s[1] - CANNON.y) > 150) { add(7500, s[0], s[1] - 70, 'SKILL SHOT'); gain(30); ev('skill', s[0], s[1]); }
          let up = false; if (S.stars % 3 === 0 && S.mult < 9) { S.mult++; up = true; }
          ev('star', s[0], s[1], 0, { up }); fillStars();
        }
      }
      // ball on ball
      for (let j = 0; j < bi; j++) {
        const o = S.balls[j]; if (o.hold) continue;
        const dx = b.x - o.x, dy = b.y - o.y, d2 = dx * dx + dy * dy;
        if (d2 < 4 * R * R && d2 > 0) {
          const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, pen = (2 * R - d) / 2;
          b.x += nx * pen; b.y += ny * pen; o.x -= nx * pen; o.y -= ny * pen;
          const rv = (b.vx - o.vx) * nx + (b.vy - o.vy) * ny;
          if (rv < 0) { const k = -rv * 0.95; b.vx += nx * k; b.vy += ny * k; o.vx -= nx * k; o.vy -= ny * k; if (-rv > 200) ev('clack', b.x, b.y, -rv); }
        }
      }
      // drained, or lost
      const lost = !(b.x > -50 && b.x < W + 50 && b.y > -50) || Number.isNaN(b.x + b.y + b.vx + b.vy);
      if (b.y > H + 38 || lost) {
        S.balls.splice(bi, 1);
        if (lost || S.saveT > 0) { S.queue++; S.queueT = Math.max(S.queueT, 0.5); ev('saved', b.x, H); }
        else ev('drain', b.x, H);
        continue;
      }
      // never stuck: a ball that sits still with no flipper holding it gets a shove
      const slow = b.vx * b.vx + b.vy * b.vy < 30 * 30;
      b.still = slow && !((inp.left || inp.right) && b.y > 780) && !S.magOn ? b.still + dt : (slow && S.magOn ? b.still + dt * 0.1 : 0); // a ball held on a raised flipper is his to keep
      if (b.still > 2.5) { b.still = 0; b.vx = (rnd() - 0.5) * 700; b.vy = -650; ev('nudge', b.x, b.y); }
    }
    if (S.magOn) S.charge = Math.max(0, S.charge - (S.zeroT > 0 ? 0 : S.magPull > 0 ? 32 : 10) * dt);
    else if (S.state === 'play') S.charge = Math.min(100, S.charge + 2.6 * dt);
    if (S.saveT > 0 && S.balls.length) S.saveT -= dt;
    for (const so of S.starList) so.t += dt;
    if (S.zeroT > 0 && S.balls.length) { S.zeroT -= dt; if (S.zeroT <= 0) { S.zeroT = 0; fillStars(); ev('zeroEnd', 800, 500); } }
    if (S.queue > 0) { S.queueT -= dt; if (S.queueT <= 0) { S.queue--; S.queueT = 0.55; spawn(); } }
    if (S.state === 'play') {
      if (S.waitLaunch) { S.waitT += dt; if (S.waitT > 6) S.launch(S.aim); }
      const live = S.balls.length + S.queue;
      if (S.multiball && live <= 1) { S.multiball = false; S.core = 'closed'; S.targets.fill(0); ev('multiEnd', 800, 500); }
      if (live === 0 && !S.waitLaunch) {
        S.bonus = S.stars * 1000 * S.mult; S.score += S.bonus; S.ballsLeft--;
        if (S.zeroT > 0) { S.zeroT = 0; fillStars(); ev('zeroEnd', 800, 500); }
        if (S.multiball) { S.multiball = false; S.core = 'closed'; S.targets.fill(0); }
        if (S.ballsLeft <= 0) { S.state = 'over'; ev('over', 800, 500); }
        else { ev('ballLost', 800, 500, S.bonus); nextBall(); }
      }
    }
  }
  // the punch: one hard shove away from the cursor (or the way the hand is moving, if the ball is on it)
  function punch(inp) {
    if (S.state !== 'play') return;
    const cost = S.zeroT > 0 ? 0 : PUNCH_COST;
    if (S.charge < cost) { ev('magDead', inp.mx, inp.my); return; }
    S.charge -= cost; let n = 0;
    for (const b of S.balls) {
      if (b.hold) continue;
      let dx = b.x - inp.mx, dy = b.y - inp.my; const d = Math.hypot(dx, dy);
      if (d > PUNCH_R) continue;
      if (d < 30) { const mv = Math.hypot(S.handVX, S.handVY); if (mv > 150) { dx = S.handVX / mv; dy = S.handVY / mv; } else { dx = 0; dy = -1; } } else { dx /= d; dy /= d; }
      const k = 1900 * Math.sqrt(1 - d / PUNCH_R * 0.85);
      b.vx = b.vx * 0.25 + dx * k; b.vy = b.vy * 0.25 + dy * k; n++;
    }
    for (const m of S.moons) { const dx = m.x - inp.mx, dy = m.y - inp.my, d = Math.hypot(dx, dy); if (d < PUNCH_R && d > 1) { const k = 620 * (1 - d / PUNCH_R); m.vx += dx / d * k; m.vy += dy / d * k; } }
    if (n) S.magBlock = 0.35; // let go, so a ball held on the magnet really leaves
    ev('punch', inp.mx, inp.my, n);
  }
  let acc = 0, pmx = 800, pmy = 500;
  // advance by real time; fixed small steps inside
  S.step = (dt, inp) => {
    if (dt > 0) { const k = Math.min(1, dt * 25); S.handVX += ((inp.mx - pmx) / dt - S.handVX) * k; S.handVY += ((inp.my - pmy) / dt - S.handVY) * k; pmx = inp.mx; pmy = inp.my; }
    if (inp.punch) { inp.punch = false; punch(inp); }
    acc += Math.min(dt, 0.05); let n = 0; while (acc >= SUB && n < 40) { sub(SUB, inp); acc -= SUB; n++; } if (n === 40) acc = 0; S.lead = acc; };
  return S;
}
