// THE WHEEL IN THE CASINO TOWN (his 29 Dec: "leave pistol do other"): index.js, list.js and the hologram watch put into the bay (bay/main.js) as drops/bay.js puts the floor there. Empty hands, coins, the watch; the pistol stays in the house.
// Who holds what is WIRE.S, the same for everybody in the town: acts 'house/held' of the town's own room (bay/core/line.js), a part of what who comes in is given. What the watches show is the room's fact `holo:<id>`, as in the house's door.
// He has no body of his own in the town: with something in his hand he gets his arms (drops/bay.js `him`), nothing else of him is seen.
// The watch in the town: whoever is in the town is on its ring, and last a passer-by of the crowd (the house has its cat there), another one each time he is turned to.
import * as THREE from 'three';
import { Held } from './index.js';
import { THINGS } from './list.js';
import { HoloWatch } from '../watch/index.js';
import { Eyes, eyeOf } from '../watch/eyes.js';
import { CAT, FEEL } from '../watch/feel.js';
import { LEGS } from '../bay/core/walk.js';
import { Many } from '../bay/core/many.js';
import { WORDS } from '../words.js';
Object.assign(WORDS, { w_passer: ['prolaznik', 'a passer-by'] });
const PI = Math.PI, _e = new THREE.Euler(0, 0, 0, 'YXZ'), wrap = (a) => a - 2 * PI * Math.round(a / (2 * PI));
export const TOWN = { HERE: THINGS.filter((t) => t.id !== 'gun'), LINGER: 0.6, BACK: 0.13, PEEK: 12, FAR: 600, RATE: [10, 15, 20] };   // s his arms are still seen after his hands are empty; m his shoulders are behind his eyes; m round the one he looks through the machines move on this page too; pictures a second in the hologram, low, middle, high (one costs as much as the town's own: 170 to 190 draws, up to 570 thousand triangles)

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
    if (!door.people.get(id)) return { none: 'gone' }; const f = door.follow('eye:' + id); if (f && f.id === id && f.v.length >= 9 && f.age < 1.2) return eyeOf(f.v, o);
    const a = door.at(id); if (!a) return { none: 'gone' }; o.x = a.x; o.y = a.y + LEGS.eye; o.z = a.z; o.q.setFromEuler(_e.set(a.pitch || 0, a.yaw + PI, 0)); o.fov = 70; o.flags = 0; return o;
  }
}
class TownWatch extends HoloWatch { point(id, by) { if (id === CAT) this.h.passer.next(this.eye); super.point(id, by); } }

