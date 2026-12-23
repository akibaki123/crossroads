// A friend's own hits, on time. The host's table reaches a friend half a round trip late, and their
// hand reaches the host half a round trip late, so a puck they hit used to sail through their mallet
// and jump away a round trip later (100 ms to the other end of the country and back).
// Here their screen shows the pucks as they will be at the moment their hand gets to the host: from
// the last state on, the game's own physics is run forward with the hand they have really made since
// (the host will use that same hand). Nothing is guessed about them; the other three are taken to go on
// for a blink as they were going. When somebody else hits a puck meanwhile, the picture is put right
// over a few frames. Only the pucks are touched, never a mallet, and the host's word is always final.
// Pure code (no window): the check runs it in Node.

import { stepArena } from '../arena.js';

const MOST = 0.25;       // never look further ahead than this (seconds)
const GO_ON = 0.06;      // how long the others' hands are taken to keep going
const SETTLE = 0.045;    // how fast a correction fades (seconds)
const SUB = 0.004;       // the physics' step here (the host's is 1 ms): a quarter of the work, a couple of millimetres off

export function createForesight(G, me) {
  let base = null, prevM = null, prevT = 0;
  const hands = [], off = new Map(), told = [], lastAt = new Map();
  let shown = null;
  const F = { lead: 0 };

  F.hand = (t, x, y) => { hands.push({ t, x, y }); while (hands.length > 2 && t - hands[1].t > 800) hands.shift(); };
  function handAt(t) {
    let k = hands.length - 1; if (k < 0) return null;
    while (k > 0 && hands[k - 1].t >= t) k--;
    const b = hands[k], a = hands[k - 1];
    if (!a || t >= b.t) return b;
    const u = Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t || 1))); return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u };
  }
  // From state B up to `now` (this friend's clock, ms), with the hand made since. `mid`: also where every puck was at that moment.
  function run(B, now, events, mid) {
    const end = Math.max(B.echoT, Math.min(B.echoT + MOST * 1000, now)), h0 = handAt(B.echoT), cut = mid > B.echoT && mid < end;
    const ms = B.mallets.map((m, i) => ({ owner: i, r: G.mallets[i].r, on: m.on, x: i === me && h0 ? h0.x : m.x, y: i === me && h0 ? h0.y : m.y, vx: 0, vy: 0 }));
    const sim = { cfg: G.cfg, arena: G.arena, players: G.players, mallets: ms, pucks: B.pucks.map((p) => ({ ...p, gone: null })), t: B.t, subDt: SUB };
    let at = B.echoT, snap = null;
    const upTo = (stop) => {
      const n = Math.ceil((stop - at) / (1000 / 60) - 1e-6), h = n > 0 ? (stop - at) / n : 0;
      for (let k = 0; k < n; k++) {
        at += h; const on = Math.min((at - B.echoT) / 1000, GO_ON), mine = handAt(at), ev = [];
        stepArena(sim, ms.map((m, i) => (i === me && mine ? { x: mine.x, y: mine.y } : { x: B.mallets[i].x + B.vel[i].x * on, y: B.mallets[i].y + B.vel[i].y * on })), h / 1000, ev);
        if (events) for (const e of ev) if ((e.type === 'hit' && e.mallet === me) || e.type === 'rail') events.push({ at, e });
      }
    };
    if (cut) { upTo(mid); snap = new Map(sim.pucks.map((p) => [p.id, { x: p.x, y: p.y, on: p.active && p.dropT <= 0 }])); }
    upTo(end);
    F.lead = (end - B.echoT) / 1000;
    return { pucks: sim.pucks, snap };
  }
  F.state = (s) => {
    const dt = s.t - prevT;
    const vel = s.mallets.map((m, i) => (prevM && dt > 0 && dt < 0.2 ? { x: (m.x - prevM[i].x) / dt, y: (m.y - prevM[i].y) / dt } : { x: 0, y: 0 }));
    prevM = s.mallets; prevT = s.t;
    base = s.echoSeq >= 0 && s.phase === 'play' ? { t: s.t, echoT: s.echoT, mallets: s.mallets, vel, pucks: s.pucks } : null;
    if (!base) { off.clear(); shown = null; }
  };
  // The pucks of this friend's table put where they belong; returns the hits and bounces that have just
  // happened on this screen (they sound now, not when the host's word of them comes).
  F.look = (now, dt) => {
    if (!base) return [];
    const evs = [], out = [], k = Math.exp(-dt / SETTLE), r = run(base, now, evs, shown ? shown.at : -1), byId = new Map(r.pucks.map((p) => [p.id, p]));
    // what was drawn last frame against what the newest state says about that same moment: the difference is let go of over a few frames
    if (shown && r.snap) for (const [id, q] of r.snap) {
      const w = shown.p.get(id); if (!w || !q.on || !w.on) continue;
      const o = off.get(id) || { x: 0, y: 0 }; o.x += w.x - q.x; o.y += w.y - q.y;
      if (Math.hypot(o.x, o.y) > 0.45) o.x = o.y = 0; // a different story altogether: straight to the truth
      off.set(id, o);
    }
    shown = { at: now, p: new Map(r.pucks.map((p) => [p.id, { x: p.x, y: p.y, on: p.active && p.dropT <= 0 }])) };
    for (const P of G.pucks) {
      const p = byId.get(P.id); if (!p || !P.active) continue;
      const o = off.get(P.id) || { x: 0, y: 0 }; o.x *= k; o.y *= k;
      P.x = p.x + o.x; P.y = p.y + o.y; P.vx = p.vx; P.vy = p.vy; P.dropT = p.dropT;
      const m = G.mallets[me], dx = P.x - m.x, dy = P.y - m.y, d = Math.hypot(dx, dy), R = m.r + G.cfg.puckRadius;
      if (m.on && P.dropT <= 0 && d < R && d > 1e-6) { P.x = m.x + dx / d * R; P.y = m.y + dy / d * R; } // a correction never leaves it inside their own mallet
    }
    for (const id of off.keys()) if (!byId.has(id)) off.delete(id);
    for (const { at, e } of evs) {
      const key = e.type + e.puck.id; if (at <= (lastAt.get(key) ?? -1e9) + 60 || now - at > 60) continue;
      lastAt.set(key, at); told.push({ key, at });
      out.push({ ...e, puck: G.pucks.find((q) => q.id === e.puck.id) || null });
    }
    if (lastAt.size > 60) lastAt.clear();
    return out;
  };
  // the host's word of something this screen has already shown
  F.heard = (e, now) => {
    if (!((e.type === 'hit' && e.mallet === me) || e.type === 'rail')) return false;
    while (told.length && now - told[0].at > 600) told.shift();
    const i = told.findIndex((t) => t.key === e.type + e.puckId); if (i < 0) return false;
    told.splice(i, 1); return true;
  };
  return F;
}
