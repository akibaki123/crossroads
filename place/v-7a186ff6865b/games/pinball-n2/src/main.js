import { Sim, cx, cy } from './sim.js';
import { View } from './view.js';
import { Audio } from './audio.js';
import { Bot } from './bot.js';
import { KINDS } from './rooms.js';
const $ = (i) => document.getElementById(i), qs = new URLSearchParams(location.search), film = qs.has('film'), botPlay = qs.has('play') || film;
const seed0 = +(qs.get('seed') || (Date.now() % 1e6)), wave0 = +(qs.get('wave') || 0);
let sim = new Sim(seed0, { wave: wave0 }), bot = new Bot(sim, { human: true }), mode = botPlay ? 'bot' : 'title', paused = false, best = 0, warp = 0;
try { best = +localStorage.getItem('game-review/overwound/best') || 0; } catch { /* no storage */ }
const SEAT = window.SEAT || null; if (SEAT) { await SEAT.prepare(); await SEAT.rest(25); }
const view = new View($('game'), sim, { steps: !!SEAT, noBloom: qs.has('nobloom') || qs.has('lite'), lite: qs.has('lite') }), audio = new Audio(); window.G = { get sim() { return sim; }, view, audio };
if (SEAT) await SEAT.slices(view.making()); // (inside the place it is made ready a step at a time: shared/seat.js)
let rushSaid = false, mash = [], mashT = 0, flipPts = 0, aim = null, mouse = null, hint = 0, hintT = 0, seen = new Set(), tag = null, tagQ = [], shown = -1, held = [false, false];

