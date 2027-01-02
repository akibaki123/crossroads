// The bay's page: his legs, his eyes, the machines he walks up to, the friends, the crowd. What is decided is core/keeper.js; what is seen of a game is its own look.
//   ?flat the plain stand-in place · ?solo nobody else · ?net=bc friends in tabs of this browser (tests) · ?new forget the last evening · ?at=<spot> starts before it · ?crowd=<n> · ?stats · ?step the clock stands, window.__bay.step(s) moves it · ?lang=en
import * as THREE from 'three';
import { Many } from './core/many.js';
import { openLine, store } from './core/line.js';
import { createKeeper, spotsOf } from './core/keeper.js';
import { rngOf, realSeed } from './core/rng.js';
import { Walk, LEGS } from './core/walk.js';
import { standUp } from './core/stand.js'; import { freeSpot, Presses, Notice, ROOMY } from '../unstuck.js';
import { Machine, FAST, LAGS } from './core/show.js';
import { createFolk } from './core/folk.js';
import { createStake } from './core/stake.js';
import { createAuto, createRun, autoButton, twiceButton, HOLD, LATE as LATE_BET } from './core/auto.js';
import { cheatList } from './core/cheat.js';
import { takeKey } from '../boss.js';
import { createMenu } from '../menu.js';
import { settingsOf } from '../save.js';
import { quality } from '../quality.js';
import { Friends } from './core/friends.js';
import { perchesOf, usesOf } from './core/people-spots.js';
import { sound } from './core/sounds.js';
import * as SOUND from './sound/index.js';
import { townRadio } from './sound/radio.js';
import { Hurt } from './core/hurt.js'; import { createBurn } from './core/burn-page.js'; import { createLocals } from './core/locals.js';
import { Bounty } from './crowd/bounty.js';
import { createMooch } from './core/mooch-page.js'; import { pareAt } from './core/pare.js'; import { ANGLE } from './crowd/look.js'; import { Ride } from './core/ride.js';
import { EYE } from '../plan.js'; import { waveAt, REST, WAVE, PHASE_AT, felt, feltAt } from './core/wave.js';
import { Dust } from './core/quake.js';
import { Arrive } from './core/arrive.js'; import { SUN_AT } from './place/sky.js';
import { t, w, lang, setLang } from './core/words.js';
import { GAMES } from './games/list.js';
import { S } from './spots.js';
import { rest, drawn } from './core/breath.js'; import { warmTown, mirrors, hisBody } from './core/warm.js';   // (in the house this page is made in bites: core/breath.js)
import { createTownMap } from './map/index.js';
import { signsOf } from './map/signs.js';
import { use as madePeople } from '../face/draw.js';
import { wearOf } from './core/mine.js';
import { bayFloor } from '../drops/bay.js';
import { townHands, wireOf } from '../held/bay.js';
import { OPEN as LUCKY } from '../lucky6/open.js';

// IN THE HOUSE this page stands in a frame over it (src/town.js, WAY): who he is, his purse, language, how fine, how loud come from there; it makes itself ready in the dark, stands still till he steps out, and gives him back at the ice slot's lever. By itself (bay.html): null
const HOUSE = (() => { try { return (window.frameElement && window.frameElement.HOUSE) || null; } catch { return null; } })(); madePeople(); if (HOUSE) { wearOf(HOUSE.me.person); SOUND.suspend(); }   // (silent till he steps out)

const told = (k) => { if (HOUSE && HOUSE.made) HOUSE.made(k); };   // (how far this page is made, 0..1: the crack of light he walks to in the dark stands as near as that says, src/wayin)
const P = new URLSearchParams((window.BAY_ALONE ? 'solo&stats&crowd=150&' : '') + location.search.slice(1)), Q = HOUSE ? HOUSE.q : Math.min(2, +(new URLSearchParams(location.search).get('q') ?? 1)), $ = (id) => document.getElementById(id), canvas = $('bay'), STEP = P.has('step');
setLang(HOUSE ? HOUSE.lang : P.get('lang') || store.get('lang', 'sr'));
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); renderer.setPixelRatio(P.has('px') || !HOUSE ? Math.min(devicePixelRatio || 1, +P.get('px') || 1.5) : HOUSE.ratio); renderer.toneMapping = THREE.ACESFilmicToneMapping;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(70, 1, 0.08, 600); cam.rotation.order = 'YXZ'; Many.cam = cam; Many.scene = scene;
const size = () => { renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }; addEventListener('resize', size); size();

// ---- the place: the real one, or the stand-in
async function loadPlace() {
  if (!P.has('flat')) try { const m = await import('./place/index.js'), p = await m.buildPlace({ scene, renderer, quality: ['low', 'mid', 'high'][Q] }), s = p.start, pl = { ...p, spots: p.spots || (await import('./spots.js')).SPOTS, start: s && s.at ? s : { at: [s.x, s.y, s.z], yaw: s.yaw + Math.PI, pitch: s.pitch } };   // (its yaw is a camera's)
    pl.perches = p.perches || perchesOf(pl, GAMES.filter((g) => g.seats === 1 && g.crowd !== false).flatMap(spotsOf)); pl.uses = p.uses || usesOf(pl); return pl; } catch (err) { console.error('[bay] the place is not there, the flat one stands in:', err); scene.clear(); }
  return (await import('./core/flat-place.js')).buildPlace({ scene, renderer, quality: 2 });
}
told(0.05); const place = await loadPlace(), spots = place.spots, V3 = THREE.Vector3;
// machines light up who stands near them (ctx.shineOn): on top of the painted light
const glows = new Map(); if (place.lightAt) { const own = place.lightAt; place.lightAt = (x, y, z, o) => { const L = own(x, y, z, o); for (const g of glows.values()) { const d2 = (x - g.x) ** 2 + (z - g.z) ** 2, k = d2 < g.r * g.r ? (1 - d2 / (g.r * g.r)) ** 2 : 0; if (k) for (let c = 0; c < 3; c++) L[c] += g.rgb[c] * k; } return L; }; }
const start = place.start || { at: [0, 0, 0], yaw: 0 }, me = new Walk(place, { x: start.at[0], y: start.at[1], z: start.at[2], yaw: start.yaw }); me.pitch = start.pitch || 0; me.dry = !P.has('swim');
const outOfWater = (dt) => { if (!me.dry || !me.wet || me.path) { me.soak = 0; return; } me.soak = (me.soak || 0) + dt; const b = me.prev || me.last; if (me.soak > 1.1 && b) { me.soak = 0; const d = Math.hypot(b[0] - me.x, b[2] - me.z); me.carry({ points: [[me.x, me.y + me.sink, me.z], b], secs: Math.max(1.1, Math.min(3.2, d / 14)), arc: Math.max(1.6, d * 0.14) }); } };   // (whatever threw him in: he is back where he last stood)
{ const s = spots[P.get('at')]; if (s) { [me.x, me.z] = s.stand[0]; me.y = s.at[1]; me.yaw = Math.atan2(s.at[0] - me.x, s.at[2] - me.z); } }


// ---- who decides, who is here
const keeper = createKeeper({ games: GAMES, rng: rngOf(+P.get('seed') || realSeed()), now: () => (line ? line.now() : 0) }), machines = new Map(), on = {}, tellOn = (n, d) => { for (const f of on[n] || []) f(d); };
if (!HOUSE && P.has('puma') && P.has('solo')) { const g = keeper.games.cougars, roll = g.roll; g.roll = (r, bet, s) => { if (bet.folk) return roll(r, bet, s); let R; do R = roll(r, bet, { ...s, fr: 1, free: 4, bet: 10, won: 240, stay: [1, 1, 0] }); while (!R.show.out); return R; }; }   // (?solo&puma, alone and with that evening's own money: every press lets him out, to look at it. Never in the house)
let map = null, line = null, hands = null, mooch = null, slips = null, early = [], crowd = null, seated = null, shake = 0, word = 0;
const say = (s, secs = 2.6) => { $('word').textContent = s; $('word').classList.add('on'); word = secs; };
// money that comes into his pocket without his taking it: it says so beside the number it goes into
const along = (n, win) => { if (win) document.querySelectorAll('.along.win').forEach((q) => q.remove()); const e = document.createElement('div'); e.className = win ? 'along win' : 'along'; e.textContent = '+' + n; $('gold').after(e); setTimeout(() => e.remove(), 2600); };
const mySpot = () => { for (const m in keeper.S.m) if (keeper.S.m[m].seats.includes(line.me.id)) return m; return null; };
// what his arms do at a table whose look knows (poker: his chips): { arm, pose } for people/gait.js
const bodyAt = (id) => { for (const m in keeper.S.m) { const i = keeper.S.m[m].seats.indexOf(id); if (i >= 0) { const g = machines.get(m), v = g && g.view; return v && v.armsOf ? v.armsOf(i) : null; } } return null; }, satAt = (id) => { for (const m in keeper.S.m) { const i = keeper.S.m[m].seats.indexOf(id), g = i >= 0 && machines.get(m), v = g && g.view; if (v && v.sits) return v.sits(i); } return spotOf(id); };
const spotOf = (id) => { for (const m in keeper.S.m) if (keeper.S.m[m].seats.includes(id)) return keeper.games[m].afoot ? null : spots[m] || null; return null; };
// a game with `afoot: true` (the lift): whoever has its seat stands in it on his own legs: he walks, looks and falls as anywhere, nothing of the seat's camera; E, a click and the wheel go to its look
const legs = () => !!seated && !!keeper.games[seated].afoot, still = () => !!seated && !legs();

