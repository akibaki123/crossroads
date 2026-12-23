// Page: the loop, the mouse and keys, the few words on screen.
import { createSim, YARD } from './sim.js';
import { createBot } from './bot.js';
import { createView } from './view.js';
import { createAudio } from './audio.js';
const $ = (id) => document.getElementById(id), Q = new URLSearchParams(location.search), film = Q.has('film');
const KEY = 'game-review/pinball-opus56/', load = (k, d) => { try { return JSON.parse(localStorage.getItem(KEY + k)) ?? d; } catch { return d; } }, save = (k, v) => { try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch {} };
const SEAT = window.SEAT || null; if (SEAT) { await SEAT.prepare(); await SEAT.rest(40); } // (inside the place it is made ready a step at a time: shared/seat.js)
const canvas = $('game'), S = createSim(); if (SEAT) await SEAT.rest(80); const view = createView(canvas, { film, low: Q.has('low'), pr: Q.has('pr') ? +Q.get('pr') : film ? 1 : 0 }), sound = createAudio();
const inp = { x: 800, y: 1110, l: false, r: false }; let bot = null, mode = 'title', paused = false, mx = innerWidth / 2, my = innerHeight * 0.8, best = load('best', { score: 0, outs: 0 }), sens = load('sens', 1), now = 0;
const newSeed = () => Q.has('seed') ? +Q.get('seed') : (Math.random() * 1e6) | 0;
function begin(seed, withBot, there = false) { S.start(seed); if (!there) view.reset(seed); bot = withBot ? createBot(S, { seed, posErr: 8, timeErr: 0.008, batch: film ? 60 : 6 }) : null; $('tr').innerHTML = ''; hud(true); }

// ---------- words ----------
let shown = {};
function hud(force) {
  if (force) shown = {};
  if (shown.s !== S.score) { shown.s = S.score; $('score').textContent = S.score.toLocaleString('en-US'); }
  if (shown.b !== S.balls) { shown.b = S.balls; [...$('balls').children].forEach((e, i) => e.classList.toggle('gone', i >= S.balls)); }
  const k = S.outs + '/' + S.shots; if (shown.k !== k) { shown.k = k; $('tr').innerHTML = `<b>${S.shots}</b>${S.shots === 1 ? 'shot' : 'shots'}`; }
}
function big(t, sub = '', c = '#fff', high = false) { const e = $('big'); e.classList.toggle('high', high); e.innerHTML = t + (sub ? `<small>${sub}</small>` : ''); e.style.color = c; e.classList.remove('go'); void e.offsetWidth; e.classList.add('go'); }
const pops = Array.from({ length: 12 }, () => { const e = document.createElement('div'); e.className = 'pop'; document.body.append(e); return e; }); let pn = 0;
function pop(x, y, h, t, c, s) { const [px, py] = view.toScreen(x, y, h), e = pops[pn = (pn + 1) % pops.length]; e.textContent = t; e.style.cssText = `left:${px}px;top:${py}px;color:${c};font-size:${s}vh`; e.classList.remove('go'); void e.offsetWidth; e.classList.add('go'); }
const COL = ['#ffd21f', '#ffab4a', '#ff7d9c', '#c9a8ff', '#8fecff'];
function events() {
  for (const e of S.events) {
    view.event(e, S); sound.event(e, S);
    if (mode === 'title') continue;
    if (e.type === 'tip' && e.n > 1) pop(e.x, e.y, [1.2, 1.9, 3, 4.2, 5.4][e.p.c], e.n, COL[e.p.c], 2.6 + e.p.c * 0.9 + Math.min(3, e.n * 0.2));
    if (e.type === 'chainEnd' && e.n >= 6) big(`${e.n} in a row`, '+' + e.pts.toLocaleString('en-US'), COL[e.top], true);
    if (e.type === 'out') big('OUT!', `in ${e.shots} ${e.shots === 1 ? 'shot' : 'shots'}`, '#fff', true);
    if (e.type === 'over') over();
  }
  S.events.length = 0;
}
const IC = {
  mouse: '<svg viewBox="0 0 90 60"><path d="M6 30h18M66 30h18M6 30l7-6M6 30l7 6M84 30l-7-6M84 30l-7 6" stroke="#ff2f63" stroke-width="5" fill="none" stroke-linecap="round"/><rect x="31" y="6" width="28" height="48" rx="14" fill="#2a2146"/><rect x="43" y="13" width="4" height="11" rx="2" fill="#fff"/></svg>',
  keys: '<svg viewBox="0 0 120 60"><rect x="4" y="22" width="30" height="30" rx="6" fill="#2a2146"/><rect x="86" y="22" width="30" height="30" rx="6" fill="#2a2146"/><text x="19" y="44" font-size="20" fill="#fff" text-anchor="middle" font-family="Arial Black">A</text><text x="101" y="44" font-size="20" fill="#fff" text-anchor="middle" font-family="Arial Black">D</text><path d="M40 24l17 12M80 24l-17 12" stroke="#ff2f3f" stroke-width="9" stroke-linecap="round"/></svg>',
  chain: '<svg viewBox="0 0 130 60"><g fill="#ffd21f"><rect x="6" y="38" width="6" height="16" transform="rotate(38 12 54)"/></g><rect x="30" y="28" width="9" height="26" fill="#ff8416" transform="rotate(24 39 54)"/><rect x="58" y="16" width="13" height="38" fill="#ff2f63" transform="rotate(12 71 54)"/><rect x="94" y="2" width="20" height="52" fill="#7a3cff"/></svg>',
};
function title() { mode = 'title'; document.body.classList.remove('play'); $('panel').className = ''; $('tl').style.opacity = $('tr').style.opacity = 0;
  $('panel').innerHTML = `<h1>KNOCK-ON</h1><p>Small things knock over bigger things. Break the glass. Get out.</p><div id="keys"><div>${IC.mouse}carries the flippers</div><div>${IC.keys}flip, hold to catch</div><div>${IC.chain}each fall takes one size up</div></div><span id="go">CLICK TO PLAY</span><div id="foot">${best.score ? `best ${best.score.toLocaleString('en-US')} · ` : ''}P pause · M sound · − + volume · [ ] mouse speed · F frame rate</div>`; }
