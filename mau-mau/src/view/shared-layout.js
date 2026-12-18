// THE SHARED LAYOUT (17 Dec, his words: "in multiplayer everyone sees their shit from their pov ... we need enough stuff and cool objects
// around the table so no matter where someone is sitting he has things from his POV to see"; "everyone should be able to click everything
// even across the table"). Pure: no three.js, no DOM (the table, the gimmicks and the bots all read it, Node runs it in the checks).
//
// Every prop has ONE place that does not depend on who looks: it is tied to the people, not to a screen. Each screen draws the other seats
// on its own arc (rig.js viewAngle: the viewer in front, the others spread over the far side), so a place is never a world point but
//   mode 'seat': beside seat s, `phi` radians round the table from him (+ = toward his right hand, which is toward seat s-1), or
//   mode 'gap' : in the gap between seat s and seat s+1, a fraction `f` of the way from s to s+1,
// at radius `rho` from the table's middle. placeItem() turns that into an angle for whatever angles a screen gives its seats. The gaps
// are packed so that everything fits in the SMALLEST gap that n players can give any screen (minGap), so on a screen with a wider
// gap the same things only stand further apart. Nothing is nearer the middle than 0.53 (the pile and the deck live inside that ring;
// the deck is never further than 0.54 out) and nothing past the table's rim.
//
// Ids: 'shot<seat>' (his own rakija, only he drinks it), 'cc<seat>' (a coin that spins), 'cl<seat>' (a lighter), 'scen<seat>' (scenery),
// and the table's own: weed, ash, bowl, chips, keys, bottleA, bottleB, phone, phoneB, phoneC, chipBlue, chipRed, coin.

const PI = Math.PI, TAU = PI * 2;
// the same table as rig.js (kept here so the engine's bots can read this file without three.js; layout-check keeps them equal)
export const ARC = { 1: [0], 2: [62, -62], 3: [86, 0, -86], 4: [92, 31, -31, -92], 5: [92, 39, 0, -39, -92] };
export const TABLE_R_OF = { 2: 0.68, 3: 0.74, 4: 0.74, 5: 0.75, 6: 0.76 };

// the gimmick each kind of prop does (engine.js PROPS)
export const G_OF = { shot: 'swig', bowl: 'seed', chipBlue: 'spin', chipRed: 'spin', coin: 'spin', cc: 'spin', blunt: 'puff', joint: 'toke', spinner: 'fidget', phone: 'phone', phoneB: 'phone', phoneC: 'dead', radio: 'radio', radioPow: 'radio', radioVdn: 'rvol', radioVup: 'rvol', radioPrev: 'rtune', radioNext: 'rtune', cl: 'light', lighter: 'light' };
// (phoneC is the switched-off phone: a click only wakes it with a low-battery alert, his 18 Dec 00:02-00:03: "the one mobile that is turned off should not be doing shit when you click it" "it can do battery low alert actually")
export function gimmickOf(id) { const m = /^([a-zA-Z]+?)(\d*)$/.exec(id || ''); return (m && (G_OF[id] || G_OF[m[1]])) || null; }

// the seat angles of a viewer's screen, relative to the viewer (viewer = 0, + is toward his right): seat s+k is at -PI + arc[k-1]
export function relAngles(n) {
  const out = [0], offs = (ARC[n - 1] || ARC[5]).map((d) => d * PI / 180);
  for (let k = 1; k < n; k++) out.push(-PI + offs[k - 1]);
  return out; // seat order: viewer first, then viewer+1 ...; angles go DOWN
}
// the smallest angle between two neighbouring seats that any screen of an n-player table shows (radians)
export function minGap(n) {
  const a = relAngles(n); let m = 9;
  for (let i = 0; i < n; i++) { const nx = i + 1 < n ? a[i + 1] : a[0] - TAU; m = Math.min(m, a[i] - nx); }
  return m;
}

