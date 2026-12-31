// The table as one conversation (the talk round, 22 Dec). One moment, one person, one intention: a BEAT is
//   { who, to, feeling, size, line, voice, moment }
// and his face, his body, his bubble and his voice all start from it in the same frame. reactions.js tells this file what happened; this file
// decides whether anybody has something to say about it (lines.js: his own words, true, not said tonight), who, and when: one at a time, a big
// thing cuts a small one off, and after somebody spoke there is quiet unless something happens. Silence is allowed.
//
//   ate / said / ...  the moments (reactions.js calls them)          say(cat ...)  the props' files asking for a line (R.say goes here)
//   update(dt)        starts what is due; between turns: stories told in pieces, bets, tonight's big one remembered
//   body / face       hooks actor.js calls on every person every frame: while he talks his mouth makes the words, his brows and eyes the feeling
//   asked             every voice asked for: { who, cast, kind, size, word } at the frame his mouth opens. People's voices are silent until he
//                     picks real ones (audio.js HIS PICKS): view.onVoice (sound-director.js voice()) is the socket
//
// TONIGHT remembers the evening by person (cast), not by seat, so a rebuilt table (a friend joining) and a new game keep it.
// Choices are seeded from the event and from how many lines were said, never from Math.random, so every screen hears nearly the same evening.
import { bodyIdOf } from './custom.js';
import { options, SAYS, STORIES, RESUME, parse } from '../lines.js';
import { REPLIES } from '../insults.js';
import { slur } from './drunk-view.js';
import { hash } from './actor.js';
import { rng } from './gfx.js';

const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const WOMEN = new Set(['mica', 'cica', 'seka']);
// how the talk is paced (seconds). QUIET: the silence after a line before the next one may start, by how much it matters (0 idle, 1 small, 2 a real
// thing, 3 big, 4 somebody pressed a key); LIFE: a bubble stays for the talking and TAIL more
export const PACE_T = { QUIET: [8.5, 2.6, 0.6, 0.1, 0], TAIL: 0.95, MIN: 1.8, MAX: 5.2, SYL: 0.165, COMMA: 0.14, STOP: 0.26, WAIT: 2.4, IDLE_FROM: 9, PIECE: 14, STORY: 5, STORIES: 95, BET: 75 };

// ---- the face of each feeling: o the mouth making the words, c the mouth shut on it (between sentences and until the bubble goes)
const FACE = {
  L: { o: 'laugh', c: 'grin', lift: 0.45, brow: -0.15, low: 0.55 },
  S: { o: 'grin', c: 'smirk', lift: 0.45, brow: 0, lid: 0.3, asym: 0.5 },
  D: { o: 'open', c: 'line', lift: 0.05, brow: 0.05, lid: 0.38, asym: 0.75, amp: 0.45 },
  R: { o: 'shout', c: 'grit', lift: -0.05, brow: 0.95 },
  B: { o: 'aw', c: 'frown', lift: 0.2, brow: -0.85, lid: 0.3, amp: 0.5 },
  H: { o: 'aw', c: 'wobble', lift: 0.45, brow: -0.9, low: 0.35, amp: 0.6 },
  O: { o: 'open', c: 'pressed', lift: 0.7, brow: 0.45, amp: 0.9 },
  X: { o: 'aw', c: 'o', lift: 1, brow: -0.1, pop: 1.18 },
  F: { o: 'o', c: 'wobble', lift: 0.8, brow: -0.7, pop: 1.1 },
  Y: { o: 'sneer', c: 'smirk', lift: -0.1, brow: 0.7, lid: 0.42, low: 0.35 },
  P: { o: 'grin', c: 'smile', lift: 0.7, brow: 0, low: 0.4, lid: 0.15 },
  T: { o: 'open', c: 'smile', lift: 0.35, brow: 0, amp: 0.75 },
  W: { o: 'open', c: 'smile', lift: 0.5, brow: -0.25, low: 0.45, amp: 0.6 },
  Z: { o: 'aw', c: 'line', lift: 0.75, brow: -0.2, lid: 0.12, asym: 0.4, amp: 0.55 },
};
export const OPEN = new Set(['laugh', 'grin', 'open', 'shout', 'aw', 'o', 'sneer', 'snarl', 'bleh', 'grit']);
const VOICE = { L: 'laugh', R: 'shout', B: 'groan', H: 'whine', X: 'gasp', F: 'gasp' };   // (the rest: 'word')
// what a body without words sounds like when its mouth opens: the acts that are heard
const ACT_VOICE = { watch: ['laugh', 'L'], hunt: ['laugh', 'L'], groan: ['groan', 'B'], gasp: ['gasp', 'X'], eat: ['groan', 'B'], taunt: ['laugh', 'L'], win: ['cheer', 'P'], lose: ['groan', 'B'], insulted: ['whine', 'H'], stack: ['gasp', 'X'] };
// which feelings an act already playing carries (anything else is replaced, or the line is not said): nobody laughs hard under a dry line
const CARRIES = { Watch: (a) => (a.size >= 2 ? 'L' : 'LSDPWT'), Hunt: (a) => ((a.size || 1) >= 2 ? 'L' : 'LSD'), Eat: () => 'BDHZT', Did: () => 'SPLYWD', Killer: () => 'SPY', Gloat: () => 'SPLW', Win: () => 'PLSXWTDZO', Lose: () => 'BRHODWSFLYZ', Groan: () => 'BD',
  Stall: () => 'DSZTR', Taunt: (a) => (a.kind === 'insult' ? 'RYOS' : a.kind === 'clap' ? 'DSLW' : 'L'), Insulted: (a) => ({ offended: 'OR', hurt: 'HB', drama: 'HOB', sulk: 'ODH' })[a.mode] || 'HO', Clapped: (a) => (a.ironic ? 'DOYS' : 'PWXZLT'), Glare: () => 'RYOD', Watching: () => 'YDS',
  Gasp: () => 'XF', Fret: () => 'FB', Cocky: () => 'SPTDW', Stack: () => 'XLFDS', Answer: () => 'ODRSY', Thumbs: () => 'SD', Pat: () => 'WST', LastCard: () => 'SPTY',
  PointAnswer: (a) => ({ squint: 'YDO', pointBack: 'RO', swat: 'OR', whoMe: 'OXHF' })[a.mode] || '', SignAnswer: (a) => ({ offended: 'O', comeAtMe: 'RLY', gasp: 'XF', eyeRoll: 'DO', nod: 'SW', thumbsUp: 'SW' })[a.mode] || '' };
