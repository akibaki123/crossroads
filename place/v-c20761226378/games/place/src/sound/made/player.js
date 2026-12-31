// THE MADE SOUNDS HEARD. const K = made(get)   get: () => the house's one sound (../sound.js: his volume, where things stand, the walls, the ducking); nothing here has a way out of its own.
//   K.ahead(...names)                        rendered beside the page (worker.js) the first time somebody is near; nothing happens at the house's start
//   K.play(name, { x, z, k, rate, at, lp, take })    once. x z: where in the house (left out: in his own ears); k: how loud and, for a sound with `hard`, how hard
//   K.run(name) -> { set(t, { x, z, k, rate, lp }), end(s), go() }   what goes on: call set every picture. t: how far in it is to be (a ride, a tune: it follows the game's clock), null for a loop. Nobody calls for 0.7 s
//                                            (a game over the room, another window, he walked off): it fades by itself. go(): it plays to its end alone
import { MADE, render, gainOf } from './recipes.js';
const BUF = new Map(), ASK = new Map(), RUNS = new Set(), MOST = 18, SAME = 4; let W = null, idle = 0, live = 0, clock = 0; const same = {}, last = {}, when = {};
const key = (n, i) => n + ':' + i;
function got(A, q) { const f = ASK.get(key(q.name, q.i)); if (!f) return; ASK.delete(key(q.name, q.i)); if (q.bad) { console.warn('sound', q.name, q.bad); f(null); return; } const b = A.createBuffer(q.ch.length, q.ch[0].length, q.sr); q.ch.forEach((a, c) => b.copyToChannel(a, c)); f({ b, g: gainOf(q.name, q.rms), rms: q.rms }); }
function ask(A, n, i) {
  const id = key(n, i); let q = BUF.get(id); if (q) return q; q = { v: null, p: null }; q.p = new Promise((f) => ASK.set(id, f)).then((v) => (q.v = v)); BUF.set(id, q); clearTimeout(idle); idle = setTimeout(() => { if (W && !ASK.size) { W.terminate(); W = null; } }, 30000);
  const here = () => { for (const k of [...ASK.keys()]) { const [a, b] = k.split(':'); setTimeout(() => { if (ASK.has(k)) got(A, { name: a, i: +b, ...render(a, +b) }); }, 0); } };
  if (W === false) here(); else try { if (!W) { W = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }); W.onmessage = ({ data }) => got(A, data); W.onerror = (e) => { e.preventDefault(); console.warn('sound: no worker,', e.message); W.terminate(); W = false; here(); }; } W.postMessage({ name: n, i }); } catch { W = false; here(); }
  return q;
}
// whoever hasn't been called for a while is let go of
const watch = () => { if (!clock) clock = setInterval(() => { const t = performance.now(); if (globalThis.AWAY && globalThis.AWAY.hidden) return; /* (nobody sees the page: it goes down with all the rest, shared/away.js) */ for (const r of RUNS) if (t - r.at > Math.max(700, r.gap * 3)) r.end(0.4); if (!RUNS.size) { clearInterval(clock); clock = 0; } }, 250); };
export function made(get) {
  const S = () => { const s = typeof get === 'function' ? get() : get; return s && s.on && s.ctx() ? s : null; };
  const K = {
    get on() { return !!S(); }, get live() { return live; }, runs: RUNS,
    ahead(...names) { const s = S(); if (s) for (const n of names) for (let i = 0; i < MADE[n].n; i++) ask(s.ctx(), n, i); return !!s; },
    play(name, o = {}) {
      const s = S(), q = MADE[name], k = o.k ?? 1; if (!s || !q || k < 0.03) return; const A = s.ctx(), T = A.currentTime + (o.at || 0); if (live >= MOST || (same[name] || 0) >= SAME || Math.abs(T - (when[name] ?? -9)) < 0.028) return; when[name] = T;
      let i = o.take ?? (q.hard ? Math.max(0, Math.min(q.n - 1, Math.round(k * (q.n - 1) + (Math.random() - 0.5) * 1.4))) : (Math.random() * q.n) | 0); if (o.take == null && i === last[name] && q.n > 1) i = i ? i - 1 : 1; last[name] = i;
      const c = ask(A, name, i), go = (v) => { if (!v || A.currentTime - T > 0.25) return; const n = A.createBufferSource(), g = A.createGain(); n.buffer = v.b; n.playbackRate.value = (o.rate || 1) * (q.of === 'start' || q.of === 'ball' ? 1 : 0.965 + 0.07 * Math.random()); g.gain.value = v.g * Math.min(1, k) ** 0.8; let x = n; if (o.lp) { const F = A.createBiquadFilter(); F.type = 'lowpass'; F.frequency.value = o.lp; n.connect(F); x = F; } x.connect(g); const to = o.x == null ? s.out : s.spot(o.x, o.z, o.near || q.near || 2); g.connect(to); live++; same[name] = (same[name] || 0) + 1; n.onended = () => { live--; same[name]--; g.disconnect(); if (to !== s.out) to.disconnect(); }; n.start(Math.max(A.currentTime, T)); };
      if (c.v) go(c.v); else c.p.then(go);
    },
    run(name) {
      const q = MADE[name]; let N = null, g = null, F = null, p = null, pos = 0, was = 0, rate = 1, free = false, v = null, back = 0;
      const cut = (s = 0.1) => { if (!N) return; const A = N.context, T = A.currentTime, n = N, e = g, all = [F, p, g]; N = null; e.gain.cancelScheduledValues(T); e.gain.setTargetAtTime(0, T, s / 4); n.onended = () => { for (const x of all) x.disconnect(); }; try { n.stop(T + s * 1.3 + 0.02); } catch { /* it had ended */ } };
      const r = { at: 0, gap: 0, get on() { return !!N; }, get pos() { return pos; },
        set(t, o = {}) {
          { const n = performance.now(); r.gap = Math.min(1200, n - r.at); r.at = n; } const s = S(); if (!s) return; const A = s.ctx(), c = ask(A, name, 0); if (!c.v) return; v = c.v; const D = v.b.duration, h = o.x == null ? { g: 1, pan: 0 } : s.hear(o.x, o.z, o.near || q.near || 2), G = v.g * (o.k ?? 1) * h.g, T = A.currentTime; free = false;
          if (N && !q.loop) { pos += rate * (T - was); was = T; if (t - pos > 0.45 || (t - pos < -1.6 && !back++)) cut(0.08); }
          if (!N) { if (t < 0.3) back = 0; if (G < 1e-4 || (!q.loop && (t < 0 || t > D - 0.05))) return; N = A.createBufferSource(); N.buffer = v.b; N.loop = !!q.loop; F = A.createBiquadFilter(); F.type = 'lowpass'; F.frequency.value = o.lp || 20000; g = A.createGain(); g.gain.value = 0; p = A.createStereoPanner(); p.pan.value = h.pan; N.connect(F); F.connect(g); g.connect(p); p.connect(s.out); pos = q.loop ? Math.random() * D : t; was = T; rate = 1; N.start(T, pos); RUNS.add(r); watch(); if (!q.loop && t < 0.06) g.gain.value = G; }
          if (q.loop) rate = o.rate || 1; else { const e = t - pos; rate = (o.rate || 1) * (Math.abs(e) < 0.04 ? 1 : 1 + Math.max(e < -0.35 ? -0.3 : -0.06, Math.min(0.06, e * 0.5))); } N.playbackRate.setTargetAtTime(rate, T, 0.03);   // (it keeps step with the picture; a hair faster or slower. A page too slow for its own clock drags it, and puts it back once at the most: no stutter)
          g.gain.setTargetAtTime(G, T, 0.05); p.pan.setTargetAtTime(h.pan, T, 0.06); F.frequency.setTargetAtTime(o.lp || 20000, T, 0.07);
        },
        end(s = 0.3) { RUNS.delete(r); if (!free) cut(s); }, go() { free = true; RUNS.delete(r); } }; return r;
    },
  }; return K;
}
