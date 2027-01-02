// Mau Mau's page: the menu, the HUD (the buttons, the symbol picker, the taunt keys, what you owe),
// the game loop (solo, host, friend, film) and the glue between the engine and the picture.
// The picture is src/view/index.js (the 3D table) or, with ?plain or when it cannot load,
// src/plain-view.js; both have the face written in CONTRACT.md.
import * as E from './engine.js';
import { createBots, CAST_IDS } from './bots.js';
import { parseTipsy } from './drunk.js';   // (the drunk-high round: ?tipsy=)
import { createRunner, createHost, createGuest, tableOf, PROTO } from './net/session.js';
import { peerTransport, bcTransport, inHouse, ownLine } from './net/transports.js';
import { createWhoHere, BUILD } from './who-here.js';
import { createSoundDirector } from './sound-director.js';
import { createMenu } from './menu.js';
import { createHelp } from './help.js'; // the ? button's help: tags by everything clickable, a note by every button
import { createHoldHint } from './hold-hint.js'; // (the glass fix) the hint by his hand while he holds a thing
import { createRules } from './rules.js'; // the PRAVILA screen (from the start menu and from MENI)
import * as K from './keys.js';
import { t as tr, pick as pickLang, getLang, setLang, onLang, initLang } from './i18n.js'; // the one language of the whole interface (his 18 Dec 03:05)
import { INSULTS, insultText } from './insults.js';
import { cleanPlace, DEFAULT_PLACE, wallsOf } from './places.js'; // (the room round) the place around the table: STADION or SOBA
import { parsePicks, picksLine } from './view/room/slots.js';
import * as FP from './frame-pics.js'; // the frame's pictures: his own short list in his browser (the room round)
import { Radio, VOLS } from './radio.js'; // (the radio in the start menu: the snap round)
import { createWorld, upOf } from './things/world.js';
import { KINDS, kindOf } from './things/kinds.js'; // the things' physics, on the host's page (the things round) // the keymap (what sits on which key, the chip text)
import { installEtiketa, SOUND_ICON } from './etiketa.js'; import { loadLettering } from './lettering.js'; // (the looks round) the matchbox labels everything flat is made of, and the game's own letters
import { createAway } from './away.js'; // was the page away (the snap round)
import { bodyIdOf, customOf, isCustom } from './view/custom.js'; // (people made in the place he walks in; alone there are none)
import { createQuality, gpuName, LEVELS } from './quality.js'; // KVALITET (the looks round)
import * as MM from './mouse-map.js'; // the things' mouse: which button takes, uses, tosses (the table-life round; his to edit)

export const PUBLIC_URL = 'https://akibaki123.github.io/crossroads/mau-mau/';
const KEY = 'game-review/mau-mau/settings';
const params = new URLSearchParams(location.search);
let QUAL = null; // KVALITET (quality.js), once the 3D table is there
let lentQ = null; const seatQuality = (q) => { if (!QUAL || q === lentQ || params.has('q')) return; lentQ = q; QUAL.lend(q); }; // (the place's own setting: 0, 1, 2, or -1 for none; said again only when it changed)
const PLAIN = params.has('plain'), FILM = params.has('film');
const SEAT = !FILM && window.SEAT || null; // (the place, 22 Dec: this page is open over the room he walks in: shared/seat.js, seat-play.js; null when the game runs alone)
const $ = (id) => document.getElementById(id);
installEtiketa(); const LETTERS = loadLettering(); // (awaited before the view paints its first name tag)
const canvas = $('game'), hud = $('hud'), menu = $('menu');
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const save = (o) => { try { localStorage.setItem(KEY, JSON.stringify(isCustom(o.cast) ? { ...o, cast: load().cast || 'zoki' } : o)); } catch { /* this visit only */ } };
const settings = { place: DEFAULT_PLACE, uletanje: true, scoring: 'wins', target: 300, seats: 4, cast: 'zoki', name: '', muted: false, volume: 0.6, sfx: 0.8, people: 1, music: 1, ...load() };
// his 18 Dec 02:38 ("set the default volume here for everyone"): the mix defaults are JAČINA 0.6, ZVUCI 0.8, MUZIKA 1, and every player gets them ONCE, saved settings
// included (the marker soundMix says it happened); a change he makes afterwards sticks. His mute is left as it is.
const SOUND_MIX = 2;
if (settings.soundMix !== SOUND_MIX) { settings.volume = 0.6; settings.sfx = 0.8; settings.music = 1; settings.soundMix = SOUND_MIX; save(settings); }
initLang(settings, save);
// the place around the table (the room round): his saved choice, or ?place= for a test; a friend's screen shows the host's (ses.place, the welcome)
// (the drunk-high round) ?tipsy=<glasses>,<hits>: he starts a game at that drunk level and that many hits of the joint (tests, and him reaching any stage at once)
const TIPSY_TEST = parseTipsy(params.get('tipsy'));
function tipsyStart(g, me) { if (!TIPSY_TEST || !g.seats[me]) return; g.seats[me].dk = { c: TIPSY_TEST[0], at: g.now, d: [] }; if (view && view.tipsy) view.tipsy.startAt(TIPSY_TEST[1]); }
const PLACE_TEST = params.get('place') ? cleanPlace(params.get('place')) : null;
const myPlace = () => PLACE_TEST || cleanPlace(settings.place);
const curPlace = () => (ses.mode === 'friend' && ses.place ? ses.place : myPlace());
// the room's picks (the lab: which version of each piece), one line in his browser
const PICKS_KEY = 'game-review/mau-mau/room-picks';
const loadPicks = () => { try { return parsePicks(localStorage.getItem(PICKS_KEY) || ''); } catch { return {}; } };
const savePicks = (p) => { try { localStorage.setItem(PICKS_KEY, picksLine(p)); } catch { /* this visit only */ } };
// (the online round, 22 Dec) the host's page refreshed by mistake: its table lies in the tab's own history entry (saveTable), and opens again where it
// was: the same link, the same cards, every friend back in his chair by himself. The table's clock goes on from where it stopped (CLOCK0)
const SAVED = SEAT ? SEAT.who.saved || null : (() => { try { const m = history.state && history.state.mm, nav = performance.getEntriesByType('navigation')[0]; return m && nav && nav.type === 'reload' && Date.now() - m.at < 600000 && !params.has('join') && !params.has('film') ? m : null; } catch { return null; } })();
const CLOCK0 = SAVED ? SAVED.now - performance.now() / 1000 : 0;
const realNow = () => CLOCK0 + performance.now() / 1000;
const tel = (tag, cls, sr) => { const e = el(tag, cls, tr(sr)); e.dataset.t = sr; return e; }; // a text that repaints itself when the language changes (retext)
function retext() { for (const e of document.querySelectorAll('[data-t]')) { const v = tr(e.dataset.t); if (e.textContent !== v) e.textContent = v; } }

// ---------------------------------------------------------------------------------------------
// the picture
let viewMod = null, view = null, viewNote = '', sound = null;
async function loadView() {
  await LETTERS;
  if (!PLAIN) {
    try { viewMod = await import('./view/index.js'); } catch (err) { viewNote = 'The 3D table did not load (' + (err && err.message ? err.message.slice(0, 80) : 'error') + '): this is the plain table.'; console.warn(err); }
  }
  if (!viewMod) viewMod = await import('./plain-view.js');
  // optional extras for the picture: what people say and the sound
  let lines = null, audio = null;
  const [li, au] = await Promise.all([import('./lines.js').catch(() => null), import('./audio.js').catch(() => null), viewMod.preparePlace ? viewMod.preparePlace(curPlace()) : null]);   // (together; and the room's versions before the room is built, or it was built twice)
  lines = li; try { if (au) audio = au.createAudio(); } catch { /* not there */ }
  if (params.get('things') === 'glb' && viewMod.loadGlbLooks) { try { console.info('[things] .glb looks:', (await viewMod.loadGlbLooks()).join(', ')); } catch (err) { console.warn('[things] the .glb looks did not load:', err); } } // (the things round's swap proof)
  const vo = { onIntent: (i) => sendIntent(i), lines, audio, film: FILM, place: curPlace(), roomPicks: loadPicks(), onRoomPicks: (p) => { savePicks(p); if (ses.host && view.placeId === 'soba' && view.place.effective) ses.host.sendRoom(picksLine(view.place.effective())); } };
  view = SEAT && viewMod.viewSteps ? await SEAT.slices(viewMod.viewSteps(canvas, vo)) : viewMod.createView(canvas, vo);
  setupLab();
  // the clock his own plays are timed by (the host's real clock; a friend's estimate of it): a bot's swipe touches the pile on his
  // screen at the moment the engine counts it (flow.lateBy, the mpfix round)
  view.clockNow = () => (ses.mode === 'friend' ? (ses.guest && ses.guest.offset != null ? ses.guest.hostNow() : null) : ses.mode === 'film' ? ses.clock : realNow());
  // KVALITET: his choice, or the game's own (quality.js); ?q=0|1|2 for a test, the film mode draws VISOK
  if (view.setQuality) { QUAL = createQuality({ settings, save, gpu: gpuName(view.renderer), fixed: params.has('q') ? Number(params.get('q')) : FILM ? 2 : null, apply: (q) => { view.setQuality(q); const b = $('menuPanel'); if (b && !b.classList.contains('off') && panelView === 'main') fillMenuPanel(); } }); view.setQuality(QUAL.level); }
  view.hudLeftFrac = hudLeftFrac;
  view.audio = audio;
  view.onPhoto = (url) => addPhonePhoto(url);   // (the phone round: R on his phone's camera puts the photo in the frame, in SOBA)
  window.addEventListener('resize', () => view.resize && view.resize());
  // the sound: the events played through audio.js (sound-director.js), unlocked by every click or key
  sound = createSoundDirector({ audio, me: () => ses.me, castOf: (s) => (ses.table[s] ? bodyIdOf(ses.table[s].cast) : null), nSeats: () => ses.table.length, online: onLine });
  sound.setVolume(settings.volume); sound.setSfx(settings.sfx); sound.setPeople(settings.people); sound.setMusic(settings.music); sound.muted = settings.muted;
  view.onVoice = (q) => sound.voice(q);   // (the talk round: a person's voice, asked for by his own beat as his mouth opens: view/talk.js)
  const unlock = () => sound.unlock();
  window.addEventListener('pointerdown', unlock, true);
  window.addEventListener('keydown', unlock, true);
}
// the things' physics (CONTRACT.md "Things"): Rapier from vendor/rapier through the import map; if it does not start, the things still take, carry,
// put down and fly an arc (src/things/world.js without it), and this says why
let RAPIER = null;
async function loadRapier() {
  if (params.has('nophys')) { console.info('[things] ?nophys: the things move without physics'); return; }
  try { const m = await import('rapier'); const R = m.default || m; await R.init(); RAPIER = R; }
  catch (err) { console.warn('[things] the physics (Rapier) did not start, so the things move without it:', err && err.message ? err.message : err); }
}
function newWorld(n) { const walls = wallsOf(curPlace()); try { ses.world = createWorld({ n, R: RAPIER, walls }); } catch (err) { console.warn('[things] no physics world:', err); ses.world = createWorld({ n, R: null }); } if (view && view.setThingsWorld) view.setThingsWorld(ses.world); }
// the host's world takes the engine's events, steps, and turns what came to rest and who got hit into the engine's events (to every screen)
function thingsTick(evs, dt) {
  const W = ses.world; if (!W || !ses.g) return [];
  for (const ev of evs) W.event(ev);
  W.step(dt);
  const { rested, bumps } = W.drain(), out = [];
  if (rested.length) { const ev = E.thingRest(ses.g, rested.map((id) => [id, W.pose(id)]).filter((r) => r[1])); if (ev) out.push(ev); }
  for (const b of bumps) out.push(E.thingBump(ses.g, b.id, b.seat, b.by));
  spillsTick(W, dt, out);
  return out;
}
// (the drinks round, 21 Dec; his "i think spilling is cool for drinks too") the host's physics tells the table what went over: a glass with rakija in it
// lying down runs out where its mouth is, the bottle on its side runs out a little at a time, a beer that goes over splashes once
function spillsTick(W, dt, out) {
  const g = ses.g, SP = ses.spillT || (ses.spillT = {});
  for (const id in g.things) {
    const T = g.things[id], p = T.by < 0 ? W.pose(id) : null; if (!p || id === 'radio' || kindOf(id) === 'joint') { SP[id] = 0; continue; }
    const up = upOf(p.slice(3)), K = KINDS[kindOf(id)]; if (up[1] > 0.5) { SP[id] = 0; continue; }
    const mouth = [p[0] + up[0] * K.h / 2, p[2] + up[2] * K.h / 2];
    if (/^shot/.test(id)) { if (T.lv > 1e-3) { const ev = E.thingSpill(g, id, mouth); if (ev) out.push(ev); } }
    else if (id === 'rakija') { if (T.lv > 1e-3 && (SP[id] = (SP[id] || 0) + dt) >= 0.5) { const ev = E.thingSpill(g, id, mouth, E.DRINK.LEAK * SP[id]); SP[id] = 0; if (ev) out.push(ev); } }
    else if (!SP[id]) { SP[id] = 1; const ev = E.thingSpill(g, id, mouth, 0.6); if (ev) out.push(ev); }
  }
}
const castList = () => (view && view.cast) || (viewMod && viewMod.cast) || CAST_IDS.map((id) => ({ id, name: id[0].toUpperCase() + id.slice(1), color: '#999' }));
const castName = (id) => { const c = castList().find((x) => x.id === bodyIdOf(id)); return c ? c.name : id; };

