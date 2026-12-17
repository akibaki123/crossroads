// Mau Mau's page: the menu, the HUD (the buttons, the symbol picker, the taunt keys, what you owe),
// the game loop (solo, host, friend, film) and the glue between the engine and the picture.
// The picture is src/view/index.js (the 3D table) or, with ?plain or when it cannot load,
// src/plain-view.js; both have the face written in CONTRACT.md.
import * as E from './engine.js';
import { createBots, CAST_IDS } from './bots.js';
import { createRunner, createHost, createGuest, tableOf } from './net/session.js';
import { peerTransport, bcTransport } from './net/transports.js';
import { createSoundDirector } from './sound-director.js';
import { createMenu } from './menu.js';

export const PUBLIC_URL = 'https://akibaki123.github.io/crossroads/mau-mau/';
const KEY = 'game-review/mau-mau/settings';
const params = new URLSearchParams(location.search);
const PLAIN = params.has('plain'), FILM = params.has('film');
const $ = (id) => document.getElementById(id);
const canvas = $('game'), hud = $('hud'), menu = $('menu');
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const save = (o) => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch { /* this visit only */ } };
const settings = { uletanje: true, scoring: 'wins', target: 300, seats: 4, cast: 'zoki', name: '', muted: false, volume: 0.6, ...load() };
const realNow = () => performance.now() / 1000;

// ---------------------------------------------------------------------------------------------
// the picture
let viewMod = null, view = null, viewNote = '', sound = null;
async function loadView() {
  if (!PLAIN) {
    try { viewMod = await import('./view/index.js'); } catch (err) { viewNote = 'The 3D table did not load (' + (err && err.message ? err.message.slice(0, 80) : 'error') + '): this is the plain table.'; console.warn(err); }
  }
  if (!viewMod) viewMod = await import('./plain-view.js');
  // optional extras for the picture: what people say and the sound
  let lines = null, audio = null;
  try { lines = await import('./lines.js'); } catch { /* not there */ }
  try { const a = await import('./audio.js'); audio = a.createAudio(); } catch { /* not there */ }
  view = viewMod.createView(canvas, { onIntent: (i) => sendIntent(i), lines, audio, film: FILM });
  view.audio = audio;
  window.addEventListener('resize', () => view.resize && view.resize());
  // the sound: the events played through audio.js (sound-director.js), unlocked by every click or key
  sound = createSoundDirector({ audio, me: () => ses.me, castOf: (s) => (ses.table[s] ? ses.table[s].cast : null), nSeats: () => ses.table.length });
  sound.setVolume(settings.volume); sound.muted = settings.muted;
  const unlock = () => sound.unlock();
  window.addEventListener('pointerdown', unlock, true);
  window.addEventListener('keydown', unlock, true);
}
const castList = () => (view && view.cast) || (viewMod && viewMod.cast) || CAST_IDS.map((id) => ({ id, name: id[0].toUpperCase() + id.slice(1), color: '#999' }));
const castName = (id) => { const c = castList().find((x) => x.id === id); return c ? c.name : id; };

// ---------------------------------------------------------------------------------------------
// the session: solo (him and bots), host (him, friends, bots), friend, film
const ses = { mode: 'menu', g: null, runner: null, bots: null, host: null, guest: null, me: 0, snap: null, table: [], lastEaten: null, link: '', ended: false, clock: 0 };
function sendIntent(i) {
  if (!i || typeof i !== 'object') return;
  if (ses.mode === 'friend') ses.guest.send(i);
  else if (ses.runner && ses.mode !== 'film' && !(ses.host && ses.host.lobby)) ses.runner.push(ses.me, i, realNow());
}
function deliver(events, snap) {
  for (const ev of events) {
    view.event(ev);
    if (sound) sound.event(ev);
    if (ev.type === 'debt' && ev.left && ev.left[ses.me] != null && ses.mode !== 'film') hitPending = ev;
    if (ev.type === 'point' && ev.by === ses.me) setPointing(ev.target, false);
    if (ev.type === 'paid' && ev.eaten > 0) ses.lastEaten = { seat: ev.seat, eaten: ev.eaten, t: ev.t };
    if (ev.type === 'draw' && ev.why === 'caught') ses.lastEaten = { seat: ev.seat, eaten: 2, t: ev.t };
    if (ev.type === 'join' || ev.type === 'leave') setTable(ses.mode === 'friend' ? ses.guest.table : tableOf(ses.g));
    feedEvent(ev);
  }
  if (snap) { ses.snap = snap; view.apply(snap); }
  if (hitPending && ses.snap) { showHit(hitPending, ses.snap); hitPending = null; }
}
let hitPending = null;
function setTable(table) { ses.table = table; view.setTable({ seats: table.map((t) => ({ seat: t.seat, name: t.name, cast: t.cast, human: t.human })), you: ses.me }); }
// the seats of a new table: him first, then bots drawn from the other characters
function makeSeats(n, myCast, myName, seed) {
  const r = E.mulberry(seed), others = CAST_IDS.filter((c) => c !== myCast);
  for (let i = others.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [others[i], others[j]] = [others[j], others[i]]; }
  return [{ name: myName || castName(myCast), cast: myCast, human: true }, ...others.slice(0, n - 1).map((c) => ({ name: castName(c), cast: c, human: false }))];
}
function newTable(mode) {
  const seed = (Math.random() * 4294967296) >>> 0;
  const n = Math.max(2, Math.min(6, Number(settings.seats) || 4));
  const g = E.createGame({ seats: makeSeats(n, settings.cast, settings.name, seed), uletanje: settings.uletanje, scoring: settings.scoring, target: settings.target, seed, now: realNow() });
  ses.g = g; ses.me = 0; ses.mode = mode; ses.ended = false;
  ses.bots = createBots(g, { seats: [...Array(n).keys()].filter((s) => s !== 0), seed: seed ^ 0x51ed });
  ses.runner = createRunner({ game: g, bots: ses.bots, wait: () => (ses.host ? ses.host.wait() : 0) });
  setTable(tableOf(g));
  deliver([], E.snapshotFor(g, 0));
}
function startSolo() { closeMenu(); newTable('solo'); showHud(); }

