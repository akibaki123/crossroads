// The page: the hand and the keys go straight into the sim, the sim into the picture.
import { createSim, reachOf } from './sim.js';
import { createView } from './view.js';
import { createBot } from './bot.js';
import { createAudio } from './audio.js';
import { drawPattern } from './ground.js';
import { KINDS, LANDS, LAWS, short, LAST_DAY, PAIRS, nameOf, pairsOf, pairName } from './data.js';
const Q = new URLSearchParams(location.search), $ = (i) => document.getElementById(i), canvas = $('game');
const film = Q.has('film'), auto = Q.has('play') || film, KEY = 'game-review/pinball-n3/';
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(KEY + k)) ?? d; } catch { return d; } }, store = (k, v) => { try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch {} };
const SEAT = window.SEAT || null; if (SEAT) { await SEAT.prepare(); await SEAT.rest(50); } // (inside the place it is made ready a step at a time: shared/seat.js)
const view = createView(canvas, { film, small: Q.has('small'), nobloom: Q.has('nobloom') }), audio = createAudio();
let sim, bot = null, mode = 'title', best = load('best', { day: 0, score: 0 }), mx = innerWidth * 0.55, my = innerHeight / 2, paused = false, bannerT = 0, chainT = 0, showStats = false, overT = 0, runs = load('runs', 0), found = load('found', {});
const seedOf = () => Q.has('seed') ? +Q.get('seed') : (Date.now() ^ (Math.random() * 1e9)) & 0x7fffffff;
const glove = (shut) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='44' height='48' viewBox='0 0 44 48'><g stroke='#24103f' stroke-width='3' stroke-linejoin='round' fill='#fff'>${shut ? "<path d='M9 22c0-7 5-8 7-6 0-5 7-6 8-1 1-4 7-4 8 1 2-2 6 0 6 5v9c0 8-6 12-14 12S9 38 9 30z'/><path d='M16 17v7M24 16v7M32 18v6' fill='none'/>" : "<path d='M6 6c0-5 7-5 8 0l3 14c1-4 7-4 8 0 1-3 7-2 7 2 2-2 7-1 7 4v8c0 8-6 12-13 12-8 0-11-4-14-9L4 28c-2-4 3-7 6-3l1 2z'/><path d='M17 20l1 6M25 20v6M32 22v5' fill='none'/>"}<path d='M12 41h23v5H12z' fill='#ff5a3c'/></g></svg>`)}") ${shut ? '22 26' : '8 4'}, pointer`;
const OPEN = glove(false), SHUT = glove(true); let curNow = '';
const cursor = (c) => { if (c !== curNow) { canvas.style.cursor = c; curNow = c; } };

function banner(a, b = '', T = 1.5) { const e = $('banner'); e.innerHTML = a + (b ? `<small>${b}</small>` : ''); e.style.setProperty('--T', T + 's'); e.className = 'hud'; void e.offsetWidth; e.className = `hud show ${sim.phase === 'start' ? 'mid' : view.sunY(sim.power / sim.cap) > 0.5 ? 'low' : ''}`; }
function start(seed, withBot, lessons) { sim = createSim(seed, { lessons }); if (Q.has('day') && mode !== 'title') sim.jump(Math.max(2, Math.min(10, +Q.get('day')))); bot = withBot ? createBot(sim, 'good', seed + 50) : null; view.reset(sim); $('choice').className = ''; $('laws').textContent = ''; overT = 0; window.__sim = sim; window.__view = view; }
function title(ahead) { mode = 'title'; start(seedOf(), true, false); if (!ahead) for (let i = 0; i < 60 * 22; i++) { bot.step(1 / 60); sim.step(1 / 60); } sim.events.length = 0; view.reset(sim); panel(`<h1>NOON<br>OR NEVER</h1><p>The sun is sinking. Hits push it up.</p><p>Build the machine while you play on it.</p><div class="go">CLICK TO START</div><p class="k"><kbd>A</kbd> <kbd>D</kbd> flippers &nbsp; mouse: your hand on the machine</p><p class="k" style="opacity:.75"><kbd>M</kbd> sound &nbsp;<kbd>&minus;</kbd><kbd>+</kbd> volume &nbsp;<kbd>Esc</kbd> pause &nbsp;<kbd>F</kbd> frame time${best.day ? `</p><p class="k">best: day ${best.day}, ${short(best.score)} &nbsp; fusions found: ${Object.keys(found).length} of ${PAIRS}` : ''}</p>`); }
function panel(h) { const p = $('panel'); p.innerHTML = h; p.className = h ? '' : 'off'; }
function play() { audio.init(); mode = 'play'; panel(''); start(seedOf(), Q.has('play'), true); if (sim.phase === 'start') banner('PICK A PART', 'drag it from the belt onto the table', 2.6); else dayLine(); runs++; store('runs', runs); canvas.focus(); }

