// MAMMOTH: the rules. Pure logic: reads the physics' events, decides lamps, score, modes, multiballs and shows.
// What is lit is what to shoot. this.show is a queue the picture and the sound read.
import { FROST, SHOWN } from './table.js';
export const C = { white: [1, 0.96, 0.88], ice: [0.35, 0.85, 1], red: [1, 0.09, 0.05], orange: [1, 0.5, 0.08], gold: [1, 0.78, 0.15], green: [0.2, 1, 0.35], pink: [1, 0.25, 0.7], violet: [0.6, 0.35, 1], blue: [0.15, 0.4, 1] };
export const SHOTS = ['orbL', 'rampL', 'cat', 'mam', 'scoop', 'rampR', 'orbR'];
export const SHOT_NAME = { orbL: 'LEFT ORBIT', rampL: 'LEFT RAMP', cat: 'SABRE-TOOTH', mam: 'THE MAMMOTH', scoop: 'BASE CAMP', rampR: 'RIGHT RAMP', orbR: 'RIGHT ORBIT' };
export const MODES = [
  { id: 'sled', name: 'SLED RACE', c: 'red', time: 40, how: 'RAMPS, RAMPS, RAMPS! KEEP THEM ROLLING', need: 3 },
  { id: 'white', name: 'WHITEOUT', c: 'white', time: 45, how: 'ONE LIGHT IN THE STORM. MIND THE WIND', need: 3 },
  { id: 'sabre', name: 'SABRE HUNT', c: 'orange', time: 45, how: 'HIT THE RUNNING SABRE-TOOTH', need: 3 },
  { id: 'crev', name: 'THIN ICE', c: 'ice', time: 50, how: 'FOUR DIFFERENT SHOTS. NEVER THE SAME TWICE', need: 4 },
  { id: 'race', name: 'ROCKFALL', c: 'pink', time: 40, how: 'OUTRUN IT: THE VALUE IS FALLING', need: 3 },
  { id: 'aurora', name: 'NORTHERN LIGHTS', c: 'green', time: 50, how: 'BUMPERS AND SPINNER FILL THE SKY, THEN BASE CAMP', need: 2 },
];
export const BALLS = 1;   // a game is one ball (his 27 Dec: "it has to be 1 ball with the saves and shit and not 3 balls"); so the first save is long (saveLen in nextBall)
const M = 1e6, K = 1e3;

export class Rules {
  constructor(sim) { this.sim = sim; this.show = []; this.high = 0; this.attract = true; this.reset(); }
  say(t, o = {}) { this.show.push({ t, ...o }); }
  reset() {
    this.score = 0; this.ball = 0; this.over = false; this.t = 0; this.saveT = 0; this.serveQ = 0; this.pend = 0; this.stat = { shots: {}, drains: {}, modes: 0, mb: 0, saves: 0, t0: 0, first: {} };
    this.ice = 3; this.iceMax = 3; this.awake = false; this.wakes = 0; this.lockLit = 0; this.locked = 0; this.axe = false; this.ride = 0;
    this.drops = { T: 0, U: 0, S: 0, K: 0 }; this.stand = { A: 0, X: 0, E: 0 }; this.lanes = [0, 0, 0]; this.bx = 1; this.bonus = 0;
    this.modeSt = MODES.map(() => 0); this.modeSel = 0; this.mode = null; this.campLit = true; this.rampsForCamp = 0;
    this.mb = null; this.combo = 0; this.comboT = 0; this.lastShot = ''; this.jackBase = 1.5 * M; this.bell = 0; this.bellNeed = 10; this.pops = 0; this.popNeed = 25; this.spin = 0; this.superPops = 0;
    this.iced = false; this.caveLit = false; this.inCave = false; this.cry = [0, 0, 0, 0, 0]; this.caves = 0; this.cavesWon = 0; this.kick = { outL: true, outR: true }; this.extra = 0; this.ebLit = false; this.ebGot = 0; this.combos = 0; this.skill = null; this.tilt = 0; this.tilted = false; this.shield = 0; this.wizLit = false; this.wizDone = 0; this.flipLane = 0; this.endT = 0; this.orbUp = null; this.sky = 0; this.holdQ = null; this.night = 0;
  }
  start() { this.reset(); this.sim.frozen = null; this.attract = false; this.over = false; this.sim.balls.length = 0; this.sim.want = 'ice'; this.sim.trunk.mode = 'idle'; this.sim.scoopHold = null; this.sim.cave = null; this.sim.spitQ = null; for (const k of 'TUSK') this.sim.seg['tgt' + k].active = true; this.stat.t0 = this.t; this.say('start'); this.nextBall(); }
  nextBall() { this.ball++; if (this.ball > 1) this.kick.outL = true; this.tilted = false; this.tilt = 0; this.sim.dead = false; this.bx = 1; this.bonus = 0; this.lanes = [0, 0, 0]; this.saveT = -1; this.saveLen = 28; this.savedN = 0; this.serve(false); this.skill = { lane: Math.floor(this.sim.rng() * 3) }; this.sim.seg.stopPost.active = true; this.say('ball', { n: this.ball }); if (this.ball > 1 && !this.awake && !this.wakes && this.ice > 1) { this.ice--; this.say('crack', { left: this.ice, max: this.iceMax, x: 10.75, y: 27.5 }); this.say('banner', { text: 'THE ICE IS THINNER', sub: this.ice + ' MORE', c: 'ice', small: true }); } }
  serve(auto) { this.sim.laneBall(auto); }
  add(p, x, y, why) { if (this.tilted) return; if (this.mb && this.mb.x2) p *= 2; this.score += Math.round(p); if (x !== undefined && p >= 100 * K) this.say('pop', { p, x, y, why }); }
  once(k) { if (this.stat.first[k] === undefined) this.stat.first[k] = this.t - this.stat.t0; }
  get tune() { return this.awake ? 'main2' : 'main'; }
  get modeDef() { return this.mode ? MODES[this.mode.i] : null; }