// ---- text he can play without
const pops = Array.from({ length: 16 }, () => { const d = document.createElement('div'); d.className = 'pop'; document.body.appendChild(d); return { d, t: 9 }; }); let pi = 0;
function pop(x, y, txt, size = 1, color = '#ffe14a') { const p = pops[pi = (pi + 1) % pops.length]; p.t = 0; [p.x, p.y] = view.toScreen(x, y, 2); p.s = size; p.d.textContent = txt; p.d.style.color = color; }
function anim(el, html) { el.classList.remove('go'); el.innerHTML = html; void el.offsetWidth; el.classList.add('go'); }
const SAW = { direct: 'straight shots', bank: 'shots off your bar', chain: 'toys knocked into toys', bounce: 'shots off bumpers and walls' }, BRING = { lid: 'POT LIDS', kite: 'KITES', runner: 'SKITTERS', spread: 'THEY KEEP APART' };
function onEvent(e) {
  if (!warp) { view.handle(e); if (mode !== 'title') audio.handle(e, sim); }
  if (mode === 'title') return;
  if (e.t === 'flip' && mode === 'play') { const n = performance.now(); mash = mash.filter((t) => n - t < 1500); mash.push(n); if (mash.length > 5 && n > mashT) { mashT = n + 6000; anim($('chain'), 'OVERWOUND!<small>every flip is a hop for them</small>'); audio.handle({ t: 'unwind', x: 0 }, sim); } }
  if (e.t === 'kill' && e.pts) { flipPts = e.n === 1 ? e.pts : flipPts + e.pts; if (e.cause === 'bank') pop(e.x, e.y, 'x2  +' + e.pts, 1); else if (e.n === 1) pop(e.x, e.y, '+' + e.pts, 0.9); if (e.n > 2) anim($('chain'), `${e.n} IN ONE FLIP<small>+${flipPts.toLocaleString('en-US')}</small>`); }
  else if (e.t === 'saved') pop(e.x, e.y, '+300', 1); else if (e.t === 'stolen') pop(e.x, e.y - 1, 'BALL STOLEN', 1.5, '#ff5a4a'); else if (e.t === 'grab') pop(e.x, e.y, 'THIEF!', 0.9, '#ff7a5a');
  else if (e.t === 'clang') pop(e.x, e.y, 'BLOCKED', 0.9, '#dff2ff'); else if (e.t === 'gift') pop(cx(sim.room.nest[0]), cy(sim.room.nest[1]) + 1.5, 'NONE STOLEN: +1 BALL', 1.3); else if (e.t === 'unwind') pop(e.x * 0.85, e.y, 'UNWOUND', 1.3); else if (e.t === 'oiled') pop(sim.ball?.x || 0, 9, 'OILED: NO HOP', 1);
  else if (e.t === 'extra') pop(e.x, e.y + 1.5, '8 IN ONE FLIP: +1 BALL', 1.5);
  else if (e.t === 'strike') { if (sim.flipKills > 1) anim($('chain'), 'BONG! ' + sim.flipKills); else anim($('chain'), 'BONG!'); }
  else if (e.t === 'tick' && sim.wave >= 5 && !rushSaid) { rushSaid = true; anim($('chain'), 'RED MARK<small>on a red mark of the clock they hop twice</small>'); }
  else if (e.t === 'dent') pop(e.x, e.y, e.left + ' MORE', 1, '#ffb0a0');
  else if (e.t === 'spawn' && !seen.has(e.toy.kind)) { seen.add(e.toy.kind); if (e.toy.kind !== 'nip') tagQ.push(e.toy); }
  else if (e.t === 'wave') { audio.room = sim.room.look; if (e.first && mode !== 'title') anim($('banner'), sim.room.name + `<small>${e.theme || 'wave ' + (e.wave + 1)}</small>`); else if (e.theme) anim($('banner'), `${e.theme}<small>wave ${e.wave + 1}</small>`); else if (e.learn) anim($('banner'), `${BRING[e.learn.bring]}<small>they saw your ${SAW[e.learn.saw]}</small>`); }
  else if (e.t === 'clear') anim($('banner'), (e.share < 0.35 ? 'THEY GOT AWAY' : 'WAVE CLEAR') + `<small>+${e.bonus}</small>`);
  else if (e.t === 'won') anim($('chain'), 'YOU STOPPED THE CLOCK +50,000');
  else if (e.t === 'choice') anim($('banner'), 'SHOOT ONE<small>it stays with you</small>'); else if (e.t === 'upgrade') { anim($('banner'), e.u.name + `<small>${e.u.say}</small>`); $('ups').innerHTML = Object.keys(sim.up).map((k) => UPN[k]).join('<br>'); }
  else if (e.t === 'over') setTimeout(gameOver, 900);
}
import { UPGRADES } from './rooms.js'; const UPN = Object.fromEntries(UPGRADES.map((u) => [u.id, u.name]));
const HINTS = ['hold <b>A</b> or <b>D</b>: catch the ball on the flipper', 'let go, and flip again when the line reaches a toy', 'every flip winds them one hop, and every twelfth drops the hammer on your bar', 'a glowing ball breaks toys. A wall puts it out, <b>your bar</b> lights it again', 'the line bends off your bar: put it in the way. <b>click</b> tips it over'];
function hints(dt) {
  if (hint > 4) { $('hint').classList.remove('on'); return; } hintT += dt; const b = sim.ball; let done = false;
  if (hint === 0) done = (b && b.y < 8 && Math.hypot(b.vx, b.vy) < 4 && (sim.fl[0].down || sim.fl[1].down) && hintT > 1) || sim.total.kills > 1; else if (hint === 1) done = sim.total.kills > 0; else if (hint === 2 || hint === 3) done = hintT > 7; else done = hintT > 12 || (sim.total.byCause.bank || 0) > 1;
  if (hint === 0 && hintT > 20) done = true; if (done) { hint++; hintT = 0; } if (hint !== shown) { shown = hint; if (HINTS[hint]) $('hint').innerHTML = HINTS[hint]; } $('hint').classList.toggle('on', hint < 5);
}
function hud(dt) {
  $('score').firstChild.textContent = Math.round(sim.score).toLocaleString('en-US'); $('score').lastChild.textContent = `WAVE ${sim.wave + 1} · BEST ${Math.max(best, sim.score).toLocaleString('en-US')}`;
  const c = sim.toys.reduce((s, t) => s + t.carry, 0), key = `${sim.nest + sim.loose.length}/${c}`; if (hud.k !== key) { hud.k = key; $('lives').innerHTML = '<i></i>'.repeat(sim.nest + sim.loose.length) + '<i class="out"></i>'.repeat(c); }
  for (const p of pops) if (p.t < 1) { p.t += dt * 1.15; const k = Math.min(1, p.t * 7); p.d.style.opacity = p.t < 0.6 ? 1 : Math.max(0, (1 - p.t) / 0.4); p.d.style.transform = `translate(${p.x}px, ${p.y - p.t * innerHeight * 0.05}px) translate(-50%,-50%) scale(${p.s * (1.5 - 0.5 * k)})`; }
  if (!tag && tagQ.length) { const t = tagQ.shift(); if (sim.toys.includes(t)) { tag = { t, l: 5.5 }; $('tag').innerHTML = `${KINDS[t.kind].name}<small>${KINDS[t.kind].say}</small>`; } }
  if (tag) { tag.l -= dt; const t = tag.t, ok = tag.l > 0 && sim.toys.includes(t); if (ok) { const [x, y] = view.toScreen(t.x, t.y, 1.4), L = t.x < 0, W = innerWidth, tx = L ? W * 0.015 : W * 0.985, ty = innerHeight * 0.52, bw = $('tag').offsetWidth; $('tag').style.transform = `translate(${tx}px, ${ty}px) translate(${L ? 0 : -100}%, 0)`; const ax = L ? tx + bw : tx - bw, ay = ty + 24, dx = x - ax, dy = y - ay, l = Math.max(0, Math.hypot(dx, dy) - innerHeight * 0.045); $('lead').style.transform = `translate(${ax}px, ${ay}px) rotate(${Math.atan2(dy, dx)}rad) scaleX(${l / 100})`; } $('lead').style.opacity = ok ? 1 : 0; $('tag').style.opacity = ok ? 1 : 0; if (!ok) tag = null; }
}
// ---- hands
const keySide = (k) => ({ KeyA: 0, ArrowLeft: 0, KeyZ: 0, ShiftLeft: 0, KeyD: 1, ArrowRight: 1, KeyX: 1, KeyF: 1 }[k]);
addEventListener('keydown', (e) => {
  const s = keySide(e.code); if (s !== undefined || e.code === 'Space') e.preventDefault(); if (e.repeat) return;
  if (e.code === 'KeyM') audio.mute(); else if (e.code === 'Minus') audio.louder(-0.1); else if (e.code === 'Equal') audio.louder(0.1); else if (e.code === 'KeyG') { const q = $('stats'); q.style.display = q.style.display === 'block' ? 'none' : 'block'; }
  else if (e.code === 'KeyP' || e.code === 'Escape') { if (mode === 'play') pause(!paused); } else if (e.code === 'KeyR' && mode === 'play') start();
  if (mode === 'title' || mode === 'over') { if ((e.code === 'Space' || e.code === 'Enter') && (mode === 'title' || over.t < performance.now())) start(); return; } if (mode !== 'play') return; if (paused) { if (e.code === 'Space') pause(false); return; }
  if (s !== undefined) { held[s] = true; sim.press(s); } else if (e.code === 'Space') { sim.press(0); sim.press(1); }
});
addEventListener('keyup', (e) => { const s = keySide(e.code); if (mode !== 'play') return; if (s !== undefined) { held[s] = false; sim.release(s); } else if (e.code === 'Space') { sim.release(0); sim.release(1); } });
// the mouse is held by the table while he plays, so it can't slip off the window; where the browser won't, the plain mouse does
const locked = () => document.pointerLockElement === $('game'); 
function lock() { if (locked() || film) return; try { const p = $('game').requestPointerLock?.(); p?.catch?.(() => {}); } catch { /* not allowed here */ } }
addEventListener('pointermove', (e) => { if (locked() && mouse) { mouse[0] = Math.max(0, Math.min(innerWidth, mouse[0] + e.movementX)); mouse[1] = Math.max(0, Math.min(innerHeight, mouse[1] + e.movementY)); } else mouse = [e.clientX, e.clientY]; });
document.addEventListener('pointerlockchange', () => { if (!locked() && mode === 'play' && !paused && !sim.over) pause(true); });
addEventListener('pointerdown', (e) => { if (!locked()) mouse = [e.clientX, e.clientY]; if (mode === 'title' || (mode === 'over' && over.t < performance.now())) { start(); return; } if (mode !== 'play') return; if (paused) { pause(false); lock(); return; } if (e.button === 0) sim.turnBar(); else if (e.button === 2) sim.setHold(true); });
addEventListener('pointerup', (e) => { if (mode === 'play' && e.button === 2) sim.setHold(false); });
addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('wheel', (e) => { if (mode === 'play') sim.trimBar(e.deltaY < 0 ? 1 : -1); }, { passive: true });
addEventListener('resize', () => view.resize());
addEventListener('blur', () => { if (mode === 'play' && !paused && !sim.over) pause(true); });
function pause(p) { paused = p; audio.quiet = p; if (p) { if (locked()) document.exitPointerLock(); for (const i of [0, 1]) sim.release(i); $('panel').innerHTML = '<h1>PAUSED</h1><div class="go">CLICK TO GO ON</div><div class="foot">R starts over · M sound · - = volume · G frame time</div>'; } $('panel').classList.toggle('off', !p); document.body.classList.toggle('play', !p); }