// who of the crowd sits at a table: [{ seat, id: whose body }], or null when there is no crowd
const folkAt = (spot) => (crowd ? crowd.sim.L.filter((p) => p.home >= 0 && (p.st === 'sit' || p.st === 'hold') && crowd.sim.H[p.home].spot === spot).map((p) => ({ seat: crowd.sim.H[p.home].seat, id: crowd.look.B[p.b % crowd.look.B.length].id })) : null); keeper.folk = folkAt;
// ---- what a game is given (games/HOW-TO.md)
const winds = new Map();
function ctxOf(spot, game) {
  const mac = machines.get(spot), at = place.sockets[spot].getWorldPosition(new V3()), A = at.toArray(); let count = 0, of = -1;
  const stage = mac.stage, key = (what) => { const n = mac.now ? mac.now.n : -1; if (n !== of) { of = n; count = 0; } return n >= 0 ? `${what}:${spot}:${n}:${count++}` : `${what}:${spot}:t${Math.floor(line.now() / 2)}`; };
  const crowds = () => !!(mac.now && mac.now.folk), hush = () => mac.quiet || stage.fast;   // (it is the crowd that plays; it is being caught up, unseen)
  const cue = (what, s, p, o) => { const k = typeof o === 'string' ? `${what}:${spot}:${o}` : key(what); if (!hush()) line.ask({ k: 'cue', key: k, what, s: Math.max(0, Math.min(1, s)), at: (p || A).map((x) => Math.round(x * 100) / 100), spot, ...(typeof o === 'object' ? o : null) }); };
  return {
    who: (s) => { const id = keeper.machine(spot).seats[s]; return id ? nameOf(id) : null; },   // (the friend on that chair, by name)
    socket: place.sockets[spot], spot, at: A, size: spots[spot].size, me: line.me.id, stage, wait: (s) => stage.wait(s), rng: rngOf(realSeed()), now: () => (line ? line.now() - mac.back : 0), bet: () => stake.bet, gold: () => keeper.S.gold[line.me.id] ?? 0, purse: () => pocket(), lightAt: (x, y, z) => (place.lightAt ? place.lightAt(x, y, z) : [0.25, 0.22, 0.2]), say: (s) => { if (hush()) return; if (seated === spot && s) say(s); }, w, t, quality: Q, sound: (n, p, o) => { if (!hush() && stage.hears(n)) sound(n, p, { ...o, spot, crowd: crowds() }); }, renderer, scene, camera: cam,
    own: () => mac.own, askOwn: () => line.ask({ k: 'own', m: spot }),   // (own: what only I was told, keeper.js)
    crowds, machine: () => (mac.past ? { ...keeper.machine(spot), ...mac.past } : keeper.machine(spot)), mine: () => seated === spot, elsewhere: () => !!seated && seated !== spot,
    // what goes on away from any machine (the plane): the house's clock, a word to the keeper about this table, his own body (walk.js), the friends, the crowd as it is seen, something to bump into (metres, in the spot's frame)
    // everything done on the machine itself (shine-kit/hands.js): the bet a step up or down, what he has
    more: (d) => { if (seated === spot) bump(d); }, money: () => { const w = keeper.games[spot].seats === 1 && keeper.machine(spot).seats[0]; return w ? pocketOf(w) : 0; },   // (his money who plays here, on every page, without what he hasn't been shown yet; 0: no player there)
    paid: (p = mac.now) => shownWin(p),   // (this win has been shown NOW: it is in the number of his pocket. By itself: when play ends; a look that lets play end before sets p.hold = true and says it when it is over)
    // the light it throws on people near it: [r, g, b] now, over the hall's own; null: none any more
    shineOn: (rgb, r = 4, y = 1.5) => { if (rgb) glows.set(spot, { x: A[0], y: A[1] + y, z: A[2], rgb, r }); else glows.delete(spot); },
    show: (d) => line.ev('bay show', { m: spot, d }),   // (a word to the same game on everybody else's page, kept nowhere, under 4000 letters: its look's `seen(who, d)`)
    send: (h) => { if (seated === spot) act(h); }, ask: (v) => line.ask({ k: 'live', m: spot, v }), move: (v) => { if (seated === spot) act({ move: v }); }, body: me, view: spots[spot].view, friends: () => friends.list, crowd: () => crowd, solid: (...a) => place.solid && place.solid(spot, ...a),
    // where: [x, y, z] in the bay's metres, or left out: at the machine; name: what it is about, the same on every page (left out: counted by the plays)
    scare: (s, where, name) => { if (crowds()) { cue('look', s, where, name); return; } cue('scare', s, where, name); if (s > 0.5 && !hush()) shake = Math.max(shake, s); }, cheer: (s, where, name) => cue('cheer', crowds() ? s * 0.6 : s, where, name), look: (s, where, name) => cue('look', s, where, name), groan: (s, where, name) => cue('groan', s, where, name),
    freeze: (s, where, name) => cue('freeze', s, where, name),   // (a great cold: people on their feet round it stand still as they are, white with frost, some seconds, then go on)
    place, home: HOUSE && (() => goHome()), up: () => getUp(), sit: () => { if (!seated && line.ready) line.ask({ k: 'sit', m: spot, seat: 0 }); }, seated: () => seated,   // (what place/index.js gave: the mammoth, where one starts; he gets up from this machine)
    gather: (s, where, name) => cue('gather', s, where, name),   // (people on their feet near it come and stand where one watches it from)
    clear: (r, secs, where, name) => cue('clear', 1, where, { r, secs }),   // (something is about to come down at `where`: the crowd leaves a circle of r m quickly and keeps out for secs)
    // a wind on whoever walks here: f(x, z) -> [x, z] m/s it carries him in a second, or null; asked every picture until it is taken away with null
    wind: (f) => { if (f) winds.set(spot, f); else winds.delete(spot); },
    sitters: (secs = 0) => (crowd ? crowd.sitters(spot, secs) : []),   // (which of its chairs people of the crowd sit on; secs: only who stays that long)
    folk: () => folkAt(spot),
    act: (seat, f) => { if (!crowd) return; const i = crowd.sim.H.findIndex((h) => h.spot === spot && h.do === 'sit' && h.seat === seat); if (i >= 0) { if (f) crowd.look.acts.set(i, f); else crowd.look.acts.delete(i); } },   // (f: how somebody of the crowd on that chair moves, crowd/look.js; null: by himself again)
    // people come in at a place (out of a door, off a boat), walk off the way yaw says and are the crowd's from then on; as many go elsewhere, where nobody looks. who: a list of colours (somebody of the town in such cloth) or names of the game's own `people`.
    // wait: s before the first; every: s between two (left out: two abreast, quickly); to: [[x, z], ...] places where each stops and shows that he has won: a bow, his money, a wave back
    come: (who, where, yaw = 0, { wait = 0, every = 0, to = null } = {}) => { if (who.length) cue('come', 1, where, { who: who.slice(0, 24), yaw: Math.round(yaw * 1000) / 1000, wait, every, to: to && to.map((q) => q.map((v) => Math.round(v * 100) / 100)) }); },
    // a beast jumps out at `where` and goes through the room (crowd/hunt.js): { kind, n: how many it gets, secs, prey: a player it takes first, stand: [x, z] where he is, out: where it sits down before it leaves, pane }. hunting(): the crowd's clock and the beast, or null; beast(kind): make it ready
    hunt: (o, where) => cue('hunt', 1, where, { hunt: o }), hurt: (s, where) => cue('hurt', s, where), beast: async (kind) => { if (!crowd) return; const c = await crowd.gore.ready(kind); if (!crowd.gore.made) crowd.gore.make(); const v = c.mesh.visible; c.mesh.visible = true; renderer.compile(c.mesh, cam, scene); c.mesh.visible = v; },
    news: (f) => (on.news = on.news || []).push(f), crowded: () => !!crowd && !!place.hall && !crowds(), hall: place.hall,
    shake: (k) => { if (!hush()) shake = Math.max(shake, crowds() ? k * 0.5 : k); }, quake: () => quake,   // (quake: how the ground and the water are just now, core/wave.js)
    // one big event at a time: resolves true when it is this one's turn (at the same moment on every page), false when its turn has long been, and always when it is the crowd that plays
    events: { ask(id, secs) { const k0 = key(id); if (crowds()) return Promise.resolve(false); if (!hush()) line.ask({ k: 'event', key: k0, secs }); return new Promise((r) => { const see = () => { const E = keeper.S.ev; if (stage.fast || E.old.includes(k0)) return r(false); if (E.on && E.on.key === k0) return r(true); stage.wait(0.1).then(see); }; see(); }); } },
  };
}
async function setUp(spot, game) {
  const m = machines.get(spot); if (m.building || !place.sockets[spot]) return; m.building = true;
  try { m.view = await game.build(ctxOf(spot, game)); await rest(); place.hide && place.hide(spot, true, !!game.solid); for (const o of game.also || []) if (place.hide) place.hide(o, true); if (m.view.solid && place._col) { const s = spots[spot], c = Math.cos(s.yaw), n = Math.sin(s.yaw); for (const [x, z, w, d, h] of m.view.solid) place._col.box((s.at[0] + x * c + z * n) / S, (s.at[2] - x * n + z * c) / S, w / S, d / S, s.yaw, s.at[1] / S - 0.5, (s.at[1] + h) / S); } if (m.view.auto) { await rest(); m.btn = autoButton(renderer, m.view.auto); (m.view.auto.on || place.sockets[spot]).add(m.btn.mesh); m.btn.frame(0, auto, false); if (m.view.auto.two) { await rest(); m.two = twiceButton(renderer, m.view.auto); (m.view.auto.on || place.sockets[spot]).add(m.two.mesh); m.two.still(0, true); } } await rest(); const M = keeper.machine(spot); m.view.restore && m.view.restore(M.state); if (m.state === undefined) m.state = M.state; }   // (what it stands at from now on: a page that looks away before the first play it hears of finds its way back)
  catch (err) { console.error('[bay] build', spot, err); } m.building = false; m.at = line.now();
}
for (const s in keeper.games) { const m = new Machine(s, keeper.games[s]); machines.set(s, m); m.state = keeper.machine(s).state;
  m.began = (p) => { if (p.folk && !m.quiet) { line.ask({ k: 'saw', m: s, n: p.n }); crowd && crowd.react(s, 'press', 0.45); } };
  m.gone = (p) => line.ask({ k: 'saw', m: s, n: p.n, end: 1 });   // (he has turned away in the middle of it)
  m.done = (p) => { m.won = p.pay > 0; if (!p.hold) shownWin(p); if (p.was && seated === s && !costly(m.game, p.state) && costly(m.game, p.was)) soon = 0;   // (a bonus has opened: a click left over from before doesn't begin it)
    if (p.folk && m.awake) { line.ask({ k: 'saw', m: s, n: p.n, end: 1 }); if (crowd && !m.quiet) { const x = p.pay / Math.max(1, p.bet); if (x >= 8) crowd.react(s, 'cheer', x >= 40 ? 3.4 : 1.7); else if (!p.pay && Math.random() < 0.13) crowd.react(s, 'groan', 1.4); } } tellOn('done', { spot: s, ...p }); }; }
