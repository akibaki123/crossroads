// Online play: Akiman and up to three friends at one table. His browser is the host (it runs the
// game, as offline); each friend's browser sends only its hand and draws what the host sends back
// (net/session.js). This file is the page around that: his lobby, a friend's join card, and the
// frame loop on each side. Every screen stands behind its own goal (arena-view.js, viewer).
//
// Kept from offline: one hand, moved by the mouse, drawn the same frame where it went (on a
// friend's screen their own mallet is theirs, never the host's copy of it). Not kept: pausing (Esc
// only frees the mouse; the game goes on), double speed after a knockout, a click skipping ahead.

import * as THREE from 'three';
import { makeConfig, STORAGE_KEY, DEFAULTS } from './config.js';
import { loadSaved } from './panel.js';
import { createGameFrom } from './variants/common.js';
import { VARIANTS, outMessage, endMessage, CAST } from './variants/crossroads.js';
import { clampMallet } from './arena.js';
import { createArenaView } from './arena-view.js';
import { createAudio } from './audio.js';
import { createHost, createGuest } from './net/session.js';
import { peerTransport, bcTransport } from './net/transports.js';

export const PUBLIC_URL = 'https://akibaki123.github.io/crossroads/';
const V = VARIANTS[0];
const NAME_KEY = 'game-review/air-hockey/online/name';
const NUM_KEY = 'game-review/air-hockey/crossroads'; // the game's settings, shared with offline play
const SEAT_WHERE = ['your seat', 'on your right', 'across', 'on your left'];
export const NUM_LABEL = { level: 'Bots: 0 easy, 1 normal, 2 hard, 3 brutal, 4 demigod', perPuck: 'Players per puck', matchSeconds: 'Match length (seconds)', golden: 'Level at the end: 1 play on until somebody leads, 0 a draw', tells: 'Bots\' eyes give away where they shoot (1 on, 0 off)' };
// the two games on this table (G.v.game)
export const GAMES = [
  { name: 'Crossroads', line: 'Score in their goals: +1. Let one in: -1.' },
  { name: 'Top Shelf', line: 'Hit a bottle and it flies to your shelf. Most bottles wins.' },
];
export const GOLDEN_SAYS = ['Level! Play on', 'the first to lead alone wins'];
// two buttons, one game each; `now` is the one that's on, `can` whether this screen may choose. Keys 1 and 2 do the same on the results card.
export function gamePicker(now, can, onPick, keys = false) {
  const box = document.createElement('div'); box.className = 'pick';
  GAMES.forEach((g, i) => {
    const b = document.createElement('button'); b.className = 'game' + (i === now ? ' on' : ''); b.disabled = !can && i !== now;
    const t = document.createElement('b'); t.textContent = (keys && can ? `${i + 1}  ` : '') + g.name; b.appendChild(t);
    const l = document.createElement('small'); l.textContent = g.line; b.appendChild(l);
    b.addEventListener('click', (e) => { e.stopPropagation(); if (can) onPick(i); }); box.appendChild(b);
  });
  return box;
}
export const GAME_CSS = `
  .pick { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin: 10px 0; }
  .pick .game { text-align: left; background: #2e211a; color: #d9c2a7; border: 2px solid #4a3326; border-radius: 10px; padding: 8px 10px; font: 13px/1.3 "Trebuchet MS", system-ui, sans-serif; cursor: pointer; }
  .pick .game b { display: block; color: inherit; font-size: 16px; } .pick .game small { font-size: 12px; }
  .pick .game.on { border-color: #f08a24; background: #3f2b1c; } .pick .game[disabled] { opacity: .5; cursor: default; }
  #results .said { margin: 10px 0 0; padding: 0; list-style: none; color: #ffd9b0; font-weight: 700; } #results .said li { padding: 2px 0; }
  #results .again { margin: 8px 0 0; color: #9fe08a; font-weight: 700; font-size: 14px; text-align: center; min-height: 18px; }
  #results { max-height: 96vh; overflow: auto; box-sizing: border-box; }
  @media (max-height: 820px) { #results { top: 50% !important; } #results .pick small, #results .any { display: none; } #results .pick .game { min-height: 0; padding: 7px 10px; text-align: center; } #results .said, #results .tally, #results .again { margin-top: 4px; } }
  @media (max-height: 700px) { #results .how { display: none; } #results .nm { transform: translateY(8px); } #results .r { padding-top: 2px; padding-bottom: 2px; } #results h2 { margin-bottom: 4px; } }
`;

// Online play needs WebRTC and the PeerJS server; a Claude page blocks both.
export function onlineBlockedHere() {
  const h = location.hostname || '';
  if (/^(localhost|127\.|\[?::1\]?$)/.test(h) || h.endsWith('github.io')) return false;
  return /claude|anthropic/i.test(h) || location.origin === 'null' || location.protocol === 'blob:' || location.protocol === 'data:' || typeof RTCPeerConnection === 'undefined';
}
const pageBase = () => location.origin + location.pathname;
function keepTestParams(u) { const p = new URLSearchParams(location.search); for (const k of ['net', 'delay']) if (p.has(k)) u.searchParams.set(k, p.get(k)); return u; }
export function hostUrl() { const u = keepTestParams(new URL(pageBase())); return u.href + (u.search ? '&' : '?') + 'host'; }
function joinUrl(id) { const u = new URL(pageBase()); u.searchParams.set('join', id); return keepTestParams(u).href; }
const load = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* this visit only */ } };

