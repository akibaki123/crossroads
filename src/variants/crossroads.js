// Crossroads (15 Dec): air hockey for four. Two normal tables crossed into a plus; each player
// stands at the end of an arm, a real half-table; last one standing. Akiman's asks and verdicts are
// in the project docs (claude/AIR-HOCKEY-NOTES.md). Everything else that was built around it (the
// crazy ten, walls caving in, the round tables, the other places) was deleted at his word on
// 15 Dec ("Delete them for real"); git keeps it.

import { areaRegion, partSDF, puckSDF, settlePuck } from '../arena.js';
import { createBot, skillLevel } from '../bot.js';
import { newShelf, bottles, bottleHit, knockOff, shelfTick, KNOCK, SLOTS, PITCH } from '../shelf.js';
import { TAU, wrap, later, livePucks, endMatch, eliminate, ordinal, dropAt, PALETTE } from './common.js';

// air hockey's own anti-stalling rule (7 seconds to send it back across the centre line): a
// puck that stays in one player's area 7 s blinks for its last 2 and is lifted off the table;
// a new one drops somewhere else
const HOLD = 7;
function seatAt(G, x, y) {
  const a = Math.atan2(y, x);
  for (const p of G.players) {
    if (!p.alive) continue;
    if (p.area) { if (p.area(x, y) <= 0) return p.id; continue; }
    let d = wrap(a - p.b0); if (d < 0) d += TAU;
    if (d < p.b1 - p.b0) return p.id;
  }
  return -1;
}
function royaleHold(G, dt, events) {
  for (const P of G.pucks) {
    if (!P.active || P.dropT > 0) continue;
    const s = seatAt(G, P.x, P.y);
    if (s === P.holdSeat) P.holdT = (P.holdT || 0) + dt; else { P.holdSeat = s; P.holdT = 0; }
    P.warn = P.holdT > HOLD - 2 ? (P.holdT - (HOLD - 2)) / 2 : 0;
    if (P.holdT >= HOLD) {
      P.active = false; P.gone = { x: P.x, y: P.y, vx: 0, vy: 0, t: 0, lift: true };
      events.push({ type: 'taken', seat: s, x: P.x, y: P.y });
      G.taken = (G.taken || 0) + 1;
    }
  }
}
// a wedge of directions round (cx, cy) from angle b0 counter-clockwise to b1: distance, negative inside
function sectorSDF(cx, cy, b0, b1, x, y) {
  const dx = x - cx, dy = y - cy, r = Math.hypot(dx, dy);
  const ray = (b) => { const ux = Math.cos(b), uy = Math.sin(b), t = dx * ux + dy * uy; return t <= 0 ? r : Math.abs(dx * uy - dy * ux); };
  let rel = Math.atan2(dy, dx) - b0; while (rel < 0) rel += TAU; while (rel >= TAU) rel -= TAU;
  const inside = rel <= b1 - b0;
  const d = Math.min(ray(b0), ray(b1));
  return inside ? -d : d;
}

