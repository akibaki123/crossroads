// THE RIDES BETWEEN THE TWO BALLS (Akiman, 27 Dec 22:37: "like a from atom zoom out to a world that centers on the screen and becomes this world in room and everything else appears around"; 22:40: the atom is in his own eye).
// Up: the glass swallows the picture; seven drawn worlds (worlds.js); the last is the iris of his own eye, and from there on it is all real: his face, bent over the ball, the pinball room, its roof, the street, Belgrade, Europe (geo.js),
// and the globe of the tower itself, seen from where he stands there. Then the room round it. Down: the same way falling in, till he is in his own eyes beside the first ball. How far out when: way.js. main.js asks for the eyes (`play` while
// he stands at the ball, `fly` once he is on the other side) and lets this draw the picture (`over`).
import * as THREE from 'three';
import { Walker } from '../people/walker.js';
import { floorAt, out as outOf, wrap } from '../plan.js';
import { Zoom, PIC } from '../rooms/igre/kugla/zoom.js';
import { leverAt, SHOW, smooth as sm01 } from '../rooms/kula/index.js';
import { WAY } from '../rooms/kula/shell.js';
import { customOf } from '../../../mau-mau/src/view/custom.js';
import { bodySteps } from '../../../mau-mau/src/view/bodies.js';
import { ballSounds } from '../rooms/igre/kugla/sound.js';
import { WHERE, TOWER, BIG, landing, gone } from './place.js';
import { UP, DOWN, R, upLine, downLine, skylight, turnOf, lift, overTo, north, swing, smooth, ease, mix } from './way.js';
import { chain, IRIS } from './worlds.js';
import { tile } from './paint.js';
import { Geo, CAP, none } from './geo.js';
import { ballOf, CALM } from './ball.js';
const HUSH = { OFF: 1.8, T: 1.2 };   // (m from the ball, s of looking at it: when it says again what E does)
const PI = Math.PI, V = () => new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), CORE = 0.13, LEAN = 0.26, FOV0 = 40, EARTH = 1.75, clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), l2 = Math.log2;

