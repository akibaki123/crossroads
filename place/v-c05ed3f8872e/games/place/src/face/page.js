// THE FACE EDITOR'S PAGE (face.html): one big live head one pulls into shape. The record (record.js) is the only thing it changes; live.js draws it.
// ?film: no start card, nothing moves by itself, __face steps it (test/face-page.mjs). ?stats: milliseconds.
import * as THREE from 'three';
import { SHAPE, CHOICE, MARK, START, clean, random, same } from './record.js';
import { use, idOf, forget, SKIN, HAIR, EYES } from './draw.js';
import { Live } from './live.js';
import { partAt, waysOf, onScreen, solve, held, middle, WHEEL } from './pull.js';
import { t, nameOf, lang, setLang } from './words.js';
import { Walker } from '../people/walker.js';
import { useKit } from '../../../mau-mau/src/view/mats.js';

use(); const $ = (id) => document.getElementById(id), Q = new URLSearchParams(location.search), film = Q.has('film'), V3 = THREE.Vector3, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), PI = Math.PI;
const store = { get(k, d) { try { const v = localStorage.getItem('game-review/place/face/' + k); return v == null ? d : JSON.parse(v); } catch { return d; } }, set(k, v) { try { localStorage.setItem('game-review/place/face/' + k, JSON.stringify(v)); return true; } catch { return false; } } };
setLang(Q.get('lang') || store.get('lang', 'sr'));

// ---- the stage: the lamp light of Mau Mau's menu, a floor that is only there when somebody walks on it
const canvas = $('view'), renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: film }); renderer.setClearColor(0, 0); renderer.toneMapping = THREE.NeutralToneMapping;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(22, 1, 0.05, 40);
scene.add(new THREE.HemisphereLight(0xf0d8c0, 0x6a3a24, 1.15)); for (const [x, y, z, c, k] of [[3.2, 5, 5, 0xfff0dc, 2.5], [-4, 4, -5, 0xa8bcff, 1.8], [-5, 2.5, 3, 0xffc890, 0.75], [3.5, 3.5, -4.5, 0xffc080, 1.6]]) { const l = new THREE.DirectionalLight(c, k); l.position.set(x, y, z); scene.add(l); }
const floor = new THREE.Mesh(new THREE.CircleGeometry(3.4, 48), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: {}, vertexShader: 'varying vec2 u; void main() { u = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 u; void main() { gl_FragColor = vec4(0.42, 0.2, 0.11, 0.75 * smoothstep(1.0, 0.45, length(u))); }' })); floor.rotation.x = -PI / 2; floor.visible = false; floor.renderOrder = -1; scene.add(floor);
let side = 380; function size() { side = innerWidth > 820 ? 380 : 0; const w = innerWidth, h = innerHeight; renderer.setPixelRatio(film ? 1 : Math.min(2, devicePixelRatio || 1)); renderer.setSize(w, h, false); frameOn(w, h); }
// (the middle of the picture is the middle of what the panel leaves free)
function frameOn(w, h) { const vw = w - side, vh = side ? h : h * 0.54; cam.aspect = vw / vh; cam.setViewOffset(vw, vh, 0, 0, w, h); cam.updateProjectionMatrix(); }
addEventListener('resize', size);

// ---- what he is making
let rec = clean(store.get('now', START.m)), live = null, walker = null, dirty = null, tab = 'face', hist = [];
const orbit = { yaw: 0, pitch: 0.02, toYaw: 0, toPitch: 0.02, zoom: 0 }, mouse = { x: 0, y: 0, at: -9, in: false }, pose = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 };
let grab = null, hover = null, T = 0, pain = 0, relief = 0, happy = 0, slid = false;
function change(q, cheap = false) { rec = clean({ ...rec, ...q, shape: { ...rec.shape, ...(q.shape || {}) } }); dirty = cheap ? (dirty === 'full' ? 'full' : 'cheap') : 'full'; if (!cheap) store.set('now', rec); }
function remember() { const a = hist.at(-1); if (!a || !same(a, rec)) { hist.push(rec); if (hist.length > 60) hist.shift(); } $('undo').disabled = !hist.length; }
function undo() { let r = hist.pop(); while (r && same(r, rec)) r = hist.pop(); if (r) { rec = r; dirty = 'full'; store.set('now', rec); show(); } $('undo').disabled = !hist.length; }

