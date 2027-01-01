// VOJVODA, the page: the map, his hand on it, the table and the line to the others. Rules: engine.js. Bots: bots.js. The table and who sits at it: net/session.js. Opened from the house: seat-play.js.
//   ?join=<id> sits down at a friend's table · ?net=bc tabs of one browser (tests) · ?seed=<n> the same dice · ?bots a whole game of bots to look at · ?fast quicker bots
import { boardSteps } from './view/board.js';
import { createOver } from './view/over.js';
import { createShow } from './view/show.js';
import { createHud } from './hud.js';
import { createSound } from './sound.js';
import { createHost, createGuest } from './net/session.js';
import { peerTransport, bcTransport, inHouse } from '../../mau-mau/src/net/transports.js';
import { MAPS } from './maps/index.js';
import { near, reach, landsOf, topo, regionOf } from './engine.js';
import { odds } from './bots.js';
import { t, pick, setLang, lang } from './i18n.js';
import { FEEL } from './feel.js';

const P = new URLSearchParams(location.search), $ = (id) => document.getElementById(id), KEY = 'game-review/vojvoda/', get = (k) => { try { return localStorage.getItem(KEY + k); } catch { return null; } }, put = (k, v) => { try { localStorage.setItem(KEY + k, v); } catch { /* this visit */ } };
const SEAT = window.SEAT || null, rest = (ms) => (SEAT ? SEAT.rest(ms) : null), rid = (n = 12) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join('');
const now = () => performance.now() / 1000; let houseLang = null; if (SEAT) try { houseLang = (JSON.parse(localStorage.getItem('game-review/place/me') || '{}') || {}).lang; } catch { /* its own */ }
setLang(P.get('lang') || get('lang') || houseLang || 'sr');

// ---- the picture
const canvas = $('game'), over = $('over'), m = MAPS.world, steps = boardSteps(canvas, m); let step; await rest(40); while (!(step = steps.next()).done) await rest(step.value);
const B = step.value, O = createOver(over, B), snd = createSound(), N = m.lands.length;
const resize = () => { const w = innerWidth, h = innerHeight; if (!w || !h) return; const u = parseFloat(getComputedStyle(document.body).fontSize); B.view.pad = [u * 4.6, S && S.win ? $('panel').offsetWidth + 14 : 14, u * 4.6, 14]; B.resize(w, h); O.resize(w, h); steer(); };
let S = null, T = null, last = 0;                    // S: the state as I may see it; T: my table { want, lobby, host?, guest? }

