// WHAT IS HEARD WHILE NOBODY SEES THE PAGE (his 30 Dec 22:01: "making sounds that make sense stay but which dont they get faded"; 21:5x: "continues to go for 3 sec ... then over next second or two it fades to nothing").
// The first script of every page, before shared/seat.js. Another window beside it, the page still in sight: nothing changes, it is drawn and every sound is right. The page HIDDEN (another tab, a window right over it, minimised): no frames come, so what the
// picture drives sticks or loses its other half. That goes on for HOLD s and then down to nothing over FADE s; in sight again it comes up in BACK s. The game, the house and the line run on as ever.
// - Without a word from the page ALL of an AudioContext goes that way: one gain before its way out, the ramp put on the audio clock at once, so slow timers don't matter.
// - What comes out right without frames stays: an <audio> or <video> that plays by itself is never touched; in a context a page says so: AWAY.stay(node), this node's way to ctx.destination is not dimmed; or AWAY.dim(ctx) gives the gain itself,
//   and the page puts it between what sticks and the rest (then nothing else of that context is dimmed). Radios, Mau Mau's bell for his turn, tunes with a timer of their own.
// - A game that pauses itself when it loses the keyboard stops its sound at once (ctx.suspend()): that too is let go down first. `data-hold` on the script tag: the same for a gain put to 0 in that moment (Midlane, whose file isn't ours).
(() => {
  if (typeof AudioContext === 'undefined' || window.AWAY) return;
  const HOLD = 3, FADE = 2, BACK = 0.5, now = () => performance.now() / 1000, tag = document.currentScript, keep = !!(tag && tag.dataset && 'hold' in tag.dataset);
  // one reason to be quiet: gone since `at`, or back since `back` from a loudness of `from`. (squared: to the ear an even way down)
  class Gone {
    constructor() { this.on = false; this.at = this.back = -99; this.from = 1; }
    level(t = now()) { const up = Math.min(1, this.from + (1 - this.from) * Math.max(0, t - this.back) / BACK); return this.on ? up * Math.min(1, Math.max(0, (this.at + HOLD + FADE - t) / FADE)) ** 2 : up; }
    through(t = now()) { return this.on && t >= this.at + HOLD + FADE; }
    set(on, t = now()) { if (on === this.on) return; if (on) { this.on = true; this.at = Math.max(t, this.back); } else { this.from = this.level(t); this.back = t; this.on = false; } }
    get marks() { const L = [this.back + BACK]; if (this.on) for (let i = 0; i <= 10; i++) L.push(this.at + HOLD + FADE * i / 10); return L; }
  }
  const page = new Gone(), CTX = new Map(), free = new WeakSet(); if (document.hidden) page.set(true);   // CTX: context -> { g: its gain, pause: the page has stopped it, placed: the page put the gain where it wants it }
  const AC = window.AudioContext, NP = AudioNode.prototype, connect = NP.connect, disconnect = NP.disconnect, suspend = AC.prototype.suspend, resume = AC.prototype.resume;
  function plan(c) {
    const X = CTX.get(c); if (!X) return; const g = X.g.gain, T = c.currentTime, t = now(), at = (q) => Math.min(page.level(q), X.pause.level(q));
    g.cancelScheduledValues(T); g.setValueAtTime(at(t), T); for (const p of [...page.marks, ...X.pause.marks].filter((p) => p > t).sort((a, b) => a - b)) g.linearRampToValueAtTime(at(p), T + p - t);
  }
  function of(c, placed) {
    let X = CTX.get(c); if (X) return X; X = { g: c.createGain(), pause: new Gone(), placed, late: 0 }; CTX.set(c, X); if (!placed) connect.call(X.g, c.destination); plan(c);
    c.addEventListener('statechange', () => { if (c.state === 'closed') CTX.delete(c); else if (c.state === 'running') plan(c); }); return X;   // (stopped, its clock stands: running again it is put to now)
  }
  const ours = (n, d) => !!d && n.context instanceof AC && d === n.context.destination && !free.has(n) && !(CTX.get(n.context) || {}).placed;
  NP.connect = function (d, ...a) { if (!ours(this, d)) return connect.call(this, d, ...a); connect.call(this, of(this.context).g, ...a); return d; };
  NP.disconnect = function (d, ...a) { return ours(this, d) && CTX.has(this.context) ? disconnect.call(this, CTX.get(this.context).g, ...a) : disconnect.call(this, d, ...a); };

  // ---- a sound stopped by the page's own answer to the blur. `soon`: the browser is telling it just now; whether the whole window lost the keyboard or only one of our frames is known a moment later
  let soon = 0; const zero = new Map(), wants = new Set(); let put = null, back0 = 0;
  const rid = (c) => { const X = CTX.get(c); wants.delete(c); if (X) { clearTimeout(X.late); suspend.call(c).catch(() => {}); } };
  const lower = (c) => { const X = CTX.get(c); if (!X || X.pause.on) return; X.pause.set(true); plan(c); X.late = setTimeout(() => { if (wants.has(c)) rid(c); }, (HOLD + FADE) * 1000 + 60); };
  AC.prototype.suspend = function () { if (this.state !== 'running' || !CTX.has(this) || CTX.get(this).placed || !(soon || (page.on && !page.through()))) return suspend.call(this); wants.add(this); if (!soon) lower(this); return Promise.resolve(); };
  AC.prototype.resume = function () { const X = CTX.get(this); if (wants.delete(this)) clearTimeout(X.late); if (X && X.pause.on) { X.pause.set(false); plan(this); } return resume.call(this); };
  const zeros = () => { clearTimeout(back0); for (const [p, v] of zero) put(p, v); zero.clear(); };
  if (keep) {
    const D = Object.getOwnPropertyDescriptor(AudioParam.prototype, 'value'); put = (p, v) => D.set.call(p, v);
    Object.defineProperty(AudioParam.prototype, 'value', { ...D, set(v) { if (v === 0 && soon) { zero.set(this, v); return; } if (zero.delete(this) && !zero.size) { clearTimeout(back0); for (const [c, X] of CTX) { X.pause.set(false); plan(c); } } else if (!zero.size) for (const [c, X] of CTX) if (X.zeroed) { X.zeroed = false; X.pause.set(false); plan(c); } D.set.call(this, v); } });
  }
  const focused = () => { let w = window; try { while (w.parent !== w && w.parent.document) w = w.parent; } catch { /* the page round it is somebody else's */ } return !w.document.hidden && w.document.hasFocus(); };
  function told(e) {
    if (e.target !== window && e.target !== document) return; if (e.type === 'visibilitychange' && page.on !== document.hidden) { page.set(document.hidden); for (const c of CTX.keys()) plan(c); } if ((e.type === 'visibilitychange' && !document.hidden) || (e.type === 'pointerlockchange' && document.pointerLockElement)) return; soon++;
    setTimeout(() => {
      if (--soon) return; const gone = !focused(); for (const c of [...wants]) if (gone) lower(c); else rid(c);
      if (zero.size) { if (!gone) zeros(); else if (![...CTX.values()].some((X) => X.pause.on)) { for (const [c, X] of CTX) { X.zeroed = true; X.pause.set(true); plan(c); } back0 = setTimeout(zeros, (HOLD + FADE) * 1000 + 60); } }
    }, e.type === 'pointerlockchange' ? 80 : 0);   // (the mouse is taken from it a moment before it hears of the window)
  }
  window.addEventListener('blur', told, true); for (const n of ['visibilitychange', 'pointerlockchange']) document.addEventListener(n, told, true);
  window.AWAY = { get hidden() { return page.on; }, get silent() { return page.through(); }, get left() { return page.on ? Math.max(0, page.at + HOLD + FADE - now()) : 0; }, stay(n) { free.add(n); n.awayStay = true; return n; }, dim(c) { let X = CTX.get(c); if (X && !X.placed) { X.g.gain.cancelScheduledValues(0); X.g.gain.value = 1; X.g = c.createGain(); X.placed = true; plan(c); } return (X || of(c, true)).g; },   // (its way out stood already: that one is left open)
    HOLD, FADE, BACK };
})();