// ---- online, the host
export function onlineBlockedHere() {
  const h = location.hostname || '';
  if (/^(localhost|127\.|\[?::1\]?$)/.test(h) || h.endsWith('github.io')) return false;
  return /claude|anthropic/i.test(h) || location.origin === 'null' || location.protocol === 'blob:' || location.protocol === 'data:' || typeof RTCPeerConnection === 'undefined';
}
const netFor = () => (params.get('net') === 'bc' ? bcTransport({ delayMs: Math.max(0, Number(params.get('delay')) || 0) }) : peerTransport());
function keepTest(u) { for (const k of ['net', 'delay', 'plain']) if (params.has(k)) u.searchParams.set(k, params.get(k)); return u; }
async function startHost() {
  newTable('host');
  ses.host = createHost({ runner: ses.runner, hostSeat: 0, now: realNow, castName, onChange: () => { if (ses.host.lobby) showLobby(); }, onEvents: (evs) => deliver(evs, E.snapshotFor(ses.g, 0)) });
  ses.host.onHand = (seat, h) => { if (view && view.setHand) view.setHand(seat, h); };
  ses.host.lobby = true;
  showLobby();
  try {
    const net = netFor();
    const tbl = await net.host({ onLink: (L) => ses.host.addLink(L), onStatus: () => {} });
    ses.tableHandle = tbl;
    const u = keepTest(new URL(location.origin + location.pathname)); u.searchParams.set('join', tbl.id);
    ses.link = u.href;
    window.addEventListener('pagehide', () => { ses.host.close(); tbl.close(); });
    showLobby();
  } catch (err) { ses.hostError = err; showLobby(); }
}
function retryHost() { try { ses.host.close(); } catch { /* it never opened */ } ses.hostError = null; ses.link = ''; startHost(); }
function hostBegin() {
  ses.host.lobby = false;
  const t = realNow();
  E.startClock(ses.g, t); ses.runner.engineNow = t;
  closeMenu(); showHud();
  ses.host.send([], true);
  deliver([], E.snapshotFor(ses.g, 0));
}
function showLobby() {
  if (ses.mode !== 'host' || !ses.host.lobby) return;
  M.lobby({ link: ses.link, error: ses.hostError, seats: ses.host.seats(), onCopy: (t) => copy(t), onStart: hostBegin, onRetry: retryHost });
}
async function copy(text, btn) {
  let ok = false;
  try { await navigator.clipboard.writeText(text); ok = true; } catch { ok = false; }
  if (btn) btn.textContent = ok ? 'KOPIRANO' : 'KOPIRAJ';
  return ok;
}
// ---- online, a friend
async function startFriend(id) {
  ses.mode = 'friend';
  if (ses.guest) { try { ses.guest.leave(); } catch { /* gone */ } ses.guest = null; }
  if (ses.syncTimer) clearInterval(ses.syncTimer);
  M.connecting();
  let link;
  try { link = await netFor().join(id); } catch (err) { M.error(err, () => startFriend(id)); return; }
  const G = createGuest({ link, name: settings.name, cast: settings.cast, nowLocal: realNow });
  ses.guest = G;
  window.addEventListener('pagehide', () => G.leave());
  const inMenu = () => !menu.classList.contains('off');
  G.onWelcome = () => joinCard();
  G.onSeat = (m) => {
    if (m.t === 'full') { M.joinError('full', () => startFriend(id)); return; }
    ses.me = m.you; setTable(m.table); // the screen changes with the first state: a waiting list until the host starts, the table if he already did
  };
  G.onTable = (t) => { setTable(t); M.joinTable(t); };
  G.onHand = (seat, h) => { if (view && view.setHand) view.setHand(seat, h); };
  G.onState = (snap, events) => {
    if (ses.me < 0) return;
    deliver(events, snap);
    if (inMenu()) { if (snap.phase === 'lobby') M.joinSeated(G.table, ses.me); else { closeMenu(); showHud(); } }
  };
  G.onClosed = (why) => { if (inMenu()) M.error(why === 'closed' ? 'closed' : 'gone', () => startFriend(id)); else banner('Domaćin je otišao', 'the table is gone · open a fresh link to play again'); };
  ses.me = -1;
  G.sync(); ses.syncTimer = setInterval(() => G.sync(), 1000);
}
function joinCard() {
  const G = ses.guest, w = G.welcome;
  M.join({ host: w.host, mode: w.mode, table: G.table || w.table, onJoin: (name, cast) => { G.name = name.slice(0, 16); G.cast = cast; save(settings); G.join(); } });
}

// ---------------------------------------------------------------------------------------------
// the menu
function closeMenu() { menu.classList.add('off'); menu.innerHTML = ''; }
// the screens themselves (the front, the lobby, the friend's) are src/menu.js; this is what they call back into
const M = createMenu({ root: menu, settings, save, plain: PLAIN, has3d: () => !PLAIN && !!view && !!view.renderer });
function showMenu() {
  ses.mode = 'menu';
  M.front({
    note: viewNote,
    onPlay: startSolo,
    onFriends: () => {
      if (onlineBlockedHere()) return 'Online igra ne radi na ovoj Claude stranici (blokira veze koje joj trebaju). Otvori javnu stranicu i tamo klikni IGRAJ SA DRUGARIMA: ' + PUBLIC_URL;
      startHost(); return '';
    },
  });
}