// ---- events out of the sim
const note = (t) => { const e = $('note'); e.textContent = t; e.classList.remove('show'); void e.offsetWidth; e.classList.add('show'); };
const LINES = { 2: ['DAY 2', 'a sunbeam walks the table: parts in it pay x3'], 3: ['DAY 3', 'the moon passes: parts in its shadow sleep. drag them out'], 4: ['DAY 4', 'the belt brings bells, and parts already fused'], 5: ['DAY 5', 'meteors: move your part away, then break the rock'], 6: ['DAY 6', 'a forge: its neighbour grows stronger with every hit'], 7: ['DAY 7', 'the magpie wants your best part. click it'], 8: ['DAY 8', 'meteors come twice as often. the belt brings crowns'], 9: ['DAY 9', 'two moons, one after the other'], 10: ['THE LAST DAY', 'eclipse: only the sunbeam pays, x6'] };
function handle(e) {
  if (e.n) e.f = e.n / sim.cap; view.ev(e, sim); if (mode !== 'title') audio.ev(e); if (mode === 'title') return;
  if (e.type === 'rush') banner('NOON!', 'the ball is on fire and cannot fall: hit everything', 2.2); if (e.type === 'fuse') { const fresh = pairsOf(e.p.traits).filter((q) => !found[q]); for (const q of fresh) found[q] = 1; if (fresh.length) { store('found', found); note(`${e.name}: fusion ${Object.keys(found).length} of ${PAIRS} found`); } }
  if (e.type === 'noon') {  setTimeout(() => { if (sim.phase !== 'choice' && sim.day === e.day) dayLine(); }, 1100); }
  if (e.type === 'choice') setTimeout(openChoice, film ? 0 : 350);
  if (e.type === 'lost') note(e.free ? 'your hand was full: the ball comes back free' : `ball lost: -${short(e.cost)} light`);
  if (e.type === 'dusk') banner('SUNSET', 'seven seconds: hit anything, or throw a part into the sun', 2.4); if (e.type === 'saved') banner('STILL UP!', '', 1);
  if (e.type === 'full') banner('NO ROOM', 'drop it on another part to fuse them', 1.2); if (e.type === 'poor') banner('TOO DEAR', 'the sun is too low', 0.9);
  if (e.type === 'over') { overT = 0.01; } if (e.type === 'win') finish(true); if (e.type === 'stolen') banner('THIEF!', 'click the bird', 1.2);
}
const dayLine = () => { const l = LINES[sim.day] || ['DAY ' + sim.day, '']; banner(l[0], l[1], 2.4); };
function finish(won) {
  const s = sim, nb = s.score > best.score; if (nb && !bot) { best = { day: s.day, score: s.score }; store('best', best); } mode = 'over'; const m = Math.floor(s.t / 60), sec = String(Math.floor(s.t % 60)).padStart(2, '0');
  const pf = Object.keys(found).length; const tops = s.parts.slice().sort((a, b) => Object.keys(b.traits).length - Object.keys(a.traits).length).slice(0, 3).map((p) => nameOf(p.traits)).join(', ');
  panel(`<h1>${won ? 'HIGH<br>NOON' : 'SUNSET'}</h1><p>${won ? 'Ten days. The sun stays up.' : `Day ${s.day} was the last one.`}</p><p style="font-size:5vh;color:#ffe14a">${short(s.score)}${nb ? ' &nbsp;your best' : ''}</p><p class="k">${m}:${sec} &nbsp; longest chain ${s.chainBest} &nbsp; balls lost ${s.lost} &nbsp; clicks in time ${s.fires}</p><p class="k">${tops ? 'best parts: ' + tops : ''} &nbsp; fusions found ${pf} of ${PAIRS}</p><div class="go">${won ? 'KEEP GOING' : 'AGAIN'}</div>${won ? '<p class="k"><kbd>R</kbd> new machine</p>' : ''}`);
}
// ---- noon's choice: two lands or three laws, on cards you click; the ball hangs in the air behind them
function icon(what, o) { const c = document.createElement('canvas'); c.width = 300; c.height = 190; const g = c.getContext('2d'); if (what === 'land') { drawPattern(g, o, 0, 0, 300, 190, 26); } else lawArt(g, o); return c; }
function lawArt(g, o) {
  const H = [...o].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) >>> 0; g.fillStyle = ['#2f7bff', '#ff5a3c', '#2fae72', '#8a3dff', '#e98a12', '#d8407c'][H % 6]; g.fillRect(0, 0, 300, 190); g.fillStyle = 'rgba(255,255,255,.12)'; for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(150, 95); g.arc(150, 95, 260, i * 0.524, i * 0.524 + 0.262); g.fill(); }
  const dot = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }, ring = (x, y, r, c, w = 9) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); }, W = '#fff6dc', Y = '#ffe14a', K = '#24103f'; const sun = (x, y, r) => { g.fillStyle = Y; for (let i = 0; i < 10; i++) { g.save(); g.translate(x, y); g.rotate(i * 0.628); g.fillRect(-5, r + 5, 10, 16); g.restore(); } dot(x, y, r, Y); }; const line = (a, b, c, d, col, w = 10) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); };
  ({ hand() { ring(150, 110, 38, W); ring(150, 110, 68, W, 7); ring(150, 110, 96, W, 5); dot(150, 52, 22, Y); }, chain() { for (let i = 0; i < 4; i++) ring(75 + i * 50, 95, 28, i % 2 ? Y : W, 11); }, beams() { for (const x of [95, 205]) { g.fillStyle = 'rgba(255,225,74,.55)'; g.beginPath(); g.moveTo(x - 14, 0); g.lineTo(x + 14, 0); g.lineTo(x + 48, 140); g.lineTo(x - 48, 140); g.fill(); g.save(); g.translate(x, 142); g.scale(1, 0.4); dot(0, 0, 48, Y); g.restore(); } }, clock() { dot(150, 95, 66, W); line(150, 95, 150, 48, K); line(150, 95, 186, 95, K); g.fillStyle = K; }, storm() { for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 14 + i * 6; dot(150 + Math.cos(a) * r, 95 + Math.sin(a) * r * 0.75, 10, i % 3 ? Y : W); } }, lean() { for (let i = 0; i < 6; i++) { const x = 90 + (i % 3) * 60, y = 65 + Math.floor(i / 3) * 62; i === 1 ? dot(x, y, 24, Y) : ring(x, y, 20, W, 6); } }, crowd() { for (let i = 0; i < 12; i++) dot(75 + (i % 4) * 50, 45 + Math.floor(i / 4) * 50, 21, i % 2 ? Y : W); }, burn() { sun(205, 80, 38); dot(80, 130, 24, W); line(108, 116, 146, 98, W); }, night() { sun(150, 170, 40); g.fillStyle = K; g.fillRect(0, 150, 300, 40); for (let i = 0; i < 9; i++) dot(20 + i * 33, 25 + (i * 37) % 60, 4, W); }, high() { sun(150, 70, 42); line(40, 172, 260, 172, W, 8); }, heavy() { dot(150, 100, 58, K); dot(130, 80, 14, W); line(70, 170, 230, 170, W); }, giant() { dot(92, 130, 20, W); dot(140, 130, 20, W); dot(218, 95, 58, Y); } })[o]();
}
function openChoice() {
  const c = sim.choice; if (!c) return; const el = $('choice'); el.innerHTML = `<h2>${c.what === 'land' ? 'BOLT ON NEW GROUND' : 'BEND A RULE'}</h2>`; c.opts.forEach((o, i) => { const d = c.what === 'land' ? LANDS[o] : LAWS[o], k = document.createElement('div'); k.className = 'card'; k.style.animationDelay = i * 0.07 + 's'; k.append(icon(c.what, o)); const b = document.createElement('b'), s = document.createElement('span'); b.textContent = d.name; s.textContent = d.tip; k.append(b, s); k.onpointerdown = (e) => { e.stopPropagation(); if (!bot) pickCard(i); }; el.append(k); }); el.className = 'on';
}
function pickCard(i) { if (sim.choose(i)) { $('choice').className = ''; setTimeout(dayLine, 700); $('laws').innerHTML = Object.keys(sim.laws).map((l) => LAWS[l].name).join('<br>'); canvas.focus(); } }
view.onThump = () => audio.ev({ type: 'thump' });