// how his face takes it
function mood(F) {
  if (pain > 0.02) { const k = pain, eye = grab && grab.q.part === 'eye'; if (!eye) F.squeeze = Math.max(0, k - 0.15) * 0.95; F.pop = eye ? 1 + 0.12 * k : 1; for (let i = 0; i < 2; i++) { if (!(grab && grab.q.part === 'brow')) F.brow[i].tilt = -0.75 * k; F.brow[i].lift = 0.35 * k; if (eye) F.lid[i] = 0; } if (!(grab && grab.q.part === 'mouth')) { F.mouth = k > 0.3 ? (eye ? 'o' : 'grit') : 'wobble'; F.open = 0.3 + 0.6 * k; } }
  else { F.squeeze = 0; F.pop = 1; if (relief > 0) { F.mouth = 'o'; F.open = 0.25 * relief; F.brow[0].lift = F.brow[1].lift = 0.4 * relief; } else if (happy > 0) { F.mouth = 'grin'; F.open = 0.4; } else if (T % 11 > 8.6) { F.mouth = T % 22 > 11 ? 'smirk' : 'smile'; F.brow[0].lift += T % 22 > 11 ? 0.25 : 0; } }
}

// ---- the camera: his face, all of him, or the walk
const look = new V3(0, 1.5, 0), eye = new V3(), camAt = new V3(0, 1.5, 2); let dist = 1.1;
function aim(dt, snap) {
  const k = snap ? 1 : 1 - Math.exp(-dt * 9), who = walker || live; orbit.yaw += (orbit.toYaw - orbit.yaw) * k; orbit.pitch += (orbit.toPitch - orbit.pitch) * k; const whole = !!walker || tab === 'body', B = live.w.b.B, h = B.headR3.y, top = live.P.look.hair === 'toque' ? 0.5 : live.P.look.hair === 'curls' || live.P.look.hair === 'mohawk' || live.P.look.hair === 'perm' || live.P.look.hair === 'beanie' ? 0.3 : 0.12;
  if (whole) eye.set(0, 0.92, 0); else eye.set(pose.x, live.w.b.k.hc.y + h * top * 0.6 - 0.012, 0.03); const wide = Math.max(h * (1.42 + top * 0.6), B.headR3.x * 1.25 / Math.min(1, cam.aspect)); const D = (whole ? (walker ? 1.42 : 1.06) / Math.min(1, cam.aspect * 1.5) : wide) / Math.tan(cam.fov * PI / 360) * (1 - orbit.zoom * 0.3);
  look.lerp(eye, k); dist += (D - dist) * k; const cp = Math.cos(orbit.pitch); cam.position.set(look.x + Math.sin(orbit.yaw) * cp * dist, look.y + Math.sin(orbit.pitch) * dist, look.z + Math.cos(orbit.yaw) * cp * dist); cam.lookAt(look); cam.updateMatrixWorld(); return who;
}
const _v = new V3(); function toPx(p) { _v.copy(p).project(cam); const d = p.distanceTo(cam.position), vh = side ? innerHeight : innerHeight * 0.54; return { x: (_v.x * 0.5 + 0.5) * innerWidth, y: (-_v.y * 0.5 + 0.5) * innerHeight, pxm: vh / 2 / Math.tan(cam.fov * PI / 360) / d }; }
const RAY = new THREE.Raycaster(); function rayAt(x, y) { RAY.setFromCamera({ x: x / innerWidth * 2 - 1, y: 1 - y / innerHeight * 2 }, cam); return RAY.ray; }
function under(x, y) { if (walker || !live) return null; const h = live.hit(rayAt(x, y)); return h && { ...partAt(live, h), p: h.p }; }

