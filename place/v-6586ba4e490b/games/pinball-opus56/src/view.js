// The picture. Every table is built at the same size and stands inside the next one, 25 times bigger,
// so breaking out is one camera move: what filled the screen shrinks to a toy on the next table.
import * as T from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { W, H, R, FL, FR, PX, WING, HT, RD, YARD, HARD, FALL, fallAngle } from './sim.js';
import { makeWorld, slices } from './layout.js';
import { model, Build, CLASS } from './props.js';
const K = 0.01, TAU = Math.PI * 2;
export const wx = (x) => (x - W / 2) * K, wz = (y) => (y - H) * K;
const RATIO = 1 / 25;
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => v < a ? a : v > b ? b : v, ease = (t) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
// where the table before sits in this one
const YAW = -0.85, NEST = new T.Matrix4().compose(new T.Vector3(-10.35, 1.78, -5.2), new T.Quaternion().setFromEuler(new T.Euler(0, YAW, 0)), new T.Vector3(RATIO, RATIO, RATIO));
const NEST_INV = NEST.clone().invert();
const ENV = {
  tin: { top: '#f2a25c', mid: '#ffdca6', low: '#c9743f', fog: '#ffd2a0', sun: '#ffe2b0', si: 3.3, hs: '#ffe9cf', hg: '#b06a3c', hi: 1.15, star: 0 },
  desk: { top: '#5fb4e8', mid: '#dff2fb', low: '#9cc7dd', fog: '#cfe8f3', sun: '#ffe0ac', si: 3.5, hs: '#e2f2ff', hg: '#c08a56', hi: 1.15, star: 0 },
  city: { top: '#2a2f7a', mid: '#ff9d7a', low: '#5b3a86', fog: '#d98aa0', sun: '#ffd09a', si: 3.7, hs: '#c9c4ff', hg: '#c77a6a', hi: 1.15, star: 0.25 },
  space: { top: '#0b0f38', mid: '#3a2a86', low: '#0a1030', fog: '#2c2a72', sun: '#fff1d6', si: 3.9, hs: '#a9b4ff', hg: '#5a3f9a', hi: 1.1, star: 1 },
};
const SLAB = { tin: ['#c23a2a', '#ffd36b'], desk: ['#a9683a', '#8a4f2a'], city: ['#6b4a35', '#4f9a45'], space: ['#1b1f55', '#d9a441'] };
const RAIL = { tin: '#ffd36b', desk: '#3d7bff', city: '#e9e2d2', space: '#e8b64c' };