// ---------------------------------------------------------------------------------------------
// the HUD
const SUITS = [['S', '♠', 'b'], ['H', '♥', 'r'], ['D', '♦', 'r'], ['C', '♣', 'b']];
const SYM = { S: '♠', H: '♥', D: '♦', C: '♣' };
let mouse = { x: -1, y: -1 };
// the small drawn icons (the same on every machine; no emoji)
const ICON = {
  dalje: '<svg viewBox="0 0 24 24"><path d="M3 12h15M12 5l7 7-7 7" stroke="#e9a531" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  card: '<svg viewBox="0 0 24 24"><rect x="5.5" y="2.5" width="13" height="19" rx="2.2" fill="#f4f1ea"/><path d="M12 7.5l3.2 4.5-3.2 4.5-3.2-4.5z" fill="#d0141c"/></svg>',
  hand: '<svg viewBox="0 0 24 24"><g transform="translate(24 0) scale(-1 1)"><path d="M2.5 10.5h10" stroke="#f4f1ea" stroke-width="3.4" stroke-linecap="round"/><rect x="9" y="8.5" width="11" height="10" rx="3.2" fill="#f4f1ea"/><path d="M11 18.5c0 2 1.5 3 3.5 3" stroke="#f4f1ea" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M12.5 12.2h5M12.5 15h5" stroke="#0d111b" stroke-width="1.1" stroke-linecap="round"/></g></svg>',
  laugh: '<svg viewBox="0 0 30 24"><text x="22.5" y="5.6" font-size="5.6" font-weight="900" fill="#e9a531" font-family="Arial, sans-serif">HA</text><circle cx="14" cy="13" r="10" fill="#f6c443"/><path d="M8.2 10.6l2.8-1.5-2.8-1.4M19.8 10.6l-2.8-1.5 2.8-1.4" stroke="#3a1a12" stroke-width="1.7" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M7.6 13h12.8a6.4 6.4 0 0 1-12.8 0z" fill="#3a1a12"/><path d="M10.4 17.6a4 3 0 0 0 7.2 0z" fill="#e2483f"/><path d="M4.6 9.2c-2.2 1.6-2.4 3.4-1.4 4.4 1.2.6 2.4-.6 1.4-4.4z" fill="#5ec2ff"/><path d="M23.4 9.2c2.2 1.6 2.4 3.4 1.4 4.4-1.2.6-2.4-.6-1.4-4.4z" fill="#5ec2ff"/></svg>',
  point: '<svg viewBox="0 0 24 24"><g transform="translate(24 0) scale(-1 1)"><path d="M2.5 10.5h10" stroke="#f2c9a0" stroke-width="3.4" stroke-linecap="round"/><rect x="9" y="8.5" width="11" height="10" rx="3.2" fill="#f2c9a0"/><path d="M11 18.5c0 2 1.5 3 3.5 3" stroke="#f2c9a0" stroke-width="2.6" fill="none" stroke-linecap="round"/></g></svg>',
  insult: '<svg viewBox="0 0 24 24"><path d="M2.5 4.5h19v12H11l-5.5 4.5v-4.5h-3z" fill="#e2483f"/><text x="12" y="13.8" font-size="8.2" font-weight="900" text-anchor="middle" fill="#fff" font-family="Arial, sans-serif">#@!</text></svg>',
  mouseRight: '<svg viewBox="0 0 24 24"><rect x="5.5" y="2.5" width="13" height="19" rx="6.5" fill="none" stroke="#f4f1ea" stroke-width="1.8"/><path d="M12 2.8v7.6h6.2V9a6.2 6.2 0 0 0-6.2-6.2z" fill="#e9a531"/><path d="M12 3v7.4M5.8 10.4h12.4" stroke="#f4f1ea" stroke-width="1.4"/></svg>',
  // the sign plate and the sign wheel (17 Dec, the gestures round): drawn hands, the same on every machine
  bird: '<svg viewBox="0 0 24 24"><rect x="6" y="11" width="12" height="9.5" rx="3" fill="#f2c9a0"/><rect x="10" y="1.5" width="4.2" height="12" rx="2.1" fill="#f2c9a0"/><path d="M7.3 12.6h9.6" stroke="#c98d63" stroke-width="1.1" stroke-linecap="round"/><path d="M9.6 11.2v2.6M14.6 11.2v2.6" stroke="#c98d63" stroke-width="1" stroke-linecap="round"/><rect x="8.5" y="20" width="7" height="3.5" rx="1" fill="#3d4452"/></svg>',
  slit: '<svg viewBox="0 0 24 24"><circle cx="12" cy="7" r="5.2" fill="#f2c9a0"/><path d="M8.8 7.6h1.6M13.6 7.6h1.6" stroke="#3a1a12" stroke-width="1.4" stroke-linecap="round"/><path d="M9.5 9.2l1.4 1.2 1.1-1.1 1.1 1.1 1.4-1.2" stroke="#3a1a12" stroke-width="1" fill="none"/><rect x="9.7" y="12" width="4.6" height="4" fill="#f2c9a0"/><path d="M2 14.2h20" stroke="#e2483f" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="0.1 3.2"/><path d="M3 14.2c4 0 14 0 19 0" stroke="#e2483f" stroke-width="1.6"/><path d="M21.5 14.2l-4.5-2.2v4.4z" fill="#e2483f"/></svg>',
  ok: '<svg viewBox="0 0 24 24"><circle cx="9" cy="14" r="4.2" fill="none" stroke="#f2c9a0" stroke-width="3"/><rect x="12" y="3" width="3.2" height="10" rx="1.6" fill="#f2c9a0" transform="rotate(8 13.6 8)"/><rect x="15.6" y="4.2" width="3" height="9.4" rx="1.5" fill="#f2c9a0" transform="rotate(18 17 9)"/><rect x="18.6" y="6.6" width="2.6" height="8" rx="1.3" fill="#f2c9a0" transform="rotate(28 20 10.6)"/><rect x="11.8" y="12" width="7.6" height="8" rx="3" fill="#f2c9a0"/></svg>',
  wag: '<svg viewBox="0 0 24 24"><g transform="rotate(-14 12 20)"><rect x="10.3" y="2" width="3.6" height="12" rx="1.8" fill="#f2c9a0"/><rect x="7.5" y="11.5" width="9.5" height="9.5" rx="3" fill="#f2c9a0"/></g><path d="M4 6c-1.6 1.8-1.6 4.2 0 6M20 6c1.6 1.8 1.6 4.2 0 6" stroke="#e9a531" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>',
  clap: '<svg viewBox="0 0 30 24"><path d="M15 0.8l1.1 2.4 2.6-.6-1.6 2.1 2.2 1.4-2.6.3.3 2.6-2-1.7-2 1.7.3-2.6-2.6-.3 2.2-1.4-1.6-2.1 2.6.6z" fill="#e9a531"/><rect x="8.4" y="7.4" width="6.6" height="14" rx="3.2" fill="#f2c9a0" transform="rotate(-22 11.7 14.4)"/><rect x="15" y="7.4" width="6.6" height="14" rx="3.2" fill="#e3ad84" transform="rotate(22 18.3 14.4)"/><path d="M8.6 14.6l2.8 1.2M21.4 14.6l-2.8 1.2" stroke="#c98d63" stroke-width="1.3" stroke-linecap="round"/><path d="M4.4 8.6c-1.8 2.4-1.8 5.2 0 7.6M2 7.2c-2.6 3.4-2.6 7.6 0 11M25.6 8.6c1.8 2.4 1.8 5.2 0 7.6M28 7.2c2.6 3.4 2.6 7.6 0 11" stroke="#f4f1ea" stroke-width="1.4" fill="none" stroke-linecap="round"/></svg>',
};
// the three plates: an icon each, labels in Serbian; they never change their look in any state
// DALJE (shown only when he may pass) and the POSLEDNJA KARTA bubble (always there, always the same)
$('dalje').innerHTML = ICON.dalje + '<span>DALJE</span><kbd>SPACE</kbd>';
$('last').innerHTML = '<span>POSLEDNJA KARTA!</span><kbd>Q</kbd>';
// NISI REKAO (17 Dec 12:2x, the owner: "on a similar button if poslednja karta is on Q ... similar to the POSLEDNJA KARTA
// word cloud"; "seperate to other 3 ... because its a gameplay part"): a second bubble just above the first, key E.
// Always the same look, whatever is going on: it never hints when it would be right
$('nisi').innerHTML = '<span>NISI REKAO!</span><kbd>E</kbd>';
// where his hand's own HUD sits: the view's handBox() if it has one ({ left, right, top, bottom } in px), else
// the hand's usual place; the bubble at its right end, level with the cards' tops; DALJE above its middle.
// --hud-right / --hud-bottom: the corner the bubble needs, which his hand keeps clear of (CONTRACT.md)
function handBox() {
  try { const b = view && view.handBox && view.handBox(); if (b && Number.isFinite(b.left) && Number.isFinite(b.top)) return b; } catch { /* */ }
  const W = window.innerWidth, H = window.innerHeight;
  return { left: W * 0.16, right: W * 0.58, top: H * 0.85, bottom: H };
}
function placeHandUi() {
  const W = window.innerWidth, H = window.innerHeight, hb = handBox(), last = $('last'), d = $('dalje');
  const lw = last.offsetWidth || 220, lh = last.offsetHeight || 40;
  const gap = Math.round(0.012 * W + 4);
  const lx = Math.min(W - lw - gap, Math.max(hb.right + gap, W * 0.3));
  last.style.left = Math.round(lx) + 'px'; last.style.bottom = Math.round(H - hb.top + gap * 0.4) + 'px';
  // NISI REKAO just above, its right end a little past POSLEDNJA KARTA's so its tail drops beside that bubble
  { const n = $('nisi'), nw = n.offsetWidth || 200, tail = Math.max(10, 0.016 * H);
    const em = parseFloat(getComputedStyle(n).fontSize) || 16, nx = Math.min(W - nw - gap * 0.5, lx + lw - nw + 1.2 * em + 1.4 * tail); // (the tail sits 1.2em in from its right end)
    n.style.left = Math.round(nx) + 'px'; n.style.bottom = Math.round(H - hb.top + gap * 0.4 + lh + tail * 0.35) + 'px'; }
  // TVOJ RED / VUČEŠ just above the left stack (the stack sits at the left edge, its foot near the bottom)
  { const st = $('taunts').getBoundingClientRect(); if (st.height > 0) $('cue').style.bottom = Math.round(H - st.top + gap * 0.7) + 'px'; }
  // DALJE above the middle of his hand, over the strip's row (which sits just above the cards' tops)
  const tr = $('taunts').getBoundingClientRect(), dw = d.offsetWidth || 160, cue = $('cue').getBoundingClientRect();
  let dx = (hb.left + hb.right) / 2;
  if (!$('cue').classList.contains('off')) dx = Math.max(dx, cue.right + gap + dw / 2); // never on top of TVOJ RED
  d.style.left = Math.round(Math.min(W - dw / 2 - gap, dx)) + 'px'; d.style.bottom = Math.round(H - Math.min(tr.top, hb.top) + gap * 0.6) + 'px';
  void lh;
}
function layout() {
  const root = document.documentElement.style, last = $('last');
  const hidden = hud.classList.contains('off');
  if (hidden) { hud.style.visibility = 'hidden'; hud.classList.remove('off'); }
  const nisi = $('nisi'), w = Math.max(last.offsetWidth, nisi.offsetWidth), h = last.offsetHeight + nisi.offsetHeight + Math.max(4, 0.006 * window.innerHeight);
  if (hidden) { hud.classList.add('off'); hud.style.visibility = ''; }
  const pad = Math.round(0.012 * window.innerWidth + 4);
  root.setProperty('--hud-right', Math.round(w + 2 * pad) + 'px');
  root.setProperty('--hud-bottom', Math.round(h + 0.16 * window.innerHeight) + 'px');
}
layout();
window.addEventListener('resize', layout);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
function showHud() {
  hud.classList.remove('off');
  layout();
  const lb = $('linkBox'); lb.innerHTML = '';
  if (ses.mode === 'host' && ses.link) {
    lb.classList.remove('off');
    const i = el('input'); i.readOnly = true; i.value = ses.link; const b = el('button', null, 'KOPIRAJ'); b.addEventListener('click', () => copy(ses.link, b));
    lb.append(el('span', null, 'LINK'), i, b);
  } else lb.classList.add('off');
}
function banner(text, small) { const b = $('banner'); b.innerHTML = ''; b.appendChild(document.createTextNode(text)); if (small) b.appendChild(el('small', null, small)); b.classList.remove('off'); }
// press, not click: a slab must answer the moment it is pressed, and look the same before and after
const onPress = (id, fn) => $(id).addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); fn(); });
onPress('last', () => sendIntent({ type: 'lastcard' }));
onPress('nisi', () => accusePointed());
onPress('dalje', () => sendIntent({ type: 'pass' }));
const accusePointed = () => { if (ses.pointing >= 0) sendIntent({ type: 'accuse', target: ses.pointing }); }; // pointing at nobody: nothing
// NISI REKAO accuses whoever he points at; pointing at nobody, the press does nothing (no hint, no error)

