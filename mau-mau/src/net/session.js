// Online play for Mau Mau. Akiman's browser is the host: it runs the engine and the bots; each
// friend's browser sends only its intents and draws what the host sends back. Pure code, no window,
// no document: the check runs it in Node over the loopback transport.
//
// A link (transports.js): sendCtl(obj) reliable and in order (everything here goes on it), onCtl,
// onClose, close(). The unordered channel is not used by this game.
//
// What goes over the wire (all JSON):
//   host -> friend  welcome { host, v, table, phase, mode }    the table as it is (names, characters, who is human) and its rules
//                   seat { you, table }                   the friend's seat (or full {})
//                   state { snap, events }                snapshotFor(his seat) and the events he may see
//                   table { table }                       names/characters changed (someone joined or left)
//                   sync { c, h }                         answer to his clock sync: h = host seconds
//                   closed {}                             the host left: the room is over
//                   no { g: 'beer', id, why }             his beer throw was refused (the bottle was gone, his 5 s, a race lost): his hand puts it back
//   friend -> host  hello { name, cast, v }, intent { i, at }, sync { c }, bye {}
//   (a hello whose v is not this PROTO is answered closed { why: 'version' }: the friend's page is another build)
//
// Races for the pile: every intent carries the moment it was made on its own screen, on the host's
// clock (the friend's clock offset comes from sync pings). The host never takes a time earlier than
// arrival minus that friend's measured one-way delay, nor later than arrival; it runs the engine
// `wait` seconds behind its real clock (at most 150 ms, only while a friend is connected), so every
// intent is judged in the order it was made: the host has no head start.
import * as E from '../engine.js';

