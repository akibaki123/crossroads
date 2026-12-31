// What the table sounds like: the event stream (and his own state) turned into sound through
// src/audio.js, without needing the picture. Why he heard nothing on 17 Dec: audio.js was unlocked on
// the first click, but nothing ever called audio.play(); this file is the caller.
//
//   const sd = createSoundDirector({ audio, me: () => seat, castOf: (seat) => cast, nSeats: () => n })
//   sd.unlock()            from a click or key (both audio.js and his own cues)
//   sd.event(ev)           every event, in order (already cut to what this screen may see)
//   sd.frame(snap, now)    every frame: his own cues (your turn, ticks), the crowd's level
//   sd.attachStadium(st)   the football behind the table (view.stadium); found by itself if not called
//   sd.setVolume(v), sd.muted
//
//   sd.voice(q)            a person's voice (the talk round, 22 Dec): q = { who, cast, kind, size, word, feeling } from the picture's own beat
//                          (view.onVoice, view/talk.js ask()), at the frame that person's mouth opens. This file picks no laugher, groaner or
//                          gasper of its own any more: it did, at its own moments, and what he heard was never who he saw (his 21 Dec 23:13).
//                          They are silent until he picks real ones on the sound page (audio.js HIS PICKS). It answers with how long until the sound's
//                          loudest moment, s, or nothing when it was not heard (the floor: one voice at a time)
//
// His own cues
// are made here on a small synth of their own, louder than everything else and unlike each other: a
// bright rising two-note bell when his turn's clock starts, a low falling hit the instant a penalty
// lands on him, a dry wooden tick in each of the last 3 seconds of any clock of his (the last one
// higher). Plain ES module; in Node (no Web Audio) every call does nothing.

// how each one puts a card down; who is a woman (her sighs and gasps are a woman's)
const STYLE = {
  zoki: { card: 'card_slap' }, mica: { card: 'card_place', f: true }, gaga: { card: 'card_flick' }, baja: { card: 'card_bang' },
  cica: { card: 'card_place', f: true }, laki: { card: 'card_flick' }, profa: { card: 'card_place' }, kum: { card: 'card_bang' },
  seka: { card: 'card_flick', f: true }, deda: { card: 'card_place' }, zile: { card: 'card_slap' }, sef: { card: 'card_slap' },
};
export const styleOf = (cast) => STYLE[cast] || STYLE.gaga;
const later = (ms, fn) => (typeof setTimeout === 'function' ? setTimeout(fn, ms) : fn());
const rnd = (a, b) => a + Math.random() * (b - a);