$('menuBtn').addEventListener('click', () => toggleMenuPanel());
$('soundBtn').addEventListener('click', () => { setSound({ muted: !settings.muted }); });
const picker = $('picker');
for (const [s, sym, c] of SUITS) { const b = el('button', c, sym); b.addEventListener('pointerdown', (e) => { e.preventDefault(); sendIntent({ type: 'suit', suit: s }); }); picker.firstChild.appendChild(b); }
// ---- pointing: resting the mouse on a person (the hover, below); Esc clears it. No button for it.
ses.pointing = -1;
function setPointing(target, send = true) {
  if (target === ses.me) target = -1;
  if (send && target < 0) { hoverCheck(true); hover.block = hover.seat; } // a clear holds until the mouse moves on
  if (send && target !== ses.pointing) sendIntent({ type: 'point', target });
  ses.pointing = target;
  showAim();
}
// beside the strip: who it goes to (the name in his colour), or SVI (the whole table)
function showAim() {
  const aim = $('taunts').querySelector('.aim'); aim.innerHTML = '';
  const t = ses.pointing;
  aim.appendChild(el('span', 'arr', '→'));
  if (t >= 0) { const d = el('span', 'dot'); d.style.background = colorOf(t); const n = el('span', null, nameOf(t)); n.style.color = textColorOf(t); aim.append(d, n); }
  else aim.appendChild(el('span', 'svi', 'SVI'));
}
const personAt = (x, y) => { const s = view ? view.seatAt(x, y) : -1; return s >= 0 && s !== ses.me ? s : -1; };
const hudLive = (e) => !hud.classList.contains('off') && menu.classList.contains('off') && !(e && e.target && e.target.closest && e.target.closest('#menu, #menuPanel, #sayBox, input'));
window.addEventListener('contextmenu', (e) => { if (hudLive(e)) e.preventDefault(); });
{ // the left stack (his calls of 17 Dec 03:2x and 12:10: the insult first, laugh and clap, then the signs; one plate
  // under another at the left edge, under TVOJ RED; the name he points at under them)
  const t = $('taunts');
  const ins = el('div', 'tp big ins'), ic = el('span', 'ic'); ic.innerHTML = ICON.insult;
  const ms = el('span', 'ic ms'); ms.innerHTML = ICON.mouseRight;
  ins.append(el('kbd', null, '1'), ic, el('span', 'lab', 'UVREDA'), ms);
  ins.addEventListener('pointerdown', (e) => { if (e.button !== 0) return; e.preventDefault(); e.stopPropagation(); pressStart('plate'); });
  const lg = el('div', 'tp small'), li = el('span', 'ic'); li.innerHTML = ICON.laugh; lg.append(el('kbd', null, '2'), li, el('span', 'w', 'SMEH'));
  const cl = el('div', 'tp small'), ci = el('span', 'ic'); ci.innerHTML = ICON.clap; cl.append(el('kbd', null, '3'), ci, el('span', 'w', 'APLAUZ'));
  const zn = el('div', 'tp small zn'), zi = el('span', 'ic'); zi.innerHTML = ICON.bird; zn.append(el('kbd', null, '4'), zi, el('span', 'w', 'ZNAK'));
  for (const [node, kind] of [[lg, 'laugh'], [cl, 'clap']]) node.addEventListener('pointerdown', (e) => { if (e.button !== 0) return; e.preventDefault(); e.stopPropagation(); taunt(kind); });
  zn.addEventListener('pointerdown', (e) => { if (e.button !== 0) return; e.preventDefault(); e.stopPropagation(); pressStart('plate4'); });
  t.append(ins, lg, cl, zn, el('div', 'aim'));
  showAim();
}
const taunt = (kind, text) => sendIntent({ type: 'taunt', kind, target: ses.pointing, ...(text ? { text } : {}) });
// a hand sign at whoever he points at (the table when nobody); a tap on 4 repeats the last one (the first time, the finger)
let lastSign = 'bird';
const sign = (g) => { lastSign = g; sendIntent({ type: 'taunt', kind: 'gesture', g, target: ses.pointing }); };
// the sign wheel's four (his order: the finger, the throat slit, OK, no no no), clockwise from the top
export const SIGNS = [['bird', 'SREDNJI PRST'], ['slit', 'MRTAV SI'], ['ok', 'OK'], ['wag', 'NE NE NE']];

