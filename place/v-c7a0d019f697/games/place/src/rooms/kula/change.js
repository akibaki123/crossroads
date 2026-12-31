// WHAT ONE CAN DO TO A PLANET out at the planets (Akiman, 30 Dec: "a whole ass thing in there that has options to change temperatures how planets rotate"): heat or freeze it, spin it up till it squashes, blow it up
// (the Sun too), age the Sun till it goes supernova, burn lines into a world with a laser, and all put back. Pure: the rule, and what every page works out from the house's clock, so all see the same and whoever comes late sees it as it is. What it looks like: change-view.js.
// Ids are trip.js's, the Sun 'sunce' and the Moon 'mesec' (the same as the gravity engine's on branch space-gravity, so that it can move the bodies while this goes on looking after how they are).
import { BODIES } from './trip.js';

export const IDS = ['sunce', 'mesec', ...BODIES.map((b) => b.id)];
export const known = (id) => IDS.includes(id) || (typeof id === 'string' && /^x\d{1,6}$/.test(id));   // (or a planet somebody has dropped in: sandbox/)
export const FEEL = {
  HEAT: 3.5,     // s: a step warmer or colder takes hold
  SPIN: 3,       // s: the spin comes up to speed
  RATE: [0, 2.2, 7.2],   // rad/s on top of its own turning: as it was, fast, flung flat
  OUT: 0.9,      // s: how quickly the pieces fly apart (they slow down as they go)
  BACK: 2.2,     // s: how long they take to come together again
  SHELL: 15, GROW: 2.2,  // the Sun going: the shell of light runs out to so many metres, this quick (s)
  AGES: 4, COLLAPSE: 2.6,      // the Sun grows older in steps; at the last it falls in on itself for so long, then goes: supernova
  SIZE: [1, 1.35, 1.85, 2.4],  // how big it is at each step (a red giant takes Mercury's way in)
  BURN: 60, BATCH: 12,         // points of a burnt line a body keeps; so many in one act
};
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), sm = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const go = (e, t, T) => e[0] + (e[1] - e[0]) * sm((t - e[2]) / T);   // [from, to, since]
// how much faster it turns at a level 0 .. 2 (between levels: in between)
const rateOf = (v) => (v < 1 ? FEEL.RATE[1] * v : FEEL.RATE[1] + (FEEL.RATE[2] - FEEL.RATE[1]) * (v - 1));
// how far it has turned on top of its own turning (rad): what it had when the spin was last touched, and the speed summed since
function turned(q, t) { const d = Math.max(0, t - q.s[2]), a = Math.min(d, FEEL.SPIN), n = 12; let sum = 0; for (let i = 0; i <= n; i++) sum += (i === 0 || i === n ? 1 : i % 2 ? 4 : 2) * rateOf(go(q.s, q.s[2] + a * i / n, FEEL.SPIN)); return q.ph + sum * a / n / 3 + rateOf(q.s[1]) * (d - a); }
// how far apart its pieces are: 0 whole, 1 all the way out
const apart = (b, t) => { const d = Math.max(0, t - b[1]); return b[0] ? 1 - (1 - b[2]) * Math.exp(-d / FEEL.OUT) : b[2] * (1 - sm(d / FEEL.BACK)); };

