// THE WHEEL (Q) FOR WHOEVER SITS AT A TABLE where the hologram watch may be used: poker in the town and in the club, Mau Mau in the club (his 2 Jan 2027: "it should still remain like it normally is a Q thing you open and then you click it", and no word of it anywhere on the screen).
// It is the same wheel with the same things; only the watch does something here. Hold Q, go to it, click it or let Q go; the same again, or a short tap on Q, puts it away. While it is open the mouse is the wheel's alone: nothing under it is touched, and the click that
// chose is not heard by the table either, down or up. Nothing else waits for it: the clock of whoever's turn it is runs on.
import { Pointer, WHEEL } from './wheel.js';
import { places } from './list.js';
export class TableWheel {
  // held: index.js's (what he has, how it is drawn) · up(): his watch is up · set(on): up with it, or away · over: 'z-index' it is drawn at, where something stands before it
  constructor(o) { Object.assign(this, o); this.q = null; this.shown = this.eat = false; }
  open() { const H = this.held; if (this.q || H.q) return; this.q = new Pointer(); this.P = places((id) => H.has(id), H.list); this.shown = false; }
  // the mouse: by how much it went (locked), or where it is from the middle of the picture (free), px
  move(dx, dy) { if (!this.q) return false; this.dx = (this.dx || 0) + dx; this.dy = (this.dy || 0) + dy; return true; }
  at(x, y, high) { if (!this.q) return false; const k = 300 / (0.9 * high); this.dx = x * k - this.q.x; this.dy = y * k - this.q.y; return true; }
  step(dt) { const q = this.q; if (!q) return; q.step(dt, this.dx || 0, this.dy || 0, (p) => (this.P[p] ? this.P[p].list.length : 0)); this.dx = this.dy = 0; const L = this.held.look; if (!this.shown && q.t >= WHEEL.SHOW) { this.shown = true; L.open(this.P, (g) => this.held.last[g], this.up() ? 'watch' : ''); if (this.over && L.el) L.el.style.zIndex = this.over; } if (this.shown) L.step(q); }
  // a button of the mouse. true: not for the table
  down(b = 0) { if (!this.q) return false; this.eat = true; if (b === 0 && this.shown) this.choose(); return true; }
  release() { const e = this.eat; this.eat = false; return e || !!this.q; }
  // Q let go
  close() { const q = this.q; if (!q) return; if (q.t < WHEEL.TAP) { this.cancel(); if (this.up()) this.set(false); return; } this.choose(); }
  choose() { const q = this.q, p = q && q.place >= 0 ? this.P[q.place] : null; this.cancel(); if (!p) return; const t = q.item >= 0 ? p.list[q.item] : p.list[0]; if (t.id === 'watch') this.set(!this.up()); else if (this.up()) this.set(false); }
  cancel() { if (!this.q) return; this.q = null; this.held.look.close(); if (this.over && this.held.look.el) this.held.look.el.style.zIndex = ''; }
}
