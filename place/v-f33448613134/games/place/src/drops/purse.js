// HIS OWN POCKET on the floor of the house (src/save.js: gold, and `floor`: { id: his purse's name, out: [what he dropped and nobody has confirmed yet], got: [what he was paid for] }). Pure but for the save it is given.
// Paid at once and in one piece with the note of what for, so a refresh, a line that drops or a keeper who goes in the middle finds either both or neither: what he threw and nobody heard of is said again, what he was given is
// counted once however often it is told.
import { known, find } from './rule.js';
const rnd = (n) => Array.from(globalThis.crypto.getRandomValues(new Uint8Array(n)), (b) => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join(''), GOT = 700;
export class Purse {
  constructor(save) { this.save = save; if (!this.f.id) save.set({ floor: { ...this.f, id: rnd(10) } }); this.at = 0; }
  get f() { return this.save.get('floor'); } get id() { return this.f.id; } get gold() { return this.save.get('gold'); }
  // out of his pocket: -> the thing with its name, or null (he hasn't got that much)
  drop(c) { if (this.gold < c.v) return null; this.at = performance.now() / 1000; const q = { ...c, i: this.id.slice(0, 4) + rnd(8), p: this.id }; this.save.set({ gold: this.gold - c.v, floor: { ...this.f, out: [...this.f.out, q] } }); return q; }
  // what the floor says now: -> { plus: what came into his pocket, fix: names that lie there though he has them (said to the others) }
  settle(S) { const f = this.f, got = new Set(f.got), out = f.out.filter((c) => !known(S, c.i)), news = S.done.filter((d) => d[1] === f.id && !got.has(d[0])), plus = news.reduce((n, d) => n + d[2], 0); if (news.length || out.length !== f.out.length) this.save.set({ gold: this.gold + plus, floor: { ...f, out, got: [...f.got, ...news.map((d) => d[0])].slice(-GOT) } }); return { plus, news, fix: S.L.filter((c) => got.has(c.i)).map((c) => c.i) }; }
  // said again every few seconds till the house has it
  again(t, S) { if (t - this.at < 3) return []; this.at = t; return this.f.out.filter((c) => !find(S, c.i)); }
}
