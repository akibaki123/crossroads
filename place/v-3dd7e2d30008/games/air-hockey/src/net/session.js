// Online play: Akiman's browser is the host and runs the game; each friend's browser sends only
// its hand and draws what the host sends back. This file is the host's and the friend's side of
// that, over any transport (PeerJS in the browser, a loopback in the check): pure code, no window,
// no document, so the check runs it in Node.
//
// A link (one friend, seen from the host; the host, seen from a friend):
//   sendCtl(obj)   reliable, in order: the lobby, the start of a royale, knockouts, who left
//   sendRt(buf)    unordered: the table 60 times a second (host -> friend), the hand (friend -> host)
//   onCtl, onRt, onClose: set by the session
//   congested()    optional: true while the friend's line is backed up (the host skips a frame for them)
//   close()

import { encodeState, decodeState, withEcho, encodeHand, decodeHand } from './wire.js';
import { startGame, stepGame, setHuman, eliminate, newSession } from '../variants/common.js';
import { unpackShelf } from '../shelf.js';
import { createForesight } from './foresight.js';
import { clampMallet } from '../arena.js';
import { CAST } from '../variants/crossroads.js';

export const PROTO = 2; // 2 (22 Dec): the crown, the shelves, what a goal was, 'again' and 'pick'
export const SEAT_NAMES = ['Hoodie', 'Twitch', 'Big Dom', 'Fancy'];
const cleanName = (s, d) => { const t = String(s ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 16); return t || d; };
const castName = (seat) => (CAST[seat] ? CAST[seat].name : SEAT_NAMES[seat] || 'Bot');
const sameName = (a, b) => String(a).toLowerCase() === String(b).toLowerCase();

// Goals each seat scored and let in this match (an own goal is only one let in).
export const newGoals = () => ({ scored: [0, 0, 0, 0], conceded: [0, 0, 0, 0] });
export function countGoals(g, events) {
  for (const e of events) {
    if (e.type !== 'goal') continue;
    if (e.against >= 0) g.conceded[e.against] = (g.conceded[e.against] || 0) + 1;
    if (e.scorer >= 0 && e.scorer !== e.against) g.scored[e.scorer] = (g.scored[e.scorer] || 0) + 1;
  }
}
// What the card tells beside the points, most telling first (plain facts; online.js words them for
// whoever is reading): who had it in for whom, own goals, the best shot, a match won from the bottom.
export function storyFacts(G) {
  const S = G.story, out = []; if (!S) return out;
  const w = G.match.winner, shelf = !!G.shelf;
  if (S.golden) out.push({ k: 'golden', by: w });
  if (w >= 0 && S.worst[w] <= (shelf ? 1 : -2)) out.push({ k: 'comeback', by: w, n: S.worst[w] });
  let top = null; for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) if (a !== b && S.pair[a][b] >= (shelf ? 4 : 3) && (!top || S.pair[a][b] > top.n)) top = { k: 'bully', by: a, on: b, n: S.pair[a][b] };
  if (top) out.push(top);
  let own = -1; for (let a = 0; a < 4; a++) if (S.own[a] >= 2 && (own < 0 || S.own[a] > S.own[own])) own = a;
  if (own >= 0) out.push({ k: 'own', by: own, n: S.own[own] });
  if (S.bank && S.bank.n >= 2) out.push({ k: 'bank', ...S.bank });
  if (S.hard && S.hard.sp >= 5.5) out.push({ k: 'hard', ...S.hard });
  return out;
}

// The results card's facts once a match is over: the four ranked by points (+1 a goal scored, -1 a
// goal let in), goals scored and let in, the tally. The game's own players[i].points/scored/conceded
// when it keeps them; otherwise counted here from its goal events (same rule).
export function royaleResults(G, goals) {
  const g = goals || newGoals();
  const num = (v, d) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
  const rows = G.players.map((p, i) => {
    const scored = num(p.scored, g.scored[i] || 0), conceded = num(p.conceded, g.conceded[i] || 0);
    return { seat: i, name: p.name, color: p.color, points: num(p.points, scored - conceded), scored, conceded, place: 0 };
  });
  rows.sort((a, b) => b.points - a.points || b.scored - a.scored || a.seat - b.seat);
  rows.forEach((r, k) => { r.place = k > 0 && rows[k - 1].points === r.points ? rows[k - 1].place : k + 1; });
  const S = G.session || { royales: 0, wins: [0, 0, 0, 0] };
  const tie = rows.length > 1 && rows[0].points === rows[1].points;
  return { rows, tie, game: G.shelf ? 1 : 0, story: storyFacts(G), champ: S.champ ?? -1, champRun: S.champRun || 0, picker: rows.length ? rows[rows.length - 1].seat : 0, royales: S.royales, wins: [...S.wins], names: G.players.map((p) => p.name), colors: G.players.map((p) => p.color) };
}

