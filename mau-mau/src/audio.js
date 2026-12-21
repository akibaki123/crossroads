// All the sound of Mau Mau: real recordings (CC0, listed in ./sound/CREDITS.md) played through the
// Web Audio API, and a little synth only where nothing real is imitated (the 7s tension tone).
//
//   const audio = createAudio();
//   audio.unlock();                          // from the first click or key press
//   audio.play(name, { gain = 1, pitch = 1, pan = 0 });
//   audio.crowd(excitement 0..1);            // the stadium under the table (below 0 or null fades it out)
//   audio.stack(n);                          // a tense rising tone while 7s stack; 0 stops it
//   audio.setVolume(v);                      // 0..1, the master knob
//   audio.muted                              // readable and settable
//
// The files are fetched after unlock(), a few at a time, table sounds first. A sound whose file has
// not arrived (or failed) is simply not heard; before unlock(), and anywhere there is no Web Audio
// (Node), every call does nothing and never throws. His 16 Dec words on the last game: "sounds are a
// bit too loud": the master starts at 0.35, the crowd sits well under the table, and a compressor plus
// a soft clipper after the knob means a pile-up of sounds cannot clip.
//
// Every sound name in LINES-AUDIO.md works. With no synthesised voices any more: `say` (the mumble
// under a speech bubble) is silent on purpose, and the six laugh types play real laughs (the director
// asks for each character's own laugh, `laugh_<cast>`). Extra names beyond the list: laugh_<cast>,
// laugh_group, clap, clap_lively, sigh_m, sigh_f, gasp_m, gasp_f, tsk, table_ooh, table_groan.
//
// createAudio({ context, base, onError }): the check renders offline with its own context; `base`
// is the folder URL of the sound files (default: ./sound/ next to this file).

import { gimSynth } from './gimmick-sound.js';
import { createRoomSound } from './room-sound.js';

const START_VOLUME = 0.35;

// how many takes each sound has: <name>_<i>.mp3 in ./sound/ (written by test/sound-prep.py)
const FILES = {
  card_place: 4, card_flick: 4, deal: 4, card_draw: 4, card_flip: 4, card_slap: 4, card_bang: 4, cut: 1, shuffle: 1,
  table_slap: 4, table_bang: 4, clap: 4, clap_lively: 2, crowd_clap: 4,
  laugh_zoki: 2, laugh_gaga: 2, laugh_baja: 3, laugh_laki: 2, laugh_profa: 3, laugh_kum: 3, laugh_deda: 3, laugh_zile: 2,
  laugh_sef: 3, laugh_mica: 3, laugh_cica: 4, laugh_seka: 3, laugh_group: 4,
  groan: 3, sigh_m: 2, sigh_f: 3, gasp_m: 2, gasp_f: 2, tsk: 1, gasp: 1, table_ooh: 1, table_groan: 1,
  whistle: 2, final_whistle: 1, airhorn: 1, firework: 3, flare: 1, crowd_roar: 3, crowd_ooh: 5, crowd_groan: 5,
  // his picks of 21 Dec 23:38 (real recordings in place of the made ones he called trash)
  pour: 1, gulp: 1, glass_down: 1, bottle_down: 1, bottle_burst: 1, throw: 1, lighter_on: 1, cough: 2, crunch: 2, coin_flip: 1, coin_land: 1, shutter: 1, tune: 2, pass_out: 1, wall_knock: 1,
};
// the crowd's loops: [loopStart, loopEnd] in seconds (the files carry their own continuation round the ends)
const LOOPS = { bed_murmur: [0.25, 30.75], bed_match: [0.25, 18.95], bed_hot: [0.25, 18.35] };
// the order the files are fetched in: what is heard first comes first
const ORDER = ['card_place', 'card_flick', 'card_slap', 'card_bang', 'card_draw', 'deal', 'cut', 'shuffle', 'bed_murmur', 'bed_match',
  'card_flip', 'table_slap', 'table_bang', 'laugh_', 'groan', 'sigh_', 'gasp', 'tsk', 'table_', 'clap', 'whistle', 'crowd_', 'bed_hot', ''];

