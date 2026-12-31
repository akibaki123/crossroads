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
// asks for each character's own, `laugh_<cast>`). Extra names beyond the list: laugh_<cast>,
// laugh_group, clap, clap_lively, sigh_m, sigh_f, gasp_m, gasp_f, tsk, table_ooh, table_groan.
//
// createAudio({ context, base, onError }): the check renders offline with its own context; `base`
// is the folder URL of the sound files (default: ./sound/ next to this file).

import { gimSynth } from './gimmick-sound.js';
import { createRoomSound } from './room-sound.js';
import { PICKS } from './sound/picks.js';

const START_VOLUME = 0.35;

// how many takes each sound has: <name>_<i>.mp3 in ./sound/ (written by test/sound-prep.py)
const FILES = {
  card_place: 4, card_flick: 4, deal: 4, card_draw: 4, card_flip: 4, card_slap: 4, card_bang: 4, cut: 1, shuffle: 4,
  table_slap: 4, table_bang: 4, clap: 4, clap_lively: 2, crowd_clap: 4,
  laugh_zoki: 2, laugh_gaga: 2, laugh_baja: 3, laugh_laki: 2, laugh_profa: 3, laugh_kum: 3, laugh_deda: 3, laugh_zile: 2,
  laugh_sef: 3, laugh_mica: 3, laugh_cica: 4, laugh_seka: 3, laugh_group: 4,
  groan: 3, sigh_m: 2, sigh_f: 3, gasp_m: 2, gasp_f: 2, tsk: 1, gasp: 1, table_ooh: 1, table_groan: 1,
  whistle: 2, final_whistle: 1, airhorn: 1, firework: 3, flare: 1, crowd_roar: 3, crowd_ooh: 5, crowd_groan: 5,
  // his picks of 21 Dec 23:38 (real recordings in place of the made ones he called trash)
  // (22 Dec: 3 to 6 takes each, all cut from those same recordings: test/sound-takes.py. New names, all parts of recordings he picked: cut_lift the riffle
  // of the cut, sip the sip before the swallow, pour_end the pour's two last drips)
  pour: 3, pour_end: 3, gulp: 5, sip: 3, glass_down: 5, bottle_down: 5, bottle_burst: 4, throw: 4, lighter_on: 3, cough: 6, cough_f: 7, drag: 3, crunch: 6, coin_flip: 4, coin_land: 4,
  shutter: 3, tune: 5, pass_out: 3, wall_knock: 4, cut_lift: 3,
};
// the crowd's loops: [loopStart, loopEnd] in seconds (the files carry their own continuation round the ends)
const LOOPS = { bed_murmur: [0.25, 30.75], bed_match: [0.25, 18.95], bed_hot: [0.25, 18.35] };
// the order the files are fetched in: what is heard first comes first
const ORDER = ['card_place', 'card_flick', 'card_slap', 'card_bang', 'card_draw', 'deal', 'cut', 'shuffle', 'glass_', 'bottle_down', 'bed_murmur', 'bed_match',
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
// (22 Dec: the cards up 1.7 to 3.3 dB, the soft ways most: heard from where they land and as hard as they land they had come out 2.6 dB under the old mix)
const CARD = { bus: 'table', pk: 1, pw: 0.05, gw: 0.15, poly: 6 };
const VOICE = { bus: 'voice', pk: 0.25, pw: 0.025, gw: 0.1, poly: 1 };
const CROWD = { bus: 'crowd', pk: 0.4, pw: 0.04, gw: 0.12, poly: 2 };
const SPEC = {
  card_place: { ...CARD, lvl: 1.12 }, card_flick: { ...CARD, lvl: 1.02 }, card_slap: { ...CARD, lvl: 0.95 }, card_bang: { ...CARD, lvl: 0.95 },
  card_draw: { ...CARD, lvl: 0.88 }, card_flip: { ...CARD, lvl: 0.75 }, deal: { ...CARD, lvl: 0.9 }, card_bounce: { ...CARD, lvl: 0.6 },
  cut: { ...CARD, lvl: 0.7, poly: 1 }, shuffle: { ...CARD, lvl: 0.65, poly: 1, pw: 0.02 },
  table_slap: { ...CARD, lvl: 0.55, poly: 6 }, table_bang: { ...CARD, lvl: 0.6, poly: 3 },
  clap: { ...CARD, lvl: 0.42, poly: 4 }, clap_lively: { ...CARD, lvl: 0.4, poly: 1, pw: 0.02 },
  laugh: { ...VOICE, lvl: 0.62 }, laugh_group: { ...VOICE, lvl: 0.45, poly: 2 },
  groan: { ...VOICE, lvl: 0.55 }, sigh_m: { ...VOICE, lvl: 0.5 }, sigh_f: { ...VOICE, lvl: 0.5 }, gasp_m: { ...VOICE, lvl: 0.5 },
  gasp_f: { ...VOICE, lvl: 0.5 }, tsk: { ...VOICE, lvl: 0.35, poly: 2 }, gasp: { ...VOICE, lvl: 0.5, poly: 2 },
  table_ooh: { ...VOICE, lvl: 0.45, poly: 1 }, table_groan: { ...VOICE, lvl: 0.45, poly: 1 },
  final_whistle: { ...CROWD, lvl: 0.34, pk: 0.2, pw: 0.01, poly: 1 },
  airhorn: { ...CROWD, lvl: 0.22, pk: 0.3, pw: 0.015, poly: 1 }, firework: { ...CROWD, lvl: 0.3, poly: 4 }, flare: { ...CROWD, lvl: 0.22, poly: 2 },
  crowd_roar: { ...CROWD, lvl: 0.62 }, crowd_ooh: { ...CROWD, lvl: 0.55 }, crowd_groan: { ...CROWD, lvl: 0.55 }, crowd_clap: { ...CROWD, lvl: 0.4, poly: 4 },
};
Object.assign(SPEC, {   // (levels: each cut's loudest 100 ms measured beside a card slapped, -16 dB; the small things sit under a card)
  pour: { ...CARD, lvl: 0.42, poly: 1, pw: 0.02 }, pour_end: { ...CARD, lvl: 0.7, poly: 1, pw: 0.04 }, gulp: { ...CARD, bus: 'body', lvl: 0.45, poly: 2, pw: 0.035 }, sip: { ...CARD, bus: 'body', lvl: 0.6, poly: 2, pw: 0.03 }, cut_lift: { ...CARD, lvl: 0.75, poly: 1, pw: 0.03 }, glass_down: { ...CARD, lvl: 0.5, poly: 3 }, bottle_down: { ...CARD, lvl: 0.55, poly: 3 },
  bottle_burst: { ...CARD, lvl: 1, poly: 2 }, throw: { ...CARD, lvl: 0.45, poly: 2 }, lighter_on: { ...CARD, lvl: 0.65, poly: 2 }, cough: { ...CARD, bus: 'body', lvl: 0.55, poly: 2, pw: 0.03 }, cough_f: { ...CARD, bus: 'body', lvl: 0.55, poly: 2, pw: 0.03 },
  drag: { ...CARD, bus: 'body', lvl: 0.5, poly: 2, pw: 0.02 }, crunch: { ...CARD, bus: 'body', lvl: 0.9, poly: 4 }, coin_flip: { ...CARD, lvl: 0.45, poly: 2 }, coin_land: { ...CARD, lvl: 0.45, poly: 2 }, shutter: { ...CARD, lvl: 0.45, poly: 2, pw: 0.015 },
  tune: { ...CARD, lvl: 0.3, poly: 1, pw: 0.03 }, pass_out: { ...CARD, lvl: 0.95, poly: 2, pw: 0.02 }, wall_knock: { ...CARD, lvl: 0.6, poly: 1, pw: 0.02 },
});
// the props' old made sounds that now have one recording each: whoever asks for the old name gets the new sound (the ones with several meanings,
// a glass or a bottle put down, a drink or a pour, are asked for by their own names where they happen)
// a sound out of a person's own mouth is that person's (his 22 Dec 00:42 "we have male and female sounds and this is just 1 sound to all"): the women
// have their own takes where a man's would be wrong, and everyone a pitch of his own (a big one lower, a small one higher), so one recording is not
// the same throat round the table. Asked for with `who` (the cast's name); a thing's sound has none.
const WOMAN = new Set(['mica', 'cica', 'seka']), BY_WOMAN = { cough: 'cough_f' };
const THROAT = { zoki: 1, mica: 0.97, gaga: 0.96, baja: 0.86, cica: 1.05, laki: 1.12, profa: 1.06, kum: 0.9, seka: 1.1, deda: 0.92, zile: 1.03, sef: 0.94 };
// EVERY BODY ITS OWN (his 22 Dec 01:38: "mb every single person needs a different sound for it that matches their look"). What a body makes, the breath in, the cough,
// the sip, the swallow and the bite, goes through the one who makes it (`who`, the cast's name; a thing's sound never does): the look is DIRECTION.md's.
//   rate   how big: the whole sound lower or higher (kept within 0.8 to 1.2: past that a body is a toy)
//   f, g   where his chest, throat or nose rings (Hz, dB); top = dB from 3 kHz up: bright and sharp, or dull
//   rough  a wheeze or a rasp: how deep (0..1) and how fast (Hz) it trembles;  len = how much of the breath he takes;  vol = how much noise he makes over it
//   m, w, c  which coughs (the men's or the women's list) and which bites are his: the men share the two men he picked, each woman has a woman of her own
const PERSON = {
  zoki: { rate: 1, f: 1500, g: -5, top: -3, rough: 0, hz: 0, len: 0.85, vol: 1, m: [1, 5], c: [1, 2] },
  gaga: { rate: 0.95, f: 620, g: 5, top: 3, rough: 0, hz: 0, len: 1, vol: 1.12, m: [3, 4], c: [5, 3] },                  // Chad: a big proud chest
  baja: { rate: 0.8, f: 260, g: 8, top: -9, rough: 0.12, hz: 24, len: 1, vol: 0.98, m: [2, 3], c: [1, 5] },               // Tiny: enormous, slow, low
  laki: { rate: 1.19, f: 2700, g: 6, top: 4, rough: 0, hz: 0, len: 0.42, vol: 0.7, m: [5, 6], c: [4, 6] },              // Kevin: skinny, quick, small
  profa: { rate: 1.07, f: 1250, g: 8, top: -6, rough: 0, hz: 0, len: 0.55, vol: 0.66, m: [6], c: [6, 3] },                // Nigel: through the nose, held back
  kum: { rate: 0.87, f: 450, g: 6, top: -1, rough: 0.22, hz: 31, len: 0.95, vol: 1.18, m: [4, 2], c: [1, 3] },           // Tony: loud and red in the face
  deda: { rate: 0.91, f: 1050, g: 6, top: -8, rough: 0.6, hz: 11, len: 0.7, vol: 0.92, m: [1, 6], c: [4, 3] },           // Gramps: old, a wheeze in it
  zile: { rate: 1.03, f: 700, g: -8, top: 4, rough: 0, hz: 0, len: 1, vol: 0.85, m: [4], c: [2, 6] },                    // Damien: hollow, all air
  sef: { rate: 0.92, f: 360, g: 5, top: 4, rough: 0.3, hz: 19, len: 0.8, vol: 1.1, m: [2, 4], c: [5, 1] },               // Chef: hearty
  mica: { rate: 1.08, f: 1500, g: 5, top: -5, rough: 0.42, hz: 13, len: 0.5, vol: 0.85, w: [2, 3], c: [6, 4] },          // Doris: an older lady
  cica: { rate: 1.15, f: 2200, g: 6, top: 5, rough: 0, hz: 0, len: 0.62, vol: 0.78, w: [1, 5], c: [2, 5] },              // Karen: sharp
  seka: { rate: 1.12, f: 750, g: 5, top: -9, rough: 0, hz: 0, len: 0.9, vol: 0.78, w: [4, 6, 7], c: [3, 6] },             // Jade: deadpan, hardly bothers
};
const MOUTH = /^(gulp|sip|cough|drag|crunch|eat_|swallow_|gasp_(wo)?man|hiccup_|sneeze_|sniff_|throat_)/;
const REAL_FOR = { gl_splash: 'bottle_burst', gl_lighter: 'lighter_on', gl_cough: 'cough', gl_inhale: 'drag', gl_crunch: 'crunch', gl_shutter: 'shutter', gl_static: 'tune' };
// NO TWO THE SAME, AND EACH AS IT WAS DONE (22 Dec). On top of the takes, every play gets a body of its own (a small bell somewhere in its middle, its
// width per kind: `BODY`), and its tone from what happened: `hit` 0..1 how hard, `soft` 0..1 what it lands on (a high heap of cards, the carpet), how
// far away it is, and for a glass or a bottle how full it is and which thing (audio.note: a fuller glass is lower, the radio a heavy box).
const OWN = new Set(Object.keys(PERSON));
// ===== HIS PICKS (22 Dec, 03:30 "the biggest problem is that there is no variations in the sounds between these peoples") =====
// The page he picks on asks 110 questions; test/sound-import.py writes his answer into src/sound/ (the files, picks.js, manifest.json, CREDITS.md) and nothing
// else has to change: every one of its names has its line here, its one way to be asked for (GOES: whoever asks for a cough, a bite, a swallow gets that person's
// own as soon as there is one; view/small-life.js and sound-director.js ask for the rest), and is silent while nothing is picked for it.
//   to     how loud: its loudest 50 ms, dBFS, as it leaves its bus (asked for with gain 1): what is picked is measured and brought there
//   own    one person's own recording, played as it is (no PERSON, no tone of its own per play, only the speed and level a hair up or down)
//   voice  comes out of somebody's mouth: one at a time round the table (the floor, below). body: a mouth too, but its act is seen, so it is always heard
//   win    only this many seconds of it, round its loudest moment (a hand is in the bowl for less than half a second).
//   idle   life's small noises: never over anybody.   loop: goes on while it is asked for.   bed: the place's own, on the loops' bus
const HIS = { pk: 0, pw: 0.02, gw: 0.06, poly: 1 }, MAN = { ...VOICE, ...HIS, voice: true }, LOW = { ...HIS, bus: 'table' }, GUT = { ...HIS, bus: 'body' }, BED = { bus: 'bed', bed: true, poly: 1 };
for (const c of OWN) Object.assign(SPEC, {
  ['laugh_' + c]: { ...MAN, lvl: 0.62, own: true, to: -18 }, ['groan_' + c]: { ...MAN, own: true, to: -19 },
  ['cough_' + c]: { ...GUT, own: true, body: true, to: -21 }, ['after_' + c]: { ...GUT, own: true, body: true, small: true, to: -22 }, ['breath_' + c]: { ...GUT, own: true, to: -24.5 },
});
Object.assign(SPEC, {
  eat_loud: { ...CARD, bus: 'body', pw: 0.04, to: -20.5 }, eat_normal: { ...CARD, bus: 'body', pw: 0.04, to: -22.5 }, eat_neat: { ...CARD, bus: 'body', pw: 0.04, to: -23.5 },
  swallow_big: { ...CARD, bus: 'body', poly: 2, pw: 0.03, to: -21.5 }, swallow_small: { ...CARD, bus: 'body', poly: 2, pw: 0.03, to: -22 },
  gasp_man: { ...MAN, to: -18.5 }, gasp_woman: { ...MAN, to: -18.5 }, hiccup_m: { ...MAN, small: true, to: -21 }, hiccup_f: { ...MAN, small: true, to: -21 }, sleep: { ...MAN, own: true, small: true, to: -27 },
  sneeze_m: { ...MAN, idle: true, small: true, to: -20 }, sneeze_f: { ...MAN, idle: true, small: true, to: -21 }, sniff_m: { ...MAN, idle: true, small: true, to: -28 }, sniff_f: { ...MAN, idle: true, small: true, to: -28 }, throat_m: { ...MAN, idle: true, small: true, to: -25 }, throat_f: { ...MAN, idle: true, small: true, to: -26 },
  chair: { ...LOW, pw: 0.04, idle: true, to: -29 },
  clink: { ...LOW, pw: 0.03, to: -22 }, pour_glass: { ...LOW, to: -24 }, rummage: { ...LOW, pw: 0.04, poly: 2, win: 0.42, to: -28 }, bowl_down: { ...CARD, poly: 2, to: -21 }, spill: { ...LOW, pw: 0.04, poly: 2, to: -23 },
  crackle: { ...LOW, pw: 0.03, poly: 2, to: -32 }, paper: { ...LOW, pw: 0.04, to: -30 }, lick: { ...GUT, pw: 0.04, to: -31 }, grinder: { ...LOW, pw: 0.05, to: -28 },
  coin_flick: { ...LOW, pw: 0.04, poly: 2, to: -26 }, coin_drop: { ...LOW, pw: 0.04, poly: 2, to: -22 }, lighter: { ...LOW, pw: 0.03, poly: 2, to: -22 },
  phone_buzz: { ...LOW, to: -26 }, spinner: { ...LOW, loop: true, to: -34 },
  goal: { ...CROWD, pk: 0, poly: 1, to: -25 }, miss: { ...CROWD, pk: 0, poly: 1, to: -29 }, kick: { ...CROWD, pk: 0, pw: 0.06, poly: 2, to: -38 }, whistle: { ...CROWD, lvl: 0.32, pk: 0.2, pw: 0.01, poly: 1, to: -30 },
  cat_meow: { ...LOW, to: -27 }, dog: { ...LOW, to: -32 }, cat_purr: { ...BED, to: -42 }, stove: { ...BED, to: -41 }, clock: { ...BED, to: -38 }, room: { ...BED, to: -47 }, far_stadium: { ...BED, to: -42 },
});
// how loud the recordings were that these levels were set by (loudest 50 ms, dBFS, the middle of the takes): a new recording in their place comes out as loud as they did
const WAS = { card_place: -21.6, card_slap: -14.1, card_bang: -13.3, card_draw: -21.7, table_slap: -10, table_bang: -10.6, glass_down: -16.3, bottle_down: -15.4, bottle_burst: -15.5 };
// who eats how, who has a big throat (the page's own groups; Gramps and Damien were in no throat's: an old man's big one, a thin one's small)
const EATS = { kum: 'loud', baja: 'loud', laki: 'loud', sef: 'loud', profa: 'neat', cica: 'neat', mica: 'neat' }, BIG = new Set(['baja', 'kum', 'sef', 'zoki', 'gaga', 'deda']);
const plain = (o) => !(o && o.pitch && o.pitch !== 1);
const ofHis = (n) => (w) => (OWN.has(w) ? n + w : null);
// what is asked for -> his name for it, when he has picked one (until then the asking name plays as it always did)
const GOES = {
  cough: ofHis('cough_'), drag: ofHis('breath_'), gl_burp: ofHis('after_'), crunch: (w) => (w ? 'eat_' + (EATS[w] || 'normal') : 'grinder'),   // (nobody's bite: the grinder, view/roll.js)
  card_flick: (w, o) => o && o.pitch >= 1.35 && 'paper',   // (a card's sound that high is the rolling paper, view/roll.js)
  gulp: (w) => (w ? 'swallow_' + (BIG.has(w) ? 'big' : 'small') : null), gasp: (w) => (w ? (WOMAN.has(w) ? 'gasp_woman' : 'gasp_man') : null),
  coin_flip: (w, o) => plain(o) && 'coin_flick', coin_land: (w, o) => plain(o) && 'coin_drop', lighter_on: (w, o) => plain(o) && 'lighter',   // (asked for at another pitch they stand in for something else: the keys, a finger's flick, the rakija's fire)
  pour: () => 'pour_glass', gl_clink: () => 'clink', gl_buzz: () => 'phone_buzz', gl_whirr: () => 'spinner', bottle_down: (w, o) => (o && o.kind === 'bowl' ? 'bowl_down' : null),
};
// the recordings behind a name: [{ file, rec }]. rec is the recording itself: his picks by their source, everything older by its file's name
export function takesOf(name, picks = PICKS) { const p = picks[name]; return p ? p.map((rec, i) => ({ file: `${name}_${i + 1}`, rec })) : Array.from({ length: FILES[name] || 0 }, (_, i) => ({ file: `${name}_${i + 1}`, rec: `${name}_${i + 1}` })); }
const BODY = { card: [800, 4200, 3.5], hard: [500, 3200, 3], mouth: [500, 2200, 1], air: [700, 2600, 2] };
const bodyOf = (n) => (/^(card_|deal|cut|shuffle)/.test(n) ? BODY.card : MOUTH.test(n) ? BODY.mouth : /^(pour|throw|tune)/.test(n) ? BODY.air : BODY.hard);
const HEAVY = { radio: [0.72, 2800], bowl: [0.88, 5200], rakija: [0.97, 20000], bottle: [1.02, 20000], glass: [1, 20000] };   // [speed, low-pass Hz]
// nothing startles: the loudest 50 ms of any one recording, as it leaves its bus, never passes this (dBFS before the volume knob; a card slapped is at about -17)
const CEIL = -13.5;
const FAR = { REF: 1.0, NEAR: 0.6, POW: 0.55, LP: [15000, 6500] };   // from REF m on it gets quieter (2 m: -3.3 dB, 2.5 m: -4.4) and duller (Hz at REF, at 2.6 m)
// SOBA: a small room with a carpet, a wall unit full of things and heavy curtains: a short dull answer, 14 dB under the sound itself. The stadium is open air: none
const ROOM = { SEND: 0.2, SECS: 0.3, RT: 0.26 };
// the radio breathes round the cards: a card or a hand on the table takes it down by up to this for a moment
const BREATH = { DOWN: 0.7, IN: 0.012, HOLD: 0.1, OUT: 0.22 };
const specOf = (name) => SPEC[name] || (name.startsWith('laugh_') ? SPEC.laugh : null);
const SAID = /^(laugh|cough|groan|breath|after)_([a-z]+)$/, whoseIs = (name) => { const m = SAID.exec(name); return m && OWN.has(m[2]) ? m[2] : null; };
// the made sounds that measured louder than a card (18 Dec, loudest 100 ms at volume 0.6; a card played is -20 to -22): the radio's
// tuning hiss -22.7 (it should not be louder than the music it finds), the burp -18.4; the rest sit at or under a card and stay
const GIM_TRIM = { gl_static: 0.6, gl_burp: 0.7 };
// buses (before the master): the table up front, voices beside it, the stadium's one-shots behind.
// Re-mixed 18 Dec 02:30 (his 02:21 "the fucking cheering and anoying beeps and shit is much louder then music ... do something sensible
// with sound levels of everything"). Measured before (test/sound-render.mjs, a busy 30 s round, volume 0.6, LUFS): his cues -22.1, voices
// -24.3, stadium one-shots -26.8, cards -28.9, beds -33.1: the cards, the game itself, were the quietest group. Now the cards are the
// anchor (unchanged), voices -2.7 dB, the stadium's one-shots -6 dB (airhorn, fireworks and flares -2.7 dB more), the beds -2.3 dB, his
// cues cut in sound-director.js. Numbers after: media/review/SOUND-LOG.md.
// (22 Dec 18:37, "general sounds are all good volume but this human sounds in general are a tad bit too loud and annoying from bots doing random shit") `body`: what a
// person's body does (a cough, a bite, a swallow, a breath, a burp), beside the things on the table; body and voice go through the people's own knob (LJUDI), and all of
// them come out FOLK.DB lower than they were; what means nothing in the game (SPEC `small`, or asked for with small: true) FOLK.SMALL lower still. Things, cards, places: as they were.
const BUS = { table: 1.0, voice: 0.55, crowd: 0.25, body: 1.0 };
export const FOLK = { DB: -4, SMALL: -3 };
const FOLK_K = Math.pow(10, FOLK.DB / 20), SMALL_K = Math.pow(10, FOLK.SMALL / 20), isFolk = (bus) => bus === 'voice' || bus === 'body';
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
const DUCK = { crowd: 0.4, voice: 0.7, table: 1, body: 1, bed: 0.32 };
const DUCK_IN = 0.35, DUCK_OUT = 0.9;   // time constants (s): down fast when the music starts, back slowly when it stops
// the table radio's bus at its loudest step. It was 0.07, "at the calm crowd's level": about 20 dB under the cards, which is what he heard
// (02:21). Now the music sits with the cards: a station mastered like Serbian FM (about -10 LUFS, assumed: no station can be measured from the
// build workspace), less about 1 dB for the band below, at the radio's default step (3 of 6, radio.js VOL_K 0.44) and volume 0.6, comes out at
// about -24 LUFS, the cards' level; the loudest step at about -17 LUFS (loud), the quietest about -29
const RADIO_LEVEL = 0.85;
// the radio's band: a table radio, not a phone speaker (it was 420 Hz to 3.3 kHz, too thin to enjoy music on)
const RADIO_HP = 150, RADIO_LP = 7500;

import { radioTrip, applyRadioTrip, dreamLoop, tripShot, tripBass } from './trip-sound.js';   // (the drunk-high round)
// His grades on the sound check page (21 Dec 22:40-23:08, every sound rated one by one; test/sound-rate.html): what he called trash is not
// played at all until something better is in. Kept: the cards, the shuffle, the cut, the deal, the hand and fist on the table, the turn chime, the
// ticks, the sevens' tone, the živeli clink, the phone's buzz, the heartbeat, the flatline, the siren. createAudio({ all: true }) plays everything
// (the page he grades on).
// (22 Dec) The list is of RECORDINGS (takesOf's rec: the old files by name, `laugh_*` = all the old laughs; a made sound by its name), not of what they are asked
// for by: a name he picks a new recording for is alive at once, and what he called trash stays off under any name.
export const SOUND_OFF = {
  play: ['laugh_*', 'groan_*', 'sigh_*', 'gasp_*', 'tsk_*', 'table_ooh_*', 'table_groan_*', 'clap_*', 'slow_clap', 'crowd_*', 'whistle_*', 'final_whistle_*', 'airhorn_*',
    'firework_*', 'flare_*', 'gl_lastbell', 'gl_glug', 'gl_burp', 'gl_clunk', 'gl_whoosh', 'gl_splash', 'gl_inhale', 'gl_exhale', 'gl_cough', 'gl_lighter', 'gl_lighter_off', 'gl_tick',
    'gl_flick', 'gl_spin', 'gl_whirr', 'gl_ring', 'gl_clack', 'gl_rattle', 'gl_shutter', 'gl_static',
    'drag_out'],   // (the breath out with the smoke, his 22 Dec, on hearing it: "yeah it sounds stupid on grandpa lol": silent for everyone, like the made one, gl_exhale, above)
  trip: ['thud', 'whoomp', 'sweep', 'breath'],
  beds: true,    // the stadium's loops, and in the room the crowd on the TV
  room: true,    // the room's clock, street, car and knock
};
const offRec = (rec, list) => list.some((k) => (k.endsWith('*') ? rec.startsWith(k.slice(0, -1)) : k === rec));
export const isOff = (name, list = SOUND_OFF.play) => { const t = takesOf(name); return t.length ? t.every((x) => offRec(x.rec, list)) : offRec(name, list); };   // (nothing of it may be heard)
export function createAudio(opts) {
  const ALL = !!(opts && opts.all), P1 = (opts && opts.picks) || PICKS;   // (picks: a made-up answer, the checks')
  // what may be heard of a name (his picks count for nothing on the page of the old grades): none = silent, and not a word about it
  const TAKES = {}, takes = (name) => TAKES[name] || (TAKES[name] = ALL ? takesOf(name, {}) : takesOf(name, P1).filter((t) => !offRec(t.rec, SOUND_OFF.play)));
  const has = (name) => !ALL && !!P1[name] && takes(name).length > 0;
  const injected = (opts && opts.context) || null;
  const onError = (opts && opts.onError) || null;      // the check listens here; the page never does
  let base = (opts && opts.base) || null;
  let placeId = 'stadion', roomSnd = null, crowdHP = null, crowdLP = null;   // the place's sound
  let ctx = null, master = null, buses = null, bedBus = null, bedTone = null, sfxOut = null, musicOut = null, radioOut = null, radioDuck = null, folkOut = null, peopleLevel = 1, sfxLevel = 1, musicLevel = 1;
  let radioGain = null, radioVol = null, radioLP = null, radioHP = null, radioWant = 1, radioOn = false, ducks = null, bedDuck = null;   // the table radio's bus (his 18 Dec 00:04, 00:28): built when a stream is first routed; radioVol is its own volume buttons
  let volume = START_VOLUME, isMuted = false;
  let roomIn = null, roomSend = null, radioBreath = null;   // (22 Dec: the room's answer, the radio's breath)
  let mixLP = null, musicTrip = null, sfxSend = null, sfxEchoFb = null, crowdTLP = null, crowdTrip = null, tripOut = null, radioT = null, tripWant = null, dreamOn = false;   // (the drunk-high round: setTrip, trip)
  let wantCrowd = null;          // the excitement last asked for, or null for none
  let wantStack = 0;             // the stack height last asked for
  let bed = null, stackNodes = null;
  const buffers = {};            // file name -> AudioBuffer (once loaded)
  const startAt = {};            // file name -> seconds to skip: the decoder's lead-in and whatever quiet comes before the sound itself
  const peakAt = {};             // file name -> where its loudest moment is (s)
  const loudOf = {};             // file name -> its loudest 50 ms (dBFS), measured as it arrives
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
    sfxOut = ctx.createGain(); sfxOut.gain.value = sfxLevel; const dim = globalThis.AWAY && !injected ? globalThis.AWAY.dim(ctx) : ctx.createGain(); dim.connect(master); sfxOut.connect(dim);   // (dim: all but the radio dies away while the page is hidden, shared/away.js)
    musicOut = ctx.createGain(); musicOut.gain.value = musicLevel; musicTrip = ctx.createGain(); musicTrip.gain.value = 1; musicOut.connect(musicTrip); musicTrip.connect(dim); radioOut = ctx.createGain(); radioOut.gain.value = musicLevel; radioDuck = ctx.createGain(); radioOut.connect(radioDuck); radioDuck.connect(master);   // (musicTrip: the heartbeat ducks the music, the drunk-high round)
    // (the drunk-high round) the whole mix's low-pass (muffled, breathing), an echo on the table's sounds (card slaps, voices), the trip's own sounds
    mixLP = ctx.createBiquadFilter(); mixLP.type = 'lowpass'; mixLP.frequency.value = 20000; mixLP.Q.value = 0.5;
    sfxSend = ctx.createGain(); sfxSend.gain.value = 0; sfxEchoFb = ctx.createGain(); sfxEchoFb.gain.value = 0;
    if (ctx.createDelay) { const sd = ctx.createDelay(1); sd.delayTime.value = 0.27; sfxOut.connect(sfxSend); sfxSend.connect(sd); sd.connect(sfxEchoFb); sfxEchoFb.connect(sd); sd.connect(dim); }   // (a test's pretend context may have no delay)
    tripOut = ctx.createGain(); tripOut.gain.value = 1; tripOut.connect(dim);
    buses = {}; ducks = {}; folkOut = {};
    for (const k of Object.keys(BUS)) {
      const d = ctx.createGain(); d.gain.value = radioOn ? DUCK[k] : 1; d.connect(isFolk(k) ? (folkOut[k] = ctx.createGain()) : sfxOut); if (isFolk(k)) { folkOut[k].gain.value = FOLK_K * peopleLevel; folkOut[k].connect(sfxOut); } const g = ctx.createGain(); g.gain.value = BUS[k];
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
    if (ctx.createConvolver) { roomSend = ctx.createGain(); roomSend.gain.value = 0; roomIn = ctx.createConvolver(); roomIn.normalize = false; roomIn.buffer = roomAnswer(); buses.table.connect(roomSend); folkOut.body.connect(roomSend); roomSend.connect(roomIn); }
    if (tripWant) setTrip(tripWant);
    applyPlace(true);
  }

  // the room's answer to one click: the table top, the ceiling, the near walls, then a short dull tail; its whole energy is 1, ROOM.SEND sets the level
  function roomAnswer() {
    const sr = ctx.sampleRate, n = Math.floor(sr * ROOM.SECS), b = ctx.createBuffer(2, n, sr);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c); let lp = 0, s = 991 + c * 77, e = 0;
      for (let i = 0; i < n; i++) { s = (s * 1664525 + 1013904223) >>> 0; const t = i / sr, w = s / 2147483648 - 1, k = 0.5 * Math.exp(-t * 14) + 0.1; lp += (w - lp) * k; d[i] = t < 0.009 ? 0 : lp * Math.exp(-6.9 * t / ROOM.RT) * 0.5; }
      for (const [ms, g] of c ? [[7.4, 0.5], [12.1, -0.34], [18.7, 0.26], [27.3, -0.15]] : [[6.6, 0.5], [13.3, 0.36], [17.2, -0.24], [29.1, 0.14]]) { const i0 = Math.floor(ms / 1000 * sr); for (let j = 0; j < 24; j++) if (i0 + j < n) d[i0 + j] += g * 0.22 * Math.sin(Math.PI * (j + 0.5) / 24); }
      for (let i = 0; i < n; i++) e += d[i] * d[i]; e = 1 / Math.sqrt(e); for (let i = 0; i < n; i++) d[i] *= e;
    }
    return b;
  }

  // ---------------------------------------------------------------- loading
  function folder() {
    if (base) return base;
    try { base = new URL('./sound/', import.meta.url).href; } catch (e) { base = 'sound/'; }
    return base;
  }
  let folk = null; const asked = new Set(), queue = [];   // who sits at the table (null: nobody said, so everyone); what has been sent for
  function people(list) { const l = list.filter((c) => OWN.has(c)); if (folk && l.every((c) => folk.has(c))) return; folk = new Set([...(folk || []), ...l]); if (loadStarted) load(true); }
  function fileList() {
    const all = [];
    for (const name of new Set([...Object.keys(FILES), ...(ALL ? [] : Object.keys(P1))])) { const w = ALL ? null : whoseIs(name); if (!w || !folk || folk.has(w)) for (const t of takes(name)) if (!asked.has(t.file)) all.push(t.file); }   // (what is off is not fetched either; nor the voices of who is not here)
    if (ALL || !SOUND_OFF.beds) for (const name of Object.keys(LOOPS)) if (!asked.has(name)) all.push(name);
    for (const f of all) asked.add(f);
    const rank = (f) => { for (let k = 0; k < ORDER.length; k++) if (f.startsWith(ORDER[k])) return k; return ORDER.length; };
    return all.sort((a, b) => rank(a) - rank(b));
  }
  // where the sound really starts (a decoder may put up to ~50 ms of silence in front of an mp3, and a cut may carry a little air): 1.5 ms before it first
  // reaches a twentieth of its peak; and how loud it is at its loudest. Once, as it arrives
  function measure(buf) {
    const f = buf.__name; startAt[f] = 0; if (LOOPS[f]) return;
    const d = buf.getChannelData(0), sr = buf.sampleRate, w = Math.max(1, Math.floor(sr * 0.05)); let pk = 0, sum = 0, best = 0, at = 0;
    for (let i = 0; i < d.length; i++) { const v = d[i], a = v < 0 ? -v : v; if (a > pk) pk = a; sum += v * v; if (i >= w) sum -= d[i - w] * d[i - w]; if (sum > best) { best = sum; at = i - w / 2; } }
    loudOf[f] = 10 * Math.log10(best / w + 1e-12); peakAt[f] = at / sr;
    const n = Math.min(d.length, Math.floor(sr * 0.12)), thr = pk * 0.05;
    for (let i = 0; i < n; i++) if (d[i] > thr || d[i] < -thr) { startAt[f] = Math.max(0, i / sr - 0.0015); return; }
  }
  // the kind's usual loudness: a take louder than its brothers is brought most of the way to them, so how loud it is says how hard it was, not which take came up
  const evenOf = {};
  function even(name, file) {
    const L = takes(name); let E = evenOf[name];
    if (!E || E.n !== loadedCount) { let a = 0, k = 0; for (const x of L) { const l = loudOf[x.file]; if (l != null) { a += l; k++; } } E = evenOf[name] = { n: loadedCount, m: k ? a / k : 0, k }; }
    return E.k > 1 && loudOf[file] != null ? Math.pow(10, 0.75 * (E.m - loudOf[file]) / 20) : 1;
  }
  // how loud this name is played: as it always was, or, for his picks, to where the ones before them sat (WAS) or its own `to`
  function level(name, sp) {
    if (ALL || !P1[name]) return sp.lvl ?? 1; even(name, ''); const E = evenOf[name], m = E.k ? E.m : -18;
    return sp.to != null ? Math.pow(10, (sp.to - m) / 20) / (BUS[sp.bus] || BED_LEVEL) : sp.lvl * (WAS[name] != null ? Math.pow(10, (WAS[name] - m) / 20) : 1);
  }
  // a stretch of a recording that goes round without a seam: its last `fade` s laid over its first
  function seam(buf, cutA, cutB, fade) {
    const sr = buf.sampleRate, d = buf.getChannelData(0), a = Math.floor(cutA * sr), f = Math.floor(fade * sr), m = d.length - Math.floor(cutB * sr) - a - f; if (m < f * 2) return buf;
    const b = ctx.createBuffer(1, m, sr), o = b.getChannelData(0); for (let i = 0; i < m; i++) { const k = i < f ? (i / f) * Math.PI / 2 : 0; o[i] = i < f ? d[a + i] * Math.sin(k) + d[a + m + i] * Math.cos(k) : d[a + i]; } return b;
  }
  // the place's own sounds (his picks: the room, the clock, the stove, the cat asleep, the stadium far away): there while somebody asks, a few times a second (o.fade: how
  // slowly it comes and goes, a time constant; each time it starts somewhere else in the recording). Who asks, and how seldom: view/small-life.js PLACE
  const beds = {};
  function bed0(name, o) {
    try {
      if (!live() || !has(name)) return; const sp = SPEC[name], t = ctx.currentTime; let B = beds[name];
      const fade = (o && o.fade) || 0.5; if (!B || t > B.until + 5 * fade) {
        const file = takeOf(name); if (!file) return; const s = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
        s.buffer = seam(buffers[file], 0.06, 0.06, 0.06); s.loop = true; g.gain.value = 0.0001; s.connect(g); if (p) { g.connect(p); p.connect(bedBus); } else g.connect(bedBus); s.start(t, Math.random() * s.buffer.duration * 0.9);
        B = beds[name] = { s, g, p, until: 0, file }; heard(name, name, o, file, level(name, sp), t, s.buffer.duration);
      }
      B.until = t + 1.5; B.g.gain.cancelScheduledValues(t); B.g.gain.setTargetAtTime(level(name, sp) * (o && Number.isFinite(o.gain) ? o.gain : 1), t, fade); B.g.gain.setTargetAtTime(0.0001, B.until, fade); B.s.stop(B.until + 6 * fade);
      if (B.p && o && Number.isFinite(o.pan)) B.p.pan.setTargetAtTime(clamp(o.pan, -1, 1), t, 0.2);
    } catch (e) { if (onError) onError(e); }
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
      measure(buf);
      if (LOOPS[file]) applyCrowd();
    } catch (e) {
      failed.add(file);
      if (onError) onError(e);
    }
    loadedCount++;
  }
  let running = 0;
  function load(more) {
    if (loadStarted && !more) return;
    loadStarted = true;
    const add = fileList(); queue.push(...add); total += add.length;
    if (more && !add.length) return;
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
      radioHP.connect(radioLP); if (ctx.createDelay) radioT = radioTrip(ctx, radioLP, radioVol); else radioLP.connect(radioVol); radioBreath = ctx.createGain(); radioBreath.gain.value = 1; radioVol.connect(radioBreath); radioBreath.connect(radioGain); radioGain.connect(radioOut || master); if (tripWant) applyRadioTrip(ctx, radioT, tripWant);   // (the drunk-high round: the trip's chain between the speaker and the volume)
    }
    const src = ctx.createMediaElementSource(el); src.connect(radioHP); return src;
  }
  // the radio playing a station or not (radio.js tells): the stadium, the beds and the voices step back under the music (DUCK)
  function radioPlaying(on) {
    radioOn = !!on; if (!ctx || !ducks) return;
    try { if (!on && radioBreath) { radioBreath.gain.cancelScheduledValues(ctx.currentTime); radioBreath.gain.setTargetAtTime(1, ctx.currentTime, 0.1); } for (const k of Object.keys(ducks)) ducks[k].gain.setTargetAtTime(radioOn ? DUCK[k] : 1, ctx.currentTime, radioOn ? DUCK_IN : DUCK_OUT); } catch (e) { /* ignore */ }
  }
  // the radio's own volume, 0..1 of its loudest (its loudest is RADIO_LEVEL on its bus)
  function radioVolume(k) { radioWant = clamp(Number.isFinite(k) ? k : 1, 0, 1); if (ctx && radioVol) try { radioVol.gain.setTargetAtTime(radioWant, ctx.currentTime, 0.03); } catch (e) { /* ignore */ } }
  function applyVolume() {
    if (!ctx || !master) return;
    try { master.gain.setTargetAtTime(isMuted ? 0 : volume, ctx.currentTime, 0.02); } catch (e) { /* ignore */ }
  }

  // ---------------------------------------------------------------- playing
  // the next take of a name: round robin over a shuffled order, never the same take twice running
  function takeOf(name, own, who) {   // (own: only these takes, one person's; who: his own turn through them)
    const pools = POOL[name] || [name];
    const files = [];
    for (const p of pools) takes(p).forEach((x, i) => { if (buffers[x.file] && (!own || own.includes(i + 1))) files.push(x.file); });
    if (!files.length) return null;
    const key = who ? name + '|' + who : name; let t = turn[key];
    if (!t || t.n !== files.length) t = turn[key] = { n: files.length, order: [], k: 0, last: t ? t.last : null };   // (another take has come in: still never the one just heard)
    if (t.k >= t.order.length) {
      t.order = files.slice().sort(() => Math.random() - 0.5);
      if (t.order.length > 1 && t.order[0] === t.last) t.order.push(t.order.shift());
      t.k = 0;
    }
    const f = t.order[t.k++]; taken.t = t; taken.last = t.last;
    t.last = f;
    return f;
  }
  const taken = { t: null, last: null };
  function putBack() { if (taken.t) { taken.t.k--; taken.t.last = taken.last; taken.t = null; } }   // (22 Dec: a take asked for while the one before still rang was used up unheard, so the same one could be heard twice running)
  function room(name, t, dur, poly) {
    const r = (ringing[name] = (ringing[name] || []).filter((e) => e > t));
    if (r.length >= poly) return false;
    r.push(t + dur);
    return true;
  }

  function play(name, o) {
    try {
      if (!live() || isMuted) return;
      const as = name;
      if (!ALL && REAL_FOR[name]) { name = REAL_FOR[name]; o = { ...o, pitch: 1 }; }   // (a recording at its own pitch)
      if (!ALL && name === 'drag') play('crackle', o);                                  // (a pull is a breath and the ember's crackle)
      { const n = his(name, o); if (n) { o = { ...o, spin: o && o.pitch, pitch: 1 }; name = n; } }
      if (o && WOMAN.has(o.who) && BY_WOMAN[name]) name = BY_WOMAN[name];
      if (!ALL && (P1[name] ? !takes(name).length : isOff(String(name)))) return;       // (he called it trash)
      if (name === 'slow_clap') { slowClap(o); return; }
      if (name.startsWith('gl_')) { gimSound(name, o); return; }   // the gimmicks' made sounds (gimmick-sound.js)
      const sp = specOf(name);
      if (!sp) return;                               // `say` and unknown names: nothing, on purpose
      if (sp.loop) { hold(name, { ...o, rate: clamp(0.55 + 0.4 * (o && o.spin || 1), 0.7, 1.35) }); return; }
      const ours = !ALL && !!P1[name], own1 = ours && sp.own, size = o && o.size || 1;
      if (ours && (sp.voice || sp.idle) && floor && floor.end > ctx.currentTime && !(floor.voice && !sp.idle && size >= floor.size + 2)) return;   // (one voice at a time: a much bigger one cuts in, never over a cough)
      const me = o && !own1 && MOUTH.test(name) ? PERSON[o.who] : null, own = !me ? null : name === 'crunch' ? me.c : name === 'cough' ? me.m : name === 'cough_f' ? me.w : null;
      const file = takeOf(name, own, me ? o.who : null);
      if (!file) return;                             // not loaded (yet) or failed: silent
      const opt = o || {};
      let gain = clamp(Number.isFinite(opt.gain) ? opt.gain : 1, 0, 3);
      const askPitch = clamp(Number.isFinite(opt.pitch) && opt.pitch > 0 ? opt.pitch : 1, 0.25, 4);
      const when = Number.isFinite(opt.at) ? Math.max(ctx.currentTime, opt.at) : ctx.currentTime;   // `at`: the check schedules ahead
      const t = when + 0.002;
      const buf = buffers[file], off = ours && sp.win ? clamp((peakAt[file] || 0) - sp.win / 2, startAt[file] || 0, Math.max(startAt[file] || 0, buf.duration - sp.win)) : startAt[file] || 0;
      const throat = me ? me.rate : !own1 && name.startsWith('laugh_') ? THROAT[opt.who] || 1 : 1, th = tone(name, opt);
      const rate = throat * (Number.isFinite(opt.rate) && opt.rate > 0 ? clamp(opt.rate, 0.25, 4) : clamp((1 + (askPitch - 1) * sp.pk) * (1 + rnd(-sp.pw, sp.pw) * (me ? 0.6 : 1)) * (own1 ? 1 : th.rate), 0.5, 2));   // (rate: the drunk-high round's laughter at half speed)
      const whole = (buf.duration - off) / rate, dur = me && name === 'drag' ? whole * me.len : ours && sp.win ? Math.min(whole, sp.win) : whole;
      if (!room(name, t, dur, sp.poly)) { putBack(); return; }
      gain *= level(name, sp) * (1 + rnd(-sp.gw, sp.gw)) * even(name, file) * th.gain * (me ? me.vol : 1) * (sp.small || (o && o.small) ? SMALL_K : 1);
      if (loudOf[file] != null) gain = Math.min(gain, Math.pow(10, (CEIL - loudOf[file]) / 20) / (ours && sp.to != null ? BUS[sp.bus] || 1 : 1));
      const s = ctx.createBufferSource();
      s.buffer = buf;
      s.playbackRate.value = rate;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + 0.0012);   // (no click where the quiet before it was cut off)
      let tail = s;
      if (ctx.createBiquadFilter) {
        if (!own1) { const B = bodyOf(name), b = ctx.createBiquadFilter(); b.type = 'peaking'; b.Q.value = 0.9; b.frequency.value = B[0] * Math.pow(B[1] / B[0], Math.random()); b.gain.value = rnd(-B[2], B[2]); tail.connect(b); tail = b; }
        if (th.lp < 15000) { const l = ctx.createBiquadFilter(); l.type = 'lowpass'; l.Q.value = 0.5; l.frequency.value = th.lp; tail.connect(l); tail = l; }
      }
      if (me && ctx.createBiquadFilter) tail = throatOf(me, tail, g, t, dur);
      tail.connect(g); tail = g;
      if (dur < whole) { g.gain.setValueAtTime(gain, t + dur * 0.72); g.gain.linearRampToValueAtTime(0.0001, t + dur); }   // (his breath is over)
      const pan = clamp(Number.isFinite(opt.pan) ? opt.pan : 0, -1, 1);
      if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); tail = p; }
      tail.connect(buses[sp.bus]);
      s.start(t, off); if (dur < whole) s.stop(t + dur + 0.02);
      if (ours && (sp.voice || sp.body)) {   // (the floor is his now; whoever had it is let down in a breath)
        if (floor && floor.end > t) { try { floor.g.gain.cancelScheduledValues(t); floor.g.gain.setTargetAtTime(0.0001, t, 0.05); } catch (e) { /* ignore */ } }
        floor = { name, voice: !!sp.voice, size, end: t + dur, g };
      }
      if ((me && name === 'drag') || (own1 && name.startsWith('breath_'))) breath[opt.who] = { g, end: t + dur };
      else if ((me || own1) && breath[opt.who] && breath[opt.who].end > t) { const p = breath[opt.who].g.gain; try { if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(t); else p.cancelScheduledValues(t); p.setTargetAtTime(0.0001, t, 0.015); } catch (e) { /* ignore */ } breath[opt.who] = null; }   // (one mouth: a cough cuts his breath off)
      if (sp.bus === 'table') breathe(name, gain, t);
      last.name = name; last.file = file; last.rate = rate; last.gain = gain; last.lp = th.lp; last.at = t;   // (for the checks)
      heard(as, name, opt, file, gain, t, dur, off);
      return t - ctx.currentTime + Math.max(0, (peakAt[file] || 0) - off) / rate;   // (how long until its loudest moment: a sneeze throws his head on it)
    } catch (e) { if (onError) onError(e); }   // a sound that fails is a sound that is not heard
  }
  const last = {}, breath = {};
  let floor = null;   // whose voice is being heard: { name, voice, size, end, g }
  // his own name for what is asked for, when he has picked something for it
  function his(name, o) { if (ALL) return null; const f = GOES[name], n = f ? f(o && o.who, o) : null; return n && has(n) ? n : null; }
  function heard(as, name, o, file, gain, at, dur, off) { if (api.onHeard) { const sp = specOf(name); api.onHeard({ as, name, who: (o && o.who) || null, seat: o && o.seat, file, at, dur, gain, lead: (peakAt[file] || 0) - (off ?? startAt[file] ?? 0), db: loudOf[file] + 20 * Math.log10(gain * (BUS[sp.bus] || BED_LEVEL) * (isFolk(sp.bus) ? FOLK_K : 1) + 1e-9) }); } }   // (test/sound-dry.mjs)
  // the one whose sound it is: his chest or nose, his brightness, his wheeze. In: a node; out: the node to go on from
  function throatOf(me, tail, g, t, dur) {
    const b = ctx.createBiquadFilter(); b.type = 'peaking'; b.Q.value = 1.1; b.frequency.value = me.f; b.gain.value = me.g; tail.connect(b);
    const h = ctx.createBiquadFilter(); h.type = 'highshelf'; h.frequency.value = 3000; h.gain.value = me.top; b.connect(h);
    if (!me.rough || !ctx.createOscillator) return h;
    const a = ctx.createGain(), o = ctx.createOscillator(), k = ctx.createGain(); a.gain.value = 1 - me.rough * 0.45; k.gain.value = me.rough * 0.45; o.type = 'triangle'; o.frequency.value = me.hz * rnd(0.88, 1.14);
    o.connect(k); k.connect(a.gain); h.connect(a); o.start(t); o.stop(t + dur + 0.05); return a;
  }
  // ---- where it is, how hard it was, what it met: its speed, its level, its low-pass
  let seatList = null;
  const notes = {}, toneOut = { rate: 1, gain: 1, lp: 20000 };
  // everyone's place on this screen: [{ pan, dist (m from his eyes) }] by seat, his own 0 (table-ear.js, several times a second)
  function seats(list) { seatList = list; }
  function placeOf(seat) { const p = seatList && seatList[seat]; return p ? p.pan : null; }
  // how far away what is asked for is: said (`dist`), or its person's (`seat`), or whoever sits where its pan points (most callers know only that)
  function distOf(o) {
    if (Number.isFinite(o.dist)) return o.dist;
    if (!seatList) return 0;
    if (Number.isInteger(o.seat) && seatList[o.seat]) return seatList[o.seat].dist;
    if (!o.pan) return 0; let best = 0.3, d = 0; for (let i = 0; i < seatList.length; i++) { const p = seatList[i]; if (!p.dist) continue; const k = Math.abs(p.pan - o.pan); if (k < best) { best = k; d = p.dist; } } return d;
  }
  // the thing a hand holds right now: what it is and how full, for the moment it is put down
  function note(name, kind, fill) { const n = notes[name] || (notes[name] = { kind: '', fill: 0.5, t: -9 }); n.kind = kind; n.fill = fill; n.t = ctx ? ctx.currentTime : 0; }
  function tone(name, o) {
    const T = toneOut, d = distOf(o); T.rate = 1; T.gain = 1; T.lp = 20000;
    if (d > 0) { T.gain = Math.pow(FAR.REF / Math.max(FAR.NEAR, d), FAR.POW); const k = clamp((d - FAR.REF) / 1.6, 0, 1); T.lp = FAR.LP[0] * Math.pow(FAR.LP[1] / FAR.LP[0], k); }
    if (Number.isFinite(o.hit)) { const h = clamp(o.hit, 0, 1); T.lp = Math.min(T.lp, 5200 * Math.pow(3.4, h)); T.rate *= 0.98 + 0.05 * h; }
    if (Number.isFinite(o.soft)) { const k = clamp(o.soft, 0, 1); T.lp *= 1 - 0.45 * k; T.rate *= 1 - 0.05 * k; T.gain *= 1 - 0.12 * k; }
    const n = notes[name];
    if (n && ctx.currentTime - n.t < 1) { const H = HEAVY[n.kind] || HEAVY.glass; T.rate *= H[0] * (1.06 - 0.13 * clamp(n.fill, 0, 1)); T.lp = Math.min(T.lp, H[1]); }
    return T;
  }
  function breathe(name, gain, t) {
    if (!radioOn || !radioBreath || !/^(card_|table_|deal|cut|glass_down|bottle_down|coin_land|pass_out)/.test(name)) return;
    const p = radioBreath.gain, to = 1 - (1 - BREATH.DOWN) * clamp(gain / 0.7, 0.25, 1);
    try { if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(t); else p.cancelScheduledValues(t); p.setTargetAtTime(to, t, BREATH.IN); p.setTargetAtTime(1, t + BREATH.HOLD, BREATH.OUT); } catch (e) { /* ignore */ }
  }
  // ---- a stream that is there while it is seen (the rakija's): on every frame it is drawn, off the frame it is gone, with its last drips after it.
  // o.fill: how full the glass under it is (the note climbs as it fills); o.into: into a glass, or beside it on the cloth (duller)
  let stream = null;
  function flow(name, on, o) {
    try {
      if (!on || !live() || isMuted) {
        if (stream) { const t = ctx.currentTime, S = stream; stream = null; S.g.gain.cancelScheduledValues(t); S.g.gain.setTargetAtTime(0.0001, t, 0.012); S.s.stop(t + 0.12); if (!isMuted && S.into && t - S.t0 > 0.25) play('pour_end', { gain: 1, pan: S.pan, dist: S.dist, at: t + 0.03 }); }
        return;
      }
      name = his(name, o) || name; const sp = specOf(name), t = ctx.currentTime, fill = clamp(o.fill || 0, 0, 1);
      if (!stream) {
        const file = takeOf(name); if (!sp || !file) return;
        const s = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter(), p = ctx.createStereoPanner ? ctx.createStereoPanner() : null, buf = buffers[file];
        s.buffer = buf; s.loop = true; s.loopStart = startAt[file] || 0; s.loopEnd = buf.duration - 0.03; f.type = 'lowpass'; f.Q.value = 0.6;
        s.connect(f); f.connect(g); if (p) { g.connect(p); p.connect(buses[sp.bus]); } else g.connect(buses[sp.bus]);
        g.gain.value = 0.0001; s.start(t, s.loopStart + Math.random() * Math.max(0, s.loopEnd - s.loopStart - 0.1));
        heard('pour', name, o, file, level(name, sp), t, 0);
        stream = { s, g, f, p, t0: t, wob: rnd(0.97, 1.03), into: false, pan: 0, dist: 0 };
      }
      const S = stream, T = tone(name, o); S.into = !!o.into; S.pan = clamp(o.pan || 0, -1, 1); S.dist = o.dist || 0;
      S.g.gain.setTargetAtTime(clamp(o.gain ?? 1, 0, 3) * level(name, sp) * T.gain, t, 0.012); S.s.playbackRate.setTargetAtTime(S.wob * (0.9 + 0.32 * fill * fill + 0.06 * fill), t, 0.05);
      S.f.frequency.setTargetAtTime(Math.min(T.lp, o.into ? 9000 : 3200), t, 0.03); if (S.p) S.p.pan.setTargetAtTime(S.pan, t, 0.03);
    } catch (e) { if (onError) onError(e); }
  }
  // a sound that lasts as long as something is being done (a pour, a drink): asked for again and again while it goes on, it loops, and it fades out by
  // itself HOLD_FOR s after the last time it was asked for
  const holds = {}, HOLD_FOR = 0.42;
  function hold(name, o) {
    try {
      if (!live() || isMuted) return;
      if (name === 'gulp') { swallow(o); return; }                // (one swallow each time it is asked for, on that frame)
      if (name === 'pour' && api.eyes) return;                    // (the stream is heard while it is seen: flow, from table-ear.js)
      name = his(name, o) || name; const sp = specOf(name), pan = clamp(o && Number.isFinite(o.pan) ? o.pan : 0, -1, 1), key = name + '|' + pan.toFixed(1), t = ctx.currentTime; let H = holds[key];
      if (!H || t > H.until + 0.25) {
        const file = takeOf(name); if (!sp || !file) return;
        const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buffers[file]; s.loop = true; s.playbackRate.value = THROAT[o && o.who] || 1; s.loopStart = (startAt[file] || 0) + Math.min(0.15, s.buffer.duration * 0.1); s.loopEnd = s.buffer.duration * 0.94;
        if (sp.loop) { s.buffer = seam(buffers[file], 0.05, 0.42, 0.3); s.loopStart = 0; s.loopEnd = s.buffer.duration; }
        g.gain.value = 0.0001; s.connect(g); let tail = g; if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); tail = p; }
        tail.connect(buses[sp.bus]); s.start(t, sp.loop ? 0 : startAt[file] || 0); H = holds[key] = { s, g, until: 0 }; heard(name, name, o, file, level(name, sp), t, 0);
      }
      const lv = clamp(o && Number.isFinite(o.gain) ? o.gain : 1, 0, 3) * level(name, sp); H.until = t + HOLD_FOR; if (sp.loop && o && o.rate) H.s.playbackRate.setTargetAtTime(o.rate, t, 0.08);
      H.g.gain.cancelScheduledValues(t); H.g.gain.setTargetAtTime(lv, t, 0.03); H.g.gain.setTargetAtTime(0.0001, H.until, 0.05); H.s.stop(H.until + 0.4);   // (stop() again moves the end)
    } catch (e) { if (onError) onError(e); }
  }
  // a drink: the sip as the glass meets his mouth, then a swallow at each gulp (per person: another's drink does not take his sip away)
  const drankAt = {};
  function swallow(o) { const k = o && o.seat != null ? o.seat : -1, t = ctx.currentTime, first = !(t - (drankAt[k] ?? -9) < 1); drankAt[k] = t; play(first ? 'sip' : 'gulp', o); }
  // the gimmicks' sounds are made, not recorded (nothing in ./sound/ is a swig or a spinning chip): one gain and pan per call
  function gimSound(name, o) {
    const opt = o || {};
    const pan = clamp(Number.isFinite(opt.pan) ? opt.pan : 0, -1, 1);
    const T = tone(name, opt), g = ctx.createGain(); g.gain.value = clamp(Number.isFinite(opt.gain) ? opt.gain : 1, 0, 3) * 0.7 * (GIM_TRIM[name] || 1) * T.gain * rnd(0.9, 1.08);
    let tail = g;
    if (T.lp < 15000 && ctx.createBiquadFilter) { const l = ctx.createBiquadFilter(); l.type = 'lowpass'; l.Q.value = 0.5; l.frequency.value = T.lp; g.connect(l); tail = l; }
    if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; tail.connect(p); tail = p; }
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
      if (roomSend) { roomSend.gain.setTargetAtTime(PS.room ? ROOM.SEND : 0, t, tc); if (PS.room) roomIn.connect(sfxOut); else roomIn.disconnect(); }   // (SOBA answers; the stadium is open air)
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
      for (const g of [musicTrip, radioDuck]) g.gain.setTargetAtTime(p.music ?? 1, t, p.fast ? 0.06 : 0.3);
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
  function setMusic(v) { musicLevel = clamp(Number.isFinite(v) ? v : 1, 0, 1); if (ctx && musicOut) try { for (const g of [musicOut, radioOut]) g.gain.setTargetAtTime(musicLevel, ctx.currentTime, 0.02); } catch (e) { /* ignore */ } }
  // LJUDI (his 22 Dec 18:37): everything out of a person, voice and body, 0..1, under ZVUCI
  function setPeople(v) { peopleLevel = clamp(Number.isFinite(v) ? v : 1, 0, 1); if (ctx && folkOut) try { for (const k of Object.keys(folkOut)) folkOut[k].gain.setTargetAtTime(FOLK_K * peopleLevel, ctx.currentTime, 0.02); } catch (e) { /* ignore */ } }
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

  const NAMES = [...new Set([...Object.keys(FILES), ...Object.keys(POOL), ...Object.keys(SPEC), 'slow_clap', 'say'])];
  const api = {
    tripBass: () => (radioT && radioOn && live() ? tripBass(radioT) : 0),   // (his picture moves with the radio's bass: tipsy.js)
    eyes: false,   // (table-ear.js is watching the table: it plays the cards)
    seats, placeOf, note, flow, last,
    has, people, bed: bed0, get voiceOn() { return !!(ctx && floor && floor.end > ctx.currentTime); },   // (his picks: is there one of this name, who sits here, the place's own sounds, is a voice being heard)
    onHeard: null,
    unlock, play, hold, crowd, stack, setPlace, get placeId() { return placeId; }, get roomOn() { return PLACE_SOUND[placeId].room; }, roomKnock: () => { if (roomSnd) roomSnd.knock(); }, setVolume, setSfx, setMusic, setPeople, musicNode, levels: () => ({ sfx: sfxLevel, music: musicLevel, people: peopleLevel, peopleGain: folkOut && folkOut.voice ? folkOut.voice.gain.value : null, sfxGain: sfxOut ? sfxOut.gain.value : null, musicGain: musicOut ? musicOut.gain.value : null }), setHaze, setTrip, trip, dispose, setPaused, addPauseHook, radioInput, radioVolume, radioPlaying, get radioOn() { return radioOn; },
    get muted() { return isMuted; },
    set muted(v) { isMuted = !!v; applyVolume(); },
    get volume() { return volume; },
    get ready() { return live(); },
    names: NAMES,
    // for the check and the curious: how many files are in, and a promise for when all have come or failed
    get loaded() { return { loaded: loadedCount - failed.size, failed: failed.size, total }; },
    whenLoaded,
  };
  return api;
}
