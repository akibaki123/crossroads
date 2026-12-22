// Mau Mau opened from the place (games/place): no menu. He sits and it runs, with his name and his person from there; whoever sat first runs the table
// (the host of session.js, as with a link), the next ones join it. He gets up: a bot plays his cards, also the host's own, whose page goes on running the
// table undrawn; he sits back and they are his. Only loaded when shared/seat.js found the place (window.SEAT).
// From the place (SEAT.on): start { role: 'host' | 'join' | 'back', join } · leave. To it (SEAT.say): table { join } · live (the cards are there) ·
// seats { who, turn } (who sits, how many cards: never which) · radio { on, st, vol, url, name } · ate { name, n } (a person ate n cards in one go: the board on the room's wall) · save · hostgone / hostback · failed { why } · up.
export function seatPlay({ SEAT, SAVED, E, ses, settings, view, menu, closeMenu, showHud, hideBanner, startHost, startFriend, banner, tr, early, noEarly, setMenuPanel, tryNewGame, onWarm }) {
  let trip = 0;
  // the empty menu layer stays up unseen until there is a table (main.js draws the place behind it slowly and cheaply)
  menu.style.visibility = 'hidden'; menu.classList.remove('off');
  const frames = async (n) => { for (let k = 0; k < n; k++) await new Promise((r) => requestAnimationFrame(r)); };
  const me = () => { const w = SEAT.who; settings.name = String(w.name || '').slice(0, 16); if (w.cast) settings.cast = w.cast; const p = Number(w.people) || 1; settings.seats = p >= 5 ? 6 : p === 4 ? 5 : 4; }; // (in memory: his own game's saved choices stay as they were until he changes something)
  // the picture shows the table: said once it has been drawn
  async function whenLive(k) { while (k === trip) { if (ses.snap && ses.snap.phase !== 'lobby' && ses.me >= 0 && (ses.mode !== 'friend' || (ses.guest && ses.guest.snap && ses.guest.me >= 0))) { await frames(3); if (k === trip) SEAT.say('live'); return; } await frames(1); } }
  function noGuest() { if (ses.syncTimer) clearInterval(ses.syncTimer); ses.back = null; const G = ses.guest; ses.guest = null; if (G) { G.onClosed = null; try { G.leave(true); } catch { /* gone */ } } hideBanner(); }
  // he walks up to a table somebody runs: the line to him is opened now, he says hello only when he sits. A line that died meanwhile is made again
  SEAT.on('knock', async (o) => { noEarly(); early(o.join); });
  SEAT.on('start', async (o) => {
    const k = ++trip; me(); hideBanner();
    if (o.role === 'back') { if (ses.host) { ses.host.getUp(false); ses.wantNew = false; } }
    else if (o.role === 'host') { noGuest(); noEarly(); closeMenu(); startHost(); showHud(); }
    else if (o.role === 'join') { if (ses.guest) noGuest(); const K = early(); if (K) { await Promise.resolve(); await Promise.resolve(); if (k !== trip) return; if (K.link && K.link.closed) noEarly(); } startFriend(o.join); }
    whenLive(k);
  });
  SEAT.on('leave', () => {
    trip++; setMenuPanel(false);
    if (ses.mode === 'host' && ses.host) { if (ses.g.pause) ses.runner.push(ses.me, { type: 'resume' }, ses.runner.engineNow); ses.wantNew = true; ses.host.getUp(true); tryNewGame(); } // (a pause of his doesn't hold the others; the next game starts when they are ready)
    else if (ses.mode === 'friend') noGuest();
  });
  let last = '', at = 0;
  setInterval(() => { // who sits here and how many cards each holds, for the ones who walk about
    if (ses.mode !== 'host' || !ses.g || !ses.host) return; const d = { who: ses.g.seats.map((S) => ({ name: S.name, cast: S.cast, human: !!S.human, cards: S.hand.length })), turn: ses.g.phase === 'play' ? ses.g.turn : -1 };
    const j = JSON.stringify(d); if (j === last && performance.now() - at < 5000) return; last = j; at = performance.now(); SEAT.say('seats', d);
  }, 500);
  // the table's radio, for the ones who walk by and for the big one on the counter, which keeps quiet for whoever sits here while this one plays
  let radWas = '', radAt = 0; setInterval(() => { const q = ses.mode === 'host' ? ses.g : ses.snap, r = q && q.radio; if (!r) return; const V = view(), R = V && V.gimmicks && V.gimmicks._radio, L = R && R.list, s = r.on && L && L.length ? L[r.st % L.length] : null, d = { on: r.on ? 1 : 0, st: r.st, vol: r.vol, url: s ? s.url : null, name: s ? s.name : '' }, j = JSON.stringify(d); if (j === radWas && performance.now() - radAt < 5000) return; radWas = j; radAt = performance.now(); SEAT.say('radio', d); }, 120);
  // how many cards somebody ate in one go, from the game's own log (`eaten` in 'draw' and 'paid'); said once, when it is over. People only
  let G0 = null, seen = null; const eat = new Map(), over = (s) => { const e = eat.get(s); eat.delete(s); if (e && e.n >= 3) SEAT.say('ate', { name: e.name, n: e.n }); };
  setInterval(() => {
    if (ses.mode !== 'host' || !ses.g) return; const g = ses.g, L = g.log; if (g !== G0) { G0 = g; seen = L[L.length - 1] || null; eat.clear(); return; }
    let i = L.length; while (i > 0 && L[i - 1] !== seen) i--; if (!L.length) return;
    for (; i < L.length; i++) { const ev = L[i], S = ev.seat != null && g.seats[ev.seat]; if (!S || !(ev.eaten > 0)) continue; const e = eat.get(ev.seat); if (e && ev.eaten < e.n) over(ev.seat); if (S.human) eat.set(ev.seat, { name: S.name, n: ev.eaten, t: g.now }); if (ev.type === 'paid') over(ev.seat); }
    seen = L[L.length - 1]; for (const [s, e] of eat) if (g.now - e.t > 9) over(s);                       // (an ace's hunt has no 'paid')
  }, 400);
  // it changed the board: said over the table, never over something the game itself is saying there
  let recT = 0; SEAT.on('record', (o) => {
    const b = document.getElementById('banner'); if (!b || !b.classList.contains('off')) return; banner(`${o.name}: ${o.n}`, tr(o.place === 1 ? 'NOVI REKORD U VUČI' : 'NA TABLI REKORDA'));
    const mine = b.textContent; clearTimeout(recT); recT = setTimeout(() => { if (b.textContent === mine) hideBanner(); }, 4200);
  });
  SEAT.game({ manual: true });
  (async () => {
    await frames(2); if (SAVED) { me(); startHost(SAVED); whenLive(++trip); } else { try { onWarm(); } catch (err) { console.warn('[warm]', err); } }
    await frames(3); SEAT.ready();
  })();
}
