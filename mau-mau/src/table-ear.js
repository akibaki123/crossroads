// THE TABLE'S EAR (the big improvement round, 22 Dec; his 21 Dec 23:13 "it just fires off randomly"): what is heard of the cards, of a thing
// put back by somebody and of the rakija's stream comes from what is SEEN, on this screen, in the frame it is seen. It reads where the cards
// and the things are drawn and touches nothing. Before it, a card was heard when the engine counted it (his own card 150 ms before it lay down,
// the second of two 130 ms before), the deal while the cut was still being shown, a glass a bot put down 220 ms before it stood.
//
//   const ear = createEar(view);     // view/index.js: once
//   ear.update(dt);                  // last thing of every frame, after everything is placed; dt 0 or a jump = look, say nothing
//
// While it runs `audio.eyes` is true and sound-director.js leaves the cards to it (the plain table has no ear: there the director plays them).
// It also tells audio.js where everyone sits on this screen (audio.seats: left or right, how far), and how full or how heavy the thing in
// somebody's hand is (audio.note), so what is put down next sounds like that.
//
// A card's sound: which kind is its player's way (sound-director.js STYLE), how hard comes from how fast it came down, how dull from how high
// the heap is under it. Nothing here allocates per frame.
import { styleOf } from './sound-director.js';
import { CLOTH_TOP, DECK } from './view/rig.js';
import { LIE_T } from './view/flow.js';

