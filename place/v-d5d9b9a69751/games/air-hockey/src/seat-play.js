// Air hockey opened from the place (games/place): no menu. He stands at a side of the table, presses E and he is in Crossroads on that very side, with his name from there. Whoever stands there first runs the
// table with the game's own online play (net/session.js), the next ones join it, bots have the rest. He gets up: a bot takes his mallet and his page goes on running the table, undrawn, on a worker's
// clock (so also behind another window); he comes back to any side. Only loaded when shared/seat.js found the place (window.SEAT). How it plays and looks is the game's: this file only starts it.
// From the place (SEAT.on): start { role: 'host' | 'join' | 'back', join, seat } · play (the mouse is his) · leave · end · knock { join } (somebody plays there: the line is made as he walks up) · near { seat } · who.
// To it (SEAT.say): table { join } · live · seats { who: [{ name, human, pts }], play, game, champ, run, n } · moves [s left, each mallet x y, each puck x y] (99: none) · goal { on, by } · won { name, n, game } · hostgone · failed { why }.
import * as THREE from 'three';
import { makeConfig, STORAGE_KEY, DEFAULTS } from './config.js';
import { loadSaved } from './panel.js';
import { createGameFrom, setHuman, mulberry32 } from './variants/common.js';
import { VARIANTS, outMessage, endMessage } from './variants/crossroads.js';
import { clampMallet } from './arena.js';
import { arenaViewSteps } from './arena-view.js';
import { createAudio } from './audio.js';
import { createHost, createGuest, SEAT_NAMES } from './net/session.js';
import { peerTransport, bcTransport, inHouse } from './net/transports.js';
import { createResultsCard, GAMES, GOLDEN_SAYS, NUM_LABEL } from './online.js';
import { bodyOf } from './people-build.js';
import { SPEC } from './characters.js';
import { gripHand, freeHand } from './hand-look.js';

const V = VARIANTS[0], NUM_KEY = 'game-review/air-hockey/crossroads', PUCKS = 6, NONE = 99, AGAIN = 9; // AGAIN: s after a match until the next one starts by itself when the one who runs the table isn't at it
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch { return d; } }, save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* this visit only */ } };