// ---------------------------------------------------------------------------------------------
// the session: solo (him and bots), host (him, friends, bots), friend, film
const ses = { place: null, mode: 'menu', g: null, runner: null, bots: null, host: null, guest: null, me: 0, snap: null, table: [], lastEaten: null, link: '', ended: false, clock: 0, hostFrame: null, fstep: -1, fbase: 0 };
function sendIntent(i) {
  if (!i || typeof i !== 'object') return;
  if (view && view.inputOff && view.inputOff()) return;   // (the drunk-high round: OUT or DEAD, nothing he does counts)
  // (the beers) a throw the engine refuses comes back to his view, so his hand puts the bottle back (a friend's: the host's `no` message)
  // (the things: a refused take, put or throw comes back the same way; the phones are things since the phone round)
  const beer = (i.type === 'prop' && i.g === 'beer') || i.type === 'thing' || i.type === 'roll', refused = (why) => { const f = view && (i.type === 'roll' ? view.rollRefused : i.type === 'thing' ? view.thingRefused : view.beerRefused); if (f) f({ id: i.id, act: i.act, why }); };
  if (ses.mode === 'friend') ses.guest.send(i);
  else if (beer && ses.runner && !(ses.host && ses.host.lobby)) ses.runner.push(ses.me, i, ses.mode === 'film' ? ses.clock : realNow(), { onRefuse: refused }); // (in a film too: the clips of his own throw)
  else if (ses.runner && ses.mode === 'film' && window.__filmPlay) ses.runner.push(ses.me, i, ses.clock);   // (test/game-film.mjs: his own plays, draws and holds count in a film too)
  else if (ses.runner && ses.mode === 'film' && ((i.type === 'prop' && i.g === 'seed') || i.type === 'up')) ses.runner.push(ses.me, i, ses.clock);   // (the chips round: in a film his chip thrown comes out of the bowl too)
  else if (ses.runner && ses.mode !== 'film' && !(ses.host && ses.host.lobby)) ses.runner.push(ses.me, i, realNow());
  else if (beer) refused('phase');
}
function deliver(events, snap) {
  const off = awayNow(); if (off && (events.length || snap)) ses.stale = true; // (the snap round: nothing is fed to the picture or the sound while the page is away)
  for (const ev of events) {
    if (!off) view.event(ev);
    if (sound && !off) sound.event(ev);
    if (ev.type === 'debt' && ev.left && ev.left[ses.me] != null && ses.mode !== 'film') hitPending = ev;
    if (ev.type === 'point' && ev.by === ses.me) setPointing(ev.target, false);
    if (ev.type === 'paid' && ev.eaten > 0) ses.lastEaten = { seat: ev.seat, eaten: ev.eaten, t: ev.t };
    if (ev.type === 'draw' && ev.why === 'caught') ses.lastEaten = { seat: ev.seat, eaten: ev.eaten || 2, t: ev.t };
    if (ev.type === 'draw' && (ev.cheat != null || ev.finger != null) && ses.fined) ses.fined(ev); // (caught with the hologram watch, or a finger at nobody: seat-play.js says it over the table)
    if (ev.type === 'join' || ev.type === 'leave') setTable(ses.mode === 'friend' ? ses.guest.table : tableOf(ses.g));
    feedEvent(ev);
  }
  if (snap) { ses.snap = snap; if (!off) view.apply(snap); }
  if (hitPending && ses.snap) { if (!off) showHit(hitPending, ses.snap); hitPending = null; }
}
let hitPending = null;
// the room's lab (room/lab.js): the panel that flips each piece between the builders' versions; in the room only
let lab = null;
async function setupLab() {
  if (PLAIN || !view || !view.place) return;
  try {
    const { createLab } = await import('./view/room/lab.js');
    lab = createLab({ view, startOpen: params.has('roomlab'), onFlip: () => { view.refreshSeats && view.refreshSeats(); } });
    document.body.append(lab.el); lab.sync();
    // (the looks round) the tab is for him: a friends' page (github.io) shows it only with ?roomlab in the address; the backquote key opens it anywhere
    if (location.hostname.endsWith('github.io') && !params.has('roomlab')) lab.el.classList.add('no-tab');
    const hook = () => { if (view.place && view.place.onChange && !view.place._labHook) { view.place._labHook = true; view.place.onChange((what) => { if (what === 'seats' || what === 'picks') view.refreshSeats && view.refreshSeats(); if (what === 'ready' || what === 'picks') lab.sync(); }); } };
    hook(); const t = setInterval(() => { hook(); lab.sync(); }, 700); lab.stop = () => clearInterval(t);
  } catch (err) { console.warn('[room] the lab did not load:', err); }
}
// ---- the frame on the room's wall (the room round): the picture it shows on THIS screen. Alone or hosting: his own list (the invented portrait first, then
// the pictures he added; the last one picked is the default), a click on the frame shows the next one. Hosting also sends the current one to the table.
// A friend's frame starts as the host's picture; his click switches his own screen to his own list (the default first, then on round through it), and after
// the last of them the frame goes back to the host's.
// TWO FRAMES (the walls round, his "picture here ... and its gonna hold different picture"): 'S', beside the TV (the uncle by default), and 'N', over the
// PC on the north wall (the seaside photo by default), each with its own list in his browser (frame-pics.js FRAME_KEYS) and, for a friend, its own step
// through it. The picker (start menu and MENI) asks which frame (framePick); a click on a frame flips that frame.
const FRAMES_OF = { S: FP.loadFrames(null, FP.FRAME_KEYS.S), N: FP.loadFrames(null, FP.FRAME_KEYS.N) };
const FRAMES = FRAMES_OF.S;
const FSTATE = { S: { step: -1, base: 0, host: null }, N: { step: -1, base: 0, host: null } };   // a friend's place in his own list (step -1: the host's picture)
let framePick = 'S';
const saveF = (w) => FP.saveFrames(FRAMES_OF[w], null, FP.FRAME_KEYS[w]);
function frameShown(w = 'S') {
  const F = FRAMES_OF[w], st = FSTATE[w];
  if (ses.mode === 'friend') return st.step < 0 ? st.host || null : FP.srcOf(F, (st.base + st.step) % FP.count(F));
  return FP.srcOf(F, F.last);
}
function applyFrame() {
  if (view && view.placeId === 'soba' && view.place.setPicture) { for (const w of ['S', 'N']) view.place.setPicture(frameShown(w), w); if (view.place.onPicture) view.place.onPicture(frameClick); }
}
let frameNoteEl = null, frameNoteT = 0;
function frameNote(text) {
  if (!frameNoteEl) { frameNoteEl = el('div', 'lb'); frameNoteEl.id = 'frameNote'; document.body.append(frameNoteEl); }
  frameNoteEl.textContent = text; frameNoteEl.style.opacity = '1'; clearTimeout(frameNoteT); frameNoteT = setTimeout(() => { frameNoteEl.style.opacity = '0'; }, 1800);
}
const DEFAULT_NAME = { S: 'PORTRET', N: 'MORE' };   // each frame's own invented default
function frameWhat(w = 'S') { // a line for the note: which picture is in that frame
  const F = FRAMES_OF[w], st = FSTATE[w];
  if (ses.mode === 'friend' && st.step < 0) return tr('SLIKA DOMAĆINA');
  const i = ses.mode === 'friend' ? (st.base + st.step) % FP.count(F) : F.last;
  return i === 0 ? tr(DEFAULT_NAME[w]) : tr('TVOJA SLIKA') + ' ' + i + '/' + F.pics.length;
}
function sendMyFrame(w = 'S') { if (ses.host) { const src = FP.srcOf(FRAMES_OF[w], FRAMES_OF[w].last); if (w === 'N') { if (ses.host.sendFrame2) ses.host.sendFrame2(src); } else ses.host.sendFrame(src); } }
function frameClick(w = 'S') {
  if (w !== 'N') w = 'S'; const F = FRAMES_OF[w], st = FSTATE[w];
  if (ses.mode === 'friend') {
    const n = FP.count(F);
    if (st.step < 0) { st.base = F.last; st.step = 0; } else if (st.step + 1 >= n) st.step = -1; else st.step++;
    // (a friend looking through his list does not change his default: that is the last picture he ADDED or, alone or hosting, flipped to)
  } else { FP.pick(F, FP.nextIndex(F, F.last)); saveF(w); sendMyFrame(w); }
  applyFrame(); frameNote(frameWhat(w));
}
// (the phone round) a photo from his phone into the south frame's list, as one of his own pictures: from there it is like any picture he added (the
// host's goes to every friend through sendFrame at 256 px, a friend's stays on his screen). True when it went in
function addPhonePhoto(url, w = 'S') {
  const F = FRAMES_OF[w], st = FSTATE[w];
  if (!FP.addPic(F, url)) return false;
  saveF(w); if (ses.mode === 'friend') { st.base = F.last; st.step = 0; } else sendMyFrame(w); applyFrame();
  return true;
}
function framePicking(after, w = framePick) { // the file picker: he chooses a picture on his own computer, it is scaled to 256 px, added to that frame's list and put in it
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
  inp.addEventListener('change', async () => {
    const f = inp.files && inp.files[0]; if (!f) return;
    try {
      const url = await FP.fileToJpeg(f), F = FRAMES_OF[w], st = FSTATE[w];
      if (FP.addPic(F, url)) { saveF(w); if (ses.mode === 'friend') { st.base = F.last; st.step = 0; } else sendMyFrame(w); applyFrame(); frameNote(view && view.placeId === 'soba' ? frameWhat(w) : tr('SLIKA JE DODATA')); }
    } catch { frameNote(tr('Slika se ne otvara')); }
    if (after) after();
  });
  inp.click();
}
function frameRemoving(after, w = framePick) { // his picture in that frame leaves its list (the frame's own default stays)
  const F = FRAMES_OF[w], st = FSTATE[w];
  const i = ses.mode === 'friend' && st.step >= 0 ? (st.base + st.step) % FP.count(F) : ses.mode === 'friend' ? 0 : F.last;
  if (FP.removePic(F, i)) { saveF(w); if (ses.mode === 'friend') st.step = st.step >= 0 ? -1 : st.step; else sendMyFrame(w); applyFrame(); frameNote(tr('SLIKA JE OBRISANA')); }
  if (after) after();
}
const frameInfo = () => ({ n: FRAMES_OF[framePick].pics.length, max: FP.MAX_PICS, on: FRAMES_OF[framePick].last, which: framePick, dflt: DEFAULT_NAME[framePick] });
const setFramePick = (w) => { framePick = w === 'N' ? 'N' : 'S'; };
function setTable(table, fresh = false) {
  // (the online round) the same people in the same chairs, only a name or who plays one changed: every screen stood still while the whole table was built again
  if (!fresh && view.setPeople && view.setPeople({ seats: table, you: ses.me, place: curPlace() })) { ses.table = table; showAim(); return; }
  ses.table = table; view.setTable({ seats: table.map((t) => ({ seat: t.seat, name: t.name, cast: t.cast, human: t.human })), you: ses.me, place: curPlace() });
  if (ses.mode === 'friend' && ses.roomPicks && view.placeId === 'soba' && view.place.setPicks) view.place.setPicks(ses.roomPicks); // (the host's picks for the room, on a friend's screen)
  applyFrame();
  if (lab) lab.sync();
  // (the mpfix round, 18 Dec) the rebuilt table shows what it showed before at once (the pile, the hands, the clouds): a friend's
  // screen gets the new table after the join's state, and waited for the next state (the clouds gone, the pile flown back in)
  if (ses.snap && ses.snap.seats && ses.snap.seats.length === table.length) view.apply(ses.snap);
}
// the seats of a new table: him first, then bots drawn from the other characters
function makeSeats(n, myCast, myName, seed) {
  const r = E.mulberry(seed), others = CAST_IDS.filter((c) => c !== bodyIdOf(myCast));   // (a person made in the place wears the body of one of them: that one stays away)
  for (let i = others.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [others[i], others[j]] = [others[j], others[i]]; }
  return [{ name: myName || castName(myCast), cast: myCast, human: true }, ...others.slice(0, n - 1).map((c) => ({ name: castName(c), cast: c, human: false }))];
}
function newTable(mode) {
  const seed = ses.stands ? ses.stands.seed : (Math.random() * 4294967296) >>> 0, standing = !!ses.stands; ses.stands = null; // (the place: the table he sits down to is already there: seat-play.js)
  const n = Math.max(2, Math.min(6, Number(settings.seats) || 4));
  const g = E.createGame({ seats: makeSeats(n, settings.cast, settings.name, seed), uletanje: settings.uletanje, scoring: settings.scoring, target: settings.target, seed, now: realNow() });
  { const R = menuRadio(false); if (R && R.on && g.radio) g.radio = { on: 1, st: R.st, vol: R.vol }; } // (the radio he put on in the menu plays on at the table: the table's radio starts as it is)
  tipsyStart(g, 0);
  ses.g = g; ses.me = 0; ses.mode = mode; ses.ended = false; ses.snap = null; ses.place = null; ses.roomPicks = null; ses.hostFrame = null; ses.fstep = -1; for (const w of ['S', 'N']) { FSTATE[w].step = -1; FSTATE[w].host = null; }
  ses.bots = createBots(g, { seats: [...Array(n).keys()].filter((s) => s !== 0), seed: seed ^ 0x51ed });
  ses.runner = createRunner({ game: g, bots: ses.bots, wait: () => (ses.host ? ses.host.wait() : 0) });
  setTable(tableOf(g), !standing); newWorld(n);
  deliver([], E.snapshotFor(g, 0));
}
function startSolo() { closeMenu(); newTable('solo'); showHud(); }

