// THE PHOTO on the card: the live head of the face editor (face/live.js), drawn with the page's renderer into a corner of its canvas and copied onto the card's own
// canvas, and pulled with the mouse there (face/pull.js; how he takes it is the editor's). freeze(): the flash has gone off, it stays as it is.
import * as THREE from 'three';
import { Live } from '../face/live.js';
import { partAt, waysOf, onScreen, solve, held, middle, WHEEL } from '../face/pull.js';
import { t as word } from '../face/words.js';
import { useKit } from '../../../mau-mau/src/view/mats.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), PI = Math.PI, BG = '#9bb8cb';
export function createPhoto({ renderer, canvas, record, onRecord, before }) {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(22, 1, 0.05, 20), x = canvas.getContext('2d'); scene.background = new THREE.Color(BG);
  scene.add(new THREE.HemisphereLight(0xfff0e0, 0x6a4a3a, 1.3)); for (const [px, py, pz, c, k] of [[2.4, 3.4, 5, 0xfff0dc, 2.2], [-4, 3, -4, 0xa8bcff, 1.6], [-4, 2, 3, 0xffc890, 0.7]]) { const l = new THREE.DirectionalLight(c, k); l.position.set(px, py, pz); scene.add(l); }
  let rec = record, dirty = null, grab = null, turn = null, hover = null, T = 0, pain = 0, relief = 0, frozen = false, wheelT = 0, yaw = 0, pitch = 0.02, toYaw = 0, toPitch = 0.02; const mouse = { x: 0, y: 0, at: -9, in: false }, pose = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 };
  const live = new Live(scene, rec);
  live.mood = (F) => {
    if (pain > 0.02) { const k = pain, eye = grab && grab.q.part === 'eye'; if (!eye) F.squeeze = Math.max(0, k - 0.15) * 0.95; F.pop = eye ? 1 + 0.12 * k : 1; for (let i = 0; i < 2; i++) { if (!(grab && grab.q.part === 'brow')) F.brow[i].tilt = -0.75 * k; F.brow[i].lift = 0.35 * k; if (eye) F.lid[i] = 0; } if (!(grab && grab.q.part === 'mouth')) { F.mouth = k > 0.3 ? (eye ? 'o' : 'grit') : 'wobble'; F.open = 0.3 + 0.6 * k; } }
    else { F.squeeze = 0; F.pop = 1; if (relief > 0) { F.mouth = 'o'; F.open = 0.25 * relief; F.brow[0].lift = F.brow[1].lift = 0.4 * relief; } else if (T % 11 > 8.6) { F.mouth = 'smile'; F.open = 0; } }
  };
  for (let i = 0; i < 6; i++) live.move(0.03, pose);
  // the camera: head and collar, what stands up (a hat, curls) inside
  function aim() {
    const L = live.P.look.hair, top = L === 'toque' ? 0.5 : ['curls', 'mohawk', 'perm', 'beanie'].includes(L) ? 0.3 : 0.12, hc = live.w.b.k.hc, H = live.w.b.B.headR3, h = H.y * (1.56 + top * 0.55), D = Math.max(h, H.x * 1.5 / Math.min(1, cam.aspect)) / Math.tan(cam.fov * PI / 360);
    const lx = 0, ly = hc.y - H.y * 0.24 + H.y * top * 0.4, cp = Math.cos(pitch); cam.position.set(lx + Math.sin(yaw) * cp * D, ly + Math.sin(pitch) * D, 0.03 + Math.cos(yaw) * cp * D); cam.lookAt(lx, ly, 0.03); cam.updateMatrixWorld();
  }
  const box = () => canvas.getBoundingClientRect();
  const RAY = new THREE.Raycaster(); const rayAt = (cx, cy) => { const b = box(); RAY.setFromCamera({ x: (cx - b.left) / b.width * 2 - 1, y: 1 - (cy - b.top) / b.height * 2 }, cam); return RAY.ray; };
  const under = (cx, cy) => { const h = live.hit(rayAt(cx, cy)); return h && { ...partAt(live, h), p: h.p }; };
  const _v = new THREE.Vector3(); const toPx = (p) => { const b = box(); _v.copy(p).project(cam); const d = p.distanceTo(cam.position); return { x: (_v.x * 0.5 + 0.5) * b.width + b.left, y: (-_v.y * 0.5 + 0.5) * b.height + b.top, pxm: b.height / 2 / Math.tan(cam.fov * PI / 360) / d }; };
  function change(shape, cheap) { rec = onRecord({ shape }, cheap); dirty = cheap ? (dirty === 'full' ? 'full' : 'cheap') : 'full'; }
  const down = (e) => {
    if (frozen || grab || e.button > 0) return; e.preventDefault(); mouse.x = e.clientX; mouse.y = e.clientY; mouse.in = true; mouse.at = T; try { canvas.setPointerCapture(e.pointerId); } catch { /* a made-up pointer */ }
    const q = under(e.clientX, e.clientY); if (!q) { turn = { x: e.clientX, y: e.clientY, yaw: toYaw, pitch: toPitch }; return; }
    before(); grab = { q, x: e.clientX, y: e.clientY, start: { ...rec.shape }, ways: onScreen(live, q.p, waysOf(live, q), toPx).ways, side: middle(q.part) && Math.abs(q.p.x) < 0.02 ? 0 : 1 };
  };
  const move = (e) => {
    if (frozen) return; mouse.x = e.clientX; mouse.y = e.clientY; mouse.at = T; mouse.in = true;
    if (turn) { toYaw = clamp(turn.yaw - (e.clientX - turn.x) * 0.008, -1.5, 1.5); toPitch = clamp(turn.pitch + (e.clientY - turn.y) * 0.004, -0.4, 0.5); return; }
    if (grab) { const dx = e.clientX - grab.x, dy = e.clientY - grab.y; if (!grab.side && Math.abs(dx) >= 4) { grab.side = 1; grab.q.sx = dx * Math.cos(yaw) < 0 ? -1 : 1; grab.ways = onScreen(live, grab.q.p, waysOf(live, grab.q), toPx).ways; }
      const s = held(grab.start, solve(grab.ways, dx, dy)); pain = clamp(Math.hypot(dx, dy) / 75, pain, 1); if (Object.keys(s).some((k) => Math.abs(s[k] - rec.shape[k]) > 0.004)) change(s, true); return; }
    hover = e.target === canvas ? under(e.clientX, e.clientY) : null;
  };
  const up = () => { turn = null; if (!grab) return; const moved = Object.keys(grab.start).some((k) => grab.start[k] !== rec.shape[k]); grab = null; if (moved) { change({}, false); relief = 1; } hover = under(mouse.x, mouse.y); };
  const wheel = (e) => { e.preventDefault(); if (frozen || grab) return; const q = under(e.clientX, e.clientY); if (!q) return; if (!wheelT) before(); const d = -Math.sign(e.deltaY) * 0.05, s = {}; for (const k of WHEEL[q.part]) s[k] = clamp(rec.shape[k] + d, 0, 1); change(s, true); mouse.at = T; pain = Math.max(pain, 0.35); clearTimeout(wheelT); wheelT = setTimeout(() => { wheelT = 0; change({}, false); }, 260); };
  const leave = () => { mouse.in = false; hover = null; };
  canvas.addEventListener('pointerdown', down); canvas.addEventListener('wheel', wheel, { passive: false }); canvas.addEventListener('pointerleave', leave); addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up); addEventListener('blur', up);

  // arrows and the part's name, drawn on the picture itself
  function marks(w, h) {
    const q = grab ? grab.q : hover; canvas.style.cursor = frozen ? 'default' : grab || turn ? 'grabbing' : 'grab'; if (!q || frozen) return; const b = box(), k = w / b.width;
    const p = grab ? { x: mouse.x, y: mouse.y } : toPx(live.toWorld(q.p)), W = grab ? grab.ways : onScreen(live, q.p, waysOf(live, q), toPx).ways, X = (p.x - b.left) * k, Y = (p.y - b.top) * k, seen = [];
    x.save(); x.lineCap = x.lineJoin = 'round';
    for (const [wd, col] of [[7, 'rgba(28,15,10,.75)'], [3.2, grab ? '#ffc35a' : '#fff6e0']]) { x.lineWidth = wd * k; x.strokeStyle = col; x.beginPath(); seen.length = 0;
      for (const n in W) { const [wx, wy] = W[n], a = Math.atan2(wy, wx); if (seen.some((s) => Math.abs(Math.sin(a - s)) < 0.35) || Math.hypot(wx, wy) === 0) continue; seen.push(a); for (const e of [0, PI]) { const c = Math.cos(a + e) * k, d = Math.sin(a + e) * k, X1 = X + c * 36, Y1 = Y + d * 36; x.moveTo(X + c * 15, Y + d * 15); x.lineTo(X1, Y1); x.moveTo(X1 - c * 9 - d * 7, Y1 - d * 9 + c * 7); x.lineTo(X1, Y1); x.lineTo(X1 - c * 9 + d * 7, Y1 - d * 9 - c * 7); } }
      x.stroke(); }
    const name = word(q.part, 'P'); x.font = `900 ${Math.round(15 * k)}px "Trebuchet MS", system-ui, sans-serif`; const tw = x.measureText(name).width + 14 * k; x.fillStyle = '#1c0f0a'; x.fillRect(clamp(X - tw / 2, 0, w - tw), clamp(Y - 68 * k, 0, h - 22 * k), tw, 22 * k); x.fillStyle = '#f6e7c4'; x.textBaseline = 'middle'; x.textAlign = 'center'; x.fillText(name, clamp(X, tw / 2, w - tw / 2), clamp(Y - 57 * k, 11 * k, h - 11 * k)); x.restore();
  }
  return {
    live, scene, cam, get grab() { return grab; }, get frozen() { return frozen; }, under, toPx,
    set(r) { rec = r; dirty = 'full'; }, freeze() { frozen = true; grab = turn = hover = null; }, thaw() { frozen = false; },
    frame(dt) {
      // (the picture's size in the page's own pixels, the card's scale in it)
      const b = box(); if (b.width < 2) return; const pr = Math.min(2, renderer.getPixelRatio() * 1.25), w = Math.round(b.width * pr), h = Math.round(b.height * pr); const sized = canvas.width !== w || canvas.height !== h; if (frozen && !sized) return; if (sized) { canvas.width = w; canvas.height = h; }
      if (!frozen) {
        T += dt; pain = Math.max(0, pain - dt * (grab ? 0.06 : 3)); relief = Math.max(0, relief - dt * 1.6); if (dirty) { const cheap = dirty === 'cheap'; dirty = null; live.set(rec, cheap); }
        live.move(dt, pose); const q = 1 - Math.exp(-dt * 9); yaw += (toYaw - yaw) * q; pitch += (toPitch - pitch) * q;
      }
      cam.aspect = b.width / b.height; cam.updateProjectionMatrix(); aim();
      if (!frozen) { const g = live.w.actor.gazeAt; if (mouse.in && T - mouse.at < 5) { const r = rayAt(mouse.x, mouse.y); _v.copy(r.origin).addScaledVector(r.direction, cam.position.distanceTo(g) * 0.55); } else _v.copy(cam.position); g.lerp(_v, 1 - Math.exp(-dt * 14)); }
      const size = renderer.getSize(new THREE.Vector2()), was = renderer.getPixelRatio(), k = Math.min(1, size.x * was / w, size.y * was / h), vw = Math.round(w * k), vh = Math.round(h * k);
      renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1; useKit(renderer, { place: 'soba' });
      renderer.setRenderTarget(null); renderer.setViewport(0, 0, vw / was, vh / was); renderer.setScissor(0, 0, vw / was, vh / was); renderer.setScissorTest(true); renderer.render(scene, cam); renderer.setScissorTest(false); renderer.setViewport(0, 0, size.x, size.y);
      x.drawImage(renderer.domElement, 0, renderer.domElement.height - vh, vw, vh, 0, 0, w, h); marks(w, h);
    },
    dispose() { clearTimeout(wheelT); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); removeEventListener('blur', up); canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('wheel', wheel); canvas.removeEventListener('pointerleave', leave); live.dispose(); },
  };
}