// ---------------------------------------------------------------------------------------------
// The host. makeGame(opts) makes a game the way the page does (createGame('royale-cross', cfg, opts)).
// cfg: the host's whole config (the friends build their table from the same numbers).
// now: the clock the friends' hand times are on (for the echo); cpuNow: a real clock, to time what sending costs.
// me: the side the host himself plays from (0, by a link: as it always was; in the place any of the four, and he may get up: H.getUp).
export function createHost({ name, cfg, numbers = {}, me = 0, makeGame, now = () => 0, cpuNow = () => (globalThis.performance ? globalThis.performance.now() : 0), seedFn = () => (Math.random() * 1e9) | 0 }) {
  const H = {
    name: cleanName(name, 'Host'), cfg, numbers: { ...numbers },
    me, up: false, seats: [0, 1, 2, 3].map((i) => (i === me ? { kind: 'host', name: cleanName(name, 'Host') } : null)),
    friends: [], G: null, royale: 0, seq: 0, goals: newGoals(), results: null, gone: [], startInfo: null, tally: newSession(), tallyOf: [null, null, null, null], again: new Set(), pick: 0, away: false,
    notes: [], onChange: null, sendMs: 0, sendFrames: 0,
  };
  let ids = 0;
  const changed = () => { broadcastLobby(); if (H.onChange) H.onChange(); };
  const inRoyale = () => !!H.G && H.G.match.phase === 'play';
  const seated = () => H.friends.filter((f) => f.seat >= 0);
  // (while the host is up his side is anybody's, the last of all)
  function freeSeat(want = -1) { if (want >= 0 && want < 4 && !H.seats[want]) return want; for (let s = 0; s < 4; s++) if (!H.seats[s] && s !== H.me) return s; return H.seats[H.me] ? -1 : H.me; }
  function lobbyFor(f) {
    return {
      t: 'lobby', host: H.name, you: f.seat, waiting: f.waiting, playing: inRoyale(),
      seats: H.lobby(), again: H.readySeats(), pick: H.pick,
    };
  }
  function broadcastLobby() { for (const f of H.friends) if (f.name) f.link.sendCtl(lobbyFor(f)); }

  H.setName = (n) => { H.name = cleanName(n, 'Host'); if (!H.up) { H.seats[H.me].name = H.name; if (H.G && !inRoyale()) H.G.players[H.me].name = H.name; } changed(); };
  H.setNumbers = (n) => { H.numbers = { ...n }; };

  H.addLink = (link) => {
    const f = { id: ++ids, link, name: null, ping: -1, seen: now(), seat: -1, waiting: false, hand: null, handSeq: -1, handT: -1, usedSeq: -1, usedT: -1 };
    link.onCtl = (m) => { f.seen = now(); onCtl(f, m); };
    link.onRt = (buf) => { f.seen = now(); onHand(f, buf); };
    link.onClose = () => drop(f);
    link.sendCtl({ t: 'welcome', host: H.name, full: H.friends.filter((x) => x.name).length >= (H.up ? 4 : 3), playing: inRoyale(), rejoin: H.gone.some((g) => g.royale === H.royale && inRoyale()), v: PROTO });
    return f;
  };
  function onCtl(f, m) {
    if (!m || typeof m !== 'object') return;
    if (m.t === 'hello' && !f.name) {
      // a page from before the last update: told so in words an old page can show (it only knows how to draw a lobby)
      if (m.v !== PROTO) { f.link.sendCtl({ t: 'lobby', host: 'Your page is out of date: reload it (Ctrl+F5), then join again. This is ' + H.name, you: -1, waiting: true, playing: false, old: true, v: PROTO, seats: H.lobby() }); f.old = true; return; }
      f.name = cleanName(m.name, 'Friend');
      // the same name back while the old link still hangs (no answer for 3 s): the old one is dropped, so its seat comes back
      for (const o of [...H.friends]) if (o !== f && o.name && sameName(o.name, f.name) && now() - o.seen > 3000) { drop(o); o.link.close(); }
      const want = Number.isInteger(m.seat) && m.seat >= 0 && m.seat < 4 ? m.seat : -1; // (in the place he stands at a side of the table: that one. Whoever still holds it is gone, the house lets nobody else stand there)
      { const o = want >= 0 && H.seats[want] && H.seats[want].f; if (o && o !== f) { drop(o); o.link.close(); } }
      const taken = H.friends.filter((x) => x.name && x !== f).length;
      if (taken >= (H.up ? 4 : 3)) { f.link.sendCtl({ t: 'full', host: H.name }); f.full = true; setTimeout0(() => f.link.close()); return; }
      if (!H.friends.includes(f)) H.friends.push(f);
      if (want < 0 && rejoin(f)) { changed(); return; }
      const s = freeSeat(want);
      if (s < 0) f.waiting = true; // takes a free seat when the next match starts
      else if (inRoyale()) { sitIn(f, s); H.notes.push({ at: now(), text: `${f.name} takes over from ${castName(s)}` }); } // mid-match: straight into a bot's seat, points and all
      else { f.seat = s; H.seats[s] = { kind: 'friend', name: f.name, f }; }
      changed();
    } else if (m.t === 'bye') { drop(f); f.link.close(); }
    else if (m.t === 'again' && f.seat >= 0 && !inRoyale()) { H.again.add(f.seat); changed(); }
    else if (m.t === 'pick' && f.seat >= 0) H.choose(f.seat, m.game);
    else if (m.t === 'pong' && typeof m.at === 'number') { f.ping = Math.max(0, now() - m.at); }
  }
  // a friend who left comes back under the same name: their seat back, the bot hands it over.
  // Mid-royale only for the royale they left; in the lobby, their old seat if it's still free.
  function rejoin(f) {
    const gi = H.gone.findIndex((g) => sameName(g.name, f.name)); if (gi < 0) return false;
    const g = H.gone[gi], seat = g.seat;
    if (H.seats[seat]) return false;
    if (inRoyale() && g.royale !== H.royale) return false;
    H.gone.splice(gi, 1);
    if (!inRoyale()) { f.seat = seat; f.waiting = false; H.seats[seat] = { kind: 'friend', name: f.name, f }; }
    else { sitIn(f, seat, true); H.notes.push({ at: now(), text: `${f.name} is back in their seat` }); }
    return true;
  }
  // a friend sits down in the middle of a match: the bot in that seat hands over where it stands
  function sitIn(f, seat, again = false) {
    f.seat = seat; f.waiting = false; H.seats[seat] = { kind: 'friend', name: f.name, f };
    f.hand = null; f.handSeq = -1; f.usedSeq = -1; f.usedT = -1;
    newInSeat(seat, f.name);
    {
      const G = H.G;
      G.players[seat].name = f.name; setHuman(G, seat, true);
      const humans = [], names = [];
      for (let i = 0; i < 4; i++) { if (G.players[i].human) humans.push(i); names.push(G.players[i].name); }
      f.link.sendCtl({ t: 'start', ...H.startInfo, humans, names, you: seat, tally: H.tally, back: true });
      for (const o of H.friends) if (o.name && o !== f) o.link.sendCtl({ t: 'back', seat, name: f.name, royale: H.royale, fresh: !again });
    }
  }
  // the evening's wins belong to people: somebody new in a seat starts from nothing, and not with the crown
  function newInSeat(seat, name) {
    const was = H.tallyOf[seat]; H.tallyOf[seat] = name;
    if (was === null || sameName(was, name)) return;
    H.tally.wins[seat] = 0; if (H.tally.champ === seat) { H.tally.champ = -1; H.tally.champRun = 0; }
  }
  // every so often (the page calls it): the lobby again, with each friend's round trip, and a new ping
  H.ping = () => { broadcastLobby(); const t = now(); for (const f of H.friends) if (f.name) f.link.sendCtl({ t: 'ping', at: t }); };
  function onHand(f, buf) {
    if (f.seat < 0 || !H.G) return;
    const h = decodeHand(buf);
    if (!h || h.royale !== H.royale || h.seq <= f.handSeq) return; // stale, out of order, or not a hand: ignored
    const G = H.G, p = G.players[f.seat];
    if (!p || !p.human) return;
    f.handSeq = h.seq; f.handT = h.t;
    // untrusted: kept on the table, then clamped to that seat's area by the game's own rule
    const x = Math.max(-1.4, Math.min(1.4, h.x)), y = Math.max(-1.4, Math.min(1.4, h.y));
    const c = clampMallet(G, G.mallets[f.seat], x, y);
    f.hand = { x: c.x, y: c.y };
  }
  const toBot = (seat) => { setHuman(H.G, seat, false); H.G.players[seat].name = castName(seat); }; // a bot takes the seat at once, where the mallet stands
  // the host himself gets up (his page goes on running the table) and sits down again, at any side nobody has
  H.getUp = () => {
    if (H.up) return; H.up = true; H.seats[H.me] = null; H.again.delete(H.me);
    if (H.G && H.G.players[H.me].human) toBot(H.me);
    for (const o of H.friends) if (o.name) o.link.sendCtl({ t: 'left', seat: H.me, name: H.name, bot: castName(H.me), royale: H.royale });
    changed();
  };
  H.sitDown = (seat = H.me) => {
    if (!H.up || H.seats[seat]) return false; H.up = false; H.me = seat; H.seats[seat] = { kind: 'host', name: H.name }; newInSeat(seat, H.name);
    if (H.G) { H.G.players[seat].name = H.name; setHuman(H.G, seat, true); for (const o of H.friends) if (o.name) o.link.sendCtl({ t: 'back', seat, name: H.name, royale: H.royale }); }
    changed(); return true;
  };
  function drop(f) {
    const i = H.friends.indexOf(f); if (i < 0) return;
    H.friends.splice(i, 1);
    if (f.seat >= 0) {
      const seat = f.seat; H.seats[seat] = null; f.seat = -1;
      H.gone = H.gone.filter((g) => !sameName(g.name, f.name)); H.gone.push({ name: f.name, seat, royale: H.royale });
      if (H.gone.length > 12) H.gone.shift();
      if (H.G && H.G.players[seat].human) {
        toBot(seat);
      }
      for (const o of H.friends) if (o.name) o.link.sendCtl({ t: 'left', seat, name: f.name, bot: castName(seat), royale: H.royale });
      H.notes.push({ at: now(), text: `${f.name} left · a bot plays ${castName(seat)}'s seat` });
    }
    changed();
  }
  // the host moves a friend to another seat (between royales): swaps with whoever is there
  H.move = (from, to) => {
    if (inRoyale() || from === H.me || to === H.me || !(from >= 0 && from < 4 && to >= 0 && to < 4) || from === to) return false;
    const a = H.seats[from], b = H.seats[to];
    H.seats[from] = b; H.seats[to] = a;
    const T = H.tally, sw = (l) => { const x = l[from]; l[from] = l[to]; l[to] = x; }; sw(T.wins); sw(H.tallyOf); if (T.champ === from) T.champ = to; else if (T.champ === to) T.champ = from;
    if (a && a.f) a.f.seat = to; if (b && b.f) b.f.seat = from;
    changed(); return true;
  };

  // a new royale: everyone seated plays; friends who were waiting take the free seats in join order
  // between matches: who has said "again", and what is played next. The last in the match picks it (their
  // consolation); the host picks when a bot came last, before the first match, or in the lobby.
  H.readySeats = () => [...H.again].filter((s) => H.seats[s] && H.seats[s].kind === 'friend');
  H.allReady = () => { const f = seated(); return f.length > 0 && f.every((x) => H.again.has(x.seat)); };
  H.pickerSeat = () => { const p = H.results ? H.results.picker : H.me; if (H.seats[p]) return p; const f = H.up && seated()[0]; return f ? f.seat : H.me; };
  H.choose = (seat, game) => {
    if (inRoyale() || (game !== 0 && game !== 1) || seat !== H.pickerSeat()) return false;
    H.pick = game; changed(); return true;
  };
  H.setPick = (game) => { H.pick = game === 1 ? 1 : 0; changed(); };
  H.start = () => {
    if (inRoyale()) return false;
    H.numbers = { ...H.numbers, game: H.pick }; H.again.clear();
    for (const f of H.friends) if (f.waiting && f.name) { const s = freeSeat(); if (s < 0) break; f.seat = s; f.waiting = false; H.seats[s] = { kind: 'friend', name: f.name, f }; }
    H.royale++; H.seq = 0; H.goals = newGoals(); H.results = null;
    const seed = seedFn();
    const humans = [...(H.up ? [] : [H.me]), ...seated().map((f) => f.seat)], names = H.seats.map((s, i) => (s ? s.name : i === 0 ? castName(0) : null));
    H.seats.forEach((s, i) => newInSeat(i, s ? s.name : castName(i)));
    H.G = makeGame({ seed, numbers: H.numbers, humans, names, session: H.tally });
    startGame(H.G);
    H.startInfo = { royale: H.royale, seed, numbers: H.numbers, cfg: H.cfg };
    for (const f of seated()) {
      f.hand = null; f.handSeq = -1; f.usedSeq = -1; f.usedT = -1;
      f.link.sendCtl({ t: 'start', royale: H.royale, seed, numbers: H.numbers, cfg: H.cfg, humans, names, you: f.seat, tally: H.tally });
    }
    changed();
    return true;
  };

  // one frame on the host: every hand in, the game steps, the table goes out to each friend
  H.step = (dt, hostHand) => {
    const G = H.G; if (!G) return [];
    const hands = [null, null, null, null]; if (!H.up) hands[H.me] = hostHand;
    for (const f of H.friends) if (f.seat >= 0 && f.hand && G.players[f.seat].human) { hands[f.seat] = f.hand; f.usedSeq = f.handSeq; f.usedT = f.handT; }
    const wasEnd = G.match.phase === 'end';
    const events = stepGame(G, dt, hands);
    countGoals(H.goals, events);
    if (!wasEnd && G.match.phase === 'end') {
      H.results = royaleResults(G, H.goals);
      for (const f of H.friends) if (f.name) f.link.sendCtl({ t: 'results', royale: H.royale, results: H.results });
    }
    const t0 = cpuNow();
    // a knockout: the shot that did it goes to that player (their screen draws it)
    for (const e of events) {
      if (e.type !== 'goal' || e.against < 0 || G.players[e.against].alive) continue;
      const D = G.deathPaths && G.deathPaths[e.against];
      if (D && D.at === G.t) for (const f of H.friends) if (f.seat >= 0) f.link.sendCtl({ t: 'ko', royale: H.royale, seat: e.against, path: D });
    }
    H.seq++;
    const a = encodeState(G, H.seq, H.royale, events);
    for (const f of H.friends) {
      if (f.seat < 0) continue;
      if (f.link.congested && f.link.congested()) continue; // their line is backed up: this frame is skipped for them, the next one is newer anyway
      f.link.sendRt(withEcho(a, f.usedSeq, f.usedT).buffer);
    }
    H.sendMs += cpuNow() - t0; H.sendFrames++;
    return events;
  };
  H.setAway = (on) => { if (H.away === on) return; H.away = on; for (const f of H.friends) if (f.name) f.link.sendCtl({ t: 'away', on }); };
  H.close = () => { for (const f of [...H.friends]) { f.link.sendCtl({ t: 'closed' }); f.link.close(); } H.friends.length = 0; };
  H.lobby = () => H.seats.map((s, i) => (s ? { kind: s.kind, name: s.name, ping: s.f ? s.f.ping : -1 } : { kind: 'bot', name: castName(i) }));
  H.waiting = () => H.friends.filter((f) => f.waiting && f.name).map((f) => f.name + (f.ping >= 0 ? ` (${Math.round(f.ping)} ms)` : ''));
  return H;
}
function setTimeout0(fn) { if (typeof setTimeout === 'function') setTimeout(fn, 50); else fn(); }