// ---- online, the host
export function onlineBlockedHere() {
  const h = location.hostname || '';
  if (/^(localhost|127\.|\[?::1\]?$)/.test(h) || h.endsWith('github.io')) return false;
  return /claude|anthropic/i.test(h) || location.origin === 'null' || location.protocol === 'blob:' || location.protocol === 'data:' || typeof RTCPeerConnection === 'undefined';
}
const netFor = () => (params.get('net') === 'bc' ? bcTransport({ delayMs: Math.max(0, Number(params.get('delay')) || 0), jitterMs: Math.max(0, Number(params.get('jitter')) || 0), loss: Math.max(0, Math.min(0.5, Number(params.get('loss')) || 0)) }) : inHouse(peerTransport({ sig: /^(localhost|127\.)/.test(location.hostname) ? Number(params.get('sig')) || 0 : 0 }), true));
function keepTest(u) { for (const k of ['net', 'delay', 'jitter', 'loss', 'sig', 'srv', 'plain']) if (params.has(k)) u.searchParams.set(k, params.get(k)); return u; }
async function startHost(old = null) {
  if (old) oldTable(old); else newTable('host');
  ses.host = createHost({ runner: ses.runner, hostSeat: 0, now: realNow, castName, people: { all: CAST_IDS, base: bodyIdOf, made: isCustom, ok: (c) => CAST_IDS.includes(c) || !!customOf(c) }, onChange: () => { if (ses.host.lobby) showLobby(); }, onEvents: (evs) => deliver(evs, E.snapshotFor(ses.g, 0)) });
  ses.host.build = BUILD;
  ses.host.frame = FP.srcOf(FRAMES, FRAMES.last); // (the table's frame is the host's picture: the welcome carries it)
  ses.host.frame2 = FP.srcOf(FRAMES_OF.N, FRAMES_OF.N.last); // (and the north frame's, in its own message)
  ses.host.place = myPlace(); ses.host.picks = view && view.placeId === 'soba' && view.place.effective ? picksLine(view.place.effective()) : ''; // (the room round: the welcome carries the host's place; his picks and frame follow it)
  ses.host.onHand = (seat, h) => { if (view && view.setHand) view.setHand(seat, h); };
  ses.host.onSel = (seat, m) => { if (view && view.setSel) view.setSel(seat, m.ids, m.n); };
  ses.host.onWho = (w) => { ses.who = w; whoChanged(); };
  ses.host.onReady = () => tryNewGame();
  ses.host.onTable = () => { setTable(tableOf(ses.g)); deliver([], E.snapshotFor(ses.g, 0)); };
  ses.host.lobby = old ? old.lobby : !SEAT;
  if (old) { // every friend's chair waits for him with his name (he knocks by himself within a second or two)
    for (const [tok, K] of old.kept) ses.host.kept.set(tok, { ...K, at: realNow() });
    ses.link = old.link; if (!ses.host.lobby) { closeMenu(); showHud(); push(el('span', 'amb', tr('Sto je opet otvoren'))); }
  }
  showLobby();
  try {
    const net = netFor();
    const open = () => net.host({ onLink: (L) => ses.host.addLink(L), onStatus: () => {}, ...(old ? { id: old.id } : {}) });
    let tbl = null; // (the same link: the server may take a few seconds to let go of the page before the refresh)
    for (let k = 0; !tbl; k++) { try { tbl = await open(); } catch (err) { if (!SEAT && (!old || k >= 8)) throw err; await new Promise((res) => setTimeout(res, SEAT ? Math.min(15000, 1500 * (k + 1)) : 1500)); } } // (in the place he plays with the bots meanwhile)
    ses.tableHandle = tbl;
    const u = keepTest(new URL(location.origin + location.pathname)); u.searchParams.set('join', tbl.id);
    ses.link = u.href;
    { const H = ses.host; window.addEventListener('pagehide', () => { if (ses.host !== H) return; saveTable(); H.close(); tbl.close(); }); if (ses.host !== H) { tbl.close(); return; } }
    if (SEAT) SEAT.say('table', { join: tbl.id });
    saveTable(); showLobby(); if (!ses.host.lobby) showHud();
  } catch (err) { ses.hostError = err; showLobby(); }
}
function retryHost() { try { ses.host.close(); } catch { /* it never opened */ } ses.hostError = null; ses.link = ''; startHost(); }
// the table as it is, into this tab's history entry (a refresh finds it there; closing the tab or leaving the table does not)
let savedAt = 0;
function saveTable() {
  if (ses.mode !== 'host' || !ses.host || !ses.tableHandle || ses.gone) return;
  savedAt = realNow();
  try {
    const names = new Map(ses.host.friends.filter((f) => f.seat >= 0).map((f) => [f.seat, f.name]));
    const kept = [...ses.host.kept].map(([tok, K]) => [tok, { ...K, named: K.named || names.has(K.seat) && names.get(K.seat) === K.name }]);
    const keep = SEAT ? (o) => SEAT.say('save', o.mm) : (o) => history.replaceState(o, '');
    keep({ mm: { at: Date.now(), now: realNow(), g: { ...ses.g, log: ses.g.log.slice(-120), out: null }, kept, id: ses.tableHandle.id, link: ses.link, lobby: ses.host.lobby, place: ses.host.place } });
  } catch (err) { console.warn('[online] the table was not saved for a refresh:', err && err.message); }
}
// (the place) his table is over but the page stays, ready for the next one: he may host again or sit down at a friend's
function endTable() {
  if (ses.host) { try { ses.host.close(); } catch { /* gone */ } } if (ses.tableHandle) { try { ses.tableHandle.close(); } catch { /* gone */ } }
  ses.host = ses.tableHandle = ses.runner = ses.bots = ses.g = ses.world = null; ses.link = ''; ses.snap = null; ses.me = 0; ses.ended = false; ses.wantNew = false; ses.mode = 'menu'; hud.classList.add('off'); $('end').classList.add('off'); menu.classList.remove('off'); if (view && view.setThingsWorld) view.setThingsWorld(null);
}
function forgetTable() { ses.gone = true; try { history.replaceState(null, ''); } catch { /* */ } }
function oldTable(m) {
  const g = m.g, n = g.n; ses.g = g; ses.me = 0; ses.mode = 'host'; ses.ended = false; ses.snap = null; ses.place = null; ses.roomPicks = null; ses.hostFrame = null; ses.fstep = -1;
  const names = new Map([...m.kept].filter(([, K]) => K.named).map(([, K]) => [K.seat, K.name]));
  for (const S of g.seats) if (S.human) E.vacate(g, S.seat); // (nobody holds anything across the refresh)
  for (const S of g.seats) if (S.seat !== 0 && S.human) E.setSeat(g, S.seat, { human: false, connected: false, name: names.get(S.seat) || S.name });
  ses.bots = createBots(g, { seats: [...Array(n).keys()].slice(1), seed: g.seed ^ 0x51ed });
  ses.runner = createRunner({ game: g, bots: ses.bots, wait: () => (ses.host ? ses.host.wait() : 0) });
  setTable(tableOf(g), true); newWorld(n);
  for (const id in g.things) { const T = g.things[id]; if (T.p) ses.world.event({ type: 'thing', act: 'put', id, by: 0, at: T.p.slice(0, 3) }); }
  deliver([], E.snapshotFor(g, 0));
}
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
  if (btn) btn.textContent = ok ? tr('KOPIRANO') : tr('KOPIRAJ');
  return ok;
}
// ---- how everyone is (session.js `who`): the note on his forehead (the view), the list in MENI, the marks on the end board
ses.who = [];
const whoOf = (seat) => (ses.who || []).find((w) => w[0] === seat) || null;
function whoChanged() {
  if (view && view.setWho) view.setWho(ses.who);
  if (ses.mode === 'host' && ses.host && ses.host.lobby) { const k = JSON.stringify(ses.who.map((w) => [w[0], w[1]])); if (k !== ses.whoKey) { ses.whoKey = k; showLobby(); } }
  if (!$('menuPanel').classList.contains('off') && panelView === 'main') fillPeople();
  updateReady(); tryNewGame();
}
// a new game: everyone there says SPREMAN; the host's NOVA IGRA starts it at once when they have, else it waits for them (a second press doesn't wait)
const friendsHere = () => (ses.who || []).filter((w) => w[0] !== 0 && w[1] === 'here');
function tryNewGame(now = false) {
  if (ses.mode !== 'host' || !ses.snap || ses.snap.phase !== 'matchEnd' || !(ses.wantNew || now)) return;
  if (!now && friendsHere().some((w) => !w[3])) { updateReady(); return; }
  ses.wantNew = false; ses.host.newGame(); $('end').classList.add('off');
  deliver(E.newMatch(ses.g, ses.runner.engineNow), E.snapshotFor(ses.g, ses.me)); ses.host.send([], true);
}
function updateReady() {
  const end = $('end'); if (end.classList.contains('off') || (ses.mode !== 'host' && ses.mode !== 'friend')) return;
  for (const r of end.querySelectorAll('.r')) { const w = whoOf(Number(r.dataset.seat)), m = r.querySelector('.rdy'); if (m) m.textContent = !w || w[0] === 0 ? '' : w[1] !== 'here' ? '…' : w[3] ? '✓' : '·'; }
  const b = end.querySelector('button'); if (!b) return;
  if (ses.mode === 'friend') { const w = whoOf(ses.me); b.textContent = w && w[3] ? tr('SPREMAN ✓ ČEKAMO DOMAĆINA') : tr('SPREMAN ZA NOVU IGRU'); b.classList.toggle('done', !!(w && w[3])); }
  else { const L = friendsHere().filter((w) => !w[3]).map((w) => nameOf(w[0])); b.textContent = ses.wantNew && L.length ? tr('ČEKAMO: {names} · KRENI ODMAH', { names: L.join(', ') }) : tr('NOVA IGRA'); }
}
// ---- online, a friend
// his seat's secret, kept in his browser, so the link opened again (a refresh, a closed laptop, a new tab) puts him back in his chair. A second page of the
// same browser at the same table is somebody else
const SEAT_KEY = 'game-review/mau-mau/seat';
const readSeats = (id) => { try { const m = JSON.parse(localStorage.getItem(SEAT_KEY)); return m && m.id === id && m.seats ? m : { id, seats: {} }; } catch { return { id, seats: {} }; } };
// whose page still lives: it holds a browser lock on its seat's secret, which goes with the page (a time stamp called a slow page dead: on a busy machine a
// second friend in the same browser sat down as the first). No locks: a stamp of the last 15 s
const seatLocks = new Set();
function holdSeat(tok) {
  if (seatLocks.has(tok)) return Promise.resolve(true);
  if (!navigator.locks) return Promise.resolve(Date.now() - ((Object.values(readSeats(ses.seatId).seats).find((x) => x.tok === tok) || {}).live || 0) > 15000);
  return new Promise((res) => { navigator.locks.request('mm-seat-' + tok, { ifAvailable: true }, (l) => { if (!l) { res(false); return; } seatLocks.add(tok); res(true); return new Promise(() => {}); }).catch(() => res(false)); });
}
async function loadSeat(id) {
  ses.seatId = id; const t = Date.now(), L = Object.values(readSeats(id).seats).filter((x) => t - x.at < 6 * 3600000).sort((x, y) => y.at - x.at);
  const again = !!SEAT || (performance.getEntriesByType('navigation')[0] || {}).type === 'reload'; // (from the place: this page is a new one after his refresh)
  for (let k = 0; k < (again ? 4 : 1); k++) { for (const x of L) if (await holdSeat(x.tok)) return x; if (L.length && again) await new Promise((res) => setTimeout(res, 250)); } // (refreshed: the page before may take a moment to go)
  return null;
}
const saveSeat = (live) => { const R = ses.seatRec; if (!R) return; try { const m = readSeats(R.id), t = Date.now(); for (const k in m.seats) if (t - m.seats[k].at > 6 * 3600000) delete m.seats[k]; m.seats[R.tok] = { tok: R.tok, name: R.name, cast: R.cast, at: t, live: live ? t : 0 }; localStorage.setItem(SEAT_KEY, JSON.stringify(m)); } catch { /* this visit only */ } };
let early = null; // (the link's page: it knocks on the host's door while its picture is still loading)
function knock(id, tries = 3) {
  const net = netFor(), t0 = realNow();
  const go = async (k) => { try { return await net.join(id); } catch (err) { if (k + 1 >= tries || /gone|browser/.test(err && err.message)) throw err; await new Promise((res) => setTimeout(res, 700)); return go(k + 1); } };
  const p = go(0); p.catch(() => {}); return { id, p, t0 };
}
// his line broke, or the host's page went: his table stays on the screen, and he goes back to his chair by himself as soon as the host answers
const REJOIN = { FOR: 300, GAPS: [0, 1, 2, 3, 4] };
async function comeBack(id, why) {
  if (ses.back) return; const B = ses.back = { t0: realNow(), n: 0, why, now: null };
  while (ses.back === B) {
    const left = Math.ceil(REJOIN.FOR - (realNow() - B.t0)); if (left <= 0) break;
    backBanner(id, B, left);
    let link = null; try { link = await netFor().join(id, { timeoutMs: params.get('net') === 'bc' ? 2500 : 9000 }); } catch { link = null; }
    if (ses.back !== B) { if (link) link.close(); return; }
    if (link) { sitDown(id, link, { tok: ses.guest.tok, name: ses.guest.name, cast: ses.guest.cast }, true); return; }
    const gap = REJOIN.GAPS[Math.min(REJOIN.GAPS.length - 1, B.n++)]; await new Promise((res) => { B.now = res; setTimeout(res, gap * 1000); });
  }
  if (ses.back === B) { ses.back = null; banner(tr('Domaćin je otišao'), tr('Sto je nestao · otvori novi link da opet igrate')); bannerButton(tr('PROBAJ PONOVO'), () => comeBack(id, why)); }
}
function backBanner(id, B, left) {
  if (B.why === 'closed') banner(tr('Domaćin je otišao'), tr('Ako se vrati, ulaziš sam na svoje mesto · čekam još {n} s', { n: left }));
  else banner(tr('Pukla je veza'), tr('Bot čuva tvoje mesto · vraćam te za sto…'));
  if (B.n > 0) bannerButton(tr('PROBAJ ODMAH'), () => { if (B.now) B.now(); });
}
function bannerButton(text, fn) { const b = el('button', 'lb must', text); b.addEventListener('click', fn); $('banner').appendChild(b); }
const hideBanner = () => $('banner').classList.add('off');
async function startFriend(id) {
  ses.mode = 'friend'; ses.snap = null; ses.hostFrame = null; ses.fstep = -1; for (const w of ['S', 'N']) { FSTATE[w].step = -1; FSTATE[w].host = null; } ses.world = null; if (view && view.setThingsWorld) view.setThingsWorld(null); // (a friend has no physics: the host's stream)
  if (ses.guest) { try { ses.guest.leave(); } catch { /* gone */ } ses.guest = null; }
  if (ses.syncTimer) clearInterval(ses.syncTimer);
  ses.back = null; ses.who = []; if (!SEAT) M.connecting();
  let link; const K = early && early.id === id ? early : knock(id); early = null;
  try { link = await K.p; } catch (err) { if (SEAT) { SEAT.say('failed', { why: 'line' }); return; } M.error(err, () => startFriend(id)); return; }
  const rec = ses.seatRec && ses.seatRec.id === id ? ses.seatRec : await loadSeat(id);
  sitDown(id, link, { tok: rec ? rec.tok : undefined, name: rec ? rec.name : settings.name, cast: rec && !isCustom(settings.cast) ? rec.cast : settings.cast }, !!rec || !!SEAT);
}
// a link to the host: the form (his name, his person), or straight back to his own chair (back)
function sitDown(id, link, who, back) {
  const G = createGuest({ link, name: who.name, cast: who.cast, nowLocal: realNow, ...(who.tok ? { tok: who.tok } : {}) });
  if (ses.syncTimer) clearInterval(ses.syncTimer);
  const again = !!ses.back; ses.guest = G; G.build = BUILD;
  const inMenu = () => !menu.classList.contains('off');
  G.onWelcome = (m) => {
    if (m.v !== PROTO) { ses.back = null; if (inMenu()) M.error('version', () => location.reload()); else banner(tr('DRUGA VERZIJA IGRE'), tr('Osveži stranicu')); G.leave(true); return; } // (told before he fills anything in)
    ses.place = m.place ? cleanPlace(m.place) : 'stadion'; if (!again) ses.roomPicks = null;
    if (back) G.join(); else joinCard();
  }; // (the room round: the table's place is the host's; his own saved place stays as it was)
  G.onFrame = (j) => { ses.hostFrame = j || null; FSTATE.S.host = j || null; applyFrame(); if (view && view.placeId === 'soba' && FSTATE.S.step < 0 && j !== undefined) frameNote(tr('SLIKA DOMAĆINA')); }; // (the host's picture: the table's frame)
  G.onFrame2 = (j) => { FSTATE.N.host = j || null; applyFrame(); }; // (the walls round: the host's picture in the north frame)
  G.onRoom = (line) => { ses.roomPicks = parsePicks(line); if (view && view.placeId === 'soba' && view.place.setPicks) view.place.setPicks(ses.roomPicks); };
  G.onSeat = (m) => {
    if (m.t === 'full' && SEAT) { ses.back = null; SEAT.say('failed', { why: 'full' }); return; }
    if (SEAT) SEAT.say('hostback');
    if (m.t === 'full') { ses.back = null; if (inMenu()) M.joinError('full', () => startFriend(id)); else { banner(tr('STO JE PUN'), tr('Neko je seo na tvoje mesto')); bannerButton(tr('PROBAJ PONOVO'), () => { G.leave(true); comeBack(id, 'line'); }); } return; }
    ses.back = null; hideBanner(); ses.seatRec = { id, tok: G.tok, name: G.name, cast: G.cast }; ses.seatId = id; holdSeat(G.tok); saveSeat(true);
    if (again && view.flow) view.flow.pending.clear(); // (a card he let go of while the line was dead never got there: it is in his hand)
    ses.stale = again; if (document.hidden) G.setAway(true); netChip(null);
    const moved = ses.me !== m.you; ses.me = m.you; setTable(m.table, moved); // the screen changes with the first state: a waiting list until the host starts, the table if he already did
  };
  G.onTable = (t) => { if (ses.me >= 0) setTable(t); M.joinTable(t); };
  G.onWho = (w) => { ses.who = w; whoChanged(); };
  G.onLine = (l) => { netChip(l === 'bad' ? tr('LOŠA VEZA…') : null); };
  G.onHand = (seat, h) => { if (view && view.setHand) view.setHand(seat, h); };
  G.onSel = (seat, m) => { if (view && view.setSel) view.setSel(seat, m.ids, m.n); };
  G.onRefused = (m) => { if (view && view.beerRefused && m.g === 'beer') view.beerRefused({ id: m.id, why: m.why }); }; // (the beers: the host refused his throw; the phones: his grab)
  G.onThings = (m) => { if (view && view.thingPoses) view.thingPoses(m); }; // (the things: the host's stream of the moving ones)
  { const o = G.onRefused; G.onRefused = (m) => { o(m); if (view && view.thingRefused && m.g === 'thing') view.thingRefused({ id: m.id, act: m.act, why: m.why }); if (view && view.rollRefused && m.g === 'roll') view.rollRefused(m); }; } // (the things: a refused take, put or throw)
  G.onState = (snap, events) => {
    if (ses.me < 0) return;
    deliver(events, snap);
    if (inMenu()) { if (snap.phase === 'lobby') { if (back && !M.joinWaits()) joinCard(); M.joinSeated(G.table, ses.me); } else { closeMenu(); showHud(); } }
  };
  G.onClosed = (why) => {
    clearInterval(ses.syncTimer); netChip(null);
    if (why === 'version') { ses.back = null; if (inMenu()) M.error('version', () => location.reload()); return; }
    if (why === 'chair') { ses.back = null; const again2 = () => { hideBanner(); comeBack(id, 'line'); }; if (inMenu()) M.error('chair', () => startFriend(id)); else { banner(tr('Tvoje mesto igra bot'), tr('Domaćin ga je dao botu dok te nije bilo')); bannerButton(tr('VRATI ME'), again2); } return; }
    if (SEAT) SEAT.say('hostgone', { why });
    if (ses.back) { ses.back = null; } // (the line broke again on the way back)
    if (ses.me >= 0 && !inMenu()) comeBack(id, why); // (he was at the table: back to his chair by himself)
    else if (ses.me >= 0) startFriend(id); // (he was waiting for the start: knocks again)
    else M.error(why === 'closed' ? why : 'gone', () => startFriend(id));
  };
  if (!again) ses.me = -1;
  G.sync(); let n = 0; const quick = setInterval(() => { if (++n > 4 || G.closed) clearInterval(quick); else G.sync(); }, 120); // (the clocks matched at once, then kept)
  ses.syncTimer = setInterval(() => { G.sync(); if (ses.me >= 0) saveSeat(true); }, 1000);
}
window.addEventListener('pagehide', () => { if (ses.mode === 'friend' && ses.guest) { saveSeat(false); ses.guest.leave(!ses.leaving); } });
// a word at the top while the line is bad (what he does now may come late)
let chipEl = null;
function netChip(text) { if (!chipEl) { if (!text) return; chipEl = el('div', 'lb red'); chipEl.id = 'netChip'; $('top').appendChild(chipEl); } chipEl.textContent = text || ''; chipEl.classList.toggle('off', !text); }
// is he looking? another tab or window over the page at once, the page in sight but something else in front after 20 s
let blurAt = 0, wasAway = false;
function awayTick() {
  const away = document.hidden || (blurAt > 0 && realNow() - blurAt > 20);
  if (away === wasAway) return; wasAway = away;
  if (ses.mode === 'host' && ses.host) ses.host.setAway(away); else if (ses.mode === 'friend' && ses.guest) ses.guest.setAway(away);
}
window.addEventListener('blur', () => { blurAt = realNow(); }); window.addEventListener('focus', () => { blurAt = 0; awayTick(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) blurAt = 0; awayTick(); });
function joinCard() {
  const G = ses.guest, w = G.welcome;
  M.join({ host: w.host, mode: w.mode, table: G.table || w.table, place: w.place ? cleanPlace(w.place) : 'stadion', onJoin: (name, cast) => { G.name = name.slice(0, 16); G.cast = cast; save(settings); G.join(); } });
}

