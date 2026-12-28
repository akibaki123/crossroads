// OUR OWN GEOGUESSR put together, for one page: what the shared game (rule.js) means for what this page shows and for his hands. The rest of the room asks it a few things in every picture (build.js) and his hands go through `wall` (it stands before hands.js).
// Two ways to be in it: he LOOKS at the place (the mouse is his eyes, he may walk), or he LEANS over the globe (E, the wheel, or a click on it; the mouse goes over the map). His body stays where it stands; only his eyes go. Each keeps where it was, so that he can flick between them.
import * as THREE from 'three';
import { GLOBE, BOX, WATER } from '../index.js';
import { PLAY, at, clock, score, table, pick } from './rule.js';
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
const PLACES = new URL('../../../../data/places/places.json', import.meta.url), TOWNS = new URL('../../../../data/places/towns.json', import.meta.url), R = GLOBE.r, C = [0, GLOBE.y, 0];
const LICENCE = { 'CC-BY-SA-4.0': 'CC BY-SA 4.0', 'CC0-1.0': 'CC0', 'etalab-2.0': 'Licence Ouverte 2.0' };
// the list, once for the page
let D = null, asked = null; export const loadList = () => asked || (asked = Promise.all([fetch(PLACES).then((r) => r.json()), fetch(TOWNS).then((r) => r.json()).catch(() => [])]).then(([list, towns]) => { const F = list.fields, col = (n) => F.indexOf(n), by = new Map(list.places.map((p, i) => [p[col('id')], { id: p[col('id')], lat: p[col('lat')], lon: p[col('lon')], land: p[col('country')], soft: p[col('small')], sharp: p[col('large')], author: p[col('author')], licence: p[col('licence')], date: p[col('date')], town: towns[i] || null }])); return (D = { list, by }); }).catch((e) => { asked = null; console.warn('pogodi: the list', e); return null; }));
export const seenOf = (g) => { const S = new Set(); for (let i = 0; i < g.seen.length; i += 6) S.add(g.seen.slice(i, i + 6)); return S; };