const BUSY = new Set(['swig', 'drink', 'pour', 'toast', 'phone', 'gtoke', 'chipEat', 'show', 'sign', 'flick', 'seed', 'lunge', 'burned', 'drenched', 'flinch', 'noticed']);   // (his mouth or his hands are taken: he talks after)
// the free hand of somebody who just talks: by who he is, two or three in turn
const HANDS = { zoki: ['tap', 'throw', 'dismiss'], mica: ['wag', 'cover', 'shrug'], gaga: ['gun', 'chairback', 'throw'], baja: ['shrug', 'grip', 'belly'], cica: ['count', 'talkHand', 'dismiss'], laki: ['throw', 'drum', 'shrug'], profa: ['count', 'forehead', 'tap'], kum: ['throw', 'hug', 'pound'], seka: ['dismiss', 'phone', 'shrug'], deda: ['shrug', 'wag', 'grip'], zile: ['hornsUp', 'fist', 'throw'], sef: ['kiss', 'throw', 'headhand'] };
// the old names the props' files and the flip round ask by
const ALIAS = { card_shown: 'shown', card_tease: 'tease', watch_eat: 'see', taunt_laugh: 'mock', taunt_insult: 'insult', taunt_clap: 'clap', insulted: 'back' };

// the words into sound: when each syllable opens the mouth (seconds from the start), and when he is done
export function syllables(text) {
  const out = []; let t = 0.02;
  for (const w of String(text).split(/\s+/)) {
    const n = Math.max(1, Math.min(6, (w.toLowerCase().match(/[aeiouyàáâéèêíóöúüæ]+/g) || ['a']).length - (/[^l]e[.,!?"']*$/i.test(w) && w.length > 3 ? 1 : 0) || 1)), loud = /[A-Z]{3,}/.test(w), d = PACE_T.SYL * (loud ? 1.2 : 1);
    if (/[a-z0-9]/i.test(w)) for (let i = 0; i < n; i++) { out.push([t, t + d, loud ? 1.2 : i === 0 ? 1 : 0.72]); t += d; }
    t += /[.!?]["']?$/.test(w) ? PACE_T.STOP : /[,:;]$/.test(w) ? PACE_T.COMMA : 0.02;
  }
  return { list: out, end: out.length ? out[out.length - 1][1] : 0.3 };
}

class Tonight {
  constructor() { this.used = new Set(); this.pen = {}; this.pair = {}; this.foe = {}; this.said = {}; this.n = 0; this.story = null; this.told = {}; this.bet = null; this.big = null; this.lastBy = null; this.lastIdle = ''; this.wins = {}; }
  ate(v, by, n, T) {
    this.pen[v] = (this.pen[v] || 0) + 1;
    if (by && by !== v) { const k = by + '>' + v; this.pair[k] = (this.pair[k] || 0) + 1; this.foe[v] = { by, T }; }
    if (n >= 8 && (!this.big || n >= this.big.n || this.big.told)) this.big = { v, n, T, told: false };
  }
  got(by, v) { return this.pair[by + '>' + v] || 0; }
  isFoe(who, of) { const f = this.foe[who]; return !!f && f.by === of; }
}

export class Talk {
  constructor(R) {
    this.R = R; this.v = R.v; this.ev = R.v.tonight || (R.v.tonight = new Tonight());
    this.cur = null; this.due = []; this.endAt = -9; this.lastAt = -9; this.asked = []; this.log = []; this.idleAt = 0; this.live = new Map(); this.skipLook = 0;
    this.on = !!(R.v.bubbles && R.v.lines);   // (a view made without the words says nothing: the old checks)
    for (const a of R.v.actors) if (a) a.talk = this;
  }
  get T() { return this.v.T; }
  A(seat) { return this.v.actors[seat] || null; }
  idOf(seat) { const s = this.v.snap && this.v.snap.seats && this.v.snap.seats[seat], a = this.A(seat); return a ? a.id : s ? bodyIdOf(s.cast) || 'you' : 'you'; }
  seatOf(id) { const s = this.v.snap && this.v.snap.seats; if (!s) return -1; for (const st of s) if (this.idOf(st.seat) === id) return st.seat; return -1; }
  can(a) { return !!a && !a.human && !(a.drunk && a.drunk.out); }                 // (a friend's own mouth is his: his person only says what he does on purpose)
  facts(to, extra = {}) { return to >= 0 ? { name: this.R.nameOf(to), about: this.idOf(to), she: WOMEN.has(this.idOf(to)), ...extra } : { ...extra }; }

  // ---------------------------------------------------------------------------------------------- who has something to say
  // cands: [{ a, moments, to, c, w }] -> the best line of the best person: about exactly this, from somebody who has not just spoken
  choose(cands, r) {
    let best = null; const E = this.ev, mean = E.n / Math.max(1, this.R.actors.length);
    for (const q of cands) {
      if (!this.can(q.a) || !q.moments.length || (this.cur && this.cur.who === q.a.seat)) continue;   // (he is still on his last sentence)
      const since = this.T - (E.said[q.a.id + '@'] ?? -99), tired = Math.max(0, 2.6 * (1 - since / 18)) + 0.12 * Math.max(0, (E.said[q.a.id] || 0) - mean);
      for (const o of options(q.a.id, q.moments, q.c || {}, E.used)) {
        const k = o.k + (q.w || 0) - tired + r() * 1.8;
        if (!best || k > best.k) best = { ...o, k, a: q.a, to: q.to ?? -1 };
      }
    }
    return best;
  }
  // may something that matters this much start now? the wait before it, or -1. A bigger thing cuts off a smaller one
  room(pri) {
    const c = this.cur;
    if (c) { const left = c.end - this.T; if (pri > c.pri && (c.idle ? pri >= 2 : pri >= 3 && left > 1.2)) return 0; return pri > c.pri && left <= 1.6 ? left + 0.05 : -1; }   // (nearly done: let him finish)
    if (this.due.some((d) => d.pri >= pri)) return -1;
    return this.T - this.endAt >= PACE_T.QUIET[pri] ? 0 : pri >= 3 ? Math.max(0, this.endAt + 0.1 - this.T) : -1;
  }
  // a line asked for: delay s from now, said by whoever has the best one. Returns the beat (reactions.js keeps his body free for it) or null
  open(cands, { pri = 2, delay = 0.25, size = 1, r, chance = 1, reply = null } = {}) {
    if (!this.on) return null;
    const roll = r(); if (roll > chance) return null;
    const w = this.room(pri); if (w < 0) return null;
    const o = this.choose(cands, r); if (!o) return null;
    return this.put({ who: o.a.seat, to: o.to, feeling: o.feeling, size, line: o.text, key: o.key, moment: o.moment, pri, reply, seed: Math.floor(r() * 1e6), doer: !!cands.find((q) => q.a === o.a).doer }, delay + w);
  }
  put(b, delay) {
    b.at = this.T + delay; b.born = this.T; this.due = this.due.filter((d) => d.pri > b.pri); this.due.push(b);
    return b;
  }

  // ---------------------------------------------------------------------------------------------- a beat begins: everything at once
  start(b) {
    const a = this.A(b.who), R = this.R, v = this.v; if (!a || !this.can(a) && !b.own) return false;
    if (b.idle && this.busyTable()) return false;
    const act = a.act && !a.act.ended ? a.act : null;
    if ((act && BUSY.has(act.tag) || a.task) && !b.own) return 'wait';   // (a card on its way to the pile: his head is down over it; he talks when it lies)
    if (this.cur) this.cut();
    let text = b.line; const lv = a.drunk && a.drunk.lv; if (lv && !b.own) text = slur(text, lv);
    const s = syllables(text), life = clamp(s.end + PACE_T.TAIL, PACE_T.MIN, PACE_T.MAX);
    b.t0 = this.T; b.syl = s.list; b.talkEnd = s.end; b.life = life; b.end = this.T + Math.min(life, s.end + 0.45); b.gone = this.T + life;   // (the floor is free a breath after the last word: an answer comes while his words still hang there)
     b.text = text; b.voice = VOICE[b.feeling] || 'word'; b.voiced = false;
    // his body: the act he is in when it carries this feeling, else the feeling's own
    const carries = act && (CARRIES[act.constructor.name] || (() => ''))(act);
    if (!(carries && carries.includes(b.feeling)) && !b.own) { if (!this.embody(a, b, act)) return false; }
    if (a.act) a.act.line0 = b;
    if (b.key) this.ev.used.add(b.key); a.beat = b; this.cur = b; this.live.set(a, b); this.ev.said[a.id] = (this.ev.said[a.id] || 0) + 1; this.ev.said[a.id + '@'] = this.T; this.ev.n++; this.ev.lastBy = a.id;
    if (!a.act || a.act.ended) a.look(b.to === v.you || b.to < 0 ? (b.to < 0 ? 'you' : 'you') : 'seat', b.to, life, 0.75);
    v.bubbles.show(a, text, { life, feeling: b.feeling, size: b.size, to: b.to, why: b.moment });
    this.log.push({ T: this.T, seat: b.who, id: a.id, to: b.to, feeling: b.feeling, text, moment: b.moment, beat: b }); if (this.log.length > 800) this.log.shift();
    this.listen(a, b); if (b.after) b.after();
    return true;
  }
  cut() { // somebody bigger: his bubble goes at once and his mouth shuts
    const b = this.cur; if (!b) return; const L = this.v.bubbles.list, a = this.A(b.who); if (L) for (const q of L) if (q.a === a) q.t = Math.max(q.t, q.life - 0.15);
    b.end = this.T; this.live.delete(a); if (a && a.beat === b) a.beat = null; this.cur = null; b.reply = null; if (b.story && this.T < b.t0 + b.talkEnd * 0.8) { b.undo(); this.ev.used.delete(b.key); b.unheard = true; }   // (a piece of a story nobody got to hear is told again)
  }
  // the feeling's own act (acts.js by name). false: he is in something he cannot leave
  embody(a, b, act) {
    const R = this.R, to = b.to, t = { target: to, seed: b.seed, delay: 0 }, drama = a.spec.temper === 'drama' || a.spec.temper === 'loud' || a.spec.temper === 'cocky', alt = (b.seed % 100) / 100; let n = null, o = t;
    switch (b.feeling) {
      case 'L': n = 'watch'; o = { ...t, size: Math.max(2, Math.min(3, b.size)) }; break;
      case 'S': n = b.doer ? 'did' : to >= 0 && alt < 0.6 ? 'gloat' : 'watch'; o = { ...t, size: 1, cocky: 0.6 }; break;
      case 'D': if (to >= 0 && alt < 0.3) { n = 'pointAnswer'; o = { ...t, mode: 'squint' }; } else if (alt < 0.5) { n = 'signAnswer'; o = { ...t, mode: 'eyeRoll' }; } break;
      case 'R': if (to >= 0) n = 'tauntInsult'; else { n = 'insulted'; o = { ...t, mode: 'offended', size: b.size >= 3 ? 2 : 1 }; } break;
      case 'B': n = 'eat'; o = { ...t, from: to, size: 1 }; break;
      case 'H': n = 'insulted'; o = { ...t, mode: drama ? 'drama' : 'hurt', size: 1 }; break;
      case 'O': n = 'signAnswer'; o = { ...t, mode: 'offended' }; break;
      case 'X': case 'F': n = 'signAnswer'; o = { ...t, mode: 'gasp' }; break;
      case 'Y': n = to >= 0 ? 'watching' : 'glare'; break;
      case 'P': n = 'clappedProud'; break;
      case 'W': if (to >= 0 && alt < 0.35) { n = 'patAir'; } break;
      default: break;
    }
    if (act && (act.pri || 0) >= 3.3) return false;
    const pri = b.pri >= 2 ? 2.75 : 2.15;   // (small talk gives way to a finger or a card, an answer to a big thing does not)
    if (n) { if (!R.play(a, n, o, pri)) { a.act = null; if (!R.play(a, n, o, pri)) return false; } a.act.talk = true; }
    else { if (act) { act.release(); a.act = null; } b.hands = HANDS[a.id] || ['shrug']; b.hand = b.seed % 3; b.handAt = this.T; }
    return true;
  }
  // may this act start on him now? While he talks only one that carries the line's feeling; a thing that really happens to him (3 and up) shuts him up
  allows(a, act, pri) {
    const b = this.live.get(a); if (!b || this.T >= b.t0 + b.talkEnd ) return true;
    if (/^(Point|Noticed|PointAnswer)$/.test(act.constructor.name)) return true;   // (his finger goes with any words; one pointed at him turns his head in the middle of them)
    const c = (CARRIES[act.constructor.name] || (() => ''))(act); if (c.includes(b.feeling)) return true;
    if (pri < 3 || (act.constructor.name === 'Eat' && act.size < 3)) return false;   // (two cards do not stop anybody's mouth)
    b.shut = true; if (this.cur === b) this.cut(); return true;
  }
  // the others: whoever is not busy turns to him, the one he talks to first; nobody talks over nobody
  listen(a, b) {
    const you = this.v.you, r = rng(b.seed + 5);
    for (const o of this.R.actors) {
      if (o === a || (o.drunk && o.drunk.out)) continue;
      const d = o.seat === b.to ? 0.06 : 0.14 + r() * 0.32, len = Math.max(1, b.life - d - (o.seat === b.to ? 0 : r() * 0.9));
      const turn = () => {
        if (this.cur !== b) return; const act = o.act && !o.act.ended ? o.act : null;
        o.hear = b;
        if (!act) { if (o.gaze.kind !== 'seat' || o.gaze.seat !== b.who) o.look('seat', b.who, len, o.seat === b.to ? 0.9 : 0.75); }
        else if ((act.pri || 0) < 1.6) { act.faceTo = b.who; act._gUntil = this.T + len; }
      };
      this.R.later(d, turn); this.R.later(d + 0.45, turn);   // (a card landing in between pulls every eye to the pile: they come back to him)
    }
    void you;
  }

  // ---------------------------------------------------------------------------------------------- every frame
  update() {
    const T = this.T; if (!this.on) return;
    if (this.cur && T >= this.cur.end) { const b = this.cur; this.cur = null; this.endAt = T; if (b.reply) b.reply(b); }
    if (this.cur && this.cur.to >= 0 && T - this.cur.t0 > 0.3 && T < this.cur.t0 + this.cur.talkEnd) { // the one spoken to keeps his eyes on him while he talks, whatever else wants them
      const b = this.cur, o = this.A(b.to), act = o && o.act && !o.act.ended ? o.act : null;
      if (o && !o.task && !(o.drunk && o.drunk.out) && !(o.gaze.kind === 'seat' && o.gaze.seat === b.who)) { if (!act) o.look('seat', b.who, b.t0 + b.talkEnd - T + 0.3, 0.9); else if ((act.pri || 0) < 1.6) { act.faceTo = b.who; act._gUntil = b.t0 + b.talkEnd; } }
    }
    for (const [a, b] of this.live) if (T >= b.gone) this.live.delete(a);   // (his face keeps it until the bubble goes)
    for (let i = 0; i < this.due.length; i++) {
      const b = this.due[i]; if (T < b.at) continue;
      if (this.cur && this.cur.pri >= b.pri) { if (T - b.born > PACE_T.WAIT) this.due.splice(i--, 1); continue; }
      const ok = this.start(b);
      if (ok === 'wait' && T - b.at < PACE_T.WAIT) continue;
      this.due.splice(i--, 1);
    }
    // whoever was busy when the words began (a card, a laugh) turns to him when his own business is over (the movement round: his hands and head have more to do now)
    if (this.cur) for (const o of this.R.actors) { const b = this.cur; if (o.hear !== b) continue; const act = o.act && !o.act.ended ? o.act : null;
      if (act && (act.pri || 0) >= 1.6 || o.task) { o.hearBusy = true; continue; }
      if (act) { if (o.hearBusy) { act.faceTo = b.who; act._gUntil = b.t0 + b.life; o.hearBusy = false; } } else if (o.hearBusy) { o.hearBusy = false; o.look('seat', b.who, Math.max(0.5, b.t0 + b.life - T - 0.3), o.seat === b.to ? 0.9 : 0.75); } }
    this.idle(T);
  }

  // ---- hooks on a person (actor.js): his shoulders and head go with the words; then his face
  body(a, add) {
    const b = this.live.get(a); if (!b) return; const u = this.T - b.t0;
    const m = this.mouth(b, u); add.hPitch += 0.07 * m * (b.feeling === 'R' || b.size >= 3 ? 1.5 : 1); add.shrugL += 0.008 * m; add.shrugR += 0.008 * m;
    if (b.hands && (!a.act || a.act.ended) && !a.task && !a.remoteOn && a.count <= 24 && u < b.talkEnd && this.T >= b.handAt) { const o = b.to >= 0 && this.A(b.to); a.setMove(-1, b.hands[b.hand++ % b.hands.length], { at: o ? o.k.hc : a.W ? a.W.cam : a.k.hc, beat: 0, lazy: true, jab: 1, shape: 'fist', f: 3, n: 2, per: 0.4, high: 0.4 }, 0.3); b.handAt = this.T + 1.25; a.backTo = a.T + Math.min(1.5, b.talkEnd - u + 0.3); }
    if (b.hands && b.to >= 0 && (!a.act || a.act.ended)) add.lean += 0.08 * clamp(u / 0.3, 0, 1) * clamp((b.gone - this.T) / 0.4, 0, 1);
  }
  mouth(b, u) { for (const s of b.syl) if (u >= s[0] && u < s[1]) return s[2] * Math.sin(Math.PI * (u - s[0]) / (s[1] - s[0])); return 0; }
  face(a) {
    const b = this.live.get(a);
    if (b) {
      const F = FACE[b.feeling] || FACE.T, m = a.mood, u = this.T - b.t0; let near = false; for (const s of b.syl) if (u >= s[0] - 0.05 && u < s[1] + 0.09) { near = true; break; }
      m.mouth = near ? F.o : F.c; m.open = near ? 0.12 + (F.amp || 1) * (0.25 + 0.65 * this.mouth(b, u)) : 0.25; m.until = a.T + 0.12;
      m.brow = F.brow; m.lift = F.lift + 0.12 * (near ? this.mouth(b, u) : 0); m.lid = F.lid || 0; m.low = F.low || 0; m.asym = F.asym || 0; if (b.to >= 0 && a.act && a.act.sideOf) m.mside = a.act.sideOf(b.to);
      a.sleepy = Math.min(a.sleepy || 0, 0.15); a.squeeze = b.feeling === 'L' ? Math.min(a.squeeze || 0, u < b.talkEnd ? 0.35 : 1) : 0; if (F.pop) a.pop = F.pop;   // (nobody talks with his eyes shut)
      if (!b.voiced && near) this.ask(a, b, b.voice, b.size, b.text);
      return;
    }
    // a body that laughs, groans or gasps without words: heard once, when its mouth opens
    const act = a.act; if (!act || act.ended || act.t < 0) return;
    if (act.voice === undefined) { const k = act.constructor.name.toLowerCase(), q = ACT_VOICE[k]; act.voice = q ? { kind: act.kind === 'insult' ? 'word' : act.kind === 'clap' ? null : q[0], done: false } : null; if (q && !act.line0) act.line0 = a.beat = { who: a.seat, to: act.target ?? -1, feeling: q[1], size: act.size || 1, line: null, voice: act.voice.kind, moment: k, t0: this.T }; }
    if (act.voice && act.voice.kind && !act.voice.done && a.mood.until > a.T && (OPEN.has(a.mood.mouth) || (a.id === 'seka' && act.size >= 2 && /^(smile|chew)$/.test(a.mood.mouth))) && a.mood.open >= 0.3) { act.voice.done = true; if (!(act.line0 && act.line0.line)) this.ask(a, act.line0, act.voice.kind, act.size || 1, null); }
  }
  ask(a, b, kind, size, word) {
    b.voiced = true; const q = { T: this.T, who: a.seat, cast: a.id, kind, size, word: word || null, feeling: b.feeling, beat: b }; this.asked.push(q); if (this.asked.length > 400) this.asked.shift();
    if (this.v.onVoice) try { this.v.onVoice(q); } catch (e) { /* sound is optional */ }
  }

  // ---------------------------------------------------------------------------------------------- the moments
  // somebody eats: seat, how many he will have eaten, who did it. Returns the beat, so that person's body is left to it
  ate(seat, n, from, r, s) {
    const E = this.ev, v = this.idOf(seat), by = from >= 0 && from !== seat ? this.idOf(from) : null, foeBefore = by && E.isFoe(by, v);
    const watch = this.R.actors.filter((a) => a.seat !== seat && a.seat !== from).map((a) => [a, E.isFoe(a.id, v)]);
    E.ate(v, by, n, this.T); if (foeBefore) delete E.foe[by];
    if (!this.on) return null;
    const pen = E.pen[v], pair = by ? E.got(by, v) : 0, vic = this.A(seat), doer = by ? this.A(from) : null, big = n >= 14 ? ['see4', 'see3'] : n >= 9 ? ['see3'] : null;
    // a bet somebody made about this
    const B = E.bet; let settle = null; if (B && B.on && n >= 2) {
      E.bet = null; const won = B.x === v, w = this.A(this.seatOf(won ? B.a : B.b)), l = this.A(this.seatOf(won ? B.b : B.a)), first = w && w.seat !== seat ? w : l, pay = first === w ? 'betWon' : 'betLost', other = first === w ? l : w;
      if (first && other) settle = (delay) => this.open([{ a: first, moments: [pay], to: other.seat, c: this.facts(other.seat) }], { pri: 3, delay, size: 2, r, reply: (q) => this.reply(q, [{ a: other, moments: [first === w ? 'betLost' : 'betWon'], to: first.seat, c: this.facts(first.seat) }], r, 0.75) });
      if (settle && n < 9) { const b = settle(0.9); if (b) return b; }   // (nine cards are bigger than any bet: first those, then the money)
    }
    const cV = this.facts(seat, { n }), cands = [];
    if (doer) cands.push({ a: doer, doer: true, to: seat, w: 0.4, c: { ...cV, th: pair }, moments: [...(foeBefore ? ['didFoe'] : []), ...(pair >= 3 ? ['didAgain'] : []), ...(n >= 9 ? ['did3'] : ['did'])] });
    for (const [a, foe] of watch) cands.push({ a, to: seat, c: { ...cV, th: pen }, moments: [...(big && n >= 14 ? big : []), ...(foe ? ['seeFoe'] : []), ...(pen >= 3 ? ['seeAgain'] : []), ...(big && n < 14 ? big : []), ...(big ? [] : ['see'])] });
    const own = { a: vic, to: from, c: { ...this.facts(from, { n }), th: pair }, moments: [...(pair >= 3 ? ['selfAgain'] : []), n >= 9 ? 'self3' : 'self'] };
    if (vic) cands.push(own);
    const reply = (q) => {
      if (settle && n >= 9 && settle(0.15)) return;
      if (vic && q.who !== seat) this.reply(q, [{ ...own, to: q.who, c: { ...own.c, ...(q.who === from ? {} : { name: this.R.nameOf(q.who), about: this.idOf(q.who), th: 0 }) }, moments: q.who === from ? own.moments : [own.moments[own.moments.length - 1], 'back'] }], r, s >= 3 ? 0.8 : 0.45);
      else if (q.who === seat) this.reply(q, cands.filter((c) => c.a !== vic), r, s >= 3 ? 0.8 : 0.45);
    };
    return this.open(cands, { pri: s >= 3 ? 3 : 2, delay: s >= 3 ? 1.0 : 0.3, size: s, r, chance: s >= 3 ? 1 : s === 2 ? 0.95 : pen >= 3 || foeBefore ? 0.9 : 0.7, reply });
  }
  // an answer, right behind the line it answers (or nothing)
  reply(q, cands, r, chance, delay = 0.12) { if (r() > chance || this.cur || this.due.length) return null; const o = this.choose(cands, r); if (!o) return null; return this.put({ who: o.a.seat, to: o.to, feeling: o.feeling, size: q.size, line: o.text, key: o.key, moment: o.moment, pri: Math.max(1, q.pri - 0.5), seed: Math.floor(r() * 1e6) }, delay); }
  // one moment, some people who may speak, one line: about `to`
  about(moment, to, list, r, o = {}) { const m = Array.isArray(moment) ? moment : [moment]; return this.open(list.filter(Boolean).map((a) => ({ a, moments: m, to: o.to ?? to, c: this.facts(to, o.c), w: o.w })), { r, ...o }); }
  // the props' files (R.say): this person, this kind of line, about the one named
  say(a, cat, ctx = {}, r, chance = 1) {
    const m = ALIAS[cat] || cat; let to = -1; if (ctx.name && this.v.snap && this.v.snap.seats) { const st = this.v.snap.seats.find((x) => x.name === ctx.name); if (st) to = st.seat; }
    const self = to === a.seat; return this.open([{ a, moments: [m], to: self ? -1 : to, c: to >= 0 ? this.facts(to, { n: ctx.n }) : { ...ctx } }], { pri: ctx.force ? 3 : 2, delay: 0.02, size: m === 'gim_out' || m === 'gim_chug' ? 2 : 1, r, chance });
  }
  // words that are somebody's own (an insult off the wheel, a typed line): said now, over anybody
  own(a, text, to, feeling = 'R') { if (!this.v.bubbles || !a) return; this.due = this.due.filter((d) => d.who !== a.seat); this.start({ who: a.seat, to, feeling, size: 2, line: text, key: null, moment: 'own', pri: 4, own: true, seed: 1 }); }
  // the one insulted answers: to his very line when he has not yet tonight, else in his own way
  answer(tg, by, line, r, chance = 0.8, back = 'back') {
    if (!this.on || !this.can(tg) || r() > chance) return;
    const L = Number.isInteger(line) && REPLIES[line] && REPLIES[line][tg.id], tag = tg.id + '/r' + line, name = this.R.nameOf(by);
    let b = null;
    if (L && !this.ev.used.has(tag)) { const p = parse(L, 'back'); b = { feeling: p.feeling, line: p.text.replace(/\{name\}/g, name), key: tag, moment: 'reply' }; }
    else { const o = this.choose([{ a: tg, moments: [back], to: by, c: this.facts(by) }], r); if (o) b = { feeling: o.feeling, line: o.text, key: o.key, moment: o.moment }; }
    if (b) this.put({ who: tg.seat, to: by, size: 1, pri: 3, seed: Math.floor(r() * 1e6), ...b }, Math.max(0.9, this.cur ? this.cur.end - this.T + 0.05 : 0));
  }

  // ---------------------------------------------------------------------------------------------- between turns
  idle(T) {
    const s = this.v.snap, E = this.ev; if (!s || s.phase !== 'play' || s.pause || this.cur || this.due.length || T < PACE_T.IDLE_FROM) return;
    if (this.busyTable()) return;                                                                     // (something is happening)
    const tale = !!E.story && T - E.story.at >= PACE_T.PIECE && T - this.endAt >= PACE_T.STORY;          // (a story begun goes on before anything new)
    if ((T - this.endAt < PACE_T.QUIET[0] && !tale) || T < this.idleAt) return;
    const r = rng(hash('idle', E.n, E.used.size, s.round || 0)); this.idleAt = T + 1.5 + r() * 2;
    const L = this.R.actors.filter((a) => this.can(a) && a.seat !== s.turn && !a.task && (!a.act || a.act.ended || (a.act.pri || 0) < 1.6)); if (!L.length) return;
    // a story once begun goes on
    if (tale) { const a = L.find((x) => x.id === E.story.id); if (a) return void this.piece(a, r); if (T - this.endAt < PACE_T.QUIET[0]) return; }
    const n = s.seats.length, ways = [];
    if (E.big && !E.big.told && T - E.big.T > 40) ways.push(['after', 2]);
    if (!E.bet && n >= 3 && L.length >= 2 && T - (E.betAt ?? -99) > PACE_T.BET) ways.push(['bet', 0.9]);
    if (!E.story && T - (E.storyAt ?? -99) > PACE_T.STORIES) ways.push(['story', 1.6]);
    if (s.round > 1 && s.seats.some((x) => x.wins)) ways.push(['top', 0.6], ['last', 0.6]);
    let x = r() * ways.reduce((q, w) => q + w[1], 0), way = null; for (const w of ways) { x -= w[1]; if (x <= 0) { way = w[0]; break; } } if (!way) return;
    let b = null;
    if (way === 'after') { E.big.told = true; const v = this.seatOf(E.big.v); if (v >= 0) b = this.about('after', v, L.filter((a) => a.seat !== v), r, { pri: 1, c: { n: E.big.n } }); }
    else if (way === 'bet') {
      const a = L[Math.floor(r() * L.length)], q = L.filter((o) => o !== a), t = q[Math.floor(r() * q.length)], xs = s.seats.filter((o) => o.seat !== a.seat && o.seat !== t.seat), x3 = xs[Math.floor(r() * xs.length)];
      const c = { ...this.facts(t.seat), x: this.R.nameOf(x3.seat) }, xid = this.idOf(x3.seat);
      b = this.open([{ a, moments: ['bet'], to: t.seat, c }], { pri: 1, r, reply: (z) => { const y = this.reply(z, [{ a: t, moments: ['take'], to: a.seat, c: this.facts(a.seat) }], r, 1); E.betAt = this.T; if (y) y.after = () => { E.bet = { on: true, a: a.id, b: t.id, x: xid, T: this.T }; }; } });
    } else if (way === 'story') { const c = L.filter((a) => (E.told[a.id] || 0) < STORIES[a.id].length); if (c.length) { const k = Math.min(...c.map((a) => E.told[a.id] || 0)), f = c.filter((a) => (E.told[a.id] || 0) === k), a = f[Math.floor(r() * f.length)]; E.story = { id: a.id, k, i: 0, at: -99 }; this.piece(a, r); b = true; } }
    else { const st = way === 'top' ? s.seats.find((q) => q.place === 1) : s.seats.find((q) => q.place === n), a = st && L.find((q) => q.seat === st.seat); if (a) b = this.about(way, -1, [a], r, { pri: 1, size: 1 }); }
    if (b) E.lastIdle = way;
  }
  // cards are being eaten, or about to be: no time for stories
  busyTable() { const s = this.v.snap; return this.R.stack > 0 || (!!s && !!s.seats && s.seats.some((x) => x.owes && x.owes.left > 0)); }
  piece(a, r) {
    const E = this.ev, S = E.story, parts = STORIES[a.id][S.k], i = S.i, last = i === parts.length - 1, p = parse(parts[i], ''), gap = i > 0 && !last && this.T - S.at > 40, pre = gap && (RESUME[a.id] + ' ' + p.text).length <= 54 ? RESUME[a.id] + ' ' : '';
    this.put({ who: a.seat, to: -1, feeling: p.feeling, size: last ? 2 : 1, line: pre + p.text, key: `${a.id}/s${S.k}.${i}`, moment: last ? 'punchline' : 'story', pri: last ? 2 : 1, story: true, idle: true, seed: Math.floor(r() * 1e6),
      undo: () => { S.i = i; S.at = this.T; E.story = S; if (last) E.told[a.id]--; },
      after: () => { S.at = this.T; S.i = i + 1; if (last) { E.told[a.id] = (E.told[a.id] || 0) + 1; E.story = null; E.storyAt = this.T; } },
      reply: () => { const o = this.R.actors.filter((w) => w !== a && this.can(w) && (!w.act || w.act.ended || (w.act.pri || 0) < 1.6));
        if (last) { o.sort((x, y) => hash(x.id, S.k) - hash(y.id, S.k)).forEach((w, k) => { if (k < 2) this.R.play(w, 'watch', { size: k === 0 ? 2 : 1, target: a.seat, delay: 0.1 + k * 0.45, seed: k + 3 }, 1.5); }); return; }
        if (i > 0) this.reply({ size: 1, pri: 1.5 }, o.map((w) => ({ a: w, moments: ['heckle'], to: a.seat, c: this.facts(a.seat) })), r, 0.45); } }, 0.05);
  }
}
export { SAYS };
