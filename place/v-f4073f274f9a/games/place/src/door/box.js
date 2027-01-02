// A game's page in a frame over the room: loaded unseen as he walks up, frozen once it has drawn, woken and shown when he sits, frozen when he gets up,
// thrown away when he has gone on. The other half of this is shared/seat.js, inside the game's page.
// States: loading -> loaded (drawn, frozen) -> awake (running) -> frozen again ... -> dead
import { GAMES } from './games.js';

export function createBoxes({ layer, canvas, who, volume, heard, rest = () => Promise.resolve(), hurried = () => false, line = () => false }) {
  const boxes = new Map(), wait = (ms) => new Promise((r) => setTimeout(r, ms));
  Object.assign(layer.style, { position: 'fixed', inset: '0', pointerEvents: 'none', zIndex: layer.style.zIndex || '10' });
  // (the games look for this: shared/seat.js)
  window.PLACE = {
    maker: new URL('../face/draw.js', import.meta.url).href,   // (how a made person is drawn: shared/seat.js `made`)
    holo: new URL('../watch/look.js', import.meta.url).href,   // (how the hologram watch's light looks: mau-mau/src/cheat.js)
    who: (frame) => { const B = byFrame(frame); return B ? { ...who(), ...B.extra } : who(); },
    rest: (frame, ms) => { const B = byFrame(frame); return B ? rest(B, ms) : Promise.resolve(); },
    stills: (frame) => { const B = byFrame(frame); return !!B && !!B.G.match; },   // (a game that can stand still while he is away: shared/seat.js `still`)
    line: (frame, win) => { const B = byFrame(frame); return !!B && !!B.G.rtc && line(win); },   // (a game with WebRTC of its own: over the house's server, where there is one. door/wire-rtc.js)
    now: (frame) => { const B = byFrame(frame); return !!B && hurried(B); },
    heard(frame, type, data) {
      const B = byFrame(frame); if (!B) return; B.seat = B.frame.contentWindow.SEAT || B.seat;
      if (type === 'here') { B.hereAt = performance.now(); B.seat.volume(volume()); }
      else if (type === 'ready') { B.ready = true; B.readyAt = performance.now(); if (B.state === 'loading') { B.state = B.want ? 'awake' : 'loaded'; if (!B.want) B.seat.freeze(true); } B.fire(); }
      heard(B, type, structuredClone(data)); // (a copy of our own: one object made in the game's page, kept anywhere here, keeps that whole page in memory after it is gone)
    },
  };
  const byFrame = (f) => { for (const B of boxes.values()) if (B.frame === f) return B; return null; };
  function load(key, game, query = {}) {
    if (boxes.has(key)) return boxes.get(key);
    const G = GAMES[game], f = document.createElement('iframe'), u = new URL(G.url, new URL('../../', import.meta.url)); // (from games/place/, wherever the page itself is)
    for (const k in query) if (query[k] != null) u.searchParams.set(k, query[k]);
    const B = { key, game, G, frame: f, seat: null, state: 'loading', ready: false, want: false, shown: 0, started: false, at: performance.now(), readyAt: 0, extra: {}, waits: [], fire() { for (const r of B.waits.splice(0)) r(); } };
    f.setAttribute('allow', 'autoplay; pointer-lock; fullscreen'); f.title = G.name; f.tabIndex = -1;
    Object.assign(f.style, { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', border: 0, visibility: 'hidden', opacity: '0', background: 'transparent', colorScheme: 'normal' });
    f.src = u.href; boxes.set(key, B); layer.append(f); return B;
  }
  function drop(B) { if (!B || B.state === 'dead') return; B.state = 'dead'; boxes.delete(B.key); try { if (B.seat) { B.seat.freeze(true); B.seat.end(); } } catch { /* gone */ } B.frame.remove(); B.fire(); }
  const wake = (B) => { B.want = true; if (B.seat && B.state !== 'loading') { B.state = 'awake'; B.seat.freeze(false); } };
  const freeze = (B) => { B.want = false; if (B.seat && B.state !== 'loading') { B.state = 'frozen'; B.seat.freeze(true); } };
  function opacity(B, k) {
    if (B.shown === k) return; B.shown = k; const s = B.frame.style; s.visibility = k > 0 ? 'visible' : 'hidden'; s.opacity = String(k); layer.style.pointerEvents = k > 0 ? 'auto' : 'none';
  }
  // THE MOUSE. A browser has one mouse lock and gives it to one page at a time: the room lets go, the browser says it is free, only then the game may ask.
  // Asked for while the room still held it, it never came (that was air hockey's lock that didn't arrive). No click is needed: the lock was given back by us
  const free = async (doc) => { if (!doc.pointerLockElement) return; const gone = new Promise((r) => doc.addEventListener('pointerlockchange', r, { once: true })); doc.exitPointerLock(); await Promise.race([gone, wait(600)]); };
  async function give(B) { // to the game: the keyboard, the mouse
    await free(document); if (B.state === 'dead' || !B.want) return false;
    canvas.blur && canvas.blur(); B.frame.focus(); B.frame.contentWindow.focus(); return true;
  }
  async function take(B, lock) { // back to the room
    try { const d = B && B.state !== 'dead' && B.frame.contentDocument; if (d) await free(d); } catch { /* gone */ }
    if (B) B.frame.blur(); window.focus(); canvas.focus && canvas.focus({ preventScroll: true });
    if (lock && !document.pointerLockElement) for (const o of [{ unadjustedMovement: true }, undefined]) try { await canvas.requestPointerLock(o); return true; } catch { /* the next way; then a click does it */ }
    return !!document.pointerLockElement;
  }
  return { boxes, load, drop, wake, freeze, opacity, give, take, volume(v) { for (const B of boxes.values()) if (B.seat) B.seat.volume(v); } };
}
