// The game page: Crossroads. Raw mouse, pointer lock, the mallet drawn where the mouse put it in
// the same frame. Esc pauses (table dims, the panel shows); a click plays.
// Online play (?host, ?join=<id>) is in online.js: this file only hands over to it.

import * as THREE from 'three';
import { makeConfig } from './config.js';
import { loadSaved } from './panel.js';
import { STORAGE_KEY, DEFAULTS } from './config.js';
import { createGameFrom, startGame, stepGame, newSession } from './variants/common.js';
import { clampMallet } from './arena.js';
import { createArenaView } from './arena-view.js';
import { createAudio } from './audio.js';
import { countGoals, royaleResults, newGoals } from './net/session.js';
import { createResultsCard, gamePicker, GAMES, NUM_LABEL, GOLDEN_SAYS } from './online.js';

const params = new URLSearchParams(location.search);
const FILM = params.has('film');
const VID = 'royale-cross';

const canvas = document.getElementById('game');
const dim = document.getElementById('dim');
const panelEl = document.getElementById('panel');
const note = document.getElementById('note');
const statsEl = document.getElementById('stats');

const css = document.createElement('style');
css.textContent = `
  #banner { position: fixed; left: 50%; top: 7%; transform: translateX(-50%); color: #fff; font: 900 30px/1.15 "Trebuchet MS", system-ui, sans-serif; text-shadow: 0 3px 0 #b4501a, 0 2px 10px #000; text-align: center; pointer-events: none; display: none; padding: 12px 22px; border-radius: 14px; background: rgba(28, 19, 15, 0.72); border: 2px solid #6b4630; max-width: 90vw; }
  #banner small { display: block; font: 700 15px "Trebuchet MS", system-ui, sans-serif; color: #f3d9bd; text-shadow: none; margin-top: 6px; }
  #panel .info { margin-bottom: 8px; }
  #panel .info b { color: #fff; font-size: 14px; }
`;
document.head.appendChild(css);
const banner = document.createElement('div'); banner.id = 'banner'; document.body.appendChild(banner);

const mod = await import('./variants/crossroads.js');
const VARIANTS = mod.VARIANTS;
const createGame = (id, cfg, opts) => createGameFrom(VARIANTS.find((v) => v.id === id), cfg, opts);
if (window.SEAT) await (await import('./seat-play.js')).seatPlay({ SEAT: window.SEAT, params, canvas, dim, panelEl, note, banner }); // (opened from the place)
else if (!FILM && (params.has('host') || params.has('join'))) {
  const online = await import('./online.js');
  await online.runOnline({ params, canvas, dim, panelEl, note, statsEl, banner });
} else await play(VID);

