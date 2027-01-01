// WHO COMES UP TO YOU, on the page (the rule: mooch.js). His own page says when and who, and answers his click; what is said and done goes through the keeper to everybody, so friends beside him see it too (told). Nothing here touches money.
import * as THREE from 'three';
import { MOOCH, weigh, span, kindOf, lineOf, placesAt, wayTo, whoComes, lens } from './mooch.js';
import { LINES, say as words, clock } from './mooch-lines.js';
import { bubbleTex } from '../../../../mau-mau/src/view/labels.js';
import { loadLettering } from '../../../../mau-mau/src/lettering.js';
import { recOf } from '../../face/record.js';
import { Puffs } from '../../people/smoke.js';
import { shineMat } from '../games/shine-kit/stuff.js';
import { makeHand } from '../games/pusher/hand.js';
import { ROW, tipOf } from '../crowd/look.js';
import { DT, LATE } from '../crowd/sim.js';
const WOMEN = new Set(['mica', 'cica', 'seka', 'tasha', 'rosa', 'roxy']), PX = 0.5 / 360, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }, V3 = THREE.Vector3;
export const sexOf = (person) => { const r = recOf(person); return (r ? r.start === 'w' : WOMEN.has(person)) ? 'w' : 'm'; };
const SLOTS = ['giant', 'flats', 'bighouse', 'cougars', 'quake', 'iceslot', 'longdog', 'fruit', 'book', 'fishslot'];   // (what "pays today")
const GIVE = { REACH: 0.5, PASS: 0.85, OVER: 0.18, END: 1.5, KEEPS: 60 };   // s his arm is out; the cigarette goes over, for so long; his arm is gone; the other one still has it