const N = 160;
export const EAR = {
  UP: 0.010,        // m over where it will lie: from here down it is on its way
  TOUCH: 0.0028,    // m: it touches
  HEAP_R: 0.34,     // m round the middle: over the heap
  OFF: 0.012,       // m from its place in the deck: it has left it
  JUMP: 14,         // m/s: nothing on this table moves that fast, so it was put there (a new table, back from another window)
  SOFT: 0.25, HARD: 2.4,   // m/s of a card coming down: a card laid, a card slammed
  BURST: 0.055,     // s between the cards of one grab (many leave the deck in one frame: heard one by one, four at most)
};
const WAY = { card_place: 0.4, card_flick: 0.65, card_slap: 0.8, card_bang: 0.95 };   // how hard each way of putting a card down is by itself
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function createEar(view) {
  const px = new Float32Array(N), py = new Float32Array(N), pz = new Float32Array(N), va = new Float32Array(N), upY = new Float32Array(N);
  const air = new Uint8Array(N), inDeck = new Uint8Array(N), from = new Int8Array(N).fill(-1);
  let seen = false, seatT = 0, cutOn = null, cutBack = false, pourOn = false;
  const puts = [], seats = [], say = { gain: 1, pan: 0, dist: 0, hit: 0.5, soft: 0, pitch: 1 }, queue = [];
  const thing = new Map();
  const ear = { log: null };
  const A = () => view.audio;
  const cam = { r: null };

  function play(name, o) { const a = A(); if (ear.log) ear.log.push({ T: view.T, n: name, ...o }); if (a && a.play) { try { a.play(name, o); } catch (e) { /* sound is optional */ } } }
  // left or right on this screen, and how far from his eyes, of a point on the table
  function where(x, y, z, o) {
    const c = view.camera; if (!c) { o.pan = 0; o.dist = 0; return o; }
    const e = c.matrixWorldInverse.elements, dx = e[0] * x + e[4] * y + e[8] * z + e[12], dy = e[1] * x + e[5] * y + e[9] * z + e[13], dz = e[2] * x + e[6] * y + e[10] * z + e[14];
    o.pan = clamp(dx / Math.max(0.5, Math.hypot(dx, dz)) * 0.9, -0.85, 0.85); o.dist = Math.hypot(dx, dy, dz); return o;
  }
  function tellSeats() {
    const a = A(); if (!a || !a.seats) return;
    for (let s = 0; s < view.n; s++) {
      const p = seats[s] || (seats[s] = { pan: 0, dist: 0 }), who = view.actors[s];
      if (!who || s === view.you || !who.k || !who.k.hc) { p.pan = 0; p.dist = 0; continue; }
      const g = view.gimmicks; where(who.k.hc.x, who.k.hc.y, who.k.hc.z, p);
      if (g && g.panOf) p.pan = g.panOf(s);   // (the same number everyone else's sounds are asked for with: audio.js finds the seat by it)
    }
    seats.length = view.n; a.seats(seats);
  }

  // ---- a card meets the heap
  function touch(id, c, x, y, z) {
    const flow = view.flow, s = view.snap, seat = from[id], mine = seat === view.you || flow.pending.has(id), v = Math.max(0, va[id]);
    const st = styleOf(seat >= 0 && s && s.seats && s.seats[seat] ? s.seats[seat].cast : null);
    const hard = clamp((v - EAR.SOFT) / (EAR.HARD - EAR.SOFT), 0, 1);
    let name = seat < 0 ? 'card_place' : st.card, hit = clamp(0.65 * (WAY[name] || 0.4) + 0.6 * hard, 0, 1), gain = 0.98 + 0.27 * hard;   // (how he puts a card down is his; how fast this one came is on top)
    // his own card sounds as he throws it, not as a character: let down slowly it is laid, thrown hard it slaps
    if (mine) { name = hard > 0.62 ? 'card_slap' : hard > 0.25 ? 'card_flick' : 'card_place'; gain = (name === 'card_slap' ? 0.8 : 1.05) + 0.3 * hard; hit = 0.35 + 0.65 * hard; }
    if (c.kind === 'open') { name = 'card_place'; gain = 0.7; }
    where(x, y, z, say);
    // the heap is in the middle for everyone: it leans to the side of the one who played, so his ears know who
    if (seat >= 0 && !mine && seats[seat]) say.pan = clamp(say.pan * 0.4 + seats[seat].pan * 0.6, -0.8, 0.8);
    say.gain = gain; say.hit = hit; say.soft = clamp((flow.pile ? flow.pile.length : 0) / 45, 0, 1); say.pitch = 1;
    play(name, say);
  }
  // ---- cards leave the deck: the dealer's flick, a draw, the cut
  let burst = 0, burstName = 'card_draw', burstSeat = -1, dealT = -9;
  function leave(id, c) { burst++; burstName = ear.dealing ? 'deal' : 'card_draw'; burstSeat = c.kind === 'you' ? view.you : c.kind === 'fan' ? c.seat : c.task && c.task.a ? c.task.a.seat : c.seat ?? -1; }
  function sayBurst() {
    if (!burst) return; const k = Math.min(4, burst); where(DECK.x, CLOTH_TOP, DECK.z, say); say.hit = 0.4; say.soft = 0; say.pitch = 1;
    if (burstSeat >= 0 && burstSeat !== view.you && seats[burstSeat] && burstName === 'card_draw') say.pan = clamp(say.pan * 0.6 + seats[burstSeat].pan * 0.4, -0.8, 0.8);
    say.gain = burstName === 'deal' ? 0.8 : 1.05; play(burstName, say);
    for (let i = 1; i < k; i++) queue.push({ t: view.T + i * EAR.BURST, n: burstName, pan: say.pan, dist: say.dist, gain: say.gain * (1 - 0.12 * i) });
    burst = 0;
  }

  function cards(dt) {
    const flow = view.flow; if (!flow || !flow.C) return;
    const M = flow.cs.M, top = flow.pileTop() , cut = flow.cut, s = view.snap;
    if ((flow.dealQ && flow.dealQ.length) || (s && s.phase === 'deal')) dealT = view.T;
    ear.dealing = view.T - dealT < 0.25;
    const quiet = !seen || !(dt > 0);
    for (let id = 0; id < N; id++) {
      const c = flow.C[id], e = M[id] && M[id].elements; if (!c || !e) continue;
      const x = e[12], y = e[13], z = e[14], dx = x - px[id], dy = y - py[id], dz = z - pz[id], sp = quiet ? 0 : Math.sqrt(dx * dx + dy * dy + dz * dz) / dt;
      px[id] = x; py[id] = y; pz[id] = z;
      const mine = flow.pending.has(id), k = mine ? 'pile' : c.kind, uy = e[5], was = upY[id]; upY[id] = uy;
      if (k === 'fan') from[id] = c.seat; else if (k === 'you') from[id] = view.you; else if (k === 'deck' || k === 'dealwait') { if (!c.task) from[id] = -1; }
      if (!quiet && inDeck[id] && k === 'you') { inDeck[id] = 0; leave(id, c); air[id] = 0; va[id] = 0; continue; }   // (into his own hand: the hand draws it from its first frame, wherever that is)
      if (quiet || sp > EAR.JUMP) { air[id] = 0; inDeck[id] = k === 'deck' || k === 'dealwait' ? 1 : 0; va[id] = 0; continue; }
      // off the deck
      const cutting = cut && cut.ids && cut.t < 1.6 && cut.ids.includes(id);
      if (inDeck[id]) { if (!cutting && ((k !== 'deck' && k !== 'dealwait') || c.mv || c.task) && (Math.abs(x - DECK.x) + Math.abs(z - DECK.z) > EAR.OFF * 1.5 || y > flow.deckTopY() + (flow.dealQ ? flow.dealQ.length * LIE_T * 1.3 : 0) + EAR.OFF)) { inDeck[id] = 0; if (cut && id === cut.start) from[id] = -1; else leave(id, c); } }
      else if ((k === 'deck' || k === 'dealwait') && !c.mv && !c.task) inDeck[id] = 1;
      // a card everyone is shown, turned over in the hand that drew it
      if (was < -0.1 && uy >= -0.1 && c.task && c.task.kind === 'draw' && c.task.o && c.task.o.shown) { where(x, y, z, say); say.gain = 0.8; say.hit = 0.4; say.soft = 0; say.pitch = 1; play('card_flip', say); }
      // down on the heap
      const near = x * x + z * z < EAR.HEAP_R * EAR.HEAP_R;
      if (!near || (k !== 'pile' && k !== 'open' && !(c.task && c.task.kind === 'play'))) { if (k !== 'pile') { air[id] = 1; va[id] = sp; } continue; }
      let rest = top + LIE_T / 2;
      if (k === 'pile' && !mine) { const i = flow.pile.indexOf(id); if (i >= 0) rest = i < flow.pileH.length ? flow.pileH[i] : rest; } else if (k !== 'open') rest = CLOTH_TOP + LIE_T / 2 > rest ? CLOTH_TOP + LIE_T / 2 : rest;
      const gap = y - rest;
      if (gap > EAR.UP) { air[id] = 1; va[id] = va[id] * 0.4 + sp * 0.6; }
      else if (air[id] && gap <= EAR.TOUCH) { air[id] = 0; touch(id, c, x, y, z); va[id] = 0; }
      else if (air[id]) va[id] = Math.max(va[id] * 0.9, sp);
    }
    if (!quiet) sayBurst(); else burst = 0;
    // the cut: the block lifted off, and laid back on
    if (cut !== cutOn) { cutOn = cut; cutBack = false; if (cut && !quiet) { where(DECK.x, CLOTH_TOP, DECK.z, say); say.gain = 1; say.hit = 0.5; say.soft = 0; say.pitch = 1; play('cut_lift', say); } }
    if (cut && !cutBack && cut.t >= 1.6) { cutBack = true; if (!quiet) { where(DECK.x, CLOTH_TOP, DECK.z, say); say.gain = 1; say.hit = 0.6; say.soft = 0.5; say.pitch = 0.82; play('card_place', say); } }
    seen = true;
  }

  // ---- the things: somebody else's put is heard when the thing stands, a thrown one when it comes down
  ear.put = (T, name, o) => { puts.push({ T, name, o, t: 0 }); };
  function things(dt) {
    const th = view.things, a = A(); if (!th || !th.list) return;
    for (let i = puts.length - 1; i >= 0; i--) {
      const p = puts[i]; p.t += dt;
      if (p.T.by >= 0) { puts.splice(i, 1); continue; }                     // (taken again before it stood)
      const q = p.T.e && p.T.e.group ? p.T.e.group.position : null, sp = q && p.x != null && dt > 0 ? Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z) / dt : 9;
      if (q) { p.x = q.x; p.y = q.y; p.z = q.z; }
      if (sp < 0.12 || p.t > 0.4) { puts.splice(i, 1); play(p.name, p.o); }   // (it stands: it hardly moves any more)
    }
    for (const id in th.list) {
      const T = th.list[id], heavy = T.kind === 'glass' || T.kind === 'bottle' || T.kind === 'rakija' || T.kind === 'bowl' || T.kind === 'radio'; if (!heavy || !T.e || !T.e.group) continue;
      let m = thing.get(id); if (!m) thing.set(id, m = { y: 0, vy: 0, by: -1, quiet: 0, ok: false });
      const g = T.e.group.position, vy = dt > 0 && m.ok ? (g.y - m.y) / dt : 0;
      // in a hand: what it is and how full, so that its next meeting with the table sounds like it
      if (T.by >= 0 && a && a.note) {
        const lv = th.drinks && th.drinks.levelNow ? th.drinks.levelNow(id) : null;
        a.note(T.kind === 'glass' ? 'glass_down' : 'bottle_down', T.kind, lv == null ? 0.5 : T.kind === 'rakija' ? clamp(lv / 10, 0, 1) : clamp(lv, 0, 1));
      }
      if (T.by !== m.by) { m.quiet = 0.3; m.by = T.by; }                     // (a hand took it or let it go: that has its own sound)
      m.quiet -= dt;
      const drawn = !T.drawn || T.drawn.ok;
      if (m.ok && drawn && T.by < 0 && m.quiet <= 0 && m.vy < -0.9 && vy > m.vy * 0.4 && Math.abs(vy) < 12) {   // (it was falling and it is not: it hit something)
        if (a && a.note) { const lv = th.drinks && th.drinks.levelNow ? th.drinks.levelNow(id) : null; a.note(T.kind === 'glass' ? 'glass_down' : 'bottle_down', T.kind, lv == null ? 0.5 : T.kind === 'rakija' ? clamp(lv / 10, 0, 1) : clamp(lv, 0, 1)); }
        where(g.x, g.y, g.z, say); say.hit = clamp((-m.vy - 0.6) / 2.6, 0, 1); say.gain = 0.55 + 0.55 * say.hit; say.soft = g.y < 0.5 ? 1 : 0; say.pitch = 1; m.quiet = 0.14;   // (soft: the carpet or the grass, not the table)
        say.kind = T.kind; play(T.kind === 'glass' ? 'glass_down' : 'bottle_down', say);
      }
      m.vy = vy; m.y = g.y; m.ok = drawn;
    }
    // the rakija's stream: there while it is drawn, gone the frame it is gone; higher as the glass fills
    const D = th.drinks, on = !!(D && D.stream && D.stream.visible) && dt > 0;
    if (a && a.flow && (on || pourOn)) {
      const R = D.st && D.st.rakija, P = R && R.pour, Mi = th.mine, into = Mi && Mi.pour && Mi.pour.aim ? Mi.pour.aim.into : P ? P.into : null;
      if (on) { const q = D.stream.position; where(q.x, q.y, q.z, say); say.gain = into ? 1 : 0.7; say.fill = into ? clamp(D.levelNow(into) ?? 0.5, 0, 1) : 0; say.into = !!into; }
      try { a.flow('pour', on, say); } catch (e) { /* sound is optional */ } pourOn = on;
    }
  }

  ear.update = (dt) => {
    const a = A(); if (!a || !a.play) return; a.eyes = true;
    if ((seatT -= dt) <= 0 || !seats.length) { seatT = 0.12; tellSeats(); }
    for (let i = queue.length - 1; i >= 0; i--) if (queue[i].t <= view.T) { const q = queue[i]; queue.splice(i, 1); say.pan = q.pan; say.dist = q.dist; say.gain = q.gain; say.hit = 0.3; say.soft = 0; say.pitch = 1; play(q.n, say); }
    cards(dt); things(dt);
  };
  ear.dispose = () => { const a = A(); if (a) { a.eyes = false; if (a.flow) a.flow('pour', false); } };
  void cam;
  return ear;
}
