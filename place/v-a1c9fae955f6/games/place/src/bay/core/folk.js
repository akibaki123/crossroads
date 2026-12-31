// THE CROWD AT THE MACHINES FOR ONE, on the keeper's page only. It says when somebody walks up (crowd/sim.js sends the nearest one), when he presses, when he has had enough and when he makes room; what comes out is keeper.js (K.play).
// (a game may say `rest: [s, s]` between two of them and `plays: [n, n]` each: the earthquake.) A machine a player sits at, stands right before, or left something in is left alone. Where no player is near nothing needs to be seen: a press now and then, so the line stays quiet.
export const FOLK = {
  AWAY: 14,                          // m the next one would have to walk: farther, and whoever plays stays on
  NEAR: 36, STEP: 1.15,              // m from the machine: somebody could see it; m from its stand: he has walked up to it
  FREE: 5, FIRST: [1, 6], NEXT: [0.5, 5],   // s nobody has been there before the crowd dares; s till the first and the next one comes
  PLAYS: [5, 16], THINK: [0.9, 3.6], BONUS: [0.3, 0.9], UP: [1.2, 2.6],   // presses each; s between the end of one and the next, in a bonus, and before his first
  FAR: [28, 45], BLIND: 11, LONG: 150,   // s between two presses nobody sees; s a play lasts if no page says it saw it; the longest a page may take
  BETS: [1, 1, 1, 2, 2, 3, 5, 10],   // times the smallest bet
};
export function createFolk({ keeper: K, now, spots, crowd, rnd = Math.random, eyes, tell }) { // crowd(): { player(spot) -> null | { i, there } } or null; eyes(): [{ x, y, z }] every player; tell([did])
  const F = {}, span = ([a, b]) => a + (b - a) * rnd(), word = (spot, v, t) => tell([{ e: { k: 'crowd', at: v, play: 1, spot, t } }]);
  for (const s in K.games) if (K.crowdPlays(s) && spots[s]) F[s] = { clear: -99, call: 0, called: -99, on: false, next: 0, left: 0, n: 0, bet: 0, seen: 0, shown: 0, at: 0 };
  return {
    F, // a page says that a play has begun (0) or ended (1) before its eyes
    heard(spot, n, end) { const f = F[spot]; if (!f || n !== f.n) return; if (end) f.shown = n; else f.seen = n; },
    tick() {
      const C = crowd(); if (!C) return; const t = now(), E = eyes();
      for (const s in F) {
        const f = F[s], S = spots[s], [x, z] = S.stand[0], M = K.machine(s), p = C.player(s), sat = !!M.seats[0], close = E.some((e) => Math.abs(e.y - S.at[1]) < 2.5 && Math.hypot(e.x - x, e.z - z) < FOLK.STEP), seen = E.some((e) => Math.hypot(e.x - S.at[0], e.z - S.at[2]) < (K.games[s].far ?? FOLK.NEAR));
        if (sat || close) { f.clear = t; if (!f.room) f.room = t; const still = M.folk && !sat && f.shown < f.n && t - f.room < 1.5 && f.seen === f.n; if (!still) { if (M.folk) tell(K.clear(s)); if (p) { if (!f.told) { f.told = true; word(s, 'room', t); } } f.on = false; } continue; }
        f.room = 0; f.told = false; if (K.held(s) || (C.shut && C.shut.spot === s)) { if (p && t - f.called > 3) { f.called = t; word(s, 'quit', t); } f.on = false; f.call = 0; continue; }
        if (!p) { f.on = false; if (C.beast) { f.call = 0; continue; } if (!f.call) f.call = t + span(K.games[s].rest || (f.n ? FOLK.NEXT : FOLK.FIRST)); if (t > f.call && t - f.clear > FOLK.FREE && t - f.called > 1) { f.called = t; f.call = t + 6; word(s, 'come', t); } continue; }
        if (!p.there) { f.on = false; continue; }
        if (!f.on) { f.on = true; f.call = 0; f.left = Math.round(span(K.games[s].plays || FOLK.PLAYS)); f.bet = betFor(K.games[s], rnd); f.next = t + span(FOLK.UP); f.n = M.n; f.shown = f.n; f.rest = true; continue; }
        const over = f.shown === f.n || (seen ? t - f.at > (f.seen === f.n ? FOLK.LONG : FOLK.BLIND) : true); if (!over) continue;
        if (!f.rest) { f.rest = true; f.next = Math.max(seen ? 0 : f.at + span(FOLK.FAR), t + span(K.goes(s) ? FOLK.BONUS : FOLK.THINK)); } else if (seen && f.next > t + 5) f.next = t + span(FOLK.UP);   // (somebody comes near: he goes on)
        if (t < f.next) continue; if (f.left <= 0 && !K.goes(s) && !K.games[s].rest && C.near && C.near(s) > FOLK.AWAY) f.left = Math.round(span(FOLK.PLAYS) / 2);   // (the next one is a long walk away: he goes on, so that it never stands there alone)
        if (f.left <= 0 && !K.goes(s)) { word(s, 'quit', t); f.on = false; f.called = t; f.call = t + span(K.games[s].rest || FOLK.NEXT); tell(K.clear(s)); continue; }
        const free = K.goes(s), D = K.play(s, f.bet); if (!D.length) continue; if (D[0].e.k !== 'play') { tell(D); continue; } if (!free) f.left--; const e = D[0].e; f.n = e.n; f.at = t; f.rest = false; if (e.pay >= e.bet * 25) f.left = Math.min(f.left, 2); if (rnd() < 0.15) f.bet = betFor(K.games[s], rnd); tell(D);
      }
    },
  };
}
export function betFor(g, rnd) { const st = g.step || 1, n = Math.round(g.min * FOLK.BETS[Math.floor(rnd() * FOLK.BETS.length)] / st) * st; return Math.min(g.max, Math.max(g.min, n)); }