export const PROTO = 14; // 14: the swarm (a phone's home moved, seats change hands in the engine; an older page would show things elsewhere; 22 Dec); 13: the chips round (the bowl is a thing: its act 'eat', things.bowl.left in the snapshot, a seed prop's `left`; 21 Dec); 12: the drunk-high round (the snapshot's seats[s].dk, the pool with OUT / DEAD; events 'drunk' { seat, act }; an OUT or DEAD seat's intents refused 'out'; 21 Dec); 11: the phone round (the phones are things: their acts up { on, app, typing }, text { to, body }, snap; the snapshot's things[id].up, typ and a lit phone's box; the old prop phone and snapshot phones gone; 21 Dec); 10: the drinks (a thing's 'pour' { on, into, at } and 'raise' { on, target }, the rakija bottle, the levels lv, pour, drink, raise and spills in the snapshot, events 'thingspill' and act 'cheers'; 21 Dec); 9: the table-life round (the spinner, the coins and the lighters are things: their ids, the acts spin / flick { on } and toss { from, to } with its side and k, a put's side, the snapshot's things[id].side; 21 Dec); 8: the glass fix (a thing's 'drink' { on }, a throw's 'fall', the snapshot's things[id].dr, a 'no' carries its act; 20 Dec); 7: the things (intent `thing`, its `no`, the things' places on the unordered channel `tp`; the things round, 20 Dec); // 2: a hand over a person carries his seat (`to`), not a point of the sender's own picture (the hands round, 18 Dec); 3: the beers (`no`, prop g 'beer'); 4: the phones (a grab shown only once the host takes it, `no` for g 'phone', snapshot `phones`); 5: cards laid face down (the down round: intents down/up, events down/up/flight); 6: the phones and the cards face down together
// a right hand (CONTRACT.md "Everyone's right hand, online"): cleaned on the way in, never a card's face
const WHERE = new Set(['fan', 'table', 'deck', 'air', 'free']), SHAPE = new Set(['open', 'pinch', 'point']);
const fin = (v, lo, hi) => (Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : 0);
export function cleanHand(h, seat) {
  if (!h || typeof h !== 'object') return null;
  const to = Number.isInteger(h.to) && h.to >= 0 && h.to < 12 && h.to !== seat ? h.to : -1; // the person his hand points at (a seat: every screen seats people in its own places)
  return { t: 'hand', seat, where: WHERE.has(h.where) ? h.where : 'air', x: fin(h.x, -3, 3), z: fin(h.z, -3, 3), y: fin(h.y, -1, 3), shape: SHAPE.has(h.shape) ? h.shape : 'open', holding: Math.round(fin(h.holding, 0, 8)), to };
}
const sendHandOn = (link, m) => { const str = JSON.stringify(m); if (link.sendRt) link.sendRt(str); else link.sendCtl(m); };
const readHand = (d) => { try { const m = typeof d === 'string' ? JSON.parse(d) : d; return m && m.t === 'hand' ? m : null; } catch { return null; } };
// his selection (CONTRACT.md "Readable from the other seats"): the ids of the cards he has clicked up in his own fan, at most 4,
// never a face. It travels beside the hand on the same unordered channel: `n` counts up so an old one that arrives late is ignored,
// and its sender repeats it about once a second so a lost one is replaced.
export const MAX_SEL = 4;
export function cleanSel(m, seat) {
  if (!m || typeof m !== 'object' || !Array.isArray(m.ids)) return null;
  const ids = [];
  for (const x of m.ids) { const i = Number(x); if (Number.isInteger(i) && i >= 0 && i < 160 && !ids.includes(i)) ids.push(i); if (ids.length >= MAX_SEL) break; }
  return { t: 'sel', seat, n: Math.round(fin(Number(m.n), 0, 1e9)), ids };
}
// the things' places while they move (CONTRACT.md "Things"): host -> friends on the unordered channel; a lost one is simply replaced by the next
const readTp = (d) => { try { const m = typeof d === 'string' ? JSON.parse(d) : d; return m && m.t === 'tp' && Array.isArray(m.b) ? m : null; } catch { return null; } };
export function cleanTp(m) {
  const b = [];
  for (const r of (m && Array.isArray(m.b) ? m.b : []).slice(0, 24)) if (Array.isArray(r) && typeof r[0] === 'string' && r.length === 8 && r.slice(1).every(Number.isFinite)) b.push([r[0].slice(0, 12), ...r.slice(1, 4).map((x) => x / 1000), ...r.slice(4, 8).map((x) => x / 1000)]);
  return { s: Number.isFinite(m && m.s) ? m.s : 0, b };
}
const readSel = (d) => { try { const m = typeof d === 'string' ? JSON.parse(d) : d; return m && m.t === 'sel' ? m : null; } catch { return null; } };
export const MAX_WAIT = 0.15;
const cleanName = (s, d) => { const t = String(s ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 16); return t || d; };
const INTENTS = new Set(['play', 'draw', 'pass', 'suit', 'lastcard', 'accuse', 'taunt', 'prop', 'cut', 'point', 'hold', 'unhold', 'pause', 'resume', 'flip', 'thing']); // (thing: the things round)
for (const t of ['tidy', 'peek']) INTENTS.add(t);
for (const t of ['down', 'up']) INTENTS.add(t); // (the down round) his cards laid face down in front of him (key C), and picked up // handling the pile (the pile round, 17 Dec): a friend's tidy and peek go to the host's engine like a taunt