// ---------------------------------------------------------------------------------------------
// the menu
function closeMenu() { menu.classList.add('off'); menu.innerHTML = ''; menuScene(false); }
// BEHIND THE MENU (the looks round, 22 Dec): the place he picked, live, from a camera of its own (no table stands yet), soft and cheap: drawn at half the
// screen's points and 20 times a second (the person on the menu's stage has his own small picture, menu.js). It all goes back the moment a game starts.
const inMenu = () => !menu.classList.contains('off');
const MENU_CAM = { stadion: { at: [-2.6, 1.75, 5.2], look: [3.2, 2.9, -14], fov: 50 }, soba: { at: [-0.9, 1.5, 1.45], look: [0.75, 1.05, -2.4], fov: 58 } };
let menuCam = false, menuDt = 0;
function menuScene(on) {
  if (!view || !view.renderer || !view.setPlace || on === menuCam) return;
  menuCam = on; menuDt = 1;
  view.camOverride = on ? (cam) => { const C = MENU_CAM[view.placeId] || MENU_CAM.stadion, t = view.T; cam.position.set(C.at[0] + Math.sin(t * 0.11) * 0.12, C.at[1] + Math.sin(t * 0.17) * 0.03, C.at[2]); cam.lookAt(...C.look); if (cam.fov !== C.fov) { cam.fov = C.fov; cam.updateProjectionMatrix(); } } : null;
  if (!on && QUAL && view.setQuality) view.setQuality(QUAL.level); else view.renderer.setPixelRatio(on ? 0.5 : Math.min(2, window.devicePixelRatio || 1)); window.dispatchEvent(new Event('resize'));
}
function menuFrame(dt) { menuScene(true); menuDt += dt; if (menuDt < 0.05) return; view.frame(Math.min(0.1, menuDt)); menuDt = 0; }
// his pick of MESTO shows behind the menu at once (the table is built in it when the game starts)
function menuPlace() { if (view && view.setPlace && inMenu() && ses.mode !== 'friend') { try { view.setPlace(myPlace()); applyFrame(); } catch (err) { console.warn('[menu] the place did not change:', err); } } }
// the screens themselves (the front, the lobby, the friend's) are src/menu.js; this is what they call back into
// the PRAVILA screen: its own layer above the menu and the HUD; Esc / ZATVORI put him back where he was
const RULES = createRules({ settings, save });
window.__mmRules = RULES;
const HOLD_HINT = createHoldHint(document.body);
const HELP = createHelp({ layer: document.getElementById('help'), hudEl: document.getElementById('hud'), getView: () => view, getHandBox: () => handBox(), keys: K, settings });
document.getElementById('helpBtn').addEventListener('click', () => HELP.toggle()); // (the checks open and read it)
// what its top strip says: nothing from the start menu; paused (solo, MENI had paused the game); or, with the game running
// (online), that it runs on, with his own clock as the HUD shows it (TVOJ RED / VUČEŠ ...)
function rulesStatus() {
  if (hud.classList.contains('off')) return null;
  let i = null; try { i = typeof pauseInfo === 'function' ? pauseInfo() : null; } catch { i = null; }
  if (i && i.paused) return { kind: 'paused' };
  const cue = $('cue'), cueText = cue.classList.contains('off') ? '' : [cue.querySelector('.big'), cue.querySelector('.secs')].map((n) => (n ? n.textContent.trim() : '')).filter(Boolean).join(' ');
  return { kind: 'live', cue: cueText };
}
const openRules = () => RULES.open({ status: rulesStatus });
// ---- the radio in the start menu (the snap round, 20 Dec; his 20:22: "put option in menu to just play radio so i can chill and play music"). It is
// the table's own radio (the view's, src/radio.js: the same stations, Pink first, the same five buttons, the same volume steps), played from the
// menu's panel (menu.js radioPanel); a game he then starts takes it over as it is (newTable), so the music carries on. On the claude.ai test page
// the streams are blocked (as at the table): the panel says so.
let ownRadio = null;
function menuRadio(make = true) {
  const gm = view && view.gimmicks;
  if (gm && gm.getRadio) return make || gm._radio ? gm.getRadio() : null;
  if (!ownRadio && make) ownRadio = new Radio({ audio: view && view.audio }); // (the plain table has no radio of its own)
  return ownRadio;
}
export function radioBlockedHere() {
  const h = location.hostname || '';
  if (/^(localhost|127\.|\[?::1\]?$)/.test(h) || h.endsWith('github.io')) return false;
  return /claude|anthropic/i.test(h) || location.origin === 'null' || location.protocol === 'blob:' || location.protocol === 'data:';
}
const MENU_RADIO = {
  blocked: radioBlockedHere(), publicUrl: PUBLIC_URL,
  state() { const R = menuRadio(false); return R ? { ...R.state, status: R.status, name: R.name } : { on: 0, st: 0, vol: 3, status: 'off', name: '' }; },
  // a press of one of its five buttons ('pow', 'vdn', 'vup', 'prev', 'next'); off, only power does anything
  press(act) {
    const R = menuRadio(); if (!R) return false;
    const s = R.state; let st;
    if (act === 'pow') st = { ...s, on: s.on ? 0 : 1 };
    else if (!s.on) return false;
    else if (act === 'vdn' || act === 'vup') st = { ...s, vol: Math.max(1, Math.min(VOLS, s.vol + (act === 'vup' ? 1 : -1))) };
    else st = { ...s, st: R.step(act === 'next' ? 1 : -1) };
    const gm = view && view.gimmicks;
    if (gm && gm.radioSet) gm.radioSet(st); else R.set(st); // (the view's: with the hiss between stations)
    return true;
  },
};
const M = createMenu({ root: menu, settings, save, plain: PLAIN, has3d: () => !PLAIN && !!view && !!view.renderer, onRules: openRules, radio: MENU_RADIO, frameInfo, onAddPicture: framePicking, onRemovePicture: frameRemoving, onFramePick: setFramePick, onPlace: menuPlace, copy: (t) => copy(t), quality: { levels: LEVELS, get: () => (QUAL ? QUAL.level : null), set: (q) => { if (QUAL) { QUAL.set(q); menuCam = false; } } } });
function showMenu() {
  HELP.close();
  ses.mode = 'menu';
  M.front({
    note: viewNote,
    onPlay: startSolo,
    onFriends: () => {
      if (onlineBlockedHere()) return tr('Online igra ne radi na ovoj Claude stranici (blokira veze koje joj trebaju). Otvori javnu stranicu i tamo klikni IGRAJ SA DRUGARIMA: ') + PUBLIC_URL;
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
  dalje: '<svg viewBox="0 0 24 24"><path d="M3 12h15M12 5l7 7-7 7" stroke="#21130c" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  card: '<svg viewBox="0 0 24 24"><rect x="5.5" y="2.5" width="13" height="19" rx="2.2" fill="#f4f1ea"/><path d="M12 7.5l3.2 4.5-3.2 4.5-3.2-4.5z" fill="#d0141c"/></svg>',
  hand: '<svg viewBox="0 0 24 24"><g transform="translate(24 0) scale(-1 1)"><path d="M2.5 10.5h10" stroke="#f4f1ea" stroke-width="3.4" stroke-linecap="round"/><rect x="9" y="8.5" width="11" height="10" rx="3.2" fill="#f4f1ea"/><path d="M11 18.5c0 2 1.5 3 3.5 3" stroke="#f4f1ea" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M12.5 12.2h5M12.5 15h5" stroke="#0d111b" stroke-width="1.1" stroke-linecap="round"/></g></svg>',
  laugh: '<svg viewBox="0 0 30 24"><text x="22.5" y="5.6" font-size="5.6" font-weight="900" fill="#cf2a1c" font-family="Etiketa, Arial, sans-serif">HA</text><circle cx="14" cy="13" r="10" fill="#f6c443"/><path d="M8.2 10.6l2.8-1.5-2.8-1.4M19.8 10.6l-2.8-1.5 2.8-1.4" stroke="#3a1a12" stroke-width="1.7" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M7.6 13h12.8a6.4 6.4 0 0 1-12.8 0z" fill="#3a1a12"/><path d="M10.4 17.6a4 3 0 0 0 7.2 0z" fill="#e2483f"/><path d="M4.6 9.2c-2.2 1.6-2.4 3.4-1.4 4.4 1.2.6 2.4-.6 1.4-4.4z" fill="#5ec2ff"/><path d="M23.4 9.2c2.2 1.6 2.4 3.4 1.4 4.4-1.2.6-2.4-.6-1.4-4.4z" fill="#5ec2ff"/></svg>',
  point: '<svg viewBox="0 0 24 24"><g transform="translate(24 0) scale(-1 1)"><path d="M2.5 10.5h10" stroke="#f2c9a0" stroke-width="3.4" stroke-linecap="round"/><rect x="9" y="8.5" width="11" height="10" rx="3.2" fill="#f2c9a0"/><path d="M11 18.5c0 2 1.5 3 3.5 3" stroke="#f2c9a0" stroke-width="2.6" fill="none" stroke-linecap="round"/></g></svg>',
  insult: '<svg viewBox="0 0 24 24"><path d="M2.5 4.5h19v12H11l-5.5 4.5v-4.5h-3z" fill="#e2483f"/><text x="12" y="13.8" font-size="8.2" font-weight="900" text-anchor="middle" fill="#fff" font-family="Arial, sans-serif">#@!</text></svg>',
  // the sign plate and the sign wheel (17 Dec, the gestures round): drawn hands, the same on every machine
  bird: '<svg viewBox="0 0 24 24"><rect x="6" y="11" width="12" height="9.5" rx="3" fill="#f2c9a0"/><rect x="10" y="1.5" width="4.2" height="12" rx="2.1" fill="#f2c9a0"/><path d="M7.3 12.6h9.6" stroke="#c98d63" stroke-width="1.1" stroke-linecap="round"/><path d="M9.6 11.2v2.6M14.6 11.2v2.6" stroke="#c98d63" stroke-width="1" stroke-linecap="round"/><rect x="8.5" y="20" width="7" height="3.5" rx="1" fill="#3d4452"/></svg>',
  slit: '<svg viewBox="0 0 24 24"><circle cx="12" cy="7" r="5.2" fill="#f2c9a0"/><path d="M8.8 7.6h1.6M13.6 7.6h1.6" stroke="#3a1a12" stroke-width="1.4" stroke-linecap="round"/><path d="M9.5 9.2l1.4 1.2 1.1-1.1 1.1 1.1 1.4-1.2" stroke="#3a1a12" stroke-width="1" fill="none"/><rect x="9.7" y="12" width="4.6" height="4" fill="#f2c9a0"/><path d="M2 14.2h20" stroke="#e2483f" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="0.1 3.2"/><path d="M3 14.2c4 0 14 0 19 0" stroke="#e2483f" stroke-width="1.6"/><path d="M21.5 14.2l-4.5-2.2v4.4z" fill="#e2483f"/></svg>',
  ok: '<svg viewBox="0 0 24 24"><circle cx="9" cy="14" r="4.2" fill="none" stroke="#f2c9a0" stroke-width="3"/><rect x="12" y="3" width="3.2" height="10" rx="1.6" fill="#f2c9a0" transform="rotate(8 13.6 8)"/><rect x="15.6" y="4.2" width="3" height="9.4" rx="1.5" fill="#f2c9a0" transform="rotate(18 17 9)"/><rect x="18.6" y="6.6" width="2.6" height="8" rx="1.3" fill="#f2c9a0" transform="rotate(28 20 10.6)"/><rect x="11.8" y="12" width="7.6" height="8" rx="3" fill="#f2c9a0"/></svg>',
  wag: '<svg viewBox="0 0 24 24"><g transform="rotate(-14 12 20)"><rect x="10.3" y="2" width="3.6" height="12" rx="1.8" fill="#f2c9a0"/><rect x="7.5" y="11.5" width="9.5" height="9.5" rx="3" fill="#f2c9a0"/></g><path d="M4 6c-1.6 1.8-1.6 4.2 0 6M20 6c1.6 1.8 1.6 4.2 0 6" stroke="#cf2a1c" stroke-width="2" fill="none" stroke-linecap="round"/></svg>',
  clap: '<svg viewBox="0 0 30 24"><path d="M15 0.8l1.1 2.4 2.6-.6-1.6 2.1 2.2 1.4-2.6.3.3 2.6-2-1.7-2 1.7.3-2.6-2.6-.3 2.2-1.4-1.6-2.1 2.6.6z" fill="#cf2a1c"/><rect x="8.4" y="7.4" width="6.6" height="14" rx="3.2" fill="#f2c9a0" transform="rotate(-22 11.7 14.4)"/><rect x="15" y="7.4" width="6.6" height="14" rx="3.2" fill="#e3ad84" transform="rotate(22 18.3 14.4)"/><path d="M8.6 14.6l2.8 1.2M21.4 14.6l-2.8 1.2" stroke="#c98d63" stroke-width="1.3" stroke-linecap="round"/><path d="M4.4 8.6c-1.8 2.4-1.8 5.2 0 7.6M2 7.2c-2.6 3.4-2.6 7.6 0 11M25.6 8.6c1.8 2.4 1.8 5.2 0 7.6M28 7.2c2.6 3.4 2.6 7.6 0 11" stroke="#21130c" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>',
};
// the three plates: an icon each, labels in Serbian; they never change their look in any state
// DALJE (shown only when he may pass) and the POSLEDNJA KARTA bubble (always there, always the same)
// a key's chip: a <kbd> that always says the letter its action sits on now (the keymap, keys.js); a rebind repaints them all
const chip = (action) => { const k = el('kbd', null, K.labelOf(action)); k.dataset.act = action; return k; };
function refreshChips() { for (const k of document.querySelectorAll('kbd[data-act]')) { const t = K.labelOf(k.dataset.act); if (k.textContent !== t) k.textContent = t; } }
$('dalje').innerHTML = ICON.dalje; $('dalje').append(tel('span', null, 'DALJE'), chip('dalje'));
$('last').append(tel('span', null, 'POSLEDNJA KARTA!'), chip('last'));
$('menuBtn').textContent = ''; $('menuBtn').append(tel('span', null, 'MENI'), ' ', el('kbd', 'fixed', 'ESC')); // Esc is always MENI
// NISI REKAO (17 Dec 12:2x, the owner: "on a similar button if poslednja karta is on Q ... similar to the POSLEDNJA KARTA
// word cloud"; "seperate to other 3 ... because its a gameplay part"): a second bubble just above the first, key E.
// Always the same look, whatever is going on: it never hints when it would be right
$('nisi').append(tel('span', null, 'NISI REKAO!'), chip('nisi'));
// where his hand's own HUD sits: the view's handBox() if it has one ({ left, right, top, bottom } in px), else
// the hand's usual place; the bubble at its right end, level with the cards' tops; DALJE above its middle.
// --hud-right / --hud-bottom: the corner the bubble needs, which his hand keeps clear of (CONTRACT.md)
function handBox() {
  try { const b = view && view.handBox && view.handBox(); if (b && Number.isFinite(b.left) && Number.isFinite(b.top)) return b; } catch { /* */ }
  const W = window.innerWidth, H = window.innerHeight;
  return { left: W * 0.16, right: W * 0.58, top: H * 0.85, bottom: H };
}
// WHERE THE HUD STANDS. The sizes are read again only when something that has one shows, hides, changes its words or the window changes (hudSizes);
// a place is written only when it changed, so a frame in which nothing moves touches no style and asks for no layout.
let hudSz = null, hudKey = '';
const hudDirty = () => { hudKey = ''; };
const put = (e, k, v) => { const c = e._put || (e._put = {}); if (c[k] !== v) { c[k] = v; e.style[k] = v; } };
const STRIP = ['hit', 'picker', 'dalje', 'deal'];
function hudSizes() {
  let k = window.innerWidth + 'x' + window.innerHeight + getLang();
  for (const id of ['taunts', 'cue', ...STRIP]) k += '|' + ($(id).classList.contains('off') ? 0 : $(id).className + (id === 'cue' ? $(id).firstChild.textContent : id === 'hit' || id === 'deal' ? $(id).textContent.length : ''));
  if (k === hudKey) return hudSz;
  hudKey = k; hudSz = {};
  for (const id of ['last', 'nisi', 'taunts', 'cue', ...STRIP]) hudSz[id] = { w: $(id).offsetWidth, h: $(id).offsetHeight };
  hudSz.em = parseFloat(getComputedStyle($('nisi')).fontSize) || 16; hudSz.foot = window.innerHeight - $('taunts').offsetTop;
  return hudSz;
}
// the lowest pixel of the pile's top card on his screen: the strip under it is free table (the pile lies in the middle; W.pile itself wanders with the
// deck while it is cut)
let pileV = null;
function pileBottom() {
  const H = window.innerHeight; if (!view || !view.W || !view.camera || view.camYaw == null) return H * 0.66;
  pileV = pileV || view.W.pile.clone(); pileV.set(Math.sin(view.camYaw) * 0.13, 0.75, Math.cos(view.camYaw) * 0.13).project(view.camera);
  const y = (1 - pileV.y) / 2 * H; return y > 0 && y < H ? y : H * 0.66;
}
function placeHandUi() {
  const W = window.innerWidth, H = window.innerHeight, hb = handBox(), Z = hudSizes(), gap = Math.round(0.012 * W + 4), px = (v) => Math.round(v) + 'px';
  const lw = Z.last.w || 220, lh = Z.last.h || 40, lx = W - lw - gap; // (his 18 Dec 01:00: "move the nisi rekao and poslednja karta more to the right so they dont obstruct the view of whats on table": against the right edge)
  put($('last'), 'left', px(lx)); put($('last'), 'bottom', px(H - hb.top + gap * 0.4));
  // NISI REKAO just above, its right end a little past POSLEDNJA KARTA's so its tail drops beside that bubble
  put($('nisi'), 'left', px(Math.min(W - Z.nisi.w - gap * 0.5, lx + lw - Z.nisi.w + 2.4 * Z.em))); put($('nisi'), 'bottom', px(H - hb.top + gap * 0.4 + lh + 0.42 * Z.em));
  put($('cue'), 'bottom', px(Z.foot + gap * 0.7)); // TVOJ RED / VUČEŠ just above the taunts
  // the strip between the pile and his cards: DALJE, the symbols, the hit, the end of a hand. What doesn't fit between them (a big hand on a low window) shrinks
  const top = pileBottom() + 0.008 * H, cx = Math.min(W - 0.2 * W, Math.max(0.3 * W, (hb.left + hb.right) / 2));
  for (const id of STRIP) {
    const e = $(id); if (e.classList.contains('off')) continue;
    const win = id === 'deal' && e.classList.contains('win'), foot = win ? H * 0.975 : hb.top - 0.012 * H, room = foot - top, h = Z[id].h || 60, k = Math.max(0.6, Math.min(1, room / h));
    let x = cx; if (id === 'dalje' && !$('cue').classList.contains('off')) x = Math.max(cx, gap * 2 + Z.cue.w + Z.dalje.w / 2); if (win) x = W / 2;
    put(e, 'left', px(x)); put(e, 'bottom', px(H - foot)); put(e, 'scale', String(Math.round(k * 100) / 100));
  }
}
function layout() {
  hudDirty();
  const root = document.documentElement.style, last = $('last');
  const hidden = hud.classList.contains('off');
  if (hidden) { hud.style.visibility = 'hidden'; hud.classList.remove('off'); }
  const nisi = $('nisi'), w = Math.max(last.offsetWidth, nisi.offsetWidth), h = last.offsetHeight + nisi.offsetHeight + Math.max(4, 0.006 * window.innerHeight);
  if (hidden) { hud.classList.add('off'); hud.style.visibility = ''; }
  const pad = Math.round(0.012 * window.innerWidth + 4);
  root.setProperty('--hud-right', Math.round(w + 2 * pad) + 'px');
  root.setProperty('--hud-bottom', Math.round(h + 0.16 * window.innerHeight) + 'px');
  // the left stack's corner, which his fan keeps clear of (his 17:03: "cant see some of the cards cause of menu")
  { if (hidden) { hud.style.visibility = 'hidden'; hud.classList.remove('off'); }
    const st = $('taunts').getBoundingClientRect();
    if (hidden) { hud.classList.add('off'); hud.style.visibility = ''; }
    hudLeftFrac = st.width > 0 ? Math.min(0.3, (st.right + pad * 0.5) / window.innerWidth) : 0;
    if (view) view.hudLeftFrac = hudLeftFrac; }
}
let hudLeftFrac = 0;
layout();
window.addEventListener('resize', layout);
K.onChange(() => { refreshChips(); layout(); }); // a longer chip (SPACE) can widen the bubbles
if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
function showHud() {
  hud.classList.remove('off');
  // (the looks round) the taunts' words stand beside their pictures for his first games in this browser, then come with the mouse
  if (settings.keysSeen !== K.VERSION) { settings.keysSeen = K.VERSION; settings.hudSeen = 0; } // (new keys: the words come back for his next games)
  if (ses.mode !== 'film') { hud.classList.toggle('teach', (settings.hudSeen || 0) < 4); settings.hudSeen = Math.min(9, (settings.hudSeen || 0) + 1); save(settings); }
  layout();
  const lb = $('linkBox'); lb.innerHTML = '';
  if (ses.mode === 'host' && ses.link && !SEAT) { // (from the place friends just sit down)
    lb.classList.remove('off');
    const i = el('input'); i.readOnly = true; i.value = ses.link; const b = el('button', null, tr('KOPIRAJ')); b.dataset.help = 'copy'; b.addEventListener('click', () => copy(ses.link, b));
    lb.append(el('span', null, tr('LINK')), i, b);
  } else lb.classList.add('off');
}
function banner(text, small) { const b = $('banner'); b.innerHTML = ''; b.appendChild(document.createTextNode(text)); if (small) b.appendChild(el('small', null, small)); b.classList.remove('off'); }
// press, not click: a slab must answer the moment it is pressed, and look the same before and after
const onPress = (id, fn) => $(id).addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); fn(); });
onPress('last', () => sendIntent({ type: 'lastcard' }));
onPress('nisi', () => accusePointed());
onPress('dalje', () => sendIntent({ type: 'pass' }));
// NISI REKAO accuses whoever he points at, or whoever the mouse is on this moment (round 3: in a hurry he doesn't wait for the hand to go up); on nobody the
// bubble shakes its head: it says that a person is missing, never whether it would be right
const accusePointed = () => { const t = aimNow(); if (t >= 0) sendIntent({ type: 'accuse', target: t }); else { const n = $('nisi'); n.classList.remove('nobody'); void n.offsetWidth; n.classList.add('nobody'); } };

$('menuBtn').addEventListener('click', () => toggleMenuPanel());
$('soundBtn').addEventListener('click', () => { setSound({ muted: !settings.muted }); });
const picker = $('picker');
for (const [s, sym, c] of SUITS) { const b = el('button', 'lb ' + c, sym); b.append(el('kbd', 'fixed', String(picker.firstChild.childElementCount + 1))); // (round 3: 1-4 pick it, left to right)
  b.addEventListener('pointerdown', (e) => { e.preventDefault(); sendIntent({ type: 'suit', suit: s }); }); picker.firstChild.appendChild(b); }
