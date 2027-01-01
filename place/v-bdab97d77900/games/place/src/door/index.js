// THE DOOR: everything between the house and the games, and between the players. The house imports only this (README.md, "The door").
//   room.js  who is here, in one order (pure)     lines.js  how the browsers reach each other     box.js  a game's page over the room     games.js  the games
import { createRoom, peek, MAX } from './room.js';
import { save } from '../save.js';
import { peerLines, bcLines, noLines } from './lines.js';
import { houseLines } from './wire.js';
import { createBoxes } from './box.js';
import { GAMES } from './games.js';
import { claim, left, locksOf } from './self.js';
import { createMatches, MATCH } from './match.js';
import { createTurns } from './turns.js';
import { openGuest } from './opener.js';
import { ride } from './choice.js';
import { keepFiles, build } from './build.js';
import { createUpdate } from './update.js';
import { houseName } from './names.js';

export { GAMES };
const PIC = { W: 320, H: 180, Q: 0.5, NEAR: 4.5, EVERY: 0.2, FAR: 3 };         // the small pictures: size, quality, who is near (m), s between two for the near ones and for the rest
const LOOK = { DWELL: 0.25, PASS: 0.9, TABLE: 600, FIRST: 0.9, NEXT: 0.4 };                   // s: he faces it this long and it loads (standing; walking past, longer); how long a table he runs with nobody at it stands; after the house stands, the first page loads ahead, then one after another
const NOLINE = 45;   // s he waits for the line to a table somebody else runs
const TURN_STILL = 0.3, RETABLE = 9;                                                              // s after the one who ran the table went: the ones left get a new one (he may only be refreshing)
const LS = 'game-review/place/', rand = (n, abc = 'abcdefghjkmnpqrstuvwxyz23456789') => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => abc[b % abc.length]).join('');
const get = (S, k) => { try { return JSON.parse(S.getItem(LS + k)); } catch { return null; } }, put = (S, k, v) => { try { S.setItem(LS + k, JSON.stringify(v)); } catch { /* this visit only */ } };

