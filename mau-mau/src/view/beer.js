// THE BEERS (the beer round, 18 Dec; his 02:41 "make bears one time prop you can throw similarly how we throw the seeds already. so they just hit
// splash on someone and are gone for the whole round"; 02:52 "2 throws and if 1 person does it its gone. you cant throw at once. 5 second delay
// betwen you can throw second"). The table's two bottles (shared-layout.js bottleA JELEN, bottleB LAV; engine.js BEER) are thrown like a held seed:
//   - he holds the left button on a bottle: after 0.22 s his hand lifts it (the same beat as the seed bowl); he swings the mouse onto a person (the
//     same soft glow on him as for a seed) and lets go: the intent goes to the engine. His hand keeps the bottle cocked until the engine takes the
//     throw (the event `prop` with g 'beer' comes back): then it flies and splashes. Refused (another got that bottle first, his 5 s, the round
//     ended), or let go over nobody: his hand puts it back and nothing flies, nothing is spent.
//   - a quick click (no hold) is a harmless tink of a fingernail on the glass; a hold on a bottle that cannot go now (his 5 s still running, the
//     round over, a pause) is the "not now": two dull knocks of his knuckle and the bottle stays put. Neither ever sends anything.
//   - every other screen plays the thrower's character: his arm goes to the bottle (one across the table hops into his hand, as the seed bowl's
//     seed does), back, and the throw; the bottle flies, bursts in beer on the one hit; he flinches, wipes his face and glares (act `drenched`).
//   - the one hit gets about 1.5 s of beer at the top and sides of his own screen (his cards at the bottom stay clear); nothing in the game changes.
//   - a thrown bottle is gone on every screen until the next deal (the snapshot's `beers`); a friend who comes in later sees it so.
// Methods mixed into Gimmicks (gimmicks.js); pure three.js, no DOM.

import * as THREE from 'three';
import { TABLE_Y, TABLE_R } from './rig.js';
import { M } from './mats.js';
import { BEER } from '../engine.js';

const V = THREE.Vector3, PI = Math.PI;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const _a = new V(), _b = new V(), _c = new V(), _sq = new THREE.Quaternion(), _sm = new THREE.Matrix4(), SHARDS = 18, SHARD_S = 2.6;   // (how many pieces a bottle breaks into, how long they are seen)
export const BEER_IDS = BEER.IDS;
export const BEER_T = {
  HOLD: 0.22,       // a press held this long lifts the bottle (shorter: the tink)
  WAIT: 4,          // his hand gives up waiting for the host's answer after this long (the answer, `no` or the event, comes in one round trip)
  SCREEN: 1.5,      // the beer on the one hit's own screen
  FLICK: 1.05,      // on another screen: the moment the thrower's hand lets go (fun-acts.js Seed: flickAt)
  LETGO: 10,
  ARM_WAIT: 1.2,    // on another screen, a thrower whose hand is busy with a card gets this long to take the bottle before it goes without his arm        // a hold this long (the mouse let go outside the page) is put back, never thrown
};
const GRIP_Y = 0.1;   // where a hand holds a bottle, above its foot
// a soft white dot (table-set.js softTex is black: it only gives alpha to its own shaders), made without a canvas
let DOT = null;
function dotTex() {
  if (DOT) return DOT;
  const n = 32, d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const r = Math.hypot(x - n / 2 + 0.5, y - n / 2 + 0.5) / (n / 2), a = Math.max(0, 1 - r) ** 1.5; const i = (y * n + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * Math.min(1, a * 1.6)); }
  DOT = new THREE.DataTexture(d, n, n); DOT.needsUpdate = true; return DOT;
}