function over() { mode = 'over'; const rec = S.score > best.score; if (rec) { best = { score: S.score, outs: S.outs }; if (!bot) save('best', best); } setTimeout(() => { if (mode !== 'over') return; document.exitPointerLock?.(); document.body.classList.remove('play'); $('panel').className = '';
  $('panel').innerHTML = `<h1>${S.score.toLocaleString('en-US')}</h1><p>${rec ? 'your best yet · ' : `best ${best.score.toLocaleString('en-US')} · `}out ${S.outs} ${S.outs === 1 ? 'time' : 'times'} · longest run ${S.best}</p><p style="margin-top:4vh"><span id="go">AGAIN</span></p>`; }, 900); }
function play() { mode = 'play'; paused = false; $('panel').className = 'off'; $('tl').style.opacity = $('tr').style.opacity = 1; document.body.classList.add('play'); begin(newSeed(), Q.has('play')); sound.start(); lock(); }
const lock = () => { try { const p = canvas.requestPointerLock?.(); p?.catch?.(() => {}); } catch {} };

// ---------- mouse and keys ----------
const locked = () => document.pointerLockElement === canvas;
addEventListener('pointermove', (e) => { if (locked()) { mx += e.movementX * sens; my += e.movementY * sens; } else { mx = e.clientX; my = e.clientY; } });
addEventListener('pointerdown', (e) => { if (mode === 'title') play(); else if (mode === 'over') { if ($('panel').className === '') play(); } else { if (paused) pause(false); if (!locked()) { mx = e.clientX; my = e.clientY; lock(); } if (e.button === 0) kb.ml = true; if (e.button === 2) kb.mr = true; } });
addEventListener('pointerup', (e) => { if (e.button === 0) kb.ml = false; if (e.button === 2) kb.mr = false; }); addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('pointerlockchange', () => { if (!locked() && mode === 'play' && !bot && had) pause(true); had = locked(); }); let had = false;
const kb = {}; const LK = ['KeyA', 'ArrowLeft', 'ShiftLeft'], RK = ['KeyD', 'ArrowRight', 'ShiftRight'];
addEventListener('keydown', (e) => { if (e.repeat) return; kb[e.code] = true;
  if (e.code === 'KeyM') { sound.mute(); } else if (e.code === 'Minus' || e.code === 'NumpadSubtract') sound.volume(-0.1); else if (e.code === 'Equal' || e.code === 'NumpadAdd') sound.volume(0.1);
  else if (e.code === 'KeyF') { stats = !stats; $('stats').style.display = stats ? 'block' : 'none'; } else if (e.code === 'KeyP' && mode === 'play') pause(!paused);
  else if (e.code === 'BracketLeft' || e.code === 'BracketRight') { sens = Math.max(0.3, Math.min(3, sens * (e.code === 'BracketLeft' ? 1 / 1.1 : 1.1))); save('sens', sens); big('', `mouse speed ${sens.toFixed(2)}`); }
  else if ((e.code === 'Enter' || e.code === 'Space') && (mode === 'title' || (mode === 'over' && $('panel').className === ''))) play();
  if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault(); });
