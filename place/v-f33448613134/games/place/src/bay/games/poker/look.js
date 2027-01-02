// THE POKER TABLE as it is seen: rules.js has decided, this acts it out step by step, each step as long as rules.js says. Cards, chips, small signs and the dealer are ../cards-kit/'s; the table table.js, whose chips are whose piles.js,
// his own cards peek.js, the people folk.js. A view keeps its own table (T): what lies there now; the keeper's state is only looked at to know whose turn it is and what may be done.
import * as THREE from 'three';
import { Cards, Chips, Signs, CARD, CHIP, WORTH } from '../cards-kit/cards.js';
import { createDealer } from '../cards-kit/dealer.js';
import { rngOf } from '../../core/rng.js';
import { buildTable } from './table.js';
import { Pile, split } from './piles.js';
import { Peek } from './peek.js';
import { Plates } from './plates.js';
import { score, nameOf, cardWord } from './eval.js';
import { Player } from './folk.js';
import { Rack, H as CHIPH, LINE, toSeat, inset } from './rack.js';
import { Theirs, bodyOf } from './theirs.js';
import { Hands } from './hands.js';
import { at, yawOf, TOP, A, R, CZ, CHAIR, SEATH, D, BOARD, DECK, BURN, MUCK, SLOT, layOf } from './seats.js';
import { step as nextStep, start, timeOf, TIME, RUSH, LATE, SEATS, handOf } from './rules.js';
import { may, potsOf, BB, SB, RAKE, CAP, UNIT } from './hand.js';
const ONE = [['dvojka', 'two'], ['trojka', 'three'], ['četvorka', 'four'], ['petica', 'five'], ['šestica', 'six'], ['sedmica', 'seven'], ['osmica', 'eight'], ['devetka', 'nine'], ['desetka', 'ten'], ['žandar', 'jack'], ['dama', 'queen'], ['kralj', 'king'], ['as', 'ace']];   // (his two cards in words: nobody takes a king for a queen)
const PI = Math.PI, ease = (u) => u * u * (3 - 2 * u), out = (u) => 1 - (1 - u) ** 3, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), EVENING = 420;   // s: so long the house's people play on with the chips they have won from each other
export async function build(ctx) {
  const G = new THREE.Group(); G.position.z = -CZ; ctx.socket.add(G); const w = ctx.w, lamp = ctx.lightAt(ctx.at[0], ctx.at[1] + 1.2, ctx.at[2]).map((v) => v * 1.4 + 0.1);
  const table = buildTable(G, { lamp, ...(ctx.club || null), words: (ctx.club && ctx.club.words) || [`POKER  ${SB} / ${BB}`, w(['bez ograničenja', 'no limit']), w([['kuća uzima', `${RAKE * 100}%, najviše ${CAP}`], ['the house takes', `${RAKE * 100}%, at most ${CAP}`]])] });
  const cards = new Cards(G, 40, lamp), chips = new Chips(G, 420, lamp), signs = new Signs(G, 28), plates = new Plates(G, 12), hands2 = new Hands(G, lamp), peek = new Peek(G, lamp), dealer = await createDealer(G, { role: 'poker', lamp: lamp.map((v) => v * 0.62), top: TOP, far: 0.7, bend: 0.85 });
  const ringM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { k: { value: 1 }, a: { value: 1 } }, vertexShader: 'varying vec2 p; void main() { p = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 p; uniform float k, a; void main() { float u = fract(atan(p.x, -p.y) / 6.2832 + 1.0); gl_FragColor = vec4(mix(vec3(1.0, 0.76, 0.35), vec3(1.0, 0.2, 0.1), smoothstep(0.35, 0.1, k)), a * (u < k ? 1.0 : 0.16)); }' });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.88, 1, 56, 1).rotateX(-PI / 2), ringM); ring.visible = false; ring.renderOrder = 2; G.add(ring);
  const glow = new THREE.InstancedMesh(new THREE.PlaneGeometry(CARD.w + 0.022, CARD.h + 0.022).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: 0xffc845, toneMapped: false, transparent: true, opacity: 0.95, depthWrite: false }), 14); glow.frustumCulled = false; glow.count = 0; glow.renderOrder = 1; G.add(glow);

  // a soft light on the cloth: under what the mouse is on, and, slowly breathing, under what one can take next
  const halo = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 28).rotateX(-PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 p; varying float a; void main() { p = position.xz; a = instanceMatrix[1][1]; vec4 q = instanceMatrix * vec4(position.x, 0.0, position.z, 1.0); gl_Position = projectionMatrix * modelViewMatrix * q; }', fragmentShader: 'varying vec2 p; varying float a; void main() { float r = length(p); gl_FragColor = vec4(vec3(1.0, 0.74, 0.3) * a * (smoothstep(1.0, 0.55, r) * 0.55 + smoothstep(0.12, 0.0, abs(r - 0.86)) * 0.5), 1.0); }' }), 8); halo.frustumCulled = false; halo.count = 0; halo.renderOrder = 1; G.add(halo);

  // ---- what lies on the table. T.s[chair]: { chips (his own: rack.js, everybody else's: piles.js), bet, cards, up (open), kind, note, won }
  let T = null, t = 0, rate = 1, demo = null, shown = -1, L0 = layOf(-1); const F = Array(SEATS).fill(null), flying = new Set(), later = [], m4 = new THREE.Matrix4(), v3 = new THREE.Vector3(), v4 = new THREE.Vector3(), q4 = new THREE.Quaternion(), e3 = new THREE.Euler(0, 0, 0, 'YXZ');
  const S = () => ctx.machine().state, my = () => ctx.machine().seats.indexOf(ctx.me), mineH = () => { const s = my(); return s < 0 ? null : handOf(S(), s); }, wait = (s) => ctx.wait(s / rate), soon = (s, f) => later.push([t + s / rate, f]);
  const fly = (s, f) => { const p = ctx.stage.go(s / rate, f); flying.add(p); p.then(() => flying.delete(p)); return p; }, settle = () => Promise.all([...flying]), lead = (side, x, z, h, s, arc = 0.04) => { const [X, Z] = dealer.reach(side, x, z); dealer.go(side, X, TOP + h, Z, s / rate, arc); return wait(s); };
  const hear = (n) => ctx.sound(n, ctx.at), tell = (f, ...a) => { if (!demo) ctx[f](...a); }, world = (i, y = 1.1) => { const [x, z] = at(i, -0.35); return G.localToWorld(new THREE.Vector3(x, y, z)).toArray(); };
  // (how the shared cards, the pot and the print lie for whoever sits at this page: seats.js, layOf. L0 is how they lie now)
  const OWN = 1.3, HELD = { d: 0.25, u: -0.14, w: 0.19, y: 0.15, k: 1.22, lean: 2.5 }, place = () => { const n = my(); if (L0.s !== n) { L0 = layOf(n); table.print(L0); const beside = n === 0 || n === 7; dealer.far = beside ? 0.45 : 0.7; dealer.bend = beside ? 0.16 : 0.85;   // (who sits right beside the dealer mustn't have him bow into the picture: there the chips go the last bit alone)
    } }, up3 = (k, tip) => TOP + Math.sin(tip) * CARD.h * k / 2;
  const boardAt = (i) => { const u = (i - 2) * L0.step, y = up3(L0.k, L0.tip) + 0.001; return { x: L0.c[0] + u * Math.cos(L0.yaw), y, base: y, z: L0.c[1] - u * Math.sin(L0.yaw), yaw: L0.yaw, k: L0.k, tip: L0.tip }; };
  const holeAt = (s, j) => { const own = s === my(), [x, z] = at(s, D.cards, own ? (j - 0.5) * 0.128 * OWN - 0.08 : (j - 0.5) * 0.075 - 0.04); return { x, y: TOP + (own ? 0 : j * CARD.t * 1.2), z, yaw: yawOf(s) + (own ? 0 : (j - 0.5) * -0.12), k: own ? OWN : 1 }; };
  const openAt = (s, j) => { const k = 1.35, tip = s === my() ? 0 : 0.3, [cx, cz] = at(s, D.cards + (s === my() ? 0 : 0.05), s === my() ? -0.08 : -0.045), u = (j - 0.5) * 0.17, y = up3(k, tip) + 0.0005; return { x: cx + u * Math.cos(L0.yaw), y, base: y, z: cz - u * Math.sin(L0.yaw), yaw: L0.yaw, k, tip }; }, sideAt = (j) => L0.side(j);
  // where his lifted cards are held: before him, a little to the left of his chips, whole and facing him
  // (on the long sides the board lies right behind them: there they are held nearer and lower, so that they cover none of it)
  const LONG = { ...HELD, d: 0.16, y: 0.118 }, heldOf = (s) => ([1, 2, 5, 6].includes(s) ? HELD : LONG);
  const heldAt = (s, j) => { const q = heldOf(s), [x, z] = at(s, q.d, (j - 0.5) * HELD.w + HELD.u); return { x, z, y: q.y, k: HELD.k, lean: HELD.lean }; };
  const stackAt = (s) => at(s, D.stack, s === my() ? 0.29 : 0.215), pileAt = (L, s, d, u = 0, row = false) => new Pile(chips, L, ...at(s, d, u), yawOf(s), row);
  const moveTo = (o, to, s, y1 = 0, hop = 0.02, e = ease) => { const f = [o.x, o.y, o.z]; return fly(s, (u) => { const k = e(u); o.x = f[0] + (to[0] - f[0]) * k; o.z = f[2] + (to[1] - f[2]) * k; o.y = f[1] + (y1 - f[1]) * k + Math.sin(u * PI) * hop; }); };
  const cardTo = (c, to, s, { flip = c.flip, hop = 0, e = out, spin = 0 } = {}) => {
    const f = { x: c.x, y: c.y, z: c.z, yaw: c.yaw, flip: c.flip, k: c.k || 1, tip: c.tip || 0 }, k1 = to.k || 1, tip1 = to.tip || 0; let dy = to.yaw - f.yaw; dy -= PI * 2 * Math.round(dy / (PI * 2)); c.lift = 0;
    return fly(s, (u) => { const k = e(u), q = ease(clamp((u - 0.25) / 0.7, 0, 1)); c.x = f.x + (to.x - f.x) * k; c.z = f.z + (to.z - f.z) * k; c.yaw = f.yaw + dy * k + spin * (1 - k) * k * 4; c.flip = f.flip + (flip - f.flip) * q; c.k = f.k + (k1 - f.k) * k; c.tip = f.tip + (tip1 - f.tip) * k; c.y = f.y + (to.y - f.y) * k + Math.sin(u * PI) * hop + (flip !== f.flip ? Math.sin(q * PI) * CARD.w * k1 * 0.52 : 0); if (u >= 1) Object.assign(c, to, { flip, k: k1, tip: tip1 }); });
  };
  const HALF = 24, pack = [0, 1].map((i) => cards.make(0, { x: DECK[0], y: TOP + i * CARD.t * HALF, z: DECK[1], flip: PI, thick: HALF, yaw: -0.25 })), button = chips.make('D', { on: false, y: TOP }), onPack = { x: DECK[0], y: TOP + CARD.t * HALF * 2, z: DECK[1], yaw: -0.25 };
  const fresh = (btn = -1) => ({ s: Array(SEATS).fill(null), pots: [], bd: [], dead: [], btn, id: 0, on: -1, won: null, open: false, blinds: 0, last: -1 });
  const clear = () => { if (T) for (const c of [...T.bd, ...T.dead, ...T.s.flatMap((q) => (q ? q.cards : []))]) cards.drop(c); for (const p of [...(chips.piles || [])]) if (!p.his) p.drop(); later.length = 0; peek.show(null); T = fresh(); button.on = false; }; clear();
  const stackOf = (s, n) => (s === my() && !demo ? new Rack({ chips, s, n, hear }) : new Pile(chips, split(n), ...stackAt(s), yawOf(s), true)), rackOf = () => { const s = my(), q = s >= 0 && !demo ? T.s[s] : null; return q && q.chips.own ? q.chips : null; };
  const seat = (s, n, kind) => (T.s[s] = { chips: stackOf(s, n), bet: null, cards: [], kind, note: null, won: 0 }), swap = (p, n) => { if (p.own) p.worth(n); else { p.vis = null; p.L = split(n); p.set(); } };
  const eyesTo = (s, x, z) => { const [X, Z] = at(s, -0.43), a = Math.atan2(x - X, z - Z) - yawOf(s) - PI; return a - PI * 2 * Math.round(a / (PI * 2)); }, watch = (x, z) => F.forEach((p, s) => { if (p) p.eyes = eyesTo(s, x, z); }), body = (s, kind) => { if (kind) { if (!F[s] || F[s].kind !== kind) F[s] = new Player(kind); F[s].set('wait'); ctx.act(s, F[s].f); } else if (F[s]) F[s].set('out'); };
  const note = (s, text, kind = 'n', secs = 1.4) => { const q = T.s[s]; if (q) q.note = { text, kind, till: t + secs / rate }; }, unbet = (q) => { if (q.bet) { q.chips.add(q.bet.L); q.bet.drop(); q.bet = null; } };
  let low1 = null;
  const ownCards = () => { const o = ctx.own(), s = my(); return !demo && s >= 0 && o && T.id === o.id && T.s[s] && T.s[s].cards.length === 2 ? o.c : null; }, reveal = (s) => { if (s === my() && !demo) { peek.show(null); for (const x of T.s[s].cards) x.on = true; } };

  // ---- chips tossed from one to another (rules.js, gift). What the state says is played: they fly over, lie before him who gets them till the hand is over, then go to his stack. His own toss is seen at once and waits for the keeper's word
  const gv = new Map(), T3 = Array(SEATS).fill(null); let given, tossed = null; const giftAt = (i, k = 0) => at(i, i === my() ? 0.27 : 0.37, i === my() ? -0.31 - k * 0.03 : 0.16 + k * 0.03), offTo = (i) => { let n = 0; for (const g of gv.values()) if ((g.f === i && g.wait) || (g.t === i && !g.wait)) n += g.n; return n + (tossed && i === my() ? tossed.n : 0); };
  const fling = (p, to, secs = 0.55, hop = 0.16) => { const f = [p.x, p.y, p.z]; return ctx.stage.go(secs, (u) => { if (p.gone) return; const k = Math.min(1, u / 0.8), e = k < 1 ? k * 0.92 : 0.92 + (u - 0.8) * 0.4; p.x = f[0] + (to[0] - f[0]) * e; p.z = f[2] + (to[1] - f[2]) * e; p.y = f[1] * (1 - k) + 4 * hop * k * (1 - k); }).then(() => hear('bet')); };
  function gifts(calm) {
    const st = S(), P = st.gf || [], N = st.gd || []; if (given === undefined) { given = Math.max(0, st.gi || 0, ...P.map((g) => g.i)); for (const g of P) gv.set(g.i, { ...g, wait: true, here: true, pile: Object.assign(new Pile(chips, split(g.n), ...giftAt(g.t, g.i % 4), yawOf(g.t)), { his: true }) }); return; }
    for (const g of [...P, ...N]) if (g.i > given && !gv.has(g.i)) { const wait = P.includes(g); let pile; if (tossed && g.f === my() && g.t === tossed.t && g.n === tossed.n) { pile = tossed.pile; const o = tossed; tossed = null; const e = { ...g, wait, here: false, pile }; gv.set(g.i, e); o.way.then(() => { e.here = true; }); continue; }
      const q = T.s[g.f], from = T3[g.f] && T3[g.f].p; if (q && q.chips.n >= g.n && (wait || q.chips.n > g.n)) { const L = q.chips.take(g.n); pile = new Pile(chips, L, ...stackAt(g.f), yawOf(g.f)); } else pile = new Pile(chips, split(g.n), ...stackAt(g.f), yawOf(g.f)); void from; pile.his = true; const e = { ...g, wait, here: false, pile }; gv.set(g.i, e); if (F[g.f]) F[g.f].set('bet', { d: 0.3 }); fling(pile, giftAt(g.t, g.i % 4)).then(() => { e.here = true; }); }
    given = Math.max(given, st.gi || 0);
    for (const [i, g] of gv) { if (!g.here || g.off) continue; const on = P.some((q) => q.i === i), done = N.some((q) => q.i === i); if (on || (done && g.wait && !calm && !g.due)) continue; if (!done && !calm) continue; g.off = true; const to = done ? g.t : g.f; ctx.stage.wait(done && !g.wait ? 0.7 : 0.1).then(() => { const f = [g.pile.x, g.pile.z], e = stackAt(to); return ctx.stage.go(0.4, (u) => { const k = ease(u); g.pile.x = f[0] + (e[0] - f[0]) * k; g.pile.z = f[1] + (e[1] - f[1]) * k; }); }).then(() => { g.pile.drop(); gv.delete(i); hear('poker_click'); if (done) note(to, '+' + g.n, 'good', 3); }); }
    if (tossed && ctx.now() > tossed.till) { const o = tossed; tossed = null; const k = rackOf(); if (k) k.add(o.pile.L.slice(), toSeat(my(), o.pile.x, o.pile.z)); o.pile.drop(); }   // (the keeper has said nothing: they come back)
  }
  // chips of his that lie before somebody else and aren't that one's yet
  const promised = (s) => { const P = S().gf || []; let n = tossed && s === my() ? tossed.n : 0; for (const g of gv.values()) if (g.f === s && P.some((q) => q.i === g.i)) n += g.n; return n; };
  const recall = (s) => { for (const [i, g] of gv) if (g.f === s && g.wait) { g.pile.drop(); gv.delete(i); } }, regift = () => { for (const g of gv.values()) g.pile.drop(); gv.clear(); if (tossed) tossed.pile.drop(); tossed = null; given = undefined; };
  // whom a chip thrown from x, z (his chair's frame) that way would reach
  const target = (x, z, vx, vz, m = 1) => { const s = my(), H = S().H; if (V.myTurn() || tossed || !H && !S().ch[s]) return null; const [ax, az] = at(s, 0), y = yawOf(s), c = Math.cos(y), k = Math.sin(y), P = [ax + x * c + z * k, az - x * k + z * c], d = Math.atan2(vx * c + vz * k, -vx * k + vz * c); let best = null; S().ch.forEach((q, i) => { if (!q || i === s || q.w || !(q.c > 0 || q.hu)) return; const [gx, gz] = at(i, 0.1); let a = Math.atan2(gx - P[0], gz - P[1]) - d; a = Math.abs(a - PI * 2 * Math.round(a / (PI * 2))); if (a < 1.2) { a = Math.min(a / 0.27, Math.sin(a) * Math.hypot(gx - P[0], gz - P[1]) / 0.2); if (a < m) { m = a; best = i; } } }); return best; };

  let boom = null;
  async function bet(s, n) { // out of his own stack, over the line
    const q = T.s[s], p = F[s]; if (!n || !q) return; if (q.chips.n < n && gv.size) recall(s);
    if (q.chips.own) { // his own: each chip from where it lies
      const b = new Pile(chips, [0, 0, 0, 0], ...at(s, D.bet), yawOf(s)), A0 = q.chips.give(n), Y0 = q.chips.yaw, [X, Z] = at(s, 0), c = Math.cos(Y0), k = Math.sin(Y0), L = [0, 0, 0, 0]; for (const o of A0) L[o.v]++; b.L = L; b.set(); const to = []; for (const it of b.it) { it.on = false; for (let j = 0; j < it.of; j++) to.push({ v: WORTH.indexOf(it.n), x: b.x + it.u * c + it.v * k, z: b.z - it.u * k + it.v * c, y: TOP + it.h + (j + 0.5) * CHIP.h }); }
      const T0 = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Y0), fl = A0.map((o) => { const i = to.findIndex((e) => e.v === o.v), e = to.splice(i, 1)[0]; return { e, x: X + o.x * c + o.z * k, y: TOP + o.y, z: Z - o.x * k + o.z * c, i: chips.make(WORTH[o.v], { q: T0.clone().multiply(o.q), k: 1.3 }) }; }); hear('bet');
      await fly(0.3, (u) => { const w = out(u); for (const f of fl) { f.i.x = f.x + (f.e.x - f.x) * w; f.i.z = f.z + (f.e.z - f.z) * w; f.i.y = f.y + (f.e.y - f.y) * w + Math.sin(u * PI) * 0.03; f.i.k = 1.3 - 0.3 * w; f.i.q.slerp(T0, w * 0.5); } }); for (const f of fl) chips.drop(f.i); for (const it of b.it) it.on = true; if (q.bet) { q.bet.add(b.L); b.drop(); } else q.bet = b; return; }
    if (q.chips.n < n) q.chips.add(split(n - q.chips.n)); const b = new Pile(chips, q.chips.take(n), ...(T3[s] && T3[s].m && T3[s].m.f.some(Boolean) ? at(s, D.bet, 0.2) : stackAt(s)), yawOf(s)); if (p) { p.set('bet', { d: D.bet }); await wait(0.12); } hear('bet'); await moveTo(b, at(s, D.bet), 0.3, 0, 0.012, out); if (q.bet) { q.bet.add(b.L); b.drop(); } else q.bet = b;
  }
  async function fromPack(secs) { hear('card_slide'); await lead(-1, DECK[0] - 0.02, DECK[1], CARD.t * 49, secs, 0.02); return cards.make(0, { ...onPack, flip: PI }); }
  async function shuffle() { // two halves apart, riffled together, twice
    hear('card_shuffle'); const [p, q] = pack, x0 = DECK[0], tw = (TIME.shuffle - 0.35) / 2 - 0.36, hands = (d, s) => { dealer.go(1, x0 + d, TOP + 0.03, DECK[1], s / rate, 0); dealer.go(-1, x0 - d, TOP + 0.03, DECK[1], s / rate, 0); }; dealer.look(x0, TOP, 0.1); lead(1, x0 + 0.11, DECK[1], 0.03, 0.25); await lead(-1, x0 - 0.11, DECK[1], 0.03, 0.25);
    for (let r = 0; r < 2; r++) { hands(0.17, 0.18); await fly(0.18, (u) => { p.x = x0 - 0.075 * u; q.x = x0 + 0.075 * u; q.y = TOP + CARD.t * HALF * (1 - u); }); await fly(tw, (u) => { p.thick = q.thick = HALF * (1 - u * 0.5); p.tip = q.tip = Math.sin(u * 40) * 0.02; }); hands(0.1, 0.18); await fly(0.18, (u) => { p.tip = q.tip = 0; p.x = x0 - 0.075 * (1 - u); q.x = x0 + 0.075 * (1 - u); p.thick = q.thick = HALF * (0.5 + u * 0.5); q.y = TOP + CARD.t * HALF * u; }); }
  }
  function open(s, c) { const q = T.s[s]; if (!q || q.up) return; q.up = c; if (!q.cards.length) return; reveal(s); hear('card_turn'); q.cards.forEach((x, i) => { x.face = c[i]; x.tip = 0; cardTo(x, openAt(s, i), 0.5, { flip: 0 }); }); }

  // he sits down, or gets up, in the middle of a hand: all of it turns to him
  function turnTo() { T.s.forEach((q, i) => { if (q && !demo && !flying.size && !!q.chips.own !== (i === my())) { const n = q.chips.n; q.chips.drop(); if (T3[i]) T3[i].clear(); q.chips = stackOf(i, n); } }); if (L0.s === my() || flying.size || (grab && grab.far)) return; const old = L0.s; place(); T.bd.forEach((c, i) => cardTo(c, boardAt(i), 0.4)); T.pots.forEach((p, j) => p && moveTo(p, j ? sideAt(j) : L0.pot, 0.4)); T.s.forEach((q, s) => { if (!q) return; if (s === old || s === L0.s) { [q.chips.x, q.chips.z] = stackAt(s); if (!q.up) q.cards.forEach((c, j) => cardTo(c, holeAt(s, j), 0.3)); } if (q.up) q.cards.forEach((c, j) => cardTo(c, openAt(s, j), 0.3)); }); }

  const DO = {
    async new([, btn, list]) { // the last hand's cards go back to the pack, the button moves on
      for (const g of gv.values()) g.due = true; const old = T.s.flatMap((q) => (q ? q.cards : [])).concat(T.bd, T.dead), was = T.s, B = new Map(list.map((q) => [q[0], q])); peek.show(null); if (old.length) { hear('cards_away'); lead(-1, MUCK[0] - 0.05, 0.25, 0.01, 0.25); old.forEach((q, i) => { q.on = true; cardTo(q, onPack, 0.35 + i * 0.012, { flip: PI, hop: 0.05, e: ease }).then(() => cards.drop(q)); }); }
      place(); for (const p of T.pots) if (p) p.drop(); T = fresh(btn); was.forEach((q, s) => { if (!q) return; unbet(q); if (q.chips.own) { q.chips.allBack(); q.chips.tidy((c) => c.x < 0.12); } if (!B.has(s)) q.chips.drop(); });
      for (let s = 0; s < SEATS; s++) { const e = B.get(s), q = was[s]; body(s, e && e[2]); if (!e) continue; if (q) { T.s[s] = { ...q, cards: [], up: null, one: null, gone: false, kind: e[2], note: null, won: 0 }; { const n = e[1] - promised(s); if (q.chips.n !== n) swap(q.chips, n); } if (q.chips.own) q.chips.change(); } else seat(s, e[1], e[2]); }
      const to = at(btn, D.bet - 0.02, -0.2); if (!button.on) { button.on = true; [button.x, button.z] = to; } else { const f = [button.x, button.z]; fly(0.5, (u) => { const q = ease(u); button.x = f[0] + (to[0] - f[0]) * q; button.z = f[1] + (to[1] - f[1]) * q; }); }
    },
    async blind([, s, n]) { note(s, T.blinds++ ? w(['velika', 'big blind']) : w(['mala', 'small blind']), 'n', 1.2); bet(s, n); },
    async deal([, L]) {
      await shuffle(); T.id = demo ? demo.id : S().n; const c = TIME.card;
      for (let j = 0; j < 2; j++) for (const s of L) { const q = T.s[s], x = await fromPack(c * 0.35), to = holeAt(s, j); if (!q) { cards.drop(x); continue; } q.cards.push(x); lead(-1, DECK[0] + (to.x - DECK[0]) * 0.16, DECK[1] + 0.1 + Math.max(0, to.z - DECK[1]) * 0.12, CARD.t * 40, c * 0.5, 0); cardTo(x, to, 0.34, { spin: 0.9, hop: 0.02 }); await wait(c * 0.55); }
      L.forEach((s, i) => { const p = F[s]; if (p) soon(0.4 + ((i * 7 + T.id * 3) % 5) * 0.28, () => { if (!T.s[s] || T.s[s].cards.length < 2 || p.do === 'fold') return; const C = T.s[s].cards; p.set('peek'); fly(1.1, (u) => { for (const q of C) { q.tip = -0.4 * Math.sin(Math.min(1, u * 1.15) * PI); q.y = TOP + Math.sin(-q.tip) * CARD.h / 2; } }); soon(1.2, () => { if (p.do === 'peek') p.set('wait'); }); }); });   // (everybody looks at his own)
      T.ready = true;
    },
    async think([, s, , sign]) { T.on = s; const p = F[s], [x, z] = at(s, 0); watch(x, z); dealer.look(x, 1.2, z); if (p) { p.set('think', { sign }); const l = T.last >= 0 && T.last !== s ? T.last : my(); if (l >= 0 && l !== s) p.eyes = eyesTo(s, ...at(l, -0.4)); } },
    async late([, s]) { note(s, w(['vreme!', 'time!']), 'bad'); },
    async a([, s, v, n, all]) {
      const p = F[s], q = T.s[s]; T.on = -1; if (!q) return;
      if (v === 'f') { if (p) p.set('fold'); note(s, w(['baca', 'fold']), 'bad', 1.5); if (q.chips.own) q.chips.allBack(); reveal(s); hear('card_slide'); if (p) await wait(0.1); q.cards.forEach((x, i) => { const k = T.dead.length + i; x.tip = 0; cardTo(x, { x: MUCK[0] + (i - 0.5) * 0.02, y: TOP + k * CARD.t, z: MUCK[1], yaw: k * 0.7 }, 0.4, { flip: PI, hop: 0.03, spin: 0.6 }); }); T.dead.push(...q.cards); q.cards = []; }
      else if (v === 'k') { if (q.chips.own) q.chips.allBack(); if (p) p.set('knock'); hear('poker_knock'); note(s, w(['dalje', 'check']), 'n', 1.6); }
      else { if (v !== 'c') T.last = s; note(s, all ? 'ALL IN' : v === 'c' ? w(['prati', 'call']) : v === 'b' ? w(['ulaže', 'bet']) : w(['diže', 'raise']), all ? 'bad' : v === 'c' ? 'n' : 'on', all ? 3 : 1.6); if (all) { hear('poker_allin'); tell('look', 0.25, world(s)); boom = { s, t }; } bet(s, n); }
    },
    async back([, s, n]) { await settle(); const q = T.s[s]; if (!q || !q.bet) return; const p = pileAt(q.bet.take(n), s, D.bet); if (!q.bet.n) { q.bet.drop(); q.bet = null; } moveTo(p, stackAt(s), 0.35).then(() => { q.chips.add(p.L); p.drop(); }); },
    async pull([, pots]) { // his two hands sweep the bets in; what somebody who is all in can't win lies apart
      await settle(); T.on = -1; T.last = -1; { const k = rackOf(); if (k) k.allBack(); } const L = T.s.filter((q) => q && q.bet); dealer.look(0, TOP, 0.4);
      if (L.length) { hear('chips_in'); lead(1, 0.5, 0.25, 0.02, 0.2); await lead(-1, -0.6, 0.3, 0.02, 0.2); lead(1, 0.05, 0.12, 0.02, 0.35, 0.01); lead(-1, L0.pot[0] + 0.14, L0.pot[1] - 0.02, 0.02, 0.35, 0.01); if (!T.pots[0]) T.pots[0] = new Pile(chips, [0, 0, 0, 0], ...L0.pot); const P = T.pots[0]; await Promise.all(L.map((q) => { const x = q.bet; q.bet = null; return moveTo(x, L0.pot, 0.34, 0, 0.004).then(() => { P.add(x.L); x.drop(); }); })); }
      for (let j = 1; j < pots.length; j++) { const P = T.pots[0], have = T.pots[j], n = pots[j] - (have ? have.n : 0); if (n <= 0 || !P || P.n < n) continue; const x = new Pile(chips, P.take(n), P.x, P.z); if (!have) T.pots[j] = x; moveTo(x, sideAt(j), 0.22).then(() => { if (have) { have.add(x.L); x.drop(); } }); }
    },
    async bd([, L, hold]) {
      await settle(); T.on = -1; dealer.look(0, TOP, 0.3); const burn = await fromPack(0.16); T.dead.push(burn); lead(-1, BURN[0], BURN[1], CARD.t * 3, 0.14, 0); cardTo(burn, { x: BURN[0] + T.dead.length * 0.003, y: TOP + T.dead.length * CARD.t, z: BURN[1], yaw: 0.2 }, 0.2); await wait(0.14);
      if (hold) { hear('poker_knock'); await wait(hold); }   // (all in: he makes them wait for it)
      for (const f of L) { const to = boardAt(T.bd.length), x = await fromPack(0.13); x.face = f; T.bd.push(x); lead(-1, to.x * 0.9, Math.min(to.z, 0.24), CARD.t * 2, 0.2, 0); hear('card_turn'); cardTo(x, to, 0.4, { flip: 0 }); await wait(0.2); } watch(...BOARD); if (T.open) tell('look', 0.3);
    },
    async up([, s, c]) { T.on = -1; await settle(); open(s, c); if (F[s]) F[s].set('bet', { d: 0.24 }); T.open = true; },
    async muck([, s]) { const q = T.s[s]; if (!q) return; note(s, w(['baca', 'muck']), 'n', 2); reveal(s); q.cards.forEach((x, i) => { const [X, Z] = at(s, 0.31, (i - 0.5) * 0.06 - 0.04); cardTo(x, { ...holeAt(s, i), x: X, z: Z }, 0.3); }); if (F[s]) F[s].set('fold'); },
    async rake([, n]) { await settle(); const P = T.pots.reduce((x, y) => (y && (!x || y.n > x.n) ? y : x), null); if (!P) return; const x = new Pile(chips, P.take(n), P.x, P.z); await lead(-1, P.x, P.z, 0.03, 0.2); dealer.go(-1, SLOT[0], TOP + 0.03, SLOT[1], 0.28 / rate, 0.02); await moveTo(x, SLOT, 0.28, 0.012, 0.01); fly(0.2, (u) => { x.y = 0.012 - u * 0.05; }).then(() => x.drop()); },
    async win([, j, W, v, five]) {
      await settle(); const P = T.pots[j], sum = W.reduce((x, q) => x + q[1], 0); T.won = { five, who: W.map((q) => q[0]) }; T.said = v || 0; T.res = T.res && T.res.id === T.id ? T.res : { id: T.id, n: {} }; for (const [s, n] of W) T.res.n[s] = (T.res.n[s] || 0) + n;
      if (P) { hear('chips_out'); const c = [P.x, P.z]; await lead(-1, ...c, P.high, 0.22); delete T.pots[j];
        for (const [i, [s, n]] of W.entries()) { const last = i === W.length - 1, x = last ? P : new Pile(chips, P.take(n), ...c), to = at(s, D.bet), q = T.s[s]; if (last && x.n !== n) swap(x, n); if (!i) { const near = dealer.reach(-1, c[0] + (to[0] - c[0]) * 0.4, c[1] + (to[1] - c[1]) * 0.4); dealer.go(-1, near[0], TOP + 0.03, near[1], 0.4 / rate, 0.01); }
          moveTo(x, to, 0.55, 0, 0.004).then(async () => { if (F[s]) F[s].set('win', { d: D.bet }); await wait(0.35); hear('chips_in'); await moveTo(x, stackAt(s), 0.4, 0, 0.01); if (q) q.chips.add(x.L); x.drop(); }); if (q) { q.won += n; q.note = { text: '+' + q.won, kind: 'good', till: t + 9 }; } } }
      if (sum >= BB * 60) tell('cheer', Math.min(0.6, 0.15 + sum / BB / 400), world(W[0][0])); if (!demo && W.some((q) => q[0] === my())) dealer.nod();
    },
    async end() { await settle(); for (const g of gv.values()) g.due = true; await wait(0.9); },
    async void() { peek.show(null); for (const q of T.s) if (q) { unbet(q); T.dead.push(...q.cards); q.cards = []; } for (const p of T.pots) if (p) p.drop(); T.pots = []; dealer.shrug(); ctx.say(w(['ruka je prekinuta, svako dobija svoje nazad', 'the hand is off, everybody gets his chips back'])); },
  };
  // (the club's own table, rooms/poker: somebody is pointed at; his chips go to the others)
  DO.caught = async ([, s, by, text]) => { T.on = -1; note(s, text, 'bad', 4); if (T.s[by]) note(by, '!', 'on', 2); hear('poker_allin'); };
  DO.gift = async ([, s, L]) => { await settle(); const q = T.s[s]; hear('chips_out'); await Promise.all(L.map(async ([to, n]) => { if (q && q.chips.n < n) q.chips.add(split(n - q.chips.n)); const x = pileAt(q ? q.chips.take(n) : split(n), s, D.stack), y = T.s[to]; await moveTo(x, stackAt(to), 0.9, 0, 0.05); if (y) { y.chips.add(x.L); y.note = { text: '+' + n, kind: 'good', till: t + 3 }; } x.drop(); })); if (q && !q.chips.n && !q.cards.length && !q.bet) { q.chips.drop(); T.s[s] = null; } hear('chips_in'); };
  const STOP = new Error('stop');
  async function act(e, R) { const end = ctx.stage.T + timeOf(e) / rate; if (!demo) await dealer.ready(); if (DO[e[0]]) await DO[e[0]](e); const rest = end - ctx.stage.T; if (rest > 0) await ctx.wait(rest); if (R && R.stop) throw STOP; }

  // ---- the house alone, while no player has chips on the table: hand after hand, worked out of the clock, so every page sees the same ones and nothing is sent. Every EVENING they begin anew with their own chips; a page that comes later
  // plays what has been so far through in its head, one hand a picture, and comes in at the next one
  const playing = () => S().ch.some((c) => c && c.hu && c.c > 0) || (S().H && !S().H.over); let plan = null, folkAt = -9, folk = null;
  function hand(P) { const rng = rngOf(P.per * 641 + P.n * 97 + 5), E = [], o = { folk: P.folk, demo: true, here: [] }; let hid, secs = 0; const S0 = P.S; for (;;) { const R = nextStep(rng, P.S, hid, o); if (!R) return null; P.S = R.state; if (R.hid !== undefined) hid = R.hid; E.push({ at: secs, to: secs + R.secs, ev: R.show.ev, S: E.length ? E[E.length - 1].next : S0, next: P.S }); secs += R.secs; if (P.S.H.over) break; } P.n++; const h = { at: P.to, E, id: -P.S.n };   // (never the number of a real hand)
    P.to += secs + 0.3; return h; }
  function alone() {
    const now = ctx.now(); if (now - folkAt > 1) { folkAt = now; folk = ctx.folk(); } if (!folk || folk.length < 2) return; const per = Math.floor(now / EVENING), key = JSON.stringify(folk); if (!plan || plan.per !== per || plan.key !== key) plan = { per, key, folk, S: start(), n: 0, to: per * EVENING };
    if (now < plan.to) return; const h = hand(plan); if (h && now < plan.to - 4) deal(h, now - h.at);
  }
  async function deal(h, late) { const me = demo = { stop: false, id: h.id }, from = Math.max(0, h.E.findIndex((q) => q.to > late)); rate = 1; if (from) { lay(h.E[from].S); T.id = h.id; if (F.some(Boolean)) watch(...BOARD); } try { for (const q of h.E.slice(from)) for (const e of q.ev) await act(e, me); await settle(); } catch (err) { if (err !== STOP) console.error('[bay] poker', err); await settle(); clear(); } if (demo === me) { demo = null; rate = 1; } }

  // ---- what he does, all of it on the table: a stack he takes for his money; his cards lift at a click, thrown into the middle they are folded, turned over at the end; his chips are rack.js: what of them lies before the line is what he is about
  // to bet, and nothing is bet until he presses the plate (or Space); when he has folded and only the house's people play on, a tap on the pack hurries them
  let asking = false, spied = null, spyP = null, sat1 = 0, up = false, forN = -1, bent = 0, askAt = 0, was = 3, grab = null, over = null, offers = []; const OFFER = [200, 500, 1000, 2000], inPot = (H) => H.p.reduce((s, x) => s + x.in, 0);
  const idleHand = () => { const H = S().H; return !!H && !H.over && !!mineH() && mineH().f && !H.p.some((x) => !x.bot && !x.gone && !x.f) && !S().rush; };
  // words: the plates he can press
  const KEY = 'game-review/place/poker-hands'; let hands0 = (() => { try { return +localStorage.getItem(KEY) || 0; } catch { return 0; } })(), turnT = 0, words = [];
  // WHAT HE IS ABOUT TO SAY: his chips past the line, in words, and only one number: what he calls, what he bets, what he raises TO (as the numbers by everybody's bets are), or all of it. { move, n: what it costs him now, text, kind, ok } or null: nothing but a check
  // Chips past the line that are no raise yet: ok false, a press puts the missing ones there
  let nope = -9;
  function bid() {
    const H = S().H, q = mineH(), m = may(H), k = rackOf(); if (!m || !k) return null; const p = k.out, tot = q.st + p, ALL = 'ALL IN';
    if (p <= m.call || !m.raise) return m.call ? { ok: true, move: 'c', n: m.call, all: m.call >= q.c, text: m.call >= q.c ? `${w(['PRATI', 'CALL'])}: ${ALL} ${m.call}` : `${w(['PRATI', 'CALL'])} ${m.call}`, kind: m.call >= q.c ? 'all' : 'on' } : null;
    if (tot < m.lo) return { ok: false, n: m.lo - q.st, text: w([`JOŠ ${m.lo - tot} DA ${H.to ? 'DIGNEŠ' : 'ULOŽIŠ'}`, `${m.lo - tot} MORE TO ${H.to ? 'RAISE' : 'BET'}`]), kind: 'dim' };
    return { ok: true, move: 'r:' + tot, n: p, all: p >= q.c, text: p >= q.c ? `${ALL} ${p}` : H.to ? `${w(['DIGNI NA', 'RAISE TO'])} ${tot}` : `${w(['ULOŽI', 'BET'])} ${tot}`, kind: p >= q.c ? 'all' : 'on' };
  }
  const say = () => { if (folding) return true; const P = bid(); if (!P) return { move: 'c' }; if (P.ok) return { move: P.move }; V.size(mineH().st + P.n); nope = t; hear('poker_click'); return true; };
  // HE THROWS HIS CARDS AWAY: only by its own plate or F, never by what he does with the cards. They slide off towards the middle for TAKE s, and until they are there he can have them back
  const TAKE = 2; let folding = null; const fold = (on) => { if (on === !!folding) return true; const s = my(), q = T.s[s]; if (on) { if (!V.myTurn() || !may(S().H).call || !q) return true; folding = { t, id: T.id }; hear('card_slide'); } else { folding = null; hear('card_slide'); if (q) q.cards.forEach((c, j) => cardTo(c, holeAt(s, j), 0.18)); } return true; };
  // after the hand, and once he is all in, he may turn his cards over for everybody: both, or only one of them (rules.js: show). Nobody's page knows a face before he does
  let hush = -1; const ends = () => { const H = S().H, q = mineH(); return !demo && !!H && H.over && !!T.won && T.id === H.id && !!q && !q.f && !q.h && !q.bot && hush !== H.id && !!ownCards(); }, opens = () => { const H = S().H, q = mineH(); return !demo && !!H && !H.over && T.id === H.id && !!q && q.a && !q.f && !q.h && T.ready && !!ownCards(); }, inWords = (c, bd) => { const l = w([0, 1]); if (bd.length) return nameOf(score([...c, ...bd]), l); const [a, b] = c.map((q) => q % 13).sort((x, y) => y - x); return a === b ? nameOf(score(c), l) : `${ONE[a][l]}${l ? ' and ' : ' i '}${ONE[b][l]}`; };
  function pick(x, z, ray) { // what of his is there, but for his chips (rack.js)
    const s = my(), q = T.s[s], H = S().H, d = (a, b) => Math.hypot(x - a, z - b), near = (L, r) => L.reduce((b, c) => { const e = d(c.x, c.z); return e < r && (!b || e < b[0]) ? [e, c] : b; }, null); { const o = near(offers, 0.1); if (o) return { k: 'offer', o: o[1] }; } if (!H || demo || T.id !== H.id || !q) return null; const me = mineH();
    if (me && !me.f && q.cards.length === 2 && (peek.hit(ray) >= 0 || (bent < 0.5 && q.cards.some((c) => d(c.x, c.z) < 0.115)))) return folding ? { k: 'back' } : ownCards() ? { k: 'cards' } : null;
    if (idleHand() && d(...DECK) < 0.16) return { k: 'rush' }; return null;
  }
  const M5 = new THREE.Matrix4(), V5 = new THREE.Vector3(), V6 = new THREE.Vector3(), rayOf = (r) => { const s = my(), y = yawOf(s), [a, b] = at(s, 0); M5.copy(G.matrixWorld).multiply(m4.makeRotationY(y).setPosition(a, TOP, b)).invert(); return { o: r.ray.origin.clone().applyMatrix4(M5), d: r.ray.direction.clone().transformDirection(M5) }; };
  // the table as a state has it, without a show
  function lay(s) {
    clear(); place(); const H = s.H; s.ch.forEach((c, i) => { if (!c || !(c.c || (H && handOf(s, i)))) return; seat(i, c.c - (s.gf || []).reduce((n, g) => n + (g.f === i && !g.$ ? g.n : 0), 0), c.k); body(i, c.k); }); regift(); if (!H || H.over) return;
    T.id = H.id; T.btn = H.btn; T.ready = true; button.on = true; [button.x, button.z] = at(H.btn, D.bet - 0.02, -0.2);
    for (const q of H.p) { const x = T.s[q.s] || seat(q.s, q.c, q.bot); if (q.st) x.bet = pileAt(split(q.st), q.s, D.bet); if (!q.f) x.cards = [0, 1].map((j) => cards.make(q.h ? q.h[j] : 0, { ...(q.h ? openAt(q.s, j) : holeAt(q.s, j)), flip: q.h ? 0 : PI })); x.up = q.h || null; if (F[q.s] && q.f) F[q.s].set('out'); }
    H.bd.forEach((f, i) => T.bd.push(cards.make(f, { ...boardAt(i), flip: 0 }))); potsOf(H.p.map((q) => ({ ...q, in: q.in - q.st }))).forEach((x, j) => T.pots.push(new Pile(chips, split(x.n), ...(j ? sideAt(j) : L0.pot))));
  }
  let near4 = 0, eyeT = 0, told = -9, askUp = -9, pull = 0, choiceOf = -1; const bodies = [], V7 = new THREE.Vector3();
  const V = {
    dealer, hurt(e) { if (e.who !== 'dealer') return; if (e.back) dealer.replace(); else dealer.fall(e.dir[0] * Math.cos(ctx.socket.rotation.y) - e.dir[1] * Math.sin(ctx.socket.rotation.y) < 0 ? 1 : -1); },   // (something got him: HOW-TO.md; the hand waits for the next one)
    get T() { return T; }, get demo() { return demo; }, get words() { return words; }, folk: F, solid: [[0, 0, 2.94, 0.7, 1], [0, 0, 1.9, 1.44, 1]],
    async play(show, by, p) { if (demo) { const d = demo; d.stop = true; rate = 9; while (demo === d) await ctx.wait(0.03); } rate = show.q ? RUSH : 1; for (const e of show.ev) { if (S().rush && !show.q) rate = RUSH; try { await act(e, null); } catch (err) { console.error('[bay] poker', e, err); } } await settle(); shown = p.n; rate = 1; },
    restore(s) {
      if (!demo) { shown = ctx.machine().n; dealer.rush(); lay(s); }
    },
    myTurn: () => { const H = S().H, q = mineH(); return !!q && !ctx.stage.fast && !demo && H.turn >= 0 && H.p[H.turn] === q && !q.bot && shown === ctx.machine().n && T.id === H.id; },
    
    get rack() { return rackOf(); }, get plan() { return V.myTurn() ? bid() : null; }, get gifts() { return gv; }, get tossed() { return tossed; }, theirs: T3, handsOwn: hands2,
    // so much this street in all: those chips go before the line. No more than the call: none, the button says what it costs
    size(to) { const H = S().H, m = may(H), q = mineH(), k = rackOf(); if (!m || !k) return; to = Math.round(to / UNIT) * UNIT; k.shift(m.raise && to > H.to ? clamp(to, m.lo, m.hi) - q.st : 0); },
    part(f) { const H = S().H, m = may(H); V.size(f ? H.to + (inPot(H) + m.call) * f : m.hi); },
    wheel(d) { const k = rackOf(); if (k && k.held) { k.more(d); return true; } if (!V.myTurn() || !k) return true; const H = S().H, m = may(H), a = mineH().st + k.out, s = H.bb ? H.bb : a < 200 ? BB : a < 1000 ? 50 : 100; V.size(d > 0 ? (a <= H.to || a < m.lo ? m.lo : Math.floor(a / s) * s + s) : a <= m.lo ? 0 : Math.max(m.lo, Math.ceil(a / s) * s - s)); return true; },
    go: () => true, chord: true, get holding() { const k = rackOf(); return !!(k && k.held) || !!grab; },
    key(code) { // the keys written on the plates: Space says what the chips say, up and down put chips before the line, 1 half the pot, 2 the pot, A (or 3) all of them, F folds (and takes it back), C the cards, O turns them over for everybody
      const q = mineH(), H = S().H, enter = code === 'Space' || code === 'Enter'; if (code === 'KeyC' && q && !demo) { if (ownCards()) V.lift(!up); return true; } if (code === 'KeyO' && (ends() || opens())) return { move: H.over ? 'show' : 'open' }; if (code === 'KeyF' && ends()) { hush = H.id; V.lift(false); return true; } if (code === 'KeyF' && folding) return fold(false);
      if (V.myTurn()) { const more = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[code], part = { Digit1: 0.5, Digit2: 1, Digit3: 0, KeyA: 0 }[code]; if (folding) return more || part !== undefined || enter || code === 'KeyA' ? true : null; if (more) V.wheel(more); else if (part !== undefined) V.part(part); else if (enter) return say(); else if (code === 'KeyF') return fold(true); else return null; return true; } if (code === 'KeyA' && q) return true;
      return enter ? (idleHand() ? { move: 'rush' } : true) : code === 'KeyQ' ? true : null;
    },
    // (the hologram watch in the club: these two of his are seen, as they are bent up under his eyes; null: no longer)
    spy(s, c) { if (!c) { if (spied) { spied = null; spyP.show(null); } return; } if (spied && spied.s === s && spied.k === c.join()) return; if (!T.s[s] || T.s[s].cards.length < 2) return; if (!spyP) spyP = new Peek(G, lamp); spied = { s, k: c.join(), b: 0 }; spyP.show(c, [holeAt(s, 0), holeAt(s, 1)].map((h, i) => ({ ...h, k: 1.55, yaw: yawOf(s), x: h.x + Math.cos(yawOf(s)) * (i - 0.5) * 0.078, z: h.z - Math.sin(yawOf(s)) * (i - 0.5) * 0.078 })), [0, 1].map((j) => ({ ...heldAt(s, j), k: OWN * HELD.k / 1.55 }))); }, get spied() { return spied; },
    pic(on) { if (!spied) return; const y = T.s[spied.s]; if (y) for (const z of y.cards) z.on = on ? false : true; cards.commit(); spyP.mesh.visible = !!on; },   // (only in the hologram's own picture: with his own eyes nobody across the table sees the faces)
    lift(on) { if (on === up) return; up = on; if (!(S().H && S().H.over)) ctx.move('peek:' + (on ? 1 : 0)); },
    // his cards are in the middle of a hand: getting up throws them away, so main.js asks twice (true: go on, he may get up)
    sure() { const H = S().H, q = mineH(); if (!q || q.bot || q.f || H.over || demo || q.a) return true; if (t - askUp < 2.5) return true; askUp = t; ctx.say(w(['ruka još traje: još jednom i ustaješ, karte se bacaju', 'the hand is still on: once more and you get up, your cards are thrown away'])); return false; },
    get folding() { return !!folding; }, get choice() { return ends() ? 'end' : opens() ? 'open' : null; },
    // THE MOUSE. Left held on a chip: it comes along, let go it drops, flicked it slides (thrown at somebody while it isn't his turn: it is a gift); the wheel meanwhile takes more or fewer. A click sends one before the line and back again; not his turn: it
    // is flipped. Right: held ones are flipped or riffled; else what lies before the line comes back, the last first; a stack is riffled, a lying chip spun on its edge, on the bare cloth: all that lies about goes back to the stacks
    point(ray, type) {
      const s = my(); if (s < 0) return null; const q = T.s[s], k = rackOf(), R = k && rayOf(ray), I = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -(G.getWorldPosition(new THREE.Vector3()).y + TOP + 0.02)), new THREE.Vector3()); if (I) G.worldToLocal(I); const { x, z } = I || { x: 99, z: 99 };
      if (type === 'back') { if (!k) return true; const o = k.pick(R); if (k.held) k.trick(k.held.L.length > 1 ? 'riffle' : 'flip'); else if (k.out && V.myTurn()) k.back(o); else if (o) k.trick(o.col ? 'riffle' : 'spin', o); else { k.tidy(); k.allBack(); } return true; }
      if (k && k.held) { if (type === 'pointermove') { k.aim(R); return true; } if (type !== 'pointerup') return true;
        const o = k.letGo(target); if (o.k === 'click') { if (o.was === 'in') k.send(o.c, 'home'); else if (V.myTurn()) { k.send(o.c, 'in'); k.log.push([o.c]); } else { const col = k.column(o.c.v, 'home'); k.unhand(o.c); o.c.st = 'col'; o.c.col = col; col.L.push(o.c); k.trick('flip', { c: o.c, col }); } return true; }
        if (o.k === 'toss') { const y = yawOf(s), [a, b] = at(s, 0), c = Math.cos(y), e = Math.sin(y), L = [0, 0, 0, 0], g = o.L[0]; for (const p of o.L) L[p.v]++; const pile = new Pile(chips, L, a + g.x * c + g.z * e, b - g.x * e + g.z * c, y); pile.y = Math.max(0, g.y); pile.his = true; tossed = { t: o.to, n: pile.n, pile, till: ctx.now() + 2.5 }; tossed.way = fling(pile, giftAt(o.to, ((S().gi || 0) + 1) % 4)); return { move: `gift:${o.to}:${pile.n}` }; } return true; }
      if (type === 'pointermove' && grab) { const y = R ? R.d.y : 0; if (grab.y0 === undefined) { grab.y0 = y; grab.up = up; } if (!grab.far && Math.abs(y - grab.y0) > 0.03) { grab.far = true; if (!up) V.lift(true); } grab.pull = grab.far ? clamp((y - grab.y0) * 4, 0, 1) : 0; return true; }
      if (type === 'pointerup') { const g = grab; grab = null; if (!g) return null; if (!g.far) V.lift(!up); else if (!g.up) V.lift(false); return true; }   // (held and pulled: he looks closer, for as long as he holds. However far he pulls, they stay his)
      // the plates float before everything: asked first, by where they are seen
      const word = () => { const C = ctx.camera; C.updateMatrixWorld(); for (const o of words) { V5.set(o.x, TOP + o.y, o.z); G.localToWorld(V5); C.worldToLocal(V5); V6.copy(ray.ray.origin); C.worldToLocal(V6); const D0 = ray.ray.direction.clone().transformDirection(C.matrixWorldInverse), u = (V5.z - V6.z) / D0.z, g = clamp(-V5.z / 1.6, 0.75, 3), [hw, hh] = plates.at(o.i); if (u > 0 && Math.abs(V6.x + D0.x * u - V5.x) < g * hw && Math.abs(V6.y + D0.y * u - V5.y) < g * hh * 1.1) return { k: o.k }; } return null; };
      let o = over = word(); if (!o) { const e = pick(x, z, ray); if (e && (e.k === 'cards' || e.k === 'back')) o = over = e; } if (!o && k) { const c = k.pick(R); if (c) o = over = { k: 'chip', c }; } if (!o) o = over = pick(x, z, ray); if (type !== 'pointerdown' || !o) return o ? true : null;
      if (o.k === 'chip') { if (folding) return true; k.lift(o.c); k.aim(R); return true; }
      if (o.k === 'offer') { V.taken = o.o; return { move: 'buy:' + o.o.n }; } if (o.k === 'fold') return fold(true); if (o.k === 'back') return fold(false); if (o.k === 'say') return say(); if (o.k === 'check') return { move: 'c' }; if (o.k === 'half' || o.k === 'pot' || o.k === 'all') { V.part({ half: 0.5, pot: 1, all: 0 }[o.k]); return true; }
      if (o.k === 'hide') { hush = S().H.id; V.lift(false); return true; } if (o.k === 'rush' || o.k === 'show' || o.k === 'open' || o.k === 'show:0' || o.k === 'show:1') return { move: o.k }; grab = { k: 'cards' }; if (R) { grab.y0 = R.d.y; grab.up = up; } return true;
    },
    // a friend plays with his chips: what his page says of them (rack.js pack). Only of his own chair
    seen(who, d) { const i = ctx.machine().seats.indexOf(who); if (i < 0 || i === my() || demo) return; (T3[i] = T3[i] || new Theirs(chips, i)).hear(d); },
    // the arms of whoever sits on chair i, for his body (people/gait.js); null: nothing to do
    armsOf(i) { return bodies[i] || (bodies[i] = bodyOf(() => { const h = i === my() ? null : T3[i] && T3[i].m && T3[i].hands(); if (!h) return null; const y = yawOf(i), [a, b] = at(i, 0), c = Math.cos(y), k = Math.sin(y), put = (q) => q && { ...q, at: G.localToWorld(V7.set(a + q.at[0] * c + q.at[2] * k, TOP + q.at[1], b - q.at[0] * k + q.at[2] * c)).toArray() }; return { R: put(h.R), L: put(h.L) }; })); },
    // where a friend's body sits on chair i (people/gait.js, 'seat'), as in the club: he isn't left standing behind it
    sits(i) { const [x, z] = at(i, -CHAIR), p = G.localToWorld(new THREE.Vector3(x, 0, z)); return { kind: 'seat', x: p.x, y: p.y, z: p.z, yaw: yawOf(i) + PI + Math.atan2(G.matrixWorld.elements[8], G.matrixWorld.elements[10]), h: SEATH, table: TOP, cards: 0, ...V.armsOf(i) }; },
    // higher than his own eyes would be, so that the cards are seen from above and the faces round the table all the same
    // (his watch is up: his eyes go down to where they would be over his chair, main.js sets `low`)
    low: 0, wrist: false, eye() { const s = my(), lean = T.open && T.pots[0] && !T.won ? 1 : 0; near4 += (lean - near4) * (1 - Math.exp(-Math.min(0.1, Math.max(0, t - eyeT)) * 2.2)); eyeT = t; if (s >= 0) was = s; const L = L0.s === was ? L0 : layOf(was); const e = near4 * 0.24; const v = { at: G.localToWorld(new THREE.Vector3(L.eye[0] + (L.c[0] - L.eye[0]) * e, TOP + L.high * (1 - e * 0.55), L.eye[1] + (L.c[1] - L.eye[1]) * e)).toArray(), look: G.localToWorld(new THREE.Vector3(L.look[0], TOP, L.look[1])).toArray(), sway: 0.35 }; if (V.low > 0.001) { const u = V.low, a = G.localToWorld(new THREE.Vector3(...((p) => [p[0], TOP + 0.5, p[1]])(at(was, -0.3)))).toArray(), b = G.localToWorld(new THREE.Vector3(...((p) => [p[0], TOP + 0.28, p[1]])(at(was, 0.9)))).toArray(); for (const k of [0, 1, 2]) { v.at[k] += (a[k] - v.at[k]) * u; v.look[k] += (b[k] - v.look[k]) * u; } v.sway = 0.35 + 2.2 * u; } return v; },
    // he who deals throws somebody out of chair i: an arm goes out at him (main.js, thrown)
    slap(i) { const [x, z] = at(i, 0.1), d = x < 0 ? -1 : 1, [X, Z] = dealer.reach(d, x, z); dealer.look(x, 1.3, z); dealer.go(d, X * 0.3, TOP + 0.5, -0.1, 0.25, 0.05); soon(0.3, () => dealer.go(d, X * 1.1, TOP + 0.42, Z, 0.14, 0.02)); soon(0.9, () => dealer.go(d, d * 0.2, TOP + 0.05, -0.14, 0.5, 0.05)); },
    wake() { if (demo) demo.stop = true; },
    idle() { if (!demo && !playing()) alone(); },
    frame(dt) {
      t += dt; for (let i = 0; i < later.length;) if (later[i][0] <= t) later.splice(i, 1)[0][1](); else i++; const cam = ctx.camera.position, far = Math.hypot(cam.x - ctx.at[0], cam.z - ctx.at[2]), M = ctx.machine(), st = M.state, H = st.H, s = my(), real = !demo && H && T.id === H.id, idle = !demo && shown === M.n && !flying.size; dealer.near = far < 16; signs.mesh.visible = plates.mesh.visible = far < 9; dealer.frame(dt); if (!demo && st.rush && rate === 1 && H && !H.over) rate = RUSH;
      // his own two cards: once they lie there, bent sheets instead of flat ones
      const o = ownCards(), q = s >= 0 && !demo ? T.s[s] : null; if (folding && (!real || folding.id !== T.id || !V.myTurn())) folding = null; else if (folding && t - folding.t > TAKE) { folding = null; if (q) q.gone = true; ctx.move('f'); } if (!folding && q && q.gone && V.myTurn() && t - turnT > 4) q.gone = false; const away = folding || (q && q.gone);
      // his arm with the watch comes up where his cards were: they lie down for it, and come back when it is away
      if ((V.low > 0.1 || V.wrist) !== !!low1) { if (!low1) { low1 = { id: T.id, up }; if (up && !ends()) V.lift(false); } else { if (low1.up && low1.id === T.id && !up && o) V.lift(true); low1 = null; } }
      if (o && !q.up && !q.one && T.ready && !away && (peek.cards ? peek.id === T.id : !flying.size)) { if (!peek.cards) { peek.show(o, [holeAt(s, 0), holeAt(s, 1)], [heldAt(s, 0), heldAt(s, 1)]); peek.id = T.id; up = st.pk.includes(s); bent = 0; if (!up && !H.over && !ctx.club) { const id = T.id; hands0++; if (hands0 < 4) ctx.say(w([['točkić gura čipove preko linije, natpis nad njima kaže šta radiš', 'the wheel pushes chips over the line, the words above them say what you do'], ['klik na čip šalje jedan, desni klik ga vraća', 'click a chip to send one, right click takes it back'], ['klik na karte ih spušta i diže, samo ih ti vidiš', 'click your cards to lay them down or lift them, only you see them']][hands0 - 1])); try { localStorage.setItem(KEY, hands0); } catch { /* this visit only */ } soon(0.45, () => { if (T.id === id && ownCards()) V.lift(true); }); } }   // (they come up to him by themselves; a click lays them down)
        for (const x of q.cards) x.on = false; if (ends() && choiceOf !== H.id) { choiceOf = H.id; up = true; } bent += ((up ? 1 : 0) - bent) * (1 - Math.exp(-dt * 9)); pull += ((grab && grab.pull || 0) - pull) * (1 - Math.exp(-dt * 12)); peek.bend(bent, pull); } else if (peek.cards) { peek.show(null); if (q) for (const x of q.cards) x.on = true; }
      if (away && q) { const u = q.gone ? 1 : clamp((t - folding.t) / TAKE, 0, 1), e = ease(u) * 0.85; q.cards.forEach((c, j) => { const h = holeAt(s, j), m = at(s, 0.47, -0.2 + j * 0.03); c.x = h.x + (m[0] - h.x) * e; c.z = h.z + (m[1] - h.z) * e; c.y = TOP + 0.006 + j * 0.002; c.yaw = h.yaw + (j ? -0.5 : 0.35) * e; c.tip = 0; c.flip = PI; }); }
      if (t > sat1) { sat1 = t + 0.5; for (const f of ctx.folk() || []) if (!F[f.seat]) { body(f.seat, 'solid'); F[f.seat].set('out'); } }   // (who sits there without cards)
      if (spied) { const y = T.s[spied.s]; if (!y || y.cards.length < 2 || y.up) V.spy(-1, null); else { spied.b += (1 - spied.b) * (1 - Math.exp(-dt * 9)); spyP.bend(spied.b); spyP.mesh.visible = false; } }
      turnTo(); hands(q, s);
      if (real && !H.over && T.ready && !o && mineH() && !mineH().f && !mineH().bot && ctx.now() > askAt) { askAt = ctx.now() + 2; ctx.askOwn(); }   // (his cards never came: he asks for them again)
      if (real) for (const x of H.p) { const y = T.s[x.s]; if (!y || !y.cards.length || y.up) continue; if (x.h && (x.op || (H.over && T.won))) open(x.s, x.h); else if (x.sh && H.over && T.won && !(y.one || []).join()) { y.one = [0, 1].filter((j) => x.sh[j] >= 0); if (x.s === s) { peek.show(null); for (const c of y.cards) c.on = true; } hear('card_turn'); for (const j of y.one) { y.cards[j].face = x.sh[j]; y.cards[j].tip = 0; cardTo(y.cards[j], openAt(x.s, j), 0.5, { flip: 0 }); } } else if (y.one) continue; else if (x.s !== s && !x.bot && T.ready) { y.tip = (y.tip || 0) + ((st.pk.includes(x.s) ? 0.45 : 0) - (y.tip || 0)) * (1 - Math.exp(-dt * 9)); if (y.tip > 0.002) for (const z of y.cards) { z.face = -1; z.tip = -y.tip; z.y = TOP + Math.sin(y.tip) * CARD.h / 2; } } }   // (somebody shows what he had; a friend lifts his cards)
      gifts(idle && (!H || H.over));
      if (idle && playing()) st.ch.forEach((c, i) => { const x = T.s[i], has = c ? c.c - offTo(i) : 0; if (H && !H.over && handOf(st, i)) return; if (c && c.hu && c.c > 0) { if (!x) seat(i, has); else if (!x.bet && x.chips.n !== has) swap(x.chips, has); } else if (x && !c && !x.cards.length && !x.bet) { x.chips.drop(); T.s[i] = null; } });   // (who has just bought, who has just gone)
      // whose turn, and how long he has
      const mine = V.myTurn(); if (mine && forN !== M.n) { forN = M.n; turnT = t; { const k = rackOf(); if (k) k.change(); } hear('poker_turn'); watch(...at(s, -0.3)); dealer.look(...((a) => [a[0], 1.3, a[1]])(at(s, -0.3))); } const asked = real && !H.over && H.turn >= 0 && shown === M.n && !H.p[H.turn].bot; if (asked) T.on = H.p[H.turn].s;
      const look = o && !up && !q.up && real && !H.over && peek.cards, on = T.on >= 0 && T.s[T.on] ? T.on : look ? s : -1; ring.visible = on >= 0; if (on >= 0) { const his = on === s && !demo, [x, z] = at(on, D.cards, his ? -0.08 : -0.045); ring.position.set(x, TOP + 0.0007, z); ring.scale.setScalar(his ? 0.21 : 0.125); ringM.uniforms.k.value = asked && M.lateAt ? clamp((M.lateAt - ctx.now()) / LATE, 0, 1) : 1; ringM.uniforms.a.value = T.on >= 0 ? 0.95 : 0.4 + 0.3 * Math.sin(t * 5); }
      { // the five cards that won lie in gold, a little higher than the rest
        let n = 0; const W = T.won; for (const c of [...T.bd, ...T.s.flatMap((x, i) => (x && x.up && W && W.who.includes(i) ? x.cards : []))]) { const on = W && W.five.includes(c.face) && c.flip < 0.1; if (!on && !c.lift) continue; c.lift = Math.max(0, (c.lift || 0) + (on ? dt * 0.06 : -dt * 0.06)); c.lift = Math.min(0.012, c.lift); c.y = (c.base || TOP) + c.lift; if (on && n < 14) { m4.compose(v3.set(c.x, c.y - 0.0035, c.z), q4.setFromEuler(e3.set(c.tip || 0, c.yaw, 0)), v4.set(c.k || 1, 1, c.k || 1)); glow.setMatrixAt(n++, m4); } } glow.count = n; glow.instanceMatrix.needsUpdate = true; }
      { // his own chips and hands; what his friends do with theirs; and what he does is told to them
        const k = rackOf(), y = s >= 0 ? yawOf(s) : 0, a = s >= 0 ? at(s, 0) : [0, 0]; if (k) k.frame(dt, { front: T.bd.length || flying.size ? Math.max(0.42, k.board) : Math.max(0.6, k.board), cards: T.s[s].cards.length ? (up && !T.s[s].up ? 0.05 : 0.006) : 0, calm: !!k.held && k.speed > 0.5 && target(k.held.x, k.held.z, k.held.rx, k.held.rz, 0.45) !== null, bet: T.s[s].bet ? T.s[s].bet.high + 0.002 : 0 }); hands2.frame(dt, k && k.hands(), m4.makeRotationY(y).setPosition(a[0], TOP, a[1]));
        for (let i = 0; i < SEATS; i++) if (T3[i]) { if (i === s || demo || !T.s[i]) T3[i].clear(); else T3[i].frame(dt, T.s[i].chips); }
        if (k && ctx.show && (!k.still || k.held || k.act || !k.told) && t - told > 0.085) { told = t; k.told = k.still && !k.held && !k.act; ctx.show(k.pack()); } if (k && !k.still) k.told = false; }
      if (signs.mesh.visible) mark(s); for (const p of chips.piles || []) p.place(TOP); cards.commit(); chips.commit();
    },
    dispose() { F.forEach((p, i) => p && ctx.act(i, null)); for (const p of [...(chips.piles || [])]) p.drop(); for (const q of [hands2, cards, chips, signs, plates, dealer, table, peek]) q.dispose(); for (const m of [ring, glow, halo]) { m.geometry.dispose(); m.material.dispose(); } G.removeFromParent(); },
  };
  // the stacks he may buy; what he holds follows the mouse; the light under what can be taken
  function hands(q, s) {
    const c = s >= 0 ? S().ch[s] : null, want = s >= 0 && ctx.mine() && !(c && c.hu && c.c > 0) && !(mineH() && !mineH().bot && !S().H.over); if (want && demo && T.s[s] && !demo.stop) { demo.stop = true; rate = 9; }
    asking = want;
    if (want !== !!offers.length) { for (const o of offers) if (o !== V.taken) o.drop(); if (!want && V.taken) { const o = V.taken; moveTo(o, stackAt(s < 0 ? was : s), 0.35).then(() => o.drop()); } V.taken = null; const L = want ? OFFER.filter((n) => n <= ctx.gold()) : []; offers = L.map((n, i) => Object.assign(pileAt(split(n), s, 0.3, (i - (L.length - 1) / 2) * 0.2), { his: true }));   // (his own money: it stays when the table is cleared)
    if (want && !L.length && !V.poor) { V.poor = true; ctx.say(w(['za ovaj sto treba bar 200', 'this table takes at least 200'])); } }
    if (want) offers.forEach((o, i) => { [o.x, o.z] = at(s, T.s[s] && T.s[s].cards.length ? 0.5 : 0.26, (i - (offers.length - 1) / 2) * 0.2); });
    const turn = V.myTurn(), H = [], breath = 0.45 + 0.35 * Math.sin(t * 4.5), on = (k) => over && over.k === k, put = (x, z, r, a) => H.push([x, z, r, a]); if (s >= 0) { const g = grab, k = rackOf();
      void g;
      { for (const o of offers) { o.y = on('offer') && over.o === o ? 0.012 : 0; put(o.x, o.z, 0.095, on('offer') && over.o === o ? 1 : breath * 0.8); }
        if (k) { const spot = (x, z) => at(s, -z, x), h = k.held; if (h && k.speed > 0.5) { const i = target(h.x, h.z, h.rx, h.rz); if (i !== null) put(...giftAt(i), 0.14, 1); }   // (somebody he would throw it to lights up)
          if (h) { const f = inset(s, h.x, h.z) > LINE; put(...spot(h.x, h.z), 0.055, f && turn ? 1 : 0.5); } else if (over && over.k === 'chip' && k.C.includes(over.c.c)) put(...spot(over.c.c.x, over.c.c.z), 0.06, 1); else if (turn) for (const c of k.cols) if (c.zone === 'home' && c.L.length) put(...spot(c.x, c.z), 0.052, breath * 0.45); }
        if (q && q.cards.length && on('cards') && !up) put(...at(s, D.cards, -0.08), 0.2, 0.6); if (idleHand()) put(DECK[0], DECK[1], 0.15, on('rush') ? 1 : breath); } }
    if (boom) { const u = (t - boom.t) / 0.9, [x, z] = at(boom.s, D.bet); if (u >= 1) boom = null; else for (const k of [0, 0.22]) if (u > k) H.unshift([x, z, 0.08 + 0.72 * out((u - k) / (1 - k)), 0.55 * (1 - u)]); }   // (all in: the whole cloth feels it)
    halo.count = Math.min(8, H.length); H.slice(0, 8).forEach(([x, z, r, a], i) => { m4.makeScale(r, 1, r).setPosition(x, TOP + 0.0009, z); m4.elements[5] = Math.max(0, a); halo.setMatrixAt(i, m4); }); halo.instanceMatrix.needsUpdate = true;
  }
  const ends4 = [1, 2, 5, 6], SIDE = { left: [0.37, -0.14], y: 0.27, right: [0.14, 0.5] }, M0 = () => ctx.machine(); let ticked = 0;   // (m in from the rim, m to his right)
  // the numbers on the table: by everybody's stack what he has, by his bet how much, by the pot how much is in it; what he has just said
  function mark(me) {
    let k = 0; const put = (text, [x, z], kind = 'n', y = 0.05, size = 0.15) => { if (k < 28) signs.set(k++, '' + text, x, TOP + y, z, kind, size); }, by = (p, u) => { const y = yawOf(me < 0 ? 3 : me); return [p.x + Math.cos(y) * u, p.z - Math.sin(y) * u]; };
    const own = me >= 0 && !demo, H = S().H, mine = V.myTurn(), sat = L0.s >= 0; words = []; let np = 0; const plate = (id, text, [x, z], y, kind, size, key = '') => { if (np >= plates.n) return; const hot = id && over && over.k === id && !(rackOf() && rackOf().held); plates.set(np, { text, key, kind, x, y: TOP + y, z, hot, size: size * (hot ? 1.06 : 1) }); if (id) words.push({ k: id, i: np, x, z, y }); np++; };
    T.s.forEach((q, i) => {
      if (!q) return; const self = own && i === me, n = q.note && q.note.till > t ? q.note : null; if (self ? q.chips.home : q.chips.n) put(self ? q.chips.home : q.chips.n, self ? (ends4.includes(i) ? at(i, 0.29, 0.31) : at(i, 0.06, 0.29)) : at(i, 0.055, 0.215), 'n', self && ends4.includes(i) ? 0.11 : 0.07, self ? 0.17 : sat ? 0.14 : 0.115); if (q.bet && !(self && mine) && !(q.note && q.note.till > t && q.note.kind !== 'good' && q.note.kind !== 'bad')) put(q.bet.n, at(i, D.bet, self ? 0.16 : 0.1), T.last === i ? 'on' : 'n', 0.05, sat ? 0.17 : 0.13);
      const bets = n && q.bet && n.kind !== 'good' && n.kind !== 'bad'; if (n && !(self && (mine || n.kind === 'good'))) put(n.text + (bets && !/\d/.test(n.text) ? ' ' + q.bet.n : ''), self ? at(i, D.bet, 0.2) : at(i, n.kind === 'good' ? 0 : D.bet + 0.09), n.kind, self ? 0.12 : n.kind === 'good' ? 0.24 : 0.09, n.kind === 'good' ? 0.24 : 0.17); if (!sat && T.won && T.said && T.won.who.includes(i)) plate(null, nameOf(T.said, w([0, 1])), at(i, 0), 0.36, 'word', 0.42);
    });
    const k0 = rackOf(), end = ends4.includes(me), left = end ? at(me, SIDE.left[0], -0.3) : at(me < 0 ? 0 : me, 0.2, -0.5), SPACE = w(['RAZMAK', 'SPACE']);
    if (mine && T.s[me] && k0 && may(H)) { // the plates: right over his chips past the line what they say; beside his cards the way out; by his stacks the quick ones
      const P = bid(), m = may(H), C = k0.cols.filter((c) => c.zone === 'in'), [cx, cz] = C.reduce((a, c) => [a[0] + c.x / C.length, a[1] + c.z / C.length], [0, 0]), over1 = at(me, -cz, cx), high = 0.085 + Math.max(0, ...C.map((c) => c.L.length)) * CHIPH, shake = t - nope < 0.4 ? Math.sin((t - nope) * 50) * 0.01 : 0, secs = M0().lateAt ? M0().lateAt - ctx.now() : 99, clock = secs < 9 ? `${Math.max(0, Math.ceil(secs))} s` : SPACE;
      if (secs < 5 && Math.ceil(secs) !== ticked) { ticked = Math.ceil(secs); if (ticked > 0) hear('poker_click'); }
      if (folding) plate('back', w(['VRATI KARTE', 'TAKE THEM BACK']), left, end ? SIDE.y : 0.08, 'on', 0.56, 'F');
      else {
        if (P) plate('say', P.text, [over1[0] + shake, over1[1]], high, P.kind, (P.all ? 0.68 + 0.02 * Math.sin(t * 7) : 0.6), clock); else plate('check', w(['DALJE', 'CHECK']), over1, high, 'on', 0.6, clock);
        if (m.call) plate('fold', w(['BACI', 'FOLD']), left, end ? SIDE.y : 0.08, 'bad', 0.46, 'F'); else if (P) plate('check', w(['DALJE', 'CHECK']), left, end ? SIDE.y : 0.08, 'n', 0.46);
        if (m.raise && !(P && P.all)) { const e = at(me, ...SIDE.right); const to = (f) => { const v = Math.round(Math.max(m.lo, Math.min(m.hi, H.to + (inPot(H) + m.call) * f)) / UNIT) * UNIT; return v >= m.hi ? '' : ' ' + (v - mineH().st); }; plate('all', 'ALL IN ' + (m.hi - mineH().st), e, end ? 0.3 : 0.25, 'all', 0.42, 'A'); if (to(1)) plate('pot', w(['CELA BANKA', 'FULL POT']) + to(1), e, end ? 0.155 : 0.14, 'n', 0.36, '2'); if (to(0.5)) plate('half', w(['½ BANKE', '½ POT']) + to(0.5), e, end ? 0.03 : 0.05, 'n', 0.36, '1'); }
      }
    }
    { // what he holds, in words; and when it is over, or he is all in: whether the others see it
      const c = own && ownCards(), kind = own && T.s[me] && !T.s[me].up && !folding ? V.choice : null, Q = heldOf(me), top = (u, d = 0) => at(me, Q.d + d, HELD.u + u);
      if (c && !T.s[me].up && !T.s[me].one && !folding && bent > 0.6 && !mineH().f && !(T.won && T.said && T.won.who.includes(me))) plate(null, inWords(c, T.bd.map((q) => q.face)), top(0, -0.13), Q.y - 0.13 + (end ? 0 : 0.03), 'word', 0.44);
      if (kind === 'end' && !T.s[me].one) { plate('show', w(['POKAŽI OBE', 'SHOW BOTH']), at(me, ...SIDE.right.map((v, i) => (i ? 0.2 : 0.3))), 0.1, 'on', 0.5, 'O'); plate('hide', w(['NE POKAZUJ', 'KEEP HIDDEN']), left, end ? SIDE.y : 0.08, 'n', 0.46, 'F'); for (const j of [0, 1]) plate('show:' + j, w(['OVU', 'THIS']), top((j - 0.5) * HELD.w * 1.06, -0.1), Q.y - 0.06, 'n', 0.36); }
      if (kind === 'open') plate('open', w(['OTVORI KARTE SVIMA', 'SHOW EVERYBODY']), left, end ? SIDE.y : 0.08, 'on', 0.5, 'O');
    }
    // the end in words, where the money lay: who takes how much, and with what; and if it was nearly the same as his, which card made it
    if (sat && T.won && T.res && T.res.id === T.id) {
      const who = T.won.who, mineWon = own && who.includes(me), c = own && ownCards(), in1 = own && mineH() && !mineH().f, one = who.length === 1, name = (s) => ((ctx.who && ctx.who(s)) || w(['gost', 'a guest'])).toUpperCase(), L = nameOf(T.said || 0, w([0, 1])), P0 = (d) => [L0.pot[0] - Math.sin(L0.yaw) * d, L0.pot[1] - Math.cos(L0.yaw) * d];
      const sum = T.res.n[mineWon ? me : who[0]] || 0, head = !one ? w([`DELE SE ČIPOVI${mineWon ? `, TEBI ${sum}` : ''}`, `SPLIT POT${mineWon ? `, ${sum} TO YOU` : ''}`]) : mineWon ? w([`UZIMAŠ ${sum}`, `YOU TAKE ${sum}`]) : w([`${name(who[0])} UZIMA ${sum}`, `${name(who[0])} TAKES ${sum}`]);
      let tell1 = T.said ? L : w(['svi ostali su bacili', 'everybody else folded']); if (T.said && one && in1 && c && !mineWon && T.bd.length === 5) { const b = score([...c, ...T.bd.map((q) => q.face)]); if (b < T.said && nameOf(b, w([0, 1])) === L) for (const sh of [16, 12, 8, 4, 0]) if ((T.said >> sh & 15) !== (b >> sh & 15)) { const k = cardWord(T.said >> sh & 15, w([0, 1])); tell1 += w([`, jača karta: ${k}`, `, higher card: ${k}`]); break; } }
      plate(null, head, P0(0.1), 0.255, mineWon ? 'on' : 'good', 0.66); plate(null, tell1, P0(0.1), 0.1, 'word', 0.62);
    }
    // he has no chips before him: what those stacks are for; or why there are none
    if (asking && own && !flying.size && !(T.s[me] && T.s[me].cards.length) && !T.pots.some(Boolean)) { const some = offers.length > 0; plate(null, some ? w(['KUPI ČIPOVE', 'BUY CHIPS']) : w(['ZA STO TREBA BAR 200', 'YOU NEED AT LEAST 200']), at(me, some ? (T.s[me] && T.s[me].cards.length ? 0.62 : 0.4) : 0.3), some ? 0.14 : 0.08, 'word', some ? 0.46 : 0.62); }
    for (const o of offers) put(o.n, by(o, 0), 'on', 0.02 + o.high + 0.05, 0.17); { const bets = T.s.reduce((a, q) => a + (q && q.bet ? q.bet.n : 0), 0), all = T.pots.reduce((a, p) => a + (p ? p.n : 0), 0) + bets; if (sat ? all : T.pots[0]) put(sat ? `${w(['banka', 'pot'])} ${all}` : T.pots[0].n, sat ? [L0.pot[0] - Math.sin(L0.yaw) * 0.12, L0.pot[1] - Math.cos(L0.yaw) * 0.12] : [L0.pot[0], L0.pot[1] - 0.1], 'good', 0.1, sat ? 0.36 : 0.17); T.pots.forEach((p, j) => { if (j && p && p.n) put(p.n, [p.x, p.z + 0.07], 'good', 0.06, 0.14); }); }
    while (k < 28) signs.set(k++, ''); for (; np < plates.n; np++) plates.set(np, null);
  }
  return V;
}
