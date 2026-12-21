// The table's director: events and snapshots -> what each person does (acts.js), how big, at whom.
// Choices are seeded from the event itself (its type, time and seats), so every screen picks the same.
// Sizes grow with the disaster: 3 or fewer cards small, about 6 medium, 9-12 big, 15+ huge.
//
// What plays when (DIRECTION.md section 4):
//   debt (7s)      the build-up: ONE 'stack' act per person, bumped on every added 7 (closer, higher,
//                  mouths to an o); the one who laid it does his flourish, cockier each time
//   draw (penalty) the landing: watchers / the one eating / the one who did it, at the size it reached;
//                  while he is still eating, chuckles keep breaking out and his misery holds
//   draw (hunt)    ONE 'hunt' act per watcher, a beat on every card that is not a diamond, each bigger
//   paid (hunt)    the groan from everyone but the drawer
//   no move        stalling: neighbours look (2 s), fingers drum and a wrist is checked (5 s), slow clap (8 s)
//   between events the leader's little show (bigger on a streak), the last one's worry
//   taunt          the insult (the main one), a laugh, a slow clap: aimed at one seat or (target -1) at
//                  the whole table; the target answers. Pointing is held from seats[i].pointing / `point`

import { slur } from './drunk-view.js';
import { ACTS, sizeOf, isAct, styleOf, INSULTED } from './acts.js';
import { getLang } from '../i18n.js';
import { insultText } from '../insults.js';
import { hash } from './actor.js';
import { rng } from './gfx.js';
import { Social } from './social.js';
import { SIGN_T } from './gesture-acts.js';
// the answer to each sign, by temper (two each, taken in turn per person and sign, so it changes the next time).
// The middle finger: the rude flip it right back, the rest are offended or swat it away; the throat slit: a gasp,
// or the tough ones laugh and beckon "come at me"; OK: a nod, a thumb up, or a suspicious squint; the wag: who, ME?
// or an eye roll
const SIGN_ANSWERS = {
  bird: { fuse: ['birdBack', 'offended'], ruthless: ['birdBack', 'squint'], cocky: ['birdBack', 'swat'], heavy: ['swat', 'offended'], neat: ['offended', 'squint'], twitch: ['birdBack', 'offended'], pedant: ['offended', 'squint'], loud: ['birdBack', 'offended'], deadpan: ['swat', 'birdBack'], doze: ['offended', 'swat'], metal: ['birdBack', 'comeAtMe'], drama: ['offended', 'swat'] },
  slit: { fuse: ['comeAtMe', 'gasp'], ruthless: ['comeAtMe', 'squint'], cocky: ['comeAtMe', 'gasp'], heavy: ['gasp', 'comeAtMe'], neat: ['gasp', 'squint'], twitch: ['gasp', 'whoMe'], pedant: ['gasp', 'squint'], loud: ['comeAtMe', 'gasp'], deadpan: ['squint', 'comeAtMe'], doze: ['gasp', 'whoMe'], metal: ['comeAtMe', 'birdBack'], drama: ['gasp', 'offended'] },
  ok: { fuse: ['squint', 'nod'], ruthless: ['squint', 'thumbsUp'], cocky: ['thumbsUp', 'nod'], heavy: ['nod', 'thumbsUp'], neat: ['squint', 'nod'], twitch: ['thumbsUp', 'nod'], pedant: ['squint', 'nod'], loud: ['thumbsUp', 'nod'], deadpan: ['squint', 'nod'], doze: ['nod', 'thumbsUp'], metal: ['thumbsUp', 'squint'], drama: ['nod', 'thumbsUp'] },
  wag: { fuse: ['eyeRoll', 'whoMe'], ruthless: ['eyeRoll', 'squint'], cocky: ['eyeRoll', 'whoMe'], heavy: ['whoMe', 'eyeRoll'], neat: ['eyeRoll', 'whoMe'], twitch: ['whoMe', 'eyeRoll'], pedant: ['whoMe', 'eyeRoll'], loud: ['whoMe', 'eyeRoll'], deadpan: ['eyeRoll', 'whoMe'], doze: ['whoMe', 'eyeRoll'], metal: ['eyeRoll', 'whoMe'], drama: ['whoMe', 'eyeRoll'] },
};
export { SIGN_ANSWERS }; // the fun round: the table answers each other and him (also loads fun-acts.js)

const STALL_AT = [2.2, 5.0, 8.0]; // seconds with nothing happening: look, drum, slow clap
const HUNT_EAT = { 2: 1, 5: 2, 9: 3, 14: 4, 20: 4, 26: 4 }; // the drawer's own beats in a hunt (cards turned -> size)

