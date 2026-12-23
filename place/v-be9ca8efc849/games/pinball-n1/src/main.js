// HIGH TIDE: the page. Input, the clock, the few words on the screen.
import { createSim } from './sim.js';
import { PLACES, GIFTS } from './places.js';
import { createBot } from './bot.js';
import { createView } from './view.js';
import { createAudio } from './audio.js';
import { icon } from './look.js';
const Q = new URLSearchParams(location.search), $ = (s) => document.querySelector(s), canvas = $('#game'), film = Q.has('film');
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('game-review/pinball-n1/' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('game-review/pinball-n1/' + k, JSON.stringify(v)); } catch { /* private window */ } } };
if (window.SEAT) { await window.SEAT.prepare(); await window.SEAT.rest(45); } // (inside the place it is made ready a step at a time: shared/seat.js)
const V = createView(canvas, { nobloom: Q.has('nobloom'), noaa: Q.has('noaa') }), A = createAudio(); A.set(store.get('vol', 0.8), store.get('mute', false));
const inp = { mx: 32, my: 24, left: false, right: false, rope: false, drop: false }, mouse = { x: 0, y: 0 }; let S, bot = null, state = 'title', paused = false, stats = false, shown = 0, hudKey = '', learnt = store.get('learnt', { l: 0, r: 0, m: 0 });
const opt = () => ({ place: Q.get('place') || 'pier', stage: +(Q.get('stage') || (Q.get('place') === 'sun' ? 4 : 0)), day: +(Q.get('day') || 1) });
function newSim(seed) { S = createSim(seed, opt()); S.start(); if (Q.get('gifts')) for (const g of Q.get('gifts').split(',')) S.giveGift(g); shown = 0; hudKey = ''; }
function start() { A.init(); state = 'play'; newSim(+(Q.get('seed') || Math.floor(Math.random() * 1e6) + 1)); bot = Q.has('play') ? createBot(S) : null; inp.left = inp.right = inp.rope = inp.drop = false; $('#panel').classList.add('off'); document.body.classList.add('play'); $('#hud').style.display = ''; canvas.focus(); }
const paint = (id, s = 96, bg = '#f7f2e4') => { const c = document.createElement('canvas'); c.width = c.height = s; const g = c.getContext('2d'); g.fillStyle = bg; g.beginPath(); g.roundRect(3, 3, s - 6, s - 6, s * 0.2); g.fill(); g.lineWidth = s * 0.06; g.strokeStyle = '#1d2440'; g.stroke(); const l = document.createElement('canvas'); l.width = l.height = s; icon(l.getContext('2d'), id, s / 2, s / 2, s * 0.33); g.drawImage(l, 0, 0); return c; };
const ink = 'stroke="#1d2440" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"', ballSvg = (x, y) => `<circle cx="${x}" cy="${y}" r="11" fill="#ff3b1f" ${ink}/><path d="M${x - 9} ${y}h18" stroke="#fff" stroke-width="6"/>`, key = (x, t) => `<rect x="${x}" y="92" width="34" height="34" rx="8" fill="#fff" ${ink}/><text x="${x + 17}" y="117" font-size="24" font-weight="900" text-anchor="middle" fill="#ff3b1f">${t}</text>`;
const HOW = `<div class="how"><div><svg viewBox="0 0 200 130"><path d="M38 58L88 78" stroke="#1d2440" stroke-width="22" stroke-linecap="round"/><path d="M38 58L88 78" stroke="#12a5e8" stroke-width="13" stroke-linecap="round"/><path d="M162 58L114 34" stroke="#1d2440" stroke-width="22" stroke-linecap="round"/><path d="M162 58L114 34" stroke="#ff9d1c" stroke-width="13" stroke-linecap="round"/><path d="M118 14Q110 2 96 6" fill="none" ${ink} stroke-dasharray="1 10"/>${ballSvg(122, 14)}${key(20, 'A')}${key(146, 'D')}</svg>flippers give the speed</div>
<div><svg viewBox="0 0 200 130"><path d="M100 24L48 74" stroke="#ff7a2a" stroke-width="6"/><path d="M100 24L150 66" stroke="#ff7a2a" stroke-width="6"/><circle cx="100" cy="24" r="13" fill="#fff" stroke="#1d2440" stroke-width="8"/>${ballSvg(48, 76)}<path d="M50 96Q96 122 122 62" fill="none" ${ink} stroke-dasharray="1 11"/><rect x="136" y="62" width="34" height="50" rx="16" fill="#fff" ${ink}/><path d="M136 82h34M153 62v20" ${ink} fill="none"/><path d="M139 80v-3q0-12 12-13v16z" fill="#ff3b1f"/></svg>hold: swing &nbsp; let go: fling</div>
<div><svg viewBox="0 0 200 130"><path d="M20 26v84M20 26l34-14M20 52v0" fill="none" ${ink} stroke-width="9"/><path d="M40 66Q92 0 138 52" fill="none" ${ink} stroke-dasharray="1 11"/>${ballSvg(96, 26)}<path d="M126 108V74l28-22 28 22v34z" fill="#ffd23a" ${ink}/><path d="M154 44V22M144 32l10-11 10 11" fill="none" ${ink}/><path d="M6 112q16-14 32 0t32 0 32 0 32 0 32 0 30 0" fill="none" stroke="#12a5e8" stroke-width="8" stroke-linecap="round"/></svg>do the job, fly to the next place</div></div>`;
function title() {
  state = 'title'; document.body.classList.remove('play'); $('#hud').style.display = 'none'; newSim(7); bot = createBot(S);
  const p = $('#panel'), best = store.get('best', 0); p.classList.remove('off'); p.innerHTML = `<h1>HIGH<br>TIDE</h1>${HOW}<div class="go">PLAY</div><div class="foot">${best ? 'best ' + best.toLocaleString('en') + ' &nbsp;·&nbsp; ' : ''}M mute &nbsp; − + volume &nbsp; P pause &nbsp; F frame time</div>`;
}
function over() { state = 'over'; document.body.classList.remove('play'); const best = store.get('best', 0), nb = S.score > best; if (nb) store.set('best', S.score); const p = $('#panel'); p.classList.remove('off'); p.innerHTML = `<div class="big out">${S.score.toLocaleString('en')}</div><div class="foot" style="margin:0;font-size:2.4vh">${nb ? 'your best so far' : 'best ' + best.toLocaleString('en')} &nbsp;·&nbsp; ${S.stats.places} place${S.stats.places > 1 ? 's' : ''} &nbsp;·&nbsp; longest flight ×${S.bestChain}</div><div class="trip"></div><div class="go">AGAIN</div>`; for (const [, n] of S.stats.met) p.querySelector('.trip').append(paint(n, 96, n === 'sun' ? '#ffd23a' : '#f7f2e4')); }
$('#panel').addEventListener('pointerdown', (e) => { e.stopPropagation(); if (state === 'over' && S.overT < 0.8) return; mouse.x = e.clientX; mouse.y = e.clientY; start(); });
// ---- input: raw, straight from the event ----
const KEYS = { KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', Space: 'drop' };
addEventListener('keydown', (e) => {
  if (e.repeat) return; const k = KEYS[e.code]; if (k && (state === 'play' || e.code !== 'Space')) { if (!bot) inp[k] = true; e.preventDefault(); return; }
  if (e.code === 'KeyM') { A.set(A.vol, !A.muted); store.set('mute', A.muted); toast(A.muted ? 'sound off' : 'sound on'); }
  if (e.key === '+' || e.key === '=' || e.key === '-') { A.set(A.vol + (e.key === '-' ? -0.1 : 0.1), false); store.set('vol', A.vol); toast('volume ' + Math.round(A.vol * 100)); }
  if (e.code === 'KeyF') { stats = !stats; $('#stats').style.display = stats ? 'block' : 'none'; }
  if ((e.code === 'KeyP' || e.code === 'Escape') && state === 'play') pause(!paused);
  if ((e.code === 'Space' || e.code === 'Enter') && state !== 'play' && (state !== 'over' || S.overT > 0.8)) start();
});
addEventListener('keyup', (e) => { const k = KEYS[e.code]; if (k && !bot) inp[k] = false; });
addEventListener('pointermove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; });
addEventListener('pointerdown', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; if (paused) { pause(false); return; } if (state === 'play' && !bot) { if (e.button === 2) inp.drop = true; else inp.rope = true; } });
addEventListener('pointerup', (e) => { if (bot) return; if (e.button === 2) inp.drop = false; else inp.rope = false; }); addEventListener('mousedown', (e) => { if (e.button === 2 && !bot) inp.drop = true; else if (e.button === 0 && state === 'play' && !bot && !paused) inp.rope = true; }); addEventListener('mouseup', (e) => { if (bot) return; if (e.button === 2) inp.drop = false; else inp.rope = false; }); addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('blur', () => { if (state === 'play' && !bot) pause(true); inp.left = inp.right = inp.rope = inp.drop = false; });
function pause(p) { if (paused === p) return; paused = p; A.pause(p); toast(p ? 'paused · click to go on' : '', p); }
let tt = 9, ts = false, tl = 2.3; function toast(t, stay, life = 1.5) { $('#title').innerHTML = t; tt = t ? 0 : 9; ts = !!stay; tl = life; titleStep(0); }
function titleStep(dt) { if (tt > tl && !ts) { if (tt < 90) { $('#title').style.opacity = 0; tt = 99; } return; } tt += dt; const q = $('#title'), a = Math.min(1, tt / 0.18), b = ts ? 1 : Math.min(1, Math.max(0, (tl - tt) / 0.3)); q.style.opacity = a * b; q.style.transform = `translateY(${(1 - a) * 5}vh) scale(${0.9 + 0.1 * a})`; }
// ---- words and numbers ----
const pops = Array.from({ length: 14 }, () => { const d = document.createElement('div'); d.className = 'pop out'; document.body.append(d); return { d, t: 9 }; }); let pi = 0;
function pop(txt, x, y, col = '#fff', s = 1) { const p = pops[pi++ % pops.length]; p.d.textContent = txt; p.d.style.color = col; Object.assign(p, { x, y, t: 0, s }); }
const tips = {}; for (const [k, t] of [['l', 'A'], ['r', 'D'], ['m', 'hold the mouse']]) { const d = document.createElement('div'); d.className = 'tip'; d.textContent = t; document.body.append(d); tips[k] = d; }
let got = null; const HINT = (p) => PLACES[p].hint;
function onEvent(e) {
  V.event(e, S); if (state === 'title') return; A.event(e, S);
  if (e.type === 'score' && e.what && e.what !== 'star' && (e.v >= 300 || e.m > 2)) pop((e.what === 'job' ? 'DOORS OPEN ' : '') + '+' + e.v.toLocaleString('en'), e.x, e.y + 3.6, e.m > 5 ? '#ffd23a' : '#fff', 0.8 + Math.min(0.8, e.m * 0.07));
  if (e.type === 'gift') { const g = GIFTS.find((q) => q.id === e.id); got = g; }
  if (e.type === 'leap') toast(`${e.twist ? `<small>DAY ${S.day}: ${e.twist}</small>` : ''}${e.name}<small>${HINT(S.place.name)}</small>`, false, 2.5);
  if (e.type === 'arrive' && got) { toast(`<small>${got.name}</small>${got.how ? `<small style="color:#fff">${got.how}</small>` : ''}`, false, got.id === 'drop' ? 4 : 2.6); got = null; }
  if (e.type === 'ring') pop('+2 ROPES', e.x, e.y + 3, '#ffd23a', 1.7);
  if (e.type === 'horn') pop('HIGH TIDE', S.place.flipX, 13, '#9ff0ff', 1.6);
  if (e.type === 'comet') pop('COMET', e.x, e.y + 7, '#ffb01a', 1.25);
  if (e.type === 'splash') pop(e.saved ? 'again' : 'SPLASH', S.place.flipX, 12, e.saved ? '#ffe27a' : '#fff', 1.6); if (e.type === 'skip') pop('SKIP!', e.x, 12, '#ffd23a', 1.8);
  if (!bot) { if (e.type === 'flip') { if (inp.left) learnt.l++; if (inp.right) learnt.r++; } if (e.type === 'release') { learnt.m++; store.set('learnt', learnt); } }
}
function hud(dt) {
  titleStep(dt);
  shown += (S.score - shown) * Math.min(1, dt * 12); if (S.score - shown < 1) shown = S.score; $('#score').textContent = Math.round(shown).toLocaleString('en'); const ch = $('#chain'); ch.style.opacity = S.chain > 1 ? 1 : 0; if (S.chain > 1) { ch.textContent = '×' + S.chain; ch.style.color = S.comet ? '#ff9a1a' : ''; }
  const p = S.place, key = [S.balls, p.name, p.job.have, S.gifts.length, S.stats.places, S.doorsOpen].join();
  if (key !== hudKey) { hudKey = key; $('#balls').innerHTML = '<i></i>'.repeat(Math.max(0, S.balls)); $('#job span').textContent = S.doorsOpen ? 'fly out a door · points ×2' : HINT(p.name); $('#job .pips').innerHTML = Array.from({ length: p.job.need }, (_, i) => `<i class="${i < p.job.have ? 'on' : ''}"></i>`).join(''); const g = $('#gifts'); g.innerHTML = ''; for (const id of S.gifts) g.append(paint(id, 64, '#ffd23a')); const r = $('#route'), met = S.stats.met.slice(-10); r.innerHTML = ''; met.forEach(([, n], i) => { if (i) r.append(document.createElement('b')); const c = paint(n, 64); if (i < met.length - 1) c.style.opacity = 0.6; r.append(c); }); }
  const w = innerWidth, h = innerHeight; for (const q of pops) { q.t += dt; const f = q.t; if (f >= 1) { if (q.on) { q.d.style.opacity = 0; q.on = false; } continue; } q.on = true; const [a, b] = V.toScreen(q.x, q.y + f * 3); q.d.style.opacity = f > 0.6 ? (1 - f) / 0.4 : 1; q.d.style.transform = `translate(${a * w}px,${b * h}px) translate(-50%,-50%) scale(${q.s * (f < 0.12 ? 0.6 + f * 4 : 1.05)})`; }
  const tip = (k, on, x, y) => { const d = tips[k]; d.style.opacity = on ? 1 : 0; if (on) { const [a, b] = V.toScreen(x, y); d.style.transform = `translate(${a * w}px,${b * h}px) translate(-50%,-50%)`; } }, me = state === 'play' && !bot && S.mode === 'play', f = p.flips; tip('l', me && learnt.l < 3, f[0].x + 1, f[0].y + 4.4); tip('r', me && learnt.r < 3, f[1].x - 1, f[1].y + 4.4); tips.m.textContent = S.rope ? 'let go to fling' : 'hold the mouse'; tip('m', (me || state === 'play' && !bot && S.mode === 'leap') && learnt.m < 4 && (S.rope ? S.rope.t > 0.45 : S.aim && S.hooks > 0), (S.rope?.post || S.aim)?.x || 0, ((S.rope?.post || S.aim)?.y || 0) + 3.4);
}
// ---- the clock ----
let T = 0; function tick(dt) {
  if (bot) { bot.step(dt); Object.assign(inp, bot.inp); } else { const [x, y] = V.toWorld(mouse.x / innerWidth * 2 - 1, 1 - mouse.y / innerHeight * 2); inp.mx = x; inp.my = y; }
  S.step(S.mode === 'leap' && S.leapT < 0.22 && S.old ? dt * 0.3 : dt, inp); const evs = S.events.splice(0); for (const e of evs) onEvent(e); T += dt;
  if (S.mode === 'over') { if (state === 'title') { newSim(Math.floor(T * 100) + 1); bot = createBot(S); } else if (state === 'play' && S.overT > 1.2 && !film) over(); }
}
function resize() { V.size(innerWidth, innerHeight, Math.min(devicePixelRatio || 1, 2)); } addEventListener('resize', resize); resize();
let lt = 0, n = 0; const ft = []; function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(0.1, (now - lt) / 1000 || 0.016), t0 = performance.now(); ft.push(now - lt); if (ft.length > 120) ft.shift(); lt = now;
  if (!paused) { tick(dt); V.update(S, dt, inp); if (state !== 'title') hud(dt); A.update(S, dt, state === 'play'); } V.render();
  if (stats && n++ % 20 === 0) { const a = ft.reduce((x, y) => x + y, 0) / ft.length; $('#stats').textContent = `${(1000 / a).toFixed(0)} fps   ${a.toFixed(1)} ms   worst ${Math.max(...ft).toFixed(1)}   cpu ${(performance.now() - t0).toFixed(1)} ms`; }
}
if (window.SEAT) await window.SEAT.rest(50);
title();
window.__film = { reset(seed) { state = 'play'; $('#panel').classList.add('off'); $('#hud').style.display = ''; newSim(seed); bot = createBot(S, { high: Q.has('high') ? true : undefined }); }, step(dt) { tick(dt); V.update(S, dt, inp); hud(dt); }, render() { V.render(); }, renderer: V.renderer };
window.__game = { get S() { return S; }, V, A, inp, start, get state() { return state; } };
if (Q.has('go')) start();
if (!film) { requestAnimationFrame(frame); V.warm(() => state === 'title'); }
// (the place: shared/seat.js; nothing when the game runs alone)
window.SEAT?.game({ start, score: () => (state === 'title' ? null : S.score), over: () => state === 'over', balls: () => (state === 'title' ? null : S.balls), pause });