// ---- the walk: the finished record through its id, an ordinary Walker as the house has them
const made = () => { const w = new Walker(idOf(rec), '', scene, { seed: 5 }); w.tag.visible = false; w.T = 0; w.o = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, a: 0 }; return w; };
function walkOn(on) {
  if (on === !!walker) return; if (walker) { walker.dispose(); forget(walker.actor.spec.id); walker = null; } $('walk').textContent = t(on ? 'back' : 'walk'); $('walk').classList.toggle('on', on); floor.visible = on || tab === 'body'; live.show(!on); hover = null; if (on) { orbit.toYaw = 0.5; orbit.toPitch = 0.1; walker = made(); } else { orbit.toYaw = 0; orbit.toPitch = 0.02; }
}
function stroll(dt) { const w = walker, o = w.o; w.T += dt; const c = w.T % 13, go = c < 9 ? 1 : 0, r = 0.95; o.v = (o.v || 0) + (go * 1.15 - (o.v || 0)) * (1 - Math.exp(-dt * 5)); o.a += o.v / r * dt; o.x = Math.sin(o.a) * r; o.z = Math.cos(o.a) * r; const to = go ? o.a + PI / 2 : orbit.yaw; o.yaw += Math.atan2(Math.sin(to - o.yaw), Math.cos(to - o.yaw)) * (1 - Math.exp(-dt * 6)); if (!go && !w.hi) { w.hi = true; w.sign('wave'); } if (go) w.hi = false; w.actor.gazeAt.copy(go ? _v.set(o.x + Math.sin(o.yaw) * 3, 1.5, o.z + Math.cos(o.yaw) * 3) : cam.position); w.move(dt, o, () => 0, null); w.tag.visible = false; }

// ---- one picture
const cost = { head: 0, paint: 0, frame: 0 }; let still = false;
function step(dt) {
  T += dt; pain = Math.max(0, pain - dt * (grab ? 0.06 : 3)); relief = Math.max(0, relief - dt * 1.6); happy = Math.max(0, happy - dt);
  if (dirty) { const cheap = dirty === 'cheap'; dirty = null; live.set(rec, cheap); if (walker && !cheap) { const w = walker, o = w.o, T0 = w.T; w.dispose(); if (w.actor.spec.id !== idOf(rec)) forget(w.actor.spec.id); walker = made(); walker.o = o; walker.T = T0; } if (cheap) { cost.head = cost.head ? cost.head * 0.8 + live.ms.head * 0.2 : live.ms.head; cost.paint = live.ms.paint; } }
  if (walker) stroll(dt); else { live.move(still ? dt * 0.0001 : dt, pose); }
  aim(dt); if (!walker) { // his eyes: on the mouse, and on you when it has been still for a while
    const g = live.w.actor.gazeAt; if (mouse.in && T - mouse.at < 5) { const r = rayAt(mouse.x, mouse.y); _v.copy(r.origin).addScaledVector(r.direction, dist * 0.5); } else _v.copy(cam.position); g.lerp(_v, 1 - Math.exp(-dt * 14)); }
  useKit(renderer, { place: 'soba' }); draw();
}
let last = 0; function loop(now) { requestAnimationFrame(loop); const dt = Math.min(0.06, (now - last) / 1000 || 0.016); last = now; const a = performance.now(); step(dt); renderer.render(scene, cam); cost.frame += (performance.now() - a - cost.frame) * 0.1; if (Q.has('stats') && ((now / 250) | 0) !== loop.k) { loop.k = (now / 250) | 0; $('stats').style.display = 'block'; $('stats').textContent = `head ${cost.head.toFixed(1)} ms while pulling, skin ${cost.paint.toFixed(1)} ms\nframe ${cost.frame.toFixed(1)} ms  ${renderer.info.render.triangles} tris`; } }

// ---- what he can take hold of, drawn over it: arrows the ways it goes, its name
function draw() {
  const q = grab ? grab.q : hover, S = $('marks'), tip = $('tip'); if (!q || walker) { if (S.innerHTML) S.innerHTML = ''; tip.classList.remove('on'); return; }
  const p = grab ? { x: mouse.x, y: mouse.y } : toPx(live.toWorld(q.p)), W = grab ? grab.ways : onScreen(live, q.p, waysOf(live, q), toPx).ways; let s = ''; const seen = [];
  for (const k in W) { const [x, y] = W[k], l = Math.hypot(x, y), a = Math.atan2(y, x); if (seen.some((b) => Math.abs(Math.sin(a - b)) < 0.35)) continue; seen.push(a); for (const e of [0, PI]) { const c = Math.cos(a + e), d = Math.sin(a + e), r0 = 20, r1 = 47, X = p.x + c * r1, Y = p.y + d * r1; s += `<path d="M${p.x + c * r0} ${p.y + d * r0}L${X} ${Y}M${X - c * 11 - d * 9} ${Y - d * 11 + c * 9}L${X} ${Y}L${X - c * 11 + d * 9} ${Y - d * 11 - c * 9}"/>`; } }
  S.innerHTML = `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><g stroke="#1c0f0a" stroke-width="9" opacity=".75">${s}</g><g stroke="${grab ? '#ffc35a' : '#fff6e0'}" stroke-width="4.5">${s}</g><circle cx="${p.x}" cy="${p.y}" r="9" stroke="#1c0f0a" stroke-width="6" opacity=".6"/><circle cx="${p.x}" cy="${p.y}" r="9" stroke="${grab ? '#ffc35a' : '#fff6e0'}" stroke-width="3"/></g>`;
  if (draw.k !== q.part + lang() + !!grab) { draw.k = q.part + lang() + !!grab; tip.innerHTML = `${t(q.part, 'P')}${grab ? '' : `<small>${t('wheel')}: +/−</small>`}`; } tip.classList.add('on'); tip.style.transform = `translate(${Math.round(p.x + 34)}px, ${Math.round(p.y - 62)}px)`;
}
const hot = (part) => { for (const e of document.querySelectorAll('.s')) e.classList.toggle('hot', !!part && partNames(part).includes(e.dataset.k)); }, partNames = (p) => ({ nose: ['noseL', 'noseW', 'noseOut'], eye: ['eyeGap', 'eyeY', 'eyeSize'], brow: ['browTilt', 'browSize'], ear: ['earSize', 'earOut'], mouth: ['mouthW', 'lips'], chin: ['chin', 'jaw'], jaw: ['jaw', 'chin'], cheek: ['cheeks'], crown: ['headW', 'headH'] }[p]);