export class Reactions {
  constructor(view, flow) {
    this.v = view; this.flow = flow;
    this.debt = null; this.hit = new Map(); // seat -> the size already reacted to for the current penalty
    this.stack = 0; this.stackTo = -1;
    this.lines = view.lines || null; this.bubbles = view.bubbles || null;
    this.lastSay = new Map();
    this.quiet = 0; this.stallStage = 0; this.turn = -1; // stalling
    this.showAt = 4 + (hash('show', view.n || 0) % 400) / 100; this.shows = 0; // standing shows
    this.social = new Social(this);
    this.signN = new Map(); this.signs = []; // the hand signs: which answer comes next per person and sign; what was signed (for the checks)
    this.insultAt = new Map(); this.insultMode = new Map(); this.todo = []; // seat -> when he was last insulted and how he took it; things to do a beat later
    // a goal out on the pitch: one or two glance over at it for a second, unless a card moment is going on
    if (view.stadium && view.stadium.onMatch) { try { if (view._actsOffMatch) view._actsOffMatch(); view._actsOffMatch = view.stadium.onMatch((m) => { if (!m || m.type !== 'goal' || this.stack > 0 || this.debt) return; const idle = this.actors.filter((a) => !a.act && !a.task); const r = rng(hash('goal', m.minute || 0, m.score ? JSON.stringify(m.score) : '')); for (let i = 0; i < 2 && idle.length; i++) { const a = idle.splice(Math.floor(r() * idle.length), 1)[0]; if (i === 0 || r() < 0.5) a.look('away', -1, 0.9 + r() * 0.5, 0.9); } }); } catch (e) { /* no match hook */ } }
  }
  get actors() { return this.v.actors.filter(Boolean); }
  rnd(ev, extra = 0) { return rng(hash(ev.type, ev.t || 0, ev.seat ?? ev.by ?? -1, ev.target ?? -1, extra)); }
  // start an act on a person, unless something bigger is still playing there
  play(a, name, o = {}, pri = 1) {
    if (!a) return null;
    const cur = a.act;
    if (cur && !cur.ended && (cur.pri || 0) > pri && cur.t < cur.dur - 0.4) return null;
    a.act = ACTS[name].make(a, { ...o, seed: o.seed ?? Math.floor(Math.random() * 1e6) });
    a.act.pri = pri;
    return a.act;
  }
  // a speech bubble from lines.js (or text given), now and then
  say(a, cat, tier, ctx, r, chance = 1, text = null) {
    if (!a || !this.v.bubbles) return;
    if (!text) {
      if (!this.lines || !this.lines.pick || r() > chance) return;
      try { text = this.lines.pick(cat, tier, { cast: a.id, rnd: r, ...ctx }); } catch (e) { text = null; }
    }
    if (!text) return;
    if (a.drunk && a.drunk.lv) text = slur(text, a.drunk.lv);   // (the drunk-high round: a Drunk friend slurs)
    const last = this.lastSay.get(a.seat) || -9;
    if (this.v.T - last < 1.2 && !ctx.force) return;
    this.lastSay.set(a.seat, this.v.T);
    this.v.bubbles.show(a, text);
  }
  nameOf(seat) { const s = this.v.snap && this.v.snap.seats && this.v.snap.seats[seat]; return s ? s.name : ''; }
  seatOf(seat) { const s = this.v.snap && this.v.snap.seats && this.v.snap.seats[seat]; return s || null; }
  owed(seat) { const s = this.seatOf(seat); if (!s) return 0; const o = s.owes; return o ? (o.left || 0) + (o.drawn || 0) : 0; }
  A(seat) { return this.v.actors[seat] || null; }
  cocky(seat) { const s = this.seatOf(seat); return s ? Math.min(1, (s.streak || 0) / 3) : 0; }
  // falling onto a neighbour: which side the nearest one sits (+1 his left) and how far he may go
  // before his head is on their shoulder (a spine angle)
  fallOf(a) {
    let side = 1, bd = 9, amt = 0.3;
    const e = a.seatInv.elements;
    for (const o of this.actors) {
      if (o === a) continue;
      const p = o.k.hc, x = p.x * e[0] + p.z * e[8] + e[12], z = p.x * e[2] + p.z * e[10] + e[14], d = Math.hypot(x, z);
      if (d < bd) { bd = d; side = Math.sign(x) || 1; amt = Math.max(0.18, Math.min(0.62, (Math.abs(x) - o.B.shW - 0.03 - a.B.headR * 0.55) / 0.46)); }
    }
    return { lean: side, leanAmt: amt };
  }
  // the watchers of a disaster at seat v, of size s
  watchers(v, s, ev, from = -1) {
    const r = this.rnd(ev, 1), list = this.actors.filter((a) => a.seat !== v && a.seat !== from);
    // the laugh spreads from a first laugher outward; faces go to each other mid-laugh (social.js)
    const plan = this.social.off ? null : this.social.planWatch(list, v, s, r);
    for (const a of list) {
      const p = plan && plan.get(a), sz = p ? p.size : s;
      const o = { size: sz, target: v, delay: p ? p.delay : 0.03 + r() * 0.28, seed: Math.floor(r() * 1e6), glances: p ? p.glances : null };
      if (sz >= 4) Object.assign(o, this.fallOf(a));
      this.play(a, 'watch', o, 2 + sz * 0.1);
    }
    const talker = list[Math.floor(r() * Math.max(1, list.length))];
    this.say(talker, 'watch_eat', s, { name: this.nameOf(v), n: this.owed(v) }, r, 0.85);
  }
  active() { this.quiet = 0; this.stallStage = 0; }
  later(secs, f) { this.todo.push({ at: this.v.T + secs, f }); }

