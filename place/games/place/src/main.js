// The page: the start, walking, using things, the camera, what is drawn when. The house's numbers: plan.js; the look: house.js and rooms/; other people:
// people/crowd.js; the games and the line to the others: door/ (its shape: README.md).
import * as THREE from 'three';
import { MAP, loadRooms } from './map.js';
import { planHouse, facing, roomAt, floorAt, push, wrap, out, halfView } from './plan.js';
import { Walk } from './walk.js';
import { House } from './house.js';
import { createArt } from './kit/art.js';
import { gone, time } from './kit/mat.js';
import { Walker } from './people/walker.js';
import { Crowd, drawFan } from './people/crowd.js';
import { CAST, CAST_BY_ID } from '../../mau-mau/src/view/cast.js';
import { setQ } from '../../mau-mau/src/view/mats.js';
import { createSound } from './sound/sound.js';
import { skyOf } from './sky.js';
import { t, setLang, lang } from './words.js';
import { shake, reaches, sideOf } from './rooms/arcade/shake.js';
import { shaken } from './shaken.js';
import { createRadio } from './sound/radio.js';
import { AT as RADIO } from './rooms/arcade/radio.js';
import { shoveSound } from './sound/thump.js';
import { house as drinkRule, level, stagger, DRINKS, HOUSE, packHold } from './drunk.js';
import { Puffs } from './people/smoke.js';
import { Litter } from './litter.js';
import { bottles, bottleAt, mouthAt, pointAt } from './people/bottle.js';

const $ = (id) => document.getElementById(id), P = new URLSearchParams(location.search), film = P.has('film'), KEY = 'game-review/place/', PI = Math.PI;
const store = { get(k, d) { try { const v = localStorage.getItem(KEY + k); return v == null ? d : JSON.parse(v); } catch { return d; } }, set(k, v) { try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch { /* no storage: nothing is kept */ } } };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, mix = (a, b, k) => a + (b - a) * k;
setLang(P.get('lang') || store.get('lang', 'sr')); setQ(0);

// --- the picture
const canvas = $('room'), renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12; renderer.info.autoReset = false;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x070404); const cam = new THREE.PerspectiveCamera(64, 1, 0.045, 60);
const hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1); scene.add(hemi); const pts = [0, 1, 2].map(() => { const l = new THREE.PointLight(0xffffff, 0, 9, 2); scene.add(l); return l; });
let ratio = P.has('pr') ? +P.get('pr') : film ? 1 : Math.min(devicePixelRatio || 1, 1.5); const resize = () => { renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }; addEventListener('resize', resize); resize();

// --- the house
const rooms = await loadRooms(), H = planHouse(P.has('place') ? MAP.map((l) => (l.place ? { ...l, place: P.get('place') } : l)) : MAP, rooms); for (const e of H.errors) console.error('map:', e);
const state = {}; for (const r of H.rooms.values()) state[r.id] = r.def.state ? r.def.state(r.line) : {};
state.house = drinkRule.start();   // (what everybody has in him, the empties: the house's, not a room's)
const useOf = (id) => H.uses.find((u) => u.id === id) || null, list = H.uses.map((u) => ({ id: u.id, kind: u.kind, game: u.game, table: u.table, seat: u.seat, place: u.place, title: u.title }));
const { openDoor } = await import(P.has('stub') ? './door-stub.js' : './door/index.js');
const door = openDoor({ layer: $('layer'), params: P, uses: () => list, snapshot: () => state, canvas }), snd = createSound();
const mineNow = () => level(door.me && state.house.drink[door.me.id], door.now());
const house = new House(H, createArt(), scene, { state, door: () => door, snd: () => snd, radio: () => radio, body: (id) => bodyOf(id), drunk: mineNow, heave: (id, y) => { const w = bodyOf(id); if (!w) return; w.b.heave = 0.9; wait(0.28, () => { lipsAt(w, _v); if (w === me) { const s = Math.sin(eye.yaw), c = Math.cos(eye.yaw); _v.set(eye.x + s * 0.1, eye.y - 0.16, eye.z + c * 0.1); } puffs.sick(_v, { x: Math.sin(w.b.yaw) * 0.12, y: -0.5, z: Math.cos(w.b.yaw) * 0.12 }, y); }); }, sound: (n, ...a) => { if (snd[n]) snd[n](...a); }, onDoor: (k, D) => snd.door(k, D.d.x, D.d.z) });
const startAt = () => { const r = H.rooms.values().next().value, s = r.def.start, p = out(r, s.at[0], s.at[1]); return { x: p[0], z: p[1], yaw: wrap(s.yaw + r.yaw) }; };
// the big radio on the counter and the card tables' own, as this page hears them (sound/radio.js)
const radio = (() => { const r = H.rooms.get('arcade'), p = r ? out(r, RADIO.x, RADIO.z) : [0, 0], T = new Map(); for (const u of H.uses) if (u.table) { const t = T.get(u.table) || T.set(u.table, { key: u.table, x: 0, z: 0, n: 0, room: u.room }).get(u.table); t.x += u.x; t.z += u.z; t.n++; } return createRadio({ snd, H, open: (d) => house.open(d), state: () => state.arcade && state.arcade.radio, at: { x: p[0], z: p[1], room: 'arcade' }, tables: [...T.values()].map((t) => ({ ...t, x: t.x / t.n, z: t.z / t.n })), table: (k, sitting) => (door.radio ? door.radio(k, sitting) : null) }); })();
let me = null, mode = 'title', walk = new Walk(H, startAt()), lean = 0, leanTo = 0, use = null, tgt = null, show = 0, T = 0, faced = null, settling = null, mid = null;
const crowd = new Crowd(H, scene, door, useOf, { low: true, state: () => state.house, onStep: (l, v, rm, mine) => snd.step(l.x, l.z, v, rm && rm.room, mine) }), puffs = new Puffs(scene), litter = new Litter(scene);