picker.firstChild.dataset.help = 'suit';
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
  else aim.appendChild(tel('span', 'svi', 'SVI'));
}
const aimNow = () => { if (ses.pointing >= 0 || wheel) return ses.pointing; const s = soundPopOpen() ? -1 : personAt(mouse.x, mouse.y); return s === hover.block ? -1 : s; }; // who a key goes to: the one he points at, else the one under the mouse
const personAt = (x, y) => { const s = view ? view.seatAt(x, y) : -1; return s >= 0 && s !== ses.me ? s : -1; };
const hudLive = (e) => !hud.classList.contains('off') && menu.classList.contains('off') && !(e && e.target && e.target.closest && e.target.closest('#menu, #menuPanel, #sayBox, #soundPop, input'));
window.addEventListener('contextmenu', (e) => { if (hudLive(e)) e.preventDefault(); });
{ // the left stack (his calls of 17 Dec 03:2x and 12:10, and 14:53: "it should go znak uvreda smeh aplauz", znak the main
  // plate; one plate under another at the left edge, under TVOJ RED; the name he points at under them). Each plate's chip
  // is its key's letter now (keys.js)
  const t = $('taunts');
  const plate = (cls0, act, icon, label, labCls) => { const p = el('div', cls0 + ' lb'), ic = el('span', 'ic'); ic.innerHTML = icon; p.append(chip(act), ic, tel('span', labCls, label)); return p; };
  const zn = plate('tp big zn', 'znak', ICON.bird, 'ZNAK', 'lab');
  const ins = plate('tp small ins', 'uvreda', ICON.insult, 'UVREDA', 'w');
  const lg = plate('tp small', 'smeh', ICON.laugh, 'SMEH', 'w'), cl = plate('tp small', 'aplauz', ICON.clap, 'APLAUZ', 'w');
  for (const [node, kind] of [[lg, 'laugh'], [cl, 'clap']]) node.addEventListener('pointerdown', (e) => { if (e.button !== 0) return; e.preventDefault(); e.stopPropagation(); taunt(kind); });
  zn.addEventListener('pointerdown', (e) => { if (e.button !== 0) return; e.preventDefault(); e.stopPropagation(); toggleWheel('sign'); });
  ins.addEventListener('pointerdown', (e) => { if (e.button !== 0) return; e.preventDefault(); e.stopPropagation(); toggleWheel('insult'); });
  zn.dataset.help = 'znak'; ins.dataset.help = 'uvreda'; lg.dataset.help = 'smeh'; cl.dataset.help = 'aplauz';
  t.append(zn, ins, lg, cl, el('div', 'aim'));
  showAim();
}
const taunt = (kind, text) => sendIntent({ type: 'taunt', kind, target: aimNow(), ...(text ? { text } : {}) });
// a wheel line goes by its NUMBER (the engine keeps its Serbian text, each screen shows it in its own language); a typed one travels as text
const tauntLine = (line) => sendIntent({ type: 'taunt', kind: 'insult', target: ses.pointing, line, text: INSULTS[line][0] });
// a hand sign at whoever he points at (the table when nobody); sent from the wheel
const sign = (g) => { sendIntent({ type: 'taunt', kind: 'gesture', g, target: ses.pointing }); };
// the sign wheel's four (his order: the finger, the throat slit, OK, no no no), clockwise from the top
export const SIGNS = [['bird', 'SREDNJI PRST'], ['slit', 'MRTAV SI'], ['ok', 'OK'], ['wag', 'NE NE NE']]; // (the labels are Serbian keys: t(label))