const settleAll = () => { for (const [s, m] of machines) m.put(keeper.machine(s).state); };
// who of the machines moves on this page: the one he sits at, what flies by itself, and what he could see from where he stands; the rest stands still and is caught up when he looks again
const SEE = { FAR: 34, OUT: 6, CLOSE: 9, REST: 1.5 };   // m (a game may say `far`); m more before it stops; m all round him; s after he has turned away
const peeked = (s) => !!peek && !!s && Math.hypot(s.at[0] - peek.x, s.at[2] - peek.z) < hands.near; let peek = null;   // (round the one he looks through in his watch)
function awaken(m, dt) {
  const g = m.game, s = spots[m.spot], X = s.at[0] - cam.position.x, Z = s.at[2] - cam.position.z, d = Math.hypot(X, Z), e = cam.matrixWorld.elements, r = Math.hypot(s.size[0], s.size[2]) / 2, ahead = -(X * e[8] + Z * e[10]) + r > 0.3 * d;
  const see = !(document.hidden && !STEP) && (g.live || peeked(s) || (g.big && g.big(keeper.machine(m.spot), line.now())) || seated === m.spot || (d < (g.far ?? SEE.FAR) + (m.awake ? SEE.OUT : 0) && (d < SEE.CLOSE + r || ahead)));
  if (m.awake && !m.busy && g.seats === 1 && m.view.shut && crowd && !(crowd.sim.shut && crowd.sim.shut.spot === m.spot)) { if ((m.dead = (m.dead || 0) + dt) > 4) { m.dead = 0; m.view.restore(m.state); } } else m.dead = 0;   // (it was mended while nobody here looked)
  if (see) { m.idleFor = 0; if (!m.awake && !m.catching) m.wake(line.now(), T); } else if (m.awake && !m.catching && (m.idleFor = (m.idleFor || 0) + dt) > SEE.REST) m.sleep(line.now());
}
// something hurts people: what is heard, who of the players it is, which game has lost its dealer (its look's hurt({ who: 'dealer', n, dir, back }))
const hurt = new Hurt();
const nthWork = (h) => { const H = crowd.sim.H, L = H.filter((q) => q.spot === H[h].spot && (q.do === 'work' || q.do === 'own')); return L.indexOf(H[h]); };
function onHurt(e) {
  const at = e.x !== undefined ? [e.x, e.y ?? 2, e.z] : null; if (e.k === 'burst') { shake = Math.max(shake, 1); sound('cougar_scream', at); } else if (e.k === 'hit') { sound(e.i % 2 ? 'scream_m' : 'scream_f', at); sound('cougar_bite', at); } else if (e.k === 'eye') { sound('cougar_scream', at); if (e.who === line.me.id && !hurt.on) { shake = Math.max(shake, 0.5); say(t('bay_hunted'), 2); } } else if (e.k === 'roar') { sound('cougar_scream', at); shake = Math.max(shake, 0.25); } else if (e.k === 'sit') sound('cougar_lick', at); else if (e.k === 'player') sound('cougar_bite', at);
  if (e.k === 'player' || e.k === 'blast') { const d = Math.hypot(me.x - e.x, me.z - e.z), mine = e.k === 'player' ? e.who === line.me.id && !!fallen() : d < e.r && !hurt.on && !ride.on; if (mine) knock(e); else if (e.k === 'player') friends.down(e.who); }
  if (e.k === 'jolt') { if (e.who === line.me.id) { hurt.jolt(); shake = Math.max(shake, 0.7); } sound('hype_hit', at || undefined, { note: 2 }); } if (e.k === 'burst') inHall = crowd.sim.inRoom({ x: me.x, y: me.y, z: me.z }); if (e.k === 'sit') for (const p of [...unseen]) if (p.spot === 'cougars') shownWin(p); bounty.news(e);
  if (e.h !== undefined && e.h >= 0 && ['own', 'hit', 'staff'].includes(e.k)) { const q = crowd.sim.H[e.h]; if (q.do === 'work' || q.do === 'own') { const m = machines.get(q.spot); if (m && m.view && m.view.hurt) m.view.hurt({ who: 'dealer', n: nthWork(e.h), dir: [e.dx || 0, e.dz || 0], back: e.k === 'staff' }); } }
  tellOn('news', e);
}
// the player `who` on the floor, as the crowd's page has it (crowd/hunt.js, the same everywhere), or null
const fallen = (who = line.me.id) => (crowd && crowd.sim.fallen.find((f) => f.who === who && !f.up)) || null; let inHall = false, fell = -1, dragHint = false;
const bounty = new Bounty(scene, { w, me: () => line.me.id, name: (id) => { const p = line.people.get(id); return p ? p.name : ''; }, sound: (n, o) => { if (hurt.on || inHall) sound(n, [me.x, me.y + 1, me.z], { vol: 0.5, ...o }); } });
// where his eyes go while he lies there and leaves the mouse alone: the beast, then the medic who comes to him
const gazeAt = () => { const f = fallen(), G = crowd.gore, i = f ? crowd.sim.L.findIndex((p) => p.job && p.job.who === f.who) : -1; if (i >= 0) { const e = crowd.look.P[i]; return [e.x, e.y + 1.2, e.z]; } return crowd.sim.beast && G.last ? [G.last.x, me.y + 0.7, G.last.z] : null; };
function knock(e) { // he is down: his bets play out; the cougar's stay where they fell till a medic has been (hurt.js), anybody else wakes up before the casino's door
  const h = place.hall, g0 = keeper.S.gold[line.me.id] ?? 0, at = seated; line.ask({ k: 'taken' }); if (seated) seatedNow(null, 0, true); keys.clear(); me.path = null; const face = () => { const G = crowd.gore; return e.k === 'player' && G.cat ? { at: G.cat.mouth.toArray(), from: G.last } : null; };
  const stay = e.k === 'player'; if (stay) { const f = fallen(); fell = f ? f.t : -1; }
  hurt.start({ me, face, stay, late: !!e.late, body: e.at, gaze: gazeAt, state: () => (fallen() ? 'down' : 'up'), dir: [e.dx || 0, e.dz || 1], wake: h && h.wake, floor: (x, z, y) => { const f = place.floorAt(x, z, y); return f ? f.y : y; }, up: () => { const n = (keeper.S.gold[line.me.id] ?? 0) - g0, L = keeper.S.m.cougars && keeper.S.m.cougars.last, b = at === 'cougars' && L && L.out ? (L.fr ? L.won : L.sum) + L.out.rest : 0; say([n > 0 ? t('bay_dead_paid', { n }) : t('bay_dead'), b > 0 ? t('bay_dead_rest', { b }) : ''].filter(Boolean).join('\n'), n > 0 ? 9 : 4); } });
}
// ---- the great wave (core/wave.js): where the water is, from the event's begin on the house's clock, no machine needed. What it looks like: place/wave.js. Loose things of the games (userData.loose on a mesh) hop while the ground shakes
let quake = REST, quakeWas = '', dust = null, loose = null, turn0 = null, waveBy = ''; const SCARED = [[0, 1, 1], [9, 1, 1], [18, 1, 9], [27, 1, 14], [35, 1, 19], [-9, 1, 1], [-18, 1, 7], [-28, 1, 17], [-22, 1, 1], [0, 1, 34], [15, 1, 38], [3, 1, 50], [6, 8, 45]];   // (the fright begins everywhere at once: everybody outside has seen it)
function quakeFrame(dt) {
  const E = keeper.S.ev, from = E ? E.quake : undefined; quake = BAY.quakeT !== undefined ? waveAt(BAY.quakeT) : from !== undefined && from !== null ? waveAt(line.now() - from) : REST; if (!quake.on && !quakeWas) { if (dust && dust.m.visible) dust.frame(dt, quake, cam, me.y); return; }
  const q = quake, was = quakeWas, room = !!(place.indoors && place.indoors(cam.position.x, cam.position.y, cam.position.z)), k = felt(cam.position.x, cam.position.z, room), mine = feltAt(q, k, room); quakeWas = q.on ? q.phase : ''; shake = Math.max(shake, mine.shake);   // (k: how much of it reaches where he is, core/wave.js)
  if (q.on && !was) { const M = keeper.games.quake && keeper.machine('quake'), id = (M && M.seats[0]) || line.me.id, o = id === line.me.id ? line.me : line.people.get(id); waveBy = `${String((o && o.name) || '').slice(0, 14).toUpperCase()} ×2`; }   // (whose it is stands on it, in foam)
  place.wave && place.wave(q, waveBy, cam);
  if (crowd) { const L = crowd.look; L.weed = mine.wet; if (q.on && !room && q.t > WAVE.rumble && q.t < PHASE_AT.come + 0.8) { if (!L.big || L.big.wave) L.big = { x: 0, y: 6, z: 260, k: 1, wave: 1 }; } else if (L.big && L.big.wave) L.big = null; }
  if (q.on && q.phase !== was) { const late = q.t - PHASE_AT[q.phase] > 1.5, cue = (what, s, at, n = 0) => line.ask({ k: 'cue', key: `wave${Math.round((from || 0) * 10)}:${q.phase}${n}`, what, s, at, out: 1 }), loud = (n) => sound(n, room ? [2, 4, 22] : undefined); if (!late) {   // (out: nobody inside the casino is frightened; loud: in there one hears it far away, through the wall)
    if (q.phase === 'rumble') { sound('quake_rumble', [12, 6, 39.4]); cue('look', 1, [12, 6, 39.4]); } if (q.phase === 'ebb') loud('wave_ebb'); if (q.phase === 'come') { loud('wave_siren'); loud('wave_roar'); SCARED.forEach((at, i) => cue('scare', 1, at, i)); } if (q.phase === 'over') cue('jolt', 1, [0, 1, 20]); if (q.phase === 'off') loud('wave_off'); } }
  // it is over HIM: his own moment. Whoever stands is pushed along by it, whoever sits stays where he sits
  { const h = place.under ? place.under() : 0; if (h && !BAY.wetNow) { sound('wave_hit'); shake = Math.max(shake, 0.6 + 0.5 * Math.min(1, k)); } BAY.wetNow = !!h; if (h && !still() && !me.path) { me.vz -= 11 * dt; me.vx += Math.sin(T * 5) * 7 * dt; } }
  if (!loose || loose.n !== machines.size * 1000 + [...machines.values()].filter((m) => m.view).length) { loose = []; loose.n = machines.size * 1000 + [...machines.values()].filter((m) => m.view).length; for (const s in place.sockets) place.sockets[s].traverse((o) => { if (o.userData.loose) { const p = spots[s].at; o.userData.felt = felt(p[0], p[2], place.indoors && place.indoors(...p)); loose.push(o); } }); }
  loose.forEach((o, i) => { const y = q.on ? Math.abs(Math.sin(T * (15 + i % 5) + i)) * q.rattle * (o.userData.felt ?? 1) * 0.02 / (o.userData.loose === true ? 1 : o.userData.loose) : 0; o.position.y += y - (o.userData.hop || 0); o.userData.hop = y; });
  if (!dust) dust = new Dust(scene); dust.frame(dt, mine, cam, still() ? cam.position.y - 1.6 : me.y);
}
// while it comes he may turn his head all the way round from his chair, with the mouse, himself: k how free his neck is
const neck = () => (quake.on && quake.t < 16 && !(place.indoors && seated && place.indoors(...spots[seated].at)) ? Math.min(1, quake.t / 0.6) * Math.min(1, (16 - quake.t) / 0.8) : 0);