// ------------------------------------------------------------------------------------------------ beer in the air: amber drops and foam
export class Drops {
  constructor(scene, n = 160) {
    this.n = n; this.k = 0; this.p = new Float32Array(n * 3); this.c = new Float32Array(n * 3); this.vel = Array.from({ length: n }, () => new V()); this.age = new Float32Array(n).fill(9); this.life = new Float32Array(n).fill(1);
    const g = this.geo = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.c, 3));
    this.mat = new THREE.PointsMaterial({ size: 0.06, map: dotTex(), vertexColors: true, transparent: true, depthWrite: false, opacity: 1, sizeAttenuation: true });
    // the burst itself: a soft amber blob that swells and fades in a quarter of a second (it reads across the table)
    this.flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex(), color: 0xffb030, transparent: true, depthWrite: false, depthTest: false, opacity: 0 })); this.flash.renderOrder = 8; this.flash.visible = false; scene.add(this.flash); this.ft = 9;
    this.pts = new THREE.Points(g, this.mat); this.pts.frustumCulled = false; this.pts.renderOrder = 7; this.pts.visible = false; scene.add(this.pts); this.scene = scene;
    // the bottle's own glass: curved shards that spin out and lie on the cloth a moment (one instanced draw, only while they are there)
    const sg = new THREE.CylinderGeometry(0.041, 0.034, 0.05, 3, 1, true, 0, 0.9); sg.translate(0, 0, -0.036); { const q = sg.attributes.position; for (let i = 0; i < q.count; i++) q.setY(i, q.getY(i) + 0.012 * Math.sin(i * 2.7)); } sg.computeVertexNormals();
    this.gl = new THREE.InstancedMesh(sg, M.bottle({ side: THREE.DoubleSide }), SHARDS); this.gl.frustumCulled = false; this.gl.visible = false; this.gl.userData.noCast = true; this.gt = 9; scene.add(this.gl);
    this.sh = Array.from({ length: SHARDS }, () => ({ p: new V(), v: new V(), q: new THREE.Quaternion(), ax: new V(), w: 0, s: 1 }));
  }
  // the bottle breaks: its shards from p, along the flight and out
  shards(p, dir, green) {
    this.gl.material.color.set(green ? 0x1c9a3c : 0xa8560e); this.gt = 0; this.gl.visible = true;
    for (const S of this.sh) { S.v.set(Math.random() - 0.5, Math.random() * 0.9, Math.random() - 0.5).normalize().multiplyScalar(0.7 + Math.random() * 1.2).addScaledVector(dir, -0.35 + Math.random() * 0.5); S.p.copy(p).addScaledVector(S.v, 0.02); S.ax.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(); S.q.setFromAxisAngle(S.ax, Math.random() * 6); S.w = 8 + Math.random() * 14; S.s = 0.45 + Math.random() * 0.65; }
  }
  // a burst at p, thrown mostly along `dir` (the bottle's flight) and out to the sides
  burst(p, dir, n = 90) {
    for (let j = 0; j < n; j++) {
      const i = this.k++ % this.n, foam = Math.random() < 0.3;
      this.p[i * 3] = p.x; this.p[i * 3 + 1] = p.y; this.p[i * 3 + 2] = p.z;
      const v = this.vel[i].set(Math.random() - 0.5, Math.random() * 0.9 - 0.1, Math.random() - 0.5).normalize().multiplyScalar(0.5 + Math.random() * 1.3);
      v.addScaledVector(dir, 0.6 + Math.random() * 0.6);
      this.age[i] = 0; this.life[i] = 0.55 + Math.random() * 0.6;
      if (foam) { this.c[i * 3] = 1; this.c[i * 3 + 1] = 0.96; this.c[i * 3 + 2] = 0.84; } else { this.c[i * 3] = 0.98; this.c[i * 3 + 1] = 0.6 + Math.random() * 0.15; this.c[i * 3 + 2] = 0.1; }
    }
    this.pts.visible = true;
    if (n >= 20) { this.flash.position.copy(p); this.ft = 0; this.flash.visible = true; }
  }
  update(dt) {
    if (this.flash.visible) { this.ft += dt; const u = this.ft / 0.3; this.flash.scale.setScalar(0.15 + 0.4 * Math.sqrt(Math.min(1, u))); this.flash.material.opacity = 0.85 * (1 - u); if (u >= 1) this.flash.visible = false; }
    if (this.gl.visible) {
      this.gt += dt; const out = clamp((SHARD_S - this.gt) / 0.4, 0, 1); if (this.gt > SHARD_S) this.gl.visible = false;
      for (let i = 0; i < SHARDS; i++) {
        const S = this.sh[i], on = Math.hypot(S.p.x, S.p.z) < TABLE_R - 0.03, y0 = on ? TABLE_Y + 0.008 : 0.01; S.v.y -= 6.5 * dt; S.p.addScaledVector(S.v, dt);
        if (S.p.y < y0 && S.v.y < 0 && (S.p.y > y0 - 0.12 || !on)) { S.p.y = y0; S.v.set(S.v.x * 0.45, -S.v.y * 0.28, S.v.z * 0.45); S.w *= 0.4; if (S.v.y < 0.15) { S.v.set(0, 0, 0); S.w = 0; } }
        S.q.premultiply(_sq.setFromAxisAngle(S.ax, S.w * dt)); this.gl.setMatrixAt(i, _sm.compose(S.p, S.q, _c.setScalar(Math.max(0.001, S.s * out))));
      }
      this.gl.instanceMatrix.needsUpdate = true;
    }
    if (!this.pts.visible) return;
    let live = false;
    for (let i = 0; i < this.n; i++) {
      if (this.age[i] > this.life[i]) { this.p[i * 3 + 1] = -99; continue; }
      this.age[i] += dt; live = true; const v = this.vel[i]; v.y -= 4.5 * dt; v.multiplyScalar(Math.exp(-dt * 0.8));
      this.p[i * 3] += v.x * dt; this.p[i * 3 + 1] = Math.max(TABLE_Y + 0.004, this.p[i * 3 + 1] + v.y * dt); this.p[i * 3 + 2] += v.z * dt;
    }
    this.geo.attributes.position.needsUpdate = true; this.pts.visible = live;
  }
  dispose() { this.scene.remove(this.gl); this.gl.geometry.dispose(); this.gl.material.dispose(); this.gl.dispose(); this.scene.remove(this.pts); this.scene.remove(this.flash); this.flash.material.dispose(); this.geo.dispose(); this.mat.dispose(); }
}