// ---- the wheels (his calls of 17 Dec): the UVREDA or the ZNAK key (or its plate) opens one, the same key closes it, the other's key swaps to the other.
// A number sends at once; a swing of the mouse leans to an option and a click sends it; the right button or Esc closes. (round 3) the eight insults lie
// like the keys that pick them: 1 2 3 4 above, Z X C V below (5-8 pick those too), so the left hand never leaves its place. His own line is written in the
// middle: Enter starts the typing, Enter again sends it. (Laugh and clap are only on their keys: his 17:55.)
const wheelEl = $('wheel');
let wheel = null; // { x, y, kind: 'insult' | 'sign', pick: -1 | 0..7 }
// where the options stand, in the wheel's radius: the insults as two rows of four, the signs clockwise from the top
const SPOT = { insult: [[-1.5, -0.5], [-0.62, -0.98], [0.62, -0.98], [1.5, -0.5], [-1.5, 0.5], [-0.62, 0.98], [0.62, 0.98], [1.5, 0.5]], sign: [[0, -0.95], [1.3, 0], [0, 0.95], [-1.3, 0]] };
const wheelOpts = () => (wheel && wheel.kind === 'sign' ? SIGNS : INSULTS);
function openWheel(x, y, mode, kind = 'insult') { // (mode: from when a held key had a wheel of its own; nothing reads it)
  if (wheel || !ses.snap) return;
  if (kind === 'sign') return openSignWheel(x, y);
  const H = window.innerHeight, R = Math.max(130, 0.27 * H);
  { const side = Math.min(window.innerWidth / 2, R * 1.5 + 170); x = Math.max(side, Math.min(window.innerWidth - side, x)); } y = Math.max(R * 0.8 + 40, Math.min(H - R * 0.8 - 40, y));
  wheel = { x, y, pick: -1, R, kind, mx0: mouse.x, my0: mouse.y }; // where the mouse was: a lean counts only once it moves
  wheelEl.innerHTML = ''; wheelEl.style.left = x + 'px'; wheelEl.style.top = y + 'px';
  { const back = el('div', 'back'); back.style.width = Math.round(R * 2.5 + 300) + 'px'; back.style.height = Math.round(R * 1.6 + 150) + 'px'; wheelEl.appendChild(back); } // one dark disc behind the ring, so it reads as one menu, not scattered chips (JUDGE-2 item 4)
  { // his own line, in the middle: Enter starts the typing (the keys stay the wheel's until then), Enter sends, Esc stops typing
    const own = el('div', 'own lb'), inp = el('input'); inp.type = 'text'; inp.maxLength = E.TAUNT_TEXT_MAX; inp.placeholder = tr('napiši svoje…'); inp.tabIndex = -1;
    const ent = el('kbd', 'ent', 'ENTER ↵'); // (a key name)
    inp.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter') { e.preventDefault(); const t = E.cleanText(inp.value); if (t) { closeWheel(false); taunt('insult', t); } }
      else if (e.key === 'Escape') { e.preventDefault(); inp.blur(); }
    });
    inp.addEventListener('focus', () => own.classList.add('typing')); inp.addEventListener('blur', () => own.classList.remove('typing'));
    own.addEventListener('pointerdown', (e) => { if (e.button !== 0) return; e.stopPropagation(); setTimeout(() => inp.focus(), 0); });
    own.append(inp, ent); wheelEl.appendChild(own); wheel.own = inp;
  }
  INSULTS.forEach((pair, i) => {
    const [ox, oy] = SPOT.insult[i], o = el('div', 'opt lb');
    o.append(el('kbd', 'n', K.pickLabel(i)), el('span', 't', pickLang(pair))); // the key that picks it
    o.style.left = ox * R + 'px'; o.style.top = oy * R * 0.88 + 'px';
    wheelEl.appendChild(o);
  });
  // (no SMEH and APLAUZ plates in it: his 17:55, the keys H and U already send them at whoever he points at)
  helpAnchor();
  wheelEl.classList.remove('off');
  leanWheel(mouse.x, mouse.y);
}
// the sign wheel: the same dark disc and plates, four options (each with its drawn hand), no small plates
function openSignWheel(x, y) {
  const H = window.innerHeight, R = Math.max(110, 0.22 * H);
  x = Math.max(R * 1.3 + 110, Math.min(window.innerWidth - R * 1.3 - 110, x)); y = Math.max(R + 50, Math.min(H - R - 50, y));
  wheel = { x, y, pick: -1, R, kind: 'sign', mx0: mouse.x, my0: mouse.y };
  wheelEl.innerHTML = ''; wheelEl.style.left = x + 'px'; wheelEl.style.top = y + 'px';
  { const back = el('div', 'back'); back.style.width = Math.round(R * 2.6 + 260) + 'px'; back.style.height = Math.round(R * 2.3 + 120) + 'px'; wheelEl.appendChild(back); }
  { const hub = el('div', 'hub'); hub.append(chip('znak'), el('span', null, tr('zatvara'))); hub.style.flexDirection = 'column'; hub.style.gap = '0.2em'; wheelEl.appendChild(hub); } // the same key closes it
  SIGNS.forEach(([g, label], i) => {
    const [ox, oy] = SPOT.sign[i], o = el('div', 'opt sg lb'), ic = el('span', 'ic'); ic.innerHTML = ICON[g];
    o.dataset.g = g; o.append(el('kbd', 'n', String(i + 1)), ic, el('span', 't', tr(label)));
    o.style.left = ox * R + 'px'; o.style.top = oy * R + 'px';
    wheelEl.appendChild(o);
  });
  helpAnchor();
  wheelEl.classList.remove('off');
  leanWheel(mouse.x, mouse.y);
}
// a 4 px dot under the wheel's lowest option: the help's note about the wheel hangs from it
function helpAnchor() { const a = el('div', 'hp-anchor'); a.dataset.help = 'wheel'; a.style.cssText = `position:absolute;left:-2px;top:${Math.round(wheel.R * (wheel.kind === 'sign' ? 0.95 : 0.88) + 34)}px;width:4px;height:4px;`; wheelEl.appendChild(a); }
function leanWheel(mx, my) {
  if (!wheel) return;
  let pick = -1; const opts = [...wheelEl.querySelectorAll('.opt')];
  // the mouse right on an option picks it; otherwise (his 20:10: with a wheel open his arm is locked) a swing of the mouse, from where it was when the
  // wheel opened, leans to the option that way
  opts.forEach((o, i) => { const r = o.getBoundingClientRect(); if (mx >= r.left - 6 && mx <= r.right + 6 && my >= r.top - 6 && my <= r.bottom + 6) pick = i; });
  // (round 3: the mouse rests on a person when a wheel opens, so an option can open right under it: that one is nobody's pick until the mouse has left it)
  if (wheel.under === undefined) wheel.under = pick; if (pick !== wheel.under) wheel.under = -1; else if (pick >= 0) pick = -1;
  const sx = mx - wheel.mx0, sy = my - wheel.my0, L = Math.hypot(sx, sy);
  if (pick === -1 && L > WHEEL_SWING) { let best = -2; SPOT[wheel.kind].forEach(([ox, oy], i) => { const c = (sx * ox + sy * oy) / (L * Math.hypot(ox, oy)); if (c > best) { best = c; pick = i; } }); }
  wheel.pick = pick;
  opts.forEach((o, i) => o.classList.toggle('on', i === pick));
}
function closeWheel(send) {
  if (!wheel) return;
  const pick = wheel.pick, kind = wheel.kind; wheel = null;
  wheelEl.classList.add('off'); wheelEl.innerHTML = '';
  if (!send || pick === -1) return;
  sendOption(kind, pick);
}
// what a wheel's option does: a sign, or one of his lines
function sendOption(kind, pick) {
  if (kind === 'sign') return sign(SIGNS[pick][0]);
  tauntLine(pick);
}
const freeCentre = () => [Math.round((window.innerWidth - (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hud-right')) || 0)) / 2), Math.round(window.innerHeight * 0.45)];
const WHEEL_SWING = 40; // px of swing from where the mouse was when the wheel opened before it leans to an option (his 20:10)
// ZNAK and UVREDA (key or plate), his calls of 17:48-17:49: the key opens its wheel in the middle of the free screen, open for
// a number or a click; the same key again closes it ("you dont have to hold shit in both"); the other wheel's key swaps to it
function toggleWheel(kind) {
  if (!ses.snap) return;
  if (wheel && wheel.kind === kind) return closeWheel(false);
  if (wheel) closeWheel(false); else { const t = aimNow(); if (t >= 0 && t !== ses.pointing) setPointing(t); } // (the one under the mouse is who it is for, also before the hand is up)
  const [cx, cy] = freeCentre(); openWheel(cx, cy, 'click', kind);
}
// a pick (d = 0..7): with a wheel open, that option is sent at once at whoever he points at, and the wheel closes
function digitPick(d) { if (wheel && d < wheelOpts().length) { wheel.pick = d; closeWheel(true); } }
// the right button (pointer events give a down only for the first button pressed: a right press or let-go while the left one holds a thing
// comes as a move, so its edges are read from e.buttons on every pointer event; the glass fix, 20 Dec)
let rightHeld = false;
function rightEdge(e) {
  const UB = MM.useButton();   // (the use button: the right one as shipped; src/mouse-map.js)
  const now = e.buttons != null ? !!(e.buttons & UB.bit) : e.type === 'pointerdown' ? e.button === UB.button : rightHeld;
  if (now === rightHeld) return false;
  rightHeld = now;
  const P = view && view.drawnXY ? view.drawnXY(e) : { x: e.clientX, y: e.clientY };   // (the drunk-high round: where his drawn hand is)
  if (!now) { if (view && view.thingRight) view.thingRight(P.x, P.y, false); return true; }   // (let go: the arm comes down)
  if (view && view.inputOff && view.inputOff()) return true;
  if (!hudLive(e)) return true;
  e.preventDefault(); e.stopPropagation(); // the right button: no insult wheel any more (his call: it was UVREDA); it closes an open wheel; with a thing in his hand it uses it; with an empty hand it turns a card of his, uses the radio or the bowl where they stand, or squares the pile: never anything that breaks or spills (round 3)
  if (wheel) { closeWheel(false); return true; }
  if (view && view.rolling && view.rolling()) return true;   // (the joint round: at the tray the right button does nothing)
  if (view && view.things && view.things.holding()) { view.thingRight(P.x, P.y, true); return true; } // (the glass fix: his hand is busy: card play waits)
  // on one of his own cards: turns it round to the table, or back (the flip round; his words of 17 Dec 16:06: "pressing
  // right click on a card you are holding should turn it around"). Not while a card of his is dragged or landing.
  const id = view && view.cardAt ? view.cardAt(P.x, P.y) : -1;
  if (id >= 0 && ses.snap && ses.snap.you && ses.snap.you.hand.some((c) => c.id === id)) { sendIntent({ type: 'flip', cards: [id] }); return true; }
  if (view && view.thingRight && view.thingRight(P.x, P.y, true)) return true; // (the radio, the bowl; on any other thing a slip says to take it first; a real swing across a glass knocks it over: things.js rightAt)
  if (view && view.pileRight) view.pileRight(P.x, P.y); // on the pile: his hand squares it (the pile round, 17 Dec; the engine's tidy)
  return true;
}
for (const t of ['pointerdown', 'pointermove', 'pointerup']) window.addEventListener(t, rightEdge, true);
// (the online round) Enter at the table: a plain line, to whoever he points at or to everyone; not an insult, nobody is hurt by it
function openSayBox() {
  const to = ses.pointing;
  const box = $('sayBox'); box.innerHTML = '';
  const inp = el('input'); inp.type = 'text'; inp.maxLength = E.TAUNT_TEXT_MAX; inp.placeholder = tr('napiši svoje…');
  inp.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Enter') { const t = E.cleanText(inp.value); box.classList.add('off'); if (t) sendIntent({ type: 'say', text: t, target: to }); }
    else if (e.key === 'Escape') box.classList.add('off');
  });
  box.append(el('small', null, to >= 0 ? '→ ' + nameOf(to) : '→ ' + tr('SVI')), inp, el('small', null, tr('Enter šalje · Esc odustaje')));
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
  if (!view || hud.classList.contains('off') || wheel || !menu.classList.contains('off') || RULES.isOpen()) { hover.seat = -1; return; }
  const s = soundPopOpen() ? -1 : personAt(mouse.x, mouse.y); // (over the sound panel the mouse points at nobody)
  if (s !== hover.seat) { hover.seat = s; hover.since = t; if (s !== hover.block) hover.block = -1; }
}
// his call of 18:44: pointing lets go by itself 3 s after the mouse has left the person (so a general insult or sign is easy),
// the 3 s standing still while a wheel is open
let POINT_LINGER = 0; // his 20:10: the point goes the moment the mouse leaves the person (was 3 s, 18:44); an open wheel holds it (tests may stretch it: window.__mm.pointLinger)
let pointOff = 0, pointOffAt = 0;
function pointRelease() {
  const t = realNow(), dt = Math.min(0.25, Math.max(0, t - (pointOffAt || t))); pointOffAt = t;
  if (ses.pointing < 0 || !view || !ses.snap) { pointOff = 0; return; }
  if (!wheel && hover.seat !== ses.pointing) hoverCheck(true);   // (round 3: a wheel just closed over him: he is still under the mouse. Without this look the finger fell, and he was blocked until the mouse left him: the next insult went to nobody)
  if (hover.seat === ses.pointing || wheel) { if (hover.seat === ses.pointing) pointOff = 0; return; }
  pointOff += dt;
  if (pointOff >= POINT_LINGER) { pointOff = 0; setPointing(-1); hover.block = -1; }   // (only his own Esc holds a person off)
}
function hoverPoint() {
  pointRelease();
  hoverCheck(false);
  if (hover.seat >= 0 && hover.seat !== ses.pointing && hover.seat !== hover.block && realNow() - hover.since >= HOVER_POINT && ses.snap) setPointing(hover.seat);
}
window.addEventListener('pointerdown', (e) => { if (e.button === 0 && wheel && !(e.target && e.target.closest && e.target.closest('#wheel .own'))) { e.preventDefault(); e.stopPropagation(); leanWheel(e.clientX, e.clientY); closeWheel(true); } }, true); // a click sends the lit option: the one under the mouse, else the one the swing leans to // (a click in his own line's box types there)
// ---- the keys (keys.js: by e.code; the defaults: POSLEDNJA KARTA Q, NISI REKAO E, DALJE Space; APLAUZ A, SMEH S, UVREDA D, ZNAK F; SPUSTI KARTE C,
// PAUZA P). Fixed: Esc (one step back, else MENI), Tab (the "?" help), the digits (a wheel's options, the four symbols). The table: R3-binds-table.md
// typing in the say box or the link box is not the game's; the volume slider is (it keeps focus after a drag)
const typing = (e) => e.target && e.target.tagName === 'INPUT' && e.target.type !== 'range';
window.addEventListener('keydown', (e) => {
  if (typing(e)) return;
  if (e.target && e.target.tagName === 'BUTTON') e.target.blur(); // a button that kept focus would take Space (DALJE) as a click
  // (the phone round, 21 Dec; his 20 Dec 14:41 "we can easily circumvent that by having keys do different things when you access the phone") his
  // phone up in front of him takes every key: letters type, never the game's keys; Esc's first press lowers it (first in the Esc order below)
  // (round 3) while it shows only its message nothing is typed: the keys the game waits for (Q, E, Space, P, the symbols, Tab) work
  const inApps = view && view.phoneTypes && view.phoneTypes(), hurry = !inApps && (['last', 'nisi', 'dalje', 'pauza'].includes(K.actionOf(e.code)) || (K.digitOf(e.code) >= 0 && !picker.classList.contains('off')) || e.code === 'Tab');
  if (view && view.phoneUp && view.phoneUp() && !hurry && !e.ctrlKey && !e.metaKey && !e.altKey && menu.classList.contains('off') && $('menuPanel').classList.contains('off') && !HELP.isOpen()) {
    if (e.code === 'Escape') { e.preventDefault(); view.phoneLower(); return; }
    if (e.key !== 'Shift' && e.key !== 'CapsLock') { e.preventDefault(); view.phoneKey(e); }
    return;
  }
  if (e.code === 'Escape') { // (a KONTROLE row waiting for its key took it before this) MENI open: closes it; a wheel or the say box: closes it;
    // pointing at someone: stops (his call of 15:05, "Esc twice": the first Esc lowers the hand, the next opens MENI); otherwise opens MENI
    if (hud.classList.contains('off') || !menu.classList.contains('off')) return;
    if (HELP.isOpen()) { HELP.close(); return; } // the help closes first (then the order below: MENI, wheel, say box, pointing, MENI)
    if (!$('menuPanel').classList.contains('off')) { setMenuPanel(false); return; }
    if (wheel) { closeWheel(false); return; }
    const box = $('sayBox'); if (!box.classList.contains('off')) { box.classList.add('off'); return; }
    if (view && view.heldBack && view.heldBack()) return;   // (round 3: what he holds goes back where he took it from)
    if (view && view.rolling && view.rolling()) { view.rollLeave(); return; }   // (the joint round: he leaves the tray)
    if (ses.pointing >= 0) { setPointing(-1); return; }
    setMenuPanel(true); return;
  }
  if (!ses.snap || !menu.classList.contains('off') || e.ctrlKey || e.metaKey || e.altKey) return; // (Ctrl+P, Ctrl+R and the like stay the browser's)
  if (e.code === 'Enter' || e.code === 'NumpadEnter') { if (wheel && wheel.kind === 'insult' && wheel.own) { e.preventDefault(); wheel.own.focus(); } else if (!wheel && (ses.mode === 'host' || ses.mode === 'friend') && !e.repeat && $('menuPanel').classList.contains('off') && !RULES.isOpen() && !HELP.isOpen()) { e.preventDefault(); openSayBox(); } return; }
  if (e.code === 'Tab') { e.preventDefault(); if (WHO_HERE && WHO_HERE.takes()) return; if (!e.repeat && !RULES.isOpen() && $('menuPanel').classList.contains('off')) HELP.toggle(); return; } // (round 3: the "?" without the mouse)
  const d = wheel ? K.wheelPick(e.code) : K.digitOf(e.code);
  if (d >= 0) { e.preventDefault(); if (e.repeat) return; if (wheel) digitPick(d); else if (d < SUITS.length && !picker.classList.contains('off')) sendIntent({ type: 'suit', suit: SUITS[d][0] }); return; } // (the symbols: left to right)
  const act = K.actionOf(e.code);
  if (!act) return;
  if (act === 'dalje') e.preventDefault();
  if (e.repeat) return;
  if (wheel && (act === 'last' || act === 'nisi' || (act === 'dalje' && mayPass()))) closeWheel(false); // (round 3: the game's own keys never wait for a wheel)
  if (act === 'znak') toggleWheel('sign'); // the sign wheel: open, and the same key closes it (his 17:49)
  else if (act === 'uvreda') toggleWheel('insult'); // the insult wheel: open, and the same key closes it (his 17:48)
  else if (act === 'smeh' || act === 'aplauz') { if (wheel) closeWheel(false); taunt(act === 'smeh' ? 'laugh' : 'clap'); }
  else if (act === 'nisi') accusePointed(); // NISI REKAO
  else if (act === 'last') sendIntent({ type: 'lastcard' });
  else if (act === 'dalje') { if (mayPass()) sendIntent({ type: 'pass' }); }
  else if (act === 'pauza') { typeof pauseToggle === 'function' && pauseToggle(); }
  else if (act === 'spusti') toggleDown(); // (the down round) his cards face down on the table, or back into his hand
});
// (the down round, 20 Dec) C: the 3D view lays his fan down (and waits for a drag to finish); the plain view just sends it
function toggleDown() {
  if (view && view.toggleDown) { view.toggleDown(); return; }
  const me = ses.snap && ses.snap.seats && ses.snap.seats[ses.me];
  sendIntent({ type: me && me.down > 0 ? 'up' : 'down' });
}

// ---- MENI (the button, or Esc): sound on or off, its volume (saved), PAUZA (when the pause exists), KONTROLE (his keys), leaving
// the table. In solo, opening it pauses the game (pauseMenu, the pause's own code); the keys view lists every action with its key.
let panelView = 'main'; // 'main' | 'keys'
let binding = null, bindNote = '', pauseBtn = null; // binding: the action waiting for its next key press
function setSound({ muted, volume, sfx, people, music }) {
  if (muted != null) settings.muted = !!muted;
  if (volume != null) settings.volume = Math.max(0, Math.min(1, volume));
  if (sfx != null) settings.sfx = Math.max(0, Math.min(1, sfx));
  if (people != null) settings.people = Math.max(0, Math.min(1, people));
  if (music != null) settings.music = Math.max(0, Math.min(1, music));
  save(settings);
  if (sound) { sound.muted = settings.muted; sound.setVolume(settings.volume); sound.setSfx(settings.sfx); sound.setPeople(settings.people); sound.setMusic(settings.music); }
  $('soundBtn').innerHTML = SOUND_ICON(settings.muted);
  for (const i of document.querySelectorAll('input[data-vol]')) { const v = String(settings[i.dataset.vol]); if (Number(i.value) !== Number(v)) i.value = v; } // (MENI's sliders and the hover panel's stay in step)
  const p = $('menuPanel'); if (muted != null && !p.classList.contains('off')) fillMenuPanel(); // (not on every volume step: that would rebuild the slider under his hand)
}
// ---- the hover panel under the sound button (his 18 Dec 02:37: "this volume should open without pausing when i hover over the thing that is used
// for mute/unmute"): the same sliders as MENI (JAČINA, ZVUCI, MUZIKA, and since 22 Dec LJUDI: everything out of a person, under ZVUCI), the same setSound and saved settings; the game keeps running, nothing is
// sent; it stays while the mouse is on the button or the panel and closes SOUND_POP_GRACE s after it leaves both
const SOUND_POP_GRACE = 0.4;
const soundPop = el('div', 'lb off'); soundPop.id = 'soundPop'; hud.appendChild(soundPop);
for (const [label, key] of [['JAČINA', 'volume'], ['ZVUCI', 'sfx'], ['LJUDI', 'people'], ['MUZIKA', 'music']]) {
  const r = el('div', 'row'), i = el('input'); i.type = 'range'; i.dataset.vol = key; i.min = 0; i.max = 1; i.step = 0.05; i.value = settings[key]; i.id = 'hv-' + key;
  i.addEventListener('input', () => setSound({ [key]: Number(i.value) })); r.append(tel('span', null, label), i); soundPop.appendChild(r);
}
let soundPopTimer = 0;
const soundPopOpen = () => !soundPop.classList.contains('off');
function setSoundPop(open) {
  clearTimeout(soundPopTimer); soundPopTimer = 0;
  if (open === soundPopOpen()) return;
  if (open) { const r = $('soundBtn').getBoundingClientRect(); soundPop.style.left = Math.round(r.left) + 'px'; soundPop.style.top = Math.round(r.bottom + 2) + 'px'; }
  soundPop.classList.toggle('off', !open);
}
for (const n of [$('soundBtn'), soundPop]) {
  n.addEventListener('pointerenter', () => { if ($('menuPanel').classList.contains('off') && !hud.classList.contains('off')) setSoundPop(true); });
  n.addEventListener('pointerleave', () => { clearTimeout(soundPopTimer); soundPopTimer = setTimeout(() => setSoundPop(false), SOUND_POP_GRACE * 1000); });
}
soundPop.addEventListener('pointerenter', () => { clearTimeout(soundPopTimer); soundPopTimer = 0; });
$('soundBtn').addEventListener('pointerenter', () => { clearTimeout(soundPopTimer); soundPopTimer = 0; });
// PAUZA's label from the pause's own state: PAUZA (online: PAUZA (još 2)), NASTAVI, NASTAVI (za 31 s)
function refreshPauseBtn() {
  if (!pauseBtn) return;
  let i = null; try { i = typeof pauseInfo === 'function' ? pauseInfo() : null; } catch { i = null; }
  pauseBtn.classList.toggle('off', !i);
  if (!i) return;
  const tx = i.paused ? (i.canResume ? tr('NASTAVI') : tr('NASTAVI (za {n} s)', { n: Math.max(1, Math.ceil(i.resumeIn || 0)) })) : tr('PAUZA') + (i.left != null ? tr(' (još {n})', { n: i.left }) : '');
  if (pauseBtn.textContent !== tx) pauseBtn.textContent = tx;
  pauseBtn.disabled = i.paused ? !i.canResume : !i.canPause;
}
setInterval(() => { if (pauseBtn && !$('menuPanel').classList.contains('off')) refreshPauseBtn(); }, 250);
// who is at the table and how (online): his line's ping, away, bad line, gone; the host may give an empty chair to a bot
let peopleBox = null;
const WHO_TEXT = { here: '', away: 'odsutan', bad: 'loša veza', gone: 'pukla veza' };
function fillPeople() {
  if (!peopleBox) return; peopleBox.innerHTML = '';
  for (const [seat, st, ms] of ses.who || []) {
    const r = el('div', 'row prow ' + st), d = el('span', 'dot'); d.style.background = colorOf(seat);
    r.append(d, el('span', 'pn', nameOf(seat) + (seat === ses.me ? ' (' + tr('TI') + ')' : '')), el('span', 'ps', st !== 'here' ? tr(WHO_TEXT[st]) : ms > 0 ? ms + ' ms' : ''));
    if (ses.mode === 'host' && seat !== 0 && st !== 'here') { const b = el('button', null, tr('DAJ BOTU')); b.addEventListener('click', () => ses.host.free(seat)); r.append(b); }
    peopleBox.append(r);
  }
}
// who is here, held on Tab (1 Jan: "sometimes some people connect only for mau mau ... i hope they have the option to check with tab"): only on the game's own page, in the house Tab is the house's. A short press is the "?" as before
const WHO_HERE = SEAT ? null : createWhoHere({ tr, online: () => ses.mode === 'host' || ses.mode === 'friend', help: () => { if (ses.snap && menu.classList.contains('off') && !RULES.isOpen() && $('menuPanel').classList.contains('off')) HELP.toggle(); },
  info: () => ({ host: ses.mode === 'host', me: ses.me, back: !!ses.back, in: !!(ses.guest && ses.guest.welcome && !ses.guest.closed), table: ses.link ? new URL(ses.link).searchParams.get('join') : ses.guest ? params.get('join') : '', door: ses.host ? ses.host.friends.filter((f) => f.seat < 0).length : 0, line: ownLine(), people: (ses.who || []).map(([seat, st, ms, , b]) => ({ seat, name: nameOf(seat), color: colorOf(seat), st, ms, b, word: st === 'here' ? '' : tr(WHO_TEXT[st]) })), ping: ses.guest && ses.guest.rtt > 0 ? Math.round(ses.guest.rtt * 1000) : null, error: ses.hostError ? String(ses.hostError.message || ses.hostError) : '' }) });
window.__mmWho = WHO_HERE;
function fillMenuPanel() {
  const P0 = $('menuPanel'); P0.innerHTML = ''; pauseBtn = null; const p = P0.appendChild(el('div', 'scroll')); // (the sheet's inside scrolls on a low window, its printed frame stays)
  if (panelView === 'keys') return fillKeysPanel(p);
  const r1 = el('div', 'row'), mute = el('button', null, settings.muted ? tr('ZVUK: ISKLJUČEN') : tr('ZVUK: UKLJUČEN'));
  mute.addEventListener('click', () => setSound({ muted: !settings.muted }));
  r1.appendChild(mute);
  const r2 = el('div', 'row'), vol = el('input'); vol.type = 'range'; vol.dataset.vol = 'volume'; vol.min = 0; vol.max = 1; vol.step = 0.05; vol.value = settings.volume;
  vol.addEventListener('input', () => setSound({ volume: Number(vol.value) }));
  r2.append(el('span', null, tr('JAČINA')), vol);
  // (his 18 Dec 00:35 "we need sound and music volume"): the sounds and the music (the stadium's loops and the radio), each its own slider, saved
  const slider = (label, key) => { const r = el('div', 'row'), s = el('input'); s.type = 'range'; s.dataset.vol = key; s.min = 0; s.max = 1; s.step = 0.05; s.value = settings[key]; s.id = 'vol-' + key; s.addEventListener('input', () => setSound({ [key]: Number(s.value) })); r.append(el('span', null, tr(label)), s); return r; };
  const rSfx = slider('ZVUCI', 'sfx'), rFolk = slider('LJUDI', 'people'), rMusic = slider('MUZIKA', 'music');
  const r4 = el('div', 'row'), kb = el('button', 'kbtn', tr('KONTROLE'));
  kb.addEventListener('click', () => { panelView = 'keys'; binding = null; bindNote = ''; fillMenuPanel(); });
  r4.appendChild(kb);
  const rr = el('div', 'row'), rb = el('button', 'rbtn'); // PRAVILA: the rules screen (over MENI; a solo game stays paused)
  rb.append(el('span', 'qmark', '?'), el('span', null, tr('PRAVILA'))); rb.addEventListener('click', openRules); rr.appendChild(rb);
  if (typeof pauseInfo === 'function') {
    pauseBtn = el('button', 'pbtn'); pauseBtn.addEventListener('click', () => { // NASTAVI also leaves MENI (the game runs again), PAUZA stays on it
      const was = typeof pauseInfo === 'function' && pauseInfo().paused;
      typeof pauseToggle === 'function' && pauseToggle();
      if (was) setMenuPanel(false); else refreshPauseBtn();
    });
    r4.appendChild(pauseBtn); refreshPauseBtn();
  }
  // the frame's picture (the room round): only where there is a frame, on the wall of the living room
  const rf = el('div', 'row');
  if (view && view.placeId === 'soba') {
    // which frame: the one beside the TV or the one over the PC (the walls round)
    for (const [w, label] of [['S', 'RAM KOD TV-A'], ['N', 'RAM IZNAD RAČUNARA']]) { const b = el('button', 'lbtn' + (framePick === w ? ' on' : ''), tr(label)); b.addEventListener('click', () => { setFramePick(w); fillMenuPanel(); }); rf.append(b); }
    const F = FRAMES_OF[framePick], st = FSTATE[framePick];
    const fa = el('button', null, tr('DODAJ SLIKU U RAM')), fd = el('button', null, tr('OBRIŠI SLIKU'));
    fa.addEventListener('click', () => framePicking(fillMenuPanel)); fd.addEventListener('click', () => frameRemoving(fillMenuPanel)); fd.disabled = (ses.mode === 'friend' ? (st.step < 0 || (st.base + st.step) % FP.count(F) === 0) : F.last === 0);
    rf.append(fa, fd);
  }
  const rl = el('div', 'row langrow');
  for (const [v, label] of [['sr', 'SRPSKI'], ['en', 'ENGLISH']]) { const b = el('button', 'lbtn' + (getLang() === v ? ' on' : ''), label); b.dataset.lang = v; b.addEventListener('click', () => setLang(v)); rl.appendChild(b); }
  const rq = el('div', 'row langrow');
  if (QUAL) { rq.append(el('span', null, tr('KVALITET'))); for (const [q, label] of LEVELS) { const b = el('button', 'lbtn' + (QUAL.level === q ? ' on' : ''), tr(label)); b.dataset.q = q; b.addEventListener('click', () => { QUAL.set(q); fillMenuPanel(); }); rq.appendChild(b); } }
  const r3 = el('div', 'row'), leave = el('button', 'warn', tr('NAPUSTI STO')), back = el('button', null, tr('NAZAD'));
  if (SEAT) leave.textContent = pickLang(['USTANI OD STOLA', 'GET UP']);
  leave.addEventListener('click', () => { if (SEAT) { setMenuPanel(false); SEAT.up('game'); return; } ses.leaving = true; forgetTable(); location.href = location.pathname + (PLAIN ? '?plain' : ''); });
  back.addEventListener('click', () => setMenuPanel(false));
  r3.append(back, leave);
  peopleBox = ses.mode === 'host' || ses.mode === 'friend' ? el('div', 'people') : null; fillPeople();
  p.append(...(peopleBox ? [peopleBox] : []), r1, r2, rSfx, rFolk, rMusic, ...(QUAL ? [rq] : []), rl, r4, rr, ...(rf.childNodes.length ? [rf] : []), r3);
}
// KONTROLE: every action with its key; click a row, then press the new key (Esc cancels; a key another action holds swaps)
const actName = (id) => { const a = K.ACTIONS.find((x) => x.id === id); return a ? tr(a.name) : id; };
function fillKeysPanel(p) {
  p.append(el('div', 'ktitle', tr('KONTROLE')));
  const list = el('div', 'klist');
  for (const a of K.ACTIONS) {
    const row = el('button', 'krow' + (binding === a.id ? ' wait' : '')); row.dataset.action = a.id;
    row.append(el('span', 'kn', tr(a.name)), binding === a.id ? el('span', 'kw', tr('pritisni taster…')) : chip(a.id));
    row.addEventListener('click', () => { binding = binding === a.id ? null : a.id; bindNote = ''; fillMenuPanel(); });
    list.appendChild(row);
  }
  for (const [k, w] of [['1–4', 'izbor u točku, simbol'], ['Z X C V', 'donja četiri u točku'], ['TAB', SEAT ? pickLang(['ustani od stola', 'get up from the table']) : 'pomoć (?)'], ['ESC', 'korak nazad, pa MENI']]) { const r = el('div', 'krow fix'); r.append(el('span', 'kn', tr(w)), el('kbd', 'fixed', k)); list.appendChild(r); } // (these stay where they are)
  const back = el('button', null, tr('NAZAD')), reset = el('button', null, tr('VRATI PODRAZUMEVANE')), r = el('div', 'row');
  reset.addEventListener('click', () => { binding = null; bindNote = ''; K.reset(); fillMenuPanel(); });
  back.addEventListener('click', () => { panelView = 'main'; binding = null; bindNote = ''; fillMenuPanel(); });
  r.append(back, reset);
  const mouse = el('div', 'kmouse'); mouse.append(el('b', null, tr('MIŠ'))); for (const L of [...MM.SYSTEM, ...MM.controlLines(MM.USES)]) mouse.append(el('div', null, pickLang(L)));
  mouse.append(el('b', null, tr('TELEFON GORE')), el('div', null, MM.PHONE_KEYS.map(([k, sr, en]) => `${k.replace(/^Q (?=E )/, K.labelOf('last') + ' ')} = ${pickLang([sr, en])}`).join(' · ')));   // (the phone round: the phone's keys while it is up, in one paragraph: the panel stays inside the screen) // (the things' mouse, under the keys: the table-life round, every line from the one mouse map, src/mouse-map.js)
  if (ses.mode === 'host' || ses.mode === 'friend') mouse.append(el('b', null, 'ENTER'), el('div', null, tr('poruka za sto, ili onome na koga pokazuješ')));
  p.append(list, mouse, el('div', 'knote', bindNote || (binding ? tr('Esc odustaje') : tr('klikni red, pa pritisni taster'))), r);
}
// the key a waiting row gets: the next key press (before the game sees it)
window.addEventListener('keydown', (e) => {
  if (!binding || e.ctrlKey || e.metaKey || e.altKey) return;
  e.preventDefault(); e.stopPropagation();
  if (e.repeat || /^(Shift|Control|Alt|Meta|OS)/.test(e.code)) return; // (a modifier alone: wait for the key itself)
  if (e.code === 'Escape') { binding = null; bindNote = ''; fillMenuPanel(); return; }
  if (!K.canBind(e.code)) { bindNote = tr('taj taster ne može (Esc, 1–8, Tab, F1–F12)'); fillMenuPanel(); return; }
  const a = binding, was = K.actionOf(e.code), old = K.keyOf(a);
  binding = null; K.set(a, e.code);
  bindNote = was && was !== a ? tr('{name} sada na {key} (zamena)', { name: actName(was), key: K.labelOfCode(old) }) : '';
  fillMenuPanel();
}, true);
K.onChange(() => { if (panelView === 'keys' && !$('menuPanel').classList.contains('off')) fillMenuPanel(); });
function setMenuPanel(open) {
  const p = $('menuPanel');
  if (open === !p.classList.contains('off')) return;
  if (open) { panelView = 'main'; binding = null; bindNote = ''; fillMenuPanel(); p.classList.remove('off'); }
  else { p.classList.add('off'); binding = null; bindNote = ''; }
  typeof pauseMenu === 'function' && pauseMenu(open); // solo: an open MENI pauses the game
}
function toggleMenuPanel() { setMenuPanel($('menuPanel').classList.contains('off')); }
// ---- the PAUZA button at the top edge, in the row with MENI and the sound button (his call of 17 Dec 15:51: "put pause button
// somewhere in the edge of screen. P button to Pause"). Always there during a round, with the key's chip (it follows a rebind);
// online it shows the pauses left (PAUZA 2); greyed when he may not pause; while paused it reads NASTAVI (greyed until he may resume)
const pauseHud = el('button', 'lb'); pauseHud.id = 'pauseBtn'; pauseHud.dataset.help = 'pause';
const pauseHudText = el('span', 't', tr('PAUZA')); pauseHud.append(pauseHudText, chip('pauza')); $('topRow').appendChild(pauseHud);
pauseHud.addEventListener('pointerdown', (e) => {
  e.preventDefault(); e.stopPropagation();
  if (pauseHud.disabled) return;
  const was = pauseInfo().paused;
  pauseToggle();
  if (was && !$('menuPanel').classList.contains('off')) setMenuPanel(false); // (solo: an open MENI had paused it; NASTAVI leaves it)
  refreshPauseHud();
});
function refreshPauseHud() {
  let i = null; try { i = pauseInfo(); } catch { i = null; }
  if (!i) return;
  const tx = i.paused ? tr('NASTAVI') : tr('PAUZA') + (i.left != null ? ' ' + i.left : '');
  if (pauseHudText.textContent !== tx) pauseHudText.textContent = tx;
  const dis = i.paused ? !i.canResume : !i.canPause;
  if (pauseHud.disabled !== dis) pauseHud.disabled = dis;
  pauseHud.classList.toggle('on', !!i.paused);
}
setInterval(refreshPauseHud, 120);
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
  if (ev.kind === 'diamonds') { amt.append(tr('VUČEŠ DO ') ); const d = el('b', null, '♦'); amt.appendChild(d); if (n > 1) amt.appendChild(el('b', null, ' ×' + n)); }
  else { amt.append(tr('VUČEŠ ')); amt.appendChild(el('b', null, String(n))); }
  what.append(amt, el('div', 'how', tr('ODGOVORI KARTOM ILI KLIKNI ŠPIL'))); // always these words, whatever he holds: never a hint
  box.appendChild(what);
  box.classList.remove('off');
  box.style.animation = 'none'; void box.offsetWidth; box.style.animation = '';
  hitUntil = realNow() + 2.1;
}

// ---- what just happened: the last 5 things, newest at the bottom, each fading after about 8 s
const feedEl = $('feed'), FEED_N = 3, FEED_LIFE = 4;
const feed = [];
const colorOf = (seat) => { const t = ses.table[seat]; const c = t && castList().find((x) => x.id === bodyIdOf(t.cast)); return c ? c.color : '#999'; };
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
function names(seats) { const out = []; seats.forEach((s, i) => { if (i) out.push(i === seats.length - 1 ? tr(' i ') : ', '); out.push(who(s)); }); return out; }
function feedEvent(ev) {
  const am = (t) => el('span', 'amb', t), dim = (t) => el('span', 'dim', t);
  switch (ev.type) {
    case 'play': push(who(ev.seat), ev.jump ? am(tr(' uleće: ')) : ': ', ...ev.cards.map(tiny), ...(ev.jokerSuit ? [dim(' = '), tiny({ rank: '7', suit: ev.jokerSuit })] : [])); break;
    case 'bounce': if (ev.why !== 'beaten') push(who(ev.seat), ': ', ...ev.cards.map(tiny), dim(tr(' ne ide'))); break;
    case 'debt': {
      const by = new Map();
      for (const [st, n] of Object.entries(ev.left || {})) { if (!by.has(n)) by.set(n, []); by.get(n).push(Number(st)); }
      for (const [n, seats] of by) {
        const many = seats.length > 1;
        if (ev.kind === 'diamonds') push(...names(seats), many ? tr(' traže ') : tr(' traži '), n > 1 ? am(n + ' ') : '', sym('D'));
        else push(...names(seats), many ? tr(' vuku ') : tr(' vuče '), am(String(n)));
      }
      break;
    }
    case 'draw': if (!ev.kind && (ev.why === 'turn' || ev.why === 'timeout')) push(who(ev.seat), tr(' vuče kartu'), ev.why === 'timeout' ? dim(tr(' (isteklo vreme)')) : ''); break;
    case 'paid': if (ev.kind === 'diamonds' && ev.eaten > 0) push(who(ev.seat), ': ', sym('D'), tr(' posle {n} {w}', { n: ev.eaten, w: tr(ev.eaten === 1 ? 'karte' : 'karata') })); break;
    case 'openace': if (ev.mustDraw && ev.seat !== ses.me) push(who(ev.seat), tr(' vuče dok ne pokrije keca')); break;
    case 'block': push(who(ev.seat), tr(' preskače')); break;
    case 'reverse': push(who(ev.by), tr(' okreće smer')); break;
    case 'suit': push(who(ev.seat), tr(' menja boju: '), sym(ev.suit)); break;
    case 'pass': push(who(ev.seat), tr(': dalje')); break;
    case 'lastcard': push(who(ev.seat), am(tr(': POSLEDNJA KARTA!'))); break;
    case 'accuse': push(who(ev.by), ' → ', who(ev.target), ev.right ? am(tr(': nisi rekao! +2')) : dim(tr(': nisi rekao… pogrešno'))); break;
    case 'acesteal': push(who(ev.by), am(tr(' krade keca'))); break;
    case 'win': push(who(ev.seat), am(tr(' pobeđuje!'))); break;
    case 'newround': push(dim(tr('Nova ruka ({n}.)', { n: ev.round }))); break;
    case 'pause': push(who(ev.by), am(tr(' pauzira igru'))); break;
    case 'resume': push(who(ev.by), tr(' nastavlja igru')); break;
    case 'join': push(who(ev.seat), ev.back ? am(tr(' je opet tu')) : tr(' ulazi')); break;
    case 'say': push(who(ev.seat), ...(ev.target >= 0 ? [' → ', who(ev.target)] : []), ': ', am(ev.text)); break;
    case 'leave': push(dim(tr(ev.kept ? '{name}: pukla veza, bot mu čuva mesto' : '{name} izlazi, igra bot', { name: ev.name }))); break;
    case 'taunt':
      if (insultText(ev, getLang())) { const parts = [who(ev.by), ' → ']; parts.push(ev.target >= 0 ? who(ev.target) : tr('svima')); parts.push(': ', am('„' + insultText(ev, getLang()) + '“')); push(...parts); }
      else if (ev.kind === 'clap' && ev.target >= 0) push(who(ev.by), ev.ironic ? tr(' ironično aplaudira ') : tr(' aplaudira '), who(ev.target));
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
// the engine's clock as this screen knows it, carried forward (the PAUZA board's 45 s count on it)
function liveNow() { return ses.mode === 'friend' ? (ses.guest ? ses.guest.engineNow() : 0) : ses.runner ? ses.runner.engineNow : 0; } // (a friend still connecting has no guest yet)
// the round's clocks: in a pause they stand still at the snapshot's time (its deadlines are given as at that moment; CONTRACT.md "Pausing")
function engineNow() { return ses.snap && ses.snap.pause ? ses.snap.now : liveNow(); }

// ---- the pause (SPEC.md 10; his call of 17 Dec 14:53). The P key and MENI's PAUZA button (the keys' code) call these.
const PAUSE_PHASES = new Set(['cut', 'deal', 'play', 'roundEnd']);
const pausing = () => (ses.mode === 'solo' || ses.mode === 'host' || ses.mode === 'friend') && !(ses.host && ses.host.lobby) && ses.me >= 0;
function pauseInfo() {
  const s = ses.snap;
  if (!s || !pausing()) return { paused: false, canPause: false, canResume: false, left: null, resumeIn: 0, by: -1 };
  const P = s.pause, me = s.seats[ses.me];
  const left = me ? me.pauses : null;
  if (!P) return { paused: false, canPause: PAUSE_PHASES.has(s.phase) && (left == null || left > 0), canResume: false, left, resumeIn: 0, by: -1 };
  const pauser = s.seats[P.by], wait = Math.max(0, P.othersAt - liveNow());
  const free = P.by === ses.me || s.pauseLimit == null || !(pauser && pauser.human);
  return { paused: true, canPause: false, canResume: free || wait <= 0, left, resumeIn: free ? 0 : wait, by: P.by };
}
function pauseToggle() {
  const i = pauseInfo();
  if (i.paused) { if (i.canResume) { ses.menuPaused = false; sendIntent({ type: 'resume' }); } return; }
  if (i.canPause) { ses.menuPaused = false; sendIntent({ type: 'pause' }); }
}
// alone with bots, opening MENI pauses and closing it resumes (unless he had paused himself); online nothing
function pauseMenu(open) {
  if (ses.mode !== 'solo') return;
  const i = pauseInfo();
  if (open) { if (!i.paused && i.canPause) { sendIntent({ type: 'pause' }); ses.menuPaused = true; } }
  else if (ses.menuPaused) { ses.menuPaused = false; sendIntent({ type: 'resume' }); } // (queued after the pause if that has not landed yet)
}
// the PAUZA board: who paused, his pauses left, NASTAVI (for the others a count until they may)
const pauseBoard = el('div', 'lb off'); pauseBoard.id = 'pauseBoard'; hud.appendChild(pauseBoard);
const pbTitle = tel('div', 'pt', 'PAUZA'), pbWho = el('div', 'pw'), pbLeft = el('div', 'pl'), pbBtn = el('button', 'lb must', tr('NASTAVI')); pbBtn.dataset.help = 'resume';
pauseBoard.append(pbTitle, pbWho, pbLeft, pbBtn);
pbBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (pauseInfo().canResume) pauseToggle(); });
function updatePauseBoard() {
  const s = ses.snap, i = pauseInfo();
  pauseBoard.classList.toggle('off', !i.paused);
  if (!i.paused) return;
  const mine = i.by === ses.me, pauser = s.seats[i.by];
  const who = mine ? tr('Pauzirao si ti') : tr('Pauzirao: {name}', { name: nameOf(i.by) });
  if (pbWho.textContent !== who) { pbWho.textContent = who;  }
  const n = pauser ? pauser.pauses : null;
  const left = n == null ? '' : n > 0 ? tr(mine ? 'Imaš još {n} {w} u ovoj ruci' : 'Ima još {n} {w} u ovoj ruci', { n, w: tr(n === 1 ? 'pauzu' : 'pauze') }) : tr(mine ? 'Nemaš više pauza u ovoj ruci' : 'Nema više pauza u ovoj ruci');
  if (pbLeft.textContent !== left) pbLeft.textContent = left;
  const key = typeof K !== 'undefined' && K.labelOf ? K.labelOf('pauza') : '';
  const btn = i.canResume ? tr('NASTAVI') : tr('NASTAVI ZA {n} s', { n: Math.ceil(i.resumeIn) });
  if (pbBtn.dataset.pbk !== btn + key) { pbBtn.dataset.pbk = btn + key; pbBtn.textContent = btn; if (key && i.canResume) pbBtn.appendChild(el('kbd', null, key)); }
  pbBtn.disabled = !i.canResume;
}
// a face as the start menu drew it (menu.js), in a round frame of his colour; until there is one, his colour alone
function facePic(seat) { const t = ses.table[seat], f = el('span', 'face'); f.style.setProperty('--c', colorOf(seat)); const u = t && M.faceOf(t.cast); if (u) { const im = el('img'); im.src = u; im.alt = ''; f.append(im); } else f.innerHTML = '<svg viewBox="0 0 100 100"><circle cx="50" cy="42" r="20"/><path d="M10 100c0-26 17-36 40-36s40 10 40 36z"/></svg>'; return f; }
const wood = (e, k) => put(e, 'width', Math.round(Math.max(0, Math.min(1, k)) * 400) / 4 + '%'); // (a match's wood left, in quarter percents: written only when it changed)
// ---- the end of a hand: his win takes the strip where his cards were; a loss is a smaller label over the cards he is left with
const WON = ['Ostali neka peru čaše.', 'Piće plaća poslednji.', 'Čista kafanska pravda.', 'Mama bi bila ponosna. Možda.'], LOST = ['Izgoreo si kao šibica.', 'Karte su krive, naravno.', 'Niko nije video. Svi su videli.', 'Sledeća je tvoja. Kao i prošla.'];
let dealFor = '';
function updateDeal(s, now) {
  const box = $('deal'), on = s.phase === 'roundEnd' && s.winner >= 0, key = on ? s.round + '|' + s.winner + '|' + getLang() : '';
  if (key !== dealFor) {
    dealFor = key; box.classList.toggle('off', !on); box.innerHTML = '';
    if (on) {
      const win = s.winner === ses.me, left = s.you && s.you.hand ? s.you.hand.length : 0; box.className = 'lb' + (win ? ' win' : '');
      const tx = el('div', 'tx'), L = win ? WON : LOST, row = el('div', 'sc');
      tx.append(el('div', 't', win ? tr('POBEDA!') : tr('{name} NOSI RUKU', { name: nameOf(s.winner).toUpperCase() })), el('div', 's', (win || !left ? '' : tr('Tebi ostalo karata: {n}. ', { n: left })) + tr(L[(s.round || 0) % L.length])));
      for (const S of s.seats) { const c = el('span', S.seat === s.winner ? 'up' : ''), d = el('span', 'dot'); d.style.background = colorOf(S.seat); c.append(d, document.createTextNode(S.name), el('b', null, String(s.mode.scoring === 'points' ? S.points : S.wins))); row.append(c); }
      const m = el('div', 'bar match'); m.append(el('i')); tx.append(row, m);
      if (win) box.append(el('div', 'rays')); box.append(facePic(s.winner), tx);
    }
  }
  if (on && s.nextRoundAt) { const w = box.querySelector('.match i'); if (w) { const left = s.nextRoundAt - now; if (!(box._span >= left)) box._span = left; if (w._new !== key) { w._new = key; box._span = left; } wood(w, left / (box._span || 1)); } }
}
function updateHud() {
  updateFeed();
  updatePauseBoard();
  const s = ses.snap; if (!s || hud.classList.contains('off')) return;
  $('dalje').classList.toggle('off', !mayPass());
  hoverPoint();
  const me = s.seats[ses.me], now = engineNow();
  // above the taunts: what he owes (it comes first: his turn waits for it), else TVOJ RED while his clock runs
  const cue = $('cue'), big = cue.firstChild, bar = cue.querySelector('.bar i'), secs = cue.querySelector('.secs');
  if (realNow() > hitUntil && !window.__holdHit) $('hit').classList.add('off'); // (__holdHit: stills only)
  let html = null, dl = null, span = E.TIMES.TURN, owe = false;
  if (me && me.owes && me.owes.active && s.phase === 'play' && s.winner < 0) {
    const o = me.owes; owe = true;
    html = o.kind === 'diamonds' ? `${tr('VUČEŠ DO')} <span class="sym red">♦</span>${o.left > 1 ? ` <b>×${o.left}</b>` : ''}` : `${tr('VUČEŠ')} <b>${o.left}</b>`;
    if (o.deadline != null) { dl = o.deadline; span = o.drawn === 0 ? (o.kind === 'ten' ? E.TIMES.TEN_GRAB : E.TIMES.FIRST_GRAB) : E.TIMES.NEXT_GRAB; }
  } else if (s.phase === 'play' && s.winner < 0 && s.openAce && s.openAce.seat === ses.me) { // his ace lies open: cover it (drawing if he must)
    html = tr('POKRIJ KECA'); owe = true; dl = s.openAce.deadline; span = s.openAce.mustDraw ? (s.openAce.drawn ? E.TIMES.NEXT_GRAB : E.TIMES.FIRST_GRAB) : E.TIMES.TURN;
  } else if (s.phase === 'play' && s.winner < 0 && s.turn === ses.me && s.turnDeadline != null) { html = tr('TVOJ RED'); dl = s.turnDeadline; span = E.TIMES.TURN; }
  else if (s.phase === 'cut' && s.cutter === ses.me && s.cutDeadline != null) { html = tr('SEČEŠ ŠPIL'); dl = s.cutDeadline; span = E.TIMES.CUT; }
  const hit = realNow() < hitUntil || !!window.__holdHit, low = dl != null && dl - now <= 3 && dl - now > -1;
  cue.classList.toggle('off', html == null || hit); // the hit says it first
  cue.classList.toggle('owe', owe); cue.classList.toggle('low', low); // the last 3 s: the label goes red and shakes
  { const e = $('edge'); e.classList.toggle('on', html != null || hit); e.classList.toggle('owe', owe || low || hit); e.classList.toggle('hot', low || hit); }
  if (html != null && cue.dataset.h !== html) { cue.dataset.h = html; big.innerHTML = html; }
  wood(bar, dl == null ? 0 : (dl - now) / span);
  const sec = dl == null ? '' : String(Math.max(0, Math.ceil(dl - now)));
  if (secs.textContent !== sec) secs.textContent = sec;
  // the symbol picker, with its seconds (TIMES.PICK)
  const picking = s.pickingSuit === ses.me;
  picker.classList.toggle('off', !picking);
  if (picking && s.pickDeadline != null) wood(picker.lastElementChild.firstElementChild, (s.pickDeadline - now) / E.TIMES.PICK);
  const st = $('status');
  const stText = s.phase === 'roundEnd' && s.nextRoundAt ? tr('sledeća ruka za {n}', { n: Math.max(0, Math.ceil(s.nextRoundAt - now)) }) : s.phase === 'lobby' ? tr('čekamo da domaćin počne') : '';
  if (st.textContent !== stText) st.textContent = stText;
  updateDeal(s, now);
  const end = $('end');
  if (s.phase === 'matchEnd' && end.classList.contains('off')) {
    end.innerHTML = ''; const W1 = s.seats.find((S) => S.place === 1) || s.seats[0];
    end.appendChild(el('h2', null, W1.seat === ses.me ? tr('KRAJ: POBEDIO SI!') : tr('KRAJ: {name} SLAVI', { name: W1.name.toUpperCase() })));
    const CROWN = '<svg viewBox="0 0 24 16"><path d="M1 14 L3 3 L8 9 L12 1 L16 9 L21 3 L23 14 Z" fill="#f5b52a" stroke="#21130c" stroke-width="1.8" stroke-linejoin="round"/></svg>';
    // the podium: the winner in the middle, the second to his left, the third to his right, the rest after them; each with his face and his score
    const by = s.seats.slice().sort((x, y) => x.place - y.place), order = by.length > 2 ? [by[1], by[0], ...by.slice(2)] : by, pod = el('div', 'pod');
    for (const S of order) { const r = el('div', 'r p' + S.place), sc = el('div', 'st'); if (S.place === 1) r.innerHTML = CROWN; r.dataset.seat = S.seat; if (ses.mode !== 'solo') r.append(el('span', 'rdy')); sc.append(el('i', null, S.place + '.'), document.createTextNode(String(s.mode.scoring === 'points' ? S.points : S.wins))); r.append(facePic(S.seat), el('span', 'nm', S.name), sc); pod.append(r); }
    end.append(pod);
    if (ses.mode !== 'friend') { const b = el('button', 'lb must', tr('NOVA IGRA')); b.dataset.help = 'again'; b.addEventListener('click', () => { if (ses.host) { const was = ses.wantNew; ses.wantNew = true; tryNewGame(was); return; } end.classList.add('off'); deliver(E.newMatch(ses.g, ses.runner.engineNow), E.snapshotFor(ses.g, ses.me)); }); end.appendChild(b); }
    else { const b = el('button', 'lb must', tr('SPREMAN ZA NOVU IGRU')); b.addEventListener('click', () => { const w = whoOf(ses.me); ses.guest.setReady(!(w && w[3])); }); end.appendChild(b); }
    end.classList.remove('off'); updateReady();
  } else if (s.phase !== 'matchEnd') { end.classList.add('off'); ses.wantNew = false; }
  placeHandUi(); // (last: everything above has shown or hidden itself)
}

// ---------------------------------------------------------------------------------------------
// the loop: the host's engine runs on the real clock (behind it by the wait while friends are in)
function tickTable() {
  if ((ses.mode === 'solo' || ses.mode === 'host') && ses.runner && !(ses.host && ses.host.lobby)) {
    const t = realNow(), dt = Math.min(2, Math.max(0, t - (ses.thingsAt || t))); ses.thingsAt = t; // (the things keep the host's real time, as the view does: 2 s a frame at most)
    const evs0 = ses.runner.tick(t), frozen = !!(ses.g.pause && ses.g.pauseLimit == null) || !!(ses.snap && ses.snap.pause && ses.snap.pauseLimit == null);
    const evs = evs0.concat(thingsTick(evs0, frozen ? 0 : dt)); // (alone and paused the things stand still too)
    if (evs.length) deliver(evs.map((e) => E.eventFor(e, ses.me)), E.snapshotFor(ses.g, ses.me));
    if (ses.host) ses.host.send(evs);
  }
}
// the view keeps real time at any frame rate (a weak PC drawing a few frames a second saw bot swipes and friends' grabs seconds late, the
// 20 Dec fix): a frame steps the view in pieces of at most STEP until it has caught up, then draws once; one frame catches up at most
// CATCH_UP (a stalled tab doesn't spiral; the rest is dropped)
const STEP = 0.1, CATCH_UP = 2;
// ?capclock (tests only): the old way, at most 0.1 s of the view a frame and no catch-up. The page tests that drive the mouse on Claude's
// workspace (a frame or two a second, one mouse step a frame) need the view slowed with them, as it was until 20 Dec: there a 10-step
// swing takes over 10 s of real time and a press and release a whole frame. At a normal frame rate the two ways are the same.
const CAP_CLOCK = params.has('capclock');
function stepView(dt) {
  const n = Math.max(1, Math.ceil(dt / STEP - 1e-9)), d = dt / n, quiet = view.noRender;
  view.noRender = true;
  try { for (let i = 1; i < n; i++) view.frame(d); } finally { view.noRender = quiet; }
  view.frame(d);
}
// COMING BACK (the snap round, 20 Dec; his 20:22: "fix this thing where hands look like this when i alt tab and am out for like a 30 sec-min ...
// the models dont snap into what they currently should be doing, instead they do that thing where they play 20 moves in 3 sec, or they look
// stuck"). With no frame for more than SNAP_GAP s (another window, a hidden tab, a stall) the page is away: the game goes on (a hidden host's
// table by the interval below, a friend's by the host's messages), but nothing is fed to the picture or to the sound. The first frame back
// puts the picture to now (view.snapTo: every card where it is, everyone as the snapshot says) and steps nothing: no backlog plays, at any
// speed. A shorter gap is caught up as before (stepView). ?capclock (the slow workspace's mouse tests) keeps the old way.
// Which gap counts, and that a slow machine is not away between its frames: away.js.
const AWAY = createAway(realNow), snapGap = () => AWAY.gap();
document.addEventListener('visibilitychange', () => { if (document.hidden) AWAY.hide(); });
const snaps = () => !!(view && view.snapTo) && ses.mode !== 'film' && ses.mode !== 'menu' && !CAP_CLOCK;
function awayNow() { return snaps() && AWAY.now(); }
let last = realNow(), frameErr = '';
// (22 Dec) a frame that throws is said once and the next one comes all the same: one bad frame used to stop the picture for good
function frame() {
  requestAnimationFrame(frame);
  try { frameWork(); } catch (err) { const m = String(err && err.stack || err); if (m !== frameErr) { frameErr = m; console.error('[frame]', err); } }
}
function frameWork() {
  if (SEAT && ses.mode === 'menu') { last = realNow(); return; } // (in the place there is no menu to draw)
  const t = realNow(), gap = t - last; let dt = Math.max(0, Math.min(CATCH_UP, gap));
  if (ses.mode !== 'film') tickTable(); // (after a gap its events are the backlog: awayNow() still holds, so they go to the snapshot only)
  const away = AWAY.begin(gap, document.hidden);
  if (snaps() && (away || ses.stale) && ses.snap) { ses.stale = false; view.snapTo(ses.snap); dt = 0; ses.snapped = (ses.snapped || 0) + 1; }
  ses.stale = false;
  if (SEAT && t < (ses.easyTill || 0)) dt = Math.min(dt, STEP); // (the first seconds at the table in the place: the page's code runs cold, and catching up on slow frames made each one slower still)
  last = t;
  if (QUAL) QUAL.frame(gap, ses.mode !== 'film' && ses.mode !== 'menu' && !document.hidden);
  updateHud();
  // a pause (his 17:58-17:59): alone with bots everything stands still; online the people keep moving (signs, pointing) and
  // only the game's clocks stop. Either way the crowd's beds go quiet.
  if (view) view.armLocked = !!wheel; // his 20:10: his arm is locked while a wheel is open
  const paused = !!(ses.snap && ses.snap.pause), freeze = paused && ses.snap.pauseLimit == null;
  if (view && ses.mode !== 'film') { if (freeze) view.frame(0); else if (CAP_CLOCK) view.frame(Math.min(STEP, dt)); else if (inMenu()) menuFrame(dt); else stepView(dt); }
  if (HELP.isOpen()) HELP.update();
  { const h = view && view.thingHint && menu.classList.contains('off') ? view.thingHint() : null; let x = null, y = null; if (h && h.at && view.renderer) { const r = view.renderer.domElement.getBoundingClientRect(); x = r.left + (h.at.x + 1) / 2 * r.width; y = r.top + (1 - h.at.y) / 2 * r.height; } HOLD_HINT.update(h, x, y); } // (the glass fix: what his hand can do with what it holds)
  if (view && view.audio && view.audio.setPaused && ses.mode !== 'film') view.audio.setPaused(paused);
  if (sound && ses.mode !== 'film') sound.frame(ses.snap, engineNow());
  AWAY.end(); // (when the frame ended: a long frame's own work is not time away)
}
// a hidden host tab keeps the table going. A browser lets a hidden page's timers run once a second (the friends saw everything a second late while the
// host looked at another window): a worker's clock isn't slowed, so it does the calling (the online round). The same clock sends the hands gathered and
// watches who is still there
const NET_TICK = 33;
function onLine() { return !!((ses.mode === 'host' && ses.host && ses.host.friends.length) || (ses.mode === 'friend' && ses.guest && ses.me >= 0)); }
// nobody sees the page: his bell all the same when it is his turn online, and the radio does what the table did to it (it plays on: shared/away.js)
function unseen() {
  if (!ses.snap || (SEAT && SEAT.frozen)) return; if (sound && onLine()) sound.turn(ses.snap);
  const g = view && view.gimmicks, R = g && g._radio, q = ses.snap.radio; if (R && q && ((q.on ? 1 : 0) !== R.state.on || (q.on && q.st !== R.st) || q.vol !== R.vol)) g.radioSet(q);
}
function netTick() {
  if (document.hidden || (SEAT && SEAT.frozen)) tickTable(); // (he got up from the table he runs: it goes on, not drawn)
  if (ses.mode === 'host' && ses.host) { ses.host.beat(); if (realNow() - savedAt > 4) saveTable(); }
  else if (ses.mode === 'friend' && ses.guest) ses.guest.beat();
  awayTick(); if (document.hidden) unseen();
}
try { const w = new Worker(URL.createObjectURL(new Blob([`setInterval(() => postMessage(0), ${NET_TICK})`], { type: 'text/javascript' }))); let on = false; w.onmessage = () => { on = true; netTick(); }; setTimeout(() => { if (!on) setInterval(netTick, NET_TICK); }, 4000); }
catch { setInterval(netTick, NET_TICK); }
// online: his right hand, up to 20 times a second, only when it changed (CONTRACT.md "Everyone's right hand")
let lastHand = '', handStill = false, lastHandAt = 0, lastSel = '', lastSelAt = 0, selN = 0;
const HAND_AGAIN = 0.4; // seconds: an unchanged hand goes out again this often
setInterval(() => {
  if (!view || typeof view.myHand !== 'function') return;
  const online = (ses.mode === 'host' && ses.host && ses.host.friends.length) || (ses.mode === 'friend' && ses.guest && ses.me >= 0);
  if (!online) return;
  // the cards he has clicked up in his fan (ids only, CONTRACT.md "Readable from the other seats"): when it changes, and again every second
  if (typeof view.mySel === 'function') {
    let sel = []; try { sel = view.mySel(); } catch { sel = []; }
    const key = sel.join(','), t = realNow();
    if (key !== lastSel || t - lastSelAt > 1) { lastSel = key; lastSelAt = t; selN++; if (ses.mode === 'host') ses.host.sendSel(sel, selN); else ses.guest.sendSel(sel, selN); }
  }
  if (ses.mode === 'host' && ses.world) ses.host.sendThings(realNow(), ses.world.moving()); // (the things that move, 20 a second; nothing while they rest)
  let h = null; try { h = view.myHand(); } catch { h = null; }
  if (!h) return;
  const key = JSON.stringify([h.where, h.shape, h.holding, h.to ?? -1, Math.round((h.x || 0) * 1000), Math.round((h.z || 0) * 1000), Math.round((h.y || 0) * 1000)]);
  const tNow = realNow();
  // (it stopped: once more at once, so the others know it stands there and don't carry it on; then seldom)
  const same = key === lastHand; if (same && (handStill || tNow - lastHandAt < 0.045) && tNow - lastHandAt < HAND_AGAIN) return; handStill = same; lastHand = key; lastHandAt = tNow; // (a hand held still is sent again: the other screens let a hand go after 1.5 s of silence)
  if (ses.mode === 'host') ses.host.sendHand(h); else ses.guest.sendHand(h);
}, 50); // (20 a second while it moves, measured in the hands round: 12 lost a quick wave's speed; nothing while it rests)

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
    setTable(tableOf(g)); newWorld(n);
    deliver([], E.snapshotFor(g, me));
  };
  window.__film = {
    reset, get renderer() { return view.renderer; }, view: () => view, game: () => ses.g,
    step(dt) { ses.clock += dt; const ev0 = ses.runner.tick(ses.clock), evs = ev0.concat(thingsTick(ev0, dt)); deliver(evs.map((e) => E.eventFor(e, ses.me)), evs.length ? E.snapshotFor(ses.g, ses.me) : null); view.frame(dt); return evs; },
    render() { if (view.render) view.render(); else view.frame(0); },
  };
  reset(Number(params.get('seed')) || 1);
}