export class Flight {
  // o: { H, scene, renderer, cam, house, door, state }
  constructor(o) { this.o = o; this.on = false; this.balls = new Map(); this.lit = new Map(); this.T = 0; }
  // --- what is made ahead: the worlds in his eye while he walks up to the ball (drawn here, nothing fetched); the map, the tower and his own body once he looks into it
  make() {
    if (this.geo) return; const low = (navigator.deviceMemory || 8) <= 4, S = this.S = skylight(this.o.H.rooms.get(WHERE.room)); this.C = chain(CORE); this.z = new Zoom(low ? 640 : 896, this.C.n); this.geo = new Geo(S, low ? 768 : 1024); const u = this.z.u; u.uGlass.value = 0; u.uT.value = none; u.uTop.value = this.C.n - 1;
    this.iris = { uMx: { value: new THREE.Vector3(1, 0, 0) }, uMy: { value: new THREE.Vector3(0, 1, 0) }, uEye: { value: new THREE.Vector4(0, 0, 1, 0) }, uK: { value: 1 }, uAsp: { value: 0.56 } };
    const quad = (m) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m), s = new THREE.Scene(); q.frustumCulled = false; s.add(q); return s; }, VS = 'varying vec2 vU; void main() { vU = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }'; this.flat = new THREE.Camera();
    // his iris over his real eye: uMx uMy: from the picture to the plane of the iris; uEye: its middle and its radius there; w: 1 = only the iris, the rest is left as it is
    this.micro = quad(new THREE.ShaderMaterial({ uniforms: { ...u, ...this.iris }, transparent: true, depthTest: false, depthWrite: false, vertexShader: VS, fragmentShader: `varying vec2 vU; uniform vec3 uMx, uMy; uniform vec4 uEye; uniform float uK, uAsp; ${PIC} ${CALM} void main() { vec3 p = vec3(vU.x, vU.y * uAsp, 1.0); vec2 q = vec2(dot(uMx, p), dot(uMy, p)); float d = length(q - uEye.xy) / uEye.z, w = fwidth(d) + 0.004, a = mix(1.0, smoothstep(0.985 + w, 0.985 - w, d), uEye.w) * uK; if (a < 0.003) discard; gl_FragColor = vec4(calm(pic(q)), a); }` }));
    // the room comes out of the dark round the Earth: the picture without it lies over the picture with it, and opens from the middle outward
    this.dark = { uA: { value: null }, uK: { value: 0 }, uC: { value: new THREE.Vector3(0, 0, 0.3) }, uAsp: { value: 0.56 } };
    this.veil = quad(new THREE.ShaderMaterial({ uniforms: this.dark, transparent: true, depthTest: false, depthWrite: false, vertexShader: VS, fragmentShader: 'varying vec2 vU; uniform sampler2D uA; uniform float uK, uAsp; uniform vec3 uC; void main() { vec2 p = vec2(vU.x - uC.x, (vU.y - uC.y) * uAsp); float d = max(0.0, length(p) - uC.z * 0.9), a = smoothstep(-0.55, 0.0, d - uK * 1.95); if (a < 0.003) discard; gl_FragColor = vec4(texture2D(uA, vU * 0.5 + 0.5).rgb, a); }' }));
    this.snd = ballSounds(() => this.sndOf && this.sndOf());
  }
  ball(kit, W) { this.make(); this.sndOf = kit.snd; const B = ballOf({ kit, W, micro: this.z.u, geo: this.geo.u }); this.balls.set(W.room, B); return B; }
  order() { // the seven worlds in the colour of his own eyes
    const D = this.o.door, id = D.me && D.me.person; if (!id || !this.twin || this.drawn === id) return; const e = this.twin.faceV.C || {}; this.drawn = id; this.got = 0; this.z.u.uT.value = this.z.tex; const q = this.queue = [], job = this.job = (this.job || 0) + 1, his = { iris: e.iris ?? 0x5a3a22, pupil: clamp(e.pupil ?? 0.52, 0.3, 0.62) }, C = { ids: this.C.ids, R: this.C.R, H: this.C.H, n: this.C.n }, N = this.z.N;
    const byHand = (why) => { console.warn('atom: no worker,', why); if (this.work) this.work.terminate(); this.work = null; import('./worlds.js').then((m) => Object.assign(m.eye, his)); this.hand = { cv: [0, 1].map(() => Object.assign(document.createElement('canvas'), { width: N, height: N })), k: 0 }; q.length = 0; this.got = 0; };
    if (this.hand) { byHand('as before'); return; } if (!this.work) try { this.work = new Worker(new URL('./paint.js', import.meta.url), { type: 'module' }); } catch (x) { byHand(x.message); return; }
    this.work.onmessage = ({ data: m }) => { if (m.id !== this.job) { if (m.b) m.b.close(); return; } if (m.bad) return byHand(m.bad); this.queue.push(m); }; this.work.onerror = (x) => { x.preventDefault(); byHand(x.message); }; this.work.postMessage({ C, N, id: job, his });
  }
  tend() { // one piece a picture
    const g = this.o.renderer; if (this.queue && this.queue.length) { const m = this.queue.shift(); this.z.put(g, m.k, m.b); if (m.b.close) m.b.close(); this.got = m.k + 1; return; }
    if (this.hand && this.hand.k < this.C.n) { const H = this.hand, k = H.k++, a = H.cv[k & 1]; tile(a.getContext('2d'), this.z.N, this.C, k, k ? H.cv[1 - (k & 1)] : null); this.z.put(g, k, a); this.got = k + 1; return; } this.geo.tend(g);
  }
  // himself as others see him: his eye and his face are filmed close, so the finer body
  body() { const D = this.o.door, id = D.me && D.me.person; if (!id) return null; if (this.twin && this.twin.who === id) return this.twin; if (this.twin) { this.twin.dispose(); this.twin = null; } const t = this.twin = new Walker(id, D.me.name || 'x', this.o.scene, { low: false, seed: 5 }); t.who = id; t.tag.visible = false; t.show(false); return t; }
  // every picture of the room the ball stands in: who comes near, how it burns
  near(dt, B, kit, api) {
    this.T += dt; const me = this.o.door.me, D = kit.door(), t = D.now(), F = (this.o.state.kula || {}).fly || {}; let lit = 0; for (const id in F) { const f = F[id], from = f.way > 0 ? WHERE : TOWER, to = f.way > 0 ? TOWER : WHERE; if (from === B.W) lit = Math.max(lit, sm01(f.t - 0.1, f.t + 0.35, t) * (1 - sm01(f.t + 0.5, f.t + 1.8, t))); if (to === B.W) lit = Math.max(lit, sm01(f.at - 0.9, f.at, t) * (1 - sm01(f.at + 0.3, f.at + 1.6, t))); }
    let fade = 1; if (B.home && api.Z) fade = api.Z.form != null ? sm01(4.0, 5.2, api.Z.form) : 1 - sm01(4.0, 5.2, sm01(...SHOW.melt, api.Z.k) * (WAY + 1.6)); B.frame(dt, lit, fade);
    const P = this.o.at(), d = P ? Math.hypot(P.x - B.O.x, P.z - B.O.z) : 99; if (d < 1.9) this.dwell = (this.dwell || 0) + dt; else if (d > 3) this.dwell = 0;
    this.heard(B, F, t, d, me);
    if (this.dwell > 0.35 && !B.home && me && me.person) { if (!this.twin || this.twin.who !== me.person) { if (this.sculpt !== me.person) { this.sculpt = me.person; this.formed = false; const spec = (customOf(me.person) || {}).spec, S = this; if (D.idle && spec) D.idle(function* () { yield 20; yield* bodySteps(spec, false); S.formed = true; }); else this.formed = true; } if (this.formed || this.on) this.body(); } else { this.order(); this.warm(); } this.tend(); }
  }
  // the glass sings to whoever is near it; and when it takes one of the others, or gives him back, everybody in that room hears it
  heard(B, F, t, d, me) {
    const s = this.snd; if (!s) return; if (d < 7) s.aheadBig(); if (d < 7 || B === this.singer) { this.singer = d < 7 ? B : null; s.sing(B.O.x, B.O.z, this.on ? 0 : B.glow(), this.on && this.t > 0 ? 9 : d, B.home ? 0.749 : 1); }
    if (d < 14) for (const id in F) { if (me && id === me.id) continue; const f = F[id], out = (f.way > 0) === (B.W === WHERE), at = out ? f.t : f.at - 0.25, k = `${id}/${f.t}/${out ? 1 : 0}`; if (t >= at && t < at + 0.5 && !(this.told || (this.told = new Set())).has(k)) { if (this.told.size > 40) this.told.clear(); this.told.add(k); s.friend(out, B.O.x, B.O.z); } }
  }
  // the shaders made ready before he presses E
  warm() { if (this.warmed || !this.o.renderer.compile) return; this.warmed = true; for (const s of [this.micro, this.geo.stage, this.veil]) this.o.renderer.compile(s, this.flat); }
  get micros() { return !!this.C && (this.got || 0) >= this.C.n; }
  ready() { return this.geo.ready && (this.way < 0 ? this.o.house.near(WHERE.room) : this.micros && !!this.twin && this.o.house.near('kula')); }
  // --- a use of a ball: main.js plays it like any small game of a room
  play(B, q) { q.does = (who) => (who ? this.bentAt(B) : { kind: 'kugla' }); return {   // (the others see him bent over it; his own trunk stays out of his eyes)
    start: () => this.begin(B, q), frame: (dt) => this.frame(dt), over: (g) => this.over(g), end: () => this.leave() }; }
  begin(B, q) {
    Object.assign(this, { on: true, B, q, way: B.home ? -1 : 1, t: 0, wait: 0, ph: 'glass', L: 0, D: 9, line: null, sent: false, moved: null, shot: false, open: false }); const o = this.o; o.house.want = B.home ? WHERE.room : 'kula'; this.geo.load(); if (!B.home) { this.body(); this.order(); } else this.globe(); this.warm(); this.idle = 0; this.geo.u.uCapOn.value = 0; this.dwell = 1;
  }
  leave() { if (!this.on || this.moved) return; if (this.sent) this.o.door.act('kula/kugla', { k: 'stay' }); this.done(); }
  done() { this.on = false; this.ph = ''; if (this.snd) { if (this.moved) this.snd.over(this.way > 0 ? 'up' : 'down'); else this.snd.stop(); } this.o.house.want = null; const u = this.B.u; u.uOpen.value = u.uIn.value = u.uMist.value = u.uClear.value = 0; if (this.twin) this.twin.show(false); if (this.o.cam.near !== 0.045) { this.o.cam.near = 0.045; this.o.cam.updateProjectionMatrix(); } }
  go(d) { if (this.sent) return; this.sent = true; const not = []; for (const p of this.o.door.people.values()) if (!this.o.door.me || p.id !== this.o.door.me.id) { const a = this.o.door.at(p.id, 0); if (a) for (let n = 0; n < 6; n++) { const s = this.spot(n); if (Math.hypot(a.x - s.x, a.z - s.z) < 0.5) not.push(n); } } this.o.door.act('kula/kugla', { k: 'go', way: this.way, d: +d.toFixed(2), not }); }
  spot(n) { const r = this.o.H.rooms.get(this.way > 0 ? 'kula' : WHERE.room), s = landing(this.way, n), p = outOf(r, s.x, s.z); return { x: p[0], z: p[1], yaw: wrap(s.yaw + r.yaw), pitch: this.way > 0 ? -0.05 : -0.72 }; }
  // --- one picture's eyes. base: where they would be if he just stood there (main.js). -> { view, done, stay, jump: he is over there now }
  frame(dt, base) {
    const o = this.o, up = this.way > 0; this.wait += dt; this.tend(); if (this.ready() && this.wait > 0.75) this.t += dt; const t = this.t, u = this.B.u, W = up ? UP : DOWN; if (!this.ready() && this.wait > 25) return { num: null, bar: 1, done: true };
    if (!this.moved) u.uMist.value += ((t > 0 || this.wait < 0.5 ? 0 : 1) - u.uMist.value) * (1 - Math.exp(-dt * 3)); if (this.snd && t > 0) this.snd.ride(up ? 'up' : 'down', t);
    const v = !this.moved && t < (up ? UP.EYE : 9) ? this.glass(dt, t) : up ? (this.moved ? this.earth(t, base) : this.him(dt, t)) : this.fall(dt, t, base), r = { num: null, bar: 1, view: v, stay: this.sent || this.wait < 0.8, done: false };
    if (!this.sent && t > 0 && t >= W.VAN) this.go(W.LAND - t); if (!this.moved && t >= W.JUMP) { const me = o.door.me, f = me && o.state.kula.fly[me.id]; this.moved = r.jump = this.spot(f && f.way === this.way ? f.n : 0); this.arrive(); this.fresh = { t: 0 }; }
    if (this.moved && t >= W.LAND) { r.done = true; if (!up) this.done(); else if (this.shut) { const k = o.house.live.get('kula'); if (k && k.alone) k.alone.out(leverAt(o.state.kula.l, o.door.now()).s > 0.001 || o.state.kula.l.to ? 2 : 0); this.shut = false; } } return r;
  }
  // who has just come out of a ball isn't asked at once whether he wants back in: only when he has gone a little way off and comes near again, or has looked straight at it for a while (HUSH.T s). -> true: not yet
  hush(q, eye, dt) {
    const f = this.fresh; if (!f) return false; const P = this.o.at(), W = this.way > 0 ? TOWER : WHERE, r = this.o.H.rooms.get(W.room), p = outOf(r, W.x, W.z); if (!P || Math.hypot(P.x - p[0], P.z - p[1]) > HUSH.OFF) { this.fresh = null; return false; }
    if (!q || q.twins !== 'atom') { f.t = 0; return false; } const c = Math.cos(eye.pitch), d = [Math.sin(eye.yaw) * c, Math.sin(eye.pitch), Math.cos(eye.yaw) * c], v = [p[0] - eye.x, r.y + BIG.y - eye.y, p[1] - eye.z], a = v[0] * d[0] + v[1] * d[1] + v[2] * d[2], off = Math.sqrt(Math.max(0, v[0] ** 2 + v[1] ** 2 + v[2] ** 2 - a * a)); f.t = a > 0 && off < BIG.r * 1.1 ? f.t + dt : 0; if (f.t < HUSH.T) return true; this.fresh = null; return false;
  }
  // main.js, every picture he is on his feet again: the room may still be coming out of the dark
  after(dt) {
    if (this.on) { if (this.moved) { this.t += dt; if (this.way > 0 && this.snd) this.snd.ride('up', this.t); } return; } if (!(this.got || this.geo && this.geo.got)) return;
    // the pictures lie in the card's memory only while they may be needed
    const P = this.o.at(); if (!P || [...this.balls.values()].some((B) => Math.hypot(P.x - B.O.x, P.z - B.O.z) < 6)) { this.idle = 0; return; } if ((this.idle = (this.idle || 0) + dt) < 60) return; this.idle = 0; this.geo.forget(); if (this.micros) { this.z.u.uT.value = none; this.z.tex.dispose(); this.got = 0; this.drawn = null; }
  }
  // down to the glass till there is nothing beside it, and what is in it opens
  glass(dt, t) {
    const o = this.o, B = this.B, q = this.q, e = q.eyes, O = B.O, A = o.cam.aspect, diag = Math.hypot(1, 1 / A) * 1.03, sx = Math.sin(q.yaw), sz = Math.cos(q.yaw), k = ease(this.wait / 0.75), u = B.u; let x = q.x + sx * e.out - O.x, y = q.y + e.y - O.y, z = q.z + sz * e.out - O.z; const l = Math.hypot(x, y, z), near = Math.min(FOV0, Math.atan(Math.tan(Math.asin(BIG.r / LEAN)) / diag / A) * 360 / PI), d = mix(l, LEAN, k); x /= l; y /= l; z /= l;
    this.wide(FOV0); u.uIn.value = k; u.uOpen.value = ease(t / (this.way > 0 ? UP.OPEN : DOWN.OPEN)); u.uClear.value = k * ease(t / 0.5); this.open = k >= 1 && u.uOpen.value >= 1; this.near0(0.045);
    if (this.way > 0) { if (this.twin) { this.stand(dt); this.eyeOf(); if (!this.line) { this.per = this.rad / (IRIS.r * this.C.R[this.C.R.length - 1]); const w = Math.tan(FOV0 * PI / 360) * A; this.from = l2(0.55 * this.per / w); this.line = upLine(this.from, l2(this.rad * 0.5), l2(R * 1.72)); } this.L = this.line(t); this.tiles(1); this.plain(); } }
    else { this.line = this.line || downLine(); this.L = this.line(t); this.above(2 ** this.L / R, 64); this.geo.u.uBare.value = 1; }
    return { x: O.x + x * d, y: O.y + y * d, z: O.z + z * d, yaw: Math.atan2(-x, -z), pitch: Math.asin(clamp(-y, -1, 1)), roll: 0, fov: mix(e.fov, near, k) };
  }
  wide(f) { this.fov = f; } near0(v) { const c = this.o.cam; if (Math.abs(c.near - v) > 1e-5) { c.near = v; c.updateProjectionMatrix(); } }
  // which tiles make the picture: half the picture's width is so many metres at the distance the eyes are
  tiles() { const w = 2 ** this.L * Math.tan(FOV0 * PI / 360) * this.o.cam.aspect; this.half = w; this.z.u.uL.value = l2(w / (this.per * CORE)); }
  plain() { const I = this.iris; I.uMx.value.set(1, 0, 0); I.uMy.value.set(0, 1, 0); I.uEye.value.set(0, 0, 1, 0); I.uK.value = 1; I.uAsp.value = 1 / this.o.cam.aspect; }
  // his body where he stands, bent over the ball; his eyes open and on it (no blink for the moment it would be in the way)
  stand(dt) { const q = this.q, w = this.twin, H = this.o.H, me = this.o.body(); if (me) w.b.drunk = me.b.drunk; w.actor.gazeAt.copy(this.B.O); w.move(dt, { x: q.x, y: q.y, z: q.z, yaw: q.yaw, pitch: q.nod }, (x, z) => floorAt(H, x, z, true) ?? q.y, this.bentAt(this.B)); w.tag.visible = false; if (this.L < 1) for (const e of w.faceV.eu) { e.uLid.value.set(Math.max(0.93, e.uLid.value.x), Math.min(-0.74, e.uLid.value.y), 0, 0); e.uShut.value = 0; } }
  // where on his (left) eye the way out begins, and the plane of the iris there
  eyeOf() {
    const w = this.twin, m = w.faceV.eyes[0], e = w.faceV.eu[0], G = e.uGaze.value.clone(); w.root.updateMatrixWorld(true); m.updateWorldMatrix(true, false); const X = new THREE.Vector3(1, 0, 0).addScaledVector(G, -G.x).normalize(), U = new THREE.Vector3().crossVectors(G, X), ir = e.uIris.value.x, at = (a, b) => G.clone().addScaledVector(X, a).addScaledVector(U, b).normalize().applyMatrix4(m.matrixWorld), c = at(0, 0), a = at(-ir, 0), b = at(ir, 0), h = at(0, ir), j = at(0, -ir);
    this.rad = a.distanceTo(b) / 2; const g = V().crossVectors(V().subVectors(b, a), V().subVectors(h, j)).normalize(), up = V().subVectors(h, j).addScaledVector(g, -V().subVectors(h, j).dot(g)).normalize(), rt = V().crossVectors(up, g); const c2 = V().setFromMatrixPosition(w.faceV.eyes[1].matrixWorld), c1 = V().setFromMatrixPosition(m.matrixWorld), mid = V().addVectors(c1, c2).multiplyScalar(0.5).add(c).sub(c1); this.ey = { mid, c, g, up, rt, spot: c.clone().addScaledVector(rt, -IRIS.x / IRIS.r * this.rad).addScaledVector(up, IRIS.y / IRIS.r * this.rad), rx: this.rad, ry: h.distanceTo(j) / 2 };
  }
  // the eyes from a place, a way to look and an up: main.js's yaw, pitch, roll
  look(p, back, up, fov) { const m = this._m || (this._m = new THREE.Matrix4()), e = this._e || (this._e = new THREE.Euler(0, 0, 0, 'YXZ')), r = V().crossVectors(up, back).normalize(), v = V().crossVectors(back, r); m.makeBasis(r, v, back); e.setFromRotationMatrix(m, 'YXZ'); this.B3 = { r, u: v, b: back.clone(), p: p.clone() }; this.fov = fov; return { x: p.x, y: p.y, z: p.z, yaw: wrap(e.y - PI), pitch: e.x, roll: e.z, fov }; }
  // from his eye to over the roof
  him(dt, t) {
    this.B.u.uOpen.value = this.B.u.uIn.value = this.B.u.uClear.value = 0;     this.ph = 'him'; const S = this.S; this.L = this.line(t); const L = this.L, D = 2 ** L; this.stand(dt); this.twin.show(true); this.eyeOf(); const E = this.ey, k = lift(L), f = V().set(E.g.x, 0, E.g.z).normalize(), e = mix(Math.asin(clamp(E.g.y, -1, 1)), PI / 2, k);
    const dir = f.clone().multiplyScalar(Math.cos(e)).addScaledVector(Y, Math.sin(e)), up = Y.clone().multiplyScalar(Math.cos(e)).addScaledVector(f, -Math.sin(e)); up.lerp(E.up, 1 - smooth(l2(0.05), l2(0.5), L)).normalize(); const T = E.spot.clone().lerp(E.mid, smooth(l2(0.06), l2(0.3), L)).lerp(this.twin.b.k.hc, smooth(l2(0.4), l2(1.5), L)); T.lerp(V().set(S.x, S.y, S.z), overTo(L));
    const N = turnOf().xz(0, 1), a0 = Math.atan2(-f.x, -f.z), a1 = Math.atan2(N[0], N[1]); up.applyAxisAngle(Y, wrap(a1 - a0) * north(L)); this.near0(Math.min(0.045, D * 0.3)); const fov = mix(FOV0, 64, smooth(l2(0.3), l2(6), L)), v = this.look(T.clone().addScaledVector(dir, D), dir, up, fov); this.roof(); return v;
  }
  // the map as these eyes see it
  roof() { const b = this.B3, S = this.S, u = this.geo.u, M = turnOf(), p = M.en(b.p.x - S.x, b.p.z - S.z), way = (v, o) => { const q = M.en(v.x, v.z); o.set(q[0], q[1], v.y); }; this.h = b.p.y - S.y; u.uE.value.set(p[0] / R, p[1] / R, this.h / R); way(b.r, u.uBx.value); way(b.u, u.uBy.value); way(b.b, u.uBz.value); u.uBare.value = u.uGoneG.value = u.uLitK.value = 0; this.lens(); }
  lens() { this.geo.u.uTanX.value = Math.tan(this.fov * PI / 360) * this.o.cam.aspect; }
  above(h, fov) { const u = this.geo.u; this.fov = fov; this.h = h * R; u.uE.value.set(0, 0, h); u.uBx.value.set(1, 0, 0); u.uBy.value.set(0, 1, 0); u.uBz.value.set(0, 0, 1); u.uGoneG.value = 0; u.uLitK.value = 0; this.lens(); }
  // he is over there now
  arrive() {
    const o = this.o, D = o.door, live = o.house.live.get('kula'); if (this.twin) this.twin.show(false); this.near0(0.045); this.B.u.uOpen.value = this.B.u.uIn.value = this.B.u.uClear.value = 0; if (this.way < 0) { this.ph = 'over'; return; } this.ph = 'earth'; this.shut = false; this.made = null; this.globe();
    if (live && live.alone) { live.alone.home(); this.shut = true; }   // (the curtains are as everybody has them, lit or space; only the lever: the Earth he flies to must be there, so for his page alone the room is at the Earth till he has landed)
    // nobody there: the globe is turned so that this side of it looks at him (it is everybody's globe, and there is nobody to notice)
    const some = [...D.people.values()].some((p) => { if (D.me && p.id === D.me.id) return false; const a = D.at(p.id, 0); return a && Math.hypot(a.x - 400, a.z) < 12; }); if (!some) { const p = this.moved, r = o.H.rooms.get('kula'), e = V().set(p.x - r.x, 0.3, p.z - r.z).normalize(), up = e.clone().addScaledVector(Y, Math.tan(0.4)).normalize(), n = Y.clone().addScaledVector(up, -Y.dot(up)).normalize(), g = this.geo.on, M = new THREE.Matrix4(), q = new THREE.Quaternion().setFromRotationMatrix(M.makeBasis(V().crossVectors(n, up), n, up)), q0 = new THREE.Quaternion().setFromRotationMatrix(M.makeBasis(g.e, g.n, g.up)).invert(); q.multiply(q0); D.act('kula/globus', { k: 'roll', q: [q.x, q.y, q.z, q.w].map((x) => +x.toFixed(5)), v: [0, 0, 0] }); }
  }
  // the pictures the tower's globe wears
  globe() { const l = this.o.house.live.get('kula'), b = l && l.group.getObjectByName('globe'); if (!b) return; const m = b.material.uniforms, u = this.geo.u; u.uEarth.value = m.uMap.value; u.uNight.value = m.uNight.value; this.sun = m.uSunD; this.lamp = m.uRoom; this.day = m.uDay; }
  // over the real globe, from straight over the house to where he stands
  earth(t, base) {
    const o = this.o, live = o.house.live.get('kula'), G = live.globe(), c = V().set(G.x, G.y, G.z), q = new THREE.Quaternion(...G.q), on = this.geo.on, B = on.up.clone().applyQuaternion(q), N = on.n.clone().applyQuaternion(q), E = on.e.clone().applyQuaternion(q), e = V().set(base.x, base.y, base.z).sub(c), end = e.length() / EARTH - 1; e.normalize(); if (!this.far) { this.far = end; this.line = upLine(this.from, l2(this.rad * 0.5), l2(end * R)); } if (t >= UP.LAND) this.far = null;
    this.L = this.line(t); let h = 2 ** this.L / R; const w = swing(2 ** this.L); if (this.far) h *= (end / this.far) ** w; else h = end; const a = Math.acos(clamp(B.dot(e), -1, 1)), dir = a < 1e-4 ? B.clone() : B.clone().multiplyScalar(Math.sin((1 - w) * a) / Math.sin(a)).addScaledVector(e, Math.sin(w * a) / Math.sin(a)).normalize(); if (w >= 1) dir.copy(e);
    const flat = (v) => v.clone().addScaledVector(dir, -v.dot(dir)).normalize(), up = flat(N).lerp(flat(Y), w).normalize(), p = c.clone().addScaledVector(dir, EARTH * (1 + h)), v = this.look(p, dir, up, mix(64, base.fov, w)), u = this.geo.u, b = this.B3, way = (x, r) => r.set(x.dot(E), x.dot(N), x.dot(B)); this.h = h * R; if (w <= 0) this.above(h, this.fov); else { const d = V().subVectors(p, c).divideScalar(EARTH); u.uE.value.set(d.dot(E), d.dot(N), d.dot(B) - 1); way(b.r, u.uBx.value); way(b.u, u.uBy.value); way(b.b, u.uBz.value); } this.lens();
    if (this.sun) { way(this.sun.value, u.uSunG.value); way(this.lamp.value, u.uRoomG.value); way(Y, u.uUpG.value); u.uDayG.value = this.day.value; } u.uLitK.value = smooth(l2(0.12), l2(0.6), l2(h)); u.uGoneG.value = smooth(l2(0.5), l2(1.2), l2(h)); u.uBare.value = h < 0.05 ? 1 : 0; this.open = h < 0.05; v.aim = { yaw: v.yaw, pitch: v.pitch }; return v;
  }
  // down again: first, unseen, one look at the room from over its roof for the hole in it; then the fall, through the hole, into his own eyes
  fall(dt, t, base) {
    const S = this.S, N = turnOf().xz(0, 1), up = V().set(N[0], 0, N[1]), O = V().set(S.x, S.y, S.z), q = this.moved; if (!this.shot) { this.L = this.line(t); return this.look(O.addScaledVector(Y, CAP), Y.clone(), up, 64); }
    this.L = this.line(t); const D = 2 ** this.L, w = 1 - smooth(-2.4, 3.3, this.L), P = O.addScaledVector(Y, D).lerp(V().set(base.x, base.y, base.z), w); if (D > CAP) { this.above(D / R, 64); this.geo.u.uBare.value = 1; } const m = new THREE.Matrix4().makeBasis(V().crossVectors(up, Y), up, Y), a = new THREE.Quaternion().setFromRotationMatrix(m), b = new THREE.Quaternion().setFromEuler(new THREE.Euler(base.pitch, base.yaw + PI, 0, 'YXZ')); a.slerp(b, w); const back = V().set(0, 0, 1).applyQuaternion(a), v = this.look(P, back, V().set(0, 1, 0).applyQuaternion(a), mix(64, base.fov, w));
    if (D <= CAP) this.roof(); this.ph = D > CAP ? 'over' : 'in'; const T = this.body(); if (T && D < CAP * 2) { T.move(dt, { x: q.x, y: this.o.H.rooms.get(WHERE.room).y, z: q.z, yaw: base.yaw, pitch: base.pitch }, (x, z) => floorAt(this.o.H, x, z, true) ?? 0, null); T.tag.visible = false; T.show(V().set(base.x, base.y, base.z).distanceTo(P) > 0.42); } return v;
  }
  // --- the picture. true: it has been drawn
  over(g) {
    if (!this.on) return false; const o = this.o, A = o.cam.aspect, cam = o.cam;
    if (this.ph === 'glass') { if (!this.open) return false; if (this.way > 0) g.render(this.micro, this.flat); else this.geo.draw(g, A); return true; }
    if (this.ph === 'him') { g.render(o.scene, cam); const k = 1 - smooth(l2(0.026), l2(0.07), this.L); if (k > 0) { this.over3(k); this.not(() => g.render(this.micro, this.flat)); } if (this.h > 0.01) { this.not(() => this.geo.draw(g, A)); if (this.h > CAP && !this.geo.u.uCapOn.value) this.take(g); } return true; }
    if (this.ph === 'over') { if (!this.shot) { this.shot = true; g.render(o.scene, cam); this.fov = 64; this.roof(); this.take(g); this.above(2 ** this.L / R, 64); this.geo.u.uBare.value = 1; } this.not(() => this.geo.draw(g, A)); return true; }
    if (this.ph === 'in') { this.geo.u.uCapOn.value = 0; g.render(o.scene, cam); if (this.h > 0.01) this.not(() => this.geo.draw(g, A)); return true; }
    if (this.ph === 'earth') return this.space(g, A); return false;
  }
  not(f) { const g = this.o.renderer, a = g.autoClear; g.autoClear = false; f(); g.autoClear = a; }
  take(g) { const b = this.B3, M = turnOf(), p = M.en(b.p.x - this.S.x, b.p.z - this.S.z), q = M.en(b.u.x, b.u.z); this.geo.take(g, { e: p[0], n: p[1], h: this.h, ue: q[0], un: q[1], tan: Math.tan(this.fov * PI / 360) }); }
  // the drawn iris laid on the real one: from the picture to its plane, by where three points of it are now
  over3(k) { const E = this.ey, cam = this.o.cam, A = cam.aspect, I = this.iris, w = this.half = 2 ** this.L * Math.tan(this.fov * PI / 360) * A, s = 0.2 * this.rad, P = (a, b) => { const v = E.spot.clone().addScaledVector(E.rt, a).addScaledVector(E.up, b).project(cam); return [v.x, v.y / A]; }; cam.updateMatrixWorld(); const o = P(0, 0), x = P(s, 0), y = P(0, s), a = (x[0] - o[0]) / s, b = (y[0] - o[0]) / s, c = (x[1] - o[1]) / s, d = (y[1] - o[1]) / s, det = a * d - b * c, m = [d / det / w, -b / det / w, -c / det / w, a / det / w]; I.uMx.value.set(m[0], m[1], -(m[0] * o[0] + m[1] * o[1])); I.uMy.value.set(m[2], m[3], -(m[2] * o[0] + m[3] * o[1])); I.uEye.value.set(IRIS.x / IRIS.r * this.rad / w, -IRIS.y / IRIS.r * this.rad / w, this.rad / w, 1); I.uK.value = k; I.uAsp.value = 1 / A; this.z.u.uL.value = l2(w / (this.per * CORE)); }
  // the tower's room: only the Earth and the sky at first; then all of it, from the Earth outward
  space(g, A) {
    if (this.h / R < 0.05) { this.geo.draw(g, A); return true; } const o = this.o, live = o.house.live.get('kula'), round = this.t - UP.ROUND[0], away = []; if (round > 0 && this.made == null) this.made = live.alone.make(); const k = clamp(round / (this.made ? UP.MADE : UP.ROUND[1] - UP.ROUND[0]));   /* (into the lit room: people and ball come out of the dark at once, and the room is made from under the Earth, rooms/kula build.js; anything else: all of it from the Earth outward) */ if (k >= 1) { this.done(); return false; } const hide = (q) => { if (q.visible) { q.visible = false; away.push(q); } }, has = (q) => { let f = false; q.traverse((x) => { if (x.name === 'globe' || x.name === 'sky') f = true; }); return f; };
    for (const q of o.scene.children) if (q !== live.group && !q.isLight) hide(q); const strip = (G) => { for (const q of G.children) if (q.name === 'sky') continue; else if (!has(q)) hide(q); else if (!q.getObjectByName('globe') || q.children.some((x) => x.name === 'globe')) for (const x of q.children) { if (x.name === 'pins') hide(x); } else strip(q); }; strip(live.group);
    const back = live.openSky(); g.render(o.scene, o.cam); back(); for (const q of away) q.visible = true; if (this.geo.u.uGoneG.value < 1) this.not(() => this.geo.draw(g, A)); if (k <= 0) return true;
    const s = g.getDrawingBufferSize(new THREE.Vector2()); if (!this.shotA || this.shotA.image.width !== s.x || this.shotA.image.height !== s.y) { if (this.shotA) this.shotA.dispose(); this.shotA = new THREE.FramebufferTexture(s.x, s.y); } g.copyFramebufferToTexture(this.shotA); this.dark.uA.value = this.shotA; g.render(o.scene, o.cam);
    const G = live.globe(), p = V().set(G.x, G.y, G.z).project(o.cam), d = Math.max(1.001, o.cam.position.distanceTo(V().set(G.x, G.y, G.z)) / EARTH); this.dark.uC.value.set(p.x, p.y, Math.tan(Math.asin(1 / d)) / (Math.tan(o.cam.fov * PI / 360) * A)); this.dark.uAsp.value = 1 / A; this.dark.uK.value = k; this.not(() => g.render(this.veil, this.flat)); return true;
  }
  // how much of somebody the others see (crowd.js): null, or how far the glass has him, and where it is
  lost(id) { const f = ((this.o.state.kula || {}).fly || {})[id], g = f && gone(f, this.o.door.now()); if (!g) return null; const r = this.o.H.rooms.get(g.ball.room), p = r && outOf(r, g.ball.x, g.ball.z); return p ? { k: g.k, x: p[0], y: r.y + BIG.y, z: p[1] } : null; }
  // bent over it: one hand on each side of the glass
  bentAt(B) { return B.pose || (B.pose = bend(B.O)); }
}
export function bend(O) { return { kind: 'kugla', pose(b, q) { q.lean += 0.42; q.hPitch += 0.1 + 0.02 * Math.sin(b.T * 1.3); q.side += 0.02 * Math.sin(b.T * 0.9); q.shrugL += 0.04; q.shrugR += 0.04; },
  arm(b, a, i, g, rt) { const s = a.side; g.on = 1; g.shape = 'open'; g.W.set(s * (BIG.r + 0.05), 0, -0.06).applyMatrix4(rt).add(O); g.W.y = O.y - 0.05 + 0.008 * Math.sin(b.T * 1.7 + s); g.Z.set(-s * 0.1, 0.35, 1).applyMatrix4(rt).normalize(); g.Y.set(s, 0.2, 0).applyMatrix4(rt).normalize(); g.pole.set(s * 0.9, -0.6, -0.3).applyMatrix4(rt); return g; } }; }