const CSS = `
  #panel .seats { display: grid; gap: 6px; margin: 4px 0 14px; }
  #panel .seat { display: grid; grid-template-columns: 14px 1fr auto; align-items: center; gap: 10px; padding: 7px 10px; background: #2e211a; border: 1px solid #4a3326; border-radius: 10px; }
  #panel .seat .dot { width: 14px; height: 14px; border-radius: 50%; }
  #panel .seat .who { color: #efe4d6; } #panel .seat .who b { color: #fff; } #panel .seat .where { color: #c9a988; font-size: 12px; margin-left: 6px; }
  #panel .seat.bot .who { color: #a89078; } #panel .seat.me { border-color: #f08a24; }
  #panel .seat .mv { display: flex; gap: 4px; }
  #panel .row { display: flex; gap: 8px; align-items: center; margin: 4px 0 10px; }
  #panel .row input[type=text] { flex: 1; min-width: 0; background: #120c09; color: #ffd9b0; border: 1px solid #6b4630; border-radius: 8px; padding: 8px 10px; font: 15px "Trebuchet MS", system-ui, sans-serif; }
  #panel .row input.link { font: 13px ui-monospace, monospace; }
  #panel .lab { color: #d9c2a7; font-size: 13px; font-weight: 700; margin-top: 6px; }
  #panel .err { color: #ff9a7a; margin: 6px 0 10px; } #panel .ok { color: #9fe08a; font-size: 13px; }
  #panel .wait { color: #f3d9bd; margin: 4px 0 12px; }
  #panel .go[disabled] { opacity: .45; cursor: default; transform: none; }
  #panel a.back { color: #c9a988; font-size: 13px; }
  #grab { position: fixed; left: 50%; top: 58%; transform: translate(-50%, -50%); color: #fff; font: 900 34px/1.2 "Trebuchet MS", system-ui, sans-serif; text-shadow: 0 3px 0 #b4501a, 0 2px 12px #000; background: rgba(28,19,15,.8); border: 2px solid #f08a24; border-radius: 16px; padding: 18px 28px; cursor: pointer; display: none; text-align: center; }
  #grab small { display: block; font: 700 15px "Trebuchet MS", system-ui, sans-serif; color: #f3d9bd; text-shadow: none; margin-top: 6px; }
  #panel .seat .ping { color: #9fe08a; font-size: 12px; margin-left: 6px; } #panel .seat .ping.slow { color: #ffcf6a; } #panel .seat .ping.bad { color: #ff8a6a; }
  #toast { position: fixed; left: 50%; bottom: 7%; transform: translateX(-50%); color: #fff; font: 800 17px "Trebuchet MS", system-ui, sans-serif; background: rgba(28,19,15,.85); border: 2px solid #6b4630; border-radius: 12px; padding: 8px 16px; display: none; pointer-events: none; }
`;

// The results card when a royale ends (online and solo): 1st to 4th in seat colours, goals, who
// knocked whom out, the table's tally of royales won, and the next-royale button (or the wait line).
const RESULTS_CSS = `
  #results { position: fixed; left: 50%; top: 54%; transform: translate(-50%, -50%); width: min(460px, 92vw); z-index: 20; display: none;
    background: rgba(28,19,15,.92); border: 2px solid #6b4630; border-radius: 16px; padding: 16px 18px; color: #efe4d6; font: 15px "Trebuchet MS", system-ui, sans-serif; }
  #results h2 { margin: 0 0 10px; font: 900 24px/1.1 "Trebuchet MS", system-ui, sans-serif; color: #fff; text-shadow: 0 2px 0 #b4501a; }
  #results .r { display: grid; grid-template-columns: 34px 1fr auto; gap: 8px; align-items: baseline; padding: 5px 0; border-top: 1px solid #3d2b20; }
  #results .pl { font-weight: 900; color: #f3d9bd; } #results .nm { font-weight: 800; } #results .gl { color: #f3d9bd; font-size: 13px; } #results .pts { font: 900 24px/1 "Trebuchet MS", system-ui, sans-serif; color: #fff; }
  #results .how { grid-column: 2 / 4; color: #c9a988; font-size: 13px; margin-top: -3px; }
  #results .tally { margin: 10px 0 2px; color: #d9c2a7; font-size: 13px; } #results .tally b { font-weight: 800; }
  #results .next { display: block; width: 100%; margin: 12px 0 0; padding: 13px; font: 900 21px/1 "Trebuchet MS", system-ui, sans-serif; color: #1a120e; background: #f08a24; border: 0; border-radius: 12px; cursor: pointer; }
  #results .next:hover { background: #ff9a35; }
  #results .wait { margin: 12px 0 0; color: #f3d9bd; text-align: center; font-weight: 700; }
  #results .sm { display: block; margin: 8px auto 0; background: none; border: 0; color: #c9a988; font-size: 13px; text-decoration: underline; cursor: pointer; }
`;
const PLACE = ['', '1st', '2nd', '3rd', '4th'];
// what happened, in words for whoever is reading (net/session.js storyFacts has the facts): at most two, and the crown
export function tellings(R, me) {
  const N = (i) => (i === me ? 'You' : R.names[i]), n = (i) => (i === me ? 'you' : R.names[i]), its = (i) => (i === me ? 'your' : R.names[i] + '\'s'), shelf = R.game === 1, out = [];
  for (const f of R.story || []) {
    if (out.length >= 2) break;
    if (f.k === 'golden' && f.by >= 0) out.push(`Level after the minute: ${n(f.by)} took it in extra time`);
    else if (f.k === 'comeback') out.push(shelf ? `${N(f.by)} won it from ${f.n <= 0 ? 'an empty shelf' : 'one last bottle'}` : `${N(f.by)} won it from ${f.n}`);
    else if (f.k === 'bully') out.push(shelf ? `${N(f.by)} took ${f.n} of ${its(f.on)} bottles` : `${N(f.by)} put ${f.n} past ${n(f.on)}`);
    else if (f.k === 'own') out.push(shelf ? `${N(f.by)} smashed ${f.n} of ${f.by === me ? 'your' : 'their'} own bottles` : `${f.n} own goals: ${n(f.by)}`);
    else if (f.k === 'bank') out.push(`${N(f.by)} got ${n(f.on)} off ${f.n} rails`);
    else if (f.k === 'hard') out.push(`Hardest shot: ${f.by === me ? 'yours' : its(f.by)}, on ${n(f.on)}`);
  }
  if (R.champ >= 0) out.push(R.champRun > 1 ? `${N(R.champ)} ${R.champ === me ? 'have' : 'has'} worn the crown ${R.champRun} matches running` : `${N(R.champ)} ${R.champ === me ? 'wear' : 'wears'} the crown now`);
  return out;
}
export function createResultsCard() {
  const st = document.createElement('style'); st.textContent = RESULTS_CSS + GAME_CSS; document.head.appendChild(st);
  const box = document.createElement('div'); box.id = 'results'; document.body.appendChild(box);
  const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  let more = null; // the part under the table that changes while the card is up (who's ready, what's next)
  return {
    el: box,
    refresh() { if (more) more(); },
    shown: () => box.style.display === 'block',
    hide() { box.style.display = 'none'; },
    // R: royaleResults(); me: this screen's seat; onNext: the button (null: waitText instead); onMenu: the small link
    show(R, { me = 0, onNext = null, waitText = '', onMenu = null, nextLabel = 'Again', live = null } = {}) {
      box.innerHTML = ''; more = null;
      const w = R.rows[0], shelf = R.game === 1;
      box.appendChild(mk('h2', null, R.tie ? 'A tie at the top' : w && w.seat === me ? 'You win!' : `${w ? w.name : 'Nobody'} wins`));
      for (const r of R.rows) {
        const row = mk('div', 'r');
        row.appendChild(mk('span', 'pl', PLACE[r.place] || '–'));
        const nm = mk('span', 'nm', r.name + (r.seat === me && r.name !== 'You' ? ' (you)' : '')); nm.style.color = r.color; row.appendChild(nm);
        row.appendChild(mk('span', 'pts', (r.points > 0 && !shelf ? '+' : '') + r.points));
        row.appendChild(mk('span', 'how', shelf ? `took ${r.scored} · lost ${r.conceded}` : `scored ${r.scored} · let in ${r.conceded}`));
        box.appendChild(row);
      }
      const said = tellings(R, me); if (said.length) { const u = mk('ul', 'said'); for (const l of said) u.appendChild(mk('li', null, l)); box.appendChild(u); }
      const t = mk('div', 'tally'); t.appendChild(document.createTextNode(`Won so far (${R.royales} played): `));
      R.names.forEach((n, i) => { if (i) t.appendChild(document.createTextNode(' · ')); const b = mk('b', null, `${n} ${R.wins[i] || 0}`); b.style.color = R.colors[i]; t.appendChild(b); });
      box.appendChild(t);
      // what's next: { pick, can, last, who, onPick, ready } from `live()`, drawn again whenever it changes
      if (live) { const hold = mk('div'); box.appendChild(hold); more = () => {
        const L = live(); hold.innerHTML = '';
        hold.appendChild(mk('div', 'gl', L.can ? (L.last ? 'You came last, so you pick the next game (keys 1 and 2)' : 'Next game (keys 1 and 2)') : `${L.who} picks the next game`));
        hold.appendChild(gamePicker(L.pick, L.can, L.onPick, true));
        if (L.ready !== undefined) hold.appendChild(mk('div', 'again', L.ready));
      }; more(); }
      if (onNext) { const b = mk('button', 'next', nextLabel); b.addEventListener('click', (e) => { e.stopPropagation(); onNext(); }); box.appendChild(b); box.appendChild(mk('div', 'gl any', 'or click anywhere')).style.textAlign = 'center'; if (waitText) box.appendChild(mk('div', 'wait', waitText)); }
      else box.appendChild(mk('div', 'wait', waitText));
      if (onMenu) { const m = mk('button', 'sm', 'Table and settings'); m.addEventListener('click', (e) => { e.stopPropagation(); onMenu(); }); box.appendChild(m); }
      box.style.display = 'block';
    },
  };
}