// ---- the frame around a game
function bind(s) { sim = s; view.sim = s; for (const o of view.toys.values()) view.T.remove(o.g); view.toys.clear(); s.ev.length = 0; view.setRoom(s.room.look); audio.room = s.room.look; hud.k = null; tag = null; tagQ = []; $('ups').innerHTML = ''; }
function start() { lock(); audio.start(); audio.quiet = false; bind(new Sim((Date.now() % 1e6) + 1, { wave: wave0 })); mode = 'play'; paused = false; hint = best > 3000 ? 9 : 0; hintT = 0; shown = -1; seen = new Set(['nip']); rushSaid = false; view.intro = 1; $('panel').classList.add('off'); document.body.classList.add('play'); $('tag').style.opacity = $('lead').style.opacity = 0; $('hint').classList.remove('on'); anim($('banner'), sim.room.name + `<small>wave ${sim.wave + 1}</small>`); }
function over() { /* holds when a click may restart */ } over.t = 0;
function gameOver() { mode = 'over'; if (locked()) document.exitPointerLock(); over.t = performance.now() + 700; audio.quiet = true; const nb = sim.score > best; if (nb) { best = sim.score; try { localStorage.setItem('game-review/overwound/best', best); } catch { /* no storage */ } } document.body.classList.remove('play'); const T = sim.total; $('panel').innerHTML = `<h1>${Math.round(sim.score).toLocaleString('en-US')}</h1><p>${nb ? 'Your best yet. ' : `Best ${best.toLocaleString('en-US')}. `}Wave ${sim.wave + 1}, ${T.kills} toys broken, ${T.bestFlip} in one flip.</p><p>${T.drained} balls went down the middle, ${T.stolen} were carried off.</p><div class="go">AGAIN</div>`; $('panel').classList.remove('off'); }
function title() { $('panel').innerHTML = '<h1>OVERWOUND</h1><p>Every flip winds the thieves one hop closer to your gold balls.</p><div class="keys"><div><b>A &nbsp; D</b>flippers. Hold to catch the ball</div><div><b>MOUSE</b>your bar. It turns the ball and lights it, and thieves walk round it</div><div><b>CLICK</b>tips the bar the other way</div></div><div class="go">PLAY</div><div class="foot">P pause · M sound · - = volume · G frame time</div>'; document.body.classList.remove('play'); }