// seat zone: what stands right beside a seat (phi from the seat; + toward his right). Kept narrow at big tables.
function seatItems(n, s) {
  const small = n >= 5, it = [];
  it.push({ id: 'shot' + s, gims: ['shot' + s], kind: 'shot', mode: 'seat', s, phi: n >= 6 ? 0.08 : small ? 0.2 : 0.26, rho: n >= 6 ? 0.62 : 0.59, yaw: 0, own: s });
  if (!small) {
    it.push({ id: 'cc' + s, gims: ['cc' + s], kind: 'cc', mode: 'seat', s, phi: -0.24, rho: 0.6, yaw: 0, own: s });
    it.push({ id: 'cl' + s, gims: ['cl' + s], kind: 'cl', mode: 'seat', s, phi: -0.4, rho: 0.6, yaw: 0.9, own: s });
    it.push({ id: 'scen' + s, kind: 'scen', mode: 'seat', s, phi: 0.06, rho: 0.675, yaw: 0, own: s, pick: ['plate', 'napkin', 'pack', 'cap'][(s * 5 + n * 3) % 4] });
  }
  return it;
}
const ZONE = (n) => (n >= 6 ? { l: 0.06, r: 0.23 } : n >= 5 ? { l: 0.08, r: 0.27 } : { l: 0.47, r: 0.32 });

// the groups that stand in the gaps. w = tangent width (m), big = takes the whole depth of the ring, rho = radius, yaw = turn from tangent
const GROUPS = [
  { id: 'weed', kind: 'weed', gims: ['lighter', 'joint'], w: 0.36, big: true, rho: 0.6, yaw: 0 },
  { id: 'ash', kind: 'ash', gims: ['blunt'], w: 0.3, big: true, rho: 0.63 },
  { id: 'bowl', kind: 'bowl', gims: ['bowl'], w: 0.33, big: true, rho: 0.62 },
  { id: 'chips', kind: 'chips', w: 0.13 },
  { id: 'spinner', kind: 'spinner', gims: ['spinner'], w: 0.1 },
  { id: 'bottleA', kind: 'bottleA', w: 0.13 },
  { id: 'phone', kind: 'phone', gims: ['phone'], w: 0.1 },
  { id: 'keys', kind: 'keys', w: 0.14 },
  { id: 'bottleB', kind: 'bottleB', w: 0.13 },
  { id: 'chipBlue', kind: 'chipBlue', gims: ['chipBlue'], w: 0.09 },
  { id: 'phoneB', kind: 'phoneB', gims: ['phoneB'], w: 0.1 },
  { id: 'chipRed', kind: 'chipRed', gims: ['chipRed'], w: 0.09 },
  { id: 'coin', kind: 'coin', gims: ['coin'], w: 0.07 },
  { id: 'phoneC', kind: 'phoneC', gims: ['phoneC'], w: 0.1 },
  { id: 'radio', kind: 'radio', gims: ['radio'], w: 0.105 },   // (his 18 Dec 00:04: a radio that tunes into a real Serbian station)
];
const ROW = [0.565, 0.68]; // the two rows the small things stand in (inner, outer)
const GAPW = 0.016;