// ---- the insult wheel: hold the RIGHT mouse button (or key 1), lean toward a line, let go; the centre
// cancels. Laugh and clap sit as two small plates under the centre.
export const INSULTS = ['trpaj kera', 'jebi u usta botinu', 'dobra prednja vuca', 'ajde sada vuci dok se ne raspadnes', 'vidi ga ovaj', 'odracu vas kao retarde', 'nema dalje', 'napiši svoje…'];
const wheelEl = $('wheel');
let wheel = null; // { x, y, mode: 'hold' | 'mouse' | 'click', kind: 'insult' | 'sign', pick: -1 | 0..7 | 'laugh' | 'clap' }
const wheelOpts = () => (wheel && wheel.kind === 'sign' ? SIGNS : INSULTS);
function openWheel(x, y, mode, kind = 'insult') {
  if (wheel || !ses.snap) return;
  if (kind === 'sign') return openSignWheel(x, y, mode);
  const H = window.innerHeight, R = Math.max(130, 0.27 * H);
  x = Math.max(R * 1.25 + 120, Math.min(window.innerWidth - R * 1.25 - 120, x)); y = Math.max(R * 0.8 + 40, Math.min(H - R * 0.8 - 40, y));
  wheel = { x, y, mode, pick: -1, R, kind };
  wheelEl.innerHTML = ''; wheelEl.style.left = x + 'px'; wheelEl.style.top = y + 'px';
  { const back = el('div', 'back'); back.style.width = Math.round(R * 2.5 + 300) + 'px'; back.style.height = Math.round(R * 1.6 + 150) + 'px'; wheelEl.appendChild(back); } // one dark disc behind the ring, so it reads as one menu, not scattered chips (JUDGE-2 item 4)
  wheelEl.appendChild(el('div', 'hub', 'pusti u sredini = ništa'));
  INSULTS.forEach((text, i) => {
    const a = (i / INSULTS.length) * Math.PI * 2, o = el('div', 'opt', text);
    o.style.left = Math.sin(a) * R * 1.25 + 'px'; o.style.top = -Math.cos(a) * R * 0.8 + 'px';
    wheelEl.appendChild(o);
  });
  const sec = el('div', 'sec');
  for (const [kind, label, icon] of [['laugh', 'SMEH', ICON.laugh], ['clap', 'APLAUZ', ICON.clap]]) { const p = el('div', 'mini'); p.dataset.kind = kind; const i = el('span', 'ic'); i.innerHTML = icon; p.append(i, el('span', null, label)); sec.appendChild(p); }
  sec.style.top = R * 0.34 + 'px';
  wheelEl.appendChild(sec);
  wheelEl.classList.remove('off');
  leanWheel(mouse.x, mouse.y);
}
// the sign wheel: the same dark disc and plates, four options (each with its drawn hand), no small plates
function openSignWheel(x, y, mode) {
  const H = window.innerHeight, R = Math.max(110, 0.22 * H);
  x = Math.max(R * 1.3 + 110, Math.min(window.innerWidth - R * 1.3 - 110, x)); y = Math.max(R + 50, Math.min(H - R - 50, y));
  wheel = { x, y, mode, pick: -1, R, kind: 'sign' };
  wheelEl.innerHTML = ''; wheelEl.style.left = x + 'px'; wheelEl.style.top = y + 'px';
  { const back = el('div', 'back'); back.style.width = Math.round(R * 2.6 + 260) + 'px'; back.style.height = Math.round(R * 2.3 + 120) + 'px'; wheelEl.appendChild(back); }
  wheelEl.appendChild(el('div', 'hub', 'pusti u sredini = ništa'));
  SIGNS.forEach(([g, label], i) => {
    const a = (i / SIGNS.length) * Math.PI * 2, o = el('div', 'opt sg'), ic = el('span', 'ic'); ic.innerHTML = ICON[g];
    o.dataset.g = g; o.append(ic, el('span', null, label));
    o.style.left = Math.sin(a) * R * 1.3 + 'px'; o.style.top = -Math.cos(a) * R * 0.95 + 'px';
    wheelEl.appendChild(o);
  });
  wheelEl.classList.remove('off');
  leanWheel(mouse.x, mouse.y);
}
function leanWheel(mx, my, strict = false) {
  if (!wheel) return;
  let pick = -1;
  if (strict) { // a click: only right on an option (or a small plate) counts; anywhere else picks nothing
    [...wheelEl.querySelectorAll('.opt')].forEach((o, i) => { const r = o.getBoundingClientRect(); if (mx >= r.left - 6 && mx <= r.right + 6 && my >= r.top - 6 && my <= r.bottom + 6) pick = i; });
  }
  for (const p of wheelEl.querySelectorAll('.mini')) { const r = p.getBoundingClientRect(); if (mx >= r.left - 4 && mx <= r.right + 4 && my >= r.top - 4 && my <= r.bottom + 4) pick = p.dataset.kind; }
  const dx = mx - wheel.x, dy = my - wheel.y, hub = Math.max(32, 0.05 * window.innerHeight);
  const nOpt = wheelOpts().length, minis = wheel.kind !== 'sign';
  if (pick === -1 && !strict && Math.hypot(dx, dy) > hub && !(minis && dy > 0 && dy < wheel.R * 0.5 && Math.abs(dx) < wheel.R * 0.55)) { const a = Math.atan2(dx, -dy); pick = ((Math.round(a / (Math.PI * 2 / nOpt)) % nOpt) + nOpt) % nOpt; }
  wheel.pick = pick;
  [...wheelEl.querySelectorAll('.opt')].forEach((o, i) => o.classList.toggle('on', i === pick));
  [...wheelEl.querySelectorAll('.mini')].forEach((o) => o.classList.toggle('on', o.dataset.kind === pick));
}
function closeWheel(send) {
  if (!wheel) return;
  const pick = wheel.pick, kind = wheel.kind; wheel = null;
  wheelEl.classList.add('off'); wheelEl.innerHTML = '';
  if (!send || pick === -1) return;
  if (kind === 'sign') return sign(SIGNS[pick][0]);
  if (pick === 'laugh' || pick === 'clap') return taunt(pick);
  if (pick === INSULTS.length - 1) openSayBox(); else taunt('insult', INSULTS[pick]);
}
// his call of 03:28: "when you just click insult it throws a random one, if u hold the thing shows up where
// you choose. if u let go while its in menu mode nothing happens". A tap (right button, key 1 or the plate,
// under 0.25 s) sends a random one of his seven lines; a hold opens the wheel (at the cursor for the mouse,
// in the middle for key 1 and the plate); letting go on an option sends it; letting go in the centre keeps
// the wheel open: a left click on an option sends it, a click anywhere else, the right button or Esc closes it.
const TAP = 0.25;
let press = null;
const freeCentre = () => [Math.round((window.innerWidth - (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hud-right')) || 0)) / 2), Math.round(window.innerHeight * 0.45)];
// The sign wheel works the same way on key 4 (or its plate): a tap repeats his last sign, a hold opens the wheel.
const SIGN_PRESS = new Set(['key4', 'plate4']);
function pressStart(how) {
  if (press || wheel || !ses.snap) return;
  const kind = SIGN_PRESS.has(how) ? 'sign' : 'insult';
  const [cx, cy] = how === 'mouse' ? [mouse.x, mouse.y] : freeCentre();
  press = { how, kind, t: realNow(), timer: setTimeout(() => { if (press && press.how === how && !wheel) openWheel(cx, cy, 'hold', kind); }, TAP * 1000) };
}
function pressEnd(how) {
  if (!press || press.how !== how) return;
  const kind = press.kind;
  clearTimeout(press.timer); press = null;
  if (!wheel) return kind === 'sign' ? sign(lastSign) : taunt('insult', INSULTS[Math.floor(Math.random() * (INSULTS.length - 1))]); // a tap: his last sign, or one of his seven lines
  if (wheel.mode !== 'hold') return;
  leanWheel(mouse.x, mouse.y);
  if (wheel.pick === -1) { wheel.mode = 'click'; return; } // let go in the centre: it stays open for a click
  closeWheel(true);
}
window.addEventListener('pointerdown', (e) => {
  if (e.button !== 2 || !hudLive(e)) return;
  e.preventDefault(); e.stopPropagation();
  mouse = { x: e.clientX, y: e.clientY };
  if (wheel) { if (wheel.mode === 'click') closeWheel(false); return; } // the right button closes an open wheel
  pressStart('mouse');
}, true);
window.addEventListener('pointerup', (e) => {
  if (e.button === 2) { if (press && press.how === 'mouse') { e.preventDefault(); mouse = { x: e.clientX, y: e.clientY }; pressEnd('mouse'); } }
  else if (e.button === 0 && press && (press.how === 'plate' || press.how === 'plate4')) pressEnd(press.how);
}, true);
function openSayBox() {
  const box = $('sayBox'); box.innerHTML = '';
  const inp = el('input'); inp.type = 'text'; inp.maxLength = E.TAUNT_TEXT_MAX; inp.placeholder = 'napiši svoje…';
  inp.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Enter') { const t = E.cleanText(inp.value); box.classList.add('off'); if (t) taunt('insult', t); }
    else if (e.key === 'Escape') box.classList.add('off');
  });
  box.append(inp, el('small', null, 'Enter šalje · Esc odustaje'));
  box.classList.remove('off'); inp.focus();
}
window.addEventListener('pointermove', (e) => { mouse = { x: e.clientX, y: e.clientY }; leanWheel(e.clientX, e.clientY); hoverCheck(); });
// resting the mouse on a person for about 0.25 s points at him (sticky: it stays when the mouse leaves,
// changes when it rests on someone else; Esc clears it)
const HOVER_POINT = 0.25;
const hover = { seat: -1, since: 0, lastCheck: 0, block: -1 }; // block: after he clears it, the person still under the mouse is not re-picked until the mouse goes elsewhere
function hoverCheck(force) {
  const t = realNow();
  if (!force && t - hover.lastCheck < 0.05) return;
  hover.lastCheck = t;
  if (!view || hud.classList.contains('off') || wheel || !menu.classList.contains('off')) { hover.seat = -1; return; }
  const s = personAt(mouse.x, mouse.y);
  if (s !== hover.seat) { hover.seat = s; hover.since = t; if (s !== hover.block) hover.block = -1; }
}
function hoverPoint() {
  hoverCheck(false);
  if (hover.seat >= 0 && hover.seat !== ses.pointing && hover.seat !== hover.block && realNow() - hover.since >= HOVER_POINT && ses.snap) setPointing(hover.seat);
}
window.addEventListener('pointerdown', (e) => { if (e.button === 0 && wheel && wheel.mode === 'click') { e.preventDefault(); e.stopPropagation(); leanWheel(e.clientX, e.clientY, true); closeWheel(true); } }, true);
window.addEventListener('keydown', (e) => {
  if (e.target && e.target.tagName === 'INPUT') return;
  if (e.key === 'Escape') { if (press) { clearTimeout(press.timer); press = null; } if (wheel) closeWheel(false); else setPointing(-1); return; }
  if (!ses.snap || !menu.classList.contains('off') || e.repeat) return;
  if (e.key === '1') pressStart('key'); // the insult (tap: a random line; hold: the wheel), for the left hand
  else if (e.key === '2') taunt('laugh');
  else if (e.key === '3') taunt('clap');
  else if (e.key === '4') pressStart('key4'); // a hand sign (tap: the last one again; hold: the sign wheel)
  else if (e.code === 'KeyE') accusePointed(); // NISI REKAO (by the key's place, so his Serbian layout does not matter)
  else if (e.key === 'q' || e.key === 'Q') sendIntent({ type: 'lastcard' });
  else if (e.key === ' ') { e.preventDefault(); if (mayPass()) sendIntent({ type: 'pass' }); }
});
window.addEventListener('keyup', (e) => { if (e.key === '1') pressEnd('key'); else if (e.key === '4') pressEnd('key4'); });

// ---- MENI: sound on or off, its volume (saved), leaving the table
function setSound({ muted, volume }) {
  if (muted != null) settings.muted = !!muted;
  if (volume != null) settings.volume = Math.max(0, Math.min(1, volume));
  save(settings);
  if (sound) { sound.muted = settings.muted; sound.setVolume(settings.volume); }
  $('soundBtn').textContent = settings.muted ? '🔇' : '🔊';
  const p = $('menuPanel'); if (!p.classList.contains('off')) fillMenuPanel();
}
function fillMenuPanel() {
  const p = $('menuPanel'); p.innerHTML = '';
  const r1 = el('div', 'row'), mute = el('button', null, settings.muted ? 'ZVUK: ISKLJUČEN' : 'ZVUK: UKLJUČEN');
  mute.addEventListener('click', () => setSound({ muted: !settings.muted }));
  r1.appendChild(mute);
  const r2 = el('div', 'row'), vol = el('input'); vol.type = 'range'; vol.min = 0; vol.max = 1; vol.step = 0.05; vol.value = settings.volume;
  vol.addEventListener('input', () => setSound({ volume: Number(vol.value) }));
  r2.append(el('span', null, 'JAČINA'), vol);
  const r3 = el('div', 'row'), leave = el('button', 'warn', 'NAPUSTI STO'), back = el('button', null, 'NAZAD');
  leave.addEventListener('click', () => { location.href = location.pathname + (PLAIN ? '?plain' : ''); });
  back.addEventListener('click', () => p.classList.add('off'));
  r3.append(back, leave);
  p.append(r1, r2, r3);
}
function toggleMenuPanel() { const p = $('menuPanel'); if (p.classList.contains('off')) { fillMenuPanel(); p.classList.remove('off'); } else p.classList.add('off'); }
setSound({});

// ---- the hit: a penalty lands on him; for about 2 s he sees what hit him and how much, and that he can answer
const SUIT_CH = { S: '♠', H: '♥', D: '♦', C: '♣', X: '★' };
let hitUntil = 0;
function showHit(ev, snap) {
  const box = $('hit'); box.innerHTML = '';
  const c = snap.top;
  if (c) {
    const card = el('div', 'card' + (c.suit === 'H' || c.suit === 'D' ? ' red' : ''));
    card.append(el('span', 'c', c.rank === 'JK' ? 'JKR' : c.rank), el('span', 'b', SUIT_CH[c.suit]));
    box.appendChild(card);
  }
  const what = el('div', 'what'), amt = el('div', 'amt'), n = ev.left[ses.me];
  if (ev.kind === 'diamonds') { amt.append('VUČEŠ DO '); const d = el('b', null, '♦'); amt.appendChild(d); if (n > 1) amt.appendChild(el('b', null, ' ×' + n)); }
  else { amt.append('VUČEŠ '); amt.appendChild(el('b', null, String(n))); }
  what.append(amt, el('div', 'how', 'ODGOVORI KARTOM ILI KLIKNI ŠPIL')); // always these words, whatever he holds: never a hint
  box.appendChild(what);
  box.classList.remove('off');
  box.style.animation = 'none'; void box.offsetWidth; box.style.animation = '';
  hitUntil = realNow() + 2.1;
}

// ---- what just happened: the last 5 things, newest at the bottom, each fading after about 8 s
const feedEl = $('feed'), FEED_N = 3, FEED_LIFE = 4;
const feed = [];
const colorOf = (seat) => { const t = ses.table[seat]; const c = t && castList().find((x) => x.id === t.cast); return c ? c.color : '#999'; };
// a seat's colour as text on the dark plates: the very dark ones (Zile's black) lightened so the name reads
const textColorOf = (seat) => { const c = colorOf(seat), v = parseInt(c.slice(1), 16); const l = (0.3 * ((v >> 16) & 255) + 0.59 * ((v >> 8) & 255) + 0.11 * (v & 255)) / 255; return l < 0.42 ? '#e8e4da' : c; };
const nameOf = (seat) => (ses.table[seat] ? ses.table[seat].name : '?');
function who(seat) { const sp = el('span'); const d = el('span', 'dot'); d.style.background = colorOf(seat); sp.append(d, document.createTextNode(' ' + nameOf(seat))); sp.style.display = 'inline-flex'; sp.style.alignItems = 'center'; sp.style.gap = '0.3em'; return sp; }
function tiny(c) { const r = c.rank === 'JK' ? 'JKR' : c.rank + SYM[c.suit]; return el('span', 'tc' + (c.suit === 'H' || c.suit === 'D' ? ' red' : ''), r); }
const sym = (s) => el('span', 'sym ' + (s === 'H' || s === 'D' ? 'red' : 'blk'), SYM[s]);
function push(...parts) {
  const it = el('div', 'it');
  for (const p of parts) it.appendChild(typeof p === 'string' ? document.createTextNode(p) : p);
  const d0 = it.querySelector('.dot'); if (d0) it.style.setProperty('--tc', d0.style.background); // the row wears the colour of who acted
  feed.push({ el: it, at: realNow() });
  feedEl.appendChild(it);
  while (feed.length > FEED_N) feed.shift().el.remove();
}
// short plain Serbian sentences (the director's call of 03:3x: "mean nothing to a newcomer" otherwise),
// present tense so no name needs its grammar; at most 3 rows, each gone after 4 s
function names(seats) { const out = []; seats.forEach((s, i) => { if (i) out.push(i === seats.length - 1 ? ' i ' : ', '); out.push(who(s)); }); return out; }
function feedEvent(ev) {
  const am = (t) => el('span', 'amb', t), dim = (t) => el('span', 'dim', t);
  switch (ev.type) {
    case 'play': push(who(ev.seat), ev.jump ? am(' uleće: ') : ': ', ...ev.cards.map(tiny), ...(ev.jokerSuit ? [dim(' = '), tiny({ rank: '7', suit: ev.jokerSuit })] : [])); break;
    case 'bounce': if (ev.why !== 'beaten') push(who(ev.seat), ': ', ...ev.cards.map(tiny), dim(' ne ide')); break;
    case 'debt': {
      const by = new Map();
      for (const [st, n] of Object.entries(ev.left || {})) { if (!by.has(n)) by.set(n, []); by.get(n).push(Number(st)); }
      for (const [n, seats] of by) {
        const many = seats.length > 1;
        if (ev.kind === 'diamonds') push(...names(seats), many ? ' traže ' : ' traži ', n > 1 ? am(n + ' ') : '', sym('D'));
        else push(...names(seats), many ? ' vuku ' : ' vuče ', am(String(n)));
      }
      break;
    }
    case 'draw': if (!ev.kind && (ev.why === 'turn' || ev.why === 'timeout')) push(who(ev.seat), ' vuče kartu', ev.why === 'timeout' ? dim(' (isteklo vreme)') : ''); break;
    case 'paid': if (ev.kind === 'diamonds' && ev.eaten > 0) push(who(ev.seat), ': ', sym('D'), ` posle ${ev.eaten} ${ev.eaten === 1 ? 'karte' : 'karata'}`); break;
    case 'openace': if (ev.mustDraw && ev.seat !== ses.me) push(who(ev.seat), ' vuče dok ne pokrije keca'); break;
    case 'block': push(who(ev.seat), ' preskače'); break;
    case 'reverse': push(who(ev.by), ' okreće smer'); break;
    case 'suit': push(who(ev.seat), ' menja boju: ', sym(ev.suit)); break;
    case 'pass': push(who(ev.seat), ': dalje'); break;
    case 'lastcard': push(who(ev.seat), am(': POSLEDNJA KARTA!')); break;
    case 'accuse': push(who(ev.by), ' → ', who(ev.target), ev.right ? am(': nisi rekao! +2') : dim(': nisi rekao… pogrešno')); break;
    case 'acesteal': push(who(ev.by), am(' krade keca')); break;
    case 'win': push(who(ev.seat), am(' pobeđuje!')); break;
    case 'newround': push(dim(`Nova ruka (${ev.round}.)`)); break;
    case 'join': push(who(ev.seat), ' ulazi'); break;
    case 'leave': push(dim(`${ev.name} izlazi, igra bot`)); break;
    case 'taunt':
      if (ev.text) { const parts = [who(ev.by), ' → ']; parts.push(ev.target >= 0 ? who(ev.target) : 'svima'); parts.push(': ', am('„' + ev.text + '“')); push(...parts); }
      else if (ev.kind === 'clap' && ev.target >= 0) push(who(ev.by), ev.ironic ? ' ironično aplaudira ' : ' aplaudira ', who(ev.target));
      break;
    default: break;
  }
}
function updateFeed() {
  const t = realNow();
  for (let i = feed.length - 1; i >= 0; i--) {
    const age = t - feed[i].at;
    if (age > FEED_LIFE) { feed[i].el.remove(); feed.splice(i, 1); continue; }
    feed[i].el.style.opacity = age < FEED_LIFE - 1 ? '1' : String(Math.max(0, FEED_LIFE - age));
  }
}

// he may pass: his own turn, his card drawn, nothing owed, no open ace of his, no symbol to pick
function mayPass() {
  const s = ses.snap; if (!s || s.phase !== 'play' || s.winner >= 0 || s.turn !== ses.me || !s.you || !s.you.drawn) return false;
  const me = s.seats[ses.me];
  return !(me && me.owes) && !(s.openAce && s.openAce.seat === ses.me) && s.pickingSuit < 0;
}
function engineNow() { return ses.mode === 'friend' ? (ses.guest ? ses.guest.engineNow() : 0) : ses.runner ? ses.runner.engineNow : 0; } // (a friend still connecting has no guest yet)
function updateHud() {
  updateFeed();
  const s = ses.snap; if (!s || hud.classList.contains('off')) return;
  $('dalje').classList.toggle('off', !mayPass());
  placeHandUi();
  hoverPoint();
  const me = s.seats[ses.me], now = engineNow();
  // above his hand: what he owes (it comes first: his turn waits for it), else TVOJ RED while his clock runs
  const cue = $('cue'), big = cue.firstChild, bar = cue.querySelector('.bar i'), secs = cue.querySelector('.secs');
  if (realNow() > hitUntil && !window.__holdHit) $('hit').classList.add('off'); // (__holdHit: stills only)
  let html = null, dl = null, span = E.TIMES.TURN;
  if (me && me.owes && me.owes.active && s.phase === 'play' && s.winner < 0) {
    const o = me.owes;
    html = o.kind === 'diamonds' ? `VUČEŠ DO <span class="sym red">♦</span>${o.left > 1 ? ` <b>×${o.left}</b>` : ''}` : `VUČEŠ <b>${o.left}</b>`;
    if (o.deadline != null) { dl = o.deadline; span = o.drawn === 0 ? (o.kind === 'ten' ? E.TIMES.TEN_GRAB : E.TIMES.FIRST_GRAB) : E.TIMES.NEXT_GRAB; }
  } else if (s.phase === 'play' && s.winner < 0 && s.openAce && s.openAce.seat === ses.me) { // his ace lies open: cover it (drawing if he must)
    html = 'POKRIJ KECA'; dl = s.openAce.deadline; span = s.openAce.mustDraw ? (s.openAce.drawn ? E.TIMES.NEXT_GRAB : E.TIMES.FIRST_GRAB) : E.TIMES.TURN;
  } else if (s.phase === 'play' && s.winner < 0 && s.turn === ses.me && s.turnDeadline != null) { html = 'TVOJ RED'; dl = s.turnDeadline; span = E.TIMES.TURN; }
  else if (s.phase === 'cut' && s.cutter === ses.me && s.cutDeadline != null) { html = 'SEČEŠ ŠPIL'; dl = s.cutDeadline; span = E.TIMES.CUT; }
  cue.classList.toggle('off', html == null || realNow() < hitUntil); // the hit banner says it first
  cue.classList.toggle('low', dl != null && dl - now <= 3 && dl - now > -1); // the last 3 s: the plate goes red and throbs
  if (html != null && big.innerHTML !== html) big.innerHTML = html;
  bar.style.width = dl == null ? '0' : Math.max(0, Math.min(1, (dl - now) / span)) * 100 + '%';
  const sec = dl == null ? '' : String(Math.max(0, Math.ceil(dl - now)));
  if (secs.textContent !== sec) secs.textContent = sec;
  // the symbol picker, with its seconds (TIMES.PICK)
  const picking = s.pickingSuit === ses.me;
  picker.classList.toggle('off', !picking);
  if (picking && s.pickDeadline != null) picker.lastChild.firstChild.style.width = Math.max(0, Math.min(1, (s.pickDeadline - now) / E.TIMES.PICK)) * 100 + '%';
  const st = $('status');
  const stText = s.phase === 'roundEnd' && s.nextRoundAt ? `sledeća ruka za ${Math.max(0, Math.ceil(s.nextRoundAt - now))}` : s.phase === 'lobby' ? 'čekamo da domaćin počne' : '';
  if (st.textContent !== stText) st.textContent = stText;
  const end = $('end');
  if (s.phase === 'matchEnd' && end.classList.contains('off')) {
    end.innerHTML = ''; end.appendChild(el('h2', null, 'KRAJ'));
    const CROWN = '<svg viewBox="0 0 24 16"><path d="M1 14 L3 3 L8 9 L12 1 L16 9 L21 3 L23 14 Z" fill="#ffd35a" stroke="#7a4f0a" stroke-width="1.4" stroke-linejoin="round"/></svg>';
    s.seats.slice().sort((a, b) => a.place - b.place).forEach((S) => { const r = el('div', 'r p' + S.place), nm = el('span', 'nm'); if (S.place === 1) nm.innerHTML = CROWN; nm.appendChild(document.createTextNode(S.name)); r.append(el('span', 'pl', String(S.place)), nm, el('span', 'sc', s.mode.scoring === 'points' ? `${S.points}` : `${S.wins}`)); end.appendChild(r); });
    if (ses.mode !== 'friend') { const b = el('button', null, 'NOVA IGRA'); b.addEventListener('click', () => { end.classList.add('off'); deliver(E.newMatch(ses.g, ses.runner.engineNow), E.snapshotFor(ses.g, ses.me)); if (ses.host) ses.host.send([], true); }); end.appendChild(b); }
    end.classList.remove('off');
  } else if (s.phase !== 'matchEnd') end.classList.add('off');
}

// ---------------------------------------------------------------------------------------------
// the loop: the host's engine runs on the real clock (behind it by the wait while friends are in)
function tickTable() {
  if ((ses.mode === 'solo' || ses.mode === 'host') && ses.runner && !(ses.host && ses.host.lobby)) {
    const evs = ses.runner.tick(realNow());
    if (evs.length) deliver(evs.map((e) => E.eventFor(e, ses.me)), E.snapshotFor(ses.g, ses.me));
    if (ses.host) ses.host.send(evs);
  }
}
let last = realNow();
function frame() {
  const t = realNow(), dt = Math.min(0.1, t - last); last = t;
  if (ses.mode !== 'film') tickTable();
  updateHud();
  if (view && ses.mode !== 'film') view.frame(dt);
  if (sound && ses.mode !== 'film') sound.frame(ses.snap, engineNow());
  requestAnimationFrame(frame);
}
setInterval(() => { if (document.hidden) tickTable(); }, 250); // a hidden host tab keeps the table going
// online: his right hand, about 12 times a second, only when it changed (CONTRACT.md "Everyone's right hand")
let lastHand = '';
setInterval(() => {
  if (!view || typeof view.myHand !== 'function') return;
  const online = (ses.mode === 'host' && ses.host && ses.host.friends.length) || (ses.mode === 'friend' && ses.guest && ses.me >= 0);
  if (!online) return;
  let h = null; try { h = view.myHand(); } catch { h = null; }
  if (!h) return;
  const key = JSON.stringify([h.where, h.shape, h.holding, Math.round((h.x || 0) * 1000), Math.round((h.z || 0) * 1000), Math.round((h.y || 0) * 1000)]);
  if (key === lastHand) return; lastHand = key;
  if (ses.mode === 'host') ses.host.sendHand(h); else ses.guest.sendHand(h);
}, 83);

// ---------------------------------------------------------------------------------------------
// ?film: bots in every seat, the clock stepped by the script (scripts/film.mjs, scripts/shot.mjs)
function setupFilm() {
  ses.mode = 'film';
  const reset = (seed = 1) => {
    const n = Math.max(2, Math.min(6, Number(params.get('seats')) || 4));
    const me = Math.max(0, Math.min(n - 1, Number(params.get('view')) || 0));
    const seats = makeSeats(n, CAST_IDS[(seed >>> 0) % 12], '', seed).map((x) => ({ ...x, human: false }));
    seats[0].name = castName(seats[0].cast);
    const g = E.createGame({ seats, uletanje: params.get('mode') !== 'bez', scoring: params.get('scoring') === 'points' ? 'points' : 'wins', seed, now: 0 });
    ses.g = g; ses.me = me; ses.clock = 0;
    ses.bots = createBots(g, { seats: [...Array(n).keys()], seed: seed ^ 0x51ed });
    ses.runner = createRunner({ game: g, bots: ses.bots });
    setTable(tableOf(g));
    deliver([], E.snapshotFor(g, me));
  };
  window.__film = {
    reset, get renderer() { return view.renderer; }, view: () => view, game: () => ses.g,
    step(dt) { ses.clock += dt; const evs = ses.runner.tick(ses.clock); deliver(evs.map((e) => E.eventFor(e, ses.me)), evs.length ? E.snapshotFor(ses.g, ses.me) : null); view.frame(dt); return evs; },
    render() { if (view.render) view.render(); else view.frame(0); },
  };
  reset(Number(params.get('seed')) || 1);
}

// ---------------------------------------------------------------------------------------------
await loadView();
window.__mm = { ses, E, view: () => view, snap: () => ses.snap, sendIntent, deliver, sound: () => sound, setPointing, openWheel, closeWheel, leanWheel, INSULTS, SIGNS };
if (FILM) setupFilm();
else if (params.has('join')) startFriend(params.get('join'));
else if (params.has('host') && !onlineBlockedHere()) { showMenu(); startHost(); }
else showMenu();
requestAnimationFrame(frame);
