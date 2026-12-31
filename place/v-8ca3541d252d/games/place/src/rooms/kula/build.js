// The room at the top put together: every picture asks the shared state (index.js) how the curtains, the lever and the globe stand, trip.js where everything is then, and sets it so. Nothing here decides anything.
// WHAT LATER JOBS PLUG INTO is what `build` gives back (README "The room at the top"): globe(), sky, alone, photo(), landPlug, end.
import * as THREE from 'three';
import { FEEL, SHOW, FORM, clothAt, homeIn, LEVER, BALL, GLOBE, WATER, STEPS, STAIRS, AMBIENT, SPOTS, smooth, curtainAt, leverAt, turnAt, pointOf, placeOf, lever, cord } from './index.js';
import { createView } from './view.js';
import { MAX, C, SUN_OUT, bodiesAt, scaleAt, slide, show, seat } from './trip.js';
import { createSky, loadPic, TOWARD } from './stars.js';
import { globe, planets, galaxy, galaxies, everything, REACH } from './space.js';
import { lit, cloth, WAY, floor, starMap, solids, water, drops, DROPS, footRings, dust, curtains, dome, glass } from './shell.js';
import { hands } from './hands.js';
import { createSigns, leverOf, cordOf, stairsOf, ballOf } from './signs.js';
import { sounds } from './sound.js';
import { createGame } from './pogodi/index.js';
import { pin, pinStars } from './pogodi/pin.js';
import { t as word, lang } from '../../words.js';
import { floorAt } from '../../plan.js';
import { flight, flyStep, FLY, CARRY } from './float.js';
import { there, HOLE, STRING, WEB } from './play.js';
import { createPlay } from './play-view.js';
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), mix = (a, b, k) => a + (b - a) * k, DAY0 = Math.floor(Date.now() / 864e5) - 10957;   // (days since 1 Jan 2000: the planets stand where they really do today)
// the light in the middle at each step: the Earth, its dot, the Sun, the Sun's dot, the Milky Way, the galaxies, everything
const CORE = [[0.62, 0.84, 1.25], [0.3, 0.36, 0.52], [1.0, 0.68, 0.38], [0.4, 0.36, 0.34], [0.5, 0.48, 0.62], [0.32, 0.32, 0.44], [0.4, 0.32, 0.42]];

