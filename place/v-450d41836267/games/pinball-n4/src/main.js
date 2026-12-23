import { Sim, H } from './sim.js';
import { Bot } from './bot.js';
import { createView, viewSteps } from './view.js';
import { createAudio } from './audio.js';
import { NAMES, MODES, stage } from './worlds.js';
import { PAL } from './look.js';

const $ = (id) => document.getElementById(id), KEY = 'game-review/pinball-n4/';
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(KEY + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch { /* private window */ } } };
const SEAT = window.SEAT || null; if (SEAT) { await SEAT.prepare(); await SEAT.rest(20); } // (inside the place it is made ready a step at a time: shared/seat.js)
const Qs = new URLSearchParams(location.search), canvas = $('game'), view = SEAT ? await SEAT.slices(viewSteps(canvas)) : createView(canvas); if (SEAT) await SEAT.rest(20);
let S, bot = null, playing = false, paused = false, audio = null, slow = 0, stats = false, film = Qs.has('film'), endT = 0;
const startStage = +(Qs.get('world') ?? 1) - 1;

let from = Math.max(0, startStage || 0);
function reset(seed, demo) { S = new Sim(seed, { stage: from }); window.__S = S; bot = demo ? new Bot(S, { plans: 2, look: 1.3, every: 1 / 40, hand: 45 }) : null; slow = 0; pops.forEach((p) => (p.t = 9)); hud(true); said.clear(); }
// --- words on screen: few, short, and none needed
const pops = Array.from({ length: 10 }, () => { const e = document.createElement('div'); e.className = 'pop'; document.body.append(e); return { e, t: 9 }; }); let pi = 0;
function pop(txt, x, y, size = 1, col = '#fff') { const p = pops[pi]; pi = (pi + 1) % pops.length; Object.assign(p, { t: 0, x, y, size }); p.e.textContent = txt; p.e.style.color = col; }
function runPops(dt) { for (const p of pops) { if (p.t > 1) { if (p.on) { p.e.style.opacity = 0; p.on = false; } continue; } p.on = true; p.t += dt * 1.1; const [x, y] = view.toScreen(p.x, p.y, 1 + p.t * 2.5), k = Math.min(1, p.t * 9); p.e.style.opacity = Math.min(1, (1 - p.t) * 3); p.e.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${p.size * (1.6 - 0.6 * k)})`; } }
let bannerT = 0; function banner(a, b, col) { const e = $('banner'); e.innerHTML = `${a}<small>${b || ''}</small>`; e.style.color = col || '#fff'; e.classList.remove('show'); void e.offsetWidth; e.classList.add('show'); bannerT = 2; }
const said = new Set(); function tip(k, html, s = 6) { if (said.has(k) || store.get('tip-' + k, 0) >= 3 || !playing) return; said.add(k); store.set('tip-' + k, store.get('tip-' + k, 0) + 1); const e = $('tip'); e.innerHTML = html; e.classList.add('on'); clearTimeout(tip.h); tip.h = setTimeout(() => e.classList.remove('on'), s * 1000); }
const hex = (c) => '#' + c.toString(16).padStart(6, '0');
const WHAT = ['', 'the walls throw you back', 'currents carry the ball', 'the walls turn', 'things fall up', 'nothing is there'];
let shown = {}; function hud(force) {
  const n = Math.round(shown.s === undefined || force ? S.score : shown.s + (S.score - shown.s) * 0.25), key = [n, S.balls, S.got, S.seeds.length, S.n, S.pins.length, S.hand.w, S.threads].join(); if (key === shown.key && !force) return; shown = { s: Math.abs(S.score - n) < 3 ? S.score : n, key };
  $('score').textContent = n.toLocaleString('en-US'); $('balls').innerHTML = '<i></i>'.repeat(Math.max(0, S.balls)); $('stars').innerHTML = S.seeds.map((q) => `<i class="${q.hp > 0 ? '' : 'on'}"></i>`).join('');
  $('worlds').innerHTML = `<b style="background:${hex((PAL[S.outer] || PAL[4]).wall)}"></b><em>▸</em><b class="o" style="background:${hex((PAL[S.hand.w] || PAL[4]).floor)}"></b>`; $('pins').innerHTML = S.st.pins ? Array.from({ length: S.st.pins }, (_, i) => `<i class="${i < S.st.pins - S.pins.length ? 'on' : ''}"></i>`).join('') : ''; $('mult').textContent = S.threads ? '×' + S.mult() : '';
}
function events() {
  for (const e of S.ev) {
    view.event(e, S); if (audio && (playing || film)) audio.play(e, S);
    if (e.type === 'pts' && e.p >= 500) pop(e.p.toLocaleString('en-US'), e.x, e.y, e.p >= 5000 ? 1.7 : 0.9, e.p >= 5000 ? '#ffe600' : '#fff');
    if (e.type === 'cross' && e.n > 1) pop('×' + (e.n + 1), e.x, e.y, 0.8 + e.n * 0.06, '#fff');
    if (e.type === 'seed') slow = Math.max(slow, 0.14);
    if (e.type === 'burst') { slow = 0.75; const m = MODES[S.mode]; e.w === 6 ? banner('EVERYWHERE', 'the window is a hole in all of them') : m ? banner(m[0], m[1]) : banner(NAMES[e.w], WHAT[e.w]); if (playing && S.n > store.get('far', 0)) store.set('far', S.n); }
    if (e.type === 'lost' && playing && S.balls > 0) tip('lost', 'Hold the window over the <b class="g">green post</b> when the ball comes down', 7);
    if (e.type === 'again') pop('AGAIN', 0, 5, 1.8, '#c6ff00');
    if (e.type === 'over' && playing) { endT = 1.6; }
  }
  S.ev.length = 0;
}
function tips() {
  if (!playing || !S.ball.live) return; const st = S.st, left = S.seeds.filter((q) => q.hp > 0);
  if (S.n === 0) { if (S.t > 1) tip('go', 'Only the world you <b>see</b> is solid. Hit the <b>stars</b>'); if (S.got >= 2 && left.some((q) => q.max > 1)) tip('cage', 'The caged star: let the ball sink in <b>first</b>, then bring the window', 8); }
  if (S.n === 1 && !S.burst) { tip('pin', '<b>Left click</b> leaves a window behind', 7); if (S.got > 0) tip('ride', 'Keep the window <b>on the ball</b> to ride the river'); }
  if (S.n === 3 && !S.burst) tip('hard', 'Steel stars need speed: the window <b>lifts</b> the ball', 7);
  if (st.any && !S.burst) tip('any', 'Build the table: <b>click</b> drops a piece, <b>wheel</b> picks the world', 8);
  if (S.heal > 0.6) tip('heal', 'A window that stands still closes. <b>Keep it moving</b>', 5);
}
function advance(dt) {
  let k = 1; if (slow > 0) { slow -= dt; k = 0.3; } if (endT > 0) { endT -= dt; k = 0.4; if (endT <= 0) end(); }
  if (bot) bot.act(dt * k); S.advance(dt * k); events(); view.frame(S, dt * k); hud(); runPops(dt); tips(); if (audio) audio.update(S, playing);
}
// --- hands
const xy = (e) => { const r = canvas.getBoundingClientRect(); const [x, y] = view.toTable(e.clientX - r.left, e.clientY - r.top); S.aim(x, y); };
addEventListener('pointermove', (e) => { if (playing && !paused) xy(e); });
addEventListener('pointerdown', (e) => { if (e.target.closest?.('#panel')) return; if (!playing || paused) { if (paused) pause(false); return; } xy(e); S.step(); if (e.button === 0) S.click(); if (e.button === 2) S.clearPins(); });
addEventListener('contextmenu', (e) => e.preventDefault());
let wheelT = 0; addEventListener('wheel', (e) => { if (playing && e.timeStamp - wheelT > 90) { wheelT = e.timeStamp; S.cycle(Math.sign(e.deltaY)); } }, { passive: true });
const L = ['KeyA', 'ArrowLeft', 'KeyZ', 'ShiftLeft'], RR = ['KeyD', 'ArrowRight', 'Slash', 'ShiftRight'];
addEventListener('keydown', (e) => { if (e.repeat) return; if (L.includes(e.code) && playing) S.key(0, true); if (RR.includes(e.code) && playing) S.key(1, true);
  if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); if (!playing) start(); else if (paused) pause(false); else S.click(); } if (e.code === 'KeyW' && playing) S.cycle(1); if (e.code === 'KeyS' && playing) S.clearPins();
  if (e.code === 'KeyM' && audio) { audio.toggleMute(); vol(); } if (e.code === 'KeyN' && audio) audio.toggleMusic(); if ((e.code === 'Minus' || e.code === 'Equal' || e.code === 'NumpadAdd' || e.code === 'NumpadSubtract') && audio) { audio.setVol(audio.vol + (e.code.includes('A') || e.code === 'Equal' ? 0.1 : -0.1)); store.set('vol', audio.vol); vol(); }
  if (e.code === 'KeyF') { stats = !stats; $('stats').style.display = stats ? 'block' : 'none'; } if ((e.code === 'KeyP' || e.code === 'Escape') && playing) pause(!paused); if (e.code === 'KeyR' && playing) start(); });
addEventListener('keyup', (e) => { if (L.includes(e.code)) S.key(0, false); if (RR.includes(e.code)) S.key(1, false); });
addEventListener('blur', () => { if (playing) { S.key(0, false); S.key(1, false); if (!film) pause(true); } });
function vol() { pop(audio.muted ? 'sound off' : 'volume ' + Math.round(audio.vol * 100), 0, 10, 1); }
function pause(p) { paused = p; $('pause').classList.toggle('on', p); if (audio) p ? audio.ctx.suspend() : audio.ctx.resume(); }
function start() { if (!audio) { try { audio = createAudio(); audio.setVol(store.get('vol', 0.8)); } catch { audio = null; } } audio?.resume(); pause(false); playing = true; endT = 0; $('panel').classList.add('off'); document.body.classList.add('play'); reset((Math.random() * 1e6) | 0, false); }
function end() { playing = false; document.body.classList.remove('play'); const best = store.get('best', 0), rec = S.score > best; if (rec) store.set('best', S.score); $('title').textContent = rec ? 'NEW BEST' : 'OUT'; $('sub').innerHTML = `<b>${S.score.toLocaleString('en-US')}</b><br>world ${S.n + 1} · ${S.seedsGot} stars · best chain ×${S.best}${rec ? '' : ' · best ' + best.toLocaleString('en-US')}`; $('go').textContent = 'AGAIN'; picker(); $('panel').classList.remove('off'); $('tip').classList.remove('on'); const keep = S; setTimeout(() => { if (S === keep && !playing) reset(7, true); }, 9000); }
$('go').addEventListener('click', start);
// worlds he has reached can be started from
function picker() { const far = Math.min(12, store.get('far', 0)), e = $('from'); e.innerHTML = ''; if (!far) return; for (let i = 0; i <= far; i++) { const b = document.createElement('button'), o = stage(i).outer; b.style.background = o === 6 ? 'conic-gradient(' + [0, 1, 2, 3, 4].map((k) => `${hex(PAL[k].wall)} ${k * 72}deg ${k * 72 + 72}deg`).join(',') + ')' : hex(PAL[o].wall); b.textContent = i + 1; b.className = i === from ? 'on' : ''; b.addEventListener('click', () => { from = i; picker(); reset(7, true); }); e.append(b); } }

function size() { view.resize(innerWidth, innerHeight, film ? 1 : Math.min(2, devicePixelRatio || 1)); } addEventListener('resize', size); size();
let lastT = 0, ft = 0, cpu = 0;
function loop(now) { if (film) return; requestAnimationFrame(loop); const dt = Math.min(0.05, (now - lastT) / 1000 || 0.016); lastT = now; const a = performance.now(); if (!paused) advance(dt); view.render(); const c = performance.now() - a; ft += (dt * 1000 - ft) * 0.05; cpu += (c - cpu) * 0.05; if (stats && Math.random() < 0.1) { const i = view.info().render; $('stats').textContent = `${ft.toFixed(1)} ms a frame (${Math.round(1000 / ft)} fps) · ${cpu.toFixed(1)} ms CPU · ${i.calls} draws · ${(i.triangles / 1000) | 0}k triangles`; } }
picker(); reset(7, true); if (film) { $('panel').classList.add('off'); document.body.classList.add('play'); }
requestAnimationFrame(loop);
window.__film = { reset: (seed) => { film = true; $('panel').classList.add('off'); document.body.classList.add('play'); reset(seed, true); }, step: (dt) => advance(dt), render: () => view.render(), renderer: view.renderer, get S() { return S; }, get bot() { return bot; }, setBot(b) { bot = b; }, view };
// (the place: shared/seat.js; nothing when the game runs alone)
window.SEAT?.game({ start, score: () => (!playing && $('title').textContent === 'ELSEWHERE' ? null : S.score), over: () => !playing, balls: () => (playing ? S.balls : null), pause: (p) => { if (playing) pause(p); } });