// ---------------------------------------------------------------------------------------------
// A friend. makeGame(startMsg) builds the same game as the host's from its seed and settings.
export function createGuest({ link, name, makeGame, now = () => 0 }) {
  const S = {
    link, name: cleanName(name, 'Friend'), me: -1, lobby: null, old: false, G: null, royale: -1, lastSeq: -1, events: [],
    away: false, closed: false, full: false, lastStateAt: -1, rtt: -1, handSeq: 0, sent: new Map(), notes: [],
    onLobby: null, onStart: null, onNote: null, onResults: null, results: null, hitDelays: [],
  };
  link.onCtl = (m) => {
    if (!m || typeof m !== 'object') return;
    if (m.t === 'welcome') { S.welcome = m; if (m.v !== PROTO) S.old = true; if (S.onLobby) S.onLobby(S.lobby); }
    else if (m.t === 'lobby') { S.lobby = m; if (m.old) S.old = true; if (S.onLobby) S.onLobby(m); }
    else if (m.t === 'full') { S.full = true; S.lobby = { host: m.host, full: true }; if (S.onLobby) S.onLobby(S.lobby); }
    else if (m.t === 'start') {
      S.me = m.you; S.royale = m.royale; S.lastSeq = -1; S.events = []; S.sent.clear(); S.results = null; S.back = !!m.back;
      S.G = makeGame(m);
      S.G.match.phase = 'play';
      S.G.session = { ...newSession(), ...(m.tally || {}), wins: m.tally ? [...m.tally.wins] : [0, 0, 0, 0] };
      S.ahead = createForesight(S.G, S.me);
      const mm = S.G.mallets[S.me]; S.hand = { x: mm.x, y: mm.y };
      if (S.onStart) S.onStart(S.G, m);
    } else if (m.t === 'ko') { if (S.G && m.royale === S.royale) (S.G.deathPaths || (S.G.deathPaths = []))[m.seat] = m.path; }
    else if (m.t === 'left') {
      if (S.G && m.royale === S.royale && S.G.players[m.seat] && S.G.players[m.seat].human) { setHuman(S.G, m.seat, false); S.G.players[m.seat].name = m.bot; }
      note(`${m.name} left · a bot plays ${m.bot}'s seat`);
    } else if (m.t === 'back') {
      if (S.G && m.royale === S.royale && S.G.players[m.seat]) { S.G.players[m.seat].name = m.name; setHuman(S.G, m.seat, true); }
      note(m.fresh ? `${m.name} sits down` : `${m.name} is back in their seat`);
    } else if (m.t === 'results') { if (m.royale === S.royale || !S.G) { S.results = m.results; if (S.onResults) S.onResults(m.results); } }
    else if (m.t === 'ping') { link.sendCtl({ t: 'pong', at: m.at }); }
    else if (m.t === 'away') { S.away = !!m.on; }
    else if (m.t === 'closed') { S.closed = true; }
  };
  link.onRt = (buf) => {
    let s = null; try { s = decodeState(buf); } catch { s = null; }
    if (!s || !S.G || s.royale !== S.royale) return;
    const G = S.G;
    if (s.seq > S.lastSeq) { applyState(G, s, S.me); S.lastSeq = s.seq; S.lastStateAt = now(); S.ahead.state(s); }
    // events of a state that came in late (unordered channel) still make their sounds
    for (const e of s.events) if (!S.ahead.heard(e, now())) S.events.push(liveEvent(G, e));
    if (S.events.length > 240) S.events.splice(0, S.events.length - 240); // a hidden tab draws nothing: don't pile up its sounds
    if (s.echoSeq >= 0 && S.sent.has(s.echoSeq)) {
      const sentAt = S.sent.get(s.echoSeq), t = now();
      S.rtt = t - s.echoT;
      for (const e of s.events) if (e.type === 'hit' && e.mallet === S.me) S.hitDelays.push(t - sentAt);
      for (const k of S.sent.keys()) if (k < s.echoSeq) S.sent.delete(k); else break;
    }
    if (S.onState) S.onState(s);
  };
  link.onClose = () => { S.closed = true; };
  function note(text) { S.notes.push({ at: now(), text }); if (S.onNote) S.onNote(text); }
  S.join = (seat) => link.sendCtl({ t: 'hello', name: S.name, v: PROTO, ...(seat >= 0 ? { seat } : {}) });
  // the hand: where this friend's mallet is on their own screen (table metres), sent as it is
  S.sendHand = (x, y) => {
    if (!S.G || S.me < 0) return;
    const seq = ++S.handSeq, t = now();
    S.sent.set(seq, t); if (S.ahead) S.ahead.hand(t, x, y);
    if (S.sent.size > 600) S.sent.delete(S.sent.keys().next().value);
    link.sendRt(encodeHand(seq, x, y, t, S.royale).buffer);
  };
  // the pucks as they will be when this friend's hand gets to the host (foresight.js): call once a frame, before drawing
  S.look = (dt) => { if (S.ahead && S.G && S.foresee !== false) S.events.push(...S.ahead.look(now(), dt)); };
  S.again = () => link.sendCtl({ t: 'again' });
  S.pick = (game) => link.sendCtl({ t: 'pick', game });
  S.takeEvents = () => { const e = S.events; S.events = []; return e; };
  S.leave = () => { try { link.sendCtl({ t: 'bye' }); } catch { /* gone */ } link.close(); };
  return S;
}

