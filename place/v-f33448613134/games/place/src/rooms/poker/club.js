// THE CLUB'S POKER, who decides (pure: test/house-poker.mjs). Two tables: `ko`, a knockout (one buy-in, the blinds go up every EVERY hands, the last one with chips has won) and `open` (blinds that never move, one comes and goes and buys in again;
// every buy-in counts against him). One hand itself is the casino's (bay/games/poker/hand.js, bots.js), friends against friends, no rake. CHEATING: a hologram watch that is open while its owner sits at a table. Anybody seated there
// points at him (watch/cheat.js: who is caught; what it means is decided here): his hand is dead, his chips go to the others in equal parts, he is thrown out (the bouncer: scene.js). A wrong finger costs one big blind, once a hand.
// It runs on one page only, the house's keeper (door.keeps). What everybody may know is state.poker (index.js), sent as acts; the pack and everybody's cards are only here (hid); a man's own two are whispered to him.
import { begin, act, may, onward, live, done, UNIT } from '../../bay/games/poker/hand.js';
import { choose, shows, kindOf } from '../../bay/games/poker/bots.js';
import { timeOf, gift, settle, turnOver } from '../../bay/games/poker/rules.js';
import { Cheats } from '../../watch/cheat.js';
export const SEATS = [1, 2, 3, 4, 5, 6], STACK = 5000, EVERY = 6, LATE = 20, RUSH = 8, LEVELS = [100, 160, 240, 360, 540, 800, 1200, 1800, 2800, 4200, 6400, 9600, 15000], OPEN = 100, BOTS = ['kum', 'mica', 'zile', 'gaga', 'deda', 'laki'], KO = 0, OP = 1, FOUR = 4;
const copy = (o) => (o === undefined ? undefined : JSON.parse(JSON.stringify(o))), handOf = (S, s) => (S.H ? S.H.p.find((q) => q.s === s && !q.gone) || null : null);
export const empty = (kind) => ({ kind, S: { ch: Array(8).fill(null), btn: -1, n: 0, H: null, pk: [], rush: 0, bb: kind === 'ko' ? LEVELS[0] : OPEN }, n: 0, late: 0, on: 0, hands: 0, out: [], won: null });
export const start = () => ({ t: [empty('ko'), empty('open')], book: {}, drag: null, say: null });
export const seatOf = (use) => { const m = /^(?:poker|klub)\/([ab])([1-6])$/.exec(use || ''); return m ? { b: m[1] === 'a' ? KO : OP, s: +m[2] } : null; };
// what everybody's page does with what the keeper has said
export function rule(st, use, m) { if (use !== 'club' || !m) return; if (m.k === 'T' && st.t[m.b]) st.t[m.b] = copy(m.T); if (m.book) st.book = copy(m.book); if (m.drag !== undefined) st.drag = copy(m.drag); if (m.say) st.say = copy(m.say); }
// the night's score of somebody at the open table: all he has now and has taken away, without what he has bought in for
export const score = (st, id) => { const r = st.book[id]; if (!r) return 0; let n = r.out - r.in; const S = st.t[OP].S; for (const c of S.ch) if (c && c.id === id) n += c.c; if (S.H && !S.H.over) for (const q of S.H.p) if (!q.bot && q.id === id && !q.gone) n += q.in; return n; };

