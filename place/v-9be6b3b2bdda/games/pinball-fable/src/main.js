// MAGNETAR — the picture, the input and the sound cues. The table itself is in sim.js.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import * as T from './sim.js';
import { createAudio } from './audio.js';

const { W, H, R, CORE, PORTALS, PITS } = T;
const TAU = Math.PI * 2;
const C = { cyan: 0x27e6ff, mag: 0xff2fb0, yel: 0xffd23a, grn: 0x4dff88, org: 0xff7a1a, vio: 0x9a5cff, red: 0xff3344, white: 0xffffff };
const params = new URLSearchParams(location.search);
const BEST_KEY = 'game-review/pinball-fable/best';
// storage can be refused (a sandboxed page); the game must still run
const store = { get() { try { return +(localStorage.getItem(BEST_KEY) || 0); } catch (e) { return 0; } }, set(v) { try { localStorage.setItem(BEST_KEY, String(v)); } catch (e) { /* no storage here */ } } };
let best = store.get();

// ---------- renderer ----------
if (window.SEAT) { await window.SEAT.prepare(); await window.SEAT.rest(70); } // (inside the place it is made ready a step at a time: shared/seat.js)
const canvas = document.getElementById('game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x05020c);
const cam = new THREE.PerspectiveCamera(34, 16 / 9, 50, 6000);
const camBase = new THREE.Vector3(), look = new THREE.Vector3(0, 0, 44);
// the post chain draws into its own target; give it multisampling or every neon edge comes out jagged
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(innerWidth, innerHeight, { samples: params.has('noaa') ? 0 : 4, type: THREE.HalfFloatType }));
composer.addPass(new RenderPass(scene, cam));
const bloom = new UnrealBloomPass(new THREE.Vector2(1280, 720), 0.55, 0.5, 0.86);
if (!params.has('nobloom')) composer.addPass(bloom);
composer.addPass(new OutputPass());
function fit() {
  const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); composer.setSize(w, h);
  cam.aspect = w / h; const t = Math.tan(cam.fov * Math.PI / 360), tilt = 0.25;
  const D = Math.max(585 / t, 905 / (t * cam.aspect));
  camBase.set(0, D * Math.cos(tilt), D * Math.sin(tilt) + 44); cam.position.copy(camBase); cam.lookAt(look); cam.updateProjectionMatrix();
}
addEventListener('resize', fit);

// what the chrome ball and the metal mirror
{
  const pm = new THREE.PMREMGenerator(renderer), es = new THREE.Scene(); es.background = new THREE.Color(0x0b0620);
  const mk = (col, k, x, y, z, sx, sy, sz) => { const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k) })); m.position.set(x, y, z); es.add(m); };
  mk(0xffffff, 5, 0, 12, 0, 10, 0.5, 4); mk(C.cyan, 5, 12, 3, 0, 0.5, 6, 14); mk(C.mag, 5, -12, 3, 0, 0.5, 6, 14); mk(C.org, 4, 0, 3, 12, 14, 5, 0.5); mk(C.vio, 4, 0, 3, -12, 14, 5, 0.5); mk(C.yel, 3, 6, 10, 8, 3, 0.5, 3);
  scene.environment = pm.fromScene(es, 0.03).texture; scene.environmentIntensity = 0.42;
}
scene.add(new THREE.AmbientLight(0x8877ff, 0.22));
const sun = new THREE.DirectionalLight(0xffffff, 0.6); sun.position.set(-300, 900, 500); scene.add(sun);
const pl1 = new THREE.PointLight(C.mag, 5e4, 900); pl1.position.set(-520, 160, -150); scene.add(pl1);
const pl2 = new THREE.PointLight(C.cyan, 5e4, 900); pl2.position.set(520, 160, -150); scene.add(pl2);
const coreLight = new THREE.PointLight(C.vio, 3e4, 700); coreLight.position.set(0, 120, CORE.y - 500); scene.add(coreLight);

const wx = (x) => x - 800, wz = (y) => y - 500;

// ---------- the painted floor ----------
function paintFloor() {
  const cv = document.createElement('canvas'); cv.width = 2048; cv.height = 1280; const g = cv.getContext('2d'); g.scale(1.28, 1.28);
  const gr = g.createLinearGradient(0, 0, 0, 1000); gr.addColorStop(0, '#0b0530'); gr.addColorStop(0.55, '#14063a'); gr.addColorStop(1, '#22072e');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'lighter';
  const blob = (x, y, r, col) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, col); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); };
  blob(800, 250, 430, 'rgba(120,60,255,.6)'); blob(230, 330, 400, 'rgba(255,40,160,.42)'); blob(1370, 330, 400, 'rgba(0,200,255,.42)');
  blob(420, 830, 340, 'rgba(255,120,20,.42)'); blob(1180, 830, 340, 'rgba(40,255,140,.32)'); blob(800, 60, 300, 'rgba(255,210,60,.22)');
  blob(470, 440, 120, 'rgba(180,120,255,.5)'); blob(1130, 440, 120, 'rgba(180,120,255,.5)');
  // far stars
  for (let i = 0; i < 700; i++) { const a = Math.random(); g.fillStyle = `rgba(${200 + 55 * Math.random() | 0},${200 + 55 * Math.random() | 0},255,${0.15 + a * a * 0.8})`; const s = 0.6 + Math.random() * 1.8; g.fillRect(Math.random() * W, Math.random() * H, s, s); }
  // grid
  g.lineWidth = 1; g.strokeStyle = 'rgba(90,200,255,.07)'; g.beginPath();
  for (let x = 0; x <= W; x += 40) { g.moveTo(x, 0); g.lineTo(x, H); } for (let y = 0; y <= H; y += 40) { g.moveTo(0, y); g.lineTo(W, y); } g.stroke();
  const glow = (col, blur) => { g.shadowColor = col; g.shadowBlur = blur; g.strokeStyle = col; g.fillStyle = col; };
  // the core's field
  glow('#b48cff', 18); g.lineWidth = 3;
  for (const r of [62, 170]) { g.beginPath(); g.arc(CORE.x, CORE.y, r, 0, TAU); g.stroke(); }
  g.setLineDash([14, 12]); g.lineWidth = 2; g.beginPath(); g.arc(CORE.x, CORE.y, T.MOON_ORBIT, 0, TAU); g.stroke();
  glow('#7a5cff', 10); g.beginPath(); g.ellipse(CORE.x, CORE.y + 30, 560, 300, 0, 0, TAU); g.stroke(); g.setLineDash([]);
  glow('#ffd23a', 10); g.lineWidth = 2;
  for (let i = 0; i < 36; i++) { const a = i / 36 * TAU, r0 = 178, r1 = i % 3 ? 196 : 214; g.beginPath(); g.moveTo(CORE.x + Math.cos(a) * r0, CORE.y + Math.sin(a) * r0); g.lineTo(CORE.x + Math.cos(a) * r1, CORE.y + Math.sin(a) * r1); g.stroke(); }
  const chev = (x, y, ang, col, s = 16, lw = 5) => { g.save(); g.translate(x, y); g.rotate(ang); glow(col, 14); g.lineWidth = lw; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(-s, s * 0.6); g.lineTo(0, -s * 0.6); g.lineTo(s, s * 0.6); g.stroke(); g.restore(); };
  // the orbit: up the side lanes and round the top
  for (const m of [0, 1]) {
    const X = (x) => m ? W - x : x, col = m ? '#27e6ff' : '#ff2fb0';
    for (let y = 880; y >= 330; y -= 55) chev(X(75), y, 0, y > 600 ? '#4dff88' : col, 15);
    for (let i = 1; i < 6; i++) { const a = Math.PI + i / 6 * Math.PI / 2, x = 300 + Math.cos(a) * 222, y = 300 + Math.sin(a) * 222; chev(X(x), y, (m ? -1 : 1) * (a - Math.PI), col, 15); }
    for (let x = 330; x <= 560; x += 58) chev(X(x), 76, (m ? -1 : 1) * Math.PI / 2, '#ffd23a', 13);
    // toward the targets
    for (let i = 0; i < 3; i++) { const t = T.TARGETS[m * 3 + i], cx = (t[0][0] + t[1][0]) / 2, cy = (t[0][1] + t[1][1]) / 2, nx = m ? -0.88 : 0.88; chev(cx + nx * 46, cy + 0.47 * 46, (m ? 1 : -1) * 1.08, '#4dff88', 11, 4); }
    g.save(); g.translate(X(75), 760); g.rotate(-Math.PI / 2); glow('#4dff88', 10); g.font = '900 17px "Arial Black", Impact, sans-serif'; g.textAlign = 'center'; g.fillText('K I C K B A C K', 0, m ? -22 : 34); g.restore();
    glow('#d9c2ff', 12); g.font = '900 20px "Arial Black", Impact, sans-serif'; g.textAlign = 'center'; g.fillText('W A R P', PORTALS[m].x, PORTALS[m].y + 68);
    g.lineWidth = 3; g.beginPath(); g.arc(PORTALS[m].x, PORTALS[m].y, 44, 0, TAU); g.stroke();
  }
  // each pit: a sunburst behind the flippers and a marked drain
  PITS.forEach((cx, i) => {
    const col = i ? '#4dff88' : '#ff9a1a';
    glow(col, 12); g.lineWidth = 2.5;
    for (const r of [150, 205, 260]) { g.beginPath(); g.arc(cx, 930, r, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); }
    for (let k = 0; k < 9; k++) { const a = Math.PI * (1.2 + k * 0.075); g.beginPath(); g.moveTo(cx + Math.cos(a) * 90, 930 + Math.sin(a) * 90); g.lineTo(cx + Math.cos(a) * 140, 930 + Math.sin(a) * 140); g.stroke(); }
    for (let k = 0; k < 2; k++) { chev(cx - 225, 700 + k * 50, Math.PI, col, 10, 4); chev(cx + 225, 700 + k * 50, Math.PI, col, 10, 4); }
    g.save(); g.beginPath(); g.rect(cx - 125, 958, 250, 42); g.clip(); glow('#ff3344', 8); g.lineWidth = 9;
    for (let x = cx - 160; x < cx + 160; x += 28) { g.beginPath(); g.moveTo(x, 1004); g.lineTo(x + 40, 954); g.stroke(); } g.restore();
  });
  // name on the table
  g.save(); glow('#ff2fb0', 22); g.lineWidth = 3; g.font = '900 78px "Arial Black", Impact, sans-serif'; g.textAlign = 'center'; g.strokeText('MAGNETAR', 800, 492);
  g.shadowBlur = 0; g.fillStyle = 'rgba(255,47,176,.16)'; g.fillText('MAGNETAR', 800, 492); g.restore();
  glow('#ffd23a', 10); g.font = '900 19px "Arial Black", Impact, sans-serif'; g.textAlign = 'center'; g.fillText('L I G H T   6   T A R G E T S   ·   F E E D   T H E   C O R E', 800, 66);
  g.shadowBlur = 0; g.globalCompositeOperation = 'source-over';
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; return tex;
}
const floorTex = paintFloor();
const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, emissiveMap: floorTex, color: 0x55556a, emissive: 0xffffff, emissiveIntensity: 0.4, roughness: 0.55, metalness: 0.1 });
{ const g = new THREE.PlaneGeometry(W, H); g.rotateX(-Math.PI / 2); scene.add(new THREE.Mesh(g, floorMat)); }
// space outside the cabinet
{ const n = 900, p = new Float32Array(n * 3), c = new Float32Array(n * 3); for (let i = 0; i < n; i++) { p[i * 3] = (Math.random() - 0.5) * 5200; p[i * 3 + 1] = -200 - Math.random() * 300; p[i * 3 + 2] = (Math.random() - 0.5) * 3600; const col = new THREE.Color().setHSL(0.55 + Math.random() * 0.4, 0.8, 0.6 + Math.random() * 0.3); c[i * 3] = col.r; c[i * 3 + 1] = col.g; c[i * 3 + 2] = col.b; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); scene.add(new THREE.Points(g, new THREE.PointsMaterial({ size: 7, vertexColors: true, sizeAttenuation: true }))); }

