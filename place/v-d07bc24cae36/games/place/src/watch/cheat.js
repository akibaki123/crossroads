// CHEATING WITH THE HOLOGRAM WATCH AT A TABLE, for any game at any table (pure; his 30 and 31 Dec: "just imagine irl what would happen if somebody had that watch"). It knows nothing of cards or chips. The rule: a watch that is OPEN while
// its owner sits at a table is cheating, whatever it shows. Whoever sits at the same table may point at him while it is open and GRACE s after: caught. Pointing at somebody who did nothing: wrong, once a round.
// WHAT BEING CAUGHT MEANS IS THE GAME'S: point() only says what it was. Poker (rooms/poker/club.js) lets the bouncer take him away; Mau Mau puts ten cards into his hand (his 31 Dec; table.js), nobody is thrown out.
// To plug a game in: on the ONE page that runs the table, new Cheats({ now, holo: (id) => door.holoOf(id), secret, tell }); step(P) some times a second with P: Map id -> { table } of everybody who sits; when somebody points (seated.js says at whom)
//   const r = cheats.point(by, at, P)   // 'caught' | 'wrong' | null
// and the game does what it wants with it; out(at) if he is to count for nothing until he has left his chair; round(table) when a new round begins. On every page: watch/seated.js.
//   secret(id) -> what the one who is looked at has shown just now (his lifted cards), or null; tell(id, x | null): to one page alone, and only to who sits there with the hologram before him: nobody else ever hears it.
export const GRACE = 4;   // s after the hologram went out in which he can still be pointed at
export class Cheats {
  constructor(o) { Object.assign(this, { secret: () => null, tell() {}, ...o }); this.last = new Map(); this.gone = new Map(); this.used = new Set(); this.seen = new Map(); }
  forget() { this.last.clear(); this.gone.clear(); this.used.clear(); this.seen.clear(); }
  isOut(id) { return this.gone.has(id); } out(id) { this.gone.set(id, this.now()); this.last.delete(id); }
  round(table) { for (const k of [...this.used]) if (k.startsWith(table + ':')) this.used.delete(k); }
  step(P) {
    const t = this.now(); for (const id of [...this.gone.keys()]) if (!P.has(id)) this.gone.delete(id);
    for (const id of P.keys()) { const h = this.holo(id); if (h && h.o) this.last.set(id, t); }
    const want = new Map(); for (const [id, p] of P) { const h = this.holo(id); if (!h || !h.o || this.gone.has(id)) continue; const x = P.has(h.t) ? this.secret(h.t) : null; if (!x) continue; want.set(id, x); for (const [o, q] of P) if (o !== id && o !== h.t && q.table === p.table && !want.has(o)) want.set(o, x); }
    for (const [id, x] of want) { const k = JSON.stringify(x); if (this.seen.get(id) !== k) { this.seen.set(id, k); this.tell(id, x); } } for (const id of [...this.seen.keys()]) if (!want.has(id)) { this.seen.delete(id); this.tell(id, null); }
  }
  point(by, at, P) {
    const a = P.get(by), b = P.get(at), k = a && a.table + ':' + by; if (!a || !b || by === at || a.table !== b.table || this.gone.has(by) || this.gone.has(at)) return null;
    if (this.last.has(at) && this.now() - this.last.get(at) <= GRACE) return 'caught'; if (this.used.has(k)) return null; this.used.add(k); return 'wrong';
  }
}
