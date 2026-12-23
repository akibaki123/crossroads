// THE RIDE'S RECORDINGS (his ears, 23 Dec 21:08: close thunder, only at the seven big moments; the small old train; tiger, alligator and lion together). What plays for which sound of mayhem.js, how loud, and
// having it there in time: fetched and decoded one by one while he is about the hall, once. One that isn't there when it is wanted: sound.js makes the old one, for that time. The files: ../sound/ride (CREDITS.md).
// a clip: [how loud (gain), where in it it goes off (s)]; a take after the other, in this order: never the same twice running, and no thunder over a bolt cut from the same recording
const CLIPS = { thunder_1: [0.4416, 0.16], thunder_2: [0.6531, 0.04], thunder_3: [0.4074, 0.05], bolt_1: [0.2754, 0.05], bolt_2: [0.3428, 0.04], bolt_3: [0.3715, 0.03], bolt_4: [0.3273, 0], bolt_5: [0.3508, 0.36], sea: [0.1259, 0.03], fire: [0.26, 0.03], beast_growl_1: [0.335, 0.22], beast_growl_2: [0.335, 0.68], beast_roar_1: [0.5821, 0.26], beast_roar_2: [0.5623, 0.45] };
export const TAKES = { boom: ['thunder_2', 'thunder_3', 'thunder_1'], bolt: ['bolt_1', 'bolt_2', 'bolt_3', 'bolt_4', 'bolt_5'], splash: ['sea'], fire: ['fire'], growl: ['beast_growl_1', 'beast_growl_2'], roar: ['beast_roar_1', 'beast_roar_2'] };
const LOOPS = { rails: 0.257, wind: 0.3631, chain: 0.309 }, PAD = 0.1, SOON = 0.12;   // PAD: see tools/ride-rec.py. SOON: a recording is put on the clock this long before it begins (s)
export const FILES = [...Object.keys(LOOPS), ...new Set(Object.values(TAKES).flat())];
const mix = (a, b, k) => a + (b - a) * k, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
// a way's recordings in order: { t (goes off), t0 (begins), of (the sound of mayhem.js it stands for), f, g }
export function score(W) { const n = {}; return W.mayhem.sounds.filter((q) => TAKES[q.n]).map((q) => { const L = TAKES[q.n], f = L[(n[q.n] = (n[q.n] ?? -1) + 1) % L.length], [g, on] = CLIPS[f]; return { t: q.t, t0: q.t - on, of: q, f, g: g * (q.n === 'boom' ? q.k ** 0.8 : q.k) }; }).sort((p, q) => p.t0 - q.t0); }
// how much of the wheels is heard: on rails or in the air (mayhem.js `rails`, `hill`)
const within = (L, t, a, b) => L.reduce((m, [p, q]) => Math.max(m, cl(Math.min((t - p) / a, (q - t) / b))), 0);
export function rolling(W, t) { const M = W.mayhem, k = cl(W.v(t) / 95), hill = M.hill.some(([a, b]) => t > a && t < b); return { rails: within(M.rails, t, 0.06, 0.12) * (hill ? 0.35 : 0.35 + 0.65 * k), wind: k ** 1.3, chain: within(M.hill, t, 0.05, 0.3), k }; }
export class Rec {
  constructor(snd) { this.snd = snd; this.buf = {}; this.i = 0; this.busy = false; this.tries = {}; this.way = null; this.L = null; this.live = new Set(); }
  // he is about the hall: the next one, if none is on its way. Not while he falls: nothing is to be worked out then
  ahead() {
    const A = this.snd.ctx(), f = FILES[this.i]; if (!A || !f || this.busy) return; this.busy = true;
    fetch(new URL('../sound/ride/' + f + '.mp3', import.meta.url)).then((r) => { if (!r.ok) throw new Error(r.status + ' ' + f); return r.arrayBuffer(); }).then((b) => A.decodeAudioData(b)).then((b) => { this.buf[f] = b; this.i++; }).catch((e) => { if ((this.tries[f] = (this.tries[f] || 0) + 1) > 2) { console.warn('ride', e); this.i++; } }).then(() => { this.busy = false; });
  }
  get train() { return !!this.L; }
  // the ride begins (or he comes into it): wheels, wind and chain together, or not at all this time
  begin(W) {
    this.end(0.05); this.way = W; this.S = score(W); this.n = 0; this.said = new Set(); if (!Object.keys(LOOPS).every((f) => this.buf[f])) return; const A = this.snd.ctx(), L = (this.L = {});
    for (const f in LOOPS) { const s = A.createBufferSource(), g = A.createGain(), F = f === 'wind' ? A.createBiquadFilter() : null, b = this.buf[f]; s.buffer = b; s.loop = true; s.loopStart = PAD; s.loopEnd = b.duration - PAD; g.gain.value = 0; if (F) { F.type = 'lowpass'; F.frequency.value = 500; s.connect(F); F.connect(g); } else s.connect(g); g.connect(this.snd.out); s.start(0, PAD); L[f] = { s, g, F }; }
  }
  tick(t) {
    const W = this.way, A = this.snd.ctx(), T = A.currentTime, S = this.S; if (t >= W.T.cut) { this.end(0.2); return; }
    while (this.n < S.length && S[this.n].t0 <= t + SOON) { const q = S[this.n++], b = this.buf[q.f], late = t - q.t0; if (!b || late > 0.3) continue; this.said.add(q.of); const s = A.createBufferSource(), g = A.createGain(); s.buffer = b; g.gain.value = q.g; s.connect(g); g.connect(this.snd.out); s.start(T + Math.max(0, -late), Math.max(0, late)); const x = { s, g }; this.live.add(x); s.onended = () => { this.live.delete(x); g.disconnect(); }; }
    if (this.L) { const o = rolling(W, t), to = (p, v, d) => p.setTargetAtTime(v, T, d); for (const f in LOOPS) to(this.L[f].g.gain, LOOPS[f] * o[f], 0.025); to(this.L.rails.s.playbackRate, mix(0.62, 1.15, o.k), 0.03); to(this.L.wind.s.playbackRate, mix(0.8, 1.2, o.k), 0.03); to(this.L.wind.F.frequency, 500 + 5000 * o.k, 0.03); }
  }
  // it is over, or he got off in the middle of it
  end(d = 0.2) { const A = this.snd.ctx(); this.way = null; if (!A) return; const T = A.currentTime, off = ({ s, g }) => { g.gain.cancelScheduledValues(T); g.gain.setTargetAtTime(0, T, d / 4); try { s.stop(T + d); } catch { /* never begun */ } }; for (const x of this.live) off(x); if (this.L) { for (const f in this.L) { const x = this.L[f]; off(x); x.s.onended = () => x.g.disconnect(); } this.L = null; } }
}