addEventListener('keyup', (e) => { kb[e.code] = false; }); addEventListener('blur', () => { for (const k in kb) kb[k] = false; if (mode === 'play' && !film && !bot) pause(true); });
function pause(on) { if (mode !== 'play' || on === paused) return; paused = on; sound.pause?.(on); $('panel').className = on ? '' : 'off'; document.body.classList.toggle('play', !on); if (on) $('panel').innerHTML = '<h1>PAUSED</h1><p style="margin-top:4vh"><span id="go">CARRY ON</span></p>'; else lock(); }

// ---------- the loop ----------
let was = [false, false], last = 0, stats = false, ft = [], cpu = [];
function tick(dt) {
  now += dt;
  if (!paused) {
    if (bot) { const o = bot.step(dt); inp.x = o.x; inp.y = o.y; inp.l = o.l; inp.r = o.r; } else {
      mx = Math.max(0, Math.min(innerWidth, mx)); my = Math.max(0, Math.min(innerHeight, my)); const p = view.toTable(mx, my); if (p) { inp.x = p[0]; inp.y = p[1]; }
      inp.l = LK.some((k) => kb[k]) || !!kb.ml; inp.r = RK.some((k) => kb[k]) || !!kb.mr; }
    if (mode === 'play') { if ((inp.l && !was[0]) || (inp.r && !was[1])) sound.flip(); else if ((!inp.l && was[0]) || (!inp.r && was[1])) sound.unflip(); } was = [inp.l, inp.r];
    S.step(dt, inp); if (bot && mode === 'title' && (S.state === 'over' || S.outs > 1)) begin(newSeed(), true); events(); hud(); }
  view.frame(S, paused ? 0 : dt, now); sound.frame(S, dt);
  const f = $('flash'); if (view.flash > 0) { view.flash = Math.max(0, view.flash - dt * 3.2); f.style.opacity = view.flash * 0.3; }
}
function loop(t) { requestAnimationFrame(loop); const dt = Math.min(0.05, (t - last) / 1000 || 0.007); last = t; const c0 = performance.now(); tick(dt); view.render(); cpu.push(performance.now() - c0); ft.push(dt * 1000); if (ft.length > 120) { ft.shift(); cpu.shift(); }
  if (stats && !(ft.n = ((ft.n || 0) + 1) % 20)) { const a = ft.reduce((x, y) => x + y, 0) / ft.length, w = Math.max(...ft), c = cpu.reduce((x, y) => x + y, 0) / cpu.length; $('stats').textContent = `${(1000 / a).toFixed(0)} fps  ${a.toFixed(1)} ms  worst ${w.toFixed(1)} ms\nour work ${c.toFixed(2)} ms  draws ${view.ren.info.render.calls}`; } }
addEventListener('resize', () => view.size(innerWidth, innerHeight)); view.size(innerWidth, innerHeight);
window.__game = { S, view, inp, sound, get bot() { return bot; }, tick, play };
if (film) { mode = 'play'; $('panel').className = 'off'; begin(newSeed(), true); }
else { const sd = newSeed(); if (SEAT) { S.start(sd); await SEAT.slices(view.resetting(sd)); } begin(sd, true, !!SEAT); if (Q.has('play')) play(); else title(); requestAnimationFrame(loop); }
window.__film = { reset(seed) { let q = seed * 7919 + 1; Math.random = () => (q = q * 16807 % 2147483647) / 2147483647; /* film mode only: the same rubble every time */ mode = 'play'; $('panel').className = 'off'; now = 0; begin(seed, true); }, step: tick, render: () => view.render(), renderer: view.ren };
// (the place: shared/seat.js; nothing when the game runs alone)
window.SEAT?.game({ start: play, score: () => (mode === 'title' ? null : S.score), over: () => mode === 'over', balls: () => (mode === 'play' ? S.balls : null), pause });