export async function seatPlay({ SEAT, params, canvas, dim, panelEl, note, banner }) {
  const net = params.get('net') === 'bc' ? bcTransport({ delayMs: Math.max(0, Number(params.get('delay')) || 0) }) : inHouse(peerTransport()), now = () => performance.now();
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  await SEAT.rest(30);
  const myCfg = makeConfig(loadSaved()), renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const audio = createAudio(myCfg), results = createResultsCard(), toast = el('div'); toast.id = 'toast'; document.body.append(toast);
  document.head.append(el('style', null, '#toast { position: fixed; left: 50%; bottom: 7%; transform: translateX(-50%); color: #fff; font: 800 17px "Trebuchet MS", system-ui, sans-serif; background: rgba(28,19,15,.85); border: 2px solid #6b4630; border-radius: 12px; padding: 8px 16px; display: none; pointer-events: none; }'));
  dim.style.background = 'rgba(10, 6, 4, 0.35)';
  let mode = null, H = null, S = null, G = null, view = null, vG = null, vSeat = -1, me = 0, sits = false, trip = 0, table = null, joinId = '', endAt = 0, events = [], mineAgain = false, stood = null, wantSeat = 0;
  let nums = { ...load(NUM_KEY, {}), game: 0 }; const hand = { x: 0, y: 0 }, input = { x: 0, y: 0, raw: null };
  const locked = () => document.pointerLockElement === canvas, name = () => String(SEAT.who.name || 'Friend').slice(0, 16);

  // ---- the picture: made for a game and a side. The one that stood ready is taken if it is that game and that side
  function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); if (view) view.setSize(w, h); }
  addEventListener('resize', resize);
  const taken = (v, g, seat) => { if (view && view !== v) view.dispose(); view = v; vG = g; vSeat = seat; resize(); };
  function look(g, seat) { G = g; me = seat; if (vG !== g || vSeat !== seat || !view) { const s = arenaViewSteps(renderer, g, { viewer: seat, tags: true }); let q; while (!(q = s.next()).done); taken(q.value, g, seat); } hand.x = g.mallets[seat].x; hand.y = g.mallets[seat].y; }
  // THE TABLE STANDS BEFORE HE COMES: the people, the room and the shaders made a step at a time while he walks about; he presses E and that very game begins
  const makeStood = (seat) => { const seed = (Math.random() * 1e9) | 0, cfg = makeConfig(loadSaved()), g = createGameFrom(V, cfg, { seed, numbers: nums, humans: [seat], names: SEAT_NAMES.map((n, i) => (i === seat ? name() : n)) }); return { g, seat, cfg, key: JSON.stringify(nums) }; };
  function use(o, cfgIn) { // the game that stood ready, made into the one that is asked for (its seed only shuffles dice nobody has rolled yet), or a new one
    const T = stood; stood = null; const n = { ...nums, ...(o.numbers || {}) }; if (!T || T.key !== JSON.stringify(n) || (cfgIn && JSON.stringify(cfgIn) !== JSON.stringify(T.cfg))) return createGameFrom(V, cfgIn ? makeConfig(cfgIn) : hostCfg(), o);
    const g = T.g; g.seed = o.seed; g.rng = mulberry32(o.seed * 977 + 13); if (o.session) g.session = o.session; g.players.forEach((p, i) => { if (o.humans && p.human !== o.humans.includes(i)) setHuman(g, i, o.humans.includes(i)); if (o.names && o.names[i]) p.name = o.names[i]; }); return g;
  }
  const hostCfg = () => (H ? H.cfg : makeConfig(loadSaved())); let standing = Promise.resolve();
  async function stand(seat) {
    if (mode || (stood && stood.seat === seat)) return; const T = makeStood(seat), k = trip, off = () => mode || trip !== k; await SEAT.rest(120); const v = await SEAT.slices(arenaViewSteps(renderer, T.g, { viewer: seat, tags: true })); if (off()) { v.dispose(); return; }
    taken(v, T.g, seat); stood = T; G = T.g; me = seat; v.update(0.016, false, []); await SEAT.ahead(renderer, v.scene, v.camera);
  }
  const again = () => { standing = standing.then(() => stand(wantSeat)).catch((err) => console.warn('[stand]', err)); };
  // what the people and the hands are made of is kept for good (people-build.js, hand-look.js): made one at a time here
  async function parts() {
    const G0 = createGameFrom(V, makeConfig({}), { seed: 1 }); for (const p of G0.players) { await SEAT.rest(100); bodyOf(p.who, p.color, SPEC[p.who]); }
    for (const [f, ...a] of [[gripHand, 'skin', 1], [gripHand, 'glove', 1], [gripHand, 'glove', -1], [gripHand, 'glove', 1, 0, true], [gripHand, 'glove', -1, 0, true], [freeHand, 'rest', 1], [freeHand, 'rest', -1]]) { await SEAT.rest(25); f(...a); }
  }

  // ---- the mouse is the hand, as in the game's own pages
  canvas.addEventListener('mousemove', (e) => { if (!locked()) return; input.x += e.movementX; input.y += e.movementY; if (mode === 'friend') sendMine(); });
  async function lock() {
    audio.start(); try { const r = canvas.requestPointerLock({ unadjustedMovement: true }); if (r && r.then) { await r; input.raw = true; } } catch (err) { if (err && err.name === 'NotSupportedError') { input.raw = false; try { const r = canvas.requestPointerLock(); if (r && r.then) await r; } catch { /* a click does it */ } } }
    note.style.display = input.raw === false ? 'block' : 'none'; if (input.raw === false) note.textContent = 'This browser can\'t give raw mouse movement; Chrome can.';
  }
  function moveHand() { // right is right and forward is toward the middle, from this side
    if (!input.x && !input.y) return false; const k = myCfg.tableWidth / myCfg.mouseCountsPerWidth, vx = input.x * k, vy = -input.y * k, a = G.players[me].ang + Math.PI / 2, c = Math.cos(a), s = Math.sin(a), q = clampMallet(G, G.mallets[me], hand.x + vx * c - vy * s, hand.y + vx * s + vy * c); hand.x = q.x; hand.y = q.y; input.x = input.y = 0; return true;
  }
  let sentAt = 0; function sendMine() { if (!S || !S.G || G !== S.G || !G.players[me].alive) return; if (moveHand()) { G.mallets[me].x = hand.x; G.mallets[me].y = hand.y; const t = now(); if (t - sentAt > 4) { S.sendHand(hand.x, hand.y); sentAt = t; } } }
  document.addEventListener('pointerlockchange', () => { if (!sits) return; input.x = input.y = 0; if (locked()) { dim.classList.add('off'); panelEl.classList.add('off'); } else panel(true); });
  for (const e of [dim, canvas]) e.addEventListener('click', () => { if (sits && !locked() && !results.shown()) lock(); });
  canvas.addEventListener('mousedown', () => { if (!sits || !locked()) return; if (mode === 'host' && G.match.phase === 'end' && G.t - G.match.endAt > 0.8) match(); else if (mode === 'friend' && results.shown()) sayAgain(); });
  addEventListener('keydown', (e) => { if (!results.shown() || e.repeat || (e.code !== 'Digit1' && e.code !== 'Digit2')) return; const g = e.code === 'Digit2' ? 1 : 0; if (mode === 'host') H.choose(H.me, g); else if (S) S.pick(g); });

  // Esc lets the mouse go: this card, over a game that goes on
  function panel(on) {
    dim.classList.toggle('off', !on); panelEl.classList.toggle('off', !on || results.shown()); if (!on || results.shown()) return; panelEl.innerHTML = '';
    panelEl.append(el('h1', null, 'Crossroads')); const go = el('button', 'go', 'Back to the table'); go.addEventListener('click', lock); panelEl.append(go);
    const grid = el('div', 'grid'), row = (label, value, min, max, step, set) => { const l = el('label'), r = el('input'), n = el('span', null, String(value)); l.append(el('span', null, label)); r.type = 'range'; r.min = min; r.max = max; r.step = step; r.value = value; r.addEventListener('input', () => { n.textContent = r.value; set(Number(r.value)); }); l.append(r, n); grid.append(l); };
    const mine = () => { const d = {}; for (const k of Object.keys(DEFAULTS)) if (myCfg[k] !== DEFAULTS[k]) d[k] = myCfg[k]; save(STORAGE_KEY, d); };
    row('Mouse travel across the table (counts; lower = faster)', myCfg.mouseCountsPerWidth, 300, 20000, 50, (v) => { myCfg.mouseCountsPerWidth = v; mine(); }); row('Volume', myCfg.volume, 0, 1, 0.01, (v) => { myCfg.volume = v; mine(); });
    if (mode === 'host') { grid.append(el('div', 'group', 'The game, for everyone (from the next match)')); for (const [k, label, a, b, st] of V.numbers) row(NUM_LABEL[k] || label, nums[k] ?? V.defaults[k], a, b, st, (v) => { nums = { ...nums, [k]: v }; save(NUM_KEY, nums); H.setNumbers(nums); }); }
    panelEl.append(grid); panelEl.append(el('div', 'foot', 'Tab: get up'));
  }

  // ---- he runs the table
  function host(seat) {
    H = createHost({ name: name(), cfg: stood ? stood.cfg : makeConfig(loadSaved()), numbers: nums, me: seat, now, makeGame: (o) => use(o) }); H.onChange = () => results.refresh(); mode = 'host'; open(H); match(); clock();
  }
  async function open(h, n = 0) { // the line the others come in by; it is tried again as long as he runs the table
    try { const t = await net.host({ onLink: (L) => h.addLink(L) }); if (H !== h) { t.close(); return; } table = t; joinId = t.id; SEAT.say('table', { join: joinId }); } catch (err) { console.warn('[hockey] no line for the others yet', err && err.type); setTimeout(() => { if (H === h) open(h, n + 1); }, Math.min(20000, 3000 * (n + 1))); }
  }
  function match() { if (!H) return; H.setNumbers(nums); H.setName(name()); if (!H.start()) return; results.hide(); endAt = 0; if (sits) look(H.G, H.me); }
  const people = () => (H ? (H.up ? 0 : 1) + H.friends.filter((f) => f.seat >= 0 || f.waiting).length : 0);
  function drop() { trip++; if (S) { S.leave(); S = null; } if (H) { H.close(); H = null; } if (table) { table.close(); table = null; } joinId = ''; mode = null; endAt = 0; results.hide(); }
  // ---- he joins one
  let K = null; // the line made ahead: { id, p, S }
  function knock(id) {
    if (K && K.id === id && !(K.S && K.S.closed)) return K; if (K && K.S && K.S !== S) K.S.leave(); const k = (K = { id, S: null });
    k.p = net.join(id).then((link) => { const s = createGuest({ link, name: name(), now, makeGame: (m) => use({ seed: m.seed, numbers: m.numbers, humans: m.humans, names: m.names }, m.cfg) }); if (K !== k) { s.leave(); throw new Error('gone'); } k.S = s; return s; }); k.p.catch(() => { if (K === k) K = null; }); return k;
  }
  async function join(o) {
    const k = trip; mode = 'friend'; let s = null; for (let i = 0; i < 2 && !s; i++) try { s = await knock(o.join).p; } catch (err) { if (k !== trip) return; if (i) { mode = null; SEAT.say('failed', { why: (err && err.message) || 'line' }); return; } }
    if (k !== trip) return; K = null; S = s; mineAgain = false; S.name = name();
    S.onStart = (g) => { if (S !== s) return; look(g, s.me); mineAgain = false; results.hide(); }; S.onNote = say; S.onLobby = () => { if (S === s) { results.refresh(); if (s.full) SEAT.say('failed', { why: 'full' }); } };
    S.onResults = () => { if (S === s && sits) showResults(); }; S.join(o.seat);
  }
  const sayAgain = () => { if (mineAgain || !S || !S.results) return; mineAgain = true; S.again(); results.refresh(); };

  // ---- the end of a match
  function showResults() {
    const friend = mode === 'friend', R = friend ? S.results : H.results; if (!R) return;
    const live = friend ? () => { const L = (S && S.lobby) || {}, st = L.seats || [], p = st[R.picker] && st[R.picker].kind !== 'bot' ? R.picker : st.findIndex((q) => q.kind === 'host'), ok = (L.again || []).map((i) => (i === me ? 'you' : st[i] ? st[i].name : '')).filter(Boolean); return { pick: L.pick || 0, can: p === me, last: true, who: (st[p] ? st[p].name : L.host || '') + (p === R.picker ? ' came last and' : ''), onPick: (g) => S && S.pick(g), ready: ok.length ? `Another one: ${ok.join(', ')}` : '' }; }
      : () => { const p = H.pickerSeat(), ok = H.readySeats().map((i) => H.seats[i].name), n = H.friends.filter((f) => f.seat >= 0).length; return { pick: H.pick, can: p === H.me, last: R.picker === H.me, who: H.seats[p] ? `${H.seats[p].name} came last and` : '', onPick: (g) => H.choose(H.me, g), ready: !n ? '' : H.allReady() ? 'Everybody wants another one: it\'s on you' : ok.length ? `${ok.join(', ')} ${ok.length > 1 ? 'want' : 'wants'} another one` : '' }; };
    results.show(R, { me, live, ...(friend ? { nextLabel: 'Again!', onNext: sayAgain } : { onNext: () => { match(); lock(); } }) }); panelEl.classList.add('off');
  }
  let toastTill = 0; function say(text) { if (!sits) return; toast.textContent = text; toast.style.display = 'block'; toastTill = now() + 4500; }

  // ---- the clock: his screen's while it is drawn, a worker's while it isn't (he got up, or looks at another window), so the table never stops for the others
  let last = 0, W = null, ticking = false, movesAt = 0;
  function clock() { last = now(); if (ticking) return; ticking = true; if (!W) { W = new Worker(URL.createObjectURL(new Blob(['onmessage = () => setTimeout(() => postMessage(0), 15);'], { type: 'text/javascript' }))); W.onmessage = () => { if (mode !== 'host') { ticking = false; return; } if (now() - last > (SEAT.frozen || document.hidden ? 12 : 45)) advance(now()); W.postMessage(0); }; } W.postMessage(0); }
  function advance(t) { // one step a frame, as in the game's own pages; a long gap in small ones
    let dt = Math.min(0.25, Math.max(0, (t - last) / 1000)); last = t; if (!H || !H.G) return; const n = dt > 0.05 ? Math.ceil(dt * 60) : 1; for (let i = 0; i < n; i++) one(dt / n);
    if (t - movesAt > 30 && (SEAT.frozen || SEAT.who.people > 1)) { movesAt = t; moves(); } while (H.notes.length) say(H.notes.shift().text);
  }
  function one(dt) {
    const g = H.G, was = g.match.phase; if (was === 'end' && !people()) return; // (nobody is at the table and the minute is up: it stands still until somebody comes)
    if (!H.up && G === g && sits) { if (locked()) moveHand(); const c = clampMallet(g, g.mallets[H.me], hand.x, hand.y); hand.x = c.x; hand.y = c.y; }
    const ev = H.step(dt, H.up || G !== g ? null : hand); if (!SEAT.frozen && !document.hidden) events.push(...ev);
    for (const e of ev) if (e.type === 'goal' && e.against >= 0) SEAT.say('goal', { on: e.against, by: e.scorer ?? -1 });
    if (was !== 'end' && g.match.phase === 'end') { endAt = now(); const w = g.match.winner, p = w >= 0 && g.players[w]; if (p) SEAT.say('won', { name: p.name, human: p.human ? 1 : 0, n: p.points, game: g.shelf ? 1 : 0 }); if (sits) showResults(); }
    if (endAt && (H.up || document.hidden) && people() && now() - endAt > (H.allReady() && H.up ? 1200 : AGAIN * 1000)) match();
  }
  function moves() { // the table as it is this moment, for the ones in the room
    const g = H.G, on = g.match.phase === 'play', v = [on ? (g.match.golden ? -1 : Math.max(0, (g.match.endsAt ?? 0) - g.t)) : -2]; for (const m of g.mallets) v.push(m.on ? m.x : NONE, m.on ? m.y : NONE);
    const P = slots(g); for (let i = 0; i < PUCKS; i++) v.push(P[i] ? P[i].x : NONE, P[i] ? P[i].y : NONE); SEAT.say('moves', v);
  }
  let slot = []; const slots = (g) => { const L = g.pucks.filter((p) => p.active && !(p.dropT > 0)); slot = slot.map((p) => (p && L.includes(p) ? p : null)); while (slot.length < PUCKS) slot.push(null); for (const p of L) if (!slot.includes(p)) { const i = slot.indexOf(null); if (i >= 0) slot[i] = p; } return slot; }; // (a puck keeps its place in the list: the room's one glides, it never swaps)
  let toldK = '', toldAt = 0; setInterval(() => { if (mode !== 'host' || !H.G) return; const g = H.G, T = H.tally, d = { who: g.players.map((p) => ({ name: p.name, human: !!p.human, pts: p.points })), play: g.match.phase === 'play', game: g.shelf ? 1 : 0, champ: T.champ, run: T.champRun, n: T.royales }, k = JSON.stringify(d); if (k === toldK && now() - toldAt < 5000) return; toldK = k; toldAt = now(); SEAT.say('seats', d); }, 400);

  // ---- a frame
  function setBanner(text, small, o = 1) { if (!text) { banner.style.display = 'none'; return; } banner.textContent = text; if (small) banner.append(el('small', null, small)); banner.style.display = 'block'; banner.style.opacity = String(o); }
  const mapSounds = (L) => L.map((e) => (e.type === 'bump' ? { ...e, type: 'rail' } : e.type === 'clack' ? { ...e, type: 'hit', strength: e.strength * 0.6 } : e));
  let drew = 0; function frame() {
    requestAnimationFrame(frame); const t = now(), gap = t - drew, dt = Math.min(0.05, Math.max(0, gap / 1000)); drew = t; if (!view || !G || (!SEAT.isReady && !mode)) return;
    if (mode === 'host') advance(t);
    else if (mode === 'friend' && S && S.G && G === S.G) { const m = G.mallets[me]; if (G.players[me].alive) { if (locked()) moveHand(); const c = clampMallet(G, m, hand.x, hand.y); hand.x = c.x; hand.y = c.y; m.x = hand.x; m.y = hand.y; S.sendHand(hand.x, hand.y); sentAt = t; } S.look(dt); events.push(...S.takeEvents()); if (S.closed && !S.told) { S.told = true; SEAT.say('hostgone'); } }
    const ev = gap > 250 ? [] : events; events = []; if (mode) { audio.voices(G, ev, me); audio.play(mapSounds(ev)); }
    view.update(dt, false, ev); view.render();
    const M = G.match, on = mode === 'host' || (S && S.G);
    if (!on) setBanner(null); else if (mode === 'friend' && S.closed) setBanner('The one who ran this table is gone', 'a new one in a moment'); else if (results.shown()) setBanner(null); else if (mode === 'friend' && M.phase === 'play' && S.lastStateAt > 0 && t - S.lastStateAt > 1200) setBanner(`Waiting for ${(S.lobby && S.lobby.host) || 'the host'}'s game…`);
    else if (M.phase === 'end') setBanner(endMessage(G, me), mode === 'host' ? 'click for the next match' : ''); else if (!G.players[me].alive) setBanner(outMessage(G, me)); else if (M.golden) { if (G.t - M.endsAt < 2.6) setBanner(...GOLDEN_SAYS); else setBanner(null); }
    else if (G.t < 2.5) setBanner(GAMES[G.shelf ? 1 : 0].name, G.shelf ? GAMES[1].line : null, Math.min(1, (2.5 - G.t) / 0.6)); else setBanner(null);
    if (toastTill && t > toastTill) { toast.style.display = 'none'; toastTill = 0; }
  }

  // ---- the place says
  async function live(k) { for (let n = 0; k === trip && n < 3;) { if (G === vG && ((mode === 'host' && H.G === G) || (mode === 'friend' && S && S.G === G))) n++; await new Promise((r) => requestAnimationFrame(r)); } if (k === trip) SEAT.say('live'); }
  SEAT.on('knock', (o) => { if (!mode || mode === 'friend') knock(o.join); });
  SEAT.on('near', (o) => { if (o.seat === wantSeat || mode) return; wantSeat = o.seat; again(); });
  SEAT.on('start', (o) => {
    let k = ++trip; sits = true; wantSeat = o.seat | 0; dim.classList.add('off'); panelEl.classList.add('off'); events = [];
    if (o.role === 'back' && H) { H.sitDown(wantSeat); last = now(); if (H.G.match.phase === 'end') match(); else look(H.G, H.me); }
    else { if (H || S) { drop(); k = trip; } if (o.role === 'join') join(o); else host(wantSeat); }
    live(k);
  });
  SEAT.on('play', () => { if (sits) lock(); });
  SEAT.on('leave', () => { trip++; sits = false; results.hide(); toast.style.display = 'none'; dim.classList.add('off'); panelEl.classList.add('off'); if (mode === 'host') H.getUp(); else if (mode === 'friend') { if (S) S.leave(); S = null; mode = null; again(); } });
  SEAT.on('end', () => { drop(); again(); });
  addEventListener('pagehide', () => { if (S) S.leave(); if (H) H.close(); if (table) table.close(); });
  window.__hockey = { get mode() { return mode; }, get H() { return H; }, get S() { return S; }, get G() { return G; }, get me() { return me; }, get view() { return view; }, get stood() { return stood; }, get sits() { return sits; }, get line() { return K; }, hand, input, match, results, get join() { return joinId; } };

  SEAT.game({ manual: true }); await SEAT.rest(20); requestAnimationFrame(frame); await parts(); await stand(wantSeat); SEAT.ready();
}