  // ------------------------------------------------------------------------------------------------
  apply(s) {
    if (!s || !s.seats) return;
    const n = s.seats.length;
    for (const st of s.seats) {
      const a = this.A(st.seat); if (!a) continue;
      // standing: ahead sits taller and looser (more on a streak), last hunches
      const lead = s.round > 1 || (st.wins || 0) + Math.abs(st.points || 0) > 0;
      a.stand = !lead ? 0 : st.place === 1 ? 1 + 0.25 * Math.min(3, st.streak || 0) : st.place === n ? -1 : 0;
      // pointing (held while the snapshot says so)
      const p = st.pointing ?? -1;
      if (p !== (a.pointAt ?? -1)) this.point(a, p);
      a.turnLean = s.turn === st.seat ? 0.08 : 0;
    }
    if (s.turn !== this.turn) { this.turn = s.turn; this.active(); }
    if (!s.debt) { this.stack = 0; }
  }
  point(a, p) {
    a.pointAt = p; a.pointP = { at: null };
    if (p >= 0) this.play(a, 'point', { target: p, size: 1, dur: 30 }, 3);
    else if (isAct(a.act, 'point')) { a.act.lowering = true; a.act.dur = Math.min(a.act.dur, a.act.t + 0.5); } // the hand goes at once; the head stays on him half a second (his Q2 answer, 18 Dec)
  }

