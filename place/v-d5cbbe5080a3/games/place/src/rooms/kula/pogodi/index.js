// OUR OWN GEOGUESSR put together, for one page: what the shared game (rule.js) means for what this page shows and for his hands. The rest of the room asks it a few things in every picture (build.js) and his hands go through `wall` (it stands before hands.js).
// When nobody plays the same globe takes them places: lean over it, click, and everybody in the room stands where the nearest photo was taken (`visit`; the state's `see`, V here).
// Two ways to be in it: he LOOKS at the place (the mouse is his eyes, he may walk), or he LEANS over the globe (E, the wheel, or a click on it; the mouse goes over the map). His body stays where it stands; only his eyes go. Each keeps where it was, so that he can flick between them.
import * as THREE from 'three';
import { GLOBE, BOX, WATER } from '../index.js';
import { PLAY, at, until, clock, score, table, pick } from './rule.js';
import { Places, Marks } from './list.js';
import { ask, reachOf, townOf } from './near.js';
import * as mly from './mly.js';
import { LOOK, over, tall, zFor, mapZoom, move, spotAt, face, slerp, between, apart } from './aim.js';
import { createPhotos, createShell, cut, edge, PHOTO, FROM, TO } from './photo.js';
import { createAtlas, countryName, townName } from './atlas.js';
import { createHud, dist } from './hud.js';
import { drops } from '../shell.js';
import { save } from '../../../save.js';
import { CAST_BY_ID } from '../../../../../mau-mau/src/view/cast.js';
import { customOf } from '../../../../../mau-mau/src/view/custom.js';
import { t as word, lang } from '../../../words.js';
const PI = Math.PI, clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), mix = (a, b, k) => a + (b - a) * k, sm = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); }, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const LIST = new URL('../../../../data/places/list/index.json', import.meta.url), R = GLOBE.r, C = [0, GLOBE.y, 0];
const LICENCE = { 'CC-BY-SA-4.0': 'CC BY-SA 4.0', 'CC0-1.0': 'CC0', 'etalab-2.0': 'Licence Ouverte 2.0' };
// the list, once for the page: here as soon as its first piece is; the others behind it (D.whole)
let D = null, asked = null; const json = (u) => fetch(u).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); });
export const loadList = () => asked || (asked = json(LIST).then(async (I) => { const L = new Places(I, (f) => json(new URL(f, LIST))); L.heard.push(() => carry(L)); if (!(await L.load(0))) throw new Error('no first piece'); D = L; L.whole = L.rest(() => new Promise((ok) => setTimeout(ok, 60))); return L; }).catch((e) => { asked = null; console.warn('pogodi: the list', e); return null; }));
// what he has seen. Kept on 28 Dec as six signs of each photo's id: turned into marks as the pieces come
let mine = null; const marks = () => { if (!mine) { const g = save.get('geo'); mine = new Marks(D && g.era === D.era ? g.marks : ''); } return mine; }, keepMarks = (more = {}) => save.set({ geo: { ...save.get('geo'), marks: String(marks()), era: D ? D.era : '', ...more } });
function carry(L) { const g = save.get('geo'); if (!g.seen) return; const S = new Set(g.seen.match(/.{6}/g)), was = D; D = L; const m = marks(); for (let i = 0; i < L.n; i++) if (L.h[i] && S.has(L.id(i + 1).slice(0, 6))) m.add(i + 1); keepMarks(L.all ? { seen: '' } : {}); D = was; }