// ---------------------------------------------------------------------------------------------
// the language switch (SRPSKI / ENGLISH in the start menu and MENI): every text repaints now
onLang(() => {
  retext(); refreshChips(); layout();
  if (wheel) closeWheel(false);
  if (!$('menuPanel').classList.contains('off')) fillMenuPanel();
  refreshPauseHud(); updatePauseBoard();
  if (view && view.setLanguage) view.setLanguage(getLang());
});
if (params.has('join') && !FILM) early = knock(params.get('join')); // (while the picture loads)
await Promise.all([loadView(), params.has('join') ? null : loadRapier()]); // (a friend's page has no physics: the host's stream)
view.sinceFrame = () => Math.max(0, Math.min(1, realNow() - last));
window.__mm = { radio: MENU_RADIO, menuRadio, snapGap: () => snapGap(), help: HELP, pointLinger: (sec) => { POINT_LINGER = sec; }, ses, E, view: () => view, snap: () => ses.snap, sendIntent, deliver, sound: () => sound, setPointing, openWheel, closeWheel, leanWheel, INSULTS, SIGNS, pauseToggle, pauseInfo, pauseMenu };
if (FILM) { if (params.has('warm') && view.warm) view.warm({ seats: Number(params.get('seats')) || 4 }); setupFilm(); } // (?film&warm: test/hitch-page.mjs)
else if (SEAT) (await import('./seat-play.js')).seatPlay({ setQuality: seatQuality, SEAT, SAVED, E, ses, settings, menu, closeMenu, showHud, hideBanner, startHost, startFriend, banner, tr, early: (id) => { if (id) early = knock(id, 1); else if (early) { const K = early; K.p.then((L) => { K.link = L; }, () => { K.link = { closed: true }; }); return K; } return early; }, noEarly: () => { const K = early; early = null; if (K) K.p.then((L) => L.close(), () => {}); }, setMenuPanel, tryNewGame, endTable, makeSeats, curPlace, realNow, phys: () => RAPIER, view, aimNow, setPointing, wheelOpen: () => !!wheel });
else if (params.has('join')) startFriend(params.get('join'));
else if (SAVED) startHost(SAVED);
else if (params.has('host') && !onlineBlockedHere()) { showMenu(); startHost(); }
else showMenu();
if (!SEAT && ses.mode === 'menu' && view && view.warm) setTimeout(() => { try { if (ses.mode === 'menu') view.warm({ seats: Number(settings.seats) || 4 }); } catch (err) { console.warn('[warm]', err); } }, 400); // (the code round: the game's shaders compiled beside the menu, not in his first seconds of play)
requestAnimationFrame(frame);