// ---- what a press costs, and the seat
let soon = 0, down = 0, tapped = false, clanked = false, askedAt = 0, askedN = -1;
// WINS OF A MACHINE FOR ONE that are in a pocket already but haven't been shown to the end: every number of money leaves them out until then. Got up in the middle: he sees them at once
const unseen = new Set(), HOLD_MOST = 12;   // s: a win a look forgot to show is his all the same
function shownWin(p, cut = false) {
  if (!p || !unseen.delete(p)) return; const mine = p.who === line.me.id, m = machines.get(p.spot), s = spots[p.spot]; if (mine) { along(p.pay, true); if (cut || p.pay > p.bet) sound('coins_out'); }
  if (!cut && m && m.view && m.view.told && m.awake && !m.quiet) m.view.told({ k: 'paid', who: p.who, n: p.pay, to: mine ? [cam.position.x, cam.position.y - 0.4, cam.position.z] : [s.stand[0][0], s.at[1] + 1.2, s.stand[0][1]] });   // (to: where his hand is: the look lets its coins fly there)
}
const cutWins = (spot, who) => { for (const p of [...unseen]) if (p.spot === spot && p.who === who && !(p.show && p.show.out && spot === 'cougars')) shownWin(p, true); };   // (the cougar's: he lies there and watches it being counted, it is in the number of his pocket when the beast goes: onHurt)
const pocketOf = (who) => { let n = keeper.S.gold[who] ?? 0; for (const p of unseen) if (p.who === who) n -= p.pay; return Math.max(0, n); };
const stake = createStake(), auto = createAuto(store.get('auto', 5), (n) => store.set('auto', n)), run_ = createRun(auto), quick = { on: !!store.get('fast', false), flip() { quick.on = !quick.on; store.set('fast', quick.on); } }, bump = (d) => { if (!auto.on || !spins()) stake.more(d); };   // (the bet stays as it is while a run of spins is on)
const mach = () => machines.get(seated), costly = (g, S) => !g.cost || g.cost(g.min, S) > 0;
// ×2 on the machine: what the next press costs, twice as much (not while a run of spins is on, not in free spins, never more than he has)
const priceOf = (v) => (v.auto && v.auto.price ? v.auto.price() : stake.bet), canTwice = () => { const v = mach().view, g = keeper.games[seated], q = v.auto.two, n = priceOf(v); return !auto.on && costly(g, keeper.machine(seated).state) && n < g.max && Math.min(g.max, n * 2) <= (keeper.S.gold[line.me.id] ?? 0) && (!q.can || !!q.can()); }, double = () => { const v = mach().view; mach().two.press(); sound('slot_button', spots[seated].at); if (auto.on) { quick.flip(); return; } if (!canTwice()) return; if (v.twice) v.twice(); else stake.twice(); };
// HIS CLICK WHILE IT PLAYS (core/show.js, tap): reels slam, a count runs to its end; nothing left to hurry: he wants the next one, which begins as soon as this one is over (KEEP s, then it is forgotten: a click never waits behind a big win)
const KEEP = 0.6, spins = () => !!mach().view && !!mach().view.auto && !mach().view.auto.next && keeper.games[seated].seats === 1, reels = () => spins() && !mach().view.auto.many, asking = () => reels() && askedN === keeper.machine(seated).n && performance.now() - askedAt < 1200;
// HOW FAST THE PLAY BEFORE HIM MAY GO (core/show.js): his own run with BRZO on; somebody else's as soon as the next one waits behind it (his machine is quicker than this page shows it). Free spins never
const hasteOf = (m) => { const p = m.now, g = m.game; if (!p || p.folk || m.catching || g.seats !== 1 || !m.two || !costly(g, p.was ?? p.state)) return null; m.stage.x = p.pay / Math.max(1, p.bet || 1); if (p.who === line.me.id) return seated === m.spot && auto.on && quick.on ? FAST : null; const n = m.q.filter((q) => !q.folk).length; return n > 2 ? LAGS : n ? FAST : null; };
// s to the next spin of his run: a win stays to be read
const gapOf = (o, m) => (!quick.on || !costly(m.game, keeper.machine(m.spot).state) ? o.gap : m.won ? FAST.read : FAST.gap);
const acting = () => { if (!seated || keeper.games[seated].seats !== 1) return false; const m = mach(); return !!m.now && !m.now.folk && m.now.who === line.me.id && !m.catching; };
function tap() { const m = mach(), v = m.view, was = m.stage.tap(); if (was === 'late' && reels()) soon = T + KEEP; { const q = v && (v.nudge ? v : v.hands); if (q && q.nudge) q.nudge(); } tellOn('tap', was); return was; }
function press(d) {
  if (!seated) { down = 0; return; } const g = keeper.games[seated], m = mach(); if (d === !!down) return;
  if (d) { if (m.busy && !g.open) { if (m.now && m.now.folk) { m.stage.rush(); soon = Infinity; } else if (acting()) tap(); return; } if (asking()) { mach().early = true; return; } down = 1e-6; clanked = false; m.view && m.view.press && m.view.press(true); if (!g.lever) play(); }
  else { down = 0; m.view && m.view.press && m.view.press(false); if (g.lever && !clanked) play(); }
}
// AUTO at a table and at what has no SPIN (core/auto.js, createRun). What he had in the last round he played is kept for each table while the page stands
const lastBets = {}, planeOf = (M) => M.state.r + (M.state.ph === 'bet' ? 0 : 1);
function autoRun(dt) {
  run_.tick(dt); const m = mach(), o = m.view && m.view.auto; if (!o || spins() || (!auto.left && !auto.on)) return; if (!line.ready || hurt.on) { auto.off(); return; } const g = m.game, M = keeper.machine(seated), gold = keeper.S.gold[line.me.id] ?? 0;
  if (o.next) { const q = o.next(); if (run_.self(dt, q, gold)) { const h = q.go(); if (h && h !== true) act(h); } return; }
  const left = M.at - line.now(), key = g.live ? planeOf(M) : M.n, mine = M.bets.filter((b) => b.who === line.me.id && (!g.live || b.r === key)), open = left > LATE_BET && (g.live ? M.state.ph === 'bet' : !m.busy && !m.view.shut && (!g.open || g.open(M.state)));
  let L = run_.round({ dt, round: key, open, mine, last: lastBets[seated], gold }); if (!L) return; if (o.take) L = o.take(L); if (g.live) { for (const b of L) line.ask({ k: 'play', m: seated, n: M.n, bet: b }); return; }
  line.ask({ k: 'play', m: seated, n: M.n, bets: L.flatMap(({ n, on }) => { const c = []; for (; n > 0; n -= g.max) c.push({ on, n: Math.min(g.max, n) }); return c; }) });
}
function autoTold(d) { // a round is off
  const e = d.e, g = keeper.games[d.m], me = line.me.id; if (!g || g.seats < 2) { if (e.k === 'bet' && e.who === me && d.m === seated) { run_.counted(); auto.played(e.n); } return; } let L = null, round = 0;
  if (e.k === 'play' && e.bets) { L = e.bets.filter((b) => b.who === me); round = e.n - 1; } else if (e.k === 'live' && e.what === 'off') { round = d.M.state.r; L = d.M.bets.filter((b) => b.who === me && b.r === round); } else return;
  if (L.length) lastBets[d.m] = L.map(({ n, on }) => ({ n, on })); if (d.m === seated) run_.rolled(round, L.length > 0);
}
const autoNote = (m) => { const k = seated === m.spot && !spins() && run_.note, a = m.view.auto; return !k ? null : k === 'poor' ? w([['NEMA', 'PARA'], ['NO', 'MONEY']]) : w(a.ask || [['ULOŽI', 'ČIP'], ['LAY', 'A CHIP']]); };
// what a game's look answers to a pointer, a key or the big button: 'play' | { more: 1 | -1 } the bet, up or down | { on } a bet of what a press costs | { move } | { ask: { k, ... } } any word to the keeper | several of them in a list | {} nothing, but it can be touched
function act(h) { if (!h || !seated) return; if (Array.isArray(h)) { h.forEach(act); return; } if (h.more) { bump(h.more); return; } const n = keeper.machine(seated).n; if (h === 'play') press(true); else if (h.on !== undefined) line.ask({ k: 'play', m: seated, n, bet: { n: stake.bet, on: h.on } }); else if (h.move !== undefined) line.ask({ k: 'move', m: seated, n, v: h.move }); else if (h.ask) { if (h.ask.k === 'play' && reels()) { askedN = n; askedAt = performance.now(); } line.ask(h.ask.k === 'back' ? { ...h.ask, some: h.ask.n, m: seated, n } : { ...h.ask, m: seated, n }); } }
const keyOf = (code) => { const v = seated && mach().view; return v && v.key ? v.key(code) : null; };
function play() { if (mach().view && mach().view.go) { act(mach().view.go()); return; } const M = keeper.machine(seated), m = mach(); if (m.busy || (askedN === M.n && performance.now() - askedAt < 1200 && keeper.games[seated].seats === 1)) return; askedN = M.n; askedAt = performance.now(); line.ask({ k: 'play', m: seated, n: M.n, bet: { n: stake.bet } }); }
function sitAt(spot) { if (!line.ready) { say(t('bay_wait')); return; } const M = keeper.machine(spot), st = spots[spot].stand; let seat; if (M.seats.length > 1) { seat = st.map(([x, z], i) => [M.seats[i] === null ? Math.hypot(x - me.x, z - me.z) : 1e9, i]).sort((a, b) => a[0] - b[0])[0][1]; if (seat >= M.seats.length) seat = undefined; } line.ask({ k: 'sit', m: spot, seat }); }
function getUp() { if (seated) line.ask({ k: 'up', m: seated }); }
function seatedNow(spot, seat, fell = false) {
  if (spot === seated) return; const was = seated; seated = spot; down = 0; soon = 0; tapped = false; auto.off(); if (spot && me.path) { const q = me.path; me.path = null; q.done(); }   // (whoever sits isn't carried any more; who waits for the end of it goes on)
 
  if (was && !spot) { stake.hide(); if (!keeper.games[was].afoot) lock(); if (!keeper.games[was].afoot && !fell) { const q = standUp(place, { x: me.x, y: me.y, z: me.z, yaw: me.yaw }, [spots[was].at[0], spots[was].at[2]]); me.x = q.x; me.y = q.y; me.z = q.z; me.yaw = q.yaw; me.vx = me.vz = 0; } } if (legs()) { stake.show(keeper.games[spot]); askedN = -1; return; }
  if (spot) { const s = spots[spot], p = s.stand[Math.min(s.stand.length - 1, Math.max(0, seat))]; me.x = p[0]; me.z = p[1]; me.vx = me.vz = 0; me.yaw = s.face ? s.face[Math.max(0, seat)] : Math.atan2(s.at[0] - me.x, s.at[2] - me.z); me.pitch = 0; keys.clear(); stake.show(keeper.games[spot]); askedN = -1; if (document.pointerLockElement) document.exitPointerLock(); if (HOUSE && spot === 'iceslot') say(t('bay_home'), 5); }
}
// ---- the word of the keeper
let playedAt = -1e9;   // (when he last played something: what the dude in the boat waits for, core/visits.js)
const nameOf = (id) => (line.people.get(id) || (id === line.me.id ? line.me : {})).name || '?';
// caught cheating at the poker table: the one who deals there has an arm. He flies off his chair, it goes dark, and he wakes up outside before the casino; his chips have stayed with the others (keeper.js, `point`)
function thrown(e) {
  const s = spots[e.m], st = s.stand[e.seat] || [me.x, me.z], D = mach1(e.m), X = st[0] - s.at[0], Z = st[1] - s.at[2], d = Math.hypot(X, Z) || 1; say(w([`${nameOf(e.by)} je uhvatio: ${nameOf(e.who)} vara! ${e.n} ide ostalima`, `${nameOf(e.by)} caught ${nameOf(e.who)} cheating! ${e.n} goes to the others`]), 5); if (D && D.slap) D.slap(e.seat);
  setTimeout(() => { sound('hype_hit', [st[0], 1.3, st[1]], { note: 2 }); if (crowd) line.ask({ k: 'cue', key: `out:${e.m}:${e.who}:${Math.floor(line.now() / 3)}`, what: 'look', s: 0.8, at: [st[0], 1.2, st[1]], spot: e.m }); if (e.who !== line.me.id || hurt.on) return; if (seated) seatedNow(null, 0, true); keys.clear(); me.path = null; shake = Math.max(shake, 0.9); const h = place.hall;
    hurt.start({ me, face: () => null, dir: [X / d, Z / d], out: true, wake: h && h.wake, floor: (x, z, y) => { const f = place.floorAt(x, z, y); return f ? f.y : y; }, up: () => say(w(['izbačen si iz kazina. Čipovi su ostali na stolu', 'you were thrown out of the casino. Your chips stayed on the table']), 5) }); }, STEP ? 0 : 450);
}
const mach1 = (m) => { const q = machines.get(m); return q && q.view; };
function onDid(d) {
  if (d.m && !keeper.games[d.m]) return;   // (a friend's older page keeps the house and plays something that is no longer here)
  const e = d.e, mine = e.who === line.me.id; if (floor) floor.told(d); if (HOUSE && out && d.g && d.g[line.me.id] !== undefined) purse();   // (his purse in the house is right at once, not in a while)
  if (d.m) autoTold(d); if (slips) slips.told(e); else if (LUCKY && e.k === 'l6') early.push(e);
  if (e.k === 'play') { if (mine && d.m === seated && e.bet && mach().btn) { run_.counted(); auto.played(e.cost); } const m = machines.get(d.m); if (m) { const p = { ...e, pay: typeof e.pay === 'number' ? e.pay : 0, pays: e.pay, state: d.M.state, until: d.M.until, at: d.M.at, me: line.me.id, spot: d.m }; if (m.game.seats === 1 && !p.folk && p.pay) unseen.add(p); m.add(p, line.now()); } }
  else if (e.k === 'clear') { const m = machines.get(d.m); if (m) m.clear(d.M.state); }
  else if (e.k === 'finger') say(w([`${nameOf(e.who)} je pokazao prstom: ${nameOf(e.at)}. Ništa! Plaća ${e.n}`, `${nameOf(e.who)} pointed at ${nameOf(e.at)}: nothing there, pays ${e.n}`]), 4);
  else if (e.k === 'out') thrown(e);
  else if (e.k === 'sit') { if (mine) { if (e.n) along(e.n); seatedNow(d.m, e.seat); } }
  else if (e.k === 'up') { if (mine && e.n) { along(e.n); sound('coins_out'); if (!e.lost) say(t('bay_along', { n: e.n }), 3.4); } cutWins(d.m, e.who); if (mine && seated === d.m) seatedNow(null); const m = machines.get(d.m); if (m && m.game.leave && m.game.seats === 1 && !m.game.afoot) m.put(d.M.state); }
  else if (e.k === 'radio') { if (radio && e.act !== 'vol') { if (!e.R.on) { if (mine) say(t('bay_radio_dead')); radioAt = 0; } else if (mine) radioAt = 1e-6; } else if (mine) say('▮'.repeat(e.R.vol) + '▯'.repeat(6 - e.R.vol)); }
  else if (e.k === 'gift') { if (e.pare && pare) { pare.gave(() => line.now()); sound('chips_out', spots.cashier.at); } if (mine) { along(e.n); sound('coins_out'); } }
  else if (e.k === 'no' && mine) { askedN = -1; auto.off(); const s = { taken: t('bay_taken'), gold: t('bay_none'), full: t('bay_full') }[e.why]; if (s) { say(s); } }
  if (crowd && e.k === 'crowdsave' && mine) crowd.load(e.d);
  if (mooch && e.k === 'mooch') mooch.told(e); else if (crowd && e.k === 'mooch') crowd.mooch(e);
  if (crowd && (e.k === 'cue' || e.k === 'crowd')) crowd.input(e);
  if (mine && (e.k === 'play' || e.k === 'bet')) playedAt = T;
  if (e.k === 'cue' && e.what === 'dude' && locals) locals.visit(e.r);   // (one visit, the same on every page)
  if (e.k === 'cue' && e.at && e.s >= 0.4) { if (e.what === 'cheer') sound(e.s >= 0.85 ? 'crowd_roar' : 'crowd_cheer', e.at, { vol: 0.5 + 0.5 * e.s }); else if (e.what === 'groan') sound('crowd_groan', e.at, { vol: 0.8 }); else if (e.what === 'scare' && e.s < 0.9) sound('crowd_gasp', e.at); }
  if (d.m && d.M && crowd) crowd.seats(d.m, d.M.seats, line.now());
  if (d.m) { const v = machines.get(d.m)?.view; if (v && v.told) v.told(e); }
  tellOn(e.k, d);
}
// the town's own radio (sound/radio.js) and the way out by the board (his 29 Dec 00:54): it goes black, and in the house he walks out of the black passage, as by the lever
let radio = null, radioAt = 0; const turnRadio = (what, d) => { if (radio && line.ready) line.ask(radio.ask(what, d)); }, radioNear = () => !!(near.it && near.it.kind === 'use' && near.it.u.radio);
let leaving = false; function leave() { if (leaving || seated || me.path || hurt.on) return; if (!HOUSE) { say(t('bay_exit')); return; } leaving = true; keys.clear(); const b = document.createElement('div'); b.style.cssText = 'position:fixed;inset:0;background:#000;opacity:0;transition:opacity .45s;z-index:50;pointer-events:none'; document.body.append(b); requestAnimationFrame(() => requestAnimationFrame(() => { b.style.opacity = 1; })); setTimeout(() => { if (!goHome()) b.remove(); leaving = false; }, 520); }
const eyesOf = () => { const E = [{ x: me.x, y: me.y, z: me.z }]; for (const p of line.people.values()) if (p.id !== line.me.id) { const o = line.at(p.id); if (o) E.push(o); } return E; };
const folk = createFolk({ keeper, spots, now: () => line.now(), crowd: () => crowd && crowd.sim, eyes: eyesOf, tell: (d) => line.tell(d) });
let friends_ = null, floor = null; const onNews = (n) => { if (floor && (n.k === 'state' || n.k === 'keeper')) floor.come(); else if (floor && (n.k === 'join' || n.k === 'leave')) floor.note(); if (n.k === 'keeper') askedN = -1; if (n.k === 'state') { settleAll(); if (seated && line && mySpot() !== seated) seatedNow(null); } if (n.k === 'keep' && crowd) { crowd.keep(line, me, spotOf, !HOUSE || out); if (!HOUSE || out || !HOUSE.alone()) folk.tick(); } if (n.k === 'ev' && n.name === 'bay day') { if (place.day && n.data && Number.isFinite(n.data.o) && !line.keeps) place.day.shift(dayOff = n.data.o); return; } if (n.k === 'ev' && n.name === 'bay show') { const m = n.data && machines.get(n.data.m), v = m && m.view; if (v && v.seen && m.awake && !m.catching) v.seen(n.id, n.data.d); return; } if (n.k === 'sign' && friends_) { friends_.sign(n.id, n.g); const a = line.at(n.id); if (a) sound(n.g === 'clap' ? 'hand_clap' : 'hand_up', [a.x, a.y + 1.3, a.z]); } if (n.k === 'ev' && crowd) crowd.ev(n.name, n.data); };