canvas.addEventListener('pointerdown', (e) => {
  if (grab || e.button > 0) return; mouse.x = e.clientX; mouse.y = e.clientY; mouse.in = true; mouse.at = T; canvas.setPointerCapture(e.pointerId); const q = under(e.clientX, e.clientY);
  if (!q) { grab = null; turn = { x: e.clientX, y: e.clientY, yaw: orbit.toYaw, pitch: orbit.toPitch }; canvas.classList.add('pull'); return; }
  remember(); grab = { q, x: e.clientX, y: e.clientY, start: { ...rec.shape }, ways: onScreen(live, q.p, waysOf(live, q), toPx).ways, side: middle(q.part) && Math.abs(q.p.x) < 0.02 ? 0 : 1 }; canvas.classList.add('pull'); hot(q.part); $('hint').classList.add('off');
});
let turn = null;
addEventListener('pointermove', (e) => {
  mouse.x = e.clientX; mouse.y = e.clientY; mouse.at = T; mouse.in = true;
  if (turn) { orbit.toYaw = turn.yaw - (e.clientX - turn.x) * 0.008; orbit.toPitch = clamp(turn.pitch + (e.clientY - turn.y) * 0.004, -0.5, 0.75); return; }
  if (grab) { const dx = e.clientX - grab.x, dy = e.clientY - grab.y; if (!grab.side) { if (Math.abs(dx) < 4) { /* nobody knows yet which half of him it is */ } else { grab.side = 1; grab.q.sx = dx * Math.cos(orbit.yaw) < 0 ? -1 : 1; grab.ways = onScreen(live, grab.q.p, waysOf(live, grab.q), toPx).ways; } }
    const s = held(grab.start, solve(grab.ways, dx, dy)); pain = clamp(Math.hypot(dx, dy) / 75, pain, 1); if (Object.keys(s).some((k) => Math.abs(s[k] - rec.shape[k]) > 0.004)) { change({ shape: s }, true); sliders(); } return; }
  hover = e.target === canvas ? under(e.clientX, e.clientY) : null; hot(hover && hover.part);
});
const drop = () => { if (turn) { turn = null; canvas.classList.remove('pull'); } if (!grab) return; const moved = !SHAPE.every((k) => grab.start[k] === rec.shape[k]); grab = null; canvas.classList.remove('pull'); if (moved) { change({}); relief = 1; } hover = under(mouse.x, mouse.y); };
addEventListener('pointerup', drop); addEventListener('pointercancel', drop); addEventListener('blur', drop); document.addEventListener('pointerleave', () => { mouse.in = false; hover = null; });
let wheelT = 0; canvas.addEventListener('wheel', (e) => { e.preventDefault(); if (walker || grab) return; const q = under(e.clientX, e.clientY); if (!q) return; if (!wheelT) remember(); const d = -Math.sign(e.deltaY) * 0.05, s = {}; for (const k of WHEEL[q.part]) s[k] = clamp(rec.shape[k] + d, 0, 1); change({ shape: s }, true); sliders(); hot(q.part); mouse.at = T; pain = Math.max(pain, 0.35); clearTimeout(wheelT); wheelT = setTimeout(() => { wheelT = 0; change({}); hover = under(mouse.x, mouse.y); }, 260); }, { passive: false });
addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ') { e.preventDefault(); undo(); } });

