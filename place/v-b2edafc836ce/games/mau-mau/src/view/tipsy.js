// His own screen drunk and high (the drunk-high round, 21 Dec; his 19:15-20:03 in media/review/THINGS-LOG.md "The drunk-high round"; the picture of
// every stage made again in the improvement round, 22 Dec, media/review/LOOKS2-drunk.md). The pool is the engine's (src/drunk.js, the snapshot's
// seats[me].dk); this says what it feels like, on his screen only: one idea a stage, so each is told from the next with the text off.
//   drunk (the level shown, late):  Touch: the warmth going up his throat, the light turns gold. Warm: everything is beautiful: every light bleeds,
//     rosy, he leans in. Loose: a fish-eye on a boat: faces loom, the table rocks. Drunk: he sees double (hold the mouse still and he squints: the
//     two come together), one lid lower, the radio in two ears. Gone: the table far away down a tunnel that beats, everything dragged, grey.
//   the fuse (5 s: it all backs away, then his head goes down), OUT (black, Z's, one look from the cloth, a coaster on his face), DEAD (the monitor,
//     the umrlica, the ambulance, then the deal watched grey from above, a halo), a hangover after either (glare, a throb, he winces at every slam)
//   weed (his hits; music first: the picture moves with the radio's own bass):  Touch: colours come up. Warm: lids at half mast, smoke. Floaty:
//     under water, he bobs. Melted: the stands drip and run through the rainbow, the middle and his cards stay true.
//   both (3 hits and Warm or more): one more kind of thing per stage: Warm rainbow trails, Loose the room breathes, Drunk time sticks (an echo
//     tunnel), Gone the spins, the drain in the middle and a second hand that comes late, OUT the dream (sheep)
// The picture is tipsy-fx.js (one pass over the frame; NIZAK: overlays and the browser's filter, no copies), the flat jokes tipsy-jokes.js.
// Slow motion only: no fast shake, no strobe. The camera is moved here; his mouse goes through the same bend as the picture (bendXY), so a click lands
// on what he sees. Nothing here ever slows the view's clock. Every number in TIPSY, the pool's numbers in src/drunk.js.
import { Vector3, Quaternion } from 'three';
import { TipsyFx, still, bend } from './tipsy-fx.js';
import { Jokes } from './tipsy-jokes.js';
import { TABLE_Y, TABLE_R } from './rig.js';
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
  // how much of each stage's one idea there is at a level (0..1): full in its own stage, gone (or a rest of it) in the next
  gold: [[0, 0], [0.25, 0.4], [0.8, 1], [1.3, 1], [2, 0.45], [2.8, 0]],                                                // Touch: the light turns gold
  rosy: [[1.3, 0], [1.6, 0.85], [2, 1], [2.4, 1], [2.8, 0.3], [3.6, 0]],                                                // Warm: lights bleed, everybody is beautiful
  boat: [[2.4, 0], [2.7, 0.85], [3, 1], [3.4, 1], [3.8, 0.2], [4.4, 0]],                                                // Loose: the fish-eye and the rocking
  two: [[3.4, 0], [3.7, 0.9], [4, 1], [4.4, 1], [5, 0.75], [7.5, 1]],                                                   // Drunk: seeing double (stays under Gone)
  far: [[4.4, 0], [4.8, 0.7], [6, 0.9], [7.5, 1]],                                                                      // Gone: the tunnel, the drag, no colour
  back: [[1.4, 0], [2, -0.07], [2.7, 0], [3.5, 0.05], [4.4, 0.1], [5, 0.32], [7.5, 0.62]],                              // how far away the table is (m further than his eye; under 0: he leans in)
  fish: 0.5, boatRoll: 0.062, boatEvery: 7.5,                                                                          // the fish-eye (0..1); the rocking (rad, s)
  slide: [[3.4, 0], [3.8, 0.05], [4.5, 0.065], [7.5, 0.11]], slideFor: [3.1, 1.15],                                       // Drunk and Gone: the room slides off to one side (rad) and his eyes fetch it back (s, s)
  dbl: [0.05, 0.075], squint: [0.8, 2.6],                                                                               // the second picture this far off (Drunk, Gone; of the width); the mouse still this long: he squints; it holds this long
  wFresh: [[0, 0], [0.5, 0.7], [1, 1], [1.5, 0.9], [3.5, 0.7], [8, 0.6]],                                               // weed: Touch
  wHalf: [[1.4, 0], [1.8, 0.9], [2.5, 1], [3.4, 1], [3.9, 0.22], [8, 0.12]],                                            // Warm: lids at half mast, smoke
  wWater: [[3.4, 0], [3.8, 0.9], [4.5, 1], [5.3, 1], [5.8, 0.4], [8, 0.3]],                                             // Floaty: under water
  wMelt: [[5.4, 0], [5.9, 0.85], [7, 1], [8, 1]],                                                                       // Melted
  bob: 0.028, bobEvery: 9,                                                                                              // Floaty: he bobs this much (m), this often (s)
  fallFor: 0.35, riseFor: 1.9, peekAt: [6, 10.2], ghostUp: 0.42,                                                        // the fuse's end: his head goes down; waking: up again; OUT: one eye opens from..to; DEAD: he floats this high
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
// the sound at a drunk level and weed h (the radio, the mix, the crowd): audio.setTrip's numbers. Each stage's sound is its picture's: Warm the bass
// comes round him, Loose a record off its centre, rocking with the table, Drunk the music in two ears a moment apart (as he sees double), Gone from
// the far end of the tunnel; weed: Warm warmer, Floaty a wobble in a big room (under water), Melted dub: the bass pumps the rest, echoes, and now
// and then the music drops out and leaves only its echo (dub: this.dub)
export function soundAt(x, h, o = {}) {
  const sd = drunkStage(x), ws = weedStage(h), g = goneDepth(x), boat = pw(TIPSY.boat, x), two = pw(TIPSY.two, x);
  const p = { bass: 0, radioLP: 20000, wob: 0, wobHz: 0.18, sag: 0, echo: 0, tinny: 0, mixLP: 20000, sfxEcho: 0, crowd: 1, crowdLP: 20000, music: 1, pump: 0, room: 0, split: 0, turn: 0, wah: 0, dub: 0, dark: 0 };
  const lo = (k, v) => { p[k] = Math.min(p[k], v); }, hi = (k, v) => { p[k] = Math.max(p[k], v); };
  // the drink
  if (sd >= 1) hi('bass', 1.5); if (sd >= 2) hi('bass', 5); if (sd >= 3) { hi('bass', 6); lo('radioLP', 9000); }
  p.wow = boat; p.split = 0.9 * two * (1 - 0.6 * g);
  if (sd >= 4) { lo('radioLP', 3600); hi('echo', 0.2); lo('crowd', 0.7); lo('crowdLP', 2500); hi('sfxEcho', 0.18); lo('mixLP', 9000); }
  if (sd >= 5) { lo('radioLP', 1300 - 700 * g); hi('room', 0.45 + 0.35 * g); lo('mixLP', 3200 - 1700 * g); lo('crowd', 0.55 - 0.15 * g); lo('crowdLP', 1500); }
  // the weed (music first)
  if (ws >= 1) hi('bass', 2.5); if (ws >= 2) { hi('bass', 5); lo('radioLP', 6500); lo('crowd', 0.8); hi('pump', 0.25); }
  if (ws >= 3) { hi('wob', 0.7); hi('room', 0.5); lo('crowd', 0.5); lo('crowdLP', 1500); hi('bass', 7); hi('pump', 0.45); hi('wah', 0.5); }
  if (ws >= 4) { hi('wob', 1); lo('radioLP', 950); hi('echo', 0.62); hi('sfxEcho', 0.45); lo('crowd', 0.35); lo('crowdLP', 900); hi('bass', 9); p.wobHz = 0.13; hi('pump', 0.8); hi('wah', 1); p.dark = 1; }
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
    this.fx = new TipsyFx(); this.P = still(); this.jokes = new Jokes(canvas && canvas.parentElement, () => this.names ? this.names() : { me: 'TI', others: [] });
    this.riseK = -1; this.riseAt = -9; this.lastX = 0;           // the swallow's warmth going up (0..1 of the way; -1: none)
    this.still = 0; this.squint = 0; this.mouseAt = [0, 0]; this.handUv = [0.5, 0.5]; this.uvAt = -9; this.slowHand = [0.5, 0.5]; this.dt = 1 / 60;
    this.fuse = 0; this.at = 0; this.pulseK = 0; this.down = 0; this.wakeT = -1; this.peek = 0; this.ghost = 0; this.wince = 0; this.bass = 0; this.bent = false; this.drawnAt = -9; this.dubT = -1; this.nextDub = 9;
    this.names = null;                                           // (index.js) the names for his umrlica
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
  reset() { this.rec = null; this.weed.reset(); this.wild = new WildSwitch(); this.W.fill(0); this.black = this.white = this.swell = this.grey = 0; this.down = this.peek = this.ghost = this.wince = this.squint = this.lastX = 0; this.wakeT = this.riseK = this.dubT = -1; this.zz = null; if (this.jokes) this.jokes.update(null, 0, 0, { wake: -1, ghost: 0 }); this.x = this.h = 0; this.L = levels(0, 0); this.dream(false); this.apply(); }
  // a drunk event about him (index.js passes his own): the fuse, OUT, DEAD, waking, back, the cough
  event(ev) {
    const A = this.audio; this.log.push({ t: this.t, ev: ev.act });
    if (ev.act === 'out') { this.trip('thud'); this.zzAt = this.t; if (this.W[5] > 0.3 || this.wild.on) { this.dream(true); this.laughSlow(); } }
    if (ev.act === 'dead') { this.trip('thud'); this.trip('flatline'); this.later(4, () => this.trip('siren', { dur: 9 })); this.zzAt = this.t; }
    if (ev.act === 'wake') { this.wakeT = 0; this.dream(false); this.white = Math.max(this.white, this.wild.on || this.W[5] > 0.2 ? 1 : 0.5); if (this.wild.on) this.wakeSpin = TIPSY.wakeSpins; }
    if (ev.act === 'back') { this.grey = 0; this.white = 0.6; }
    void A;
  }
  // ---- the frame
  update(dt) {
    this.t += dt; this.runLater();
    const now = this.hostNow(), P = poolAt(this.rec, now), Z = this.rec && this.rec.zz ? this.rec.zz : null;
    const x = P.show, h = this.weed.update(this.t, dt);
    this.x = x; this.h = h; this.zz = Z; this.dt = dt;
    { const A = this.audio; let b = 0; try { b = A && A.tripBass ? A.tripBass() : 0; } catch (e) { b = 0; } this.bass += (b - this.bass) * Math.min(1, dt / (b > this.bass ? 0.09 : 0.35)); }   // (the radio's own bass, eased both ways: nothing flashes)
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
    const at = this.t - this.zzAt; this.at = at;
    // his head: down on the cloth at the fuse's end; up again when he wakes; DEAD: it stays there and he floats up out of it
    const downNow = out || (dead && at < TIPSY.deadBlack) || fuse > 1 - TIPSY.fallFor / SOUSE.FUSE;
    this.down = toward(this.down, downNow ? 1 : 0, TIPSY.fallFor, dead ? 3.5 : TIPSY.riseFor, dt);
    this.ghost = toward(this.ghost, dead && at >= TIPSY.deadBlack ? 1 : 0, 4, 1.2, dt);
    if (this.wakeT >= 0) { this.wakeT += dt; if (this.wakeT > 2.5) this.wakeT = -1; }
    // OUT: one eye opens for a moment and sees the table from the cloth (not in the dream: that has its own picture)
    const [p0, p1] = TIPSY.peekAt, pk = out && !this.dreamOn && at > p0 && at < p1 ? Math.min(1, (at - p0) / 0.9, (p1 - at) / 0.5) : 0; this.peek = pk;
    if (pk > 0) this.black = Math.min(this.black, 1 - pk);
    this.wince = Math.max(0, this.wince - dt / 0.5);
    // a swallow: the warmth goes up his throat (one slow wave, not again before it is over)
    if (x - this.lastX > 0.02 && this.riseK < 0 && this.t - this.riseAt > 3 && L.sd <= 2) { this.riseK = 0; this.riseAt = this.t; }
    this.lastX += (x - this.lastX) * Math.min(1, dt * 4); if (this.riseK >= 0) { this.riseK += dt / 1.7; if (this.riseK >= 1) this.riseK = -1; }
    // the mouse still for a moment while he sees double: he squints, the two pictures come together, and slip apart again
    { const m = this.uvAt > this.t - 0.4 ? this.handUv : this.mouseAt, mv = Math.hypot(m[0] - (this.lastM ? this.lastM[0] : m[0]), m[1] - (this.lastM ? this.lastM[1] : m[1])); this.lastM = this.lastM || [0, 0]; this.lastM[0] = m[0]; this.lastM[1] = m[1];
      this.still = mv > 0.0025 + 0.02 * dt ? 0 : this.still + dt; const [a, b] = TIPSY.squint, cyc = this.still > a ? (this.still - a) % (b + 2.4) : -1;
      this.squint = toward(this.squint, L.sd >= 4 && cyc >= 0 && cyc < b ? 1 : 0, 0.5, 0.9, dt); const f = Math.min(1, dt / 0.45); this.slowHand[0] += (m[0] - this.slowHand[0]) * f; this.slowHand[1] += (m[1] - this.slowHand[1]) * f; }
    // Melted: every so often the music drops out and only its echo is left (the dub drop), 2.4 s
    if (L.ws >= 4 && !out && !dead) { if (this.dubT < 0 && this.t > this.nextDub) { this.dubT = 0; this.nextDub = this.t + 13 + 8 * hash(this.t + 7); } } if (this.dubT >= 0) { this.dubT += dt; if (this.dubT > 2.4) this.dubT = -1; }
    const hang = this.rec && this.rec.hang > now ? this.rec.hang - now : 0; this.hangK = toward(this.hangK, hang > 0 ? Math.min(1, hang / 10) : 0, 1.5, 3, dt);
    if (this.dreamOn && !out) this.dream(false);
    // the lids: droop now and then from Loose (and close at the fuse)
    if (L.lid > 0 && this.t > this.nextLid && this.lidT < 0) { this.lidT = 0; this.lidSide = -(this.lidSide || 1); this.nextLid = this.t + L.lidEvery * (0.7 + 0.6 * hash(this.t)); }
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
    this.ghostK = this.W[5];   // the doubled hand
    // the hand (index.js reads hand())
    const jit = this.hangK > 0 ? 0.0015 * this.hangK : 0;
    this.handOff[0] = L.drift * (Math.sin(this.t * 0.37) + 0.6 * Math.sin(this.t * 0.83 + 1)) / 1.6 + jit * Math.sin(this.t * 23);
    this.handOff[1] = L.drift * 0.6 * Math.sin(this.t * 0.51 + 2) + jit * Math.sin(this.t * 19 + 1);
    this.paint(); this.apply(); this.sound();
    this.jokes.update(out ? (this.dreamOn ? 'dream' : 'out') : dead ? 'dead' : null, at, dt, { wake: this.wakeT, ghost: this.ghost * (dead ? 1 : 0), peek: this.peek });
  }
  // what the input does with the mouse (index.js): lag (s), offset (of the screen's width and height), the doubled hand
  // his mouse on the bent picture: where on the straight one he points (index.js drawn(); r the canvas's rectangle)
  bendXY(x, y, r, out) {
    const u = (x - r.left) / r.width, v = 1 - (y - r.top) / r.height; this.handUv[0] = u; this.handUv[1] = v; this.uvAt = this.t;
    if (!this.bent) { out.x = x; out.y = y; return out; }
    bend(this.P, u, v, r.width / r.height, _b); out.x = r.left + _b[0] * r.width; out.y = r.top + (1 - _b[1]) * r.height; return out;
  }
  // a slam on the table (index.js kick): with a hangover he winces
  flinch(k) { if (this.hangK > 0.2 && !this.inputOff()) this.wince = Math.min(1, this.wince + 0.6 * k * this.hangK); }
  // his own hands are not drawn: his head on the cloth, or he is up there watching
  noHands() { return this.peek > 0 || this.ghost > 0.02 || this.down > 0.35; }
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
    const L = this.L, t = this.t, T = TIPSY, out = this.black > 0.98, W5 = this.W[5], up = 1 - this.ghost;
    const A = L.sway * (1 + 0.6 * this.W[3]) * up;
    // how far away the table is (his cards stay in his hand): he leans in at Warm, it backs off down the tunnel at Gone, further with every heartbeat, and runs away at the fuse
    if (camera.position) {
      const g = L.gone, back = (pw(T.back, L.x) * (1 + 0.16 * Math.sin(t * 0.5) + 0.06 * this.beat * g) + 0.55 * this.fuse * this.fuse) * up, bob = pw(T.wWater, L.h) + 0.6 * pw(T.wMelt, L.h), wk = 1 - 0.7 * W5;
      _v.set(0, 0, 1).applyQuaternion(camera.quaternion); const n = Math.hypot(_v.x, _v.z) || 1;
      camera.position.x += _v.x / n * back; camera.position.z += _v.z / n * back; camera.position.y += back * 0.3 + bob * wk * T.bob * Math.sin(2 * Math.PI * t / T.bobEvery);
      if (this.ghost > 0) { const e = this.ghost * this.ghost * (3 - 2 * this.ghost), y = T.ghostUp * e + 0.035 * Math.sin(t * 0.8) * e; camera.position.y += y; camera.position.x += _v.x / n * 0.1 * e; camera.position.z += _v.z / n * 0.1 * e; camera.rotateX(-0.27 * e); camera.rotateZ(0.025 * Math.sin(t * 0.5) * e); }
    }
    if (A > 0) {
      const yaw = A * (Math.sin(t * 0.31) + 0.5 * Math.sin(t * 0.73 + 1)) / 1.5;
      const pitch = A * 0.55 * Math.sin(t * 0.43 + 2);
      const roll = A * 1.6 * Math.sin(t * 0.23 + 0.5) + A * 0.35 * Math.sin(t * 0.61) + (L.sd >= 4 ? A * 0.6 : 0);   // (Drunk tilts: the roll sits to one side)
      camera.rotateY(yaw); camera.rotateX(pitch); camera.rotateZ(roll);
    }
    const boat = pw(T.boat, L.x) * up; if (boat > 0) { const w = 2 * Math.PI / T.boatEvery; camera.rotateZ(boat * T.boatRoll * Math.sin(t * w)); camera.rotateX(boat * 0.018 * Math.sin(t * w * 2 + 1)); }   // (Loose: the table is a boat)
    const sl = pw(T.slide, L.x) * up * (1 - 0.6 * this.squint) * (1 - 0.75 * W5); if (sl > 0) { const [a, b] = T.slideFor, q = t % (a + b), e = q < a ? q / a : 1 - (q - a) / b, s = (e * e * (3 - 2 * e) - 0.5) * sl; camera.rotateY(s); camera.rotateZ(-0.35 * s); }   // (the dizziness: a slow drift, a quicker catch)
    if (this.fuse > 0) camera.rotateX(-0.22 * this.fuse * this.fuse);   // (the fuse: his head goes down toward the table)
    if (this.spin) camera.rotateZ(this.spin * up);
    // the time pulse: the camera's own movement eases to a crawl (the view's clock untouched)
    if (this.pulseK > 0.02 && this.prevQ && !out) camera.quaternion.slerp(this.prevQ, 0.85 * this.pulseK);
    (this.prevQ || (this.prevQ = camera.quaternion.clone())).copy(camera.quaternion);
    // his cheek on the cloth: the table on its side, his friends looking down at him
    if (this.down > 0 && camera.position) {
      const k = this.down * this.down * (3 - 2 * this.down), p = camera.position, d = Math.hypot(p.x, p.z) || 1, R = TABLE_R * 0.93; _q.copy(camera.quaternion);
      _v.set(p.x / d * R, TABLE_Y + 0.115, p.z / d * R); _w.copy(p); p.copy(_v); camera.lookAt(0, TABLE_Y + 0.27, 0); camera.rotateZ(1.18 + 0.03 * Math.sin(t * 0.9)); _r.copy(camera.quaternion);
      p.lerpVectors(_w, _v, k); camera.quaternion.slerpQuaternions(_q, _r, k);
    }
    // the zoom: weed's slow breathing (stepping back while the spins are on), the room breathing with the mix (wild Loose)
    const room = this.W[3] * 0.025 * (0.5 + 0.5 * Math.sin(2 * Math.PI * t / TIPSY.breathe));
    const weed = (L.zoom * (0.5 + 0.5 * Math.sin(t * 0.55)) + (L.ws >= 3 ? 0.006 * this.bass : 0)) * (1 - 0.7 * W5); this.zoomWeed = weed;
    const z = (1 + (weed + room) * up) * (1 + 0.55 * this.peek);
    if (Math.abs(z - 1) > 1e-4 || this.zoomed) { camera.zoom = z; camera.updateProjectionMatrix(); this.zoomed = Math.abs(z - 1) > 1e-4; }
  }
  // ---- what the picture looks like now, as tipsy-fx.js's numbers (nothing here knows how it is drawn)
  paint() {
    const P = this.P, L = this.L, T = TIPSY, t = this.t, x = L.x, h = L.h, W = this.W, alive = (1 - this.ghost) * (1 - 0.9 * this.peek), S = Math.sin;
    const gold = pw(T.gold, x), rosy = pw(T.rosy, x), boat = pw(T.boat, x), two = pw(T.two, x), far = pw(T.far, x), g = L.gone;
    // both at once: the wild layer's top one leads, the ones under it step back, and so does the weed's own picture
    const w5 = W[5], w4 = W[4] * (1 - 0.6 * w5), w3 = W[3] * (1 - 0.7 * W[4]) * (1 - 0.5 * w5), w2 = W[2] * (1 - 0.35 * W[3]), wild = Math.max(W[2], W[3], W[4], W[5]), k = 1 - 0.4 * wild, pul = this.pulseK;
    const fresh = pw(T.wFresh, h), half = pw(T.wHalf, h) * k, water = pw(T.wWater, h) * k, melt = pw(T.wMelt, h) * k, bs = this.bass, H = this.hangK, breath = 0.5 + 0.5 * S(2 * Math.PI * t / T.breathe);
    P.bulge = (T.fish * boat * (1 - 0.6 * w3) + 0.85 * w3 * breath * breath) * alive; P.swirl = -0.75 * this.spin * alive;
    P.swim = (0.006 * boat + 0.006 * far + 0.008 * w4) * alive; P.caus = 0.72 * water * alive; P.wave = (0.0085 * water * (1 + 0.6 * bs)) * alive; P.melt = 0.075 * melt * (1 - 0.5 * w5) * alive;
    const apart = 1 - 0.94 * this.squint, off = (T.dbl[0] * (1 - far) + T.dbl[1] * far) * two * alive * (1 - 0.75 * w4) * (1 - 0.4 * w5);
    P.dbl[0] = off * (0.86 + 0.14 * S(t * 0.47)) * apart; P.dbl[1] = off * 0.42 * (0.5 + 0.5 * S(t * 0.31 + 1)) * apart; P.dbl[2] = (0.4 * Math.min(1, two * 1.2)) * alive * (0.35 + 0.65 * Math.min(1, apart * 2)); P.dblRot = 0.05 * two * S(t * 0.23) * apart;
    P.chroma = (0.012 * boat + 0.018 * w2 + 0.012 * w4 + 0.02 * pul + 0.02 * w5 + 0.012 * melt) * alive;
    P.smear = (0.06 * far * (0.7 + 0.3 * g) + 0.5 * this.fuse * this.fuse) * alive;
    P.bloom = (0.22 * gold + 0.6 * rosy + 0.24 * boat + 0.25 * two * (1 - far) + 0.3 * half + 0.35 * water + 0.5 * melt + 0.55 * H + 0.35 * w2) * (1 - 0.6 * this.ghost);
    const Bc = P.bloomCol, mx = (a, b, q) => a + (b - a) * q; Bc[0] = 1; Bc[1] = mx(mx(0.74, 0.95, H), 0.9, water); Bc[2] = mx(mx(mx(0.42, 0.66, rosy), 1, H), 1, Math.max(water, melt) * 0.8);
    // (his 17 Dec word, rakija "less blur but more dizziness": drink alone doubles, leans and slides, it hardly softens; the first two glasses stay light)
    P.soft = (0.05 * rosy + 0.1 * far + 0.3 * half + 0.4 * water + 0.25 * melt + 0.4 * H * (0.4 + this.wince) + 0.5 * this.peek + 0.35 * this.ghost);
    // the colours
    const c = P.tint, sh = P.shade; c[0] = 1 + 0.12 * gold + 0.09 * rosy + 0.03 * boat - 0.04 * two - 0.05 * far; c[1] = 1 + 0.03 * gold - 0.01 * rosy + 0.03 * boat - 0.03 * far; c[2] = 1 - 0.3 * gold - 0.12 * rosy - 0.14 * boat - 0.1 * two * (1 - far) + 0.05 * far;
    c[0] += -0.02 * half - 0.2 * water + 0.02 * melt; c[1] += 0.02 * fresh + 0.03 * half + 0.05 * water - 0.04 * melt; c[2] += -0.04 * fresh - 0.05 * half + 0.12 * water + 0.1 * melt;
    sh[0] = 0.05 * rosy + 0.02 * gold + 0.03 * half + 0.05 * melt + 0.03 * boat; sh[1] = 0.012 * rosy + 0.01 * gold + 0.045 * half + 0.05 * water + 0.02 * boat; sh[2] = 0.03 * rosy + 0.02 * half + 0.10 * water + 0.11 * melt;
    c[0] += 0.02 * H; c[1] += 0.035 * H; c[2] -= 0.07 * H;
    P.sat = (1 + 0.06 * gold + 0.14 * rosy + 0.14 * boat - 0.12 * two * (1 - far) - 0.5 * far + 0.55 * fresh * (1 - 0.5 * wild) - 0.08 * half - 0.02 * water + 0.1 * melt + 0.2 * w2 + 0.3 * far * wild) * (1 - 0.45 * H) * (1 - 0.93 * this.grey);
    P.con = 1 + 0.03 * boat + 0.06 * far + 0.15 * fresh * (1 - wild) - 0.04 * rosy - 0.05 * water - 0.1 * H + 0.06 * this.grey;
    const throb = H * 0.05 * Math.max(0, S(t * 2 * Math.PI * 0.9)) ** 4;
    P.bri = (1 + 0.05 * fresh - 0.14 * far + 0.09 * H - throb + 0.03 * bs * (half + water + melt)) * (1 - 0.24 * this.grey);
    P.rain = Math.min(0.75, 0.6 * melt + 0.16 * w3 + 0.3 * w4 * pul + 0.3 * w5) * alive; P.rainAt = (t * 0.035) % 1;
    P.glow = 0.12 * rosy + 0.18 * gold + (0.1 * half + 0.16 * water + 0.3 * melt) * (0.45 + 0.55 * bs); const G = P.glowCol; G[0] = mx(1, 0.75, water); G[1] = mx(0.72, 0.95, water); G[2] = mx(0.36, 1, Math.max(water, 0.7 * melt));
    P.rise = this.riseK >= 0 ? 0.42 * S(Math.PI * this.riseK) : 0; P.riseAt = Math.max(0, this.riseK);
    // the edges, the tunnel (it beats with his heart; the fuse shuts it), the lids
    const hb = this.beat * this.beat; P.vig = Math.min(1, 0.12 * gold + 0.3 * boat + 0.4 * two * (1 - far) + 0.55 * far + 0.2 * half + 0.25 * water + 0.2 * w5 + 0.7 * this.ghost); const V = P.vigCol; V[0] = 0.25 * gold + 0.18 * two * (1 - far); V[1] = 0.05 + 0.12 * gold; V[2] = 0.02 + 0.2 * water + 0.05 * this.ghost;
    P.tun = Math.min(0.97, Math.max(far * (0.28 + 0.24 * g) + 0.05 * hb * far * (1 + w5), this.fuse > 0 ? 0.4 + 0.57 * this.fuse ** 1.6 + 0.03 * hb : 0)) * alive; P.tunAt[0] = 0.5 + 0.04 * far * S(t * 0.29); P.tunAt[1] = mx(0.47, 0.4, this.fuse) + 0.02 * far * S(t * 0.37 + 1);
    const heavy = 0.12 * boat + 0.2 * two + 0.05 * far, hm = 0.23 * half + 0.03 * water + 0.02 * melt, sq = 0.16 * this.squint;
    let lt = Math.max(this.lidK, heavy * (1 - 0.4 * wild), hm) + sq + 0.5 * this.wince * H + 0.08 * H, lb = 0.7 * this.lidK + 0.22 * hm + 0.25 * sq + 0.35 * this.wince * H; if (this.peek > 0) { lt = 0.95 - 0.5 * this.peek; lb = 0.8 - 0.45 * this.peek; } if (this.wakeT >= 0) { const q = Math.max(0, 1 - this.wakeT / 1.6); lt = Math.max(lt, 0.8 * q * (0.75 + 0.25 * S(this.wakeT * 7))); lb = Math.max(lb, 0.6 * q); }
    P.lidT = Math.min(1, lt) * (1 - this.ghost); P.lidB = Math.min(1, lb) * (1 - this.ghost); P.lidTilt = ((two * (1 - 0.6 * far)) * 0.55 + (this.lidSide || 1) * 0.2 * this.lidK) * (1 - this.squint);
    P.smoke = Math.min(1, 0.95 * half + 0.45 * water + 0.3 * melt) * alive;
    // the wild layer: trails (long and coloured), the echo tunnel when time sticks, the second hand that comes late
    P.trail = Math.min(1, w2 * (1 - 0.35 * w5) + 0.4 * pul) * alive; P.keep = 0.45 + 0.35 * W[3] + 1.1 * w4 + 0.7 * pul - 0.2 * w5; P.stick = Math.min(1, w4 + pul); P.echo = Math.min(1, 0.55 * pul + 0.38 * w4 + 0.2 * w5) * alive; P.echoRot = this.spinV * 0.9;
    const q = this.uvAt > t - 0.4 ? this.handUv : this.mouseAt; P.hand[0] = q[0]; P.hand[1] = q[1];
    P.hand2[0] = 0.045 + 0.02 * S(t * 0.6) + (this.slowHand[0] - q[0]); P.hand2[1] = 0.03 * S(t * 0.43) + (this.slowHand[1] - q[1]); P.hand2[2] = 0.55 * this.ghostK * alive;
    this.bent = this.fx.on && (P.bulge > 0.002 || Math.abs(P.swirl) > 0.0005);
  }
  // ---- the picture: the canvas's filter and the overlays (built on first need; none headless)
  ensureDom() {
    if (this.dom !== undefined) return this.dom;
    const c = this.canvas, doc = typeof document !== 'undefined' ? document : null;
    if (!doc || !c || !c.parentElement || !doc.createElement) return (this.dom = null);
    const mk = (css) => { const d = doc.createElement('div'); d.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:4;opacity:0;' + css; c.parentElement.appendChild(d); return d; };
    const cv = (z) => { const e = doc.createElement('canvas'); e.style.cssText = `position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:${z};opacity:0`; c.parentElement.appendChild(e); return e; };
    const lid = (top) => mk(`${top ? 'top:-12%;bottom:auto' : 'bottom:-12%;top:auto'};left:-10%;right:-10%;height:62%;background:#160605;border-radius:${top ? '0 0 50% 50%/0 0 22% 22%' : '50% 50% 0 0/22% 22% 0 0'};box-shadow:0 0 3vh 1.5vh #160605;opacity:1;transform:translateY(${top ? -110 : 110}%)`);
    this.dom = {
      wash: mk('inset:-35%;'), vig: mk(''), lidT: lid(true), lidB: lid(false),
      glow: mk('background:radial-gradient(circle at 50% 45%,rgba(255,196,110,0.6),rgba(255,120,60,0.3) 55%,rgba(255,60,60,0.12) 85%);mix-blend-mode:screen'),
      white: mk('background:#fff6e4'), black: mk('background:#000'),
    };
    // (NIZAK: the second picture by the browser itself: the canvas over itself, moved)
    const sv = doc.createElement('div'); sv.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden'; sv.innerHTML = '<svg width="0" height="0"><filter id="tipsyTwo" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB"><feOffset in="SourceGraphic" dx="0" dy="0" result="o"/>' + [0.4, 0.27, 0.13].map((k, i) => `<feComposite in="SourceGraphic" in2="o" operator="arithmetic" k1="0" k2="${1 - k}" k3="${k}" k4="0" result="m${i}"/>`).join('') + '<feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="m0"/><feMergeNode in="m1"/><feMergeNode in="m2"/></feMerge></filter></svg>'; c.parentElement.appendChild(sv); this.two = sv.querySelector('feOffset'); this.twoBands = [...sv.querySelectorAll('feComposite')];   // (three bands, fainter downward: the doubling stops above his own cards, so they stay readable)
    return this.dom;
  }
  apply() {
    const c = this.canvas, L = this.L; if (!c || !c.style) return;
    const any = this.any = L.x > 0.01 || L.h > 0.01 || this.black > 0 || this.white > 0 || this.grey > 0 || this.hangK > 0 || this.swell > 0 || this.down > 0 || this.riseK >= 0 || this.W.some((q) => q > 0);
    if (!any) { if (this.on) { c.style.filter = ''; this.on = false; this.bent = false; this.fx.idle(); const D = this.dom; if (D) this.clearDom(D, true); } return; }
    this.on = true;
    const D = this.ensureDom();
    if (D) {
      setOp(D.white, Math.max(this.swell > 0 ? 0.5 * Math.sin(Math.PI * (1 - this.swell)) : 0, 0.85 * this.white)); setOp(D.black, this.black);   // (the swell: up and down over 2.2 s, no flash)
    }
    if (this.fx.on) { if (c.style.filter) c.style.filter = ''; if (D && !this.fxWas) this.clearDom(D, false); this.fxWas = true; return; }
    this.fxWas = false; if (D) this.light(c, D);
  }
  clearDom(D, all) { for (const k in D) { if (k === 'lidT' || k === 'lidB') D[k].style.transform = `translateY(${k === 'lidT' ? -110 : 110}%)`; else if (all || (k !== 'white' && k !== 'black')) setOp(D[k], 0); } }
  // KVALITET NIZAK (and a card that can't copy its frame): the same ideas from the same numbers with overlays and the browser's filter; the camera's
  // part (the lean, the boat, the distance, the spins) is the same on every KVALITET
  light(c, D) {
    const P = this.P, t = this.t, W = this.W, k = Math.max(P.dbl[2] * 2.2, W[2]), two = k > 0.12 && this.two, melt = pw(TIPSY.wMelt, this.L.h), hue = (melt * 32 + W[2] * 14 + this.pulseK * 40) * Math.sin(t * 0.21 + 0.6), warm = Math.max(0, Math.min(0.4, (1 - P.tint[2]) * 1.5));
    // (both at once: the turning rainbow, and one ghost of the whole picture swinging round it, where VISOK leaves trails)
    if (two) { const w = c.clientWidth || 1280, h = c.clientHeight || 720; this.two.setAttribute('dx', ((-P.dbl[0] + 0.024 * W[2] * Math.sin(t * 0.55)) * w).toFixed(1)); this.two.setAttribute('dy', ((P.dbl[1] + 0.016 * W[2] * Math.cos(t * 0.43)) * h).toFixed(1)); if (this.twoW !== w || this.twoH !== h) { this.twoW = w; this.twoH = h; TWO.forEach(([a, b], i) => { const e = this.twoBands[i]; e.setAttribute('x', 0); e.setAttribute('width', w); e.setAttribute('y', Math.round(a * h)); e.setAttribute('height', Math.round(b * h) - Math.round(a * h)); }); } }
    c.style.filter = `${two ? 'url(#tipsyTwo) ' : ''}saturate(${(P.sat * (1 + 0.6 * warm)).toFixed(3)}) sepia(${warm.toFixed(3)}) hue-rotate(${hue.toFixed(1)}deg) brightness(${(P.bri * (1 + 0.1 * P.bloom)).toFixed(3)}) contrast(${P.con.toFixed(3)})`;
    const v = P.vigCol, tun = P.tun, inner = 60 - 56 * tun, col = `${Math.round(120 * v[0])},${Math.round(120 * v[1])},${Math.round(120 * v[2])}`;
    D.vig.style.background = `radial-gradient(ellipse at ${(P.tunAt[0] * 100).toFixed(1)}% ${(100 - P.tunAt[1] * 100).toFixed(1)}%, rgba(${col},0) ${inner.toFixed(1)}%, rgba(${col},${(0.6 + 0.4 * Math.min(1, tun * 3)).toFixed(2)}) ${(inner + 38 - 14 * tun).toFixed(1)}%)`;
    setOp(D.vig, Math.min(1, 1.1 * P.vig + tun * 3));
    // the edges of each idea: Loose the thick rim of a glass, weed's smoke, water, the rainbow turning
    const h = this.L.h, x = this.L.x, k2 = 1 - 0.4 * Math.max(W[2], W[5]), O = [0.9 * pw(TIPSY.boat, x) * (1 - 0.5 * W[2]), 0.85 * pw(TIPSY.wHalf, h) * k2, 0.95 * pw(TIPSY.wWater, h) * k2, Math.max(0.62 * melt * k2, (0.6 + 0.12 * Math.sin(2 * Math.PI * t / TIPSY.breathe) * W[3]) * W[2] * (1 - 0.35 * W[5]))], i = O.indexOf(Math.max(...O));
    if (this.washKind !== i) { this.washKind = i; D.wash.style.background = WASH[i]; D.wash.style.mixBlendMode = i === 3 ? 'hard-light' : 'normal'; }
    setOp(D.wash, O[i] * (1 - this.ghost)); if (O[i] > 0) D.wash.style.transform = i === 3 ? `rotate(${(t * 9 % 360).toFixed(1)}deg) scale(1.3)` : `translate(${(1.2 * Math.sin(t * 0.5)).toFixed(2)}%,${(1.2 * Math.sin(t * 0.37 + 1)).toFixed(2)}%) scale(${(1 + 0.03 * Math.sin(t * 0.8)).toFixed(3)})`;
    const lid = (e, k, s) => { k = Math.min(1, k * 1.25); e.style.transform = `translateY(${(s * (k > 0 ? 82 - 84 * k : 110)).toFixed(1)}%) rotate(${(-9 * P.lidTilt * k).toFixed(2)}deg)`; }; lid(D.lidT, P.lidT, -1); lid(D.lidB, P.lidB, 1);
    setOp(D.glow, Math.min(0.75, 0.7 * P.bloom + 1.3 * P.glow + P.rise));
  }
  // the frame has just been drawn on the screen (index.js render): the picture over it. Nothing at all while he is sober
  draw(renderer, mouse) {
    if (!this.any || !renderer) return; if (mouse) { this.mouseAt[0] = (mouse.x + 1) / 2; this.mouseAt[1] = (mouse.y + 1) / 2; }
    if (this.black > 0.995) return;   // (all black: nothing to see under it)
    this.fx.draw(renderer, this.P, this.t, this.t - this.drawnAt); this.drawnAt = this.t;
  }
  // ---- the sound
  sound() {
    const A = this.audio; if (!A || !A.setTrip) return;
    const p = soundAt(this.x, this.h, { hang: this.hangK }), W = this.W;
    // Loose's record is off its centre: it slows and speeds up with the rocking table
    if (p.wow > 0) { p.wob = Math.max(p.wob, 1.1 * p.wow); p.wobHz = 1 / TIPSY.boatEvery; }
    p.split *= 1 - 0.85 * this.squint;   // (he squints: the two ears come together as the two pictures do)
    // both: Warm: the music leaves trails too; Loose: the whole mix opens and closes with the room; Drunk: time sticks: the radio winds down and leaves an
    // echo; Gone: the music goes round his head as the room does, each heartbeat ducks it
    if (W[2] > 0) { p.echo = Math.max(p.echo, 0.42 * W[2]); p.pump = Math.max(p.pump, 0.4 * W[2]); }
    if (W[3] > 0) { const b = 0.5 + 0.5 * Math.sin(2 * Math.PI * this.t / TIPSY.breathe); p.mixLP = Math.min(p.mixLP, 20000 - (20000 - (700 + 5000 * b)) * W[3]); p.room = Math.max(p.room, 0.55 * W[3] * b); }
    if (this.pulseK > 0) { p.sag = this.pulseK; p.sfxEcho = Math.max(p.sfxEcho, 0.8 * this.pulseK); p.echo = Math.max(p.echo, 0.8 * this.pulseK); p.fast = true; }
    if (W[5] > 0) { p.turn = W[5] * Math.max(-1, Math.min(1, this.spin / TIPSY.spinMax * 1.2)); if (this.beat > 0.5) { p.music = 1 - 0.45 * W[5]; p.fast = true; } }
    if (this.dubT >= 0) { p.dub = Math.min(1, this.dubT / 0.12, (2.4 - this.dubT) / 0.3); p.echo = Math.max(p.echo, 0.95); p.fast = true; }
    if (this.fuse > 0) { p.mixLP = Math.min(p.mixLP, 2500 - 2000 * this.fuse); p.sag = Math.max(p.sag, 0.8 * this.fuse * this.fuse); p.fast = true; }
    if (this.black > 0.5) { p.mixLP = Math.min(p.mixLP, this.dreamOn ? 1200 : 500); p.crowd = Math.min(p.crowd, 0.3); }
    if (this.peek > 0) p.mixLP = Math.min(Math.max(p.mixLP, 1600 * this.peek), 1600);   // (one eye open: he hears them for a moment)
    if (this.grey > 0.5) { p.mixLP = Math.min(p.mixLP, 1100); p.room = Math.max(p.room, 0.6); }
    if (this.wince > 0.3) { p.mixLP = Math.min(p.mixLP, 4000); p.fast = true; }
    const key = JSON.stringify(p, (k, v) => (typeof v === 'number' ? Math.round(v * 50) / 50 : v));
    if (key === this.lastSound || (this.t - this.soundAt < (p.fast ? 0.05 : 0.12))) return;
    this.lastSound = key; this.soundAt = this.t; try { A.setTrip(p); } catch (e) { /* no sound */ }
  }
  trip(name, o) { const A = this.audio; if (A && A.trip) try { A.trip(name, o); } catch (e) { /* no sound */ } }
  dream(on) { if (on === this.dreamOn) return; this.dreamOn = on; this.trip('dream', { on }); }
  laughSlow() { const A = this.audio; if (!A || !A.play) return; for (const [dt, g] of [[0.6, 1], [2.2, 0.8], [5, 0.7]]) this.later(dt, () => { try { A.play('laugh_group', { rate: 0.5, gain: g }); } catch (e) { /* none */ } }); }
  later(dt, fn) { (this.todo || (this.todo = [])).push([this.t + dt, fn]); }
  runLater() { const L = this.todo; if (!L || !L.length) return; for (let i = L.length - 1; i >= 0; i--) if (this.t >= L[i][0]) { const f = L[i][1]; L.splice(i, 1); f(); } }
}
const TWO = [[0, 0.72], [0.72, 0.77], [0.77, 0.82]];   // (NIZAK: the second picture's bands, parts of the height)
const WASH = ['radial-gradient(ellipse 36% 36% at 50% 47%,rgba(0,0,0,0) 78%,rgba(255,246,200,0.42) 88%,rgba(120,100,30,0.35) 93%,rgba(255,240,190,0.25) 99%,rgba(50,36,4,0.62) 118%)',
  'radial-gradient(ellipse 40% 42% at 50% 56%,rgba(205,215,208,0) 62%,rgba(205,215,208,0.7) 100%)', 'radial-gradient(ellipse 42% 42% at 50% 54%,rgba(20,190,200,0) 40%,rgba(30,200,205,0.45) 80%,rgba(10,90,150,0.8) 115%)',
  'radial-gradient(circle at 50% 50%,rgba(128,128,128,1) 12%,rgba(128,128,128,0) 36%),conic-gradient(#ff3b6b,#ffb52e,#d8ff3a,#2effa0,#2ec3ff,#8a4bff,#ff3bd0,#ff3b6b)'];   // (NIZAK)
const _b = [0, 0], _v = new Vector3(), _w = new Vector3(), _q = new Quaternion(), _r = new Quaternion();
const setOp = (e, v) => { v = v.toFixed(3); if (e._op !== v) { e._op = v; e.style.opacity = v; } };
function hash(x) { const s = Math.sin(x * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); }
