// SOMEBODY COMES UP TO YOU (his 1 Jan: "on slots someone whos near has a chance to ask 'imas pljugu matori' or he stands beside and tries to be supportive ... or 'jel znas koliko je sati'"; "you be the shot caller how thats done").
// Anybody of the crowd who is near. He stands at the side, never before the machine, says what he wants in a bubble, and goes. He gives nothing and takes nothing: no money, no odds.
// This file is the rule, pure: how often, who, where he may stand, what the keeper lets through. What is said: mooch-lines.js. The player's page, bubbles and the cigarette: mooch-page.js. How he walks up: crowd/sim.js (`mooch`), how he holds himself: crowd/look.js (byPose).
export const MOOCH = {
  EVERY: [450, 750], FIRST: [200, 420],   // s at the slots between one visit and the next; till the first one of somebody new
  SLOT: 1, TABLE: 0.35, AFOOT: 0.2,       // how much a second counts at a machine for one, at a table, on his own feet
  SAT: 12, STILL: 4,                      // s he must have sat there, or stood still
  FROM: [3.5, 28], BEST: 9,               // m he comes from (to walk), the best
  OPEN: [26, 34], NAG: [10, 14],          // s he waits for an answer; till he says it again
  STAND: [45, 70], GAP: [5, 9],           // s somebody who cheers stays; between two things he says
  BIG: 25, BROKE: 12,                     // a win of so many bets makes everybody his friend; so many bets lost while he stands there, and he walks off without a word
  HOLD: 120, COME: 24, AWAY: 3.2,         // s he waits through a bonus; s he may take to get there; m the player may move away
  KINDS: { cig: 0.45, sup: 0.33, time: 0.22 },
  OUT: { bird: [1100, 1400], slap: [2100, 2700] },   // s nobody comes to him after the finger, after a slap (his 1 Jan 21:10: "you can slap the dude asking for cigarette xD so he fucks off. or if you can show him middle finger")
  SEES: 8, REACHES: 3.4, TURNS: 7, AGAIN: 8,         // m from which he sees a finger; m a slap reaches (he stands 3 away at most); s after he has turned to go he still hears of it; s before the same one can be chased off again
  R: [0.95, 3.0], NEAR: 1.15,             // m from the player's place he stands; the best
};
const hyp = Math.hypot;
// how much this second counts towards the next visit (a hat that draws them may make it more: `more`)
export const weigh = (where, more = 1) => (where === 'slot' ? MOOCH.SLOT : where === 'table' ? MOOCH.TABLE : where === 'afoot' ? MOOCH.AFOOT : 0) * more;
export const span = ([a, b], rnd = Math.random) => a + (b - a) * rnd();
// what he wants: never the same three times running; who cheers needs a machine that is being played
export function kindOf(last, slot, rnd = Math.random) {
  const L = Object.entries(MOOCH.KINDS).filter(([k]) => (slot || k !== 'sup') && !(last[0] === k && last[1] === k)); let u = rnd() * L.reduce((s, q) => s + q[1], 0); for (const [k, v] of L) if ((u -= v) < 0) return k; return L[0][0];
}
// one of n lines, none of those said the last times
export function lineOf(key, n, used, rnd = Math.random) { const U = used[key] = used[key] || [], keep = Math.min(n - 1, Math.ceil(n * 0.6)), L = Array.from({ length: n }, (_, i) => i).filter((i) => !U.slice(0, keep).includes(i)), i = L[Math.floor(rnd() * L.length)]; U.unshift(i); U.length = Math.min(U.length, n); return i; }