// ---------------------------------------------------------------------------------------------
// The table runner (solo and host): an ordered queue of intents in front of the engine, and the bots.
// tick(realNow) judges every intent made up to realNow - wait() in the order it was made, lets the
// clocks and the bots run, and returns every event (unfiltered: the host's own and its friends' copies
// are cut from it by eventFor).
export function createRunner({ game, bots = null, wait = () => 0 }) {
  const R = { g: game, bots, q: [], n: 0, engineNow: game.now, flights: [] };
  // (the down round) a bot's picked-out cards set off from its fan at `at`: the event `flight` with their faces, sent then. It never moves
  // the engine's clock (a pinned seed plays the same game with it as without)
  function flights(target, out) {
    for (let i = 0; i < R.flights.length; i++) {
      const f = R.flights[i]; if (f.at > target) continue;
      R.flights.splice(i--, 1);
      if (R.g.pause) continue; // (frozen: the hand never sets off; its card comes back as 'beaten' when it was due to land)
      const S = R.g.seats[f.seat], ids = f.ids.filter((id) => S.hand.includes(id)); if (!ids.length) continue;
      const ev = { type: 'flight', t: f.at, seat: f.seat, cards: ids.map((id) => ({ id, rank: R.g.cards[id].rank, suit: R.g.cards[id].suit })) };
      out.push(ev);
    }
  }
  R.push = (seat, intent, at, o = null) => { R.q.push({ seat, intent, at: Number.isFinite(at) ? at : R.engineNow, n: R.n++, ...(o || {}) }); };
  // (the mpfix round, 18 Dec) a bot's POSLEDNJA KARTA timed inside its 2 s grace, falling due in a pause: the engine refuses
  // everything said in a pause, so it was lost and the bot was caught after it. A pause stops its clock like the grace's: it is
  // said that long after the resume
  const held = [];
  function unholdSays() {
    if (!held.length || R.g.pause) return;
    for (const h of held.splice(0)) if (h.round === R.g.round) R.q.push({ seat: h.seat, intent: h.intent, at: R.engineNow + h.wait, n: R.n++, later: true });
  }
  // a bot's play is two steps: its swipe starts now (event reach), the card is judged when it lands
  function runBots(t, out) {
    if (!R.bots) return;
    for (let k = 0; k < 40; k++) {
      const ints = R.bots.tick(t); if (!ints.length) break;
      for (const x of ints) {
        if (x.intent.type === 'play' && x.intent.carry > 0) {
          // two or more cards: it picks them out of its fan first (they rise in its fan for BOT_TIMES.SELECT s, the way a person's do when he
          // clicks them), then the swipe starts: the reach event says which cards (ids only) and when the hand sets off
          const beat = x.intent.beat || 0, from = t + beat;
          const lands = from + x.intent.carry, { carry, beat: beat0, sayAfter, ...intent } = x.intent; void carry; void beat0;
          intent.carried = true;
          out.push(E.reach(R.g, x.seat, { type: 'reach', t, seat: x.seat, n: intent.cards.length, drop: intent.drop || { x: 0, z: 0, rot: 0 }, lands, shown: E.shownOf(R.g, x.seat, intent.cards), ...(beat ? { from, ids: intent.cards.slice() } : {}), cards: intent.cards.map((id) => ({ id, rank: R.g.cards[id].rank, suit: R.g.cards[id].suit })) }));
          R.push(x.seat, intent, lands);
          if (beat) R.flights.push({ seat: x.seat, ids: intent.cards.slice(), at: from }); // (the down round) the faces go to every screen when the hand sets off (engine.js MOMENTS: reach, flight)
          if (sayAfter > 0) R.push(x.seat, { type: 'lastcard' }, lands + sayAfter, { later: true }); // POSLEDNJA KARTA just after it lands (inside the 2 s grace)
        } else {
          const { sayAfter, ...intent } = x.intent;
          out.push(...E.act(R.g, x.seat, intent, t).events);
          if (sayAfter > 0) R.push(x.seat, { type: 'lastcard' }, t + sayAfter, { later: true });
        }
      }
    }
  }
  // (the code round, 22 Dec) the seat changes hands: what is still on its way for it is dropped, but for the cards a person who just left had played already
  const GAME = new Set(['play', 'draw', 'pass', 'suit', 'cut', 'lastcard', 'accuse']);
  R.forget = (seat, keepGame = false) => {
    R.q = R.q.filter((x) => x.seat !== seat || (keepGame && !x.intent.carried && !x.later && GAME.has(x.intent.type)));
    R.flights = R.flights.filter((f) => f.seat !== seat); for (let i = held.length - 1; i >= 0; i--) if (held[i].seat === seat) held.splice(i, 1);
  };
  R.nextTime = () => (R.q.length ? Math.min(...R.q.map((x) => x.at)) : null);
  R.tick = (realNow) => {
    const out = [];
    const target = Math.max(R.engineNow, realNow - wait());
    R.q.sort((a, b) => a.at - b.at || a.n - b.n);
    while (R.q.length && R.q[0].at <= target) {
      const x = R.q.shift(), t = Math.max(R.engineNow, x.at);
      out.push(...E.step(R.g, t)); R.engineNow = t;
      if (x.later && R.g.pause) { held.push({ seat: x.seat, intent: x.intent, wait: Math.max(0, x.at - R.g.pause.since), round: R.g.round }); continue; }
      const r = E.act(R.g, x.seat, x.intent, t);
      out.push(...r.events);
      if (!r.ok && x.onRefuse) { try { x.onRefuse(r.why); } catch { /* the asker is gone */ } } // (the beers: the thrower's screen is told, so his hand puts the bottle back)
      unholdSays();
    }
    out.push(...E.step(R.g, target)); R.engineNow = target;
    flights(target, out);
    runBots(target, out);
    out.push(...E.step(R.g, target));
    return out;
  };
  return R;
}

