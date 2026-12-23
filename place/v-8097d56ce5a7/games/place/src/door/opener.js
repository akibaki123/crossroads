// A GAME THAT ISN'T OURS INSIDE: it comes with an opener of its own (games.js, `opener`), a sandbox round its page, and tells how it goes in messages; shared/seat.js is not in it. README.md, "A game that isn't ours".
// It lies over everything, takes the keyboard whole, and while it is open the room draws nothing.
//   o: { G, base, track, more (what he picked on the desktop: choice.js), name, on: { open(), close(), ride(d), tab() } }   ->   { open, over, close() }
const scripts = new Map(); const load = (src) => { let p = scripts.get(src); if (!p) { p = new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = () => ok(); s.onerror = () => { scripts.delete(src); s.remove(); no(new Error('no ' + src)); }; document.head.append(s); }); scripts.set(src, p); } return p; };
export function openGuest({ G, base, track, more = {}, name, on }) {
  const E = { open: false, over: false, state: 'load', close() { if (E.over) return; E.over = true; if (pc) pc.close(); } }; let pc = null, told = 0, last = '';
  const say = (d, now = false) => { const t = performance.now(), k = JSON.stringify(d); if (k === last || (!now && t - told < 2500)) return; told = t; last = k; on.ride(d); }, num = (v) => (Number.isFinite(+v) ? +v : 0), done = (m) => (num(m.length) > 0 ? Math.max(0, Math.min(1, num(m.distance) / num(m.length))) : 0);
  // Tab: the game's frame has the keyboard and doesn't pass it on, but Tab itself goes to the next thing one can stand on, and that is one of these two: he wants out of it. On the game's own cards Tab goes round its buttons
  const post = () => { const d = document.createElement('div'); d.tabIndex = 0; d.setAttribute('aria-hidden', 'true'); d.style.cssText = 'position:absolute;width:1px;height:1px;left:0;top:0;outline:0'; d.addEventListener('focus', () => { if (E.over) return; if (E.state === 'ride') on.tab(); else if (pc && pc.frame) pc.frame.focus(); }); return d; };
  load(new URL(G.opener, base).href).then(() => {
    if (E.over) return; const T = window[G.global];
    pc = T.open({ track, name, ...more, warn: false, ...(G.stand ? { url: new URL(G.stand, base).href } : {}),   // (its own question first, "it is heavy", stands on the desktop already, in his language)
      onOpen() { E.open = true; on.open(); }, onClose() { if (E.over) return; E.over = true; on.close(); },
      onMessage(m) { const k = m.type.slice(5); if (k === 'loading') say({ s: 'load', d: Math.round(num(m.percent)) / 100 }); else if (k === 'start' || k === 'resumed') { E.state = 'ride'; say({ s: 'ride', d: done(m), t: num(m.time) }, true); } else if (k === 'paused') { E.state = 'pause'; say({ s: 'pause', d: done(m), t: num(m.time) }, true); } else if (k === 'tick') say({ s: 'ride', d: Math.round(done(m) * 100) / 100, t: Math.round(num(m.time)) }); },
      onFinish(m) { E.state = 'done'; say({ s: 'done', d: 1, t: num(m.time) }, true); } });
    if (pc && pc.frame) { pc.frame.before(post()); pc.frame.parentNode.append(post()); }
  }).catch((err) => { console.warn('[door]', err); if (!E.over) { E.over = true; on.close('lost'); } });
  return E;
}