// Crossroads (15 Dec, after the Turning Star: "puck is way too little in your area ... too chaotic
// ... almost no room for tactics"): two normal tables crossed into a plus, four seats. Each arm is a
// real half-table (straight rails, banks, a home position); the player across is a normal duel down
// the long axis, the side arms add the cross shot. The middle square is split by its diagonals, so
// every bit of floor is someone's (four centre lines). Two pucks for four (one for two). The inside
// corners are rounded (a sharp corner tip would fling pucks nobody can read). A knockout walls the
// dead arm off at its mouth and gives its corner of the middle to its neighbours: a T, then either
// a straight table (the two across) or an L (two neighbours).
function buildCross(G) {
  const W = 0.575, L = 0.6, END = W + L, FR = 0.15, alive = () => G.players.filter((p) => p.alive);
  const square = { k: 'box', x: 0, y: 0, hx: W, hy: W, rc: 0.0005 };
  const seats = [], fillets = [];
  for (let k = 0; k < 4; k++) {
    const a = -Math.PI / 2 + k * Math.PI / 2, c = Math.round(Math.cos(a)), sn = Math.round(Math.sin(a));
    const arm = { k: 'box', x: c * (W + L / 2 - 0.05), y: sn * (W + L / 2 - 0.05), hx: L / 2 + 0.05, hy: W, rc: 0.12, ang: a };
    const id = k;
    seats.push({ gx: c * END, gy: sn * END, nx: c, ny: sn, ang: a, arm,
      area: (x, y) => {
        const p = G.players[id];
        const mid = Math.max(partSDF(square, x, y), sectorSDF(0, 0, p.b0, p.b1, x, y));
        return Math.min(partSDF(arm, x, y), mid);
      } });
  }
  // the four inside corners, between seat k and seat k+1 (in the corner they share)
  for (let k = 0; k < 4; k++) {
    const a = -Math.PI / 2 + k * Math.PI / 2 + Math.PI / 4, dx = Math.sign(Math.round(Math.cos(a) * 10)), dy = Math.sign(Math.round(Math.sin(a) * 10));
    fillets.push({ k: 'fillet', x: dx * W, y: dy * W, dx, dy, r: FR, between: [k, (k + 1) % 4] });
  }
  function share() {
    const ps = alive().sort((a, b) => a.ang - b.ang), n = ps.length;
    ps.forEach((p, k) => {
      if (n === 1) { p.b0 = p.ang - Math.PI; p.b1 = p.ang + Math.PI; return; }
      let dp = p.ang - ps[(k - 1 + n) % n].ang; if (dp <= 0) dp += TAU;
      let dn = ps[(k + 1) % n].ang - p.ang; if (dn <= 0) dn += TAU;
      p.b0 = p.ang - dp / 2; p.b1 = p.ang + dn / 2;
    });
  }
  function lay() {
    const live = (k) => G.players[k].alive;
    G.arena.parts = [square, ...seats.filter((st, k) => live(k)).map((st) => st.arm), ...fillets.filter((f) => live(f.between[0]) && live(f.between[1]))];
    // the centre lines: where each living seat's corner of the middle meets the next one's
    const lines = [], ps = alive();
    if (ps.length > 1) for (const p of ps) {
      const c = Math.cos(p.b0), sn = Math.sin(p.b0), r1 = W / Math.max(Math.abs(c), Math.abs(sn)) - 0.01, r0 = 0.02;
      lines.push([c * r0, sn * r0, c * r1, sn * r1]);
    }
    G.arena.lines = lines; G.arenaVer++;
  }
  return {
    parts: [square, ...seats.map((st) => st.arm), ...fillets], seats, lines: [], minPucks: 1,
    bbox: { x0: -END - 0.05, x1: END + 0.05, y0: -END - 0.05, y1: END + 0.05 }, hud: { x: 0, y: 0 },
    init(G) {
      G.arena.gridCell = 0.02; // bots read the table from a 2 cm grid, made again at each knockout
      share(); lay();
    },
    onOut(G, i) {
      // the dead arm is gone (a puck in it is lifted out); its corner of the middle goes to its neighbours
      const st = seats[i], c = Math.round(Math.cos(st.ang)), sn = Math.round(Math.sin(st.ang));
      for (const P of G.pucks) if (P.active && P.x * c + P.y * sn > W - 0.01) { P.active = false; P.gone = { x: P.x, y: P.y, vx: 0, vy: 0, t: 0, lift: true }; }
      share(); lay();
      // a puck in the middle that the new wall now cuts into is set back on the table beside it
      for (const P of G.pucks) if (P.active && P.dropT <= 0 && puckSDF(G, P.x, P.y) > 0) settlePuck(G, P, G.mallets);
    },
    // a new puck waits, still, in front of each living seat in turn (as at a face-off, it's yours to play)
    drop(G) {
      const al = alive(); if (!al.length) return;
      G.dropTurn = ((G.dropTurn ?? -1) + 1) % al.length;
      const p = al[G.dropTurn], r = 0.3;
      dropAt(G, Math.cos(p.ang) * r, Math.sin(p.ang) * r);
    },
  };
}
// The three across the table (seats 1, 2, 3: right, across, left). Each plays a little differently
// around the strength set in the panel; the picture draws them (characters.js).
export const CAST = [
  null, // seat 0 is him (online, the others see him as the fourth goofy person, in blue: characters.js 'hoodie')
  { who: 'twitch', name: 'Twitch', skill: (k) => ({ ...k, reactionMs: k.reactionMs * 0.8, topSpeed: k.topSpeed * 1.12, accel: k.accel * 1.15, overcommit: Math.min(0.6, k.overcommit * 2.5), aimErrorDeg: k.aimErrorDeg * 1.6, likes: 'grudge' }) }, // goes for whoever scored on her last, until she has paid it back
  { who: 'dom', name: 'Big Dom', skill: (k) => ({ ...k, topSpeed: k.topSpeed * 0.86, accel: k.accel * 0.85, readAhead: k.readAhead + 0.15, overcommit: k.overcommit * 0.3, aimErrorDeg: k.aimErrorDeg * 1.1, likes: 'leader' }) }, // shoots at whoever is winning
  { who: 'fancy', name: 'Fancy', skill: (k) => ({ ...k, reactionMs: k.reactionMs * 1.12, aimErrorDeg: k.aimErrorDeg * 0.6, bankLove: 0.25, likes: 'rival' }) }, // banks, and goes for whoever is just ahead of him
];