// ---- his own cues: a tiny synth (its own context, unlocked by the same click)
// Each cue's level (18 Dec 02:30, his 02:21 "the fucking cheering and anoying beeps and shit is much louder then music"): measured before,
// the chime peaked at -16/-17 dBFS in 100 ms and the cues as a group were the loudest thing in a round (-22.1 LUFS, the cards -28.9).
// The chime -8 dB (now about a card's level: still bright, no longer on top of everything), the hit sting -5 dB, the clock's ticks -3 dB.
// lastbell (the mpfix round, 18 Dec): POSLEDNJA KARTA's ring bell, the gain it is played at through audio.js's table bus (ZVUCI). Measured
// offline beside a card put down: at 0.54 its loudest 400 ms are -21.6 dBFS (a slap -20.5, a bang -26.5), its peak -10 (the cards' -6)
export const CUE_LEVEL = { chime: 0.4, sting: 0.56, tick: 0.7, lastbell: 0.54 };
export function createCues(opts) {
  const injected = (opts && opts.context) || null;
  let ctx = null, out = null, vol = 0.35, muted = false, sfx = 1, dst = null, belled = null;
  const C = {
    unlock() {
      try {
        if (!ctx) {
          const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
          if (!injected && !AC) return;
          ctx = injected || new AC({ latencyHint: 'interactive' });
          // a soft clipper so a cue on top of a cue never cracks
          const sh = ctx.createWaveShaper(), N = 1024, c = new Float32Array(N);
          for (let i = 0; i < N; i++) { const x = (i / (N - 1)) * 2 - 1; c[i] = 0.95 * Math.tanh(x / 0.95); }
          sh.curve = c;
          out = ctx.createGain(); out.connect(sh); sh.connect(ctx.destination); apply();
        }
        if (ctx.state === 'suspended') { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); }
      } catch { /* no sound here */ }
    },
    setVolume(v) { vol = Math.max(0, Math.min(1, v)); apply(); },
    setSfx(v) { sfx = Math.max(0, Math.min(1, v)); apply(); }, // (his own cues are sounds: ZVUCI)
    set muted(m) { muted = !!m; apply(); }, get muted() { return muted; },
    // your turn: a bright bell, A5 then E6 (a fifth up), glassy and short
    // stay: heard also with the page hidden (online: the others wait for him; shared/away.js)
    chime(at, stay = false) {
      C.calls++;
      if (!ok()) return;
      const t = T(at); lane(CUE_LEVEL.chime); if (stay && globalThis.AWAY) { if (!belled) { belled = globalThis.AWAY.stay(ctx.createGain()); belled.connect(ctx.destination); apply(); } dst.disconnect(); dst.connect(belled); }
      bell(t, 880, 0.5, 0.9);
      bell(t + 0.13, 1318.5, 0.62, 1.1);
      dst = null;
    },
    // you are hit: a low thump under a dark brass stab that sags a semitone, all over in half a second
    sting(at) {
      C.calls++;
      if (!ok()) return;
      const t = T(at); lane(CUE_LEVEL.sting);
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.3);
      env(g.gain, t, 0.95, 0.004, 0.34); o.connect(g); g.connect(dst || out); o.start(t); o.stop(t + 0.4);
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 3;
      lp.frequency.setValueAtTime(2400, t); lp.frequency.exponentialRampToValueAtTime(300, t + 0.55);
      const sg = ctx.createGain(); env(sg.gain, t, 0.5, 0.01, 0.55);
      lp.connect(sg); sg.connect(dst || out);
      for (const [f, d] of [[146.8, -8], [146.8, 8], [155.6, 0], [220, -5]]) {   // D3 twice, a sour E-flat, an A
        const s = ctx.createOscillator(); s.type = 'sawtooth'; s.detune.value = d;
        s.frequency.setValueAtTime(f, t); s.frequency.exponentialRampToValueAtTime(f * 0.944, t + 0.5);
        const sgain = ctx.createGain(); sgain.gain.value = 0.22;
        s.connect(sgain); sgain.connect(lp); s.start(t); s.stop(t + 0.62);
      }
      noise(t, 0.05, 900, 1.2, 0.5);
      dst = null;
    },
    // a dry wooden tick; the last second's is higher and a touch louder
    tick(last, at) {
      C.calls++;
      if (!ok()) return;
      const t = T(at), f = last ? 2350 : 1650; lane(CUE_LEVEL.tick);
      noise(t, 0.014, f, 5, last ? 2.2 : 1.8);
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(f, t);
      env(g.gain, t, last ? 0.8 : 0.65, 0.001, 0.05); o.connect(g); g.connect(dst || out); o.start(t); o.stop(t + 0.08);
      const o2 = ctx.createOscillator(), g2 = ctx.createGain();     // the body of the block, an octave and a fifth down
      o2.type = 'triangle'; o2.frequency.setValueAtTime(f / 3, t);
      env(g2.gain, t, last ? 0.55 : 0.45, 0.001, 0.04); o2.connect(g2); g2.connect(dst || out); o2.start(t); o2.stop(t + 0.07);
      dst = null;
    },
    calls: 0,
    get state() { return ctx ? ctx.state : 'none'; },
  };
  function apply() { for (const g of [out, belled]) if (g) g.gain.value = muted ? 0 : 0.85 * vol * sfx; }
  const ok = () => !!ctx && (injected ? ctx.state !== 'closed' : ctx.state === 'running') && !muted;
  const T = (at) => (Number.isFinite(at) ? Math.max(ctx.currentTime, at) : ctx.currentTime) + 0.005;
  function env(p, t, peak, a, dec) {
    p.setValueAtTime(0.0001, t); p.linearRampToValueAtTime(peak, t + a); p.exponentialRampToValueAtTime(0.0001, t + a + dec);
  }
  // this cue's own level: a gain into the cues' out that the cue's nodes connect to (dst)
  function lane(k) { dst = ctx.createGain(); dst.gain.value = k; dst.connect(out); }
  // one bell note: a few partials, the high ones dying first
  function bell(t, f, peak, dec) {
    const g = ctx.createGain(); g.gain.value = peak;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 7000;
    g.connect(lp); lp.connect(dst || out);
    for (const [m, a, d] of [[1, 1, 1], [2, 0.32, 0.55], [3, 0.12, 0.35], [4.16, 0.07, 0.18]]) {
      const o = ctx.createOscillator(), pg = ctx.createGain();
      o.type = 'sine'; o.frequency.value = f * m;
      env(pg.gain, t, a, 0.003, dec * d);
      o.connect(pg); pg.connect(g); o.start(t); o.stop(t + dec + 0.1);
    }
  }
  let nbuf = null;
  function noise(t, dur, f, q, peak) {
    if (!nbuf) { nbuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.25), ctx.sampleRate); const d = nbuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const s = ctx.createBufferSource(); s.buffer = nbuf;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q;
    const g = ctx.createGain(); env(g.gain, t, peak, 0.001, dur);
    s.connect(bp); bp.connect(g); g.connect(dst || out); s.start(t); s.stop(t + dur + 0.05);
  }
  return C;
}