// A state onto a friend's copy of the game. Knockouts first (the table changes the way it did on
// the host), then everything that moves. The friend's own mallet is theirs: left where their hand put it.
export function applyState(G, s, me = -1) {
  G.t = s.t;
  for (let i = 0; i < G.players.length; i++) {
    const p = G.players[i], q = s.players[i];
    p.lives = q.lives; p.place = q.place || undefined; p.outBy = q.outBy;
    p.points = q.points; p.scored = q.scored; p.conceded = q.conceded;
    if (p.alive && !q.alive) { if (q.outBy >= 0 && G.players[q.outBy]) p.outByName = G.players[q.outBy].name; knockOut(G, i); }
  }
  const M = G.match;
  if (s.phase === 'end' && M.phase !== 'end') { M.endAt = s.endAt; }
  M.phase = s.phase; M.winner = s.winner; M.endsAt = s.endsAt >= 0 ? s.endsAt : undefined;
  M.golden = !!s.golden;
  if (s.shelf && G.shelf) unpackShelf(G.shelf, s.shelf);
  if (G.session) { G.session.champ = s.champ; G.session.champRun = s.champRun; G.session.royales = s.royales; for (let i = 0; i < 4; i++) G.session.wins[i] = s.wins[i]; }
  for (let i = 0; i < G.mallets.length; i++) {
    const m = G.mallets[i], q = s.mallets[i];
    if (i !== me) { m.x = q.x; m.y = q.y; }
    if (m.on && !q.on) { m.on = false; if (m.offAt === undefined) m.offAt = G.t; }
  }
  // pucks: the host's list, the same objects kept by id (the picture follows them)
  const old = new Map(); for (const P of G.pucks) old.set(P.id, P);
  G.pucks = s.pucks.map((q) => {
    const P = old.get(q.id) || { id: q.id };
    P.x = q.x; P.y = q.y; P.vx = q.vx; P.vy = q.vy; P.active = q.active; P.dropT = q.dropT; P.warn = q.warn; P.holdT = q.holdT; P.holdSeat = q.holdSeat; P.lastHitBy = q.lastHitBy;
    P.gone = q.gone;
    return P;
  });
  // what each bot is after (the eyes and the tell read it)
  for (const b of G.bots) {
    const q = s.bots[b.mi]; if (!q) continue;
    b.focus = q.focus; b.mode = q.mode || 'guard'; b.shot = q.victim >= 0 ? { victim: q.victim } : null;
  }
}
export function knockOut(G, i) { eliminate(G, i); if (G.place && G.place.onOut) G.place.onOut(G, i); }
function liveEvent(G, e) {
  const o = { ...e };
  if (e.puckId !== undefined) { o.puck = null; for (const P of G.pucks) if (P.id === e.puckId) { o.puck = P; break; } }
  if (e.type === 'goal') o.goal = G.arena.goals[e.against];
  return o;
}
