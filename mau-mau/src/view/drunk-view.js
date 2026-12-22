// What everyone sees of a drunk person (the drunk-high round, 21 Dec; the prompt's "Others see" and his "Others see everything", 18 Dec 00:37):
// the body from the snapshot's pool (src/drunk.js poolAt: pink cheeks, a grin and a sway, the head wobbling, slumped, face-down when OUT or
// DEAD: actor.js reads actor.drunk), a neighbour leaning away from somebody Drunk, and the table's answers to the moments: a gasp and "polako!"
// when a person starts chugging the bottle, the cough, everyone laughing at OUT, a gasp and the ambulance at DEAD. Every screen the same.
// The weed is nobody else's business (his own screen only).
import { poolAt, drunkStage, SOUSE } from '../drunk.js';

export class DrunkView {
  constructor(view) { this.v = view; this.recs = []; this.hostAt = 0; this.hostT = 0; this.acc = 0; this.k = {}; this.log = []; }
  hostNow() { return this.paused ? this.hostAt : this.hostAt + (this.v.T - this.hostT); }   // (a pause: everyone's pool stands still)
  apply(snap) {
    if (!snap || !snap.seats) return;
    this.recs = snap.seats.map((s) => s.dk || null); this.paused = !!snap.pause; if (Number.isFinite(snap.now)) { this.hostAt = snap.now; this.hostT = this.v.T; }
  }
  levelOf(seat) { const r = this.recs[seat]; return r ? poolAt(r, this.hostNow()).show : 0; }
  update(dt) {
    const v = this.v; this.acc += dt;
    const now = this.hostNow(), lv = [], drunkSeats = [];
    for (let s = 0; s < this.recs.length; s++) { const r = this.recs[s]; lv[s] = r ? poolAt(r, now).show : 0; if (lv[s] >= SOUSE.STAGES[3]) drunkSeats.push(s); }
    for (const a of v.actors) {
      if (!a) continue; const r = this.recs[a.seat], Z = r && r.zz, out = !!Z && (Z.k === 'out' || Z.k === 'dead');
      const k = this.k[a.seat] = Math.max(0, Math.min(1, (this.k[a.seat] || 0) + (out ? dt / 0.9 : -dt / 1.5)));
      // a neighbour of somebody Drunk leans away from him (the nearer seat on one side)
      let away = 0; for (const s of drunkSeats) { if (s === a.seat) continue; const d = (a.seat - s + v.n) % v.n; if (d === 1) away = -1; else if (d === v.n - 1) away = 1; }
      if (lv[a.seat] > 0.05 || k > 0 || away) a.drunk = { lv: lv[a.seat], out: k > 0, k, away: lv[a.seat] < SOUSE.STAGES[3] ? away : 0 }; else a.drunk = null;
    }
  }
  // the moments (every screen)
  event(ev) {
    const v = this.v, R = v.reactions, A = v.audio, a = v.actors[ev.seat ?? ev.by], me = (ev.seat ?? ev.by) === v.you;
    const pan = (s) => (v.things && v.things.panOf ? v.things.panOf(s) : 0), rr = mulberry(Math.floor((ev.t || 0) * 1000) + (ev.seat ?? ev.by ?? 0));
    const others = (s) => v.actors.filter((w) => w && w.seat !== s);
    if (ev.type === 'thing' && ev.act === 'drink' && ev.on && ev.id === 'rakija' && v.snap && v.snap.seats[ev.by] && v.snap.seats[ev.by].human) {
      // a person starts chugging the bottle: a gasp, one friend says polako
      const w = others(ev.by); if (!w.length) return;
      const pick = w[Math.floor(rr() * w.length)]; this.log.push({ T: v.T, chug: ev.by, by: pick.seat });
      if (R) { try { R.play(pick, 'gasp', { delay: 0.3, seed: Math.floor(rr() * 1e6) }, 1.2); } catch (e) { /* busy */ } this.later(0.9, () => { try { R.say(pick, 'gim_chug', 1, { name: R.nameOf(ev.by), force: true }, rr, 1); } catch (e) { /* no line */ } }); }
      if (A && A.play) try { A.play('gasp', { gain: 0.7, pan: pan(pick.seat) }); } catch (e) { /* none */ }
      return;
    }
    if (ev.type !== 'drunk') return;
    this.log.push({ T: v.T, act: ev.act, seat: ev.seat });
    if (ev.act === 'cough' && A && A.play) try { A.play('gl_cough', { gain: 1, pan: me ? 0 : pan(ev.seat), who: ((v.snap && v.snap.seats && v.snap.seats[ev.seat]) || {}).cast }); } catch (e) { /* none */ }
    if (ev.act === 'out') {   // face-down on the table, everyone laughing
      if (A && A.play) { try { if (!me) A.play('pass_out', { gain: 0.8, pan: pan(ev.seat) }); } catch (e) { /* none */ } this.later(0.5, () => { try { A.play('laugh_group', { gain: 0.9 }); } catch (e) { /* none */ } }); }
      if (R) for (const w of others(ev.seat)) { const d = 0.4 + rr() * 0.8; try { R.play(w, 'watch', { size: 2, target: ev.seat, delay: d, seed: Math.floor(rr() * 1e6), openMin: 0.9 }, 1.5); } catch (e) { /* busy */ } }
      const w = others(ev.seat); if (R && w.length) { const p = w[Math.floor(rr() * w.length)]; this.later(1.4, () => { try { R.say(p, 'gim_out', 1, { name: R.nameOf(ev.seat), force: true }, rr, 1); } catch (e) { /* none */ } }); }
    }
    if (ev.act === 'dead') {   // a gasp round the table, then the ambulance (his own screen has the flatline too: tipsy.js)
      if (R) for (const w of others(ev.seat)) try { R.play(w, 'gasp', { delay: 0.2 + rr() * 0.4, seed: Math.floor(rr() * 1e6) }, 1.6); } catch (e) { /* busy */ }
      if (A && A.play) try { A.play('gasp', { gain: 0.9 }); A.play('table_ooh', { gain: 0.6 }); } catch (e) { /* none */ }
      if (!me && A && A.trip) this.later(2.5, () => { try { A.trip('siren', { dur: 9, pan: pan(ev.seat) }); } catch (e) { /* none */ } });
    }
    void a;
  }
  later(dt, fn) { if (this.v.gimmicks && this.v.gimmicks.later) this.v.gimmicks.later(dt, fn); else fn(); }
}
// a drunk friend's line, slurred (the reactions' bubbles): vowels drawn out, the odd letter doubled
export function slur(text, lv) {
  if (!text || drunkStage(lv) < 4) return text;
  const g = Math.min(1, (lv - 3.5) / 3);
  return text.replace(/([aeiou])([^aeiou\s]*)(\s|$)/gi, (m, vw, rest, end) => vw + vw.repeat(1 + Math.round(g * 2)) + rest + end).replace(/s/g, g > 0.4 ? 'sh' : 's');
}
function mulberry(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