export function createGame({ kit, G: room, earth, he, snd, plainQ }) {
  const origin = room.position, gl = () => kit.gl(), door = () => kit.door(), me = () => door().me, now = () => door().now(), act = (m) => door().act(`${kit.room.id}/pogodi`, m), low = () => save.get('settings').quality === 'low';
  const photos = createPhotos({ renderer: gl().renderer, wide: () => PHOTO.SHARP[low() ? 0 : 1] }), shell = createShell({ drops, earth: earth.u }), atlas = createAtlas({ earth, R, breath: kit.breath }); room.add(shell.m, shell.spots); let hud = null;
  let T = 0, G = null, n = -1, before = null, cov = 0, shown = null, old = null, neu = 1, seenNow = '', told = new Set(), dirty = null, want = false, inT = 0, outT = 0, watched = new Map(), motion = 0, endedAt = -1, tips = 0, copied = 0;
  // his eyes: k how far over to the globe; on where they are going; aim the spot in the middle of it; z the nearness it is on its way to
  const L = { k: 0, on: false, peek: false, aim: { lat: 20, lon: 0, z: 0 }, z: 0, u: [0, 0, 1], yaw: 0, pitch: 0, q0: null, p: 1, q: null, back: 0, down: false, moved: 0, glide: null, free: false }, me_ = { x: 0, y: 0, z: 0 };
  const row = (id) => (D && D.by.get(id)) || null, where = (id) => { const p = row(id); return p && [p.lat, p.lon]; }, round = () => G && G.R[G.R.length - 1], mine = () => { const m = me(); return G && m && G.L.find((p) => p.id === m.id); };
  const live = () => !!G && !G.over, up = () => cov > 0.5, may = () => { const r = round(), p = mine(); return live() && !!r.t && !r.end && !!p && !p.out && p.from <= G.R.length - 1 && !r.lock[p.id] && now() > r.t; }, results = () => !!G && !!G.over && now() < G.over + PLAY.END;
  const colourOf = (person) => { const c = CAST_BY_ID[person] || CAST_BY_ID[customOf(person)?.base]; return (c && c.color) || '#ffc040'; };
  const inRoom = (id) => { const m = me(); if (m && id === m.id) return true; const o = door().people.has(id) && door().at(id, 0); return !!o && Math.hypot(o.x - origin.x, o.z - origin.z) < 7.6; };
  const notes = () => save.get('geo');

  // --- begin: everybody in the room is in it
  function start() {
    if (live()) return; want = true; loadList().then((d) => { if (!want || live()) return; want = false; if (!d) return hudOf().say(word('g_nolist')); let S = seenOf(notes()); const bad = new Set(notes().bad), not = (id) => bad.has(id) || S.has(id.slice(0, 6)); let P = pick(d.list, not); if (!P) { save.set({ geo: { ...notes(), seen: '' } }); S = new Set(); P = pick(d.list, not); } if (!P) return;
      const L0 = []; for (const p of door().people.values()) if (!p.away && inRoom(p.id)) L0.push({ id: p.id, n: p.name, c: colourOf(p.person) }); act({ k: 'start', ...P, L: L0 }); });
  }
  const hudOf = () => hud || (hud = createHud());
  function bad() { const r = round(), id = (live() && r && r.t ? r.p : shown) || null; if (!id) return false; const g = notes(), has = g.bad.includes(id); save.set({ geo: { ...g, bad: has ? g.bad.filter((q) => q !== id) : [...g.bad, id] } }); hudOf().show(true); hudOf().say(word(has ? 'g_good' : 'g_badnow')); return true; }
  function copyBad() { const B = notes().bad; if (!B.length) return false; const s = 'Loše slike (pogodi gde smo):\n' + B.map((id) => { const p = row(id); return id + (p ? ` ${p.land} ${p.soft}` : ''); }).join('\n'), ok = () => { copied = T; hudOf().show(true); hudOf().say(word('g_copied', { n: B.length })); }; try { navigator.clipboard.writeText(s).then(ok, () => { console.log(s); }); } catch { console.log(s); } return true; }

  // --- leaning in, looking up
  function lean(on) {
    if (on === L.on) return; const m = gl().cam.position; L.on = on; L.down = false;
    if (on) { if (L.k < 0.02) { const x = m.x - origin.x, y = m.y - origin.y - C[1], z = m.z - origin.z, h = Math.hypot(x, z) || 1, e = clamp(Math.atan2(y, h), -0.12, 0.42); L.u = [x / h * Math.cos(e), Math.sin(e), z / h * Math.cos(e)]; } L.q0 = (L.q || plainQ()).slice(); L.p = 0; L.turnTo = Math.atan2(-L.u[0], -L.u[2]); L.took = true; tips = Math.max(tips, 1); }
    else L.gave = true;
  }
  const pinMine = (p) => { const r = round(); act({ k: 'pin', p: r.p, lat: +p.lat.toFixed(4), lon: +p.lon.toFixed(4) }); snd.pin(); tips = Math.max(tips, 2); };

  // --- one picture. base: { k: the curtains 0..1, s: the lever }
  function frame(dt, base) {
    T += dt; const raw = kit.state().geo || null, t = now(), m = me(); G = at(raw, t); motion = 0; const B = m && kit.body(m.id), b = B && B.b; if (b) { me_.x = b.x - origin.x; me_.y = b.y - origin.y; me_.z = b.z - origin.z; }
    if (G && (G.over ? t > G.over + PLAY.END : false)) G = null;
    if (G && G.n !== n && !G.over) { n = G.n; before = seenOf(notes()); told = new Set(); L.k = 0; L.on = L.free = false; L.z = L.aim.z = 0; L.aimed = false; L.glide = null; endedAt = -1; want = false; loadList(); atlas.load(); hudOf(); }
    if (!G) n = raw ? n : -1;
    if (live()) keeping(dt, t);
    // which photo stands round him
    const r = live() ? round() : null, e = r && r.t && t >= r.t ? photos.get(r.p) : null, ready = !!e && !!e.soft, alone = kit.live(kit.room.id)?.alone?.on, open = ready && !alone && base.s < 0.03;
    if (open && r.p !== shown && neu >= 1) { old = cov > 0.02 ? shown : null; shown = r.p; neu = old ? 0 : 1; seen(r.p); lean(false); L.z = 0; L.free = false; L.glide = null; }
    const wantUp = live() && !alone && (open || (cov > 0 && !!shown)); const was = cov, w1 = neu; cov = clamp(cov + (wantUp ? dt : -dt) / PLAY.OPEN); neu = Math.min(1, neu + dt / PLAY.OPEN); motion = (Math.abs(cov - was) + (neu - w1)) / Math.max(dt, 1e-3) * 0.22; if (neu >= 1) old = null; if (cov <= 0) { shown = null; if (!live()) photos.keep([]); }
    const way = (k) => { const s = 2 * k - 1; return mix(FROM, TO, 0.5 + 0.5 * s * (0.42 + 0.58 * s * s)); };   /* (quick where nobody looks, slow past the horizon) */ edge.zCov.value = cov >= 1 ? 9 : way(cov); edge.zGo.value = cov > 0 ? 1 : 0; shell.u.uNew.value = neu >= 1 ? 9 : way(neu); shell.m.visible = cov > 0; shell.set(old && photos.get(old), shown && photos.get(shown)); shell.u.uT.value = T % 3600; shell.u.uFoot.value = Math.max(me_.y, WATER);
    { const F = []; if (cov > 0) for (const p of door().people.values()) { if (m && p.id === m.id) continue; const q = kit.body(p.id), Q = q && q.b; if (Q && Math.hypot(Q.x - origin.x, Q.z - origin.z) < 7.6) F.push({ x: Q.x - origin.x, y: Q.y - origin.y, z: Q.z - origin.z }); } shell.feet(F); shell.spots.visible = F.length > 0; }
    photos.frame(dt);
    // his eyes over the globe
    if (L.on && !live()) lean(false); const on = L.on && !L.peek; L.k = clamp(L.k + (on ? dt / LOOK.IN : -dt / LOOK.OUT)); if (on) L.p = Math.min(1, L.p + dt / LOOK.IN);
    answer(dt, t); L.aim.z += (L.z - L.aim.z) * (1 - Math.exp(-dt * 13)); if (Math.abs(L.z - L.aim.z) < 1e-4) L.aim.z = L.z;
    if (on && L.q0) { L.q = slerp(L.q0, face(L.aim.lat, L.aim.lon, L.u), sm(0, 1, L.p)); L.back = 1; } else if (!live() && cov < 0.4 && L.q) { L.back = Math.max(0, L.back - dt / 3); if (!L.back) L.q = null; }
    pins(t); screen(dt, t);
    return { cov, home: live(), day: sm(0.15, 0.6, cov), motion, game: live() || cov > 0 };
  }
  // the globe's turn while they play: his own. q: how it would lie by itself
  const turn = (q) => (L.q ? (L.back >= 1 ? L.q : slerp(q, L.q, sm(0, 1, L.back))) : q);

  // photos fetched ahead, what failed or was seen before is said, who is gone is said
  function keeping(dt, t) {
    const i = G.R.length - 1, p = mine(), m = me(); if (!D || !m) return;
    if (p && !p.out) for (let j = i; j < G.P.length; j++) { const id = G.P[j]; if (told.has('s' + id) || (j === i && G.R[i].t)) continue; const S = notes(); if (!row(id)) { told.add('s' + id); act({ k: 'swap', p: id, why: 'fail' }); } else if (G.by !== m.id && (before.has(id.slice(0, 6)) || S.bad.includes(id))) { told.add('s' + id); act({ k: 'swap', p: id, why: 'seen' }); } }
    const cur = G.P[i], next = G.P[i + 1], get = (id, wait) => { const q = row(id); if (!q || photos.get(id)) return; photos.soft(id, q.soft, wait).then((ok) => { if (ok) { if (!told.has('r' + id)) { told.add('r' + id); act({ k: 'ready', p: id }); } } else if (!told.has('f' + id) && G && G.P.includes(id)) { told.add('f' + id); act({ k: 'swap', p: id, why: 'fail' }); } }); };
    get(cur, PHOTO.SOFT_WAIT); const e = photos.get(cur); if (e && e.soft) { photos.sharp(cur, row(cur).sharp); if (next) get(next); const f = next && photos.get(next); if (f && f.soft && (e.state === 'sharp' || (G.R[i].t && t > G.R[i].t + 25))) photos.sharp(next, row(next).sharp); } photos.keep([shown, old, cur, next].filter(Boolean));
    // somebody who came in while they play is in it from the next place on
    if ((!p || p.out) && (inT += dt) > 0.6) { inT = -4; act({ k: 'in', n: door().people.get(m.id)?.name || '', c: colourOf(m.person) }); } if (p && !p.out) inT = 0;
    if ((outT -= dt) > 0) return; outT = 1; const here = G.L.filter((q) => !q.out && inRoom(q.id)); if (!here.length || here[0].id !== m.id) return; for (const q of G.L) { if (q.out) continue; const c = inRoom(q.id) ? 0 : (watched.get(q.id) || 0) + 1; watched.set(q.id, c); if (c >= 3) { watched.set(q.id, 0); act({ k: 'out', id: q.id }); } }
  }
  function seen(id) { const g = notes(), k = id.slice(0, 6); if (seenNow === id) return; seenNow = id; if (!seenOf(g).has(k)) save.set({ geo: { ...g, seen: g.seen + k } }); }

  // --- the answer: the Earth turns till the spot is before them, then the ways run
  function answer(dt, t) {
    const r = round(); if (!live() || !r || !r.end || !D) { if (endedAt >= 0) { endedAt = -1; atlas.way(null); L.glide = null; } return; }
    const i = G.R.length - 1, to = where(r.p), a = t - r.end; if (!to) return;
    if (endedAt !== i) { endedAt = i; L.peek = false; const S = score(G, i, where), m = me(), my = (S.find((p) => m && p.id === m.id && p.pin) || S.find((p) => p.pin) || {}).pin; atlas.way(S.filter((p) => p.pin).map((p) => ({ lat: p.pin[0], lon: p.pin[1], c: p.c })), to); const w = my ? apart(my, to) : 0, far = w > 1.6, mid = my ? between(to, my, far ? 0.16 : 0.36) : to;
      if (cov > 0.02) { if (!L.on) { if (!L.aimed) { L.aim.lat = to[0]; L.aim.lon = to[1]; L.aim.z = L.z = 0; L.aimed = true; } lean(true); } L.free = false; L.glide = { a: [L.aim.lat, L.aim.lon], b: mid, z0: L.aim.z, z1: far || !my ? (my ? 0 : zFor(0.8)) : zFor(clamp(R * w * 0.62 * 3.0, 0.16, tall(0))) }; } snd.answer && a < 1 && snd.answer(); }
    if (L.glide && !L.free) { const k = sm(0.05, 1.5, a), g = L.glide, p = between(g.a, g.b, k); L.aim.lat = clamp(p[0], -LOOK.LAT, LOOK.LAT); L.aim.lon = p[1]; const arch = apart(g.a, g.b) > 0.25 ? 4 * k * (1 - k) * Math.min(g.z0, g.z1, 0.5) * 0.8 : 0; L.z = L.aim.z = clamp(mix(g.z0, g.z1, k) - arch); if (a > 1.6) L.glide = null; }
  }
  const px = () => { const z = L.aim.z, near = tall(z) / innerHeight; return mix(0.0021, near, sm(0, 1, L.k)); };   // (m of ground a pixel is; from where he stands some two millimetres)
  function pins(t) {
    const P = [], r = round(), m = me(); if (live() && r && r.t && cov > 0.02) { const done = r.end ? t - r.end : -1; let j = 0; for (const p of G.L) { const q = r.pins[p.id]; if (!q) continue; if (m && p.id === m.id) P.push({ lat: q[0], lon: q[1], c: p.c, big: r.lock[p.id] || done >= 0 ? 1.12 : 1 }); else if (done > 0.5 + j * 0.14) { const f = clamp((done - 0.5 - j * 0.14) / 0.32); P.push({ lat: q[0], lon: q[1], c: p.c, drop: 0.4 * (1 - f * f) * Math.min(1, px() / 0.001) }); } if (!(m && p.id === m.id)) j++; } }
    atlas.stick(P, px(), L.k > 0.3); const to = r && r.end && D ? where(r.p) : null; atlas.grow(live() && r && r.end ? sm(1.35, 2.75, t - r.end) : 0, T, live() ? to : null, px());
  }
  // --- the screen
  function screen(dt, t) {
    const on = live() || results(), r = round(); if (!hud) return; const H = hud; H.frame(dt); if (!on) { if (!(T - copied < 3 && copied)) H.show(false); H.time(null); H.place(false); H.list(false); H.by(''); return; } H.show(true); const m = me(), i = G.R.length - 1, a = r.end ? t - r.end : -1;
    const c = live() ? clock(G, t) : null, tick = H.time(c && cov > 0.3 ? c : null); if (tick) snd.tick(tick);
    H.turn(live() ? i : PLAY.PLACES, PLAY.PLACES); H.people(live() && !r.end && G.L.length > 1 ? G.L.filter((p) => !p.out).map((p) => ({ id: p.id, n: p.n, c: p.c, full: !!r.lock[p.id], off: p.from > i || (p.idle && !r.pins[p.id]) })) : []);
    if (live() && r.end && D) { const p = row(r.p), S = score(G, i, where), sums = new Map(table(G, where).map((q) => [q.id, q.sum])), town = p && p.town ? (p.town[1] <= 15 ? townName(p.town[0]) : word('g_near', { n: townName(p.town[0]), k: Math.round(p.town[1]) })) : ''; H.place(a > 0.7, p ? countryName(p.land, D.list.countries[p.land]?.name) : '', town); H.list(a > 1.2, S.map((q) => ({ c: q.c, n: q.n, km: q.km, pts: q.pts, sum: sums.get(q.id) })), sm(1.35, 2.75, a)); H.by(p ? `${word('g_photo')}: ${p.author}, ${p.date}, ${LICENCE[p.licence] || p.licence}, Panoramax` : ''); }
    else if (results() && D) { const S = table(G, where), w = S[0]; H.place(true, S.length > 1 && w ? word('g_won', { n: w.n }) : w ? `${num(w.sum)}` : '', S.length > 1 ? '' : word('g_of', { n: num(5000 * PLAY.PLACES) })); H.list(S.length > 1, S.map((q) => ({ c: q.c, n: q.n, pts: q.sum, sum: null })), 1, true); H.by(''); if (S.length <= 1) H.list(false); }
    else { H.place(false); H.list(false); H.by(''); } void m;
  }
  const num = (v) => Math.round(v).toLocaleString(lang() === 'en' ? 'en' : 'sr-Latn');

  // --- his hands: before hands.js, which has them whenever nobody plays
  const v = new THREE.Vector3(), atBox = (eye) => { if (!eye) return false; const cp = Math.cos(eye.pitch), d = [Math.sin(eye.yaw) * cp, Math.sin(eye.pitch), Math.cos(eye.yaw) * cp]; v.set(origin.x + BOX.x - eye.x, origin.y + BOX.y + 0.07 - eye.y, origin.z + BOX.z - eye.z); const l = v.length(), a = v.x * d[0] + v.y * d[1] + v.z * d[2]; return l < 2.5 && a > 0 && Math.sqrt(Math.max(0, l * l - a * a)) < 0.27; };
  const onGlobe = (eye) => { const cp = Math.cos(eye.pitch), d = [Math.sin(eye.yaw) * cp, Math.sin(eye.pitch), Math.cos(eye.yaw) * cp], o = [eye.x - origin.x, eye.y - origin.y - C[1], eye.z - origin.z], b = o[0] * d[0] + o[1] * d[1] + o[2] * d[2]; return b < 0 && b * b - (o[0] * o[0] + o[1] * o[1] + o[2] * o[2]) + R * R > 0; };
  let box = false, ballAhead = false, free0 = true; const busy = () => live() || cov > 0.02, cap = (c) => `<span class="cap">${c}</span>`, SPACE = () => (lang() === 'en' ? 'SPACE' : 'RAZMAK');
  const wall = {
    get over() { return busy() ? 'igra' : box ? 'karte' : he.over; }, get hush() { return busy(); }, get low() { return busy() || results(); }, get still() { return L.on || L.k > 0.5; }, get out() { return he.out; }, set out(q) { he.out = q; }, big: null, loud: () => false, get held() { return busy() ? null : he.held; },
    look(dt, w, free, clear) { free0 = !!w && !!free; if (busy()) { he.look(dt, null); box = false; ballAhead = !!w && !!free && onGlobe(w.eye); if (!free0 && !live()) return; if (!free0 && L.on) lean(false); return; } he.look(dt, w, free, clear); box = !!w && !!free && !he.over && !he.held && clear !== false && atBox(w.eye); if (w && !D && Math.hypot(w.x - origin.x - BOX.x, w.z - origin.z - BOX.z) < 2.6) { loadList(); atlas.load(); } },
    tip() { const r = round(); if (live()) { const p = mine(); if (r && r.end) return tips < 9 ? `${cap(SPACE())} ${word('g_next')}` : `${cap(SPACE())}`; if (!r.t || !shown) return word('g_wait'); if (p && r.lock[p.id]) return ''; if (!p || p.from > G.R.length - 1) return word('g_later'); if (L.on) return r.pins[p.id] ? `${cap(SPACE())} ${word('g_lock')}${G.R.length < 3 ? ` &nbsp; ${cap('E')} ${word('g_look')}` : ''}` : tips < 2 || G.R.length < 2 ? `${word('g_pin')} &nbsp; ${cap('E')} ${word('g_look')}` : ''; return tips < 1 || (G.R.length < 3 && t0(r) > 6) ? `${cap('E')} ${word('g_globe')}` : ''; }
      if (cov > 0.02) return ''; if (box || (results() && !he.over)) { const B = notes().bad.length; return `${cap('E')} ${word(results() ? 'g_again' : want ? 'g_wait' : 'g_start')}${B ? ` &nbsp; ${cap('B')} ${word('g_copy', { n: B })}` : ''}`; } return he.tip(); },
    click(e) { if (live()) { if (!shown) return true; if (e === 'E') { if (L.on && round().end) L.free = true; lean(!L.on); return true; } if (L.on) { L.down = true; L.moved = 0; return true; } if (ballAhead) { lean(true); return true; } return false; } if (cov > 0.02) return e === 'E'; if (box || (results() && e === 'E' && !he.over)) { start(); return true; } return he.click(e); },
    key(c) { if (live()) { const r = round(); if (c === 'KeyB') return bad(); if (c === 'Space') { if (r.end) { act({ k: 'next', p: r.p }); tips = 9; return true; } const p = mine(); if (L.on && p && r.pins[p.id] && !r.lock[p.id]) { act({ k: 'lock', p: r.p }); snd.lock(); lean(false); } return true; } if (L.on && !r.end && /^(Key[WASD]|Arrow\w+)$/.test(c)) { lean(false); return true; } if (c === 'Tab') { stop(); return true; } return false; } if (c === 'KeyB' && (box || results())) return copyBad(); return he.key(c); },
    // the wheel: in to the globe and nearer; out, and past the whole ball back to the place
    wheel(d) { if (!live() || !shown) return; const n = clamp(d / 100, -3, 3); if (!L.on) { if (n < 0) lean(true); return; } if (round().end) L.free = true; if (n > 0 && L.z <= 0.001) { if (!round().end) lean(false); return; } L.z = clamp(L.z - n * LOOK.NOTCH); },
    grip(dt, mx, my, l, r) { if (!live()) { if (busy()) return false; return he.grip(dt, mx, my, l); } L.peek = L.on && !!r; if (!L.on || L.peek) { return false; }
      if (L.p < 0.35) { mx = my = 0; } if (Math.abs(mx) + Math.abs(my) > 0) { if (round().end && now() > round().end + 0.8) L.free = true; if (!round().end || L.free) { if (L.down) L.moved += Math.abs(mx) + Math.abs(my); if (!L.down || L.moved > LOOK.CLICK) move(L.aim, mx, my, R, innerHeight, L.down); } }
      if (L.down && !l) { if (L.moved <= LOOK.CLICK && may() && L.k > 0.6) pinMine(L.aim); L.down = false; } L.aimed = true; return true; },
    frame: (...a) => he.frame(...a), hide: () => he.hide(),
    // the eyes: from where he stands to over the globe. walk: which way he stands (the others see him turned to the Earth)
    eyes(dt, e, walk) {
      if (L.took) { L.took = false; if (L.k < 0.3 || L.yaw == null) { L.yaw = walk.yaw; L.pitch = walk.pitch; } if (!L.aimed) { const p = spotOf(plainQ(), L.u); L.aim.lat = clamp(p.lat, -60, 70); L.aim.lon = p.lon; L.aimed = true; } } if (L.gave) { L.gave = false; walk.yaw = L.yaw; walk.pitch = L.pitch; }
      if (L.on && !L.peek) { walk.yaw = L.turnTo; walk.pitch = -0.05; L.peeked = false; } else if (L.peek && !L.peeked) { L.peeked = true; walk.yaw = L.yaw; walk.pitch = L.pitch; } if (L.peek) { L.yaw = walk.yaw; L.pitch = walk.pitch; }
      if (L.k <= 0) return; const k = sm(0, 1, L.k), o = over(L.aim.z), d = R + o.h, x = origin.x + L.u[0] * d, y = origin.y + C[1] + L.u[1] * d, z = origin.z + L.u[2] * d, y0 = L.on && !L.peek ? L.yaw : walk.yaw, p0 = L.on && !L.peek ? L.pitch : walk.pitch;
      e.yaw = wrap(y0 + wrap(Math.atan2(-L.u[0], -L.u[2]) - y0) * k); e.pitch = mix(p0, Math.asin(-L.u[1]), k); e.x = mix(e.x, x, k); e.y = mix(e.y, y, k); e.z = mix(e.z, z, k); e.fov = 2 * Math.atan(Math.exp(mix(Math.log(Math.tan(e.fov * PI / 360)), Math.log(Math.tan(o.fov * PI / 360)), k))) * 180 / PI; e.roll = (e.roll || 0) * (1 - k);
    },
    see(cam) { he.see(cam); if (!shell.m.visible && L.k <= 0) { atlas.names(cam, 0, 0, []); return; } shell.see(gl().renderer, cam); shell.u.uEye.value.sub(origin); atlas.size(gl().renderer); shell.u.uTurn.value.copy(earth.G.quaternion); earth.G.updateMatrixWorld(); const u = v.set(...L.u).applyQuaternion(_q.copy(earth.G.quaternion).invert()), z = mapZoom(L.aim.z, R, innerHeight); atlas.look(sm(0.25, 1, L.k), z, tall(L.aim.z), [u.x, u.y, u.z], innerHeight); atlas.names(cam, sm(0.45, 1, L.k), z, hud ? hud.boxes : []); if (L.k > 0.6 && live()) ring(); },
    // after everybody has been put into the picture: whoever stands between his eyes and the globe isn't
    drawn() { if (L.k < 0.25) return; const m = me(); for (const p of door().people.values()) { if (m && p.id === m.id) continue; const w = kit.body(p.id), b = w && w.b; if (!b || !w.root) continue; const x = b.x - origin.x, z = b.z - origin.z, d = Math.hypot(x, z) || 1; if (d < R + over(L.aim.z).h + 0.6 && (x * L.u[0] + z * L.u[2]) / d > 0.25) w.root.visible = false; } },
  };
  const _q = new THREE.Quaternion(), t0 = (r) => now() - r.t, spotOf = (q, u) => { _q.set(...q).invert(); v.set(...u).applyQuaternion(_q); return { lat: Math.asin(clamp(v.y, -1, 1)) * 180 / PI, lon: Math.atan2(-v.z, v.x) * 180 / PI }; };
  // where a click would stick the pin: a thin ring in his own colour round the middle
  function ring() { const x = atlas.canvas, p = mine(); if (!x || !may()) return; const W = innerWidth / 2, H = innerHeight / 2, r = 11 * innerHeight / 1080; x.globalAlpha = 0.95; x.lineWidth = 4; x.strokeStyle = 'rgba(0,0,0,.55)'; x.beginPath(); x.arc(W, H, r, 0, 7); x.stroke(); x.lineWidth = 2; x.strokeStyle = p.c; x.beginPath(); x.arc(W, H, r, 0, 7); x.stroke(); }
  // Tab: he has enough. Alone, or if he began it, it ends for everybody; else only he is out of it (and may watch)
  function stop() { if (!live()) return; const m = me(), some = G.L.filter((p) => !p.out && inRoom(p.id)); if (some.length < 2 || (m && G.by === m.id)) act({ k: 'close', n: G.n }); }
  const cuts = () => cut(room, [earth.G, shell.m, shell.spots]);
  return { wall, frame, turn, start, cuts, away() { if (L.on) lean(false); L.k = 0; L.q = null; L.back = 0; cov = 0; neu = 1; shown = old = null; edge.zGo.value = 0; shell.m.visible = shell.spots.visible = false; atlas.wipe(); if (hud) hud.show(false); photos.keep([]); told = new Set(); }, get busy() { return busy(); }, get cov() { return cov; },
    // for the tests
    get G() { return G; }, L, photos, atlas, shell, load: () => Promise.all([loadList(), atlas.load()]), answerOf: (id) => row(id), get shown() { return shown; }, spotAt: (x, y) => spotAt(L.aim, x, y, R, innerHeight), bad, copyBad, get hud() { return hud; } };
}