export function createSoundDirector({ audio, me, castOf, nSeats, cueContext, stadium, online = () => false }) {   // online: others wait for him, his bell is heard with the page hidden too
  const A = audio || { play() {}, crowd() {}, stack() {}, unlock() {}, setVolume() {} };
  const cues = createCues({ context: cueContext });
  let excite = 0.15, lastNow = 0, hunt = 0, sevenStack = 0, myTurnRunning = false, lastTick = null;
  let tableHotUntil = 0, matchOff = null, hookedOn = null, lookT = 0;
  const clock = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const play = (name, o) => { let r; try { r = A.play(name, o); } catch { /* never breaks the game */ } SD.plays++; SD.last = name; return r; };
  const n = () => nSeats() || 4;
  // (22 Dec) where he sits on this screen, from the picture (table-ear.js tells audio.js); without one, round an even table
  const pan = (seat) => { const p = A.placeOf ? A.placeOf(seat) : null; if (p != null) return p; const k = ((seat - me()) % n() + n()) % n(), a = (k / n()) * Math.PI * 2; return -Math.sin(a) * 0.6; };
  const bump = (x) => { excite = Math.min(1, excite + x); };
  // a person's voice, asked for by his own beat or act: who he is and what kind, nothing chosen here. (`word`: what he says, for spoken words one day)
  const mw = (n) => (c) => n + (styleOf(c).f ? '_f' : '_m'), VOICES = { laugh: (c) => 'laugh_' + c, groan: (c) => 'groan_' + c, whine: (c) => 'groan_' + c, gasp: () => 'gasp', hiccup: mw('hiccup'), sneeze: mw('sneeze'), sniff: mw('sniff'), throat: mw('throat'), sleep: () => 'sleep' };
  function voice(q) {
    const f = q && VOICES[q.kind]; SD.voices++; if (!f) return;   // (a word, a shout, a cheer: no recording of one)
    if (q.kind === 'laugh' && q.size >= 3) tableHotUntil = clock() + 4000;
    return play(f(q.cast), { gain: q.kind === 'laugh' || q.kind === 'groan' || q.kind === 'whine' || q.kind === 'gasp' ? 0.45 + 0.13 * Math.min(4, q.size || 1) : 1, pan: pan(q.who), who: q.cast, seat: q.who, size: q.size || 1 });
  }
  // how loud the place gets for a disaster this big (the stands, never a person)
  function disaster(size) {
    const tier = size >= 15 ? 4 : size >= 9 ? 3 : size >= 5 ? 2 : 1;
    if (tier >= 3) tableHotUntil = clock() + (tier >= 4 ? 6000 : 4000);
    if (tier >= 4) later(150, () => play('crowd_roar', { gain: 0.9 }));
    bump(0.08 * tier);
  }

  // ---- the football behind the table (stadium.onMatch); quieter while the table is having its moment
  function onMatch(ev) {
    if (!ev) return;
    const quiet = clock() < tableHotUntil ? 0.45 : 1;
    const side = ev.team === 0 ? -0.4 : 0.4;   // home one way, away the other (a guess: the bowl turns with the seats)
    switch (ev.type) {
      case 'goal':
        play('goal', { gain: quiet, pan: side });
        // (in the room the football is a TV: no airhorn and flare from a stadium, a neighbour's cheer through the wall instead)
        if (quiet === 1 && !A.roomOn) { later(700, () => play('airhorn', { gain: 0.8, pan: side * 0.6 })); later(1100, () => play('flare', { gain: 0.5, pan: side })); }
        else if (quiet === 1) later(900, () => play('crowd_clap', { gain: 0.5, pan: -side * 0.6 }));
        bump(0.35 * quiet);
        break;
      case 'nearmiss': play('miss', { gain: quiet, pan: side * 0.5 }); bump(0.12 * quiet); break;
      case 'save': bump(0.06 * quiet); break;
      case 'whistle': play('whistle', { gain: (A.roomOn ? 0.6 : 1) * quiet }); break;   // (the kick-off has its own: { why: 'kickoff' })
      case 'kick': play('kick', { gain: (ev.k || 1) * quiet }); break;
      default: break;
    }
  }
  function attachStadium(st) {
    try {
      if (matchOff || !st || typeof st.onMatch !== 'function') return false;
      const off = st.onMatch(onMatch);
      matchOff = typeof off === 'function' ? off : () => {}; hookedOn = st;
      return true;
    } catch { return false; }
  }
  if (stadium) attachStadium(stadium);
  // whose voices are needed: only theirs are fetched (twelve people's would be megabytes nobody hears)
  function folk() { if (!A.people) return; try { const l = []; for (let i = 0; i < nSeats(); i++) { const c = castOf(i); if (c) l.push(c); } if (l.length) A.people(l); } catch { /* no table yet */ } }

  const SD = {
    plays: 0, voices: 0, cues, voice,
    unlock() { folk(); try { A.unlock(); } catch { /* */ } cues.unlock(); },
    setVolume(v) { try { A.setVolume(v); } catch { /* */ } cues.setVolume(v); },
    setSfx(v) { try { A.setSfx && A.setSfx(v); } catch { /* */ } cues.setSfx(v); },
    setMusic(v) { try { A.setMusic && A.setMusic(v); } catch { /* */ } },
    setPeople(v) { try { A.setPeople && A.setPeople(v); } catch { /* */ } },
    get muted() { return !!A.muted; },
    set muted(m) { try { A.muted = !!m; } catch { /* */ } cues.muted = !!m; },
    attachStadium, onMatch,
    get matchHooked() { return !!matchOff; },
    event(ev) {
      const m = me();
      switch (ev.type) {
        // (22 Dec) the cards themselves (the cut, the deal, a play, a draw) are heard when they are seen: table-ear.js does it while there is a picture (A.eyes)
        case 'cut': if (!A.eyes) play('cut', { pan: pan(ev.seat) }); break;
        case 'dealt': if (!A.eyes) play('deal', { gain: 0.6, pitch: 0.95 + Math.random() * 0.1, pan: pan(ev.seat) }); break;
        case 'newround': case 'reshuffle': play('shuffle'); break;
        case 'play': {
          const st = styleOf(castOf(ev.seat));
          if (!A.eyes) play(ev.jump ? 'card_slap' : st.card, { gain: ev.jump ? 1.1 : 0.9, pan: pan(ev.seat) });
          if (!A.eyes && ev.cards.length > 1) later(80, () => play(st.card, { gain: 0.7, pan: pan(ev.seat) }));
          if (ev.jump) { bump(0.12); play('crowd_ooh', { gain: 0.5 }); }
          break;
        }
        case 'bounce': if (!A.eyes) play('card_bounce', { pan: pan(ev.seat) }); disaster(1); break;
        case 'draw': {
          const shown = ev.shown;
          if (!A.eyes) for (let i = 0; i < Math.max(1, ev.cards.length); i++) later(i * 70, () => play(shown ? 'card_flip' : 'card_draw', { gain: 0.8, pan: pan(ev.seat) }));
          if (ev.kind === 'diamonds') { hunt += ev.cards.length; if (hunt >= 4) { for (let i = 0; i < ev.cards.length; i++) later(i * 140, () => play('crowd_clap', { gain: Math.min(1.2, 0.4 + hunt * 0.05) })); bump(0.04 * ev.cards.length); } }
          if (ev.kind === 'seven' && sevenStack) { A.stack && A.stack(0); if (sevenStack >= 2) play('crowd_roar', { gain: 0.6 + 0.1 * sevenStack }); sevenStack = 0; }
          if (ev.why === 'caught') disaster(5);
          break;
        }
        case 'putback': play('card_place', { gain: 0.6 }); break;
        case 'debt': {
          if (ev.kind === 'seven') {
            sevenStack = ev.stack; try { A.stack(ev.stack); } catch { /* */ } bump(0.06 * ev.stack);
            if (ev.stack >= 2) play('crowd_ooh', { gain: Math.min(0.9, 0.25 + 0.12 * ev.stack) });   // the stands' "oooo" climbs with the stack
          } else { try { A.stack(0); } catch { /* */ } sevenStack = 0; }
          if (ev.kind === 'diamonds') hunt = 0;
          if (ev.left && ev.left[m] != null) { play('table_bang', { gain: 1.3, pitch: 0.8 }); play('card_slap', { gain: 0.9, pitch: 0.85 }); } // you are hit: a fist and a card on the table right in front of him (the synth sting was trash: his grades, 21 Dec)
          break;
        }
        case 'paid':
          if (ev.kind === 'diamonds' && ev.eaten >= 5) play('crowd_groan', { gain: 0.7 + Math.min(0.5, ev.eaten * 0.02) });
          if (ev.eaten >= 3) disaster(ev.eaten);
          if (ev.kind === 'diamonds') hunt = 0;
          break;
        case 'reverse': play('crowd_ooh', { gain: 0.45 }); break;
        case 'suit': play('card_flip', { gain: 0.5, pitch: 1.2 }); break;
        case 'lastcard': { for (const ms of [0, 150]) later(ms, () => play('table_slap', { gain: 1.1, pitch: 1.35, pan: pan(ev.seat) })); } bump(0.1); break;   // (21 Dec: he knocks twice on the table, as people do; the bell was trash)
        case 'accuse':
          play('table_slap', { gain: 0.8, pan: pan(ev.by) });
          break;
        case 'acesteal': if (ev.wins) disaster(15); else play('crowd_ooh', { gain: 0.7 }); break;
        case 'taunt': {
          // a clap is hands, not a voice: heard from the one clapping (slow when it is ironic). A laugh, an insult and a sign are heard as their beats are
          // (his own laugh, the key: on his screen he has no body to laugh it, so it is heard here; everyone else's comes with the body)
          if (ev.kind === 'laugh' && ev.by === m) voice({ who: m, cast: castOf(m), kind: 'laugh', size: 2 });
          if (ev.kind === 'clap') play(ev.ironic === true ? 'slow_clap' : 'clap_lively', { gain: ev.ironic === true ? 0.9 : 0.8, pan: pan(ev.by) });
          break;
        }
        case 'say': break;                 // (a typed line: its beat asks for its voice)
        case 'win':
          try { A.stack(0); } catch { /* */ }
          play('final_whistle'); bump(0.6); tableHotUntil = clock() + 8000;
          later(900, () => play('airhorn')); later(1000, () => play('crowd_roar', { gain: 0.8 }));
          for (let i = 0; i < 4; i++) later(1300 + i * 650, () => play('firework', { pitch: 0.9 + Math.random() * 0.2 }));
          break;
        default: break;
      }
    },
    // the view may call this when it shows a speech bubble: silent now (no made-up voices)
    say() {},
    // his turn begins: the bell. By itself, without a picture, when nobody sees the page (main.js netTick)
    turn(snap) {
      const m = me(), S = snap && snap.seats && snap.seats[m]; if (!S) return;
      const running = snap.phase === 'play' && snap.winner < 0 && snap.turn === m && snap.turnDeadline != null && !(S.owes && S.owes.active);
      if (running && !myTurnRunning) cues.chime(undefined, online());
      myTurnRunning = running;
    },
    frame(snap, now) {
      // the football: hook on by itself once the picture has a stadium (main.js may call attachStadium instead)
      if (--lookT <= 0) {
        lookT = 30; folk();
        try {
          const mm = globalThis.__mm, v = mm && typeof mm.view === 'function' ? mm.view() : null;
          // (the room round: the place can change under the director, the football then comes from another face: hook onto the new one)
          if (v && v.stadium && v.stadium !== hookedOn) { if (matchOff) { try { matchOff(); } catch { /* */ } matchOff = null; } attachStadium(v.stadium); }
        } catch { /* */ }
      }
      if (!snap) return;
      const dt = Math.max(0, Math.min(0.2, now - lastNow)); lastNow = now;
      excite += (0.15 - excite) * Math.min(1, dt * 0.35);
      try { A.crowd(Math.max(0.05, Math.min(1, excite + 0.04 * sevenStack))); } catch { /* */ }
      // his own clocks
      const m = me(), S = snap.seats && snap.seats[m];
      if (!S) return;
      let dl = null;
      if (S.owes && S.owes.active && S.owes.deadline != null) dl = S.owes.deadline;
      else if (snap.openAce && snap.openAce.seat === m && snap.openAce.deadline != null) dl = snap.openAce.deadline;
      else if (snap.pickingSuit === m && snap.pickDeadline != null) dl = snap.pickDeadline;
      else if (snap.phase === 'play' && snap.turn === m && snap.turnDeadline != null && snap.winner < 0) dl = snap.turnDeadline;
      else if (snap.phase === 'cut' && snap.cutter === m && snap.cutDeadline != null) dl = snap.cutDeadline;
      SD.turn(snap);
      if (dl != null) {
        const left = dl - now, sec = Math.ceil(left);
        if (left > 0 && sec <= 3 && (!lastTick || lastTick.dl !== dl || lastTick.sec !== sec)) { cues.tick(sec === 1); lastTick = { dl, sec }; }
      } else lastTick = null;
    },
  };
  return SD;
}