  event(ev) {
    const v = this.v;
    if (this.social.event(ev)) return; // (it took the event whole: the race's beaten card)
    switch (ev.type) {
      case 'play': {
        this.active();
        // every pupil snaps to the card that landed; heads follow a beat later; the ones who care lean in
        for (const a of this.actors) if (!a.act || a.act.ended) a.look('pile', -1, 0.7 + Math.random() * 0.3, 0.5);
        if (ev.jump) { const r = this.rnd(ev); for (const a of this.actors) if (a.seat !== ev.seat && r() < 0.5) this.play(a, 'watch', { size: 1, target: ev.seat, delay: r() * 0.2, seed: Math.floor(r() * 1e6) }, 1); }
        break;
      }
      case 'debt': {
        this.active();
        const r = this.rnd(ev);
        const fresh = !this.debt || this.debt.from !== ev.from || this.debt.stack !== ev.stack || ev.kind !== this.debt.kind;
        this.debt = ev; this.hit.clear();
        const targets = ev.targets || [];
        if (ev.kind === 'seven' && ev.stack >= 1) {
          // the stack builds: the whole table pulled in, more with every 7
          this.stack = ev.stack; this.stackTo = targets[0] ?? -1;
          for (const a of this.actors) if (a.seat !== ev.from) this.stackOn(a, r);
          const by = this.A(ev.from); if (by) { if (ev.stack === 1 && fresh && !this.social.off) this.play(by, 'killer', { target: targets[0] ?? -1, seed: Math.floor(r() * 1e6) }, 2.5); else this.play(by, 'did', { size: Math.min(3, ev.stack), target: targets[0] ?? -1, cocky: Math.min(1, this.cocky(ev.from) + 0.2 * (ev.stack - 1)) }, 2.5); }
          if (ev.stack >= 2) this.say(this.actors[Math.floor(r() * this.actors.length)], 'stack_up', Math.min(4, ev.stack), { n: ev.total }, r, 0.9);
        } else if (fresh) {
          const killer = (ev.kind === 'diamonds' || ev.kind === 'ten') && !this.social.off; // the killer card: the slam with a look at the victim
          const by = this.A(ev.from); if (by) this.play(by, killer ? 'killer' : 'did', { size: 1, target: targets[0] ?? -1, cocky: this.cocky(ev.from), seed: Math.floor(r() * 1e6) }, 2);
          for (const t of targets) { const a = this.A(t); if (a && ev.kind !== 'diamonds') this.play(a, 'eat', { size: 1, from: ev.from }, 1.5); }
        }
        // the viewer is hit: every head turns to him, one beat of the table leaning in at him
        if (targets.includes(v.you)) for (const a of this.actors) if (a.seat !== ev.from || ev.kind !== 'seven') this.play(a, 'hitYou', { size: 1, seed: Math.floor(r() * 1e6) }, 2.2);
        break;
      }
      case 'draw': {
        this.active();
        const seat = ev.seat, a = this.A(seat), r = this.rnd(ev, ev.eaten || 0);
        const from = this.debt ? this.debt.from : -1;
        if (ev.why === 'diamonds') { // the hunt: a beat on every card that is not a diamond, each bigger
          const n = ev.eaten || 1;
          for (const w of this.actors) {
            if (w.seat === seat) continue;
            if (isAct(w.act, 'hunt') && !w.act.ended) w.act.beat(n, r() * 0.14);
            else this.play(w, 'hunt', { n, target: seat, delay: r() * 0.14, seed: Math.floor(r() * 1e6) }, 1.8);
          }
          const es = HUNT_EAT[n] || (ev.cards && ev.cards.length > 1 ? HUNT_EAT[n - 1] : 0);
          if (a && es) this.play(a, 'eat', { size: es, from }, 2);
          if (n >= 3) this.say(this.actors.find((w) => w.seat !== seat), 'hunt_beat', sizeOf(n), { name: this.nameOf(seat), n }, r, 0.5);
          break;
        }
        if (ev.why === 'turn') break;
        // a penalty landing: react once per target at the size it reached (and again if it grew)
        const owed = Math.max(this.owed(seat), ev.eaten || 0), s = sizeOf(Math.max(owed, ev.cards.length));
        if ((this.hit.get(seat) || 0) >= s) { // he is still eating: chuckles keep breaking out round the table
          const idle = this.actors.filter((w) => w.seat !== seat && (!w.act || w.act.ended));
          if (s >= 2 && idle.length) { const w = idle[Math.floor(r() * idle.length)]; this.play(w, 'watch', { size: Math.max(1, Math.min(2, s - 2 + (r() < 0.4 ? 1 : 0))), target: seat, delay: r() * 0.3, seed: Math.floor(r() * 1e6) }, 1.2); }
          break;
        }
        this.hit.set(seat, s);
        this.stack = 0;
        this.watchers(seat, s, ev, from);
        if (a) { this.play(a, 'eat', { size: s, from }, 3); this.say(a, 'self_eat', s, { n: owed }, r, 0.6); }
        const by = this.A(from); if (by && by.seat !== seat) { if (!(isAct(by.act, 'killer') && !by.act.ended && s <= 2)) this.play(by, 'did', { size: s, target: seat, cocky: this.cocky(from) }, 3); /* (the killer card's slam and signature play out first: it is already his did) */ this.say(by, 'did_it', s, { name: this.nameOf(seat), n: owed }, r, 0.5); }
        break;
      }
      case 'paid': {
        const r = this.rnd(ev);
        if (ev.kind === 'diamonds') {
          for (const a of this.actors) if (a.seat !== ev.seat) this.play(a, 'groan', { size: sizeOf(ev.eaten || 1), target: ev.seat, delay: r() * 0.25, seed: Math.floor(r() * 1e6) }, 2);
          const d = this.A(ev.seat); if (d) this.play(d, (ev.eaten || 0) >= 14 ? 'eatStare' : 'eat', { size: (ev.eaten || 0) >= 14 ? 4 : 1, from: this.debt ? this.debt.from : -1 }, 2);
          this.say(this.actors.find((a) => a.seat !== ev.seat), 'hunt_found', 1, { name: this.nameOf(ev.seat) }, r, 0.8);
        }
        this.hit.delete(ev.seat);
        break;
      }
      case 'bounce': { // a wrong card comes back: the table mocks
        const r = this.rnd(ev);
        const a = this.A(ev.seat); if (a) this.play(a, 'eat', { size: 1 }, 2);
        for (const w of this.actors) if (w.seat !== ev.seat && r() < 0.8) this.play(w, 'watch', { size: 1, target: ev.seat, delay: r() * 0.25, seed: Math.floor(r() * 1e6) }, 1.5);
        this.say(this.actors.find((w) => w.seat !== ev.seat), 'wrong_card', 1, { name: this.nameOf(ev.seat) }, r, 0.7);
        break;
      }
      case 'block': { const r = this.rnd(ev); const a = this.A(ev.seat); if (a) this.play(a, 'eat', { size: 1, from: ev.by }, 2); const b = this.A(ev.by); if (b) this.play(b, 'did', { size: 1, target: ev.seat, cocky: this.cocky(ev.by) }, 2); this.say(this.A(ev.by) || this.actors[0], 'blocked', 1, { name: this.nameOf(ev.seat) }, r, 0.5); break; }
      case 'reverse': for (const a of this.actors) a.look('pile', -1, 0.6, 0.6); break;
      case 'pass': this.active(); break;
      case 'suit': { this.active(); const a = this.A(ev.seat); if (a) this.play(a, 'did', { size: 1, target: -1 }, 1.5); break; }
      case 'lastcard': { if (ev.seat === v.you && v.youHands && v.youHands.perform) v.youHands.perform('last'); const a = this.A(ev.seat); if (a) this.play(a, 'lastcard', { size: 1, gesture: !!a.human }, 2.5); for (const w of this.actors) if (w.seat !== ev.seat && (!w.act || w.act.ended)) w.look('seat', ev.seat, 1.0, 0.8); break; }
      case 'accuse': {
        const r = this.rnd(ev);
        if (ev.by === v.you && v.youHands && v.youHands.perform) v.youHands.perform('accuse');
        if (ev.right) { this.watchers(ev.target, 2, ev, ev.by); const t = this.A(ev.target); if (t) this.play(t, 'eat', { size: 2, from: ev.by }, 3); const b = this.A(ev.by); if (b) this.play(b, 'did', { size: 2, target: ev.target, cocky: this.cocky(ev.by) }, 3); this.say(b, 'caught', 1, { name: this.nameOf(ev.target) }, r, 0.8); this.hit.set(ev.target, 2); }
        else { const b = this.A(ev.by); if (b) this.play(b, 'eat', { size: 1 }, 2); const tg = this.A(ev.target); if (tg && !this.social.off) this.play(tg, 'gloat', { target: ev.by, delay: 0.15, seed: Math.floor(r() * 1e6) }, 2.6); for (const w of this.actors) if (w.seat !== ev.by && w.seat !== (tg && !this.social.off ? ev.target : -9)) this.play(w, 'watch', { size: 1, target: ev.by, delay: r() * 0.25, seed: Math.floor(r() * 1e6) }, 1.5); this.say(this.actors.find((w) => w.seat !== ev.by), 'wrong_accuse', 1, { name: this.nameOf(ev.by) }, r, 0.7); }
        break;
      }
      case 'openace': for (const a of this.actors) if (!a.act || a.act.ended) a.look('pile', -1, 1.0, 0.7); break;
      case 'acesteal': {
        const r = this.rnd(ev);
        this.watchers(ev.from, 4, ev, ev.by);
        const f = this.A(ev.from); if (f) this.play(f, 'eat', { size: 4, from: ev.by }, 4);
        const b = this.A(ev.by); if (b) this.play(b, 'did', { size: 4, target: ev.from, cocky: 1 }, 4);
        this.say(b || this.actors[0], 'ace_steal', 1, { name: this.nameOf(ev.by) }, r, 0.9);
        break;
      }
      case 'stall': { // the engine's own warnings (3 s and 1 s before it acts for him): at least drumming, then the clap
        this.stallTo(ev.seat, ev.left >= 2 ? 2 : 3, this.rnd(ev));
        break;
      }
      case 'taunt': {
        if (ev.kind === 'gesture') { this.sign(ev); break; }
        const r = this.rnd(ev), a = this.A(ev.by), t = ev.target ?? -1, tg = this.A(t), kind = ev.kind === 'insult' ? 'insult' : ev.kind === 'clap' ? 'clap' : 'laugh'; // (a 'point' taunt no longer exists: it plays as a laugh)
        // a clap is ironic when the engine says so (he drew, bounced or was blocked just now); with no target it is the slow one
        const ironic = kind === 'clap' ? (t >= 0 ? ev.ironic !== false && (ev.ironic === true || ev.ironic === undefined) : true) : false;
        const name = kind === 'insult' ? 'tauntInsult' : kind === 'clap' ? 'tauntClap' : 'taunt';
        if (ev.by === v.you && v.youHands && v.youHands.perform) v.youHands.perform(kind); // his own hand performs the key
        if (a) { this.play(a, name, { size: 1, target: t, ironic, gesture: !!a.human, seed: Math.floor(r() * 1e6) }, 2.6); if (ev.text) this.say(a, null, 1, { force: true }, r, 1, String(ev.line != null ? insultText(ev, getLang()) : ev.text).slice(0, 60)); else this.say(a, 'taunt_' + kind, 1, { name: this.nameOf(t) }, r, 0.8); }
        const others = this.actors.filter((w) => w.seat !== ev.by && w.seat !== t && (!w.act || w.act.ended || (w.act.pri || 0) < 1));
        const some = (n) => { const L = others.slice(), out = []; while (L.length && out.length < n) out.push(L.splice(Math.floor(r() * L.length), 1)[0]); return out; };
        if (kind === 'insult' && tg) {
          // the one insulted: hurt, offended, pretend-wounded or sulking, by who he is; harder the second time inside ten seconds
          const last = this.insultAt.get(t) ?? -99, big = v.T - last < 10; this.insultAt.set(t, v.T);
          const modes = INSULTED[tg.spec.temper] || ['hurt'], prev = this.insultMode.get(t);
          let mode = modes[r() < 0.65 ? 0 : 1] || modes[0]; if (big && mode === prev) mode = modes.find((m) => m !== prev) || mode; // not the same twice running
          this.insultMode.set(t, mode);
          this.play(tg, 'insulted', { size: 1, big, mode, target: ev.by, seed: Math.floor(r() * 1e6) }, 2.4);
          if (r() < 0.5) this.later(0.8, () => this.say(tg, 'insulted', 1, { name: this.nameOf(ev.by) }, r, 1));
          for (const w of some(r() < 0.5 ? 2 : 1)) this.play(w, 'watch', { size: big ? 2 : 1, target: t, delay: 0.7 + r() * 0.5, seed: Math.floor(r() * 1e6) }, 1.2); // one or two snicker at him
        } else if (kind === 'clap' && tg) {
          const st = this.seatOf(t), big = !!(st && st.owes && st.owes.left > 0) || (this.hit.get(t) || 0) >= 3;
          this.play(tg, 'clapped', { size: 1, ironic, big: ironic && big, target: ev.by, seed: Math.floor(r() * 1e6) }, 2);
          if (r() < 0.5) this.later(0.8, () => this.say(tg, ironic ? 'clap_ironic_reply' : 'clap_real_reply', 1, { name: this.nameOf(ev.by) }, r, 1));
          for (const w of some(1)) this.play(w, ironic ? 'watch' : 'nodAlong', { size: 1, target: t, delay: 0.5 + r() * 0.5, seed: Math.floor(r() * 1e6) }, 1.2); // one snickers / one nods along
        } else if (tg) this.play(tg, 'answer', { size: 1, target: ev.by, seed: Math.floor(r() * 1e6) }, 2);
        // a taunt at the whole table: the others look up at him
        if (t < 0) for (const w of this.actors) if (w.seat !== ev.by && (!w.act || w.act.ended)) w.look('seat', ev.by, 1.2, 0.7);
        break;
      }
      case 'point': { const a = this.A(ev.by); if (a) this.point(a, ev.target ?? -1); break; }
      case 'say': { const a = this.A(ev.seat); if (a && ev.text) this.v.bubbles && this.v.bubbles.show(a, String(ev.text).slice(0, 60)); break; }
      case 'win': {
        const r = this.rnd(ev), st = this.seatOf(ev.seat);
        for (const a of this.actors) {
          if (a.seat === ev.seat) this.play(a, 'win', { size: 1, streak: st ? st.streak || 0 : 0, dur: 6 }, 5);
          else this.play(a, 'lose', { size: 1, target: ev.seat, delay: r() * 0.4, seed: Math.floor(r() * 1e6), dur: 4.5 }, 4);
        }
        const w = this.A(ev.seat); if (w) this.say(w, 'win', 1, {}, r, 0.9);
        this.quiet = -8;
        break;
      }
      case 'newround': this.debt = null; this.hit.clear(); this.stack = 0; this.active(); for (const a of this.actors) { if (a.act) { a.act.dur = Math.min(a.act.dur, a.act.t + 0.1); } } break;
      default: break;
    }
  }
  // a hand sign (17 Dec): the signer's right hand makes it (his own first-person hand when it is his), the one it
  // is aimed at answers by temper a beat later (the same answer on every screen: seeded by the event), the
  // neighbours laugh at the middle finger, gasp at the slit
  sign(ev) {
    const v = this.v, r = this.rnd(ev, 7), g = SIGN_ANSWERS[ev.g] ? ev.g : 'bird', a = this.A(ev.by), t = ev.target ?? -1, tg = this.A(t), dur = ev.dur || SIGN_T[g];
    if (ev.by === v.you && v.youHands && v.youHands.perform) v.youHands.perform('sign', { g, dur, target: t });
    if (a) this.play(a, 'sign', { g, target: t, dur, gesture: !!a.human, seed: Math.floor(r() * 1e6) }, 3.2); // (over his own pointing, pri 3: the sign is the point)
    this.signs.push({ T: v.T, by: ev.by, target: t, g }); if (this.signs.length > 200) this.signs.shift();
    if (tg) {
      const list = (SIGN_ANSWERS[g][tg.spec.temper] || ['offended', 'squint']), key = t * 8 + Object.keys(SIGN_ANSWERS).indexOf(g);
      let k = this.signN.get(key) ?? Math.floor(r() * 2), mode = list[k % list.length]; this.signN.set(key, k + 1);
      if (mode === 'birdBack' && tg.count > 24) mode = 'offended'; // (buried in cards: both hands are on them)
      const at = 0.35 + r() * 0.25, seed = Math.floor(r() * 1e6);
      this.later(at, () => {
        if (mode === 'birdBack') this.play(tg, 'sign', { g: 'bird', target: ev.by, dur: 2.2, seed, openMin: 1.05 }, 3.1);
        else if (mode === 'squint' || mode === 'whoMe' || mode === 'swat') this.play(tg, 'pointAnswer', { mode, target: ev.by, seed, openMin: 1.05 }, 3.1);
        else this.play(tg, 'signAnswer', { mode, target: ev.by, seed, openMin: 1.05 }, 3.1);
        this.signs.push({ T: v.T, answer: mode, seat: t, to: ev.by, g });
      });
      if ((g === 'bird' || g === 'slit') && r() < 0.5) this.later(at + 0.6, () => this.say(tg, 'insulted', 1, { name: this.nameOf(ev.by) }, r, 1));
    }
    const others = this.actors.filter((w) => w.seat !== ev.by && w.seat !== t && (!w.act || w.act.ended || (w.act.pri || 0) < 1));
    const some = (n) => { const L = others.slice(), out = []; while (L.length && out.length < n) out.push(L.splice(Math.floor(r() * L.length), 1)[0]); return out; };
    if (g === 'bird' && t >= 0) for (const w of some(r() < 0.5 ? 2 : 1)) this.play(w, 'watch', { size: 2, target: t, delay: 0.6 + r() * 0.5, seed: Math.floor(r() * 1e6), openMin: 0.9 }, 1.2); // the neighbours laugh at whoever got it
    else if (g === 'slit' && t >= 0) for (const w of some(1)) this.play(w, 'gasp', { delay: 0.5 + r() * 0.3, seed: Math.floor(r() * 1e6) }, 1.2);
    else if (g === 'wag' && t >= 0) for (const w of some(1)) this.play(w, 'watch', { size: 1, target: t, delay: 0.7 + r() * 0.4, seed: Math.floor(r() * 1e6), openMin: 0.9 }, 1.2);
    else if (g === 'ok' && t >= 0) for (const w of some(1)) this.play(w, 'follow', { from: ev.by === v.you ? -2 : ev.by, target: t === v.you ? -2 : t, dur: 1.7, delay: 0.25 + r() * 0.2, seed: Math.floor(r() * 1e6), openMin: 0.9 }, 1.2); // (a sign turns the target and one or two others: the OK too)
    if (t < 0) for (const w of this.actors) if (w.seat !== ev.by && (!w.act || w.act.ended)) w.look('seat', ev.by, 1.4, 0.6); // at the table: they all look up at him
  }
  // the 7-stack on one person: bump the act he is in, or start it
  stackOn(a, r) {
    const victim = a.seat === this.stackTo;
    if (isAct(a.act, 'stack') && !a.act.ended) a.act.bump(this.stack, victim, this.stackTo);
    else this.play(a, 'stack', { size: this.stack, victim, target: this.stackTo, dur: 2.6, delay: r ? r() * 0.12 : 0, seed: r ? Math.floor(r() * 1e6) : 1 }, 1.5);
  }
  // stalling at `seat`, stage 1..3
  stallTo(seat, stage, r) {
    const n = this.v.n, others = this.actors.filter((a) => a.seat !== seat);
    if (!others.length) return;
    const near = (a) => { const d = ((a.seat - seat) % n + n) % n; return d === 1 || d === n - 1; };
    const clapper = others.find((a) => styleOf(a).did === 'clap') || others[Math.floor(r() * others.length)];
    for (const a of others) {
      if (a.act && !a.act.ended && (a.act.pri || 0) > 1.2) continue;
      if (stage === 1) { if (near(a) || r() < 0.35) this.play(a, 'stall', { size: 1, target: seat, delay: r() * 0.5, seed: Math.floor(r() * 1e6) }, 1); }
      else if (stage === 2) this.play(a, 'stall', { size: near(a) || r() < 0.6 ? 2 : 1, target: seat, delay: r() * 0.6, seed: Math.floor(r() * 1e6) }, 1.1);
      else this.play(a, 'stall', { size: a === clapper || r() < 0.35 ? 3 : 2, target: seat, delay: r() * 0.5, seed: Math.floor(r() * 1e6) }, 1.2);
    }
    if (stage >= 2) this.say(others[0], 'stall', 1, { name: this.nameOf(seat) }, r, stage >= 3 ? 0.8 : 0.4);
  }

