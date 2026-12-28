// The room at the top put together: every picture asks the shared state (index.js) how the curtains, the lever and the globe stand, trip.js where everything is then, and sets it so. Nothing here decides anything.
// WHAT LATER JOBS PLUG INTO is what `build` gives back (README "The room at the top"): globe(), sky, alone, photo(), landPlug, end.
import * as THREE from 'three';
import { FEEL, SHOW, LEVER, GLOBE, RINGS, AMBIENT, SPOTS, land, smooth, curtainAt, leverAt, turnAt, ringAt, pointOf, placeOf, lever, cord } from './index.js';
import { MAX, C, SUN_OUT, bodiesAt, scaleAt, slide, show, seat } from './trip.js';
import { createSky, TOWARD } from './stars.js';
import { globe, planets, galaxy, galaxies, everything, REACH } from './space.js';
import { lit, cloth, WAY, floor, starMap, solids, hoops, dust, curtains, dome, figures, FIGURES, EACH, glass, daySky, ground } from './shell.js';
import { hands } from './hands.js';
import { sounds } from './sound.js';
import { CAST_BY_ID } from '../../../../mau-mau/src/view/cast.js';
import { t as word } from '../../words.js';
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), mix = (a, b, k) => a + (b - a) * k, DAY0 = Math.floor(Date.now() / 864e5) - 10957;   // (days since 1 Jan 2000: the planets stand where they really do today)
// the light in the middle at each step: the Earth, its dot, the Sun, the Sun's dot, the Milky Way, the galaxies, everything
const CORE = [[0.62, 0.84, 1.25], [0.3, 0.36, 0.52], [1.0, 0.68, 0.38], [0.4, 0.36, 0.34], [0.5, 0.48, 0.62], [0.32, 0.32, 0.44], [0.4, 0.32, 0.42]];

