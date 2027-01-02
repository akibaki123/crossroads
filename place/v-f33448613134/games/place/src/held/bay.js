// THE WHEEL IN THE CASINO TOWN (his 29 Dec: "leave pistol do other"): index.js, list.js and the hologram watch put into the bay (bay/main.js) as drops/bay.js puts the floor there. Empty hands, coins, the watch; the pistol stays in the house.
// Who holds what is WIRE.S, the same for everybody in the town: acts 'house/held' of the town's own room (bay/core/line.js), a part of what who comes in is given. What the watches show is the room's fact `holo:<id>`, as in the house's door.
// His own body (drops/bay.js `him`) is seen as in the house, when he looks down at himself on his own feet (his 31 Dec): `whole`, main.js says when. Lying there with the watch up: only his arms. Sitting, riding, flying, swimming: nothing of him.
// At a table where it may be used (poker) the watch comes up from the same wheel (table.js), his eyes go down into his chair, and everybody there sees it (o.table(): { mates, pic, eye } while he sits at one).
// The puma, while it is out, is on the ring too, and first on it for whoever it has got (his 31 Dec: "can i watch cougar when im down"): the one time the watch comes up for somebody on the floor.
// The watch in the town: whoever is in the town is on its ring, and last a passer-by of the crowd (the house has its cat there), another one each time he is turned to.
import * as THREE from 'three';
import { Held } from './index.js';
import { TableWheel } from './table.js';
import { SeatedWatch } from '../watch/seated.js';
import { THINGS } from './list.js';
import { HoloWatch } from '../watch/index.js';
import { Eyes, eyeOf } from '../watch/eyes.js';
import { CAT, FEEL } from '../watch/feel.js';
import { LEGS } from '../bay/core/walk.js';
import { Many } from '../bay/core/many.js';
import { EYE } from '../plan.js';
import { WORDS } from '../words.js';
Object.assign(WORDS, { w_passer: ['prolaznik', 'a passer-by'], w_puma: ['PUMA', 'THE COUGAR'] });
export const PUMA = 'puma';
const SIGN_AT = { bird: [0.23, -0.06, 0.39], ok: [0.24, -0.07, 0.39], wag: [0.22, -0.07, 0.39], wave: [0.25, -0.05, 0.39], point: [0.12, -0.19, 0.6], slit: [0.05, -0.2, 0.34], clap: [0.06, -0.22, 0.43] };   // (m from his eyes, where the middle of his hand is in a sign: right, up, ahead; gait.js put)
const PI = Math.PI, _e = new THREE.Euler(0, 0, 0, 'YXZ'), wrap = (a) => a - 2 * PI * Math.round(a / (2 * PI));
export const TOWN = { HERE: THINGS.filter((t) => t.id !== 'gun'), LINGER: 0.6, BACK: 0.13, SHORT: 1.58, PEEK: 12, FAR: 600, RATE: [10, 15, 20] };   // s his arms are still seen after his hands are empty; m his shoulders are behind his eyes; whose own eyes are lower than so many m; m round the one he looks through the machines move on this page too; pictures a second in the hologram, low, middle, high (one costs as much as the town's own: 170 to 190 draws, up to 570 thousand triangles)

// what the town's line hands over (openLine `held`): made before the line, so nothing said early is lost
export const wireOf = () => ({ S: {}, f: { act: [], leave: [] }, on(n, f) { this.f[n].push(f); }, tell(n, d) { for (const f of this.f[n]) f(d); }, load(d) { for (const k in this.S) delete this.S[k]; Object.assign(this.S, d || {}); } });

