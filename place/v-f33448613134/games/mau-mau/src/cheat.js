// THE HOLOGRAM WATCH AT A MAU MAU TABLE, the game's half (the house's half and all that is shared: games/place/src/watch/table.js). Loaded only by seat-play.js at the tables where the house allows it (SEAT.who.cheat), so never by the
// direct link. His 31 Dec: whoever is caught "get[s] 10 cards teleported to your hand", nobody is thrown out.
//   Q the place's own wheel, the watch is on it (place/src/held/table.js draws it over the game; here only the key and the mouse are passed on): a hologram of what a friend at this table sees, his cards too · the mouse's wheel: the next friend · X at somebody with the mouse: he is cheating
// Here: the keys go to the house; the holograms of those who cheat stand beside them, for everybody at the table; the page that runs the table puts the cards into the hand (engine.js `fine`) when the house says who and why.
import * as THREE from 'three';
import { actionOf } from './keys.js';
import { pick as pickLang } from './i18n.js';
export const CARDS = { caught: 10, wrong: 1 }, KEYS = { wheel: 'KeyQ', point: 'KeyX' };
export function cheat({ SEAT, ses, view, banner, hideBanner, realNow, aimNow, setPointing, wheelOpen }) {
  // the mouse while Q is down is the wheel's: where it is goes over, the game hears nothing of it, nor of the click that chose, down or up
  let q = false, eat = false, at = { x: 0, y: 0, h: innerHeight }; const tick = () => { if (!q) return; say('q', at); setTimeout(tick, 16); }, off = (d) => { if (q) { q = false; say('q', d); } };
  addEventListener('keyup', (e) => { if (e.code === KEYS.wheel) off({ ...at, up: 1 }); }, true); addEventListener('blur', () => off({ off: 1 }));
  for (const n of ['pointermove', 'mousemove', 'pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click', 'contextmenu']) addEventListener(n, (e) => { if (/move/.test(n)) at = { x: e.clientX - innerWidth / 2, y: e.clientY - innerHeight / 2, h: innerHeight }; if (!q && !eat) return; e.stopImmediatePropagation(); e.preventDefault(); if (n === 'pointerdown' && q) { eat = true; say('q', { ...at, click: 1 }); q = false; } if (n === 'click' || n === 'contextmenu' || (n === 'pointerup' && eat)) setTimeout(() => { eat = false; }, 0); }, true);
  let up = false; const say = (k, d = {}) => SEAT.say('watch', { k, ...d }), typing = (e) => /^(INPUT|TEXTAREA)$/.test((e.target && e.target.tagName) || '');
  window.addEventListener('keydown', (e) => {
    if (e.repeat || e.altKey || e.ctrlKey || e.metaKey || typing(e) || (e.code !== KEYS.wheel && e.code !== KEYS.point) || actionOf(e.code) || ses.me < 0) return;
    if (e.code === KEYS.wheel) { if (view.phoneTypes && view.phoneTypes()) return; /* (he writes a message) */ e.preventDefault(); e.stopImmediatePropagation(); if (!q) { q = true; say('q', { on: 1, ...at }); tick(); } return; } if (wheelOpen()) return; const t = aimNow(); if (t < 0) return; e.preventDefault(); if (t !== ses.pointing) setPointing(t); say('point', { seat: t });
  }, true);
  window.addEventListener('wheel', (e) => { if (!up) return; e.preventDefault(); e.stopImmediatePropagation(); if (Math.abs(e.deltaY) > 2) say('turn', { by: e.deltaY > 0 ? 1 : -1 }); }, { capture: true, passive: false });
  // ---- the holograms beside those who have theirs open: the picture is the real one, as the cheat has it
  const H = new Map(), X = new THREE.Vector3(), U = new THREE.Vector3(), F = new THREE.Vector3(), P = new THREE.Vector3(), W = new THREE.Vector3(); let Look = null, list = [], was = 0;
  SEAT.on('holos', (d) => { up = !!d.up; list = d.list || []; if (list.length && !Look) { Look = {}; SEAT.holo().then((m) => { Look = m; }).catch((err) => console.warn('[cheat]', err)); } });
  const loop = (t) => { requestAnimationFrame(loop); const dt = Math.min(0.1, (t - was) / 1000); was = t; if (!Look || !Look.HoloLook || (!H.size && !list.length)) return;
    for (const q of list) if (!H.has(q.seat) && view.actors[q.seat]) { const o = new Look.HoloLook(view.scene, false), c = document.createElement('canvas'); c.width = 320; c.height = 180; const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.NoColorSpace; x.generateMipmaps = false; x.minFilter = THREE.LinearFilter; o.u.uMode.value = 0; o.u.uPic.value = x; H.set(q.seat, { o, c, x, k: 0, n: -1 }); }
    for (const [s, h] of H) {
      const q = list.find((e) => e.seat === s), a = view.actors[s]; h.k = Math.max(0, Math.min(1, h.k + (q && a ? dt / 0.24 : -dt / 0.13))); if (!a || h.k <= 0) { if (!q || !a) { h.o.dispose(); h.x.dispose(); H.delete(s); } continue; }
      if (q && q.img && q.n !== h.n) { h.n = q.n; h.c.getContext('2d').drawImage(q.img, 0, 0, 320, 180); h.x.needsUpdate = true; } h.o.u.uSig.value = q && q.img && q.n >= 0 ? 1 : 0;
      // before his face, a little to the side his left wrist is on, over the table and square to these eyes
      const hc = a.k.hc; F.set(-hc.x, 0, -hc.z).normalize(); P.copy(hc).addScaledVector(F, 0.3); P.x += F.z * 0.2; P.z -= F.x * 0.2; P.y += 0.08; W.copy(P); W.y -= 0.38; const eye = view.camera.getWorldPosition(U).sub(P).normalize(); X.set(eye.z, 0, -eye.x).normalize(); const up2 = eye.clone().cross(X).normalize(); h.o.set(P, X, up2, 0.58, W, h.k, t / 1000);
    } };
  requestAnimationFrame(loop);
  // ---- the cards. The house's page that runs this table has judged (watch/cheat.js); a round between two hands or a pause: they wait for him
  const owed = []; SEAT.on('fine', (d) => owed.push(d));
  setInterval(() => { const g = ses.g; if (ses.mode !== 'host' || !g || !owed.length || !ses.runner) { if (ses.mode !== 'host') owed.length = 0; return; } if (g.pause || g.phase !== 'play' || g.final) return; const d = owed.shift(); if (!g.seats[d.seat]) return; ses.runner.push(d.seat, { type: 'fine', n: d.wrong ? CARDS.wrong : CARDS.caught, by: d.by, ...(d.wrong ? { wrong: 1 } : {}) }, realNow(), { onRefuse: () => { d.k = (d.k || 0) + 1; if (d.k < 60) owed.push(d); } }); }, 250);
  let round = -1; setInterval(() => { const g = ses.mode === 'host' && ses.g; if (g && g.round !== round) { round = g.round; say('round', { n: round }); } }, 500);   // (a wrong finger costs once a round)
  // ---- said over the table, on every screen
  let T = 0; ses.fined = (ev) => {
    const L = (ses.snap && ses.snap.seats) || (ses.g && ses.g.seats) || [], name = (s) => (L[s] && L[s].name) || '?', me = ev.seat === ses.me; if (ev.cheat != null) { banner(me ? pickLang([`${name(ev.cheat)} te je uhvatio da varaš!`, `${name(ev.cheat)} caught you cheating!`]) : pickLang([`${name(ev.cheat)} je uhvatio: ${name(ev.seat)} vara!`, `${name(ev.cheat)} caught ${name(ev.seat)} cheating!`]), pickLang([`${ev.eaten} karata pravo u ruku`, `${ev.eaten} cards straight into the hand`])); if (me) say('caught'); }
    else banner(pickLang([`${name(ev.seat)} je pokazao na: ${name(ev.finger)}. Ništa!`, `${name(ev.seat)} pointed at ${name(ev.finger)}: nothing there`]), pickLang(['karta za pogrešan prst', 'a card for the wrong finger']));
    const mine = document.getElementById('banner').textContent; clearTimeout(T); T = setTimeout(() => { if (document.getElementById('banner').textContent === mine) hideBanner(); }, 3800);
  };
}