// --- what others did
const room$ = (id) => id.slice(0, id.lastIndexOf('/')), name$ = (id) => id.slice(id.lastIndexOf('/') + 1), byId = (id) => door.people.get(id);
door.on('act', (m) => { if (m.use === 'house/drink') { drinkRule.rule(state.house, m.msg, m.id, m.t); drank(m); return; } const R = room$(m.use), r = H.rooms.get(R); if (!r || !r.def.rule) return; const was = JSON.stringify(state[R]); r.def.rule(state[R], name$(m.use), m.msg, m.id, m.t); const live = house.live.get(R); if (live && live.on) live.on(name$(m.use), m.msg, m.id, m.t, was); if (r.def.keep) keepRoom(R, r.def.keep, m); const u = useOf(m.use); if (!u) return; if (m.msg.k === 'shake') shoved(u, m); const q = u.act; if (m.msg.k === 'tap') { if (snd[q]) snd[q](u.ax, u.az); if (door.me && m.id !== door.me.id) { crowd.sign(m.id, 'point'); const c = crowd.get(m.id); if (c && c.b.sg) c.b.sg.t = 0.9; } } if (m.msg.k === 'hit') snd.fly(u.ax, u.az); });
// somebody shoved a machine: his hands go to it, it rocks (rooms/arcade/build.js), and whoever plays it feels it in his own picture
function shoved(u, m) {
  if (!shake.took(state[u.room].shake, u.name, m.id, m.t)) return; const mine = door.me && m.id === door.me.id; if (!mine) crowd.sign(m.id, 'shove', { x: u.ax, z: u.az }); const w = [...door.people.values()].find((p) => p.use === u.id), c = w && crowd.get(w.id); if (c) { setTimeout(() => { c.b.bump = 1; c.b.mood = { t: 1.1, mouth: 'howl', lift: 0.8 }; }, 200); }
  if (use === u && (mode === 'in' || mode === 'going')) { shaken({ layer: $('layer'), who: byId(m.id), mine: me, side: m.msg.side, crowd, at: u, renderer, scene, snd, see: () => crowd.update(0.05, house.vis, eye), show: mode === 'in' }); if (door.bump) door.bump({ side: m.msg.side }); } else setTimeout(() => shoveSound(snd, u.ax, u.az), 200);
}
const canShake = (u) => u.kind === 'machine' && takenBy(u) && reaches(u, walk.x, walk.z) && state[u.room].shake && shake.can(state[u.room].shake, door.me && door.me.id, door.now());
door.on('state', (s) => { if (s) for (const k in s) if (state[k]) { for (const q in state[k]) delete state[k][q]; Object.assign(state[k], s[k]); } setTimeout(bringKept, 300); });
// records outlive the evening: each browser keeps what a room says is worth keeping (`keep` in the room), and brings it along when it comes in
function keepRoom(R, K, m) { const v = K.get(state[R]); if (v) store.set('keep/' + R, v); if (R === 'cards' && m.msg.k === 'ate') { const L = state[R].vuce.last; if (L && L.t === m.t) { say(t('record', { n: L.name, c: L.n, p: L.place })); if (door.tell) door.tell('record', L); } } }
function bringKept() { for (const [id, r] of H.rooms) { const K = r.def.keep, v = K && store.get('keep/' + id, null); if (v && JSON.stringify(K.get(state[id])) !== JSON.stringify(v)) door.act(id + '/' + K.use, v); } }
door.on('sign', ({ id, g }) => { crowd.sign(id, g); const o = door.at(id, 0); if (o) snd.sign(o.x, o.z, g); });
door.on('join', ({ id }) => { const p = byId(id); if (p && door.me && id !== door.me.id) say(t('joined', { n: p.name })); });
door.on('leave', ({ id, name }) => { drinkRule.gone(state.house, id); const n = name || (crowd.get(id) && crowd.get(id).actor.name); if (n) say(t('left', { n })); });
door.on('big', ({ use: u, what }) => { const q = useOf(u), l = q && house.live.get(q.room); if (l && l.screens) l.screens.big(q.name, what); if (q) { if (what === 'lost') snd.lost(q.ax, q.az); else if (what !== 'launch') snd.big(q.ax, q.az); const w = [...door.people.values()].find((p) => p.use === u), c = w && crowd.get(w.id); if (c) c.b.mood = what === 'lost' ? { t: 1.6, mouth: 'howl', lift: 0.8 } : what === 'launch' ? null : { t: 1.5, mouth: 'laugh', lift: 0.9 }; if (c) c.b.bump = 1; } });
door.on('word', ({ text }) => say(text)); door.on('up', ({ why } = {}) => { if (why === 'lost') say(t('lost')); getUp(); }); door.on('use', ({ id, use: u }) => { const q = u && useOf(u); if (q && q.kind === 'seat' && id !== (door.me && door.me.id)) snd.chair(q.x, q.z); });
let wordT = 0; const say = (s) => { $('word').textContent = s; $('word').classList.add('on'); wordT = 2.6; };

// --- the start: who you are, standing among the machines
let pick = store.get('person', CAST[(Math.random() * 12) | 0].id), stand = null;
function title() {
  $('title').classList.add('on'); $('title').querySelector('h1').innerHTML = 'IGRAONICA<small></small>'; $('title').querySelector('small').textContent = t('sub'); $('card').querySelector('label').textContent = t('name'); $('card').querySelector('.go').textContent = t('go'); $('title').querySelector('.lang').textContent = lang() === 'en' ? 'SR' : 'EN'; const n = $('name'); if (!n.value) n.value = store.get('name', ''); const w = $('who'); w.innerHTML = '';
  for (const c of CAST) { const b = document.createElement('button'); b.textContent = c.name; b.style.setProperty('--c', c.color); b.className = c.id === pick ? 'on' : ''; b.onclick = () => { pick = c.id; for (const q of w.children) q.className = q === b ? 'on' : ''; showPick(); snd.start(); }; w.appendChild(b); } showPick(); if (!film) n.focus();
}
function showPick() { if (stand) stand.w.dispose(); stand = { w: new Walker(pick, '', scene, { low: false }), T: 0 }; stand.w.tag.visible = false; stand.w.b.sg = null; stand.next = 0.5; }
$('title').querySelector('.lang').onclick = () => { setLang(lang() === 'en' ? 'sr' : 'en'); store.set('lang', lang()); title(); }; $('name').addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') enter(); }); $('card').querySelector('.go').onclick = () => enter();
async function enter(back) {
  if (mode !== 'title') return; const name = ($('name').value.trim() || CAST_BY_ID[pick].name).slice(0, 14); store.set('name', name); store.set('person', pick); snd.start(); snd.volume(store.get('vol', 0.8)); door.volume(store.get('vol', 0.8)); if (!film) lock(); $('title').classList.remove('on'); $('name').blur(); if (stand) { stand.w.dispose(); stand = null; }
  walk = new Walk(H, back || startAt()); if (back) walk.yaw = back.yaw; mode = 'walk'; me = new Walker(pick, name, scene, { low: true, me: true }); how(); await door.join({ name, person: pick }); bringKept();
}
function how() { const k = (c) => `<span class="cap">${c}</span>`; $('how').innerHTML = `<div><div class="k"><i></i>${k('W')}<i></i>${k('A')}${k('S')}${k('D')}</div>${t('walk')}</div><div><div class="m"></div>${t('look')}</div><div><div class="k" style="display:block">${k('E')}</div>${t('use')}</div>`; $('how').classList.remove('off'); how.t = 0; how.d = 0; $('signs').innerHTML = SIGN.map((g, i) => `${k(i + 1)} ${t(g)}`).join('<br>'); }
const SIGN = ['bird', 'wave', 'ok', 'slit', 'wag', 'clap', 'point'];