{ const cv = document.createElement('canvas'); cv.width = 512; cv.height = 512; const g = cv.getContext('2d'); g.fillStyle = '#05020c'; g.fillRect(0, 0, 512, 512); g.globalCompositeOperation = 'lighter';
  const blob = (x, y, r, col) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, col); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 512, 512); };
  blob(90, 200, 210, 'rgba(160,30,150,.5)'); blob(430, 180, 220, 'rgba(20,110,200,.5)'); blob(256, 470, 200, 'rgba(200,80,20,.35)'); blob(256, 40, 180, 'rgba(90,50,220,.45)'); blob(40, 480, 140, 'rgba(20,160,110,.3)'); blob(480, 470, 140, 'rgba(180,40,90,.3)');
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(5600, 3600), new THREE.MeshBasicMaterial({ map: t })); m.rotation.x = -Math.PI / 2; m.position.y = -520; scene.add(m); }
if (window.SEAT) await window.SEAT.rest(45);
// ---------- solids ----------
function shapeOf(pts, Cls = THREE.Shape) { const s = new Cls(); pts.forEach((p, i) => (i ? s.lineTo(wx(p[0]), -wz(p[1])) : s.moveTo(wx(p[0]), -wz(p[1])))); s.closePath(); return s; }
function extrude(pts, h, mat, holes) {
  const sh = shapeOf(pts); if (holes) for (const hp of holes) sh.holes.push(shapeOf(hp, THREE.Path));
  const geo = new THREE.ExtrudeGeometry(sh, { depth: h - 2, bevelEnabled: true, bevelThickness: 2, bevelSize: 2, bevelOffset: -2, bevelSegments: 1, curveSegments: 4 }); geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, mat); scene.add(m); return m;
}
// a faint circuit pattern that glows on the tops of the big solids
const circuitTex = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineWidth = 2;
  let sd = 7; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 26; i++) { let x = Math.floor(r() * 8) * 32 + 16, y = Math.floor(r() * 8) * 32 + 16; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 3; k++) { if (r() < 0.5) x += (r() < 0.5 ? -32 : 32) * (1 + (r() * 2 | 0)); else y += (r() < 0.5 ? -32 : 32) * (1 + (r() * 2 | 0)); g.lineTo(x, y); } g.globalAlpha = 0.35 + r() * 0.5; g.stroke(); g.beginPath(); g.arc(x, y, 4, 0, TAU); g.fill(); }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 230, 1 / 230); t.anisotropy = 8; return t; })();
const KIND = {
  block: { h: 32, col: C.vio, mat: new THREE.MeshStandardMaterial({ color: 0x2a1a6e, metalness: 0.9, roughness: 0.28, emissive: 0x8f6bff, emissiveMap: circuitTex, emissiveIntensity: 0.6 }) },
  island: { h: 34, col: C.mag, mat: new THREE.MeshStandardMaterial({ color: 0x4a1250, metalness: 0.9, roughness: 0.28, emissive: 0xff5fc8, emissiveMap: circuitTex, emissiveIntensity: 0.5 }) },
  sling: { h: 26, col: C.yel, mat: new THREE.MeshStandardMaterial({ color: 0x6a3a08, metalness: 0.8, roughness: 0.3, emissive: C.org, emissiveIntensity: 0.25 }) },
  bar: { h: 26, col: C.grn, mat: new THREE.MeshStandardMaterial({ color: 0x0d4a3a, metalness: 0.85, roughness: 0.3 }) },
  frame: { h: 42, col: C.cyan, mat: new THREE.MeshStandardMaterial({ color: 0x120a36, metalness: 0.9, roughness: 0.35, emissive: 0x2a7fb0, emissiveMap: circuitTex, emissiveIntensity: 0.4 }) },
};
extrude([[-50, -50], [W + 50, -50], [W + 50, H + 84], [-50, H + 84]], KIND.frame.h, KIND.frame.mat, [[[40, 1000], ...T.OUTER, [1560, 1000]]]);
const solidMeshes = T.SOLIDS.map((s) => extrude(s.pts, KIND[s.kind].h, s.kind === 'sling' ? KIND.sling.mat.clone() : KIND[s.kind].mat));
// lane floors under the kickers
for (const k of T.KICKERS) { const m = new THREE.Mesh(new THREE.BoxGeometry(70, 30, 35), KIND.frame.mat); m.position.set(wx(k.x < 800 ? 75 : W - 75), 15, wz(983)); scene.add(m); }

// neon trim along the top of every wall
let trim, trimBase = [], trimFlash = [], trimSeg = [];
function buildTrim(segs) {
  const list = segs.filter((s) => s.kind !== 'target');
  trim = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 3.5, 4.5), new THREE.MeshBasicMaterial({ toneMapped: false }), list.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
  list.forEach((s, i) => {
    const kind = s.idx < 0 ? 'frame' : T.SOLIDS[s.idx].kind, k = KIND[kind];
    const dx = s.bx - s.ax, dy = s.by - s.ay, len = Math.hypot(dx, dy);
    q.setFromAxisAngle(up, -Math.atan2(dy, dx));
    m.compose(new THREE.Vector3(wx((s.ax + s.bx) / 2), k.h + 1.5, wz((s.ay + s.by) / 2)), q, new THREE.Vector3(len + 3, 1, 1)); trim.setMatrixAt(i, m);
    col.set(s.kind === 'sling' ? C.org : k.col); trimBase.push(col.clone()); trimFlash.push(0); trimSeg.push(s); trim.setColorAt(i, col);
  });
  scene.add(trim);
}