// ---- his hand on the map
const ui = { sel: -1, to: -1, n: 0, put: -1, hover: -1, region: -1, x: 0, y: 0 };
const mine = () => !!S && !S.lobby && S.phase !== 'over' && S.turn === S.you, foes = (i) => near(S, i).filter((j) => S.owner[j] !== S.you), H = createHud({
  next: () => next(), step: (d) => stepBy(d), send: (k) => { H.send = k; H.bar(); tip(); }, trade: (c) => T.want({ type: 'trade', cards: c }), region: (r) => { ui.region = r; steer(); }, lobby: (q) => T.lobby(q), pace: () => { opt.pace = opt.pace ? 0 : 1; put('pace', opt.pace); setPace(); draw(); }, invite: () => invite(), name: (v) => { put('name', v); if (T.host) { T.host.rename(v); keep(); } }, menu: () => menu(), lang: () => { setLang(lang() === 'en' ? 'sr' : 'en'); put('lang', lang()); H.words(); draw(); O.wake(); }, sound: () => H.sound(snd.toggle()), film: () => film(),
});
const opt = { pace: P.has('fast') ? 1 : Number(get('pace')) || 0, link: 'yes', said: '' }, setPace = () => { const k = P.has('fast') ? 6 : opt.pace ? 2.2 : 1; if (T && T.host) T.host.speed = k; show.pace = opt.pace || P.has('fast') ? (P.has('fast') ? 4 : 1.7) : 1; };
// what stands out on the map now, the line of help, the little + and −
function steer() {
  if (!S || S.lobby) { B.mark({}); O.targets = null; O.sel = -1; H.stepper(null); return; } const my = mine(), held = new Set(); topo(S.map).regs.forEach((r, k) => { if (regionOf(S, k) >= 0) for (const i of r.lands) held.add(i); });
  if (!my) { ui.sel = ui.to = ui.put = -1; } if (ui.sel >= 0 && (S.owner[ui.sel] !== S.you || (S.troops[ui.sel] < 2 && S.pool <= 0))) ui.sel = -1; let targets = null, bright = null, hint = '', st = null; H.moving = false;
  if (my && S.phase === 'place' && S.pool > 0) { hint = t('tiePlace'); bright = new Set(landsOf(S, S.you)); }
  else if (my && S.phase === 'place') { hint = t(ui.sel < 0 ? 'tieAttack' : 'tieTo'); if (ui.sel >= 0) { targets = new Set(foes(ui.sel)); bright = new Set(); } }
  else if (my) { hint = t(ui.sel < 0 ? 'tieMove' : 'tieMoveTo'); if (ui.sel >= 0) { const r = reach(S, ui.sel); if (ui.to >= 0 && !r.has(ui.to)) ui.to = -1; targets = ui.to >= 0 ? new Set([ui.to]) : r; bright = new Set(); H.moving = ui.to >= 0; } }
  if (ui.region >= 0) { bright = new Set(topo(S.map).regs[ui.region].lands); targets = null; }
  const under = (i) => { const [x, y] = B.screen(i); return { x, y: y + O.badge() + 12 }; };
  if (my && S.phase === 'place' && ui.put >= 0 && S.put[ui.put]) st = { ...under(ui.put), n: S.put[ui.put] }; else if (my && S.fresh && !show.busy && S.troops[S.fresh.from] + S.troops[S.fresh.to] > 2) st = { ...under(S.fresh.to), n: S.troops[S.fresh.to] }; else if (my && S.phase === 'move' && ui.to >= 0) st = { ...under(ui.to), n: ui.n, ok: true };
  B.mark({ up: ui.sel, targets, bright, held }); O.targets = targets; O.sel = ui.sel; O.hover = ui.hover; O.wake(); H.stepper(st); H.bar(hint); tip();
}
function tip() { // under the pointer: which land, whose, and before an attack how it would end
  const i = ui.hover; if (i < 0 || !S || S.lobby || drag) { H.tip(''); canvas.style.cursor = ''; return; } const o = S.owner[i], l = m.lands[i], reg = m.regions.find((r) => r.id === l.reg), aim = mine() && S.phase === 'place' && !S.pool && ui.sel >= 0 && o !== S.you && near(S, ui.sel).includes(i); let s = '';
  if (aim && H.send !== 'one') { const a = S.troops[ui.sel] - 1, p = Math.max(1, Math.min(99, Math.round(100 * odds(H.send === 'half' ? Math.ceil(a / 2) : a, S.troops[i])[0]))); s = `<span class="p" style="color:${p >= 65 ? '#9fe08a' : p >= 45 ? '#ffd76a' : '#ff8f73'}">${p}%</span> ${t('chance')}<br>`; }
  H.tip(`${s}${H.sign(o)} ${H.esc(pick(l.name))} · ${o >= 0 ? H.esc(S.seats[o].name) : t('nobody')}<small>${pick(reg.name)} +${reg.bonus}</small>`, ui.x, ui.y); canvas.style.cursor = aim || (mine() && (o === S.you || (O.targets && O.targets.has(i)))) ? 'pointer' : '';
}
function click(i) {
  if (!mine()) return; if (i < 0) { ui.sel = ui.to = -1; steer(); return; } const own = S.owner[i] === S.you;
  if (S.phase === 'place' && S.pool > 0) { if (own) { ui.put = i; ui.sel = i; T.want({ type: 'put', land: i, n: (S.put[i] || 0) + S.pool }); } else hop(i); return; }
  if (S.phase === 'place') { if (own) { ui.sel = ui.sel === i ? -1 : i; if (S.put[i]) ui.put = i; if (S.troops[i] < 2) { ui.sel = -1; H.tip(t('few'), ui.x, ui.y); } steer(); return; } if (ui.sel < 0) { hop(i); return; } if (!near(S, ui.sel).includes(i)) { H.tip(t('far'), ui.x, ui.y); return; } ui.put = -1; T.want({ type: 'attack', from: ui.sel, to: i, send: H.send }); return; }
  if (!own) { hop(i); return; } if (ui.sel < 0 || (!reach(S, ui.sel).has(i) && S.troops[i] > 1)) { ui.sel = S.troops[i] > 1 && reach(S, i).size ? i : -1; ui.to = -1; } else if (i === ui.sel) { ui.sel = ui.to = -1; } else if (i === ui.to) { next(); return; } else if (reach(S, ui.sel).has(i)) { ui.to = i; ui.n = S.troops[ui.sel] - 1; } steer();
}
const hop = (i) => { O.popped(i); };                 // (nothing to do there: it only nods)
function stepBy(d) { if (!mine()) return; if (S.phase === 'move') { ui.n = Math.max(1, Math.min(S.troops[ui.sel] - 1, ui.n + d)); steer(); return; } if (ui.put >= 0 && S.put[ui.put]) { const n = S.put[ui.put] + d; if (n >= 1 && (d < 0 || S.pool > 0)) T.want({ type: 'put', land: ui.put, n }); return; } if (S.fresh) T.want({ type: 'shift', n: S.troops[S.fresh.to] + d }); }
function next() { if (!mine()) return; if (S.pool > 0) { H.banner(String(S.pool), t('tiePlace'), S.you, 1); return; } if (S.phase === 'move' && ui.sel >= 0 && ui.to >= 0) { const q = { type: 'move', from: ui.sel, to: ui.to, n: ui.n }; ui.sel = ui.to = -1; T.want(q); return; } ui.sel = ui.to = ui.put = -1; T.want({ type: 'next' }); }
let drag = null, moved = false; const at = (e) => { ui.x = e.clientX; ui.y = e.clientY; };
canvas.addEventListener('pointerdown', (e) => { at(e); drag = null; moved = false; if (e.button === 0 || e.button === 2 || e.button === 1) drag0 = { x: e.clientX, y: e.clientY, b: e.button }; canvas.setPointerCapture(e.pointerId); }); let drag0 = null;
canvas.addEventListener('pointermove', (e) => { if (drag0 && !drag && Math.hypot(e.clientX - drag0.x, e.clientY - drag0.y) > 7) { drag = drag0; moved = true; H.tip(''); } if (drag) { B.pan(e.clientX - ui.x, e.clientY - ui.y); at(e); steer(); return; } at(e); const i = B.hit(ui.x, ui.y, O.badge() + 7); if (i !== ui.hover) { ui.hover = i; O.hover = i; O.wake(); } tip(); });
canvas.addEventListener('pointerup', (e) => { const d = drag0; drag0 = drag = null; if (!d || moved) return; at(e); if (d.b === 0) click(B.hit(ui.x, ui.y, O.badge() + 7)); else if (d.b === 2) { ui.sel = ui.to = -1; steer(); } }); canvas.addEventListener('pointerleave', () => { ui.hover = O.hover = -1; O.wake(); H.tip(''); }); canvas.addEventListener('contextmenu', (e) => e.preventDefault()); canvas.addEventListener('dblclick', (e) => { if (B.hit(e.clientX, e.clientY) < 0) B.home(); });
addEventListener('wheel', (e) => { if (e.target !== canvas) return; B.zoom(e.deltaY < 0 ? 1.18 : 1 / 1.18, e.clientX, e.clientY); }, { passive: true });
addEventListener('keydown', (e) => { if (e.target.tagName === 'INPUT' || e.ctrlKey || e.metaKey || e.altKey) return; if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); if (!e.repeat && S && !S.lobby) next(); } else if (e.code === 'Escape') { ui.sel = ui.to = -1; steer(); } else if (/^Digit[123]$/.test(e.code)) { H.send = ['all', 'half', 'one'][e.code.slice(5) - 1]; H.bar(); tip(); } else if (e.code === 'KeyC') { const b = $('trade'); if (b) b.click(); } else if (e.code === 'Equal' || e.code === 'NumpadAdd') stepBy(1); else if (e.code === 'Minus' || e.code === 'NumpadSubtract') stepBy(-1); });