// --- the keys and the mouse
const keys = {}, inp = { dx: 0, dy: 0 }; let locked = false; const lock = () => { try { const p = canvas.requestPointerLock({ unadjustedMovement: false }); if (p && p.catch) p.catch(() => {}); } catch { /* it needs a click */ } };
document.addEventListener('pointerlockchange', () => { const was = locked; locked = document.pointerLockElement === canvas; if (was && !locked && (mode === 'walk' || mode === 'play') && !film && !carded && document.hasFocus()) setTimeout(() => { if (!locked && !carded && (mode === 'walk' || mode === 'play')) menu(true); }, 120); if (locked) menu(false); });
addEventListener('mousemove', (e) => { if (!locked) return; const s = store.sens ?? (store.sens = store.get('sens', 1)); inp.dx += clamp(e.movementX, -160, 160) * s; inp.dy += clamp(e.movementY, -160, 160) * s; });
canvas.addEventListener('mousedown', (e) => { if (mode === 'title') return; if (!locked) { lock(); return; } if (e.button === 0 && mode === 'walk' && faced) tryUse(); else if (e.button === 0 || e.button === 2) press = true; }); addEventListener('mouseup', () => { press = false; }); canvas.addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('keydown', (e) => { if (mode === 'title' || carded || e.target.tagName === 'INPUT') return; if ($('menu').classList.contains('on')) { if (e.code === 'Tab') e.preventDefault(); return; } if (e.code === 'Tab') { e.preventDefault(); if (!e.repeat && (mode === 'play' || mode === 'going')) getUp(); return; } keys[e.code] = true; if (e.repeat) return; if (e.code === 'KeyE') { if (mode === 'walk') tryUse(); else if (mode === 'play') getUp(); } const n = /^Digit([1-7])$/.exec(e.code); if (n && mode !== 'in') sign(SIGN[n[1] - 1]); if (e.code === 'KeyF' && e.altKey) $('stats').style.display = $('stats').style.display === 'block' ? 'none' : 'block'; });
addEventListener('keyup', (e) => { keys[e.code] = false; }); addEventListener('blur', () => { press = false; for (const k in keys) keys[k] = false; });
function sign(g) { if (!me) return; me.sign(g); door.sign(g); snd.sign(walk.x, walk.z, g); $('signs').classList.add('on'); sign.t = 2.5; }
// a card over the room (the poster's picture): the mouse is his until he is done
let carded = false; function card(fill) { carded = true; press = false; for (const k in keys) keys[k] = false; if (document.pointerLockElement) document.exitPointerLock(); const c = $('card2'); c.classList.add('on'); fill({ box: c.querySelector('.box'), close: () => { c.classList.remove('on'); carded = false; lock(); } }); }
function menu(on) { if (on && carded) return; if (on) for (const k in keys) keys[k] = false; $('menu').classList.toggle('on', on); if (!on) return; const b = $('menu').querySelector('.box'); b.innerHTML = `<button class="go">${t('back')}</button><div class="row"><span>${t('link')}</span></div><div class="link"><input readonly><button>${t('copy')}</button></div><div class="row"><span>${t('volume')}</span><input type="range" min="0" max="1" step="0.02"></div><div class="row"><span>${t('mouse')}</span><input type="range" min="0.3" max="2.5" step="0.05"></div><button class="lang" style="position:static">${lang() === 'en' ? 'SRPSKI' : 'ENGLISH'}</button>`;
  b.querySelector('.go').onclick = lock; const [li, v, s] = b.querySelectorAll('input'); li.value = door.link || t('alone'); li.onclick = () => li.select(); b.querySelector('.link button').onclick = (e) => { li.select(); const ok = () => { e.target.textContent = t('copied'); }; navigator.clipboard ? navigator.clipboard.writeText(li.value).then(ok, () => { document.execCommand('copy'); ok(); }) : (document.execCommand('copy'), ok()); }; v.value = store.get('vol', 0.8); v.oninput = () => { store.set('vol', +v.value); snd.volume(+v.value); door.volume(+v.value); }; s.value = store.get('sens', 1); s.oninput = () => { store.set('sens', +s.value); store.sens = +s.value; }; b.querySelector('.lang').onclick = () => { setLang(lang() === 'en' ? 'sr' : 'en'); store.set('lang', lang()); menu(true); how(); }; }