// ---------- table furniture ----------
const neon = (c, k = 1.6) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), toneMapped: false });
const addM = (geo, mat, x, y, h, parent = scene) => { const m = new THREE.Mesh(geo, mat); m.position.set(wx(x), h, wz(y)); parent.add(m); return m; };
// moons
const moonCols = [C.cyan, C.mag, C.yel];
const moons = moonCols.map((c) => {
  const g = new THREE.Group(); scene.add(g);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(T.MOON_R - 5, T.MOON_R, 22, 32), new THREE.MeshStandardMaterial({ color: 0x1b1340, metalness: 0.9, roughness: 0.25 })); body.position.y = 11; g.add(body);
  const capMat = new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.7, metalness: 0.3, roughness: 0.3 });
  const cap = new THREE.Mesh(new THREE.SphereGeometry(T.MOON_R - 9, 32, 16, 0, TAU, 0, Math.PI / 2), capMat); cap.position.y = 22; cap.scale.y = 0.55; g.add(cap);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(T.MOON_R - 2, 3, 8, 40), neon(c, 1.3)); ring.rotation.x = Math.PI / 2; ring.position.y = 23; g.add(ring);
  return { g, cap, capMat, ring };
});
// asteroids: small pop posts in the upper field
const rocks = T.ROCKS.map((r) => {
  const g = new THREE.Group(); g.position.set(wx(r[0]), 0, wz(r[1])); scene.add(g);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(T.ROCK_R - 3, T.ROCK_R, 16, 20), new THREE.MeshStandardMaterial({ color: 0x3a1c10, metalness: 0.9, roughness: 0.3 })); base.position.y = 8; g.add(base);
  const mat = new THREE.MeshStandardMaterial({ color: C.org, emissive: C.org, emissiveIntensity: 0.8, metalness: 0.4, roughness: 0.3, flatShading: true });
  const gem = new THREE.Mesh(new THREE.IcosahedronGeometry(T.ROCK_R - 5, 0), mat); gem.position.y = 22; g.add(gem);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(T.ROCK_R, 2, 6, 24), neon(C.org, 1.3)); ring.rotation.x = Math.PI / 2; ring.position.y = 16; g.add(ring);
  return { g, gem, mat };
});
// lamps set in the floor: six for the targets under the core, three by each wormhole
const lampGeo = new THREE.CircleGeometry(9, 20);
const mkLamp = (x, y) => { const m = new THREE.Mesh(lampGeo, new THREE.MeshBasicMaterial({ color: 0x111111, toneMapped: false })); m.rotation.x = -Math.PI / 2; m.position.set(wx(x), 0.8, wz(y)); scene.add(m); return m; };
const targetLamps = [0, 1, 2, 3, 4, 5].map((i) => { const a = (i < 3 ? 150 + i * 30 : 30 - (i - 3) * 30) * Math.PI / 180; return mkLamp(CORE.x + Math.cos(a) * 170, CORE.y + Math.sin(a) * 170); });
const warpLamps = PORTALS.map((p) => [0, 1, 2, 3].map((i) => mkLamp(p.x - 36 + i * 24, p.y + 92)));
// the core
const core = new THREE.Group(); core.position.set(wx(CORE.x), 0, wz(CORE.y)); scene.add(core);
const coreDomeMat = new THREE.MeshStandardMaterial({ color: 0x241060, metalness: 1, roughness: 0.15, emissive: C.vio, emissiveIntensity: 0.5 });
const coreDome = new THREE.Mesh(new THREE.SphereGeometry(CORE.r, 32, 16, 0, TAU, 0, Math.PI / 2), coreDomeMat); coreDome.scale.y = 0.8; core.add(coreDome);
const coreHole = new THREE.Mesh(new THREE.CircleGeometry(CORE.r, 40), new THREE.MeshBasicMaterial({ color: 0x000000 })); coreHole.rotation.x = -Math.PI / 2; coreHole.position.y = 1; core.add(coreHole);
const coreRingMat = neon(C.vio, 1.5); const coreRing = new THREE.Mesh(new THREE.TorusGeometry(CORE.r + 6, 3.5, 8, 48), coreRingMat); coreRing.rotation.x = Math.PI / 2; coreRing.position.y = 4; core.add(coreRing);
const coreRing2 = new THREE.Mesh(new THREE.TorusGeometry(CORE.r + 20, 2, 8, 6), coreRingMat); coreRing2.rotation.x = Math.PI / 2; coreRing2.position.y = 3; core.add(coreRing2);
const beamMat = new THREE.MeshBasicMaterial({ color: C.yel, transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
const beam = new THREE.Mesh(new THREE.CylinderGeometry(42, CORE.r, 170, 32, 1, true), beamMat); beam.position.y = 85; core.add(beam);
if (window.SEAT) await window.SEAT.rest(45);
// the field round the core: streaks turning under the moons
const disc = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 512; const g = cv.getContext('2d'); g.translate(256, 256); g.lineCap = 'round';
  for (let i = 0; i < 90; i++) { const a0 = Math.random() * TAU, r = 70 + Math.random() * 180, len = 0.25 + Math.random() * 0.9; g.strokeStyle = `hsla(${250 + Math.random() * 80},100%,${60 + Math.random() * 25}%,${0.12 + Math.random() * 0.35})`; g.lineWidth = 1 + Math.random() * 3.5; g.beginPath(); g.arc(0, 0, r, a0, a0 + len); g.stroke(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(520, 520), new THREE.MeshBasicMaterial({ map: t, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); m.rotation.x = -Math.PI / 2; m.position.set(wx(CORE.x), 0.5, wz(CORE.y)); scene.add(m); return m; })();
// wormholes
function spiralTex() { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'); g.translate(64, 64); g.lineCap = 'round';
  for (let k = 0; k < 4; k++) { g.rotate(TAU / 4); g.beginPath(); for (let i = 0; i < 60; i++) { const a = i * 0.11, r = i; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.strokeStyle = k % 2 ? '#c9a8ff' : '#ffffff'; g.lineWidth = 5; g.stroke(); }
  return new THREE.CanvasTexture(cv); }
const spTex = spiralTex();
const portals = PORTALS.map((p, i) => {
  const g = new THREE.Group(); g.position.set(wx(p.x), 2, wz(p.y)); scene.add(g);
  const dark = new THREE.Mesh(new THREE.CircleGeometry(T.PORTAL_R, 32), new THREE.MeshBasicMaterial({ color: 0x06000f })); dark.rotation.x = -Math.PI / 2; g.add(dark);
  const sp = new THREE.Mesh(new THREE.CircleGeometry(T.PORTAL_R, 32), new THREE.MeshBasicMaterial({ map: spTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); sp.rotation.x = -Math.PI / 2; sp.position.y = 1; g.add(sp);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(T.PORTAL_R + 2, 3.5, 8, 40), neon(0xc9a8ff, 1.5)); ring.rotation.x = Math.PI / 2; ring.position.y = 3; g.add(ring);
  return { g, sp, ring, pulse: 0 };
});
// the star to steer through
const starViews = [0, 1, 2, 3, 4].map(() => {
  const g = new THREE.Group(); scene.add(g);
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(17), neon(C.yel, 1.8)); gem.position.y = 26; g.add(gem);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(38, 2.2, 6, 40), neon(C.yel, 1.2)); ring.rotation.x = Math.PI / 2; ring.position.y = 4; g.add(ring);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(30, 1.5, 6, 4), neon(0xffffff, 1.2)); ring2.rotation.x = Math.PI / 2; ring2.position.y = 26; g.add(ring2);
  return { g, gem, ring, ring2 };
});
// spinners, kickers, targets, drains, cannon
const spinMeshes = T.SPINNERS.map((s) => { const m = addM(new THREE.BoxGeometry(s.x1 - s.x0 - 8, 24, 2.5), new THREE.MeshStandardMaterial({ color: C.org, emissive: C.org, emissiveIntensity: 0.9, metalness: 0.5, roughness: 0.3 }), (s.x0 + s.x1) / 2, s.y, 20); return m; });
const kickMeshes = T.KICKERS.map((k) => ({ m: addM(new THREE.BoxGeometry(56, 5, 22), neon(C.grn, 1.2), k.x < 800 ? 75 : W - 75, 958, 31), f: 0 }));
const targetMeshes = T.TARGETS.map((t) => {
  const mat = new THREE.MeshStandardMaterial({ color: 0x0a3020, emissive: C.grn, emissiveIntensity: 0.12, metalness: 0.4, roughness: 0.4 });
  const m = addM(new THREE.BoxGeometry(38, 24, 7), mat, (t[0][0] + t[1][0]) / 2, (t[0][1] + t[1][1]) / 2, 13); m.rotation.y = -Math.atan2(t[1][1] - t[0][1], t[1][0] - t[0][0]); return { m, mat, f: 0 };
});
const drainMat = neon(C.red, 1.4);
PITS.forEach((cx) => addM(new THREE.BoxGeometry(250, 3, 12), drainMat, cx, 996, 2));
const cannon = new THREE.Group();
{ const g = cannon; g.position.set(wx(T.CANNON.x), 36, wz(T.CANNON.y + 62)); scene.add(g);
  const b = new THREE.Mesh(new THREE.CylinderGeometry(17, 21, 60, 24, 1, true), new THREE.MeshStandardMaterial({ color: 0x302060, metalness: 1, roughness: 0.2, side: THREE.DoubleSide })); b.rotation.x = -Math.PI / 2 + 0.12; g.add(b);
  const r = new THREE.Mesh(new THREE.TorusGeometry(18, 3, 8, 32), neon(C.mag, 1.6)); r.position.z = -30; r.position.y = 3; g.add(r);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(30, 34, 10, 32), new THREE.MeshStandardMaterial({ color: 0x1b1340, metalness: 0.9, roughness: 0.3 })); base.position.set(0, -2, 14); g.add(base); }
// island badge
{ const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256; const g = cv.getContext('2d'); g.translate(128, 128);
  g.shadowColor = '#ff2fb0'; g.shadowBlur = 16; g.strokeStyle = '#ff7fd6'; g.lineWidth = 5;
  for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(0, 0, 100, 34, i * Math.PI / 3, 0, TAU); g.stroke(); }
  g.fillStyle = '#fff'; g.shadowColor = '#ffd23a'; g.shadowBlur = 30; g.beginPath(); g.arc(0, 0, 20, 0, TAU); g.fill();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(190, 190), new THREE.MeshBasicMaterial({ map: t, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); m.rotation.x = -Math.PI / 2; m.position.set(0, 35.5, wz(790)); scene.add(m); badge = m; }
var badge;
// the aiming line while a ball waits in the cannon
const aimDots = [...Array(11)].map((_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(9 - i * 0.4, 12, 8), neon(0xff8fe0, 2.4)); scene.add(m); return m; });
const aimAngle = () => Math.max(-1.15, Math.min(1.15, Math.atan2(mouseX - T.CANNON.x, -(mouseY - T.CANNON.y))));
// flippers
const flipGeo = (() => { const s = new THREE.Shape(), r0 = 13, r1 = 8.5, L = T.FLIPPER_LEN; s.absarc(0, 0, r0, Math.PI / 2, Math.PI * 1.5, false); s.absarc(L, 0, r1, -Math.PI / 2, Math.PI / 2, false); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 18, bevelEnabled: true, bevelThickness: 3, bevelSize: 2, bevelOffset: -2, bevelSegments: 2 }); g.rotateX(-Math.PI / 2); return g; })();
const flipMat = new THREE.MeshStandardMaterial({ color: 0xff8a30, emissive: C.org, emissiveIntensity: 0.5, metalness: 0.3, roughness: 0.3 });
const flipMeshes = [0, 1, 2, 3].map(() => { const g = new THREE.Group(); const m = new THREE.Mesh(flipGeo, flipMat); m.position.y = 3; g.add(m);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(T.FLIPPER_LEN - 14, 2, 5), neon(C.yel, 1.6)); stripe.position.set(T.FLIPPER_LEN / 2, 25, 0); g.add(stripe);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 28, 16), neon(C.mag, 1.2)); hub.position.y = 14; g.add(hub); scene.add(g); return g; });
// balls
const ballMat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.1, envMapIntensity: 3.4, emissive: 0x9fc4ff, emissiveIntensity: 0.38 });
const ballGeo = new THREE.SphereGeometry(R, 32, 20);
const shadowMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.5, depthWrite: false });
const haloTex = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'), q = g.createRadialGradient(32, 32, 8, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,.9)'); q.addColorStop(0.45, 'rgba(140,200,255,.35)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(cv); })();
const ballMeshes = [0, 1, 2, 3, 4].map(() => { const m = new THREE.Mesh(ballGeo, ballMat); const h = new THREE.Mesh(new THREE.PlaneGeometry(R * 5, R * 5), new THREE.MeshBasicMaterial({ map: haloTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.55 })); h.rotation.x = -Math.PI / 2; h.position.y = -R + 1.5; m.add(h); m.userData.halo = h; const s = new THREE.Mesh(new THREE.CircleGeometry(R * 1.15, 20), shadowMat); s.rotation.x = -Math.PI / 2; scene.add(m, s); const l = new THREE.PointLight(0xffffff, 0, 260); scene.add(l); return { m, s, l, last: null, id: -1, carry: 0 }; });
// the magnet under the glass
const mag = new THREE.Group(); scene.add(mag);
const magMat = neon(C.cyan, 1.5);
const magRing = new THREE.Mesh(new THREE.TorusGeometry(24, 2.5, 8, 40), magMat); magRing.rotation.x = Math.PI / 2; mag.add(magRing);
const magDot = new THREE.Mesh(new THREE.CircleGeometry(5, 16), magMat); magDot.rotation.x = -Math.PI / 2; mag.add(magDot);
const chargeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(C.yel).multiplyScalar(1.6), side: THREE.DoubleSide, toneMapped: false });
const chargeArc = new THREE.Mesh(new THREE.RingGeometry(30, 37, 48, 1, 0, TAU), chargeMat); chargeArc.rotation.x = -Math.PI / 2; mag.add(chargeArc);
const rangeMat = new THREE.MeshBasicMaterial({ color: C.cyan, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
const rangeRing = new THREE.Mesh(new THREE.RingGeometry(T.MAGNET_R - 3, T.MAGNET_R, 96), rangeMat); rangeRing.rotation.x = -Math.PI / 2; mag.add(rangeRing);
const pullRings = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.RingGeometry(0.975, 1, 64), rangeMat.clone()); m.rotation.x = -Math.PI / 2; mag.add(m); return m; });
const beamGeo = new THREE.BufferGeometry(); beamGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(15 * 12), 3));
const beams = new THREE.LineSegments(beamGeo, new THREE.LineBasicMaterial({ color: new THREE.Color(C.cyan).multiplyScalar(2), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); beams.frustumCulled = false; scene.add(beams);
let lastCharge = -1;
// the pull itself: a soft ribbon of light from the hand to each ball it holds
const ribbons = [0, 1, 2, 3, 4].map(() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: haloTex, color: new THREE.Color(C.cyan).multiplyScalar(1.6), transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); m.rotation.order = 'YXZ'; m.rotation.x = -Math.PI / 2; m.visible = false; scene.add(m); return m; });

