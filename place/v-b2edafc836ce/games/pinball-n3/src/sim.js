// The whole game without a picture: fixed 1/480 s steps, runs the same at any frame rate and headless.
import { BALL_R, G, MAXV, KINDS, KIND_IDS, UNLOCK, LAND_IDS, LAW_IDS, NOON, LAST_DAY, TUNE, day as dayOf, tier, nameOf } from './data.js';
export const DT = 1 / 480;
const hyp = Math.hypot, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), D2R = Math.PI / 180;
export const FLOOR = 7.4;                                  // no parts under this line in the middle: the flippers' room
export const KNOCK_R = 3.0, BEAM_R = 2.7, GAP = 1.1, WALL_GAP = 1.17,   // the iron ball is 1.01 wide and a wall 0.12 thick: anything tighter wedges it
  CARRY = 0.33, RUSH = 6.5;

// ---- the table: grows by stage (0 the core, 1 left wing, 2 right wing, 3 the top across, 4 the crown above it)
export const SPOTS = ['left', 'right', 'top', 'crown'], T0 = 18, T1 = 25, T2 = 31;
export const RECT = { core: [-7, 0, 7, T0], left: [-15, 7.2, -7, T0], right: [7, 7.2, 15, T0], top: [-15, T0, 15, T1], crown: [-15, T1, 15, T2] };
export const topOf = (st) => st >= 4 ? T2 : st >= 3 ? T1 : T0;
export const spotAt = (x, y) => y >= T1 ? 'crown' : y >= T0 ? 'top' : x < -7 ? 'left' : x > 7 ? 'right' : 'core';
export const bounds = (st) => ({ x0: st >= 1 ? -15 : -7, x1: st >= 2 ? 15 : 7, y1: topOf(st) });
export function outline(st) {
  const arc = (x, y, r, a0, a1) => { const o = []; for (let i = 0; i <= 5; i++) { const a = (a0 + (a1 - a0) * i / 5) * D2R; o.push([x + Math.cos(a) * r, y + Math.sin(a) * r]); } return o; };
  const T = topOf(st), side = (g, wing) => { const o = [[g * 3.6, 3.12], [g * 7, 5.95]], a0 = g < 0 ? 180 : 0; if (wing) o.push([g * 7, 7.2], [g * 10.35, 8.8], [g * 10.17, 9.66], [g * 15, 12.5], ...arc(g * 12, T - 3, 3, a0, 90)); else o.push(...arc(g * 4, T - 3, 3, a0, 90)); return o; };
  return [...side(-1, st >= 1), ...side(1, st >= 2).reverse()];
}
const flip = (side, px, py, len) => { const s = side === 'L'; const rest = (s ? -27 : 207) * D2R, up = (s ? 29 : 151) * D2R; return { side, px, py, len, rest, up, a: rest, w: 0, hitT: 9 }; };
export const FLIP_R0 = 0.36, FLIP_R1 = 0.25, FLIP_W = 13;
export function flippersFor(st) {
  const f = [flip('L', -3.45, 2.75, 2.55), flip('R', 3.45, 2.75, 2.55)];
  if (st >= 1) f.push(flip('L', -10, 9.25, 2.9));
  if (st >= 2) f.push(flip('R', 10, 9.25, 2.9));
  return f;
}
export function rng(seed) { let a = (seed * 2654435761) >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export const strength = (p) => { let s = 0; for (const k in p.traits) s += p.traits[k]; return s; };
export const bodyOf = (tr) => { let b = 'pass'; for (const k in tr) { const x = KINDS[k].body; if (x === 'catch') return 'catch'; if (x === 'solid') b = 'solid'; } return b; };
export const radiusOf = (tr) => { let s = 0, n = 0; for (const k in tr) { s += tier(tr[k]); n++; } return Math.min(1.5, 0.98 + 0.045 * s + 0.1 * (n - 1)); };
export const reachOf = (p) => p.R + ('paddle' in p.traits ? 0.95 : 0);

export function createSim(seed = 1, opt = {}) {
  const rnd = rng(seed);
  const S = {
    seed, t: 0, real: 0, phase: 'start', day: 1, power: 0, dayT: 0, score: 0, best: 0, stage: 0, lands: {}, laws: {}, permBonus: 1,
    ball: null, ballT: 0, spawnSide: 1, sparks: [], parts: [], rocks: [], offers: [], offerT: 3, bought: 0,
    flippers: flippersFor(0), walls: [], hand: { x: 0, y: 9, down: false, part: null, offer: null, px: 0, py: 0, cand: null, moved: false, from: null },
    left: false, right: false, chain: [], chainBest: 0, knocks: 0, knockCd: 0, bt: 0, beams: [], shade: null, shadeT: 10, meteor: null, meteorT: 9, bird: null, birdT: 12,
    choice: null, rush: 0, rushPot: 0, ring: 0, lastHitPay: 0, tired: 0, same: 0, lastHit: 0, dusk: 0, over: null, events: [], echoes: [], kindsSeen: {}, lost: 0, freeLost: 0, lesson: null, taught: opt.lessons === false ? { knock: 1, fire: 1, fuse: 1, burn: 1 } : {}, busyT: -9, busySafe: false, hits: 0, fires: 0, wins: 0, income: 0, idn: 1, lostAt: [], endless: false, slow: 1, windDir: 1,
  };
  const ev = (type, o) => { S.events.push({ type, ...o }); };
  const D = () => dayOf(S.day);
  S.cap = D().cap; S.power = S.cap * 0.5; S.D = D;
  S.load = () => S.phase === 'play' && !(S.rush > 0) ? S.cap / D().secs * (TUNE.floor + 1.3 * S.power / S.cap) * (1 + S.dayT / TUNE.age + Math.pow(S.dayT / (S.day === 1 ? 230 : 150), 4)) : 0;   // heavier the higher it stands, and the longer the day
  S.nParts = () => S.parts.length + (S.hand.part ? 1 : 0);

  function rebuild() {
    const o = outline(S.stage); S.walls = [];
    for (let i = 0; i < o.length - 1; i++) { const [x1, y1] = o[i], [x2, y2] = o[i + 1]; const mx = (x1 + x2) / 2, my = (y1 + y2) / 2; S.walls.push({ x1, y1, x2, y2, bx0: Math.min(x1, x2) - 0.75, bx1: Math.max(x1, x2) + 0.75, by0: Math.min(y1, y2) - 0.75, by1: Math.max(y1, y2) + 0.75, land: S.lands[spotAt(mx * 0.98, my - 0.2)] }); }
    S.guards = [-1, 1].flatMap((g) => [[3.75, 2.35, 1.95, 0.4], [1.95, 0.4, 1.95, -4], [7.3, 5.3, 3.75, 2.35]].map(([a, b, c, d]) => ({ x1: g * a, y1: b, x2: g * c, y2: d, land: null })));   // under the bats: a ball down there can only go on down or back up
    const old = S.flippers; S.flippers = flippersFor(S.stage); for (const f of S.flippers) { const q = old.find((e) => e.px === f.px); if (q) { f.a = q.a; f.w = q.w; } }
  }
  rebuild();
  S.landAt = (x, y) => S.lands[spotAt(x, y)] || null;

  // ---- placing
  const wallDist = (x, y) => { let m = 99; for (const w of S.walls) { const dx = w.x2 - w.x1, dy = w.y2 - w.y1, u = clamp(((x - w.x1) * dx + (y - w.y1) * dy) / (dx * dx + dy * dy), 0, 1); m = Math.min(m, hyp(x - w.x1 - dx * u, y - w.y1 - dy * u)); } return m; };
  S.inside = (x, y) => { const o = outline(S.stage); let c = false; for (let i = 0, j = o.length - 1; i < o.length; j = i++) { const [xi, yi] = o[i], [xj, yj] = o[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
  S.valid = (x, y, reach, skip) => {
    if (y - reach < FLOOR - 0.9 && Math.abs(x) < 8) return false;
    if (!S.inside(x, y) || wallDist(x, y) < reach + WALL_GAP) return false;
    for (const f of S.flippers) if (f.py > 5 && hyp(x - (f.px + (f.side === 'L' ? 1.3 : -1.3)), y - f.py - 0.4) < reach + 2.6) return false;
    for (const p of S.parts) if (p !== skip && hyp(x - p.x, y - p.y) < reach + reachOf(p) + GAP) return false;
    return true;
  };
  S.nearest = (x, y, reach, skip) => {
    if (S.valid(x, y, reach, skip)) return [x, y];
    for (let r = 0.25; r < 7; r += 0.25) for (let i = 0, n = 8 + Math.floor(r * 5); i < n; i++) { const a = i / n * 6.2832 + Math.PI / 2; const X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r; if (S.valid(X, Y, reach, skip)) return [X, Y]; }
    return null;
  };
  const mk = (traits, x, y) => { const p = { id: S.idn++, traits, x, y, body: bodyOf(traits), R: radiusOf(traits), fresh: 1, cd: 0, scd: 0, rcd: 0, fireT: 9, hitT: 9, lastPay: 0, drumN: 0, bank: 0, bankN: 0, arm: S.idn * 0.7, armW: 1.5, whip: 0, aim: Math.PI / 2, asleep: false, born: S.t, hop: 1 }; for (const k in traits) if (!S.kindsSeen[k]) S.kindsSeen[k] = S.t; return p; };
  S.fuseTarget = (x, y, src) => { let b = null, bd = 1e9; for (const p of S.parts) { if (p === src) continue; const d = hyp(p.x - x, p.y - y); if (d < reachOf(p) * 0.95 + 0.35 && d < bd && S.canFuse(p, src)) { b = p; bd = d; } } return b; };
  S.canFuse = (a, b) => { const s = new Set([...Object.keys(a.traits), ...Object.keys(b.traits)]); return s.size <= 3; };
  function fuse(a, b) {
    const k = 1.18 * (S.laws.giant ? 1.33 : 1), same = Object.keys(b.traits).some((q) => q in a.traits);
    for (const q in b.traits) a.traits[q] = q in a.traits ? (a.traits[q] + b.traits[q]) * k : b.traits[q] * (S.laws.giant ? 1.33 : 1.08);
    a.body = bodyOf(a.traits); a.bank += b.bank || 0; a.R = radiusOf(a.traits); a.hop = 1; a.born = S.t;
    if (!S.valid(a.x, a.y, reachOf(a), a)) { const n = S.nearest(a.x, a.y, reachOf(a), a); if (n) [a.x, a.y] = n; }
    ev('fuse', { p: a, x: a.x, y: a.y, same, name: nameOf(a.traits) });
  }

  // ---- pay: every bit of light goes through here
  function add(n, x, y, o = {}) {
    if (S.phase === 'over' || S.phase === 'win') return;
    if (S.rush > 0) { S.score += n; S.rushPot += n / S.cap; S.income += n; ev('pay', { n, x, y, ...o }); return; }
    S.score += n; const q = n / S.cap, g = TUNE.gulp; S.power += S.cap * g * (1 - Math.exp(-q / g));   // the sun swallows at most a fifth of itself in one gulp
    S.income += n;
    ev('pay', { n, x, y, ...o });
  }
  S.inBeam = (x, y) => S.beams.some((b) => hyp(b.x - x, b.y - y) < BEAM_R + 0.5);
  S.boost = (x, y) => {
    const sun = S.power / S.cap; let m = S.permBonus * (S.ring > 0 ? 1.5 : 1);
    if (S.inBeam(x, y)) m *= D().eclipse ? 6 : 3; else if (D().eclipse) m *= 0.5;
    const l = S.landAt(x, y); if (l === 'gold') m *= 2; if (l === 'wind') m *= 1.5;
    if (S.laws.lean) m *= 1 + 0.2 * Math.max(0, D().sockets - S.nParts());
    if (S.laws.crowd) m *= 1 + 0.07 * S.nParts();
    if (S.laws.night && sun < 0.35) m *= 2.5;
    if (S.laws.high && sun > 0.6) m *= 1.8;
    return m;
  };
  const chainMul = () => 1 + 0.3 * Math.max(0, S.chain.length - 1);
  S.chainMul = chainMul;
  function sparksFrom(x, y, n, sp = 13) { for (let i = 0; i < n && S.sparks.length < 34; i++) { const a = rnd() * 6.283; S.sparks.push({ x: x + Math.cos(a) * 0.2, y: y + Math.sin(a) * 0.2, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp + 3, life: S.laws.storm ? 5 : 2.6, cd: 0.12, id: S.idn++ }); } }
  function hit(p, src, o = {}) {
    if (p.asleep) { if (src === 'ball') ev('dull', { x: p.x, y: p.y, p }); return; }
    const b = S.ball, tr = p.traits; let frac = o.frac ?? 1; const dep = o.dep || 0;
    let m = S.boost(p.x, p.y) * frac;
    if (src === 'ball') {
      S.hits++;
      if (!S.chain.includes(p.id)) { S.chain.push(p.id); S.tired *= 0.6; } else if (S.rush <= 0) S.tired++; S.same = S.lastHit === p.id ? S.same + 1 : 0; S.lastHit = p.id; S.chainBest = Math.max(S.chainBest, S.chain.length);
      m *= chainMul() * (0.25 + 0.75 * p.fresh) * Math.pow(0.86, S.tired); p.fresh = 0;
      if (b && b.hot > 0) { m *= b.hotMul; b.hot--; }
      if (b && b.shot > 0) { m *= 2; b.shot = 0; }
      if (b && S.laws.heavy) m *= clamp(hyp(b.vx, b.vy) / 13, 0.7, 2.4);
      p.lastPay = 0;
    } else m *= 0.6 + 0.12 * Math.min(6, S.chain.length);
    const fired = src === 'ball' && p.fireT < 0.17; if (fired) { m *= S.laws.clock ? 4 : 2; }
    let pay = 0, big = false, extra = 0;
    for (const k in tr) {
      const v = tr[k] * KINDS[k].pay;
      if (k === 'bank') { p.bank += v * m; p.bankN++; continue; }
      if (k === 'ring' && b && src === 'ball') pay += v * clamp(hyp(b.vx, b.vy) / 13, 0.5, 2.6);
      else if (k === 'crown') pay += v * Math.min(100, Math.pow(Math.max(1, S.chain.length), 2)) * 0.5;
      else pay += v;
      if (k === 'mirror' && S.lastHitPay && src !== 'spark') extra += Math.min(S.lastHitPay * (0.5 + 0.1 * tier(tr[k])), S.cap * 0.5) * frac;
      if (k === 'drum' && src !== 'spark') { p.drumN++; if (p.drumN >= 4) { p.drumN = 0; pay += tr[k] * 150; big = true; } }
    }
    if (Object.keys(tr).length > 2) m *= 1.4;
    pay = pay * m + extra; if (!tr.mirror && src === 'ball') S.lastHitPay = pay; p.hitT = 0; p.hop = 1; if (fired) S.fires++;
    if (src === 'ball') p.lastPay = pay;
    add(pay, p.x, p.y, { p, src, chain: S.chain.length, fired, big, beam: S.inBeam(p.x, p.y) });
    const l = S.landAt(p.x, p.y);
    if (l === 'echo' && !o.echo) S.echoes.push({ t: 0.42, n: pay * 0.7, x: p.x, y: p.y, p });
    if (l === 'hive' && src === 'ball') sparksFrom(p.x, p.y + p.R + 0.4, 2);
    if (tr.spark && src !== 'spark') sparksFrom(p.x, p.y, 2 + tier(tr.spark) + (fired ? 2 : 0));
    if (tr.relay && dep < 2 && p.rcd <= 0) {
      p.rcd = 0.5; const reach = 5.2 + 0.3 * tier(tr.relay);
      for (const q of S.parts) if (q !== p && hyp(q.x - p.x, q.y - p.y) < reach) { ev('arc', { x: p.x, y: p.y, x2: q.x, y2: q.y }); hit(q, 'relay', { frac: 0.55 * frac, dep: dep + 1 }); act(q, false); }
    }
    if (tr.bell && src !== 'spark' && S.ring < 2.6) { S.ring = 3; for (const q of S.parts) { q.fresh = 1; q.hop = Math.max(q.hop, 0.6); } S.tired = 0; ev('bell', { x: p.x, y: p.y }); }
    if (tr.forge && src === 'ball') { let q = null, bd = 9; for (const o2 of S.parts) if (o2 !== p) { const d = hyp(o2.x - p.x, o2.y - p.y); if (d < bd) { bd = d; q = o2; } } if (q) { for (const k in q.traits) q.traits[k] *= 1.05; q.hop = 1; ev('forge', { x: p.x, y: p.y, x2: q.x, y2: q.y }); } }
    if (tr.lens && b && src === 'ball') { b.hot = 3; b.hotMul = 2 + 0.25 * (tier(tr.lens) - 1); ev('hot', { x: b.x, y: b.y }); }
  }
  // what a part does to the ball when set off (by the click, or by a relay)
  function act(p, clicked) {
    const b = S.ball, tr = p.traits; let near = false;
    if (tr.paddle) { let s = 1; if (b && !b.held) { const rel = Math.atan2(b.y - p.y, b.x - p.x); let d = (rel - p.arm) % Math.PI; if (d < 0) d += Math.PI; s = d < Math.PI / 2 ? 1 : -1; } p.whip = 0.26; p.armW = 23 * s; }
    if (!b || b.held) return false;
    const dx = b.x - p.x, dy = b.y - p.y, d = hyp(dx, dy) || 1e-6;
    near = d < reachOf(p) + BALL_R + 1.5;
    if (tr.pop && d < p.R + 2.6) { const s = 19 + tier(tr.pop); b.vx = b.vx * 0.25 + dx / d * s; b.vy = b.vy * 0.25 + dy / d * s; near = true; ev('blast', { x: p.x, y: p.y, r: p.R + 2.6 }); }
    return near;
  }
  // clear of every bat through its whole stroke: a ball dropped inside one was squeezed out through the floor
  const offBats = (x, y) => S.flippers.every((f) => { for (let i = 0; i <= 5; i++) { const a = f.rest + (f.up - f.rest) * i / 5, c = Math.cos(a), q = Math.sin(a), u = clamp((x - f.px) * c + (y - f.py) * q, 0, f.len); if (hyp(x - f.px - c * u, y - f.py - q * u) < FLIP_R0 + S.ballR() + 0.1) return false; } return true; });
  function release(p) {                                    // a caught ball leaves
    const b = S.ball; if (!b || b.held !== p) return; const tr = p.traits; b.held = null; p.cd = 0.9;
    const a = p.aim; let sp = 25; if (tr.ring) sp *= 1.3; if (tr.pop) sp += 4; sp = Math.min(MAXV, sp);
    if (tr.warp) {
      const bd = bounds(S.stage); let x = clamp(S.hand.x, bd.x0 + 0.9, bd.x1 - 0.9), y = clamp(S.hand.y, FLOOR, bd.y1 - 0.9);
      let best = null; for (let r = 0; r < 9 && !best; r += 0.3) for (let i = 0; i < 14; i++) { const X = x + Math.cos(i * 0.4488) * r, Y = y + Math.sin(i * 0.4488) * r; if (S.inside(X, Y) && wallDist(X, Y) > 0.7 && offBats(X, Y) && S.parts.every((q) => hyp(q.x - X, q.y - Y) > reachOf(q) + 0.55)) { best = [X, Y]; break; } }
      if (best) { ev('warp', { x: b.x, y: b.y, x2: best[0], y2: best[1] }); [b.x, b.y] = best; }
      if (!tr.cannon) { b.vx = 0; b.vy = 5; b.px = b.x; b.py = b.y; b.inv = p.id; return; }
    }
    b.vx = Math.cos(a) * sp; b.vy = Math.sin(a) * sp; if (!tr.warp) { b.x = p.x + Math.cos(a) * (p.R + BALL_R + 0.05); b.y = p.y + Math.sin(a) * (p.R + BALL_R + 0.05); }
    b.shot = 1; ev('shoot', { x: b.x, y: b.y, a, p });
  }

  // ---- the hand
  S.move = (x, y) => {
    const h = S.hand; h.x = x; h.y = y;
    if (h.down && h.cand && !h.part && hyp(x - h.px, y - h.py) > 0.55) pick(h.cand);
  };
  function pick(p) {
    const h = S.hand; const i = S.parts.indexOf(p); if (i < 0) { h.cand = null; return; }
    if (S.ball && S.ball.held === p) release(p);
    S.busySafe = !S.ball || S.ball.y > 5; S.parts.splice(i, 1); h.part = p; h.from = [p.x, p.y]; h.cand = null; if (h.whiff) { S.power += h.whiff; h.whiff = 0; } ev('pick', { x: p.x, y: p.y, p });
  }
  S.partAt = (x, y) => { let b = null, bd = 1e9; for (const p of S.parts) { const d = hyp(p.x - x, p.y - y); if (d < p.R + 0.5 && d < bd) { b = p; bd = d; } } return b; };
  S.price = (o) => o.free ? 0 : Math.round(S.cap * o.pr * (1 + 0.22 * S.bought));
  S.grab = (i) => {                                        // take a part off the belt
    const o = S.offers[i]; if (!o || S.hand.part || S.hand.offer || (S.phase !== 'play' && S.phase !== 'start')) return false;
    if (S.price(o) >= S.power - S.cap * 0.02) { ev('poor', {}); return false; }
    S.busySafe = !S.ball || S.ball.y > 5; S.hand.offer = o; S.hand.down = true; S.hand.cand = null; S.lesson = null; o.held = true; ev('pick', { p: o, x: S.hand.x, y: S.hand.y, belt: true }); return true;
  };
  S.press = (x, y, carry = false) => {
    const h = S.hand; h.x = x; h.y = y; h.px = x; h.py = y; h.down = true; h.cand = null; h.whiff = 0;
    if (S.phase !== 'play') { const p = S.partAt(x, y); if (S.phase === 'start' && p) h.cand = p; return 'none'; }
    if (S.lesson) S.lesson = null; const B = S.bird; if (B && hyp(B.x - x, B.y - y) < 2.3) { shoo(); return 'bird'; }
    const b = S.ball;
    if (b && b.held && b.held.traits.cannon && !carry) { release(b.held); return 'shoot'; }
    const p = S.partAt(x, y);
    if (p) {
      h.cand = p; if (carry) { pick(p); return 'pick'; }
      if (p.fireT < 0.3 || p.asleep) return 'part';
      const was = p.hitT; p.fireT = 0;
      if (p.traits.bank && p.bank > 0) { const n = p.bank * Math.min(3, 1 + 0.08 * p.bankN); p.bank = 0; p.bankN = 0; ev('cash', { x: p.x, y: p.y }); add(n, p.x, p.y, { p, src: 'bank', big: true, chain: 1 }); p.hop = 1; act(p, true); return 'cash'; }
      const near = act(p, true);
      if (was < 0.14 && p.lastPay) { const e = p.lastPay * (S.laws.clock ? 3 : 1); p.lastPay = 0; S.fires++; add(e, p.x, p.y, { p, src: 'late', fired: true, chain: S.chain.length }); }
      else if (near && p.traits.pop) { hit(p, 'ball'); p.cd = 0.15; }
      else if (!near) { h.whiff = Math.min(S.power, S.cap * 0.008); S.power -= h.whiff; }
      p.hop = 1; ev('fire', { p, x: p.x, y: p.y, near });
      return 'fire';
    }
    if (S.knockCd <= 0) knock(x, y);
    return 'knock';
  };
  function knock(x, y) {
    const b = S.ball, r = KNOCK_R * (S.laws.hand ? 1.5 : 1); S.knockCd = 0.4; let got = false;
    if (b && !b.held) {
      const dx = b.x - x, dy = b.y - y, d = hyp(dx, dy) || 1e-6;
      if (d < r + BALL_R) { const s = 24.5 - 5 * d / r; b.vx = b.vx * 0.15 + dx / d * s; b.vy = b.vy * 0.15 + dy / d * s; got = true; if (S.laws.hand) { b.hot = Math.max(b.hot, 1); b.hotMul = Math.max(2, b.hotMul); } }
    }
    const c = S.cap * (got ? Math.min(0.12, 0.015 * Math.pow(2, S.knocks)) : 0.008); if (got) S.knocks++; S.power -= c;
    ev('knock', { x, y, r, got, cost: c });
  }
  S.release = (zone) => {                                  // zone: 'sun' when let go over the sun, 'belt' over the belt
    const h = S.hand; h.down = false; h.cand = null;
    const it = h.part || h.offer; if (!it) return 'none';
    S.busyT = S.t; const isOffer = !!h.offer; h.part = null; h.offer = null; if (isOffer) it.held = false;
    const back = () => { if (isOffer) return 'back'; const n = S.nearest(h.from[0], h.from[1], reachOf(it)); [it.x, it.y] = n || h.from; it.hop = 1; S.parts.push(it); ev('drop', { x: it.x, y: it.y, p: it }); return 'back'; };
    if (zone === 'sun') { if (isOffer) return 'back'; const g = S.cap * S.burnWorth(it); if (S.laws.burn) S.permBonus *= 1.12; S.dusk = 0; add(g, it.x, it.y, { src: 'burn', big: true, chain: 1 }); ev('burn', { p: it, x: h.x, y: h.y, g }); return 'burn'; }
    if (zone === 'belt') return back();
    const buy = () => { const c = S.price(it); S.power -= c; if (!it.free) S.bought++; const i = S.offers.indexOf(it); if (i >= 0) S.offers.splice(i, 1); if (it.free) S.offers.length = 0; ev('buy', { c, x: h.x, y: h.y }); };
    const f = S.fuseTarget(h.x, h.y, it);
    if (f) { if (isOffer) { if (S.price(it) >= S.power) { ev('poor', {}); return 'back'; } buy(); it.bank = 0; } fuse(f, it); if (S.phase === 'start') begin(); return 'fuse'; }
    if (isOffer && S.parts.length >= D().sockets) { ev('full', {}); return 'back'; }
    const tmp = isOffer ? mk({ ...it.traits }, 0, 0) : it; const n = S.nearest(h.x, h.y, reachOf(tmp));
    if (!n || !S.near(h.x, h.y)) return back();
    if (isOffer) { if (S.price(it) >= S.power) { ev('poor', {}); return 'back'; } buy(); }
    [tmp.x, tmp.y] = n; tmp.hop = 1; S.parts.push(tmp); ev('drop', { x: n[0], y: n[1], p: tmp, fresh: isOffer });
    if (S.phase === 'start') begin(); return 'drop';
  };
  S.near = (x, y) => { const b = bounds(S.stage); return x > b.x0 - 2 && x < b.x1 + 2 && y > -1 && y < b.y1 + 2; };
  S.burnWorth = (p) => clamp(0.07 * strength(p) / D().v, 0.03, 0.35) * (S.laws.burn ? 2 : 1);
  function begin() { S.phase = 'play'; S.ballT = 0.35; S.offerT = 2; ev('begin', {}); }

  // ---- lessons: each job of the hand arrives once, at the moment it is needed, with time almost stopped until he does it
  function teach(kind, o) { if (S.taught[kind] || S.lesson || S.phase !== 'play') return false; S.taught[kind] = S.t; S.lesson = { kind, t: 0, max: 5, ...o }; ev('lesson', { kind }); return true; }
  function lessons() {
    const b = S.ball; if (S.lesson || S.rush > 0 || S.phase !== 'play' || S.hand.part || S.hand.offer) return;
    if (!S.taught.knock && b && !b.held && b.vy < -2 && b.y < 3.2 && b.y > 1.2 && Math.abs(b.x + b.vx * 0.06) < 1.0) return teach('knock', { x: b.x, y: b.y - 1.3 });
    if (!S.taught.fire && S.t > 14 && b && !b.held) for (const p of S.parts) if (p.traits.pop && p.hitT > 1) { const dx = p.x - b.x, dy = p.y - b.y, d = hyp(dx, dy); if (d < p.R + 1.5 && d > p.R + 0.6 && dx * b.vx + dy * b.vy > 0) return teach('fire', { x: p.x, y: p.y }); }
    if (!S.taught.fuse && S.day >= 2 && b && b.y > 8) { const o = S.offers.find((q) => S.price(q) < S.power * 0.6 && q.life > 1 && S.parts.some((p) => Object.keys(q.traits).some((k) => k in p.traits) && S.canFuse(p, q))); if (o) { const p = S.parts.find((q) => Object.keys(o.traits).some((k) => k in q.traits) && S.canFuse(q, o)); return teach('fuse', { x: p.x, y: p.y, offer: o, max: 7 }); } }
    if (!S.taught.burn && S.dusk > 0 && S.parts.length > 1) { const p = S.parts.slice().sort((a, q) => strength(a) - strength(q))[0]; return teach('burn', { x: p.x, y: p.y, max: 7 }); }
  }
  // ---- the belt
  function offer(free, kind) {
    const pool = KIND_IDS.filter((k) => UNLOCK[k] <= S.day && !S.offers.some((o) => k in o.traits));
    const own = pool.filter((k) => S.parts.some((p) => k in p.traits));
    const unseen = pool.filter((k) => !S.kindsSeen[k]);
    let k = kind || (unseen.length && rnd() < 0.4 ? unseen : own.length && rnd() < 0.45 ? own : pool)[0]; if (!kind) { const q = unseen.length && rnd() < 0.4 ? unseen : own.length && rnd() < 0.45 ? own : pool; k = q[Math.floor(rnd() * q.length)]; }
    if (!k) return; const strong = !free && rnd() < 0.28; const traits = { [k]: D().v * (strong ? 2 : 1) };
    if (!free && S.day >= 4 && rnd() < 0.22) { const k2 = pool[Math.floor(rnd() * pool.length)]; if (k2 !== k) traits[k2] = D().v; }
    const n = Object.values(traits).reduce((a, b) => a + b, 0) / D().v;
    S.offers.push({ id: S.idn++, traits, R: radiusOf(traits), body: bodyOf(traits), free, pr: 0.055 + 0.05 * n, life: 0, held: false });
  }
  { // the start: one popper stands, pick your first part of three
    S.parts.push(mk({ pop: 1 }, -3.2, 12.6), mk({ pop: 1 }, 3.2, 12.6), mk({ ring: 1 }, 0, 9.4));
    const q = ['spark', 'cannon', 'paddle', 'warp']; q.splice(Math.floor(rnd() * 4), 1); for (const k of q) offer(true, k);
  }

  // ---- noon
  function noon() {
    S.day++; S.dayT = 0; S.bought = 0; const old = S.cap; S.cap = D().cap; S.power = S.cap * (0.36 + 0.3 * (1 - Math.exp(-S.rushPot * 0.7))); S.dusk = 0; ev('noon', { day: S.day, old, start: S.power / S.cap });
    if (S.day === LAST_DAY + 1 && !S.endless) { S.phase = 'win'; S.wins = 1; S.power = S.cap; ev('win', {}); return; }
    const what = NOON[S.day - 2] || (S.day % 2 ? 'law' : null); if (!what) return;
    let opts; const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    if (what === 'land') { const used = Object.values(S.lands); opts = shuffle(LAND_IDS.filter((l) => !used.includes(l))).slice(0, 2); }
    else opts = shuffle(LAW_IDS.filter((l) => !S.laws[l])).slice(0, 3);
    if (!opts.length) return;
    S.choice = { what, opts, spot: what === 'land' ? SPOTS[S.stage] : null, t: 0, max: 14 }; S.phase = 'choice'; S.hand.down = false; ev('choice', { what });
  }
  S.choose = (i) => {
    const c = S.choice; if (!c || !c.opts[i]) return false; const o = c.opts[i];
    if (c.what === 'land') { S.lands[c.spot] = o; S.stage++; rebuild(); ev('grow', { spot: c.spot, land: o }); } else { S.laws[o] = S.t; ev('law', { law: o }); }
    S.choice = null; S.phase = 'play'; S.hand.cand = null; if (S.day === 2) { const k = Object.keys((S.parts.find((p) => !p.traits.pop) || S.parts[0] || { traits: { pop: 1 } }).traits)[0]; S.offers.length = Math.min(3, S.offers.length); offer(false, k); } return true;
  };
  S.goOn = () => { if (S.phase === 'win') { S.endless = true; S.phase = 'play'; } };

  // a jump ahead for looking and testing (?day=7): the ground, rules and a fused machine such a day would have
  S.jump = (n) => {
    S.phase = 'play'; S.offers.length = 0; S.taught = { knock: 1, fire: 1, fuse: 1, burn: 1 }; const pick = (a) => a[Math.floor(rnd() * a.length)];
    for (let d = 2; d <= n; d++) { const w = NOON[d - 2]; if (w === 'land') { S.lands[SPOTS[S.stage]] = pick(LAND_IDS.filter((l) => !Object.values(S.lands).includes(l))); S.stage++; } else if (w) S.laws[pick(LAW_IDS.filter((l) => !S.laws[l]))] = 1; }
    S.day = n; rebuild(); S.parts.length = 0; const b = bounds(S.stage), pool = KIND_IDS.filter((k) => UNLOCK[k] <= n);
    for (let i = 0, tries = 0; i < D().sockets - 1 && tries < 300; tries++) { const tr = {}; for (let k = 0; k < 1 + (rnd() < 0.62) + (rnd() < 0.3 && n > 4); k++) tr[pick(pool)] = D().v * (0.8 + rnd() * 2); const x = b.x0 + 2 + rnd() * (b.x1 - b.x0 - 4), y = FLOOR + 1 + rnd() * (b.y1 - FLOOR - 3); const p = mk(tr, x, y), at = S.nearest(x, y, reachOf(p)); if (!at || hyp(at[0] - x, at[1] - y) > 2) continue; [p.x, p.y] = at; S.parts.push(p); i++; }
    S.cap = D().cap; S.power = S.cap * 0.55; S.ballT = 0.4; S.shadeT = 4; S.meteorT = 7; S.birdT = 13; offer(false); offer(false);
  };
  // ---- what the later days bring
  const richest = () => { let b = null; for (const p of S.parts) if (!b || strength(p) > strength(b)) b = p; return b; };
  function shoo() {
    const B = S.bird; if (B.part) { const p = B.part; const n = S.nearest(B.x, B.y, reachOf(p)) || S.nearest(B.from[0], B.from[1], reachOf(p)); if (n) { [p.x, p.y] = n; p.hop = 1; S.parts.push(p); ev('drop', { x: p.x, y: p.y, p }); } }
    ev('shoo', { x: B.x, y: B.y }); S.bird = null; S.birdT = 20; add(S.cap * 0.05, B.x, B.y, { src: 'bird', big: true, chain: 1 });
  }
  function days(dt) {
    const d = D(), bd = bounds(S.stage), W = bd.x1 - bd.x0, cx = (bd.x0 + bd.x1) / 2;
    S.bt += dt; const nB = S.day >= 2 || S.t > 28 ? 1 + (S.laws.beams ? 1 : 0) : 0;
    while (S.beams.length < nB) S.beams.push({ x: 0, y: 12 }); S.beams.length = nB;
    S.beams.forEach((b, i) => { const t = S.bt * 0.14 + i * 2.4 + 0.6; const y0 = 9.5, y1 = bd.y1 - 2.6; b.y = (y0 + y1) / 2 + (y1 - y0) / 2 * Math.sin(t * 1.31 + 1.0 + i); const half = b.y > 12.5 ? (W / 2 - 2.6) : 4.4; const c = b.y > 12.5 ? cx : 0; const tx = c + half * Math.sin(t * 1.9 + i * 1.7); b.x += clamp(tx - b.x, -2.2 * dt, 2.2 * dt); });
    if (d.shade) { if (!S.shade) { S.shadeT -= dt; if (S.shadeT <= 0) { const dir = rnd() < 0.5 ? 1 : -1; S.shade = { dir, x: dir > 0 ? bd.x0 - 5 : bd.x1 + 5, y: 9 + rnd() * (bd.y1 - 13), r: Math.min(5.4, 3.0 + 0.25 * (S.day - 3)), v: (W + 10) / 16 }; ev('shade', {}); } } else { const s = S.shade; s.x += s.dir * s.v * dt; if (s.x < bd.x0 - 6 || s.x > bd.x1 + 6) { S.shade = null; S.shadeT = S.day >= 9 ? 2 : 13; } } }
    for (const p of S.parts) p.asleep = !!(S.shade && hyp(p.x - S.shade.x, p.y - S.shade.y) < S.shade.r);
    if (d.meteor) {
      if (!S.meteor) { S.meteorT -= dt; if (S.meteorT <= 0 && S.parts.length) { const p = rnd() < 0.7 ? richest() : S.parts[Math.floor(rnd() * S.parts.length)]; S.meteor = { x: p.x, y: p.y, t: 0, T: 3.8 }; ev('meteorWarn', { x: p.x, y: p.y }); } }
      else { const m = S.meteor; m.t += dt; if (m.t >= m.T) {
        S.meteor = null; S.meteorT = S.day >= 8 ? 7 : 16; const v = S.parts.filter((p) => hyp(p.x - m.x, p.y - m.y) < p.R + 1.1); ev('impact', { x: m.x, y: m.y, got: v.length });
        for (const p of v) { for (const k in p.traits) p.traits[k] *= 0.6; p.R = radiusOf(p.traits); p.bank *= 0.5; ev('crack', { p, x: p.x, y: p.y }); }
        const n = v.length ? null : S.nearest(m.x, m.y, 1); if (n && hyp(n[0] - m.x, n[1] - m.y) < 2) S.rocks.push({ id: S.idn++, x: n[0], y: n[1], r: 0.95, hp: 3, life: 24, cd: 0 });
        if (S.ball && !S.ball.held) { const dx = S.ball.x - m.x, dy = S.ball.y - m.y, q = hyp(dx, dy) || 1; if (q < 5) { S.ball.vx += dx / q * 9; S.ball.vy += dy / q * 9; } }
      } }
    }
    if (d.bird) {
      if (!S.bird) { S.birdT -= dt; if (S.birdT <= 0 && S.parts.length > 2) { const p = richest(); S.bird = { x: bd.x1 + 9, y: p.y + 7, target: p.id, part: null, from: [p.x, p.y], t: 0 }; ev('bird', {}); } }
      else { const B = S.bird; B.t += dt; if (!B.part) { const p = S.parts.find((q) => q.id === B.target); if (!p) { if (S.hand.part && S.hand.part.id === B.target && B.t < 12) { B.x += Math.sin(B.t * 3) * dt * 3; } else { ev('birdGone', {}); S.bird = null; S.birdT = 18; } } else { const dx = p.x - B.x, dy = p.y - B.y, q = hyp(dx, dy); const v = 5.2; if (q < 0.25) { B.sit = (B.sit || 0) + dt; if (B.sit > 0.5) { B.part = p; B.from = [p.x, p.y]; S.parts.splice(S.parts.indexOf(p), 1); if (S.ball && S.ball.held === p) release(p); ev('stolen', { p, x: p.x, y: p.y }); } } else { B.x += dx / q * v * dt; B.y += dy / q * v * dt; } } }
        else { B.x += 3.4 * dt; B.y += (1.2 + Math.sin(B.t * 5)) * dt; B.part.x = B.x; B.part.y = B.y - 1; if (B.x > bd.x1 + 8) { ev('birdGone', { p: B.part }); S.bird = null; S.birdT = 20; } } }
    }
    for (let i = S.rocks.length - 1; i >= 0; i--) { const r = S.rocks[i]; r.life -= dt; r.cd -= dt; if (r.life <= 0) S.rocks.splice(i, 1); }
  }

  // ---- physics
  function bounce(b, nx, ny, e, sx = 0, sy = 0, fr = 0.06) { const rx = b.vx - sx, ry = b.vy - sy, vn = rx * nx + ry * ny; if (vn >= 0) return 0; const tx = -ny, ty = nx, vt = rx * tx + ry * ty; const nn = -vn * e, tt = vt * (1 - fr * Math.min(1, -vn / 3)); b.vx = sx + nx * nn + tx * tt; b.vy = sy + ny * nn + ty * tt; return -vn; }
  function segHit(b, r, x1, y1, x2, y2, e, cr = 0) { const dx = x2 - x1, dy = y2 - y1, u = clamp(((b.x - x1) * dx + (b.y - y1) * dy) / (dx * dx + dy * dy), 0, 1); const cx = x1 + dx * u, cy = y1 + dy * u; let nx = b.x - cx, ny = b.y - cy; const d = hyp(nx, ny); if (d >= r + cr || d < 1e-9) return 0; nx /= d; ny /= d; b.x = cx + nx * (r + cr); b.y = cy + ny * (r + cr); return bounce(b, nx, ny, e) || 0.0001; }
  function flipHit(b, r, f, main) {
    const c = Math.cos(f.a), s = Math.sin(f.a); const u = clamp(((b.x - f.px) * c + (b.y - f.py) * s) / f.len, 0, 1); const cx = f.px + c * f.len * u, cy = f.py + s * f.len * u, cr = FLIP_R0 + (FLIP_R1 - FLIP_R0) * u;
    if (b.skip === f && b.skipT > S.t && u > 0 && u < 1 && b.vy > 0) {   // just struck: the bat may catch up with it, but only ever carries it on its top side (it used to pass it and push it down through the floor)
      const N = c > 0 ? [-s, c] : [s, -c], h = (b.x - cx) * N[0] + (b.y - cy) * N[1]; if (h < r + cr && h > -r) { b.x += N[0] * (r + cr - h); b.y += N[1] * (r + cr - h); b.leanT = S.t; } return;
    }
    let nx = b.x - cx, ny = b.y - cy; const d = hyp(nx, ny); if (d >= r + cr || d < 1e-9) return; nx /= d; ny /= d; b.x = cx + nx * (r + cr); b.y = cy + ny * (r + cr); b.leanT = S.t;
    const s1 = f.side === 'L' ? 1 : -1;
    if (f.w * s1 > 4 && ny > 0) {                            // the stroke: where on the bat it is met decides where it goes (base: back over your own side, tip: across)
      if (b.skip === f && b.skipT > S.t && b.vx * nx + b.vy * ny > 0) return;   // on its way off this bat; one thrown straight back by a part is a new hit
      const an = (126 - 80 * Math.pow(u, 1.15)) * D2R, sp = 22 + 8.5 * u + (main ? 0 : -4); b.vx = Math.cos(an) * sp * s1; b.vy = Math.sin(an) * sp; b.skip = f; b.skipT = S.t + 0.1;
      if (main) { touch(f, 20, b); f.hitT = 0; ev('flipHit', { x: b.x, y: b.y, v: 26, u }); if (u > 0.86) b.tip = 1; } return;
    }
    const sx = -f.w * (cy + ny * cr - f.py), sy = f.w * (cx + nx * cr - f.px); const j = bounce(b, nx, ny, Math.abs(f.w) > 1 ? 0.22 : 0.3, sx, sy, 0.06);
    if (main) { touch(f, j, b); if (j > 1.5 && f.hitT > 0.08) { f.hitT = 0; ev('flipHit', { x: b.x, y: b.y, v: j }); } }
  }
  function touch(f, j, b) { b.onFlip = 0; if (j > 2 || b.vy > -1) S.knocks = 0; if (S.chain.length && j > 0.6) { ev('chainEnd', { n: S.chain.length }); if (S.laws.chain) S.chain.splice(0, Math.ceil(S.chain.length / 2)); else S.chain.length = 0; } if (j > 0.6) { S.tired = 0; S.same = 0; S.lastHit = 0; } }
  function ballStep(b, main, dt) {
    const land = S.landAt(b.x, b.y); let g = G; if (land === 'moon') g *= 0.36; if (land === 'gold') g *= 1.3; if (main && S.laws.heavy) g *= 1.08;
    b.vy -= g * dt; if (land === 'wind' && !(S.t - b.leanT < 0.12)) b.vx += S.windDir * 9 * dt;   // no wind on a ball that rolls on a wall or a bat: it balanced the slope there and held the ball still const dr = 1 - 0.045 * dt; b.vx *= dr; b.vy *= dr;
    const v = hyp(b.vx, b.vy); if (v > MAXV) { b.vx *= MAXV / v; b.vy *= MAXV / v; }
    b.x += b.vx * dt; b.y += b.vy * dt; const r = main ? S.ballR() : 0.17;
    if (S.rush > 0 && b.y < 1.5 + r && b.y > -1 && b.vy < 0) { b.y = 1.5 + r; b.vy = Math.max(17, -b.vy); b.vx += (rnd() - 0.5) * 9; if (main) ev('floor', { x: b.x, y: b.y }); }
    if (b.y < 5.5) for (const w of S.guards) segHit(b, r, w.x1, w.y1, w.x2, w.y2, 0.4, 0.05);
    for (const w of S.walls) { if (b.x < w.bx0 || b.x > w.bx1 || b.y < w.by0 || b.y > w.by1) continue; const rub = w.land === 'rubber'; const j = segHit(b, r, w.x1, w.y1, w.x2, w.y2, rub ? 1.12 : 0.5, 0.12); if (j) b.leanT = S.t; if (j > 2 && main) ev('wall', { x: b.x, y: b.y, v: j, rub }); if (rub && j > 1 && main) { const q = hyp(b.vx, b.vy); if (q < 11 && q > 0) { b.vx *= 11 / q; b.vy *= 11 / q; } } }
    for (const f of S.flippers) if (Math.abs(b.x - f.px) < 4 && Math.abs(b.y - f.py) < 4) flipHit(b, r, f, main);
  }
  S.ballR = () => BALL_R * (S.laws.heavy ? 1.2 : 1);
  function ballParts(b, dt) {
    const r = S.ballR();
    for (const p of S.parts) {
      const dx = b.x - p.x, dy = b.y - p.y, d = hyp(dx, dy) || 1e-6; if (d > p.R + 3) { if (b.inv === p.id) b.inv = 0; continue; }
      if (p.traits.paddle) {                                 // the arm, two-ended
        const c = Math.cos(p.arm), s = Math.sin(p.arm), L = p.R + 0.95 - 0.2; const u = clamp(dx * c + dy * s, -L, L); let nx = dx - c * u, ny = dy - s * u; const q = hyp(nx, ny);
        if (q < r + 0.2 && q > 1e-9 && Math.abs(u) > p.R * 0.5) { nx /= q; ny /= q; b.x = p.x + c * u + nx * (r + 0.2); b.y = p.y + s * u + ny * (r + 0.2); const w = p.asleep ? 0 : p.armW; const j = bounce(b, nx, ny, 0.55, -w * s * u, w * c * u); if (p.cd <= 0 && j > 0.8) { p.cd = 0.16; if (p.whip > 0) p.fireT = 0; hit(p, 'ball'); } }
      }
      if (p.body === 'pass') { if (d < p.R + r * 0.3) { if (!p.inn) { p.inn = true; const v = hyp(b.vx, b.vy); hit(p, 'ball'); if (p.traits.ring && !p.asleep && v > 0.1) { const t = Math.min(MAXV, Math.max(15, v * (p.fireT < 0.17 ? 1.7 : 1.28))); b.vx *= t / v; b.vy *= t / v; } } } else if (d > p.R + r) p.inn = false; continue; }
      if (d >= p.R + r) { if (b.inv === p.id) b.inv = 0; continue; }
      if (p.body === 'catch' && !p.asleep && p.cd <= 0 && b.inv !== p.id) { b.held = p; b.heldT = 0; b.x = p.x; b.y = p.y; b.vx = b.vy = 0; hit(p, 'ball'); ev('catch', { x: p.x, y: p.y, p }); return; }
      if (p.body === 'catch' && (p.cd > 0 || b.inv === p.id) && !p.asleep) continue;
      const nx = dx / d, ny = dy / d; b.x = p.x + nx * (p.R + r); b.y = p.y + ny * (p.R + r); const j = bounce(b, nx, ny, 0.72);
      if (p.cd <= 0 && j > 0.4) {
        p.cd = 0.13; const big = p.traits.drum && p.drumN === 3; hit(p, 'ball'); if (p.asleep) continue;
        let k = p.traits.pop ? 14 + tier(p.traits.pop) : big ? 20 : 7; if (p.traits.ring) k *= 1.25; if (p.fireT < 0.17) k += 5; if (S.rush > 0) k = Math.max(20, k + 7); const vn = b.vx * nx + b.vy * ny; if (vn < k) { b.vx += nx * (k - vn); b.vy += ny * (k - vn); }
        if (S.same > 2) { const a = (S.idn + S.hits) % 2 ? 0.22 * (S.same - 2) : -0.22 * (S.same - 2), c = Math.cos(a), q = Math.sin(a), vx = b.vx; b.vx = vx * c - b.vy * q; b.vy = vx * q + b.vy * c; }   // no ball bounces on one part for ever
      }
    }
    for (const q of S.rocks) { const dx = b.x - q.x, dy = b.y - q.y, d = hyp(dx, dy) || 1e-6; if (d < q.r + r) { b.x = q.x + dx / d * (q.r + r); b.y = q.y + dy / d * (q.r + r); bounce(b, dx / d, dy / d, 0.8); if (q.cd <= 0) { q.cd = 0.15; q.hp--; add(S.cap * (q.hp <= 0 ? 0.08 : 0.025), q.x, q.y, { src: 'rock', big: q.hp <= 0, chain: 1 }); ev(q.hp <= 0 ? 'rockBreak' : 'rockHit', { x: q.x, y: q.y }); } } }
    for (let i = S.rocks.length - 1; i >= 0; i--) if (S.rocks[i].hp <= 0) S.rocks.splice(i, 1);
  }
  function lose() {
    // the hand was full (or just emptied) when it went: the ball comes back at no cost. Picking a part up when the ball is already going down doesn't count.
    const free = S.busySafe && ((S.hand.part || S.hand.offer) || S.t - S.busyT < 0.5); S.lost++; if (free) S.freeLost++; S.lostAt.push([S.t, S.ball.gx ?? S.ball.x]); const c = free ? 0 : S.cap * D().lost; S.power -= c; S.ball = null; S.ballT = 1.1; S.chain.length = 0; S.knocks = 0;
    for (const p of S.parts) if (p.bank) { p.bank = 0; p.bankN = 0; ev('bankLost', { x: p.x, y: p.y }); } ev('lost', { cost: c, free });
  }
  function spawn() { const y = bounds(S.stage).y1 - 1.6; S.spawnSide = -S.spawnSide; const x = S.spawnSide * 3.4; S.ball = { x, y, px: x, py: y, vx: S.spawnSide * 2.5, vy: -3, held: null, heldT: 0, hot: 0, hotMul: 1, shot: 0, onFlip: 9, inv: 0, ax: x, ay: y, st: 0 }; ev('spawn', { x, y }); }

  function tick(dt) {
    S.t += dt; if (S.phase === 'play' && S.ball) S.dayT += dt; S.windDir = Math.floor(S.t / 4) % 2 ? -1 : 1;
    for (const f of S.flippers) { const on = f.side === 'L' ? S.left : S.right, to = on ? f.up : f.rest, d = to - f.a, m = (on ? FLIP_W : 11) * dt; if (Math.abs(d) <= m) { f.w = d / dt * (Math.abs(d) > 1e-6 ? 1 : 0); f.a = to; } else { f.w = Math.sign(d) * (on ? FLIP_W : 11); f.a += f.w * dt; } f.hitT += dt; }
    S.knockCd -= dt; S.ring = Math.max(0, S.ring - dt);
    for (const p of S.parts) { p.cd -= dt; p.rcd -= dt; p.scd -= dt; p.fireT += dt; p.hitT += dt; p.hop = Math.max(0, p.hop - dt * 5); p.fresh = S.rush > 0 ? 1 : Math.min(1, p.fresh + dt / 1.7); if (p.traits.paddle) { if (p.whip > 0) { p.whip -= dt; if (p.whip <= 0) p.armW = 1.5; } if (!p.asleep) p.arm += p.armW * dt; } if (p.traits.cannon || p.traits.warp) p.aim = Math.atan2(S.hand.y - p.y, S.hand.x - p.x); }
    if (S.phase === 'start') return;
    days(dt); lessons();
    const b = S.ball;
    if (!b) { S.ballT -= dt; if (S.ballT <= 0) spawn(); } else {
      b.px = b.x; b.py = b.y; b.onFlip += dt;
      if (b.held) { b.heldT += dt; if (!S.parts.includes(b.held)) { b.held = null; b.vy = 3; } else if (b.heldT > (b.held.traits.cannon ? 2.2 : 0.42)) release(b.held); }
      else { ballStep(b, true, dt); ballParts(b, dt); }
      // a net under all of it: a ball found outside the walls goes back to where it last was inside. The check fails if this is ever used.
      if (!b.held && b.y > 3.4 && (S.tk2 = (S.tk2 || 0) + 1) % 4 === 0) { if (S.inside(b.x, b.y)) { b.ix = b.x; b.iy = b.y; } else if (b.ix !== undefined) { S.caught = (S.caught || 0) + 1; b.x = b.ix; b.y = b.iy; b.vx *= -0.3; b.vy *= -0.3; } }
      if (!b.held) { if (b.y > 1.4) b.gx = undefined; else if (b.gx === undefined) b.gx = b.x; if (b.y < -2.4) { lose(); } else { const loose = b.onFlip > 0.1 || !(S.left || S.right); b.lazy = hyp(b.vx, b.vy) < 3.4 && loose ? (b.lazy || 0) + dt : 0; if (b.lazy > 3) { b.st = 9; b.lazy = 0; } else if (hyp(b.x - b.ax, b.y - b.ay) > 0.7 || !loose) { b.ax = b.x; b.ay = b.y; b.st = 0; } if (b.st > 8 || (b.st += dt) > 2.2) { b.st = 0; const s = rnd() < 0.5 ? -1 : 1; b.vx = s * 8; b.vy = 10; ev('unstick', { x: b.x, y: b.y }); } } }
    }
    if ((S.tk = (S.tk || 0) + 1) % 4 === 0) { const dts = dt * 4; for (let i = S.sparks.length - 1; i >= 0; i--) {
      const s = S.sparks[i]; s.life -= dts; s.cd -= dts; const sv = hyp(s.vx, s.vy); if (sv > 24) { s.vx *= 24 / sv; s.vy *= 24 / sv; } if (s.life <= 0 || s.y < -2) { S.sparks.splice(i, 1); continue; }
      ballStep(s, false, dts);
      if (s.cd <= 0) for (const p of S.parts) { const dx = s.x - p.x, dy = s.y - p.y, d = hyp(dx, dy); if (d < p.R + 0.17) { s.cd = 0.1; if (p.body === 'solid') { const n = d || 1; s.x = p.x + dx / n * (p.R + 0.18); s.y = p.y + dy / n * (p.R + 0.18); bounce(s, dx / n, dy / n, 0.95); } if (p.scd <= 0) { p.scd = 0.1; hit(p, 'spark', { frac: S.laws.storm ? 0.7 : 0.3 }); } break; } }
    } }
    for (let i = S.echoes.length - 1; i >= 0; i--) { const e = S.echoes[i]; e.t -= dt; if (e.t <= 0) { S.echoes.splice(i, 1); add(e.n, e.x, e.y, { src: 'echo', chain: 1 }); e.p.hop = 1; } }
    // the sun
    if (S.phase !== 'play') return;
    if (S.dusk > 0) { S.dusk -= dt; if (S.power >= S.cap * 0.07) { S.dusk = 0; ev('saved', {}); } else if (S.dusk <= 0) { S.phase = 'over'; S.over = { day: S.day, t: S.t, score: S.score }; ev('over', {}); return; } if (S.power < 0) S.power = 0; }
    else { S.power -= S.load() * dt; if (S.power <= 0) { S.power = 0; S.dusk = 7; ev('dusk', {}); } }
    if (S.rush > 0) { S.rush -= dt; S.power = S.cap; if (S.rush <= 0) { S.rush = 0; noon(); } return; }
    if (S.power >= S.cap) { S.rush = RUSH; S.rushPot = 0; S.dusk = 0; if (S.ball) { S.ball.hot = 0; } ev('rush', { day: S.day }); }
    S.offerT -= dt; if (S.offerT <= 0 && S.offers.length < 4) { offer(false); S.offerT = S.day === 1 ? 4.2 : 5.5; }
    for (let i = S.offers.length - 1; i >= 0; i--) { const o = S.offers[i]; if (!o.held && !o.free) { o.life += dt; if (o.life > 25) S.offers.splice(i, 1); } }
  }
  let acc = 0;
  S.step = (dt) => {
    if (S.phase === 'over' || S.phase === 'win') return; S.real += dt;
    const full = S.phase === 'play' && (S.hand.part || S.hand.offer);
    if (S.phase === 'choice') { const c = S.choice; c.t += dt; if (c.t > c.max) S.choose(0); acc += dt * 0.05; S.slow = 0.05; }
    else if (S.lesson) { S.lesson.t += dt; if (S.lesson.t > S.lesson.max) S.lesson = null; acc += dt * 0.04; S.slow = 0.04; }
    // a full hand slows the ball to a third, so moving a part never costs the ball. The sun keeps its own pace: slow time is not free.
    else if (full) { acc += dt * CARRY; S.slow = CARRY; if (S.rush > 0) S.rush = Math.max(0.01, S.rush - dt * (1 - CARRY)); else if (!S.dusk) S.power -= S.load() * dt * (1 - CARRY); else S.dusk = Math.max(0.01, S.dusk - dt * (1 - CARRY)); }
    else { acc += dt; S.slow = 1; }
    let n = 0; while (acc >= DT - 1e-12 && n++ < 400) { tick(DT); acc -= DT; if (S.phase === 'over' || S.phase === 'win' || S.phase === 'choice' && !S.choice) { break; } }
  };
  S.alpha = () => clamp(acc / DT, 0, 1);
  return S;
}