export async function build(kit) {
  const r = kit.room, G = new THREE.Group(), day = new THREE.Group(), space = new THREE.Group(); G.position.set(r.x, r.y, r.z); G.name = 'kula'; G.add(day, space); kit.group.add(G); const origin = G.position; lit.uO.value.copy(origin); const breathe = async (gen) => { let q = gen.next(); while (!q.done) { await kit.breath(); q = gen.next(); } return q.value; };
  const [sky, earth, lines] = await Promise.all([createSky(), globe(), fetch(new URL('./data/lines.json', import.meta.url)).then((q) => q.json()).catch(() => ({}))]); await kit.breath();
  const map = starMap(lines, sky.data); await kit.breath(); const S = solids(); await kit.breath(); const H = hoops(), fl = floor(map), cur = curtains(), fig = figures(lines), dom = dome(), gl = glass(), ds = daySky(), motes = dust(); await kit.breath(); const lan = await breathe(ground());
  day.add(S.goes, cur, dom, gl, ds, lan, fig.m, motes); await kit.breath(); const sol = planets(), gal = galaxy(); await kit.breath(); const gxs = galaxies(); await kit.breath(); const all = await breathe(everything());
  space.add(sol.G, gal.disc, gal.dots, gxs.m, all.edge, all.m); G.add(fl, S.stay, S.arm, S.rope, H.G, earth.G, sky.group);
  // the Milky Way from outside leans so that one stands in it: from how it really lies, turned
  const lean = new THREE.Quaternion().setFromUnitVectors(TOWARD.z, new THREE.Vector3(0.28, 0.92, 0.2).normalize()), id = new THREE.Quaternion(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _v = new THREE.Vector3(), _w = new THREE.Vector3(), gc = TOWARD.x.clone().multiplyScalar(SUN_OUT), O = new THREE.Vector3();
  const st = () => kit.state(), door = () => kit.door(), now = () => door().now(), KEY = `${r.id}/globus`, act = (use, m) => door().act(`${r.id}/${use}`, m);
  const Z = { s: 0, v: 0, k: 1, q: turnAt(st().g, 0), arm: 0, to: 0, on: 1, pin: () => st().pins.find((p) => door().me && p.id === door().me.id) };
  const following = () => { const f = door().follow(KEY); return f && f.v && f.v.length === 4 && f.age < 0.5 && !(door().me && f.id === door().me.id) ? f : null; };
  const near = { named: gxs.named, at: (g, v) => { v.set(g.x, g.y, g.z); const l = v.length(); return v.multiplyScalar(seat(l * gxs.u.uK.value) / l).add(gxs.u.uO.value); } };
  const he = hands({ Z, sky, near, act, stream: (q) => door().stream(KEY, q.map((x) => +x.toFixed(4))), busy: () => !!following(), origin }), snd = sounds(kit);
  const plug = { group: new THREE.Group(), frame: null }; day.add(plug.group);   // (the land's empty plug: what is put here is drawn, moved and hidden with the land)
  let own = null, up = 0, upT = 0, T = 0, armV = 0, armX = -LEVER.swing, tug = 0, said = -1, cap = null, capT = 0, shown = false, pinsWas = '', slow = 0; const RQ = RINGS.map(() => ({})), GQ = [0, 0, 0, 1];

  // --- one picture
  function frame(dt) {
    T += dt; const q = st(), t = now(); let k = curtainAt(q.c, t); if (own) { if (t >= own.at) own.k = own.k < k ? Math.min(k, own.k + dt / FEEL.CLOTH) : Math.max(k, own.k - dt / FEEL.CLOTH); if (t >= own.at && own.k === k) own = null; else k = own.k; }
    const L = leverAt(q.l, t), s = own ? 0 : L.s; Z.s = s; Z.v = L.v; Z.k = k; Z.to = q.l.to; Z.on = q.c.on; const W = show(s), melt = smooth(...SHOW.melt, k), out = smooth(...SHOW.out, k), cl = smooth(...SHOW.cloth, k), run = smooth(...SHOW.run, k);
    // the globe's turn: his own hand, somebody else's, or the clock's
    const f = following(); let g = he.q || (f && f.v) || turnAt(q.g, t); if (f && !he.q) { let d = 0; for (let i = 0; i < 4; i++) d += GQ[i] * f.v[i]; const c = 1 - Math.exp(-dt * 18); g = GQ.map((v, i) => v + ((d < 0 ? -f.v[i] : f.v[i]) - v) * c); const l = Math.hypot(...g); g = g.map((v) => v / l); } for (let i = 0; i < 4; i++) GQ[i] = g[i]; Z.q = GQ.slice();
    if (he.held === 'globe' || f) upT = 2.2; upT -= dt; up += ((upT > 0 ? 1 : 0) - up) * (1 - Math.exp(-dt * 3.2)); if (up < 0.001) up = 0;
    // the light
    const i = Math.min(MAX - 1, Math.floor(s)), e = smooth(0, 1, s - i), core = lit.uCore.value, breath = 1 + 0.05 * Math.sin(T * 0.7), low = 1 - 0.45 * out; core.set(...CORE[i].map((v, j) => mix(v, CORE[i + 1][j], e) * low * breath)); lit.uT.value = T % 3600; lit.uCloth.value = cl; lit.uDay.value = 1 - cl * 0.999; lit.uMelt.value = melt * (WAY + 1.6); lit.uRun.value = run * (WAY + 1.5); lit.uGold.value = smooth(0.3, 0.55, k) * (1 - smooth(0.62, 0.95, k)); lit.uStep.value = s;
    for (let j = 0; j < RINGS.length; j++) { const o = ringAt(j, t, k, up * up * (3 - 2 * up), RQ[j]), m = H.list[j], big = smooth(0, 1, s); lit.uRing.value[j].set(o.x, o.y, o.z, 0.62 * (1 - up) * (1 - smooth(0, 0.35, s))); m.visible = s < 0.97; if (m.visible) { m.position.set(C[0], C[1] + o.up, C[2]); m.rotation.set(0, -o.a, -o.lean, 'YXZ'); _q.setFromAxisAngle(_v.set(0, 1, 0), o.turn); m.quaternion.multiply(_q); m.scale.setScalar(mix(1, 0.02, big * (2 - big))); } } H.u.uFade.value = 1 - smooth(0.55, 0.95, s);
    // the room: what the dark has taken isn't drawn
    const inside = k < SHOW.melt[1]; day.visible = inside; const open = k < SHOW.cloth[1] + 0.02; ds.visible = lan.visible = gl.visible = plug.group.visible = open; if (cloth.uPicK.value) { cur.visible = day.visible = true; for (const o of day.children) if (o !== cur) o.visible = o.visible && inside; }
    else for (const o of [S.goes, dom, motes, cur]) o.visible = true;
    { const n = Math.floor(t / EACH), u = fig.u; u.uNow.value = ((n % FIGURES.length) + FIGURES.length) % FIGURES.length; u.uIn.value = t / EACH - n; u.uOn.value = 1; }
    { let n = 0; for (const p of door().people.values()) { if (n > 11) break; const b = kit.body(p.id), B = b && b.b; if (!B) continue; const x = B.x - origin.x, z = B.z - origin.z; if (x * x + z * z < 49) lit.uWho.value[n++].set(x, z, 1); } while (n < 12) lit.uWho.value[n++].set(0, 0, 0); }
    // the sky
    const sc = scaleAt(s); _q.slerpQuaternions(id, lean, W.turn); _m.makeRotationFromQuaternion(_q); for (const u of [sky.u, gal.u]) u.uSpin.value.setFromMatrix4(_m); const kg = sc * W.grow; _v.copy(gc).applyMatrix3(gal.u.uSpin.value); O.set(...C).addScaledVector(_v, -seat(SUN_OUT * kg) / SUN_OUT * slide(s));
    sky.set({ x: O.x, y: O.y, z: O.z, k: sc, near: W.near, fine: W.fine, light: W.stars * mix(0.8, 1, out), sky: W.sky * smooth(0.7, 1, k), paint: 1, melt: k >= 0.999 ? 99 : lit.uMelt.value, t: T % 3600 }); if (k >= 0.999) sky.set({ paint: 0 });
    const ship = bodiesAt(s, DAY0 + (t % 86400) * 0.9, t); if (s > 3.05) { ship.sun.x = O.x; ship.sun.y = O.y; ship.sun.z = O.z; ship.sun.on = s < 5 ? 1 - smooth(4.25, 4.6, s) : smooth(5.4, 6, s) * 0.8; const j = s > 3.6 ? 0.8 + 0.2 * Math.sin(T * 2.2) : 1; ship.sun.r = s > 5 ? 0.012 : 0.02; ship.sun.glow = (s > 5 ? 0.16 : mix(0.32, 0.22, smooth(3, 4, s))) * j; }
    sol.put(ship, out, t); sol.G.visible = out > 0.002 && s < 6.01;
    earth.G.position.set(ship.earth.x, ship.earth.y, ship.earth.z); earth.G.scale.setScalar(Math.max(1e-4, ship.earth.r)); earth.G.quaternion.set(...GQ); earth.G.visible = ship.out > 0.001; earth.u.uDay.value = 1 - out; earth.u.uSmall.value = smooth(0.5, 1, s); earth.u.uSunD.value.set(ship.sun.x - ship.earth.x, ship.sun.y - ship.earth.y, ship.sun.z - ship.earth.z).normalize(); earth.air.visible = s < 2.2;
    { const w = JSON.stringify(q.pins); if (w !== pinsWas) { pinsWas = w; q.pins.forEach((p, n) => { const a = pointOf(p.lat, p.lon); _v.set(...a); _m.compose(_v, _q.setFromUnitVectors(_w.set(0, 1, 0), _v), _w.setScalar(1 / GLOBE.r)); earth.pins.setMatrixAt(n, _m); const who = door().people.get(p.id), c = who && CAST_BY_ID[who.person]; earth.pins.setColorAt(n, new THREE.Color(c ? c.color : 0xffc040)); }); earth.pins.count = q.pins.length; earth.pins.instanceMatrix.needsUpdate = true; if (earth.pins.instanceColor) earth.pins.instanceColor.needsUpdate = true; } earth.pins.visible = q.pins.length > 0 && s < 0.6; }
    gal.dots.visible = W.milky > 0.004; gal.disc.visible = W.disc > 0.004; gal.u.uK.value = kg; gal.u.uO.value.copy(O); gal.u.uLight.value = W.milky; gal.u.uSize.value = mix(1, 0.16, smooth(4.1, 5, s)); gal.du.uLight.value = W.disc;
    gxs.m.visible = W.galaxies > 0.004; gxs.u.uK.value = sc; gxs.u.uO.value.set(...C); gxs.u.uLight.value = W.galaxies * Math.sqrt(W.small); gxs.u.uSize.value = W.small; all.m.visible = W.web > 0.004; all.edge.visible = W.edge > 0.004; all.u.uK.value = sc; all.u.uO.value.set(...C); all.u.uLight.value = W.web; all.eu.uR.value = Math.max(9.6, seat(REACH * 1.12 * sc)); all.eu.uLight.value = W.edge;
    // the lever, the cord
    { const want = -LEVER.swing + (q.l.to + (he.held === 'lever' ? he.pull * 0.5 : 0)) / MAX * LEVER.swing * 2; armV += ((want - armX) * 90 - armV * 15) * Math.min(dt, 0.03); armX += armV * Math.min(dt, 0.03); Z.arm = armX; S.arm.rotation.set(0, -LEVER.a, -armX, 'YXZ'); tug = Math.max(0, tug - dt / 0.8); S.rope.position.y = 1.36 - 0.16 * Math.sin(tug * Math.PI) ** 2; S.rope.rotation.z = 0.02 * Math.sin(T * 0.9); }
    // whoever stands here is lit by the same light
    { const m = (core.x + core.y + core.z) / 3, A = r.def.ambient; for (const l of r.lights) { if (l.of === 'core') { const h = Math.max(core.x, core.y, core.z); l.c[0] = core.x / h; l.c[1] = core.y / h; l.c[2] = core.z / h; l.power = l.base * m * 1.1; } else if (l.of === 'gold') l.power = l.base * (1 - 0.6 * out); else l.power = l.base * (1 - cl); } for (const n of ['lo', 'hi']) for (let c = 0; c < 3; c++) A[n][c] = mix(AMBIENT.day[n][c], AMBIENT.night[n][c], cl); }
    if (f && (slow -= dt) < 0) { slow = 0.9; const b = kit.body(f.id); if (b && b.sign) b.sign('shove', { x: origin.x, z: origin.z }); }
    he.frame(dt, k > 0.95 && (s < 3.45 || (s > 4.5 && s < 5.6)) && (!he.star || Math.abs(L.v) < 1e-3 || he.star.t < 0.1)); caption(dt, L, k); snd.frame(dt, { k, s, v: L.v }); shown = true;
  }
  // what he is looking at now, said once, small, when the trip has come to a step
  const caption = (dt, L, k) => { const at = Math.abs(L.v) < 1e-4 && k > 0.99 ? Math.round(L.s) : -1; if (at >= 0 && at !== said) { said = at; if (at) { if (!cap) { cap = document.createElement('div'); cap.style.cssText = 'position:fixed;left:0;right:0;bottom:15%;text-align:center;pointer-events:none;z-index:3;font:600 19px/1.4 system-ui,sans-serif;color:#ffe2b0;text-shadow:0 1px 4px #000,0 0 14px #000;opacity:0;transition:opacity 1s'; document.body.append(cap); } const [a, b] = word('k_step' + at).split('|'); cap.textContent = ''; const x = document.createElement('div'), y = document.createElement('div'); x.textContent = a; y.textContent = b; y.style.cssText = 'font-weight:400;font-size:14px;opacity:.85'; cap.append(x, y); cap.style.opacity = 1; capT = 5; } } if (at < 0 && Math.abs(L.v) > 0.02) { said = -1; capT = Math.min(capT, 0.01); } if (capT > 0 && (capT -= dt) <= 0 && cap) cap.style.opacity = 0; };
  { const g = kit.gl && kit.gl(); if (g && g.renderer && g.renderer.compile) { await kit.breath(); try { frame(0.001); } catch (e) { console.warn('kula', e); } for (const x of [map, earth.u.uMap.value, earth.u.uNight.value, sky.u.uPic.value]) if (x) { g.renderer.initTexture(x); await kit.breath(); } const was = []; G.traverse((o) => { was.push([o, o.visible]); o.visible = true; }); g.renderer.compile(G, g.cam, g.scene); for (const [o, v] of was) o.visible = v; await kit.breath(); } }   // (every shader made ready before he sees it)
  return {
    frame, wall: he, see() { he.see(kit.gl().cam); },
    hear() { if (!shown) return; shown = false; he.hide(); if (cap) { cap.style.opacity = 0; capT = 0; } snd.off(); },
    on(use, m, who) { const b = kit.body(who); if (m.k === 'cord') { tug = 1; snd.cord(); } if (m.k === 'pull') snd.lever(); if (m.k === 'pin') snd.pin(); if (b && b.sign && (m.k === 'cord' || m.k === 'pull')) b.sign('shove', m.k === 'cord' ? { x: origin.x + cord.x, z: origin.z + cord.z } : { x: origin.x + lever.x, z: origin.z + lever.z }); },
    // --- the plugs
    globe: () => ({ q: GQ.slice(), x: origin.x + C[0], y: origin.y + C[1], z: origin.z + C[2], r: GLOBE.r }), pointOf, placeOf: (x, y, z) => placeOf(GQ, x, y, z), looked: () => he.place(), spots: SPOTS, sky,
    alone: { shut() { own = { k: 1, at: Infinity }; }, open(after = 2) { if (own) own.at = now() + after; }, get on() { return !!own; } },   // (this page alone sees the curtains shut; then, `after` seconds on, they go to where everybody has them)
    photo(tex) { cloth.uPic.value = tex; cloth.uPicK.value = tex ? 1 : 0; }, land, landPlug: plug, get ended() { return st().end; }, Z,
  };
}