export function createGame({ kit, G: room, earth, he, snd, plainQ }) {
  const origin = room.position, gl = () => kit.gl(), door = () => kit.door(), me = () => door().me, now = () => door().now(), act = (m) => door().act(`${kit.room.id}/pogodi`, m), low = () => save.get('settings').quality === 'low';
  const photos = createPhotos({ renderer: gl().renderer, wide: () => PHOTO.SHARP[low() ? 0 : 1] }), shell = createShell({ drops, earth: earth.u }), atlas = createAtlas({ earth, R, breath: kit.breath }); room.add(shell.m, shell.spots); let hud = null;
  let T = 0, G = null, V = null, vAt = -99, pend = null, ver = 0, lastRaw = null, lastVer = -1, due = 0, had = null, dropped = new Set(), tries = 0, line = -99, held = 0, n = -1, cov = 0, shown = null, old = null, neu = 1, seenNow = '', told = new Set(), dirty = null, want = false, inT = 0, outT = 0, watched = new Map(), motion = 0, endedAt = -1, tips = 0, copied = 0;
  // this window's own key: whoever drops out and comes back is known by it (rule.js `in`)
  let KEY = ''; try { KEY = sessionStorage.getItem('game-review/place/pogodi') || ''; if (!KEY) sessionStorage.setItem('game-review/place/pogodi', (KEY = Math.random().toString(36).slice(2, 14))); } catch { KEY = Math.random().toString(36).slice(2, 14); }
  // his eyes: k how far over to the globe; on where they are going; aim the spot in the middle of it; z the nearness it is on its way to
  const L = { k: 0, on: false, peek: false, aim: { lat: 20, lon: 0, z: 0 }, z: 0, u: [0, 0, 1], yaw: 0, pitch: 0, q0: null, p: 1, q: null, back: 0, down: false, moved: 0, glide: null, free: false }, me_ = { x: 0, y: 0, z: 0 };
  const row = (no) => (D && D.need(no) ? D.row(no) : null), where = (no) => (D && D.need(no) ? D.where(no) : null), round = () => G && G.R[G.R.length - 1], mine = () => { const m = me(); return G && m && G.L.find((p) => p.id === m.id); };
  const live = () => !!G && !G.over, up = () => cov > 0.5, may = () => { const r = round(), p = mine(); return live() && !!r.t && !r.end && !!p && !p.out && p.from <= G.R.length - 1 && !r.lock[p.id] && now() > r.t; }, results = () => !!G && !!G.over && now() < G.over + PLAY.END;
  const colourOf = (person) => { const c = CAST_BY_ID[person] || CAST_BY_ID[customOf(person)?.base]; return (c && c.color) || '#ffc040'; };
  const inRoom = (id) => { const m = me(); if (m && id === m.id) return true; const o = door().people.has(id) && door().at(id, 0); return !!o && Math.hypot(o.x - origin.x, o.z - origin.z) < 7.6; };
  const notes = () => save.get('geo');

  // --- begin: everybody in the room is in it
  const rounds = () => notes().rounds, howMany = (d) => save.set({ geo: { ...notes(), rounds: clamp(rounds() + d, 1, PLAY.MOST) } });
  function start() {
    if (live() || want) return; want = true; loadList().then((d) => { if (!want || live()) { want = false; return; } if (!d) { want = false; return hudOf().say(word('g_nolist')); } const others = [...door().people.values()].filter((p) => !p.away && p.id !== me().id && inRoom(p.id)).length; had = { t: now(), others, got: new Set(), S: new Marks(), B: new Set(), x: false, asks: probing(d) }; answered(null, mineSeen()); if (others) act({ k: 'ask' }); else begin(); });
  }
  // what I have seen, for whoever begins; what they have seen, for me: a place anybody here has been to comes only when nothing else is left
  const probing = (d) => { for (let i = 0; i < d.n; i += 7) if (d.theirs(i + 1)) return mly.probe(mly.numberOf(d.id(i + 1))); return true; };   // (do Mapillary's photos come here? One question a visit)
  const mineSeen = () => ({ era: D.era, ...(mly.ok() ? {} : { x: 1 }), s: String(marks()), b: notes().bad.filter((id) => id[0] === '#').map((id) => +id.slice(1)) });
  function answered(id, m) { if (!had || !D) return; if (id) had.got.add(id); if (m.x) had.x = true; if (m.era !== D.era) return; had.S.with(new Marks(m.s)); for (const no of Array.isArray(m.b) ? m.b : []) had.B.add(no); }
  async function begin() {
    const h = had; had = null; await Promise.race([h.asks, new Promise((r) => setTimeout(r, 1500))]); const out = h.x || !mly.ok(), theirs = (no) => D.theirs(no); /* (Mapillary's photos don't come to somebody here: none of them in this game) */ const enough = () => { let n = 0; for (let i = 0; i < D.n && n < rounds() * 8; i++) if (D.h[i] && !h.S.has(i + 1) && !(out && theirs(i + 1))) n++; return n >= rounds() * 8; }; if (!enough()) await D.whole;   // (the first piece is seen through: the others first)
    want = false; if (live()) return; const old = new Set(notes().bad.filter((id) => id[0] !== '#')), badOnes = (no) => h.B.has(no) || (out && theirs(no)) || (old.size > 0 && old.has(D.id(no))), P = pick(D, rounds(), { seen: (no) => h.S.has(no), bad: badOnes, spare: (no) => !theirs(no) }); if (!P) return;
    const L0 = []; for (const p of door().people.values()) if (!p.away && inRoom(p.id)) L0.push({ id: p.id, n: p.name, c: colourOf(p.person) }); act({ k: 'start', ...P, L: L0 });
  }
  // an act has come (build.js `on`): the state may be another now; and what isn't kept in it
  function heard(m, who) { const my = me(); ver++; if (!my) return; if (m.k === 'ask' && who !== my.id && inRoom(my.id)) loadList().then((d) => { if (d) Promise.race([probing(d), new Promise((r) => setTimeout(r, 700))]).then(() => act({ k: 'had', ...mineSeen() })); }); if (m.k === 'had' && who !== my.id) answered(who, m); }

  // --- a click on the globe when nobody plays: a few questions (near.js), the nearest photo, for everybody in the room
  function visit(lat, lon) {
    if (pend) pend.stop.abort(); const reach = reachOf(tall(L.aim.z) / innerHeight / R * 6371), q = (pend = { lat, lon, t: T, stop: new AbortController() }), none = () => { pend = null; hudOf().show(true); hudOf().say(word('g_nophoto')); }; snd.pin(); Promise.all([atlas.load(), loadList()]).then(async () => {
      if (pend !== q) return; const raw = atlas.raw, bad = new Set(notes().bad), a = raw && (await ask(lat, lon, { reach, dots: raw.dots, dotsM: raw.dotsM, own: D, not: (id) => bad.has(id) || dropped.has(id) || (mly.isTheirs(id) && !mly.ok()), signal: q.stop.signal })); if (pend !== q) return; if (live()) { pend = null; return; } if (!a) return none();
      const t = a.town ? { n: a.town[0], c: a.land, km: a.town[1] } : townOf(raw.names, raw.lines, a.lat, a.lon) || { n: '', c: '', km: 0 }, f = townOf(raw.names, raw.lines, lat, lon, 60); pend = null; act({ k: 'go', id: a.id, soft: a.soft, sharp: a.sharp, w: a.w || 0, lat: a.lat, lon: a.lon, from: [+lat.toFixed(4), +lon.toFixed(4)], n: t.n, c: t.c, near: Math.round(t.km), f: f ? f.n : '', km: +a.km.toFixed(a.km < 10 ? 1 : 0), there: a.there, author: a.author, date: a.date, licence: a.licence }); }).catch(() => { if (pend === q) none(); });
  }
  // somebody has gone somewhere, or back: who leans over the globe himself sees it turn to where the photo really is
  function visiting() {
    const s = live() ? null : kit.state().see || null, m = me(); if ((s && s.t) !== (V && V.t)) { if (s) { hudOf(); loadList(); atlas.load(); line = T; if (L.on && L.k > 0.3 && m && s.who === m.id && !s.there) { const w = apart(s.from, [s.lat, s.lon]), far = w > 1.6; L.glide = { t: T, a: [L.aim.lat, L.aim.lon], b: far ? [s.lat, s.lon] : between(s.from, [s.lat, s.lon], 0.6), z0: L.aim.z, z1: far ? 0 : zFor(clamp(R * w * 2.4, 0.2, tall(0))) }; } atlas.way(!s.there ? [{ lat: s.from[0], lon: s.from[1], c: '#ffc35a' }] : null, [s.lat, s.lon]); } else { atlas.way(null); if (L.glide && L.glide.t != null) L.glide = null; } V = s; }
    if (!V) return; const v0 = V, e = photos.get(v0.id); if (!e) photos.soft(v0.id, v0.soft, 12000).then((ok) => { if (ok) { if (V === v0) tries = 0; return; } dropped.add(v0.id); if (V !== v0 || !me() || v0.who !== me().id) return; if (++tries < 4) visit(v0.from[0], v0.from[1]); else { tries = 0; hudOf().say(word('g_nophoto')); act({ k: 'home' }); } }); else if (e.soft) photos.sharp(v0.id, v0.sharp, v0.w); photos.keep([shown, old, v0.id].filter(Boolean));
  }
  const hudOf = () => hud || (hud = createHud());
  function bad() { const r = round(), id = (live() && r && r.t ? r.p : V ? V.id : shown) || null; if (!id) return false; const g = notes(), at = typeof id === 'number' ? '#' + id : id, has = g.bad.includes(at); save.set({ geo: { ...g, bad: has ? g.bad.filter((q) => q !== at) : [...g.bad, at] } }); hudOf().show(true); hudOf().say(word(has ? 'g_good' : 'g_badnow')); return true; }
  function copyBad() { const B = notes().bad; if (!B.length) return false; const s = 'Loše slike (pogodi gde smo):\n' + B.map((id) => { const p = id[0] === '#' ? row(+id.slice(1)) : null; return p ? `${p.id} ${p.land} ${p.soft}` : id; }).join('\n'), ok = () => { copied = T; hudOf().show(true); hudOf().say(word('g_copied', { n: B.length })); }; try { navigator.clipboard.writeText(s).then(ok, () => { console.log(s); }); } catch { console.log(s); } return true; }

  // --- leaning in, looking up
  function lean(on) {
    if (on === L.on) return; const m = gl().cam.position; L.on = on; L.down = false;
    if (on) { if (L.k < 0.02) { const x = m.x - origin.x, y = m.y - origin.y - C[1], z = m.z - origin.z, h = Math.hypot(x, z) || 1, e = clamp(Math.atan2(y, h), -0.12, 0.42); L.u = [x / h * Math.cos(e), Math.sin(e), z / h * Math.cos(e)]; } if (!live() && !V && L.k < 0.02) { L.aimed = false; L.z = L.aim.z = 0; L.hit = he.place(); } L.q0 = (L.q && L.back >= 1 ? L.q : plainQ()).slice(); L.p = 0; L.turnTo = Math.atan2(-L.u[0], -L.u[2]); L.took = true; tips = Math.max(tips, 1); }
    else L.gave = true;
  }
  const pinMine = (p) => { const r = round(); act({ k: 'pin', p: r.p, lat: +p.lat.toFixed(4), lon: +p.lon.toFixed(4) }); snd.pin(); tips = Math.max(tips, 2); };

  // --- one picture. base: { k: the curtains 0..1, s: the lever }
  function frame(dt, base) {
    T += dt; const raw = kit.state().geo || null, t = now(), m = me(); if (raw !== lastRaw || ver !== lastVer || t >= due || (G && G.over)) { G = at(raw, t); lastRaw = raw; lastVer = ver; due = G ? until(G) : Infinity; } motion = 0; const B = m && kit.body(m.id), b = B && B.b; if (b) { me_.x = b.x - origin.x; me_.y = b.y - origin.y; me_.z = b.z - origin.z; }
    if (G && (G.over ? t > G.over + PLAY.END : false)) G = null;
    if (G && G.n !== n && !G.over) { n = G.n; told = new Set(); pend = null; watched.clear(); L.k = 0; L.on = L.free = false; L.z = L.aim.z = 0; L.aimed = false; L.glide = null; endedAt = -1; want = false; loadList(); atlas.load(); hudOf(); }
    if (!G) n = raw ? n : -1;
    if (live()) keeping(dt, t); if (had && (had.got.size >= had.others || t > had.t + PLAY.ASK)) begin(); visiting();
    // which photo stands round him
    const r = live() ? round() : null, id = r ? (r.t && t >= r.t ? r.p : null) : V ? V.id : null, his = !!V && !!m && V.who === m.id, e = id && !(V && L.on && L.glide) ? photos.get(id) : null, ready = !!e && !!e.soft, alone = kit.live(kit.room.id)?.alone?.on, open = ready && !alone && base.s < 0.03;
    if (open && id !== shown && neu >= 1) { old = cov > 0.02 ? shown : null; shown = id; neu = old ? 0 : 1; if (r) { seen(id); lean(false); L.z = 0; L.free = false; L.glide = null; } else { vAt = T; if (his && L.on) { /* (he has come close to click: his eyes come up looking away from the Earth, out into the place) */ if (Math.abs(wrap(L.yaw - L.turnTo)) < 1.1) { L.yaw = wrap(L.turnTo + PI); L.pitch = 0; L.slow = 0.9; } lean(false); } } }   /* (who leans over the globe himself while somebody else clicks stays there) */
    const wantUp = (live() || !!V) && !alone && (open || (cov > 0 && !!shown)); const was = cov, w1 = neu; cov = clamp(cov + (wantUp ? dt : -dt) / PLAY.OPEN); neu = Math.min(1, neu + dt / PLAY.OPEN); motion = (Math.abs(cov - was) + (neu - w1)) / Math.max(dt, 1e-3) * 0.22; if (neu >= 1) old = null; if (cov <= 0) { shown = null; if (!live() && !V) photos.keep([]); }
    const way = (k) => { const s = 2 * k - 1; return mix(FROM, TO, 0.5 + 0.5 * s * (0.42 + 0.58 * s * s)); };   /* (quick where nobody looks, slow past the horizon) */ edge.zCov.value = cov >= 1 ? 9 : way(cov); edge.zGo.value = cov > 0 ? 1 : 0; shell.u.uNew.value = neu >= 1 ? 9 : way(neu); shell.m.visible = cov > 0; shell.set(old && photos.get(old), shown && photos.get(shown)); shell.u.uT.value = T % 3600; shell.u.uFoot.value = Math.max(me_.y, WATER);
    { const F = []; if (cov > 0) for (const p of door().people.values()) { if (m && p.id === m.id) continue; const q = kit.body(p.id), Q = q && q.b; if (Q && Math.hypot(Q.x - origin.x, Q.z - origin.z) < 7.6) F.push({ x: Q.x - origin.x, y: Q.y - origin.y, z: Q.z - origin.z }); } shell.feet(F); shell.spots.visible = F.length > 0; }
    photos.frame(dt);
    // his eyes over the globe
    if (L.on && !live() && base.s > 0.03) lean(false); const on = L.on && !L.peek; L.k = clamp(L.k + (on ? dt / LOOK.IN : -dt / (L.slow || LOOK.OUT))); if (on || !L.k) L.slow = 0; if (on) L.p = Math.min(1, L.p + dt / LOOK.IN);
    answer(dt, t); if (L.glide && L.glide.t != null) { const g = L.glide, k = sm(0, 1.1, T - g.t), p = between(g.a, g.b, k); L.aim.lat = clamp(p[0], -LOOK.LAT, LOOK.LAT); L.aim.lon = p[1]; L.z = L.aim.z = clamp(mix(g.z0, g.z1, sm(0, 0.8, k))); if (T - g.t > 2) L.glide = null; } L.aim.z += (L.z - L.aim.z) * (1 - Math.exp(-dt * 13)); if (Math.abs(L.z - L.aim.z) < 1e-4) L.aim.z = L.z;
    if (on && L.q0) { L.q = slerp(L.q0, face(L.aim.lat, L.aim.lon, L.u), sm(0, 1, L.p)); L.back = 1; } else if (!live() && !V && cov < 0.4 && L.q) { L.back = Math.max(0, L.back - dt / 3); if (!L.back) L.q = null; }
    pins(t); screen(dt, t);
    return { cov, home: live() || !!V, day: Math.max(sm(0.15, 0.6, cov), sm(0.2, 1, L.k)), motion };
  }
  // the globe's turn while they play: his own. q: how it would lie by itself
  const turn = (q) => (L.q ? (L.back >= 1 ? L.q : slerp(q, L.q, sm(0, 1, L.back))) : q);

  // photos fetched ahead, what failed or was seen before is said, who is gone is said
  function keeping(dt, t) {
    const i = G.R.length - 1, p = mine(), m = me(); if (!D || !m) return;
    if (p && !p.out) for (const j of [i, i + 1]) { const id = G.P[j]; if (id && (id > D.n || (D.need(id) && !D.row(id))) && !told.has('f' + id)) { told.add('f' + id); act({ k: 'swap', p: id }); } }   // (a list newer than this page's)
    const cur = G.P[i], next = G.P[i + 1], get = (id, wait) => { const q = row(id); if (!q || photos.get(id)) return; photos.soft(id, q.soft, wait).then((ok) => { if (ok) { if (!told.has('r' + id)) { told.add('r' + id); act({ k: 'ready', p: id, u: KEY }); } } else if (!told.has('f' + id) && G && G.P.includes(id)) { told.add('f' + id); act({ k: 'swap', p: id, ...(D.theirs(id) && !mly.ok() ? { m: 1 } : {}) }); } }); };
    get(cur, PHOTO.SOFT_WAIT); const e = photos.get(cur); if (e && e.soft && row(cur)) { photos.sharp(cur, row(cur).sharp); if (next) get(next); const f = next && photos.get(next); if (f && f.soft && (e.state === 'sharp' || (G.R[i].t && t > G.R[i].t + 25))) row(next) && photos.sharp(next, row(next).sharp); } photos.keep([shown, old, cur, next].filter(Boolean));
    // somebody who came in while they play is in it from the next place on
    if ((!p || p.out) && (inT += dt) > 0.6) { inT = -4; act({ k: 'in', n: door().people.get(m.id)?.name || '', c: colourOf(m.person), u: KEY }); } if (p && !p.out) inT = 0;
    if ((outT -= dt) > 0) return; outT = 1; const here = G.L.filter((q) => !q.out && inRoom(q.id)); if (!here.length || here[0].id !== m.id) return; for (const q of G.L) { if (q.out) continue; const c = inRoom(q.id) ? 0 : (watched.get(q.id) || 0) + 1; watched.set(q.id, c); if (c >= 3) { watched.set(q.id, 0); act({ k: 'out', id: q.id }); } }
  }
  function seen(id) { if (seenNow === id) return; seenNow = id; if (!marks().has(id)) { marks().add(id); keepMarks(); } }

  // --- the answer: the Earth turns till the spot is before them, then the ways run
  function answer(dt, t) {
    const r = round(); if (!live() || !r || !r.end || !D) { if (endedAt >= 0) { endedAt = -1; if (!V) atlas.way(null); L.glide = null; } return; }
    const i = G.R.length - 1, to = where(r.p), a = t - r.end; if (!to) return;
    if (endedAt !== i) { endedAt = i; L.peek = false; const S = score(G, i, where), m = me(), my = (S.find((p) => m && p.id === m.id && p.pin) || S.find((p) => p.pin) || {}).pin; atlas.way(S.filter((p) => p.pin).map((p) => ({ lat: p.pin[0], lon: p.pin[1], c: p.c })), to); const w = my ? apart(my, to) : 0, far = w > 1.6, mid = my ? between(to, my, far ? 0.16 : 0.36) : to;
      if (cov > 0.02) { if (!L.on) { if (!L.aimed) { L.aim.lat = to[0]; L.aim.lon = to[1]; L.aim.z = L.z = 0; L.aimed = true; } lean(true); } L.free = false; L.glide = { a: [L.aim.lat, L.aim.lon], b: mid, z0: L.aim.z, z1: far || !my ? (my ? 0 : zFor(0.8)) : zFor(clamp(R * w * 0.62 * 3.0, 0.16, tall(0))) }; } snd.answer && a < 1 && snd.answer(); }
    if (L.glide && !L.free) { const k = sm(0.05, 1.5, a), g = L.glide, p = between(g.a, g.b, k); L.aim.lat = clamp(p[0], -LOOK.LAT, LOOK.LAT); L.aim.lon = p[1]; const arch = apart(g.a, g.b) > 0.25 ? 4 * k * (1 - k) * Math.min(g.z0, g.z1, 0.5) * 0.8 : 0; L.z = L.aim.z = clamp(mix(g.z0, g.z1, k) - arch); if (a > 1.6) L.glide = null; }
  }
  const px = () => { const z = L.aim.z, near = tall(z) / innerHeight; return mix(0.0021, near, sm(0, 1, L.k)); };   // (m of ground a pixel is; from where he stands some two millimetres)
  function pins(t) {
    const P = [], r = round(), m = me(); if (!live()) { if (pend) P.push({ lat: pend.lat, lon: pend.lon, c: '#ffc35a', drop: 0.12 * Math.min(1, px() / 0.001) * Math.abs(Math.sin((T - pend.t) * 5)) }); atlas.stick(P, px(), L.k > 0.3); atlas.grow(V ? Math.max(0.21, sm(0.3, 1.2, T - line)) : 0, T, V ? [V.lat, V.lon] : null, px() * 0.55); return; } if (live() && r && r.t && cov > 0.02) { const done = r.end ? t - r.end : -1; let j = 0; for (const p of G.L) { const q = r.pins[p.id]; if (!q) continue; if (m && p.id === m.id) P.push({ lat: q[0], lon: q[1], c: p.c, big: r.lock[p.id] || done >= 0 ? 1.12 : 1 }); else if (done > 0.5 + j * 0.14) { const f = clamp((done - 0.5 - j * 0.14) / 0.32); P.push({ lat: q[0], lon: q[1], c: p.c, drop: 0.4 * (1 - f * f) * Math.min(1, px() / 0.001) }); } if (!(m && p.id === m.id)) j++; } }
    atlas.stick(P, px(), L.k > 0.3); const to = r && r.end && D ? where(r.p) : null; atlas.grow(live() && r && r.end ? sm(1.35, 2.75, t - r.end) : 0, T, live() ? to : null, px());
  }
  // --- the screen
  function screen(dt, t) {
    const on = live() || results() || !!V, r = on && !V ? round() : null; if (!hud) return; const H = hud; H.frame(dt); if (!on) { if (!(T - copied < 3 && copied)) H.show(false); H.time(null); H.place(false); H.list(false); H.by(''); return; } H.show(true); if (V) { H.time(null); H.people([]); H.turn(0, 0); H.list(false); const a = T - vAt, on = L.k > 0.5 || vAt < line ? T - line > 0.5 && T - line < 14 : a > 0.6 && a < 10, town = V.near <= 15 ? townName(V.n) : word('g_near', { n: townName(V.n), k: V.near }); H.place(on && !!V.n, V.near <= 15 ? town : countryName(V.c), `${V.near <= 15 ? countryName(V.c) : town}${!V.there ? ` · ${word(V.f ? 'g_far' : 'g_far0', { f: townName(V.f), k: dist(V.km).replace(' km', '') })}` : ''}`); by(a < 10 && L.k < 0.5 ? V : null); return; } const m = me(), i = G.R.length - 1, a = r.end ? t - r.end : -1;
    const c = live() ? clock(G, t) : null, tick = H.time(c && cov > 0.3 ? c : null); if (tick) snd.tick(tick);
    H.turn(live() ? i : G.P.length, G.P.length); H.people(live() && !r.end && G.L.length > 1 ? G.L.filter((p) => !p.out).map((p) => ({ id: p.id, n: p.n, c: p.c, full: !!r.lock[p.id], off: p.from > i || (p.idle && !r.pins[p.id]) })) : []);
    if (live() && r.end && D) { const p = row(r.p), S = score(G, i, where), sums = new Map(table(G, where).map((q) => [q.id, q.sum])), town = p && p.town ? (p.town[1] <= 15 ? townName(p.town[0]) : word('g_near', { n: townName(p.town[0]), k: Math.round(p.town[1]) })) : ''; H.place(a > 0.7, p ? countryName(p.land, p.name) : '', town); H.list(a > 1.2, S.sort((x, y) => sums.get(y.id) - sums.get(x.id)).map((q) => ({ c: q.c, n: q.n, km: q.km, pts: q.pts, sum: sums.get(q.id) })), sm(1.35, 2.75, a)); by(p); }
    else if (results() && D) { const S = table(G, where), w = S[0]; H.place(true, S.length > 1 && w ? word('g_won', { n: w.n }) : w ? `${num(w.sum)}` : '', S.length > 1 ? '' : word('g_of', { n: num(5000 * G.R.length) })); H.list(S.length > 1, S.map((q) => ({ c: q.c, n: q.n, pts: q.sum, sum: null })), 1, true); H.by(''); if (S.length <= 1) H.list(false); }
    else { H.place(false); H.list(false); H.by(''); } void m;
  }
  const credit = (p) => `${word('g_photo')}: ${String(p.author).split('@')[0]}, ${p.date}, ${LICENCE[p.licence] || p.licence}, `;
  const byOf = (p) => (mly.pageOf(p.soft) ? { name: 'Mapillary', to: p.soft } : { name: 'Panoramax', to: '' }), by = (p) => (p ? hud.by(credit(p), byOf(p)) : hud.by(''));   // (Mapillary's: their name, a link to the photo's own page)
  const num = (v) => Math.round(v).toLocaleString(lang() === 'en' ? 'en' : 'sr-Latn');

  // --- his hands: before hands.js, which has them whenever nobody plays
  const v = new THREE.Vector3(), atBox = (eye) => { if (!eye) return false; const cp = Math.cos(eye.pitch), d = [Math.sin(eye.yaw) * cp, Math.sin(eye.pitch), Math.cos(eye.yaw) * cp]; v.set(origin.x + BOX.x - eye.x, origin.y + BOX.y + 0.07 - eye.y, origin.z + BOX.z - eye.z); const l = v.length(), a = v.x * d[0] + v.y * d[1] + v.z * d[2]; return l < 2.5 && a > 0 && Math.sqrt(Math.max(0, l * l - a * a)) < 0.27; };
  const onGlobe = (eye) => { const cp = Math.cos(eye.pitch), d = [Math.sin(eye.yaw) * cp, Math.sin(eye.pitch), Math.cos(eye.yaw) * cp], o = [eye.x - origin.x, eye.y - origin.y - C[1], eye.z - origin.z], b = o[0] * d[0] + o[1] * d[1] + o[2] * d[2]; return b < 0 && b * b - (o[0] * o[0] + o[1] * o[1] + o[2] * o[2]) + R * R > 0; };
  let box = false, ballAhead = false, free0 = true; const busy = () => live() || !!V || cov > 0.02 || L.on || L.k > 0, cap = (c) => `<span class="cap">${c}</span>`, SPACE = () => (lang() === 'en' ? 'SPACE' : 'RAZMAK');
  const wall = {
    get over() { return busy() ? 'igra' : box ? 'karte' : he.over; }, get hush() { return busy(); }, get low() { return busy() || results() || box; }, get still() { return L.on || L.k > 0.5; }, get out() { return he.out; }, set out(q) { he.out = q; }, big: null, loud: () => false, get held() { return busy() ? null : he.held; },
    look(dt, w, free, clear) { free0 = !!w && !!free; if (busy()) { he.look(dt, null); box = false; ballAhead = !!w && !!free && onGlobe(w.eye); if (!free0 && !live()) return; if (!free0 && L.on) lean(false); return; } he.look(dt, w, free, clear); box = !!w && !!free && !he.over && !he.held && clear !== false && atBox(w.eye); if (w && ((!D && Math.hypot(w.x - origin.x - BOX.x, w.z - origin.z - BOX.z) < 2.6) || (!atlas.there && he.over === 'globe'))) { loadList(); atlas.load(); } },
    tip() { const r = round(); if (live()) { const p = mine(); if (r && r.end) return tips < 9 ? `${cap(SPACE())} ${word('g_next')}` : `${cap(SPACE())}`; if (!r.t || !shown) return word('g_wait'); if (p && r.lock[p.id]) return ''; if (!p || p.from > G.R.length - 1) return word('g_later'); if (L.on) return r.pins[p.id] ? `${cap(SPACE())} ${word('g_lock')}${G.R.length < 3 ? ` &nbsp; ${cap('E')} ${word('g_look')}` : ''}` : tips < 2 || G.R.length < 2 ? `${word('g_pin')} &nbsp; ${cap('E')} ${word('g_look')}` : ''; return tips < 1 || (G.R.length < 3 && t0(r) > 6) ? `${cap('E')} ${word('g_globe')}` : ''; }
      if (V || L.on) { if (pend) return word('g_seek'); return `${L.on ? `${word('g_go')} &nbsp; ${cap('E')} ${word(V ? 'g_look' : 'g_room')}` : `${cap('E')} ${word('g_globe')}`}${V ? ` &nbsp; ${cap('TAB')} ${word('g_room')}` : ''}`; } if (cov > 0.02) return ''; if (!box && he.over === 'globe' && !he.held) return `${cap('E')} ${word('g_lean')}`; if (box || (results() && !he.over)) { const B = notes().bad.length; return `${cap('E')} ${word(results() && !box ? 'g_again' : want ? 'g_wait' : 'g_start')} · ${word(rounds() === 1 ? 'g_place1' : 'g_places', { n: rounds() })}${box ? ` &nbsp; ${word('g_more')} ${cap('Q')} ${[5, 10, 20].map((n) => (n === rounds() ? `<b style="color:#ffc35a">${n}</b>` : n)).join(' ')}` : ''}${B ? ` &nbsp; ${cap('B')} ${word('g_copy', { n: B })}` : ''}`; } return he.tip(); },
    click(e) { if (live()) { if (!shown) return true; if (e === 'E') { if (L.on && round().end) L.free = true; lean(!L.on); return true; } if (L.on) { L.down = true; L.moved = 0; return true; } if (ballAhead) { lean(true); return true; } return false; } if (V || L.on) { if (e === 'E') { lean(!L.on); return true; } if (L.on) { L.down = true; L.moved = 0; return true; } if (ballAhead) { lean(true); return true; } return false; } if (cov > 0.02) return e === 'E'; if (!box && he.over === 'globe') { if (e === 'E') { lean(true); return true; } held = 0; return he.click(e); } if (box || (results() && e === 'E' && !he.over)) { start(); return true; } return he.click(e); },
    key(c) { if (live()) { const r = round(); if (c === 'KeyB') return bad(); if (c === 'Space') { if (r.end) { act({ k: 'next', p: r.p }); tips = 9; return true; } const p = mine(); if (L.on && p && r.pins[p.id] && !r.lock[p.id]) { act({ k: 'lock', p: r.p }); snd.lock(); lean(false); } return true; } if (L.on && !r.end && /^(Key[WASD]|Arrow\w+)$/.test(c)) { lean(false); return true; } if (c === 'Tab') { stop(); return true; } return false; } if (V || L.on) { if (c === 'KeyB' && V) return bad(); if (c === 'Tab') { if (L.on) lean(false); if (V) act({ k: 'home' }); return true; } if (L.on && /^(Key[WASD]|Arrow\w+)$/.test(c)) lean(false); return true; } if (box && c === 'KeyQ') { const n = [5, 10, 20].find((q) => q > rounds()) || 5; howMany(n - rounds()); return true; } if (c === 'KeyB' && (box || results())) return copyBad(); return he.key(c); },
    // the wheel: in to the globe and nearer; out, and past the whole ball back to the place
    wheel(d) { const n = clamp(d / 100, -3, 3); if (!live()) { if (V || L.on) { if (!L.on) { if (n < 0) lean(true); } else if (n > 0 && L.z <= 0.001) lean(false); else { L.glide = null; L.z = clamp(L.z - n * LOOK.NOTCH); } } else if (box) howMany(n < 0 ? 1 : -1); else if (he.over === 'globe' && n < 0) lean(true); return; } if (!shown) return; if (!L.on) { if (n < 0) lean(true); return; } if (round().end) L.free = true; if (n > 0 && L.z <= 0.001) { if (!round().end) lean(false); return; } L.z = clamp(L.z - n * LOOK.NOTCH); },
    grip(dt, mx, my, l, r) { if (!live() && !L.on) { L.peek = false; if (busy()) return false; if (he.held === 'globe') { held += Math.abs(mx) + Math.abs(my); if (!l && held <= LOOK.CLICK) { he.grip(dt, mx, my, l); lean(true); return false; } } return he.grip(dt, mx, my, l); } L.peek = L.on && !!r; if (!L.on || L.peek) { return false; }
      if (L.p < 0.35) { mx = my = 0; } if (Math.abs(mx) + Math.abs(my) > 0) { const e = live() && round().end; if (e && now() > e + 0.8) L.free = true; if (L.glide && L.glide.t != null && T - L.glide.t > 1.2) L.glide = null; if ((!e || L.free) && !(L.glide && !live())) { if (L.down) L.moved += Math.abs(mx) + Math.abs(my); if (!L.down || L.moved > LOOK.CLICK) move(L.aim, mx, my, R, innerHeight, L.down); } }
      if (L.down && !l) { if (L.moved <= LOOK.CLICK && L.k > 0.6) { if (may()) pinMine(L.aim); else if (!live()) visit(L.aim.lat, L.aim.lon); } L.down = false; } L.aimed = true; return true; },
    frame: (...a) => he.frame(...a), hide: () => he.hide(),
    // the eyes: from where he stands to over the globe. walk: which way he stands (the others see him turned to the Earth)
    eyes(dt, e, walk) {
      if (L.took) { L.took = false; if (L.k < 0.3 || L.yaw == null) { L.yaw = walk.yaw; L.pitch = walk.pitch; } if (!L.aimed) { const p = L.hit || spotOf(plainQ(), L.u); L.hit = null; L.aim.lat = clamp(p.lat, -60, 70); L.aim.lon = p.lon; L.aimed = true; } } if (L.gave) { L.gave = false; walk.yaw = L.yaw; walk.pitch = L.pitch; }
      if (L.on && !L.peek) { walk.yaw = L.turnTo; walk.pitch = -0.05; L.peeked = false; } else if (L.peek && !L.peeked) { L.peeked = true; walk.yaw = L.yaw; walk.pitch = L.pitch; } if (L.peek) { L.yaw = walk.yaw; L.pitch = walk.pitch; }
      if (L.k <= 0) return; const k = sm(0, 1, L.k), o = over(L.aim.z), d = R + o.h, x = origin.x + L.u[0] * d, y = origin.y + C[1] + L.u[1] * d, z = origin.z + L.u[2] * d, y0 = L.on && !L.peek ? L.yaw : walk.yaw, p0 = L.on && !L.peek ? L.pitch : walk.pitch;
      e.yaw = wrap(y0 + wrap(Math.atan2(-L.u[0], -L.u[2]) - y0) * k); e.pitch = mix(p0, Math.asin(-L.u[1]), k); e.x = mix(e.x, x, k); e.y = mix(e.y, y, k); e.z = mix(e.z, z, k); e.fov = 2 * Math.atan(Math.exp(mix(Math.log(Math.tan(e.fov * PI / 360)), Math.log(Math.tan(o.fov * PI / 360)), k))) * 180 / PI; e.roll = (e.roll || 0) * (1 - k);
    },
    see(cam) { he.see(cam); if (!shell.m.visible && L.k <= 0) { atlas.names(cam, 0, 0, []); return; } shell.see(gl().renderer, cam); shell.u.uEye.value.sub(origin); atlas.size(gl().renderer); shell.u.uTurn.value.copy(earth.G.quaternion); earth.G.updateMatrixWorld(); const u = v.set(...L.u).applyQuaternion(_q.copy(earth.G.quaternion).invert()), z = mapZoom(L.aim.z, R, innerHeight); atlas.look(sm(0.25, 1, L.k), z, tall(L.aim.z), [u.x, u.y, u.z], innerHeight, !live()); atlas.names(cam, sm(0.45, 1, L.k), z, hud ? hud.boxes : []); if (L.k > 0.6) ring(); },
    // after everybody has been put into the picture: whoever stands between his eyes and the globe isn't
    drawn() { if (L.k < 0.25) return; const m = me(); for (const p of door().people.values()) { if (m && p.id === m.id) continue; const w = kit.body(p.id), b = w && w.b; if (!b || !w.root) continue; const x = b.x - origin.x, z = b.z - origin.z, d = Math.hypot(x, z) || 1; if (d < R + over(L.aim.z).h + 0.6 && (x * L.u[0] + z * L.u[2]) / d > 0.25) w.root.visible = false; } },
  };
  const _q = new THREE.Quaternion(), t0 = (r) => now() - r.t, spotOf = (q, u) => { _q.set(...q).invert(); v.set(...u).applyQuaternion(_q); return { lat: Math.asin(clamp(v.y, -1, 1)) * 180 / PI, lon: Math.atan2(-v.z, v.x) * 180 / PI }; };
  // where a click would stick the pin: a thin ring in his own colour round the middle
  function ring() { const x = atlas.canvas, p = live() ? mine() : { c: '#ffc35a' }; if (!x || (live() ? !may() : !L.on)) return; const W = innerWidth / 2, H = innerHeight / 2, r = 11 * innerHeight / 1080; x.globalAlpha = 0.95; x.lineWidth = 4; x.strokeStyle = 'rgba(0,0,0,.55)'; x.beginPath(); x.arc(W, H, r, 0, 7); x.stroke(); x.lineWidth = 2; x.strokeStyle = p.c; x.beginPath(); x.arc(W, H, r, 0, 7); x.stroke(); }
  // Tab: he has enough. Alone, or if he began it, it ends for everybody; else only he is out of it (and may watch)
  function stop() { if (!live()) return; const m = me(), some = G.L.filter((p) => !p.out && inRoom(p.id)); if (some.length < 2 || (m && G.by === m.id) || !some.some((p) => p.id === G.by)) act({ k: 'close', n: G.n }); }
  const cuts = () => cut(room, [earth.G, shell.m, shell.spots]);
  return { wall, frame, turn, start, cuts, heard, away() { pend = had = null; want = false; if (L.on) lean(false); L.k = 0; L.q = null; L.back = 0; cov = 0; neu = 1; shown = old = null; edge.zGo.value = 0; shell.m.visible = shell.spots.visible = false; atlas.wipe(); if (hud) hud.show(false); photos.keep([]); told = new Set(); }, get busy() { return busy(); }, get cov() { return cov; }, get number() { return rounds(); },
    // for the tests
    get G() { return G; }, L, photos, atlas, shell, get V() { return V; }, visit, get pend() { return pend; }, load: () => Promise.all([loadList(), atlas.load()]), answerOf: (id) => row(id), get list() { return D; }, marks, get shown() { return shown; }, spotAt: (x, y) => spotAt(L.aim, x, y, R, innerHeight), bad, copyBad, get hud() { return hud; } };
}