export function openDoor({ layer, params = new URLSearchParams(location.search), uses = () => [], snapshot = () => null, canvas }) {
  const now = () => performance.now() / 1000, on = {}, emit = (n, d) => { for (const f of on[n] || []) try { f(d); } catch (err) { console.error('[door]', n, err); } };
  const local = /^(localhost|127\.|\[?::1\]?$)/.test(location.hostname), test = local ? { delayMs: Number(params.get('delay')) || 0, jitterMs: Number(params.get('jitter')) || 0, loss: Math.min(0.5, Number(params.get('loss')) || 0) } : {};
  const noRtc = typeof RTCPeerConnection === 'undefined', blocked = params.has('solo') || (!local && !location.hostname.endsWith('github.io') && (/claude|anthropic/i.test(location.hostname) || location.origin === 'null'));
  const lines = blocked ? noLines() : local && params.get('net') === 'bc' ? bcLines(test) : houseLines(noRtc ? null : peerLines({ sig: local ? Number(params.get('sig')) || 0 : 0 }));
  if (lines.table) window.placeTable = lines.table;   // (a game's table in its frame asks for the same way: mau-mau/src/net/transports.js inHouse)
  // THE LINK: a house has a name of its own, kept in this browser, so his link is always the same one. The bare address (no ?room=) used to put everybody into a house of his own, alone, with nothing saying so: now it leads to the
  // house where he was last together with somebody, and the address bar always names the house one is in, so whoever copies the address instead of the link sends the right thing too (31 Dec)
  const code = (() => { const c = String(params.get('room') || '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 24); if (c.length >= 3) return c; const l = get(localStorage, 'last'); if (l && /^[a-z0-9-]{3,24}$/.test(l.code || '')) return l.code; let m = get(localStorage, 'room'); if (!m) { m = rand(8); put(localStorage, 'room', m); } return m; })();
  const link = (() => { const u = new URL(location.origin + location.pathname); u.searchParams.set('room', code); for (const k of ['net', 'delay', 'jitter', 'loss', 'sig', 'srv']) if (local && params.has(k)) u.searchParams.set(k, params.get(k)); if (params.has('toranj') && params.get('toranj') !== 'igra') u.searchParams.set('toranj', '1'); return u.href; })();
  if (!blocked && (!params.get('room') || params.has('pcroom')) && !params.has('film')) try { const u = new URL(location.href); u.searchParams.set('room', code); u.searchParams.delete('pcroom'); /* (the PC room's old word: it is open for everybody, so the address copied on is the plain one) */ history.replaceState(history.state, '', u.pathname + u.search + u.hash); } catch { /* the address stays bare */ }
  // WHO HE IS in this tab, kept over a refresh. A copied tab copies it too: the lock says whether the other one still lives
  const me = { id: get(sessionStorage, 'id') || rand(12), name: '', person: 'zoki' };
  const SELF = { tab: { get: (k) => get(sessionStorage, k), set: (k, v) => put(sessionStorage, k, v) }, own: { get: (k) => get(localStorage, k), set: (k, v) => put(localStorage, k, v) }, lock: locksOf(navigator.locks), rand: () => rand(12), wait: (ms) => new Promise((r) => setTimeout(r, ms)), now: () => Date.now() };
  const self = params.has('newid') ? Promise.resolve(me.id) : claim(SELF).then((id) => { me.id = id; return id; });   // (asked for as the page opens: by the time he has typed his name it is long there. self.js)
  const nav = (performance.getEntriesByType('navigation')[0] || {}).type, old = get(sessionStorage, 'back'), back = old && nav === 'reload' && Date.now() - old.at < 6 * 3600000 ? old : null;
  // a table he ran when the page was refreshed: it lies in this tab's history entry (Mau Mau's own way), and is opened again where it was
  let saved = null; try { const m = history.state && history.state.placeTable; if (m && nav === 'reload' && Date.now() - m.at < 120000) saved = m; else if (history.state && history.state.placeTable) history.replaceState({ ...history.state, placeTable: null }, ''); } catch { /* none */ }

  const words = (sr, en) => (save.get('lang') === 'en' ? en : sr); // (the house keeps his language there)
  if (local && params.has('fakepc')) GAMES.midlane = { ...GAMES.midlane, url: '../place/test/fake-midlane/', soon: false }; if (local && params.has('fakepc')) for (const G of Object.values(GAMES)) if (G.fake) G.stand = G.fake; // (a stand-in that speaks the whole agreement: tests only)
  let R = null, quality = -1, vol = 1, pose = null, cur = null, nearId = null, nearAt = 0, busyShow = 0, backAt = 0;
  // WHICH PAGES STAY. A page once open stays open, frozen, for the whole evening: he sits down to it at once. All eight on a PC with a card of its own; fewer where memory is short, the one untouched
  // longest going first. The rest load by themselves while he walks, the card table first, then the nearest machine
  // (measured, test/door-mem.mjs: a pinball holds about 320 MB of the card's memory at 1080p, most of it by the size of the screen; the card table 100. So: megabytes to spend, by the kind of PC)
  const strong = (() => { const mem = navigator.deviceMemory || 4, cores = navigator.hardwareConcurrency || 4; let card = ''; try { const g = canvas.getContext('webgl2'), x = g && g.getExtension('WEBGL_debug_renderer_info'); card = x ? String(g.getParameter(x.UNMASKED_RENDERER_WEBGL)) : ''; } catch { /* unknown */ }
    const own = !/swiftshader|llvmpipe|basic render|intel(?!.*\barc\b)|\buhd\b|\biris\b|radeon\(tm\) graphics|radeon graphics|vega \d+ graphics|mali|adreno/i.test(card); return mem >= 8 && cores >= 6 && own ? 2 : mem >= 8 ? 1 : 0; })();
  const KEEP = params.has('keep') ? Math.max(1, Number(params.get('keep')) || 1) : 1 + Math.max(1, Math.floor([700, 1000, 3000][strong] / (90 + 230 * innerWidth * innerHeight * Math.min(2, devicePixelRatio || 1) ** 2 / 2073600))), AHEAD = !params.has('nowarm') && !params.has('film') && !params.has('stub');
  let moved = now(), standing = now(); // (when he last moved; when the house stood)
  const held = (key) => !!(door && door.held && door.held(key));   // (a machine that isn't there just now: its page is neither loaded nor thrown away)
  const useOf = (id) => uses().find((u) => u.id === id) || null, keyOf = (u) => u.table || u.id;
  const X = createBoxes({ layer, canvas, who: () => ({ name: me.name, cast: me.person, quality, people: R ? R.people.size : 1 }), volume: () => vol, heard, rest: (B, ms) => T.rest(B, ms), hurried: (B) => T.now(B), line: (win) => !!lines.give && lines.give(win) });
  const T = createTurns({ log: params.has('log') ? (window.PIECES = []) : null, now, still: () => now() - moved, playing: () => !!cur && !cur.up, urgent: (B) => !!cur && cur.B === B, first: () => (cur && cur.B) || (nearId && useOf(nearId) && X.boxes.get(keyOf(useOf(nearId)))) || null });
  const live = (B) => !!B && B.state !== 'dead' && (B.G.table ? !!B.live : B.ready);

  // ---------------------------------------------------------------------------------------- the games
  function open(u) { // the page of this thing, loading if it isn't there; the one untouched longest makes room for it where not all of them may stay
    const key = keyOf(u), L = [...X.boxes.values()].filter((B) => B.key !== key && !B.runs && !B.inn && !(cur && cur.B === B) && !held(B.key)).sort((a, b) => a.leftAt - b.leftAt); while (!X.boxes.has(key) && X.boxes.size >= KEEP && L.length) gone(L.shift());
    const had = X.boxes.get(key); if (had) { if (had.runs && u.place && had.place !== u.place && !others(key)) gone(had); else return had; }
    const G = GAMES[u.game]; if (!G) return null; const B = X.load(key, u.game, { ...(G.table ? { place: u.place || 'stadion' } : {}), ...(local ? Object.fromEntries(['net', 'delay', 'jitter', 'loss', 'sig', 'nobloom', 'lite', 'plain', 'nophys', 'q'].filter((k) => params.has(k)).map((k) => [k, params.get(k)])) : {}) });
    if (u.cheat) B.extra = { ...B.extra, cheat: 1 };   // (a table where the hologram watch may be used: watch/table.js)
    B.place = u.place; B.leftAt = now(); return B;
  }
  function ended(B) { if (!B.runs) return; R.fact('table:' + B.key, null); R.fact('seats:' + B.key, null); R.fact('radio:' + B.key, null); forget(); B.runs = false; B.role = null; B.live = false; B.join = null; if (B.seat) B.seat.emit('end', {}); }
  function gone(B) { ended(B); if (B.inn) W.out(B); T.drop(B); X.drop(B); }
  // one after another, whatever he hasn't been to: the table first, then by how far it stands
  let nextAt = 0, tried = new Set();
  function loadAhead(t) {
    if (!AHEAD || gone_ || t < nextAt || t - standing < LOOK.FIRST || cur || document.readyState !== 'complete' || X.boxes.size >= KEEP) return; for (const B of X.boxes.values()) if (B.state === 'loading') return;
    const far = (u) => (GAMES[u.game].table ? -1 : pose && u.x != null ? Math.hypot(u.x - pose.x, u.z - pose.z) : u.game === 'mammoth' ? 0 : 1), L = uses().filter((u) => GAMES[u.game] && !held(keyOf(u)) && !X.boxes.has(keyOf(u)) && !tried.has(keyOf(u))).sort((a, b) => far(a) - far(b));
    if (!L.length || (t - moved < TURN_STILL && t - standing > 6 && t < nextAt + 10)) return; tried.add(keyOf(L[0])); open(L[0]); nextAt = t + LOOK.NEXT;
  }
  const at = (P, key) => { const F = R.get('at:' + P.id); return !!F && F === key; };   // (at a PC: which game he has open)
  const others = (key) => door.sitting(key).some((P) => P.id !== me.id);
  const played = (g) => !!get(localStorage, 'played/' + g);
  function heard(B, type, d) {
    if (B.G.match && W.heard(B, type, d)) return;
    if (type === 'up') { if (cur && cur.B === B) wantUp(d.why || 'game'); }
    else if (type === 'score') { if (!B.started) { B.started = true; put(localStorage, 'played/' + B.game, 1); } B.over = d.over; if (cur && cur.B === B) { B.sc = d; scoreOut(B, cur.u); } }
    else if (type === 'big') { if (cur && cur.B === B) R.ev('big', { use: cur.u.id, what: d.what }); }
    else if (type === 'found') { if (cur && cur.B === B) emit('found', { what: d.what }); }           // (he, and nobody else, has learned something in a game: main.js notes it)
    else if (type === 'live') { B.live = true; B.liveAt = performance.now(); }                       // (a table: the cards are on it)
    else if (type === 'table') { if (B.runs) { B.join = d.join; R.fact('table:' + B.key, { join: d.join, place: B.place }, { tie: true }); } }
    else if (type === 'seats') { if (B.runs) seatsOut(B, d); }
    else if (type === 'ate') { if (B.runs && B.useId) R.act(B.useId.replace(/[^/]*$/, 'vuce'), { k: 'ate', name: String(d.name || '').slice(0, 14), n: d.n | 0, ...(d.s ? { s: d.s === 2 ? 2 : 1 } : {}) }); }   // (somebody at this table ate that many cards in one go: the board on the wall, rooms/cards/vuce.js)
    else if (type === 'moves') { if (B.runs) { B.moves = d; B.movesAt = now(); if (R.people.size > 1) R.stream(B.key, d); } }   // (a table where things move: a few numbers of it, many times a second, for those who stand round it)
    else if (type === 'watch') emit('tablewatch', { ...d, key: B.key, here: !!cur && cur.B === B });   // (the hologram watch at a table: watch/table.js)
    else if (type === 'goal') { if (B.runs) R.ev('goal', { use: B.key, ...d }); }
    else if (type === 'won') { if (B.runs) R.act(B.key, { k: 'won', name: String(d.name || '').slice(0, 14), human: d.human ? 1 : 0, n: d.n | 0, game: d.game | 0 }); }
    else if (type === 'radio') { B.radio = d; if (B.runs) R.fact('radio:' + B.key, d, { tie: true }); }   // (the table's own radio: what it plays, for those who walk by)
    else if (type === 'save') { if (B.runs) keepSaved(B, d); }
    else if (type === 'hostgone') { if (B.role === 'join' && !B.goneAt) B.goneAt = now(); }
    else if (type === 'hostback') B.goneAt = 0;
    else if (type === 'failed' && d.why === 'full') { if (cur && cur.B === B) { emit('word', { text: words('Nema slobodne stolice.', 'No free chair at this table.'), why: 'table' }); wantUp('lost'); } }
    else if (type === 'failed') { B.role = null; B.goneAt = now() - 28; }                       // (the table's line never opened: the next try, or a table of his own)
  }
  let scAt = -9, scT = 0;
  function scoreOut(B, u) { // the score over the machine, twice a second at most, the last one always
    const go = () => { scT = 0; if (!B.sc) return; scAt = now(); const o = R.get('score:' + u.id) || {}, s = B.sc, top = !(o.best >= s.n); R.fact('score:' + u.id, { n: s.n, by: me.name, id: me.id, balls: s.balls, over: s.over, best: top ? s.n : o.best, bestBy: top ? me.name : o.bestBy }); };
    if (now() - scAt > 0.5 || B.sc.over) go(); else if (!scT) scT = setTimeout(go, 500);
  }
  // ---- a table: whoever sits first runs it
  function seatsOut(B, d) { const k = JSON.stringify(d); if (k === B.seatsK && now() - B.seatsAt < 4) return; if (now() - (B.seatsAt || -9) < 0.4) { B.seatsD = d; return; } B.seatsK = k; B.seatsD = null; B.seatsAt = now(); R.fact('seats:' + B.key, d, { tie: true }); }
  function keepSaved(B, d) { try { history.replaceState({ ...(history.state || {}), placeTable: { at: Date.now(), key: B.key, place: B.place, use: cur && cur.B === B ? cur.u.id : B.useId, mm: d } }, ''); } catch (err) { console.warn('[door] the table was not saved for a refresh:', err && err.message); } }
  function forget() { saved = null; try { history.replaceState({ ...(history.state || {}), placeTable: null }, ''); } catch { /* */ } }
  const until = async (fn, s, every = 40) => { const t0 = now(); while (now() - t0 < s) { const v = fn(); if (v) return v; await new Promise((r) => setTimeout(r, every)); } return fn(); };
  async function toTable(B, u) {
    const S = B.trip = {}, mine = () => B.trip === S && B.state !== 'dead' && B.want, key = 'table:' + B.key;
    await until(() => !mine() || B.ready, 3600); if (!mine()) return;
    B.useId = u.id; B.goneAt = 0; B.live = B.runs ? B.live : false;
    if (B.runs) { B.seat.emit('start', { role: 'back', seat: u.seat }); return; }
    for (let k = 0; mine() && k < 4; k++) {
      const F = R.get(key), by = R.factBy(key);
      if (by === me.id) R.fact(key, null);                                                           // (mine from before a refresh, and nothing of it is left)
      else if (F && (R.people.has(by) || F.join)) {
        const G = await until(() => { const f = R.get(key); return !mine() || (f && f.join ? f : !f); }, 12); if (!mine()) return;
        if (G && G.join && R.people.has(R.factBy(key))) { B.role = 'join'; B.runs = false; if (cur && cur.B === B && !cur.joinAt) cur.joinAt = now(); B.seat.emit('start', { role: 'join', join: G.join, seat: u.seat }); return; }
      }
      R.fact(key, { join: null, place: u.place }, { tie: true, free: true });
      await until(() => !mine() || R.get(key), 4); if (!mine()) return;
      if (R.factBy(key) === me.id) { B.role = 'host'; B.runs = true; B.seat.emit('start', { role: 'host', seat: u.seat }); return; }
    }
    if (mine()) { R.fact(key, { join: null, place: u.place }, { tie: true }); B.role = 'host'; B.runs = true; B.seat.emit('start', { role: 'host', seat: u.seat }); }
  }
  async function reopen() { // refreshed while he ran a table: it goes on at once, unseen, a bot in his chair until he sits
    const m = saved, u = m && useOf(m.use); saved = null; if (!u) { forget(); return; }
    const B = open(u); if (!B) return; B.extra = { ...B.extra, saved: m.mm }; B.runs = true; B.role = 'host'; B.useId = u.id; R.fact('table:' + B.key, { join: null, place: B.place }, { tie: true });
    await until(() => B.ready || B.state === 'dead', 3600); if (B.state === 'dead') return; if (!cur || cur.B !== B) { B.seat.emit('leave', {}); X.freeze(B); }
  }

  // ---- sitting down
  const ready = () => !!cur && live(cur.B) && (cur.B.G.table || cur.B.ready);
  async function begin(C) { // the game comes over the room: the mouse and the keys go to it, then it runs
    if (C.begun) return; C.begun = true; const B = C.B, S = B.seat;
    if (!await X.give(B) || cur !== C) return;
    S.hush && S.hush(false); const G = S.held;
    if (B.G.table) { S.emit('play', {}); /* it runs since he sat; the mouse is its own now, if it wants it */ } else if ((!B.started || B.over) && (B.started || B.G.straight || played(B.game))) { B.over = false; // (a game that was over starts anew: the page stays)
      try { G.start(); B.started = true; } catch (err) { console.error('[door] start', err); } } else if (B.started && !B.over && G.pause) { try { G.pause(false); } catch (err) { console.error('[door] pause', err); } }
    X.wake(B); C.on = true; X.opacity(B, C.k);
  }
  function wantUp(why) { // he wants to get up: the mouse is the room's again at once, the game's last picture stays until the house is there
    if (!cur || cur.up) return; const C = cur; C.up = why; if (C.E) C.E.close(); const S = C.B && C.B.seat; if (S) { S.hush(true); if (C.B.G.watch) S.shoot(PIC.W, PIC.H, PIC.Q).then((b) => b && shown(C.u.id, new Blob([b], { type: 'image/jpeg' }))); }
    X.take(C.B, why !== 'lost'); emit('up', { why, use: C.u.id });
  }
  // a table that waits for him is laid for who he is and for how many are in the house: said when that changes
  const W = createMatches({ room: () => R, me, now, until, strong, sitting: (key) => door.sitting(key), emit, drop: (B) => gone(B), won: (B, d) => R.act(B.key.replace(/[^/]*$/, 'wall'), { k: 'won', id: `${(R.get('match:' + B.key) || {}).join || ''}:${Math.round(d.clock || 0)}`, winner: d.winner, score: d.score, names: ((B.seats && B.seats.who) || []).filter((q) => q.human && !q.away && q.team === d.winner).map((q) => q.name) }), lost: (B, why) => { if (cur && cur.B === B) { emit('word', { text: why === 'version' ? words('Ostali imaju drugu verziju. Osveži stranicu (F5).', 'The others have another version. Refresh the page (F5).') : why === 'cannot' ? words('Ova igra ne radi u ovom pregledaču.', 'This game doesn\'t work in this browser.') : words('Ne mogu da uđem u partiju.', 'I can\'t get into the match.'), why: 'table' }); wantUp('desk'); } } });   // (matches nobody owns: match.js)
  function leave(sits) {
    const C = cur; if (!C) return; cur = sits ? { u: C.u, B: null, t0: now(), k: 0, begun: false, on: false, up: null } : null; busyShow = 0; if (C.E) { C.E.close(); if (!C.up) X.take(null, true); if (R) R.fact('ride:' + me.id, null); } if (R && !sits) R.stand(); if (C.game && R) R.fact('at:' + me.id, null); const B = C.B; if (!B) { return; }
    if (!C.up && C.begun) { if (B.seat) B.seat.hush(true); X.take(B, true); }
    B.trip = null; B.knocked = null; B.leftAt = now(); X.opacity(B, 0); if (B.G.table && B.seat && (B.runs || B.role)) { B.seat.emit('leave', {}); if (!B.runs) B.role = null; }
    if (B.sc && B.started) { if (scT) { clearTimeout(scT); scT = 0; } scAt = -9; const s = B.sc; if (s) scoreOut(B, C.u); }
    X.freeze(B); if (B.seat) B.seat.hush(false);
  }
  // a game with an opener of its own: it is heavy, so every page that nobody else needs is let go first (a match of his on another PC stands still there; where memory is short it goes too)
  function guest(C, G, room) {
    for (const B of [...X.boxes.values()]) if (!(B.runs && others(B.key)) && !(B.inn && strong)) { tried.delete(B.key); gone(B); }
    const key = 'ride:' + me.id, mine = () => cur === C && !C.up; R.fact(key, { s: 'load', d: 0 }, { tie: true });
    C.E = openGuest({ G, base: new URL(G.url, new URL('../../', import.meta.url)), more: ride(), name: R.me.name, on: {
      open() { if (mine()) emit('let go', { use: C.u.id }); }, close(why) { if (why) emit('word', { text: words('Igra nije stigla. Probaj opet.', 'The game didn\'t come. Try again.'), why: 'table' }); if (mine()) wantUp('game'); }, tab() { if (mine()) wantUp('tab'); },
      ride(d) { if (mine()) R.fact(key, d, { tie: true }); } } });
  }
  const warmed = new Set(); let whoWas = '';
  function whoNow() { const k = R ? me.name + me.person + quality + Math.min(6, Math.max(4, R.people.size + 1)) : ''; if (!k || k === whoWas) return; whoWas = k; for (const B of X.boxes.values()) if (B.G.table && !B.G.match && B.seat && !B.runs && !(cur && cur.B === B)) B.seat.emit('who', {}); }
  function tidy() {
    whoNow(); W.tick(cur);
    T.tick(); loadAhead(now()); const t = now(), k = nearId && useOf(nearId), key = k && keyOf(k);
    if (!cur && k && t - nearAt > (pose && pose.go ? LOOK.PASS : LOOK.DWELL) && GAMES[k.game]) { const B = X.boxes.get(key) || open(k), F = B && k.table && B.ready && !B.runs && R.get('table:' + key); if (F && F.join && B.knocked !== F.join) { B.knocked = F.join; B.seat.emit('knock', { join: F.join }); } if (B && k.table && B.seat && !B.runs && B.nearSeat !== k.seat) { B.nearSeat = k.seat; B.seat.emit('near', { seat: k.seat }); } } // (somebody plays at this table: the line to him is made while he walks up)
    for (const B of [...X.boxes.values()]) {
      if (cur && cur.B === B) { B.leftAt = t; continue; } if (B.key === key) { B.leftAt = t; continue; }
      if (B.runs) { if (others(B.key)) B.leftAt = t; if (t - B.leftAt > LOOK.TABLE) ended(B); }
      if (B.seatsD) seatsOut(B, B.seatsD);
    }
    if (cur && cur.B && cur.B.goneAt && !cur.up) { // who ran the table is gone: a new one for the ones left, unless he is back (a refresh)
      const B = cur.B, by = R.factBy('table:' + B.key), w = t - B.goneAt; if (w > (by && R.people.has(by) ? (B.G.again ? 8 : 30) : B.G.again || RETABLE)) { B.goneAt = 0; if (by && by !== me.id && R.people.has(by)) R.fact('table:' + B.key, null); toTable(B, cur.u); }
    }
    if (cur && cur.joinAt && !cur.on && !cur.up && cur.B && !cur.B.G.match) { if (live(cur.B)) cur.joinAt = 0; else if (t - cur.joinAt > NOLINE) { emit('word', { text: words('Ne mogu da se povežem sa ovim stolom. Probaj opet.', 'I can\'t get a line to this table. Try again.'), why: 'table' }); wantUp('lost'); } } // (somebody runs it and no line to him comes: he is told and stands up, he doesn't wait for ever)
    if (cur && cur.B && cur.B.state === 'dead' && !cur.up) wantUp('lost');
    if (cur && cur.B && cur.B.seatsD) seatsOut(cur.B, cur.B.seatsD);
  }

  // ---------------------------------------------------------------------------------------- the small pictures
  const screens = new Map(), parts = new Map(); let nearShot = -9, farShot = -9, shooting = false; const pn = { asked: 0, made: 0, sent: 0, pieces: 0, whole: 0 };
  async function shown(use, blob) { try { const b = await createImageBitmap(blob); let S = screens.get(use); if (!S) { const c = document.createElement('canvas'); c.width = PIC.W; c.height = PIC.H; S = { img: c, n: 0, at: 0 }; screens.set(use, S); } S.img.getContext('2d').drawImage(b, 0, 0, PIC.W, PIC.H); b.close(); S.n++; S.at = now(); } catch { /* a broken one: the next comes */ } }
  function picIn({ id, b }) {
    const P = R.people.get(id); if (!P || !P.use) return; const n = b[4], k = b[5], of = b[6]; let S = parts.get(id); if (!S || S.n !== n) { S = { n, got: [], left: of }; parts.set(id, S); }
    if (S.got[k]) return; pn.pieces++; S.got[k] = b.slice(7); if (--S.left === 0 && ++pn.whole) shown(P.use, new Blob(S.got, { type: 'image/jpeg' }));
  }
  const onMe = (id) => { const v = door.holoOf(id); return !!v && !!v.o && v.t === me.id; }, peeks = (id) => { if (onMe(id)) return true; const u = useOf((R.people.get(id) || {}).use || ''); return !!u && !!u.table && door.sitting(u.table).some((P) => P.id !== me.id && onMe(P.id)); };   // (who sits at a game himself gets my picture only while somebody at his table, he too, has me in his hologram)
  function watchers() { // a bit for each slot: those near enough to look at it, and everybody
    let near = 0, all = 0; if (!pose || !R) return { near, all }; for (const P of R.people.values()) { if (P.id === me.id || P.away) continue; const u = P.use && useOf(P.use), v = door.holoOf(P.id); if (u && u.game) { if (u.cheat && peeks(P.id)) near |= 1 << P.slot; continue; } all |= 1 << P.slot; const p = R.at(P.id); if ((p && Math.hypot(p.x - pose.x, p.z - pose.z) < PIC.NEAR) || (v && v.o && v.t === me.id)) near |= 1 << P.slot;   /* (or he has it before his eyes in his watch, wherever he is) */ }
    return { near, all };
  }
  function pictures() {
    const C = cur; if (!C || !C.on || C.up || !C.B || !C.B.G.watch || shooting || !C.B.seat || C.B.state !== 'awake') return; const t = now(), w = watchers(), close = w.near && t - nearShot >= PIC.EVERY - 0.01, far = w.all && t - farShot >= PIC.FAR; if (!close && !far) return;
    const mask = far ? w.all : w.near; if (close) nearShot = t; if (far) farShot = t; shooting = true;
    C.B.seat.shoot(PIC.W, PIC.H, PIC.Q).then((b) => { shooting = false; if (b) pn.made++; if (b && cur === C && R.picture(mask, b)) pn.sent++; }); pn.asked++; setTimeout(() => { shooting = false; }, 1500);
  }

  // ---------------------------------------------------------------------------------------- the clock: a worker's, which a page behind another window or under a game keeps
  // the room's own work that can wait (a generator: every yield says how long its next step is): in the same turns as the games' loading
  const chores = [], CH = { key: 'the room', state: 'idle' }; let choring = false;
  async function chore() { if (choring) return; choring = true; while (chores.length) { const g = chores.shift()(); try { for (let q = g.next(); !q.done; q = g.next()) await T.rest(CH, q.value || 8); } catch (err) { console.warn('[door] chore', err); } T.end(CH); } choring = false; }
  let lastSave = -9;
  const backNow = () => { if (pose) put(sessionStorage, 'back', { name: me.name, person: me.person, x: pose.x, y: pose.y, z: pose.z, yaw: pose.yaw, at: Date.now() }); };
  // WHO IS HERE, AND WHO ISN'T THOUGH HE SHOULD BE (31 Dec; what is drawn of it: src/who.js). fact `apart`, from the keeper: room.js R.apart as everybody reads it
  let myBusy = () => null, togetherAt = null, apartK = '', lineAt = now(), rollAt = -9, lookAt = -99;
  const busyNow = () => { if (news.late()) return { k: 'late' }; if (cur) { const g = cur.game || cur.u.game; return { k: 'game', n: GAMES[g] ? GAMES[g].name : '' }; } for (const B of X.boxes.values()) if (B.inn || (B.runs && others(B.key))) return { k: 'game', n: B.G.name }; return myBusy(); };   // (a table he runs for others, a match his page is in)
  const goNow = () => { if (!news.want() || news.late()) return false; news.went(); put(sessionStorage, 'new', { from: build.at, at: Date.now() }); backNow(); location.reload(); return true; };
  const together = createUpdate({ me, want: () => news.want(), busy: busyNow, look: () => news.look(), go: goNow });
  const apartNow = () => [...R.apart.values()].map((x) => ({ key: x.key, why: x.why, names: x.names, b: x.b || 0, u: x.u ? 1 : 0, ...(x.d ? { d: x.d } : {}), t: Math.round((x.since + R.clock) * 10) / 10 }));
  function rolls(t) {
    if (t - rollAt < 0.5) return; rollAt = t; const upNow = R.mode === 'keeper' || R.mode === 'guest'; if (upNow) lineAt = t;
    if (R.mode === 'keeper') { const L = apartNow(), k = JSON.stringify(L); if (k !== (apartK || '[]') || (R.get('apart') || []).length !== L.length) { apartK = k; R.fact('apart', L.length ? L : null); } }
    if (R.people.size > 1) { if (togetherAt == null) togetherAt = t; if (t - togetherAt > 20 && togetherAt >= 0) { togetherAt = -1; if (!params.has('film')) put(localStorage, 'last', { code, at: Date.now() }); } } else togetherAt = null;
    if (t - lookAt > 15 && build.at && !news.want() && [...R.apart.values()].some((x) => x.why === 'build' && x.b > build.at)) { lookAt = t; news.look(); }   // (somebody on a newer one stands at the door: it is out)
    if (upNow) together.tick(R, t);
  }
  function tick() { if (R) { R.tick(); rolls(now()); emit('tick'); } else { loadAhead(now()); T.tick(); return; } pictures(); tidy(); const t = now(); if (pose && t - lastSave > 1) { lastSave = t; backNow(); } }
  try { const w = new Worker(URL.createObjectURL(new Blob(['let t = 0; const go = () => { t = performance.now(); postMessage(0); }; onmessage = () => setTimeout(go, Math.max(4, 33 - (performance.now() - t))); go();'], { type: 'text/javascript' }))); w.onmessage = () => { try { tick(); } catch (err) { console.error('[door]', err); } w.postMessage(0); }; } catch { setInterval(tick, 33); } // (the next one only when this one is done: they never pile up behind a slow frame)
  // HE IS IN THE CASINO TOWN (src/town.js): told to all as long as his page lives (`tie`), and to the house he counts as away, so whatever the first one awake does for everybody somebody else does
  let gone_ = false; const bayKey = (id) => 'bay:' + id;
  const awayNow = () => R && R.away(document.hidden || gone_); document.addEventListener('visibilitychange', awayNow);
  window.addEventListener('pagehide', (e) => { left(SELF, me.id); if (R && !e.persisted) R.leave(); else if (R) { R.leave(); backAt = 1; } }); window.addEventListener('pageshow', (e) => { if (e.persisted && R && backAt) { backAt = 0; R.start(); } });
  window.addEventListener('keydown', (e) => { if (e.code === 'Tab' && cur && !cur.up && cur.on) { e.preventDefault(); wantUp('tab'); } }); // (the keyboard slipped back to the room under a game)

  const news = keepFiles({ params, title: () => !R, tell: () => emit('word', { text: words('Izašla je nova verzija. Osveži stranicu (F5).', 'There is a new version. Refresh the page (F5).'), why: 'version' }) });

  const door = {
    // everything who.js says. people: { id, name, me, host, ms, lost, away, bay, game } · apart: { why, names, b, t: s since } · up: update.js's view, or null · line: 'up' | 'lost' | 'off', for how many s · solo: the house was full · relay: does the free relay answer (lines.js), null: not known
    // the same for somebody who has to find out why: a text without names of houses, people or addresses
    diag() { if (!R) return ''; const r = door.roll(), D = R.debug(); return [`version ${build.at ? new Date(build.at).toISOString().slice(0, 16) : 'test'}, ${D.mode} ${D.gen}, ${r.people.length} inside, err ${D.err || '-'}`, `server ${r.wait} s, relay ${r.relay}, how ${r.how}`, ...r.apart.map((x) => `apart ${x.why} ${Math.round(x.t)} s, his ${(x.d || []).join('/')}`), ...(lines.diag ? lines.diag() : [])].join('\n'); },
    roll() {
      if (!R) return null; const t = now(), k = R.keeper(), upNow = R.mode === 'keeper' || R.mode === 'guest', IN = new Set(R.list().filter((P) => !P.lost).map((P) => P.name)), L = (R.mode === 'guest' ? R.get('apart') || [] : apartNow()).map((x) => ({ ...x, had: (x.names || []).length, names: (x.names || []).filter((n) => !IN.has(n)) })).filter((x) => x.names.length || !x.had);   // (who stands in here is not apart: the list is a moment behind him)
      return { house: houseName(code), code, blocked, ver: build.at, line: upNow || R.mode === 'off' ? 'up' : R.mode === 'lost' ? 'lost' : 'off', since: upNow ? 0 : t - lineAt, err: R.stats.err || '', solo: !!R.solo, max: MAX, up: upNow ? together.view : null, mode: door.busy ? 'game' : gone_ ? 'bay' : 'house',
        people: R.list().map((P) => { const u = P.use && useOf(P.use), at_ = R.get('at:' + P.id), g = at_ ? GAMES[at_.slice(at_.lastIndexOf('/') + 1).split('#')[0]] : u && GAMES[u.game]; return { id: P.id, name: P.name, me: P.id === me.id, host: P.id === k, ms: P.id === me.id && R.mode === 'guest' ? Math.round((R.debug().rtt || 0) * 1000) : P.ms | 0, lost: !!P.lost, away: !!P.away && !door.inBay(P.id), bay: door.inBay(P.id), game: g ? g.name : u ? '…' : '' }; }),
        apart: L.map((x) => ({ why: x.why, names: x.names || [], b: x.b || 0, u: x.u, d: x.d, t: Math.max(0, R.now() - x.t) })), via: lines.via || null, relay: lines.relay ?? null, wait: lines.wait || 0, how: lines.how || 0 };
    },
    busyWith(f) { myBusy = f; }, over: () => goNow(),   // (what the house itself has him busy with, main.js; to the new version now, alone)
    cameOver() { const n = get(sessionStorage, 'new'); if (!n) return 0; put(sessionStorage, 'new', null); return Date.now() - n.at < 120000 && build.at > n.from ? build.at : 0; },   // (this page is the new one he was taken to: its time, said once)
    on(n, f) { (on[n] = on[n] || []).push(f); return door; },
    code, get up() { return !!R && (R.mode === 'keeper' || R.mode === 'guest'); },
    get keeps() { return !!R && (R.mode === 'keeper' || (R.mode === 'looking' && !R.stats.up)); }, whisper(id, name, data) { if (id === me.id) emit(name, { id, ...data }); else if (R) R.whisper(id, name, data); },   // (is this the page that keeps the house; a word from it to one friend alone: rooms/poker)
    inBay: (id) => !!(R && R.get(bayKey(id))),
    holo(v) { if (R) R.fact('holo:' + me.id, v, { tie: true }); }, holoOf: (id) => (R ? R.get('holo:' + id) : null) || null,   // the hologram watch (src/watch): while somebody has his wrist up { t: whom it points at, o: is it open }
    away(on) { gone_ = on; if (on) { const L = [...X.boxes.values()].filter((B) => !B.runs && !B.inn && !held(B.key)).sort((a, b) => a.leftAt - b.leftAt); while (X.boxes.size >= KEEP && L.length) gone(L.shift()); } if (R) R.fact(bayKey(me.id), on ? 1 : null, { tie: true }); awayNow(); },   // (the town takes the place of one open game: KEEP)
    me, link: blocked ? '' : link, back, blocked, GAMES,
    // what the house remembers on its own server (records): null where there is none
    remembered: () => (lines.load ? lines.load(code) : Promise.resolve(null)), remember(key, v) { if (lines.save) lines.save(code, key, v); },
    get people() { return R ? R.people : new Map(); }, now: () => (R ? R.now() : now()),
    async join({ name, person }) {
      await self; me.name = name; me.person = person;
      R = createRoom({ lines, code, me, now, snapshot, build: build.at, log: (...a) => { if (params.has('log')) console.info('[room]', ...a); }, emit: (n, d) => {
        if (n === 'fact' && d.key.startsWith('bay:')) { const id = d.key.slice(4); if (id !== me.id && R.people.has(id)) emit('bay', { id, on: !!d.v }); } if (n === 'keeper' && gone_) setTimeout(awayNow, 0);
        if (n === 'pic') picIn(d); else if (n === 'ev') { if (d.name === 'match') { const B = d.data && X.boxes.get(d.data.key); if (!(B && B.inn)) emit('match', d.data); } else if (d.name === 'big') emit('big', { id: d.id, ...d.data }); else emit(d.name, { id: d.id, ...d.data }); }
        else if (n === 'unseated') { if (cur) wantUp('seat'); } else if (n === 'no') emit('word', { text: d.why === 'full' ? words('Unutra je puno. Ovde si sam.', 'It is full inside. You are alone here.') : d.old === 'him' ? words('Negde je još otvorena stara verzija, kod druga ili u drugom tabu. Neka se osveži (F5).', 'An old version is still open, at a friend\'s or in another tab. It needs a refresh (F5).') : words('Izašla je nova verzija. Osveži stranicu (F5).', 'There is a new version. Refresh the page (F5).'), why: d.why });
        else { if (n === 'use' && d.use == null && screens.has(d.was)) screens.get(d.was).at = -99; emit(n, d); }
      } });
      Object.defineProperty(me, 'slot', { configurable: true, get: () => R.me.slot }); me.name = R.me.name; lineAt = now(); R.start(); awayNow(); if (saved) reopen(); return door;
    },
    pose(p) { if (!pose || Math.abs(p.x - pose.x) + Math.abs(p.z - pose.z) > 0.002 || Math.abs(p.yaw - pose.yaw) + Math.abs(p.pitch - pose.pitch) > 0.0015) moved = now(); pose = { ...p }; if (R) R.pose(p); }, at: (id) => (R ? R.at(id) : null),
    sitting: (key) => (R ? R.list().filter((P) => P.use && (P.use === key || (useOf(P.use) || {}).table === key || at(P, key))) : []),
    ev(name, data) { if (R) R.ev(name, data); },   // a word to every other page, not kept (under 4000 letters): it comes there as on(name, { id, ...data })
    sign(g) { if (R) R.sign(g); }, act(use, msg) { if (R) R.act(use, msg); }, stream(key, v) { if (R) R.stream(key, v); }, follow: (key) => (R ? R.follow(key) : null),
    moves(key) { const B = X.boxes.get(key); if (B && B.runs && B.moves) return now() - B.movesAt < 1.5 ? { v: B.moves, mine: true } : null; const f = R && R.follow(key); return f && f.age < 1.5 ? f : null; },   // what moves on a table (type 'moves'): the page that runs it, here or over the line
    tell(name, data) { if (cur && cur.B && cur.B.seat && cur.B.G.table) cur.B.seat.emit(name, data); },   // to the table he sits at
    runs(key) { const B = X.boxes.get(key); return !!B && !!B.runs; }, get runsKeys() { return [...X.boxes.values()].filter((B) => B.runs).map((B) => B.key); }, toTable(key, name, data) { const B = X.boxes.get(key); if (B && B.runs && B.seat) B.seat.emit(name, data); },   // the tables this page runs, whether he sits there or not
    radio(key, sitting) { const B = sitting && cur && cur.B && cur.B.key === key ? cur.B : null; if (B && B.radio) return B.radio; return R && R.get('table:' + key) ? R.get('radio:' + key) || null : null; },   // a table's radio { on, st, vol, url, name }; the one he sits at: as his own page of it plays it
    bump(data) { if (cur && cur.on && !cur.up && cur.B && cur.B.seat) cur.B.seat.emit('bump', data); },   // somebody shoved the machine he plays (a game that has a nudge listens)
    near(id) { if (id !== nearId) { nearId = id; nearAt = now(); } },
    async sit(id) {
      const u = useOf(id); if (!u) return { ok: false, why: 'none' }; if (cur) door.stand();
      const C = cur = { u, B: null, t0: now(), k: 0, begun: false, on: false, up: null };
      if (!R) { await until(() => R || cur !== C, 10); if (cur !== C) return { ok: false, why: 'left' }; if (!R) { cur = null; return { ok: false, why: 'none' }; } } // (E in the page's first second, before the house has its line: he waits at the glass, he isn't told it's taken)
      if (GAMES[u.game]) { const B = C.B = open(u); C.B.want = true; T.hurry(B); for (const o of [...X.boxes.values()]) if (o !== B && o.state === 'loading' && !o.hereAt && !o.runs) { tried.delete(o.key); gone(o); } // (he waits for this one: another that is still on its way gives way, and comes later)
        if (B.G.table) { X.wake(B); } }
      const r = await R.sit(id); if (cur !== C) { return { ok: false, why: 'left' }; }
      if (!r.ok) { cur = null; if (C.B) { C.B.leftAt = now(); X.freeze(C.B); } return r; }
      if (C.B && C.B.G.table) toTable(C.B, u); return r;
    },
    // from a PC's desktop: the game he clicked comes over the monitor. One page for a game, whichever PC he sits at; a match (games.js) is one for the whole room
    play(id) {
      const C = cur, G = GAMES[id]; if (!C || !G || C.up || C.B) return false; const room = C.u.id.slice(0, C.u.id.lastIndexOf('/')), key = G.match ? W.choose(`${room}/${id}`, C.u.pc.n) : `${room}/${id}`; C.game = id; if (R) R.fact('at:' + me.id, key, { tie: true }); C.t0 = now(); C.k = 0; C.begun = C.on = false; busyShow = 0;
      if (G.opener) { guest(C, G, room); return true; }
      if (G.match && !X.boxes.has(key)) { const L = W.own(`${room}/${id}`); while (L.length >= MATCH.OWN) gone(L.shift()); const q = [...X.boxes.values()].find((q) => q.game === id && !q.inn); if (q) { X.boxes.delete(q.key); q.key = key; X.boxes.set(key, q); } }   // (a page that waits unused is as good for this match as for another)
      const B = C.B = open({ ...C.u, game: id, table: key }); B.want = true; T.hurry(B); for (const o of [...X.boxes.values()]) if (o !== B && o.state === 'loading' && !o.hereAt && !o.runs) { tried.delete(o.key); gone(o); }
      if (G.match) { B.pc = C.u.pc.n; W.who(B, C.u.pc); X.wake(B); W.to(B, C.u.pc); } else if (G.table) { X.wake(B); toTable(B, { ...C.u, game: id, table: key }); } return true;
    },
    // only the file of its page, into the browser's own store: nothing runs yet
    warm(id) { const G = GAMES[id]; if (!G || warmed.has(id)) return; warmed.add(id); try { fetch(new URL(G.url, new URL('../../', import.meta.url)), { priority: 'low' }).then((r) => r.arrayBuffer()).catch(() => warmed.delete(id)); } catch { /* it comes when he clicks */ } },
    // he is about to click it: it loads already, unseen (not where memory is short)
    fetch(id) { const C = cur, G = GAMES[id]; if (!C || C.B || C.up || !G || strong < 1 || params.has('nowarm') || X.boxes.size >= KEEP) return; const base = `${C.u.id.slice(0, C.u.id.lastIndexOf('/'))}/${id}`, key = G.match ? W.choose(base, C.u.pc.n) : base; if ([...X.boxes.values()].some((B) => B.game === id && (!B.inn || B.key === key)) || W.own(base).length >= MATCH.OWN) return; open({ ...C.u, game: id, table: key }); },
    running: (id, room, n) => W.mine(`${room}/${id}`, n),   // the key of his own match that is open on PC n, or null
    left: (id, room, n) => W.left(`${room}/${id}`, n),   // somebody's match on PC n that he isn't at now: { key, id }
    wallKey: (base) => W.wall(base),   // the match the wall shows
    match: (key) => W.get(key.includes('#') ? key : W.wall(key) || key),   // a match as it stands, for the room (match.js), or null
    ride: (id) => (R ? R.get('ride:' + id) || null : null),   // somebody in such a game (opener.js): { s: 'load' | 'ride' | 'pause' | 'done', d how far (0..1), t his time }
    rest: (key) => W.rest(key.includes('#') ? key : W.wall(key) || key),   // who sits there and waits for a turn, or watches
    inMatch: (key) => (R ? W.members(key) : []),
    stand() { leave(false); },
    // from a game on a PC back to its desktop: he sits on, for everybody; for the game he is up (a match goes on without him)
    toDesk() { leave(true); },
    playing: (id) => (R ? R.get('at:' + id) || null : null),   // which game somebody at a PC has open: '<room>/<game>'
    get game() { if (cur && cur.E) return { use: cur.u.id, ready: cur.E.open, late: now() - cur.t0, note: '' }; if (!cur || !cur.B) return null; const s = now() - cur.t0; return { use: cur.u.id, ready: ready(), late: s, note: ready() || s < 8 ? '' : cur.B.G.name }; }, // (meanwhile he looks at the thing itself: the machine's glass, the table)
    show(k) { const C = cur; if (C && C.E) { C.k = k; if (C.E.open) { C.on = true; busyShow = k; } return; } if (!C || !C.B) return; C.k = k; if (!ready()) return; busyShow = k; if (k > 0 && !C.up) begin(C); if (C.on) X.opacity(C.B, k); },
    get busy() { return !!cur && !cur.up && cur.on === true && busyShow >= 1 && (cur.E ? cur.E.open && !cur.E.over : cur.B.shown >= 1); },
    idle(...makes) { chores.push(...makes); chore(); },
    volume(v) { vol = v; X.volume(v); },
    quality(q) { quality = q; },   // how fine the games that have such a switch are drawn: 0, 1, 2, or -1, their own business (the card table hears of it through `who`)
    who: () => peek({ lines, code, build: build.at }),   // names of those who are inside, before he is
    screen(id) { const S = screens.get(id); return S ? { img: S.img, n: S.n, live: now() - S.at < 8 } : null; },
    score(id) { const s = R && R.get('score:' + id); return s ? { score: s.n, by: s.by, ball: s.balls, over: !!s.over, on: !s.over && door.sitting(id).some((P) => P.id === s.id), best: s.best, bestBy: s.bestBy } : null; },
    chairs(key) { const T = door.table(key); return T && T.who.map((w) => (w.human ? w.chair : -1)); },   // which chair of the house each seat of the game is (-1: a bot, or nobody of the house); all the watch may know of a table
    table(key) {
      const F = R && R.get('seats:' + key); if (!F || !R.get('table:' + key)) return null; const L = door.sitting(key), used = new Set();
      return { ...F, by: R.factBy('table:' + key), turn: F.turn, who: F.who.map((w) => { const P = w.human && L.find((p) => !used.has(p.id) && p.name === w.name); if (P) used.add(P.id); return { ...w, chair: P ? (useOf(P.use) || {}).seat ?? -1 : -1 }; }) };
    },
    watching: () => { let n = 0, m = watchers().near; while (m) { n += m & 1; m >>= 1; } return n; },
    debug: () => ({ room: R ? R.debug() : {}, cur: cur && { use: cur.u.id, k: cur.k, on: cur.on, up: cur.up }, boxes: [...X.boxes.values()].map((B) => ({ key: B.key, state: B.state, ready: B.ready, live: B.live, runs: !!B.runs, role: B.role, started: B.started, shown: B.shown, frames: B.seat ? B.seat.frames : 0 })), near: nearId, pics: { ...pn }, build, keep: KEEP, fast: T.fast, waiting: T.waiting }),
    _: { get R() { return R; }, X, open },
  };
  return door;
}