// ---- HIS HANDS SAY SOMETHING: 1 to 7, as in the house (src/main.js), on his feet and at every game. Everybody sees it on his body, he sees his own hand; at a game it stays in a corner, the one where nobody stands. NUMBERS: the games that use number keys themselves keep them, there it goes with Shift
const SIGN = ['bird', 'wave', 'ok', 'slit', 'wag', 'clap', 'point'], NUMBERS = { fruit: 3, fruit2: 3, plinko: 3, reddoor: 3, poker: 3 }, LEFT = new Set(['roulette', 'kladionica']), DEEP = new Set(['fruit', 'fruit2', 'pusher', 'kladionica']);   // (LEFT: what he plays with lies in the right corner; DEEP: in both)
const numbers = (n) => n <= (seated === 'treasure' ? ((keeper.machine('treasure').state.b || {}).k === 'mine' ? 7 : 0) : NUMBERS[seated] || 0);
function sign(g) { if (!line || !line.ready || hurt.on || leaving) return; line.sign(g); if (hands) hands.sign(g, (still() && mooch && -mooch.side) || (LEFT.has(seated) ? -1 : 1), still() && DEEP.has(seated)); sound(g === 'clap' ? 'hand_clap' : 'hand_up', [me.x, me.y + 1.3, me.z]); if (g === 'bird' && mooch) mooch.finger(); }
// ---- keys and mouse
if (!HOUSE) takeKey(); cheatList({ me: () => line.me.id, ask: (a) => line.ask(a), free: () => !!line && line.ready && !hurt.on && !M.on });
const keys = new Set(); let mx = 0, my = 0, drag = null, lookX = 0, lookY = 0;
// his settings and the screen they are on (Esc: ../menu.js): the house's own, or, by itself, kept here
let SET = settingsOf(HOUSE ? (HOUSE.settings ? HOUSE.settings() : {}) : store.get('settings', {})), speed = SET.sens; const loud = () => SOUND.setVolume(SET.vol * SET.room, SET.vol * SET.radio); loud();
function setTo(s) { if (HOUSE) { HOUSE.set(s); SET = settingsOf(HOUSE.settings()); } else store.set('settings', SET = settingsOf({ ...SET, ...s })); speed = SET.sens; loud(); if (s.quality) { renderer.setPixelRatio(HOUSE ? HOUSE.ratioNow() : quality(SET.quality).ratio(devicePixelRatio || 1)); size(); } }
const M = createMenu({ el: $('menu'), town: true, mark: $('mark'), get: () => SET, set: setTo, link: () => (HOUSE ? HOUSE.link() : location.href), here: () => (line ? [...line.people.values()].filter((p) => p.id !== line.me.id).map((p) => p.name) : []), lang: (l) => { setLang(l); if (HOUSE) HOUSE.setLang(l); else store.set('lang', l); words(); }, stuck: () => unstuck(), back: relock });
function openMenu() { if (M.on) return; keys.clear(); if (hands) hands.cancel(); if (floor) floor.cancel(); press(false); M.open(); }
let again = []; function relock() { canvas.focus(); for (const q of again) clearTimeout(q); if (still()) return; lock(); again = [500, 1000, 1500].map((ms) => setTimeout(() => { if (!document.pointerLockElement && !M.on && !still() && document.hasFocus() && (!HOUSE || out)) lock(); }, ms)); }   // (a browser gives the mouse back only a second after Esc)
// Esc with the mouse in the town's hands comes as a loss of the mouse, never as a key: first what it has always shut (the map, the telescope), then this screen. Not when the window has only lost the keyboard, nor when a seat, a panel or the way out took the mouse
document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement === canvas) { for (const q of again) clearTimeout(q); M.close(); return; } setTimeout(() => { if (document.pointerLockElement || !document.hasFocus() || document.hidden || M.on || still() || leaving || (HOUSE && !out) || document.getElementById('soundpanel')) return; if (map && map.open) { map.close(); relock(); } else if (me.scope) { me.scope = null; relock(); } else openMenu(); }, 120); });
const lock = () => { if (!STEP && canvas.requestPointerLock) { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } };
// his test page only: K at the earthquake makes the next spin one of five drops; K at the cougar machine makes the next spin the one he comes out of
// the turning day goes by the real time, the same for everybody: the keeper says what the house's clock lacks to it
let dayOff = null, dayTold = -99; if (place.day) { if (!HOUSE && P.has('hour')) place.day.set(+P.get('hour') || 0); }
const dayTell = () => { if (!place.day || !line || !line.ready) return; if (dayOff === null) place.day.shift(dayOff = Date.now() / 1000 - line.now()); if (T - dayTold < 15) return; dayTold = T; if (line.keeps) { const o = Date.now() / 1000 - line.now(); if (Math.abs(o - dayOff) > 0.5) place.day.shift(dayOff = o); line.ev('bay day', { o: Math.round(dayOff * 100) / 100 }); } };
if (place.day && P.has('solo') && P.has('dan')) addEventListener('keydown', (e) => { const d = { KeyB: -0.5, KeyN: 0.5 }[e.code]; if (d) place.day.set(place.day.hour + d); if (e.code === 'KeyV') place.day.set(null); });   // (a test copy's own page, ?solo&dan: N an hour half on, B back, V the clock's again)
// a test copy's own page (?solo&potres): K and the great wave comes, wherever he stands
if (P.has('solo') && P.has('potres')) addEventListener('keydown', (e) => { if (e.code === 'KeyK' && !e.repeat && !quake.on) keeper.S.ev.quake = line.now(); });
// another one (?solo&ljudi): how many people every place has, in the corner, and K lets the cougar out, wherever he stands
if (P.has('solo') && P.has('ljudi')) { const b = $('stats'); b.style.display = 'block'; setInterval(() => { if (!crowd) return; const c = crowd.homes.count(); b.textContent = ['hall', 'terrace', 'town', 'ice'].map((q) => `${{ hall: 'CASINO', terrace: 'TERRACE', town: 'TOWN', ice: 'ICE' }[q]} ${c[q] ? c[q].all : 0}`).join('   '); }, 500);
  addEventListener('keydown', (e) => { const a = spots.cougars.at, h = place.hall; if (e.code !== 'KeyK' || e.repeat || !crowd || crowd.sim.beast) return; line.ask({ k: 'cue', key: 'ljudi' + Math.floor(line.now()), what: 'hunt', s: 1, spot: 'cougars', at: [a[0], a[1] + 1.6, a[2] + 0.4], hunt: { kind: 'cougar', n: 14, secs: 24, prey: null, stand: [a[0], a[2] - 1.31], out: h.out, pane: [a[0], a[2] - 1.02], load: [a[0], a[2] + 2.55], look: [a[0], a[2]] } }); }); }
if (window.BAY_ALONE) addEventListener('keydown', (e) => { if (e.code !== 'KeyK') return; if (seated === 'quake') { const g = keeper.games.quake, roll = g.roll; if (g.rigged || keeper.machine('quake').state.b) return; g.rigged = true; keeper.S.ev.quake = undefined; g.roll = (r, x, q) => { let R, k = 0; do R = roll(r, x, JSON.parse(JSON.stringify(q))); while (!R.show.big && ++k < 9000); g.roll = roll; g.rigged = false; return R; }; return; } if (seated !== 'cougars') return; const g = keeper.games.cougars, roll = g.roll, M = keeper.machine('cougars'), st = { fr: 1, free: 4, bet: 10, stay: [1, 1, 0] };
  if (M.state.free > 0 || g.rigged) return; g.rigged = true; M.state = { ...M.state, ...st, won: 0 }; g.roll = (r, x, q) => { let R, k = 0; do R = roll(r, x, { ...q, ...st }); while (!R.show.out && ++k < 5000); g.roll = roll; g.rigged = false; return R; }; });
// stuck in something: BACKSPACE puts him beside it (src/unstuck.js); the fourth time in a row he stands where one comes in
const presses = new Presses(), notice = new Notice();
function unstuck() {
  if (seated || hurt.on || me.path || still()) return; const n = presses.press(T, me), stand = (x, z, y, wide) => { const f = place.floorAt(x, z, y + 0.3); return f && f.kind !== 'water' && Math.abs(f.y - y) < 0.5 && !place.blocked(x, z, f.y, wide ? 0.34 : 0.28) ? f.y : null; };
  const q = (n < ROOMY.tries && freeSpot(presses.at, stand, n)) || { x: start.at[0], y: start.at[1], z: start.at[2] }; me.x = q.x; me.y = q.y; me.z = q.z; me.vx = me.vy = me.vz = 0; me.on = true; me.wet = false; notice.clear(me.x, me.z);
}
// a table where the hologram watch may be used (keeper.js, `cheat`): Q is its wheel, and X points at whoever the mouse is on. No word of either stands anywhere
let notchAt = 0; const cheats = () => !!seated && !!keeper.games[seated].cheat && !!hands && !hurt.on;
const finger = () => { const at = hands.seat.aim(lookX * 2, -lookY * 2); if (at) { line.ask({ k: 'point', m: seated, at }); line.sign('point'); hands.sign('point', 1, true); } };
addEventListener('keydown', (e) => {
  if (e.code === 'Backspace') { e.preventDefault(); if (!e.repeat) { if (M.on) { M.close(); relock(); } unstuck(); } return; }
  if (M.on) { if (e.code === 'Tab') e.preventDefault(); if (e.code === 'Escape' && !e.repeat) M.esc(); return; }
  if (e.ctrlKey || e.metaKey || e.altKey) return; if (e.code === 'KeyT' && slips && !e.repeat && !hurt.on && !(map && map.open)) { slips.toggle(); return; } if (['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); if (e.repeat) return;
  if (hurt.on) { if (hurt.lying && e.code === 'KeyH' && hands) hands.toggle(); if (hurt.lying && (['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code) || /^Arrow/.test(e.code))) keys.add(e.code); if (hurt.lying && e.code === 'Escape' && !document.pointerLockElement) openMenu(); return; } if (map && map.open) { if (['KeyE', 'Tab', 'Escape'].includes(e.code)) { map.close(); return; } if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space'].includes(e.code) || /^Arrow/.test(e.code)) map.close(); }
  { const n = /^Digit([1-7])$/.exec(e.code); if (n && !(map && map.open) && !me.scope && (e.shiftKey || !still() || !numbers(+n[1]))) { sign(SIGN[n[1] - 1]); return; } }   // (also at a game; where it uses that number itself: with Shift)
  const sure = still() && mach().view && mach().view.sure;
  if (still()) { if (cheats()) { if (e.code === 'KeyQ') { hands.ring.open(); return; } if (e.code === 'KeyX') { finger(); return; } } const h = keyOf(e.code); if (h) act(h); else if (sure && ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Tab', 'KeyE', 'Escape'].includes(e.code) && !sure()) { /* (he is in the middle of a hand: once more) */ } else if (['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) { getUp(); keys.add(e.code); } else if (e.code === 'Tab' || e.code === 'KeyE' || e.code === 'Escape') getUp(); else if (e.code === 'Space' || e.code === 'Enter') press(true); else if (e.code === 'ArrowLeft') bump(-1); else if (e.code === 'ArrowRight') bump(1); return; }
  if (e.code === 'Escape' && !me.scope && !document.pointerLockElement) { openMenu(); return; }
  keys.add(e.code); if (e.code === 'KeyE' && !(floor && floor.click('E'))) use(); if (e.code === 'KeyR' && radioNear()) turnRadio('off'); if (hands && e.code === 'KeyQ') hands.open(); if (hands && e.code === 'KeyH') { if (slips && slips.on) slips.toggle(false); hands.toggle(); } if (e.code === 'KeyG' && floor && !me.path) { if (seated) say(t('d_not')); else floor.press(); }
});
canvas.addEventListener('contextmenu', (e) => e.preventDefault()); canvas.addEventListener('wheel', (e) => { if (hands && still() && (hands.ring.q || hands.seatedUp)) { if (!hands.ring.q && performance.now() - notchAt > 90) { notchAt = performance.now(); hands.seat.wheel(e.deltaY > 0 ? 1 : -1); } return; } if (!seated && radioNear() && radio && radio.on) { if (!(hands && hands.q)) turnRadio('vol', e.deltaY < 0 ? 1 : -1); return; } if (!seated && hands && (hands.q || hands.wheel(e.deltaY))) return; if (seated && !(auto.on && spins()) && !(mach().view && mach().view.wheel && mach().view.wheel(e.deltaY < 0 ? 1 : -1))) bump(e.deltaY < 0 ? 1 : -1); }, { passive: true });
addEventListener('keyup', (e) => { keys.delete(e.code); if (hands && e.code === 'KeyQ') { hands.close(); hands.ring.close(); } if (floor && e.code === 'KeyG') { if (still()) floor.cancel(); else floor.release(me, { x: eye.x, y: eye.y, z: eye.z, yaw: me.yaw, pitch: me.pitch }); } if (e.code === 'Space' || e.code === 'Enter') press(false); }); addEventListener('blur', () => { if (hands) { hands.cancel(); hands.ring.cancel(); } if (floor) floor.cancel(); keys.clear(); tapped = false; press(false); });
// a look hears the pointer go down, move and come up (point's type); one gets up by walking away
const ray = new THREE.Raycaster(), hot = (e, type = e.type) => { const m = seated && mach(); if (!m || !m.view) return null; ray.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), cam); if (m.view.point) { const r = m.view.point(ray, type); if (r) return r; } return m.view.hot && ray.intersectObjects(m.view.hot, true)[0] ? 'play' : null; };
// the AUTO button on the machine, before whatever of the look lies under the mouse
const SKY = new THREE.Raycaster(new THREE.Vector3(0, 900, 0), new THREE.Vector3(0, 1, 0));   // (the mouse is on AUTO: nothing of a table's is under it, the chip in his hand isn't drawn over the button)
const onAuto = (e) => { const b = seated && mach().btn; if (!b) return false; ray.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), cam); b.over = b.hit(ray) !== null; return b.over; }, onTwo = (e) => { const b = seated && mach().two; if (!b) return false; ray.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), cam); b.over = b.hit(ray) !== null; return b.over; };
canvas.addEventListener('pointerdown', (e) => { if (hands && hands.q) return; if (hands && still() && (hands.ring.down(e.button) || (hands.seatedUp && e.button === 0 && hands.seat.click()))) { tapped = true; return; } if (floor && floor.aiming && (e.button !== 2 || floor.cancel())) { tapped = true; return; } if (e.button === 2 && mooch && !hurt.on && (still() || document.pointerLockElement === canvas) && !(hands && hands.watch.open) && mooch.slap(...(still() ? [e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2] : [0, 0]))) { tapped = true; return; } if (still()) { if (e.button === 0 && mooch && mooch.click(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2)) { tapped = true; return; } if (e.button === 0) { if (onAuto(e)) { run_.click(); mach().btn.press(); sound('slot_button', spots[seated].at); tapped = true; return; } if (onTwo(e)) { double(); tapped = true; return; } const h = hot(e); if (acting() && (!h || h === true || h === 'play')) { tapped = true; tap(); } else act(h); } else if (e.button === 2 && onAuto(e)) { if (auto.left || auto.on) { auto.off(); mach().btn.press(); sound('slot_button', spots[seated].at); } } else if (e.button === 2 && mach().view && mach().view.point) act(hot(e, 'back')); return; } if (document.pointerLockElement !== canvas) { drag = [e.clientX, e.clientY]; lock(); } else if (hands && (e.button === 0 || e.button === 2) && !(e.button === 0 && !hands.ownClick) && hands.down(e.button)) { /* what is in his hand had it (held/list.js) */ } else if (e.button === 0 && !(floor && floor.click())) use(); });
addEventListener('pointermove', (e) => { if (M.on) return; if (hands && still() && hands.ring.at(e.clientX - innerWidth / 2, e.clientY - innerHeight / 2, innerHeight)) return; if (still()) { lookX = e.clientX / innerWidth - 0.5; lookY = e.clientY / innerHeight - 0.5; { const a = onAuto(e) || onTwo(e), h = a && keeper.games[seated].seats > 1 ? void mach().view.point(SKY, 'pointermove') : hot(e); canvas.style.cursor = (mooch && mooch.move(lookX * 2, -lookY * 2)) || a || h ? 'pointer' : ''; } { const v = mach().view; if (v && v.chord) { if (e.button === 2 && (e.buttons & 3) === 3) act(hot(e, 'back')); if (v.holding && !(e.buttons & 1)) act(hot(e, 'pointerup')); } }   /* (one button down while the other is held comes as a move; so does letting the first go) */ return; } if (document.pointerLockElement === canvas) { mx += e.movementX; my += e.movementY; } else if (drag && e.buttons) { mx += e.clientX - drag[0]; my += e.clientY - drag[1]; drag = [e.clientX, e.clientY]; } });
addEventListener('pointerup', (e) => { drag = null; if (hands && hands.ring.release()) { tapped = false; return; } if (still() && !M.on && e.target === canvas) { const h = hot(e); if (!tapped) act(h); } tapped = false; press(false); });   // (a click that stopped a reel has done its work when it went down)   // (a lever plays when it is let go)
function words() { M.words(); $('how').innerHTML = `<span><span class="cap">W</span><span class="cap">A</span><span class="cap">S</span><span class="cap">D</span> ${t('bay_walk')}</span><span><span class="cap">Shift</span> ${t('bay_run')}</span><span><span class="cap">Space</span> ${t('bay_jump')}</span><span><span class="cap">E</span> ${t('bay_use')}</span><span><span class="cap">Q</span> ${t('h_key')}</span><span><span class="cap">G</span> ${t('d_key')}</span><span><span class="cap">H</span> ${t('watch')}</span>${LUCKY ? `<span><span class="cap">T</span> ${t('bay_slips')}</span>` : ''}`; near.html = ''; if (map) map.words(); }