// ---- the panel
const GROUPS = { head: ['headW', 'headH', 'cheeks', 'jaw', 'chin'], eyes: ['eyeSize', 'eyeGap', 'eyeY', 'tired'], brows: ['browSize', 'browTilt'], nose: ['noseL', 'noseW', 'noseOut'], ears: ['earSize', 'earOut'], mouth: ['mouthW', 'lips'], all: ['crooked'] };
const TABS = { face: null, hairTab: ['hair', 'hairCol', 'beard', 'hat'], look: ['skin', 'eyes', 'glasses', 'teeth', 'makeup', 'marks'], body: ['body', 'skin'] }, COL = { skin: SKIN, hairCol: HAIR, eyes: EYES }, hex = (c) => '#' + c.toString(16).padStart(6, '0');
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
function show() {
  document.documentElement.lang = lang(); document.title = 'Igraonica: ' + t('title').toLowerCase(); $('lang').textContent = lang() === 'sr' ? 'EN' : 'SR'; $('undo').textContent = t('undo'); $('undo').disabled = !hist.length; $('walk').textContent = t(walker ? 'back' : 'walk'); $('hint').textContent = t('hint'); $('random').textContent = t('random'); $('save').textContent = t('save');
  { const s = $('start'); s.querySelector('h1').textContent = t('who'); s.querySelector('p').textContent = t('whoNote'); for (const b of s.querySelectorAll('button')) b.querySelector('span').textContent = t(b.dataset.g); }
  const tb = $('tabs'); tb.innerHTML = ''; for (const k in TABS) { const b = el('button', k === tab ? 'on' : '', t(k)); b.onclick = () => { tab = k; floor.visible = !!walker || k === 'body'; show(); $('panel').scrollTop = 0; }; tb.appendChild(b); }
  const P = $('panel'), was = P.scrollTop; P.innerHTML = '';
  if (!TABS[tab]) { for (const g in GROUPS) { P.appendChild(el('h3', '', t(g, 'G'))); for (const k of GROUPS[g]) { const d = el('div', 's'), l = el('label', '', t(k, 'S')), i = el('input'); d.dataset.k = k; i.type = 'range'; i.min = 0; i.max = 100; i.id = 's-' + k; l.htmlFor = i.id; i.value = Math.round(rec.shape[k] * 100); i.oninput = () => { if (!slid) { remember(); slid = true; } change({ shape: { [k]: +i.value / 100 } }, true); pain = Math.max(pain, 0.3); }; i.onchange = () => { slid = false; change({}); }; d.append(l, i); P.appendChild(d); } } const r = el('div', 'o'), b = el('button', '', t('reset')); r.style.marginTop = '14px'; b.onclick = () => $('start').classList.remove('off'); r.appendChild(b); P.appendChild(r); }
  else for (const list of TABS[tab]) { P.appendChild(el('h3', '', t(list, 'C'))); const o = el('div', 'o'); for (const v of list === 'marks' ? MARK : CHOICE[list]) { const on = list === 'marks' ? rec.marks.includes(v) : rec[list] === v, c = COL[list], b = el('button', (c ? 'c ' : '') + (on ? 'on' : ''), c ? '' : nameOf(list, v)); b.dataset.v = v; b.dataset.l = list; if (c) { b.style.background = hex(c[v]); b.setAttribute('aria-label', v); } b.setAttribute('aria-pressed', on); b.onclick = () => { remember(); change(list === 'marks' ? { marks: on ? rec.marks.filter((m) => m !== v) : [...rec.marks, v] } : { [list]: v }); show(); }; o.appendChild(b); } P.appendChild(o); }
  P.scrollTop = was; mine();
}
function sliders() { for (const k of SHAPE) { const i = $('s-' + k); if (i) i.value = Math.round(rec.shape[k] * 100); } }
function become(r) { remember(); rec = clean(r); change({}); happy = 1.2; show(); }