  tick(dt) {
    if (this.sim.frozen) return this.iceTick(dt);
    this.t += dt; const S = this.sim, ev = S.ev;
    for (const e of ev) this.on(e);
    if (this.attract || this.over) return;
    if (this.comboT > 0 && (this.comboT -= dt) <= 0) this.combo = 0;
    if (this.saveT > 0) this.saveT -= dt; if (this.shield > 0) this.shield -= dt; if (this.tilt > 0) this.tilt = Math.max(0, this.tilt - dt * 0.35); if (this.superPops > 0) this.superPops -= dt;
    if (this.serveQ > 0 && !S.balls.some((b) => b.x > 21.5 && b.y < 36)) { this.serveQ--; this.serve(true); }
    if (this.wait) { this.wait.t -= dt; if (this.wait.t <= 0) { const f = this.wait.f; this.wait = null; f(); } }
    { const au = !!(this.mode && this.mode.id === 'aurora' && !this.mb && !this.inCave); if (au) S.seg.stopPost.active = true; else if (this.wasAu) S.seg.stopPost.active = false; this.wasAu = au; } // in the northern lights the right orbit drops into the bumpers
    if (this.mode) this.modeTick(dt); if (!this.mode || this.mode.id !== 'white' || this.mb) S.wind *= 1 - Math.min(1, dt * 4);
    if (this.mb && !this.wait && !S.spitQ && this.serveQ === 0 && this.shield <= 0 && S.balls.length <= 1) this.mbEnd();
    if (this.mb && this.mb.id === 'wiz') this.wizTick(dt);
    S.want = this.mb && this.mb.id !== 'ava' ? 'bash' : !this.awake ? 'ice' : (this.lockLit > 0 && !this.mb) || this.ride > 0 || (this.mb && this.mb.sup) ? 'grab' : 'bash';
    if (S.balls.length === 0 && !this.wait && !S.spitQ && this.serveQ === 0 && !this.endT) this.ballOver();
    if (this.endT) { this.endT -= dt; if (this.endT <= 0) { this.endT = 0; this.afterBall(); } }
    S.kickback.outL = this.kick.outL && !this.tilted; S.kickback.outR = this.kick.outR && !this.tilted;
    S.cat.on = !!(this.mode && this.mode.id === 'sabre') || !!(this.mb && this.mb.id === 'wiz' && this.mb.stage === 0); if (S.cat.on) S.cat.v = this.mode ? 2.6 + this.mode.n * 0.9 : 4;
    if (!this.iced && !this.cavesWon && !this.inCave && !this.tilted && this.score >= FROST.at) this.iceTakes();
  }
  // a billion without the heart: everything stops where it is, the floor opens on the same four signs, the ice cracks and every ball goes on as it went. Once a game
  iceTakes() { this.iced = true; this.once('billion'); this.sim.frozen = { t: 0 }; this.say('iceTakes'); }
  iceTick(dt) {
    const f = this.sim.frozen, a = f.t; f.t += dt; const at = (t) => a < t && f.t >= t;
    if (at(FROST.open)) this.say('iceOpens'); if (at(FROST.signs + SHOWN.first + 3 * SHOWN.each)) this.say('iceTold'); if (at(FROST.crack)) this.say('iceCracks');
    if (f.t >= FROST.end) { this.sim.frozen = null; if (this.saveT !== -1 && !this.endT) this.saveT = Math.max(this.saveT, FROST.save); this.say('iceGoes'); }
  }
  flipLanes(dir) { if (this.sim.frozen) return; if (this.skill) this.skill.lane = (this.skill.lane + dir + 3) % 3; else { const l = this.lanes; if (dir > 0) l.unshift(l.pop()); else l.push(l.shift()); } }
  nudge() { if (this.sim.frozen || this.attract || this.over || this.tilted) return; this.tilt += 1; if (this.tilt > 3.2) { this.tilted = true; this.sim.dead = true; this.mode = null; this.say('tilt'); this.say('music', { m: 'none' }); } else if (this.tilt > 2.1) this.say('warn'); }

