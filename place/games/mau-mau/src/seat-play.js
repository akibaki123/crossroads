// Mau Mau opened from the place (games/place): no menu. He sits and it runs, with his name and his person from there; whoever sat first runs the table
// (the host of session.js, as with a link), the next ones join it. He gets up: a bot plays his cards, also the host's own, whose page goes on running the
// table undrawn; he sits back and they are his. Only loaded when shared/seat.js found the place (window.SEAT).
// From the place (SEAT.on): start { role: 'host' | 'join' | 'back', join } · leave. To it (SEAT.say): table { join } · live (the cards are there) ·
// seats { who, turn } (who sits, how many cards: never which) · save · hostgone / hostback · failed { why } · up.
export function seatPlay({ SEAT, SAVED, E, ses, settings, view, menu, closeMenu, showHud, hideBanner, startHost, startFriend, early, noEarly, setMenuPanel, tryNewGame, onWarm }) {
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
  SEAT.game({ manual: true });
  (async () => {
    await frames(2); if (SAVED) { me(); startHost(SAVED); whenLive(++trip); } else { try { onWarm(); } catch (err) { console.warn('[warm]', err); } }
    await frames(3); SEAT.ready();
  })();
}