// somebody of the crowd, to look through
class Passer {
  constructor(crowd) { this.crowd = crowd; this.i = -1; }
  ok(i) { const c = this.crowd(), p = c && c.sim.L[i], e = c && c.look.P[i]; return !!p && e.shown && !(e.gone > 0.5) && !['gone', 'out', 'fall', 'held', 'flung', 'hauled', 'down', 'caught', 'hide'].includes(p.st); }
  next(at) { const c = this.crowd(); if (!c) return; const L = []; c.look.P.forEach((e, i) => { if (i !== this.i && this.ok(i)) L.push([Math.hypot(e.x - at.x, e.z - at.z) + (e.v > 0.3 ? 0 : 25), i]); }); L.sort((a, b) => a[0] - b[0]); const q = L[(Math.random() * Math.min(8, L.length)) | 0]; if (q) this.i = q[1]; }   // (one near him, best one who walks)
  get o() { if (!this.ok(this.i)) return null; const e = this.crowd().look.P[this.i]; return e; }
}
class TownEyes extends Eyes {
  constructor(h) { super(h); this.cam.near = 0.08; this.cam.far = TOWN.FAR; }
  room() { return 'town'; }
  of(id) {
    const { door, passer, sunk } = this.h, o = this.o; o.q = o.q || new THREE.Quaternion(); if (id == null) return { none: 'nobody' };
    if (id === CAT) { if (!passer.o) passer.next(this.h.me()); const e = passer.o; if (!e) return { none: 'gone' }; o.x = e.x + Math.sin(e.yaw) * 0.24; o.y = e.y + 1.6 * e.k - sunk(); o.z = e.z + Math.cos(e.yaw) * 0.24; o.q.setFromEuler(_e.set(-0.06, e.yaw + PI, 0)); o.fov = 66; o.flags = 0; return o; }
    // its eyes: over its teeth, a little before them (its own head isn't drawn meanwhile, `see`); its nose goes down to whoever it holds, so does the look
    if (id === PUMA) { const c = this.h.puma(); if (!c) return { none: 'gone' }; const { at, yaw } = c, s = Math.sin(yaw), q = Math.cos(yaw), low = Math.max(0, Math.min(1, (0.75 - (at.y - c.y)) / 0.5)); o.x = at.x + s * 0.1; o.y = Math.max(c.y + 0.3, at.y + 0.14); o.z = at.z + q * 0.1; o.q.setFromEuler(_e.set(-0.08 - 0.4 * low, yaw + PI, 0)); o.fov = 78; o.flags = 0; return o; }
    if (!door.people.get(id)) return { none: 'gone' }; const f = door.follow('eye:' + id); if (f && f.id === id && f.v.length >= 9 && f.age < 1.2) return eyeOf(f.v, o);
    const a = door.at(id); if (!a) return { none: 'gone' }; o.x = a.x; o.y = a.y + LEGS.eye; o.z = a.z; o.q.setFromEuler(_e.set(a.pitch || 0, a.yaw + PI, 0)); o.fov = 70; o.flags = 0; return o;
  }
}
class TownWatch extends HoloWatch {
  point(id, by) { if (id === CAT) this.h.passer.next(this.eye); super.point(id, by); }
  list() { const L = super.list(); if (this.h.puma()) L.push(PUMA); return L; }
  here(id) { return id === PUMA ? !!this.h.puma() : super.here(id); }
  where(id) { if (id !== PUMA) return super.where(id); const c = this.h.puma(); return c ? { x: c.at.x, z: c.at.z } : null; }
  who(id) { return id === PUMA ? [this.h.name(id), '#ff5a3c'] : super.who(id); }
  // (it has got him: the watch that comes up is on it, and open)
  raise() { if (!this.up && this.h.lain() && this.h.puma()) { this.t = PUMA; this.was = true; } super.raise(); }
  stream(cam) { super.stream(cam, null); }   // (his friends see him where he stands, his eyes in the middle of him: through them nothing of him is drawn)
}