// a camera: { at, look, fov, aspect } -> f(x, y, z) -> [x, y on the screen, -1..1; m in front of it]
export function lens({ at, look, fov = 70, aspect = 16 / 9 }) {
  let fx = look[0] - at[0], fy = look[1] - at[1], fz = look[2] - at[2], l = hyp(fx, fy, fz) || 1; fx /= l; fy /= l; fz /= l; let rx = -fz, rz = fx; l = hyp(rx, rz) || 1; rx /= l; rz /= l; const ux = -rz * fy, uy = rz * fx - rx * fz, uz = rx * fy, k = 1 / Math.tan(fov * Math.PI / 360);
  return (x, y, z) => { const X = x - at[0], Y = y - at[1], Z = z - at[2], d = X * fx + Y * fy + Z * fz, e = Math.max(0.05, d); return [(X * rx + Z * rz) * k / aspect / e, (X * ux + Y * uy + Z * uz) * k / e, d]; };
}
// where he could stand, the best first: [{ at: [x, y, z], see: [x, y] of his head on the screen, s }]. me: { x, y, z } where the player sits or stands; view: his camera; hides(x, y, z): he would stand before the machine; keep: [[x, z, m], ...] what he keeps off
export function placesAt({ place, me, view, hides = () => false, keep = [] }) {
  const eye = lens(view), out = [], [r0, r1] = MOOCH.R;
  for (let r = r0; r <= r1 + 1e-6; r += 0.15) for (let i = 0; i < 48; i++) {
    const a = i * Math.PI / 24, x = me.x + Math.sin(a) * r, z = me.z + Math.cos(a) * r, f = place.floorAt(x, z, me.y); if (!f || f.kind === 'water' || Math.abs(f.y - me.y) > 0.35) continue; const y = f.y;
    const h = eye(x, y + 1.55, z), b = eye(x, y + 1.05, z), X = Math.abs(h[0]); if (h[2] < 0.85 || X < 0.27 || X > 0.9 || h[1] > 0.72 || h[1] < -0.86 || b[2] < 0.6) continue;
    if (keep.some(([u, v, m]) => hyp(u - x, v - z) < m) || place.blocked(x, z, y, 0.27) || hides(x, y, z)) continue;
    out.push({ at: [x, y, z], see: [h[0], h[1]], s: Math.abs(r - MOOCH.NEAR) * 0.9 + Math.abs(X - 0.55) * 1.6 + Math.max(0, 1.5 - h[2]) * 0.8 + Math.max(0, h[1] - 0.55) * 2 + Math.max(0, -h[1] - 0.1) * 2.6 + Math.max(0, X - 0.8) * 4 });
  }
  return out.sort((p, q) => p.s - q.s);
}
// the nearest point of the walks he can come from in a straight line to `at`, not over the player's place; -1: none
export function wayTo(place, G, at, me, far = 12) {
  const [x, y, z] = at, L = G.N.map((n, i) => [hyp(n.x - x, n.z - z), i]).filter((q) => q[0] < far && Math.abs(G.N[q[1]].y - y) < 0.5).sort((a, b) => a[0] - b[0]).slice(0, 14);
  for (const [d, i] of L) { const n = G.N[i]; let ok = true; for (let m = 0.2; m < d && ok; m += 0.2) { const X = x + (n.x - x) * m / d, Z = z + (n.z - z) * m / d, f = place.floorAt(X, Z, y); ok = !place.blocked(X, Z, y, 0.2) && !!f && f.kind !== 'water' && Math.abs(f.y - y) < 0.5 && hyp(X - me.x, Z - me.z) > 0.6; } if (ok) return i; }
  return -1;
}
// who comes: on his feet, calm, not too near and not too far, with an empty right hand; the nearer to BEST the likelier. ok(p): what else the page knows
export function whoComes(sim, node, last, ok = () => true, rnd = Math.random) {
  const G = sim.G, D = G.way(node).D, L = []; for (const p of sim.L) { if (!['walk', 'idle', 'watch', 'stare'].includes(p.st) || p.f || p.wait || p.job || p.mo || p.b >= sim.bodies || sim.part[p.n] !== sim.part[node] || last.includes(p.i) || !ok(p)) continue; const d = D[p.n] + hyp(p.x - G.N[p.n].x, p.z - G.N[p.n].z); if (d >= MOOCH.FROM[0] && d <= MOOCH.FROM[1]) L.push([Math.abs(d - MOOCH.BEST), p.i]); }
  L.sort((a, b) => a[0] - b[0]); const q = L[Math.floor(rnd() * Math.min(6, L.length))]; return q ? q[1] : -1;
}
// THE KEEPER: one of them a player, nobody at two players at once; only what is whole goes through. -> the word for every page, or null
export function createRule() {
  const on = new Map(), outs = new Map();   // (who -> { i, t }; i -> when he was chased off)
  const num = (L, n) => Array.isArray(L) && L.length === n && L.every((v) => Number.isFinite(v) && Math.abs(v) < 500);
  return { on, outs, ask(who, a, t) {
    for (const [w, q] of on) if (t - q.t > 240) on.delete(w); const i = a.i, q = on.get(who); if (!Number.isInteger(i) || i < 0 || i > 4000) return null; for (const [j, u] of outs) if (t - u > MOOCH.AGAIN) outs.delete(j); if (outs.has(i)) return null;   // (he is being chased off: whatever else was meant for him comes too late)
    // the finger or a slap, from whoever stands near, whosever guest he is. Both of them are left alone for a long time (mooch-page.js)
    if (a.do === 'out') { if (!MOOCH.OUT[a.how] || !num(a.at, 3) || !num(a.face, 2)) return null; let of = ''; for (const [w, o] of on) if (o.i === i) { of = w; on.delete(w); } outs.set(i, t); const S = a.say, o = { k: 'mooch', do: 'out', how: a.how, who, of, i, side: a.side < 0 ? -1 : 1, at: a.at, face: a.face, g: a.g === 'w' ? 'w' : 'm', t }; if (Array.isArray(S) && typeof S[0] === 'string' && Number.isInteger(S[1])) o.say = [S[0].slice(0, 12), S[1], '']; return o; }
    if (a.do === 'come') { if (q || [...on.values()].some((o) => o.i === i) || !num(a.at, 3) || !num(a.face, 2) || !Number.isInteger(a.node)) return null; on.set(who, { i, t }); return { k: 'mooch', do: 'come', who, i, at: a.at, face: a.face, node: a.node, g: a.g === 'w' ? 'w' : 'm', t }; }
    if (q ? q.i !== i : [...on.values()].some((o) => o.i === i)) return null; if (!q) on.set(who, { i, t }); const S = a.say, o = { k: 'mooch', do: a.do === 'go' ? 'go' : 'say', who, i, g: a.g === 'w' ? 'w' : 'm', t };
    if (Array.isArray(S) && typeof S[0] === 'string' && Number.isInteger(S[1])) o.say = [S[0].slice(0, 12), S[1], String(S[2] || '').slice(0, 24)]; if (typeof a.act === 'string') { o.act = a.act.slice(0, 8); o.s = Math.max(0.2, Math.min(60, +a.s || 2)); } if (a.gave) o.gave = 1; if (/^\d\d?:\d\d$/.test(a.told)) o.told = a.told;
    if (o.do === 'go') on.delete(who); return o;
  } };
}
