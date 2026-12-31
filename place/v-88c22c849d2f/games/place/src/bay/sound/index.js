// The town's sound on his page: begins with his first click or key, follows his ears (frame), dies away when the page is hidden (shared/away.js; the radio plays on). What is heard is list.js, how it is mixed engine.js, his changes his.js and panel.js (key N).
// For the house: setVolume(0..1, the radio's 0..1), suspend(), resume().
import { Engine } from './engine.js';
import { SOUNDS, readyFor, RECORDED } from './list.js';
import { ROUND_HIM } from './mammoth.js';
import { make, heard, LEVEL, PEAK, SR } from './kit.js';
import { HIS, parse } from './his.js';
import { setPlayer } from '../core/sounds.js';
import { store } from '../core/line.js';
import { openPanel } from './panel.js';

const baked = parse(HIS), mine = store.get('sound', {}) || {}, change = (n) => mine[n] ?? baked[n] ?? 1, made = new Map(), asked = new Set(); let worker = null, ctx = null, eng = null, house = 1, tuner = 1, held = false, near = null, t10 = 0, wait = 6, panel = null;
export const heardLately = [];   // (the newest first: { name, times })
function ask(n) { if (RECORDED[n] || asked.has(n)) return; asked.add(n); if (worker) worker.postMessage(n); else setTimeout(() => made.set(n, make(n, SOUNDS[n])), 0); }
// the recorded voices: fetched once, mixed down, brought to their class's level (voice: also for a check that renders the hall by itself)
export const voice = (D, ac) => fetch(D.rec).then((r) => r.arrayBuffer()).then((b) => ac.decodeAudioData(b)).then((b) => { const a = b.getChannelData(0).slice(); let p = 0; for (const v of a) p = Math.max(p, Math.abs(v)); const g = Math.min(10 ** ((LEVEL[D.cls] - heard(a)) / 20), PEAK / Math.max(1e-6, p)); for (let i = 0; i < a.length; i++) a[i] *= g; return a; });
function recorded() { for (const [n, D] of Object.entries(RECORDED)) voice(D, ctx).then((a) => made.set(n, a)).catch(() => {}); }
function begin() {
  if (ctx || held || document.hidden) return; const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  try { ctx = new AC({ sampleRate: SR, latencyHint: 'interactive' }); } catch { return; }
  try { worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }); worker.onmessage = ({ data }) => made.set(data.n, data.a); worker.onerror = () => { worker = null; for (const n of asked) if (!made.has(n)) setTimeout(() => made.set(n, make(n, SOUNDS[n])), 0); }; } catch { worker = null; }
  eng = new Engine(ctx, { samples: (n) => made.get(n), ask, change, onHeard: (n) => { const i = heardLately.findIndex((h) => h.name === n), h = i >= 0 ? heardLately.splice(i, 1)[0] : { name: n, times: 0 }; h.times++; heardLately.unshift(h); if (heardLately.length > 12) heardLately.pop(); if (panel) panel.fresh = true; } }); level(); if (near) near.done = false; recorded();
}
const level = () => { if (eng) eng.volume(house * change('master')); };
const unit = (v) => Math.max(0, Math.min(1, +v || 0)); export function setVolume(v, radio = v) { house = unit(v); tuner = unit(radio); level(); }
export const loudness = () => (held ? 0 : tuner * change('master'));   // (for the town's radio, which has a way of its own to the ears: radio.js)
export function suspend() { held = true; if (ctx) { eng.hush(0.01); setTimeout(() => { if (held) ctx.suspend(); }, 40); } }
export function resume() { held = false; if (ctx) ctx.resume(); }
const running = () => ctx && !held && !(window.AWAY && window.AWAY.silent) && ctx.state === 'running';   // (hidden and gone quiet: nothing new is begun)
setPlayer((name, at, o) => { if (running()) eng.play(name, at, o); });
// every picture. w: { cam, seated, spots, busy(spot): something is being played there, hall, mammoth: where he stands }
export function frame(dt, w) {
  if (!eng || (t10 += dt) < 0.1) return; dt = t10; t10 = 0; if (!running()) return; const e = w.cam.matrixWorld.elements, E = eng.ear; Object.assign(E, { x: e[12], y: e[13], z: e[14], rx: e[0], rz: e[2], seated: w.seated, hall: w.hall, busy: w.busy }); eng.tick(); if (panel) panel.tick();
  let s = w.seated, m = 9; if (!s) for (const k in w.spots) { const q = w.spots[k].at, l = Math.hypot(q[0] - E.x, q[2] - E.z); if (l < m && readyFor(k).length) { m = l; s = k; } } if (s && (!near || near.s !== s)) near = { s }; if (near && !near.done) { near.done = true; for (const n of readyFor(near.s)) ask(n); }
  if (w.mammoth) { const l = Math.hypot(w.mammoth[0] - E.x, w.mammoth[2] - E.z); if (l > 13) wait = Math.max(wait, 2); else { for (const [n] of ROUND_HIM) ask(n); if ((wait -= dt) < 0) { wait = 8 + Math.random() * 11; let r = Math.random() * ROUND_HIM.reduce((a, q) => a + q[1], 0), n; for (const q of ROUND_HIM) if ((r -= q[1]) < 0) { n = q[0]; break; } eng.play(n, [w.mammoth[0], E.y, w.mammoth[2]], { vol: 1.3 }); } } }
}
// ---- what the panel does
export const his = { value: change, set(n, v) { mine[n] = Math.round(v * 100) / 100; if (mine[n] === (baked[n] ?? 1)) delete mine[n]; store.set('sound', mine); if (n === 'master') level(); }, all: () => ({ ...baked, ...mine }), again: (n) => { begin(); if (running()) eng.play(n, null, { again: 1 }); } };
for (const k of ['pointerdown', 'keydown']) addEventListener(k, () => { if (!ctx) begin(); else if (!held && ctx.state === 'suspended') ctx.resume(); }, { capture: true, passive: true });
document.addEventListener('visibilitychange', () => { if (document.hidden && window.AWAY) setTimeout(() => { if (eng && window.AWAY.silent) eng.hush(0.01); }, window.AWAY.left * 1000 + 200); }); addEventListener('pagehide', () => { if (eng) eng.hush(0.01); });
addEventListener('keydown', (e) => { if (e.code !== 'KeyN' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return; panel = panel ? (panel.close(), null) : openPanel({ his, heardLately }); });
export const inside = { get eng() { return eng; }, get ctx() { return ctx; }, made };   // (for tests)