export async function runOnline({ params, canvas, dim, panelEl, note, statsEl, banner }) {
  const css = document.createElement('style'); css.textContent = CSS; document.head.appendChild(css);
  const grab = document.createElement('div'); grab.id = 'grab'; document.body.appendChild(grab);
  const toast = document.createElement('div'); toast.id = 'toast'; document.body.appendChild(toast);
  const net = params.get('net') === 'bc' ? bcTransport({ delayMs: Math.max(0, Number(params.get('delay')) || 0) }) : peerTransport();
  const localCfg = makeConfig(loadSaved()); // this browser's mouse and sound
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const audio = createAudio(localCfg);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  // ---- the hand: raw mouse under pointer lock, turned into the table's frame from this seat
  const input = { locked: false, pendX: 0, pendY: 0, raw: null, onMove: null };
  canvas.addEventListener('mousemove', (e) => { if (input.locked) { input.pendX += e.movementX; input.pendY += e.movementY; if (input.onMove) input.onMove(); } });
  async function lock() {
    audio.start();
    try {
      const r = canvas.requestPointerLock({ unadjustedMovement: true });
      if (r && typeof r.then === 'function') { await r; input.raw = true; } else input.raw = null;
    } catch (err) {
      if (err && err.name === 'NotSupportedError') { input.raw = false; try { const r2 = canvas.requestPointerLock(); if (r2 && r2.then) await r2; } catch { /* stays free */ } }
    }
    note.style.display = input.raw === false ? 'block' : 'none';
    if (input.raw === false) note.textContent = 'This browser can\'t give raw mouse movement; Chrome can.';
  }
  // moves the hand by what the mouse did since last time: right is right and forward is toward the
  // middle, from this seat (seat k is seat 0 turned k quarter turns)
  function moveHand(G, seat, hand) {
    if (input.pendX === 0 && input.pendY === 0) return false;
    const k = localCfg.tableWidth / localCfg.mouseCountsPerWidth, vx = input.pendX * k, vy = -input.pendY * k;
    const a = G.players[seat].ang + Math.PI / 2, c = Math.cos(a), s = Math.sin(a);
    const q = clampMallet(G, G.mallets[seat], hand.x + vx * c - vy * s, hand.y + vx * s + vy * c);
    hand.x = q.x; hand.y = q.y; input.pendX = input.pendY = 0;
    return true;
  }
  const mapSounds = (events) => events.map((e) => (e.type === 'bump' ? { ...e, type: 'rail' } : e.type === 'clack' ? { ...e, type: 'hit', strength: e.strength * 0.6 } : e));

  // ---- settings rows (the menu's style)
  function settingsRows(parent, { game, onGame }) {
    const grid = el('div', 'grid'); parent.appendChild(grid);
    const row = (label, value, min, max, step, onSet) => {
      const l = el('label'); l.appendChild(el('span', null, label));
      const r = el('input'); r.type = 'range'; r.min = min; r.max = max; r.step = step; r.value = value;
      const n = el('input'); n.type = 'number'; n.min = min; n.max = max; n.step = step; n.value = value;
      const set = (v) => { v = Math.max(min, Math.min(max, Number(v))); if (!Number.isFinite(v)) return; r.value = v; n.value = v; onSet(v); };
      r.addEventListener('input', () => set(r.value)); n.addEventListener('change', () => set(n.value));
      l.appendChild(r); l.appendChild(n); grid.appendChild(l);
    };
    if (game) {
      grid.appendChild(el('div', 'group', 'The game, for everyone (from the next match)'));
      for (const [key, label, min, max, step] of V.numbers) row(NUM_LABEL[key] || label, game[key] ?? V.defaults[key], min, max, step, (v) => onGame(key, v));
    }
    grid.appendChild(el('div', 'group', 'Your mouse and sound'));
    const saveShared = () => { const diff = {}; for (const k of Object.keys(DEFAULTS)) if (localCfg[k] !== DEFAULTS[k]) diff[k] = localCfg[k]; try { localStorage.setItem(STORAGE_KEY, JSON.stringify(diff)); } catch { /* */ } };
    row('Mouse travel across the table (counts; lower = faster)', localCfg.mouseCountsPerWidth, 300, 20000, 50, (v) => { localCfg.mouseCountsPerWidth = v; saveShared(); });
    row('Volume', localCfg.volume, 0, 1, 0.01, (v) => { localCfg.volume = v; saveShared(); });
  }
  function seatList(parent, seats, me, { colors, mover } = {}) {
    const box = el('div', 'seats');
    seats.forEach((s, i) => {
      const r = el('div', 'seat' + (s.kind === 'bot' ? ' bot' : '') + (i === me ? ' me' : ''));
      const d = el('span', 'dot'); d.style.background = colors[i]; r.appendChild(d);
      const w = el('span', 'who');
      if (s.kind === 'bot') w.appendChild(document.createTextNode(`bot (${s.name})`));
      else { w.appendChild(el('b', null, s.name)); if (i === me) w.appendChild(document.createTextNode(' (you)')); }
      w.appendChild(el('span', 'where', i === 0 ? 'host' : `seat ${i}${me === 0 ? ' · ' + SEAT_WHERE[i] : ''}`));
      if (s.kind === 'friend') { const ms = s.ping; w.appendChild(el('span', 'ping' + (ms > 150 ? ' bad' : ms > 80 ? ' slow' : ''), ms >= 0 ? `${Math.round(ms)} ms` : '… ms')).title = 'Round trip to the host'; }
      r.appendChild(w);
      const mv = el('span', 'mv');
      if (mover && s.kind === 'friend') {
        for (const [t, to] of [['▲', i - 1], ['▼', i + 1]]) { if (to < 1 || to > 3) continue; const b = el('button', 'small', t); b.title = `Move to seat ${to}`; b.addEventListener('click', () => mover(i, to)); mv.appendChild(b); }
      }
      r.appendChild(mv);
      box.appendChild(r);
    });
    parent.appendChild(box);
  }
  let toastUntil = 0;
  function showToast(text) { toast.textContent = text; toast.style.display = 'block'; toastUntil = performance.now() + 4500; }

  // ---- frame times (F)
  const frameMs = new Float64Array(600), workMs = new Float64Array(600);
  let fi = 0, fCount = 0, showStats = false, statsAt = 0;
  window.addEventListener('keydown', (e) => { if (e.code === 'KeyF' && !e.repeat) { showStats = !showStats; statsEl.style.display = showStats ? 'block' : 'none'; } });
  function stats(now, extra) {
    if (!showStats || now - statsAt < 250) return;
    statsAt = now;
    const n = Math.min(fCount, 600); if (!n) return;
    const f = Array.from(frameMs.slice(0, n)).sort((a, b) => a - b), w = Array.from(workMs.slice(0, n));
    const avg = f.reduce((a, b) => a + b, 0) / n, wAvg = w.reduce((a, b) => a + b, 0) / n;
    statsEl.textContent = `${(1000 / avg).toFixed(0)} fps   frame ${avg.toFixed(2)} ms\nworst 1% ${(f[Math.floor(n * 0.99)] || f[n - 1]).toFixed(2)} ms\ngame work ${wAvg.toFixed(2)} ms/frame\n${extra()}\nraw mouse: ${input.raw === true ? 'yes' : input.raw === false ? 'no' : 'not confirmed'}`;
  }
  function setBanner(text, small, opacity = 1) {
    if (!text) { banner.style.display = 'none'; return; }
    banner.innerHTML = ''; banner.appendChild(document.createTextNode(text));
    if (small) banner.appendChild(el('small', null, small));
    banner.style.display = 'block'; banner.style.opacity = String(opacity);
  }

  // level when the minute is up: said once, for as long as it takes to read
  function goldenBanner(G) {
    if (!G.match.golden || G.match.phase !== 'play') return false;
    if (G.t - G.match.endsAt < 2.6) setBanner(GOLDEN_SAYS[0], GOLDEN_SAYS[1]); else setBanner(null);
    return true;
  }

  if (params.has('join')) return runFriend(String(params.get('join') || ''));
  return runHost();

  // =============================================================================================
  // Akiman's side: the lobby, then the game (his screen is seat 0's, as offline)
  async function runHost() {
    const gameCfg = makeConfig(loadSaved());
    let nums = { ...(load(NUM_KEY, {}) || {}), game: 0 };
    let myName = load(NAME_KEY, 'Akiman') || 'Akiman';
    const makeGame = (o) => createGameFrom(V, gameCfg, o);
    const H = createHost({ name: myName, cfg: gameCfg, numbers: nums, makeGame, now: () => performance.now() });
    let G = makeGame({ seed: 7, numbers: nums, names: [myName] }); // the table behind the lobby, before the first royale
    let view = createArenaView(renderer, G, { viewer: 0, tags: true });
    const hand = { x: G.mallets[0].x, y: G.mallets[0].y };
    function resize() { const w = window.innerWidth, h = window.innerHeight; renderer.setSize(w, h, false); view.setSize(w, h); }
    window.addEventListener('resize', resize); resize();

    let table = null, linkUrl = '', linkErr = '', signal = '';
    net.host({ onLink: (L) => H.addLink(L), onStatus: (s) => { signal = s === 'signal-lost' ? 'Lost the matchmaking server for a moment: friends already in keep playing; new ones can join once it\'s back.' : s === 'open' ? '' : signal; refresh(); } })
      .then((t) => { table = t; linkUrl = joinUrl(t.id); refresh(); })
      .catch((e) => { linkErr = plainHostError(e); refresh(); });
    window.addEventListener('pagehide', () => { H.close(); if (table) table.close(); });
    document.addEventListener('visibilitychange', () => H.setAway(document.hidden));

    // the lobby card (also what Esc shows during a royale: the game goes on behind it)
    let seatsBox = null, gameBox = null, linkBox = null, goBtn = null, waitBox = null, setOpen = false;
    function buildPanel() {
      panelEl.innerHTML = '';
      panelEl.appendChild(el('h1', null, 'Crossroads'));
      panelEl.appendChild(el('div', 'sub', 'Play with friends: you and up to three more at one table.'));
      panelEl.appendChild(el('div', 'lab', 'Your name'));
      const nr = el('div', 'row'), ni = el('input'); ni.type = 'text'; ni.maxLength = 16; ni.value = myName;
      ni.addEventListener('input', () => { myName = ni.value.trim() || 'Akiman'; save(NAME_KEY, myName); H.setName(myName); });
      nr.appendChild(ni); panelEl.appendChild(nr);
      linkBox = el('div'); panelEl.appendChild(linkBox);
      panelEl.appendChild(el('div', 'lab', 'The table'));
      seatsBox = el('div'); panelEl.appendChild(seatsBox);
      gameBox = el('div'); panelEl.appendChild(gameBox);
      waitBox = el('div', 'wait'); panelEl.appendChild(waitBox);
      goBtn = el('button', 'go', 'Start');
      goBtn.addEventListener('click', () => { if (H.G && H.G.match.phase === 'play') { lock(); return; } startRoyale(); lock(); });
      panelEl.appendChild(goBtn);
      const det = el('details'); det.open = setOpen; det.addEventListener('toggle', () => { setOpen = det.open; });
      det.appendChild(el('summary', null, 'Settings'));
      settingsRows(det, { game: nums, onGame: (k, v) => { nums = { ...nums, [k]: v }; save(NUM_KEY, nums); H.setNumbers(nums); } });
      panelEl.appendChild(det);
      const foot = el('div', 'foot');
      const back = el('a', 'back', 'Back to playing with bots'); back.href = pageBase(); foot.appendChild(back);
      foot.appendChild(document.createTextNode(' · Esc frees your mouse (the game goes on) · F shows the frame rate'));
      panelEl.appendChild(foot);
      refresh();
    }
    function refresh() {
      if (!seatsBox) return;
      linkBox.innerHTML = '';
      if (linkErr) linkBox.appendChild(el('div', 'err', linkErr));
      else {
        linkBox.appendChild(el('div', 'lab', 'Send your friends this link'));
        const r = el('div', 'row'), li = el('input'); li.type = 'text'; li.className = 'link'; li.readOnly = true; li.value = linkUrl || 'Getting a link…';
        const cp = el('button', 'small', 'Copy'); cp.disabled = !linkUrl;
        const okNote = el('span', 'ok');
        cp.addEventListener('click', async () => {
          let ok = false;
          try { await navigator.clipboard.writeText(linkUrl); ok = true; } catch { li.select(); try { ok = document.execCommand('copy'); } catch { ok = false; } }
          okNote.textContent = ok ? 'Copied' : 'Select it and copy';
        });
        r.appendChild(li); r.appendChild(cp); r.appendChild(okNote); linkBox.appendChild(r);
        if (signal) linkBox.appendChild(el('div', 'err', signal));
      }
      seatsBox.innerHTML = '';
      const inRoyale = H.G && H.G.match.phase === 'play';
      seatList(seatsBox, H.lobby(), 0, { colors: G.players.map((p) => p.color), mover: inRoyale ? null : (a, b) => H.move(a, b) });
      const w = H.waiting();
      waitBox.textContent = w.length ? `Waiting for a seat: ${w.join(', ')}` : inRoyale ? '' : 'Empty seats are played by bots. Friends can come in at any moment, in the middle of a match too.';
      gameBox.innerHTML = ''; if (!inRoyale) gameBox.appendChild(gamePicker(H.pick, true, (g) => H.setPick(g)));
      goBtn.textContent = inRoyale ? 'Back to the table' : H.G ? 'Start the next match' : 'Start';
    }
    let results = null;
    H.onChange = () => { refresh(); if (results) results.refresh(); };
    buildPanel();
    setInterval(() => { H.ping(); if (seatsBox && !panelEl.classList.contains('off')) { seatsBox.innerHTML = ''; const inR = H.G && H.G.match.phase === 'play'; seatList(seatsBox, H.lobby(), 0, { colors: G.players.map((p) => p.color), mover: inR ? null : (a, b) => H.move(a, b) }); const w = H.waiting(); if (w.length) waitBox.textContent = `Waiting for a seat: ${w.join(', ')}`; } }, 1000);
    const nextUp = () => {
      const p = H.pickerSeat(), ready = H.readySeats().map((s) => H.seats[s].name), n = H.friends.filter((f) => f.seat > 0).length;
      return { pick: H.pick, can: p === 0, last: !!H.results && H.results.picker === 0, who: H.seats[p] ? `${H.seats[p].name} came last and` : '', onPick: (g) => H.choose(0, g), ready: !n ? '' : H.allReady() ? 'Everybody wants another one: it\'s on you' : ready.length ? `${ready.join(', ')} ${ready.length > 1 ? 'want' : 'wants'} another one` : '' };
    };
    results = createResultsCard();
    window.addEventListener('keydown', (e) => { if (results.shown() && !e.repeat && (e.code === 'Digit1' || e.code === 'Digit2')) H.choose(0, e.code === 'Digit2' ? 1 : 0); });
    const showResults = () => { if (!H.results) return; results.show(H.results, { me: 0, live: nextUp, onNext: () => { startRoyale(); lock(); }, onMenu: () => { results.hide(); document.exitPointerLock(); dim.classList.remove('off'); panelEl.classList.remove('off'); refresh(); } }); panelEl.classList.add('off'); };
    dim.classList.remove('off'); panelEl.classList.remove('off');

    document.addEventListener('pointerlockchange', () => {
      input.locked = document.pointerLockElement === canvas;
      if (input.locked) input.pendX = input.pendY = 0;
      dim.classList.toggle('off', input.locked); panelEl.classList.toggle('off', input.locked || results.shown());
      if (!input.locked) refresh();
    });
    for (const e of [dim, canvas]) e.addEventListener('click', () => { if (!input.locked && H.G && H.G.match.phase === 'play') lock(); });
    canvas.addEventListener('mousedown', () => { if (input.locked && H.G && H.G.match.phase === 'end' && H.G.t - H.G.match.endAt > 0.8) startRoyale(); });
    dim.style.background = 'rgba(10, 6, 4, 0.35)'; // the game goes on behind the card

    function startRoyale() {
      H.setNumbers(nums);
      if (!H.start()) return;
      G = H.G;
      view.dispose(); view = createArenaView(renderer, G, { viewer: 0, tags: true }); resize();
      hand.x = G.mallets[0].x; hand.y = G.mallets[0].y;
      results.hide();
      refresh();
    }

    let last = performance.now();
    function frame(now) {
      requestAnimationFrame(frame);
      let dt = Math.max(0, (now - last) / 1000); last = now; if (dt > 0.05) dt = 0.05;
      const t0 = performance.now();
      let events = [];
      if (H.G && H.G === G) {
        if (input.locked) moveHand(G, 0, hand);
        const c = clampMallet(G, G.mallets[0], hand.x, hand.y); hand.x = c.x; hand.y = c.y; // a closing table pushes the hand
        const wasEnd = G.match.phase === 'end';
        events = H.step(dt, hand);
        if (!wasEnd && G.match.phase === 'end') { refresh(); showResults(); }
        audio.voices(G, events, 0); audio.play(mapSounds(events));
      }
      view.update(dt, false, events);
      view.render();
      // what his screen says
      if (!H.G) setBanner(null);
      else if (G.match.phase === 'end') setBanner(results.shown() ? null : endMessage(G, 0), 'click for the next match');
      else if (!G.players[0].alive) setBanner(outMessage(G, 0), 'the line is the shot that did it · watching the rest');
      else if (goldenBanner(G)) { /* said */ }
      else if (G.t < 2.5) setBanner(GAMES[G.shelf ? 1 : 0].name, G.shelf ? GAMES[1].line : null, Math.min(1, (2.5 - G.t) / 0.6));
      else setBanner(null);
      while (H.notes.length) showToast(H.notes.shift().text);
      if (toastUntil && now > toastUntil) { toast.style.display = 'none'; toastUntil = 0; }
      frameMs[fi] = dt * 1000; workMs[fi] = performance.now() - t0; fi = (fi + 1) % 600; fCount++;
      stats(now, () => `friends ${H.friends.filter((f) => f.seat > 0).length} · sending ${H.sendFrames ? (H.sendMs * 1000 / H.sendFrames).toFixed(0) : 0} µs/frame`);
    }
    requestAnimationFrame(frame);
    // for the tests
    window.__online = { role: "host", H: () => H, G: () => G, view: () => view, hand, input, startRoyale, link: () => linkUrl, showResults };
  }

  // =============================================================================================
  // A friend's side: the join card, then the game from their own seat
  async function runFriend(id) {
    let myName = load(NAME_KEY, '') || '';
    let S = null, G = null, view = null, me = -1, previewSeat = -1, results = null;
    const hand = { x: 0, y: 0 };
    function resize() { const w = window.innerWidth, h = window.innerHeight; renderer.setSize(w, h, false); if (view) view.setSize(w, h); }
    window.addEventListener('resize', resize);
    // the room behind the card, from where they'll sit (seat 0's view until they have a seat)
    function preview(seat) {
      if (previewSeat === seat && view) return;
      previewSeat = seat;
      if (view) view.dispose();
      G = createGameFrom(V, makeConfig(), { seed: 7 });
      view = createArenaView(renderer, G, { viewer: seat, tags: false }); resize();
    }
    preview(0);
    dim.classList.remove('off'); panelEl.classList.remove('off');
    dim.style.background = 'rgba(10, 6, 4, 0.35)';

    let stage = 'connecting', failText = '';
    const hostName = () => (S && ((S.lobby && S.lobby.host) || (S.welcome && S.welcome.host))) || 'the host';
    function card() {
      panelEl.innerHTML = '';
      panelEl.appendChild(el('h1', null, 'Crossroads'));
      if (stage === 'connecting') { panelEl.appendChild(el('div', 'sub', 'Air hockey for four.')); panelEl.appendChild(el('div', 'wait', 'Connecting to the table…')); return; }
      if (stage === 'failed') {
        panelEl.appendChild(el('div', 'sub', 'Air hockey for four.'));
        panelEl.appendChild(el('div', 'err', failText));
        const again = el('button', 'go', 'Try again'); again.addEventListener('click', () => location.reload()); panelEl.appendChild(again);
        const back = el('a', 'back', 'Play with bots instead'); back.href = pageBase(); panelEl.appendChild(back);
        return;
      }
      panelEl.appendChild(el('div', 'sub', `${hostName()}'s table`));
      if (S.old) {
        panelEl.appendChild(el('div', 'wait', `Your page and the host's are different versions of the game. Reload this page; if it still says this, the host has to reload theirs and send the link again.`));
        const again = el('button', 'go', 'Reload'); again.addEventListener('click', () => location.reload()); panelEl.appendChild(again);
        return;
      }
      if (S.full || (S.welcome && S.welcome.full && stage === 'card')) {
        panelEl.appendChild(el('div', 'wait', `The table is full: ${hostName()} and three friends are playing. Try again when a seat frees up.`));
        const again = el('button', 'go', 'Try again'); again.addEventListener('click', () => location.reload()); panelEl.appendChild(again);
        return;
      }
      if (stage === 'card') {
        panelEl.appendChild(el('div', 'lab', 'Your name'));
        const r = el('div', 'row'), ni = el('input'); ni.type = 'text'; ni.maxLength = 16; ni.value = myName; ni.placeholder = 'Your name';
        r.appendChild(ni); panelEl.appendChild(r);
        if (S.welcome && S.welcome.playing) panelEl.appendChild(el('div', 'wait', S.welcome.rejoin ? 'A match is on right now. Dropped out of it? Join under the same name and you get your seat back.' : 'A match is on right now: join, and you take over from a bot on the spot.'));
        const join = el('button', 'go', 'Join');
        const doJoin = () => { myName = ni.value.trim().slice(0, 16) || 'Friend'; save(NAME_KEY, myName); S.name = myName; S.join(); stage = 'lobby'; audio.start(); card(); };
        join.addEventListener('click', doJoin); ni.addEventListener('keydown', (e) => { if (e.key === 'Enter') doJoin(); });
        panelEl.appendChild(join);
        setTimeout(() => { if (!myName) ni.focus(); }, 0);
        return;
      }
      // the lobby: waiting for the host to start (or, between royales, for the next one)
      const L = S.lobby;
      if (!L) { panelEl.appendChild(el('div', 'wait', 'Joining…')); return; }
      if (L.you > 0) panelEl.appendChild(el('div', 'wait', S.G && S.G.match.phase === 'end' ? `Waiting for ${hostName()} to start the next match.` : `You're in, at seat ${L.you}. Waiting for ${hostName()} to start.`));
      else panelEl.appendChild(el('div', 'wait', L.playing ? `A match is on: you get a seat when one is free.` : `Waiting for a seat…`));
      if (!L.playing) panelEl.appendChild(el('div', 'lab', `Next game: ${GAMES[L.pick || 0].name}`));
      seatList(panelEl, L.seats, L.you, { colors: ['#2f6fe0', '#d9363e', '#f08a24', '#d8b21c'] });
      if (S.G && S.G.match.phase === 'play') { const b = el('button', 'go', 'Back to the table'); b.addEventListener('click', () => lock()); panelEl.appendChild(b); }
      const det = el('details'); det.appendChild(el('summary', null, 'Mouse and sound')); settingsRows(det, {}); panelEl.appendChild(det);
      const foot = el('div', 'foot'); const leave = el('a', 'back', 'Leave the table'); leave.href = pageBase(); leave.addEventListener('click', () => S.leave()); foot.appendChild(leave);
      foot.appendChild(document.createTextNode(' · Esc frees your mouse (the game goes on) · F shows the frame rate')); panelEl.appendChild(foot);
    }
    card();

    let link;
    try { link = await net.join(id); }
    catch (e) { stage = 'failed'; failText = plainJoinError(e); card(); loop(); return; }
    S = createGuest({
      link, name: myName || 'Friend', now: () => performance.now(),
      makeGame: (m) => createGameFrom(V, makeConfig(m.cfg), { seed: m.seed, numbers: m.numbers, humans: m.humans, names: m.names }),
    });
    window.addEventListener('pagehide', () => S.leave());
    stage = 'card'; card();
    S.onLobby = (L) => { if (L && L.you > 0 && !S.G) preview(L.you); if (stage !== 'game' || !input.locked) card(); if (results) results.refresh(); };
    S.onNote = (t) => showToast(t);
    results = createResultsCard();
    let mineAgain = false;
    const sayAgain = () => { if (mineAgain || !S.results) return; mineAgain = true; S.again(); results.refresh(); };
    const nextUp = () => {
      const L = S.lobby || {}, R = S.results || {}, seats = L.seats || [], p = seats[R.picker] && seats[R.picker].kind !== 'bot' ? R.picker : 0; // a bot came last: the host picks
      const ready = (L.again || []).map((s) => (s === me ? 'you' : seats[s] ? seats[s].name : '')).filter(Boolean);
      return { pick: L.pick || 0, can: p === me, last: true, who: (seats[p] ? seats[p].name : hostName()) + (p === R.picker ? ' came last and' : ''), onPick: (g) => S.pick(g), ready: ready.length ? `Another one: ${ready.join(', ')}` : '' };
    };
    window.addEventListener('keydown', (e) => { if (S.results && results.shown() && !e.repeat && (e.code === 'Digit1' || e.code === 'Digit2')) S.pick(e.code === 'Digit2' ? 1 : 0); }); // (the host only takes it from whoever may pick)
    canvas.addEventListener('mousedown', () => { if (input.locked && results.shown()) sayAgain(); });
    S.onResults = (R) => { mineAgain = false; results.show(R, { me, live: nextUp, nextLabel: 'Again!', onNext: sayAgain, waitText: `${hostName()} starts it`, onMenu: () => { results.hide(); document.exitPointerLock(); card(); dim.classList.remove('off'); panelEl.classList.remove('off'); } }); panelEl.classList.add('off'); };
    S.onStart = (g) => {
      G = g; me = S.me; stage = 'game';
      if (view) view.dispose();
      view = createArenaView(renderer, G, { viewer: me, tags: true }); resize();
      hand.x = G.mallets[me].x; hand.y = G.mallets[me].y; // their mallet waits at its spot until they grab it
      results.hide();
      if (!input.locked) { dim.classList.add('off'); panelEl.classList.add('off'); }
    };
    let lastSent = 0;
    input.onMove = () => { // sent as the mouse moves (not only once a frame): their hit gets to the host sooner
      if (!S.G || me < 1 || !G.players[me].alive) return;
      if (moveHand(G, me, hand)) { G.mallets[me].x = hand.x; G.mallets[me].y = hand.y; const t = performance.now(); if (t - lastSent > 4) { S.sendHand(hand.x, hand.y); lastSent = t; } }
    };
    document.addEventListener('pointerlockchange', () => {
      input.locked = document.pointerLockElement === canvas;
      if (input.locked) { input.pendX = input.pendY = 0; dim.classList.add('off'); panelEl.classList.add('off'); }
      else if (stage === 'game') { card(); dim.classList.remove('off'); panelEl.classList.toggle('off', results.shown()); }
    });
    grab.addEventListener('click', () => lock());
    for (const e of [dim, canvas]) e.addEventListener('click', () => { if (!input.locked && S.G && S.G.match.phase === 'play' && panelEl.classList.contains('off')) lock(); });
    loop();
    window.__online = { role: "friend", S: () => S, G: () => G, view: () => view, hand, input, me: () => me, results };

    function loop() {
      let last = performance.now();
      function frame(now) {
        requestAnimationFrame(frame);
        const last0 = last;
        let dt = Math.max(0, (now - last) / 1000); last = now; if (dt > 0.05) dt = 0.05;
        const t0 = performance.now();
        let events = [];
        if (S && S.G && G === S.G) {
          const mine = G.mallets[me];
          if (G.players[me].alive) {
            if (input.locked) moveHand(G, me, hand);
            const c = clampMallet(G, mine, hand.x, hand.y); hand.x = c.x; hand.y = c.y;
            mine.x = hand.x; mine.y = hand.y; // their mallet, where their hand is, this frame
            S.sendHand(hand.x, hand.y); lastSent = now;
          }
          S.look(dt); // the pucks where they will be when this hand gets to the host
          events = S.takeEvents();
          if (now - last0 > 250) events = []; // back from a hidden tab: what happened meanwhile isn't replayed as a burst of sound
          audio.voices(G, events, me); audio.play(mapSounds(events));
        }
        if (view) { view.update(dt, false, events); view.render(); }
        // what their screen says
        grab.style.display = 'none';
        if (!S || !S.G) setBanner(null);
        else if (S.closed) setBanner(`${hostName()}'s table closed`, 'the connection to it is gone · reload the link to try again');
        else if (S.away) setBanner(`${hostName()} tabbed out`, 'the game waits until they come back');
        else if (results.shown()) setBanner(null);
        else if (G.match.phase === 'play' && S.lastStateAt > 0 && now - S.lastStateAt > 1200) setBanner(`Waiting for ${hostName()}'s game…`, `nothing from it for ${((now - S.lastStateAt) / 1000).toFixed(0)} s`);
        else if (G.match.phase === 'end') setBanner(results.shown() ? null : endMessage(G, me), `waiting for ${hostName()} to start the next match`);
        else if (!G.players[me].alive) setBanner(outMessage(G, me), 'the line is the shot that did it · watching the rest');
        else if (goldenBanner(G)) { /* said */ }
      else if (G.t < 2.5) setBanner(GAMES[G.shelf ? 1 : 0].name, G.shelf ? GAMES[1].line : null, Math.min(1, (2.5 - G.t) / 0.6));
        else setBanner(null);
        if (S && S.G && G.match.phase === 'play' && G.players[me].alive && !input.locked && panelEl.classList.contains('off') && !results.shown()) {
          grab.innerHTML = ''; grab.appendChild(document.createTextNode('Click to grab your hand')); grab.appendChild(el('small', null, 'your mouse moves your mallet · Esc lets go'));
          grab.style.display = 'block';
        }
        if (toastUntil && now > toastUntil) { toast.style.display = 'none'; toastUntil = 0; }
        frameMs[fi] = dt * 1000; workMs[fi] = performance.now() - t0; fi = (fi + 1) % 600; fCount++;
        stats(now, () => (S ? `round trip ${S.rtt >= 0 ? S.rtt.toFixed(0) + ' ms' : '–'} · last state ${S.lastStateAt > 0 ? (now - S.lastStateAt).toFixed(0) + ' ms ago' : '–'}` : 'not connected'));
      }
      requestAnimationFrame(frame);
    }
  }
}