export async function build(kit) {
  const r = kit.room, G = new THREE.Group(), day = new THREE.Group(), space = new THREE.Group(); G.position.set(r.x, r.y, r.z); G.name = 'kula'; G.add(day, space); kit.group.add(G); const origin = G.position; lit.uO.value.copy(origin); const breathe = async (gen) => { let q = gen.next(); while (!q.done) { await kit.breath(); q = gen.next(); } return q.value; };
  const get = (f) => fetch(f).then((q) => q.json()), flat = async (f) => { const t = await loadPic(f, false); if (t) t.anisotropy = 8; return t; }, NAMES = { sr: new URL('./data/dome-sr.jpg', import.meta.url), en: new URL('./data/dome-en.jpg', import.meta.url) }; let tongue = lang();
  const [sky, earth, ink, names, lines] = await Promise.all([get(new URL('./data/marks.json', import.meta.url)).catch(() => []).then((marks) => createSky({ marks })), globe(), flat(new URL('./data/dome.jpg', import.meta.url)), flat(NAMES[tongue] || NAMES.sr), fetch(new URL('./data/lines.json', import.meta.url)).then((q) => q.json()).catch(() => ({}))]); await kit.breath();
  const map = starMap(lines, sky.data); await kit.breath(); const S = solids(); await kit.breath(); const pool = water(earth.u), feet = footRings(), fl = floor(map), cur = curtains(), dom = dome(ink, names), gl = glass(), view = await createView(lit, kit.breath), motes = dust(); await kit.breath(); const much = pin(lit, earth.u), cards = much.G;
  day.add(S.goes, S.arm, S.rope, cards, pool, cur, dom, gl, view.G, motes); await kit.breath(); const sol = planets(), gal = galaxy(); await kit.breath(); const gxs = galaxies(); await kit.breath(); const all = await breathe(everything());
  const play2 = createPlay({ sky, web: all }); space.add(play2.G); await kit.breath(); const people = [], mine = { at: 0, star: -1 };
  const marks = createSigns(); marks.add('lever', leverOf(() => armX)); marks.add('cord', cordOf(() => 0.16 * Math.sin(tug * Math.PI) ** 2)); if (STAIRS) marks.add('steps', stairsOf()); marks.add('kugla', ballOf({ ...BALL, y: 1.0, r: 0.16 }));   // (the magic ball that leads back: src/atom)
  marks.add('karte', pinStars());   // (the map pin the guessing game starts from: pogodi/)
  space.add(sol.G, gal.disc, gal.dots, gxs.m, all.edge, all.m); day.add(fl); G.add(feet.m, marks.G, earth.G, sky.group);
  // the Milky Way from outside leans so that one stands in it: from how it really lies, turned
  const lean = new THREE.Quaternion().setFromUnitVectors(TOWARD.z, new THREE.Vector3(0.28, 0.92, 0.2).normalize()), id = new THREE.Quaternion(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _v = new THREE.Vector3(), _w = new THREE.Vector3(), gc = TOWARD.x.clone().multiplyScalar(SUN_OUT), O = new THREE.Vector3();
  const st = () => kit.state(), door = () => kit.door(), now = () => door().now(), KEY = `${r.id}/globus`, act = (use, m) => door().act(`${r.id}/${use}`, m);
  const Z = { s: 0, v: 0, k: 0, q: turnAt(st().g, 0), arm: 0, to: 0, on: 0 };
  const following = () => { const f = door().follow(KEY); return f && f.v && f.v.length === 4 && f.age < 0.5 && !(door().me && f.id === door().me.id) ? f : null; };
  const theirs = () => { const f = door().follow(`${r.id}/poluga`); if (!f || !f.v || f.age > 0.4 || (door().me && f.id === door().me.id)) return 0; marks.use('lever', 0.6); return clamp(+f.v[0] || 0, -1, 1); };   // (how far somebody else holds the lever out of its notch)
  const near = { named: gxs.named, at: (g, v) => { v.set(g.x, g.y, g.z); const l = v.length(); return v.multiplyScalar(seat(l * gxs.u.uK.value) / l).add(gxs.u.uO.value); } };
  const he = hands({ Z, sky, near, act, stream: (q) => door().stream(KEY, q.map((x) => +x.toFixed(4))), busy: () => !!following(), origin, tug: (v) => door().stream(`${r.id}/poluga`, [+v.toFixed(3)]), pair: { on: () => (Z.k >= 1 ? there(Z.s).pair : 0), core: (g) => play2.core[g], stream: (v) => door().stream(`${r.id}/baci`, v) } }), snd = sounds(kit);
  // the guessing game (pogodi/): it stands between his hands and hands.js, and takes the room out of the picture while they play; play: what it says of this picture
  const geo = createGame({ kit, G, earth, he, snd, plainQ: () => GQ }); geo.cuts(); let play = { cov: 0, drop: 0, gone: false, home: false, day: 0, motion: 0 }, atomed = false, auto = new URLSearchParams(location.search).has('geo') ? 1.2 : 0;
  const plug = { group: new THREE.Group(), frame: null }; day.add(plug.group);   // (the land's empty plug: what is put here is drawn, moved and hidden with the land)
  const lid = Object.assign([origin.x - STEPS.x, origin.z + STEPS.z0, origin.x + STEPS.x, origin.z + STEPS.z1, origin.y + 0.4, origin.y - 3], { off: true }); r.blocks = STAIRS ? [lid] : [];
  const fly = flight(), balls = []; let hinted = null;
  // FLOATING (float.js): asked by main.js in every step he is on his feet here, before walk.js. -> true: he is in the air and this has moved him
  const air = (dt, walk, keys, floored) => {
    if (walk.room !== r) return false; const q = st(), want = !!q.c.on && Z.k >= SHOW.melt[1] && !floored && !form && !(play.home || play.cov > 0), held = geo.wall.still;
    const k = held ? { f: 0, r: 0, u: 0 } : { f: (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0), r: (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), u: (keys.Space ? 1 : 0) - (keys.KeyC ? 1 : 0), fast: keys.ShiftLeft || keys.ShiftRight };
    const hole = there(Z.s).milky, well = hole > 0.5 ? { x: origin.x + C[0], y: origin.y + C[1], z: origin.z + C[2], core: HOLE.core, reach: HOLE.reach, g: HOLE.g * hole, turn: HOLE.turn, kick: HOLE.kick, axis: HOLE.axis } : null; const up = flyStep(fly, dt, walk, kit.H, r, want, k, balls, well); if (up && want) { beyond(dt, walk, k); touch(walk); } else out = 0; earth.u.uFly.value = up ? 1 : 0;   /* (up close its air would fill his eyes) */ if (up && want && !hinted) hint(); return up;
  };
  const hint = () => { const how = document.getElementById('how'); if (how) how.classList.add('off'); hinted = document.createElement('div'); hinted.style.cssText = 'position:fixed;left:0;right:0;bottom:8%;text-align:center;pointer-events:none;z-index:3;font:500 14px/1.6 system-ui,sans-serif;color:#d8d0ff;text-shadow:0 1px 4px #000,0 0 12px #000;transition:opacity 1.5s'; hinted.textContent = word('k_float'); document.body.append(hinted); setTimeout(() => { if (hinted) hinted.style.opacity = 0; }, 8000); };
  geo.wall.air = air; geo.wall.play = play2;   // (play: the check flies at what it shows)
  // FAR ENOUGH OUT AND STILL GOING: on to the next level, for everybody (the lever's own pull), and he drifts back in while the sizes change
  let out = 0, changed = 0, was = 0;
  const beyond = (dt, walk, k) => {
    const q = st(), L = leverAt(q.l, now()), p = [walk.x - origin.x - C[0], walk.y + FLY.CHEST - origin.y - C[1], walk.z - origin.z - C[2]], d = Math.hypot(...p), going = (fly.v[0] * p[0] + fly.v[1] * p[1] + fly.v[2] * p[2]) / (d || 1); if (q.l.to !== was) { was = q.l.to; changed = T; }
    const can = q.l.to < MAX && Math.abs(L.s - q.l.to) < 0.01 && T - changed > 3 && !fly.home; far1 = can && d > CARRY.WARN && going > 0.3;
    out = can && d > CARRY.AT && going > 0.3 && (k.f || k.r || k.u) ? out + dt : Math.max(0, out - dt * 2); if (out > CARRY.HOLD) { out = 0; changed = T; fly.home = CARRY.FOR; act('poluga', { k: 'pull', by: 1 }); }
  };
  let far1 = false;
  // what he flies into: a star is strung on, a knot of the web wakes
  const touch = (walk) => {
    if (T < mine.at || Z.k < 1) return; const on = there(Z.s), at = [walk.x - origin.x, walk.y - origin.y, walk.z - origin.z], reach = (v, m) => Math.min(Math.hypot(v.x - at[0], v.y - at[1] - FLY.HEAD, v.z - at[2]), Math.hypot(v.x - at[0], v.y - at[1] - FLY.CHEST, v.z - at[2])) < m;
    if (on.stars > 0.9) { const S = sky.data, q = st().far.n, last = q[q.length - 1]; let best = -1, bd = STRING.NEAR; for (let i = 0; i < S.n; i++) { if (i === last || i === mine.star || !(S.mag[i] < 5.5 || S.names[i])) continue; sky.at(i, _w); const d = Math.min(Math.hypot(_w.x - at[0], _w.y - at[1] - FLY.HEAD, _w.z - at[2]), Math.hypot(_w.x - at[0], _w.y - at[1] - FLY.CHEST, _w.z - at[2])); if (d < bd) { bd = d; best = i; } } if (best >= 0) { mine.at = T + STRING.REST; mine.star = best; act('niz', { k: 'star', i: best }); snd.pin(); he.say(S.names[best] || '', S.ly[best], (v) => sky.at(best, v)); } }
    if (on.web > 0.9) { const F = st().far; for (let i = 0; i < WEB.KNOTS; i++) if ((F.w[i] == null || (F.all && now() > F.all + WEB.FEAST)) && reach(play2.knots[i], WEB.NEAR)) { mine.at = T + 0.5; act('cvor', { k: 'wake', i }); break; } }
  };
  // the lines under the middle that say what there is to do here, and how far it has got
  let todo = null, todoSaid = '', todoFor = 0;
  const tell = (dt) => {
    const q = st().far, L = leverAt(st().l, now()), s = L.s, lv = Math.abs(L.v) < 1e-3 && Z.k >= 1 && fly.on ? Math.round(s) : -1; let text = '';
    if (far1) text = word('k_beyond'); else if (lv >= 3) { const woken = q.all && now() >= q.all + WEB.FEAST ? 0 : Object.keys(q.w).length; text = lv === 6 ? (woken >= WEB.KNOTS ? word('k_all') : word('k_do6', { n: woken, m: WEB.KNOTS })) : word('k_do' + lv); }
    if (text !== todoSaid) { todoSaid = text; todoFor = 0; } todoFor += dt; const show = !!text && (far1 || lv === 6 || todoFor < 14);
    if (show && !todo) { todo = document.createElement('div'); todo.style.cssText = 'position:fixed;left:0;right:0;top:9%;text-align:center;pointer-events:none;z-index:3;font:600 16px/1.5 system-ui,sans-serif;color:#ffe2b0;text-shadow:0 1px 4px #000,0 0 14px #000;transition:opacity 1s'; document.body.append(todo); }
    if (todo) { if (todo.textContent !== text && text) todo.textContent = text; todo.style.opacity = show ? 1 : 0; }
  };
  // what the far levels show, every picture
  const things = (dt, t, s) => {
    people.length = 0; for (const p of door().people.values()) { const b = kit.body(p.id), B = b && b.b; if (B) people.push([B.x - origin.x, B.y - origin.y + FLY.CHEST, B.z - origin.z]); }
    let held = he.galaxy; if (held) held = { g: held.g, p: held.p }; else { const f = door().follow(`${r.id}/baci`); if (f && f.v && f.v.length === 4 && f.age < 0.5 && !(door().me && f.id === door().me.id)) held = { g: f.v[0] ? 1 : 0, p: f.v.slice(1) }; }
    const on = Z.k >= 1 ? there(s) : there(0); play2.frame({ on, far: st().far, t, T, dt, sc: scaleAt(s), people, held, origin }); tell(dt);
  };
  let own = null, form = null, ours = 1, T = 0, armV = 0, armX = -LEVER.swing, tug = 0, said = -1, cap = null, capT = 0, shown = false, slow = 0; const GQ = [0, 0, 0, 1];

  const walks = new Map(), ring = Array.from({ length: DROPS }, () => ({ x: 0, z: 0, y: 0, age: 99, k: 0 })); let rn = 0; const drop = (x, z, k) => { const d = ring[rn++ % DROPS]; d.x = x; d.z = z; d.y = (floorAt(kit.H, x + origin.x, z + origin.z, true, r.id) ?? origin.y) - origin.y; d.age = 0; d.k = k; };
  // --- one picture
  function frame(dt) {
    T += dt; const q = st(), t = now(); const k = curtainAt(q.c, t); if (own && t >= own.at) own = null; if (form) { form.t += dt * (k > 0 ? 2.5 : 1); if (form.t >= FORM.LEN || k >= SHOW.melt[0]) form = null; } const made = form ? Math.min(1, form.t / FORM.RUN) : 1, front = made * (WAY + 3.4); Z.form = made < 1 ? front : null;   /* (form: the room is being made round him who has just come; somebody pulls the cord meanwhile: quicker) */
    const L = leverAt(q.l, t), s = own ? 0 : L.s * smooth(0, 1, ours); ours = own ? 0 : play.home ? Math.max(0, ours - dt / homeIn(L.s)) : Math.min(1, ours + dt / FEEL.STEP); Z.s = s; play = geo.frame(dt, { k, s }); much.set(geo.number); { const c = kit.gl().cam.position; much.frame(dt, c.x - origin.x, c.z - origin.z); } { const b = kit.live(r.id); if (!atomed && b && b.atom) { atomed = true; geo.cuts(b.atom.G); } } if (auto && !geo.busy && (auto -= dt) <= 0) { auto = 0; geo.start(); }   /* (ours: whoever saw it alone at the Earth is pulled out to where everybody is, he doesn't jump there) */ Z.v = L.v; Z.k = k; Z.to = q.l.to; Z.on = q.c.on; const W = show(s), melt = smooth(...SHOW.melt, k), out = smooth(...SHOW.out, k), cl = Math.max(clothAt(k, q.c.on), form ? 1 - smooth(...FORM.OPEN, form.t) : 0), run = smooth(...SHOW.run, k);
    // the globe's turn: his own hand, somebody else's, or the clock's
    const f = following(); let g = he.q || (f && f.v) || turnAt(q.g, t); if (f && !he.q) { let d = 0; for (let i = 0; i < 4; i++) d += GQ[i] * f.v[i]; const c = 1 - Math.exp(-dt * 18); g = GQ.map((v, i) => v + ((d < 0 ? -f.v[i] : f.v[i]) - v) * c); const l = Math.hypot(...g); g = g.map((v) => v / l); } g = geo.turn(g); for (let i = 0; i < 4; i++) GQ[i] = g[i]; Z.q = GQ.slice();
    // the light
    const i = Math.min(MAX - 1, Math.floor(s)), e = smooth(0, 1, s - i), core = lit.uCore.value, breath = 1 + 0.05 * Math.sin(T * 0.7), low = 1 - 0.45 * out; core.set(...CORE[i].map((v, j) => mix(v, CORE[i + 1][j], e) * low * breath)); lit.uT.value = T % 3600; lit.uPull.value = Math.min(9, lit.uPull.value + dt); lit.uCloth.value = cl; lit.uDay.value = 1 - cl * 0.999; lit.uDark.value = cl; lit.uMelt.value = melt * (WAY + 1.6); lit.uRun.value = run * (WAY + 1.5); lit.uGold.value = smooth(0.1462, 0.3723, k) * (1 - smooth(0.4361, 0.7341, k)); lit.uForm.value = made < 1 ? -1 : 1; if (form && k < 0.02) { if (made < 1) lit.uMelt.value = front; lit.uRun.value = form.t / FORM.RUN * (WAY + 3.4) - 0.5; lit.uGold.value = 1 - smooth(FORM.RUN * 0.8, FORM.RUN * 1.3, form.t); if (form.t > FORM.RUN * 1.3) lit.uRun.value = 0; } lit.uStep.value = s;
    // every foot that comes down sends a ring, and whoever stands still a faint one now and then. Read off everybody's own legs, so nothing is sent for it
    { for (const p of door().people.values()) { const b = kit.body(p.id), B = b && b.b; if (!B || !B.legs || B.float) continue; const x = B.x - origin.x, z = B.z - origin.z; if (x * x + z * z > 49) continue; let w = walks.get(p.id); if (!w) walks.set(p.id, (w = { up: [false, false], rest: T + 1 + Math.random() * 2 })); B.legs.forEach((l, n) => { if (w.up[n] && !l.up) { drop(l.x - origin.x, l.z - origin.z, 1); w.rest = T + 2.8; } w.up[n] = !!l.up; }); if (T > w.rest) { w.rest = T + 3.1; drop(x, z, 0.55); } }
      const A = feet.at.array, Y = feet.y.array; for (let n = 0; n < DROPS; n++) { const d = ring[n], v = drops.uDrop.value[n]; d.age += dt; const on = d.age < 6 ? d.k * Math.min(1, d.age * 5) * (1 - smooth(4.5, 6, d.age)) : 0; v.set(d.x, d.z, d.age, d.y < WATER ? on : 0); A[n * 4] = d.x; A[n * 4 + 1] = d.z; A[n * 4 + 2] = Math.min(6, d.age); A[n * 4 + 3] = on; Y[n] = Math.max(d.y, WATER); } feet.at.needsUpdate = feet.y.needsUpdate = true; feet.u.uOn.value = 0.42 * smooth(0.3, 0.9, melt); feet.m.visible = melt > 0.3; }
    // the room: what the dark has taken isn't drawn
    const inside = k < SHOW.melt[1]; day.visible = inside; const open = k < SHOW.cloth[1] + 0.02 && made >= 1; view.G.visible = gl.visible = plug.group.visible = open; if (open) view.frame(dt); if (cloth.uPicK.value) { cur.visible = day.visible = true; for (const o of day.children) if (o !== cur) o.visible = o.visible && inside; }
    else for (const o of [S.goes, S.arm, S.rope, cards, fl, pool, dom, cur]) o.visible = true; motes.visible = made >= 1;
    // the painted dome: seen from the middle of the room by day, from his own eyes once it is dark, so that it lies on the real sky when it burns; the other language, if he changes it
    { const c = kit.gl().cam.position, e = smooth(0.02, SHOW.cloth[1], k); _v.set(c.x - origin.x, c.y - origin.y, c.z - origin.z); sky.u.uCam.value.copy(_v); sky.u.uFar.value = 1 - smooth(3, 3.6, s); _w.set(0, 1.5, 0).lerp(_v, e); sky.u.uE.value.copy(_w); dom.userData.u.uE.value.copy(_w); sky.u.uTrue.value = melt; if (lang() !== tongue) { tongue = lang(); const was = dom.userData.u.uNames.value; flat(NAMES[tongue] || NAMES.sr).then((t) => { if (t) { dom.userData.u.uNames.value = t; if (was) was.dispose(); } }); } }
    { let n = 0; for (const p of door().people.values()) { if (n > 11) break; const b = kit.body(p.id), B = b && b.b; if (!B) continue; const x = B.x - origin.x, z = B.z - origin.z; if (x * x + z * z < 49) lit.uWho.value[n++].set(x, z, 1); } while (n < 12) lit.uWho.value[n++].set(0, 0, 0); }
    // the sky
    const sc = scaleAt(s); _q.slerpQuaternions(id, lean, W.turn); _m.makeRotationFromQuaternion(_q); for (const u of [sky.u, gal.u]) u.uSpin.value.setFromMatrix4(_m); const kg = sc * W.grow; _v.copy(gc).applyMatrix3(gal.u.uSpin.value); O.set(...C).addScaledVector(_v, -seat(SUN_OUT * kg) / SUN_OUT * slide(s));
    sky.set({ x: O.x, y: O.y, z: O.z, k: sc, near: W.near, fine: W.fine, light: W.stars * mix(mix(0.8, 1.35, cl), 1, out), sky: W.sky * smooth(0.601, 1, k), paint: 1, melt: k >= 0.999 ? 99 : lit.uMelt.value, t: T % 3600 }); if (k >= 0.999) sky.set({ paint: 0 }); if (form && k < 0.02) { const e = smooth(FORM.RUN * 0.7, FORM.RUN, form.t); if (made < 1) { sky.u.uTrue.value = 1; sky.set({ melt: 99, light: W.stars * (1 - e), sky: W.sky * (1 - e), paint: 0 }); } else sky.set({ light: W.stars * 0.8 * smooth(...FORM.OPEN, form.t) }); }
    const ship = bodiesAt(s, DAY0 + (t % 86400) * 0.9, t, k); if (s > 3.05) { ship.sun.x = O.x; ship.sun.y = O.y; ship.sun.z = O.z; ship.sun.on = s < 5 ? 1 - smooth(4.25, 4.6, s) : smooth(5.4, 6, s) * 0.8; const j = s > 3.6 ? 0.8 + 0.2 * Math.sin(T * 2.2) : 1; ship.sun.r = s > 5 ? 0.012 : 0.02; ship.sun.glow = (s > 5 ? 0.16 : mix(0.32, 0.22, smooth(3, 4, s))) * j; }
    sol.put(ship, t); sol.G.visible = made >= 1 && lit.uMelt.value > 0.001 && s < 6.01;
    // what is solid for whoever floats: what one can see of the Earth, the Moon, the planets and the Sun
    { balls.length = 0; const put = (b, R) => { if (R > 0.02) balls.push([origin.x + b.x, origin.y + b.y - (b === ship.earth ? play.drop : 0), origin.z + b.z, R]); }; if (ship.out > 0.001) { if (!play.gone) put(ship.earth, ship.earth.r); put(ship.moon, ship.moon.r); for (const p of ship.planets) if (p.id !== 'zemlja') put(p, p.r); } if (s < 3 && ship.sun.on > 0.5) put(ship.sun, ship.sun.r); }
    earth.G.position.set(ship.earth.x, ship.earth.y, ship.earth.z); earth.G.scale.setScalar(Math.max(1e-4, ship.earth.r)); earth.G.quaternion.set(...GQ); pool.userData.u.uTurn.value.set(...GQ); earth.G.position.y -= play.drop; earth.u.uWet.value = play.drop > 0 ? origin.y + WATER : -1e4; pool.userData.u.uEy.value = GLOBE.y - play.drop; earth.G.visible = ship.out > 0.001 && !play.gone; earth.u.uDay.value = mix(1 - out, 1, play.day); earth.u.uSmall.value = smooth(0.5, 1, s); earth.u.uSunD.value.set(ship.sun.x - ship.earth.x, ship.sun.y - ship.earth.y, ship.sun.z - ship.earth.z).normalize(); earth.air.visible = s < 2.2;
    gal.dots.visible = W.milky > 0.004; gal.disc.visible = W.disc > 0.004; gal.u.uK.value = kg; gal.u.uO.value.copy(O); gal.u.uLight.value = W.milky; gal.u.uSize.value = mix(1, 0.16, smooth(4.1, 5, s)); gal.du.uLight.value = W.disc;
    gxs.m.visible = W.galaxies > 0.004; gxs.u.uK.value = sc; gxs.u.uO.value.set(...C); gxs.u.uLight.value = W.galaxies * Math.sqrt(W.small); gxs.u.uSize.value = W.small; all.m.visible = W.web > 0.004; all.edge.visible = W.edge > 0.004; all.u.uK.value = sc; all.u.uO.value.set(...C); all.u.uLight.value = W.web; all.eu.uR.value = Math.max(9.6, seat(REACH * 1.12 * sc)); all.eu.uLight.value = W.edge;
    things(dt, t, s);
    // the lever, the cord
    { const want = -LEVER.swing + (q.l.to + (he.held === 'lever' ? he.pull : theirs()) * 0.5) / MAX * LEVER.swing * 2; armV += ((want - armX) * 90 - armV * 15) * Math.min(dt, 0.03); armX += armV * Math.min(dt, 0.03); Z.arm = armX; S.arm.rotation.set(0, -LEVER.a, -armX, 'YXZ'); tug = Math.max(0, tug - dt / 0.5); S.rope.position.y = 1.36 - 0.2 * Math.sin(tug * Math.PI) ** 2; S.rope.rotation.z = 0.022 * Math.sin(T * 0.9); }
    // whoever stands here is lit by the same light
    { const m = (core.x + core.y + core.z) / 3, A = r.def.ambient; for (const l of r.lights) { if (l.of === 'core') { const h = Math.max(core.x, core.y, core.z); l.c[0] = core.x / h; l.c[1] = core.y / h; l.c[2] = core.z / h; l.power = l.base * m * mix(1.1, 0.8, cl * (1 - out)); } else if (l.of === 'gold') l.power = l.base * Math.max(1 - cl, 0.35 * out); else if (l.of === 'sun') { const y = ship.sun.y - 1; l.x = origin.x + ship.sun.x * 0.55; l.y = origin.y + ship.sun.y * 0.55; l.z = origin.z + ship.sun.z * 0.55; l.power = s < 1.2 ? l.base * smooth(-22, -3, y) * (1 - smooth(0.6, 1.2, s)) : 0; } else l.power = l.base * (1 - cl); } for (const n of ['lo', 'hi']) for (let c = 0; c < 3; c++) A[n][c] = mix(mix(mix(AMBIENT.day[n][c], AMBIENT.dark[n][c], cl), AMBIENT.space[n][c], out), AMBIENT.place[n][c], play.day); }
    if (f && (slow -= dt) < 0) { slow = 0.9; const b = kit.body(f.id); if (b && b.sign) b.sign('shove', { x: origin.x, z: origin.z }); }
    // what one can use stands there as stars; the way down doesn't open under anybody's feet: out there it is taken with E
    { const c = kit.gl().cam.position; if (he.held === 'lever') marks.use('lever', 0.6); marks.frame(dt, k >= 0.999 ? 99 : made < 1 ? 0 : lit.uMelt.value, c.x - origin.x, c.z - origin.z, c.y - origin.y); const B = kit.body(door().me && door().me.id), b = B && B.b, X = b ? b.x - origin.x : 0, Y = b ? b.z - origin.z : 0, on = (made >= 1 && lit.uMelt.value > STEPS.z0 - 1) || play.cov > 0; if (!on) lid.off = true; else if (lid.off && !(Math.abs(X) < STEPS.x + 0.3 && Y > STEPS.z0 - 0.3 && Y < STEPS.z1 + 0.3)) lid.off = false; Z.lid = !lid.off || on; }
    he.frame(dt, k > 0.95 && (s < 3.45 || (s > 4.5 && s < 5.6)) && (!he.star || Math.abs(L.v) < 1e-3 || he.star.t < 0.1)); caption(dt, L, k); snd.frame(dt, { k, s, v: Math.max(Math.abs(L.v), play.motion, form ? 0.2 : 0) }); shown = true;
  }
  // what he is looking at now, said once, small, when the trip has come to a step
  const caption = (dt, L, k) => { const at = Math.abs(L.v) < 1e-4 && k > 0.99 ? Math.round(L.s) : -1; if (at >= 0 && at !== said) { said = at; if (at) { if (!cap) { cap = document.createElement('div'); cap.style.cssText = 'position:fixed;left:0;right:0;bottom:15%;text-align:center;pointer-events:none;z-index:3;font:600 19px/1.4 system-ui,sans-serif;color:#ffe2b0;text-shadow:0 1px 4px #000,0 0 14px #000;opacity:0;transition:opacity 1s'; document.body.append(cap); } const [a, b] = word('k_step' + at).split('|'); cap.textContent = ''; const x = document.createElement('div'), y = document.createElement('div'); x.textContent = a; y.textContent = b; y.style.cssText = 'font-weight:400;font-size:14px;opacity:.85'; cap.append(x, y); cap.style.opacity = 1; capT = 5; } } if (at < 0 && Math.abs(L.v) > 0.02) { said = -1; capT = Math.min(capT, 0.01); } if (capT > 0 && (capT -= dt) <= 0 && cap) cap.style.opacity = 0; };
  { const g = kit.gl && kit.gl(); if (g && g.renderer && g.renderer.compile) { await kit.breath(); try { frame(0.001); } catch (e) { console.warn('kula', e); } for (const x of [...view.maps, map, ink, names, earth.u.uMap.value, earth.u.uNight.value, sky.u.uPic.value]) if (x) { g.renderer.initTexture(x); await kit.breath(); } const was = []; G.traverse((o) => { was.push([o, o.visible]); o.visible = true; }); g.renderer.compile(G, g.cam, g.scene); for (const [o, v] of was) o.visible = v; await kit.breath(); } }   // (every shader made ready before he sees it)
  return {
    frame, wall: geo.wall, pogodi: geo, see() { geo.wall.see(kit.gl().cam); },
    hear() { if (!shown) return; shown = false; he.hide(); geo.away(); if (hinted) hinted.style.opacity = 0; if (todo) todo.style.opacity = 0; todoSaid = ''; if (cap) { cap.style.opacity = 0; capT = 0; } snd.off(); },
    on(use, m, who) { if (use === 'pogodi') { geo.heard(m, who); const o = door().me; if (m.k === 'lock' && o && who !== o.id) snd.lock(); return; } const b = kit.body(who); if (m.k === 'cord') { tug = 1; lit.uPull.value = 0; snd.cord(); marks.use('cord'); drop(cord.x * 0.93, cord.z * 0.93, 1); } if (m.k === 'pull') { snd.lever(); marks.use('lever'); } if (b && b.sign && (m.k === 'cord' || m.k === 'pull')) b.sign('shove', m.k === 'cord' ? { x: origin.x + cord.x, z: origin.z + cord.z } : { x: origin.x + lever.x, z: origin.z + lever.z }); },
    // --- the plugs
    globe: () => ({ q: GQ.slice(), x: origin.x + C[0], y: origin.y + C[1], z: origin.z + C[2], r: GLOBE.r }), pointOf, placeOf: (x, y, z) => placeOf(GQ, x, y, z), looked: () => he.place(), spots: SPOTS, sky,
    alone: { home() { own = { at: Infinity }; }, out(after = 2) { if (own) own.at = now() + after; }, get on() { return !!own || !!form; },
      make() { if (curtainAt(st().c, now()) > 0) return false; form = { t: 0 }; return true; } },   // (make: the lit room is made round him, FORM. -> false: it isn't lit)
      // (this page alone sees the lever at the Earth; then, `after` seconds on, he is pulled out to where everybody is. The curtains are everybody's, always)
    // the sky as it is in space, whatever the curtains do: what lies behind the Earth while somebody flies to it and the room isn't there yet (atom/flight.js). -> puts it back
    openSky() { const u = sky.u, w = [u.uLight.value, u.uSkyK.value, u.uPaint.value, u.uMelt.value, u.uTrue.value], W = show(Z.s); if (Z.k >= 1) return () => {}; u.uTrue.value = 1; sky.set({ melt: 99, light: W.stars, sky: W.sky, paint: 0 }); return () => { u.uTrue.value = w[4]; sky.set({ light: w[0], sky: w[1], melt: w[3], paint: w[2] }); }; },
    photo(tex) { cloth.uPic.value = tex; cloth.uPicK.value = tex ? 1 : 0; }, landPlug: plug, marks, get ended() { return st().end; }, Z,
  };
}