// ---------- sparks, trails and shock rings ----------
const NP = 1400, pPos = new Float32Array(NP * 3), pCol = new Float32Array(NP * 3), pVel = new Float32Array(NP * 3), pLife = new Float32Array(NP), pMax = new Float32Array(NP), pBase = new Float32Array(NP * 3);
let pNext = 0;
const pGeo = new THREE.BufferGeometry(); pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3)); pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
{ const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(0.3, 'rgba(255,255,255,.6)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64);
  const pts = new THREE.Points(pGeo, new THREE.PointsMaterial({ size: 30, map: new THREE.CanvasTexture(cv), vertexColors: true, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, sizeAttenuation: true, toneMapped: false })); pts.frustumCulled = false; scene.add(pts); }
const tmpC = new THREE.Color();
function spark(x, y, h, vx, vy, vh, life, col, k = 1.5) { const i = pNext; pNext = (pNext + 1) % NP; pPos[i * 3] = wx(x); pPos[i * 3 + 1] = h; pPos[i * 3 + 2] = wz(y); pVel[i * 3] = vx; pVel[i * 3 + 1] = vh; pVel[i * 3 + 2] = vy; pLife[i] = pMax[i] = life; tmpC.set(col).multiplyScalar(k); pBase[i * 3] = tmpC.r; pBase[i * 3 + 1] = tmpC.g; pBase[i * 3 + 2] = tmpC.b; }
function burst(x, y, col, n = 14, sp = 420) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = sp * (0.3 + Math.random() * 0.7); spark(x, y, 18, Math.cos(a) * v, Math.sin(a) * v, 80 + Math.random() * 260, 0.35 + Math.random() * 0.4, col); } }
const rings = [...Array(12)].map(() => { const m = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 48), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); m.rotation.x = -Math.PI / 2; m.visible = false; scene.add(m); return { m, t: 1, r0: 10, r1: 100, dur: 0.4 }; });
let ringNext = 0;
function shock(x, y, col, r0 = 20, r1 = 120, dur = 0.4) { const r = rings[ringNext]; ringNext = (ringNext + 1) % rings.length; r.m.position.set(wx(x), 20, wz(y)); r.m.material.color.set(col).multiplyScalar(1.6); r.t = 0; r.r0 = r0; r.r1 = r1; r.dur = dur; r.m.visible = true; }