// ------------------------------------------------------------------------------------------------ the beer on his own screen (the one hit)
// a quad over the whole picture, drawn last in the overlay: amber at the top and the sides, drips running down from the top edge, foam along it;
// the bottom 35 % (his hand of cards, the buttons) stays clear. It fades out over BEER_T.SCREEN.
export class BeerScreen {
  constructor(overlay) {
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthTest: false, depthWrite: false, uniforms: { uK: { value: 0 }, uT: { value: 0 }, uAsp: { value: 1.78 } },
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `varying vec2 vUv; uniform float uK; uniform float uT; uniform float uAsp;
        float h(float x) { return fract(sin(x * 127.1 + 3.7) * 43758.5453); }
        void main() {
          vec2 p = vUv; float y = 1.0 - p.y;                                     // y: 0 at the top
          float wob = 0.025 * sin(p.x * 23.0 + p.y * 9.0) + 0.02 * sin(p.y * 31.0 - p.x * 7.0);
          float side = min(p.x, 1.0 - p.x) * uAsp, edge = min(side * 0.9, y * 1.3) + wob;
          float rim = smoothstep(0.2, 0.0, edge);
          float cols = 18.0, col = floor(p.x * cols), r = h(col), fx = (fract(p.x * cols) - 0.5) / cols * uAsp;
          float len = 0.05 + 0.3 * r * r + uT * (0.12 + 0.25 * h(col + 9.0));     // each drip runs down as it fades
          float wid = (0.004 + 0.007 * h(col + 5.0)) * (1.0 - 0.45 * clamp(y / len, 0.0, 1.0));
          float stem = step(0.45, r) * smoothstep(wid, wid * 0.4, abs(fx)) * step(y, len);
          float blob = step(0.45, r) * smoothstep(wid * 1.9, wid * 1.1, length(vec2(fx, (y - len) * 0.9)));
          float foam = smoothstep(0.07, 0.0, y + 0.02 * sin(p.x * 57.0)) ;
          float a = max(max(rim * 0.75, max(stem, blob) * 0.8), foam * 0.9);
          a *= 1.0 - smoothstep(0.5, 0.65, y);                                     // his cards and the buttons stay clear
          vec3 c = mix(vec3(0.9, 0.55, 0.08), vec3(1.0, 0.94, 0.8), clamp(foam * 1.2, 0.0, 1.0));
          c += 0.12 * smoothstep(0.6, 1.0, max(stem, blob));                       // a wet highlight in the drips
          gl_FragColor = vec4(c, a * uK);
        }`,
    });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 999; this.mesh.visible = false;
    overlay.add(this.mesh); this.overlay = overlay; this.t = 9;
  }
  hit() { this.t = 0; this.mesh.visible = true; }
  update(dt, aspect) {
    if (!this.mesh.visible) return;
    this.t += dt; const u = this.t / BEER_T.SCREEN;
    this.mat.uniforms.uT.value = u; this.mat.uniforms.uAsp.value = aspect || 1.78;
    this.mat.uniforms.uK.value = sm(0, 0.04, this.t) * (1 - sm(0.45, 1, u)) * 0.92;
    if (u >= 1) this.mesh.visible = false;
  }
  get on() { return this.mesh.visible; }
  dispose() { this.overlay.remove(this.mesh); this.mesh.geometry.dispose(); this.mat.dispose(); }
}

