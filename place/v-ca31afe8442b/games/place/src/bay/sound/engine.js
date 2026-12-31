// The mixer: who is heard, how loud, from where. One of it runs on the page; the tests give it an OfflineAudioContext.
// The machine he sits at is clear; the rest is quiet and dull with distance and gone at FAR; a wall between (in the casino / out of it) takes most of it; the crowd's plays are quieter than a player's.
import { SOUNDS, RECORDED } from './list.js';
import { SR, rn } from './kit.js';
export const MIX = { FAR: 13, NEAR: 1.6, OTHER: 0.6, SEATED: 0.6, CROWD: 0.5, WALL: 0.3, WALLBIG: 0.65, VOICES: 12, AGAIN: 0.06, LEAST: 0.02, OUT: 1.7, LATE: 0.2 };   // FAR m; NEAR m within which nothing is lost; OTHER any machine but his; SEATED the others while he sits; LEAST quieter than this isn't played
const semi = (n) => 2 ** (n / 12), inside = (h, x, z) => !!h && x > h.x0 && x < h.x1 && z > h.z0 && z < h.z1;
export class Engine {
  // samples(name): its Float32Array, or null when it isn't ready (then `ask` is called and it is played as soon as it has come)
  constructor(ctx, { samples, ask = () => {}, change = () => 1, onHeard = () => {} }) {
    Object.assign(this, { ctx, samples, ask, change, onHeard, buf: new Map(), V: [], last: new Map(), step: new Map(), late: [], ear: { x: 0, y: 0, z: 0, rx: 1, rz: 0, seated: null, hall: null, busy: null } });
    const g = (v, to) => { const n = ctx.createGain(); n.gain.value = v; if (to) n.connect(to); return n; };
    this.lim = ctx.createDynamicsCompressor(); Object.entries({ threshold: -9, knee: 6, ratio: 20, attack: 0.002, release: 0.14 }).forEach(([k, v]) => { this.lim[k].value = v; }); const trim = g(0.8); this.lim.connect(trim); trim.connect(ctx.destination);   // (the browser's compressor adds some level of its own: trim takes it off)
    this.master = g(1, this.lim); this.bus = g(MIX.OUT, this.master); const ir = ctx.createBuffer(2, SR * 1.1, SR); for (let c = 0; c < 2; c++) { const q = ir.getChannelData(c); let l = 0; for (let i = 0; i < q.length; i++) { l += (rn() - l) * 0.5; q[i] = l * Math.exp(-i / SR * 5.5); } } this.room = ctx.createConvolver(); this.room.buffer = ir; this.wet = g(0.3); this.wet.connect(this.room); this.room.connect(this.bus);
  }
  volume(v) { this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.03); }
  // how much of a sound at `at` reaches him: { g, lp, pan }
  reach(D, at, o) {
    const E = this.ear, his = !o.crowd && (o.again || (o.spot ? o.spot === E.seated : !at)); if (his || !at) return { g: o.crowd ? MIX.CROWD : 1, lp: 20000, pan: 0, his };
    const x = at[0] - E.x, y = at[1] - E.y, z = at[2] - E.z, dist = Math.hypot(x, y * 0.6, z), far = D.far || MIX.FAR, u = Math.max(0, Math.min(1, (dist - MIX.NEAR) / (far - MIX.NEAR))), big = far > MIX.FAR, wall = inside(E.hall, at[0], at[2]) !== inside(E.hall, E.x, E.z);
    return { g: (1 - u) ** (big ? 1.4 : 2) * (big ? 0.9 : MIX.OTHER) * (E.seated && o.spot ? (big ? 0.8 : MIX.SEATED) : 1) * (o.crowd ? MIX.CROWD * (D.crowd || 1) : 1) * (wall ? (big ? MIX.WALLBIG : MIX.WALL) : 1), lp: Math.min(wall ? 900 : 20000, 14000 * 0.07 ** u), pan: dist > 0.5 ? Math.max(-0.8, Math.min(0.8, (x * E.rx + z * E.rz) / dist)) : 0, his };
  }
  play(name, at = null, o = {}) {
    const D = SOUNDS[name] || RECORDED[name]; if (!D) return null; const now = this.ctx.currentTime, key = o.spot || '';
    this.stops(name, key, now);
    if (now - (this.last.get(name) ?? -9) < MIX.AGAIN) return null; const R = this.reach(D, at, o), k = this.change(name), v = R.g * (o.vol ?? 1);
    // the step of a ladder: one up from the last call, from the bottom again after a while or when the drums start
    let up = 0; if (D.steps && !o.again) { const s = this.step.get(name + key), i = s && now - s.t < (D.hold || 8) ? (s.i + 1) : 0; this.step.set(name + key, { i, t: now }); up = D.steps[Math.min(i, D.steps.length - 1)]; } else if (D.ladder && o.note !== undefined) up = D.ladder[Math.max(0, Math.min(D.ladder.length - 1, o.note))]; else if (!D.loop && /tick|soft|hit/.test(D.cls)) up = rn() * 0.6;
    if (v < MIX.LEAST) return null; this.last.set(name, now); this.onHeard(name, R.his); if (!k) return null;
    const b = this.buffer(name); if (!b) { this.ask(name); this.late.push({ name, at, o, t: now, up }); return null; }
    return this.start(name, D, b, at, o, R, v * k, up);
  }
  buffer(name) { let b = this.buf.get(name); if (!b) { const a = this.samples(name); if (!a) return null; b = this.ctx.createBuffer(1, a.length, SR); b.copyToChannel(a, 0); this.buf.set(name, b); } return b; }
  start(name, D, b, at, o, R, v, up) {
    const c = this.ctx, now = c.currentTime; if (D.loop) for (const q of this.V) if (q.name === name && q.key === (o.spot || '')) this.end(q);
    if (this.V.length >= MIX.VOICES) { const w = (q) => q.v * (q.D.loop ? 1.5 : 1) * Math.exp(-(now - q.t) * 0.8) * (q.R.his ? 2 : 1), q = this.V.reduce((m, q) => (w(q) < w(m) ? q : m)); if (w(q) > v * (R.his ? 2 : 1)) return null; this.end(q, 0.02); this.V.splice(this.V.indexOf(q), 1); }
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = semi(up); g.gain.value = D.loop ? 0 : v; let n = s; let lp = null, pan = null;
    if (!R.his) { lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = R.lp; pan = c.createStereoPanner(); pan.pan.value = R.pan; n.connect(lp); lp.connect(pan); n = pan; } n.connect(g); g.connect(this.bus); if (!D.dry && /tune|win|big/.test(D.cls)) g.connect(this.wet);
    if (D.loop) { s.loop = true; g.gain.setTargetAtTime(v, now, 0.03); if (D.slows) { s.playbackRate.setValueAtTime(1.25, now); s.playbackRate.linearRampToValueAtTime(0.42, now + D.slows); } }
    if (D.duck) this.duck(D.duck);
    const q = { name, D, s, g, lp, pan, at, o, R, v, k: this.change(name), t: now, key: o.spot || '', left: D.by || 1e9, last: 0, amp: 1, loose: !!o.again }; s.onended = () => { q.over = true; const i = this.V.indexOf(q); if (i >= 0) this.V.splice(i, 1); g.disconnect(); }; s.start(); this.V.push(q); return q;
  }
  // a moment of quiet (the break before a bonus): all that is heard goes low, and comes back
  duck(s) { const t = this.ctx.currentTime; this.hushed = t + s; for (const q of this.V) { if (q.going) continue; q.g.gain.cancelScheduledValues(t); q.g.gain.setValueAtTime(q.g.gain.value, t); q.g.gain.linearRampToValueAtTime(q.v * 0.12, t + 0.12); q.g.gain.setValueAtTime(q.v * 0.12, t + s); q.g.gain.linearRampToValueAtTime(q.v, t + s + 0.4); } }
  end(q, fade = 0.05) { if (q.over || q.going) return; q.going = true; const t = this.ctx.currentTime; q.g.gain.cancelScheduledValues(t); q.g.gain.setValueAtTime(q.g.gain.value, t); q.g.gain.linearRampToValueAtTime(0, t + fade); try { q.s.stop(t + fade + 0.01); } catch {} }
  // drums end with their own stops (`by` of them, or soon after the last one that came), with a win, with what a loop names
  stops(name, key, now) {
    const pre = name.split('_')[0]; if (/_(spin|down|lever|ribbon|take|fell|pay|count|chips|buy)$/.test(name)) for (const n of [...this.step.keys()]) if (n.startsWith(pre + '_') && n.endsWith(key)) this.step.delete(n);
    for (const q of this.V) if (q.D.loop && !q.going && q.key === key) { if (q.D.end ? q.D.end.test(name) : name === pre + '_stop' && q.name === pre + '_spin' && --q.left <= 0) this.end(q); else if (name === pre + '_stop' && q.name === pre + '_spin') { q.last = now; q.amp = 0.45 + 0.55 * q.left / q.D.by; } else if (q.name === pre + '_spin' && /_(win|big|huge)$/.test(name) && name.startsWith(pre)) this.end(q); }
  }
  // now and then (ten times a second is enough): loops follow him, and end when their machine has stopped, he has left, or they have run too long
  tick() {
    const now = this.ctx.currentTime, E = this.ear;
    for (const q of [...this.V]) if (q.D.loop && !q.going) { const age = now - q.t; if (q.loose ? age > 4 : age > q.D.max || (q.last && now - q.last > 1.4) || (age > 0.4 && q.key && E.busy && !E.busy(q.key))) { this.end(q, 0.12); continue; } const R = q.R = this.reach(q.D, q.at, q.o); q.v = R.g * (q.o.vol ?? 1) * this.change(q.name) * q.amp; if (!(now < this.hushed + 0.4)) q.g.gain.setTargetAtTime(q.v, now, 0.12); if (q.lp) { q.lp.frequency.setTargetAtTime(R.lp, now, 0.12); q.pan.pan.setTargetAtTime(R.pan, now, 0.12); } }
    if (this.late.length) this.late = this.late.filter((w) => { if (!this.samples(w.name)) return now - w.t < 3; const D = SOUNDS[w.name] || RECORDED[w.name]; if (now - w.t < MIX.LATE || w.o.again || (D.loop && now - w.t < 1)) { const R = this.reach(D, w.at, w.o); this.start(w.name, D, this.buffer(w.name), w.at, w.o, R, R.g * (w.o.vol ?? 1) * this.change(w.name), w.up); } return false; });
  }
  hush(fade = 0.05) { this.late = []; for (const q of [...this.V]) this.end(q, fade); }
}