function placeSetup(G, build) {
  const c = G.cfg, P = build(G);
  G.mode = 'place'; G.place = P;
  G.players = P.seats.map((s, i) => ({ id: i, human: i === 0, name: i === 0 ? 'You' : CAST[i].name, who: i === 0 ? 'hoodie' : CAST[i].who, color: PALETTE[i % PALETTE.length], alive: true, ang: s.ang, score: 0, points: 0, scored: 0, conceded: 0, area: s.area, room: s.room }));
  G.arena = { kind: 'shape', parts: P.parts, obstacles: [], solid: false, lines: P.lines || [], hud: P.hud, bbox: P.bbox, hump: P.hump, humps: P.humps, noCrease: !!P.noCrease,
    goals: P.seats.map((s, i) => ({ owner: i, w: c.goalWidth, open: G.v.game !== 1, cx: s.gx, cy: s.gy, nx: s.nx, ny: s.ny })).concat(P.drains || []) };
  G.story = newStory(); G.say = [];
  if (G.v.game === 1) {
    G.shelf = newShelf();
    G.shelf.homes = P.seats.map((s, i) => ({ owner: i, w: SLOTS * PITCH - 0.06, open: true, cx: s.gx, cy: s.gy, nx: s.nx, ny: s.ny })); // what a bot guards: its whole end wall
    for (const p of G.players) { p.points = bottles(G.shelf, p.id); G.story.worst[p.id] = p.points; }
  }
  if (P.init) P.init(G);
  if (P.lay) P.lay();
  G.mallets = P.seats.map((s, i) => ({ owner: i, kind: 'main', r: c.malletRadius, x: s.gx - s.nx * 0.24, y: s.gy - s.ny * 0.24, vx: 0, vy: 0, on: true, region: areaRegion(G, i) }));
  for (const m of G.mallets) { const q = m.region(m.x, m.y, m); m.x = q.x; m.y = q.y; }
  G.bots = [];
  for (let i = 1; i < G.players.length; i++) G.bots.push(makeBot(G, i));
  G.force = P.force ? (x, y, Pk, vx, vy) => P.force(x, y, Pk, vx, vy) : null;
}
function makeBot(G, i) { const k = skillLevel(G.cfg, G.v.level); return createBot(G, i, CAST[i] ? CAST[i].skill(k) : k, G.seed * 31 + i * 7); }
function placeDrop(G) { G.place.drop(G); }