// o: { wire, scene, renderer, cam, place, line(), friends(), crowd(), floor(), me: the Walk, spotOf(id), sound: ../bay/sound, t, params, quality, has, free(): he is on his feet and nothing else is going on, say }
export function townHands(o) {
  FEEL.rate = TOWN.RATE[o.quality] || 15; const { wire, scene, cam, place, me, t } = o, line = o.line, R = () => line().room, people = () => line().people; let own = null, linger = 0, T = 0, lastYaw = 0, lastPitch = 0, wheelAt = 0, out = null;
  const door = { get me() { return line() && line().me; }, get people() { return people(); }, on: (n, f) => wire.on(n, f), act: (use, m) => R().act(use, m), at: (id) => line().at(id), follow: (k) => R().follow(k), stream: (k, v) => R().stream(k, v), holo: (v) => R().fact('holo:' + line().me.id, v, { tie: true }), holoOf: (id) => R().get('holo:' + id) || null };
  const walker = (id) => (id === line().me.id ? own : (o.friends().W.get(id) || {}).w) || null, sitting = (id) => !!o.spotOf(id) || !!((o.friends().W.get(id) || {}).lies > 0);
  const held = new Held({ S: wire.S, door, list: TOWN.HERE, save: { get: () => o.has || 'all' }, name: t, body: (id) => { const w = walker(id); return w ? w.b : null; }, down: sitting, may: o.free, busy: () => {}, changed: () => {}, things: { get watch() { return watch; }, get floor() { return o.floor(); }, walk: () => me, guests: null, eye: null } });
  // its sounds go the town's way to his ears
  const snd = { get on() { const A = o.sound.inside.ctx; return !!A && A.state === 'running' && o.sound.loudness() > 0; }, ctx: () => o.sound.inside.ctx, spot(x, z, near) { const A = snd.ctx(), g = A.createGain(), d = Math.hypot(x - cam.position.x, z - cam.position.z); g.gain.value = o.sound.loudness() / (1 + (d / near) ** 2); g.connect(A.destination); setTimeout(() => g.disconnect(), 1500); return g; }, noise() { const A = snd.ctx(); if (!out) { out = A.createBuffer(1, A.sampleRate, A.sampleRate); const d = out.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } return out; } };
  const passer = new Passer(o.crowd), ground = (x, z, y) => { const f = place.floorAt(x, z, y); return f && f.kind !== 'water' && Math.abs(f.y - y) < 0.6 ? f.y : y; };
  const folk = { get W() { return o.friends().W; }, get: (id) => (o.friends().W.get(id) || {}).w || null }, eyeCam = (c) => { Many.cam = c; const s = o.crowd() && o.crowd().look.seen; if (s) s.cam = c; place.see && place.see(c); };
  const home = { near: () => true, peek: null, wants: null }, cat = { get way() { return !!o.crowd(); }, get o() { return passer.o; } };
  const h = { scene, renderer: o.renderer, cam, house: home, door, snd, crowd: folk, params: o.params, me: () => own, passer, sunk: () => me.sink, charm: () => ({ cat }), at: () => ({ id: 'town' }), name: (id) => (id === CAT ? t('w_passer') : (people().get(id) || {}).name || ''), toggle: () => held.toggle('watch'), loosen: () => document.exitPointerLock(),
    wall: (q) => { if (place.blocked(q.x, q.z, me.y, 0.03)) q.x += 1; }, see: () => { eyeCam(watch.eyes.cam); return new Map([['town', 1]]); }, lamps: () => () => {}, back: () => { eyeCam(cam); for (const e of o.friends().W.values()) e.w.see(true); } };
  h.eyes = new TownEyes({ ...h, crowd: undefined, me: () => me }); const watch = new TownWatch(h);
  const eye = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 };
  // his arms: where his shoulders would be under his eyes
  const arms = (dt) => { const s = Math.sin(me.yaw), c = Math.cos(me.yaw), y = cam.position.y - (own.tall || (own.tall = own.b.eye.y - own.b.y)), at = { x: cam.position.x - s * TOWN.BACK, y, z: cam.position.z - c * TOWN.BACK, yaw: me.yaw, pitch: me.pitch }; own.bare = true; own.move(dt, at, () => y, null); };
  return {
    held, watch, passer, get own() { return own; }, get q() { return held.q; },
    // his own body, made in the dark before he steps out
    ready() { if (own) return; own = o.floor().him(); own.b.fresh = true; own.move(0.001, { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 }, () => 0, null); own.tall = own.b.eye.y - own.b.y; own.b.fresh = true; own.show(false); },
    begin(id) { if (id && TOWN.HERE.some((t) => t.id === id)) held.carry(id); },
    open: () => held.open(), close: () => held.close(), cancel: () => held.cancel(), toggle: () => { if (o.free()) held.toggle('watch'); },
    mouse: (dt, x, y) => held.mouse(dt, x, y),
    // a button went down: true, it was for what is in his hand
    down(b) { return b === 0 ? held.left() : b === 2 ? held.right() : false; },
    wheel(d) { if (!held.it || !held.it.wheel) return false; if (d && performance.now() - wheelAt > 90) { wheelAt = performance.now(); held.wheel(d > 0 ? 1 : -1); } return true; },
    word: () => watch.word(t) || held.ask, get ownClick() { return !!(held.it && held.it.own); },
    // where the one stands whom he looks through (the machines round him move on this page too)
    peek() { if (!watch.open || watch.t == null) return null; const a = watch.t === CAT ? passer.o : line().at(watch.t); return a || null; }, near: TOWN.PEEK,
    // before the others are moved, the camera stands
    step(dt) { if (!own) return; T += dt; held.step(dt, o.free(), true); held.bodies(); linger = held.out ? TOWN.LINGER : o.free() ? Math.max(0, linger - dt) : 0;
      Object.assign(eye, { x: cam.position.x, y: cam.position.y, z: cam.position.z, yaw: me.yaw, pitch: me.pitch }); watch.step(dt, { can: held.out === 'watch', eye, walk: me, ph: own.b.ph, dyaw: wrap(me.yaw - lastYaw), dpitch: me.pitch - lastPitch, drunk: 0, hit: 0, shut: null }); lastYaw = me.yaw; lastPitch = me.pitch; },
    // after them
    after(dt, at) { if (!own) return; const down = o.floor().busy, on = !down && linger > 0; if (on) { if (!own.shown) own.b.fresh = true; arms(dt); own.show(true); own.shadow.visible = own.shadow2.visible = false; } else { own.bare = false; if (!down) { own.show(false); own.b.sg = null; } }
      watch.after(dt, cam, at, (x, z) => ground(x, z, at.y)); },
    // the picture in the watch, before the town's own
    shoot() { if (own) watch.shoot(T); },
  };
}