  on(e) {
    const S = this.sim; if (this.attract || this.over) { if (this.attract && e.t === 'grab') S.trunk.plan = 'throw'; return; }
    switch (e.t) {
      case 'launched': if (this.saveT === -1) this.saveT = this.saveLen; this.once('launch'); break;
      case 'sling': this.add(5210, e.x, e.y); if (!this.mode) this.rove(); break;
      case 'pop': this.onPop(e); break;
      case 'target': this.onTarget(e); break;
      case 'ice': this.onIce(e); break;
      case 'grab': this.onGrab(e); break;
      case 'swallow': this.onSwallow(e); break;
      case 'throw': this.say('throw'); break;
      case 'thrownLand': if (e.layer === 1) { this.once('summit'); this.add(500 * K, e.x, e.y); this.say('summit'); if (this.mb && this.mb.id === 'ava') this.mb.sumJ = 1; } break;
      case 'bell': this.onBell(e); break;
      case 'crystal': { const i = +e.id[3]; if (this.cry[i] < 1) { this.cry[i] += 0.5; if (this.cry[i] < 1) { this.add(200 * K, e.x, e.y - 3); this.say('crystal', { i, n: 0, x: e.x, y: e.y }); break; } const n = this.cry.filter((v) => v === 1).length, p = n * 0.5 * M; this.add(p, e.x, e.y - 3); this.say('crystal', { i, n, x: e.x, y: e.y }); if (n === 5) { this.sim.seg.heartGate.active = false; this.say('heart'); this.say('banner', { text: 'THE HEART IS OPEN', sub: 'SHOOT IT', c: 'red' }); } else this.say('banner', { text: 'CRYSTAL ' + n + '/5', sub: fmt(p), c: 'violet', small: true }); } else { this.add(50 * K); this.say('crystal', { i, n: 0, x: e.x, y: e.y }); } break; }
      case 'caveOut': if (e.won) { this.cavesWon++; this.once('heart'); const p = (8 + this.cavesWon * 4) * M; this.add(p, 10.75, 24); this.jackBase += 2 * M; this.say('heartWon'); this.say('banner', { text: 'THE HEART OF ICE', sub: fmt(p), c: 'red', long: true }); this.say('lamps', { n: 'super' }); if (this.cavesWon === 1) this.ebLit = true; } else this.say('banner', { text: 'BACK TO THE SURFACE', c: 'violet', small: true }); this.say('caveEnd'); break;
      case 'caveUp': this.inCave = false; this.saveT = Math.max(this.saveT, 5); this.say('music', { m: this.mode ? this.mode.id : this.tune }); break;
      case 'summitOut': this.sumT = this.t; break;
      case 'scoop': this.onScoop(e); break;
      case 'ramp': this.shot(e.k === 'L' ? 'rampL' : 'rampR', e); break;
      case 'catHit': this.shot('cat', e); break;
      case 'kickback': this.kick[e.id] = false; this.say('kickback', { x: e.x }); this.add(250 * K, e.x, e.y); break;
      case 'liveCatch': this.say('live', { x: e.x, y: e.y }); break;
      case 'sensor': this.onSensor(e); break;
      case 'drain': this.onDrain(e); break;
    }
  }
  onSensor(e) {
    const id = e.id;
    if (id.startsWith('lane')) {
      const i = +id[4]; this.sim.seg.stopPost.active = false;
      if (this.skill) { if (this.skill.lane === i) { this.once('skill'); this.skillN = (this.skillN || 0) + 1; const p = (1 + this.skillN) * M; this.add(p, e.ball.x, e.ball.y); this.say('banner', { text: 'SKILL SHOT', sub: fmt(p), c: 'gold' }); this.say('lamps', { n: 'burst', x: e.ball.x, y: e.ball.y }); this.bx = Math.min(10, this.bx + 1); } this.skill = null; }
      if (!this.lanes[i]) { this.lanes[i] = 1; this.add(50 * K); this.say('lane'); if (this.lanes.every((v) => v)) { this.lanes = [0, 0, 0]; this.bx = Math.min(10, this.bx + 1); this.add(500 * K, e.ball.x, e.ball.y); this.say('banner', { text: 'BONUS ' + this.bx + 'X', c: 'ice', small: true }); } } else this.add(10 * K);
      return;
    }
    if (id === 'orbL') { if (e.up) { this.orbUp = ['orbL', this.t]; const n = Math.max(3, Math.round(e.v / 7)); this.spin += n; this.say('spin', { n, v: e.v }); this.add(n * (this.mode && this.mode.id === 'aurora' ? 120 : 25) * K, e.ball.x, e.ball.y); if (this.mode && this.mode.id === 'aurora') this.fillSky(n * 2); } else this.say('spin', { n: 4, v: e.v }); }
    if (id === 'orbR' && e.up) this.orbUp = ['orbR', this.t];
    if (id === 'orbTop' || id === 'orbTopR') { this.sim.seg.stopPost.active = this.sim.seg.stopPost.active && !!this.skill; const u = this.orbUp; if (u && this.t - u[1] < 1.6 && ((u[0] === 'orbL') === (id === 'orbTop'))) { this.orbUp = null; this.shot(u[0], { x: e.ball.x, y: e.ball.y, ball: e.ball }); } }
    if (id === 'inL' || id === 'inR') { this.add(20 * K); this.bonus += 10 * K; }
    if (id === 'outL' || id === 'outR') { this.add(50 * K); this.say('outlane', { side: id }); }
  }
  onPop(e) { this.pops++; const sup = this.superPops > 0; this.add(sup ? 250 * K : 30 * K, sup ? e.x : undefined, e.y); this.rove(); if (this.mode && this.mode.id === 'aurora') this.fillSky(12); if (--this.popNeed <= 0) { this.popNeed = 30; this.superPops = 25; this.say('banner', { text: 'SUPER BUMPERS', sub: '250,000 A HIT', c: 'violet', small: true }); } }
  rove() { if (this.mode || this.wizLit) return; for (let k = 1; k <= 6; k++) { const i = (this.modeSel + k) % 6; if (!this.modeSt[i]) { this.modeSel = i; break; } } }
  onTarget(e) {
    const id = e.id;
    if (id === 'cat') return this.shot('cat', e);
    if (id === 'peakL' || id === 'peakR') { this.add(300 * K, e.x, e.y); return; }
    const k = id.slice(3);
    if (k in this.drops) {
      this.drops[k] = 1; this.add(100 * K, e.x, e.y); this.say('drop');
      if (Object.values(this.drops).every((v) => v)) { for (const q of 'TUSK') this.drops[q] = 0; this.resetDrops = this.t + 0.5; this.add(1 * M, e.x, e.y); this.once('tusk'); if (this.lockLit + this.locked < 3) this.lockLit++; this.say('banner', { text: 'TUSK', sub: this.awake ? 'LOCK IS LIT AT THE MAMMOTH' : 'LOCK WAITS UNDER THE ICE', c: 'gold', small: true }); this.wait2 = 0.5; for (const q of 'TUSK') setSeg(this.sim, 'tgt' + q); }
    } else if (k in this.stand) {
      if (!this.stand[k]) { this.stand[k] = 1; this.add(75 * K, e.x, e.y); } else this.add(15 * K);
      if (Object.values(this.stand).every((v) => v)) { this.stand = { A: 0, X: 0, E: 0 }; this.kick.outL = this.kick.outR = true; this.axe = true; this.caveLit = true; this.once('axe'); this.add(750 * K, e.x, e.y); this.say('banner', { text: 'ICE AXE', sub: 'THE ICE CAVE IS LIT AT BASE CAMP', c: 'orange', small: true }); }
    }
  }
  // ---- the mammoth
  onIce(e) {
    if (this.sim.want === 'bash') { if (this.mb || (this.mode && this.modeHits().includes('mam'))) return this.shot('mam', e); this.add(30 * K); this.say('poke'); return; }
    if (this.ice <= 0) return;
    const n = this.axe ? 2 : 1; this.axe = false; this.ice = Math.max(0, this.ice - n); this.shot('mam', e); this.add(250 * K, e.x, e.y); this.say('crack', { left: this.ice, max: this.iceMax, x: e.x, y: e.y });
    if (this.ice === 0) this.wake();
    else this.say('banner', { text: 'THE ICE CRACKS', sub: this.ice + ' MORE', c: 'ice', small: true });
  }
  wake() { this.awake = true; this.wakes++; this.sim.want = 'grab'; if (this.lockLit < 1) this.lockLit = 1; this.once('wake'); this.add(2 * M); this.say('wake'); if (!this.mode && !this.mb) this.say('music', { m: 'main2' }); this.say('banner', { text: 'IT IS ALIVE', sub: 'FEED THE MAMMOTH', c: 'orange' }); this.ride = 1; this.say('lamps', { n: 'wake' }); }
  onGrab(e) { const k = this.sim.trunk; this.shot('mam', e); if (this.lockLit > 0 && !this.mb) { k.plan = 'swallow'; this.lockLit--; this.say('grabbed', { what: 'swallow' }); } else { this.ride = Math.max(0, this.ride - 1); k.plan = 'throw'; this.say('grabbed', { what: 'throw' }); } }
  onSwallow() {
    this.locked++; this.once('lock' + this.locked); this.add(1 * M); this.saveT = Math.max(this.saveT, 8);
    if (this.locked >= 3) { this.mbStart(); } else { this.say('banner', { text: 'BALL ' + this.locked + ' SWALLOWED', sub: (3 - this.locked) + ' MORE FOR ICE AGE', c: 'gold' }); this.serveQ++; }
  }
  mbStart() {
    this.once('iceage'); this.stat.mb++; this.mb = { id: 'ice', jacks: 0, lit: { rampL: 1, rampR: 1 }, sup: 0, t: 0 }; this.locked = 0; this.shield = 14; this.sim.want = 'bash'; this.campLit = this.campLit;
    this.say('mbIntro'); this.say('banner', { text: 'ICE AGE', sub: 'MULTIBALL', c: 'ice', long: true }); this.say('music', { m: 'ice' }); this.say('lamps', { n: 'storm' });
    this.wait = { t: 2.6, f: () => { this.sim.spit(3); this.say('spitAll'); } };
  }
  avalanche() { this.once('avalanche'); this.stat.mb++; this.mb = { id: 'ava', jacks: 0, lit: { orbL: 1, orbR: 1 }, sup: 0, t: 0 }; this.shield = 14; this.ride = 1; if (!this.awake) { this.awake = true; this.ice = 0; this.say('wake'); this.wokeByAva = true; } this.serveQ++; this.say('banner', { text: 'AVALANCHE', sub: 'MULTIBALL', c: 'pink', long: true }); this.say('avalanche'); this.say('music', { m: 'ava' }); this.say('lamps', { n: 'fall' }); }
  mbEnd() {
    const id = this.mb.id; this.mb = null; this.say('music', { m: this.mode ? this.mode.id : this.tune }); this.say('mbEnd', { id });
    if (id === 'ice') this.freeze(); else if (id === 'ava') { if (this.wokeByAva) { this.wokeByAva = false; this.lockLit = Math.max(1, this.lockLit); } } else if (id === 'wiz') { this.wizEnd(); }
  }
  freeze() { this.awake = false; this.iceMax = Math.min(6, 3 + this.wakes); this.ice = this.iceMax; this.sim.want = 'ice'; this.say('freeze', { max: this.iceMax }); }
  onBell(e) { this.say('bell'); if (this.t - (this.bellT || -9) < 0.45) return; this.bellT = this.t; this.add(400 * K, e.x, e.y); if (this.mb) { const m = this.mb; if (m.id === 'ava') { if (m.sup) { m.sup = 0; this.once('super'); this.jackpot(e, 'SUPER JACKPOT', 3); m.lit = { rampL: 1, orbL: 1, orbR: 1, rampR: 1 }; this.jackBase += M; } else if (m.sumJ) { m.sumJ = 0; this.jackpot(e, 'SUMMIT JACKPOT', 1.5); } } return; } if (++this.bell >= this.bellNeed) { this.bell = 0; this.bellNeed = Math.min(25, this.bellNeed + 5); this.avalanche(); } else this.say('banner', { text: 'THE BELL', sub: (this.bellNeed - this.bell) + ' MORE START THE AVALANCHE', c: 'pink', small: true }); }
  jackpot(e, name = 'JACKPOT', mul = 1) { this.mb.jacks++; this.jackBase = Math.min(this.jackBase, 16 * M); const p = this.jackBase * mul * (1 + 0.25 * Math.min(6, this.mb.jacks - 1)); this.add(p, e.x, e.y); this.once('jackpot'); this.say('jackpot', { p, x: e.x, y: e.y, big: mul > 1 }); this.say('banner', { text: name, sub: fmt(p), c: mul > 1 ? 'gold' : 'orange' }); this.say('lamps', { n: mul > 1 ? 'super' : 'jackpot', x: e.x, y: e.y }); }
  // ---- one clean shot, whatever it was
  shot(s, e) {
    this.stat.shots[s] = (this.stat.shots[s] || 0) + 1; const x = e.x, y = e.y;
    if (this.comboT > 0 && this.lastShot !== s && !(this.mb && this.mb.id === 'wiz')) { this.combo++; this.combos++; const p = Math.min(8, this.combo) * 150 * K; this.add(p, x, y); this.say('combo', { n: this.combo + 1, x, y }); if (this.combo >= 2) this.say('banner', { text: (this.combo + 1) + '-WAY COMBO', sub: fmt(p), c: 'violet', small: true }); if (this.combos === 12) { this.ebLit = true; this.say('banner', { text: 'EXTRA BALL IS LIT', sub: 'LEFT ORBIT', c: 'green', small: true }); } }
    this.comboT = 4.2; this.lastShot = s; this.add(100 * K); this.bonus += 40 * K; this.say('shot', { s, x, y, n: this.combo });
    if (s === 'orbL' && this.ebLit) { this.ebLit = false; this.extra++; this.say('extra'); this.say('banner', { text: 'EXTRA BALL', c: 'green' }); this.say('lamps', { n: 'super', x, y }); }
    if (this.mb) this.mbShot(s, e);
    if (this.mode) this.modeShot(s, e);
    if ((s === 'rampL' || s === 'rampR') && this.awake && !this.mb && this.ride < 2) { this.ride++; if (this.ride === 1 && !this.lockLit) this.say('banner', { text: 'TRUNK RIDE LIT', sub: 'HIT THE MAMMOTH', c: 'pink', small: true }); }
    if (!this.mode && !this.campLit && !this.wizLit && (s === 'rampL' || s === 'rampR')) { if (++this.rampsForCamp >= 2) { this.rampsForCamp = 0; this.campLit = true; this.say('banner', { text: 'BASE CAMP IS LIT', sub: MODES[this.modeSel].name + ' NEXT', c: 'green', small: true }); } }
  }
  mbShot(s, e) {
    const m = this.mb; if (m.id === 'wiz') return this.wizShot(s, e);
    if (s === 'mam' && m.sup && m.id === 'ice') { m.sup = 0; this.once('super'); this.jackpot(e, 'SUPER JACKPOT', 4); m.lit = m.id === 'ice' ? { rampL: 1, rampR: 1, orbL: 1, orbR: 1 } : { rampL: 1, orbL: 1, orbR: 1 }; this.jackBase += 1 * M; return; }
    if (m.lit[s]) { delete m.lit[s]; this.jackpot(e); if (m.id === 'ava') this.ride = Math.min(3, this.ride + 1); if (!Object.keys(m.lit).length) { m.sup = 1; this.ride = Math.max(1, this.ride); this.say('banner', { text: 'SUPER IS LIT', sub: m.id === 'ice' ? 'HIT THE MAMMOTH' : 'RIDE THE TRUNK, RING THE BELL', c: 'gold', small: true }); } }
  }
  // ---- base camp and the six modes
  onScoop(e) {
    this.shot('scoop', e); const h = this.sim.scoopHold;
    if (this.mode && this.mode.id === 'aurora' && this.mode.fill >= 100) return this.auroraCollect(e, h);
    if (this.caveLit && !this.mb && !this.wizLit) { this.caveLit = false; this.inCave = true; this.caves++; this.cry = [0, 0, 0, 0, 0]; this.sim.seg.heartGate.active = true; h.dig = true; this.once('cave'); this.say('cave'); this.say('banner', { text: 'THE ICE CAVE', sub: 'HIT EACH CRYSTAL TWICE, THEN TAKE THE HEART', c: 'violet', long: true }); this.say('music', { m: 'cave' }); this.say('lamps', { n: 'mode', c: 'violet' }); return; }
    if (this.wizLit && !this.mb && !this.mode) { h.hold = 4.5; return this.wizStart(); }
    if (this.campLit && !this.mode && !this.mb) { h.hold = 2.9; this.modeStart(this.modeSel); return; }
    const r = this.sim.rng(); if (r < 0.34) { this.add(500 * K, e.x, e.y); this.say('banner', { text: 'SUPPLIES', sub: '500,000', c: 'gold', small: true }); } else if (r < 0.67) { this.kick.outL = this.kick.outR = true; this.say('banner', { text: 'SUPPLIES', sub: 'KICKBACKS READY', c: 'red', small: true }); } else { this.bx = Math.min(10, this.bx + 1); this.say('banner', { text: 'SUPPLIES', sub: 'BONUS ' + this.bx + 'X', c: 'ice', small: true }); }
    h.hold = 1.3;
  }
  modeStart(i) {
    const d = MODES[i]; this.campLit = false; this.stat.modes++; this.modeSt[i] = 1; this.once('mode' + this.stat.modes); this.mode = { i, id: d.id, t: d.time + 3, n: 0, need: d.need, total: 0, hit: {}, side: 'rampL', rov: 'mam', rovT: 5, val: 6 * M, stage: 0, fill: 0 };
    this.saveT = Math.max(this.saveT, 15); this.say('mode', { id: d.id }); this.say('banner', { text: d.name, sub: d.how, c: d.c, long: true }); if (!this.mb) this.say('music', { m: d.id }); this.say('lamps', { n: 'mode', c: d.c });
  }
  modeTick(dt) {
    const m = this.mode; if (this.mb || this.inCave || this.sim.scoopHold || this.sim.trunk.mode !== 'idle' || !this.sim.balls.some((b) => !b.lane)) return; m.t -= dt;
    if (m.id === 'white') { m.gustT = (m.gustT || 0) - dt; if (m.gustT <= 0) { m.gustT = 4; m.gust = (this.sim.rng() < 0.5 ? -1 : 1) * (4 + this.sim.rng() * 5); } this.sim.wind += ((m.gust || 0) - this.sim.wind) * Math.min(1, dt * 1.5); } if (m.id === 'white' && (m.rovT -= dt) <= 0) { m.rovT = 8; const a = ['orbL', 'rampL', 'mam', 'scoop', 'rampR', 'orbR'].filter((s) => s !== m.rov); m.rov = a[Math.floor(this.sim.rng() * a.length)]; this.say('rove'); }
    if (m.id === 'race') m.val = Math.max(1 * M, m.val - dt * 0.16 * M);
    if (m.t <= 0) this.modeEnd(false);
  }
  modeHits() { const m = this.mode; if (!m) return []; switch (m.id) { case 'sled': return ['rampL', 'rampR']; case 'white': return [m.rov]; case 'sabre': return ['cat']; case 'crev': return ['orbL', 'rampL', 'mam', 'scoop', 'rampR', 'orbR'].filter((s) => !m.hit[s]); case 'race': return [['orbR', 'orbL'], ['rampL', 'rampR'], ['mam']][m.stage]; case 'aurora': return m.fill >= 100 ? ['scoop'] : ['orbL', 'orbR']; } return []; }
  modeShot(s, e) {
    const m = this.mode; if (!this.modeHits().includes(s)) { if (m.id === 'crev' && m.hit[s]) { m.t = Math.max(1, m.t - 6); this.say('thin'); this.say('banner', { text: 'THE ICE GIVES', sub: '6 SECONDS LOST', c: 'red', small: true }); return; } if (m.id === 'aurora' && s !== 'scoop') this.fillSky(18); return; }
    if (m.id === 'aurora') { this.fillSky(50); return; }
    let p = (3 + m.n * 2) * M;
    if (m.id === 'sled') { const q = this.t - (m.lastT || -99) < 5.5; m.roll = q ? (m.roll || 1) + 1 : 1; m.lastT = this.t; p *= m.roll; if (m.roll > 1) this.say('banner', { text: m.roll + ' IN A ROW', sub: fmt(p), c: 'red', small: true }); } else if (m.id === 'white') { m.rovT = 0; p = (4 + m.n * 3) * M; } else if (m.id === 'crev') m.hit[s] = 1; else if (m.id === 'race') { p = m.val; m.val += 2 * M; m.stage++; }
    m.n++; m.total += p; m.t = Math.min(m.t + 10, 60); this.add(p, e.x, e.y); this.say('modeHit', { id: m.id, n: m.n, need: m.need, s, x: e.x, y: e.y }); this.say('lamps', { n: 'burst', x: e.x, y: e.y });
    if (m.n >= m.need) this.modeEnd(true); else this.say('banner', { text: MODES[m.i].name + ' ' + m.n + '/' + m.need, sub: fmt(p), c: MODES[m.i].c, small: true });
  }
  fillSky(v) { const m = this.mode; if (!m || m.fill >= 100) return; m.fill = Math.min(100, m.fill + v); this.say('sky', { v: m.fill }); if (m.fill >= 100) this.say('banner', { text: 'THE SKY IS FULL', sub: 'COLLECT AT BASE CAMP', c: 'green', small: true }); }
  auroraCollect(e, h) { const m = this.mode; m.n++; const p = (6 + m.n * 4) * M; m.total += p; m.fill = 0; m.t += 12; h.hold = 1.6; this.add(p, e.x, e.y); this.say('modeHit', { id: m.id, n: m.n, need: m.need, s: 'scoop', x: e.x, y: e.y }); this.say('lamps', { n: 'aurora' }); if (m.n >= m.need) this.modeEnd(true); else this.say('banner', { text: 'NORTHERN LIGHTS ' + m.n + '/2', sub: fmt(p), c: 'green', small: true }); }
  modeEnd(won) {
    const m = this.mode, d = MODES[m.i]; this.mode = null; this.modeSt[m.i] = won ? 2 : 1;
    if (won) { const p = 12 * M + m.total * 0.5; this.add(p, 10.75, 20); this.once('win'); this.jackBase += 2.5 * M; this.say('banner', { text: d.name + ' WON', sub: fmt(p + m.total), c: 'gold', long: true }); this.say('modeWon', { id: d.id }); this.say('lamps', { n: 'super', x: 10.75, y: 24 }); } else this.say('banner', { text: d.name + ' OVER', sub: fmt(m.total), c: 'white', small: true });
    if (!this.mb) this.say('music', { m: this.tune });
    if (this.modeSt.every((v) => v)) { this.wizLit = true; this.once('wizLit'); this.say('banner', { text: 'STAMPEDE IS LIT', sub: 'GO TO BASE CAMP', c: 'gold', long: true }); } else { this.rove(); if (won) this.campLit = true; if (this.modeSt.filter((v) => v === 2).length === 3 && !this.ebGot) { this.ebGot = 1; this.ebLit = true; } }
  }
  // ---- STAMPEDE: five balls, the whole herd, then the thaw
  wizStart() { this.once('stampede'); this.wizLit = false; this.stat.mb++; this.mb = { id: 'wiz', stage: 0, hit: {}, n: 0, jacks: 0, t: 0, lit: {}, sup: 0 }; this.shield = 50; this.sim.want = 'bash'; this.awake = true; this.ice = 0; this.say('banner', { text: 'STAMPEDE', sub: 'EVERY SHOT FREES ONE OF THE HERD', c: 'gold', long: true }); this.say('music', { m: 'wiz' }); this.say('lamps', { n: 'storm' }); this.say('stampede'); this.serveQ += 4; }
  wizTick(dt) { const m = this.mb; if (!m) return; m.t += dt; }
  wizShot(s, e) {
    const m = this.mb; if (m.stage === 0) { if (m.hit[s]) { this.add(1 * M, e.x, e.y); return; } m.hit[s] = 1; m.n++; const p = (3 + m.n * 2) * M; this.add(p, e.x, e.y); this.say('herd', { n: m.n, x: e.x, y: e.y }); this.say('jackpot', { p, x: e.x, y: e.y }); this.say('lamps', { n: 'jackpot', x: e.x, y: e.y }); this.say('banner', { text: m.n + ' OF 7 FREE', sub: fmt(p), c: 'orange' }); if (m.n >= 7) { m.stage = 1; m.n = 0; this.shield = Math.max(this.shield, 25); this.say('banner', { text: 'BREAK THE LAST ICE', sub: 'HIT THE MAMMOTH THREE TIMES', c: 'gold', long: true }); } }
    else if (m.stage === 1 && s === 'mam') { m.n++; this.say('crack', { left: 3 - m.n, max: 3, x: e.x, y: e.y }); this.jackpot(e, 'THE LAST ICE ' + m.n + '/3', 3); if (m.n >= 3) this.thaw(e); }
    else if (m.stage === 2) { this.add(5 * M, e.x, e.y); this.say('lamps', { n: 'jackpot', x: e.x, y: e.y }); }
  }
  thaw(e) { this.once('thaw'); this.mb.stage = 2; this.wizDone++; const p = 100 * M; this.add(p, e.x, e.y); this.say('thaw'); this.say('banner', { text: 'THE THAW', sub: '100,000,000', c: 'gold', long: true }); this.say('music', { m: 'dawn' }); this.say('lamps', { n: 'dawn' }); this.shield = Math.max(this.shield, 20); this.night = 1; }
  wizEnd() { this.modeSt = MODES.map(() => 0); this.modeSel = 0; this.campLit = true; this.wakes = Math.max(0, this.wakes); this.freeze(); this.say('newNight'); }
  // ---- losing a ball
  onDrain(e) {
    const S = this.sim, left = S.balls.filter((b) => !b.out).length, st = this.stat.drains;
    if (this.tilted) return;
    if (this.saveT > 0 || this.saveT === -1 || this.shield > 0) { this.stat.saves++; st['saved_' + e.how] = (st['saved_' + e.how] || 0) + 1; this.serveQ++; if (!this.mb && left === 0) { if (this.saveT > 0 && this.savedN++ < 2) this.saveT = Math.max(this.saveT, 9); /* (the first save's time runs on, and what comes back has a moment to be played) */ this.say('banner', { text: 'BALL SAVED', c: 'green', small: true }); this.say('saved'); if (this.saveT === -1) this.saveT = 6; } return; }
    st[e.how] = (st[e.how] || 0) + 1; if (left === 0) this.say('lost', { how: e.how });
  }
  ballOver() { const b = this.tilted ? 0 : (this.bonus + this.stat.modes * 100 * K) * this.bx; this.bonusGot = b; this.score += b; this.mode = null; this.inCave = false; if (this.mb) { const id = this.mb.id; this.mb = null; if (id !== 'ava') this.freeze(); } this.combo = 0; this.endT = this.tilted ? 1.6 : 3.4; this.say('music', { m: 'none' }); if (!this.tilted) this.say('bonus', { b, x: this.bx, shots: Math.round(this.bonus / (40 * K)), modes: this.stat.modes }); }
  afterBall() { if (this.extra > 0) { this.extra--; this.ball--; this.kick.outL = true; this.say('banner', { text: 'SHOOT AGAIN', c: 'green' }); this.nextBall(); this.say('music', { m: this.tune }); } else if (this.ball < BALLS) { this.nextBall(); this.say('music', { m: this.tune }); } else { this.over = true; this.newHigh = this.score > this.high; if (this.newHigh) this.high = this.score; this.say('over'); this.say('music', { m: 'over' }); } }