// a frame picture as it travels: a JPEG data URL, small (the page scales it to 256 px before it is sent), anything else is nothing
export const cleanJpeg = (s) => (typeof s === 'string' && s.length < 120000 && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(s) ? s : null);

// the table as the menu and the view see it
export const tableOf = (g) => g.seats.map((S) => ({ seat: S.seat, name: S.name, cast: S.cast, human: S.human, connected: S.connected }));

// ---------------------------------------------------------------------------------------------
// The host. hostSeat: Akiman's own seat. castName(id): a character's name (for a bot taking a seat).
// now(): the host's real clock in seconds (the runner's realNow).
export function createHost({ runner, hostSeat = 0, now, castName = (c) => c, onChange = null, onEvents = null }) {
  const g = runner.g;
  const H = { friends: [], closed: false, notes: [], onChange, onEvents, onHand: null, onSel: null, place: null, picks: '', frame: null, frame2: null }; // (the room round: the host's place, his room picks line and frame picture, sent to every friend: no PROTO bump, an older build ignores them)
  let ids = 0;
  const seated = () => H.friends.filter((f) => f.seat >= 0);
  // how far behind its real clock the host judges: the slowest friend's one-way delay, at most 150 ms
  H.wait = () => { const fs = seated(); if (!fs.length) return 0; let d = 0; for (const f of fs) d = Math.max(d, f.oneWay >= 0 ? f.oneWay : MAX_WAIT); return Math.min(MAX_WAIT, d + 0.02); };
  const sendTable = () => { const table = tableOf(g); for (const f of H.friends) f.link.sendCtl({ t: 'table', table }); };
  H.addLink = (link) => {
    const f = { id: ++ids, link, name: null, seat: -1, cast: null, oneWay: -1, seen: now() };
    H.friends.push(f);
    link.onCtl = (m) => { f.seen = now(); onCtl(f, m); };
    // his right hand: the seat is the one this link sits in, the values cleaned; relayed to everyone else
    link.onRt = (d) => {
      f.seen = now();
      const sm = readSel(d);
      if (sm) { // his selection: only cards that are in his hand now, relayed to everyone else and to the host's own view
        if (f.seat < 0) return;
        const c = cleanSel(sm, f.seat); if (!c) return;
        c.ids = c.ids.filter((id) => g.seats[f.seat].hand.includes(id));
        if (H.onSel) H.onSel(f.seat, c);
        for (const o of seated()) if (o !== f) sendHandOn(o.link, c);
        return;
      }
      const m = readHand(d); if (!m || f.seat < 0) return; const h = cleanHand(m, f.seat); E.setCarry(g, f.seat, h.holding); if (H.onHand) H.onHand(f.seat, h); for (const o of seated()) if (o !== f) sendHandOn(o.link, h);
    };
    link.onClose = () => drop(f);
    link.sendCtl({ t: 'welcome', host: g.seats[hostSeat].name, v: PROTO, table: tableOf(g), phase: g.phase, mode: { ...g.mode }, place: H.place || undefined });
    if (H.picks) link.sendCtl({ t: 'room', picks: H.picks });
    if (H.frame) link.sendCtl({ t: 'frame', jpeg: H.frame });
    if (H.frame2) link.sendCtl({ t: 'frame2', jpeg: H.frame2 });   // (the walls round: the north frame's picture, its own message; an older build ignores it)
    return f;
  };
  function botSeats() { const used = new Set([hostSeat, ...seated().map((f) => f.seat)]); return g.seats.map((S) => S.seat).filter((s) => !used.has(s)); }
  function onCtl(f, m) {
    if (!m || typeof m !== 'object' || H.closed) return;
    if (m.t === 'hello' && f.seat < 0 && m.v !== PROTO) { f.link.sendCtl({ t: 'closed', why: 'version' }); f.link.close(); return; } // a page of another build: its hands would not read here (PROTO)
    if (m.t === 'hello' && f.seat < 0) {
      f.name = cleanName(m.name, 'Friend');
      const free = botSeats();
      if (!free.length) { f.link.sendCtl({ t: 'full' }); return; }
      // the character he picked: its seat if a bot plays it, else the first bot seat becomes it
      const humanCasts = new Set(g.seats.filter((S) => S.human).map((S) => S.cast));
      let cast = typeof m.cast === 'string' && !humanCasts.has(m.cast) ? m.cast : null;
      let seat = cast ? free.find((s) => g.seats[s].cast === cast) : undefined;
      if (seat === undefined) seat = free[0];
      if (!cast) cast = g.seats[seat].cast;
      const swap = g.seats.find((S) => S.seat !== seat && S.cast === cast); // a bot elsewhere wore it: it takes the old one
      if (swap) E.setSeat(g, swap.seat, { cast: g.seats[seat].cast, name: castName(g.seats[seat].cast) });
      runner.forget(seat); const let0 = E.vacate(g, seat, { sober: true });   // (the bot's card in the air, its timed drink, its call: none of it is his)
      f.seat = seat; f.cast = cast;
      E.setSeat(g, seat, { name: f.name, cast, human: true, connected: true }); // he takes the bot's seat and its hand at once
      if (runner.bots) runner.bots.setSeats(botSeats());
      f.link.sendCtl({ t: 'seat', you: seat, table: tableOf(g) });
      const ev = { type: 'join', t: g.now, seat, name: f.name, cast };
      g.log.push(ev);
      announce([...let0, ev]); sendTable();
      f.link.sendCtl({ t: 'state', snap: snapFor(seat), events: [] });
      H.notes.push(`${f.name} took ${castName(cast)}'s seat`);
      if (H.onChange) H.onChange();
    } else if (m.t === 'intent' && f.seat >= 0 && m.i && INTENTS.has(m.i.type)) {
      // the moment it was made on his screen, kept between arrival minus his one-way delay and arrival
      const arr = now(), d = f.oneWay >= 0 ? f.oneWay : 0;
      const at = Math.min(arr, Math.max(arr - d, Number(m.at) || arr));
      const i = m.i, intent = { type: i.type };
      if (Array.isArray(i.cards)) intent.cards = i.cards.slice(0, 8).map(Number);
      if (i.drop && typeof i.drop === 'object') intent.drop = { x: Number(i.drop.x) || 0, z: Number(i.drop.z) || 0, rot: Number(i.drop.rot) || 0 };
      for (const k of ['suit', 'kind', 'g', 'id', 'act']) if (typeof i[k] === 'string') intent[k] = i[k].slice(0, 12);
      if (typeof i.into === 'string') intent.into = i.into.slice(0, 8); else if (i.into === null) intent.into = null; // (the drinks round: the glass a pour's stream lands in)
      for (const k of ['from', 'to', 'at', 'dir']) if (Array.isArray(i[k])) intent[k] = i[k].slice(0, 3).map((x) => (Number.isFinite(Number(x)) ? Math.max(-9, Math.min(9, Number(x))) : 0)); // (the things: places on the even table)
      if (typeof i.text === 'string') intent.text = E.cleanText(i.text.slice(0, 400)); // plain text, capped
      if (Number.isInteger(i.line) && i.line >= 0 && i.line < 8) intent.line = i.line; // (an insult wheel line by its number)
      for (const k of ['target', 'at', 'v', 'sp']) if (Number.isFinite(i[k])) intent[k] = i[k];
      if (typeof i.on === 'boolean') intent.on = i.on; // (the glass fix: a thing's 'drink', his right button held or let go)
      if (i.type === 'peek' && Number.isInteger(i.n) && i.n >= 1 && i.n <= 5) intent.n = i.n; // (the fixes round, 21 Dec: how many cards his peek lifts)
      if (i.fall === true) intent.fall = true; // (the glass fix: a thing let fall from his fist)
      if (intent.type === 'thing') { // (the phone round) a phone's app (a word), typing (on/off: never his keys), a text: whom (a seat) and what (plain text, capped)
        if (typeof i.app === 'string') intent.app = i.app.slice(0, 12);
        if (typeof i.typing === 'boolean') intent.typing = i.typing;
        if (Number.isInteger(i.to) && i.to >= 0 && i.to < 12) intent.to = i.to;
        if (typeof i.body === 'string') intent.body = E.cleanText(i.body.slice(0, 400));
      }
      if (i.type === 'hold' && Number.isFinite(i.ago)) intent.ago = Math.min(1.5, Math.max(0, i.ago)); // the card has been out of the fan this long already (the view tells it a moment late)
      if (intent.type === 'thing') { // a thing taken, put, thrown or knocked: if the host's engine refuses it, his screen is told at once (his hand gives it back)
        const no = (why) => { if (!f.link.closed) f.link.sendCtl({ t: 'no', g: 'thing', id: intent.id ?? null, act: intent.act ?? null, why: String(why || 'no').slice(0, 12) }); };
        if (H.lobby) { no('phase'); return; }
        runner.push(f.seat, intent, at, { onRefuse: no }); return;
      }
      if (intent.type === 'prop' && intent.g === 'beer') { // a beer thrown: if the host's engine refuses it, his screen is told at once (his hand puts the bottle back)
        const no = (why) => { if (!f.link.closed) f.link.sendCtl({ t: 'no', g: intent.g, id: intent.id ?? null, why: String(why || 'no').slice(0, 12) }); };
        if (H.lobby) { no('phase'); return; }
        runner.push(f.seat, intent, at, { onRefuse: no }); return;
      }
      runner.push(f.seat, intent, at);
    } else if (m.t === 'sync' && Number.isFinite(m.c)) {
      f.link.sendCtl({ t: 'sync', c: m.c, h: now() });
      if (Number.isFinite(m.rtt) && m.rtt >= 0) f.oneWay = Math.min(1, m.rtt / 2);
    } else if (m.t === 'bye') { drop(f); f.link.close(); }
  }
  function drop(f) {
    const i = H.friends.indexOf(f); if (i < 0) return;
    H.friends.splice(i, 1);
    if (f.seat >= 0) {
      const seat = f.seat; f.seat = -1;
      E.setSeat(g, seat, { human: false, name: castName(g.seats[seat].cast), connected: true }); // a bot plays on with his hand
      runner.forget(seat, true); const let0 = E.vacate(g, seat);   // (what he held goes down where it stood, his card and his arm go back: a bot never holds a thing. Straight in the engine: an intent could be refused, and was)
      if (runner.bots) runner.bots.setSeats(botSeats());
      const ev = { type: 'leave', t: g.now, seat, name: f.name };
      g.log.push(ev);
      announce([...let0, ev]); sendTable();
      H.notes.push(`${f.name} left · a bot plays the seat`);
      if (H.onChange) H.onChange();
    }
  }
  // while the host waits in his lobby the table shows as 'lobby' (its clocks have not started)
  H.lobby = false;
  const snapFor = (seat) => { const s = E.snapshotFor(g, seat); if (H.lobby) s.phase = 'lobby'; return s; };
  H.snapFor = snapFor;
  function announce(evs) { if (H.onEvents) H.onEvents(evs); for (const f of seated()) f.link.sendCtl({ t: 'state', snap: snapFor(f.seat), events: evs.map((e) => E.eventFor(e, f.seat)) }); }
  // after every tick: each friend gets his snapshot and the events he may see (only when something happened)
  H.send = (events, force = false) => {
    if (!events.length && !force) return;
    for (const f of seated()) f.link.sendCtl({ t: 'state', snap: snapFor(f.seat), events: events.map((e) => E.eventFor(e, f.seat)) });
  };
  H.seats = () => g.seats.map((S) => ({ seat: S.seat, name: S.name, cast: S.cast, human: S.human, friend: H.friends.some((f) => f.seat === S.seat), you: S.seat === hostSeat }));
  H.close = () => { H.closed = true; for (const f of [...H.friends]) { f.link.sendCtl({ t: 'closed' }); f.link.close(); } H.friends.length = 0; };
  H.botSeats = botSeats;
  // the things' places while they move (the host's physics), to every friend: [[id, x, y, z, qx, qy, qz, qw]] in metres
  H.sendThings = (s, list) => { if (!list.length) return; const m = { t: 'tp', s: +s.toFixed(3), b: list.map((r) => [r[0], ...r.slice(1).map((x) => Math.round(x * 1000))]) }; for (const f of seated()) sendHandOn(f.link, m); };
  // the room's picks (one line, `shell:b wallunit:a ...`) and the frame's picture (a small JPEG data URL), to every friend, each in a message of its own
  H.sendRoom = (line) => { H.picks = String(line || '').slice(0, 400); for (const f of H.friends) f.link.sendCtl({ t: 'room', picks: H.picks }); };
  H.sendFrame = (jpeg) => { H.frame = cleanJpeg(jpeg); for (const f of H.friends) f.link.sendCtl({ t: 'frame', jpeg: H.frame }); };   // (jpeg null: the frame goes back to the invented portrait)
  H.sendFrame2 = (jpeg) => { H.frame2 = cleanJpeg(jpeg); for (const f of H.friends) f.link.sendCtl({ t: 'frame2', jpeg: H.frame2 }); };   // (the north frame over the PC: null = its invented seaside photo)
  // the host's own right hand, to every friend
  H.sendHand = (hand) => { const h = cleanHand(hand, hostSeat); if (!h) return; E.setCarry(g, hostSeat, h.holding); for (const f of seated()) sendHandOn(f.link, h); };
  // the host's own selection, to every friend
  H.sendSel = (ids, n) => { const m = cleanSel({ ids, n }, hostSeat); if (!m) return; m.ids = m.ids.filter((id) => g.seats[hostSeat].hand.includes(id)); for (const f of seated()) sendHandOn(f.link, m); };
  return H;
}