// ---------- hud ----------
const $ = (id) => document.getElementById(id);
const scoreEl = $('score').querySelector('span'), multEl = $('mult'), rightEl = $('right'), goalEl = $('goal'), bannerEl = $('banner'), panel = $('panel');
const chargeFill = document.querySelector('#charge i');
const fmt = (n) => Math.round(n).toLocaleString('en-US');
let shownScore = 0, hudKey = '';
function banner(text, sub = '') { if (demo) return; bannerEl.innerHTML = text + (sub ? `<small>${sub}</small>` : ''); bannerEl.classList.remove('show'); void bannerEl.offsetWidth; bannerEl.classList.add('show'); }
const pops = [...Array(10)].map(() => { const d = document.createElement('div'); d.className = 'pop'; document.body.appendChild(d); return d; }); let popNext = 0;
const pv = new THREE.Vector3();
function pop(x, y, text, big) { pv.set(wx(x), 30, wz(y)).project(cam); const d = pops[popNext]; popNext = (popNext + 1) % pops.length; d.textContent = text; d.style.left = ((pv.x + 1) / 2 * innerWidth) + 'px'; d.style.top = ((1 - pv.y) / 2 * innerHeight) + 'px'; d.style.fontSize = big ? 'min(4vh,2.6vw)' : ''; d.classList.remove('go'); void d.offsetWidth; d.classList.add('go'); }
function showTitle() {
  panel.classList.remove('off');
  panel.innerHTML = `<h1>MAGNETAR</h1><div class="sub">DOUBLE-WIDE PINBALL · WITH A MAGNET IN YOUR HAND</div>
  <div class="keys"><div><b>A / ←</b>left flippers</div><div><b>D / →</b>right flippers</div><div><b>HOLD LEFT MOUSE</b>magnet: pulls the ball to your cursor, carries it, throws it</div><div><b>RIGHT CLICK</b>punch: knocks the ball away from your cursor</div></div>
  <ul><li>Your hand runs on <b>charge</b> (the ring round the cursor). Hitting things fills it. Use it to steer, or to save a ball from the drain.</li>
  <li>Carry the ball through <b>stars</b> for a higher multiplier. The side lanes don't drain, they <b>kick back</b>.</li>
  <li>All <b>6 green targets</b> open the core; feed it a ball for <b>multiball</b>. Four <b>warps</b> switch gravity off.</li>
  <li>Each ball starts in the <b>cannon</b>: aim it with the mouse. A star straight off the cannon is a skill shot.</li></ul>
  <div class="go">CLICK TO PLAY</div><div class="foot">Space launches · W also punches · P pause · M music · N sound · F frame rate · best ${fmt(best)}</div>`;
}
function showOver() {
  panel.classList.remove('off');
  panel.innerHTML = `<h1>GAME OVER</h1><div class="final">${fmt(S.score)}</div><div class="sub">${S.score >= best && S.score > 0 ? 'NEW BEST!' : 'BEST ' + fmt(best)} · ${S.jackpots} JACKPOTS · ${S.warps} WARPS</div><div class="go">PLAY AGAIN</div><div class="foot">A / D flippers · hold left mouse: magnet · right click: punch</div>`;
}

// ---------- game, input ----------
let S = T.createSim(params.has('seed') ? +params.get('seed') : undefined), demo = true, audio = null, overT = 0, auto = false;
buildTrim(S.segs); S.start();
const inp = { left: false, right: false, mag: false, punch: false, mx: 800, my: 500 };
const keys = { left: false, right: false, mag: false };
const ndc = new THREE.Vector2(0, 0), ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -R), hit = new THREE.Vector3();
let mouseX = 800, mouseY = 500;
function mouseWorld() { ray.setFromCamera(ndc, cam); if (ray.ray.intersectPlane(plane, hit)) { mouseX = hit.x + 800; mouseY = hit.z + 500; } }
addEventListener('mousemove', (e) => { ndc.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); if (magMouse && !(e.buttons & 1)) { magMouse = false; keys.mag = false; } }); // a release that happened outside the page still lets go
let magMouse = false;
function startGame() {
  if (!audio) { try { audio = createAudio(); } catch (e) { audio = null; } }
  audio?.resume(); demo = false; S = T.createSim(); S.start(); panel.classList.add('off'); canvas.style.cursor = 'none'; shownScore = 0; keys.left = keys.right = keys.mag = false; audio?.start();
}
addEventListener('mousedown', (e) => {
  if (e.button > 2) { e.preventDefault(); return; } // side buttons: not ours, and not the browser's Back either
  window.focus(); ndc.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); // (no preventDefault: inside a frame the click must still give the page the keyboard)
  if (demo || (S.state === 'over' && overT > 0.8)) { startGame(); return; }
  if (S.waitLaunch) { mouseWorld(); S.launch(S.aim); return; }
  if (e.button === 2) { mouseWorld(); inp.mx = mouseX; inp.my = mouseY; inp.punch = true; } else { keys.mag = true; magMouse = true; }
});
addEventListener('mouseup', (e) => { if (e.button !== 2) { keys.mag = false; magMouse = false; } });
addEventListener('blur', () => { keys.left = keys.right = keys.mag = false; });
addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('auxclick', (e) => e.preventDefault());
const LEFT = new Set(['KeyA', 'ArrowLeft', 'ShiftLeft', 'KeyZ', 'KeyQ']), RIGHT = new Set(['KeyD', 'ArrowRight', 'ShiftRight', 'Slash', 'KeyE', 'KeyL', 'KeyX']);
addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (LEFT.has(e.code)) { keys.left = true; if (!demo) { audio?.flip(500); if (S.waitLaunch) S.launch(S.aim); } e.preventDefault(); }
  else if (RIGHT.has(e.code)) { keys.right = true; if (!demo) { audio?.flip(1100); if (S.waitLaunch) S.launch(S.aim); } e.preventDefault(); }
  else if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); if (demo || (S.state === 'over' && overT > 0.8)) startGame(); else if (S.waitLaunch) S.launch(S.aim); else keys.mag = true; }
  else if (e.code === 'KeyW' || e.code === 'ArrowUp') { if (!demo) inp.punch = true; e.preventDefault(); }
  else if (e.code === 'KeyM') audio?.toggleMusic();
  else if (e.code === 'KeyN') audio?.toggleSound();
  else if (e.code === 'KeyF') { statsOn = !statsOn; statsEl.style.display = statsOn ? 'block' : 'none'; }
  else if ((e.code === 'KeyP' || e.code === 'Escape') && !demo && S.state === 'play') { paused = !paused; audio?.setHum(false, 0); if (paused) audio?.ctx.suspend(); else audio?.ctx.resume(); }
});
addEventListener('keyup', (e) => {
  if (LEFT.has(e.code)) { keys.left = false; if (!demo) audio?.flipDown(500); } else if (RIGHT.has(e.code)) { keys.right = false; if (!demo) audio?.flipDown(1100); } else if (e.code === 'Space') keys.mag = false;
});

// the bot that plays behind the title (and in the tools)
const botState = { x: 800, y: 500 };
function bot(dt) {
  inp.left = inp.right = false; inp.mag = false;
  if (S.waitLaunch && S.waitT > 1.2) S.launch();
  let tx = 800, ty = 480, pull = false; const st = T.STAR_SPOTS[S.starList[0]?.i ?? 0];
  for (const b of S.balls) {
    for (const cx of PITS) if (b.y > 850 && b.y < 925 && b.vy > -200) { if (b.x > cx - 110 && b.x < cx - 15) inp.left = true; if (b.x > cx + 15 && b.x < cx + 110) inp.right = true; }
    if (b.y > 925 && PITS.some((cx) => Math.abs(b.x - cx) < 45) && S.charge > 12) { tx = b.x + (b.x < 800 ? 120 : -120); ty = 700; pull = true; }
    else if (!pull && Math.hypot(b.x - st[0], b.y - st[1]) < 280 && (S.charge > 45 || S.magOn)) { tx = st[0]; ty = st[1]; pull = true; }
    else if (!pull) { tx = b.x * 0.6 + st[0] * 0.4; ty = b.y * 0.6 + st[1] * 0.4; }
  }
  const k = 1 - Math.exp(-dt * (pull ? 14 : 5)); botState.x += (tx - botState.x) * k; botState.y += (ty - botState.y) * k;
  inp.mx = botState.x; inp.my = botState.y; inp.mag = pull;
}