const fresh = () => ({ h: [0, 0, -99], s: [0, 0, -99], ph: 0, b: [0, -99, 0], a: [0, 0, -99], n: 0, burn: [] });   // b: [gone or not, since, how far apart it was then]; a: how old (the Sun); n: it went as a supernova; burn: [x, y, z on the unit ball of the body, when, begins a stroke]
// state: null while nothing was ever touched, else { id: fresh() }
export function rule(S, m, t) {
  if (!m || typeof m !== 'object' || !Number.isFinite(t)) return S;
  if (m.k === 'reset') {
    if (!changed(S)) return S;
    for (const q of Object.values(S)) { q.h = [go(q.h, t, FEEL.HEAT), 0, t]; q.ph = turned(q, t) % (Math.PI * 2); q.s = [go(q.s, t, FEEL.SPIN), 0, t]; q.b = [0, t, apart(q.b, t)]; q.a = [go(q.a, t, FEEL.HEAT), 0, t]; q.burn = []; }
    return S;
  }
  if (m.k === 'burn') {   // a piece of the line somebody's laser is cutting (several at once: each batch is a stroke or carries one's own on)
    if (m.id === 'sunce' || !known(m.id) || !Array.isArray(m.p) || !m.p.length || m.p.length > FEEL.BATCH || !m.p.every((p) => Array.isArray(p) && p.length === 4 && p.every(Number.isFinite))) return S;
    const q = (S && S[m.id]) || fresh(); if (q.b[0]) return S;
    for (const p of m.p) q.burn.push([...p.slice(0, 3).map((v) => Math.round(clamp(v, -1, 1) * 1000) / 1000), Math.round(t * 10) / 10, p[3] ? 1 : 0]);
    if (q.burn.length > FEEL.BURN) { q.burn.splice(0, q.burn.length - FEEL.BURN); q.burn[0][4] = 1; }
    (S || (S = {}))[m.id] = q; return S;
  }
  if (m.to !== undefined && !Number.isFinite(m.to)) return S;   // (heat, cool, spin, age: a step, or with `to` any number: a panel's slider)
  if (m.k === 'age') {
    if (m.id !== 'sunce') return S; const q = (S && S.sunce) || fresh(); if (q.b[0]) return S; const to = m.to !== undefined ? clamp(m.to, 0, FEEL.AGES) : q.a[1] + 1;
    q.a = [go(q.a, t, FEEL.HEAT), Math.min(to, FEEL.AGES - 1), t]; if (to >= FEEL.AGES) { q.b = [1, t + FEEL.COLLAPSE, 0]; q.n = 1; } else q.n = 0;
    (S || (S = {})).sunce = q; return S;
  }
  if (!['heat', 'cool', 'spin', 'boom'].includes(m.k) || !known(m.id)) return S;
  const q = (S && S[m.id]) || fresh(); if (q.b[0]) return S;   // (in pieces: nothing to be done with it but put it back)
  if (m.k === 'heat' || m.k === 'cool') { const to = clamp(m.to !== undefined ? m.to : q.h[1] + (m.k === 'heat' ? 1 : -1), -2, 2); if (to === q.h[1]) return S; q.h = [go(q.h, t, FEEL.HEAT), to, t]; }
  else if (m.k === 'spin') { q.ph = turned(q, t) % (Math.PI * 2); q.s = [go(q.s, t, FEEL.SPIN), m.to !== undefined ? clamp(m.to, 0, 2) : Math.floor(q.s[1] + 1) % 3, t]; }
  else { q.b = [1, t, apart(q.b, t)]; q.n = 0; }
  (S || (S = {}))[m.id] = q; return S;
}
export const changed = (S) => !!S && Object.values(S).some((q) => q.h[1] || q.s[1] || q.b[0] || q.a[1] || q.burn.length);
// what one can see it stands at (for the buttons): { h: -2..2, s: 0..2, gone }
export const level = (S, id) => { const q = S && S[id]; return q ? { h: q.h[1], s: q.s[1], gone: !!q.b[0], a: q.a[1] } : { h: 0, s: 0, gone: false, a: 0 }; };

// how one body is at t, the Sun's share not counted in: { heat, spin (0..2), turn (rad), apart (0..1), age (s since it blew, or -1) }
export function own(S, id, t, o = {}) {
  const q = S && S[id]; if (!q) { o.heat = o.spin = o.turn = o.apart = o.old = o.nova = o.fall = 0; o.age = -1; return o; }
  o.heat = go(q.h, t, FEEL.HEAT); o.spin = go(q.s, t, FEEL.SPIN); o.turn = turned(q, t); o.apart = apart(q.b, t); o.age = q.b[0] ? Math.max(0, t - q.b[1]) : -1; o.old = go(q.a, t, FEEL.HEAT); o.nova = q.n; o.fall = q.n && q.b[0] ? sm((t - q.b[1] + FEEL.COLLAPSE) / FEEL.COLLAPSE) : 0; return o;
}
// flung: how much wider and flatter a spinning one gets
export const squash = (spin) => { const q = spin < 1 ? 0.1 * spin : 0.1 + 0.9 * (spin - 1); return { eq: 1 + 0.45 * q, pol: 1 - 0.55 * q }; };
// the shell of light off the Sun: how far out it is `age` s after, and when it gets to `d` metres
export const shellAt = (age) => FEEL.SHELL * (1 - Math.exp(-age / FEEL.GROW));
export const shellTo = (d) => -FEEL.GROW * Math.log(1 - Math.min(0.97, d / FEEL.SHELL));
// its one swell: up in a second, gone by six
export const swell = (age) => (age < 0 ? 0 : sm(age / 1.3) * (1 - sm((age - 2) / 4.5)));
// how a body is, the Sun's doing counted in: a hotter Sun warms everybody, a cold one freezes them; blown up, its shell passes over them and then it is dark and they freeze. d: metres from the Sun
export function stateOf(S, id, t, d = 0, o = {}) {
  own(S, id, t, o); if (id === 'sunce' || !S || !S.sunce) return o;
  const sun = own(S, 'sunce', t - 1), now = own(S, 'sunce', t);
  let h = o.heat + (sun.heat + 0.7 * sun.old * clamp(2.5 / (d || 1), 0.35, 1.2)) * (1 - now.apart);
  if (now.age >= 0) { const past = now.age - shellTo(d); h += 1.6 * Math.exp(-(((past - 0.7) / 1.1) ** 2)) - 1.7 * sm((past - 1.5) / 5); }
  else if (now.apart > 0) h -= 1.7 * now.apart;
  o.heat = clamp(h, -2, 2); return o;
}