// ---- what happened, in words and sounds beside the picture
const nm = (s) => (S && S.seats && S.seats[s] ? S.seats[s].name : ''), land = (i) => H.esc(pick(m.lands[i].name));
const show = createShow(B, O, { snd: (n, k) => snd.play(n, k),
  onEvent(e) {
    if (e.e === 'turn') { if (S.you === e.seat && S.turn === e.seat) { H.banner(t('yours'), '', e.seat, 1.3); snd.play('turn'); } } else if (e.e === 'fight') H.feed(`${H.sign(e.seat)} ${land(e.to)} ${e.def >= 0 ? H.sign(e.def) : ''} <em>−${e.la}</em> / −${e.ld} ${e.won ? '⚑' : '✕'}`);
    else if (e.e === 'trade') { H.feed(`${H.sign(e.seat)} ${t('traded', { a: H.esc(nm(e.seat)), n: e.n })}`); snd.play('trade'); } else if (e.e === 'card' && e.seat === S.you) snd.play('card'); else if (e.e === 'extra') H.banner('☮', t('extra'), -1, 3.4); else if (e.e === 'late') H.feed(`${H.sign(e.seat)} ${t('late', { a: H.esc(nm(e.seat)) })}`);
    else if (e.e === 'down') H.banner(t('down', { a: nm(e.by), b: nm(e.seat) }), e.out ? t('out', { b: nm(e.seat) }) : '', e.by, 2); else if (e.e === 'rise') H.banner(t('rise', { a: nm(e.seat) }), '', e.seat, 2.2); else if (e.e === 'left' || e.e === 'back') H.feed(`${H.sign(e.seat)} ${t(e.e, { a: H.esc(nm(e.seat)) })}`); },
  onShown(e) { if (e.e === 'fight' && mine() && e.seat === S.you && S.phase === 'place' && !S.pool && (ui.sel === e.from || ui.sel < 0)) ui.sel = e.won && S.owner[e.to] === S.you && S.troops[e.to] > 1 && foes(e.to).length ? e.to : S.owner[e.from] === S.you && S.troops[e.from] > 1 && foes(e.from).length ? e.from : -1; if (e.e === 'win') { snd.play('win'); end(); } if (!show.busy || e.e === 'fight') steer(); },
});
let filming = 0, ended = false;
function end() { if (!S || !S.win) return; ended = true; H.end(S); resize(); film(); }
async function film() { // THE WHOLE WAR AGAIN on the map, in ten seconds, turn by turn; under it how the lands went from hand to hand
  const g = ++filming, F = S.film, s = S, own = (f) => [...f].map((c) => (c === '.' ? -1 : Number(c))), dt = Math.max(0.05, Math.min(0.3, 10 / F.length)); show.skip(); B.mark({ held: new Set() }); B.set(own(F[0]), Array(N).fill(0));
  for (let k = 0; k < F.length; k++) { if (g !== filming || S !== s && !(S && S.win)) return; const a = own(F[k]); for (let i = 0; i < N; i++) if (a[i] !== B.S.owner[i]) { const q = near(S, i).filter((j) => a[j] === a[i])[0]; B.take(i, a[i], q != null ? m.lands[q].at.map((v, j) => (v + m.lands[i].at[j]) / 2) : m.lands[i].at, 0.3); } O.wake(); H.war(s, k); await show.wait(dt); } if (g === filming && S && S.win) { B.set(S.owner, S.troops); O.wake(); H.war(S); }
}
// ---- a state came: from my own table or over the line
function came(s, events = []) {
  const was = S; S = s; if (S.lobby) { if (was && !was.lobby) { filming++; show.skip(); B.set(Array(N).fill(-1), Array(N).fill(0)); ended = false; } draw(); steer(); if (was && !was.lobby) resize(); return; }
  if (!was || was.lobby || events.some((e) => e.e === 'begin')) { filming++; ended = false; show.skip(); H.noPanel(); ui.sel = ui.to = ui.put = -1; S = s; B.home(); $('hud').classList.remove('off'); H.show(S); resize(); O.wake(); }
  H.show(S); show.push(S, events); if (S.turn !== (was && was.turn) || !mine()) ui.put = -1; if (S.phase === 'over' && !ended && !show.busy) end(); steer();
}
const demo = () => { const o = Array.from({ length: N }, (_, i) => { let k = 0; for (const c of m.lands[i].reg) k = (k * 31 + c.charCodeAt(0)) >>> 0; return m.regions.findIndex((r) => r.id === m.lands[i].reg) % 6; }); B.set(o, Array(N).fill(0)); };
function draw() { if (!S) return; if (S.lobby) { $('hud').classList.add('off'); demo(); H.lobby(S, { pace: T.guest ? null : opt.pace, link: SEAT || T.guest ? '' : opt.link, said: opt.said, fixed: !!SEAT || !!T.guest }); } else { H.show(S); if (S.win && ended) H.end(S), H.war(S); steer(); } }