  update(dt, W) {
    const v = this.v, s = v.snap;
    this.social.update(dt, W);
    if (this.todo.length) { const due = this.todo.filter((x) => v.T >= x.at); if (due.length) { this.todo = this.todo.filter((x) => v.T < x.at); for (const x of due) x.f(); } }
    // a 7-stack still standing keeps the table pulled in (and whoever was knocked out of it comes back)
    if (this.stack > 0) for (const a of this.actors) {
      if (isAct(a.act, 'stack')) { if (a.act.t > a.act.dur - 0.6) a.act.dur = a.act.t + 0.6; }
      else if ((!a.act || a.act.ended) && this.debt && a.seat !== this.debt.from) this.stackOn(a, null);
    }
    if (!s || !s.seats || s.phase !== 'play') return;
    // someone still eating a big one: his misery holds for as long as he owes
    for (const st of s.seats) {
      const a = this.A(st.seat); if (!a || (a.act && !a.act.ended)) continue;
      const h = this.hit.get(st.seat) || 0, o = st.owes;
      if (h >= 3 && o && o.left > 0 && o.kind !== 'diamonds') this.play(a, 'eat', { size: h - 1, from: this.debt ? this.debt.from : -1, seed: hash('still', st.seat, o.left) % 1e6 }, 1);
    }
    // stalling: nothing has happened for a while
    this.quiet += dt;
    const seat = s.turn;
    if (seat >= 0 && this.stack === 0) {
      const stage = this.quiet > STALL_AT[2] ? 3 : this.quiet > STALL_AT[1] ? 2 : this.quiet > STALL_AT[0] ? 1 : 0;
      if (stage > this.stallStage) { this.stallStage = stage; this.stallTo(seat, stage, rng(hash('stall', seat, stage, s.round || 0, s.landings || 0))); }
      else if (stage === 3 && this.quiet > STALL_AT[2] + 3.6) { this.quiet = STALL_AT[2]; this.stallTo(seat, 3, rng(hash('stall3', seat, Math.floor(v.T)))); }
    }
    // standing, between events: the leader's little show (bigger on a streak), the last one's worry
    this.showAt -= dt;
    if (this.showAt <= 0) {
      const r = rng(hash('show', this.shows++, s.round || 0)); this.showAt = 6.5 + r() * 5;
      const n = s.seats.length, last = s.seats.find((x) => x.place === n), first = s.seats.find((x) => x.place === 1);
      for (const st of [first, last]) {
        const a = st && this.A(st.seat); if (!a || a.act || a.task || !a.stand) continue;
        if (a.stand > 0) this.play(a, 'cocky', { size: (st.streak || 0) >= 2 ? 3 : 1, target: last && last.seat !== st.seat && r() < 0.6 ? last.seat : -1, seed: Math.floor(r() * 1e6) }, 0.5);
        else if (first && first.seat !== st.seat && r() < 0.45 && !this.social.off) this.play(a, 'glare', { target: first.seat, dur: 1.8, seed: Math.floor(r() * 1e6) }, 0.5); // the last one glares at the first
        else if (r() < 0.7) this.play(a, 'fret', { size: 1, seed: Math.floor(r() * 1e6) }, 0.5);
      }
    }
  }
}