// What a knockout says, from each seat's own screen (online every screen has its own words).
export function outMessage(G, s) {
  const p = G.players[s]; if (!p || p.alive || !p.place) return '';
  const by = p.outBy >= 0 && p.outBy !== s ? (p.outByName || G.players[p.outBy].name) : null;
  return `Out, ${ordinal(p.place)} of ${G.players.length}${by ? ` · ${by} got you` : ' · your own goal'}`;
}
export function endMessage(G, s) {
  const w = G.match.winner, p = G.players[s];
  if (w === s) return 'You win';
  const wn = w >= 0 && G.players[w] ? G.players[w].name : 'Nobody';
  if (!p || !p.place) return `${wn} wins`;
  if (p.place === 2) return `${outMessage(G, s)} · ${wn} wins`;
  return `${wn} wins · you came ${ordinal(p.place)}`;
}
// the minute is up: the top points win (a tie at the top is a draw); the message is seat 0's view
export function standings(G) { return G.players.map((p, i) => ({ i, name: p.name, points: p.points, scored: p.scored, conceded: p.conceded })).sort((a, b) => b.points - a.points || b.scored - a.scored); }
// Who the point is for. The last player to touch it, with one exception: a shot on its way in that
// the keeper only got a touch on is still the shot of whoever shot it (before 22 Dec that goal was
// nobody's, and half of all goals were like that). A real own goal, his own swing or his own bank, is
// nobody's point.
const SAVE = 0.5; // seconds a keeper's touch counts as a touch on a shot, not as his own play
function follow(G, events) {
  for (const e of events) {
    const P = e.puck; if (!P) continue;
    if (e.type === 'hit') {
      const s = e.side, g = G.arena.goals[s], coming = e.inx * g.nx + e.iny * g.ny;
      const saved = P.by !== undefined && P.by !== s && Math.hypot(e.inx, e.iny) > 0.7 && coming > 0.2;
      if (saved) { P.save = { t: G.t, by: P.by, sp: P.sp, banks: P.banks }; P.by = s; }
      else if (P.by !== s) { P.save = null; P.by = s; }
      P.sp = e.speed; P.banks = 0; P.shotBy = P.save && G.t - P.save.t <= SAVE ? P.save.by : s;
    } else if (e.type === 'rail') P.banks = (P.banks || 0) + 1;
  }
  for (const P of G.pucks) if (P.save && G.t - P.save.t > SAVE) { P.save = null; P.shotBy = P.by; }
}
function creditOf(G, P, against) {
  if (P.save && P.by === against && G.t - P.save.t <= SAVE) return { by: P.save.by, off: true, own: false, speed: P.save.sp || 0, banks: P.save.banks || 0 };
  const by = P.by ?? -1;
  return { by: by === against ? -1 : by, off: false, own: by === against, speed: P.sp || 0, banks: P.banks || 0 };
}