// o: { whole(): his body is seen, lain(): the puma has got him and he lies there with his eyes open, wire, scene, renderer, cam, place, line(), friends(), crowd(), floor(), me: the Walk, spotOf(id), sound: ../bay/sound, t, params, quality, has, free(): he is on his feet and nothing else is going on, say }
export function townHands(o) {
  FEEL.rate = TOWN.RATE[o.quality] || 15; const { wire, scene, cam, place, me, t } = o, line = o.line, R = () => line().room, people = () => line().people; let own = null, linger = 0, T = 0, lastY = null, high = false, lastYaw = 0, lastPitch = 0, wheelAt = 0, out = null;
  const door = { get me() { return line() && line().me; }, get people() { return people(); }, on: (n, f) => wire.on(n, f), act: (use, m) => R().act(use, m), at: (id) => line().at(id), follow: (k) => R().follow(k), stream: (k, v) => R().stream(k, v), holo: (v) => R().fact('holo:' + line().me.id, v, { tie: true }), holoOf: (id) => R().get('holo:' + id) || null };
  const walker = (id) => (id === line().me.id ? own : (o.friends().W.get(id) || {}).w) || null, sitting = (id) => !!o.spotOf(id) || !!((o.friends().W.get(id) || {}).lies > 0);
  const held = new Held({ S: wire.S, door, list: TOWN.HERE, save: { get: () => o.has || 'all' }, name: t, body: (id) => { const w = walker(id); return w ? w.b : null; }, down: sitting, may: o.free, busy: () => {}, changed: () => {}, things: { get watch() { return watch; }, get floor() { return o.floor(); }, walk: () => me, guests: null, eye: null } });
  // its sounds go the town's way to his ears
  const snd = { get on() { const A = o.sound.inside.ctx; return !!A && A.state === 'running' && o.sound.loudness() > 0; }, ctx: () => o.sound.inside.ctx, spot(x, z, near) { const A = snd.ctx(), g = A.createGain(), d = Math.hypot(x - cam.position.x, z - cam.position.z); g.gain.value = o.sound.loudness() / (1 + (d / near) ** 2); g.connect(A.destination); setTimeout(() => g.disconnect(), 1500); return g; }, noise() { const A = snd.ctx(); if (!out) { out = A.createBuffer(1, A.sampleRate, A.sampleRate); const d = out.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } return out; } };
  const beast = { at: null, yaw: 0, y: 0 }, puma = () => { const c = o.crowd(), G = c && c.gore; if (!G || !c.sim.beast || !G.cat || !G.last || !G.cat.mesh.visible) return null; beast.at = G.cat.mouth; beast.yaw = G.last.yaw; beast.y = G.cat.mesh.position.y; return beast; }; let hidCat = null;
  const passer = new Passer(o.crowd), ground = (x, z, y) => { const f = place.floorAt(x, z, y); return f && f.kind !== 'water' && Math.abs(f.y - y) < 0.6 ? f.y : y; };
  const folk = { get W() { return o.friends().W; }, get: (id) => (o.friends().W.get(id) || {}).w || null }, eyeCam = (c) => { Many.cam = c; const s = o.crowd() && o.crowd().look.seen; if (s) s.cam = c; place.see && place.see(c); };
  const home = { near: () => true, peek: null, wants: null }, cat = { get way() { return !!o.crowd(); }, get o() { return passer.o; } };
  const h = { scene, renderer: o.renderer, cam, house: home, door, snd, crowd: folk, params: o.params, me: () => own, passer, puma, lain: o.lain, sunk: () => me.sink, charm: () => ({ cat }), at: () => ({ id: 'town' }), name: (id) => (id === CAT ? t('w_passer') : id === PUMA ? t('w_puma') : (people().get(id) || {}).name || ''), toggle: () => held.toggle('watch'), loosen: () => document.exitPointerLock(),
    wall: (q) => { if (!tab && place.blocked(q.x, q.z, me.y, 0.03)) q.x += 1; }, see: () => { eyeCam(watch.eyes.cam); if (watch.t === PUMA) { hidCat = o.crowd().gore.cat.mesh; hidCat.visible = false; } return new Map([['town', 1]]); }, lamps: () => () => {}, back: () => { eyeCam(cam); if (hidCat) hidCat.visible = true; hidCat = null; for (const e of o.friends().W.values()) e.w.see(true); } };
  h.eyes = new TownEyes({ ...h, crowd: undefined, me: () => me }); const watch = new TownWatch(h);
  const eye = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 }, dir = new THREE.Vector3();
  let atTable = false, tab = null; const seat = new SeatedWatch({ watch, door, body: walker, mates: () => (tab ? tab.mates() : []), cam, pic: (on) => { if (tab) tab.pic(on); } }), ring = new TableWheel({ held, up: () => atTable, set: (on) => { atTable = on; watch.was = on ? false : watch.was; } });
  // all of him, on his own feet, as in the house: his eyes EYE.out before his middle (main.js moves them on as he looks down). Gone while his eyes are not on his shoulders (into a chair and out of it)
  const foot = (x, z) => { const f = place.floorAt(x, z, me.y); return f && f.kind !== 'water' && Math.abs(f.y - me.y) < 0.6 ? f.y : me.y; };
  const all = (dt) => {
    const s = Math.sin(me.yaw), c = Math.cos(me.yaw), b = own.b, y = Math.min(me.y + 0.3, Math.max(me.y - 0.3, o.stood())), dy = lastY === null ? 0 : me.y - lastY; own.bare = false; own.shadow2.visible = true; b.up = !me.on; b.air = me.on ? 0 : Math.max(0, me.y - foot(me.x, me.z));
    if (o.lifted() && !b.fresh) { for (const l of b.legs) { l.y += dy; l.fy += dy; } b.hipY += dy; }   // (the lift: the floor under his feet goes with him)
    own.move(dt, { x: me.x - s * EYE.out, y, z: me.z - c * EYE.out, yaw: me.yaw, pitch: me.pitch }, foot, null); const n = b.k.neck.elements, dx = n[12] - cam.position.x, dz = n[14] - cam.position.z; own.show(dx * s + dz * c < 0.06 && Math.hypot(dx, dz) < 0.75 && n[13] < cam.position.y + 0.04);
  };
  // his arms alone: where his shoulders would be under his eyes
  const arms = (dt) => { const look = atTable || tab ? eye : me, s = Math.sin(look.yaw), c = Math.cos(look.yaw), y = cam.position.y - (own.tall || (own.tall = own.b.eye.y - own.b.y)), at = { x: cam.position.x - s * TOWN.BACK, y, z: cam.position.z - c * TOWN.BACK, yaw: look.yaw, pitch: look.pitch }; own.bare = true; own.move(dt, at, () => y, null); };
  // A SIGN WHERE NOTHING OF HIM IS SEEN (at a game, on the boat, in the air): only his arm, in the corner of the picture, so that it is over nothing he plays with: side 1 right, -1 left (then it is his left hand). He is posed by himself at the middle of the world and carried to the camera
  const SEAT = { X: 0.8, Y: -0.66, LOW: [0.9, -0.84], BIG: [1.5, 1.2], BRIGHT: 1.9, EYE: new THREE.Vector3(), M: new THREE.Matrix4(), N: new THREE.Matrix4() }; let side = 1, low = false, carried = false; const glow = new Map();   // (BIG: how many times his hand's own size, in the corner and deep in it; BRIGHT: and how many times the light that falls on it there, for the town's lamps are mostly behind it. Its colours are turned up, no lamp is added)
  const bright = (on) => own.root.traverse((m) => { if (!m.isMesh) return; if (!on) { if (m.userData.plain) { m.material = m.userData.plain; m.userData.plain = null; } return; } const a = m.material; if (!a || !a.isMeshLambertMaterial || m.userData.plain) return; let b = glow.get(a); if (!b) { b = a.clone(); b.onBeforeCompile = a.onBeforeCompile; b.customProgramCacheKey = a.customProgramCacheKey; b.color.copy(a.userData.own || a.color).multiplyScalar(SEAT.BRIGHT); glow.set(a, b); } m.userData.plain = a; m.material = b; });
  const loose = () => { if (!carried) return; carried = false; bright(false); own.root.matrixAutoUpdate = true; own.root.updateMatrix(); own.root.traverse((m) => { if (m.isSkinnedMesh) m.bindMode = 'attached'; }); own.b.fresh = true; lastY = null; };
  const corner = (dt) => {
    if (!carried) { carried = true; bright(true); own.b.fresh = true; own.root.traverse((m) => { if (m.isSkinnedMesh) { m.bindMode = 'detached'; m.bindMatrixInverse.copy(m.bindMatrix).invert(); } }); } own.bare = true; own.move(dt, { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 }, () => 0, null);
    const e = own.b.eye, z = SIGN_AT[own.b.sg ? own.b.sg.g : 'bird'] || SIGN_AT.bird, h = Math.tan(cam.fov * PI / 360) * (z[2] + 0.1), x = (low ? SEAT.LOW[0] : SEAT.X) * h * cam.aspect, k = SEAT.BIG[low ? 1 : 0], M = SEAT.M.makeScale(-side * k, k, -k), dx = side * x - side * z[0] * k, dy = (low ? SEAT.LOW[1] : SEAT.Y) * h - z[1] * k;   // (his front is +z and his right hand at -x: turned round he looks into the picture; not turned but mirrored it is the other hand)
    SEAT.N.makeTranslation(-e.x, -e.y, -e.z); M.multiply(SEAT.N); M.premultiply(SEAT.N.makeTranslation(dx, dy, z[2] * (k - 1) - 0.1)); own.root.matrixAutoUpdate = false; own.root.matrix.multiplyMatrices(cam.matrixWorld, M); own.root.matrixWorldNeedsUpdate = true;
  };
  return {
    // one of the signs (keys 1 to 7, bay/main.js); s: on which side of the picture, where only his hand is seen; deep: further into the corner, where what he plays with fills the picture
    sign(g, s = 1, deep = false) { if (!own || o.floor().busy) return; side = s < 0 ? -1 : 1; low = deep; own.b.sign(g); }, get cornered() { return carried; },
    held, watch, passer, ring, seat, get seatedUp() { return !!tab && atTable; }, get own() { return own; }, whole: () => !!o.whole(), get q() { return held.q; },
    // his own body, made in the dark before he steps out
    ready() { if (own) return; own = o.floor().him(); own.b.fresh = true; own.move(0.001, { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 }, () => 0, null); own.tall = own.b.eye.y - own.b.y; own.b.fresh = true; own.show(false); },
    begin(id) { if (id && TOWN.HERE.some((t) => t.id === id)) held.carry(id); },
    open: () => held.open(), close: () => held.close(), cancel: () => held.cancel(), toggle: () => { if (o.free() || (o.lain() && (puma() || held.cur === 'watch'))) held.toggle('watch'); },
    mouse: (dt, x, y) => held.mouse(dt, x, y),
    // a button went down: true, it was for what is in his hand
    down(b) { return b === 0 ? held.left() : b === 2 ? held.right() : false; },
    wheel(d) { if (!held.it || !held.it.wheel) return false; if (d && performance.now() - wheelAt > 90) { wheelAt = performance.now(); held.wheel(d > 0 ? 1 : -1); } return true; },
    word: () => watch.word(t) || held.ask, get ownClick() { return !!(held.it && held.it.own); },
    // where the one stands whom he looks through (the machines round him move on this page too)
    peek() { if (!watch.open || watch.t == null) return null; const a = watch.t === CAT ? passer.o : watch.t === PUMA ? watch.where(PUMA) : line().at(watch.t); return a || null; }, near: TOWN.PEEK,
    // before the others are moved, the camera stands
    step(dt) { if (!own) return; T += dt; { const was = tab; tab = o.table(); if (!tab && was) { ring.cancel(); atTable = false; seat.down(); linger = 0; } } ring.step(dt); const sits = !!tab && atTable, hand = sits || o.free() || (o.lain() && held.cur === 'watch'); held.step(dt, hand, true, sits ? 'watch' : undefined); held.bodies(); linger = held.out ? TOWN.LINGER : hand ? Math.max(0, linger - dt) : 0;
      Object.assign(eye, { x: cam.position.x, y: cam.position.y, z: cam.position.z, yaw: me.yaw, pitch: me.pitch }); if (tab) { cam.getWorldDirection(dir); eye.yaw = Math.atan2(dir.x, dir.z); eye.pitch = Math.asin(Math.max(-1, Math.min(1, dir.y))); seat.frame(); } watch.step(dt, { can: held.out === 'watch', eye, walk: me, ph: own.b.ph, dyaw: wrap(eye.yaw - lastYaw), dpitch: eye.pitch - lastPitch, drunk: 0, hit: 0, shut: null }); lastYaw = eye.yaw; lastPitch = eye.pitch; },
    // after them
    after(dt, at) { if (!own) return; const down = o.floor().busy, on = !down && linger > 0, body = !down && o.whole() && !(high = on && own.tall < TOWN.SHORT && me.pitch > (high ? -0.6 : -0.5));   /* (a short one's arm doesn't reach up to where the town has everybody's eyes: his shoulders are lifted, nothing but his arm is seen then. Looking down at himself he stands on the ground again) */ if (body) { if (!own.shown && !own.b.seen) own.b.fresh = true; own.b.seen = true; all(dt); lastY = me.y; } else lastY = null; if (!body) own.b.seen = false; if (carried && (body || on || !own.b.sg)) loose(); if (body) { /* there he stands */ } else if (!on && !down && own.b.sg) { if (!own.shown) own.show(true); corner(dt); own.shadow.visible = own.shadow2.visible = false; } else if (on) { if (!own.shown) own.b.fresh = true; arms(dt); own.show(true); own.shadow.visible = own.shadow2.visible = false; } else { own.bare = false; if (!down) { own.show(false); own.b.sg = null; } }
      watch.after(dt, cam, at, (x, z) => ground(x, z, at.y)); },
    holoOf: (id) => door.holoOf(id),
    // the picture in the watch, before the town's own
    shoot() { if (own) watch.shoot(T); },
  };
}