// ---- tables: mine, or a friend's
const net = () => (P.get('net') === 'bc' ? bcTransport({ delayMs: Number(P.get('delay')) || 0 }) : inHouse(peerTransport({ sig: Number(P.get('sig')) || 0 })));
const KEEP = 'vojvodaTable'; let keepT = 0; const keep = () => { if (!T || !T.host || SEAT) return; clearTimeout(keepT); keepT = setTimeout(() => { try { history.replaceState({ ...(history.state || {}), [KEEP]: { at: Date.now(), id: T.id || null, ...T.saved } }, ''); } catch { /* no refresh then */ } }, 120); };
function hostTable({ saved = null, name, onSave = null } = {}) {
  const K = { host: null, id: null, saved: null }; T = K; const h = createHost({ now, name: name || get('name') || (lang() === 'en' ? 'You' : 'Ti'), saved, onState: (s, e) => { if (T === K) came(s, e); }, onSave: (o) => { K.saved = JSON.parse(JSON.stringify(o)); if (onSave) onSave(K.saved, K.id); else keep(); } });
  if (P.has('seed')) h.seed = Number(P.get('seed')) | 0; K.host = h; K.want = (q) => { const r = h.want(h.me, q); if (!r.ok && r.why !== 'none') steer(); }; K.lobby = (q) => h.lobby(q); K.close = () => { h.close(); if (K.door) K.door.close(); };
  K.open = async (id) => { for (let k = 0; k < 8; k++) try { K.door = await net().host({ id: id || 'vojvoda-' + rid(), onLink: (l) => h.addLink(l) }); K.id = K.door.id; keep(); return K.id; } catch (err) { if (!id || k === 7) throw err; await show.wait(1.5); } };   // (the same name again after a refresh: the way in takes a moment to be free)
  setPace(); h.tell(); return K;
}
async function joinTable(id, { name, chair = -1, onLive = null, onLost = null } = {}) { // a line that breaks is made again for a minute: whoever runs the table may only be refreshing
  let tok = null; const tk = KEY + 'tok/' + id; try { tok = sessionStorage.getItem(tk); if (!tok) sessionStorage.setItem(tk, (tok = rid(16))); } catch { tok = rid(16); } const K = { guest: null, id, want() {}, lobby() {}, close() { K.dead = true; if (K.guest) K.guest.leave(); } }; T = K; let since = now(), first = true; H.note(t('joining'));
  while (!K.dead && now() - since < (first ? 40 : 60)) {
    try { const link = await net().join(id); if (K.dead) { link.close(); return; } const why = await new Promise((done) => { K.guest = createGuest({ link, name: name || get('name') || (lang() === 'en' ? 'Friend' : 'Drug'), tok, chair, onState: (s, e) => { if (K.dead) return; since = now(); if (onLive) onLive(); first = false; H.note(''); came(s, e); }, onEnd: done }); K.want = K.guest.want; K.lobby = K.guest.lobby; }); if (K.dead) return; if (why !== 'line') { H.note(t(why === 'full' || why === 'version' ? why : 'over')); if (onLost) onLost(why); return; } since = now(); H.note(t('hostgone')); if (onLost) onLost('line'); } catch (err) { if (/webrtc|browser/.test(err.message)) break; }
    await show.wait(1.2);
  }
  if (!K.dead) { H.note(t('nojoin')); if (onLost) onLost('gone'); }
}
async function invite() { if (!T.host || opt.link === 'open') return; if (!T.id) { opt.link = 'open'; draw(); try { await T.open(); } catch { opt.link = ''; opt.said = ''; draw(); H.banner(t('nolink'), '', -1, 3); return; } opt.link = 'yes'; } const u = new URL(location.href); u.search = ''; u.searchParams.set('join', T.id); for (const k of ['net', 'sig']) if (P.has(k)) u.searchParams.set(k, P.get(k)); try { await navigator.clipboard.writeText(u.href); opt.said = 'copied'; } catch { opt.said = u.href; } draw(); }
function menu() { if (SEAT) { SEAT.up(); return; } if (T && T.guest) { T.close(); location.href = location.pathname; return; } if (T && T.host) { T.close(); T = null; S = null; filming++; show.skip(); $('hud').classList.add('off'); H.noPanel(); hostTable(); resize(); } }

