// A MATCH: a game several sit at that nobody owns (Midlane, agreed with its own chat 22 Dec 23:30). Every page in it runs the same thing and any of them lets new ones in, so the way in outlives whoever opened
// it. Beside the card table's way (index.js, toTable), where one page runs it for all. There may be several at once: a game stays on the PC it was opened on (his 23 Dec 19:11). A match's key is the game's with a number, 'pc/midlane#2';
// `choose` says which one a click means. A match somebody left and nobody else is in stands still (SEAT.still) till he is back. What the house shares about one, by its key:
//   match:<key>       { join, t }   how to get in, since when it is; kept as long as any page is in it, a newer one replaces it. While the first one's page is still opening it: join null, tied to him
//   in:<key>/<id>     { q, w, pc }   his page is in this match (sitting, or up with the page still running); tied to him. q: since when he waits for a turn (0: he plays), w: he only watches, pc: the PC it is open on
//   seats:<key>       what the game says about itself, said for everybody by one of those in it
// Traffic of the match itself never comes through here.
export const MATCH = { STILL: 900, OWN: 2, EMPTY: 600, WEAK: 40, OPEN: 25, SAY: 0.45, TRIES: 6 };   // s a match nobody sits at keeps running; s on a weak PC after he got up; s the first one has to say the way in; s between two reports; times he tries to get in; STILL: s a match that stands still is kept (as long as its PC stays on); OWN: pages of his own that may be in one
export function createMatches({ room, me, now, until, sitting, strong = 2, emit, drop, won, lost }) {
  const line = new Map();   // match -> since when I wait there (kept over a refreshed game page: the game keeps his place in the line too)
  const K = (key) => 'match:' + key, IN = (key, id = me.id) => `in:${key}/${id}`, boxes = new Set();
  const members = (key) => { const R = room(), L = []; if (!R) return L; const p = `in:${key}/`; for (const [k, F] of R.facts) if (k.startsWith(p) && F.v) L.push(k.slice(p.length)); return L; };
  // the one who tells the house how it goes: of those in it, the first who is here and awake
  const speaker = (key) => { const R = room(), L = members(key).map((id) => R.people.get(id)).filter(Boolean).sort((a, b) => !!a.away - !!b.away || a.n - b.n); return L.length ? L[0].id : null; };
  const mark = (B) => room().fact(IN(B.key), { q: B.q || 0, w: B.extra.watch ? 1 : 0, pc: B.pc ?? null }, { tie: true });
  const others = (key) => members(key).some((id) => id !== me.id && room().people.has(id)), under = (base) => (k) => k === base || k.startsWith(base + '#');
  const wake = (B) => { if (!B.still) return; B.still = false; B.fresh = !!B.seats; if (B.seat.still) B.seat.still(false); };
  const enter = (B, role, join) => { B.role = role; B.inn = true; B.emptyAt = now(); B.q = (join && line.get(join)) || 0; boxes.add(B); mark(B); B.seat.emit('start', role === 'join' ? { role, join } : { role }); };
  const M = {
    members, speaker,
    // which match a click on this game means at PC n: the one of his that is open on this PC; else his own with somebody else in it (nobody is left with a bot by that); else one somebody plays now, one with a bot in it first; else a new one
    choose(base, n) {
      const R = room(), is = under(base), own = [...boxes].filter((B) => is(B.key)), a = own.find((B) => B.pc === n) || own.find((B) => others(B.key)); if (a) return a.key;
      const L = [...new Set([...R.facts].filter(([k, F]) => k.startsWith('at:') && F.v && is(F.v) && k !== 'at:' + me.id && R.people.has(k.slice(3))).map(([, F]) => F.v))], open = (k) => { const s = M.get(k); return !s || (s.who || []).some((q) => !q.human || q.away); }; if (L.length) return L.find(open) || L.sort()[0];
      const used = new Set([...own.map((B) => B.key), ...[...R.facts].filter(([k, F]) => F.v && (k.startsWith('match:') || k.startsWith('in:'))).map(([k]) => (k.startsWith('in:') ? k.slice(3, k.lastIndexOf('/')) : k.slice(6)))]); let i = 1; while (used.has(`${base}#${i}`)) i++; return `${base}#${i}`;
    },
    // his pages in matches of this game, the one left longest ago first; his match on PC n; whose match was left on PC n
    own: (base) => [...boxes].filter((B) => under(base)(B.key)).sort((a, b) => (a.upAt || 0) - (b.upAt || 0)),
    mine: (base, n) => { const B = [...boxes].find((q) => under(base)(q.key) && q.pc === n && q.state !== 'dead'); return B ? B.key : null; },
    left(base, n) { const R = room(); if (!R) return null; for (const [k, F] of R.facts) if (k.startsWith('in:') && F.v && F.v.pc === n) { const i = k.lastIndexOf('/'), key = k.slice(3, i), id = k.slice(i + 1); if (under(base)(key) && R.people.has(id) && R.get('at:' + id) !== key) return { key, id }; } return null; },
    // the one the wall shows: two people playing first, then somebody playing, then the newest
    wall(base) { const R = room(); if (!R) return null; const n = (k) => (M.get(k).who || []).filter((q) => q.human && !q.away).length; return [...R.facts].filter(([k, F]) => k.startsWith('match:') && F.v && under(base)(k.slice(6))).map(([k, F]) => [k.slice(6), F.v.t || 0]).filter(([k]) => M.get(k)).sort((a, b) => n(b[0]) - n(a[0]) || b[1] - a[1]).map(([k]) => k)[0] || null; },
    // who he is there, before his page is told to start: chair n of ten, or the one who watches
    who: (B, pc) => { const w = pc.n > 9; B.extra = { ...B.extra, id: me.id, place: w ? null : pc.n, team: w ? null : pc.team, watch: w }; },
    async to(B, pc) {
      const S = B.trip = {}, mine = () => B.trip === S && B.state !== 'dead' && B.want; M.who(B, pc); await until(() => !mine() || B.ready, 3600); if (!mine()) return;
      if (B.inn) { wake(B); mark(B); B.role = 'back'; B.live = B.live || false; B.emptyAt = now(); B.seat.emit('start', { role: 'back' }); return; }
      for (let k = 0; mine() && k < MATCH.TRIES; k++) {
        const R = room(), key = K(B.key); let F = R.get(key), by = R.factBy(key);
        // (his own page was the only one in it and is gone, a refresh: nobody would answer there)
        if (F && F.join && !members(B.key).some((id) => id !== me.id && R.people.has(id))) { R.fact(key, null); await until(() => !mine() || !R.get(key) || R.get(key).join !== F.join, 1.5); if (!mine()) return; if (R.get(key)) continue; }
        else if (F && F.join) { B.tried = F.join; enter(B, 'join', F.join); return; }
        F = R.get(key); by = R.factBy(key); let stale = !!F && !R.people.has(by); if (F && !stale && by !== me.id) { await until(() => { const f = R.get(key); return !mine() || !f || f.join || !R.people.has(R.factBy(key)); }, MATCH.OPEN); if (!mine()) return; const f = R.get(key); if (f && f.join) continue; stale = !!f; }   // (somebody is just opening it; if nothing comes of it, he does it himself)
        R.fact(key, { join: null, t: R.now() }, { tie: true, free: !stale }); if (stale) await until(() => !mine(), 0.6); await until(() => !mine() || R.get(key), 4); if (!mine()) return; if (R.factBy(key) === me.id && !R.get(key).join) { enter(B, 'host'); return; }
      }
      if (mine()) lost(B);
    },
    // what its page says. true: it was for here
    heard(B, type, d) {
      const R = room(); if (type === 'table') { if (!B.inn || !d || !d.join) return true; const key = K(B.key), F = R.get(key); if (!F || F.join !== d.join) { B.join = d.join; R.fact(key, { join: d.join, t: (F && F.t) || R.now() }, { tie: false }); } return true; }
      if (type === 'seats') { if (B.inn && d && Array.isArray(d.who)) { B.seats = d; B.fresh = true; const plays = d.who.some((q) => q.id === me.id); if (plays ? B.q : !B.q && !B.extra.watch) { B.q = plays ? 0 : R.now(); const F = R.get(K(B.key)); if (F && F.join) line.set(F.join, B.q); mark(B); } M.say(B); } return true; }
      if (type === 'big') { if (!B.inn || !d || !d.what) return true; emit('match', { key: B.key, ...d }); if (speaker(B.key) === me.id) { R.ev('match', { key: B.key, ...d }); if (d.what === 'end') won(B, d); } return true; }
      if (type === 'failed') {
        if (d && d.why === 'nobody answers') { B.live = true; return true; }   // (it goes on trying, and offers him a bot meanwhile: he has to see that)
        if (!d || d.why !== 'line') { const old = d && d.why === 'version'; M.out(B); lost(B, old ? 'version' : 'cannot'); drop(B); return true; }
        if (B.trip && B.want && (B.fails = (B.fails || 0) + 1) < 3) { M.out(B); M.to(B, { n: B.extra.watch ? 10 : B.extra.place, team: B.extra.team }); } else { M.out(B); lost(B); } return true; }
      if (type === 'live') B.fails = 0; return false;
    },
    say(B) { const t = now(); if (!B.fresh || t - (B.saidAt ?? -9) < MATCH.SAY || speaker(B.key) !== me.id) return; B.fresh = false; B.saidAt = t; room().fact('seats:' + B.key, B.seats, { tie: false }); },
    out(B) { if (!B.inn) return; wake(B); B.inn = false; B.role = null; B.live = false; B.seats = null; boxes.delete(B); if (room()) room().fact(IN(B.key), null); },
    tick(cur) {
      const R = room(), t = now(); if (!R) return;
      if (t - (M.mineAt || 0) > 1) { M.mineAt = t; const e = '/' + me.id; for (const [k, F] of [...R.facts]) if (F.v && k.startsWith('in:') && k.endsWith(e) && ![...boxes].some((B) => IN(B.key) === k)) { const J = R.get(K(k.slice(3, -e.length))); if (J && J.join && F.v.q) line.set(J.join, F.v.q); R.fact(k, null); } }   // (from before my page was refreshed: I am in no match now)
      for (const B of [...boxes]) { if (B.state === 'dead') { M.out(B); continue; } M.say(B); if (sitting(B.key).length || (cur && cur.B === B)) B.emptyAt = t; const sits = cur && cur.B === B; if (sits || B.upAt == null) B.upAt = t;
        if (sits || others(B.key)) wake(B); else if (!B.still && B.live && t - B.upAt > 1.2 && B.seat.still) {
          if (B.seats && !B.seats.who.some((q) => q.id === me.id)) { M.out(B); drop(B); continue; }   // (he only watched, and everybody has gone: nothing of his is in it)
          M.say(B); B.still = true; B.seat.still(true); if (B.seats && B.seats.state === 'play') R.fact('seats:' + B.key, { ...B.seats, state: 'paused' }, { tie: false }); }   // (long enough for his page to take in that he left)
        if (B.still ? t - B.upAt > (strong ? MATCH.STILL : MATCH.STILL / 3) : t - B.emptyAt > MATCH.EMPTY || (!strong && t - B.upAt > MATCH.WEAK)) { M.out(B); drop(B); } }
      // the keeper of the house tidies up after a match nobody is in any more (a refresh has the time a tied fact has)
      if (R.keeper() === me.id && t - (M.at || 0) > 1) { M.at = t; for (const [k, F] of [...R.facts]) if (k.startsWith('match:') && F.v && F.v.join && !members(k.slice(6)).length) { if (!F.lone) F.lone = t; else if (t - F.lone > 2) { R.fact(k, null); R.fact('seats:' + k.slice(6), null); } } else if (F.lone) F.lone = 0; }
    },
    // for the room: { state, clock, score, who ... } as last said, with whose chair is whose; null: no match
    get(key) { const R = room(), F = R && R.get(K(key)), s = R && R.get('seats:' + key); return F && s ? s : null; },
    // those at a PC in it who don't play now: [{ id, name, use, n }], n the place in the line (1: he plays next), 0 only watches
    rest(key) {
      const R = room(), s = M.get(key); if (!s) return []; const who = new Set((s.who || []).map((q) => q.id)), L = sitting(key).filter((P) => P.use && !who.has(P.id)).map((P) => { const v = R.get(IN(key, P.id)) || {}; return { id: P.id, name: P.name, use: P.use, q: v.w ? 0 : v.q || 1e15 }; }).sort((a, b) => a.q - b.q);
      let n = 0; return L.map(({ q, ...P }) => ({ ...P, n: q ? ++n : 0 }));
    },
  };
  return M;
}