// names that play another name's takes (the laugh types pool the characters who laugh that way)
const POOL = {
  laugh_cackle: ['laugh_mica', 'laugh_zile'], laugh_wheeze: ['laugh_baja', 'laugh_deda'], laugh_giggle: ['laugh_cica', 'laugh_laki'],
  laugh_belly: ['laugh_kum', 'laugh_gaga', 'laugh_sef'], laugh_snort: ['laugh_zoki', 'laugh_profa'], laugh_deadpan: ['laugh_seka'],
  card_bounce: ['card_draw'],
};
// per sound: level (measured offline, see media/review/SOUND-LOG.md), bus, how much of the asked pitch
// it takes (voices barely move: a real voice sped up sounds like a toy), the wobble on pitch and gain
// on each play, and how many of it may ring at once
const CARD = { bus: 'table', pk: 1, pw: 0.05, gw: 0.15, poly: 6 };
const VOICE = { bus: 'voice', pk: 0.25, pw: 0.025, gw: 0.1, poly: 1 };
const CROWD = { bus: 'crowd', pk: 0.4, pw: 0.04, gw: 0.12, poly: 2 };
const SPEC = {
  card_place: { ...CARD, lvl: 0.78 }, card_flick: { ...CARD, lvl: 0.7 }, card_slap: { ...CARD, lvl: 0.78 }, card_bang: { ...CARD, lvl: 0.8 },
  card_draw: { ...CARD, lvl: 0.6 }, card_flip: { ...CARD, lvl: 0.55 }, deal: { ...CARD, lvl: 0.65 }, card_bounce: { ...CARD, lvl: 0.6 },
  cut: { ...CARD, lvl: 0.7, poly: 1 }, shuffle: { ...CARD, lvl: 0.65, poly: 1, pw: 0.02 },
  table_slap: { ...CARD, lvl: 0.55, poly: 6 }, table_bang: { ...CARD, lvl: 0.6, poly: 3 },
  clap: { ...CARD, lvl: 0.42, poly: 4 }, clap_lively: { ...CARD, lvl: 0.4, poly: 1, pw: 0.02 },
  laugh: { ...VOICE, lvl: 0.62 }, laugh_group: { ...VOICE, lvl: 0.45, poly: 2 },
  groan: { ...VOICE, lvl: 0.55 }, sigh_m: { ...VOICE, lvl: 0.5 }, sigh_f: { ...VOICE, lvl: 0.5 }, gasp_m: { ...VOICE, lvl: 0.5 },
  gasp_f: { ...VOICE, lvl: 0.5 }, tsk: { ...VOICE, lvl: 0.35, poly: 2 }, gasp: { ...VOICE, lvl: 0.5, poly: 2 },
  table_ooh: { ...VOICE, lvl: 0.45, poly: 1 }, table_groan: { ...VOICE, lvl: 0.45, poly: 1 },
  whistle: { ...CROWD, lvl: 0.32, pk: 0.2, pw: 0.01 }, final_whistle: { ...CROWD, lvl: 0.34, pk: 0.2, pw: 0.01, poly: 1 },
  airhorn: { ...CROWD, lvl: 0.22, pk: 0.3, pw: 0.015, poly: 1 }, firework: { ...CROWD, lvl: 0.3, poly: 4 }, flare: { ...CROWD, lvl: 0.22, poly: 2 },
  crowd_roar: { ...CROWD, lvl: 0.62 }, crowd_ooh: { ...CROWD, lvl: 0.55 }, crowd_groan: { ...CROWD, lvl: 0.55 }, crowd_clap: { ...CROWD, lvl: 0.4, poly: 4 },
};
Object.assign(SPEC, {   // (levels: each cut's loudest 100 ms measured beside a card slapped, -16 dB; the small things sit under a card)
  pour: { ...CARD, lvl: 0.42, poly: 1, pw: 0 }, gulp: { ...CARD, lvl: 0.45, poly: 1, pw: 0.02 }, glass_down: { ...CARD, lvl: 0.5, poly: 3 }, bottle_down: { ...CARD, lvl: 0.55, poly: 3 },
  bottle_burst: { ...CARD, lvl: 1, poly: 2 }, throw: { ...CARD, lvl: 0.45, poly: 2 }, lighter_on: { ...CARD, lvl: 0.65, poly: 2 }, cough: { ...CARD, lvl: 0.55, poly: 2, pw: 0.03 },
  crunch: { ...CARD, lvl: 0.9, poly: 2 }, coin_flip: { ...CARD, lvl: 0.45, poly: 2 }, coin_land: { ...CARD, lvl: 0.45, poly: 2 }, shutter: { ...CARD, lvl: 0.45, poly: 2, pw: 0 },
  tune: { ...CARD, lvl: 0.3, poly: 1, pw: 0 }, pass_out: { ...CARD, lvl: 0.95, poly: 2, pw: 0 }, wall_knock: { ...CARD, lvl: 0.6, poly: 1, pw: 0 },
});
// the props' old made sounds that now have one recording each: whoever asks for the old name gets the new sound (the ones with several meanings,
// a glass or a bottle put down, a drink or a pour, are asked for by their own names where they happen)
const REAL_FOR = { gl_splash: 'bottle_burst', gl_lighter: 'lighter_on', gl_cough: 'cough', gl_crunch: 'crunch', gl_shutter: 'shutter', gl_static: 'tune' };
const specOf = (name) => SPEC[name] || (name.startsWith('laugh_') ? SPEC.laugh : null);
// the made sounds that measured louder than a card (18 Dec, loudest 100 ms at volume 0.6; a card played is -20 to -22): the radio's
// tuning hiss -22.7 (it should not be louder than the music it finds), the burp -18.4; the rest sit at or under a card and stay
const GIM_TRIM = { gl_static: 0.6, gl_burp: 0.7 };
// buses (before the master): the table up front, voices beside it, the stadium's one-shots behind.
// Re-mixed 18 Dec 02:30 (his 02:21 "the fucking cheering and anoying beeps and shit is much louder then music ... do something sensible
// with sound levels of everything"). Measured before (test/sound-render.mjs, a busy 30 s round, volume 0.6, LUFS): his cues -22.1, voices
// -24.3, stadium one-shots -26.8, cards -28.9, beds -33.1: the cards, the game itself, were the quietest group. Now the cards are the
// anchor (unchanged), voices -2.7 dB, the stadium's one-shots -6 dB (airhorn, fireworks and flares -2.7 dB more), the beds -2.3 dB, his
// cues cut in sound-director.js. Numbers after: media/review/SOUND-LOG.md.
const BUS = { table: 1.0, voice: 0.55, crowd: 0.25 };
const BED_LEVEL = 0.17;   // the loops' bus
// the place's sound (the room round): the stadium plays the football round the table; in the room the same recordings are the derby on the TV
// (the match bed and the roars through a small speaker's band, much lower, never the crowd's cheering bed), and the room adds its own sound
// (room-sound.js: the clock, the street, the neighbour's knock). `bed` = the murmur, match and hot loops' levels; the crowd's one-shots (roar, ooh,
// groan, clap) pass a band (hp..lp) and this gain.
const PLACE_SOUND = {
  stadion: { bed: [1, 1, 1], toneMax: 1e9, hp: 10, lp: 22000, crowd: 1, room: false },
  soba: { bed: [0.1, 0.42, 0.14], toneMax: 2600, hp: 320, lp: 3400, crowd: 0.7, room: true },
};
// while the table radio plays a station (his 02:21 "nobody wanna enjoy these stupid sounds when music is on"): the stadium's one-shots
// -8 dB, the beds -10 dB, the voices -3 dB; the cards stay as they are (they are the game)
const DUCK = { crowd: 0.4, voice: 0.7, table: 1, bed: 0.32 };
const DUCK_IN = 0.35, DUCK_OUT = 0.9;   // time constants (s): down fast when the music starts, back slowly when it stops
// the table radio's bus at its loudest step. It was 0.07, "at the calm crowd's level": about 20 dB under the cards, which is what he heard
// (02:21). Now the music sits with the cards: a station mastered like Serbian FM (about -10 LUFS, assumed: no station can be measured from the
// build workspace), less about 1 dB for the band below, at the radio's default step (3 of 6, radio.js VOL_K 0.44) and volume 0.6, comes out at
// about -24 LUFS, the cards' level; the loudest step at about -17 LUFS (loud), the quietest about -29
const RADIO_LEVEL = 0.85;
// the radio's band: a table radio, not a phone speaker (it was 420 Hz to 3.3 kHz, too thin to enjoy music on)
const RADIO_HP = 150, RADIO_LP = 7500;