// ---- the hand
const ui = {}; const live = () => mode === 'play' && !paused && !bot;
function point(e) { mx = e.clientX; my = e.clientY; if (live()) { const [x, y] = view.toTable(mx, my); sim.move(x, y); } }
addEventListener('pointermove', (e) => { const l = e.getCoalescedEvents ? e.getCoalescedEvents() : []; for (const q of l) point(q); point(e); });
canvas.addEventListener('pointerdown', (e) => {
  point(e); canvas.setPointerCapture?.(e.pointerId); if (paused) return pause(false); if (!live() || sim.phase === 'choice') return;
  const [x, y] = view.toTable(mx, my); const o = view.offerAt(sim, x, y); if (o >= 0) { sim.move(x, y); sim.grab(o); return; } if (view.overBelt(sim, x) || view.overSun(mx) && !sim.inside(x, y)) return; sim.press(x, y, e.button === 2);
});
addEventListener('pointerup', (e) => { point(e); if (!live()) return; const [x] = view.toTable(mx, my); sim.release(view.overSun(mx) && !sim.inside(...view.toTable(mx, my)) ? 'sun' : view.overBelt(sim, x) ? 'belt' : ''); });
addEventListener('contextmenu', (e) => e.preventDefault());
$('panel').addEventListener('pointerdown', () => { if (mode === 'title') play(); else if (mode === 'over') { if (sim.phase === 'win') { sim.goOn(); mode = 'play'; panel(''); } else play(); } });
const L = new Set(['KeyA', 'ArrowLeft', 'ShiftLeft', 'KeyQ']), R = new Set(['KeyD', 'ArrowRight', 'ShiftRight', 'KeyE']), down = new Set();
function pause(p) { if (mode !== 'play') return; paused = p; audio.suspend(p); panel(p ? '<h1 style="font-size:9vh">PAUSED</h1><div class="go">CLICK TO GO ON</div>' : ''); $('panel').onclick = p ? () => pause(false) : null; }
addEventListener('keydown', (e) => {
  if (L.has(e.code) || R.has(e.code)) { e.preventDefault(); if (!down.has(e.code)) { down.add(e.code); if (live()) { audio.ev({ type: 'flip' }); } } keys(); return; } if (e.repeat) return;
  if (e.code === 'KeyM') audio.mute(); if (e.key === '+' || e.key === '=') audio.volume(0.1); if (e.key === '-') audio.volume(-0.1); if (e.code === 'KeyF') { showStats = !showStats; $('stats').style.display = showStats ? 'block' : 'none'; }
  if (e.code === 'Escape' || e.code === 'KeyP') pause(!paused); if (e.code === 'KeyR' && mode !== 'title') { paused = false; play(); } if ((e.code === 'Space' || e.code === 'Enter') && (mode === 'title' || mode === 'over')) { e.preventDefault(); $('panel').dispatchEvent(new Event('pointerdown')); }
  if (sim.phase === 'choice' && live() && /^Digit[123]$/.test(e.code) && sim.choice.t > 0.4) pickCard(+e.code.slice(5) - 1); vol();
});
addEventListener('keyup', (e) => { down.delete(e.code); keys(); }); const keys = () => { if (!live()) return; sim.left = [...down].some((k) => L.has(k)); sim.right = [...down].some((k) => R.has(k)); };
addEventListener('blur', () => { down.clear(); if (mode === 'play' && !film && !bot) pause(true); }); addEventListener('resize', () => view.resize());
const vol = () => { $('vol').textContent = audio.muted ? 'sound off' : `volume ${Math.round(audio.vol * 10)}`; $('vol').style.opacity = 1; setTimeout(() => { $('vol').style.opacity = 0; }, 1500); };