export class Club {
  // o: { rng, now(), state() -> state.poker, send(msg), whisper(id, name, data), people() -> [{ id, name, use }], holo(id) -> { t, o } | null }
  constructor(o) { Object.assign(this, o); this.hid = [null, null]; this.until = [0, 0]; this.asks = []; this.P = new Map(); this.cheats = new Cheats({ now: () => this.now(), holo: (id) => this.holo(id), secret: (id) => this.lifted(id), tell: (id, x) => this.whisper(id, 'pkspy', x || { b: -1 }) }); }
  hear(id, m) { if (m && m.k === 'ask') this.asks.push([id, m]); }
  // the house changed hands: this page keeps nothing of what it knew
  forget() { this.hid = [null, null]; this.until = [0, 0]; this.cheats.forget(); this.asks.length = 0; }
  put(b, T, ev, more = {}) { // T as it is now, and what is to be seen of it; without ev: quietly
    const S = T.S; if (S.H) for (const q of S.H.p) { const c = S.ch[q.s]; if (!q.gone && c) c.c = q.c; } settle(S); let secs = 0; if (ev) { for (const e of ev) secs += timeOf(e); if (S.rush) secs /= RUSH; T.n++; const t = this.now(); this.until[b] = Math.max(t, this.until[b] - 0.2) + secs + 0.15; }
    const a = S.H && S.H.turn >= 0 ? S.H.p[S.H.turn] : null; if (ev) T.late = a && !a.bot && !a.gone ? this.until[b] + LATE : 0; this.send({ k: 'T', b, T, ...(ev ? { show: { ev, ...(S.rush ? { q: 1 } : {}) } } : {}), ...more });
  }
  book(f, was) { const B = copy(was || this.state().book); f((id, name) => { const r = B[id] || (B[id] = { name, in: 0, out: 0, ko: 0 }); if (name) r.name = name; return r; }); const L = Object.keys(B); if (L.length > 24) delete B[L[0]]; return B; }
  tick() {
    const t = this.now(), P = new Map(); for (const p of this.people()) { const q = seatOf(p.use); if (q) P.set(p.id, { ...p, ...q, table: q.b }); } this.P = P;
    const st = this.state(); if (st.drag && t > st.drag.t0 + 18) this.send({ k: 'x', drag: null });
    for (const [id, m] of this.asks.splice(0)) this.ask(id, m, P); for (const b of [KO, OP]) this.table(b, P, t); this.cheats.step(P);
  }
  // ---- one table, a moment
  table(b, P, t) {
    let T = copy(this.state().t[b]), S = T.S, moved = false, book = null; const here = Array(8).fill(null); for (const p of P.values()) if (p.b === b && !this.cheats.isOut(p.id)) here[p.s] = p;
    for (const s of SEATS) { // who has got up, who has sat down
      const c = S.ch[s], p = here[s]; if (c && c.hu && (!p || p.id !== c.id)) { const r = this.leave(b, T, s, book); if (r.ev) { this.put(b, T, r.ev, r.more || (book ? { book } : {})); return; } if (r.more && r.more.book) book = r.more.book; moved = true; }
      if (p && !(S.ch[s] && S.ch[s].hu) && !(S.H && !S.H.over && S.H.p.some((q) => q.s === s))) { if (T.kind === 'open') { S.ch[s] = { hu: 1, id: p.id, c: STACK }; book = this.book((R) => { R(p.id, p.name).in += STACK; }, book); } else S.ch[s] = { hu: 1, id: p.id, c: 0, w: 1 }; moved = true; }
    }
    if (moved) { this.put(b, T, null, book ? { book } : {}); return; } if (t < this.until[b]) return;
    const H = S.H; if (H && !H.over) {
      if (!this.hid[b]) { for (const q of H.p) { q.c += q.in; q.in = q.st = 0; } H.over = 1; H.turn = -1; S.rush = 0; this.put(b, T, [['void']]); return; }
      const q = H.p[H.turn]; if (!q) { this.put(b, T, this.after(b, S, [])); return; } if (!q.bot && !q.gone && !(T.late && t >= T.late)) return; const ev = []; do ev.push(...this.speak(b, S, T)); while (S.rush && !S.H.over && S.H.turn >= 0); this.put(b, T, ev); return;
    }
    this.next(b, T, here);
  }
  next(b, T, here) {
    const S = T.S, had = JSON.stringify(S.ch); if (H0(S)) for (const q of S.H.p) if (q.gone && !q.bot && q.c && !q.paid) { q.paid = 1; const n = q.c, ev = T.kind === 'ko' ? this.share(T, q.s, n, this.others(T, q.s), -1) : null; q.c = 0; this.put(b, T, ev && ev.length ? ev : null, T.kind === 'open' ? { book: this.book((R) => { R(q.id).out += n; }) } : {}); return; }
    if (T.kind === 'open') { const n = here.filter(Boolean).length, bots = SEATS.filter((s) => S.ch[s] && S.ch[s].bot), want = Math.max(0, FOUR - n); for (const s of bots) if (S.ch[s].c < S.bb) S.ch[s].c = STACK; if (bots.length > want) S.ch[bots[bots.length - 1]] = null; else if (bots.length < want) { const s = [2, 5, 3, 6, 1, 4].find((s) => !S.ch[s] && !here[s]); if (s) { const id = BOTS.find((q) => !S.ch.some((c) => c && c.bot === q)); S.ch[s] = { bot: id, k: kindOf(id), c: STACK }; } } if (JSON.stringify(S.ch) !== had) { this.put(b, T, null); return; } if (!n) return; }
    else { if (!T.on) return; const A = SEATS.filter((s) => S.ch[s] && !S.ch[s].w && S.ch[s].c > 0); for (const s of SEATS) { const c = S.ch[s]; if (c && !c.w && !(c.c > 0)) { c.w = 1; T.out.push(c.id || c.bot); if (c.bot) S.ch[s] = null; } }
      if (A.length < 2) { T.on = 0; const c = A.length ? S.ch[A[0]] : null; T.won = c ? { id: c.id || c.bot, bot: c.bot ? 1 : 0, t: this.now() } : null; for (const s of SEATS) if (S.ch[s]) { if (S.ch[s].hu) { S.ch[s].c = 0; S.ch[s].w = 1; } else S.ch[s] = null; } S.H = null; S.pk = []; T.n++; this.until[b] = this.now() + 2; this.put(b, T, null, { ...(c && c.hu ? { book: this.book((R) => { R(c.id).ko++; }) } : {}) }); return; }
      const lv = Math.min(LEVELS.length - 1, Math.floor(T.hands / EVERY)); S.bb = LEVELS[lv]; T.hands++; }
    const p = S.ch.map((c, s) => (c && !c.w && c.c > 0 ? { s, c: c.c, ...(c.bot ? { bot: c.k } : {}) } : null)).filter(Boolean); if (p.length < 2) return;
    let d = S.btn; do d = (d + 1) % 8; while (!p.some((q) => q.s === d)); S.btn = d; S.pk = []; S.rush = 0; S.n++; const R = begin(this.rng, S.n, p, d, { sb: Math.round(S.bb / 2 / UNIT) * UNIT, bb: S.bb }); S.H = R.H; this.hid[b] = R.hid; this.cheats.round(b); for (const q of S.H.p) if (!q.bot) q.id = S.ch[q.s].id;
    const ev = R.ev; if (S.H.turn < 0) ev.push(...onward(S.H, R.hid)); this.put(b, T, ev); for (const q of S.H.p) if (!q.bot) this.own(b, q.s, q.id);
  }
  own(b, s, id) { const S = this.state().t[b].S, h = this.hid[b]; if (S.H && h && h.hole[s] && handOf(S, s) && handOf(S, s).id === id) this.whisper(id, 'pkown', { b, h: S.H.id, c: h.hole[s] }); }
  speak(b, S, T) { // whose turn it is, when nobody has to be asked: the house's people, one who has gone, one whose time is up
    const H = S.H, q = H.p[H.turn], m = may(H), ev = []; if (!q.bot && !q.gone) ev.push(['late', q.s], ...act(H, H.to > q.st ? 'f' : 'c')); else if (q.gone) ev.push(...act(H, H.to > q.st ? 'f' : 'c'));
    else { const alone = !H.p.some((x) => !x.bot && !x.gone && !x.f), pot = H.p.reduce((s, x) => s + x.in, 0), d = choose(this.rng, q.bot, { hole: this.hid[b].hole[q.s], bd: H.bd, pot, call: m.call, st: q.st, to: H.to, c: q.c, m, n: live(H).length - 1, ups: H.ups || 0, bb: S.bb }), slow = (d.v === 'r' ? 0.5 : 0) + (m.call > pot * 0.4 ? 0.6 : 0), secs = Math.min(3, (1 + this.rng.next() * 1.2 + slow) * (d.v === 'f' && !H.bd.length ? 0.55 : 1)) * (alone ? 0.4 : 1); ev.push(['think', q.s, Math.round(secs * 100) / 100, shows(this.rng, q.bot, d.s, d.v === 'r')], ...(act(H, d.v, d.to) || act(H, m.call ? 'f' : 'c'))); }
    void T; return this.after(b, S, ev);
  }
  after(b, S, ev) { const H = S.H, e = ev[ev.length - 1]; if (e && (e[2] === 'r' || e[2] === 'b')) H.ups = (H.ups || 0) + 1; const n = H.street; ev.push(...onward(H, this.hid[b])); if (H.street !== n) H.ups = 0; if (H.over) S.rush = 0; for (const q of H.p) if (q.f) S.pk = S.pk.filter((s) => s !== q.s); if (H.over) S.pk = []; return ev; }
  // his cards are thrown away now, whoever's turn it is
  kill(b, S, s) { const H = S.H, q = handOf(S, s); if (!H || H.over || !q || q.f) return []; if (H.turn >= 0 && H.p[H.turn] === q) return this.after(b, S, act(H, 'f')); q.f = 1; if (done(H)) H.turn = -1; return H.turn < 0 ? this.after(b, S, [['a', s, 'f', 0, 0]]) : [['a', s, 'f', 0, 0]]; }
  // n of his chips to the others, in whole chips and equal parts; what is left over goes to `first`
  share(T, s, n, to, first) { const S = T.S, L = to.filter((i) => i !== s); if (!L.length || n <= 0) return []; const each = Math.floor(n / UNIT / L.length) * UNIT, G = L.map((i) => [i, each]); let rest = n - each * L.length; if (rest) { const g = G.find((q) => q[0] === first) || G[0]; g[1] += rest; } for (const [i, k] of G) { const q = handOf(S, i); S.ch[i].c = (q ? q.c : S.ch[i].c) + k; if (q) q.c = S.ch[i].c; } return G.filter((q) => q[1] > 0).length ? [['gift', s, G.filter((q) => q[1] > 0)]] : []; }
  chips(S, s) { const q = handOf(S, s), c = S.ch[s]; return q ? q.c : c ? c.c : 0; }
  others(T, s) { const S = T.S; return SEATS.filter((i) => i !== s && S.ch[i] && !S.ch[i].w && (this.chips(S, i) > 0 || (S.H && !S.H.over && handOf(S, i) && handOf(S, i).a && !handOf(S, i).f))); }
  leave(b, T, s, was = null) { // he has got up: at the open table with his chips, at the knockout they are the others'
    const S = T.S, c = S.ch[s]; S.gf = (S.gf || []).filter((g) => g.f !== s && g.t !== s); const q = handOf(S, s), n = this.chips(S, s), ko = T.kind === 'ko' && T.on && !c.w; let ev = []; if (q && !q.a) ev = this.kill(b, S, s); if (ko && n) ev.push(...this.share(T, s, this.chips(S, s), this.others(T, s), -1)); if (ko) T.out.push(c.id);
    if (q) { q.gone = 1; q.c = 0; } S.ch[s] = null; S.pk = S.pk.filter((i) => i !== s); return { ev: ev.length ? ev : null, more: T.kind === 'open' && n ? { book: this.book((R) => { R(c.id).out += n; }, was) } : null };
  }
  // ---- what the players say
  ask(id, m, P) {
    const p = P.get(id); if (!p || this.cheats.isOut(id)) return; const b = p.b, T = copy(this.state().t[b]), S = T.S, s = p.s, c = S.ch[s], v = m.v, t = this.now(); if (!c || c.id !== id) return;
    if (v === 'own') { this.own(b, s, id); return; } if (v === 'point') { this.point(b, T, p, m.at, P); return; }
    if (v === 'buy') { if (T.kind !== 'open' || c.c > 0 || (S.H && !S.H.over && handOf(S, s) && !handOf(S, s).f)) return; c.c = STACK; const q = S.H && handOf(S, s); if (q) q.c = STACK; this.put(b, T, null, { book: this.book((R) => { R(id, p.name).in += STACK; }) }); return; }
    if (v === 'start' || v === 'bots') { if (T.kind !== 'ko' || T.on) return; const L = SEATS.filter((i) => S.ch[i] && S.ch[i].hu); if (v === 'bots') for (const i of SEATS) if (!S.ch[i] && ![...P.values()].some((x) => x.b === b && x.s === i)) { const w = BOTS.find((q) => !S.ch.some((x) => x && x.bot === q)); S.ch[i] = { bot: w, k: kindOf(w), c: STACK }; } if (v === 'start' && L.length < 2) return; for (const i of SEATS) if (S.ch[i]) { S.ch[i].c = STACK; delete S.ch[i].w; } Object.assign(T, { on: 1, hands: 0, out: [], won: null }); Object.assign(S, { btn: -1, H: null, pk: [], rush: 0, bb: LEVELS[0] }); T.n++; this.until[b] = t + 1; this.put(b, T, null); return; }
    { const g = /^gift:([1-6]):([1-9]\d{0,6})$/.exec(v || ''); if (g) { if ((T.kind !== 'ko' || T.on) && gift(S, s, +g[1], +g[2])) this.put(b, T, null); return; } }   // (he tosses somebody chips: rules.js)
    const H = S.H, q = handOf(S, s), h = this.hid[b]; if (!q || q.bot || !h) return;
    if (v === 'peek:1' || v === 'peek:0') { const on = S.pk.includes(s); if (on === (v === 'peek:1') || q.f || H.over) return; S.pk = on ? S.pk.filter((i) => i !== s) : [...S.pk, s]; this.put(b, T, null); return; }
    if (v === 'open' || /^show(:[01])?$/.test(v || '')) { if (turnOver(H, q, h.hole[s], v)) this.put(b, T, null); return; }
    if (v === 'rush') { if (S.rush || H.over || H.p.some((x) => !x.bot && !x.gone && !x.f)) return; S.rush = 1; this.until[b] = Math.min(this.until[b], t + 0.2); this.put(b, T, null); return; }
    if (H.over || H.turn < 0 || H.p[H.turn] !== q) return; const r = /^r:([1-9]\d{0,6})$/.exec(v || ''), e = v === 'f' || v === 'c' ? act(H, v) : r ? act(H, 'r', +r[1]) : null; if (e) this.put(b, T, this.after(b, S, e));
  }
  point(b, T, p, at, P) {
    const v = P.get(at), S = T.S, t = this.now(); if (T.kind === 'ko' && !T.on) return; const how = this.cheats.point(p.id, at, P); if (!how) return;
    if (how === 'caught') {
      const c = S.ch[v.s], q = handOf(S, v.s); if (!c || c.id !== at) return; const ev = [['caught', v.s, p.s, 'CHEAT!']]; ev.push(...this.kill(b, S, v.s)); const n = this.chips(S, v.s); ev.push(...this.share(T, v.s, n, this.others(T, v.s), p.s)); if (T.kind === 'ko' && !c.w) T.out.push(at);
      if (q) { q.gone = 1; q.c = 0; } S.ch[v.s] = null; S.pk = S.pk.filter((i) => i !== v.s); this.cheats.out(at); this.put(b, T, ev, { drag: { id: at, b, s: v.s, by: p.id, n, t0: Math.round(t * 1000) / 1000 + 0.5 }, say: { k: 'caught', who: v.name, by: p.name, n, t } }); return;
    }
    const c = S.ch[p.s], a = S.ch[v.s]; if (!c || !a || c.w || a.w) return; const n = Math.min(S.bb, Math.max(0, this.chips(S, p.s) - UNIT)); if (!n) return; const q = handOf(S, p.s); c.c = this.chips(S, p.s) - n; if (q) q.c = c.c; const ev = this.share(T, p.s, n, [v.s], v.s); this.put(b, T, ev, { say: { k: 'wrong', who: v.name, by: p.name, n, t } });
  }
  // what somebody at a table has lifted from it just now (cheat.js `secret`): told to who has him in his hologram, not a moment longer than the cards are up
  lifted(id) { const v = this.P.get(id); if (!v) return null; const S = this.state().t[v.b].S, h = this.hid[v.b], q = handOf(S, v.s); return h && q && !q.f && !S.H.over && S.pk.includes(v.s) && h.hole[v.s] ? { b: v.b, s: v.s, h: S.H.id, c: h.hole[v.s] } : null; }
}
const H0 = (S) => !!(S.H && S.H.over);