import { radioTrip, applyRadioTrip, dreamLoop, tripShot } from './trip-sound.js';   // (the drunk-high round)
// His grades on the sound check page (21 Dec 22:40-23:08, every sound rated one by one; test/sound-rate.html): what he called trash is not
// played at all until something better is in. Kept: the cards, the shuffle, the cut, the deal, the hand and fist on the table, the turn chime, the
// ticks, the sevens' tone, the živeli clink, the phone's buzz, the heartbeat, the flatline, the siren. A name comes off this list when its new
// sound passes his ear. createAudio({ all: true }) plays everything (the page he grades on).
export const SOUND_OFF = {
  play: ['laugh_*', 'groan', 'sigh_*', 'gasp', 'gasp_*', 'tsk', 'table_ooh', 'table_groan', 'clap', 'clap_lively', 'slow_clap', 'crowd_*', 'whistle', 'final_whistle', 'airhorn',
    'firework', 'flare', 'gl_lastbell', 'gl_glug', 'gl_burp', 'gl_clunk', 'gl_whoosh', 'gl_splash', 'gl_inhale', 'gl_exhale', 'gl_cough', 'gl_lighter', 'gl_lighter_off', 'gl_tick',
    'gl_flick', 'gl_spin', 'gl_whirr', 'gl_ring', 'gl_clack', 'gl_rattle', 'gl_shutter', 'gl_static'],
  trip: ['thud', 'whoomp', 'sweep', 'breath'],
  beds: true,    // the stadium's loops, and in the room the crowd on the TV
  room: true,    // the room's clock, street, car and knock
};
export const isOff = (name, list = SOUND_OFF.play) => list.some((k) => (k.endsWith('*') ? name.startsWith(k.slice(0, -1)) : k === name));
export function createAudio(opts) {
  const ALL = !!(opts && opts.all);
  const injected = (opts && opts.context) || null;
  const onError = (opts && opts.onError) || null;      // the check listens here; the page never does
  let base = (opts && opts.base) || null;
  let placeId = 'stadion', roomSnd = null, crowdHP = null, crowdLP = null;   // the place's sound
  let ctx = null, master = null, buses = null, bedBus = null, bedTone = null, sfxOut = null, musicOut = null, sfxLevel = 1, musicLevel = 1;
  let radioGain = null, radioVol = null, radioLP = null, radioHP = null, radioWant = 1, radioOn = false, ducks = null, bedDuck = null;   // the table radio's bus (his 18 Dec 00:04, 00:28): built when a stream is first routed; radioVol is its own volume buttons
  let volume = START_VOLUME, isMuted = false;
  let mixLP = null, musicTrip = null, sfxSend = null, sfxEchoFb = null, crowdTLP = null, crowdTrip = null, tripOut = null, radioT = null, tripWant = null, dreamOn = false;   // (the drunk-high round: setTrip, trip)
  let wantCrowd = null;          // the excitement last asked for, or null for none
  let wantStack = 0;             // the stack height last asked for
  let bed = null, stackNodes = null;
  const buffers = {};            // file name -> AudioBuffer (once loaded)
  const startAt = {};            // file name -> seconds of the decoder's lead-in to skip
  const failed = new Set();
  const turn = {};               // name -> next take (round robin, shuffled)
  const ringing = {};            // name -> [end times]
  let loadStarted = false, loadedCount = 0, total = 0;
  let resolveLoaded = null;
  const whenLoaded = new Promise((r) => { resolveLoaded = r; });

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rnd = (a, b) => a + Math.random() * (b - a);
  const live = () => !!ctx && (injected ? ctx.state !== 'closed' : ctx.state === 'running');

  // ---------------------------------------------------------------- set-up
  function unlock() {
    try {
      if (!ctx) {
        let AC = null;
        if (!injected) {
          AC = typeof globalThis !== 'undefined' ? (globalThis.AudioContext || globalThis.webkitAudioContext) : null;
          if (!AC) return;
        }
        ctx = injected || new AC({ latencyHint: 'interactive' });
        build();
        load();
      }
      if (ctx.state === 'suspended' && ctx.resume) {
        const p = ctx.resume();
        if (p && p.catch) p.catch(() => {});
      }
      applyCrowd();
      applyStack();
    } catch (e) { if (onError) onError(e); }
  }

  function softClipCurve() {
    const N = 2048, c = new Float32Array(N);
    for (let i = 0; i < N; i++) { const x = (i / (N - 1)) * 2 - 1; c[i] = 0.95 * Math.tanh(x / 0.95); }
    return c;
  }

  function build() {
    master = ctx.createGain();
    master.gain.value = isMuted ? 0 : volume;
    // a compressor that only catches pile-ups, then a soft clipper that can never pass 0.95
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -10; comp.knee.value = 6; comp.ratio.value = 8; comp.attack.value = 0.002; comp.release.value = 0.2;
    const shaper = ctx.createWaveShaper();
    shaper.curve = softClipCurve();
    try { shaper.oversample = '2x'; } catch (e) { /* older engines */ }
    // (his 18 Dec 00:35 "we need sound and music volume"): ZVUCI and MUZIKA, each its own knob before the master
    sfxOut = ctx.createGain(); sfxOut.gain.value = sfxLevel; sfxOut.connect(master);
    musicOut = ctx.createGain(); musicOut.gain.value = musicLevel; musicTrip = ctx.createGain(); musicTrip.gain.value = 1; musicOut.connect(musicTrip); musicTrip.connect(master);   // (musicTrip: the heartbeat ducks the music, the drunk-high round)
    // (the drunk-high round) the whole mix's low-pass (muffled, breathing), an echo on the table's sounds (card slaps, voices), the trip's own sounds
    mixLP = ctx.createBiquadFilter(); mixLP.type = 'lowpass'; mixLP.frequency.value = 20000; mixLP.Q.value = 0.5;
    sfxSend = ctx.createGain(); sfxSend.gain.value = 0; sfxEchoFb = ctx.createGain(); sfxEchoFb.gain.value = 0;
    if (ctx.createDelay) { const sd = ctx.createDelay(1); sd.delayTime.value = 0.27; sfxOut.connect(sfxSend); sfxSend.connect(sd); sd.connect(sfxEchoFb); sfxEchoFb.connect(sd); sd.connect(master); }   // (a test's pretend context may have no delay)
    tripOut = ctx.createGain(); tripOut.gain.value = 1; tripOut.connect(master);
    buses = {}; ducks = {};
    for (const k of Object.keys(BUS)) {
      const d = ctx.createGain(); d.gain.value = radioOn ? DUCK[k] : 1; d.connect(sfxOut); const g = ctx.createGain(); g.gain.value = BUS[k];
      if (k === 'crowd') { crowdHP = ctx.createBiquadFilter(); crowdHP.type = 'highpass'; crowdHP.frequency.value = 10; crowdHP.Q.value = 0.5; crowdLP = ctx.createBiquadFilter(); crowdLP.type = 'lowpass'; crowdLP.frequency.value = 22000; crowdLP.Q.value = 0.5; g.connect(crowdHP); crowdHP.connect(crowdLP);
        crowdTLP = ctx.createBiquadFilter(); crowdTLP.type = 'lowpass'; crowdTLP.frequency.value = 20000; crowdTLP.Q.value = 0.5; crowdTrip = ctx.createGain(); crowdTrip.gain.value = 1; crowdLP.connect(crowdTLP); crowdTLP.connect(crowdTrip); crowdTrip.connect(d); }   // (the drunk-high round: the crowd softer, far away)   // (the place's band, below)
      else g.connect(d);
      buses[k] = g; ducks[k] = d;
    }
    // the beds: their own bus, through a low-pass whose opening is the crowd's brightness
    bedTone = ctx.createBiquadFilter(); bedTone.type = 'lowpass'; bedTone.frequency.value = 2500; bedTone.Q.value = 0.5;
    bedBus = ctx.createGain(); bedBus.gain.value = BED_LEVEL;
    bedDuck = ctx.createGain(); bedDuck.gain.value = radioOn ? DUCK.bed : 1; bedDuck.connect(musicOut); ducks.bed = bedDuck;
    bedTone.connect(bedBus); bedBus.connect(bedDuck); // (the stadium's loops are the music: MUZIKA)
    master.connect(mixLP); mixLP.connect(comp); comp.connect(shaper); shaper.connect(ctx.destination);
    if (tripWant) setTrip(tripWant);
    applyPlace(true);
  }

  // ---------------------------------------------------------------- loading
  function folder() {
    if (base) return base;
    try { base = new URL('./sound/', import.meta.url).href; } catch (e) { base = 'sound/'; }
    return base;
  }
  function fileList() {
    const all = [];
    for (const [name, n] of Object.entries(FILES)) for (let i = 1; i <= n; i++) all.push(`${name}_${i}`);
    for (const name of Object.keys(LOOPS)) all.push(name);
    if (!ALL) for (let i = all.length - 1; i >= 0; i--) if (LOOPS[all[i]] ? SOUND_OFF.beds : isOff(all[i].replace(/_\d+$/, ''))) all.splice(i, 1);   // (not fetched either)
    const rank = (f) => { for (let k = 0; k < ORDER.length; k++) if (f.startsWith(ORDER[k])) return k; return ORDER.length; };
    return all.sort((a, b) => rank(a) - rank(b));
  }
  // where the sound really starts: a decoder may put up to ~50 ms of silence in front of an mp3
  function leadIn(buf) {
    if (LOOPS[buf.__name]) return 0;
    const d = buf.getChannelData(0), n = Math.min(d.length, Math.floor(buf.sampleRate * 0.08));
    for (let i = 0; i < n; i++) if (Math.abs(d[i]) > 0.0015) return Math.max(0, (i - 16) / buf.sampleRate);
    return 0;
  }
  async function fetchOne(file) {
    try {
      if (typeof fetch !== 'function') throw new Error('no fetch');
      const res = await fetch(folder() + file + '.mp3');
      if (!res.ok) throw new Error(`${file}: ${res.status}`);
      const data = await res.arrayBuffer();
      const buf = await new Promise((ok, no) => {
        const p = ctx.decodeAudioData(data, ok, no);
        if (p && p.then) p.then(ok, no);
      });
      buf.__name = file;
      buffers[file] = buf;
      startAt[file] = leadIn(buf);
      if (LOOPS[file]) applyCrowd();
    } catch (e) {
      failed.add(file);
      if (onError) onError(e);
    }
    loadedCount++;
  }
  function load() {
    if (loadStarted) return;
    loadStarted = true;
    const queue = fileList();
    total = queue.length;
    let running = 0;
    const next = () => {
      while (running < 4 && queue.length) {
        const f = queue.shift();
        running++;
        fetchOne(f).then(() => { running--; if (!queue.length && running === 0) resolveLoaded({ loaded: loadedCount - failed.size, failed: [...failed] }); else next(); });
      }
    };
    next();
  }

  // a pause (his 17:58-17:59): the crowd's beds go quiet while the game is paused, and come back after
  let bedsHeld = false;
  const pauseHooks = [];   // (the radio: a paused game stops its stream too)
  function addPauseHook(fn) { if (typeof fn === 'function') pauseHooks.push(fn); }
  function setPaused(on) {
    on = !!on; if (on === bedsHeld) return; bedsHeld = on;
    for (const f of pauseHooks) { try { f(on); } catch (e) { /* the hook's */ } }
    if (!ctx) return;
    try {
      if (bedBus) bedBus.gain.setTargetAtTime(on ? 0.0001 : BED_LEVEL, ctx.currentTime, on ? 0.12 : 0.4);
      if (radioGain) radioGain.gain.setTargetAtTime(on ? 0.0001 : RADIO_LEVEL, ctx.currentTime, on ? 0.05 : 0.3);
    } catch (e) { /* ignore */ }
  }
  // the table radio: a media element's stream goes through a "small tinny speaker" (high-pass, low-pass), its own volume (the radio's
  // − and + buttons, radioVolume), its bus (held down by a pause), then MUZIKA (his 00:35: the music slider turns it down with the loops).
  // Returns the source node (the caller disconnects it), or null when the context cannot take it (then the element plays on its own).
  function radioInput(el) {
    if (!live() || !master) return null;
    if (!radioGain) {
      radioHP = ctx.createBiquadFilter(); radioHP.type = 'highpass'; radioHP.frequency.value = RADIO_HP; radioHP.Q.value = 0.7;
      radioLP = ctx.createBiquadFilter(); radioLP.type = 'lowpass'; radioLP.frequency.value = RADIO_LP; radioLP.Q.value = 0.7;
      radioVol = ctx.createGain(); radioVol.gain.value = radioWant;
      radioGain = ctx.createGain(); radioGain.gain.value = bedsHeld ? 0.0001 : RADIO_LEVEL;
      radioHP.connect(radioLP); if (ctx.createDelay) radioT = radioTrip(ctx, radioLP, radioVol); else radioLP.connect(radioVol); radioVol.connect(radioGain); radioGain.connect(musicOut || master); if (tripWant) applyRadioTrip(ctx, radioT, tripWant);   // (the drunk-high round: the trip's chain between the speaker and the volume)
    }
    const src = ctx.createMediaElementSource(el); src.connect(radioHP); return src;
  }
  // the radio playing a station or not (radio.js tells): the stadium, the beds and the voices step back under the music (DUCK)
  function radioPlaying(on) {
    radioOn = !!on; if (!ctx || !ducks) return;
    try { for (const k of Object.keys(ducks)) ducks[k].gain.setTargetAtTime(radioOn ? DUCK[k] : 1, ctx.currentTime, radioOn ? DUCK_IN : DUCK_OUT); } catch (e) { /* ignore */ }
  }
  // the radio's own volume, 0..1 of its loudest (its loudest is RADIO_LEVEL on its bus)
  function radioVolume(k) { radioWant = clamp(Number.isFinite(k) ? k : 1, 0, 1); if (ctx && radioVol) try { radioVol.gain.setTargetAtTime(radioWant, ctx.currentTime, 0.03); } catch (e) { /* ignore */ } }
  function applyVolume() {
    if (!ctx || !master) return;
    try { master.gain.setTargetAtTime(isMuted ? 0 : volume, ctx.currentTime, 0.02); } catch (e) { /* ignore */ }
  }

  // ---------------------------------------------------------------- playing
  // the next take of a name: round robin over a shuffled order, never the same take twice running
  function takeOf(name) {
    const pools = POOL[name] || [name];
    const files = [];
    for (const p of pools) for (let i = 1; i <= (FILES[p] || 0); i++) { const f = `${p}_${i}`; if (buffers[f]) files.push(f); }
    if (!files.length) return null;
    let t = turn[name];
    if (!t || t.n !== files.length) t = turn[name] = { n: files.length, order: [], k: 0, last: null };
    if (t.k >= t.order.length) {
      t.order = files.slice().sort(() => Math.random() - 0.5);
      if (t.order.length > 1 && t.order[0] === t.last) t.order.push(t.order.shift());
      t.k = 0;
    }
    const f = t.order[t.k++];
    t.last = f;
    return f;
  }
  function room(name, t, dur, poly) {
    const r = (ringing[name] = (ringing[name] || []).filter((e) => e > t));
    if (r.length >= poly) return false;
    r.push(t + dur);
    return true;
  }

  function play(name, o) {
    try {
      if (!live() || isMuted) return;
      if (!ALL && REAL_FOR[name]) { name = REAL_FOR[name]; o = { ...o, pitch: 1 }; }   // (a recording at its own pitch)
      if (!ALL && isOff(String(name))) return;       // (he called it trash)
      if (name === 'slow_clap') { slowClap(o); return; }
      if (name.startsWith('gl_')) { gimSound(name, o); return; }   // the gimmicks' made sounds (gimmick-sound.js)
      const sp = specOf(name);
      if (!sp) return;                               // `say` and unknown names: nothing, on purpose
      const file = takeOf(name);
      if (!file) return;                             // not loaded (yet) or failed: silent
      const opt = o || {};
      const gain = clamp(Number.isFinite(opt.gain) ? opt.gain : 1, 0, 3);
      const askPitch = clamp(Number.isFinite(opt.pitch) && opt.pitch > 0 ? opt.pitch : 1, 0.25, 4);
      const pan = clamp(Number.isFinite(opt.pan) ? opt.pan : 0, -1, 1);
      const when = Number.isFinite(opt.at) ? Math.max(ctx.currentTime, opt.at) : ctx.currentTime;   // `at`: the check schedules ahead
      const t = when + 0.005;
      const buf = buffers[file], off = startAt[file] || 0;
      const rate = Number.isFinite(opt.rate) && opt.rate > 0 ? clamp(opt.rate, 0.25, 4) : clamp((1 + (askPitch - 1) * sp.pk) * (1 + rnd(-sp.pw, sp.pw)), 0.5, 2);   // (rate: the drunk-high round's laughter at half speed)
      const dur = (buf.duration - off) / rate;
      if (!room(name, t, dur, sp.poly)) return;
      const s = ctx.createBufferSource();
      s.buffer = buf;
      s.playbackRate.value = rate;
      const g = ctx.createGain();
      g.gain.value = gain * sp.lvl * (1 + rnd(-sp.gw, sp.gw));
      s.connect(g);
      let tail = g;
      if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); tail = p; }
      tail.connect(buses[sp.bus]);
      s.start(t, off);
    } catch (e) { if (onError) onError(e); }   // a sound that fails is a sound that is not heard
  }
  // a sound that lasts as long as something is being done (a pour, a drink): asked for again and again while it goes on, it loops, and it fades out by
  // itself HOLD_FOR s after the last time it was asked for
  const holds = {}, HOLD_FOR = 0.42;
  function hold(name, o) {
    try {
      if (!live() || isMuted) return;
      const sp = specOf(name), pan = clamp(o && Number.isFinite(o.pan) ? o.pan : 0, -1, 1), key = name + '|' + pan.toFixed(1), t = ctx.currentTime; let H = holds[key];
      if (!H || t > H.until + 0.25) {
        const file = takeOf(name); if (!sp || !file) return;
        const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buffers[file]; s.loop = true; s.loopStart = (startAt[file] || 0) + Math.min(0.15, s.buffer.duration * 0.1); s.loopEnd = s.buffer.duration * 0.94;
        g.gain.value = 0.0001; s.connect(g); let tail = g; if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); tail = p; }
        tail.connect(buses[sp.bus]); s.start(t, startAt[file] || 0); H = holds[key] = { s, g, until: 0 };
      }
      const lv = clamp(o && Number.isFinite(o.gain) ? o.gain : 1, 0, 3) * sp.lvl; H.until = t + HOLD_FOR;
      H.g.gain.cancelScheduledValues(t); H.g.gain.setTargetAtTime(lv, t, 0.03); H.g.gain.setTargetAtTime(0.0001, H.until, 0.05); H.s.stop(H.until + 0.4);   // (stop() again moves the end)
    } catch (e) { if (onError) onError(e); }
  }
  // the gimmicks' sounds are made, not recorded (nothing in ./sound/ is a swig or a spinning chip): one gain and pan per call
  function gimSound(name, o) {
    const opt = o || {};
    const pan = clamp(Number.isFinite(opt.pan) ? opt.pan : 0, -1, 1);
    const g = ctx.createGain(); g.gain.value = clamp(Number.isFinite(opt.gain) ? opt.gain : 1, 0, 3) * 0.7 * (GIM_TRIM[name] || 1);
    let tail = g;
    if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); tail = p; }
    tail.connect(buses.table);
    gimSynth(ctx, g, name, { at: opt.at, pitch: Number.isFinite(opt.pitch) && opt.pitch > 0 ? clamp(opt.pitch, 0.5, 2) : 1 });
  }
  // three dry, slow single claps from one person, a little uneven
  function slowClap(o) {
    const opt = o || {};
    const at = Number.isFinite(opt.at) ? opt.at : ctx.currentTime;
    for (let k = 0; k < 3; k++) play('clap', { gain: opt.gain, pan: opt.pan, at: at + k * 0.6 + (k ? rnd(-0.04, 0.05) : 0) });
  }

  // ---------------------------------------------------------------- the crowd
  // Three real loops: a murmur, a match crowd, and a crowd cheering hard. Excitement 0 is the murmur
  // and the match, low and dull; going up, both swell, the low-pass opens (the voices come forward),
  // and from about 0.35 the cheering fades in. Never above the table.
  function startBed() {
    if (bed || !ctx) return;
    bed = {};
    for (const name of Object.keys(LOOPS)) bed[name] = { src: null, g: null };
  }
  function ensureLoop(name) {
    const b = bed[name];
    if (b.src || !buffers[name]) return;
    const s = ctx.createBufferSource();
    s.buffer = buffers[name]; s.loop = true;
    s.loopStart = LOOPS[name][0]; s.loopEnd = LOOPS[name][1];
    const g = ctx.createGain(); g.gain.value = 0.0001;
    s.connect(g); g.connect(bedTone);
    s.start(ctx.currentTime + 0.01, LOOPS[name][0] + Math.random() * (LOOPS[name][1] - LOOPS[name][0] - 1));
    b.src = s; b.g = g;
  }
  function applyCrowd() {
    if (!ctx || !bedTone) return;
    const now = ctx.currentTime;
    if (wantCrowd === null) {
      if (bed) for (const k of Object.keys(bed)) if (bed[k].g) bed[k].g.gain.setTargetAtTime(0.0001, now, 0.5);
      return;
    }
    startBed();
    for (const k of Object.keys(LOOPS)) ensureLoop(k);
    const e = wantCrowd, tc = 0.6;
    const hot = clamp((e - 0.35) / 0.65, 0, 1);
    const PS = PLACE_SOUND[placeId], lv = { bed_murmur: (0.45 + 0.45 * e) * PS.bed[0], bed_match: (0.3 + 0.55 * e) * PS.bed[1], bed_hot: 0.9 * hot * hot * PS.bed[2] };
    if (!ALL && SOUND_OFF.beds) for (const k of Object.keys(lv)) lv[k] = 0;
    for (const k of Object.keys(lv)) if (bed[k].g) bed[k].g.gain.setTargetAtTime(Math.max(0.0001, lv[k]), now, tc);
    bedTone.frequency.setTargetAtTime(Math.min(PS.toneMax, 1600 + 9000 * Math.pow(e, 1.3)), now, tc);
  }
  // the place (view.setPlace tells): the band the crowd's one-shots pass, the beds' levels, and the room's own sound (clock, street, knock)
  function applyPlace(now0) {
    if (!ctx || !buses) return;
    const PS = PLACE_SOUND[placeId], t = ctx.currentTime, tc = now0 ? 0.001 : 0.25;
    try {
      crowdHP.frequency.setTargetAtTime(PS.hp, t, tc); crowdLP.frequency.setTargetAtTime(PS.lp, t, tc); buses.crowd.gain.setTargetAtTime(BUS.crowd * PS.crowd, t, tc);
      if (PS.room && (ALL || !SOUND_OFF.room)) { if (!roomSnd) roomSnd = createRoomSound(ctx, bedBus, buses.table); roomSnd.start(); } else if (roomSnd) roomSnd.stop();
      applyCrowd();
    } catch (e) { if (onError) onError(e); }
  }
  function setPlace(id) { const k = PLACE_SOUND[id] ? id : 'stadion'; if (k === placeId) return; placeId = k; applyPlace(false); }
  // the neighbour in SOBA (his pick, 21 Dec 23:38, "for now"): the table loud for 5 s, and he knocks, at most every 90 s (the rest of the room's sound is off)
  let loudFor = 0, loudT = 0, knockT = -999;
  function wallKnock(e) {
    if (ALL || !ctx || !PLACE_SOUND[placeId].room || bedsHeld) return; const t = ctx.currentTime, dt = clamp(t - loudT, 0, 0.5); loudT = t;
    loudFor = e > 0.72 ? loudFor + dt : Math.max(0, loudFor - dt * 0.5);
    if (loudFor > 5 && t - knockT > 90) { loudFor = 0; knockT = t; play('wall_knock', { pan: Math.random() < 0.5 ? -0.7 : 0.7 }); }
  }
  let lastCrowd = -2, bedsUp = 0;
  function crowd(e) {
    try {
      if (roomSnd) roomSnd.loud(typeof e === 'number' ? e : 0); else wallKnock(typeof e === 'number' ? e : 0);
      wantCrowd = (typeof e === 'number' && Number.isFinite(e) && e >= 0) ? clamp(e, 0, 1) : null;
      // called every frame: only touch the graph when the level really moved or a loop has just arrived
      const key = wantCrowd === null ? -1 : wantCrowd;
      const up = bed ? Object.values(bed).filter((b) => b.src).length : 0;
      if (Math.abs(key - lastCrowd) < 0.004 && up === bedsUp && (key === -1) === (lastCrowd === -1)) return;
      lastCrowd = key;
      applyCrowd();
      bedsUp = bed ? Object.values(bed).filter((b) => b.src).length : 0;
    } catch (err) { if (onError) onError(err); }
  }

  // ---------------------------------------------------------------- the 7s stacking
  // A low pad that climbs two semitones per seven: three slightly detuned saws through a low-pass that
  // opens with the height, a soft pulse that quickens like a heartbeat. Quiet: the crowd's "ooh" and
  // the table carry the moment, this only tightens it.
  function applyStack() {
    if (!ctx || !buses) return;
    const n = wantStack, now = ctx.currentTime;
    if (n <= 0) {
      if (stackNodes) {
        const s = stackNodes;
        stackNodes = null;
        s.out.gain.cancelScheduledValues(now);
        s.out.gain.setTargetAtTime(0.0001, now, 0.15);
        for (const o of s.oscs) { try { o.stop(now + 1); } catch (e) { /* already over */ } }
      }
      return;
    }
    if (!stackNodes) {
      const out = ctx.createGain(); out.gain.value = 0.0001;
      const pulse = ctx.createGain(); pulse.gain.value = 0.75;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.9; lp.frequency.value = 400;
      const oscs = [], saws = [];
      for (const cents of [-7, 0, 6]) {
        const o = ctx.createOscillator(); o.type = 'sawtooth'; o.detune.value = cents;
        const g = ctx.createGain(); g.gain.value = 0.33;
        o.connect(g); g.connect(lp); oscs.push(o); saws.push(o);
      }
      const sub = ctx.createOscillator(); sub.type = 'sine';
      const subG = ctx.createGain(); subG.gain.value = 0.6;
      sub.connect(subG); subG.connect(pulse); oscs.push(sub);
      const lfo = ctx.createOscillator(); lfo.type = 'sine';
      const lfoD = ctx.createGain(); lfoD.gain.value = 0.25;
      lfo.connect(lfoD); lfoD.connect(pulse.gain); oscs.push(lfo);
      lp.connect(pulse); pulse.connect(out); out.connect(buses.table);
      oscs.forEach((o) => o.start());
      stackNodes = { out, lp, saws, sub, lfo, oscs };
    }
    const s = stackNodes, h = Math.min(n, 8), tc = 0.25;
    const f = 73.42 * Math.pow(2, (h * 2) / 12);                    // D2, two semitones a seven
    for (const o of s.saws) o.frequency.setTargetAtTime(f, now, tc);
    s.sub.frequency.setTargetAtTime(f / 2, now, tc);
    s.lp.frequency.setTargetAtTime(320 + 260 * h, now, tc);
    s.lfo.frequency.setTargetAtTime(1.4 + 0.45 * h, now, tc);
    s.out.gain.setTargetAtTime(0.7 * Math.min(0.16, 0.06 + 0.014 * h), now, tc);   // (-3 dB, 18 Dec 02:30 re-mix)
  }
  function stack(n) {
    try {
      wantStack = (typeof n === 'number' && Number.isFinite(n) && n > 0) ? Math.floor(n) : 0;
      applyStack();
    } catch (e) { if (onError) onError(e); }
  }

  // (the gimmicks round) the crowd's beds go dull and far away while he is high: 0 = as always, 1 = muffled
  // (the drunk-high round) his own screen's trip (src/view/tipsy.js): p = { radioLP, bass, wob, wobHz, sag, echo, tinny (the radio), mixLP (the whole
  // mix, Hz), sfxEcho (0..1: card slaps and voices), crowd (0..1 its level), crowdLP (Hz), music (0..1 the music's level: the heartbeat's duck) }
  function setTrip(p) {
    tripWant = p; if (!ctx || !mixLP) return; const t = ctx.currentTime;
    try {
      mixLP.frequency.setTargetAtTime(Math.max(250, p.mixLP || 20000), t, p.fast ? 0.12 : 0.4);
      sfxSend.gain.setTargetAtTime(0.5 * (p.sfxEcho || 0), t, 0.3); sfxEchoFb.gain.setTargetAtTime(0.4 * (p.sfxEcho || 0), t, 0.3);
      if (crowdTrip) { crowdTrip.gain.setTargetAtTime(p.crowd ?? 1, t, 0.5); crowdTLP.frequency.setTargetAtTime(Math.max(200, p.crowdLP || 20000), t, 0.5); }
      musicTrip.gain.setTargetAtTime(p.music ?? 1, t, p.fast ? 0.06 : 0.3);
      applyRadioTrip(ctx, radioT, p);
    } catch (e) { if (onError) onError(e); }
  }
  // the trip's one-shots (trip-sound.js: heart, thud, whoomp, sweep, flatline, siren, breath), and the dream loop ('dream', on)
  function trip(name, o) {
    if (!live() || isMuted || !tripOut) return 0;
    if (name === 'dream') { const on = !!(o && o.on); if (on !== dreamOn) { dreamOn = on; dreamLoop(ctx, radioT, on); } return 0; }
    if (!ALL && name === 'thud') { play('pass_out', { gain: 1 }); return 0.9; }   // (his pick: his head on the table)
    if (!ALL && isOff(name, SOUND_OFF.trip)) return 0;
    try { return tripShot(ctx, tripOut, name, o || {}); } catch (e) { if (onError) onError(e); return 0; }
  }
  function setHaze(k) { if (!ctx || !bedTone) return; try { const kk = Math.max(0, Math.min(1, k)); bedTone.frequency.setTargetAtTime(2500 - 1900 * kk, ctx.currentTime, 0.4); if (radioLP) radioLP.frequency.setTargetAtTime(RADIO_LP - (RADIO_LP - 800) * kk, ctx.currentTime, 0.4); } catch (e) { /* ignore */ } }
  // ZVUCI (every sound but the loops) and MUZIKA (the loops, and the table's radio through musicNode()), 0..1 each
  function setSfx(v) { sfxLevel = clamp(Number.isFinite(v) ? v : 1, 0, 1); if (ctx && sfxOut) try { sfxOut.gain.setTargetAtTime(sfxLevel, ctx.currentTime, 0.02); } catch (e) { /* ignore */ } }
  function setMusic(v) { musicLevel = clamp(Number.isFinite(v) ? v : 1, 0, 1); if (ctx && musicOut) try { musicOut.gain.setTargetAtTime(musicLevel, ctx.currentTime, 0.02); } catch (e) { /* ignore */ } }
  function musicNode() { return musicOut; }
  function setVolume(v) {
    try {
      volume = clamp(Number.isFinite(v) ? v : START_VOLUME, 0, 1);
      applyVolume();
    } catch (e) { /* ignore */ }
  }

  function dispose() {
    try {
      wantCrowd = null; wantStack = 0;
      if (roomSnd) roomSnd.dispose();
      applyCrowd(); applyStack();
      if (ctx && !injected && ctx.close) ctx.close();
    } catch (e) { /* ignore */ }
  }

  const NAMES = [...new Set([...Object.keys(FILES), ...Object.keys(POOL), 'slow_clap', 'say'])];
  return {
    unlock, play, hold, crowd, stack, setPlace, get placeId() { return placeId; }, get roomOn() { return PLACE_SOUND[placeId].room; }, roomKnock: () => { if (roomSnd) roomSnd.knock(); }, setVolume, setSfx, setMusic, musicNode, levels: () => ({ sfx: sfxLevel, music: musicLevel, sfxGain: sfxOut ? sfxOut.gain.value : null, musicGain: musicOut ? musicOut.gain.value : null }), setHaze, setTrip, trip, dispose, setPaused, addPauseHook, radioInput, radioVolume, radioPlaying, get radioOn() { return radioOn; },
    get muted() { return isMuted; },
    set muted(v) { isMuted = !!v; applyVolume(); },
    get volume() { return volume; },
    get ready() { return live(); },
    names: NAMES,
    // for the check and the curious: how many files are in, and a promise for when all have come or failed
    get loaded() { return { loaded: loadedCount - failed.size, failed: failed.size, total }; },
    whenLoaded,
  };
}
