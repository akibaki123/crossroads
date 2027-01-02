// Mau Mau opened from the place (games/place): no menu. He sits and it runs, with his name and his person from there; whoever sat first runs the table
// (the host of session.js, as with a link), the next ones join it. He gets up: a bot plays his cards, also the host's own, whose page goes on running the
// table undrawn; he sits back and they are his. Only loaded when shared/seat.js found the place (window.SEAT).
// From the place (SEAT.on): start { role: 'host' | 'join' | 'back', join } · leave. To it (SEAT.say): table { join } · live (the cards are there) ·
// seats { who, turn } (who sits, how many cards: never which) · radio { on, st, vol, url, name } · ate { name, n } (a person ate n cards in one go: the board on the room's wall) · save · hostgone / hostback · failed { why } · up.
import { customOf } from './view/custom.js';
import { CAST_IDS } from './bots.js';
import { atTable } from './keys.js';
await globalThis.window?.SEAT?.made?.(); // (people made in the place: whoever's id is a whole face can be drawn here from now on)
export function seatPlay({ setQuality, SEAT, SAVED, E, ses, settings, view, endTable, makeSeats, curPlace, realNow, phys, menu, closeMenu, showHud, hideBanner, startHost, startFriend, banner, tr, early, noEarly, setMenuPanel, tryNewGame, aimNow, setPointing, wheelOpen }) {
  if (SEAT.who.cheat) atTable();   // (the club's tables: keys.js)
  let trip = 0, standing = Promise.resolve();
  // the empty menu layer stays up unseen until there is a table (main.js draws the place behind it slowly and cheaply)
  menu.style.visibility = 'hidden'; menu.classList.remove('off');
  const frames = async (n) => { for (let k = 0; k < n; k++) await new Promise((r) => requestAnimationFrame(r)); };
  const me = () => { const w = SEAT.who; settings.name = String(w.name || '').slice(0, 16); if (w.cast && (CAST_IDS.includes(w.cast) || customOf(w.cast))) settings.cast = w.cast; if (w.quality != null && setQuality) setQuality(w.quality); const p = Number(w.people) || 1; settings.seats = p >= 5 ? 6 : p === 4 ? 5 : 4; }; // (in memory: his own game's saved choices stay as they were until he changes something)
  // the picture shows the table: said once it has been drawn
  async function whenLive(k) { while (k === trip) { if (ses.snap && ses.snap.phase !== 'lobby' && ses.me >= 0 && (ses.mode !== 'friend' || (ses.guest && ses.guest.snap && ses.guest.me >= 0))) { await frames(3); if (k === trip) SEAT.say('live'); return; } await frames(1); } }
  function noGuest() { if (ses.syncTimer) clearInterval(ses.syncTimer); ses.back = null; const G = ses.guest; ses.guest = null; if (G) { G.onClosed = null; try { G.leave(true); } catch { /* gone */ } } hideBanner(); }
  // he walks up to a table somebody runs: the line to him is opened now, he says hello only when he sits. A line that died meanwhile is made again
  SEAT.on('knock', async (o) => { noEarly(); early(o.join); });
  SEAT.on('start', async (o) => {
    const k = ++trip; await standing; await lull(); if (k !== trip) return; ses.easyTill = realNow() + 4; me(); hideBanner(); if (ses.stands && (o.role !== 'host' || ses.stands.key !== key())) { ses.stands = null; view.clearTable(); }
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
  SEAT.on('end', () => { trip++; endTable(); menu.style.visibility = 'hidden'; }); // (nobody has sat at his table for long: it ends, the page stays)
  // HIS TABLE STANDS BEFORE HE SITS, a step at a time while he walks about: as many chairs as he would get now, his person, the bots drawn already, every shader and picture on the card, also of what only
  // turns up in the middle of a game (view/warm.js LATER). Another person picked at the door, more people in the house: built again while he walks. He sits: it is dealt at once
  function key() { return settings.seats + settings.cast + curPlace(); }
  const drawAll = async () => { const R = view.renderer; if (SEAT.hurry) return; if (view.lookFx.preRender) view.lookFx.preRender(view); await SEAT.ahead(R, view.scene, view.camera); await SEAT.ahead(R, view.overlay, view.camera); };
  async function stand() {
    if (!view || !view.renderer || !view.tableSteps || ses.mode !== 'menu') return; me(); if (ses.stands && ses.stands.key === key()) return;
    ses.stands = null; const seed = (Math.random() * 4294967296) >>> 0, k = key(), n = Math.max(2, Math.min(6, Number(settings.seats) || 4)), R = view.renderer, kept = new Set(R.info.programs);
    try {
      const { LATER, firstWords } = await import('./view/warm.js'), G = [view.scene, view.overlay].map((s) => { const g = new s.constructor(); g.visible = false; g.background = null; s.add(g); return g; });
      const g = view.tableSteps({ seats: makeSeats(n, settings.cast, settings.name, seed).map((s, i) => ({ ...s, seat: i })), you: 0, place: curPlace() }); await SEAT.slices(g);
      view.camera.updateMatrixWorld(true); view.scene.updateMatrixWorld(true); if (!more.words && !SEAT.hurry) { for (const [w, , make] of LATER) G[w === 'scene' ? 0 : 1].add(make()); }
      await drawAll(); for (const p of R.info.programs) if (!kept.has(p)) p.usedTimes++; // (a shader is thrown away with the last thing that wears it: these stay)
      view.scene.remove(G[0]); view.overlay.remove(G[1]); if (!more.words && !SEAT.hurry) { more.words = 1; await SEAT.rest(120); firstWords(R); }
      if (!more.phys && phys() && !SEAT.hurry) { more.phys = 1; await SEAT.rest(110); const { createWorld } = await import('./things/world.js'), W = createWorld({ n, R: phys() }); W.step(0.05); W.dispose(); } // (the physics makes its code ready on its first step: a fifth of a second that was his first at the table)
      ses.stands = { seed, key: k };
    } catch (err) { console.warn('[stand]', err); try { view.clearTable(); } catch { /* there was none */ } }
  }
  // and what may be wanted later, when there is nothing better to do: the other people of the twelve (a friend sits down as one of them), the shaders of the other two steps of KVALITET. Stopped when he sits
  const more = { words: 0, stop: false };
  async function later() {
    if (!view || !view.renderer || !ses.stands) return; const R = view.renderer, { bodySteps } = await import('./view/bodies.js'), { CAST } = await import('./view/cast.js'), { Q } = await import('./view/mats.js'), run = async (g) => { for (let q = g.next(); !q.done; q = g.next()) { await SEAT.rest(q.value || 8); if (more.stop) return false; } return true; };
    for (const c of CAST) if (!await run(bodySteps(c, Q.low))) return;
    const q = view.quality ?? 2, here = view.actors.filter(Boolean).map((a) => a.spec);
    try { for (const l of [2, 1, 0].filter((x) => x !== q)) { for (const c of here) if (!await run(bodySteps(c, l === 0))) return; await SEAT.rest(140); if (more.stop) return; const had = new Set(R.info.programs); view.lookFx.setQuality(l); const stop = () => more.stop; await SEAT.shaders(R, view.scene, view.camera, { again: true, stop }); if (!more.stop) await SEAT.shaders(R, view.overlay, view.camera, { stop }); if (more.stop) return; for (const p of R.info.programs) if (!had.has(p)) p.usedTimes++; } } finally { view.lookFx.setQuality(q); }
  }
  let after = Promise.resolve(); const lull = async () => { more.stop = true; await after; more.stop = false; };
  SEAT.on('who', () => { if (!SEAT.isReady || ses.mode !== 'menu') return; standing = standing.then(async () => { await lull(); await stand(); after = later(); }).catch((err) => console.warn('[stand]', err)); });
  let last = '', at = 0;
  setInterval(() => { // who sits here and how many cards each holds, for the ones who walk about
    if (ses.mode !== 'host' || !ses.g || !ses.host) return; const d = { who: ses.g.seats.map((S) => ({ name: S.name, cast: S.cast, human: !!S.human, cards: S.hand.length })), turn: ses.g.phase === 'play' ? ses.g.turn : -1 };
    const j = JSON.stringify(d); if (j === last && performance.now() - at < 5000) return; last = j; at = performance.now(); SEAT.say('seats', d);
  }, 500);
  // the table's radio, for the ones who walk by and for the big one on the counter, which keeps quiet for whoever sits here while this one plays
  let radWas = '', radAt = 0; setInterval(() => { const q = ses.mode === 'host' ? ses.g : ses.snap, r = q && q.radio; if (!r) return; const V = view, R = V && V.gimmicks && V.gimmicks._radio, L = R && R.list, s = r.on && L && L.length ? L[r.st % L.length] : null, d = { on: r.on ? 1 : 0, st: r.st, vol: r.vol, url: s ? s.url : null, name: s ? s.name : '' }, j = JSON.stringify(d); if (j === radWas && performance.now() - radAt < 5000) return; radWas = j; radAt = performance.now(); SEAT.say('radio', d); }, 120);
  // how many cards somebody ate in one go, from the game's own log (`eaten` in 'draw' and 'paid'); said once, when it is over. People only
  let G0 = null, seen = null; const eat = new Map(), over = (s) => { const e = eat.get(s); eat.delete(s); if (e && e.n >= 3) SEAT.say('ate', { name: e.name, n: e.n, ...(e.k === 'seven' ? { s: 1 } : e.k === 'diamonds' ? { s: 2 } : {}) }); };   // (s: 1 all of them for sevens, 2 on a 2 of diamonds)
  setInterval(() => {
    if (ses.mode !== 'host' || !ses.g) return; const g = ses.g, L = g.log; if (g !== G0) { G0 = g; seen = L[L.length - 1] || null; eat.clear(); return; }
    let i = L.length; while (i > 0 && L[i - 1] !== seen) i--; if (!L.length) return;
    for (; i < L.length; i++) { const ev = L[i], S = ev.seat != null && g.seats[ev.seat]; if (!S || !(ev.eaten > 0)) continue; const e = eat.get(ev.seat); if (e && (ev.eaten < e.n || ev.kind !== e.k)) over(ev.seat); if (S.human) eat.set(ev.seat, { name: S.name, n: ev.eaten, k: ev.kind, t: g.now }); if (ev.type === 'paid') over(ev.seat); }
    seen = L[L.length - 1]; for (const [s, e] of eat) if (g.now - e.t > 9) over(s);                       // (an ace's hunt has no 'paid')
  }, 400);
  // it changed the board: said over the table, never over something the game itself is saying there
  let recT = 0; SEAT.on('record', (o) => {
    const b = document.getElementById('banner'); if (!b || !b.classList.contains('off')) return; banner(`${o.name}: ${o.n}`, tr(o.place === 1 ? (o.s === 1 ? 'NOVI REKORD NA SEDMICE' : 'NOVI REKORD OD DVOJKE') : 'NA TABLI REKORDA'));
    const mine = b.textContent; clearTimeout(recT); recT = setTimeout(() => { if (b.textContent === mine) hideBanner(); }, 4200);
  });
  if (SEAT.who.cheat) import('./cheat.js').then((m) => m.cheat({ SEAT, ses, view, banner, hideBanner, realNow, aimNow, setPointing, wheelOpen })).catch((err) => console.warn('[cheat]', err));   // (only at the club's tables: the hologram watch)
  SEAT.game({ manual: true });
  (async () => {
    if (SAVED) { me(); startHost(SAVED); whenLive(++trip); await frames(3); } else await stand();
    SEAT.ready(); if (!SAVED) after = later().catch((err) => console.warn('[later]', err));
  })();
}