// ---------------------------------------------------------------------------
async function play(id) {
  const V = VARIANTS.find((v) => v.id === id);
  const cfg = makeConfig(FILM ? {} : loadSaved());
  const numKey = 'game-review/air-hockey/crossroads';
  const loadNums = () => { try { return JSON.parse(localStorage.getItem(numKey) || '{}') || {}; } catch { return {}; } };
  const saveNums = (n) => { try { localStorage.setItem(numKey, JSON.stringify(n)); } catch { /* blocked: this visit only */ } };
  let nums = FILM ? (params.has('shelf') ? { game: 1 } : {}) : { ...loadNums(), game: 0 }; // game: 0 Crossroads (always the first thing you get), 1 Top Shelf
  // the running tally of royales (shown on the board in the room), kept between visits
  const tallyKey = 'game-review/air-hockey/tally';
  let session = newSession();
  if (!FILM) try { const t = JSON.parse(localStorage.getItem(tallyKey) || 'null'); if (t && Array.isArray(t.wins)) session = { ...newSession(), ...t }; } catch { /* fresh board */ }
  const saveTally = () => { if (!FILM) try { localStorage.setItem(tallyKey, JSON.stringify(session)); } catch { /* this visit only */ } };
  const seed0 = Number(params.get('seed')) || ((Math.random() * 1e9) | 0);
  let G = createGame(V.id, cfg, { seed: seed0, numbers: nums, humanBot: FILM, session });

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: FILM });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  // film tools: ?film&viewer=<seat> films from that seat; &names=A,B,C,D puts names on them (as online)
  const FILM_VIEWER = FILM ? Math.max(0, Math.min(3, Number(params.get('viewer')) || 0)) : 0;
  const FILM_NAMES = FILM && params.get('names') ? params.get('names').split(',').slice(0, 4) : null;
  const viewOpts = () => ({ viewer: FILM_VIEWER, tags: !!FILM_NAMES });
  const filmNames = (g) => { if (FILM_NAMES) FILM_NAMES.forEach((n, i) => { if (n && g.players[i]) { g.players[i].name = n; g.players[i].human = true; } }); };
  let view = createArenaView(renderer, G, viewOpts());
  const audio = createAudio(cfg);
  function resize() { const w = window.innerWidth, h = window.innerHeight; renderer.setSize(w, h, false); view.setSize(w, h); }
  window.addEventListener('resize', resize);
  resize();

  const hand = { x: G.mallets[0].x, y: G.mallets[0].y };
  // the results card when a royale ends; goals counted from the game's own events
  const results = createResultsCard();
  let goals = newGoals();
  function showResults() {
    results.show(royaleResults(G, goals), { me: 0, live: () => ({ pick: nums.game || 0, can: true, last: false, onPick: pickGame }), onNext: () => { newGame(); if (!FILM) lock(); }, onMenu: FILM ? null : () => { results.hide(); if (locked) document.exitPointerLock(); else { buildPanel(); panelEl.classList.remove('off'); } } });
    panelEl.classList.add('off');
  }
  function pickGame(g) { nums = { ...nums, game: g }; results.refresh(); }
  window.addEventListener('keydown', (e) => { if (results.shown() && !e.repeat && (e.code === 'Digit1' || e.code === 'Digit2')) pickGame(e.code === 'Digit2' ? 1 : 0); });
  function newGame() {
    goals = newGoals(); results.hide();
    if (G.match.phase === 'play' && !G.players[0].alive) { session.royales++; saveTally(); } // skipped the rest: it still counts as played
    G = createGame(V.id, cfg, { seed: (Math.random() * 1e9) | 0, numbers: nums, humanBot: FILM, session });
    if (view.dispose) view.dispose(); // frees what the last match's picture made
    view = createArenaView(renderer, G); resize();
    hand.x = G.mallets[0].x; hand.y = G.mallets[0].y;
    if (locked || FILM) startGame(G);
    banner.style.display = 'none';
  }

  let pendX = 0, pendY = 0, locked = false, paused = true, rawMovement = null;
  canvas.addEventListener('mousemove', (e) => { if (locked) { pendX += e.movementX; pendY += e.movementY; } });
  function applyMouse() {
    if (pendX === 0 && pendY === 0) return;
    const k = cfg.tableWidth / cfg.mouseCountsPerWidth; // same hand travel as the normal table
    const c = clampMallet(G, G.mallets[0], hand.x + pendX * k, hand.y - pendY * k);
    hand.x = c.x; hand.y = c.y; pendX = 0; pendY = 0;
  }
  async function lock() {
    audio.start();
    try {
      const r = canvas.requestPointerLock({ unadjustedMovement: true });
      if (r && typeof r.then === 'function') { await r; rawMovement = true; } else rawMovement = null;
    } catch (err) {
      if (err && err.name === 'NotSupportedError') { rawMovement = false; try { const r2 = canvas.requestPointerLock(); if (r2 && r2.then) await r2; } catch { /* stays paused */ } }
    }
    note.style.display = rawMovement === false ? 'block' : 'none';
    if (rawMovement === false) note.textContent = 'This browser can\'t give raw mouse movement; Chrome can.';
  }
  document.addEventListener('pointerlockchange', () => {
    locked = document.pointerLockElement === canvas;
    paused = !locked;
    if (locked) { pendX = pendY = 0; if (G.match.phase === 'idle') startGame(G); }
    dim.classList.toggle('off', !paused);
    if (paused) buildPanel();
    panelEl.classList.toggle('off', !paused || results.shown());
  });
  document.addEventListener('pointerlockerror', () => { paused = true; });
  window.addEventListener('blur', () => { if (locked) document.exitPointerLock(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && locked) document.exitPointerLock(); });
  for (const el of [dim, canvas]) el.addEventListener('click', () => { if (!locked && !FILM) lock(); });
  // after a match: a click plays the next one
  canvas.addEventListener('mousedown', () => {
    if (!locked) return;
    if (G.match.phase === 'end' && G.t - G.match.endAt > 0.8) newGame();
    else if (G.match.outMsg && G.deathPath && G.t - G.deathPath.at > 0.8) newGame(); // out and watching: next one
  });

  // the menu (shown while paused): what it is, how to play, the big button, settings tucked away
  let setOpen = false;
  function buildPanel() {
    panelEl.innerHTML = '';
    const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
    panelEl.appendChild(el('h1', null, 'Crossroads'));
    panelEl.appendChild(el('div', 'sub', 'Air hockey for four. One minute, most points wins.'));
    const cast = el('div', 'cast');
    G.players.forEach((p) => { const c = el('span', null, p.name); c.style.background = p.color; cast.appendChild(c); });
    panelEl.appendChild(cast);
    const started = G.match.phase !== 'idle';
    const go = el('button', 'go', started ? 'Back to the table' : 'Click to play');
    go.addEventListener('click', () => { if (!FILM) lock(); });
    panelEl.appendChild(go);
    panelEl.appendChild(gamePicker(nums.game || 0, true, (g) => { if (g === (nums.game || 0)) return; nums = { ...nums, game: g }; newGame(); buildPanel(); }));
    // online: Akiman and up to three friends at one table
    const friendsBtn = el('button', 'go friends', 'Play with friends');
    const friendsNote = el('div', 'info');
    friendsBtn.addEventListener('click', async () => {
      const online = await import('./online.js');
      if (online.onlineBlockedHere()) {
        friendsNote.innerHTML = '';
        friendsNote.appendChild(document.createTextNode('Online play can\'t run on this Claude page (it blocks the connections it needs). Open the public page and click "Play with friends" there: '));
        const a = el('a', null, online.PUBLIC_URL); a.href = online.PUBLIC_URL; a.target = '_blank'; a.rel = 'noopener'; a.style.color = '#f3b27a';
        friendsNote.appendChild(a);
      } else location.href = online.hostUrl();
    });
    panelEl.appendChild(friendsBtn); panelEl.appendChild(friendsNote);
    const how = el('ul', 'how');
    for (const [b, t] of [['Your mouse is your hand.', ' Knock the puck into the others\' goals.'], [`${G.v.matchSeconds === 60 ? 'One-minute' : G.v.matchSeconds + '-second'} matches.`, G.shelf ? ' Four bottles each. Put the puck on somebody\'s bottle and it flies to your shelf; hit your own and it smashes. Most bottles wins.' : ' +1 for every goal you score, -1 for every goal you let in. Most points wins.'], ['Level at the end?', ' You all play on until somebody leads.'], ['Keep the puck on your side 7 seconds', ' and it\'s taken off the table.'], ['Esc', ' pauses and brings you back here.']]) {
      const li = el('li'); li.appendChild(el('b', null, b)); li.appendChild(document.createTextNode(t)); how.appendChild(li);
    }
    panelEl.appendChild(how);
    const det = el('details'); det.open = setOpen; det.addEventListener('toggle', () => { setOpen = det.open; });
    det.appendChild(el('summary', null, 'Settings'));
    const grid = el('div', 'grid'); det.appendChild(grid);
    const row = (label, value, min, max, step, onSet) => {
      const l = el('label'); l.appendChild(el('span', null, label));
      const r = el('input'); r.type = 'range'; r.min = min; r.max = max; r.step = step; r.value = value;
      const n = el('input'); n.type = 'number'; n.min = min; n.max = max; n.step = step; n.value = value;
      const set = (v) => { v = Math.max(min, Math.min(max, Number(v))); if (!Number.isFinite(v)) return; r.value = v; n.value = v; onSet(v); };
      r.addEventListener('input', () => set(r.value)); n.addEventListener('change', () => set(n.value));
      l.appendChild(r); l.appendChild(n); grid.appendChild(l);
    };
    grid.appendChild(el('div', 'group', 'The game (from the next match)'));
    for (const [key, label, min, max, step] of V.numbers) row(NUM_LABEL[key] || label, nums[key] ?? V.defaults[key], min, max, step, (v) => { nums = { ...nums, [key]: v }; saveNums(nums); });
    grid.appendChild(el('div', 'group', 'Mouse and sound'));
    const saveShared = () => { const diff = {}; for (const k of Object.keys(DEFAULTS)) if (cfg[k] !== DEFAULTS[k]) diff[k] = cfg[k]; try { localStorage.setItem(STORAGE_KEY, JSON.stringify(diff)); } catch { /* */ } };
    row('Mouse travel across the table (counts; lower = faster)', cfg.mouseCountsPerWidth, 300, 20000, 50, (v) => { cfg.mouseCountsPerWidth = v; saveShared(); });
    row('Volume', cfg.volume, 0, 1, 0.01, (v) => { cfg.volume = v; saveShared(); });
    const b = el('div', 'buttons');
    const btn = (t, fn) => { const x = el('button', 'small', t); x.addEventListener('click', fn); b.appendChild(x); };
    btn('New match', () => { newGame(); buildPanel(); });
    btn('Default settings', () => { nums = { game: nums.game }; saveNums(nums); buildPanel(); });
    btn('Wipe the tally', () => { Object.assign(session, newSession()); saveTally(); });
    det.appendChild(b);
    panelEl.appendChild(det);
    panelEl.appendChild(el('div', 'foot', 'Best in Chrome, with a mouse. F shows the frame rate.'));
  }
  buildPanel();

  // frame times (F)
  const frameMs = new Float64Array(600), workMs = new Float64Array(600);
  let fi = 0, fCount = 0, showStats = false, statsAt = 0;
  window.addEventListener('keydown', (e) => { if (e.code === 'KeyF' && !e.repeat) { showStats = !showStats; statsEl.style.display = showStats ? 'block' : 'none'; } });
  function updateStats(now) {
    if (!showStats || now - statsAt < 250) return;
    statsAt = now;
    const n = Math.min(fCount, 600); if (!n) return;
    const f = Array.from(frameMs.slice(0, n)).sort((a, b) => a - b), w = Array.from(workMs.slice(0, n));
    const avg = f.reduce((a, b) => a + b, 0) / n, wAvg = w.reduce((a, b) => a + b, 0) / n;
    statsEl.textContent = `${(1000 / avg).toFixed(0)} fps   frame ${avg.toFixed(2)} ms\nworst 1% ${(f[Math.floor(n * 0.99)] || f[n - 1]).toFixed(2)} ms   max ${f[n - 1].toFixed(2)} ms\ngame work ${wAvg.toFixed(2)} ms/frame\npucks ${G.pucks.filter((p) => p.active).length}   raw mouse: ${rawMovement === true ? 'yes' : rawMovement === false ? 'no' : 'not confirmed'}`;
  }

  function showBanner() {
    if (G.match.phase === 'end') { if (results.shown()) banner.style.display = 'none'; else { banner.innerHTML = `${G.match.msg}<small>click for another</small>`; banner.style.display = 'block'; } }
    else if (G.match.phase === 'play' && G.match.outMsg) { banner.innerHTML = `${G.match.outMsg}<small>the line is the shot that did it · the rest at double speed · click for the next one</small>`; banner.style.display = 'block'; }
    else if (G.match.phase === 'play' && G.match.golden && G.t - G.match.endsAt < 2.6) { banner.innerHTML = `${GOLDEN_SAYS[0]}<small>${GOLDEN_SAYS[1]}</small>`; banner.style.display = 'block'; }
    else if (G.match.phase === 'play' && G.t < 2.5) { banner.innerHTML = G.shelf ? `${GAMES[1].name}<small>${GAMES[1].line}</small>` : GAMES[0].name; banner.style.display = 'block'; banner.style.opacity = String(Math.min(1, (2.5 - G.t) / 0.6)); return; }
    else banner.style.display = 'none';
    banner.style.opacity = '1';
  }

  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    let dt = (now - last) / 1000; last = now;
    if (dt > 0.05) dt = 0.05;
    const t0 = performance.now();
    let events = [];
    if (!paused) {
      applyMouse();
      const c = clampMallet(G, G.mallets[0], hand.x, hand.y); hand.x = c.x; hand.y = c.y; // a closing ring pushes the hand
      // once he's out, the rest plays out at double speed (a click skips to the next one)
      const fast = G.match.phase === 'play' && !G.players[0].alive ? 2 : 1;
      const wasEnd = G.match.phase === 'end';
      events = stepGame(G, dt, hand);
      if (fast > 1 && G.match.phase === 'play') events = events.concat(stepGame(G, dt, hand));
      countGoals(goals, events);
      if (!wasEnd && G.match.phase === 'end') { saveTally(); showResults(); }
      audio.voices(G, events);
      audio.play(events.map((e) => (e.type === 'bump' ? { ...e, type: 'rail' } : e.type === 'clack' ? { ...e, type: 'hit', strength: e.strength * 0.6 } : e)));
    }
    view.update(dt, paused, events);
    view.render();
    showBanner();
    frameMs[fi] = dt * 1000; workMs[fi] = performance.now() - t0; fi = (fi + 1) % 600; fCount++;
    updateStats(now);
  }

  if (!FILM) {
    dim.classList.remove('off'); panelEl.classList.remove('off'); requestAnimationFrame(frame);
    window.__play = { G: () => G, results, unpause: () => { paused = false; dim.classList.add('off'); panelEl.classList.add('off'); startGame(G); } }; // for the page tests
  }
  else {
    dim.classList.add('off');
    window.__film = {
      THREE, view: () => view, renderer, G: () => G, hand,
      // plays the royale out (no picture) and shows the results card, for stills
      toEnd(max = 60000) { for (let i = 0; i < max && G.match.phase !== 'end'; i++) countGoals(goals, stepGame(G, 1 / 60, hand)); view.update(1 / 60, false, []); if (G.match.phase === 'end') showResults(); return G.match.phase; },
      reset(seed = 1) { goals = newGoals(); results.hide(); G = createGame(V.id, cfg, { seed, numbers: nums, humanBot: true, session }); filmNames(G); if (view.dispose) view.dispose(); view = createArenaView(renderer, G, viewOpts()); resize(); startGame(G); },
      step(dt) { const ev = stepGame(G, dt, hand); view.update(dt, false, ev); return ev; },
      render() { view.render(); },
      resize,
    };
    window.__film.reset(Number(params.get('seed')) || 1);
    window.__film.render();
  }
}
