// THE POKER TABLE as it is seen: rules.js has decided, this acts it out step by step, each step as long as rules.js says. Cards, chips, small signs and the dealer are ../cards-kit/'s; the table table.js, whose chips are whose piles.js,
// his own cards peek.js, the people folk.js. A view keeps its own table (T): what lies there now; the keeper's state is only looked at to know whose turn it is and what may be done.
import * as THREE from 'three';
import { Cards, Chips, Signs, CARD } from '../cards-kit/cards.js';
import { createDealer } from '../cards-kit/dealer.js';
import { rngOf } from '../../core/rng.js';
import { buildTable } from './table.js';
import { Pile, split } from './piles.js';
import { Peek } from './peek.js';
import { Player } from './folk.js';
import { at, yawOf, TOP, A, R, CZ, D, BOARD, DECK, BURN, MUCK, SLOT, layOf } from './seats.js';
import { step as nextStep, start, timeOf, TIME, RUSH, LATE, SEATS, handOf } from './rules.js';
import { may, potsOf, BB, SB, RAKE, CAP, UNIT } from './hand.js';
const SHORT = [['najjača', 'high card'], ['par', 'a pair'], ['dva para', 'two pair'], ['triling', 'three'], ['kenta', 'straight'], ['boja', 'flush'], ['ful', 'full house'], ['poker', 'four'], ['kenta boja', 'str. flush']];   // (what somebody has won with, small beside his cards)
const PI = Math.PI, ease = (u) => u * u * (3 - 2 * u), out = (u) => 1 - (1 - u) ** 3, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), EVENING = 420;   // s: so long the house's people play on with the chips they have won from each other
export async function build(ctx) {
  const G = new THREE.Group(); G.position.z = -CZ; ctx.socket.add(G); const w = ctx.w, lamp = ctx.lightAt(ctx.at[0], ctx.at[1] + 1.2, ctx.at[2]).map((v) => v * 1.4 + 0.1);
  const table = buildTable(G, { lamp, ...(ctx.club || null), words: (ctx.club && ctx.club.words) || [`POKER  ${SB} / ${BB}`, w(['bez ograničenja', 'no limit']), w([['kuća uzima', `${RAKE * 100}%, najviše ${CAP}`], ['the house takes', `${RAKE * 100}%, at most ${CAP}`]])] });
  const cards = new Cards(G, 40, lamp), chips = new Chips(G, 170, lamp), signs = new Signs(G, 28), peek = new Peek(G, lamp), dealer = await createDealer(G, { role: 'poker', lamp: lamp.map((v) => v * 0.62), top: TOP, far: 0.7, bend: 0.85 });
  const ringM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { k: { value: 1 }, a: { value: 1 } }, vertexShader: 'varying vec2 p; void main() { p = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 p; uniform float k, a; void main() { float u = fract(atan(p.x, -p.y) / 6.2832 + 1.0); gl_FragColor = vec4(mix(vec3(1.0, 0.76, 0.35), vec3(1.0, 0.2, 0.1), smoothstep(0.35, 0.1, k)), a * (u < k ? 1.0 : 0.16)); }' });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.88, 1, 56, 1).rotateX(-PI / 2), ringM); ring.visible = false; ring.renderOrder = 2; G.add(ring);
  const glow = new THREE.InstancedMesh(new THREE.PlaneGeometry(CARD.w + 0.022, CARD.h + 0.022).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: 0xffc845, toneMapped: false, transparent: true, opacity: 0.95, depthWrite: false }), 14); glow.frustumCulled = false; glow.count = 0; glow.renderOrder = 1; G.add(glow);

  // a soft light on the cloth: under what the mouse is on, and, slowly breathing, under what one can take next
  const halo = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 28).rotateX(-PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 p; varying float a; void main() { p = position.xz; a = instanceMatrix[1][1]; vec4 q = instanceMatrix * vec4(position.x, 0.0, position.z, 1.0); gl_Position = projectionMatrix * modelViewMatrix * q; }', fragmentShader: 'varying vec2 p; varying float a; void main() { float r = length(p); gl_FragColor = vec4(vec3(1.0, 0.74, 0.3) * a * (smoothstep(1.0, 0.55, r) * 0.55 + smoothstep(0.12, 0.0, abs(r - 0.86)) * 0.5), 1.0); }' }), 8); halo.frustumCulled = false; halo.count = 0; halo.renderOrder = 1; G.add(halo);

  // ---- what lies on the table. T.s[chair]: { chips, bet, prep (his chips he is about to raise with), cards, up (open), kind, note, won }
  let T = null, t = 0, rate = 1, demo = null, shown = -1, L0 = layOf(-1); const F = Array(SEATS).fill(null), flying = new Set(), later = [], m4 = new THREE.Matrix4(), v3 = new THREE.Vector3(), v4 = new THREE.Vector3(), q4 = new THREE.Quaternion(), e3 = new THREE.Euler(0, 0, 0, 'YXZ');
  const S = () => ctx.machine().state, my = () => ctx.machine().seats.indexOf(ctx.me), mineH = () => { const s = my(); return s < 0 ? null : handOf(S(), s); }, wait = (s) => ctx.wait(s / rate), soon = (s, f) => later.push([t + s / rate, f]);
  const fly = (s, f) => { const p = ctx.stage.go(s / rate, f); flying.add(p); p.then(() => flying.delete(p)); return p; }, settle = () => Promise.all([...flying]), lead = (side, x, z, h, s, arc = 0.04) => { const [X, Z] = dealer.reach(side, x, z); dealer.go(side, X, TOP + h, Z, s / rate, arc); return wait(s); };
  const hear = (n) => ctx.sound(n, ctx.at), tell = (f, ...a) => { if (!demo) ctx[f](...a); }, world = (i, y = 1.1) => { const [x, z] = at(i, -0.35); return G.localToWorld(new THREE.Vector3(x, y, z)).toArray(); };
  // (how the shared cards, the pot and the print lie for whoever sits at this page: seats.js, layOf. L0 is how they lie now)
  const OWN = 1.3, place = () => { const n = my(); if (L0.s !== n) { L0 = layOf(n); table.print(L0); const beside = n === 0 || n === 7; dealer.far = beside ? 0.45 : 0.7; dealer.bend = beside ? 0.16 : 0.85;   // (who sits right beside the dealer mustn't have him bow into the picture: there the chips go the last bit alone)
    } }, up3 = (k, tip) => TOP + Math.sin(tip) * CARD.h * k / 2;
  const boardAt = (i) => { const u = (i - 2) * L0.step, y = up3(L0.k, L0.tip) + 0.001; return { x: L0.c[0] + u * Math.cos(L0.yaw), y, base: y, z: L0.c[1] - u * Math.sin(L0.yaw), yaw: L0.yaw, k: L0.k, tip: L0.tip }; };
  const holeAt = (s, j) => { const own = s === my(), [x, z] = at(s, D.cards, own ? (j - 0.5) * 0.128 * OWN - 0.08 : (j - 0.5) * 0.075 - 0.04); return { x, y: TOP + (own ? 0 : j * CARD.t * 1.2), z, yaw: yawOf(s) + (own ? 0 : (j - 0.5) * -0.12), k: own ? OWN : 1 }; };
  const openAt = (s, j) => { const k = 1.35, tip = s === my() ? 0 : 0.3, [cx, cz] = at(s, D.cards + (s === my() ? 0 : 0.05), s === my() ? -0.08 : -0.045), u = (j - 0.5) * 0.17, y = up3(k, tip) + 0.0005; return { x: cx + u * Math.cos(L0.yaw), y, base: y, z: cz - u * Math.sin(L0.yaw), yaw: L0.yaw, k, tip }; }, sideAt = (j) => L0.side(j);
  const stackAt = (s) => at(s, D.stack, s === my() ? 0.33 : 0.215), pileAt = (L, s, d, u = 0, row = false) => new Pile(chips, L, ...at(s, d, u), yawOf(s), row);
  const moveTo = (o, to, s, y1 = 0, hop = 0.02, e = ease) => { const f = [o.x, o.y, o.z]; return fly(s, (u) => { const k = e(u); o.x = f[0] + (to[0] - f[0]) * k; o.z = f[2] + (to[1] - f[2]) * k; o.y = f[1] + (y1 - f[1]) * k + Math.sin(u * PI) * hop; }); };
  const cardTo = (c, to, s, { flip = c.flip, hop = 0, e = out, spin = 0 } = {}) => {
    const f = { x: c.x, y: c.y, z: c.z, yaw: c.yaw, flip: c.flip, k: c.k || 1, tip: c.tip || 0 }, k1 = to.k || 1, tip1 = to.tip || 0; let dy = to.yaw - f.yaw; dy -= PI * 2 * Math.round(dy / (PI * 2)); c.lift = 0;
    return fly(s, (u) => { const k = e(u), q = ease(clamp((u - 0.25) / 0.7, 0, 1)); c.x = f.x + (to.x - f.x) * k; c.z = f.z + (to.z - f.z) * k; c.yaw = f.yaw + dy * k + spin * (1 - k) * k * 4; c.flip = f.flip + (flip - f.flip) * q; c.k = f.k + (k1 - f.k) * k; c.tip = f.tip + (tip1 - f.tip) * k; c.y = f.y + (to.y - f.y) * k + Math.sin(u * PI) * hop + (flip !== f.flip ? Math.sin(q * PI) * CARD.w * k1 * 0.52 : 0); if (u >= 1) Object.assign(c, to, { flip, k: k1, tip: tip1 }); });
  };
  const HALF = 24, pack = [0, 1].map((i) => cards.make(0, { x: DECK[0], y: TOP + i * CARD.t * HALF, z: DECK[1], flip: PI, thick: HALF, yaw: -0.25 })), button = chips.make('D', { on: false, y: TOP }), onPack = { x: DECK[0], y: TOP + CARD.t * HALF * 2, z: DECK[1], yaw: -0.25 };
  const fresh = (btn = -1) => ({ s: Array(SEATS).fill(null), pots: [], bd: [], dead: [], btn, id: 0, on: -1, won: null, open: false, blinds: 0, last: -1 });
  const clear = () => { if (T) for (const c of [...T.bd, ...T.dead, ...T.s.flatMap((q) => (q ? q.cards : []))]) cards.drop(c); for (const p of [...(chips.piles || [])]) if (!p.his) p.drop(); later.length = 0; peek.show(null); T = fresh(); button.on = false; }; clear();
  const seat = (s, n, kind) => (T.s[s] = { chips: new Pile(chips, split(n), ...stackAt(s), yawOf(s), true), bet: null, prep: null, cards: [], kind, note: null, won: 0 }), swap = (p, n) => { p.L = split(n); p.set(); };
  const eyesTo = (s, x, z) => { const [X, Z] = at(s, -0.43), a = Math.atan2(x - X, z - Z) - yawOf(s) - PI; return a - PI * 2 * Math.round(a / (PI * 2)); }, watch = (x, z) => F.forEach((p, s) => { if (p) p.eyes = eyesTo(s, x, z); }), body = (s, kind) => { if (kind) { if (!F[s] || F[s].kind !== kind) F[s] = new Player(kind); F[s].set('wait'); ctx.act(s, F[s].f); } else if (F[s]) F[s].set('out'); };
  const note = (s, text, kind = 'n', secs = 1.4) => { const q = T.s[s]; if (q) q.note = { text, kind, till: t + secs / rate }; }, unprep = (q) => { if (q && q.prep) { q.chips.add(q.prep.L); q.prep.drop(); q.prep = null; } }, unbet = (q) => { if (q.bet) { q.chips.add(q.bet.L); q.bet.drop(); q.bet = null; } };
  const ownCards = () => { const o = ctx.own(), s = my(); return !demo && s >= 0 && o && T.id === o.id && T.s[s] && T.s[s].cards.length === 2 ? o.c : null; }, reveal = (s) => { if (s === my() && !demo) { peek.show(null); for (const x of T.s[s].cards) x.on = true; } };

  async function bet(s, n) { // out of his own stack, over the line
    const q = T.s[s], p = F[s]; if (!n || !q) return; let b = q.prep && q.prep.n === n ? q.prep : null; if (b) q.prep = null; else { unprep(q); if (q.chips.n < n) q.chips.add(split(n - q.chips.n)); b = new Pile(chips, q.chips.take(n), ...stackAt(s), yawOf(s)); } if (p) { p.set('bet', { d: D.bet }); await wait(0.12); } hear('bet'); await moveTo(b, at(s, D.bet), 0.3, 0, 0.012, out); if (q.bet) { q.bet.add(b.L); b.drop(); } else q.bet = b;
  }
  async function fromPack(secs) { hear('card_slide'); await lead(-1, DECK[0] - 0.02, DECK[1], CARD.t * 49, secs, 0.02); return cards.make(0, { ...onPack, flip: PI }); }
  async function shuffle() { // two halves apart, riffled together, twice
    hear('card_shuffle'); const [p, q] = pack, x0 = DECK[0], tw = (TIME.shuffle - 0.35) / 2 - 0.36, hands = (d, s) => { dealer.go(1, x0 + d, TOP + 0.03, DECK[1], s / rate, 0); dealer.go(-1, x0 - d, TOP + 0.03, DECK[1], s / rate, 0); }; dealer.look(x0, TOP, 0.1); lead(1, x0 + 0.11, DECK[1], 0.03, 0.25); await lead(-1, x0 - 0.11, DECK[1], 0.03, 0.25);
    for (let r = 0; r < 2; r++) { hands(0.17, 0.18); await fly(0.18, (u) => { p.x = x0 - 0.075 * u; q.x = x0 + 0.075 * u; q.y = TOP + CARD.t * HALF * (1 - u); }); await fly(tw, (u) => { p.thick = q.thick = HALF * (1 - u * 0.5); p.tip = q.tip = Math.sin(u * 40) * 0.02; }); hands(0.1, 0.18); await fly(0.18, (u) => { p.tip = q.tip = 0; p.x = x0 - 0.075 * (1 - u); q.x = x0 + 0.075 * (1 - u); p.thick = q.thick = HALF * (0.5 + u * 0.5); q.y = TOP + CARD.t * HALF * u; }); }
  }
  function open(s, c) { const q = T.s[s]; if (!q || q.up) return; q.up = c; if (!q.cards.length) return; reveal(s); hear('card_turn'); q.cards.forEach((x, i) => { x.face = c[i]; x.tip = 0; cardTo(x, openAt(s, i), 0.5, { flip: 0 }); }); }

  // he sits down, or gets up, in the middle of a hand: all of it turns to him
  function turnTo() { if (L0.s === my() || flying.size || (grab && grab.far)) return; const old = L0.s; place(); T.bd.forEach((c, i) => cardTo(c, boardAt(i), 0.4)); T.pots.forEach((p, j) => p && moveTo(p, j ? sideAt(j) : L0.pot, 0.4)); T.s.forEach((q, s) => { if (!q) return; if (s === old || s === L0.s) { [q.chips.x, q.chips.z] = stackAt(s); if (!q.up) q.cards.forEach((c, j) => cardTo(c, holeAt(s, j), 0.3)); } if (q.up) q.cards.forEach((c, j) => cardTo(c, openAt(s, j), 0.3)); }); }

  const DO = {
    async new([, btn, list]) { // the last hand's cards go back to the pack, the button moves on
      const old = T.s.flatMap((q) => (q ? q.cards : [])).concat(T.bd, T.dead), was = T.s, B = new Map(list.map((q) => [q[0], q])); peek.show(null); if (old.length) { hear('cards_away'); lead(-1, MUCK[0] - 0.05, 0.25, 0.01, 0.25); old.forEach((q, i) => { q.on = true; cardTo(q, onPack, 0.35 + i * 0.012, { flip: PI, hop: 0.05, e: ease }).then(() => cards.drop(q)); }); }
      place(); for (const p of T.pots) if (p) p.drop(); T = fresh(btn); was.forEach((q, s) => { if (!q) return; unbet(q); unprep(q); if (!B.has(s)) q.chips.drop(); });
      for (let s = 0; s < SEATS; s++) { const e = B.get(s), q = was[s]; body(s, e && e[2]); if (!e) continue; if (q) { T.s[s] = { ...q, cards: [], up: null, kind: e[2], note: null, won: 0 }; if (q.chips.n !== e[1]) swap(q.chips, e[1]); } else seat(s, e[1], e[2]); }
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
      if (v === 'f') { if (p) p.set('fold'); note(s, w(['baca', 'fold']), 'bad', 1.5); unprep(q); reveal(s); hear('card_slide'); if (p) await wait(0.1); q.cards.forEach((x, i) => { const k = T.dead.length + i; x.tip = 0; cardTo(x, { x: MUCK[0] + (i - 0.5) * 0.02, y: TOP + k * CARD.t, z: MUCK[1], yaw: k * 0.7 }, 0.4, { flip: PI, hop: 0.03, spin: 0.6 }); }); T.dead.push(...q.cards); q.cards = []; }
      else if (v === 'k') { if (p) p.set('knock'); hear('poker_knock'); note(s, w(['dalje', 'check']), 'n', 1.6); }
      else { if (v !== 'c') T.last = s; note(s, all ? w(['SVE', 'ALL IN']) : v === 'c' ? w(['prati', 'call']) : v === 'b' ? w(['ulaže', 'bet']) : w(['diže', 'raise']), all ? 'bad' : v === 'c' ? 'n' : 'on', all ? 3 : 1.6); if (all) { hear('poker_allin'); tell('look', 0.25, world(s)); } bet(s, n); }
    },
    async back([, s, n]) { await settle(); const q = T.s[s]; if (!q || !q.bet) return; const p = pileAt(q.bet.take(n), s, D.bet); if (!q.bet.n) { q.bet.drop(); q.bet = null; } moveTo(p, stackAt(s), 0.35).then(() => { q.chips.add(p.L); p.drop(); }); },
    async pull([, pots]) { // his two hands sweep the bets in; what somebody who is all in can't win lies apart
      await settle(); T.on = -1; T.last = -1; const L = T.s.filter((q) => q && q.bet); dealer.look(0, TOP, 0.4);
      if (L.length) { hear('chips_in'); lead(1, 0.5, 0.25, 0.02, 0.2); await lead(-1, -0.6, 0.3, 0.02, 0.2); lead(1, 0.05, 0.12, 0.02, 0.35, 0.01); lead(-1, L0.pot[0] + 0.14, L0.pot[1] - 0.02, 0.02, 0.35, 0.01); if (!T.pots[0]) T.pots[0] = new Pile(chips, [0, 0, 0, 0], ...L0.pot); const P = T.pots[0]; await Promise.all(L.map((q) => { const x = q.bet; q.bet = null; return moveTo(x, L0.pot, 0.34, 0, 0.004).then(() => { P.add(x.L); x.drop(); }); })); }
      for (let j = 1; j < pots.length; j++) { const P = T.pots[0], have = T.pots[j], n = pots[j] - (have ? have.n : 0); if (n <= 0 || !P || P.n < n) continue; const x = new Pile(chips, P.take(n), P.x, P.z); if (!have) T.pots[j] = x; moveTo(x, sideAt(j), 0.22).then(() => { if (have) { have.add(x.L); x.drop(); } }); }
    },
    async bd([, L]) {
      await settle(); T.on = -1; dealer.look(0, TOP, 0.3); const burn = await fromPack(0.16); T.dead.push(burn); lead(-1, BURN[0], BURN[1], CARD.t * 3, 0.14, 0); cardTo(burn, { x: BURN[0] + T.dead.length * 0.003, y: TOP + T.dead.length * CARD.t, z: BURN[1], yaw: 0.2 }, 0.2); await wait(0.14);
      for (const f of L) { const to = boardAt(T.bd.length), x = await fromPack(0.13); x.face = f; T.bd.push(x); lead(-1, to.x * 0.9, Math.min(to.z, 0.24), CARD.t * 2, 0.2, 0); hear('card_turn'); cardTo(x, to, 0.4, { flip: 0 }); await wait(0.2); } watch(...BOARD); if (T.open) tell('look', 0.3);
    },
    async up([, s, c]) { T.on = -1; await settle(); open(s, c); if (F[s]) F[s].set('bet', { d: 0.24 }); T.open = true; },
    async muck([, s]) { const q = T.s[s]; if (!q) return; note(s, w(['baca', 'muck']), 'n', 2); reveal(s); q.cards.forEach((x, i) => { const [X, Z] = at(s, 0.31, (i - 0.5) * 0.06 - 0.04); cardTo(x, { ...holeAt(s, i), x: X, z: Z }, 0.3); }); if (F[s]) F[s].set('fold'); },
    async rake([, n]) { await settle(); const P = T.pots.reduce((x, y) => (y && (!x || y.n > x.n) ? y : x), null); if (!P) return; const x = new Pile(chips, P.take(n), P.x, P.z); await lead(-1, P.x, P.z, 0.03, 0.2); dealer.go(-1, SLOT[0], TOP + 0.03, SLOT[1], 0.28 / rate, 0.02); await moveTo(x, SLOT, 0.28, 0.012, 0.01); fly(0.2, (u) => { x.y = 0.012 - u * 0.05; }).then(() => x.drop()); },
    async win([, j, W, v, five]) {
      await settle(); const P = T.pots[j], sum = W.reduce((x, q) => x + q[1], 0); T.won = { five, who: W.map((q) => q[0]) }; T.said = v ? SHORT[v >> 20] : null;
      if (P) { hear('chips_out'); const c = [P.x, P.z]; await lead(-1, ...c, P.high, 0.22); delete T.pots[j];
        for (const [i, [s, n]] of W.entries()) { const last = i === W.length - 1, x = last ? P : new Pile(chips, P.take(n), ...c), to = at(s, D.bet), q = T.s[s]; if (last && x.n !== n) swap(x, n); if (!i) { const near = dealer.reach(-1, c[0] + (to[0] - c[0]) * 0.4, c[1] + (to[1] - c[1]) * 0.4); dealer.go(-1, near[0], TOP + 0.03, near[1], 0.4 / rate, 0.01); }
          moveTo(x, to, 0.55, 0, 0.004).then(async () => { if (F[s]) F[s].set('win', { d: D.bet }); await wait(0.35); hear('chips_in'); await moveTo(x, stackAt(s), 0.4, 0, 0.01); if (q) q.chips.add(x.L); x.drop(); }); if (q) { q.won += n; q.note = { text: '+' + q.won, kind: 'good', till: t + 9 }; } } }
      if (sum >= BB * 60) tell('cheer', Math.min(0.6, 0.15 + sum / BB / 400), world(W[0][0])); if (!demo && W.some((q) => q[0] === my())) dealer.nod();
    },
    async end() { await settle(); await wait(0.9); },
    async void() { peek.show(null); for (const q of T.s) if (q) { unprep(q); unbet(q); T.dead.push(...q.cards); q.cards = []; } for (const p of T.pots) if (p) p.drop(); T.pots = []; dealer.shrug(); ctx.say(w(['ruka je prekinuta, svako dobija svoje nazad', 'the hand is off, everybody gets his chips back'])); },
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

  // ---- what he does, all of it on the table: a stack he takes for his money; his cards lift at a click, thrown into the middle they are folded, turned over at the end; the chips a call costs lie ready before the line; the wheel, or a click on
  // a chip of his own, makes it a raise; pushed over the line it is said; the whole stack pushed is all in; a tap on the cloth is a check; when he has folded and only the house's people play on, a tap hurries them
  let spied = null, spyP = null, sat1 = 0, up = false, amt = 0, forN = -1, bent = 0, askAt = 0, was = 3, grab = null, over = null, offers = []; const OFFER = [200, 500, 1000, 2000], PREP = [0.33, 0.17], inPot = (H) => H.p.reduce((s, x) => s + x.in, 0);
  const depth = (x, z) => { const s = my(), [a, b] = at(s, 0), [c, d] = at(s, 1); return (x - a) * (c - a) + (z - b) * (d - b); }, idleHand = () => { const H = S().H; return !!H && !H.over && !!mineH() && mineH().f && !H.p.some((x) => !x.bot && !x.gone && !x.f) && !S().rush; };
  // words on the cloth at his first hands, and whenever he thinks for long: what each thing is for. A click on the word does it too
  const KEY = 'game-review/place/poker-hands'; let hands0 = (() => { try { return +localStorage.getItem(KEY) || 0; } catch { return 0; } })(), turnT = 0, words = []; const wordy = () => hands0 < 7 || t - turnT > 7;
  const LINE = D.bet - 0.09, say = () => ({ move: amt > S().H.to ? 'r:' + amt : 'c' });
  function pick(x, z) { // what of his is there
    const s = my(), q = T.s[s], H = S().H, d = (a, b) => Math.hypot(x - a, z - b), near = (L, r) => L.reduce((b, c) => { const e = d(c.x, c.z); return e < r && (!b || e < b[0]) ? [e, c] : b; }, null); { const o = near(offers, 0.1); if (o) return { k: 'offer', o: o[1] }; } if (!H || demo || T.id !== H.id || !q) return null; const me = mineH(), turn = V.myTurn();
    if (turn && q.prep && d(q.prep.x, q.prep.z) < 0.085) return { k: 'prep' }; if (turn) { const [a, b] = stackAt(s), c = d(a, b) < 0.17 ? near(q.chips.it, 9) : null; if (c) return { k: 'stack', c: c[1] }; } if (me && !me.f && q.cards.length === 2 && q.cards.some((c) => d(c.x, c.z) < 0.115)) return H.over ? (T.won && !me.h ? { k: 'show' } : null) : ownCards() ? { k: 'cards' } : null;
    const cloth = Math.abs(x) < A + R - 0.1 && Math.abs(z - CZ) < R - 0.08; if (idleHand() && cloth) return { k: 'rush' }; if (turn && cloth && H.to === me.st && !q.prep && d(...at(s, D.bet)) < 0.5) return { k: 'check' }; return null;
  }
  // the table as a state has it, without a show
  function lay(s) {
    clear(); place(); const H = s.H; s.ch.forEach((c, i) => { if (!c || !(c.c || (H && handOf(s, i)))) return; seat(i, c.c, c.k); body(i, c.k); }); if (!H || H.over) return;
    T.id = H.id; T.btn = H.btn; T.ready = true; button.on = true; [button.x, button.z] = at(H.btn, D.bet - 0.02, -0.2);
    for (const q of H.p) { const x = T.s[q.s] || seat(q.s, q.c, q.bot); if (q.st) x.bet = pileAt(split(q.st), q.s, D.bet); if (!q.f) x.cards = [0, 1].map((j) => cards.make(q.h ? q.h[j] : 0, { ...(q.h ? openAt(q.s, j) : holeAt(q.s, j)), flip: q.h ? 0 : PI })); x.up = q.h || null; if (F[q.s] && q.f) F[q.s].set('out'); }
    H.bd.forEach((f, i) => T.bd.push(cards.make(f, { ...boardAt(i), flip: 0 }))); potsOf(H.p.map((q) => ({ ...q, in: q.in - q.st }))).forEach((x, j) => T.pots.push(new Pile(chips, split(x.n), ...(j ? sideAt(j) : L0.pot))));
  }
  const V = {
    dealer, hurt(e) { if (e.who !== 'dealer') return; if (e.back) dealer.replace(); else dealer.fall(e.dir[0] * Math.cos(ctx.socket.rotation.y) - e.dir[1] * Math.sin(ctx.socket.rotation.y) < 0 ? 1 : -1); },   // (something got him: HOW-TO.md; the hand waits for the next one)
    get T() { return T; }, get demo() { return demo; }, get words() { return words; }, folk: F, solid: [[0, 0, 2.94, 0.7, 1], [0, 0, 1.9, 1.44, 1]],
    async play(show, by, p) { if (demo) { const d = demo; d.stop = true; rate = 9; while (demo === d) await ctx.wait(0.03); } rate = show.q ? RUSH : 1; for (const e of show.ev) { if (S().rush && !show.q) rate = RUSH; try { await act(e, null); } catch (err) { console.error('[bay] poker', e, err); } } await settle(); shown = p.n; rate = 1; },
    restore(s) {
      if (!demo) { shown = ctx.machine().n; dealer.rush(); lay(s); }
    },
    myTurn: () => { const H = S().H, q = mineH(); return !!q && !ctx.stage.fast && !demo && H.turn >= 0 && H.p[H.turn] === q && !q.bot && shown === ctx.machine().n && T.id === H.id; },
    
    // how much he is about to say, this street's total: those chips go over from his stack at once. What he calls with, or a raise, never something between
    size(to) {
      const H = S().H, m = may(H), q = mineH(), x = T.s[my()]; if (!m || !x) return; to = Math.round(to / UNIT) * UNIT; const call = q.st + m.call, more = m.raise && to > call, all = more ? clamp(to, m.lo, m.hi) : call, n = all - q.st; amt = more ? all : H.to; if ((x.prep ? x.prep.n : 0) === n) return;
      const p = x.prep ? [x.prep.x, x.prep.z] : at(my(), ...PREP); unprep(x); if (n > 0 && x.chips.n >= n) { x.prep = pileAt(x.chips.take(n), my(), 0); [x.prep.x, x.prep.z] = p; hear('bet'); }
    },
    part(f) { const H = S().H, m = may(H); V.size(f ? H.to + (inPot(H) + m.call) * f : m.hi); },
    wheel(d) { if (!V.myTurn()) return true; const H = S().H, m = may(H), s = H.bb ? H.bb : amt < 200 ? BB : amt < 1000 ? 50 : 100; V.size(d > 0 ? (amt <= H.to ? m.lo : Math.floor(amt / s) * s + s) : amt <= m.lo ? 0 : Math.max(m.lo, Math.ceil(amt / s) * s - s)); return true; },
    go: () => true,
    key(code) { // quiet shortcuts: Space says what lies ready, up and down (or 1 2 3) change it, F folds, C the cards
      const q = mineH(), H = S().H, enter = code === 'Space' || code === 'Enter'; if (code === 'KeyC' && q && !demo) { if (H.over) return q.h || q.f ? true : { move: 'show' }; if (ownCards()) V.lift(!up); return true; }
      if (V.myTurn()) { const more = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[code], part = { Digit1: 0.5, Digit2: 1, Digit3: 0 }[code]; if (more) V.wheel(more); else if (part !== undefined) V.part(part); else if (enter) return say(); else if (code === 'KeyF') return { move: 'f' }; else return null; return true; }
      return enter ? (idleHand() ? { move: 'rush' } : true) : code === 'KeyQ' ? true : null;
    },
    // (the hologram watch in the club: these two of his are seen, as they are bent up under his eyes; null: no longer)
    spy(s, c) { if (!c) { if (spied) { spied = null; spyP.show(null); } return; } if (spied && spied.s === s && spied.k === c.join()) return; if (!T.s[s] || T.s[s].cards.length < 2) return; if (!spyP) spyP = new Peek(G, lamp); spied = { s, k: c.join(), b: 0 }; spyP.show(c, [holeAt(s, 0), holeAt(s, 1)].map((h, i) => ({ ...h, k: 1.55, yaw: yawOf(s), x: h.x + Math.cos(yawOf(s)) * (i - 0.5) * 0.078, z: h.z - Math.sin(yawOf(s)) * (i - 0.5) * 0.078 }))); }, get spied() { return spied; },
    pic(on) { if (!spied) return; const y = T.s[spied.s]; if (y) for (const z of y.cards) z.on = on ? false : true; cards.commit(); spyP.mesh.visible = !!on; },   // (only in the hologram's own picture: with his own eyes nobody across the table sees the faces)
    lift(on) { if (on === up) return; up = on; ctx.move('peek:' + (on ? 1 : 0)); },
    // (the upper part of a stack stands before the cloth behind it: looked for higher up too)
    point(ray, type) {
      const tall = (r) => { for (const h of [0.06, 0.1]) { const J = r.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -(G.getWorldPosition(new THREE.Vector3()).y + TOP + h)), new THREE.Vector3()); if (!J) continue; G.worldToLocal(J); const o = pick(J.x, J.z); if (o && ['offer', 'prep', 'stack'].includes(o.k)) return o; } return null; };
      const s = my(); if (s < 0) return null; const I = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -(G.getWorldPosition(new THREE.Vector3()).y + TOP + 0.02)), new THREE.Vector3()); if (!I) return null; G.worldToLocal(I); const { x, z } = I, q = T.s[s];
      if (type === 'back') { if (V.myTurn()) V.size(0); return true; }                                                                         // (the right button: the chips go back, but for what the call costs)
      if (type === 'pointermove' && grab) { grab.x = x; grab.z = z; if (!grab.far && Math.hypot(x - grab.x0, z - grab.z0) > 0.035) { grab.far = true; if (grab.k === 'stack') { V.size(1e7); grab.k = 'prep'; grab.all = true; if (q.prep) { grab.dx = 0; grab.dz = 0; } } } return true; }
      if (type === 'pointerup') { const g = grab; grab = null; if (!g) return null; const past = depth(x, z) > (g.k === 'cards' ? 0.27 : LINE), turn = V.myTurn(); if (g.k === 'cards') { if (!g.far) V.lift(!up); else if (past && turn) return { move: 'f' }; else if (q) q.cards.forEach((c, j) => cardTo(c, holeAt(s, j), 0.15)); return true; }
        if (!turn || !q) return true; if (g.k === 'stack') { V.size(Math.max(amt, mineH().st + may(S().H).call) + g.n); return true; } if (g.far && !past) { if (g.all) V.size(0); if (q.prep) [q.prep.x, q.prep.z] = at(s, ...PREP); return true; } return say(); }
      const word = (r) => { if (!V.myTurn()) return null; const I = r.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -(G.getWorldPosition(new THREE.Vector3()).y + TOP + 0.07)), new THREE.Vector3()); if (!I) return null; G.worldToLocal(I); const y = yawOf(s), o = words.find((q) => { const X = I.x - q.x, Z = I.z - q.z; return Math.abs(X * Math.cos(y) - Z * Math.sin(y)) < 0.1 && Math.abs(X * Math.sin(y) + Z * Math.cos(y)) < 0.05; }); return o ? { k: o.k } : null; };
      const o = (over = word(ray) || ((o) => (o && !['check', 'rush'].includes(o.k) ? o : tall(ray) || o))(pick(x, z))); if (type !== 'pointerdown' || !o) return o ? true : null;
      if (o.k === 'offer') { V.taken = o.o; return { move: 'buy:' + o.o.n }; } if (o.k === 'fold') return { move: 'f' }; if (o.k === 'raise') { V.wheel(1); return true; } if (o.k === 'say') return say(); if (o.k === 'check') return { move: 'c' }; if (o.k === 'rush' || o.k === 'show') return { move: o.k }; const t0 = o.k === 'prep' ? q.prep : o.k === 'cards' ? q.cards[0] : { x, z }; grab = { k: o.k, n: o.c ? o.c.n : 0, x, z, x0: x, z0: z, dx: t0.x - x, dz: t0.z - z }; return true;
    },
    // higher than his own eyes would be, so that the cards are seen from above and the faces round the table all the same
    eye() { const s = my(); if (s >= 0) was = s; const L = L0.s === was ? L0 : layOf(was); return { at: G.localToWorld(new THREE.Vector3(L.eye[0], TOP + L.high, L.eye[1])).toArray(), look: G.localToWorld(new THREE.Vector3(L.look[0], TOP, L.look[1])).toArray(), sway: 0.35 }; },
    wake() { if (demo) demo.stop = true; },
    idle() { if (!demo && !playing()) alone(); },
    frame(dt) {
      t += dt; for (let i = 0; i < later.length;) if (later[i][0] <= t) later.splice(i, 1)[0][1](); else i++; const cam = ctx.camera.position, far = Math.hypot(cam.x - ctx.at[0], cam.z - ctx.at[2]), M = ctx.machine(), st = M.state, H = st.H, s = my(), real = !demo && H && T.id === H.id, idle = !demo && shown === M.n && !flying.size; dealer.near = far < 16; signs.mesh.visible = far < 9; dealer.frame(dt); if (!demo && st.rush && rate === 1 && H && !H.over) rate = RUSH;
      // his own two cards: once they lie there, bent sheets instead of flat ones
      const o = ownCards(), q = s >= 0 && !demo ? T.s[s] : null; if (o && !q.up && T.ready && !(grab && grab.k === 'cards' && grab.far) && (peek.cards ? peek.id === T.id : !flying.size)) { if (!peek.cards) { peek.show(o, [holeAt(s, 0), holeAt(s, 1)]); peek.id = T.id; up = st.pk.includes(s); bent = 0; if (!up && !H.over && !ctx.club) { const id = T.id; hands0++; try { localStorage.setItem(KEY, hands0); } catch { /* this visit only */ } soon(0.45, () => { if (T.id === id && ownCards()) V.lift(true); }); } }   // (they come up to him by themselves; a click lays them down)
        for (const x of q.cards) x.on = false; bent += ((up ? 1 : 0) - bent) * (1 - Math.exp(-dt * 11)); peek.bend(bent); } else if (peek.cards && !(o && !q.up && !(grab && grab.far && grab.k === 'cards'))) { peek.show(null); if (grab && q) for (const x of q.cards) x.on = true; }
      if (t > sat1) { sat1 = t + 0.5; for (const f of ctx.folk() || []) if (!F[f.seat]) { body(f.seat, 'solid'); F[f.seat].set('out'); } }   // (who sits there without cards)
      if (spied) { const y = T.s[spied.s]; if (!y || y.cards.length < 2 || y.up) V.spy(-1, null); else { spied.b += (1 - spied.b) * (1 - Math.exp(-dt * 9)); spyP.bend(spied.b); spyP.mesh.visible = false; } }
      turnTo(); hands(q, s);
      if (real && !H.over && T.ready && !o && mineH() && !mineH().f && !mineH().bot && ctx.now() > askAt) { askAt = ctx.now() + 2; ctx.askOwn(); }   // (his cards never came: he asks for them again)
      if (real) for (const x of H.p) { const y = T.s[x.s]; if (!y || !y.cards.length || y.up) continue; if (x.h && H.over && T.won) open(x.s, x.h); else if (x.s !== s && !x.bot && T.ready) { y.tip = (y.tip || 0) + ((st.pk.includes(x.s) ? 0.45 : 0) - (y.tip || 0)) * (1 - Math.exp(-dt * 9)); if (y.tip > 0.002) for (const z of y.cards) { z.tip = -y.tip; z.y = TOP + Math.sin(y.tip) * CARD.h / 2; } } }   // (somebody shows what he had; a friend lifts his cards)
      if (idle && playing()) st.ch.forEach((c, i) => { const x = T.s[i]; if (H && !H.over && handOf(st, i)) return; if (c && c.hu && c.c > 0) { if (!x) seat(i, c.c); else if (!x.bet && x.chips.n !== c.c) swap(x.chips, c.c); } else if (x && !c && !x.cards.length && !x.bet) { x.chips.drop(); T.s[i] = null; } });   // (who has just bought, who has just gone)
      // whose turn, and how long he has
      const mine = V.myTurn(); if (mine && forN !== M.n) { forN = M.n; turnT = t; amt = 0; V.size(0); hear('poker_turn'); watch(...at(s, -0.3)); dealer.look(...((a) => [a[0], 1.3, a[1]])(at(s, -0.3))); } const asked = real && !H.over && H.turn >= 0 && shown === M.n && !H.p[H.turn].bot; if (asked) T.on = H.p[H.turn].s;
      const look = o && !up && !q.up && real && !H.over && peek.cards, on = T.on >= 0 && T.s[T.on] ? T.on : look ? s : -1; ring.visible = on >= 0; if (on >= 0) { const his = on === s && !demo, [x, z] = at(on, D.cards, his ? -0.08 : -0.045); ring.position.set(x, TOP + 0.0007, z); ring.scale.setScalar(his ? 0.21 : 0.125); ringM.uniforms.k.value = asked && M.lateAt ? clamp((M.lateAt - ctx.now()) / LATE, 0, 1) : 1; ringM.uniforms.a.value = T.on >= 0 ? 0.95 : 0.4 + 0.3 * Math.sin(t * 5); }
      { // the five cards that won lie in gold, a little higher than the rest
        let n = 0; const W = T.won; for (const c of [...T.bd, ...T.s.flatMap((x, i) => (x && x.up && W && W.who.includes(i) ? x.cards : []))]) { const on = W && W.five.includes(c.face) && c.flip < 0.1; if (!on && !c.lift) continue; c.lift = Math.max(0, (c.lift || 0) + (on ? dt * 0.06 : -dt * 0.06)); c.lift = Math.min(0.012, c.lift); c.y = (c.base || TOP) + c.lift; if (on && n < 14) { m4.compose(v3.set(c.x, c.y - 0.0035, c.z), q4.setFromEuler(e3.set(c.tip || 0, c.yaw, 0)), v4.set(c.k || 1, 1, c.k || 1)); glow.setMatrixAt(n++, m4); } } glow.count = n; glow.instanceMatrix.needsUpdate = true; }
      if (signs.mesh.visible) mark(s); for (const p of chips.piles || []) p.place(TOP); cards.commit(); chips.commit();
    },
    dispose() { F.forEach((p, i) => p && ctx.act(i, null)); for (const q of [cards, chips, signs, dealer, table, peek]) q.dispose(); for (const m of [ring, glow, halo]) { m.geometry.dispose(); m.material.dispose(); } G.removeFromParent(); },
  };
  // the stacks he may buy; what he holds follows the mouse; the light under what can be taken
  function hands(q, s) {
    const c = s >= 0 ? S().ch[s] : null, want = s >= 0 && ctx.mine() && !(c && c.hu && c.c > 0) && !(mineH() && !mineH().bot && !S().H.over); if (want && demo && T.s[s] && !demo.stop) { demo.stop = true; rate = 9; }
    if (want !== !!offers.length) { for (const o of offers) if (o !== V.taken) o.drop(); if (!want && V.taken) { const o = V.taken; moveTo(o, stackAt(s < 0 ? was : s), 0.35).then(() => o.drop()); } V.taken = null; const L = want ? OFFER.filter((n) => n <= ctx.gold()) : []; offers = L.map((n, i) => Object.assign(pileAt(split(n), s, 0.3, (i - (L.length - 1) / 2) * 0.2), { his: true }));   // (his own money: it stays when the table is cleared)
    if (want && !L.length && !V.poor) { V.poor = true; ctx.say(w(['za ovaj sto treba bar 200', 'this table takes at least 200'])); } }
    if (want) offers.forEach((o, i) => { [o.x, o.z] = at(s, T.s[s] && T.s[s].cards.length ? 0.5 : 0.26, (i - (offers.length - 1) / 2) * 0.2); });
    const turn = V.myTurn(), H = [], breath = 0.45 + 0.35 * Math.sin(t * 4.5), on = (k) => over && over.k === k, put = (x, z, r, a) => H.push([x, z, r, a]); if (grab && grab.k === 'prep' && !turn) grab = null; if (s >= 0) { const g = grab;
      if (g && g.far && q && (g.k === 'prep' ? q.prep : q.cards.length)) { const x = g.x + g.dx, z = g.z + g.dz; if (g.k === 'prep') { q.prep.x = x; q.prep.z = z; q.prep.y = 0.012; } else q.cards.forEach((c, j) => { const h = holeAt(s, j), b = holeAt(s, 0); c.x = x + (h.x - b.x) * 0.6; c.z = z + (h.z - b.z) * 0.6; c.y = TOP + 0.02 + j * 0.002; c.tip = 0; }); if (turn) { const e = at(s, D.bet + 0.08); put(e[0], e[1], 0.17, depth(g.x, g.z) > LINE ? 0.9 : 0.35); } }
      else { for (const o of offers) { o.y = on('offer') && over.o === o ? 0.012 : 0; put(o.x, o.z, 0.095, on('offer') && over.o === o ? 1 : breath * 0.8); } const m = turn ? may(S().H) : null, beat = (k) => { const n = m && m.raise ? 3 : 2, u = t * 1.25, i = Math.floor(u) % n; return 0.22 + (i === k ? 0.75 * Math.sin((u % 1) * PI) : 0); };   // (one after the other: what he says with, his stack, his cards)
        if (q && q.prep) { q.prep.y = on('prep') && !g ? 0.01 : 0; if (turn) put(q.prep.x, q.prep.z, 0.095, on('prep') || on('say') ? 1 : beat(0)); } if (q && !q.chips.gone) { const hot = on('stack') || on('raise'); q.chips.y = hot && turn && !g ? 0.006 : 0; if (turn && m.raise) put(...stackAt(s), 0.17, hot ? 0.9 : beat(2)); }
        if (turn && q && !q.prep) put(...at(s, D.bet + 0.03), 0.11, on('check') || on('say') ? 1 : beat(0)); if (q && q.cards.length && (turn || on('cards') || on('show'))) put(...at(s, D.cards, -0.08), 0.2, on('cards') || on('show') || on('fold') ? 0.6 : turn ? beat(1) * 0.6 : 0); if (idleHand()) put(DECK[0], DECK[1], 0.15, on('rush') ? 1 : breath); if (T.won && real1(s) && q && q.cards.length && !q.up && !on('show')) { put(...at(s, D.cards, -0.08), 0.2, breath * 0.5); } } }
    halo.count = Math.min(8, H.length); H.slice(0, 8).forEach(([x, z, r, a], i) => { m4.makeScale(r, 1, r).setPosition(x, TOP + 0.0009, z); m4.elements[5] = Math.max(0, a); halo.setMatrixAt(i, m4); }); halo.instanceMatrix.needsUpdate = true;
  }
  const real1 = (s) => { const H = S().H, q = mineH(); return s >= 0 && !demo && H && H.over && T.id === H.id && q && !q.f && !q.h && !q.bot; };
  // the numbers on the table: by everybody's stack what he has, by his bet how much, by the pot how much is in it; what he has just said
  function mark(me) {
    let k = 0; const put = (text, [x, z], kind = 'n', y = 0.05, size = 0.15) => { if (k < 28) signs.set(k++, '' + text, x, TOP + y, z, kind, size); }, by = (p, u) => { const y = yawOf(me < 0 ? 3 : me); return [p.x + Math.cos(y) * u, p.z - Math.sin(y) * u]; };
    const own = me >= 0 && !demo, H = S().H, mine = V.myTurn(), sat = L0.s >= 0; words = [];
    T.s.forEach((q, i) => {
      if (!q) return; const self = own && i === me, n = q.note && q.note.till > t ? q.note : null; if (q.chips.n) put(q.chips.n, self ? at(i, 0.07, 0.33) : at(i, 0.055, 0.215), 'n', 0.07, self ? 0.17 : sat ? 0.14 : 0.115); if (q.bet) put(q.bet.n, at(i, D.bet, 0.1), T.last === i ? 'on' : 'n', 0.05, sat ? 0.17 : 0.13);
      if (n && !(self && mine)) put(n.text, self ? at(i, 0.37, -0.35) : at(i, n.kind === 'good' ? 0 : D.bet + 0.09), n.kind, !self && n.kind === 'good' ? 0.24 : 0.09, n.kind === 'good' ? 0.24 : 0.17); if (T.won && T.said && T.won.who.includes(i)) put(w(T.said), self ? at(i, 0.25, -0.35) : at(i, 0), 'n', self ? 0.09 : 0.36, 0.22);
    });
    if (mine && T.s[me]) { // what a push over the line says and costs; at first also what the other things are for
      const q = T.s[me], m = may(H), word = (k, text, p, kind, size) => { put(text, p, kind, 0.07, size); words.push({ k, x: p[0], z: p[1] }); }, more = amt > H.to, verb = !q.chips.n && q.prep ? ['SVE', 'all in'] : more ? (H.to ? ['digni', 'raise'] : ['uloži', 'bet']) : ['prati', 'call'];
      if (q.prep) { const g = grab && grab.k === 'prep' && grab.far; if (g) put(`${w(verb)} ${q.prep.n}`, by(q.prep, 0.17), q.chips.n ? 'on' : 'bad', 0.07, 0.24); else word('say', `${w(verb)} ${q.prep.n}`, at(me, 0.43, 0.2), q.chips.n ? 'on' : 'bad', 0.24); } else word('say', w(['dalje', 'check']), at(me, D.bet + 0.03), 'on', 0.24);
      if (wordy() && !(grab && grab.far)) { word('fold', w(['baci', 'fold']), at(me, 0.37, -0.2), 'bad', 0.19); if (m.raise) word('raise', w(H.to ? ['digni', 'raise'] : ['uloži', 'bet']), at(me, 0.31, 0.34), 'n', 0.19); }
    }
    for (const o of offers) put(o.n, by(o, 0), 'on', 0.02 + o.high + 0.05, 0.17); { const bets = T.s.reduce((a, q) => a + (q && q.bet ? q.bet.n : 0), 0), all = T.pots.reduce((a, p) => a + (p ? p.n : 0), 0) + bets; if (sat ? all : T.pots[0]) put(sat ? `${w(['banka', 'pot'])} ${all}` : T.pots[0].n, sat ? [L0.pot[0] - Math.sin(L0.yaw) * 0.12, L0.pot[1] - Math.cos(L0.yaw) * 0.12] : [L0.pot[0], L0.pot[1] - 0.1], 'good', 0.1, sat ? 0.36 : 0.17); T.pots.forEach((p, j) => { if (j && p && p.n) put(p.n, [p.x, p.z + 0.07], 'good', 0.06, 0.14); }); }
    while (k < 28) signs.set(k++, '');
  }
  return V;
}
