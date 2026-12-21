// His own screen drunk and high (the drunk-high round, 21 Dec; his 19:15-20:03 in media/review/THINGS-LOG.md "The drunk-high round"). The pool
// is the engine's (src/drunk.js, the snapshot's seats[me].dk); this draws what it feels like, on his screen only:
//   drunk (the level shown, late):  Touch a warmth and a tiny sway; Warm light sway, darker edges, a bassier radio; Loose a gentle sway, the
//     lids drooping now and then, the hand trailing a hair; Drunk a real sway and tilt, droopy lids, the hand lagging and drifting, the radio and
//     crowd dull and echoey; Gone (worse up to 7.5) a big slow sway, the lids closing every few seconds, a tunnel, a heartbeat, a muffled radio;
//     the fuse (5 s: the tunnel closes, the heart), OUT (black, a thud, 15 s, the game goes on), DEAD (the flatline, the ambulance, the deal
//     watched grey from his chair), a hangover after either (washed out, a throb, a tinny radio, a jitter in the hand)
//   weed (his hits; music first): Touch the radio a touch warmer; Warm warmer and bassier, the crowd softer; Floaty the music wobbling with
//     reverb, a soft glow, a breathing zoom; Melted deep dub, echoing card slaps, a glow pulsing, colours drifting
//   both (3 hits and Warm or more): the wild layer, one more kind of thing per stage (Warm trails, Loose the breathing, Drunk the time pulses,
//     Gone the spins and the doubled hand, OUT the dream black); in with a warm-white swell and a whoomp, out top layer first
// Slow motion only: no fast shake, no strobe. The camera is moved here (the clicks still land under the mouse); nothing here ever slows the
// view's clock. Every number in TIPSY, the pool's numbers in src/drunk.js.
import { SOUSE, WEED, poolAt, drunkStage, goneDepth, weedStage, WeedPool, WildSwitch } from '../drunk.js';