// ---------- the painted ground ----------
function ground(w) {
  const S = 1.28, c = document.createElement('canvas'); c.width = W * S; c.height = Math.round(H * S); const g = c.getContext('2d'); g.scale(S, S);
  let seed = w.n * 7919 + 13; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const rr = (x, y, ww, h, q, f) => { g.fillStyle = f; g.beginPath(); g.roundRect(x, y, ww, h, q); g.fill(); };
  if (w.id === 'tin') {
    g.fillStyle = '#1d8f94'; g.fillRect(0, 0, W, H); g.save(); g.translate(800, 200); for (let i = 0; i < 36; i++) { g.rotate(TAU / 36); g.fillStyle = i % 2 ? '#23a3a5' : '#1d8f94'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-130, 1500); g.lineTo(130, 1500); g.fill(); } g.restore();
    g.fillStyle = '#c23a2a'; g.fillRect(0, 0, 330, H); g.fillRect(1270, 0, 330, H);
    for (let i = 0; i < 26; i++) { const x = i % 2 ? 70 + r() * 190 : 1340 + r() * 190, y = r() * H; star(g, x, y, 14 + r() * 26, i % 3 ? '#ffd36b' : '#fff1d8'); }
    g.lineWidth = 12; g.strokeStyle = '#ffd36b'; g.strokeRect(330, -20, 940, H + 60); g.lineWidth = 4; g.strokeStyle = '#fff1d8'; g.strokeRect(352, -20, 896, H + 60);
    g.strokeStyle = '#ffd36b'; g.lineWidth = 9; g.beginPath(); g.arc(800, 1500, 620, 0, TAU); g.stroke();
  } else if (w.id === 'desk') {
    const planks = ['#c98a52', '#c18149', '#d1945b', '#c6864e']; for (let i = 0; i < 9; i++) { g.fillStyle = planks[i % 4]; g.fillRect(0, i * 142, W, 142); g.strokeStyle = 'rgba(90,45,15,.35)'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, i * 142); g.lineTo(W, i * 142); g.stroke(); g.lineWidth = 2; g.strokeStyle = 'rgba(110,58,22,.22)'; for (let k = 0; k < 7; k++) { const y = i * 142 + 12 + r() * 118; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= W; x += 100) g.lineTo(x, y + Math.sin(x * 0.004 + k + i) * 8); g.stroke(); } }
    g.save(); g.translate(430, 420); g.rotate(-0.06); rr(-330, -330, 660, 700, 8, '#fdf8ea'); g.strokeStyle = '#a9cfe8'; g.lineWidth = 3; for (let y = -250; y < 350; y += 44) { g.beginPath(); g.moveTo(-310, y); g.lineTo(310, y); g.stroke(); } g.strokeStyle = '#ff9a8c'; g.beginPath(); g.moveTo(-250, -330); g.lineTo(-250, 370); g.stroke(); g.restore();
    g.save(); g.translate(1160, 430); g.rotate(0.05); rr(-370, -330, 740, 700, 26, '#2c9b86'); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; for (let i = -340; i < 370; i += 48) { g.beginPath(); g.moveTo(i, -310); g.lineTo(i, 350); g.stroke(); } for (let i = -300; i < 350; i += 48) { g.beginPath(); g.moveTo(-350, i); g.lineTo(350, i); g.stroke(); } g.lineWidth = 6; g.strokeStyle = '#ffe28a'; g.strokeRect(-346, -306, 692, 652); g.restore();
    g.save(); g.translate(800, 1030); g.rotate(-0.015); rr(-400, -205, 800, 370, 10, '#fffaf0'); g.restore(); g.fillStyle = 'rgba(255,220,90,.75)'; for (const [x, y, a] of [[405, 840, -0.7], [1195, 835, 0.7]]) { g.save(); g.translate(x, y); g.rotate(a); g.fillRect(-60, -16, 120, 32); g.restore(); }
    for (const [x, y, a, f] of [[215, 1100, -0.14, '#ffe45c'], [1430, 1110, 0.1, '#8fe3ff']]) { g.save(); g.translate(x, y); g.rotate(a); rr(-95, -95, 190, 190, 4, f); g.strokeStyle = 'rgba(60,40,90,.55)'; g.lineWidth = 7; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-62, -48 + i * 34); g.lineTo(62 - i * 18, -48 + i * 34); g.stroke(); } g.restore(); }
    g.strokeStyle = 'rgba(80,38,12,.28)'; g.lineWidth = 9; for (const [x, y, q] of [[240, 905, 74]]) { g.beginPath(); g.arc(x, y, q, 0.4, TAU); g.stroke(); }
  } else if (w.id === 'city') {
    g.fillStyle = '#e8c993'; g.fillRect(0, 0, W, H); const xs = [0, 1, 2, 3, 4, 5].map((i) => 130 + i * 268), ys = [70, 300, 530, 760];
    for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) if (r() < 0.45) rr(xs[i] + 34, ys[j] + 34, 200, 162, 20, r() < 0.5 ? '#7cc46a' : '#8fd07a');
    g.fillStyle = '#5a5f78'; for (const x of xs) g.fillRect(x - 26, 0, 52, 790); for (const y of ys) g.fillRect(0, y - 26, W, 52);
    g.strokeStyle = '#ffe9a8'; g.lineWidth = 4; g.setLineDash([22, 18]); for (const x of xs) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 790); g.stroke(); } for (const y of ys) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); } g.setLineDash([]);
    g.fillStyle = '#6fbb5c'; g.fillRect(0, 800, W, H); g.fillStyle = '#7cc968'; for (let i = 0; i < 8; i++) g.fillRect(i * 200, 800, 100, H); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 7; g.strokeRect(120, 838, W - 240, 392); g.beginPath(); g.moveTo(800, 838); g.lineTo(800, 1230); g.stroke(); g.beginPath(); g.arc(800, 1034, 96, 0, TAU); g.stroke(); g.strokeRect(120, 930, 170, 208); g.strokeRect(W - 290, 930, 170, 208);
  } else {
    const q = g.createRadialGradient(800, 380, 60, 800, 480, 1150); q.addColorStop(0, '#5b46c9'); q.addColorStop(0.45, '#2f2f94'); q.addColorStop(1, '#161a55'); g.fillStyle = q; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(255,255,255,${0.25 + r() * 0.6})`; g.beginPath(); g.arc(r() * W, r() * H, 1 + r() * 2.6, 0, TAU); g.fill(); }
    g.strokeStyle = 'rgba(240,190,90,.75)'; for (let i = 0; i < 6; i++) { g.lineWidth = i % 2 ? 3 : 6; g.beginPath(); g.ellipse(800, 60, 260 + i * 190, 150 + i * 122, 0, 0, TAU); g.stroke(); }
    for (let i = 0; i < 7; i++) star(g, 80 + r() * 1440, 850 + r() * 360, 12 + r() * 16, '#ffd36b');
  }
  if (w.id === 'tin') rule(g, 800, 1030, 1, '#ffffff', 0.6); else if (w.id === 'desk') rule(g, 800, 1030, 1.05, '#4a2412', 0.8);
  // the runs: painted from the small one up to the giant and on to the glass, so the plan of the table can be read before the shot
  if (w.id !== 'tin') for (const q of [...w.branches, ...w.rows]) {
    const P = q.slice().reverse().map((p) => [p.x, p.y, RD[p.c]]), z = P[P.length - 1]; if (q[0].c >= 3) P.push([z[0], 6, z[2] * 1.3]);
    for (const [grow, col] of [[13, 'rgba(255,255,255,.92)'], [5, w.id === 'space' ? '#ffa21f' : '#ff5a4a']]) for (let i = 0; i < P.length - 1; i++) { const [ax, ay, ar] = P[i], [bx, by, br] = P[i + 1], l = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / l, ny = (bx - ax) / l, a = ar * 0.55 + grow, b = br * 0.55 + grow; g.fillStyle = col; g.beginPath(); g.moveTo(ax + nx * a, ay + ny * a); g.lineTo(bx + nx * b, by + ny * b); g.lineTo(bx - nx * b, by - ny * b); g.lineTo(ax - nx * a, ay - ny * a); g.fill(); g.beginPath(); g.arc(bx, by, b, 0, TAU); g.arc(ax, ay, a, 0, TAU); g.fill(); }
    g.fillStyle = '#fff'; for (let i = 0; i < P.length - 1; i++) { const [ax, ay, ar] = P[i], [bx, by, br] = P[i + 1], l = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / l, uy = (by - ay) / l, mx = lerp(ax, bx, ar / (ar + br) * 0.5 + 0.28), my = lerp(ay, by, ar / (ar + br) * 0.5 + 0.28), s = 7 + ar * 0.42; g.beginPath(); g.moveTo(mx + ux * s, my + uy * s); g.lineTo(mx - uy * s - ux * s * 0.5, my + ux * s - uy * s * 0.5); g.lineTo(mx + uy * s - ux * s * 0.5, my - ux * s - uy * s * 0.5); g.fill(); }
  }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
}
function rule(g, x, y, k, line, al) { // small knocks over medium knocks over big knocks over giant, and the giant breaks the glass
  g.save(); g.translate(x, y); g.scale(k, k); g.globalAlpha = al; g.lineJoin = 'round'; let q = -300; const H4 = [52, 84, 132, 200], T4 = [0.95, 0.72, 0.5, 0.3];
  for (let i = 0; i < 4; i++) { const wd = H4[i] * 0.26; g.save(); g.translate(q + wd, 96); g.rotate(T4[i]); g.fillStyle = CLASS[i]; g.strokeStyle = line; g.lineWidth = 6; g.beginPath(); g.roundRect(-wd, -H4[i], wd, H4[i], 6); g.fill(); g.stroke(); g.restore(); q += H4[i] * 0.98 + 16; }
  g.strokeStyle = line; g.lineWidth = 8; g.beginPath(); g.moveTo(-320, 100); g.lineTo(330, 100); g.stroke(); g.lineWidth = 7; g.beginPath(); g.moveTo(262, 100); g.lineTo(262, -128); g.stroke(); g.lineWidth = 4; for (const [a, l] of [[-0.6, 60], [0.1, 74], [0.7, 52], [2.4, 40], [-2.4, 44]]) { g.beginPath(); g.moveTo(262, -70); g.lineTo(262 + Math.cos(a) * l, -70 + Math.sin(a) * l); g.stroke(); }
  g.restore();
}
function star(g, x, y, s, f) { g.fillStyle = f; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? s * 0.45 : s; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill(); }

export function createView(canvas, opts = {}) {
  const ren = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!opts.film });
  ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFShadowMap; ren.toneMapping = T.NeutralToneMapping; ren.toneMappingExposure = 1.0;
  const scene = new T.Scene(); scene.fog = new T.Fog('#fff', 20, 400);
  const cam = new T.PerspectiveCamera(48, 16 / 9, 0.3, 4000), base = new T.PerspectiveCamera(48, 16 / 9, 0.3, 4000);
  const POS = new T.Vector3(0, 8.35, 4.95), LOOK = new T.Vector3(0, 0, -6.95), Q0 = new T.Quaternion();
  { const m = new T.Matrix4().lookAt(POS, LOOK, new T.Vector3(0, 1, 0)); Q0.setFromRotationMatrix(m); }
  const hemi = new T.HemisphereLight('#fff', '#888', 1.2), sun = new T.DirectionalLight('#fff', 3); scene.add(hemi, sun, sun.target);
  sun.castShadow = true; sun.shadow.mapSize.set(opts.low ? 1024 : 2048, opts.low ? 1024 : 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
  { const e = new T.Scene(), g = new T.SphereGeometry(5, 24, 16), a = g.attributes.position, c = []; for (let i = 0; i < a.count; i++) { const y = a.getY(i) / 5, k = new T.Color(y > 0.35 ? '#ffffff' : y > -0.05 ? '#8fb4d8' : '#5a4636'); if (y > 0.6) k.multiplyScalar(1.8); c.push(k.r, k.g, k.b); } g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); e.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide }))); scene.environment = new T.PMREMGenerator(ren).fromScene(e, 0.03).texture; scene.environmentIntensity = 0.3; }
  // the sky, and stars that come out as the worlds get bigger
  const skyU = { a: { value: new T.Color() }, b: { value: new T.Color() }, c: { value: new T.Color() } };
  const sky = new T.Mesh(new T.SphereGeometry(1, 32, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: skyU, vertexShader: 'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 v;uniform vec3 a,b,c;void main(){float y=normalize(v).y;vec3 k=y>0.?mix(b,a,pow(y,.6)):mix(b,c,pow(-y,.5));gl_FragColor=vec4(k,1.);}' }));
  sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);
  const starG = new T.BufferGeometry(); { const p = []; let s = 9; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 900; i++) { const y = r() * 1.7 - 0.7, a = r() * TAU, q = Math.sqrt(Math.max(0, 1 - y * y)); p.push(q * Math.cos(a), y, q * Math.sin(a)); } starG.setAttribute('position', new T.Float32BufferAttribute(p, 3)); }
  const stars = new T.Points(starG, new T.PointsMaterial({ color: '#fff', size: 2.4, sizeAttenuation: false, transparent: true, depthWrite: false, depthTest: false, fog: false })); stars.renderOrder = -9; stars.frustumCulled = false; scene.add(stars);

  // one material for everything that stands; it opens a window round the ball when something is in front of it
  const cut = { uBall: { value: new T.Vector4(0, 0, 1e9, 1) } };
  const toy = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0 });
  toy.onBeforeCompile = (s) => { s.uniforms.uBall = cut.uBall; s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform vec4 uBall;\nvoid main() {\n if (vViewPosition.z < uBall.z) { float d = distance(gl_FragCoord.xy, uBall.xy) / uBall.w; if (d < 1.0 && fract(52.9829 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715)))) > smoothstep(0.55, 1.0, d) * 0.9 + 0.12) discard; }'); };
  const hot = toy.clone(); hot.color.setScalar(1.75); hot.onBeforeCompile = toy.onBeforeCompile; hot.customProgramCacheKey = toy.customProgramCacheKey = () => 'toy';
  const plain = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 });

  // ---------- one world ----------
  function buildWorld(n, seed) { const g = building(n, seed); let q; while (!(q = g.next()).done); return q.value; }
  function* building(n, seed) { // in slices, a few milliseconds a frame
    yield* slices(n, seed);
    const w = makeWorld(n, seed), g = new T.Group(), v = { n, id: w.id, w, g, things: [], env: ENV[w.id] };
    const b = new Build(), [side, edge] = SLAB[w.id], rail = RAIL[w.id];
    b.box(18.4, 0.9, 13.5, side, 0, -0.92, -6.65, { glow: 0.8 }); b.box(18.6, 0.16, 13.7, edge, 0, -0.17, -6.65, { glow: 0.95 });
    const railX = [wx(w.x0) - 0.18, wx(w.x1) + 0.18]; for (const x of railX) { b.box(0.34, 0.42, 12.9, rail, x, 0, -6.4, { glow: 0.95 }); b.box(0.36, 0.06, 12.9, '#ffffff', x, 0.42, -6.4, { glow: 0.95 }); }
    for (const x of [-8.35, 8.35]) { b.box(0.3, 5.2, 0.3, rail, x, 0, -12.86); b.ball(0.24, '#ffffff', x, 5.35, -12.86); } b.box(17, 0.22, 0.3, rail, 0, 5.05, -12.86, { glow: 1 }); b.box(17, 0.16, 0.3, rail, 0, 0, -12.86, { glow: 1 });
    pedestal(b, w.id);
    yield; const body = new T.Mesh(b.done(), plain); body.receiveShadow = body.castShadow = true; g.add(body); v.body = body;
    const top = new T.Mesh(new T.PlaneGeometry(16, 12.7).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ map: ground(w), roughness: w.id === 'desk' ? 0.55 : 0.7 })); top.position.set(0, 0.004, -6.35); top.receiveShadow = true; g.add(top); v.top = top;
    yield; ren.initTexture(top.material.map); yield;
    for (const p of w.props) { if (v.things.length % 3 === 2) yield; const m = model(p.id, p.c, p.kind, Math.floor(p.x * 7 + p.y * 3)), o = new T.Mesh(m.geo, toy); o.position.set(wx(p.x), 0, wz(p.y)); o.rotation.order = 'YXZ'; const yaw = p.kind === 'roll' ? (p.x % 7) - 3 : p.id === 'city' ? 0 : p.c === 0 && p.id === 'tin' ? 0 : ((p.x * 13 + p.y) % 9 - 4) * 0.08; o.castShadow = o.receiveShadow = true; g.add(o); v.things.push({ o, pal: m.pal, yaw, wob: 0, wv: 0, l: 0, seen: 0 }); }
    // the glass
    const c = document.createElement('canvas'); c.width = 1360; c.height = 400; v.cc = c.getContext('2d'); v.ct = new T.CanvasTexture(c); v.ct.colorSpace = T.SRGBColorSpace; shine(v.cc);
    v.pane = new T.Mesh(new T.PlaneGeometry(16.6, 4.95), new T.MeshBasicMaterial({ map: v.ct, transparent: true, depthWrite: false, fog: false })); v.pane.position.set(0, 2.55, -12.74); v.pane.renderOrder = 3; g.add(v.pane);
    v.exit = new T.Group(); for (let i = 0; i < 3; i++) { const s = new T.Shape(); const a = 1.5; s.moveTo(-a, 0); s.lineTo(0, a * 0.8); s.lineTo(a, 0); s.lineTo(a, -0.55); s.lineTo(0, a * 0.8 - 0.55); s.lineTo(-a, -0.55); const m = new T.Mesh(new T.ShapeGeometry(s).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, fog: false })); m.position.set(0, 0.03, -9.6 - i * 1.1); v.exit.add(m); } g.add(v.exit);
    if (w.id === 'desk') { const tinTable = new T.Group(); tinTable.applyMatrix4(NEST); v.toySpot = tinTable; g.add(tinTable); }
    return v;
  }
  function pedestal(b, id) { const x = -10.5, z = -5.35; // what the table before stands on
    if (id === 'desk') { const c = ['#ff5a3c', '#1fb5a3', '#ffc42e', '#3d7bff']; for (let i = 0; i < 4; i++) { b.box(1.7 - i * 0.16, 0.36, 1.3 - i * 0.1, c[i], x, i * 0.42, z, { ry: YAW + i * 0.12, glow: 1 }); b.box(1.62 - i * 0.16, 0.24, 1.32 - i * 0.1, '#fff6e0', x + 0.05, 0.06 + i * 0.42, z, { ry: YAW + i * 0.12, glow: 1 }); } }
    else if (id === 'city') { b.box(1.15, 1.62, 1.0, '#ff7d4d', x, 0, z, { ry: YAW }); b.box(1.3, 0.1, 1.12, '#fff1d8', x, 1.6, z, { ry: YAW, glow: 1 }); for (let j = 0; j < 4; j++) for (let i = -1; i < 2; i++) b.box(0.2, 0.2, 1.04, '#ffe9a8', x + Math.cos(YAW) * i * 0.34, 0.15 + j * 0.36, z + -Math.sin(YAW) * i * 0.34, { ry: YAW, glow: 1 }); }
    else if (id === 'space') { b.ball(0.92, '#3f8fff', x, 0.76, z, { glow: 0.95 }); for (let i = 0; i < 8; i++) { const a = i * 2.4, e = 1 - 2 * (i + 0.5) / 8; b.ball(0.38, '#56c25a', x + Math.cos(a) * Math.sqrt(1 - e * e) * 0.62, 0.76 + e * 0.62, z + Math.sin(a) * Math.sqrt(1 - e * e) * 0.62, { glow: 0.95 }); } } }
  function shine(g) { g.clearRect(0, 0, 1360, 400); const q = g.createLinearGradient(0, 0, 0, 400); q.addColorStop(0, 'rgba(225,245,255,.30)'); q.addColorStop(1, 'rgba(225,245,255,.10)'); g.fillStyle = q; g.fillRect(0, 0, 1360, 400); g.fillStyle = 'rgba(255,255,255,.16)'; for (const [x, w] of [[120, 90], [250, 26], [820, 130], [1000, 30]]) { g.beginPath(); g.moveTo(x, 400); g.lineTo(x + 180, 0); g.lineTo(x + 180 + w, 0); g.lineTo(x + w, 400); g.fill(); } }
  function crackAt(v, x, power) { const g = v.cc, cx = clamp((x / W) * 1360, 20, 1340), cy = 400 - clamp(60 + power * 11 + Math.random() * 60, 40, 330), n = 7 + power, L = 26 + power * 17; g.lineCap = 'round';
    for (let i = 0; i < n; i++) { let a = i / n * TAU + Math.random() * 0.4, px = cx, py = cy; const len = L * (0.6 + Math.random() * 0.8), k = 5; for (let j = 0; j < k; j++) { const nx = px + Math.cos(a) * len / k, ny = py + Math.sin(a) * len / k; g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = (k - j) * (0.5 + power * 0.09); g.beginPath(); g.moveTo(px, py); g.lineTo(nx, ny); g.stroke(); if (j && Math.random() < 0.6) { const t = a + 1.5; g.lineWidth = 1.4; g.beginPath(); g.moveTo(nx, ny); g.lineTo(nx + Math.cos(t) * len * 0.22, ny + Math.sin(t) * len * 0.22); g.stroke(); } px = nx; py = ny; a += (Math.random() - 0.5) * 0.7; } }
    g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.arc(cx, cy, 5 + power * 1.6, 0, TAU); g.fill(); v.ct.needsUpdate = true; }
  function setNear(v, on) { v.body.castShadow = on; for (const t of v.things) t.o.castShadow = on; }
  function drop(v) { if (!v) return; scene.remove(v.g); v.top.material.map.dispose(); v.top.material.dispose(); v.top.geometry.dispose(); v.body.geometry.dispose(); v.ct.dispose(); v.pane.material.dispose(); }

  // ---------- loose stuff: rubble, dust, rings ----------
  const N = 1700, box = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ roughness: 0.55 }), N); box.castShadow = true; box.receiveShadow = true; box.frustumCulled = false; scene.add(box);
  const D = Array.from({ length: N }, () => ({ on: false })); let di = 0; const m4 = new T.Matrix4(), q4 = new T.Quaternion(), e3 = new T.Euler(), v3 = new T.Vector3(), s3 = new T.Vector3(), col = new T.Color();
  const zero = new T.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < N; i++) { box.setMatrixAt(i, zero); box.setColorAt(i, col.set('#fff')); }
  function chunk(x, y, z, vx, vy, vz, sx, sy, sz, c, life = 5) { const i = di; di = (di + 1) % N; const d = D[i]; Object.assign(d, { on: true, x, y, z, vx, vy, vz, sx, sy, sz, a: Math.random() * 6, b: Math.random() * 6, wa: (Math.random() - 0.5) * 16, wb: (Math.random() - 0.5) * 16, t: 0, life: life * (0.7 + Math.random() * 0.6) }); box.setColorAt(i, col.set(c)); box.instanceColor.needsUpdate = true; }
  const NP = 260, puff = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), new T.MeshStandardMaterial({ roughness: 1, flatShading: true, transparent: true, opacity: 0.88 }), NP); puff.frustumCulled = false; scene.add(puff); const PF = Array.from({ length: NP }, () => ({ on: false })); let pi = 0; for (let i = 0; i < NP; i++) { puff.setMatrixAt(i, zero); puff.setColorAt(i, col.set('#fff')); }
  function dust(x, y, z, s, c, vx = 0, vy = 0.6, vz = 0, life = 0.7) { const i = pi; pi = (pi + 1) % NP; Object.assign(PF[i], { on: true, x, y, z, vx, vy, vz, s, t: 0, life: life * (0.7 + Math.random() * 0.6), a: Math.random() * 6 }); puff.setColorAt(i, col.set(c)); puff.instanceColor.needsUpdate = true; }
  const rings = Array.from({ length: 14 }, () => { const m = new T.Mesh(new T.RingGeometry(0.82, 1, 48).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, fog: false })); m.visible = false; m.renderOrder = 4; scene.add(m); return { m, t: 1, d: 1, s: 1 }; }); let ri = 0;
  function ring(x, z, s, c, d = 0.4, y = 0.06) { const r = rings[ri = (ri + 1) % rings.length]; r.m.position.set(x, y, z); r.m.material.color.set(c); r.t = 0; r.d = d; r.s = s; r.m.visible = true; }

  // ---------- the ball and the hand ----------
  const bc = document.createElement('canvas'); bc.width = 256; bc.height = 128; { const g = bc.getContext('2d'); g.fillStyle = '#ff0f9b'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#ffffff'; g.fillRect(0, 48, 256, 32); for (let i = 0; i < 2; i++) { star(g, 64 + i * 128, 22, 15, '#ffffff'); star(g, 64 + i * 128, 106, 15, '#ffffff'); } } // nothing else is this pink
  const bt = new T.CanvasTexture(bc); bt.colorSpace = T.SRGBColorSpace;
  const ball = new T.Mesh(new T.SphereGeometry(R * K, 32, 20), new T.MeshStandardMaterial({ map: bt, roughness: 0.16, metalness: 0.05, emissive: '#ffffff', emissiveMap: bt, emissiveIntensity: 0.42, envMapIntensity: 1.6 })); ball.castShadow = true; scene.add(ball);
  const rim = new T.Mesh(new T.RingGeometry(1.14, 1.62, 40).rotateX(-Math.PI / 2).scale(R * K, 1, R * K), new T.MeshBasicMaterial({ color: '#2a0a3a', transparent: true, opacity: 0.55, depthTest: false, depthWrite: false, fog: false })); rim.renderOrder = 5; scene.add(rim);
  const halo = new T.Mesh(new T.RingGeometry(1.2, 1.46, 40).rotateX(-Math.PI / 2).scale(R * K, 1, R * K), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85, depthTest: false, depthWrite: false, fog: false })); halo.renderOrder = 6; scene.add(halo);
  const TR = 30, tp = new Float32Array(TR * 6), tc = new Float32Array(TR * 8), tg = new T.BufferGeometry(); tg.setAttribute('position', new T.BufferAttribute(tp, 3)); tg.setAttribute('color', new T.BufferAttribute(tc, 4)); { const ix = []; for (let i = 0; i < TR - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); tg.setIndex(ix); }
  const trail = new T.Mesh(tg, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, fog: false })); trail.frustumCulled = false; trail.renderOrder = 5; scene.add(trail); const hist = [];
  const hand = new T.Group(), flips = []; scene.add(hand);
  for (let i = 0; i < 2; i++) {
    const s = i ? -1 : 1, g = new T.Group(); g.position.set(-s * PX * K, 0.05, 0); hand.add(g);
    const bar = (r0, r1, h, c, y) => { const q = new T.Shape(), L = FL * K; q.absarc(0, 0, r0, Math.PI / 2, Math.PI * 1.5); q.absarc(L, 0, r1, -Math.PI / 2, Math.PI / 2); const e = new T.ExtrudeGeometry(q, { depth: h, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 14 }).rotateX(-Math.PI / 2); const m = new T.Mesh(e, new T.MeshStandardMaterial({ color: c, roughness: 0.3, emissive: c, emissiveIntensity: 0.18 })); m.position.y = y; m.castShadow = m.receiveShadow = true; return m; };
    const f = new T.Group(); f.add(bar(0.16, FR * K, 0.3, '#ffffff', 0.03), bar(0.115, FR * K * 0.55, 0.12, '#ff2f3f', 0.32)); g.add(f); flips.push(f);
    const b = new Build(); b.cyl(0.125, 0.125, 0.56, '#ff2f3f', 0, 0, 0, { glow: 1 }); b.cyl(0.08, 0.08, 0.61, '#ffffff', 0, 0, 0, { glow: 1 }); const L = Math.hypot(...WING) * K, a = Math.atan2(WING[1], s * WING[0]);
    b.box(L, 0.4, FR * 2 * K, '#ff2f3f', Math.cos(a) * L / 2, 0, Math.sin(a) * L / 2, { ry: -a, glow: 1 }); b.cyl(FR * K * 1.15, FR * K * 1.15, 0.44, '#ffffff', Math.cos(a) * L, 0, Math.sin(a) * L, { glow: 1 });
    b.box(PX * K * 1.1, 0.03, 0.12, '#ffffff', s * PX * K * 0.55, -0.03, 0.62, { glow: 0.95 }); b.box(0.12, 0.03, 0.62, '#ffffff', 0, -0.03, 0.31, { glow: 0.95 });
    const m = new T.Mesh(b.done(), plain); m.castShadow = true; g.add(m);
  }
  const shards = []; // big pieces of glass
  const shardG = new T.BufferGeometry(); shardG.setAttribute('position', new T.Float32BufferAttribute([0, 0.6, 0, -0.45, -0.3, 0, 0.5, -0.25, 0], 3)); const NS = 260, shard = new T.InstancedMesh(shardG, new T.MeshBasicMaterial({ color: '#e8f9ff', side: T.DoubleSide, transparent: true, opacity: 0.75, fog: false, depthWrite: false }), NS); shard.frustumCulled = false; for (let i = 0; i < NS; i++) shard.setMatrixAt(i, zero); scene.add(shard);

  // ---------- after ----------
  const rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: opts.low ? 0 : 4 }), comp = new EffectComposer(ren, rt); comp.addPass(new RenderPass(scene, cam)); const bloom = new UnrealBloomPass(new T.Vector2(4, 4), 0.2, 0.45, 1.05); comp.addPass(bloom); comp.addPass(new OutputPass());
  let vw = 1, vh = 1, pr = 1;
  function size(w, h) { vw = w; vh = h; pr = Math.min(2, opts.pr || window.devicePixelRatio || 1); ren.setPixelRatio(pr); ren.setSize(w, h, false); comp.setPixelRatio(pr); comp.setSize(w, h); bloom.setSize(w * pr / 2, h * pr / 2);
    for (const c of [cam, base]) { c.aspect = w / h; c.fov = w / h < 1.6 ? 2 * Math.atan(Math.tan(24 * Math.PI / 180) * 1.6 / (w / h)) * 180 / Math.PI : 48; c.updateProjectionMatrix(); } }

  const V = { cam: base, ren, near: null, far: null, old: null, ready: null, tr: null, shake: 0, sx: 0, sy: 0, open: 0, flash: 0, tl: 0 };
  function pose(c, m, s) { c.position.copy(POS).applyMatrix4(m); const p = new T.Vector3(), q = new T.Quaternion(), k = new T.Vector3(); m.decompose(p, q, k); c.quaternion.copy(q).multiply(Q0); c.near = 0.3 * s; c.far = 4000 * s; c.updateProjectionMatrix(); c.updateMatrixWorld(); }
  const I = new T.Matrix4();
  V.reset = (seed) => { for (const s of V.resetting(seed)) void s; };
  V.resetting = function* (seed) { for (const v of [V.near, V.far, V.old, V.ready]) drop(v); V.seed = seed; V.old = V.ready = V.tr = V.making = null; V.later = 0; V.near = yield* building(0, seed); yield 20; V.far = yield* building(1, seed); yield 20; V.ready = yield* building(2, seed); yield 10; V.far.g.applyMatrix4(NEST_INV); setNear(V.near, true); setNear(V.far, false); setNear(V.ready, false); scene.add(V.near.g, V.far.g); hist.length = 0; V.open = 0; for (const d of D) d.on = false; for (let i = 0; i < N; i++) box.setMatrixAt(i, zero); box.instanceMatrix.needsUpdate = true; env(V.near.env, V.near.env, 0, 1); pose(base, I, 1); };
  const cA = new T.Color(), cB = new T.Color(); const mix = (t, a, b, k) => t.copy(cA.set(a)).lerp(cB.set(b), k);
  function env(a, b, k, s) { mix(skyU.a.value, a.top, b.top, k); mix(skyU.b.value, a.mid, b.mid, k); mix(skyU.c.value, a.low, b.low, k); mix(scene.fog.color, a.fog, b.fog, k); scene.fog.near = 26 * s; scene.fog.far = 640 * s; mix(sun.color, a.sun, b.sun, k); sun.intensity = lerp(a.si, b.si, k) * 0.72; mix(hemi.color, a.hs, b.hs, k); mix(hemi.groundColor, a.hg, b.hg, k); hemi.intensity = lerp(a.hi, b.hi, k) * 0.62; stars.material.opacity = lerp(a.star, b.star, k); }
  function light(x, y, z, s) { sun.target.position.set(x, y, z); sun.position.set(x - 9 * s, y + 13 * s, z + 5.5 * s); const c = sun.shadow.camera, e = 11.5 * s; if (c.right !== e) { Object.assign(c, { left: -e, right: e, top: 10.5 * s, bottom: -10.5 * s, near: 0.5 * s, far: 40 * s }); c.updateProjectionMatrix(); } sun.shadow.normalBias = 0.03 * s; }

  // ---------- what the rules report ----------
  V.event = (e, S) => {
    const x = e.x === undefined ? 0 : wx(e.x), z = e.y === undefined ? 0 : wz(e.y), nv = V.near; if (V.tr && e.type !== 'land' && e.type !== 'hand') return;
    if (e.type === 'hit') { const c = nv.things[S.props.indexOf(e.p)]; if (c) { c.wv += 3.5; ring(x, z, 0.35 + e.v / 2600, e.went ? '#fff3b0' : '#ffffff', 0.28, 0.25); for (let i = 0; i < 5; i++) chunk(x, 0.3, z, (Math.random() - 0.5) * 3, 1.5 + Math.random() * 2, (Math.random() - 0.5) * 3, 0.05, 0.05, 0.05, c.pal[i % 3], 0.7); } V.shake = Math.max(V.shake, e.v / 26000); }
    else if (e.type === 'lean') { const c = nv.things[S.props.indexOf(e.p)]; if (c) c.wv += 5; }
    else if (e.type === 'tip') { ring(x, z, RD[e.p.c] * K * 3.4, CLASS[e.p.c], 0.35); }
    else if (e.type === 'down') crumble(nv, S, e);
    else if (e.type === 'press') { crackAt(nv, e.x, 3 + e.p.c); V.shake = Math.max(V.shake, 0.05 + e.p.c * 0.02); ring(x, -12.6, 1.6, '#ffffff', 0.4, 0.1); }
    else if (e.type === 'glass') { crackAt(nv, e.x, e.power); V.shake = Math.max(V.shake, 0.02 + e.power * 0.011); for (let i = 0; i < 4 + e.power * 2; i++) shardOut(x + (Math.random() - 0.5) * (0.3 + e.power * 0.1), 0.4 + Math.random() * (0.5 + e.power * 0.2), -12.6, 0.18 + Math.random() * 0.2, 1); }
    else if (e.type === 'open') { nv.pane.visible = false; for (let i = 0; i < 230; i++) shardOut((Math.random() - 0.5) * 16, Math.random() * 4.8, -12.75, 0.5 + Math.random() * 0.9, -1); V.shake = 0.3; V.flash = 1; }
    else if (e.type === 'blast') { for (let i = 0; i < 44; i++) { const a = Math.random() * TAU, q = 3 + Math.random() * 8; dust(x, 0.5, z, 0.2 + Math.random() * 0.36, ['#fff7c8', '#ffc93a', '#ff7a1f', '#ff3b30'][i % 4], Math.cos(a) * q, 1 + Math.random() * 4, Math.sin(a) * q, 0.6); } ring(x, z, 2.6, '#ffd36b', 0.45); V.shake = Math.max(V.shake, 0.17); for (let i = 0; i < 22; i++) chunk(x, 0.6, z, (Math.random() - 0.5) * 12, 3 + Math.random() * 6, (Math.random() - 0.5) * 12, 0.1, 0.12, 0.08, ['#ff2b2b', '#fff1d8', '#2b2f3a'][i % 3]); const t = nv.things[S.props.indexOf(e.p)]; if (t) t.o.visible = false; }
    else if (e.type === 'hand' && e.v > 500) { ring(x, z, 0.3 + e.v / 4200, '#ffffff', 0.22, 0.25); V.shake = Math.max(V.shake, e.v / 52000); }
    else if (e.type === 'swat') { ring(x, z, 0.8, '#ff3b30', 0.35, 0.25); V.shake = Math.max(V.shake, 0.08); }
    else if (e.type === 'lost') { for (let i = 0; i < 10; i++) dust(x + (Math.random() - 0.5) * 0.6, 0.1, 0.1, 0.12 + Math.random() * 0.14, '#ffffff', (Math.random() - 0.5) * 2, 1 + Math.random(), 0.5, 0.5); }
    else if (e.type === 'serve') ring(x, z, 0.8, '#ffffff', 0.4);
    else if (e.type === 'land') { ring(x, z, 2.6, '#ffffff', 0.5); ring(x, z, 1.4, '#ffffff', 0.35); V.shake = 0.24; for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; dust(x + Math.cos(a) * 0.3, 0.1, z + Math.sin(a) * 0.3, 0.22 + Math.random() * 0.2, '#fff4e0', Math.cos(a) * 4.2, 0.9, Math.sin(a) * 4.2, 0.6); } }
    else if (e.type === 'out') leave(e, S);
  };
  function shardOut(x, y, z, s, dir) { const q = shards.length < NS ? shards.push({}) - 1 : (V.si = ((V.si || 0) + 1) % NS); Object.assign(shards[q], { on: true, x, y, z, vx: x * 0.25 * (dir < 0 ? 1 : 0.2) + (Math.random() - 0.5) * 4, vy: 1 + Math.random() * 4, vz: dir * (1.5 + Math.random() * 6) * (dir > 0 ? 0.4 : 1), s, a: Math.random() * 6, b: Math.random() * 6, wa: (Math.random() - 0.5) * 9, wb: (Math.random() - 0.5) * 9, t: 0 }); }
  function crumble(v, S, e) { // it breaks up along its own length where it came down
    const p = e.p, t = v.things[S.props.indexOf(p)]; if (!t) return; t.o.visible = false; if (p.kind === 'blast') return;
    const h = HT[p.c] * K, r = RD[p.c] * K, th = p.ang || 0, n = [5, 9, 15, 30, 60][p.c], X = wx(p.x), Z = wz(p.y), roll = p.kind === 'roll';
    for (let i = 0; i < n; i++) { const a = roll ? 0 : (i + Math.random()) / n * h, up = Math.cos(th) * a, out = Math.sin(th) * a, off = (Math.random() - 0.5) * r * 1.6, s = r * (0.35 + Math.random() * 0.55), sp = 0.4 + (roll ? 1.5 : a / h * 2.2) * (e.why === 'flat' ? 0.7 : 1);
      chunk(X + p.fx * out - p.fy * off, up + 0.1 + Math.random() * r, Z + p.fy * out + p.fx * off, p.fx * sp + (Math.random() - 0.5) * 2, 0.6 + Math.random() * (1.2 + p.c * 0.35), p.fy * sp + (Math.random() - 0.5) * 2, s, s * (0.5 + Math.random() * 0.6), s * (0.6 + Math.random() * 0.5), col.set(t.pal[i % 3]).multiplyScalar(0.72), 1.1 + p.c * 0.35); }
    const dc = v.id === 'space' ? '#b9b2ff' : v.id === 'city' ? '#f3e3cc' : '#fff1dc'; for (let i = 0; i < (e.why === 'glass' ? 2 + p.c * 2 : 2 + p.c * 4); i++) { const a = Math.random() * h * (roll ? 0.2 : e.why === 'glass' ? 0.5 : 1), sd = Math.random() < 0.5 ? -1 : 1; dust(X + p.fx * Math.sin(th) * a, 0.12 + Math.cos(th) * a, Z + p.fy * Math.sin(th) * a, r * (0.7 + Math.random() * 0.6) * [1, 0.9, 0.62, 0.46, 0.4][p.c], dc, -p.fy * sd * (1 + p.c * 0.6) * (0.5 + Math.random()), 0.5 + Math.random() * 0.8, p.fx * sd * (1 + p.c * 0.6) * (0.5 + Math.random()), 0.42 + p.c * 0.1); }
    V.shake = Math.max(V.shake, [0.006, 0.016, 0.05, 0.14, 0.26][p.c]);
  }
  // ---------- breaking out ----------
  function leave(e, S) {
    if (V.old) drop(V.old); V.old = V.near; V.near = V.far; if (V.making) { let q; while (!(q = V.making.next()).done); V.ready = q.value; V.making = null; setNear(V.ready, false); } V.far = V.ready; V.ready = null; if (V.far) { V.far.g.applyMatrix4(NEST_INV); scene.add(V.far.g); }
    // from now on the next table is the measure of things; the old one hangs in its place inside it
    V.old.g.matrixAutoUpdate = true; V.old.g.position.set(0, 0, 0); V.old.g.applyMatrix4(NEST); V.near.g.position.set(0, 0, 0); V.near.g.quaternion.identity(); V.near.g.scale.set(1, 1, 1);
    const from = new T.Vector3(wx(e.x), R * K, wz(e.y)).applyMatrix4(NEST); V.tr = { t: 0, from, dir: new T.Vector3(e.vx, 0, e.vy).normalize().applyQuaternion(new T.Quaternion().setFromEuler(new T.Euler(0, YAW, 0))), a: V.old.env, b: V.near.env, id: V.old.id, dur: S.OUT };
    for (const d of D) if (d.on) { v3.set(d.x, d.y, d.z).applyMatrix4(NEST); d.x = v3.x; d.y = v3.y; d.z = v3.z; d.vx *= RATIO; d.vy *= RATIO; d.vz *= RATIO; d.sx *= RATIO; d.sy *= RATIO; d.sz *= RATIO; d.tiny = true; }
    for (const d of shards) if (d.on) { v3.set(d.x, d.y, d.z).applyMatrix4(NEST); d.x = v3.x; d.y = v3.y; d.z = v3.z; d.vx *= RATIO; d.vy *= RATIO; d.vz *= RATIO; d.s *= RATIO; d.tiny = true; }
    for (const p of PF) p.on = false; hist.length = 0; setNear(V.near, true); setNear(V.old, true); V.open = 0;
  }
  const mt = new T.Matrix4(), pA = new T.Vector3(), qA = new T.Quaternion(), sA = new T.Vector3(), qI = new T.Quaternion(); NEST.decompose(pA, qA, sA);
  function transition(dt) {
    const tr = V.tr; tr.t += dt; const u = clamp(tr.t / tr.dur, 0, 1), k = ease(clamp((u - 0.05) / 0.87, 0, 1)), s = Math.exp(lerp(Math.log(RATIO), 0, k));
    // first straight back, so the table he was on shrinks to a toy in the middle of the picture; then round to face the new one
    pA.setFromMatrixPosition(NEST); const k2 = ease(clamp((u - 0.42) / 0.52, 0, 1)); mt.compose(v3.copy(pA).multiplyScalar(1 - k2), q4.copy(qA).slerp(qI, k2), s3.set(s, s, s)); pose(base, mt, s); env(tr.a, tr.b, k, s);
    if (s < 0.3) light(pA.x, pA.y, pA.z, Math.max(s, RATIO) * 1.6); else light(lerp(pA.x, 0, k2), 0, lerp(pA.z, -6.35, k2), Math.max(1, s));
    // the ball flies out through the hole, hangs in front of him while the world shrinks round it, and drops onto the new table
    const land = tr.land || (tr.land = new T.Vector3(0, R * K, wz(YARD + 10))), b = ball.position; b.set(Math.sin(tr.t * 1.7) * 0.5, 0.75 + Math.sin(tr.t * 2.3) * 0.25, -8.2).multiplyScalar(s).applyQuaternion(base.quaternion).add(base.position);
    const start = v3.copy(tr.from).addScaledVector(tr.dir, 9 * RATIO * tr.t); start.y += 5 * RATIO * tr.t; const out = clamp(tr.t / 0.75, 0, 1), fall = clamp((u - 0.8) / 0.17, 0, 1); b.lerpVectors(start, b, out * out * (3 - 2 * out)); b.lerp(land, fall * fall);
    ball.scale.setScalar(lerp(RATIO, s, out)); ball.rotation.x -= dt * 14; halo.visible = rim.visible = false; ball.visible = true; V.sc = s;
    if (tr.id === 'space' && V.near.toySpot && !tr.toy && k > 0.42) { tr.toy = true; V.old.g.visible = false; const v = V.tinToy || (V.tinToy = buildWorld(0, V.seed)); v.g.position.set(0, 0, 0); v.pane.visible = false; v.things.forEach((t, i) => { t.o.visible = v.w.props[i].c < 2 && i % 3 !== 0; }); V.near.toySpot.add(v.g); V.near.toySpot.userData.pop = 1; }
    if (u >= 1) { V.tr = null; V.sc = 1; ball.scale.setScalar(1); pose(base, I, 1); env(V.near.env, V.near.env, 0, 1); light(0, 0, -6.35, 1); for (const d of D) if (d.tiny) d.on = false; for (let i = 0; i < shards.length; i++) if (shards[i].tiny) shards[i].on = false; V.later = 0.9; }
  }

  const dq = new T.Quaternion(), ax = new T.Vector3();
  V.frame = (S, dt, now) => {
    if (!V.near) return; V.sc = V.tr ? V.sc || RATIO : 1;
    if (V.tr) transition(dt); else light(0, 0, -6.35, 1);
    // the world after next is built a moment after landing, while nothing is happening
    if (V.later > 0) { V.later -= dt; if (V.later <= 0) V.making = building(V.near.n + 2, V.seed); }
    if (V.making) { const t0 = performance.now(); let q; do q = V.making.next(); while (!q.done && performance.now() - t0 < 1.5); if (q.done) { V.ready = q.value; V.making = null; setNear(V.ready, false); } }
    // the things
    const nv = V.near; if (S.state !== 'attract0') for (let i = 0; i < nv.things.length && nv.n === S.n; i++) {
      const p = S.props[i], t = nv.things[i], o = t.o; if (!p || p.s === 2) { if (p && p.s === 2 && o.visible) o.visible = false; continue; }
      t.wv += (-190 * t.wob - 9 * t.wv) * dt; t.wob += t.wv * dt; const x = wx(p.x), z = wz(p.y);
      if (p.s === 0) { const l = Math.hypot(p.lx, p.ly); t.l += (l - t.l) * Math.min(1, dt * 14); if (t.l > 0.004 || Math.abs(t.wob) > 0.001) tilt(o, x, z, l ? p.lx / l : 0, l ? p.ly / l : 1, t.l * 0.2 + t.wob * 0.035, RD[p.c] * K, t.yaw); else { o.position.set(x, 0, z); o.rotation.set(0, t.yaw, 0); } }
      else if (p.s === 1) { o.material = hot; const th = Math.max(t.l * 0.2, fallAngle(p)) + (p.hold > 0 ? Math.sin(now * 60) * 0.006 : 0); tilt(o, x, z, p.fx, p.fy, th, RD[p.c] * K, t.yaw); }
      else if (p.s === 3) { const r = RD[p.c] * K * 1.25; o.position.set(x, 0, z); ax.set(p.fy, 0, -p.fx); t.ra = (t.ra || 0) + 7.6 * dt / r * S.tempo; dq.setFromAxisAngle(ax, t.ra); q4.setFromAxisAngle(v3.set(0, 1, 0), Math.atan2(p.fx, p.fy)); o.quaternion.copy(dq).multiply(q4); v3.set(0, r, 0).applyQuaternion(o.quaternion); o.position.set(x - v3.x, r - v3.y, z - v3.z); }
      else if (p.s === 4) { const k = 1 + 0.12 * Math.sin(p.t * 60) + p.t * 0.5; o.scale.setScalar(k); }
    }
    // the hand: exactly where the rules have it, which is where the mouse is
    const h = S.hand, sc = V.tr ? V.sc : 1; hand.visible = S.state !== 'attract0';
    if (V.tr) { mt.compose(base.position, base.quaternion, s3.set(sc, sc, sc)); v3.set(wx(h.x), 0.0, wz(h.y)).sub(POS).applyQuaternion(qI.copy(Q0).invert()); const near = lerp(1, 0.6, Math.min(1, V.tr.t * 3, (V.tr.dur - V.tr.t) * 3)); hand.position.copy(v3.multiplyScalar(sc * near).applyQuaternion(base.quaternion)).add(base.position); hand.quaternion.copy(base.quaternion).multiply(qI); qI.identity(); hand.scale.setScalar(sc * near); } else { hand.position.set(wx(h.x), 0, wz(h.y)); hand.quaternion.identity(); hand.scale.setScalar(1); }
    flips[0].parent.position.x = -h.px * K; flips[1].parent.position.x = h.px * K; flips[0].rotation.y = -h.a[0]; flips[1].rotation.y = Math.PI + h.a[1];
    // the ball
    const b = S.ball; if (!V.tr) {
      ball.visible = !!b || V.fall > 0; halo.visible = rim.visible = !!b;
      if (b) { V.fall = 0; const hop = b.hop > 0 ? Math.sin((1 - b.hop / 0.42) * Math.PI) * 0.7 : 0; ball.position.set(wx(b.x), R * K + hop, wz(b.y)); const v = Math.hypot(b.vx, b.vy); if (v > 1) { ax.set(b.vy / v, 0, -b.vx / v); dq.setFromAxisAngle(ax, v / R * dt * S.tempo); ball.quaternion.premultiply(dq); }
        halo.position.set(ball.position.x, 0.03, ball.position.z); rim.position.copy(halo.position); const hot = v > HARD; halo.material.color.set(hot ? '#ffcf3a' : '#ffffff'); V.hot = hot; V.lv = [b.vx * K, b.vy * K];
        hist.unshift([ball.position.x, ball.position.z, hot ? clamp((v - HARD) / 1000, 0.2, 1) : 0]); }
      else if (V.fall > 0) { V.fall -= dt; V.fv = (V.fv || 0) + 26 * dt; ball.position.x += V.lv[0] * dt; ball.position.z += Math.max(2, V.lv[1]) * dt; ball.position.y -= V.fv * dt; } else hist.length = 0;
      if (b) { V.fall = 0.8; V.fv = 0; }
    }
    if (!b) hist.length = Math.max(0, hist.length - 2); if (hist.length > TR) hist.length = TR;
    for (let i = 0; i < TR; i++) { const a = hist[Math.min(i, hist.length - 1)], c = hist[Math.min(i + 1, hist.length - 1)], j = i * 6, q = i * 8; if (!a) { for (let k = 0; k < 6; k++) tp[j + k] = 0; for (let k = 0; k < 8; k++) tc[q + k] = 0; continue; } let dx = a[0] - (c ? c[0] : a[0]), dz = a[1] - (c ? c[1] : a[1]); const l = Math.hypot(dx, dz) || 1, wd = R * K * 0.92 * (1 - i / TR); dx /= l; dz /= l; tp[j] = a[0] - dz * wd; tp[j + 1] = 0.12; tp[j + 2] = a[1] + dx * wd; tp[j + 3] = a[0] + dz * wd; tp[j + 4] = 0.12; tp[j + 5] = a[1] - dx * wd; const al = a[2] * (1 - i / TR) * 0.95; for (const k of [0, 4]) { tc[q + k] = 1.25; tc[q + k + 1] = 0.05 + i / TR * 0.1; tc[q + k + 2] = 0.5; tc[q + k + 3] = al; } }
    tg.attributes.position.needsUpdate = tg.attributes.color.needsUpdate = true;
    // rubble, dust, glass, rings
    let any = false; for (let i = 0; i < N; i++) { const d = D[i]; if (!d.on) continue; any = true; d.t += dt; const g = d.tiny ? 13 * RATIO : 13, f = d.tiny ? 1.75 : 0; d.vy -= g * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; const lo = f + d.sy * 0.5; if (d.y < lo && Math.abs(d.x) < 9.2 && d.z < 0.1 && d.z > -13.4) { d.y = lo; if (d.vy < -1.2) { d.vy *= -0.32; d.wa *= 0.5; d.wb *= 0.5; } else { d.vy = 0; d.wa = d.wb = 0; } d.vx *= 0.72; d.vz *= 0.72; } d.a += d.wa * dt; d.b += d.wb * dt; const k = d.t > d.life ? 1 - (d.t - d.life) / 0.5 : 1; if (k <= 0 || d.y < -30) { d.on = false; box.setMatrixAt(i, zero); continue; } m4.compose(v3.set(d.x, d.y, d.z), q4.setFromEuler(e3.set(d.a, d.b, 0)), s3.set(d.sx * k, d.sy * k, d.sz * k)); box.setMatrixAt(i, m4); } if (any) box.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < NP; i++) { const p = PF[i]; if (!p.on) continue; p.t += dt; const k = p.t / p.life; if (k >= 1) { p.on = false; puff.setMatrixAt(i, zero); continue; } const q = Math.exp(-3 * dt); p.vx *= q; p.vz *= q; p.vy *= q; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const s = p.s * (0.5 + 0.9 * Math.sqrt(k)) * (k > 0.55 ? 1 - (k - 0.55) / 0.45 : 1); m4.compose(v3.set(p.x, p.y, p.z), q4.setFromEuler(e3.set(p.a, p.a * 2 + k, 0)), s3.set(s, s, s)); puff.setMatrixAt(i, m4); } puff.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < shards.length; i++) { const d = shards[i]; if (!d.on) continue; d.t += dt; d.vy -= (d.tiny ? 9 * RATIO : 9) * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; d.a += d.wa * dt; d.b += d.wb * dt; if (d.t > 2.6 || (!d.tiny && d.y < 0 && d.z > -13.3)) { d.on = false; shard.setMatrixAt(i, zero); continue; } m4.compose(v3.set(d.x, d.y, d.z), q4.setFromEuler(e3.set(d.a, d.b, d.a * 0.6)), s3.set(d.s, d.s, d.s)); shard.setMatrixAt(i, m4); } shard.instanceMatrix.needsUpdate = true;
    for (const r of rings) if (r.m.visible) { r.t += dt / r.d; if (r.t >= 1) { r.m.visible = false; continue; } const s = r.s * (0.3 + 0.7 * (1 - (1 - r.t) * (1 - r.t))); r.m.scale.set(s, 1, s); r.m.material.opacity = (1 - r.t) * 0.95; }
    // the way out: dust streams through it
    if (S.open && !V.tr && Math.random() < dt * 26) dust((Math.random() - 0.5) * 13, 0.3 + Math.random() * 1.6, -5.5 - Math.random() * 5, 0.06 + Math.random() * 0.07, '#ffffff', 0, 0.2, -16 - Math.random() * 12, 0.7);
    V.open += ((S.open && !V.tr ? 1 : 0) - V.open) * Math.min(1, dt * 6); nv.exit.visible = V.open > 0.02; nv.exit.children.forEach((m, i) => { m.material.opacity = V.open * (0.35 + 0.65 * Math.max(0, Math.sin(now * 7 - i * 0.9))); });
    if (nv.toySpot && nv.toySpot.userData.pop > 0) { const u = nv.toySpot.userData; u.pop = Math.max(0, u.pop - dt * 2.2); u.s = u.s || RATIO; nv.toySpot.scale.setScalar(RATIO * (1 + Math.sin(u.pop * Math.PI) * 0.45)); }
    // camera: still, with a knock for the heavy things. The mouse is read through the still one.
    V.shake *= Math.exp(-7 * dt); cam.fov = base.fov; cam.near = base.near; cam.far = base.far; cam.position.copy(base.position); cam.quaternion.copy(base.quaternion); if (V.shake > 0.002) { const a = V.shake * sc; cam.position.x += Math.sin(now * 71) * a * 0.55; cam.position.y += Math.sin(now * 93 + 1) * a; } cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    sky.position.copy(cam.position); sky.scale.setScalar(cam.far * 0.5); stars.position.copy(cam.position); stars.scale.setScalar(cam.far * 0.45);
    // the window round the ball
    if (ball.visible) { v3.copy(ball.position).project(cam); const d = cam.position.distanceTo(ball.position); ax.copy(ball.position).applyMatrix4(cam.matrixWorldInverse); cut.uBall.value.set((v3.x * 0.5 + 0.5) * vw * pr, (v3.y * 0.5 + 0.5) * vh * pr, -ax.z - R * K * 1.5 * sc, 1.5 * vh * pr / d * sc * 0.75); } else cut.uBall.value.z = -1;
  };
  function tilt(o, x, z, fx, fy, th, r, yaw) { // lean about the foot, on the side it falls to
    ax.set(fy, 0, -fx); dq.setFromAxisAngle(ax, th); q4.setFromAxisAngle(v3.set(0, 1, 0), yaw); o.quaternion.copy(dq).multiply(q4); v3.set(-fx * r, 0, -fy * r).applyQuaternion(dq); o.position.set(x + fx * r + v3.x, v3.y, z + fy * r + v3.z); }
  ren.info.autoReset = false; V.render = () => { ren.info.reset(); comp.render(); };
  V.size = size; V.ring = ring;
  const ray = new T.Raycaster(), nd = new T.Vector2(), plane = new T.Plane(new T.Vector3(0, 1, 0), -0.2), hp = new T.Vector3(), still = new T.PerspectiveCamera();
  V.toTable = (px, py) => { still.copy(base); still.near = 0.3; still.far = 100; still.position.copy(POS); still.quaternion.copy(Q0); still.updateProjectionMatrix(); still.updateMatrixWorld(); nd.set(px / vw * 2 - 1, 1 - py / vh * 2); ray.setFromCamera(nd, still); const o = ray.ray.intersectPlane(plane, hp); return o ? [o.x / K + W / 2, o.z / K + H] : null; };
  V.toScreen = (x, y, h = 0) => { v3.set(wx(x), h, wz(y)).project(cam); return [(v3.x * 0.5 + 0.5) * vw, (0.5 - v3.y * 0.5) * vh]; };
  return V;
}
