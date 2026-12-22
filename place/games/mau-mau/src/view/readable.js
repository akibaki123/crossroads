// Readable from the other seats (17 Dec; his words: "others see that the cards selected are slightly rised in others
// hands the same way they get slightly elevated in your hands when you click them ... it would be cool if its game is a
// bit more readable for others what each person is doing"). Everything here only changes what the OTHER people at the
// table look like; nothing in the rules or in your own hand depends on it, and none of it carries a card's face.
//
//   - a person's selection: the ids of the cards he has clicked up in his own fan travel to the other screens
//     (net/session.js 'sel', at most 4, ids only); here they rise in his fan, the same little amount his own do on his
//     screen, and settle back when he puts them back or plays
//   - a bot's selection: two or more cards it is about to play stand raised in its fan for BOT_TIMES.SELECT first
//     (the reach event carries `from` and `ids`; flow.js holds the hand back until `from`)
//   - a person choosing a symbol after a jack: his head goes between his cards and the table while he thinks
//
// flow.js asks `liftOf(id)` for each card of a fan (metres along that card's own up, in the fan's frame).
import { spring } from './gfx.js';

export const SEL_LIFT = 0.07; // m along the card's own up (a card is 0.126 m tall). His own picked cards rise 0.045 m at 0.6 m from his eye (handui.js); a fan across the table is seen from 1.5 m, so the same lift would be lost there
const SEL_STALE = 4; // s: a selection nobody has repeated for this long is dropped (the sender repeats about once a second)

export class Readable {
  constructor(view, flow) {
    this.v = view; this.flow = flow;
    this.sel = {}; // seat -> { ids, n, t } as the person's screen said it
    this.sp = new Map(); // card id -> { x, v } the lift's spring, 0..1
    this.want = new Set(); this.pickAt = 0;
  }
  // a person's selection arrives (view.setSel)
  setSel(seat, ids, n = 0) {
    if (seat === this.v.you || !Array.isArray(ids)) return;
    const r = this.sel[seat];
    if (r && n < r.n) return; // an older one that came late
    this.sel[seat] = { ids: ids.slice(0, 4), n, t: this.v.T };
  }
  // the cards of a person's selection that are in his fan right now (ids only)
  selIds(seat) {
    const r = this.sel[seat]; if (!r) return [];
    return r.ids.filter((id) => this.flow.fans[seat] && this.flow.fans[seat].includes(id) && this.flow.inFan(id));
  }
  event(ev) {
    if (ev.type === 'play' && ev.seat != null) delete this.sel[ev.seat];
    if (ev.type === 'newround' || ev.type === 'join' || ev.type === 'leave') this.sel = {};
  }
  apply(snap) {
    if (!snap || !snap.seats) return;
    if (snap.phase !== 'play') this.sel = {};
    for (const st of snap.seats) { const r = this.sel[st.seat]; if (r && (!st.human || st.seat === this.v.you)) delete this.sel[st.seat]; }
  }
  update(dt) {
    const T = this.v.T, want = this.want; want.clear();
    for (const k in this.sel) {
      const r = this.sel[k];
      if (T - r.t > SEL_STALE) { delete this.sel[k]; continue; }
      for (const id of this.selIds(+k)) want.add(id);
    }
    // a bot's cards, picked out for its swipe: raised until the hand has them
    for (const k in this.flow.reaching) {
      const t = this.flow.reaching[k];
      if (t && t.o && t.o.sel && !t.attached && !t.released && !t.o.cancel) for (const id of t.ids) want.add(id);
    }
    for (const id of want) if (!this.sp.has(id)) this.sp.set(id, { x: 0, v: 0 });
    for (const [id, s] of this.sp) {
      spring(s, want.has(id) ? 1 : 0, 380, 26, dt); // the same spring his own cards use (handui.js)
      if (!want.has(id) && Math.abs(s.x) < 0.002 && Math.abs(s.v) < 0.02) this.sp.delete(id);
    }
    this.thinking(dt);
  }
  // metres this card stands out of its fan
  liftOf(id) { const s = this.sp.get(id); return s ? s.x * SEL_LIFT : 0; }
  // the one choosing a symbol: his head goes from his cards to the table and back, the way you think what to call
  thinking(dt) {
    const s = this.v.snap; if (!s || s.phase !== 'play' || s.pickingSuit == null || s.pickingSuit < 0 || s.pickingSuit === this.v.you || s.pause) { this.pickSeat = -1; return; }
    const a = this.v.actors[s.pickingSuit]; if (!a || (a.act && !a.act.ended) || (a.task && !a.task.done)) return;
    if (this.pickSeat !== s.pickingSuit) { this.pickSeat = s.pickingSuit; this.pickAt = 0; this.pickK = 0; }
    this.pickAt -= dt;
    if (this.pickAt <= 0) { // own cards for a moment, then the jack on the pile, a longer look
      this.pickK = (this.pickK || 0) + 1;
      if (this.pickK % 2) { a.look('own', -1, 1.0 + 0.4 * ((this.pickK * 7) % 3) / 3, 0.6); this.pickAt = 1.0; } else { a.look('pile', -1, 1.5, 0.75); this.pickAt = 1.5; }
    }
  }
}