const cache = new Map();
export function layoutFor(n) {
  if (cache.has(n)) return cache.get(n);
  const S = Math.min(1, ((TABLE_R_OF[n] || 0.74) - 0.02) / 0.72), items = [], dropped = [];
  for (let s = 0; s < n; s++) for (const it of seatItems(n, s)) items.push({ ...it, rho: it.rho * S });
  const mg = minGap(n), z = ZONE(n), avail = mg - z.l - z.r, rhoMid = 0.62 * S;
  const gaps = Array.from({ length: n }, (_, g) => ({ g, big: [], rows: [[], []], bigW: 0, rowW: [0, 0] }));
  const used = (gp) => gp.bigW + Math.max(gp.rowW[0], gp.rowW[1]);
  const cap = (avail + 0.08) * rhoMid + (n >= 6 ? 0.17 : 0.012); // (a big thing may reach into each seat's zone a little; at six the zones are all there is)
  for (const [i, G] of GROUPS.entries()) {
    // the gap with the most room left (ties: spread by a small shift so neighbours do not clump)
    let best = null, bs = -1e9;
    for (const gp of gaps) {
      let bw = gp.bigW, r0 = gp.rowW[0], r1 = gp.rowW[1];
      if (G.big) bw += G.w + GAPW; else if (r0 <= r1) r0 += G.w + GAPW; else r1 += G.w + GAPW;
      const room = cap - (bw + Math.max(r0, r1)), sc = room - 0.001 * ((gp.g - i * 2 + n * 9) % n);
      if (room >= 0 && sc > bs) { bs = sc; best = gp; }
    }
    if (!best) { dropped.push(G.id); continue; }
    if (G.big) { best.big.push(G); best.bigW += G.w + GAPW; } else { const r = best.rowW[0] <= best.rowW[1] ? 0 : 1; best.rows[r].push(G); best.rowW[r] += G.w + GAPW; }
  }
  // positions: bigs first, then the two rows of small things beside them, all centred in the gap's free interval
  for (const gp of gaps) {
    const tot = Math.max(0, used(gp) - GAPW), startRad = z.l + (avail - tot / rhoMid) / 2;
    let t = 0;
    const put = (G, tc, rho, extra = {}) => {
      const rad = startRad + tc / rhoMid;
      items.push({ id: G.id, kind: G.kind, gims: G.gims || [], mode: 'gap', s: gp.g, f: rad / mg, rho: rho * S, yaw: G.yaw || 0, w: G.w, ...extra });
    };
    for (const G of gp.big) { put(G, t + G.w / 2, G.rho); t += G.w + GAPW; }
    for (let r = 0; r < 2; r++) { let x = t; for (const G of gp.rows[r]) { put(G, x + G.w / 2, ROW[r], { row: r }); x += G.w + GAPW; } }
  }
  const res = { items, dropped, S, minGap: mg };
  cache.set(n, res); return res;
}

// where an item stands on a screen: the angle round the table (rig.js convention: x = sin, z = cos), the radius, the turn.
// thetaOf(seat) = the screen's angle for a seat
export function placeItem(it, n, thetaOf) {
  const ts = thetaOf(it.s);
  if (it.mode === 'seat') return { ang: ts + it.phi, rho: it.rho, yaw: it.yaw || 0 };
  const tn = thetaOf((it.s + 1) % n); let d = (ts - tn) % TAU; if (d <= 1e-6) d += TAU;
  return { ang: ts - it.f * d, rho: it.rho, yaw: it.yaw || 0 };
}
export const xz = (p) => [Math.sin(p.ang) * p.rho, Math.cos(p.ang) * p.rho];

// the seats an item is near (for bots: which props a bot may reach for)
export function nearSeats(it, n) { return it.mode === 'seat' ? [it.s] : [it.s, (it.s + 1) % n]; }
// the ids a bot of seat `seat` may use for gimmick g: its own shot for a swig, otherwise things in its gaps and at its seat, else anything of that kind
export function idsForBot(g, seat, n) {
  const L = [];
  for (const it of layoutFor(n).items) for (const name of it.gims || []) if (gimmickOf(name) === g && !(it.kind === 'shot' && it.own !== seat)) L.push({ name, it });
  const near = L.filter((o) => nearSeats(o.it, n).includes(seat));
  return (near.length ? near : L).map((o) => o.name);
}
// the seat that owns an id (a shot glass is drunk by its owner alone), -1 for anything else
export function ownerOf(id) { const m = /^shot(\d+)$/.exec(id || ''); return m ? +m[1] : -1; }

// is this prop within a seat's own reach? The same answer on every screen (it is about who the prop is tied to, not where a screen draws it):
// near = tied to his seat, or standing in a gap he borders; everything else is "across the table"
export function isNear(n, name, seat) {
  for (const it of layoutFor(n).items) if ((it.gims || []).includes(name)) return nearSeats(it, n).includes(seat);
  return false;
}