// --- what is in his hand, and what it does to him. hand: { kind, left (sips), v (which beer), u (at his mouth 0..1), k (out of the shelf 0..1), from, low (being put down), t }
let hand = null, dz = null, L0 = level(null, 0), sipped = 0, goneT = 0, fell = false, press = false; const DR = {}, lagged = { x: 0, y: 0 }, aim = { yaw: 0, pitch: 0 }, _v = new THREE.Vector3(), _d = new THREE.Vector3(), later = [];
const dizzy = () => { if (dz === null) { dz = false; import('./dizzy.js').then((m) => { dz = new m.Dizzy(renderer); }).catch((e) => { dz = null; console.warn('dizzy', e); }); } return dz || null; };
const drinkAct = (m) => door.act('house/drink', m), wait = (s, f) => later.push([T + s, f]), bodyOf = (id) => (door.me && id === door.me.id ? me : crowd.get(id));
const lipsAt = (w, o) => { const k = w.b.k.head.elements; _d.set(k[8], k[9], k[10]); return o.copy(w.b.k.hc).addScaledVector(_d, w.b.B.headR * 0.95).add(_v2.set(0, -w.b.B.headR * 0.42, 0)); }, _v2 = new THREE.Vector3();
function take(kind, from) { dizzy(); bottles(); if (hand) putDown(true); hand = { kind, left: DRINKS[kind].sips, v: Math.random() > 0.5 ? 1 : 0, u: 0, k: 0, from: new THREE.Vector3(...from), low: 0, t: 0, full: 1 }; me.b.hold = hand; snd[kind === 'joint' ? 'paper' : 'uncap'](from[0], from[2]); sipped = 0; }
// an empty (or whatever he still holds when he sits down to a game) stands on the floor beside him; a joint is just out
function putDown(now) { const h = hand; if (!h) return; const go = () => { const s = Math.sin(walk.yaw), c = Math.cos(walk.yaw), p = { x: walk.x + c * 0.3 + s * 0.26, z: walk.z - s * 0.3 + c * 0.26 }; push(H, p, 0.06); if (h.kind !== 'joint' && roomAt(H, p.x, p.z)) drinkAct({ k: 'set', w: h.kind, x: p.x, y: floorAt(H, p.x, p.z, true) ?? walk.y, z: p.z, a: Math.random() * 6 }); if (hand === h) { hand = null; me.b.hold = null; } }; if (now) go(); else { h.end = 0.5; h.go = go; } }
function drank({ msg, id }) { // somebody drank, breathed out, put one down: everybody hears it from where he is
  const w = bodyOf(id), mine = door.me && id === door.me.id; if (msg.k === 'set') { snd.setDown(+msg.x, +msg.z); return; } if (!w) return; const x = w.b.x, z = w.b.z;
  if (msg.k === 'sip') { snd.gulp(x, z, w.actor.id, msg.w, msg.n); w.b.jolt = msg.w === 'rakija' ? 1 : 0.3; }
  if (msg.k === 'toke') { if (mine && dz) dz.hit(); wait(1.15, () => { lipsAt(w, _v); puffs.cloud(_v, { x: _d.x, y: _d.y + 0.12, z: _d.z }); }); }
  if (msg.k === 'sick') { w.b.heave = 0.9; snd.heave(x, z, 1); wait(0.3, () => { lipsAt(w, _v); puffs.sick(_v, { x: _d.x * 0.6, y: -0.1, z: _d.z * 0.6 }, w.b.y + 0.02); }); }
}
function handStep(dt) {
  if (!hand) return; const D = DRINKS[hand.kind], J = hand.kind === 'joint', can = mode === 'walk' && !hand.end && !floored(), want = can && press && hand.left > 0; hand.k = Math.min(1, hand.k + dt / 0.45); hand.u = clamp(hand.u + (want ? dt : -dt) / 0.32, 0, 1); hand.up = hand.u > 0.35; hand.full += (hand.left / D.sips - hand.full) * Math.min(1, dt * 6);
  if (want && hand.u >= 1) { if (J && !hand.lit) { hand.fl = (hand.fl || 0) + dt; if (hand.fl < 0.55) { if (hand.fl <= dt) snd.lighter(walk.x, walk.z); tipOf(me, _v); puffs.flame(_v); return; } hand.lit = true; } hand.t -= dt; if (hand.t <= 0) { hand.left--; sipped++; drinkAct(J ? { k: 'toke' } : { k: 'sip', w: hand.kind, n: hand.left }); hand.t = J ? HOUSE.TOKE : HOUSE.SIP; } } else hand.t = Math.min(hand.t, J ? 0.7 : 0.12);
  if (hand.left <= 0 && !hand.end && hand.u < 0.3) putDown(); if (hand.left <= 0) press = false; if (hand && hand.end) { hand.low = Math.min(1, hand.low + dt / 0.4); hand.end -= dt; if (hand.end <= 0) hand.go(); }
}
const tipOf = (w, v) => { const o = bottleAt('joint', w.b.arms[0].out, w.b.B.handScale || 1); return pointAt(o, [0, 0.03 + 0.122 * (w.b.hold ? w.b.hold.full : 1), 0], v); };
const floored = () => !!L0.down || !!(dz && dz.lie > 0.03);
// at OUT he goes down where he stands, with room behind him and before him; and if nobody is there to see it he wakes up somewhere else
function floorStep(dt) {
  if (L0.down && !fell) { fell = true; if (mode === 'play' || mode === 'going') getUp(); if (hand) putDown(true); press = false; let best = walk.yaw, bs = -1; for (let i = 0; i < 12; i++) { const a = walk.yaw + i * PI / 6, s = Math.sin(a), c = Math.cos(a); let k = 0; for (const d of [-0.75, -0.4, 0.45, 0.85]) { const p = { x: walk.x + s * d, z: walk.z + c * d }, r = roomAt(H, p.x, p.z); if (!r) continue; const q = { ...p }; push(H, q, 0.2); if (Math.hypot(q.x - p.x, q.z - p.z) < 0.08) k++; } if (k > bs) { bs = k; best = a; } } fell = { yaw: wrap(best) }; wait(0.45, () => snd.fall(walk.x, walk.z)); }
  if (fell && L0.down) { walk.yaw = wrap(walk.yaw + wrap(fell.yaw - walk.yaw) * Math.min(1, dt * 6)); walk.pitch += (0 - walk.pitch) * Math.min(1, dt * 5); walk.vx = walk.vz = walk.v = 0; if (!fell.moved && L0.since > HOUSE.DOWN - 1.3) { fell.moved = true; const W = H.rooms.get('toilets'), A = W && [...door.people.values()].some((p) => { if (door.me && p.id === door.me.id) return false; const o = door.at(p.id, 0), r = o && roomAt(H, o.x, o.z); return r && (r === walk.room || r === W || (house.vis && house.vis.has(r.id) && r !== W)); }); if (W && !A) { const q = out(W, -0.35, 0.05); walk.x = q[0]; walk.z = q[1]; walk.yaw = fell.yaw = wrap(W.yaw + PI / 2); walk.room = W; walk.y = W.y; } } }
  if (fell && !L0.down && dz && dz.lie <= 0.03) fell = false;
}
// --- using something
const takenBy = (u) => { for (const p of door.people.values()) if (p.use === u.id && !(door.me && p.id === door.me.id)) return p; return null; };
function tryUse(u = faced) {
  if (!u || mode !== 'walk' || floored()) return; if (u.local) { const l = house.live.get(u.room); if (l && l.local) card((c) => l.local[u.name](c)); return; } if (u.drink) { door.act(u.id, { k: 'tap' }); take(u.drink, [u.ax, u.ay, u.az]); return; } if (u.tap) { door.act(u.id, { k: 'tap', ...(u.tell ? u.tell() : {}) }); me.sign('point'); me.b.sg.t = 0.9; return; } if (canShake(u)) { door.act(u.id, { k: 'shake', side: sideOf(u, walk.x, walk.z) }); me.sign('shove', { x: u.ax, z: u.az, y: u.y }); return; } if (takenBy(u)) { if (u.kind !== 'machine' || !reaches(u, walk.x, walk.z)) say(t('taken')); return; }
  menu(false); if (hand && (u.game || u.sick)) putDown(true); press = false; use = u; mode = 'going'; leanTo = 1; show = 0; settling = { x: walk.x, z: walk.z, y: walk.y, yaw: walk.yaw, pitch: walk.pitch }; tgt = viewOf(u); walk.vx = walk.vz = walk.v = 0; if (u.kind === 'seat') { radio.cut(); snd.chair(u.x, u.z); snd.whoosh(1); mid = { x: u.x + Math.sin(u.yaw) * (u.mid || 1), y: u.y, z: u.z + Math.cos(u.yaw) * (u.mid || 1) }; skyOf(scene, u.place, mid); } else if (u.kind === 'machine') snd.use(u.ax, u.az);
  Promise.resolve(door.sit(u.id)).then((r) => { if (use !== u) return; if (!r || !r.ok) { say(t('taken')); getUp(); } else if (u.kind === 'play') use.go = true; });
}
// where the eyes go for a thing: into the glass, over the bowl, to the table
function viewOf(u) {
  const s = Math.sin(u.yaw), c = Math.cos(u.yaw); if (u.kind === 'machine') return { x: u.x + s * 0.24, y: u.y + 1.5, z: u.z + c * 0.24, yaw: u.yaw, pitch: -0.62, fov: 50, x2: u.x + s * 0.5, y2: u.y + 1.36, z2: u.z + c * 0.5, p2: -0.5 };
  if (u.kind === 'seat') return { x: u.x + s * 0.16, y: u.y + 1.2, z: u.z + c * 0.16, yaw: u.yaw, pitch: -0.42, fov: 62, x2: u.x + s * 0.24, y2: u.y + 1.2, z2: u.z + c * 0.24, p2: -0.34 };
  if (u.inside) { const p = out(H.rooms.get(u.room), ...u.inside); return { x: p[0] + s * 0.4, y: u.y + 0.86, z: p[1] + c * 0.4, yaw: u.yaw, pitch: -1.12, fov: 58 }; }
  if (u.eyes) { const e = u.eyes, q = out(H.rooms.get(u.room), e.to[0], e.to[2]), ex = u.x + s * e.out, ez = u.z + c * e.out, ey = u.y + e.y; return { x: ex, y: ey, z: ez, yaw: u.yaw, pitch: Math.atan2(u.y + e.to[1] - ey, Math.hypot(q[0] - ex, q[1] - ez)), fov: e.fov }; }   // (a thing that says itself where the eyes go)
  const r = H.rooms.get(u.room), a = u.aim ? out(r, u.aim[0], u.aim[2]) : [u.ax, u.az], ex = u.x + s * 0.24, ez = u.z + c * 0.24, ey = u.y + 1.36, d = Math.hypot(a[0] - ex, a[1] - ez); return { x: ex, y: ey, z: ez, yaw: u.yaw, pitch: Math.atan2(r.y + (u.aim ? u.aim[1] : u.at[1]) - ey, d), fov: 44 };
}
function getUp() { if (mode !== 'in' && mode !== 'going' && mode !== 'play') return; if (mode === 'play' && use) { const l = house.live.get(use.room); if (l && l.play && l.play[use.name]) l.play[use.name].end(); snd.wee(false); } const was = mode; mode = 'up'; leanTo = 0; if (was === 'in') { canvas.style.visibility = ''; } $('small').classList.remove('on'); if (use && use.kind === 'seat') snd.whoosh(-1); if (use) { const s = Math.sin(use.yaw), c = Math.cos(use.yaw), back = use.kind === 'seat' ? 0.5 : 0.05, p = { x: use.x - s * back, z: use.z - c * back }; push(H, p); settling = { x: p.x, z: p.z, y: floorAt(H, p.x, p.z) ?? use.y, yaw: use.yaw, pitch: -0.12 }; walk.x = p.x; walk.z = p.z; walk.y = settling.y; walk.yaw = use.yaw; walk.pitch = -0.12; walk.room = roomAt(H, p.x, p.z) || walk.room; } }

