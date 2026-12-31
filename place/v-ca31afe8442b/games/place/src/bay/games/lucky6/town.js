// SREĆNIH 6 IN THE TOWN, one for the page (main.js makes it): the screens (tv.js), the form before him where he sits, everybody's slips: in the rack at their place, in the hand of who walks about with them. His own come up with T wherever he is, also at another machine.
// What is decided, and all money, is book.js in the keeper; here it is only seen, heard and asked for.
import * as THREE from 'three';
import * as R from '../../../lucky6/rules.js';
import { over } from '../../../lucky6/book.js';
import { PLACES, TVS, PAD, STRIP, SHOP, onPad, world } from './seats.js';
import { createTvs } from './tv.js';
import { sheet, slip, form, formAt, wheelOf, money, SW, SH, FW, FH } from './paint.js';
import { shineMat } from '../shine-kit/stuff.js';
import { makeHand } from '../pusher/hand.js';
import { coinArm } from '../../../drops/arm.js';
import { coinIn } from '../../../people/fours.js';
const M4 = THREE.Matrix4, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ease = (u) => u * u * (3 - 2 * u), S = 0.73, SEE = 26, READ = 13, PEN = 0.32;   // m: how near a screen is drawn, a friend's slips are painted; s one number takes to be crossed off
let THE = null; export const the = () => THE;
const place = (spot) => PLACES.find((p) => p.id === spot) || null;
// the slope before seat i, as a matrix: x to his right, y up along it, z out of it
function slope(p, i) { const o = V(...world(...onPad(p, i, 0, 0))), u = V(...world(...onPad(p, i, 1, 0))).sub(o), v = V(...world(...onPad(p, i, 0, 1))).sub(o); return new M4().makeBasis(u, v, u.clone().cross(v)).setPosition(o); }
const strips = () => { const P = [], U = [], I = []; for (let i = 0; i < 4; i++) { const y = (1.5 - i) * STRIP.gap; for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { P.push((a - 0.5) * STRIP.w, y + (b - 0.5) * STRIP.h, 0); U.push(a, 1 - (i + 1 - b) / 4); } I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g; };
const paper = (map) => { const m = new THREE.MeshBasicMaterial({ map, toneMapped: false, side: THREE.DoubleSide }); m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n if (!gl_FrontFacing) diffuseColor.rgb = vec3(.82, .76, .62) * diffuse;'); }; m.customProgramCacheKey = () => 'lucky paper'; return m; };

export function createSlips(o) {
  const { scene, renderer, cam, keeper, w } = o, line = o.line, aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy()), K = () => keeper.S.l6, time = () => keeper.book.time(), mine = () => ((K() && K().p[line().me.id]) || { L: [] }).L;
  const tvs = createTvs({ scene, renderer, w }); let T = 0, outT = 0, on = false, zoom = 0, up = false, at = null, hot = null, handK = 0, wasOut = '', pending = null, told = '';
  const texOf = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t; };

  // ---- a set of slips: one sheet of paper with up to four on it, seen in a rack or in a hand
  class Slips {
    constructor(k = 1) { this.k = k; this.c = sheet(SW * k, SH * 4 * k); this.x = this.c.getContext('2d'); this.x.scale(k, k); this.tex = texOf(this.c); this.mesh = new THREE.Mesh(strips(), paper(this.tex)); this.mesh.matrixAutoUpdate = false; this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.name = 'lucky slips'; scene.add(this.mesh); this.key = ''; this.pen = new Map(); }
    paint(L, t, again = -1) { const r = R.roundAt(t), out = R.ballsOut(R.inRound(t)), code = R.inRound(t) >= R.CODE_AT, pot = K().pot; let pens = ''; for (const [v, a] of this.pen) if (T - a > PEN) this.pen.delete(v); else pens += v + ':' + Math.round((T - a) * 40) + ' '; const key = JSON.stringify(L) + [r, L.some((q) => !over(q) && q.r === r) ? out : 0, code, again, pens, ...L.map((q) => R.jackOf(pot, q.s))].join(); if (key === this.key) return; this.key = key; const h = {}; for (const [v, a] of this.pen) h[v] = clamp((T - a) / PEN);
      this.x.clearRect(0, 0, SW, SH * 4); L.forEach((q, i) => { this.x.save(); this.x.translate(0, i * SH); this.x.beginPath(); this.x.rect(0, 0, SW, SH); this.x.clip(); slip(this.x, q, { r, out, code, pot, hot: h, again: again === i }, w); this.x.restore(); }); this.tex.needsUpdate = true; this.mesh.geometry.setDrawRange(0, L.length * 6); }
    free() { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.tex.dispose(); }
  }
  const own = new Slips(1), others = new Map(), near1 = new THREE.Mesh(new THREE.PlaneGeometry(STRIP.w, STRIP.h), own.mesh.material); near1.matrixAutoUpdate = false; near1.visible = false; near1.renderOrder = 2; scene.add(near1);
  const hmat = shineMat(renderer, { gloss: 0.5 }), hand = makeHand(hmat, { pose: 'pinch', k: 0.72, sleeve: 0.5 }), H = new THREE.Group(); H.matrixAutoUpdate = false; H.add(hand.mesh); H.visible = false; scene.add(H);

  // ---- the form
  const f = { n: [], s: 100, of: 5 }, fc = sheet(FW, FH), fx = fc.getContext('2d'), ftex = texOf(fc), pad = new THREE.Mesh(new THREE.PlaneGeometry(PAD.w, PAD.h), paper(ftex)); pad.matrixAutoUpdate = false; pad.visible = false; pad.name = 'lucky form'; scene.add(pad); let fkey = '';
  const blank = sheet(FW / 2, FH / 2), bx = blank.getContext('2d'); bx.scale(0.5, 0.5); form(bx, { n: [], s: 100, of: 5 }, { left: 1, slips: 0, pot: 0 }, w, true); const all = new THREE.InstancedMesh(new THREE.PlaneGeometry(PAD.w, PAD.h), paper(texOf(blank)), PLACES.length * 2); PLACES.forEach((p, i) => [0, 1].forEach((s) => all.setMatrixAt(i * 2 + s, slope(p, s).multiply(new M4().makeTranslation(0, 0, 0.0115))))); all.name = 'lucky blanks'; all.computeBoundingSphere(); scene.add(all);
  const live = () => mine().filter((q) => !over(q)).length, cost = () => f.s * f.of, why = () => (live() >= R.SLIPS ? w(['4 LISTIĆA VEĆ IGRAJU', '4 SLIPS ARE PLAYING']) : f.n.length >= R.PICK && o.pocket() < cost() ? w(['NEMAŠ TOLIKO PARA', 'NOT ENOUGH MONEY']) : '');
  function paintForm(t) { const left = R.TIME.BET - R.inRound(t), s = { hot, pot: K().pot, left, slips: live(), no: why() }, key = JSON.stringify([f, hot, Math.floor(s.pot), left > 0 ? Math.ceil(left) : 0, s.slips, s.no, w(['a', 'b'])]); if (key !== fkey) { fkey = key; form(fx, f, s, w); ftex.needsUpdate = true; } }
  const id = () => Array.from({ length: 10 }, () => 'abcdefghijkmnpqrstuvwxyz23456789'[Math.floor(Math.random() * 32)]).join(''), ask = (a) => { if (pending && T - pending.t < 1.5) return; pending = { t: T, id: a.as || a.id }; line().ask({ k: 'l6', ...a }); }, click = (p = 1) => o.sound('lucky_tap', o.spots[at.spot].at, { note: Math.round(p) });
  const pick = (v) => { const i = f.n.indexOf(v); if (i >= 0) f.n.splice(i, 1); else if (f.n.length < R.MOST) f.n.push(v); else return; click(i >= 0 ? 0 : Math.min(7, f.n.length)); }, stakeBy = (d) => { const i = clamp(R.STAKES.indexOf(f.s) + d, 0, R.STAKES.length - 1); if (R.STAKES[i] !== f.s) { f.s = R.STAKES[i]; click(d > 0 ? 3 : 1); } }, ofBy = (d) => { const n = clamp(f.of + d, 1, R.ROUNDS); if (n !== f.of) { f.of = n; click(d > 0 ? 3 : 1); } };
  function press(k) {
    if (k[0] === 'n' && k.length < 4) return pick(+k.slice(1)); if (k[0] === 'c' && k.length === 2) { const L = R.ofColour(+k[1]); f.n = f.n.length === 6 && L.every((v) => f.n.includes(v)) ? [] : L; return click(5); }
    if (k === 'all') { const m = Math.max(R.PICK, f.n.length), L = []; while (L.length < m) { const v = 1 + Math.floor(Math.random() * R.N); if (!L.includes(v)) L.push(v); } f.n = L.sort((a, b) => a - b); return click(6); } if (k === 'clear') { f.n = []; return click(0); } if (k === 'tv') return screen(); if (k === 'sm') return stakeBy(-1); if (k === 'sp') return stakeBy(1); if (k === 'om') return ofBy(-1); if (k === 'op') return ofBy(1);
    if (k === 'pay') { if (f.n.length < R.PICK || why()) { o.sound('lucky_no', o.spots[at.spot].at); return; } ask({ do: 'buy', id: id(), n: [...f.n].sort((a, b) => a - b), s: f.s, of: f.of }); }
  }

  // ---- where he sits and what he looks at (up at the screen: a little to the left of it, his slips are held there)
  const views = {}; for (const p of PLACES) { const L = p.seats.map((q, i) => { const eye = p.stand ? 1.62 : 1.31, back = p.stand ? 0.1 : 0.02, a = world(q[0] - Math.sin(p.look) * back, 0, q[1] - Math.cos(p.look) * back), tv = TVS[p.tv], c = V(...world(tv.x, tv.y, tv.z)), n = V(Math.sin(SHOP.yaw + tv.yaw), 0, Math.cos(SHOP.yaw + tv.yaw)), P0 = V(a[0], a[1] + eye, a[2]), m = V(...world(...onPad(p, i, -0.07, 0.03))), to = c.clone().sub(P0).normalize(), d = m.clone().sub(P0).normalize(); d.lerp(to, 0.36).normalize(); return { a: P0, la: P0.clone().addScaledVector(d, 2), b: c.clone().addScaledVector(n, tv.h * S * 1.2).addScaledVector(V(n.z, 0, -n.x), -tv.w * S * 0.09), lb: c.clone().addScaledVector(V(n.z, 0, -n.x), -tv.w * S * 0.09) }; }); views[p.id] = L; }
  const C = { at: [0, 0, 0], look: [0, 0, 1], sway: 0.35 }, tmp = V(), tmp2 = V();
  function camOf(spot) { const i = Math.max(0, keeper.machine(spot).seats.indexOf(line().me.id)), q = views[spot][i], k = ease(zoom); tmp.lerpVectors(q.a, q.b, k); tmp2.copy(q.la).lerp(q.lb, k); C.at = tmp.toArray(); C.look = tmp2.toArray(); C.sway = 0.35 - 0.25 * k; return C; }
  function screen(v = !up) { if (at && up !== v) { up = v; o.sound('lucky_tap', o.spots[at.spot].at, { note: v ? 4 : 2 }); } }
  const ray = new THREE.Ray(), inv = new M4(), hit = V(), Z = new THREE.Plane(V(0, 0, 1), 0), onto = (rc, mesh) => { ray.copy(rc.ray).applyMatrix4(inv.copy(mesh.matrixWorld).invert()); return ray.direction.z < 0 && ray.intersectPlane(Z, hit) ? hit : null; };
  const stripAt = (rc) => { if (!own.mesh.visible) return null; const q = onto(rc, own.mesh); if (!q || Math.abs(q.x) > STRIP.w / 2) return null; const i = Math.floor(2 - q.y / STRIP.gap); if (i < 0 || i >= mine().length || Math.abs(q.y - (1.5 - i) * STRIP.gap) > STRIP.h / 2) return null; return { i, u: q.x / STRIP.w + 0.5, v: 0.5 - (q.y - (1.5 - i) * STRIP.gap) / STRIP.h }; };
  let over1 = -1, again = -1, aim = null;
  function point(rc, type) {
    if (!at) return null; const down = type === 'pointerdown', s = stripAt(rc); aim = null; over1 = again = -1; if (s) { const q = mine()[s.i], done = over(q); over1 = s.i; hot = null; if (done) again = s.i; if (type === 'back') { if (done) { ask({ do: 'toss', id: q.id }); o.sound('scratch_bin', o.spots[at.spot].at); } return true; } if (done && down) { if (o.pocket() < q.s * q.of) o.say(o.none()); else ask({ do: 'again', id: q.id, as: id() }); } return done ? {} : true; }
    if (type === 'back') { screen(); return true; } if (up) { hot = null; if (down) screen(false); return {}; }
    const q = onto(rc, pad); if (q && Math.abs(q.x) < PAD.w / 2 && Math.abs(q.y) < PAD.h / 2) { const a = (q.x / PAD.w + 0.5) * FW, b = (0.5 - q.y / PAD.h) * FH; aim = wheelOf(a, b); const k = formAt(a, b); hot = k === 'stake' || k === 'rounds' ? null : k; if (!hot) return null; if (down) press(hot); return {}; }
    hot = null; if (at.p) { ray.copy(rc.ray).applyMatrix4(inv.copy(tvM[at.p.tv]).invert()); if (ray.direction.z < 0 && ray.intersectPlane(Z, hit) && Math.abs(hit.x) < TVS[at.p.tv].w * S / 2 && Math.abs(hit.y) < TVS[at.p.tv].h * S / 2) { if (down) screen(true); return {}; } } return null;
  }
  const tvM = TVS.map((t) => { const m = new M4().makeRotationY(SHOP.yaw + t.yaw); return m.setPosition(...world(t.x, t.y, t.z)); });
  const wheel = (d) => { if (aim === 's') stakeBy(d); else if (aim === 'o') ofBy(d); else screen(d > 0); return true; };

  // ---- what the keeper said
  let away = null;   // (what came in before he stepped out of the dark, what went by without him: one list, told once he sees)
  function say(e) { // his slips, his money
    if (!o.out() && !e.buy && !e.toss) { (away = away || []).push(...(e.H || [])); return; } if (e.away && !e.told) { (away = away || []).push(...(e.H || [])); return; }
    const H = e.H || [], sum = H.reduce((s, h) => s + h.n, 0), jack = H.reduce((s, h) => s + h.jack, 0); if (sum + jack) o.along(sum + jack, true);
    if (e.away) { const D = H.filter((h) => h.end); if (!D.length) return; const L = D.filter((h) => h.w || h.jack).sort((a, b) => b.w + b.jack - a.w - a.jack), T0 = D.reduce((s, h) => s + h.w + h.jack, 0); o.say([w([`Dok te nije bilo: ${D.length} ${D.length === 1 ? 'kolo' : 'kola'} na tvojim listićima, ${T0 ? '+' + money(T0) : 'ništa'}`, `While you were away: ${D.length} ${D.length === 1 ? 'round' : 'rounds'} on your slips, ${T0 ? '+' + money(T0) : 'nothing'}`]), ...L.slice(0, 5).map((h) => (h.jack ? w(['DŽEKPOT +', 'JACKPOT +']) + money(h.jack) : `x${h.x}  +${money(h.w)}`)), L.length > 5 ? '…' : ''].filter(Boolean).join('\n'), 9); if (T0) o.sound('coins_out'); return; }
    if (jack) { o.sound('lucky_jackpot'); o.say(w(['DŽEKPOT! Tvoj kod je izvučen: +', 'JACKPOT! Your code came up: +']) + money(jack), 9); } else if (sum) { const x = Math.max(...H.map((h) => (h.n ? h.x : 0))); o.sound(x >= 40 ? 'lucky_big' : 'lucky_win'); if (at) o.cheer(x >= 100 ? 0.9 : x >= 20 ? 0.5 : 0); }
    if (H.some((h) => h.done) && !jack && !sum && !live()) o.say(at ? w(['Listić je odigran. Klikni PONOVI na njemu za isto.', 'The slip has run out. Click AGAIN on it for the same.']) : w(['Listić je odigran.', 'Your slip has run out.']), 3.4);
    if (e.buy) { pending = null; if (e.id) f.n = []; o.sound('lucky_print', at && o.spots[at.spot].at); } if (e.toss) pending = null;
  }

  // ---- the hand
  const holds = (who) => { const r = line() && line().room; return !!(r && r.get && r.get('slips:' + who)); }, tell = (v) => { const r = line().room; if (r && r.fact && told !== v) { told = v; r.fact('slips:' + line().me.id, v ? 1 : null, { tie: true }); } };
  function toggle(v = !on) { if (v && !mine().length) { o.say(w(['Nemaš listić. Popuni ga u kladionici.', 'You have no slip. Fill one at the betting shop.']), 3); return; } on = v; if (on) { const h = o.hands(); if (h && h.held.cur) h.held.pick(''); } o.sound('lucky_paper'); }
  const O = V(), AX = V(), M = new M4(), HM = new M4(), Q = V(), X = V(), Y = V(0, 1, 0);
  THE = {
    tvs, f, own, others, press, screen, cam: camOf, point, wheel, toggle, get on() { return on; }, get up() { return up; }, get zoom() { return zoom; }, live, views, time,
    told(e) { const me = line().me.id; if (e.k === 'l6' && e.who === me) say(e); if (e.k === 'no' && e.l6 && e.who === me) { pending = null; o.sound('lucky_no'); if (e.why === 'slips') o.say(w(['Već ti igraju 4 listića.', 'Four of your slips are playing already.']), 3); if (e.why === 'seat') o.say(w(['Sedi za sto ili stani na uplatu.', 'Sit at a table or stand at the counter.']), 3); } },
    // after held/ has said what is in everybody's hand: the friends who walk about with their slips out hold them up as a coin is held
    bodies() { for (const [who, e] of o.friends().W) if (holds(who) && !e.w.b.has) { e.w.b.has = 'slips'; e.w.b.inHand = coinArm; } },
    // the camera stands where it will for this picture
    frame(dt) {
      T += dt; if (!line() || !K()) return; if (away && o.out() && (outT += dt) > 1.2) { const H = away; away = null; if (H.length) say({ away: 1, told: 1, H }); } const t = time(), me = line().me.id, spot = o.seated(), p = place(spot), L = mine(), r = R.roundAt(t), out = R.ballsOut(R.inRound(t)); if (!!at !== !!p || (at && at.spot !== spot)) { at = p ? { spot, p, seat: Math.max(0, keeper.machine(spot).seats.indexOf(me)) } : null; up = false; if (!p) { hot = null; over1 = again = -1; } zoom = 0; }
      zoom = clamp(zoom + (up ? dt : -dt) * 2.2); const cx = cam.position.x, cz = cam.position.z, shop = Math.hypot(cx - world(0, 0, 0)[0], cz - world(0, 0, 0)[2]), near = shop < SEE;
      const nums = new Set(); for (const q of L) if (!over(q) && q.r === r) for (const v of q.n) nums.add(v); tvs.frame(dt, t, near, { pot: K().pot, mine: nums, key: [...nums].join('.') }); all.visible = near;
      // a ball has landed: it is heard in the shop, his numbers wherever he is
      const now = r + '/' + out; if (now !== wasOut) { const [r0, o0] = wasOut.split('/').map(Number), step = r0 === r && out === o0 + 1; wasOut = now; if (step && !document.hidden) { const b = R.draw(r).balls[out - 1], tv = shop < 11 && TVS.map((q) => world(q.x, q.y, q.z)).sort((a, c) => Math.hypot(a[0] - cx, a[2] - cz) - Math.hypot(c[0] - cx, c[2] - cz))[0]; if (tv) o.sound('lucky_ball', tv); if (nums.has(b)) { own.pen.set(b, T); const c = Math.max(...L.filter((q) => !over(q) && q.r === r && q.n.includes(b)).map((q) => q.n.filter((v) => R.draw(r).at[v] && R.draw(r).at[v] <= out).length)); if (tv || handK > 0.5) o.sound('lucky_ding', null, { note: Math.min(6, c) - 1 }); } } }
      // his own: before him on the slope, or in his hand (T, and whenever he looks up at the screen)
      const show = L.length && (on || (at && up)) && !o.busy(); if (on && !L.length) on = false; handK = clamp(handK + (show ? dt : -dt) * 4); tell(!!on && !at); own.paint(L, t, again); const lit = o.light ? clamp(0.5 + o.light(cx, cam.position.y - 0.4, cz) * 0.6, 0.55, 1) : 1; own.mesh.material.color.setScalar(at ? 0.95 : lit);
      const held = handK > 0.01 && L.length; H.visible = !!held; near1.visible = false; own.mesh.visible = !!held || (!!at && L.length > 0);
      if (held) { const k = ease(handK), n = L.length, sc = [1.5, 1.25, 1.05, 0.92][n - 1], asp = Math.min(1, cam.aspect / 1.5), y0 = -0.262 + n * STRIP.gap * sc / 2; M.makeRotationFromEuler(new THREE.Euler(-0.12, 0.16, 0.035)); M.setPosition((-0.445 + STRIP.w * sc / 2) * asp, y0 - (1 - k) * 0.45 + Math.sin(T * 1.3) * 0.0015, -0.44); HM.copy(cam.matrixWorld).multiply(M); own.mesh.matrix.copy(HM).multiply(new M4().makeTranslation(0, -(1.5 - (n - 1) / 2) * STRIP.gap * sc, 0)).multiply(new M4().makeScale(sc, sc, sc)); own.mesh.updateMatrixWorld(true);
        H.matrix.copy(HM); H.updateMatrixWorld(true); Q.set(0.067 * sc, -n * STRIP.gap * sc / 2 + 0.012, 0); hand.mesh.visible = true; hand.over(Q, [0.42, -0.9, 0.1], 0, [0, 0, 1]); }
      else if (own.mesh.visible) { own.mesh.matrix.copy(slope(at.p, at.seat)).multiply(M.makeTranslation(PAD.rack, 0, 0.0145)); own.mesh.updateMatrixWorld(true); if (over1 >= 0 && over1 < L.length) { near1.visible = true; const uv = near1.geometry.attributes.uv; [[0, 1], [1, 1], [0, 0], [1, 0]].forEach(([a, b], i) => uv.setXY(i, a, 1 - (over1 + 1 - b) / 4)); uv.needsUpdate = true; near1.matrix.copy(slope(at.p, at.seat)).multiply(M.makeTranslation(PAD.rack + 0.13, clamp((1.5 - over1) * STRIP.gap, -0.09, 0.12), 0.075)).multiply(new M4().makeScale(2.1, 2.1, 2.1)); near1.updateMatrixWorld(true); } }
      pad.visible = !!at; if (at) { pad.matrix.copy(slope(at.p, at.seat)).multiply(M.makeTranslation(0, 0, 0.016)); pad.updateMatrixWorld(true); paintForm(t); }
      // everybody else's
      const here = new Set(); for (const who of line().people.keys()) { if (who === me) continue; const q = K().p[who], l = q ? q.L : []; if (!l.length) continue; const s = o.spotOf(who), pl = place(s), e = o.friends().W.get(who); let m = null; if (pl) { const i = Math.max(0, keeper.machine(s).seats.indexOf(who)); m = slope(pl, i).multiply(new M4().makeTranslation(PAD.rack, 0, 0.0145)); }
        else if (e && holds(who) && e.w.b.has === 'slips' && e.w.b.arms[1].shape === 'novcic' && e.w.b.arms[1].w > 0.55) { coinIn(e.w.b, 1, O, AX); /* (the printed side to whoever stands before him: everybody may read it) */ const b = line().at(who), y = b ? b.yaw : Math.atan2(cx - O.x, cz - O.z); X.set(Math.cos(y), 0, -Math.sin(y)); m = new M4().makeBasis(X, Y, V(Math.sin(y), 0, Math.cos(y))).setPosition(O.x, O.y + (l.length * STRIP.gap * 0.8) / 2 - 0.01 - (1.5 - (l.length - 1) / 2) * STRIP.gap * 0.8, O.z).multiply(new M4().makeScale(0.8, 0.8, 0.8)); }
        if (!m || Math.hypot(m.elements[12] - cx, m.elements[14] - cz) > READ * 2) continue; here.add(who); let S1 = others.get(who); if (!S1) others.set(who, S1 = new Slips(0.5)); if (!S1.key || Math.hypot(m.elements[12] - cx, m.elements[14] - cz) < READ) S1.paint(l, t); S1.mesh.visible = true; S1.mesh.matrix.copy(m); S1.mesh.updateMatrixWorld(true); }
      for (const [who, s] of others) if (!here.has(who)) { if (line().people.has(who)) s.mesh.visible = false; else { s.free(); others.delete(who); } }
    },
  };
  return THE;
}