// ---- the kept ones: records in this browser, each with its picture drawn here from the record (nothing but the record is kept)
let kept = (() => { const k = store.get('kept', []); return Array.isArray(k) ? k.map(clean).slice(0, 12) : []; })(); const pics = new Map();
function portrait(r, w = 108, h = 108) { // a small picture of somebody else, on the same stage
  const L = r === rec ? live : new Live(scene, r), was = { p: cam.position.clone(), q: cam.quaternion.clone() }, hid = live !== L && live.w.root.visible; if (hid) live.show(false); if (walker) walker.show(false); const F = floor.visible; floor.visible = false; for (let i = 0; i < 4; i++) { L.w.actor.gazeAt.set(0, 1.55, 3); L.move(0.05, pose); }
  const c2 = new THREE.PerspectiveCamera(22, w / h, 0.05, 20), hc = L.w.b.k.hc, H = L.w.b.B.headR3; c2.position.set(0.12, hc.y + 0.02, Math.max(H.y, H.x) * 1.75 / Math.tan(11 * PI / 180)); c2.lookAt(0, hc.y - 0.005, 0); useKit(renderer, { place: 'soba' });
  // (drawn on the screen's own canvas and copied off it in the same breath: tone and colour are the screen's)
  const pr = renderer.getPixelRatio(), sz = renderer.getSize(new THREE.Vector2()); renderer.setPixelRatio(1); renderer.setSize(w * 2, h * 2, false); renderer.render(scene, c2); const cv = document.createElement('canvas'); cv.width = w * 2; cv.height = h * 2; const x = cv.getContext('2d'); x.fillStyle = '#b87a4a'; x.fillRect(0, 0, w * 2, h * 2); x.drawImage(canvas, 0, 0); renderer.setPixelRatio(pr); renderer.setSize(sz.x, sz.y, false);
  if (L !== live) L.dispose(); if (hid) live.show(true); if (walker) walker.show(true); floor.visible = F; cam.position.copy(was.p); cam.quaternion.copy(was.q); return cv.toDataURL('image/jpeg', 0.86);
}
function mine() { const M = $('mine'); M.innerHTML = ''; kept.forEach((r, i) => { const d = el('div'), b = el('button', 'p'), x = el('button', 'x', '✕'), id = idOf(r); if (!pics.has(id)) pics.set(id, portrait(r)); b.style.backgroundImage = `url(${pics.get(id)})`; b.setAttribute('aria-label', `${t('mine')} ${i + 1}`); b.onclick = () => become(r); x.setAttribute('aria-label', t('del')); x.onclick = () => { kept.splice(i, 1); store.set('kept', kept); mine(); }; d.append(b, x); M.appendChild(d); }); }
let saidT = 0; const said = (s) => { $('save').textContent = s; clearTimeout(saidT); saidT = setTimeout(() => { $('save').textContent = t('save'); }, 1500); };
$('save').onclick = () => { if (kept.some((r) => same(r, rec))) return said(t('saved')); if (kept.length >= 12) return said(t('full')); kept.push(clean(rec)); const ok = store.set('kept', kept); mine(); happy = 1.4; said(t(ok ? 'saved' : 'noStore')); };
$('random').onclick = () => become(random()); $('undo').onclick = undo; $('walk').onclick = () => walkOn(!walker); $('lang').onclick = () => { setLang(lang() === 'sr' ? 'en' : 'sr'); store.set('lang', lang()); show(); };
for (const b of $('start').querySelectorAll('button')) b.onclick = () => { become(START[b.dataset.g]); $('start').classList.add('off'); };

// ---- go
size(); live = new Live(scene, rec); live.mood = mood; for (let i = 0; i < 6; i++) live.move(0.03, pose); aim(0, true); show();
if (film || store.get('been', false)) $('start').classList.add('off'); else store.set('been', true); for (const b of $('start').querySelectorAll('button')) b.querySelector('i').style.backgroundImage = `url(${portrait(clean(START[b.dataset.g]), 220, 230)})`;
if (!film) requestAnimationFrame(loop);
window.__face = { get rec() { return rec; }, get live() { return live; }, get walker() { return walker; }, get hover() { return hover; }, get grab() { return grab; }, cost, orbit, cam, renderer, scene, step, change, become, show, walkOn, portrait, partAt, under, toPx, start: START, random, clean, still: (v) => { still = v; }, tab: (k) => { tab = k; show(); }, pain: (v) => { pain = v; }, frame() { renderer.render(scene, cam); }, set(r, yaw = 0, pitch = 0.02) { rec = clean(r); dirty = null; live.set(rec); orbit.yaw = orbit.toYaw = yaw; orbit.pitch = orbit.toPitch = pitch; for (let i = 0; i < 8; i++) step(0.05); aim(0, true); renderer.render(scene, cam); } };