// --- a frame
const eye = { x: 0, y: 1.5, z: 0, yaw: 0, pitch: 0, fov: 64 }; let eyeH = 1.5, stood = false;
// what of the house can be in the picture: from the eyes; drunk, from the camera as it really stood the last time (it rocks, rolls and widens after the eyes), with room for a frame's move
const _q = new THREE.Euler(0, 0, 0, 'YXZ'); function sightOf() { if (!dz || !dz.any) return { x: eye.x, z: eye.z, yaw: eye.yaw, half: halfView(eye.fov, cam.aspect, eye.pitch, eye.roll || 0) }; cam.getWorldDirection(_v); _q.setFromQuaternion(cam.quaternion); return { x: eye.x, z: eye.z, yaw: Math.atan2(_v.x, _v.z), half: Math.min(PI, halfView(Math.max(cam.fov, eye.fov) + 2, cam.aspect, _q.x, _q.z) + 0.1) }; }
function step(dt) {
  T += dt; time(T); if (wordT > 0 && (wordT -= dt) <= 0) $('word').classList.remove('on'); if (sign.t > 0 && (sign.t -= dt) <= 0) $('signs').classList.remove('on');
  if (mode === 'title') return titleStep(dt);
  while (later.length && later[0][0] <= T) later.shift()[1](); later.sort((a, b) => a[0] - b[0]);
  L0 = mineNow(); if (!dz && (L0.c > 0 || (faced && (faced.act === 'fridge' || faced.act === 'jar')))) { dizzy(); bottles(); } if (dz) dz.step(dt, L0); floorStep(dt); handStep(dt); me.b.drunk = L0.show; me.b.down = L0.down ? 1 : 0; const down = floored(); stagger(L0.show, T, DR);
  if (L0.stage >= 5 && !L0.fuse && mode === 'walk') { goneT += dt; if (goneT > HOUSE.SICK) { goneT = 0; const s = Math.sin(walk.yaw), c = Math.cos(walk.yaw); drinkAct({ k: 'sick', x: walk.x + s * 0.42, y: walk.y, z: walk.z + c * 0.42 }); } } else if (L0.stage < 5) goneT = 0;
  let mx = inp.dx, my = inp.dy; inp.dx = inp.dy = 0; { const g = dz ? dz.lag : 0; lagged.x += mx; lagged.y += my; const q = g > 0.004 ? 1 - Math.exp(-dt / g) : 1; mx = lagged.x * q; my = lagged.y * q; lagged.x -= mx; lagged.y -= my; if (down || carded) mx = my = 0; } const shut = (d) => house.shut(d), others = crowd.pos;
  if (mode === 'walk') { walk.yaw = wrap(walk.yaw - mx * 0.0021); walk.pitch = clamp(walk.pitch - my * 0.0021, -1.35, 1.2); if (down) for (const k in keys) keys[k] = false; const mv = keys.KeyW || keys.ArrowUp || keys.KeyS || keys.ArrowDown || keys.KeyD || keys.KeyA; if (walk.v > 0.2) walk.yaw = wrap(walk.yaw + DR.turn * dt); walk.step(dt, { f: (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0), r: (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + (mv ? DR.side : 0), hurry: keys.ShiftLeft || keys.ShiftRight }, shut, others); if (how.t != null && !$('how').classList.contains('off')) { how.d += walk.v * dt; how.t += dt; if (how.d > 2.5 && how.t > 4 || how.t > 25) $('how').classList.add('off'); } }
  const busy = door.busy && mode === 'in';
  // the camera's way in and out
  lean = clamp(lean + Math.sign(leanTo - lean) * dt / (leanTo ? (use && use.kind === 'seat' ? 1.05 : 0.8) : 0.55), Math.min(lean, leanTo), Math.max(lean, leanTo)); const k = ease(lean);
  if (mode === 'going' && lean >= 1) { if (use.kind === 'play') { if (use.go) { mode = 'play'; use.go = false; const l = house.live.get(use.room); l.play[use.name].start(use); } } else if (door.game && door.game.ready) { show = Math.min(1, show + dt / 0.25); door.show(show); if (show >= 1) { mode = 'in'; if (L0.c > 0) drinkAct({ k: 'sober' }); if (dz) dz.clear(); } } }   // (the games are played sober: it is gone the moment the game is there)
  if (mode === 'up' && show > 0) { show = Math.max(0, show - dt / 0.22); door.show(show); lean = 1; if (!show) { door.stand(); stood = true; } } else if (mode === 'up' && !stood) { door.stand(); stood = true; }
  if (mode === 'up' && stood && lean <= 0) { mode = 'walk'; use = null; tgt = null; stood = false; settling = null; }
  // where he is for everybody
  const ux = use && use.inside ? out(H.rooms.get(use.room), ...use.inside) : use ? [use.x, use.z] : null;
  const at = use && (mode === 'going' || mode === 'in' || mode === 'play') ? { x: mix(settling ? settling.x : use.x, ux[0], Math.min(1, k * 1.6)), y: use.y, z: mix(settling ? settling.z : use.z, ux[1], Math.min(1, k * 1.6)), yaw: use.yaw, pitch: use.nod != null ? use.nod : use.kind === 'seat' ? -0.3 : use.bowl != null ? -0.75 : -0.42 } : { x: walk.x, y: walk.y, z: walk.z, yaw: walk.yaw, pitch: walk.pitch };
  door.pose({ ...at, hold: packHold(hand && !hand.end ? hand : null), go: walk.v > 2 ? 2 : walk.v > 0.1 ? 1 : 0 }); door.near(mode === 'walk' ? faced && faced.game ? faced.id : null : use && use.game ? use.id : null);
  if (mode === 'in') { const v = busy ? 'hidden' : ''; if (canvas.style.visibility !== v) canvas.style.visibility = v; $('hint').classList.remove('on'); hintWas = ''; $('dot').style.display = 'none'; }
  radio.tick(dt, eye, (walk.room && walk.room.id) || 'arcade', use && use.game && !stood ? use : null);
  if (busy) return false;
  // the others first (doors open for them), then the house, then himself
  crowd.update(dt, house.vis, eye); const pos = [at, ...crowd.pos]; house.update(dt, sightOf(), roomAt(H, eye.x, eye.z, walk.room && walk.room.id) || walk.room, pos);
  const uMine = use && mode !== 'up' ? use : null, up = [me.b.legs[0].up, me.b.legs[1].up]; me.move(dt, at, (x, z) => crowd.floor(x, z, at.y), crowd.does(uMine, null, null)); for (let i = 0; i < 2; i++) if (up[i] && !me.b.legs[i].up && mode === 'walk') snd.step(me.b.legs[i].x, me.b.legs[i].z, walk.v, walk.room && walk.room.room, true);
  // the eyes: over his own body, going with his steps a little
  const h = clamp(me.b.eye.y - me.b.y, 1.2, 1.7); if (mode === 'walk') eyeH += (h - eyeH) * (1 - Math.exp(-dt * 16)); const s = Math.sin(walk.yaw), c = Math.cos(walk.yaw), fwd = 0.13 + Math.max(0, -walk.pitch) * 0.1; eye.x = walk.x + s * fwd; eye.z = walk.z + c * fwd; eye.y = walk.y + eyeH; eye.yaw = walk.yaw; eye.pitch = walk.pitch + (hand && hand.kind !== 'joint' ? 0.13 * ease(hand.u) : 0); eye.fov = 64 + clamp(walk.v - 1.7, 0, 1.3) * 3;
  if (tgt && k > 0) { const g = tgt, f = settling, k2 = tgt.x2 != null ? ease((lean - 0.72) / 0.28) * (0.5 + show * 0.5) : 0, e0 = { x: f.x + s * 0.13, y: f.y + eyeH, z: f.z + c * 0.13, yaw: f.yaw, pitch: f.pitch }; const L = (a, b) => mix(a, b, k); eye.x = L(e0.x, g.x2 != null ? mix(g.x, g.x2, k2) : g.x); eye.y = L(e0.y, g.y2 != null ? mix(g.y, g.y2, k2) : g.y); eye.z = L(e0.z, g.z2 != null ? mix(g.z, g.z2, k2) : g.z); eye.yaw = e0.yaw + wrap(g.yaw - e0.yaw) * k; eye.pitch = L(e0.pitch, g.p2 != null ? mix(g.pitch, g.p2, k2) : g.pitch); eye.fov = L(64, g.fov); }
  if (use && use.kind === 'seat' || (tgt && gone.on)) { const g = ease((lean - 0.3) / 0.7); gone.on = g > 0; gone(mid.x, mid.y + 0.75, mid.z, g, use && use.place === 'soba' ? 0xffa050 : 0xa8d0ff); skyOf.show(g > 0, g, T); } else if (gone.on) { gone.on = false; gone(0, 0, 0, 0); skyOf.show(false); }
  if (mode === 'play') { const l = house.live.get(use.room), pl = l.play[use.name], r = pl.frame(dt, { dx: mx, dy: my, down: false }); if (r.eye) for (const q in r.eye) eye[q] += r.eye[q]; $('small').classList.toggle('on', r.num != null); $('small').firstElementChild.textContent = r.num ?? ''; $('small').querySelector('i').style.transform = `scaleX(${r.bar})`; const D = door.follow(use.id); snd.wee(!!(D && D.v[2] > 0.5), eye.x, eye.z); if (r.dip) { eye.pitch -= 0.16 * r.dip; eye.y -= 0.07 * r.dip; } if (r.done || (!use.sick && (keys.KeyS || keys.KeyW || keys.KeyA || keys.KeyD))) getUp(); }
  else { let near = null; for (const u of H.uses) if (u.bowl != null) { const f = door.follow(u.id); if (f && f.v[2] > 0.5 && !(f.age > 1.5) && takenBy(u)) near = u; } snd.wee(!!near, near && near.ax, near && near.az); }
  // his own body is for looking down at, never seen from outside: gone while his eyes are not on its shoulders (on the way to a chair and back)
  { const n = me.b.k.neck.elements, dx = n[12] - eye.x, dz = n[14] - eye.z, ahead = dx * Math.sin(eye.yaw) + dz * Math.cos(eye.yaw); me.own = ahead < 0.06 && Math.hypot(dx, dz) < 0.75 && n[13] < eye.y + 0.04; me.show(me.own); }
  // what is in front of him: where his eyes really point, drunk or not
  const off = dz && dz.any ? aim : null; faced = mode === 'walk' && !down ? facing(H, eye.x, eye.z, eye.y, walk.yaw + (off ? off.yaw : 0), walk.pitch + (off ? off.pitch : 0), undefined, (u) => u.when(state[u.room], door.now(), L0)) : null; if (faced && H.rooms.get(faced.room) !== walk.room && !(house.vis && house.vis.has(faced.room))) faced = null; hint(); lights(dt, at); camSet(eye); if (dz) { dz.cam(cam, walk.y); if (dz.any) { cam.getWorldDirection(_v); aim.yaw = wrap(Math.atan2(_v.x, _v.z) - eye.yaw); aim.pitch = Math.asin(clamp(_v.y, -1, 1)) - eye.pitch; } } litter.update(state.house, door.now()); smokes(dt); puffs.update(dt, renderer.domElement.height, cam.fov); $('black').style.opacity = dz ? dz.black : 0; hics(dt); snd.frame(dt, { x: eye.x, y: eye.y, z: eye.z, yaw: eye.yaw }); call(dt);
  return true;
}
let wispT = 0; function smokes(dt) { if ((wispT -= dt) > 0) return; wispT = 0.16; for (const w of [me, ...[...crowd.W.values()].map((e) => e.w)]) { const h = w.b.hold; if (h && h.kind === 'joint' && h.full < 0.99) { tipOf(w, _v); puffs.wisp(_v); } else if (h && h.kind === 'joint' && w !== me && h.u > 0.9) { tipOf(w, _v); puffs.flame(_v); wispT = 0.03; } } }
let hicT = 30; function hics(dt) { if ((hicT -= dt) > 0) return; hicT = 35 + Math.random() * 45; const L = [me, ...[...crowd.W.values()].map((e) => e.w)].filter((w) => w.b.drunk >= 3.5 && !w.b.down); const w = L[(Math.random() * L.length) | 0]; if (w) { snd.hic(w.b.x, w.b.z, w.actor.id); w.b.jolt = 0.8; } }   // (rare and quiet)
let hintWas = ''; function hint() { const u = faced, own = u && takenBy(u), s = u ? `<span class="cap">E</span> ${own ? (canShake(u) ? `${t('shake')} · ${own.name}` : `${own.name}: ${t('taken')}`) : u.kind === 'machine' ? u.title : u.kind === 'seat' ? `${t('sit')} · ${u.title}` : u.bowl != null ? t('fly') : t(u.drink && u.drink !== 'joint' ? u.drink : u.act === 'jar' ? 'smoke' : u.act)}` : mode === 'walk' && hand && hand.left > 0 && sipped < 2 && !hand.end && !floored() ? t(hand.kind === 'joint' ? 'toke' : 'drink') : mode === 'play' ? use && use.how === '' ? '' : `${use && use.how ? t(use.how) + ' &nbsp; ' : ''}<span class="cap">TAB</span> ${t('up')}` : mode === 'going' && lean >= 1 && door.game && door.game.late > 2 ? `${t('wait')}${door.game.note ? ' · ' + door.game.note : ''}` : mode === 'walk' && !locked && !film && !P.has('go') && !$('menu').classList.contains('on') ? t('click') : ''; if (s === hintWas) return; hintWas = s; if (s) $('hint').innerHTML = s; $('hint').classList.toggle('on', !!s); $('dot').className = u ? 'on' : ''; $('dot').style.display = mode === 'walk' ? '' : 'none'; }
let callT = 6; function call(dt) { if ((callT -= dt) > 0) return; callT = 7 + Math.random() * 9; const M = H.uses.filter((u) => u.kind === 'machine' && !takenBy(u)); const i = (Math.random() * M.length) | 0, u = M[i]; if (u) snd.call(u.ax, u.az, i); }
// three lamps for the people, picked from the house's own: the ones that count most where he looks
const slot = [null, null, null], _c = new THREE.Color(), _w = new THREE.Color(0xfff0e0); function lights(dt, at) {
  const r = walk.room, L = []; if (!r) return; const fx = at.x + Math.sin(eye.yaw) * 1.3, fz = at.z + Math.cos(eye.yaw) * 1.3; for (const l of house.lampsFor(r)) { const d = (l.x - fx) ** 2 + (l.z - fz) ** 2; L.push([l.power / (0.8 + d), l]); } L.sort((a, b) => b[0] - a[0]); const want = L.slice(0, 3).map((q) => q[1]); const live = house.live.get(r.id);
  for (let i = 0; i < 3; i++) if (slot[i] && !want.includes(slot[i].l)) slot[i].out = true; for (const l of want) { if (slot.some((s) => s && s.l === l)) { slot.find((s) => s && s.l === l).out = false; continue; } const i = slot.indexOf(null); if (i >= 0) { slot[i] = { l, k: 0, out: false }; pts[i].position.set(l.x, l.y, l.z); } }
  for (let i = 0; i < 3; i++) { const s = slot[i]; if (!s) { pts[i].intensity = 0; continue; } s.k = clamp(s.k + (s.out ? -dt : dt) * 5, 0, 1); if (s.out && s.k <= 0) { slot[i] = null; pts[i].intensity = 0; continue; } pts[i].color.setRGB(...s.l.c).lerp(_w, 0.42); pts[i].intensity = s.l.power * PI * 1.05 * s.k * (live && live.mat && s.l.pulse ? live.mat.uniforms.uPulse.value[s.l.pulse] : 1); }
  const a = r.def.ambient, q = 1 - Math.exp(-dt * 5); hemi.color.lerp(_c.setRGB(a.hi[0], a.hi[1], a.hi[2]).multiplyScalar(PI * 2.1), q); hemi.groundColor.lerp(_c.setRGB(a.lo[0], a.lo[1], a.lo[2]).multiplyScalar(PI * 1.7), q); hemi.intensity = 1;
}
function camSet(e) { cam.position.set(e.x, e.y, e.z); cam.rotation.set(e.pitch, e.yaw + PI, 0, 'YXZ'); if (Math.abs(cam.fov - e.fov) > 0.01) { cam.fov = e.fov; cam.updateProjectionMatrix(); } }
function titleStep(dt) { // the machines, and whoever is picked in front of them
  const r = H.rooms.get('arcade') || H.rooms.values().next().value, p = out(r, 0.55, 0.75), q = out(r, 1.55, 2.3); walk.room = r; $('dot').style.display = 'none'; const w = Math.sin(T * 0.21) * 0.05; eye.x = q[0]; eye.z = q[1]; eye.y = r.y + 1.42; const a = out(r, -0.35 + w, -0.9); eye.yaw = Math.atan2(a[0] - q[0], a[1] - q[1]); eye.pitch = -0.07; eye.fov = 52;
  if (stand) { stand.T += dt; if ((stand.next -= dt) < 0) { stand.w.sign(['wave', 'ok', 'bird', 'clap', 'point'][(Math.random() * 5) | 0]); stand.next = 4.5 + Math.random() * 3; } const yaw = Math.atan2(eye.x - p[0], eye.z - p[1]); stand.w.move(dt, { x: p[0], y: r.y, z: p[1], yaw: yaw + Math.sin(T * 0.6) * 0.22, pitch: 0.02 }, () => r.y, null); }
  house.update(dt, { x: eye.x, z: eye.z, yaw: eye.yaw, half: 0.95 }, r, []); lights(dt, { x: p[0], z: p[1] }); camSet(eye); return true;
}

// --- the loop: nothing is drawn while a game is on; the picture gets coarser by itself on a slow machine
let last = 0, acc = 0, cnt = 0, slow = 0; let drawnAt = 0; const frame = () => { renderer.info.reset(); renderer.render(scene, cam); if (dz && mode !== 'title') { dz.draw(Math.min(0.1, T - drawnAt)); } drawnAt = T; };
function loop(now) { requestAnimationFrame(loop); const dt = Math.min(0.1, (now - last) / 1000 || 0.016); last = now; if (step(dt) === false) return; frame(); acc += dt; if (++cnt >= 60) { const ms = acc / cnt * 1000; if ($('stats').style.display === 'block') $('stats').textContent = `${ms.toFixed(1)} ms  ${renderer.info.render.calls} draws  ${(renderer.info.render.triangles / 1000).toFixed(0)}k  x${ratio.toFixed(2)}`; if (ms > 24 && !document.hidden) slow++; else slow = 0; if (slow >= 3 && ratio > 0.62) { ratio = Math.max(0.6, ratio * 0.8); resize(); slow = 0; } acc = cnt = 0; } }
const spot = (room, x, z) => { const r = H.rooms.get(room); return r && out(r, x, z); };
snd.start0 = snd.start; snd.start = () => { snd.start0(); snd.hum({ fridge: spot('arcade', 3.47, 2.4), hokej: spot('arcade', 5.2, 0.35), tube: spot('toilets', 0, -0.35), street: spot('stairs', 0, -4.0) }); };
if (P.has('stats')) $('stats').style.display = 'block';
if (door.back) { pick = CAST_BY_ID[door.back.person] ? door.back.person : pick; $('name').value = door.back.name; enter(door.back); } else if (P.has('go') || film) { $('name').value = P.get('name') || 'Aki'; if (P.get('person')) pick = P.get('person'); const a = (P.get('at') || '').split(',').map(Number); enter(a.length >= 2 ? { x: a[0], z: a[1], yaw: a[2] || 0 } : null); } else title();
window.__place = { H, house, door, radio, crowd, walk: () => walk, eye, keys, inp, step, frame, take, get hand() { return hand; }, get dz() { return dz; }, get drunk() { return L0; }, press: (v) => { press = v; }, drinkRule, dizzy, bottles, puffs, renderer, scene, cam, state, snd, get mode() { return mode; }, get use() { return use; }, get faced() { return faced; }, tryUse: (id) => tryUse(id ? useOf(id) : faced), getUp, sign, enter, get me() { return me; }, info: () => ({ mode, lean, show, calls: renderer.info.render.calls, tris: renderer.info.render.triangles, room: walk.room && walk.room.id, geo: renderer.info.memory.geometries, tex: renderer.info.memory.textures }), get ready() { return [...H.rooms.keys()].every((id) => house.near(id)); } };
if (!film) requestAnimationFrame(loop);