// ---- what he stands before
const near = { it: null, html: '' };
const aim = () => { ray.setFromCamera(new THREE.Vector2(0, 0), cam); return ray; };
function look() {
  if (legs()) { const v = mach().view, on = !!(v && v.point && v.point(aim(), 'pointermove')); near.it = null; if (near.html) { near.html = ''; $('hint').classList.remove('on'); } $('dot').classList.toggle('on', on); return; }
  if (me.path && me.path.word) { near.it = null; if (near.html !== me.path.word) { near.html = $('hint').innerHTML = me.path.word; $('hint').classList.add('on'); $('dot').classList.remove('on'); } return; }
  if (me.path) { near.it = null; if (near.html) { near.html = ''; $('hint').classList.remove('on'); $('dot').classList.remove('on'); } return; }
  { const h = floor ? floor.word((k) => t(k === 'd_down' && hands && hands.ownClick ? 'd_down2' : k)) : ''; if (h) { near.it = null; if (h !== near.html) { near.html = h; $('hint').innerHTML = h; $('hint').classList.add('on'); } $('dot').classList.toggle('on', !!floor.target); return; } }
  if (map && map.open) { near.it = null; const h = `<span class="cap">E</span> ${t('bay_map_back')}`; if (h !== near.html) { near.html = h; $('hint').innerHTML = h; $('hint').classList.add('on', 'low'); } $('dot').classList.add('off'); return; } $('hint').classList.toggle('low', !!(hands && hands.watch.open));   // (never over the hologram)
  let best = null, bd = 1e9; const fx = Math.sin(me.yaw), fz = Math.cos(me.yaw);
  if (!me.path && !hurt.on) {
    for (const s in keeper.games) { const S = spots[s]; if (!S || !place.sockets[s]) continue; if (Math.abs(S.at[1] - me.y) > 3.5) continue; let d = 1e9; for (const [x, z] of S.stand) d = Math.min(d, Math.hypot(x - me.x, z - me.z)); const X = S.at[0] - me.x, Z = S.at[2] - me.z, l = Math.hypot(X, Z) || 1; if (d < 1.7 && (X * fx + Z * fz) / l > 0.45 && d < bd) { bd = d; best = { kind: 'game', spot: s }; } }
    for (const u of place.uses || []) { const X = u.at[0] - me.x, Z = u.at[2] - me.z, l = Math.hypot(X, Z), d = Math.max(0, l - 0.8); if (l < u.r && Math.abs(u.at[1] - me.y) < 2.4 && (l < 0.8 || (X * fx + Z * fz) / l > 0.4) && d < bd) { bd = d; best = { kind: 'use', u }; } }
  }
  near.it = best; let h = ''; if (best && best.kind === 'game') { const g = keeper.games[best.spot], M = keeper.machine(best.spot); h = M.seats.includes(null) ? (g.afoot ? w(g.title) + what(g) : `<span class="cap">E</span> ${w(g.title)}${what(g)}`) : `${w(g.title)}: ${t('bay_taken')}`; } else if (best) h = `<span class="cap">E</span> ${t(best.u.radio && !(radio && radio.on) ? 'bay_radio_off' : best.u.word)}`;
  else h = signs.word({ x: me.x, y: me.y, z: me.z, fx, fz, pitch: me.pitch, on: !me.path && !hurt.on }) || (hands ? hands.word() : '');
  if (hands && hands.q && hands.held.shown) h = '';
  if (h !== near.html) { near.html = h; if (h) $('hint').innerHTML = h; $('hint').classList.toggle('on', !!h); $('dot').classList.toggle('on', !!best); }
  $('dot').classList.toggle('off', !!(hands && hands.watch.open));   // (the hologram stands there)
}
const what = (g) => (g.what ? `<small> · ${w(g.what)}</small>` : ''), signs = signsOf({ place, spots, machine: (m) => keeper.machine(m), w });
function use() {
  if (map && map.open) { map.close(); return; }
  if (legs()) { const v = mach().view; if (v && v.point) act(v.point(aim(), 'pointerdown')); return; }
  if (mooch && mooch.use()) return; look(); const n = near.it; if (!n) return; if (n.kind === 'game') { if (!keeper.games[n.spot].afoot) sitAt(n.spot); return; } const u = n.u;
  if (u.path) { const [a, b, c] = u.sounds || []; if (a) sound(a, u.at); if (u.cheer) line.ask({ k: 'cue', key: `use:${u.id}:${Math.floor(line.now())}`, what: 'cheer', s: u.cheer, at: u.at }); if (b) { sound(b, u.at); shake = Math.max(shake, 0.35); } me.carry(u.path).then(() => c && sound(c)); } if (u.go) u.go({ leave, map, radio: { turn: turnRadio }, me, line, sound, say, shake: (k) => { shake = Math.max(shake, k); } });
}