let fwT = 0, fwAcc = 0;
let shake = 0, flash = 0, hue = 0, zeroMix = 0, paused = false, playT = 0, usedMag = false, usedPunch = false, hint1 = false, hint2 = false, magAt = 0;
function handleEvents() {
  const a = demo ? null : audio;
  for (const e of S.events) {
    switch (e.type) {
      case 'bumper': burst(e.x, e.y, moonCols[e.idx], 16, 520); shock(e.x, e.y, moonCols[e.idx], 30, 110, 0.3); shake = Math.max(shake, 5); a?.bumper(e.x, e.idx); break;
      case 'rock': burst(e.x, e.y, C.org, 10, 400); shock(e.x, e.y, C.org, 16, 70, 0.25); shake = Math.max(shake, 3); a?.rock(e.x, e.idx); break;
      case 'sling': burst(e.x, e.y, C.yel, 10, 380); for (let i = 0; i < trimSeg.length; i++) if (trimSeg[i].kind === 'sling' && trimSeg[i].idx === e.idx) trimFlash[i] = 1; solidMeshes[e.idx].material.emissiveIntensity = 2.2; shake = Math.max(shake, 3); a?.sling(e.x); break;
      case 'wall': if (e.v > 500) burst(e.x, e.y, C.cyan, 3, 160); a?.wall(e.x, e.v); break;
      case 'flipHit': a?.flipHit(e.x, e.v); if (e.v > 900) burst(e.x, e.y, C.org, 5, 220); break;
      case 'target': targetMeshes[e.idx].f = 1; burst(e.x, e.y, C.grn, 14, 360); shock(e.x, e.y, C.grn, 10, 80, 0.35); a?.target(e.x, e.idx); break;
      case 'targetDud': targetMeshes[e.idx].f = 0.5; a?.dud(e.x); break;
      case 'bank': a?.bank(e.x); shock(e.x, e.y, C.grn, 30, 220, 0.6); break;
      case 'coreOpen': banner('CORE OPEN', 'FEED IT A BALL'); a?.coreOpen(); flash = 1; shock(CORE.x, CORE.y, C.yel, 30, 500, 0.9); burst(CORE.x, CORE.y, C.yel, 50, 700); break;
      case 'coreBonk': burst(e.x, e.y, C.vio, 10, 380); shock(e.x, e.y, C.vio, 30, 90, 0.3); a?.coreBonk(e.x); shake = Math.max(shake, 4); break;
      case 'multiball': fwT = 1.6; banner('MULTIBALL', 'GREEN TARGETS LIGHT THE JACKPOT · ALL SCORES ×2'); a?.multiball(); a?.setHot(true); flash = 1.4; shake = 12; for (let i = 0; i < 3; i++) shock(CORE.x, CORE.y, [C.yel, C.mag, C.cyan][i], 30, 700 + i * 200, 0.8 + i * 0.3); burst(CORE.x, CORE.y, C.mag, 80, 900); break;
      case 'jackLit': banner('JACKPOT LIT', 'FEED THE CORE'); a?.bank(800); flash = Math.max(flash, 0.5); shock(CORE.x, CORE.y, C.yel, 30, 300, 0.6); break;
      case 'jackpot': fwT = 1.3; banner('JACKPOT', fmt(e.v)); a?.jackpot(); flash = 1.4; shake = 10; shock(CORE.x, CORE.y, C.yel, 30, 800, 0.8); burst(CORE.x, CORE.y, C.yel, 90, 900); break;
      case 'multiEnd': a?.setHot(S.zeroT > 0); break;
      case 'eject': burst(e.x, e.y, C.yel, 20, 500); a?.eject(e.x); break;
      case 'star': burst(e.x, e.y, C.yel, 30, 520); shock(e.x, e.y, C.yel, 20, 200, 0.5); a?.star(e.x, e.up); if (e.up) { banner('×' + S.mult, 'MULTIPLIER UP'); flash = Math.max(flash, 0.6); } break;
      case 'skill': banner('SKILL SHOT', 'STAR OFF THE CANNON'); a?.bank(e.x); flash = Math.max(flash, 0.8); shock(e.x, e.y, C.mag, 30, 400, 0.7); break;
      case 'warpIn': burst(e.x, e.y, 0xc9a8ff, 16, 300); shock(e.x, e.y, 0xc9a8ff, 90, 20, 0.3); portals[e.idx].pulse = 1; a?.warp(e.x); break;
      case 'warpOut': burst(e.x, e.y, 0xffffff, 22, 520); shock(e.x, e.y, 0xc9a8ff, 20, 160, 0.4); portals[e.idx].pulse = 1; break;
      case 'kickCatch': a?.kickCatch(e.x); break;
      case 'kick': kickMeshes[e.x < 800 ? 0 : 1].f = 1; for (let i = 0; i < 16; i++) spark(e.x + (Math.random() - 0.5) * 30, e.y, 15, (Math.random() - 0.5) * 120, 200 + Math.random() * 500, 60, 0.5, C.grn); shake = Math.max(shake, 4); a?.kick(e.x); break;
      case 'launch': burst(e.x, e.y, C.mag, 26, 520); shock(e.x, e.y, C.mag, 20, 150, 0.4); shake = Math.max(shake, 6); a?.launch(e.x); break;
      case 'spin': a?.spin(e.x, Math.min(8, e.n)); burst(e.x, e.y, C.org, 6, 200); break;
      case 'clack': a?.clack(e.x, e.v); burst(e.x, e.y, C.white, 6, 240); break;
      case 'drain': a?.drain(e.x); for (let i = 0; i < 30; i++) spark(e.x + (Math.random() - 0.5) * 60, 990, 10, (Math.random() - 0.5) * 300, -200 - Math.random() * 500, 100, 0.7, C.red); shake = 9; break;
      case 'saved': banner('BALL SAVED'); a?.saved(e.x); break;
      case 'ballLost': banner('BALL LOST', e.v ? 'STAR BONUS ' + fmt(e.v) : ''); break;
      case 'ready': if (!demo && S.ballNo > 1) setTimeout(() => S.waitLaunch && banner('BALL ' + S.ballNo, 'AIM AND CLICK TO FIRE'), 1500); break;
      case 'over': if (!demo) { if (S.score > best) { best = S.score; store.set(best); } a?.over(); a?.setHot(false); overT = 0; showOver(); canvas.style.cursor = 'pointer'; } else { S.start(); } break;
      case 'punch': if (!demo) usedPunch = true; shock(e.x, e.y, C.cyan, 20, T.PUNCH_R, 0.28); shock(e.x, e.y, C.white, 10, T.PUNCH_R * 0.6, 0.2); burst(e.x, e.y, C.cyan, 24, 700); shake = Math.max(shake, e.v ? 8 : 3); a?.punch(e.x, e.v); break;
      case 'zeroG': banner('ZERO-G', 'THE MAGNET IS FREE · SWEEP UP THE STARS'); a?.zeroG(); a?.setHot(true); flash = 1.2; for (let i = 0; i < 2; i++) shock(PORTALS[i].x, PORTALS[i].y, C.cyan, 30, 900, 1); break;
      case 'zeroEnd': a?.zeroEnd(); a?.setHot(S.multiball); if (S.balls.length) banner('GRAVITY ON'); break;
      case 'magOn': a?.magOn(e.x); if (!demo && !usedMag) { usedMag = true; magAt = playT; } break;
      case 'magOff': a?.magOff(e.x); break;
      case 'magDead': a?.magDead(e.x); break;
      case 'score': if (e.label) pop(e.x, e.y, (e.label.length > 6 || e.v >= 5000 ? e.label + ' ' : '') + '+' + fmt(e.v), e.v >= 5000); break;
    }
  }
  S.events.length = 0;
}