// ---------------------------------------------------------------------------------------------
// A friend. nowLocal(): his own clock in seconds. Everything he sees comes in state messages.
export function createGuest({ link, name, cast, nowLocal }) {
  const S = { link, name: cleanName(name, 'Friend'), cast, me: -1, table: null, welcome: null, snap: null, snapAt: 0, closed: false, full: false,
    offset: null, rtt: -1, samples: [], onRefused: null, onWelcome: null, onSeat: null, onState: null, onTable: null, onClosed: null, onHand: null, onSel: null, onThings: null, onRoom: null, onFrame: null, onFrame2: null, received: [] };
  link.onRt = (d) => {
    const tp = readTp(d); if (tp) { if (S.onThings) S.onThings(cleanTp(tp)); return; }
    const sm = readSel(d);
    if (sm) { const c = cleanSel(sm, sm.seat); if (c && Number.isInteger(c.seat) && c.seat !== S.me && S.onSel) S.onSel(c.seat, c); return; }
    const m = readHand(d); if (m && Number.isInteger(m.seat) && m.seat !== S.me && S.onHand) S.onHand(m.seat, m);
  };
  link.onCtl = (m) => {
    if (!m || typeof m !== 'object') return;
    if (m.t === 'welcome') { S.welcome = m; S.table = m.table; if (S.onWelcome) S.onWelcome(m); }
    else if (m.t === 'seat') { S.me = m.you; S.table = m.table; if (S.onSeat) S.onSeat(m); }
    else if (m.t === 'full') { S.full = true; if (S.onSeat) S.onSeat(m); }
    else if (m.t === 'room') { if (typeof m.picks === 'string' && S.onRoom) S.onRoom(m.picks.slice(0, 400)); }   // (the room round)
    else if (m.t === 'frame') { const j = m.jpeg == null ? null : cleanJpeg(m.jpeg); if ((m.jpeg == null || j) && S.onFrame) S.onFrame(j); }   // null = the invented portrait; anything that is not a small JPEG is ignored
    else if (m.t === 'frame2') { const j = m.jpeg == null ? null : cleanJpeg(m.jpeg); if ((m.jpeg == null || j) && S.onFrame2) S.onFrame2(j); }   // (the walls round: the north frame's)
    else if (m.t === 'table') { S.table = m.table; if (S.onTable) S.onTable(m.table); }
    else if (m.t === 'state') { S.snap = m.snap; S.snapAt = nowLocal(); S.received.push(m); if (S.received.length > 50) S.received.shift(); if (S.onState) S.onState(m.snap, m.events || []); }
    else if (m.t === 'sync' && Number.isFinite(m.c) && Number.isFinite(m.h)) {
      const t = nowLocal(), rtt = t - m.c;
      S.samples.push({ rtt, off: m.h + rtt / 2 - t });
      if (S.samples.length > 8) S.samples.shift();
      const best = S.samples.reduce((a, b) => (b.rtt < a.rtt ? b : a)); // the quickest round trip says the most
      S.offset = best.off; S.rtt = best.rtt;
    } else if (m.t === 'no') { if (S.onRefused) S.onRefused({ g: m.g, id: m.id, why: m.why }); // (a beer or a phone grab of his the host refused)
    } else if (m.t === 'closed') { S.closed = true; if (S.onClosed) S.onClosed(m.why === 'version' ? 'version' : 'closed'); }
  };
  link.onClose = () => { if (!S.closed) { S.closed = true; if (S.onClosed) S.onClosed('gone'); } };
  S.join = () => link.sendCtl({ t: 'hello', name: S.name, cast: S.cast, v: PROTO });
  S.sync = () => link.sendCtl({ t: 'sync', c: nowLocal(), rtt: S.rtt });
  // the host's real clock, as well as he can know it
  S.hostNow = () => nowLocal() + (S.offset ?? 0);
  // the engine's clock on the host (the snapshot's `now`), carried forward
  S.engineNow = () => (S.snap ? S.snap.now + (nowLocal() - S.snapAt) + (S.rtt > 0 ? S.rtt / 2 : 0) : 0);
  S.send = (intent) => { if (S.me >= 0 && !S.closed) link.sendCtl({ t: 'intent', i: intent, at: S.hostNow() }); };
  S.sendHand = (hand) => { if (S.me >= 0 && !S.closed) { const h = cleanHand(hand, S.me); if (h) sendHandOn(link, h); } };
  S.sendSel = (ids, n) => { if (S.me >= 0 && !S.closed) { const m = cleanSel({ ids, n }, S.me); if (m) sendHandOn(link, m); } };
  S.leave = () => { try { link.sendCtl({ t: 'bye' }); } catch { /* gone */ } link.close(); };
  return S;
}
