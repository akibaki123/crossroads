// THE WHEEL as sums (pure): eight places of 45 degrees, clockwise from the top; the mouse, gathered while Q is down, points from the middle. A place that holds several (weapons) opens a fan outside itself once he has pointed at it for a moment;
// the wheel itself never changes. What is in the places: list.js; how it looks: look.js; check.mjs "wheel sums".
const PI = Math.PI;
export const WHEEL = { DEAD: 34, IN: 95, OUT: 160, TAP: 0.2, SHOW: 0.13, QUICK: 60, FAN: 0.12, STEP: 24 * PI / 180 };
// mouse counts: this near to the middle nothing is chosen, the pointer goes no further than IN on the wheel and OUT in a fan · s: Q let go sooner is a tap; the wheel is seen from then on · counts: a flick quicker than a tap still chooses · s until the fan opens · how far apart two in a fan are
export const wrap = (a) => a - 2 * PI * Math.round(a / (2 * PI)), angleOf = (i) => i * PI / 4;
export const sector = (x, y) => ((Math.round(Math.atan2(x, -y) / (PI / 4)) % 8) + 8) % 8;   // (y is down, as the mouse counts)
export const fanAngle = (place, i, n) => angleOf(place) + (i - (n - 1) / 2) * WHEEL.STEP;
export class Pointer {
  constructor() { this.x = this.y = this.t = this.since = 0; this.place = this.item = -1; }
  get far() { return Math.hypot(this.x, this.y); }
  // dx dy: the mouse since the last picture; many(place): how many lie in that place
  step(dt, dx, dy, many = () => 1) {
    const W = WHEEL; this.t += dt; this.x += dx; this.y += dy; let l = this.far; const to = (r) => { if (l > r) { this.x *= r / l; this.y *= r / l; l = r; } };
    if (this.item >= 0) { const n = many(this.place), i = Math.round(wrap(Math.atan2(this.x, -this.y) - angleOf(this.place)) / W.STEP + (n - 1) / 2); if (l < W.IN - 8 || i < 0 || i >= n) this.item = -1; else { this.item = i; to(W.OUT); return; } }
    const p = l < W.DEAD ? -1 : sector(this.x, this.y); this.since = p === this.place ? this.since + dt : 0; this.place = p;
    if (p >= 0 && many(p) > 1 && this.since > W.FAN && l > W.IN + 2) { const n = many(p); this.item = Math.max(0, Math.min(n - 1, Math.round(wrap(Math.atan2(this.x, -this.y) - angleOf(p)) / W.STEP + (n - 1) / 2))); to(W.OUT); } else to(W.IN);
  }
  // Q let go: 'swap', or { place, item } (item -1: the place itself), or null: nothing changes
  end() { if (this.t < WHEEL.TAP && this.far < WHEEL.QUICK) return 'swap'; return this.place < 0 ? null : { place: this.place, item: this.item }; }
}