const v3 = new THREE.Vector3();
function updateView(dt, t) {
  // flippers
  const ld = S.lead || 0; // draw a hair ahead of the last physics step, so motion is smooth at any refresh rate
  S.flippers.forEach((f, i) => { const g = flipMeshes[i], a = Math.max(T.FLIP_UP, Math.min(T.FLIP_REST, f.a + f.w * ld)); g.position.set(wx(f.px), 0, wz(f.py)); g.rotation.y = f.s === 1 ? -a : -(Math.PI - a); });
  // moons, core
  S.moons.forEach((m, i) => { const v = moons[i], fl = Math.max(0, m.flash); v.g.position.set(wx(m.x), 0, wz(m.y)); v.capMat.emissiveIntensity = 0.7 + fl * 3; const s = 1 + fl * 0.18; v.g.scale.set(s, 1 + fl * 0.3, s); v.ring.rotation.z += dt * 2; });
  rocks.forEach((r, i) => { const f = Math.max(0, S.rockFlash[i]); r.mat.emissiveIntensity = 0.8 + f * 3; r.gem.rotation.y += dt * (1 + f * 12); r.g.scale.setScalar(1 + f * 0.25); });
  targetLamps.forEach((l, i) => { const on = S.core === 'open' ? Math.sin(t * 12 - i) > 0 : S.targets[i]; l.material.color.set(on ? (S.core === 'open' ? C.yel : C.grn) : 0x12462a).multiplyScalar(on ? 1.7 : 1); });
  warpLamps.forEach((ls) => ls.forEach((l, i) => { const on = S.zeroT > 0 ? Math.sin(t * 14 + i) > 0 : i < S.warpN; l.material.color.set(on ? 0xc9a8ff : 0x2c1c58).multiplyScalar(on ? 1.7 : 1); }));
  disc.rotation.z -= dt * (S.multiball ? 1.6 : 0.5); disc.material.opacity = 0.75 + flash * 0.25;
  const open = S.core !== 'closed';
  coreDome.visible = !open; coreHole.visible = open; beam.visible = open;
  coreRingMat.color.set(open ? C.yel : C.vio).multiplyScalar(open ? 1.6 + Math.sin(t * 10) * 0.6 : 1.2 + Math.sin(t * 2) * 0.3);
  coreRing2.rotation.z -= dt * (open ? 4 : 0.8); const cs = open ? 1 + Math.sin(t * 8) * 0.08 : 1; coreRing.scale.set(cs, cs, 1);
  beamMat.opacity = 0.16 + Math.sin(t * 9) * 0.06; beam.rotation.y += dt;
  coreLight.color.set(open ? C.yel : C.vio); coreLight.intensity = (open ? 7e4 : 3e4) * (1 + flash);
  coreDomeMat.emissiveIntensity = 0.5 + 0.5 * S.targets.reduce((a, b) => a + b, 0) / 6 + Math.sin(t * 3) * 0.15;
  portals.forEach((p, i) => { const shut = S.warpCd > 0; p.sp.rotation.z += dt * (i ? -5 : 5) * (shut ? 0.15 : 1); p.sp.material.opacity = shut ? 0.25 : 1; p.ring.material.color.set(0xc9a8ff).multiplyScalar(shut ? 0.35 : 1.5); p.pulse = Math.max(0, p.pulse - dt * 3); const s = 1 + p.pulse * 0.5 + Math.sin(t * 4 + i) * 0.04; p.g.scale.set(s, 1, s); });
  // star
  starViews.forEach((sv, i) => {
    const so = S.starList[i]; sv.g.visible = !!so; if (!so) return;
    const st = T.STAR_SPOTS[so.i]; sv.g.position.set(wx(st[0]), 0, wz(st[1])); sv.g.scale.setScalar(Math.max(0.01, Math.min(1, so.t * 4)));
    sv.gem.rotation.y += dt * 3; sv.gem.rotation.x += dt * 1.3; sv.gem.position.y = 26 + Math.sin(t * 4 + i) * 5; sv.ring.scale.setScalar(1 + Math.sin(t * 5 + i) * 0.1); sv.ring2.rotation.z += dt * 2;
  });
  // gravity off: the floor goes cold blue and dust drifts up
  const zg = S.zeroT > 0; zeroMix += ((zg ? 1 : 0) - zeroMix) * Math.min(1, dt * 4);
  floorMat.emissive.setRGB(1 - 0.45 * zeroMix, 1 - 0.05 * zeroMix, 1 + 0.5 * zeroMix);
  if (zg) for (let k = 0; k < 2; k++) spark(60 + Math.random() * (W - 120), 60 + Math.random() * 800, 4, 0, -30, 120 + Math.random() * 160, 1.2, Math.random() < 0.5 ? C.cyan : C.white, 0.8);
  spinMeshes.forEach((m, i) => { m.rotation.x = S.spin[i].a; });
  kickMeshes.forEach((k) => { k.f = Math.max(0, k.f - dt * 3); k.m.material.color.set(C.grn).multiplyScalar(1.0 + k.f * 3 + Math.sin(t * 6) * 0.2); k.m.position.y = 31 + k.f * 8; });
  targetMeshes.forEach((tm, i) => { tm.f = Math.max(0, tm.f - dt * 3); tm.mat.emissiveIntensity = (S.targets[i] ? 1.6 : 0.12 + (Math.sin(t * 4 + i) * 0.5 + 0.5) * 0.1) + tm.f * 3; tm.mat.color.set(S.targets[i] ? 0x4dff88 : 0x0a3020); });
  drainMat.color.set(S.saveT > 0 && (S.saveT > 3 || Math.sin(t * 20) > 0) ? C.grn : C.red).multiplyScalar(1.4);
  if (badge) badge.rotation.z += dt * 0.4;
  { const aiming = S.waitLaunch && !demo, an = aiming ? (mouseY < T.CANNON.y ? aimAngle() : 0) : 0; S.aim = aiming ? an : undefined;
    cannon.rotation.y += (-an - cannon.rotation.y) * Math.min(1, dt * 20);
    aimDots.forEach((m, i) => { m.visible = aiming; const d = 50 + i * 44 + ((t * 90) % 44), tt = d / 1820; // the dots show the real flight, gravity included
      m.position.set(wx(T.CANNON.x + Math.sin(an) * d), 16, wz(T.CANNON.y - Math.cos(an) * d + 575 * tt * tt)); }); }
  // neon trim: sling flashes, and the whole table cycles colour in multiball
  hue += dt * (S.multiball ? 0.5 : 0);
  for (let i = 0; i < trimBase.length; i++) {
    if (trimFlash[i] > 0) trimFlash[i] = Math.max(0, trimFlash[i] - dt * 5);
    tmpC.copy(trimBase[i]); if (S.multiball) tmpC.offsetHSL(hue + i * 0.004, 0, 0);
    tmpC.multiplyScalar(1.1 + trimFlash[i] * 3 + flash * 1.2); trim.setColorAt(i, tmpC);
  }
  trim.instanceColor.needsUpdate = true;
  for (let i = 3; i < 7; i++) { const m = solidMeshes[i].material; m.emissiveIntensity = Math.max(0.25, m.emissiveIntensity - dt * 8); }
  // balls
  for (let i = 0; i < ballMeshes.length; i++) {
    const b = S.balls[i], v = ballMeshes[i];
    if (!b) { v.m.visible = v.s.visible = false; v.l.intensity = 0; continue; }
    v.m.visible = v.s.visible = true; const held = b.hold && b.hold.kind !== 'kick';
    const bx = b.hold ? b.x : b.x + b.vx * ld, by = b.hold ? b.y : b.y + b.vy * ld;
    v.m.position.set(wx(bx), held ? R * 0.2 : R, wz(by)); v.s.position.set(wx(bx) + 5, 0.6, wz(by) + 4); v.s.visible = !held;
    v.l.position.set(wx(bx), 40, wz(by)); v.l.intensity = 2500; v.l.color.set(S.multiball ? moonCols[i % 3] : 0xbfe8ff);
    const sp = Math.hypot(b.vx, b.vy);
    // a comet tail: one glow every 13 units of travel, whatever the frame rate
    const far = v.last && v.id === b.id ? Math.hypot(bx - v.last[0], by - v.last[1]) : 999;
    if (!b.hold && sp > 250 && far < 220) {
      const n = Math.min(12, Math.floor((far + v.carry) / 13)), col = S.multiball ? moonCols[i % 3] : (sp > 1500 ? C.mag : C.cyan);
      for (let k = 1; k <= n; k++) { const f = k / n; spark(v.last[0] + (bx - v.last[0]) * f, v.last[1] + (by - v.last[1]) * f, R, 0, 0, 0, 0.2 + Math.min(0.22, sp / 9000), col, 0.7 + Math.min(0.9, sp / 1800)); }
      v.carry = n ? 0 : v.carry + far;
    } else v.carry = 0;
    v.last = [bx, by]; v.id = b.id;
  }
  // magnet
  const cxm = demo || auto ? S.magX : mouseX, cym = demo || auto ? S.magY : mouseY; // the ring is the mouse itself, not a step behind it
  mag.position.set(wx(cxm), 3, wz(cym));
  const ch = Math.round(S.charge);
  if (ch !== lastCharge) { chargeFill.style.transform = `scaleX(${ch / 100})`; chargeFill.style.background = ch < 10 ? '#ff3344' : ch < 30 ? '#ff7a1a' : '#ffd23a'; lastCharge = ch; chargeArc.geometry.dispose(); chargeArc.geometry = new THREE.RingGeometry(30, 37, 48, 1, Math.PI / 2, Math.max(0.001, TAU * ch / 100)); }
  const low = S.charge < 10 && !S.magOn;
  chargeMat.color.set(low ? C.red : S.charge < 30 ? C.org : C.yel).multiplyScalar(low ? 1 + Math.sin(t * 16) * 0.6 : 1.6);
  magMat.color.set(low ? C.red : C.cyan).multiplyScalar(S.magOn ? 2.4 : 1.3);
  rangeMat.opacity += ((S.magOn ? 0.5 : zg ? 0.18 : 0.0) - rangeMat.opacity) * Math.min(1, dt * 14);
  const ms = S.magOn ? 1.25 + Math.sin(t * 30) * 0.08 : 1; magRing.scale.set(ms, ms, 1);
  pullRings.forEach((r, i) => { const ph = 1 - ((t * 1.8 + i / 3) % 1); r.visible = S.magOn; r.scale.setScalar(20 + ph * (T.MAGNET_R - 20)); r.material.opacity = (1 - ph) * 0.55; });
  const bp = beamGeo.attributes.position.array; let bn = 0;
  if (S.magOn) for (const b of S.balls) { const d = Math.hypot(b.x - S.magX, b.y - S.magY); if (d < T.MAGNET_R && !b.hold) { for (let k = 0; k < 3 && bn < 15; k++) { const j = () => (Math.random() - 0.5) * 16; const mxm = (b.x + S.magX) / 2 + j() * 2, mym = (b.y + S.magY) / 2 + j() * 2;
    bp.set([wx(b.x), R, wz(b.y), wx(mxm), 10, wz(mym), wx(mxm), 10, wz(mym), wx(S.magX), 5, wz(S.magY)], bn * 12); bn++; }
    if (Math.random() < 0.6) { const a = Math.random() * TAU; spark(b.x + Math.cos(a) * 20, b.y + Math.sin(a) * 20, R, (S.magX - b.x) * 2, (S.magY - b.y) * 2, 0, 0.3, C.cyan, 1); } } }
  ribbons.forEach((rb, i) => { const b = S.balls[i]; const d = b ? Math.hypot(b.x - S.magX, b.y - S.magY) : 1e9; rb.visible = S.magOn && !!b && !b.hold && d < T.MAGNET_R && d > 6; if (!rb.visible) return;
    rb.position.set(wx((b.x + S.magX) / 2), 9, wz((b.y + S.magY) / 2)); rb.rotation.y = -Math.atan2(b.y - S.magY, b.x - S.magX); rb.scale.set(d + 30, 26 + Math.sin(t * 40 + i) * 8, 1); rb.material.opacity = 0.35 + 0.45 * (1 - d / T.MAGNET_R); });
  beamGeo.setDrawRange(0, bn * 4); beamGeo.attributes.position.needsUpdate = true;
  // sparks
  for (let i = 0; i < NP; i++) { if (pLife[i] <= 0) { if (pCol[i * 3] !== 0) pCol[i * 3] = pCol[i * 3 + 1] = pCol[i * 3 + 2] = 0; continue; }
    pLife[i] -= dt; const k = Math.max(0, pLife[i] / pMax[i]); pPos[i * 3] += pVel[i * 3] * dt; pPos[i * 3 + 1] = Math.max(2, pPos[i * 3 + 1] + pVel[i * 3 + 1] * dt); pPos[i * 3 + 2] += pVel[i * 3 + 2] * dt; pVel[i * 3 + 1] -= 900 * dt; const d = Math.exp(-2.5 * dt); pVel[i * 3] *= d; pVel[i * 3 + 2] *= d;
    pCol[i * 3] = pBase[i * 3] * k; pCol[i * 3 + 1] = pBase[i * 3 + 1] * k; pCol[i * 3 + 2] = pBase[i * 3 + 2] * k; }
  pGeo.attributes.position.needsUpdate = true; pGeo.attributes.color.needsUpdate = true;
  for (const r of rings) { if (!r.m.visible) continue; r.t += dt / r.dur; if (r.t >= 1) { r.m.visible = false; continue; } const e = 1 - (1 - r.t) ** 2; r.m.scale.setScalar(r.r0 + (r.r1 - r.r0) * e); r.m.material.opacity = (1 - r.t) * 0.9; }
  // fireworks over the table for the big moments
  if (fwT > 0) { fwT -= dt; fwAcc += dt; while (fwAcc > 0.11) { fwAcc -= 0.11; const x = 160 + Math.random() * 1280, y = 90 + Math.random() * 520, c = [C.yel, C.mag, C.cyan, C.grn, C.org, C.white][Math.random() * 6 | 0]; burst(x, y, c, 22, 520); shock(x, y, c, 10, 130, 0.45); } }
  // the room reacts
  flash = Math.max(0, flash - dt * 1.6); shake = Math.max(0, shake - dt * 30);
  floorMat.emissiveIntensity = 0.4 + flash * 0.5 + (S.multiball ? 0.12 + Math.sin(t * 8) * 0.08 : 0);
  bloom.strength = 0.55 + flash * 0.45;
  cam.position.set(camBase.x + (Math.random() - 0.5) * shake, camBase.y + (Math.random() - 0.5) * shake, camBase.z + (Math.random() - 0.5) * shake);
  // hud
  shownScore += (S.score - shownScore) * Math.min(1, dt * 10); if (S.score - shownScore < 5) shownScore = S.score;
  scoreEl.textContent = fmt(shownScore);
  const lit = S.targets.reduce((a, b) => a + b, 0);
  const key = [S.mult, S.stars, S.ballNo, S.ballsLeft, lit, S.core, S.multiball, S.waitLaunch, Math.ceil(Math.max(0, S.saveT)) > 0, best, demo, S.warpN, Math.ceil(S.zeroT), paused, S.jackValue].join();
  if (key !== hudKey) {
    hudKey = key;
    multEl.innerHTML = `×${S.mult} <span class="pips">${'★'.repeat(S.stars % 3)}${'☆'.repeat(3 - S.stars % 3)}</span><br><span style="color:#c9a8ff;font-size:.7em">WARP ${'◆'.repeat(zg ? 4 : S.warpN)}${'◇'.repeat(zg ? 0 : 4 - S.warpN)} ${zg ? 'ZERO-G' : ''}</span>`;
    rightEl.innerHTML = `BALL <b>${Math.min(3, Math.max(1, S.ballNo))}</b> / 3<br>BEST ${fmt(Math.max(best, 0))}${S.saveT > 0 && S.balls.length ? '<br><span style="color:#4dff88">BALL SAVE ON</span>' : ''}`;
    goalEl.innerHTML = paused ? 'PAUSED — P TO GO ON' : demo ? 'DEMO — CLICK TO PLAY' : S.waitLaunch ? 'AIM THE CANNON WITH THE MOUSE — CLICK, SPACE OR FLIP TO FIRE' : zg ? `<span style="color:#fff">ZERO-G ${Math.ceil(S.zeroT)} — THE MAGNET IS FREE: SWEEP UP THE STARS</span>` : S.multiball ? (S.core === 'jackpot' ? `<span style="color:#ffd23a">JACKPOT LIT — FEED THE CORE (${fmt(S.jackValue * S.mult * 2)})</span>` : '<span style="color:#4dff88">MULTIBALL — HIT ANY GREEN TARGET TO LIGHT THE JACKPOT</span>') : S.core === 'open' ? '<span style="color:#ffd23a">CORE OPEN — CARRY OR SHOOT A BALL INTO IT</span>' : `GREEN TARGETS ${lit} / 6 → OPENS THE CORE &nbsp;·&nbsp; STARS ${S.stars % 3} / 3 → MULTIPLIER &nbsp;·&nbsp; WARPS ${S.warpN} / 4 → ZERO-G`;
  }
}