// What has happened between the four in this match: who scored on whom, who owes whom, the best shot.
// The bots read it (whom to go for), the results card tells it.
const newStory = () => ({ pair: [0, 1, 2, 3].map(() => [0, 0, 0, 0]), grudge: [-1, -1, -1, -1], run: [null, null, null, null], own: [0, 0, 0, 0], hard: null, bank: null, leads: 0, lead: -1, worst: [0, 0, 0, 0], golden: false });
const alone = (G) => { let t = -Infinity, w = -1; for (const p of G.players) if (p.points > t) { t = p.points; w = p.id; } else if (p.points === t) w = -1; return w; };
export const level = (G) => { const t = Math.max(...G.players.map((p) => p.points)); return G.players.filter((p) => p.points === t).map((p) => p.id); };
// writes a point into the story and onto its event (what the picture and the sound show)
function tell(G, e, by, on, c) {
  const S = G.story;
  e.own = c.own; e.off = c.off; e.speed = c.speed; e.banks = c.banks; e.revenge = false; e.run = 0;
  if (by >= 0) {
    S.pair[by][on]++;
    e.revenge = S.grudge[by] === on; if (e.revenge) S.grudge[by] = -1;
    S.grudge[on] = by;
    const r = S.run[on]; S.run[on] = r && r.by === by ? { by, n: r.n + 1 } : { by, n: 1 }; e.run = S.run[on].n;
    if (S.run[by] && S.run[by].by === on) S.run[by] = null; // paid back: that run is over
    if (!S.hard || c.speed > S.hard.sp) S.hard = { by, on, sp: c.speed };
    if (c.banks > 0 && (!S.bank || c.banks > S.bank.n)) S.bank = { by, on, n: c.banks };
  } else if (c.own) S.own[on]++;
  for (const p of G.players) S.worst[p.id] = Math.min(S.worst[p.id], p.points);
  const w = alone(G); e.lead = w >= 0 && w !== S.lead ? w : -1;
  if (e.lead >= 0) { if (S.lead >= 0) S.leads++; S.lead = w; }
}

// Level at the top when the minute is up: nobody goes home. All four play on until one is alone at
// the top; after EXTRA seconds of that it's a draw after all.
const EXTRA = 30;
const COUNT = 10; // the last seconds are counted out loud
function clock(G, events) {
  const M = G.match; if (M.phase !== 'play' || M.endsAt == null) return;
  const left = Math.ceil(M.endsAt - G.t);
  if (left <= COUNT && left >= 1 && left !== M.counted) { M.counted = left; events.push({ type: 'count', n: left }); }
  while (G.say.length) events.push(G.say.shift());
}

function endMinute(G) {
  if (G.v.golden === 1 && level(G).length > 1 && G.t < G.match.endsAt + EXTRA) {
    if (!G.match.golden) { G.match.golden = true; G.story.golden = true; G.say.push({ type: 'golden', seats: level(G) }); }
    return;
  }
  G.match.golden = false;
  const st = standings(G), top = st[0], tie = st.length > 1 && st[1].points === top.points;
  const sign = (n) => (n > 0 && !G.shelf ? '+' + n : String(n));
  const mine = G.players[0], myPlace = st.findIndex((r) => r.i === 0) + 1;
  const msg = tie ? `Time! A draw at ${sign(top.points)} · you: ${sign(mine.points)}` : top.i === 0 ? `Time! You win with ${sign(top.points)}` : `Time! ${top.name} wins with ${sign(top.points)} · you: ${sign(mine.points)}, ${ordinal(myPlace)}`;
  for (const P of G.pucks) if (P.active) { P.active = false; P.gone = { x: P.x, y: P.y, vx: 0, vy: 0, t: 0, lift: true }; }
  endMatch(G, tie ? -1 : top.i, msg);
}

// Top Shelf (shelf.js): a puck into the end wall hard enough, on a bottle, sends it to whoever shot it
function shelfHits(G, events) {
  const S = G.shelf, n = events.length;
  shelfTick(G);
  for (let i = 0; i < n; i++) {
    const e = events[i]; if (e.type !== 'rail' || e.strength < KNOCK || !e.puck) continue;
    for (let s = 0; s < 4; s++) {
      const k = bottleHit(G, s, e.x, e.y); if (k < 0) continue;
      const c = creditOf(G, e.puck, s); c.banks = Math.max(0, c.banks - 1); // (the shelf itself isn't a bank)
      const b = knockOff(G, s, k, c.by, events);
      if (!b) break;
      for (const p of G.players) p.points = bottles(S, p.id);
      G.players[s].conceded++; if (c.by >= 0) G.players[c.by].scored++;
      tell(G, b, c.by, s, c);
      break;
    }
  }
}