  // ---- lamps: id -> [colour name, pattern]; pattern: 1 on, 2 blink, 3 fast blink, 4 breathe
  lamps() {
    const L = {}, put = (id, c, p = 1) => { L[id] = [c, p]; };
    if (this.attract || this.over) return L;
    const m = this.mode, mb = this.mb, dark = m && m.id === 'white' && !mb;
    if (!dark) {
      for (const k of 'TUSK') put('t' + k, 'gold', this.drops[k] ? 1 : 4); for (const k of 'AXE') put('a' + k, 'orange', this.stand[k] ? 1 : 4);
      MODES.forEach((d, i) => { if (this.modeSt[i] === 2) put('m' + i, d.c, 1); else if (m && m.i === i) put('m' + i, d.c, 3); else if (this.modeSt[i] === 1) put('m' + i, 'blue', 1); else if (this.modeSel === i && !m) put('m' + i, d.c, 2); });
      for (let i = 0; i < 3; i++) put('lock' + i, 'gold', i < this.locked ? 1 : (i < this.locked + this.lockLit && this.awake ? 2 : 0));
      for (let i = 2; i <= 6; i++) if (this.bx >= i) put('x' + i, 'ice', 1);
      if (this.ebLit) put('eb', 'green', 2); if (this.superPops > 0) put('pops', 'violet', 3);
    }
    if (this.skill) put('lane' + this.skill.lane, 'gold', 3); else this.lanes.forEach((v, i) => { if (v) put('lane' + i, 'ice', 1); });
    if (this.kick.outL) put('kick', 'red', 1); if (this.kick.outR) put('kickR', 'red', 1); if (this.extra > 0) put('again', 'green', 1); if (this.saveT > 0 || this.shield > 0 || this.saveT === -1) put('again', 'red', this.saveT > 4 || this.shield > 4 || this.saveT === -1 ? 2 : 3);
    if (this.wizLit || m || mb) { /* the arrows speak for the mode */ }
    for (const [s, a] of Object.entries(this.arrows())) if (a.length) put('s_' + s, a[Math.floor(this.t * 1.6) % a.length][0], a[0][1]);
    return L;
  }
  arrows() { // what to shoot now: every shot with a list of [colour, pattern]
    const A = Object.fromEntries(SHOTS.map((s) => [s, []])), m = this.mode, mb = this.mb;
    if (mb) { if (mb.id === 'wiz') { for (const s of SHOTS) if (mb.stage === 0 ? !mb.hit[s] : mb.stage === 1 ? s === 'mam' : true) A[s].push(['gold', 3]); } else { for (const s in mb.lit) A[s].push(['red', 3]); if (mb.sup) A.mam.push(['gold', 3]); else if (mb.id === 'ava' && this.ride) A.mam.push(['pink', 2]); } }
    if (this.inCave) return A; if (m && this.caveLit && !mb && !this.modeHits().includes('scoop')) A.scoop.push(['violet', 2]);
    if (m) for (const s of this.modeHits()) A[s].push([MODES[m.i].c, 3]);
    if (!mb && !m) {
      if (this.wizLit) A.scoop.push(['gold', 3]); else if (this.caveLit) A.scoop.push(['violet', 2]); else if (this.campLit) A.scoop.push(['green', 2]); else { A.rampL.push(['green', 4]); A.rampR.push(['green', 4]); }
      if (this.ebLit) A.orbL.push(['green', 2]);
      if (this.awake) { if (this.lockLit || this.ride) A.mam.push([this.lockLit ? 'gold' : 'pink', 2]); else { A.rampL.push(['pink', 4]); A.rampR.push(['pink', 4]); } } else A.mam.push(['ice', 2]);
      if (this.comboT > 0 && this.combo > 0) for (const s of ['rampL', 'rampR', 'orbL', 'orbR']) if (s !== this.lastShot && !A[s].length) A[s].push(['violet', 4]);
    }
    return A;
  }
  // one line that says what to do, for the display
  goal() {
    if (this.sim.frozen || this.attract || this.over) return ''; const m = this.mode, mb = this.mb; if (this.tilted) return 'TILT';
    if (this.inCave) return this.sim.cave && this.sim.cave.won ? '' : this.sim.seg.heartGate.active ? 'BREAK THE CRYSTALS: ' + this.cry.filter((v) => v === 1).length + '/5' : 'SHOOT THE HEART';
    if (mb) { if (mb.id === 'wiz') return ['FREE THE HERD: EVERY SHOT ' + mb.n + '/7', 'HIT THE MAMMOTH ' + mb.n + '/3', 'THE THAW: EVERYTHING SCORES'][mb.stage]; return mb.sup ? (mb.id === 'ice' ? 'SUPER JACKPOT: HIT THE MAMMOTH' : 'SUPER JACKPOT: TRUNK, THEN THE BELL') : 'JACKPOTS: SHOOT THE RED ARROWS'; }
    if (m) { if (m.id === 'aurora') return m.fill >= 100 ? 'COLLECT AT BASE CAMP' : 'BUMPERS AND SPINNER: SKY ' + Math.round(m.fill) + '%'; if (m.id === 'race') return ['SHOOT AN ORBIT', 'SHOOT A RAMP', 'HIT THE MAMMOTH'][m.stage] + ': ' + fmt(m.val); return { sled: 'SHOOT THE RAMPS', white: 'SHOOT THE ONE LIT ARROW', sabre: 'HIT THE SABRE-TOOTH', crev: 'HIT SHOTS THAT ARE STILL LIT' }[m.id]; }
    if (this.skill && this.sim.balls.some((b) => b.lane)) return 'SKILL SHOT: DROP IT IN THE FLASHING LANE';
    if (this.wizLit) return 'BASE CAMP STARTS THE STAMPEDE'; if (this.caveLit) return 'BASE CAMP OPENS THE ICE CAVE'; if (this.campLit) return 'BASE CAMP STARTS ' + MODES[this.modeSel].name;
    if (this.awake) return this.lockLit ? 'FEED THE MAMMOTH: ' + (3 - this.locked) + ' FOR MULTIBALL' : this.ride ? 'RIDE THE TRUNK, RING THE BELL ' + (this.bellNeed - this.bell) : 'A RAMP LIGHTS THE TRUNK RIDE'; return 'BREAK THE ICE: ' + this.ice + ' MORE';
  }
}
function setSeg(sim, id) { const s = sim.seg[id]; s.active = false; sim.raise = sim.raise || []; sim.raise.push([s, sim.time + 0.7]); }
export const fmt = (n) => Math.round(n).toLocaleString('en-US');