// ---- the clocks: the table's own (a worker's, so a page behind another window goes on) and the picture's
let ticked = now(); const tick = () => { const n = now(), dt = n - ticked; ticked = n; if (T && T.host) T.host.tick(); else if (T && T.guest) T.guest.tick(dt); H.tick(); }; addEventListener('pagehide', () => { if (T && T.host) T.host.gone(); else if (T && T.guest) T.guest.leave(); }); try { const w = new Worker(URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 50)'], { type: 'text/javascript' }))); w.onmessage = tick; } catch { setInterval(tick, 50); }
const frame = (ms) => { const dt = Math.min(0.1, Math.max(0.001, (ms - last) / 1000)); last = ms; const v = B.view, z = v.z + v.x + v.y; const drawn = B.frame(dt); if (v.z + v.x + v.y !== z) steer(); O.frame(dt, drawn); requestAnimationFrame(frame); }; addEventListener('resize', resize); H.words(); H.sound(snd.on); resize(); requestAnimationFrame(frame);
window.VOJ = { get S() { return S; }, get T() { return T; }, B, O, ui, show, H };   // (tests)

if (SEAT) { const { seatPlay } = await import('./seat-play.js'); await seatPlay({ SEAT, H, hostTable, joinTable, get T() { return T; }, set T(v) { T = v; }, get S() { return S; }, forget() { S = null; filming++; show.skip(); H.noPanel(); H.note(''); $('hud').classList.add('off'); }, resize, show, B, O }); }
else if (P.get('join')) joinTable(P.get('join'));
else { let saved = null; try { const q = history.state && history.state[KEEP]; if (q && Date.now() - q.at < 6 * 3600e3 && (performance.getEntriesByType('navigation')[0] || {}).type === 'reload') saved = q; } catch { /* none */ } hostTable({ saved: saved && saved.seats ? saved : null }); if (saved && saved.id) T.open(saved.id).catch(() => {}); if (P.has('bots')) { T.host.lobby({ k: 'start' }); T.host.getUp(true); T.host.seats[0].here = false; T.host.watch = true; } }
void FEEL;
