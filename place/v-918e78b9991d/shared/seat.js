// The first script in a game's page. It does NOTHING when the game runs alone. Inside the place (games/place opens the game in a frame of its own
// page over the room) it lets the place freeze the game, wake it, turn it down, take a small picture of it, and lets the game tell the place how it goes.
// The place's side is games/place/src/door/box.js; how a new game uses it is in games/place/README.md.
//
// A game needs one line in its own code, after it is set up:   window.SEAT?.game({ start, score, over, pause })
//   start()     go straight into play: no title, no menu (called when he has sat down; his key press counts as the gesture for sound and mouse lock)
//   score()     the number now, null before he has started        over()  true when the game is over        balls()  (if it has them) how many are left
//   pause(on)   its own pause: the place takes it off when he sits down again (every game pauses itself on blur)
//   manual      true: the game calls SEAT.ready() itself; otherwise it counts as ready a few drawn frames after this line
// SEAT.say('big', { what }) a moment the room should hear about.   SEAT.up() he wants to get up.   SEAT.frozen: nothing of this is drawn now.
(() => {
  let P = null; try { P = window.parent !== window ? window.parent.PLACE : null; } catch { return; } // (a page of another origin holds this frame: not ours)
  if (!P || !P.heard) return;
  if (P.line) try { P.line(window.frameElement, window); } catch (err) { console.warn('[seat]', err); }   // (its own lines to the others go over the house's server)
  const me = window.frameElement, tell = (type, data) => { try { P.heard(me, type, data || {}); } catch (err) { console.warn('[seat]', err); } };
  const src = document.currentScript && document.currentScript.src, wait = (ms) => new Promise((r) => setTimeout(r, ms));
  let holding = false; // (its frames wait: something is being made ready)
  let frozen = false, frames = 0, readyIn = -1, G = null, shot = null, vol = 1;

  // ---- the picture stands still: a frame asked for while frozen comes when the game wakes
  const raf = window.requestAnimationFrame.bind(window), caf = window.cancelAnimationFrame.bind(window), held = new Map(), real = new Map(); let id = 0;
  const ask = (k, fn) => real.set(k, raf((t) => { real.delete(k); if (frozen || holding) { held.set(k, fn); return; } frames++; try { fn(t); } finally { drawn(); } }));
  window.requestAnimationFrame = (fn) => { const k = ++id; if (frozen || holding) held.set(k, fn); else ask(k, fn); return k; };
  window.cancelAnimationFrame = (k) => { held.delete(k); if (real.has(k)) { caf(real.get(k)); real.delete(k); } };

  // ---- the sound: one knob for the whole game, and silence while frozen. A context the game itself had stopped stays stopped
  const AC = window.AudioContext, ctxs = new Set(), outs = new WeakMap(), stays = new WeakMap(), connect = AudioNode.prototype.connect;
  const suspend = AC.prototype.suspend, resume = AC.prototype.resume;
  window.AudioContext = window.webkitAudioContext = class extends AC {
    constructor(...a) { super(...a); ctxs.add(this); this.seatOn = true; if (frozen) suspend.call(this); }
    suspend() { this.seatOn = false; return super.suspend(); }
    resume() { this.seatOn = true; return frozen ? Promise.resolve() : super.resume(); }
    close() { ctxs.delete(this); return super.close(); }
  };
  AudioNode.prototype.connect = function (d, ...a) {
    const c = this.context;
    if (d !== c.destination || !(c instanceof AC)) return connect.call(this, d, ...a);
    const O = this.awayStay ? stays : outs; let g = O.get(c); if (!g) { g = c.createGain(); g.gain.value = vol; O.set(c, g); if (this.awayStay) window.AWAY.stay(g); connect.call(g, c.destination); }   // (awayStay: heard also when the page is hidden, shared/away.js)
    connect.call(this, g, ...a); return d;
  };
  const media = new Set(), MP = HTMLMediaElement.prototype, play = MP.play, V = Object.getOwnPropertyDescriptor(MP, 'volume'); // (the radio's stream is an <audio> of its own)
  Object.defineProperty(MP, 'volume', { configurable: true, get() { return this.seatVol ?? V.get.call(this); }, set(v) { this.seatVol = v; V.set.call(this, v * vol); } });
  MP.play = function () { media.add(this); if (this.seatVol == null) this.volume = V.get.call(this); if (frozen) { this.seatHeld = true; return Promise.resolve(); } return play.call(this); };

  const gls = new Set(), gc = HTMLCanvasElement.prototype.getContext; // (the pictures it draws with the graphics card)
  HTMLCanvasElement.prototype.getContext = function (k, ...a) { const g = gc.call(this, k, ...a); if (g && /^webgl/.test(k)) gls.add(g); return g; };

  // the shaders it has asked for and that are still being built
  const making = new Map(), W2 = window.WebGL2RenderingContext && window.WebGL2RenderingContext.prototype, link = W2 && W2.linkProgram;
  if (link) W2.linkProgram = function (p) { if (!SEAT.isReady) { if (!making.has(this)) making.set(this, new Set()); making.get(this).add(p); } return link.call(this, p); };
  async function built() { // asked, never waited on: the page goes on while the card's driver works
    const t0 = performance.now(); for (const [gl, S] of making) { const x = gl.getExtension('KHR_parallel_shader_compile'); if (x) for (const p of S) while (gl.isProgram(p) && !gl.getProgramParameter(p, x.COMPLETION_STATUS_KHR) && performance.now() - t0 < 30000) await wait(12); S.clear(); }
  }

  // ---- the keyboard: Tab is the place's (he gets up), before anything in the game sees it. Everything else is the game's
  for (const t of ['keydown', 'keyup']) window.addEventListener(t, (e) => { if (e.code !== 'Tab' || e.altKey || e.ctrlKey || e.metaKey) return; e.preventDefault(); e.stopImmediatePropagation(); if (t === 'keydown' && !e.repeat) SEAT.up('tab'); }, true);

  // getting up takes the mouse and the keyboard away, and every game answers that with its own PAUSED over the picture: said to it only once nobody sees it
  // ---- standing still, whole: its timers and its workers' words wait, as if the computer slept; for a match he left that nobody else is in (the place asks for it only where the game is such a one: Midlane takes a sleep and goes on where it was)
  let still = false; const waits = new Map(), run = (k, f, a) => { if (still) waits.set(k, () => f(...a)); else f(...a); };
  if (P.stills && P.stills(me)) {
    const T = window.setTimeout.bind(window), I = window.setInterval.bind(window); for (const [n, g] of [['setTimeout', T], ['setInterval', I]]) window[n] = (f, ms, ...a) => { if (typeof f !== 'function') return g(f, ms); const k = g(() => run(k, f, a), ms); return k; };
    for (const n of ['clearTimeout', 'clearInterval']) { const g = window[n].bind(window); window[n] = (k) => { waits.delete(k); g(k); }; }
    const WK = window.Worker, D = Object.getOwnPropertyDescriptor(WK.prototype, 'onmessage'); window.Worker = class extends WK { set onmessage(f) { D.set.call(this, f && ((e) => run(this, (q) => f.call(this, q), [e]))); } get onmessage() { return D.get.call(this); } };
  }

  let quiet = false; const hush = (e) => { if (quiet && (e.type !== 'blur' || e.target === window)) e.stopImmediatePropagation(); };
  window.addEventListener('blur', hush, true); document.addEventListener('pointerlockchange', hush, true);

  // ---- a small picture of the game, read right after it drew (at any other moment a WebGL canvas reads black)
  let cv = null;
  function drawn() {
    if (readyIn > 0 && --readyIn === 0) SEAT.ready();
    if (!shot) return; const S = shot; shot = null;
    const src = (G && G.canvas) || document.getElementById('game') || document.querySelector('canvas'); if (!src || !src.width) { S.done(null); return; }
    if (!cv) { cv = document.createElement('canvas'); } if (cv.width !== S.w || cv.height !== S.h) { cv.width = S.w; cv.height = S.h; }
    const g = cv.getContext('2d'), k = Math.min(src.width / S.w, src.height / S.h), w = S.w * k, h = S.h * k; g.imageSmoothingQuality = 'medium';
    g.drawImage(src, (src.width - w) / 2, (src.height - h) / 2, w, h, 0, 0, S.w, S.h);
    if (S.canvas) { S.done(cv); return; }
    cv.toBlob((b) => { if (!b) S.done(null); else b.arrayBuffer().then(S.done, () => S.done(null)); }, 'image/jpeg', S.q);
  }

  // how it goes, looked at five times a second: told when it changed. null: he hasn't started
  let told = '', was = null;
  function poll() {
    if (frozen || !G || !G.score) return; const n = G.score(); if (n == null) return;
    const s = { n: Math.round(n), over: !!(G.over && G.over()), balls: G.balls ? G.balls() : null }, k = JSON.stringify(s); if (k === told) return; told = k;
    if (was && s.balls != null && was.balls != null && s.balls < was.balls && s.n >= was.n) tell('big', { what: 'lost' }); if (was && s.over && !was.over) tell('big', { what: 'over' }); was = s; tell('score', s);
  }

  const on = {};
  const SEAT = window.SEAT = {
    get who() { return P.who(me); },             // { name, cast, quality: -1 (none) | 0 | 1 | 2, use, place, table: { join } ... }: who sits here, and at what
    get frozen() { return frozen; }, get frames() { return frames; }, get score() { return G && G.score ? G.score() : null; }, get held() { return G; },
    game(o) { G = o || {}; if (!G.manual) readyIn = 3; tell('here'); setInterval(poll, 200); },
    ready() { if (SEAT.isReady) return; SEAT.isReady = true; tell('ready'); }, isReady: false,
    say: (type, data) => tell(type, data),
    up: (why = 'game') => tell('up', { why }),
    on(name, fn) { (on[name] = on[name] || []).push(fn); },
    // ---- making itself ready without the room standing still. rest(ms): between two steps of its building, ms = about how long the next one takes on a middling machine; the place says when to go on
    // (between two frames of the room; a long one when nobody is moving; at once when he is sitting down to it)
    rest: (ms = 8) => (P.rest ? P.rest(me, ms) : Promise.resolve()),
    get hurry() { return !P.now || P.now(me); }, // (he is sitting there waiting: nothing extra, straight on)
    async slices(gen) { let t = performance.now(); for (;;) { const q = gen.next(); if (q.done) return q.value; if (!SEAT.hurry || performance.now() - t > 60) { await SEAT.rest(q.value || 8); t = performance.now(); } } }, // (a builder written as a generator: each yield says how long the next step is)
    // people who were made in the place (not one of the twelve): after this Mau Mau's bodies can be drawn from their ids too. false: there are none here
    made: () => (P.maker ? import(P.maker).then((m) => { m.use(); return true; }).catch((err) => { console.warn('[seat]', err); return false; }) : Promise.resolve(false)),
    holo: () => (P.holo ? import(P.holo) : Promise.reject(new Error('none'))),   // (the house's hologram, for a table where the watch may be used: mau-mau/src/cheat.js)
    built, hold(b) { holding = b; if (!b && !frozen) { const L = [...held]; held.clear(); for (const [k, fn] of L) ask(k, fn); } },
    prepare: () => import(new URL('ahead.js', src)).then((m) => m.prepare()).catch((err) => console.warn('[seat]', err)),
    shaders: (...a) => import(new URL('ahead.js', src)).then((m) => m.shaders(...a)).catch((err) => console.warn('[seat]', err)),
    ahead: (...a) => import(new URL('ahead.js', src)).then((m) => m.ahead(...a)).catch((err) => console.warn('[seat]', err)),
    // ---- what the place calls
    hush(on) { quiet = on; if (!on) window.dispatchEvent(new Event('blur')); }, // (the keys he still held are let go too)
    emit(name, data) { for (const fn of on[name] || []) try { fn(data); } catch (err) { console.error('[seat]', name, err); } },
    freeze(b) {
      if (frozen === !!b) return; frozen = !!b;
      for (const c of ctxs) if (c.state !== 'closed') { if (frozen) suspend.call(c); else if (c.seatOn) resume.call(c); }
      for (const m of media) { if (frozen) { if (!m.paused) { m.seatHeld = true; m.pause(); } } else if (m.seatHeld) { m.seatHeld = false; play.call(m).catch(() => {}); } }
      SEAT.emit(frozen ? 'freeze' : 'wake');
      if (!frozen && !holding) { const L = [...held]; held.clear(); for (const [k, fn] of L) ask(k, fn); }
    },
    still(b) { if (still === !!b) return; still = !!b; if (!still) { const L = [...waits.values()]; waits.clear(); for (const f of L) try { f(); } catch (err) { console.error('[seat]', err); } } },
    end() { for (const c of ctxs) try { AC.prototype.close.call(c); } catch { /* closed */ } for (const g of gls) try { g.getExtension('WEBGL_lose_context').loseContext(); } catch { /* none */ } gls.clear(); }, // (thrown away: the graphics card's memory is given back now, not when the browser gets round to it)
    volume(v) { vol = Math.max(0, Math.min(1, v)); for (const c of ctxs) for (const O of [outs, stays]) { const g = O.get(c); if (g) g.gain.setTargetAtTime(vol, c.currentTime, 0.03); } for (const m of media) V.set.call(m, (m.seatVol ?? 1) * vol); },
    shoot: (w, h, q) => new Promise((done) => { if (shot) { done(null); return; } shot = { w, h, q, done }; }),
  };
})();