// o: { scene, renderer, cam, place, spots, keeper, me, store, w, lang, line(), crowd(), friends(), seated(), view() -> { at, look } where he plays, free(): in a bonus, press(x, y): something of the machine can be pressed there, calm(): nobody is disturbed now, here(): 'slot' | 'table' | 'afoot' | '', money(), bet(), on(name, f) }
export function createMooch(o) {
  loadLettering(); const now = () => o.line().now(), keep = { left: 0, last: [], kinds: [], used: {}, ...(o.store.get('mooch', null) || {}) }; if (!(keep.left > 0)) keep.left = span(MOOCH.FIRST); let savedAt = 0, V = null, T = 0, more = 1, over = false, tryAt = 0, sat = 0, seatWas, bigAt = -99, sx = 0, sz = 0; const S = () => o.crowd() && o.crowd().sim, L = () => o.crowd().look;
  const save = () => { savedAt = T; o.store.set('mooch', { left: Math.round(keep.left), last: keep.last, kinds: keep.kinds, used: keep.used }); };
  const mine = () => sexOf(o.line().me.person), idOf = (i) => { const s = S().L[i]; return L().B[s.b % L().B.length].id; };

  // ---- his own page: somebody comes, asks, goes
  const ask = (a) => o.line().ask({ k: 'mooch', i: V.i, g: mine(), ...a });
  const speak = (key, { act = 'talk', s = 2.2, arg = '', go = false, ...x } = {}) => ask({ do: go ? 'go' : 'say', say: [key, lineOf(key, LINES[key].length, keep.used), arg], ...(go ? null : { act, s }), ...x });
  const later = (s, f) => V.seq.push([V.t + s, f]), quit = (key) => { if (!V) return; if (key) speak(key, { go: true }); else ask({ do: 'go' }); gone = { i: V.i, at: T }; V = null; over = false; tag.hide(); save(); };
  const slotTip = () => { const L = SLOTS.filter((m) => o.keeper.games[m] && m !== o.seated()); return L[Math.floor(Math.random() * L.length)] || ''; };
  function find(why = {}) { // -> { i, at, node, face } somebody who can come now to where he can be seen, or null
    const s = S(), spot = o.seated(), me = { x: o.me.x, y: spot ? o.spots[spot].at[1] : o.me.y, z: o.me.z }, q = o.view(), look = L(), sight = spot ? { ...o.spots[spot], spot } : null, was = look.sight, keepOff = []; if (!s) return null;
    for (const m in o.spots) if (m !== spot && Math.abs(o.spots[m].at[1] - me.y) < 1.5) for (const [x, z] of o.spots[m].stand) keepOff.push([x, z, 0.55]); if (spot) o.spots[spot].stand.forEach(([x, z]) => { if (Math.hypot(x - me.x, z - me.z) > 0.1) keepOff.push([x, z, 0.6]); });
    for (const p of s.L) if (['sit', 'play', 'work', 'watch', 'hold', 'by'].includes(p.st) && Math.hypot(p.x - me.x, p.z - me.z) < 5) keepOff.push([p.x, p.z, 0.62]); for (const f of o.friends()) keepOff.push([f.x, f.z, 0.8]);
    look.sight = sight; const places = placesAt({ place: o.place, me, view: { ...q, fov: 70, aspect: o.cam.aspect }, keep: keepOff, hides: (x, y, z) => !!sight && !!look.stands({ home: -1, st: 'by' }, null, x, y, z, ...q.at) }); look.sight = was; why.pos = places.length;
    // (and never over anything of the machine that can be pressed: asked of the machine itself, all over him)
    const eye = lens({ ...q, fov: 70, aspect: o.cam.aspect }), known = new Map(), presses = (x, y) => { if (Math.abs(x) > 1 || Math.abs(y) > 1) return false; const k = Math.round(x * 50) * 1000 + Math.round(y * 50); if (!known.has(k)) known.set(k, o.press(x, y)); return known.get(k); };
    const covers = ({ at: [x, y, z] }) => { for (const h of [1.78, 1.5, 1.2, 0.9, 0.6, 0.3]) { const a = eye(x, y + h, z); if (a[2] < 0.3) continue; const w = 0.29 / Math.tan(35 * Math.PI / 180) / o.cam.aspect / a[2]; for (const u of [-1, 0, 1]) if (presses(a[0] + u * w, a[1])) return true; } return false; };
    // (first the places he gets to without walking through between the player's eyes and the machine)
    const A = spot ? o.spots[spot].at : null, side = (c, x, z) => (A[0] - q.at[0]) * (z - q.at[2]) - (A[2] - q.at[2]) * (x - q.at[0]), over = (c) => { const n = s.G.N[c.node]; return !!A && side(c, n.x, n.z) * side(c, c.at[0], c.at[2]) < 0; };
    const ways = []; for (const c of places) { if (ways.length >= 24) break; if (spot && covers(c)) { why.hot = (why.hot || 0) + 1; continue; } const node = wayTo(o.place, s.G, c.at, me); if (node >= 0) ways.push({ ...c, node }); }
    for (const c of [...ways.filter((c) => !over(c)), ...ways.filter(over)]) { const node = c.node; why.way = (why.way || 0) + 1; const i = whoComes(s, node, keep.last, (p) => { const e = look.P[p.i]; return !e.role && !(e.carry && ['cup', 'phone', 'glass'].includes(e.carry.kind)); }); if (i < 0) continue; const back = spot ? 0.45 : 0; return { i, node, at: c.at, see: c.see, face: [me.x + (q.at[0] - me.x) * back, me.z + (q.at[2] - me.z) * back] }; }
    return null;
  }
  function come(kind) {
    const f = find(); if (!f) return false; V = { i: f.i, kind, spot: o.seated(), x: o.me.x, z: o.me.z, t: 0, seq: [], phase: 'walk', net: 0, bonus: 0, was: false, talk: 0, held: 0, at: f.at, see: f.see }; ask({ do: 'come', at: f.at, face: f.face, node: f.node });
    keep.last = [f.i, ...keep.last].slice(0, 6); keep.kinds = [kind, ...keep.kinds].slice(0, 2); keep.left = span(MOOCH.EVERY); save(); return true;
  }
  function open() {
    V.phase = 'open'; if (V.big) { rich(); return; } const k = V.kind;
    if (k === 'sup') { speak('sup', { act: 'talk' }); V.talk = V.t + span(MOOCH.GAP); const end = span(MOOCH.STAND); if (Math.random() < 0.4) later(end * 0.7, () => { V.kind = 'cig'; beg('beg'); }); else later(end, () => quit('supBye')); return; }
    beg(k);
  }
  function beg(key) { V.seq = []; V.wants = V.kind; const a = V.wants === 'cig' ? 'ask' : 'time'; speak(key, { act: a, s: 2.6, arg: key === 'time' ? clock(new Date())[1] : '' }); later(span(MOOCH.NAG), () => speak(V.wants + 'Nag', { act: Math.random() < 0.5 ? a : 'shrug', s: 2 })); later(span(MOOCH.OPEN), () => quit(V.wants + 'No')); }
  function rich() { V.seq = []; V.wants = null; V.done = true; speak('big', { act: 'cheer', s: 2.4 }); later(5.2, () => quit('bigBye')); }
  function answer() { // he has clicked him
    if (!V || V.phase !== 'open' || V.done) return false; const w = V.wants; if (o.store.get('moochknown', 0) < 2) o.store.set('moochknown', o.store.get('moochknown', 0) + 1);
    if (!w) { if (V.t < (V.patted || 0)) return true; V.patted = V.t + 6; V.talk = V.t + span(MOOCH.GAP); speak('pat'); return true; }
    V.wants = null; V.done = true; V.seq = [];
    if (w === 'cig') { V.gave = true; ask({ do: 'say', act: 'take', s: 2, gave: 1 }); later(2.1, () => speak('cigYes', { act: 'smoke', s: 50 })); later(5.4, () => speak('tip', { act: 'tip', s: 3.4, arg: slotTip() })); later(9.2, () => { ask({ do: 'say', act: 'smoke', s: 40 }); }); later(13.5, () => quit()); }
    else { const [t, e] = clock(new Date()), arg = `${t}|${e}`; ask({ do: 'say', told: t, act: '', s: 1 }); later(1.5, () => speak('timeYes', { arg, act: 'shrug', s: 2.4 })); later(5.2, () => speak('timeTalk', { act: 'talk', s: 2.8 })); later(9, () => quit()); }
    return true;
  }
  // ---- HE HAS HAD ENOUGH OF HIM: the finger (key 1, main.js) or a slap (the right button on him). Also while he is still coming, when he has just turned to go, and when he is somebody else's: then it is for the one he looks at
  let gone = null, busyTill = 0; const clockNow = () => o.line().now(), feet = (i) => { const p = L().P[i]; return Math.hypot(p.x - o.me.x, p.z - o.me.z); };
  function whom(reach, x = null, y = 0) { // who is meant: my own first, then who has just left me, then whoever stands by a friend; x y: he has to be under the mouse there
    if (!o.crowd() || !o.line().ready) return -1; const C = []; if (V) C.push(V.i); if (gone && T - gone.at < MOOCH.TURNS) C.push(gone.i); for (const [i, q] of by) if (q.who !== o.line().me.id) C.push(i);
    for (const i of C) { const e = L().P[i]; if (!e || ((!e.shown || e.gone > 0.5) && !(x === null && V && V.i === i)) || !S().canOut(i) || (V && V.i === i && S().L[i].st === 'by' ? false : feet(i) > reach)) continue; if (x !== null ? under(i, x, y) : (o.seated() ? (V && V.i === i) || (box(i) && Math.abs(box(i)[0] + box(i)[1]) < 2) : (e.x - o.me.x) * Math.sin(o.me.yaw) + (e.z - o.me.z) * Math.cos(o.me.yaw) > 0.3 * feet(i))) return i; } return -1;
  }
  function out(how, i) {
    if (i < 0 || clockNow() < busyTill) return false; busyTill = clockNow() + 1.2; const e = L().P[i], mineNow = V && V.i === i, key = how === 'bird' ? 'bird' : mineNow && V.gave && Math.random() < 0.7 ? 'slapGave' : mineNow && V.kind === 'cig' && Math.random() < 0.45 ? 'slapCig' : 'slap', at = headOf(i), c = o.cam.worldToLocal(P0.set(at[0], at[1], at[2]));
    o.line().ask({ k: 'mooch', do: 'out', how, i, g: mine(), side: c.x < -0.12 ? -1 : 1, at: at.slice(0, 3).map((v) => Math.round(v * 100) / 100), face: [o.me.x, o.me.z], say: [key, lineOf(key, LINES[key].length, keep.used), ''] }); if (how === 'slap' && o.store.get('moochslap', 0) < 2) o.store.set('moochslap', o.store.get('moochslap', 0) + 1); return true;
  }
  // everybody hears of it: the crowd lives LATE behind the clock, so the hand is wound up till then and lands when his head goes
  function chased(e) {
    const me = o.line().me.id, slap = e.how === 'slap', hit = (Math.floor(e.t / DT) + 1) * DT + LATE, late = clockNow() - hit > 1; by.delete(e.i);
    if (e.who === me || e.of === me) { keep.left = Math.max(keep.left, span(MOOCH.OUT[e.how])); keep.last = [e.i, ...keep.last.filter((i) => i !== e.i)].slice(0, 6); if (V && V.i === e.i) { V = null; over = false; tag.hide(); } gone = e.how === 'bird' ? { i: e.i, at: T + 1.6 } : null; lastMine = e.i; save(); }
    if (late || !S().canOut(e.i)) return; const at = headOf(e.i);
    if (slap) { if (e.who === me) swings.push({ i: e.i, hit, side: e.side, from: clockNow() }); else if (o.sign) o.sign(e.who, 'slap', { x: at[0], y: at[1], z: at[2], in: Math.max(0.12, hit - clockNow()), side: e.side }); }
    later2(hit + (slap ? 0 : 0.1), () => { const p = S().L[e.i]; if (!p || !/^(slap|huff)/.test(p.act)) return; if (slap) { const h = headOf(e.i); if (o.sound) { o.sound('hand_slap', h.slice(0, 3)); o.sound('crowd_gasp', h.slice(0, 3), { vol: 0.45 }); } for (const c of cigs) if (c.i === e.i) c.fall = { v: 1.1, side: e.side }; if (e.who === me) { if (o.shake && !o.free()) o.shake(0.16); o.line().ask({ k: 'cue', key: `slap:${e.i}:${Math.floor(e.t)}`, what: 'look', s: 0.12, at: h.slice(0, 3).map((v) => Math.round(v * 100) / 100) }); } }
      const q = e.say && LINES[e.say[0]] ? words(e.say[0], e.say[1], { lang: o.lang() === 'en' ? 1 : 0, me: e.g, he: sexOf(idOf(e.i)) }) : ''; if (q) bubble(q, { key: e.i, i: e.i }, slap ? 'shout' : 'talk', slap ? 2.8 : 0); });
  }
  const soon = [], later2 = (t, f) => soon.push([t, f]), swings = [];
  // what he plays while somebody stands there
  o.on('done', (p) => {
    const me = o.line().me.id, got = p.got ? p.got[me] || 0 : p.who === me ? p.pay : 0, bet = p.bets ? p.bets.filter((b) => b.who === me).reduce((s, b) => s + b.n, 0) : p.who === me ? p.bet : 0; if (p.folk || !bet || p.spot !== o.seated()) return; if (got >= bet * MOOCH.BIG * 0.6) bigAt = T;
    if (!V) return; V.net += got - (p.bets ? bet : p.cost || 0); if (o.free() || V.was) V.bonus += got; const big = got >= bet * MOOCH.BIG || (!o.free() && V.bonus >= bet * MOOCH.BIG); V.was = o.free(); if (!o.free()) V.bonus = 0;
    if (big && !V.done) { if (V.phase === 'open') rich(); else V.big = true; return; } if (V.phase !== 'open' || V.done || o.free()) return;
    if (V.net <= -MOOCH.BROKE * bet || o.money() < bet) { quit(); return; }
    if (V.kind === 'sup' && V.t > V.talk) { const x = got / bet; if (Math.random() < (x >= 1 ? 0.85 : 0.5)) { V.talk = V.t + span(MOOCH.GAP); speak(x >= 1 ? 'won' : 'lost', { act: x >= 5 ? 'cheer' : x >= 1 ? 'talk' : Math.random() < 0.5 ? 'groan' : 'shrug', s: 1.8 }); } }
  });
  function visit(dt) {
    const p = S().L[V.i], B = by.get(V.i); if (V.t > 2.5 && (!B || B.who !== o.line().me.id)) { V = null; over = false; tag.hide(); return; }   // (the keeper said no: somebody else has him)
    const held = V.phase === 'open' && o.free(); if (held) { V.held += dt; if (V.held > MOOCH.HOLD) { quit(); return; } } else V.t += dt;   // (in a bonus he is quiet, and waits)
    if (V.phase === 'walk') { if (p.st === 'by') { if (V.by === undefined) V.by = V.t; if (V.t > V.by + 0.5 && !o.free()) open(); } else if (V.t > MOOCH.COME || (V.t > 2.5 && !p.mo)) { quit(); return; } }
    else if (!p.mo) { V = null; over = false; tag.hide(); save(); return; }   // (something has frightened him away)
    if (o.seated() !== V.spot || Math.hypot(o.me.x - V.x, o.me.z - V.z) > MOOCH.AWAY) { quit(V.phase === 'open' && !V.done ? 'left' : ''); return; }
    if (!held) { const go = V.seq.filter((q) => q[0] <= V.t); if (go.length) { V.seq = V.seq.filter((q) => q[0] > V.t); for (const [, f] of go) if (V) f(); } }
  }

  // ---- what everybody sees: who is beside whom, what is said, the cigarette
  const by = new Map(), bubs = new Set(), spare = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false })); spare.visible = false; o.scene.add(spare);   // (there from the start, so that its shader is made in the dark)
  function bubble(text, where, loud, life) { for (const b of bubs) if (b.key === where.key) drop(b); const s = new THREE.Sprite(spare.material.clone()); s.renderOrder = 30; s.visible = false; o.scene.add(s); bubs.add({ key: where.key, where, text, loud, s, t: 0, life: life || Math.max(2.6, 1.7 + text.length * 0.075), side: 0, tex: null }); }
  const drop = (b) => { b.s.removeFromParent(); if (b.tex) b.tex.dispose(); b.s.material.dispose(); bubs.delete(b); };
  const headOf = (i) => { const e = L().P[i], b = L().B[e.b]; return [e.x, e.y + b.hc[1] * e.k, e.z, b.R * 1.12]; };
  function told(e) {
    if (!o.crowd() || !S().L[e.i]) return; if (e.do === 'out') chased(e); o.crowd().mooch(e); if (e.do === 'out') return; if (e.do === 'come') { by.set(e.i, { who: e.who, face: e.face, since: T }); return; } const q = by.get(e.i) || { who: e.who }; if (e.do === 'go') by.delete(e.i);
    if (e.told) bubble(e.told, { key: 'me' + e.who, who: e.who }, 'talk', 2.2); if (e.gave) cigs.push({ i: e.i, t: 0, mine: e.who === o.line().me.id, out: 0 });
    if (e.say && LINES[e.say[0]]) { const [key, n, arg] = e.say, g = o.keeper.games[arg], [t, h] = arg.split('|'), s = words(key, n, { lang: o.lang() === 'en' ? 1 : 0, me: e.g, he: sexOf(idOf(e.i)), x: g ? o.w(g.title) : '', t, e: h || arg }); if (!s) return; const quiet = e.do === 'go' && key !== 'supBye' && key !== 'bigBye'; bubble(s, { key: e.i, i: e.i }, quiet ? 'whisper' : key === 'big' || (key === 'won' && /!$/.test(s)) ? 'shout' : 'talk', ['cig', 'time', 'beg'].includes(key) ? 5.5 : 0); q.says = T + Math.min(2.4, 0.5 + s.length * 0.05); q.at = T; }
  }
  // his fingers and his mouth, where look.js has put them
  const P0 = new V3(), P1 = new V3(), M0 = new V3(), E = new THREE.Euler(0, 0, 0, 'YXZ'), fwd = new V3();
  const from = (i, bone, x, y, z, out) => { const l = L(), e = l.P[i], D = l.data, k = (i * ROW + bone * 3) * 4, X = D[k] * x + D[k + 1] * y + D[k + 2] * z + D[k + 3], Y = D[k + 4] * x + D[k + 5] * y + D[k + 6] * z + D[k + 7], Z = D[k + 8] * x + D[k + 9] * y + D[k + 10] * z + D[k + 11], c = Math.cos(e.yaw) * e.k * e.w, s = Math.sin(e.yaw) * e.k * e.w; return out.set(e.x + X * c + Z * s, e.y + Y * e.k, e.z - X * s + Z * c); };
  const fingers = (i, out) => from(i, 6, ...tipOf(L().B[L().P[i].b]), out), mouth = (i, out) => { const b = L().B[L().P[i].b].lips; return from(i, 2, b[0], b[1], b[2] + 0.03, out); };
  const cigs = [], CIG = (() => { const C = (r, h, z, c, e = 0) => { const g = new THREE.CylinderGeometry(r, r, h, 10).rotateX(Math.PI / 2).translate(0, 0, z), m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: c, emissive: e ? c : 0x000000, emissiveIntensity: e })); return m; }, G = new THREE.Group(); G.add(C(0.0062, 0.062, 0.012, 0xf6f2e8, 0.6), C(0.0064, 0.026, -0.032, 0xd08a3a, 0.45), C(0.0058, 0.006, 0.046, 0xff6a20, 1.6)); G.scale.setScalar(1.6); G.visible = false; return G; })(), pool = [0, 1, 2].map(() => { const g = CIG.clone(); o.scene.add(g); return g; }), puffs = new Puffs(o.scene);
  const hand = makeHand(shineMat(o.renderer, { gloss: 0.5 }), { pose: 'pinch', k: 0.8, sleeve: 1.6 }), H = new THREE.Group(); H.matrixAutoUpdate = false; H.add(hand.mesh); H.visible = false; o.scene.add(H);
  function smokes(dt) {
    H.visible = hand.mesh.visible = false; pool.forEach((g) => { g.visible = false; });
    for (const c of cigs.slice()) {
      c.t += dt; const e = L().P[c.i], p = S().L[c.i]; if (!e || p.st === 'gone' || c.t > GIVE.KEEPS || cigs.length > 3 || (c.fall && c.fall.done)) { cigs.splice(cigs.indexOf(c), 1); continue; } const g = pool[cigs.indexOf(c) % 3]; if (c.fall) { const q = c.fall, a = L().P[c.i]; if (!q.at) { q.at = fingers(c.i, new V3()); q.way = [Math.sin(a.yaw) * 0.6 + Math.cos(a.yaw) * q.side * 0.5, Math.cos(a.yaw) * 0.6 - Math.sin(a.yaw) * q.side * 0.5]; q.y = a.y + 0.02; } q.v -= 9.8 * dt; q.at.x += q.way[0] * dt; q.at.z += q.way[1] * dt; q.at.y += q.v * dt; if (q.at.y < q.y) { q.at.y = q.y; q.v = 0; q.way = [0, 0]; if ((q.lies = (q.lies || 0) + dt) > 4) q.done = true; } else g.rotation.x += dt * 14; g.position.copy(q.at); g.visible = true; continue; }   // (knocked out of his fingers)
      if (e.size > 1 || !e.shown || e.gone > 0.5) continue;
      fingers(c.i, P1); mouth(c.i, M0); let see = true, at = 0; { const near = at = p.act === 'smoke' ? ease(1 - (P1.distanceTo(M0) - 0.07) / 0.12) : 0; if (near > 0) { fwd.set(Math.sin(e.yaw), 0, Math.cos(e.yaw)); M0.addScaledVector(fwd, 0.045); P1.lerp(M0, near); } g.rotation.copy(E.set(-0.9 + 0.78 * near, e.yaw + 0.7 * (1 - near), 0)); }   // (between his lips it points away from him, in his hand up and aside)
      if (c.mine && c.t < GIVE.END) { // his own arm: from under the picture towards the other one's hand, and back
        const u = c.t < GIVE.PASS ? ease(c.t / GIVE.REACH) : 1 - ease((c.t - GIVE.PASS - 0.1) / (GIVE.END - GIVE.PASS - 0.1)); const hd = headOf(c.i); o.cam.worldToLocal(P0.set((P1.x + hd[0]) / 2, Math.max(P1.y, hd[1] - 0.6), (P1.z + hd[2]) / 2)); const d = P0.length() || 1, far = clamp(d - 0.35, 0.55, 1.5), side = Math.sign(P0.x) || 1, z1 = Math.min(-0.45, P0.z / d * far), tv = Math.tan(o.cam.fov * Math.PI / 360) * -z1, x1 = clamp(P0.x / d * far, -0.8 * tv * o.cam.aspect, 0.8 * tv * o.cam.aspect), y1 = clamp(P0.y / d * far, -0.74 * tv, 0.5 * tv),   /* (up where he sees it himself) */ r0 = [side * 0.16, -0.8, 0.05]; P0.set(r0[0] + (x1 - r0[0]) * u, r0[1] + (y1 - r0[1]) * u, -0.35 + (z1 + 0.35) * u);
        const way = [r0[0] - P0.x, r0[1] - 0.25 - P0.y, r0[2] + 0.3 - P0.z], l = Math.hypot(...way) || 1; hand.over(P0, way.map((v) => v / l), 0, [0, -1, 0]); hand.mesh.visible = H.visible = u > 0.01; H.matrix.copy(o.cam.matrixWorld); H.matrixWorldNeedsUpdate = true; P0.y += 0.085; o.cam.localToWorld(P0);   // (it stands out of his fist)
        const k = ease((c.t - GIVE.PASS) / GIVE.OVER); P1.lerpVectors(P0, P1, k); P1.y += Math.sin(k * Math.PI) * 0.06; if (c.t < GIVE.PASS) see = u > 0.01;
      } else if (c.t < GIVE.PASS) see = false;   // (a friend's: seen when it is in his hand)
      g.position.copy(P1); g.translateZ(c.mine && c.t < GIVE.PASS ? 0.01 : 0.045 * (1 - at)); g.visible = see;   // (held by its filter)
      if (p.act === 'smoke' && c.t > 3) { const s = (L().T - (e.actT || 0) + 2.3) % 4.2; if (s < 0.5 && c.puff !== 1) { c.puff = 1; if (e.d < 12) puffs.put(mouth(c.i, M0), fwd.set(Math.sin(e.yaw), 0.1, Math.cos(e.yaw)), 9, { speed: 0.55, spread: 0.45, life: 1.7, from: 0.05, to: 0.3, alpha: 0.26, up: 0.1, over: 0.35, color: [0.8, 0.8, 0.84] }); } if (s > 1) c.puff = 0; }
    }
    puffs.update(dt, o.renderer.domElement ? o.renderer.domElement.height : 720, o.cam.fov);
  }
  // my own hand in his face: up from under the picture on his side, back, and through when he gets it
  const palm = makeHand(shineMat(o.renderer, { gloss: 0.5 }), { pose: 'flat', k: 0.92, sleeve: 2.6 }), HS = new THREE.Group(); HS.matrixAutoUpdate = false; HS.add(palm.mesh); HS.visible = false; o.scene.add(HS); const X1 = new V3(), Y1 = new V3(), Z1 = new V3(), C1 = new V3(), A1 = new V3();
  function slaps() {
    HS.visible = palm.mesh.visible = false; const q = swings[0]; if (!q) return; const u = clockNow() - q.hit; if (u > 0.42) { swings.shift(); return; } const h = headOf(q.i), sd = q.side, up = ease((clockNow() - q.from) / Math.max(0.16, Math.min(0.34, q.hit - q.from - 0.12))), go = clamp((u + 0.1) / 0.1, 0, 1), on = clamp(u / 0.1, 0, 1) ** 0.8, down = ease((u - 0.14) / 0.24);
    o.cam.worldToLocal(C1.set(h[0], h[1] - 0.02, h[2])); const R1 = h[3], root = A1.set(sd * 0.3, -0.85, 0.12), far = Math.max(0.5, -C1.z), edge = 0.86 * (far - 0.2) * Math.tan(o.cam.fov * Math.PI / 360) * o.cam.aspect, wx = C1.x * sd + R1 + 0.46, wind = [sd * Math.max(C1.x * sd + 0.1, Math.min(edge, wx)), C1.y + 0.1 + clamp(wx - edge, 0, 0.4) * 0.6, C1.z + 0.2], hit = [C1.x + sd * (R1 + 0.03), C1.y - 0.03, C1.z + 0.06], past = [C1.x - sd * 0.44, C1.y - 0.1, C1.z + R1 + 0.1]; const P = P0;
    for (const [i, k] of [[0, 'x'], [1, 'y'], [2, 'z']]) { let v = root[k] + (wind[i] - root[k]) * up; v += (hit[i] - v) * go * go; v += (past[i] - v) * on; P[k] = v + ((i === 1 ? -1.1 : root[k]) - v) * down; }
    Z1.subVectors(P, root).normalize(); Z1.y += 0.35; Z1.normalize(); Y1.set(sd, 0.05, 0).addScaledVector(Z1, -sd * Z1.x - 0.05 * Z1.y).normalize(); X1.crossVectors(Y1, Z1); if (sd < 0) X1.negate(); palm.mesh.matrix.makeBasis(X1, Y1, Z1).setPosition(P.x - Z1.x * 0.1, P.y - Z1.y * 0.1, P.z - Z1.z * 0.1); palm.mesh.matrixWorldNeedsUpdate = true; HS.matrix.copy(o.cam.matrixWorld); HS.matrixWorldNeedsUpdate = true; HS.visible = palm.mesh.visible = true;
  }
  function bubbles(dt) {
    const f = o.cam.projectionMatrix.elements[5], as = o.cam.aspect, C = new V3();
    for (const b of [...bubs]) {
      b.t += dt; if (b.t > b.life) { drop(b); continue; } let x, y, d, r = 0.17; const me = b.where.who === o.line().me.id, friend = b.where.who && !me ? o.friends().find((q) => q.id === b.where.who) : null, own = me || (V && b.where.i === V.i) || b.where.i === lastMine;
      if (me) { x = sx * 0.35; y = -0.5; d = 1; r = 0; } else { const h = b.where.i !== undefined ? headOf(b.where.i) : friend ? [friend.x, friend.y + 1.6, friend.z, 0.17] : null; if (!h) { b.s.visible = false; continue; } C.set(h[0], h[1], h[2]).applyMatrix4(o.cam.matrixWorldInverse); d = -C.z; if (d < 0.3) { b.s.visible = false; continue; } x = C.x * f / as / d; y = C.y * f / d; r = h[3]; }
      if (Math.abs(x) > 1.15 || (!own && (d > 8 || (o.seated() && Math.abs(x) < 0.35))) || (own && o.free())) { b.s.visible = false; continue; }   // (never over what he plays; in a bonus nothing is said)
      if (!b.side) { b.side = x < 0 ? 1 : -1; b.tex = bubbleTex(b.text, b.loud, b.side); b.s.material.map = b.tex; b.s.material.needsUpdate = true; }
      const k = (own ? 1 : clamp(3.2 / d, 0.5, 1)) * (0.72 + 0.28 * Math.min(1, b.t / 0.12)), A = b.tex.userData.tip, w = b.tex.image.width * PX * k / as, h = b.tex.image.height * PX * k, R = r * f / d; let tx = x - b.side * R * 0.85 / as, ty = y + R * 0.15; const wide = (q) => [q - A[0] * w, q + (1 - A[0]) * w];
      { const [a, z] = wide(tx); if (a < -0.985 || z > 0.985 || b.up) { b.up = true; ty = y + R * 1.02; tx = b.side < 0 ? Math.min(x, 0.985 - (1 - A[0]) * w) : Math.max(x, -0.985 + A[0] * w); } } ty = Math.min(ty, 0.97 - A[1] * h);
      const X = tx + (0.5 - A[0]) * w, Y = ty + (A[1] - 0.5) * h; b.box = [X - w / 2, X + w / 2, Y - h / 2, Y + h / 2]; o.cam.localToWorld(C.set(X * as / f, Y / f, -1)); b.s.position.copy(C); b.s.scale.set(w * as / f, h / f, 1); b.s.material.opacity = Math.min(1, (b.life - b.t) / 0.18); b.s.visible = true;
    }
  }
  // ---- the mouse on him: his outline on the screen, his bubble
  const tag = (() => { const e = document.createElement('div'); e.style.cssText = 'position:fixed;left:0;top:0;transform:translate(-50%,0);font-weight:800;font-size:max(14px,1.9vh);white-space:nowrap;pointer-events:none;color:#ffeed2;text-shadow:0 2px 5px #000,0 0 2px #000;line-height:1.75;text-align:center;opacity:0;transition:opacity .15s;z-index:3'; document.body.append(e); let was = ''; return { e, hide() { e.style.opacity = 0; }, show(html, x, y) { if (html !== was) e.innerHTML = was = html; e.style.left = `${(x + 1) * 50}%`; e.style.top = `${(1 - y) * 50}%`; e.style.opacity = 1; } }; })();
  const box = (i = V.i) => { const e = L().P[i], see = lens({ at: o.cam.position.toArray(), look: o.cam.getWorldDirection(new V3()).add(o.cam.position).toArray(), fov: o.cam.fov, aspect: o.cam.aspect }), a = see(e.x, e.y + 1.85 * e.k, e.z), b = see(e.x, e.y + 0.55, e.z), w = 0.34 / Math.tan(o.cam.fov * Math.PI / 360) / o.cam.aspect / Math.max(0.4, a[2]); return a[2] > 0.3 ? [a[0] - w, a[0] + w, b[1], a[1]] : null; };
  const hit = (x, y) => { if (!V || V.phase !== 'open' || V.done || o.free()) return false; if (V.spot && o.press(x, y)) return false; const inside = (q) => q && x > q[0] && x < q[1] && y > q[2] && y < q[3]; if (inside(box())) return true; for (const b of bubs) if (b.key === V.i && inside(b.box)) return true; return false; };
  const under = (i, x, y) => { const q = box(i); return !!q && x > q[0] - 0.02 && x < q[1] + 0.02 && y > q[2] && y < q[3]; };
  const WORD = { cig: ['daj pljugu', 'give a smoke'], time: ['reci koliko je sati', 'tell the time'] };
  let lastMine = -1;
  return {
    told, answer, hit, get V() { return V; }, get left() { return keep.left; }, bubs, cigs, find, by, hand, palm, set more(v) { more = v; },
    // (the test page, a hat: somebody now, whatever the clock says)
    call(kind) { if (V) { quit('left'); return false; } return come(kind || kindOf(keep.kinds, o.here() === 'slot')); },
    move(x, y) { over = hit(x, y); return over; }, click(x, y) { return hit(x, y) && answer(); }, use: () => !o.seated() && hit(0, 0) && answer(),
    // the right button at x y of the picture: a slap, if he is there; the finger has been shown: somebody may have seen it. side(): where he is in the picture, for the hand that shows it
    slap(x, y) { const i = whom(MOOCH.REACHES, x, y); return i >= 0 && (out('slap', i), true); }, finger: () => out('bird', whom(MOOCH.SEES)), whom, get side() { if (!V) return 0; const b = box(); return b ? Math.sign(b[0] + b[1]) : 0; },
    frame(dt) {
      T += dt; if (!o.crowd() || !o.line().ready) return; if (V) lastMine = V.i; const spot = o.seated(), here = o.here(); if (spot !== seatWas || (!spot && Math.hypot(o.me.x - (sat && sat.x), o.me.z - (sat && sat.z)) > 0.4)) { seatWas = spot; sat = { t: T, x: o.me.x, z: o.me.z }; }
      if (V) visit(dt); else if (here) { keep.left -= dt * weigh(here, more); if (keep.left <= 0 && T > tryAt && T - sat.t > (spot ? MOOCH.SAT : MOOCH.STILL) && T - bigAt > 9 && o.calm()) { tryAt = T + 4; come(kindOf(keep.kinds, here === 'slot')); } if (T - savedAt > 20) save(); }
      // who stands beside a player looks at him (on that player's own page: into his eyes); who cheers looks at the machine between two words
      const look = L(); look.talk.clear(); for (const [i, q] of by) { const p = S().L[i]; if (p.st !== 'by') { if (p.st !== 'back' && p.st !== 'come' && T - q.since > 1.5) by.delete(i); continue; } const own = q.who === o.line().me.id, f = own ? { x: o.cam.position.x, z: o.cam.position.z } : o.friends().find((r) => r.id === q.who) || { x: q.face[0], z: q.face[1] }, m = own && V && V.kind === 'sup' && V.spot && !((q.says || 0) > T - 0.8) ? o.spots[V.spot].at : null; look.talk.set(i, { x: m ? m[0] : f.x, z: m ? m[2] : f.z, until: (q.says || 0) - T + look.T }); }
      if (V && V.phase === 'open') { const b = box(); if (b) { sx = Math.sign(b[0] + b[1]); sz = b[2]; } if (!spot) over = hit(0, 0); const w = V.wants && WORD[V.wants], news = o.store.get('moochslap', 0) < 1 && V.t < V.by + 9; if (b && !o.free() && (over || news || (w && o.store.get('moochknown', 0) < 2))) tag.show([w ? `<span class="cap">${spot ? o.w(['KLIK', 'CLICK']) : 'E'}</span> ${o.w(w)}` : '', over || news ? `<span class="cap">${o.w(['DESNI KLIK', 'RIGHT CLICK'])}</span> ${o.w(['šamar', 'slap'])}` : '', over || news ? `<span class="cap">${o.shift() ? 'SHIFT 1' : '1'}</span> ${o.w(['prst', 'the finger'])}` : ''].filter(Boolean).join('<br>'), clamp((b[0] + b[1]) / 2, -0.84, 0.84), Math.max(-0.74, b[2] + (b[3] - b[2]) * 0.32)); else tag.hide(); } else tag.hide();
      for (let k = soon.length - 1; k >= 0; k--) if (clockNow() >= soon[k][0]) soon.splice(k, 1)[0][1](); smokes(dt); slaps(); bubbles(dt);
    },
  };
}