fit();
let last = performance.now(), tAll = 0, frames = 0;
function tick(dt) {
  cam.position.copy(camBase); cam.updateMatrixWorld();
  if (demo || auto) bot(dt); else { mouseWorld(); inp.left = keys.left; inp.right = keys.right; inp.mag = keys.mag; inp.mx = mouseX; inp.my = mouseY; }
  S.step(dt, inp); if (S.state === 'over') overT += dt;
  if (!demo) audio?.setHum(S.magOn, S.magPull);
  handleEvents();
}
const statsEl = $('stats'); let statsOn = false, fpsAcc = 0, fpsN = 0, cpuAcc = 0;
function frame(now) {
  const raw = (now - last) / 1000, c0 = performance.now();
  const dt = paused ? 0 : Math.max(0, Math.min(0.05, raw)); last = now; tAll += dt;
  if (statsOn) { fpsAcc += raw; fpsN++; if (fpsAcc > 0.5) { statsEl.textContent = `${Math.round(fpsN / fpsAcc)} fps · game+draw ${(cpuAcc / fpsN).toFixed(2)} ms/frame (CPU side)`; fpsAcc = fpsN = cpuAcc = 0; } }
  if (!paused) tick(dt);
  if (!demo && S.state === 'play' && S.balls.length) {
    playT += dt; // a nudge toward the hand, once, if he hasn't found it
    if (!usedMag && !hint1 && playT > 9) { hint1 = true; banner('HOLD LEFT MOUSE', 'THE MAGNET PULLS THE BALL TO YOUR CURSOR'); }
    if (usedMag && !usedPunch && !hint2 && playT > magAt + 18) { hint2 = true; banner('RIGHT CLICK', 'PUNCHES THE BALL AWAY FROM YOUR CURSOR'); }
  }
  updateView(dt, tAll); composer.render(); cpuAcc += performance.now() - c0;
  if (++frames === 3) canvas.style.opacity = 1;
  requestAnimationFrame(frame);
}
showTitle();
// tools: scripts/film.mjs steps this clock itself (?film)
window.__film = { reset(seed) { S = T.createSim(seed); demo = true; S.start(); panel.classList.add('off'); canvas.style.transition = 'none'; canvas.style.opacity = 1; }, step(dt) { tick(dt); updateView(dt, tAll += dt); }, render() { composer.render(); }, renderer };
if (params.has('play')) { panel.classList.add('off'); canvas.style.transition = 'none'; canvas.style.opacity = 1; }
if (!params.has('film')) requestAnimationFrame(frame);
// tools: step the game without drawing (screenshots, checks in a browser)
window.__game = { get S() { return S; }, fast(n = 600) { for (let i = 0; i < n; i++) { tick(1 / 60); updateView(1 / 60, tAll += 1 / 60); } return { score: S.score, balls: S.balls.length, core: S.core }; }, start: startGame, inp, keys, set auto(v) { auto = v; }, get audio() { return audio; } };
// (the place: shared/seat.js; nothing when the game runs alone)
window.SEAT?.game({ start: startGame, score: () => (demo ? null : S.score), over: () => !demo && S.state === 'over', balls: () => (demo ? null : S.ballsLeft), pause: (p) => { if (!demo && S.state === 'play' && paused !== p) { paused = p; if (p) audio?.ctx.suspend(); else audio?.ctx.resume(); } } });