// ---- a frame
const eye = new V3(me.x, me.y + LEGS.eye, me.z), to = new V3(), look3 = new V3(), M4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), qs = new THREE.Quaternion(), E3 = new THREE.Euler(0, 0, 0, 'YXZ'); const jar = { yaw: 0, pitch: 0, roll: 0 }; let seatK = 0, T = 0, bob = 0, ey = me.y, cpu = 0;
function frame(dt, real = dt) {   // (real: s that have gone by since the last picture, also where he himself moves no more than 0.1: a table's show keeps to the house's clock however few pictures there are)
  const t0 = performance.now(); T += dt; if (word > 0 && (word -= dt) <= 0) $('word').classList.remove('on'); if (howT > 0) { howT -= dt; $('how').classList.toggle('off', howT <= 0 || !!seated); }
  if (crowd && !hurt.on && line.ready) { const f = fallen(); if (f && f.t !== fell && crowd.sim.tick - f.t > 14) { me.x = f.x; me.z = f.z; me.y = f.y; knock({ k: 'player', dx: 0, dz: 1, at: [f.x, f.z], late: true }); } }   // (it got him while this page was away)
  if (hands) { if (hands.mouse(dt, mx * speed, my * speed)) mx = my = 0; peek = hands.peek(); }   // (Q is down: the mouse is the wheel's)
  if (floor && still()) floor.rest(); const slow = floor && !still() ? floor.step(dt, me, { go: ['KeyW', 'KeyS', 'KeyA', 'KeyD'].some((q) => keys.has(q)), hurry: keys.has('ShiftLeft') || keys.has('ShiftRight'), jump: keys.has('Space') }, mx || my) : null;
  if (map && map.open) { mx = my = 0; if (me.path || hurt.on || seated) map.close(); }
  if (!still()) { const fine = me.scoped ? cam.fov / 70 : 1; me.yaw -= mx * 0.0022 * speed * fine; me.pitch = Math.max(-1.45, Math.min(1.45, me.pitch - my * 0.0022 * speed * fine)); } mx = my = 0;
  quakeFrame(dt); if (light) light.frame(dt, quake.on);
  const k = (a, b) => (keys.has(a) || keys.has(b) ? 1 : 0); const feet = hurt.on && !hurt.lying ? { f: 0, r: 0 } : BAY.walk || { f: k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown'), r: k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft'), run: keys.has('ShiftLeft') || keys.has('ShiftRight'), jump: keys.has('Space') }; if (slow != null) { feet.top = slow; feet.jump = false; } { const q = hurt.feet(feet, dt); if (q) { feet.f = q.f; feet.r = q.r; feet.run = feet.jump = false; feet.top = q.top; } } const x0 = me.x, z0 = me.z; if (!still()) { me.step(dt, feet); if (!me.path && !hurt.on && notice.frame(dt, me, feet.f, feet.r)) say(t('bay_stuck'), 5); } if (slow != null) { floor.fit(me); floor.own(dt); }
  if (hurt.on && hurt.lying && crowd && (me.x !== x0 || me.z !== z0) && hurt.t > 2 && !crowd.sim.inRoom({ x: me.x, y: me.y, z: me.z })) { me.x = x0; me.z = z0; me.vx = me.vz = 0; }   // (he can't drag himself out of the hall: the medic has to find him)
  burn.frame(dt, friends.list, innerHeight, cam.fov); if (locals) locals.frame(dt); outOfWater(dt);
  if (!still() && !me.path) for (const f of winds.values()) { const v = f(me.x, me.z); if (v) { me.vx += v[0] * dt; me.vz += v[1] * dt; } }
  if (me.landed > 3 && !me.wet) sound('land'); if (me.landed && me.wet) sound('splash');
  if (soon && (!seated || soon < T)) soon = 0; if (soon && !mach().busy) { soon = 0; if (!down) { press(true); press(false); } }   // (he pressed while the crowd's last play was still running out)
  if (down) { down += dt; const g = keeper.games[seated]; if (g && g.lever && !clanked && down > 1.1) { clanked = true; const v = mach().view; act((v && v.clank && v.clank()) || null); tellOn('clank', { spot: seated }); } }
  if (seated && mach().btn) autoRun(dt);
  if (seated && auto.on && spins()) { if (!line.ready || hurt.on) auto.off(); else { const g = keeper.games[seated], M = keeper.machine(seated), o = mach().view.auto, n = o.price ? o.price() : stake.bet, free = !costly(g, M.state), w = auto.frame(dt, { idle: !mach().busy && !asking() && !down && !tapped, free, self: !!o.free, rich: (keeper.S.gold[line.me.id] ?? 0) >= n, gap: gapOf(o, mach()) }); if (w === 'poor') { say(t('bay_none')); sound('slot_button', spots[seated].at); } if (w === 'play') { press(true); auto.up = g.lever ? HOLD : 1e-6; } } }
  if (auto.up && (auto.up -= dt) <= 0) { auto.up = 0; press(false); }
  for (const m of machines.values()) if (m.view) { awaken(m, dt); if (m.awake) m.onTime(line.now()); m.stage.haste = hasteOf(m); m.frame(real, T); if (m.btn && (m.awake || seated === m.spot)) { if (seated !== m.spot) m.btn.over = false; if (m.two) { if (seated !== m.spot) m.two.over = false; { const k = seated === m.spot && auto.on; m.two.still(dt, seated !== m.spot || k || canTwice(), k ? w(['BRZO', 'FAST']) : '×2', k && quick.on); } } m.btn.frame(dt, auto, seated === m.spot, autoNote(m), w([['DESNI KLIK', 'UGASI'], ['RIGHT CLICK', 'OFF']])); } }
  for (const s in keeper.games) { const m = machines.get(s); if (!m.view && !m.building && !m.tried && spots[s] && (keeper.games[s].live ? 0 : 1) * Math.hypot(spots[s] ? spots[s].at[0] - me.x : 1e9, spots[s] ? spots[s].at[2] - me.z : 1e9) < 45 || (!m.view && !m.building && !m.tried && peeked(spots[s]))) { m.tried = true; setUp(s, keeper.games[s]); } }
  // his eyes
  if (ride.on) ey = me.y; ey += (me.y - ey) * (1 - Math.exp(-dt * (me.path || !me.on ? 40 : 16))); bob += me.on ? me.v * dt : 0; const amp = me.on ? Math.min(1, me.v / 3) * 0.022 : 0; { const f = hands && hands.whole() ? Math.max(0, -me.pitch) * EYE.down : 0; eye.set(me.x + Math.sin(me.yaw) * f, ey + LEGS.eye + Math.abs(Math.sin(bob * 2.1)) * amp, me.z + Math.cos(me.yaw) * f); } seatK += ((still() ? 1 : 0) - seatK) * (1 - Math.exp(-dt * 6)); if (seatK < 0.002) seatK = 0;
  if (slow != null) floor.eyes(eye); else if (floor) floor.own(dt);
  E3.set(me.pitch, me.yaw + Math.PI, me.roll || 0); q0.setFromEuler(E3); cam.position.copy(eye); cam.quaternion.copy(q0); if (floor && !still()) { const j = jar; j.yaw = j.pitch = j.roll = 0; floor.jolt(dt, j); if (j.pitch || j.roll) { cam.rotateY(j.yaw); cam.rotateX(j.pitch); cam.rotateZ(j.roll); } }
  { const want = me.scope ? 13 : 70; if (me.scope && (me.scope.t += dt) > 0.4 && (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyE', 'Escape', 'Space'].some((c) => keys.has(c)) || me.path)) me.scope = null; if (me.scope || me.scoped) { cam.fov += (want - cam.fov) * (1 - Math.exp(-dt * 7)); if (Math.abs(cam.fov - want) < 0.05) cam.fov = want; me.scoped = cam.fov !== 70; cam.updateProjectionMatrix(); $('scope').style.opacity = Math.max(0, Math.min(1, (44 - cam.fov) / 24)); } }   // (the telescope on the lighthouse)
  { const v = still() && mach().view; if (v && v.low !== undefined) v.low += ((hands && hands.seatedUp ? 1 : 0) - v.low) * (1 - Math.exp(-dt * 6)); }
  if (still()) at0 = seated; if (seatK && at0 && spots[at0].view) { const own = machines.get(at0) && machines.get(at0).view, v = (own && (own.cam || (own.eye && own.eye()))) || spots[at0].view, sway = v.sway ?? (own && own.sway) ?? 1; to.set(...v.at); look3.set(...v.look); { const k = neck(); if (k) { if (!turn0) turn0 = [lookX]; const a = Math.max(-3.1, Math.min(3.1, (lookX - turn0[0]) * 6.2)) * k, X = look3.x - to.x, Z = look3.z - to.z, c = Math.cos(a), n = Math.sin(a), off = Math.min(1, Math.abs(a)); look3.x = to.x + X * c - Z * n; look3.z = to.z + X * n + Z * c; look3.y += (to.y + 1.2 - look3.y) * off; } else turn0 = null; } look3.x += lookX * 1.2 * sway; look3.y -= lookY * 0.8 * sway; M4.lookAt(to, look3, THREE.Object3D.DEFAULT_UP); qs.setFromRotationMatrix(M4); cam.position.lerp(to, seatK); cam.quaternion.slerp(qs, seatK); }
  if (map) { map.eyes(cam, dt, 0); map.frame(dt, cam); }
  if (hurt.on || hurt.bandage > 0 || hurt.limp > 0) hurt.frame(dt, cam); { const d = hurt.on && hurt.lying && !hurt.rise && hurt.t > 3 && (crowd && crowd.sim.beast ? 2 : 1); if (d !== dragHint) { dragHint = d; document.body.classList.toggle('down', !!d); $('drag').style.opacity = d ? 0.8 : 0; if (d) $('drag').innerHTML = `<span class="cap">W</span><span class="cap">A</span><span class="cap">S</span><span class="cap">D</span> ${t('bay_drag')}${d === 2 ? ` &nbsp; <span class="cap">H</span> ${t('w_puma')}` : ''}`; } if (hurt.on) { $('how').classList.add('off'); $('dot').classList.add('off'); } }
  if (shake > 0.001) { shake *= Math.exp(-dt * 1.7); const s = shake * 0.09; cam.position.x += Math.sin(T * 47) * s; cam.position.y += Math.sin(T * 61 + 1) * s; cam.rotation.z += Math.sin(T * 39) * s * 0.35; }
  cam.updateMatrixWorld();   // (where he looks NOW, for who is drawn whole and what the mouse is on: just after sitting down the people beside him were still the coarse ones)
  if (hands) hands.step(dt); if (slips) slips.bodies(); ride.frame(dt); friends.update(dt, satAt, bodyAt); const pose = ride.on ? ride.pose() : { x: me.x, y: me.y, z: me.z, yaw: me.yaw, pitch: me.pitch, go: (me.v > 0.1 ? 1 : 0) | (floor && floor.on ? 16 : 0) | (floor && floor.aiming ? 64 : 0) | (hurt.on && ((hurt.lying && !hurt.rise) || (hurt.o.out && hurt.t < 1.2)) ? 32 : 0), hold: 0 }; if (!HOUSE || out) line.pose(pose);
  dayTell(); place.frame && place.frame(dt, T, cam, line.now()); if (floor && crowd) floor.eyes2(); if (crowd) crowd.frame(dt, cam, line.now(), me, friends.list, 0, seated && spots[seated] ? { ...spots[seated], spot: seated } : map && map.sight); if (mooch) mooch.frame(dt);
  bounty.frame(dt, cam, { on: !!line && (hurt.on || inHall || (!!crowd && crowd.sim.beast && crowd.sim.inRoom({ x: me.x, y: me.y, z: me.z }))), beast: !!crowd && !!crowd.sim.beast });
  if (radio) { const S = keeper.S.radio; radio.frame(dt, me, !!seated && !legs()); if (radioAt) { const n = radio.name(); if (n || (radioAt += dt) > 6) { say(n ? t('bay_radio_is', { n }) : t('bay_radio_seek')); radioAt = 0; } } void S; }
  SOUND.frame(dt, { cam, seated, spots, hall: place.hall, busy: (s) => { const m = machines.get(s); return !m || (m.awake && m.busy); }, mammoth: place.mammoth ? (BAY.him ||= place.mammoth.getWorldPosition(new V3()).toArray()) : null });
  M.show(!M.on && !leaving && (!hurt.on || hurt.lying) && (!HOUSE || out));
  if (slips) slips.frame(dt);
  if (floor) { floor.seeing = cam.position; floor.lamps(dt); } if (floor) floor.frame(dt, still() ? null : { x: cam.position.x, y: cam.position.y, z: cam.position.z, yaw: me.yaw, pitch: me.pitch });
  if (!still()) look(); else if (near.html) { near.html = ''; $('hint').classList.remove('on'); } if (still()) $('dot').classList.add('off'); if (hands) hands.after(dt, { x: me.x, y: me.y, z: me.z, yaw: me.yaw, pitch: me.pitch }); ride.after(dt); hud(); cpu += (performance.now() - t0 - cpu) * 0.05;
}
let at0 = null, goldS = '', howT = store.get('been', 0) ? 0 : 60; store.set('been', 1); if (!howT) $('how').classList.add('off');   // (the walking keys: the first minute of the first visit)

// what is in his pocket as he knows it: what he has won but is still being shown isn't in it yet
function pocket() { let held = 0; for (const m of machines.values()) for (const p of [m.now, m.pend, ...m.q]) if (p && !p.folk && p.got) held += p.got[line.me.id] || 0; return pocketOf(line.me.id) - held; }
function hud() {
  for (const p of unseen) if ((p.hold && line.now() - p.t > HOLD_MOST) || (p.spot === 'cougars' && line.now() - p.t > 20 && !(crowd && crowd.sim.beast))) shownWin(p);
  if (HOUSE && T > purseT) { purseT = T + 0.4; purse(); }
  const gold = pocket(), s = `${gold}<small>${t('bay_pocket')}</small>`; if (s !== goldS) { goldS = s; $('gold').innerHTML = s; }
}
const draw = () => { if (hands) hands.shoot(); renderer.render(scene, cam); if (light) light.draw(); };
// the light that hits him when he comes out of the dark (core/arrive.js). In the house; by itself only with ?light=first|again|soon
const light = place.start && !P.has('flat') && (HOUSE || P.has('light')) ? new Arrive({ scene, cam, renderer, quality: Q, sun: SUN_AT, door: spots.iceslot.at, yaw: spots.iceslot.yaw }) : null, hit = (kind) => { if (!light || !kind) return; light.begin(kind); SOUND.arrive(kind); };
// ---- in the house. His purse: all that is his here is told to the house (it keeps it with him); before the keeper has said what he has, nothing is
let out = false, purseT = 0; const TOOK = {}, took = (k) => { TOOK[k] = Math.round(performance.now() / 100) / 10; }; /* (s since this page was asked for: what the dark is made of) */ const purse = () => { if (line && line.sure) HOUSE.keep(Math.max(0, keeper.worth(line.me.id) - (floor ? floor.owed() : 0)), (keeper.S.l6.p[line.me.id] || {}).L); };   // (his slips with it, SREĆNIH 6; left out: nobody has said a word about them, what the house has stays)
// made ready while he walks in the dark: EVERY game stands (till 30 Dec only those within 45 m did: 17 more were built, their shaders made and their pictures sent to the card while he walked from the ice to the plane, which is where it stuttered), its shaders are made, everything has been drawn once
async function ready() {
  took('page'); told(0.55); const all = Object.keys(keeper.games).filter((s) => spots[s]).sort((a, b) => Math.hypot(spots[a].at[0] - me.x, spots[a].at[2] - me.z) - Math.hypot(spots[b].at[0] - me.x, spots[b].at[2] - me.z)), pause = () => new Promise((r) => setTimeout(r, 0));
  for (const [i, s] of all.entries()) { told(0.55 + 0.2 * i / all.length); const m = machines.get(s); if (m.tried || (P.has('nowarm') && Math.hypot(spots[s].at[0] - me.x, spots[s].at[2] - me.z) > 45)) continue; m.tried = true; await setUp(s, keeper.games[s]); await (HOUSE ? rest() : pause()); }
  if (HOUSE) { await rest(); cam.position.set(me.x, me.y + LEGS.eye, me.z); cam.rotation.set(0, me.yaw + Math.PI, 0); cam.updateMatrixWorld(); for (const m of machines.values()) if (m.view) { awaken(m, 0.001); await rest(); } }
  took('games'); told(0.75); frame(0.001); await rest(); await warmTown({ scene, cam, renderer, few: P.has('nowarm') }); if (light) { light.warm(); await drawn(renderer); } if (mirrored) mirrored(); took('things'); told(0.96); frame(0.001); await rest(); draw(); await drawn(renderer); if (!HOUSE) renderer.getContext().finish(); took('picture');
}
// he steps out: held, the keys he walks with (their key-down went to the house)
function enter({ held = [], mouse = false, hand = '', light: how = '' } = {}) { out = true; hands.begin(hand); line.again(); SOUND.resume(); hit(how); for (const k of held) keys.add(k); canvas.focus(); if (mouse) lock(); run(); }
function goHome() { if (!out) return false; purse(); return HOUSE.home(hands.held.cur); }
function close() { if (out) purse(); out = false; if (radio) radio.cut(); SOUND.suspend(); renderer.setAnimationLoop(null); keys.clear(); if (document.pointerLockElement) document.exitPointerLock(); line.leave(); } if (HOUSE) addEventListener('pagehide', () => { if (out) purse(); });
const BAY = window.__bay = { SOUND, me, keeper, machines, folk, place, spots, hurt, scene, cam, renderer, stake, auto, quick, run_, lastBets, tap, double, canTwice, act, THREE, GAMES, light, hit, get ride() { return ride; }, on: (n, f) => (on[n] = on[n] || []).push(f), get line() { return line; }, get crowd() { return crowd; }, get seated() { return seated; }, get cpu() { return cpu; }, get quake() { return quake; }, get waveBy() { return waveBy; }, near, say, TOOK, menu: M, setTo, enter, close, end: () => { renderer.dispose(); renderer.forceContextLoss(); }, walk: null, sitAt, getUp, press, use, frame, draw, step(s, h = 1 / 30) { for (let k = s; k > 1e-4; k -= h) { if (clock) { clock.t += Math.min(h, k); line.tick(); } frame(Math.min(h, k)); } }, async run(s, h = 1 / 30) { for (let k = s; k > 1e-4; k -= h) { BAY.step(Math.min(h, k), h); await new Promise((r) => (BAY.mc.port1.onmessage = r, BAY.mc.port2.postMessage(0))); } }, mc: new MessageChannel(), ctxOf, look };

await rest(); told(0.25); let made = null; try { made = P.get('crowd') === '0' ? null : await import('./crowd/index.js'); } catch (err) { console.warn('[bay] no crowd:', err.message); }
if (made) crowd = await made.createCrowd({ scene, place, spots, extra: (await Promise.all(GAMES.filter((g) => g.people).map((g) => g.people().catch((err) => { console.warn('[bay] no people of', g.id, err.message); return []; })))).flat(), count: +P.get('crowd') || undefined });
await rest();
keeper.holo = (id) => (line && line.room ? line.room.get('holo:' + id) : null) || null; keeper.sitters = (m) => (crowd ? crowd.sitters(m, 12) : []); keeper.staffed = (m) => !crowd || crowd.staffed(m);
const ride = new Ride({ place, me, scene, cam, renderer, line: () => line, him: () => floor.him(), busy: () => !!floor && floor.busy, sound: (n) => sound(n, [me.x, me.y, me.z]), shake: (k) => { shake = Math.max(shake, k); }, t });
const burn = BAY.burn = createBurn({ scene, place, me, sound, shake: (k) => { shake = Math.max(shake, k); }, free: () => !seated && !hurt.on && !(HOUSE && !out) });   // (the island's lava)
const locals = BAY.locals = place.hall ? createLocals({ scene, cam, place, me, dude: () => { const m = machines.get('fishslot'); return (m && m.view && m.view.dude) || null; }, call: (n) => { const s = spots.fishslot; line.ask({ k: 'cue', key: 'dude' + Math.floor(line.now() / 60), what: 'dude', at: s.at, s: 0, spot: 'fishslot', r: n }); }, playing: () => !!seated && T - playedAt < 60, fishing: () => seated === 'fishslot' && T - playedAt < 12 && !keeper.machine('fishslot').state.b, keep: { get: () => store.get('dude', null), set: (v) => store.set('dude', v) }, lang: () => (lang() === 'en' ? 1 : 0), burnt: () => burn.since }) : null;   // (who lives here: the dude in the rowing boat, once in a long while, and the one in the hammock)
await rest();
const pare = pareAt({ ANGLE, place, spots, crowd: () => crowd, line: () => line, there: (m) => keeper.staffed(m) });
const wire = wireOf(), clock = STEP && P.has('clock') ? { t: 100 } : null;   // (?step&clock: the house's clock too moves only with step())
line = await openLine({ params: P, keeper, clock, house: HOUSE, saw: (m, n, end) => folk.heard(m, n, end), onDid, onNews, held: wire, onOwn: (d) => { const m = machines.get(d.m); if (m) m.own = d.v; }, onSpy: (d) => { for (const [k, m] of machines) if (keeper.games[k].cheat && m.view) m.view.spy(d ? d.s : -1, d ? d.c : null); }, extra: { save: () => crowd && crowd.save(), load: (d) => crowd && d && crowd.load(d) } }); { const at = line.at; line.at = (id) => { const o = at(id); return o && o.hold === 9 ? null : ride.read(id, o); }; }   // (9: a friend whose page is from before 1 Jan 2027 stands on a boat that is not here any more)
await rest();
told(0.45); if (crowd) { crowd.on(line); crowd.news = onHurt; if (place.hot) { crowd.look.hot = place.hot; crowd.look.singed = (x, y, z, d) => { if (d < 40) burn.singe(x, y, z); }; } } const friends = new Friends(scene, line, place); BAY.friends = friends_ = friends; friends.lying = (id) => !!fallen(id); BAY.fallen = fallen; BAY.bounty = bounty;
map = BAY.map = createTownMap({ place, games: GAMES, lang, line: () => line, renderer, quality: Q }); if (map && (HOUSE || STEP)) await map.ready;   // (the town's map beside the way out of the ice)
await rest();
radio = BAY.radio = townRadio({ sound: SOUND, place, state: () => keeper.S.radio });
floor = BAY.floor = bayFloor({ scene, place, me, keeper, line, friends: () => friends, store, sound, say, t, sunk: () => 0, pocket, paid: () => { if (HOUSE && out) purse(); }, can: () => !!line && line.ready && !seated && !hurt.on && !me.path && !me.scope && me.on && !me.wet && (!HOUSE || out), full: () => !!hands && hands.ownClick, able: () => !!line && line.ready && !seated && !hurt.on && !me.path && !me.scope && !me.wet && !(hands && hands.q) && !M.on && !(map && map.open) && (!HOUSE || out), crowd: () => crowd, calm: () => still() }); if (line.ready) floor.come();   // (what lies on the ground: drops/)
hands = BAY.hands = townHands({ wire, scene, renderer, cam, place, line: () => line, friends: () => friends, crowd: () => crowd, floor: () => floor, me, table: () => (cheats() && still() ? { mates: () => keeper.machine(seated).seats.filter((q) => q && q !== line.me.id), pic: (on) => { const v = mach().view; if (v && v.pic) v.pic(on); } } : null), spotOf: (id) => { for (const m in keeper.S.m) if (keeper.S.m[m].seats.includes(id)) return m; return null; }, sound: SOUND, t, params: P, quality: Q, has: HOUSE && HOUSE.has,
  free: () => !!line && line.ready && !seated && !hurt.on && (!me.path || me.path.afoot) && !me.scope && !me.wet && !leaving && !(map && map.open) && !(floor && floor.busy) && (!HOUSE || out),
  // his own body is seen: on his feet (the lift's floor too), walked out of the ice door, in a jump; not at the telescope or the map
  whole: () => !!line && line.ready && !still() && !hurt.on && (!me.path || !!me.path.afoot) && !me.scope && !me.scoped && !me.wet && !leaving && !(map && map.open), stood: () => ey, lifted: () => legs() && me.on, lain: () => hurt.on && hurt.lying && !hurt.rise && hurt.t > 2 }); for (const step of hisBody(line.me.person)) { void step; await rest(); } hands.ready(); await rest(); const mirrored = HOUSE ? await mirrors(renderer) : null;   // (what is in his hand: the wheel, Q)
await rest();
if (LUCKY) slips = BAY.slips = (await import('./games/lucky6/town.js')).createSlips({ scene, renderer, cam, spots, keeper, w, along, say, sound, pocket, none: () => t('bay_none'), line: () => line, seated: () => (still() ? seated : null), hands: () => hands, friends: () => friends, spotOf: (id) => { for (const m in keeper.S.m) if (keeper.S.m[m].seats.includes(id)) return m; return null; }, out: () => !HOUSE || out, light: (x, y, z) => { const L = place.lightAt ? place.lightAt(x, y, z) : [0.8, 0.8, 0.8]; return (L[0] + L[1] + L[2]) / 3; }, cheer: (s) => { if (s && seated) line.ask({ k: 'cue', key: `lucky:${line.me.id}:${Math.floor(line.now())}`, what: 'cheer', s, at: spots[seated].at, spot: seated }); }, busy: () => !!hurt.on || !!(hands && hands.held.out === 'watch') || !!(floor && floor.busy) || !!me.scope || !!(map && map.open) }); if (slips) for (const e of early.splice(0)) slips.told(e);   // (SREĆNIH 6: the screens in the kladionica, everybody's slips, T: games/lucky6/town.js)
await rest();
// somebody of the crowd comes up to him (core/mooch.js). bonus: as he has been shown it, so nobody falls silent before the reels have told him; calm: nothing is going on that he would spoil
if (crowd) { let bonus = false, at = null; const free = () => { if (at !== seated) { at = seated; bonus = !!seated && keeper.games[seated].seats === 1 && !costly(keeper.games[seated], keeper.machine(seated).state); } return bonus; }; (on.done = on.done || []).push((p) => { if (p.spot === seated && keeper.games[seated].seats === 1 && !p.folk) { free(); bonus = !costly(keeper.games[seated], p.state); } });
  const pressAt = BAY.pressAt = (x, y) => { const e = { clientX: (x + 1) * innerWidth / 2, clientY: (1 - y) * innerHeight / 2 }, r = !!(onAuto(e) || hot(e, 'pointermove')), v = mach().view; if (v && v.point) v.point(SKY, 'pointermove'); return r; };   // (is there something of his machine under this place of the picture)
  mooch = BAY.mooch = createMooch({ sound, shake: (k) => { shake = Math.max(shake, k); }, sign: (id, g, at) => friends.sign(id, g, at), shift: () => still() && numbers(1), scene, renderer, cam, place, spots, keeper, me, store, w, lang, line: () => line, crowd: () => crowd, friends: () => friends.list, seated: () => seated, free, press: pressAt, bet: () => stake.bet, money: () => keeper.S.gold[line.me.id] ?? 0, on: (n, f) => (on[n] = on[n] || []).push(f),
    here: () => (hurt.on || me.path || (HOUSE && !out) || (seated && legs()) ? '' : !seated ? 'afoot' : keeper.games[seated].seats === 1 ? 'slot' : 'table'),
    view: () => { if (!seated) return { at: [me.x, me.y + LEGS.eye, me.z], look: [me.x + Math.sin(me.yaw), me.y + LEGS.eye, me.z + Math.cos(me.yaw)] }; const own = mach().view, v = (own && (own.cam || (own.eye && own.eye()))) || spots[seated].view; return { at: [...v.at], look: [...v.look] }; },
    calm: () => !quake.on && !keeper.S.ev.on && !crowd.sim.beast && !M.on && !leaving && !me.wet && !(map && map.open) && !me.scope && (seated ? seatK > 0.97 && !free() && (keeper.games[seated].seats > 1 || costly(keeper.games[seated], keeper.machine(seated).state)) : me.on && me.v < 0.1 && !(floor && floor.busy) && !(hands && hands.watch.open)) });
  if (P.has('pljuga') || (HOUSE && new URLSearchParams(window.parent.location.search).has('pljuga'))) addEventListener('keydown', (e) => { if (e.code === 'KeyP' && !e.repeat && !M.on) mooch.call(); }); }   // (a test copy only: P, and somebody comes now)
for (const s in keeper.games) if (keeper.games[s].early && machines.get(s)) { machines.get(s).tried = true; await setUp(s, keeper.games[s]); }   // (early: there before the first picture)
document.addEventListener('visibilitychange', () => { if (document.hidden && !STEP) for (const m of machines.values()) { m.away = true; if (m.awake) m.sleep(line.now()); } });
words(); if (P.has('stats')) { $('stats').style.display = 'block'; let n = 0, last = performance.now(); setInterval(() => { const now = performance.now(), i = renderer.info.render; $('stats').textContent = `${Math.round(n * 1000 / (now - last))} fps  ${cpu.toFixed(1)} ms\n${i.triangles.toLocaleString('en')} tris  ${i.calls} draws${crowd ? '\n' + crowd.stats() : ''}`; n = 0; last = now; }, 500); on.frame = [() => n++]; }
if (HOUSE) await ready(); else if (!STEP) { if (!P.has('net') || P.has('warm')) await ready(); run(); }   // (?net: the pages of the tests open at once)
setInterval(() => { if (document.hidden && (!HOUSE || out) && radio) radio.frame(1, me, still()); }, 1000);   // (nobody sees the page: the radio plays on, and does what the others do to it)
function run() { let last = performance.now(); renderer.setAnimationLoop(() => { const now = performance.now(), gone = (now - last) / 1000; last = now; frame(Math.min(0.1, gone), gone); draw(); tellOn('frame'); }); }
if (!HOUSE && P.get('light')) hit(P.get('light')); BAY.ready = true; if (HOUSE) HOUSE.ready(BAY);
