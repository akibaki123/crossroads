// A card turned round in someone's hand (the flip round, 17 Dec; his words: "pressing right click on a card you
// are holding should turn it around ... so others can see what it is"; and "bots react to a shown card").
// The table's answer to a `flip` event that turns a card's face out: everyone who can see it looks at it; how big
// the answer is goes with the card: a joker, a 7 or the 2 of diamonds (the cards that make someone eat) aimed at
// the next player gets a squint or a gasp from him and a smirk from the one showing it; anything else a glance.
// At most one line per shown card (the one aimed at, a watcher, or the bot that showed it, teasing). Choices are
// seeded from the event, so every screen shows the same.
import { hash } from './actor.js';
import { rng } from './gfx.js';

// the cards that hurt: shown to the next player they are a threat
export const isThreat = (c) => !!c && (c.rank === 'JK' || c.rank === '7' || (c.rank === '2' && c.suit === 'D'));
const TOUGH = new Set(['fuse', 'ruthless', 'cocky', 'metal', 'deadpan', 'pedant']); // squint at it; the rest gasp
const AGAIN = 20; // seconds before the same card shown again by the same hand gets another line

export class Shown {
  constructor(view) { this.v = view; this.lineAt = new Map(); this.log = []; }
  event(ev) {
    if (ev.type !== 'flip' || !ev.on || !ev.card || !ev.card.rank) return;
    const v = this.v, R = v.reactions; if (!R) return;
    const n = v.n || 0; if (n < 2) return;
    const r = rng(hash('flip', ev.t || 0, ev.seat, ev.card.id));
    const dir = v.snap && v.snap.dir === -1 ? -1 : 1, next = ((ev.seat + dir) % n + n) % n;
    const big = isThreat(ev.card), holder = R.A(ev.seat), aimed = R.A(next);
    const others = R.actors.filter((a) => a.seat !== ev.seat);
    const rec = { T: v.T, seat: ev.seat, id: ev.card.id, big, next, looks: [], acts: [], line: null };
    // everyone else looks at it once it has turned (a beat apart; the ones busy with something big stay on it)
    for (const a of others) {
      const busy = a.act && !a.act.ended && (a.act.pri || 0) >= 2.4;
      if (busy) continue;
      if (a.act && !a.act.ended && (a.act.pri || 0) < 2) a.act.dur = Math.min(a.act.dur, a.act.t + 0.25); // a small thing (drumming at a slow player, fretting) gives way to the card
      const d = 0.3 + r() * 0.35;
      R.later(d, () => a.look('hand', ev.seat, big ? 1.6 + r() * 0.6 : 0.9 + r() * 0.5, big ? 0.85 : 0.7));
      rec.looks.push(a.seat);
    }
    // the one it is aimed at: a threat makes him squint at the holder (I'm watching you) or gasp
    if (big && aimed && aimed !== holder) {
      const tough = TOUGH.has(aimed.spec.temper), seed = Math.floor(r() * 1e6);
      R.later(0.55 + r() * 0.2, () => {
        if (tough) R.play(aimed, r() < 0.5 ? 'watching' : 'answerSquint', { target: ev.seat, seed }, 2.2);
        else R.play(aimed, 'signAnswer', { mode: 'gasp', target: ev.seat, seed }, 2.2);
      });
      rec.acts.push(['aimed', aimed.seat, tough ? 'squint' : 'gasp']);
      // one more snickers at the doomed one
      const by = others.filter((a) => a !== aimed && (!a.act || a.act.ended));
      if (by.length && r() < 0.6) { const w = by[Math.floor(r() * by.length)]; R.later(0.9 + r() * 0.4, () => R.play(w, 'watch', { size: 1, target: next, seed: Math.floor(r() * 1e6) }, 1.2)); rec.acts.push(['snicker', w.seat]); }
    }
    // the one showing it (a bot, or a friend's character): a smirk at whoever it is for
    if (holder && big) { R.later(0.35, () => R.play(holder, 'did', { size: 1, target: next, cocky: 1, seed: Math.floor(r() * 1e6) }, 2)); rec.acts.push(['holder', holder.seat]); }
    // one line at most: the bot that showed it teases now and then, otherwise the one it is aimed at, or a watcher
    const key = ev.seat + ':' + ev.card.id, last = this.lineAt.get(key) ?? -99;
    if (v.T - last >= AGAIN) {
      const talkers = others.filter((a) => !a.human);
      let who = null, cat = 'card_shown', ctx = { name: R.nameOf(ev.seat) };
      if (holder && !holder.human && r() < (big ? 0.4 : 0.25)) { who = holder; cat = 'card_tease'; ctx = { name: R.nameOf(next) }; }
      else if (r() < (big ? 0.85 : 0.4) && talkers.length) who = big && aimed && !aimed.human && aimed !== holder ? aimed : talkers[Math.floor(r() * talkers.length)];
      if (who) {
        this.lineAt.set(key, v.T);
        const tier = big ? 2 : 1;
        R.later(cat === 'card_tease' ? 0.5 : 0.9 + r() * 0.4, () => R.say(who, cat, tier, ctx, r, 1));
        rec.line = [who.seat, cat, tier];
      }
    }
    this.log.push(rec); if (this.log.length > 100) this.log.shift();
  }
}