function plainHostError(e) {
  const t = e && e.type;
  if (t === 'browser-incompatible') return 'This browser can\'t do online play (no WebRTC). Chrome can.';
  if (t === 'network' || t === 'server-error' || t === 'socket-error' || t === 'socket-closed') return 'Can\'t reach the matchmaking server (0.peerjs.com) right now, so there\'s no link to send. Check the internet connection and reload; if it keeps failing, the free server may be down for a while.';
  return `Couldn't open the table (${t || (e && e.message) || 'unknown error'}). Reload to try again.`;
}
function plainJoinError(e) {
  const m = e && e.message;
  if (m === 'gone') return 'That table isn\'t open any more: the host closed the page, or the link is from an old session. Ask for a fresh link.';
  if (m === 'signal') return 'Can\'t reach the matchmaking server (0.peerjs.com) right now. Check your internet connection and try again.';
  if (m === 'browser') return 'This browser can\'t do online play (no WebRTC). Chrome works.';
  if (m === 'timeout' || m === 'ice' || m === 'webrtc') return 'Couldn\'t connect to the host\'s computer. Some home or work networks block direct connections between browsers, and the free relay that gets round that didn\'t answer. Try again; if it keeps failing, try another network (a phone hotspot is a quick test).';
  return `Couldn't join (${m || 'unknown error'}). Try again.`;
}