let last = 0, ft = [], cpu = 0;
function tickGame(dt) {
  if (mode !== 'play') bot.s !== sim && (bot = new Bot(sim, { human: true }));
  if (mode === 'play') { if (mouse) { const p = view.toTable(...mouse); if (p) sim.setBar(...p); } } else if (mode !== 'over') { bot.update(dt); if (sim.over && mode === 'title') bind(new Sim((Math.random() * 1e6) | 0)); }
  if (!paused) { sim.advance(dt); if (sim.state === 'play' && !sim.over) sim.plan(); } for (const e of sim.ev) onEvent(e); sim.ev.length = 0;
  let threat = 0; for (const t of sim.toys) threat += t.carry ? 1.1 : t.r < 4 ? 0.35 : 0.07; audio.heat += (Math.min(3, 0.5 + threat) - audio.heat) * Math.min(1, dt * 1.5);
  const b = sim.ball; aim = b && b.y < 9 && !sim.over ? sim.predict(b.x < 0 ? 0 : 1) : null; if (aim && Math.hypot(b.vx, b.vy) > 26) aim = null;
}
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000 || 0); last = now; const t0 = performance.now(); tickGame(dt); view.frame(paused ? 0 : dt, aim); view.render(); if (mode === 'play' && !paused) hints(dt); if (mode !== 'title') hud(dt); cpu = cpu * 0.95 + (performance.now() - t0) * 0.05;
  ft.push(dt * 1000); if (ft.length > 120) ft.shift(); if ($('stats').style.display === 'block' && (now | 0) % 6 === 0) { const a = ft.slice().sort((p, q) => p - q); $('stats').textContent = `${(1000 / (a.reduce((x, y) => x + y, 0) / a.length)).toFixed(0)} fps   worst ${a.at(-1).toFixed(1)} ms\nour work ${cpu.toFixed(2)} ms   ${view.renderer.info.render.calls} draws`; }
  requestAnimationFrame(frame);
}
if (film) {
  window.__film = { renderer: view.renderer, reset(s) { bind(new Sim(s, { wave: wave0 })); bot = new Bot(sim, { human: !qs.has('sharp') }); }, step(dt) { tickGame(dt); view.frame(dt, aim); hud(dt); }, warp(sec) { warp = 1; for (let i = 0; i < sec * 60; i++) { bot.update(1 / 60); sim.advance(1 / 60); for (const e of sim.ev) if (e.t === 'wave' && e.first) view.setRoom(sim.room.look); else if (e.t === 'choice') view.makePads(); sim.ev.length = 0; } warp = 0; }, render() { view.render(); }, get sim() { return sim; } }; $('panel').classList.add('off');
} else { if (mode === 'title') title(); else $('panel').classList.add('off'); requestAnimationFrame(frame); }
void cx; void cy;
// (the place: shared/seat.js; nothing when the game runs alone)
window.SEAT?.game({ start, score: () => (mode === 'title' ? null : sim.score), over: () => mode === 'over', pause: (p) => { if (mode !== 'play') return; pause(p); if (!p) lock(); } });
