// WHAT IS IN HIS HAND, on this page: chosen on the wheel (Q held: wheel.js, look.js; Q tapped: the last two things change places), put away by itself while he does anything but walk, back when he walks again.
// What everybody holds is the house's (rule.js, state.held); what a thing is and does is its entry in list.js. main.js makes one of these, asks step() before the bodies move, and gives it the buttons.
import { THINGS, FAKES, thing, places } from './list.js';
import { Pointer, WHEEL } from './wheel.js';
import { WheelLook } from './look.js';
import { rule, gone } from './rule.js';
export const USE = 'house/held';
export class Held {
  // o: { S: state.held, door, save, test, name(word) -> the word, body(id) -> gait.js Body | null, down(id): he lies, may(): the wheel may open, busy(): something of the house is in his hand (a beer) and has to go first, changed(id, was, now, t), list: what there is here (left out: everything), things: what list.js calls `o` }
  constructor(o) { Object.assign(this, o); this.cur = ''; this.prev = ''; this.out = ''; this.T = 0; this.at = -9; this.said = ''; this.last = {}; this.q = null; this.used = new Set(); this.look = new WheelLook((t) => (t.name ? t.name : this.name(t.word))); this.list = this.test ? [...THINGS, ...FAKES] : o.list || THINGS;   // (the pistol too, with the club as before it: his 1 Jan 01:14; it was only ever to go from the doorman's table)
    this.door.on('act', ({ use, msg, id, t }) => { if (use !== USE) return; const r = rule(this.S, msg, id); if (r) this.changed(id, r.was, r.now, t); }); this.door.on('leave', ({ id }) => gone(this.S, id)); }
  has(id) { const h = this.save.get('has'); return h === 'all' || h.includes(id) || (this.test && id.startsWith('proba')); }
  get my() { return this.door.me && this.door.me.id; }
  // who holds what, for whoever asks: his own at once, the others' as the house knows it
  of(id) { return id === this.my ? this.out : this.S[id] || ''; }
  get now() { return this.out; } get it() { return thing(this.out); }
  // --- choosing
  pick(id) { if (id === this.cur || (id && !this.has(id))) return; this.busy(); this.prev = this.cur; this.cur = id; const t = this.list.find((q) => q.id === id); if (t && t.group) this.last[t.group] = t; }
  toggle(id) { this.pick(this.cur === id ? '' : id); }
  open() { if (this.q || !this.may()) return; this.q = new Pointer(); this.P = places((id) => this.has(id), this.list); this.shown = false; }
  close() { const q = this.q; if (!q) return; this.cancel(); const e = q.end(); if (!e) return; if (e === 'swap') { this.pick(this.prev); return; } const p = this.P[e.place]; if (!p) return; const t = e.item >= 0 ? p.list[e.item] : (p.group && p.list.includes(this.last[p.group]) && this.last[p.group]) || p.list[0]; this.pick(t.id); }
  cancel() { this.q = null; this.look.close(); }
  // the mouse while Q is down: true, it is the wheel's and not his eyes'
  mouse(dt, dx, dy) { const q = this.q; if (!q) return false; if (!this.may()) { this.cancel(); return false; } q.step(dt, dx, dy, (p) => (this.P[p] ? this.P[p].list.length : 0)); if (!this.shown && (q.t >= WHEEL.SHOW)) { this.shown = true; this.look.open(this.P, (g) => this.last[g], this.cur); } if (this.shown) this.look.step(q); return true; }
  // --- a picture. free: he is on his feet with free hands; walks: false while he sits, plays, rides
  // forced: what comes out whatever he does (the watch at a table: table.js)
  step(dt, free, walks, forced) {
    this.T += dt; const c = thing(this.cur); if (!walks && c && c.back === false) { this.prev = this.cur; this.cur = ''; } this.show(forced ?? (free ? this.cur : '')); const t = this.it; if (t && t.hold) t.hold(this.things); this.tell();
  }
  show(id) { if (id === this.out) return; const a = this.it; this.out = id; if (a && a.away) a.away(this.things); const b = this.it; if (b && b.pick) b.pick(this.things); }
  // the house is told till it knows (a line that broke, a refresh, two halves of a house: always what he really holds)
  tell() { if (!this.my || !this.door.people.has(this.my) || (this.S[this.my] || '') === this.out || (this.said === this.out && this.T - this.at < 1)) return; this.said = this.out; this.at = this.T; this.door.act(USE, { w: this.out }); }
  // he goes where the house isn't (the casino town): at once, no picture comes after this
  stow() { this.cancel(); const c = thing(this.cur); if (c && c.back === false) { this.prev = this.cur; this.cur = ''; } this.show(''); this.said = null; this.tell(); }
  // he comes from the house into the town, or back, with this in his hand (coins, the watch); empty hands stay what they were
  carry(id) { if (id === this.cur) return; if (this.cur) this.prev = this.cur; this.cur = id; const t = thing(id); if (t && t.group) this.last[t.group] = t; }
  // everybody's hands know what they hold (gait.js `inHand`, and `has` for whoever draws the thing)
  bodies() { for (const p of this.door.people.values()) { const b = this.body(p.id); if (!b) continue; const w = p.use || this.down(p.id) ? '' : this.of(p.id), t = thing(w); b.has = w; b.inHand = (t && !t.worn && t.arm) || null; } }
  // --- the buttons. true: the thing in his hand had it
  left() { const t = this.it; if (!t || !t.left) return false; this.used.add(t.id); return t.left(this.things); }
  right() { const t = this.it; return !!t && !!t.right && t.right(this.things); }
  wheel(by) { const t = this.it; return !!t && !!t.wheel && t.wheel(this.things, by); }
  get ask() { const t = this.it; return t && t.ask && !this.used.has(t.id) ? this.name(t.ask) : ''; }
}
