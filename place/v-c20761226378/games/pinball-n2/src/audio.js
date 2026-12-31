// All sound is made here: struck tin and wood, a clock's ratchet, and a band that plays harder when the thieves are winning.
const SCALES = [[0, 3, 5, 7, 10], [0, 2, 4, 7, 9], [0, 3, 5, 7, 8], [0, 2, 5, 7, 9], [0, 3, 6, 7, 10]];
const PROG = [[0, 5, 3, 7], [0, 9, 5, 7], [0, 8, 3, 10], [0, 2, 5, 7], [0, 1, 8, 7]], ROOT = [45, 48, 43, 50, 41], BPM = [118, 124, 112, 128, 132];
export class Audio {
  constructor() { this.vol = 0.7; this.muted = false; this.on = false; this.heat = 0; this.room = 0; try { const v = JSON.parse(localStorage.getItem('game-review/overwound/sound')); if (v) { this.vol = v.vol; this.muted = v.muted; } } catch { /* no storage */ } }
  start() {
    if (this.on) { this.c.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const c = this.c = new C(); this.on = true;
    this.out = c.createGain(); const cp = c.createDynamicsCompressor(); cp.threshold.value = -20; cp.ratio.value = 9; cp.attack.value = 0.002; cp.release.value = 0.12; this.out.connect(cp); this.master = c.createGain(); cp.connect(this.master); this.master.connect(c.destination); this.level();
    this.fx = c.createGain(); this.fx.gain.value = 1.5; const dim = window.AWAY ? window.AWAY.dim(c) : c.createGain(); this.fx.connect(dim); dim.connect(this.out);   // (what the table does dies away while the page is hidden; the band has a timer and plays on: shared/away.js)
    this.mus = c.createGain(); this.mus.gain.value = 0.26; this.mus.connect(this.out);
    // a small room
    const n = c.sampleRate * 1.1, b = c.createBuffer(2, n, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2); } const rv = c.createConvolver(); rv.buffer = b; const rg = c.createGain(); rg.gain.value = 0.16; dim.connect(rv); this.mus.connect(rv); rv.connect(rg); rg.connect(this.out);
    const nb = this.noiseB = c.createBuffer(1, c.sampleRate, c.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    this.next = c.currentTime + 0.1; this.step = 0; this.timer = setInterval(() => this.band(), 25);
  }
  level() { if (this.master) this.master.gain.setTargetAtTime(this.muted ? 0 : this.vol, this.c.currentTime, 0.01); try { localStorage.setItem('game-review/overwound/sound', JSON.stringify({ vol: this.vol, muted: this.muted })); } catch { /* no storage */ } }
  mute() { this.muted = !this.muted; this.level(); } louder(d) { this.vol = Math.max(0, Math.min(1, this.vol + d)); this.muted = false; this.level(); }
  env(g, t, a, d) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(a, t + 0.002); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, a * 0.03), t + d); g.gain.linearRampToValueAtTime(0, t + d + 0.03); }
  tone(f, d, a, o = {}) { const c = this.c, t = o.t ?? c.currentTime, q = c.createOscillator(), g = c.createGain(); q.type = o.type || 'sine'; q.frequency.setValueAtTime(f, t); if (o.to) q.frequency.exponentialRampToValueAtTime(o.to, t + (o.td || d)); this.env(g, t, a, d); let l = q; if (o.lp) { const p = c.createBiquadFilter(); p.type = 'lowpass'; p.frequency.value = o.lp; q.connect(p); l = p; } l.connect(g); this.pan(g, o.x, o.dest); q.start(t); q.stop(t + d + 0.04); }
  noise(d, a, f, o = {}) { const c = this.c, t = o.t ?? c.currentTime, s = c.createBufferSource(), g = c.createGain(), p = c.createBiquadFilter(); s.buffer = this.noiseB; p.type = o.type || 'bandpass'; p.frequency.setValueAtTime(f, t); if (o.to) p.frequency.exponentialRampToValueAtTime(o.to, t + d); p.Q.value = o.q ?? 1; this.env(g, t, a, d); s.connect(p); p.connect(g); this.pan(g, o.x, o.dest); s.start(t, Math.random() * 0.8); s.stop(t + d + 0.04); }
  pan(g, x, dest) { const d = dest || this.fx; if (x === undefined) { g.connect(d); return; } const p = this.c.createStereoPanner(); p.pan.value = Math.max(-0.8, Math.min(0.8, x / 16)); g.connect(p); p.connect(d); }
  tin(f, d, a, o = {}) { for (const [m, k, q] of [[1, 1, 1], [2.32, 0.5, 0.7], [3.86, 0.32, 0.45], [5.3, 0.2, 0.3]]) this.tone(f * m, d * q, a * k, o); }
  hz(m) { return 440 * 2 ** ((m - 69) / 12); }
  note(i) { const s = SCALES[this.room], o = Math.floor(i / 5); return this.hz(ROOT[this.room] + 24 + this.chord() + s[((i % 5) + 5) % 5] + o * 12); }
  chord() { return PROG[this.room][Math.floor((this.step || 0) / 16) % 4] % 12 > 7 ? PROG[this.room][Math.floor(this.step / 16) % 4] - 12 : PROG[this.room][Math.floor((this.step || 0) / 16) % 4]; }
  handle(e, s) {
    if (!this.on || this.muted) return; const t = this.c.currentTime, x = e.x;
    switch (e.t) {
      case 'flip': this.tone(150, 0.13, 0.85, { to: 52, x: e.side ? 5 : -5 }); this.noise(0.04, 0.9, 1900, { q: 0.8 }); break;
      case 'unflip': this.noise(0.03, 0.1, 900); break;
      case 'tick': for (let i = 0; i < 3; i++) this.noise(0.024, 0.9 - i * 0.2, 3400 + i * 500, { t: t + 0.018 + i * 0.026, q: 5 }); this.tone(92, 0.09, 0.22, { t: t + 0.07, to: 60 }); if (s.toys.length) { const n = Math.min(1, 0.45 + s.toys.length / 14); this.noise(0.07, 0.42 * n, 380, { t: t + 0.15, q: 1.2 }); this.tone(118, 0.1, 0.42 * n, { t: t + 0.15, to: 55 }); this.tin(610, 0.09, 0.07 * n, { t: t + 0.155 }); } if (s.wind > 8) this.tin(392 + (s.wind - 8) * 60, 0.35, 0.1, { t }); break;
      case 'launch': this.noise(0.09, 0.9, 1200, { to: 300, x }); this.tone(210, 0.12, 0.8, { to: 80, x }); break;
      case 'wall': { const v = Math.min(1, e.v / 50); if (e.v > 4) { this.tone(e.k === 'flip' ? 180 : 240, 0.07, 0.15 + v * 0.55, { to: 110, x }); this.noise(0.03, 0.1 + v * 0.7, 1500, { x }); } if (e.k === 'switch' || e.k === 'turn') this.tin(520, 0.22, 0.09 + v * 0.1, { x }); break; }
      case 'barhit': this.tin(392, 0.4, 0.22 + Math.min(0.2, e.v / 200), { x }); this.noise(0.02, 0.25, 4200, { x }); break;
      case 'bumper': this.tone(330, 0.16, 0.8, { to: 120, type: 'triangle', x }); this.tin(this.note(5), 0.3, 0.09, { x }); this.noise(0.05, 0.3, 900, { x }); break;
      case 'cold': this.noise(0.12, 0.22, 2600, { to: 700, x, q: 1.5 }); break;
      case 'nudge': this.tin(300, 0.08, 0.09, { x }); break;
      case 'clang': this.tin(247, 0.9, 0.24, { x }); this.tin(349, 0.6, 0.12, { x }); this.noise(0.05, 0.4, 3000, { x }); break;
      case 'kill': { const n = Math.min(9, e.n); this.noise(0.17, 1.2, 2600, { to: 500, x, q: 0.6 }); this.tone(170, 0.18, 0.95, { to: 48, x }); this.tin(300 + Math.random() * 160, 0.25, 0.12, { x }); this.pluck(this.note(4 + n), 0.55, 0.34, t, x); if (n > 1) this.pluck(this.note(6 + n), 0.5, 0.22, t + 0.05, x); for (let i = 0; i < 4; i++) this.tin(900 + Math.random() * 1700, 0.06, 0.035, { t: t + 0.12 + Math.random() * 0.4, x }); break; }
      case 'dent': this.tin(180, 0.5, 0.3, { x }); this.noise(0.07, 0.5, 800, { x }); break;
      case 'hammer': this.noise(0.26, 1.4, 300, { to: 2600, q: 0.7, x }); break;
      case 'strike': this.tone(74, 0.9, 0.7, { to: 26, x }); this.noise(0.4, 0.9, 1500, { type: 'lowpass', to: 90, x }); for (const [f, a] of [[110, 0.24], [164, 0.16], [277, 0.12], [392, 0.07]]) this.tone(f, 2.4, a); break;
      case 'boom': this.noise(0.6, 0.9, 900, { type: 'lowpass', to: 60, x }); this.tone(95, 0.55, 0.9, { to: 28, x }); break;
      case 'brick': this.noise(0.2, 1.3, 700, { x, q: 0.5 }); this.tone(130, 0.1, 0.6, { to: 70, x }); break;
      case 'lay': this.tone(200, 0.06, 0.2, { to: 140, x }); break;
      case 'grab': this.pluck(this.hz(ROOT[this.room] + 25), 0.4, 0.4, t, x); this.pluck(this.hz(ROOT[this.room] + 18), 0.5, 0.4, t + 0.1, x); break;
      case 'stolen': [30, 24, 18].forEach((n, i) => this.pluck(this.hz(ROOT[this.room] + n), 0.6, 0.42, t + i * 0.13, x)); this.tone(70, 0.6, 0.5, { to: 35 }); break;
      case 'drop': this.tin(700, 0.18, 0.12, { x }); this.tin(700, 0.12, 0.07, { x, t: t + 0.16 }); break;
      case 'saved': case 'gift': case 'extra': [7, 9, 12].forEach((n, i) => this.pluck(this.note(n), 0.5, 0.26, t + i * 0.06, x)); break;
      case 'unwind': for (let i = 0; i < 14; i++) this.noise(0.022, 0.8 - i * 0.04, 3800 - i * 150, { t: t + i * 0.024 * (1 + i * 0.05), q: 6, x }); this.tin(330, 0.6, 0.16, { x }); break;
      case 'caught': this.tone(300, 0.2, 1, { to: 70, type: 'triangle', x }); for (let i = 0; i < 8; i++) this.noise(0.03, 0.4 + i * 0.05, 500 + i * 120, { t: t + 0.18 + i * 0.065, x, q: 4 }); break;
      case 'fire': this.noise(0.24, 1.4, 1400, { to: 200, x, q: 0.5 }); this.tone(160, 0.25, 0.8, { to: 42, x }); break;
      case 'drain': this.tone(196, 0.7, 0.45, { to: 49, type: 'triangle', lp: 900 }); this.noise(0.3, 0.3, 300, { type: 'lowpass' }); break;
      case 'newball': this.tin(520, 0.15, 0.12, { x }); break;
      case 'clear': [0, 2, 4, 5, 7, 9].forEach((n, i) => this.pluck(this.note(n + 3), 0.7, 0.18, t + i * 0.075)); break;
      case 'upgrade': [0, 4, 7, 12, 16].forEach((n, i) => { this.pluck(this.note(n), 0.8, 0.16, t + i * 0.055); }); this.tin(262, 0.9, 0.16); break;
      case 'guard': this.tin(420, 0.1, 0.08, { t: t + 0.05 }); break;
      case 'bar': this.noise(0.03, 0.18, 2200, { q: 3 }); this.tone(320, 0.04, 0.12, { to: 210 }); break;
      case 'over': [12, 10, 7, 3, 0].forEach((n, i) => this.pluck(this.hz(ROOT[this.room] + 12 + n), 1.1, 0.4, t + i * 0.22)); break;
      case 'glue': this.tone(140, 0.12, 0.4, { to: 260, x }); break; case 'unglue': this.tone(260, 0.12, 0.5, { to: 80, x }); break;
    }
  }
  // a tine of a music box: the band's lead and the note a broken toy gives
  pluck(f, d, a, t, x, dest) { this.tone(f, d, a, { t, x, type: 'triangle', dest }); this.tone(f * 2.76, d * 0.35, a * 0.22, { t, x, dest }); this.tone(f * 0.5, d * 0.6, a * 0.25, { t, x, dest }); }
  band(until) {
    if (this.c.state !== 'running' && !until) return; const S16 = 60 / BPM[this.room] / 4; if (this.next < this.c.currentTime - 0.3) this.next = this.c.currentTime + 0.05;
    while (this.next < (until || this.c.currentTime + 0.09)) {
      const t = this.next + (this.step % 2 ? S16 * 0.16 : 0), b = this.step % 16, h = this.quiet ? 0 : this.heat, R = ROOT[this.room] - 12 + this.chord(), M = this.mus, k = (n) => SCALES[this.room][n % 5];
      if (!this.quiet && (b === 0 || b === 8 || (h > 1.4 && b === 11) || (h > 2.2 && b === 6))) this.tone(120, 0.2, 0.95, { t, to: 42, dest: M });
      if ((b === 4 || b === 12) && h > 0.5) { this.noise(0.12, 0.5, 1700, { t, dest: M, q: 0.6 }); this.tone(190, 0.08, 0.35, { t, to: 120, dest: M }); }
      if (h > 0.9 && (b % 2 === 0 || h > 1.9)) this.noise(0.03, b % 4 === 2 ? 0.26 : 0.13, 7500, { t, type: 'highpass', dest: M });
      const bl = [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 1][b]; if (bl && (!this.quiet || b === 0)) this.tone(this.hz(R + (b > 11 ? 7 : b === 6 ? 12 : 0)), 0.2, 0.62, { t, type: 'sawtooth', lp: 260 + h * 230, dest: M });
      const pat = [0, -1, 2, -1, 4, -1, 2, 1, -1, 3, -1, 2, 4, -1, 1, -1][(b + Math.floor(this.step / 64) * 3) % 16]; if (pat >= 0 && (b % 4 === 0 || h > 0.3 || this.quiet)) this.pluck(this.hz(ROOT[this.room] + 24 + this.chord() + k(pat)), 0.3, 0.2 + h * 0.04, t, (b - 8) * 0.9, M);
      if (h > 2.1 && b % 4 === 0) { this.tone(this.hz(R + 24 + k(b / 4)), 0.32, 0.17, { t, type: 'sawtooth', lp: 1500, dest: M }); this.tone(this.hz(R + 31 + k(b / 4)), 0.32, 0.12, { t, type: 'sawtooth', lp: 1500, dest: M }); }
      this.next += S16; this.step++;
    }
  }
}