export const TIPSY = {
  // the drink, by the level shown (glasses): [level, value] points, straight lines between
  sway: [[0, 0], [0.3, 0.003], [1, 0.005], [1.5, 0.008], [2.5, 0.014], [3.5, 0.03], [4.5, 0.045], [7.5, 0.08]],   // the head's sway (rad)
  vig: [[0, 0], [1.5, 0.12], [2.5, 0.22], [3.5, 0.35], [4.5, 0.5], [7.5, 0.72]],                                     // darker edges
  tunnel: [[4.4, 0], [7.5, 0.6]],                                                                                       // the tunnel (Gone)
  lid: [[2.4, 0], [2.5, 0.12], [3.5, 0.22], [4.5, 0.35], [7.5, 0.55]],                                                  // how far the lids come down when they droop (of the half screen)
  lidEvery: [[2.5, 11], [3.5, 7], [4.5, 4.5], [7.5, 2.6]],                                                              // how often (s)
  blur: [[0, 0], [3.5, 0.15], [4.5, 0.45], [7.5, 1.1]],                                                                 // a hair of blur from drink
  lag: [[0, 0], [2.5, 0], [3, 0.035], [3.5, 0.1], [4.5, 0.16], [7.5, 0.25]],                                            // the hand's lag (s, at most 0.25)
  drift: [[0, 0], [3, 0], [3.5, 0.006], [4.5, 0.014], [7.5, 0.03]],                                                     // the hand's wander (of the screen's width)
  bpm: [[4.5, 70], [7.5, 52]],                                                                                          // the heartbeat at Gone
  // the weed, by hits
  wGlow: [[0, 0], [3.5, 0.15], [5.5, 0.4], [8, 0.6]],
  wBlur: [[3.4, 0], [3.5, 0.5], [5.5, 1.1], [8, 1.5]],
  wSat: [[0, 1], [0.5, 1.05], [1.5, 1.14], [3.5, 1.22], [5.5, 1.32], [8, 1.4]],
  wZoom: [[3.4, 0], [3.5, 0.012], [8, 0.022]],
  // the wild layer
  spinMax: 12 * Math.PI / 180, spinRate: 3 * Math.PI / 180,   // the spins: at most 12°, never faster than 3° a second
  breathe: 7,                                                  // Loose: the mix and the room breathe every 7 s
  pulseEvery: [10, 15], pulseFor: 2,                           // Drunk: time pulses
  wildIn: 3, wildOut: 4,                                       // its fade in and out (s)
  // OUT and the rest
  black: 0.4, deadBlack: 7, wakeWhite: 1.6, wakeSpins: 10, hang: SOUSE.HANG,
};
export const pw = (pts, x) => { if (x <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [a, A] = pts[i - 1], [b, B] = pts[i]; return A + (B - A) * (x - a) / (b - a); } return pts[pts.length - 1][1]; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const toward = (x, to, up, down, dt) => (to > x ? Math.min(to, x + dt / up) : Math.max(to, x - dt / down));

// the steady look at a drunk level x and weed h (no time in it): the numbers the frame works from
export function levels(x, h = 0) {
  const sd = drunkStage(x), ws = weedStage(h);
  return { x, h, sd, ws, sway: pw(TIPSY.sway, x), vig: pw(TIPSY.vig, x), tunnel: pw(TIPSY.tunnel, x), lid: pw(TIPSY.lid, x), lidEvery: pw(TIPSY.lidEvery, x), blur: pw(TIPSY.blur, x) + pw(TIPSY.wBlur, h),
    lag: pw(TIPSY.lag, x), drift: pw(TIPSY.drift, x), gone: goneDepth(x), glow: pw(TIPSY.wGlow, h), sat: pw(TIPSY.wSat, h), zoom: pw(TIPSY.wZoom, h) };
}
// the sound at a drunk level and weed h (the radio, the mix, the crowd): audio.setTrip's numbers
export function soundAt(x, h, o = {}) {
  const sd = drunkStage(x), ws = weedStage(h), g = goneDepth(x);
  const p = { bass: 0, radioLP: 20000, wob: 0, wobHz: 0.18, sag: 0, echo: 0, tinny: 0, mixLP: 20000, sfxEcho: 0, crowd: 1, crowdLP: 20000, music: 1 };
  const lo = (k, v) => { p[k] = Math.min(p[k], v); }, hi = (k, v) => { p[k] = Math.max(p[k], v); };
  // the drink
  if (sd >= 2) hi('bass', 4); if (sd >= 3) { hi('bass', 6); lo('radioLP', 9000); }
  if (sd >= 4) { lo('radioLP', 3000); hi('echo', 0.25); lo('crowd', 0.7); lo('crowdLP', 2500); hi('sfxEcho', 0.15); lo('mixLP', 9000); }
  if (sd >= 5) { lo('radioLP', 1300 - 700 * g); hi('echo', 0.35 + 0.15 * g); lo('mixLP', 3200 - 1700 * g); lo('crowd', 0.55 - 0.15 * g); lo('crowdLP', 1500); }
  // the weed (music first)
  if (ws >= 1) hi('bass', 2); if (ws >= 2) { hi('bass', 5); lo('radioLP', 6500); lo('crowd', 0.8); }
  if (ws >= 3) { hi('wob', 0.7); hi('echo', 0.3); lo('crowd', 0.5); lo('crowdLP', 1500); hi('bass', 7); }
  if (ws >= 4) { hi('wob', 1); lo('radioLP', 950); hi('echo', 0.62); hi('sfxEcho', 0.45); lo('crowd', 0.35); lo('crowdLP', 900); hi('bass', 9); p.wobHz = 0.13; }
  if (o.hang > 0) { hi('tinny', 0.7 * o.hang); lo('radioLP', 20000 - 15000 * o.hang); lo('bass', 0); }
  return p;
}

export class Tipsy {
  constructor(canvas, audio) {
    this.canvas = canvas; this.audio = audio; this.t = 0;
    this.rec = null; this.hostAt = 0; this.hostT = 0;           // the snapshot's pool for him, and when it came (host time, this view's time)
    this.weed = new WeedPool(); this.wild = new WildSwitch();
    this.W = [0, 0, 0, 0, 0, 0];                                // the wild layers' fades (2 trails, 3 breathing, 4 time pulses, 5 spins, OUT the dream)
    this.L = levels(0, 0); this.x = 0; this.h = 0;
    this.lidK = 0; this.nextLid = 6; this.lidT = -1;            // the lids drooping now (0..1)
    this.spin = 0; this.spinV = 0; this.spinDir = 1; this.spinPhase = 'drift';
    this.pulseK = 0; this.nextPulse = 12;                        // a time pulse (0..1)
    this.heartAt = 0; this.beat = 0;                             // the heartbeat (beat: its pulse, 0..1)
    this.black = 0; this.white = 0; this.swell = 0; this.grey = 0; this.hangK = 0;
    this.zz = null; this.zzKind = null; this.zzAt = 0; this.wakeSpin = 0; this.dreamOn = false;
    this.trailK = 0; this.ghostK = 0; this.prevQ = null; this.handOff = [0, 0];
    this.on = false; this.soundAt = -1; this.lastSound = '';
    this.log = [];
    this.say = null;                                             // (index.js) a bot's line at his crossing in: say('gim_wild')
  }
  // ---- inputs
  setMine(dk, hostNow, viewT, paused = false) {   // the snapshot's record for him (null: none), at host time hostNow (paused: the pool stands still)
    this.rec = dk || null; this.paused = !!paused; if (Number.isFinite(hostNow)) { this.hostAt = hostNow; this.hostT = viewT ?? this.t; }
  }
  hostNow() { return this.paused ? this.hostAt : this.hostAt + (this.t - this.hostT); }
  hit() { this.weed.hit(this.t); this.log.push({ t: this.t, hit: 1 }); }
  // ?tipsy=<glasses>,<hits>: the weed starts at the hits (the glasses go into the engine's pool: main.js)
  startAt(hits) { this.weed.h = Math.min(WEED.MAX, Math.max(0, hits || 0)); }
  reset() { this.rec = null; this.weed.reset(); this.wild = new WildSwitch(); this.W.fill(0); this.black = this.white = this.swell = this.grey = 0; this.x = this.h = 0; this.L = levels(0, 0); this.dream(false); this.apply(); }
  // a drunk event about him (index.js passes his own): the fuse, OUT, DEAD, waking, back, the cough
  event(ev) {
    const A = this.audio; this.log.push({ t: this.t, ev: ev.act });
    if (ev.act === 'out') { this.trip('thud'); this.zzAt = this.t; if (this.W[5] > 0.3 || this.wild.on) { this.dream(true); this.laughSlow(); } }
    if (ev.act === 'dead') { this.trip('thud'); this.trip('flatline'); this.later(4, () => this.trip('siren', { dur: 9 })); this.zzAt = this.t; }
    if (ev.act === 'wake') { this.dream(false); this.white = Math.max(this.white, this.wild.on || this.W[5] > 0.2 ? 1 : 0.5); if (this.wild.on) this.wakeSpin = TIPSY.wakeSpins; }
    if (ev.act === 'back') { this.grey = 0; this.white = 0.6; }
    void A;
  }
  // ---- the frame
  update(dt) {
    this.t += dt; this.runLater();
    const now = this.hostNow(), P = poolAt(this.rec, now), Z = this.rec && this.rec.zz ? this.rec.zz : null;
    const x = P.show, h = this.weed.update(this.t, dt);
    this.x = x; this.h = h; this.zz = Z;
    const L = this.L = levels(x, h);
    // the wild layer: on, off (only after 5 s below), the swell at crossing in; its layers in, out top first
    const flip = this.wild.update(h, x, dt);
    if (flip === 'in') this.crossIn();
    for (let k = 2; k <= 5; k++) {
      const want = this.wild.on && L.sd >= k ? 1 : 0, higherOut = this.W.slice(k + 1, 6).every((q) => q < 0.05);
      this.W[k] = want === 1 ? Math.min(1, this.W[k] + dt / TIPSY.wildIn) : higherOut ? Math.max(0, this.W[k] - dt / TIPSY.wildOut) : this.W[k];
    }
    if (this.wakeSpin > 0) { this.wakeSpin -= dt; this.W[5] = Math.max(this.W[5], Math.min(1, this.wakeSpin)); }
    this.swell = Math.max(0, this.swell - dt / 2.2); this.white = Math.max(0, this.white - dt / TIPSY.wakeWhite);
    // OUT, DEAD, the fuse, the hangover
    const fuse = Z && Z.k === 'fuse' ? clamp((now - Z.at) / SOUSE.FUSE, 0, 1) : 0, out = !!Z && Z.k === 'out', dead = !!Z && Z.k === 'dead';
    this.fuse = fuse; this.black = toward(this.black, out || (dead && this.t - this.zzAt < TIPSY.deadBlack) ? 1 : 0, TIPSY.black, 1.2, dt);
    this.grey = toward(this.grey, dead ? 1 : 0, 2, 1, dt);
    const hang = this.rec && this.rec.hang > now ? this.rec.hang - now : 0; this.hangK = toward(this.hangK, hang > 0 ? Math.min(1, hang / 10) : 0, 1.5, 3, dt);
    if (this.dreamOn && !out) this.dream(false);
    // the lids: droop now and then from Loose (and close at the fuse)
    if (L.lid > 0 && this.t > this.nextLid && this.lidT < 0) { this.lidT = 0; this.nextLid = this.t + L.lidEvery * (0.7 + 0.6 * hash(this.t)); }
    let lid = 0; if (this.lidT >= 0) { this.lidT += dt; const d = 0.9 + 0.8 * L.gone, k = this.lidT / d; lid = k < 1 ? Math.sin(Math.PI * k) : 0; if (k >= 1) this.lidT = -1; }
    this.lidK = Math.max(lid * L.lid, fuse * 0.85);
    // the time pulses (wild Drunk): every 10-15 s, about 2 s
    if (this.W[4] > 0.05) { if (this.t > this.nextPulse) { this.pulseT = 0; this.nextPulse = this.t + TIPSY.pulseEvery[0] + (TIPSY.pulseEvery[1] - TIPSY.pulseEvery[0]) * hash(this.t + 3); } }
    if (this.pulseT != null) { this.pulseT += dt; const k = this.pulseT / TIPSY.pulseFor; this.pulseK = k < 1 ? Math.sin(Math.PI * k) * this.W[4] : 0; if (k >= 1) this.pulseT = null; } else this.pulseK = 0;
    // the spins (wild Gone): the room rolls slowly to one side, he corrects it; never past 12°, never faster than 3° a second
    this.spinStep(dt);
    // the heartbeat: Gone, the fuse, OUT
    const bpm = fuse > 0 ? 60 + 50 * fuse : out ? 48 : L.sd >= 5 ? pw(TIPSY.bpm, x) : 0;
    if (bpm > 0 && this.t >= this.heartAt) { this.heartAt = this.t + 60 / bpm; this.beat = 1; this.trip('heart', { gain: 0.5 + 0.5 * Math.max(L.gone, fuse) }); }
    this.beat = Math.max(0, this.beat - dt * 4);
    // the trails and the doubled hand
    this.trailK = Math.min(1, this.W[2] * 0.7 + this.pulseK * 0.3); this.ghostK = this.W[5];
    // the hand (index.js reads hand())
    const jit = this.hangK > 0 ? 0.0015 * this.hangK : 0;
    this.handOff[0] = L.drift * (Math.sin(this.t * 0.37) + 0.6 * Math.sin(this.t * 0.83 + 1)) / 1.6 + jit * Math.sin(this.t * 23);
    this.handOff[1] = L.drift * 0.6 * Math.sin(this.t * 0.51 + 2) + jit * Math.sin(this.t * 19 + 1);
    this.apply(); this.sound();
  }
  // what the input does with the mouse (index.js): lag (s), offset (of the screen's width and height), the doubled hand
  hand() { const z = this.zz && (this.zz.k === 'out' || this.zz.k === 'dead'); return { lag: this.L.lag, dx: this.handOff[0], dy: this.handOff[1], ghost: this.ghostK, off: !!z }; }
  // nothing he does counts while OUT or DEAD
  inputOff() { return !!(this.zz && (this.zz.k === 'out' || this.zz.k === 'dead')); }
  spinStep(dt) {
    const k = this.W[5], max = TIPSY.spinMax * k, R = TIPSY.spinRate;
    if (k < 0.01 && Math.abs(this.spin) < 1e-4) { this.spin = 0; this.spinV = 0; return; }
    let want;
    if (this.spinPhase === 'drift') { want = this.spinDir * R * 0.8; if (Math.abs(this.spin) >= max * (0.75 + 0.25 * hash(this.spinDir + Math.floor(this.t / 9)))) this.spinPhase = 'fix'; }
    else { want = -Math.sign(this.spin || 1) * R * 0.95; if (Math.abs(this.spin) < max * 0.15) { this.spinPhase = 'drift'; if (hash(Math.floor(this.t)) < 0.35) this.spinDir = -this.spinDir; } }
    if (k < 0.05) want = -Math.sign(this.spin) * Math.min(R, Math.abs(this.spin) / Math.max(dt, 1e-3));
    this.spinV += clamp(want - this.spinV, -R * dt, R * dt);   // (eased: it never jerks)
    this.spinV = clamp(this.spinV, -R, R);
    this.spin = clamp(this.spin + this.spinV * dt, -TIPSY.spinMax, TIPSY.spinMax);
  }
  crossIn() {
    this.swell = 1; this.trip('whoomp'); this.trip('sweep'); this.log.push({ t: this.t, wild: 'in' });
    if (this.say) this.later(1.2, () => { try { this.say('gim_wild'); } catch (e) { /* no line */ } });
  }
  // the head: called by the view right after it aims the camera, every frame
  cam(camera) {
    const L = this.L, t = this.t, out = this.black > 0.98;
    const spinsOn = this.W[5];
    const A = L.sway * (1 + 0.6 * this.W[3]);
    if (A > 0) {
      const yaw = A * (Math.sin(t * 0.31) + 0.5 * Math.sin(t * 0.73 + 1)) / 1.5;
      const pitch = A * 0.55 * Math.sin(t * 0.43 + 2);
      const roll = A * 1.6 * Math.sin(t * 0.23 + 0.5) + A * 0.35 * Math.sin(t * 0.61) + (L.sd >= 4 ? A * 0.6 : 0);   // (Drunk tilts: the roll sits to one side)
      camera.rotateY(yaw); camera.rotateX(pitch); camera.rotateZ(roll);
    }
    if (this.fuse > 0) camera.rotateX(-0.22 * this.fuse * this.fuse);   // (the fuse: his head goes down toward the table)
    if (this.spin) camera.rotateZ(this.spin);
    // the time pulse: the camera's own movement eases to a crawl (the view's clock untouched)
    if (this.pulseK > 0.02 && this.prevQ && !out) camera.quaternion.slerp(this.prevQ, 0.85 * this.pulseK);
    (this.prevQ || (this.prevQ = camera.quaternion.clone())).copy(camera.quaternion);
    // the zoom: weed's slow breathing (stepping back while the spins are on), the room breathing with the mix (wild Loose)
    const room = this.W[3] * 0.025 * (0.5 + 0.5 * Math.sin(2 * Math.PI * t / TIPSY.breathe));
    const weed = L.zoom * (1 - 0.7 * spinsOn) * (0.5 + 0.5 * Math.sin(t * 0.55)); this.zoomWeed = weed;
    const z = 1 + weed + room;
    if (Math.abs(z - 1) > 1e-4 || this.zoomed) { camera.zoom = z; camera.updateProjectionMatrix(); this.zoomed = Math.abs(z - 1) > 1e-4; }
  }
  // ---- the picture: the canvas's filter and the overlays (built on first need; none headless)
  ensureDom() {
    if (this.dom !== undefined) return this.dom;
    const c = this.canvas, doc = typeof document !== 'undefined' ? document : null;
    if (!doc || !c || !c.parentElement || !doc.createElement) return (this.dom = null);
    const mk = (css) => { const d = doc.createElement('div'); d.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:4;opacity:0;' + css; c.parentElement.appendChild(d); return d; };
    const cv = (z) => { const e = doc.createElement('canvas'); e.style.cssText = `position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:${z};opacity:0`; c.parentElement.appendChild(e); return e; };
    this.dom = {
      trail: cv(3), ghost: cv(3),
      vig: mk(''), lidT: mk('bottom:auto;height:50%;background:linear-gradient(#000 70%,rgba(0,0,0,0));transform-origin:top;opacity:1;transform:scaleY(0)'),
      lidB: mk('top:auto;height:50%;background:linear-gradient(rgba(0,0,0,0),#000 30%);transform-origin:bottom;opacity:1;transform:scaleY(0)'),
      glow: mk('background:radial-gradient(circle at 50% 45%,rgba(255,236,190,0.55),rgba(255,210,150,0.15) 60%,rgba(0,0,0,0) 80%);mix-blend-mode:screen'),
      white: mk('background:#fff6e4'), black: mk('background:#000'),
    };
    return this.dom;
  }
  apply() {
    const c = this.canvas, L = this.L; if (!c || !c.style) return;
    const any = L.x > 0.01 || L.h > 0.01 || this.black > 0 || this.white > 0 || this.grey > 0 || this.hangK > 0 || this.swell > 0 || this.W.some((q) => q > 0);
    if (!any) { if (this.on) { c.style.filter = ''; this.on = false; const D = this.dom; if (D) for (const k in D) { if (k === 'lidT' || k === 'lidB') D[k].style.transform = 'scaleY(0)'; else D[k].style.opacity = 0; } } return; }
    this.on = true; const t = this.t;
    // the colours: drink warms and darkens a hair; weed saturates and warms; Melted drifts the hue and pulses the glow; the hangover washes out
    const melt = L.ws >= 4 ? 1 : 0, spinsBack = 1 - 0.7 * this.W[5];
    const sat = (L.sat + 0.04 * Math.min(1, L.x)) * (1 - 0.55 * this.hangK) * (1 - 0.85 * this.grey);
    const warm = Math.min(0.35, 0.05 * Math.min(1, L.x) + 0.04 * L.ws + 0.06 * this.W[2]);
    const hue = (melt * 14 + this.W[3] * 6) * Math.sin(t * 0.21);
    const throb = this.hangK * 0.05 * Math.max(0, Math.sin(t * 2 * Math.PI * 0.9)) ** 4;
    const br = (1 - 0.04 * Math.min(1, L.x / 2) + 0.05 * L.glow + 0.05 * this.hangK - throb) * (1 - 0.4 * this.grey);
    const blur = L.blur * (L.ws >= 3 ? spinsBack : 1) + 0.6 * this.pulseK;
    c.style.filter = `blur(${blur.toFixed(2)}px) saturate(${sat.toFixed(3)}) sepia(${warm.toFixed(3)}) hue-rotate(${hue.toFixed(1)}deg) brightness(${br.toFixed(3)})${this.hangK > 0 ? ` contrast(${(1 - 0.12 * this.hangK).toFixed(3)})` : ''}`;
    const D = this.ensureDom(); if (!D) return;
    // the edges and the tunnel (the heartbeat pulses it; the fuse closes it)
    const tun = Math.min(1, L.tunnel + 0.15 * this.beat * (L.sd >= 5 ? 1 : 0) * (1 + this.W[5]) + this.fuse * 0.9), inner = 62 - 42 * tun;
    D.vig.style.background = `radial-gradient(ellipse at 50% 48%, rgba(0,0,0,0) ${inner.toFixed(0)}%, rgba(0,0,0,${(0.55 + 0.45 * tun).toFixed(2)}) ${Math.min(100, inner + 40).toFixed(0)}%)`;
    D.vig.style.opacity = Math.min(1, L.vig + tun + 0.25 * this.grey).toFixed(3);
    D.lidT.style.transform = D.lidB.style.transform = `scaleY(${this.lidK.toFixed(3)})`;
    const g = L.glow * spinsBack * (melt ? 0.65 + 0.35 * Math.sin(t * 2 * Math.PI * 1.05) : 1);
    D.glow.style.opacity = g.toFixed(3);
    D.white.style.opacity = Math.max(this.swell > 0 ? 0.5 * Math.sin(Math.PI * (1 - this.swell)) : 0, this.white).toFixed(3);   // (the swell: up and down over 2.2 s, no flash)
    D.black.style.opacity = this.black.toFixed(3);
  }
  // after the frame is drawn (index.js): the trails and the doubled hand are copies of it, made at once while it is still there
  post(hand) {
    const D = this.dom, src = this.canvas; if (!D || !src || !src.width) return;
    if (this.trailK > 0.01) {
      const T = D.trail, w = Math.max(1, src.width >> 1), h = Math.max(1, src.height >> 1); if (T.width !== w || T.height !== h) { T.width = w; T.height = h; }
      const x = T.getContext('2d'); x.globalAlpha = 0.16 + 0.1 * (1 - this.pulseK); x.drawImage(src, 0, 0, w, h); x.globalAlpha = 1;   // (old frames fade: what moves leaves a ghost behind)
      T.style.opacity = (0.65 * this.trailK).toFixed(3); T.style.filter = src.style.filter;
    } else if (D.trail.style.opacity !== '0') D.trail.style.opacity = 0;
    if (this.ghostK > 0.01 && hand) {
      const G = D.ghost, w = src.width, h = src.height; if (G.width !== w || G.height !== h) { G.width = w; G.height = h; }
      const x = G.getContext('2d'); x.clearRect(0, 0, w, h);
      const cx = (hand.x + 1) / 2 * w, cy = (1 - hand.y) / 2 * h, R = 0.24 * w, ox = (0.03 + 0.012 * Math.sin(this.t * 0.6)) * w, oy = 0.012 * h * Math.sin(this.t * 0.43);
      x.save(); x.beginPath(); x.ellipse(cx + ox, cy + oy + 0.1 * h, R, R * 0.9, 0, 0, 2 * Math.PI); x.clip(); x.drawImage(src, cx - R, cy - R + 0.1 * h, 2 * R, 2 * R, cx - R + ox, cy - R + 0.1 * h + oy, 2 * R, 2 * R); x.restore();
      G.style.opacity = (0.38 * this.ghostK).toFixed(3); G.style.filter = src.style.filter;
    } else if (D.ghost.style.opacity !== '0') D.ghost.style.opacity = 0;
  }
  // ---- the sound
  sound() {
    const A = this.audio; if (!A || !A.setTrip) return;
    const p = soundAt(this.x, this.h, { hang: this.hangK });
    // wild Loose: the whole mix opens and closes every ~7 s; wild Drunk: the radio sags and the voices echo in a pulse; wild Gone: each beat ducks the music
    if (this.W[3] > 0) { const b = 0.5 + 0.5 * Math.sin(2 * Math.PI * this.t / TIPSY.breathe); p.mixLP = Math.min(p.mixLP, 20000 - (20000 - (700 + 5000 * b)) * this.W[3]); }
    if (this.pulseK > 0) { p.sag = this.pulseK; p.sfxEcho = Math.max(p.sfxEcho, 0.8 * this.pulseK); p.echo = Math.max(p.echo, 0.5 * this.pulseK); }
    if (this.W[5] > 0 && this.beat > 0.5) { p.music = 1 - 0.45 * this.W[5]; p.fast = true; }
    if (this.fuse > 0) { p.mixLP = Math.min(p.mixLP, 2500 - 2000 * this.fuse); p.fast = true; }
    if (this.black > 0.5) { p.mixLP = Math.min(p.mixLP, this.dreamOn ? 1200 : 500); p.crowd = Math.min(p.crowd, 0.3); }
    if (this.grey > 0.5) { p.mixLP = Math.min(p.mixLP, 900); }
    const key = JSON.stringify(p, (k, v) => (typeof v === 'number' ? Math.round(v * 50) / 50 : v));
    if (key === this.lastSound || (this.t - this.soundAt < 0.12 && !p.fast)) return;
    this.lastSound = key; this.soundAt = this.t; try { A.setTrip(p); } catch (e) { /* no sound */ }
  }
  trip(name, o) { const A = this.audio; if (A && A.trip) try { A.trip(name, o); } catch (e) { /* no sound */ } }
  dream(on) { if (on === this.dreamOn) return; this.dreamOn = on; this.trip('dream', { on }); }
  laughSlow() { const A = this.audio; if (!A || !A.play) return; for (const [dt, g] of [[0.6, 1], [2.2, 0.8], [5, 0.7]]) this.later(dt, () => { try { A.play('laugh_group', { rate: 0.5, gain: g }); } catch (e) { /* none */ } }); }
  later(dt, fn) { (this.todo || (this.todo = [])).push([this.t + dt, fn]); }
  runLater() { const L = this.todo; if (!L || !L.length) return; for (let i = L.length - 1; i >= 0; i--) if (this.t >= L[i][0]) { const f = L[i][1]; L.splice(i, 1); f(); } }
}
function hash(x) { const s = Math.sin(x * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); }