// ------------------------------------------------------------------------------------------------ the methods (Gimmicks.prototype)
export const beerMethods = {
  // the snapshot: which bottles stand, his own last throw, the phase (every screen, every time it changes)
  beerApply(snap) {
    if (!snap) return;
    this.bsnap = { beers: snap.beers || null, phase: snap.phase, paused: !!snap.pause, now: snap.now, at: this.v.T, mine: snap.seats && snap.seats[this.v.you] ? snap.seats[this.v.you].beerAt : null };
    for (const id of BEER_IDS) {
      const e = this.gim && this.gim[id]; if (!e || !e.group) continue;
      e.gone = !!(snap.beers && !snap.beers[id]);
      if (e.thing) continue; // (the things round: things.js draws it where it is)
      if (!e.busy) { e.group.visible = !e.gone; if (!e.gone) this.restore(e); }
    }
  },
  // may he throw this bottle now (as far as this screen knows; the engine decides): '' yes, else why not
  beerWhyNot(e) {
    const s = this.bsnap; if (!s) return 'snap';
    if (e.gone || e.busy) return 'gone';
    if (s.paused) return 'paused';
    if (!['cut', 'deal', 'play'].includes(s.phase)) return 'phase';
    const real = !s.paused && this.v.clockNow ? this.v.clockNow() : null, now = Number.isFinite(real) ? real : s.now + (s.paused ? 0 : this.v.T - s.at); // (the host's clock where the page knows it)
    if (s.mine != null && now < s.mine + BEER.GAP - 0.05) return 'gap';
    return '';
  },
  // a press on a bottle (gimmicks.js click)
  beerClick(e) {
    if (this.beerWhyNot(e)) return this.start('beerno', e, { silent: true }); // (the "not now": his knuckle knocks twice, the bottle stays)
    this.pend = { t0: this.v.T, e, beer: true }; return true;
  },
  beerHoldBegin() {
    const e = this.pend && this.pend.e; if (!e || this.cur) return;
    if (this.beerWhyNot(e)) { this.pend = null; this.start('beerno', e, { silent: true }); return; }
    const P = this.cur = { g: 'beerhold', e, t: 0, dur: 1e9, target: -1, v: 0, fired: {}, nudge: new V(), phase: 'hold' };
    this.live = true; this.hoverName = null; e.busy = true; this.setup(P);
    this.aimed = this.v.hand && this.v.hand.overSeat >= 0 ? this.v.hand.overSeat : -1;
    this.sfx('gl_clunk', { gain: 0.45, pitch: 1.4 }); this.log.push({ T: this.v.T, g: 'beerhold', prop: e.name });
  },
  // let go (gimmicks.js release, for a bottle)
  beerRelease(pend) {
    const cur = this.cur;
    if (cur && cur.g === 'beerhold' && cur.phase === 'hold') {
      const target = this.aimed >= 0 && this.v.actors[this.aimed] ? this.aimed : -1; this.aimed = -1;
      if (target < 0) { this.finish(true); this.cool = 0; this.log.push({ T: this.v.T, g: 'beerback', prop: cur.e.name }); return true; } // over nobody: back where it stood, nothing spent
      cur.phase = 'wait'; cur.target = target; cur.tw = 0;
      this.log.push({ T: this.v.T, g: 'beer', prop: cur.e.name, target });
      this.v.onIntent({ type: 'prop', g: 'beer', id: cur.e.name, target, v: 0 });
      return true;
    }
    if (cur) return false;
    return this.start('beertap', pend.e, { silent: true }); // a quick click: the tink
  },
  // the host refused his throw: the hand puts the bottle back
  beerRefused(m) {
    const P = this.cur;
    this.log.push({ T: this.v.T, g: 'beerno', prop: m && m.id, why: m && m.why });
    if (P && P.g === 'beerhold' && P.phase === 'wait' && (!m || !m.id || m.id === P.e.name)) { this.finish(true); this.start('beerno', P.e, { silent: true, back: true }); }
  },
  // his own throw, taken by the engine: the throw from his hand (or, if his hand gave up waiting, from where it stands)
  beerMine(ev) {
    const e = this.entry(ev.id); if (!e) return;
    const P = this.cur;
    if (P && P.g === 'beerhold' && P.e === e) { P.phase = 'throw'; P.tt = 0; P.target = ev.target; P.ev = ev; return; }
    if (P && P.g === 'carry' && P.e === e) { const from = new V(); e.group.getWorldPosition(from); from.applyMatrix4(this.inv); this.fromMini(from, from); from.y += 0.12; P.thrown = true; this.finish(false); this.cool = this.v.T + 0.3; this.beerFly(e, from, ev.target, ev.by, { scale0: 1 }); return; } // (the things round: from his fist)
    this.beerFly(e, null, ev.target, ev.by, {});
  },
  // the frame of his hold (STEPS.beerhold)
  beerHoldStep(P, dt) {
    if (P.phase === 'hold' && this.pend && this.v.T - this.pend.t0 > BEER_T.LETGO) { this.pend = null; this.finish(true); return; }
    if (P.phase === 'wait') { P.tw += dt; if (P.tw > BEER_T.WAIT) { this.finish(true); return; } }
    if (P.phase === 'throw') {
      P.tt += dt;
      if (P.tt > 0.13 && !P.fired.go) {
        P.fired.go = 1;
        const e = P.e, grp = e.group, from = new V(); grp.getWorldPosition(from); from.applyMatrix4(this.inv); const sc = (grp.scale.x || 0.45) / 0.45;
        this.fromMini(from, from); from.y -= GRIP_Y * 0.5;
        this.pend = null; this.finish(false); this.cool = this.v.T + 0.3;
        this.beerFly(e, from, P.target, this.v.you, { scale0: Math.min(2.2, sc) });
      }
    }
  },
  // how far his hand leans: toward whoever it is aimed at while held, a snap at him when it goes (gimmicks.js SETUPS.beerhold reads it)
  beerLean(P) {
    const a = P.phase === 'hold' ? (this.aimed >= 0 ? this.v.actors[this.aimed] : null) : (P.target >= 0 ? this.v.actors[P.target] : null);
    P.lean = (P.lean || 0) + (((a ? 1 : 0) - (P.lean || 0)) * 0.2);
    const snap = P.phase === 'throw' ? sm(0, 0.12, P.tt) : 0, cock = P.phase === 'wait' ? 1 : P.phase === 'throw' ? 1 - snap : 0;
    return { a, lean: P.lean, snap, cock };
  },

  // ---- somebody else's throw (the event `prop`, g 'beer')
  beerRemote(ev) {
    const v = this.v, R = v.reactions, e = this.entry(ev.id); if (!e || !e.group) return;
    // he was holding that very bottle (a race he lost): his hand lets go of it, it goes to the other
    if (this.cur && this.cur.e === e) { this.pend = null; this.finish(true); }
    e.busy = true; e.group.visible = true; this.restore(e);
    const rt = { e, ev, t: 0, act: null, from: new V(e.home.x, e.home.y, e.home.z), hop: null };
    this.beerArm(rt);
    this.sfx('gl_clunk', { gain: 0.4, pitch: 1.3, pan: this.panOf(ev.by) });
    (this.rthrows || (this.rthrows = [])).push(rt);
    // the table looks at the one throwing, then at the one hit
    for (const w of v.actors) if (w && w.seat !== ev.by && w.seat !== ev.target && (!w.act || w.act.ended || (w.act.pri || 0) < 1)) w.look('seat', ev.by, 1.0, 0.1 + 0.2 * Math.random());
  },
  // the thrower's arm takes the bottle (a hand busy with a card finishes first: stepBeer tries again for up to BEER_T.ARM_WAIT s)
  beerArm(rt) {
    const v = this.v, R = v.reactions, a = v.actors[rt.ev.by], ev = rt.ev, e = rt.e;
    if (!a || !R || a.task || !this.PROP_ACTS || !this.PROP_ACTS.seed) return false;
    const r = (((ev.t || 0) * 1000 + ev.by * 7) | 0) % 1000 / 1000, bowl = new V(e.home.x, TABLE_Y + 0.04, e.home.z);
    if (this.farFrom({ name: e.name }, ev.by)) { const q = a.at('seat', -0.2, TABLE_Y + 0.03, a.edge + 0.27, new V()); rt.hop = { to: q.clone() }; bowl.copy(q); }
    const act = this.PROP_ACTS.seed.make(a, { target: ev.target, bowl, gesture: !!a.human, seed: Math.floor(r * 1e6) });
    const cur = a.act; if (cur && !cur.ended && (cur.pri || 0) > 2.6 && cur.t < cur.dur - 0.4) return false;
    a.act = act; act.pri = 2.6; rt.act = act; return true;
  },
  // a bottle on its way from p0 (or where it stands) to the one hit
  beerFly(e, p0, target, by, o = {}) {
    const v = this.v; e.busy = true; e.flying = true; e.group.visible = true;
    const from = p0 ? p0.clone() : new V(e.home.x, e.home.y + 0.05, e.home.z), to = new V();
    const a = target >= 0 ? v.actors[target] : null;
    if (a) { to.copy(a.k.hc); _a.copy(from).sub(to).setY(0).normalize(); to.addScaledVector(_a, (a.B && a.B.headR3 ? a.B.headR3.z : 0.1) * 0.9); } // (on his face, the side it comes from)
    else if (target === v.you) { to.copy(v.camera.position); _a.set(0, 0, -1).applyQuaternion(v.camera.quaternion); to.addScaledVector(_a, 0.3); to.y -= 0.06; }
    else to.set(0, TABLE_Y + 0.05, 0);
    const d = from.distanceTo(to), dur = 0.32 + d * 0.22;
    (this.flights || (this.flights = [])).push({ e, from, to, t: 0, dur, target, by, arc: 0.12 + d * 0.12, s0: o.scale0 || 1, spin: (Math.random() < 0.5 ? -1 : 1) * (9 + Math.random() * 4), axis: new V(Math.random() - 0.5, 0, Math.random() - 0.5).normalize() });
    this.sfx('throw', { gain: 1.2, pan: this.panOf(by) });
  },
  beerScreen() { const v = this.v; if (!this.bscreen && v.overlay) this.bscreen = new BeerScreen(v.overlay); if (this.bscreen) this.bscreen.hit(); },   // (the play round: a glass of rakija in his face runs down his screen the same way)
  beerHit(F) {
    const v = this.v, R = v.reactions, e = F.e;
    e.flying = false; e.busy = false; e.group.visible = false; this.restore(e); // (gone till the next deal: the snapshot brings it back)
    const dir = _b.copy(F.to).sub(F.from).normalize();
    if (!this.drops && v.scene) this.drops = new Drops(v.scene);
    if (this.drops) { this.drops.burst(F.to, dir, F.target === v.you ? 12 : 110); if (F.target !== v.you) this.drops.shards(F.to, dir, e.name === 'bottleB'); }
    this.sfx('gl_splash', { gain: 1, pan: this.panOf(F.target) });
    const L0 = { T: v.T, g: 'beerhit', target: F.target, by: F.by }; this.log.push(L0);
    if (F.target === v.you) {
      this.beerScreen();
      if (v.kick) v.kick(1.0);
      return;
    }
    const a = v.actors[F.target];
    if (a && R) {
      try { const act = R.play(a, 'drenched', { target: F.by, gesture: false }, 3.0); L0.act = act ? act.tag : null; } catch (err) { /* no act */ }
      a.wet = v.T; // (the drips off him: stepBeer)
      // a neighbour laughs at him
      const L = v.actors.filter((w) => w && w.seat !== F.target && w.seat !== F.by && (!w.act || w.act.ended || (w.act.pri || 0) < 1));
      if (L.length) { const w = L[Math.floor(Math.random() * L.length)]; this.later(0.5, () => { R.play(w, 'watch', { size: 1, target: F.target }, 1.2); }); }
    }
  },
  stepBeer(dt) {
    const v = this.v;
    // somebody else's throw: the bottle stays, hops to a far thrower's hand, rides his hand, and leaves it at the flick
    if (this.rthrows) for (let i = this.rthrows.length - 1; i >= 0; i--) {
      const rt = this.rthrows[i], e = rt.e, act = rt.act; rt.t += dt;
      const t = act && rt.e.busy ? act.t : rt.t, a = v.actors[rt.ev.by], A = a && a.arms ? a.arms[1] : null;
      if (!act && rt.t < BEER_T.ARM_WAIT && a && this.beerArm(rt)) { i++; continue; } // (his hand was busy: now it is free, the act starts this frame)
      const lost = !act || !a || a.act !== act || act.ended;
      let go = false;
      if (lost) { go = act ? true : rt.t >= BEER_T.ARM_WAIT; } // (no arm for it within ARM_WAIT: it flies from where it stands, never later)
      else if (t >= BEER_T.FLICK) go = true;
      else {
        e.flying = true;
        if (rt.hop && t >= 0.1 && t < 0.45) { const u = sm(0.1, 0.45, t); _a.copy(rt.from).lerp(rt.hop.to, u); _a.y += Math.sin(PI * u) * 0.12; e.group.position.copy(_a); }
        else if (t >= 0.38 && A && A.out && (A.mode === 'seedPinch' || A.mode === 'seedFlick')) { e.group.position.copy(A.out.G); e.group.position.y -= GRIP_Y; }
      }
      if (go) { this.rthrows.splice(i, 1); const p0 = e.group.position.clone(); p0.y += GRIP_Y * 0.5; this.beerFly(e, p0, rt.ev.target, rt.ev.by, {}); }
    }
    if (this.flights) for (let i = this.flights.length - 1; i >= 0; i--) {
      const F = this.flights[i]; F.t += dt; const u = clamp(F.t / F.dur, 0, 1), g = F.e.group;
      g.position.lerpVectors(F.from, F.to, u); g.position.y += Math.sin(PI * u) * F.arc - GRIP_Y * 0.5;
      g.quaternion.setFromAxisAngle(F.axis, F.spin * F.t * 0.5 + 0.6 * u);
      g.scale.setScalar(F.s0 + (1 - F.s0) * sm(0, 0.35, u));
      if (u >= 1) { this.flights.splice(i, 1); this.beerHit(F); }
    }
    // the one hit drips for a while (a few drops off his chin)
    if (this.drops) {
      for (const a of v.actors) if (a && a.wet != null && v.T - a.wet < 2.2 && Math.random() < dt * 14) { _c.copy(a.k.hc); _c.y -= 0.08; this.drops.burst(_c, _a.set(0, -1, 0), 1); }
      this.drops.update(dt);
    }
    if (this.bscreen) this.bscreen.update(dt, v.camera ? v.camera.aspect : 1.78);
  },
  beerDispose() {
    if (this.drops) { this.drops.dispose(); this.drops = null; } if (this.bscreen) { this.bscreen.dispose(); this.bscreen = null; }
    this.flights = []; this.rthrows = [];
    for (const id of BEER_IDS) { const e = this.gim && this.gim[id]; if (e) { e.busy = false; e.flying = false; } }
  },
};