// ---- text: little of it, near what it is about
const set = (id, v) => { const e = $(id); if (e._v !== v) { e._v = v; e.innerHTML = v; } };
function hud(dt) {
  const s = sim, on = mode !== 'title'; $('day').style.display = $('sunN').style.display = on ? '' : 'none'; if (!on) { $('chain').className = 'hud'; $('tip').style.display = $('lesson').style.display = 'none'; return; }
  const full = s.parts.length, max = s.D().sockets; set('day', `DAY ${s.phase === 'win' ? LAST_DAY : s.day}<small>${full} of ${max} parts</small>`); const sy = view.sunY(s.power / s.cap); $('sunN').style.top = (1 - Math.max(0.045, sy)) * 100 + 'vh'; $('sunN').style.color = s.D().eclipse || s.power / s.cap < 0.3 ? '#ffe0b0' : '#5a1a08'; set('sunN', `${short(s.power)}<small>of ${short(s.cap)}</small>`);
  chainT -= dt; const c = $('chain'); if (s.chain.length >= 2 && s.ball) { chainT = 0.5; const [x, y] = view.toScreen(s.ball.x, s.ball.y + 2.6); c.style.left = x + 'px'; c.style.top = Math.max(innerHeight * 0.06, y) + 'px'; set('chain', `x${s.chainMul().toFixed(1)}<small>chain ${s.chain.length}</small>`); c.className = 'hud on'; } else if (chainT <= 0) c.className = 'hud';
  // what's under the hand
  const h = s.hand, it = h.part || h.offer; ui.hover = -1; ui.part = null; ui.ghost = undefined; ui.toSun = false; const [x, y] = [h.x, h.y]; let tip = '';
  if (it) { ui.toSun = view.overSun(mx) && !s.inside(x, y); if (h.offer && !it.free) ui.ghost = Math.max(0, (s.power - s.price(it)) / s.cap); if (h.part && ui.toSun) { ui.ghost = Math.min(1, s.power / s.cap + s.burnWorth(it)); tip = `<b>BURN IT</b>+${short(s.cap * s.burnWorth(it))} light`; } else if (!ui.toSun) { const f = s.fuseTarget(x, y, it); if (f) { const ks = [...new Set([...Object.keys(f.traits), ...Object.keys(it.traits)])], one = ks.length === 1; tip = `<b>FUSE</b>${one ? 'a stronger ' + KINDS[ks[0]].name : ks.map((k) => KINDS[k].name).join(' + ')}${pairsOf(Object.fromEntries(ks.map((k) => [k, 1]))).some((q) => !found[q]) ? '<br>not found yet: ???' : ''}`; }; } }
  else if (s.phase === 'play' || s.phase === 'start') { const o = view.offerAt(s, x, y); if (o >= 0) { ui.hover = o; const q = s.offers[o]; tip = Object.keys(q.traits).map((k) => `<b>${KINDS[k].name}</b>${KINDS[k].tip}`).join('<br>'); if (!q.free) ui.ghost = Math.max(0, (s.power - s.price(q)) / s.cap); } else ui.part = s.partAt(x, y); }
  const T = $('tip'); if (tip && !bot) { T.style.display = 'block'; set('tip', tip); const flip = mx < innerWidth * 0.3; T.style.transform = flip ? 'translate(0,-50%)' : 'translate(-100%,-50%)'; T.style.left = mx + (flip ? 40 : -34) + 'px'; T.style.top = Math.min(innerHeight * 0.92, Math.max(innerHeight * 0.08, my)) + 'px'; } else T.style.display = 'none';
  cursor(it ? SHUT : OPEN);
  const LS = s.lesson, le = $('lesson'); if (LS) { const [lx, ly] = view.toScreen(LS.x, LS.y); le.style.display = 'block'; le.style.left = Math.min(innerWidth * 0.8, Math.max(innerWidth * 0.34, lx)) + 'px'; const above = LS.kind === 'fire' && s.ball && s.ball.y < LS.y; le.style.top = (above ? Math.max(innerHeight * 0.02, ly - innerHeight * 0.19) : Math.min(innerHeight * 0.86, ly + innerHeight * 0.06)) + 'px'; set('lesson', { knock: 'CLICK UNDER THE BALL<small>your hand knocks it back up</small>', fire: 'CLICK THE PART<small>as the ball meets it: pays double, kicks harder</small>', fuse: 'DRAG THE TWIN FROM THE BELT ONTO THIS ONE<small>they fuse into something stronger</small>', burn: 'DRAG A PART INTO THE SUN<small>it burns, and the sun climbs</small>' }[LS.kind]); } else le.style.display = 'none';
}
function advance(dt) {
  if (bot) { bot.step(dt); if ($('choice').className && sim.phase !== 'choice') { $('choice').className = ''; $('laws').innerHTML = Object.keys(sim.laws).map((l) => LAWS[l].name).join('<br>'); } } sim.step(dt); for (const e of sim.events) handle(e); sim.events.length = 0;
  Object.assign(audio.state, { sun: sim.power / sim.cap, day: sim.day, phase: mode === 'play' ? sim.phase : mode === 'over' ? 'over' : 'title', slow: sim.slow, dusk: sim.dusk, chain: sim.chain.length, rush: sim.rush > 0 });
}
let last = 0, ft = 0, cpu = 0, worst = 0, stT = 0;
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; const t0 = performance.now(); ft += (dt * 1000 - ft) * 0.05; worst = Math.max(worst * 0.99, dt * 1000);
  if (!paused) { advance(dt); if (overT > 0) { overT += dt; if (overT > 1.4 && mode === 'play') finish(false); } if (mode === 'title' && (sim.phase === 'over' || sim.day > 3)) title(); if (mode === 'play' && bot && Q.has('play') && sim.phase === 'win') sim.goOn(); }
  hud(dt); ui.show = mode === 'play' && !bot; view.draw(sim, paused ? 0 : dt, ui); view.render(); audio.music(); cpu += (performance.now() - t0 - cpu) * 0.05;
  if (showStats && (stT += dt) > 0.25) { stT = 0; const r = view.renderer.info.render; $('stats').textContent = `${(1000 / ft).toFixed(0)} fps  frame ${ft.toFixed(1)} ms  worst ${worst.toFixed(1)}  script ${cpu.toFixed(1)} ms`; }
}
view.resize();
if (film) { mode = 'play'; panel(''); mode = 'play'; window.__film = { renderer: view.renderer, get sim() { return sim; }, reset(seed) { start(+seed || 1, true, Q.has('lessons')); mode = 'play'; panel(''); view.resize(); }, step(dt) { advance(dt); hud(dt); view.draw(sim, dt, ui); }, skip(dt) { bot.step(dt); sim.step(dt); sim.events.length = 0; $('choice').className = ''; $('laws').innerHTML = Object.keys(sim.laws).map((l) => LAWS[l].name).join('<br>'); }, render() { view.render(); } }; window.__film.reset(Q.get('seed') || 1); }
else { if (Q.has('play')) play(); else if (SEAT) { await SEAT.rest(40); title(true); for (let k = 0; k < 44; k++) { await SEAT.rest(6); for (let i = 0; i < 30; i++) { bot.step(1 / 60); sim.step(1 / 60); } } sim.events.length = 0; view.reset(sim); } else title(); requestAnimationFrame(frame); }
// (the place: shared/seat.js; nothing when the game runs alone)
window.SEAT?.game({ start: play, score: () => (mode === 'title' ? null : sim.score), over: () => mode === 'over', pause });