function placeVariant(id, title, build, feel, why, build2, idea, extra = {}) {
  return {
    id, title, family: 'royale', idea, group: 'royale', place: true,
    feel, why, build: build2,
    numbers: [['level', 'Bots: 0 easy, 1 normal, 2 hard, 3 brutal, 4 demigod', 0, 4, 1], ['perPuck', 'Players per puck', 1, 4, 1], ['matchSeconds', 'Match length (seconds)', 20, 300, 10], ['golden', 'Level at the end: 1 play on until somebody leads, 0 it\'s a draw', 0, 1, 1], ...(extra.numbers || [])],
    defaults: { level: 2, perPuck: 2, matchSeconds: 60, golden: 1, game: 0, ...(extra.defaults || {}) },
    setup(G) { placeSetup(G, build); },
    makeBot,
    target: (G) => Math.max(G.place.minPucks || 1, Math.ceil(G.players.filter((p) => p.alive).length / G.v.perPuck)),
    // opening pucks come in one at a time, so nobody is out before they can act
    start(G) {
      // the clock starts with the first puck (his 16 Dec rule: a match is one minute)
      G.match.endsAt = G.t + 1.2 + G.v.matchSeconds;
      for (let k = 0; k < G.V.target(G); k++) later(G, 1.2 + 1.1 * k, () => placeDrop(G));
    },
    pre(G, dt) {
      if (G.place.pre) G.place.pre(G, dt);
      // a dropped puck that should roll out gets its push as it lands
      for (const P of G.pucks) if (P.launch && P.active && P.dropT <= 0) { P.vx = P.launch.x; P.vy = P.launch.y; P.launch = null; }
    },
    post(G, dt, events) {
      follow(G, events);
      if (G.shelf && G.match.phase === 'play') shelfHits(G, events);
      royaleHold(G, dt, events);
      clock(G, events);
      for (const P of G.pucks) {
        if (!P.active || P.dropT > 0) continue;
        (P.hist || (P.hist = [])).push({ x: P.x, y: P.y, t: G.t });
        while (P.hist.length > 2 && G.t - P.hist[0].t > 1.5) P.hist.shift();
      }
    },
    // his 16 Dec rule: every goal you score is +1, every goal you concede is -1 (an own goal, or one
    // nobody touched, is only the -1; a shot in off the keeper is the shooter's, creditOf); nobody is knocked out; after the minute the table shows the points
    onGoal(G, e) {
      if (e.against < 0) return;
      const a = G.players[e.against], c = creditOf(G, e.puck, e.against); a.points--; a.conceded++;
      e.touched = e.scorer; e.scorer = c.by;
      if (c.by >= 0) { const s = G.players[c.by]; s.points++; s.scored++; }
      tell(G, e, c.by, e.against, c);
    },
    tick(G) {
      if (G.place.tick) G.place.tick(G);
      if (G.match.phase === 'play' && G.match.endsAt != null && G.t >= G.match.endsAt) return endMinute(G);
      const want = G.V.target(G), have = livePucks(G).length + G.queue.length;
      if (have < want && G.match.phase === 'play') later(G, 0.9, () => placeDrop(G));
    },
    hud: (G) => ({ kind: 'ring', golden: !!G.match.golden, big: G.match.golden ? '!' : Math.max(0, Math.ceil((G.match.endsAt ?? G.t + G.v.matchSeconds) - G.t)) }),
  };
}

export const VARIANTS = [
  placeVariant('royale-cross', 'Crossroads', buildCross,
    'Two normal tables crossed into a plus, four players. Your arm is a real half-table: rails, banks, your spot in front of the goal. The player across is a normal duel; the two at the sides can be hit with a cross shot, and can hit you.',
    'Four players on two pucks is about a duel\'s worth of puck each. Knockouts turn it into a T, then a straight table or an L.',
    null, 'mine, after the Turning Star',
    { numbers: [['tells', 'Eyes give away whose goal they\'re shooting at (1 on, 0 off)', 0, 1, 1]], defaults: { tells: 1 } }),
];
