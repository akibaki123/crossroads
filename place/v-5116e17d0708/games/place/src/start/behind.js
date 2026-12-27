// WHAT IS BEHIND THE CARD, seen by the one who holds it, looking half at the ground: the man himself with his arms out, his head cut off by the top edge of the
// screen in any window, and the other bouncer on his knees beside him patting him down, a little blurred. After the photo: there he is, head and all.
import * as THREE from 'three';
import { Man, POSES } from '../street/people.js';
import { idOf, forget } from '../face/draw.js';
import { useKit } from '../../../mau-mau/src/view/mats.js';

const PI = Math.PI, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = (k) => k * k * (3 - 2 * k), V = THREE.Vector3;
export const FOV = 28, EYE = 2.7, PATTER = { dx: 0.62, dz: -0.27, yaw: -1.45 };

// arms out, a little higher than on the street: the kneeling one's head passes under the one on his side
export const spread = (o) => ({ kind: 'post', pose(b, p) { p.hPitch -= 0.06; }, arm(b, a, i, g) {
  const s = a.side, c = Math.cos(o.yaw), sn = Math.sin(o.yaw), x = s * (b.B.shW + 0.45), y = b.B.hipY + UP + 0.008 * Math.sin(b.T * 1.3 + s);
  g.on = 1; g.W.set(o.x + c * x, y, o.z - sn * x); g.Z.set(s * 0.9 * c, -0.36, -s * 0.9 * sn).normalize(); g.Y.set(0, 0.5, 1).normalize(); g.pole.set(s * 0.3, -0.9, -0.3); g.shape = 'open'; return g;
} });
export const UP = 0.6;
// how far the man's side stands out, by height: from his own skin (not his arms), toward the kneeling one (+x), in slices of 5 cm
export function sideOf(w, x0 = 0, z0 = 0, half = 0.07) {
  const g = w.body.geometry, P = g.attributes.position, idx = g.index.array, seen = new Set(idx), v = new V(), side = new Float32Array(48).fill(0);
  for (const i of seen) { v.fromBufferAttribute(P, i); w.body.applyBoneTransform(i, v); if (Math.abs(v.z - z0) > half) continue; const k = clamp(Math.floor(v.y / 0.05), 0, 47); side[k] = Math.max(side[k], v.x - x0); }
  return side;
}
// the kneeling man's two hands go down that side, a hair off the cloth: his wrists are `out` from the other's middle, his fingers 18 cm below them
export function patPose(o, his, sides, top, bottom = 0.48) {
  const wide = (side, y) => { let m = 0.09; for (let k = clamp(Math.floor((y - 0.22) / 0.05), 0, 47); k <= clamp(Math.floor((y + 0.05) / 0.05), 0, 47); k++) m = Math.max(m, side[k]); return m; };
  return { kind: 'sick', pose(b, p) { p.lean -= 0.72; p.hPitch += 0.2 + 0.1 * Math.sin(o.u * 1.3); }, arm(b, a, i, g) {
    const s = a.side, k = (1 - Math.cos(o.u * 2.1)) / 2, tap = Math.abs(Math.sin(o.u * 9 + s)) * 0.016, y = top - (top - bottom) * k, out = wide(sides[s > 0 ? 0 : 1], y) + OFF + tap;
    g.on = 1; g.W.set(his.x + out, y, his.z + s * 0.11); g.Z.set(0, -1, 0); g.Y.set(1, 0, 0); g.pole.set(s * Math.cos(o.yaw) * 0.7, -0.7, -s * Math.sin(o.yaw) * 0.7); g.shape = 'flat'; return g;
  } };
}
export const OFF = 0.11;

function floorTex() {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d'); x.fillStyle = '#251d36'; x.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { const n = ((i * 37 + j * 91) % 11) / 11; x.fillStyle = `rgba(${n > 0.5 ? 150 : 0},${n > 0.5 ? 120 : 0},${n > 0.5 ? 200 : 0},${Math.abs(n - 0.5) * 0.09})`; x.fillRect(i * 64, j * 64, 64, 64); }
  x.strokeStyle = '#453561'; x.lineWidth = 3; for (let i = 0; i <= 16; i++) { x.beginPath(); x.moveTo(i * 64, 0); x.lineTo(i * 64, 1024); x.moveTo(0, i * 64); x.lineTo(1024, i * 64); x.stroke(); }
  const glow = (px, py, r, col) => { const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 1024, 1024); };
  glow(360, 420, 250, 'rgba(255,74,156,.55)'); glow(720, 560, 230, 'rgba(90,120,255,.28)'); glow(512, 512, 512, 'rgba(0,0,0,0)');
  const g = x.createRadialGradient(512, 512, 200, 512, 512, 510); g.addColorStop(0, 'rgba(12,8,20,0)'); g.addColorStop(1, 'rgba(12,8,20,1)'); x.fillStyle = g; x.fillRect(0, 0, 1024, 1024);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function wallTex() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#1a1224'; x.fillRect(0, 0, 1024, 256);
  for (let j = 0; j < 16; j++) for (let i = -1; i < 24; i++) { x.fillStyle = `hsl(${292 + ((i * 7 + j * 3) % 5) * 5} 24% ${11 + ((i * 13 + j * 5) % 7)}%)`; x.fillRect(i * 46 + (j % 2) * 23 + 2, j * 16 + 2, 42, 13); }
  const g = x.createRadialGradient(512, 40, 10, 512, 80, 360); g.addColorStop(0, 'rgba(255,90,168,.6)'); g.addColorStop(1, 'rgba(255,90,168,0)'); x.fillStyle = g; x.fillRect(0, 0, 1024, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function createBehind() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x0c0814);
  const cam = new THREE.PerspectiveCamera(FOV, 16 / 9, 0.1, 40);
  const both = (l) => { l.layers.enable(1); scene.add(l); return l; };
  both(new THREE.HemisphereLight(0xd8d0f4, 0x3a2430, 1.5)); const sun = both(new THREE.DirectionalLight(0xfff0e4, 1.9)); sun.position.set(-2, 3.5, 4); const rimL = both(new THREE.DirectionalLight(0xff6aa8, 1.3)); rimL.position.set(-4, 2, -3); const rimR = both(new THREE.DirectionalLight(0x8aa8ff, 0.9)); rimR.position.set(4, 3, -2);
  const ft = floorTex(), wt = wallTex();
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(22, 22), new THREE.MeshBasicMaterial({ map: ft })); floor.rotation.x = -PI / 2; scene.add(floor);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(22, 5.5), new THREE.MeshBasicMaterial({ map: wt })); wall.position.set(0, 2.75, -6); scene.add(wall);

  let P = null, A = null, id = '', key = '', side = null, T = 0, shown = false;
  const PA = { x: 0, z: 0 }, chin = new V(), gaze = new V();
  const view = { d: 5, eye: EYE, off: 0, x: 0 }, now = { d: 5, eye: EYE, off: 0, x: 0 }; let mode = 'card', snap = true, aspect = 16 / 9, fWant = 0.46;
  function dropMan() { if (P) { P.dispose(); P = null; forget(id); } }
  function man(record) {
    const nid = idOf(record); if (nid === id && P) return;
    dropMan(); id = nid; P = new Man(id, scene, 5); P.mouth = 'line'; side = null; stand();
  }
  function stand() {
    const hang = mode === 'reveal'; P.put(0, 0, 0, hang ? POSES.hang(P.o) : spread(P.o)); P.mouth = hang ? 'smile' : 'line'; for (let i = 0; i < 6; i++) P.move(0.05, T);
    const hc = P.w.b.k.hc, H = P.w.b.B.headR3; chin.set(hc.x, hc.y - H.y * 0.93, hc.z + H.z * 0.6);
    if (!hang) {
      scene.updateMatrixWorld(); side = [sideOf(P.w, 0, 0.09), sideOf(P.w, 0, -0.09)];
      if (!A) { A = new Man('straza2', scene, 13); A.mouth = 'pressed'; A.w.root.traverse((o) => o.layers.set(1)); }
      const o = A.o, top = Math.min(1.08, P.w.b.B.hipY + 0.16); A.put(PATTER.dx, PATTER.dz, PATTER.yaw, patPose(o, P.o, side, top)); A.w.show(true);
    } else if (A) A.w.show(false);
    shown = true;
  }
  // where the camera stands for a picture: card (his neck at the top edge, his feet at fWant of the height), body (the same, he stands taller in the picture), reveal
  function place() {
    const tan = Math.tan(FOV * PI / 360), hc = P.w.b.k.hc, H = P.w.b.B.headR3;
    if (mode === 'reveal') { const top = hc.y + H.y + 0.16, bot = hc.y - H.y - (aspect < 0.85 ? 0.95 : 0.72), tall = Math.max(top - bot, H.x * 3.2 / aspect); view.d = tall / 2 / tan; view.eye = (top + bot) / 2 + (tall - (top - bot)) * -0.2; view.off = 0; view.x = 0; return; }
    const f = fWant, zc = chin.z; let lo = 1, hi = 20; const feet = (d) => { const off = 0.5 + (EYE - chin.y) / ((d - zc) * 2 * tan) + 0.012; return [0.5 + EYE / ((d - 0.12) * 2 * tan) - off, off]; };
    for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (feet(m)[0] > f) lo = m; else hi = m; }
    // (never so near that his arms or the one beside him leave a narrow window)
    const span = Math.max(...P.w.b.arms.map((a) => Math.abs(a.out.W.x))) + 0.2, need = span / (tan * aspect); view.d = Math.max(lo, need); view.eye = EYE; view.off = feet(view.d)[1];
    const tall = view.d * 2 * tan; view.x = aspect > 1.25 && mode === 'card' ? -0.07 * tall * aspect : aspect < 0.85 ? 0.12 : 0.1;
  }
  // the blur of the kneeling one: drawn by himself into a half-size picture (hidden where the man is before him), laid over softly
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }), depthOnly = new THREE.MeshBasicMaterial({ colorWrite: false });
  const quad = new THREE.Scene(), qcam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), soft = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { map: { value: rt.texture }, px: { value: new THREE.Vector2() } },
    vertexShader: 'varying vec2 u; void main() { u = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `uniform sampler2D map; uniform vec2 px; varying vec2 u;
void main() { vec4 s = vec4(0.0); float n = 0.0; for (int i = -2; i <= 2; i++) for (int j = -2; j <= 2; j++) { float w = (3.0 - abs(float(i))) * (3.0 - abs(float(j))); s += texture2D(map, u + vec2(float(i), float(j)) * px) * w; n += w; }
  s /= n; if (s.a < 0.004) discard; gl_FragColor = vec4(s.rgb / s.a, s.a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });
  quad.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), soft));
  return {
    scene, cam, get man() { return P; }, get patter() { return A; }, get side() { return side; }, get mode() { return mode; }, chin,
    // record -> the man stands there (made again only when the record changed)
    set(record) { const k = idOf(record); if (k === key) return; key = k; man(record); snap = snap || !shown; },
    // 'card' | 'body' | 'reveal'; f: where his feet may be, a share of the height from the top; at once when `cut`
    look(m, f, cut = false) { if (f != null) fWant = f; if (m !== mode) { const was = mode; mode = m; if (P && (was === 'reveal' || m === 'reveal')) stand(); } if (cut) snap = true; },
    resize(a) { aspect = a; snap = true; },
    // the same, as numbers (the check looks through this camera)
    aim(dt, w = 1600, h = 900) {
      place(); const k = snap ? 1 : 1 - Math.exp(-dt * 4.2); snap = false; for (const q in now) now[q] += (view[q] - now[q]) * k;
      cam.aspect = w / h; cam.position.set(now.x, now.eye, now.d); cam.rotation.set(0, 0, 0); cam.setViewOffset(w, h, 0, now.off * h, w, h); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    },
    step(dt) {
      if (!P) return; T += dt; const g = P.w.actor.gazeAt; if (mode === 'reveal') g.lerp(gaze.copy(cam.position), 1 - Math.exp(-dt * 8));
      P.move(dt, T); if (A && A.w.shown) A.move(dt, T);
    },
    render(renderer) {
      renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1; useKit(renderer, { place: 'soba' });
      cam.layers.set(0); renderer.setRenderTarget(null); renderer.render(scene, cam);
      if (!A || !A.w.shown) return;
      const s = renderer.getDrawingBufferSize(new THREE.Vector2()), w = Math.max(4, s.x >> 1), h = Math.max(4, s.y >> 1); if (rt.width !== w || rt.height !== h) rt.setSize(w, h); soft.uniforms.px.value.set(1.15 / w, 1.15 / h);
      const bg = scene.background, auto = renderer.autoClear; scene.background = null; renderer.setClearColor(0, 0);
      renderer.setRenderTarget(rt); renderer.clear(); renderer.autoClear = false;
      floor.visible = wall.visible = false; scene.overrideMaterial = depthOnly; renderer.render(scene, cam); scene.overrideMaterial = null; floor.visible = wall.visible = true;
      cam.layers.set(1); renderer.render(scene, cam); cam.layers.set(0);
      renderer.setRenderTarget(null); renderer.render(quad, qcam); renderer.autoClear = auto; scene.background = bg;
    },
    dispose() { dropMan(); if (A) { A.dispose(); A = null; } rt.dispose(); soft.dispose(); depthOnly.dispose(); quad.children[0].geometry.dispose(); for (const m of [floor, wall]) { m.geometry.dispose(); m.material.dispose(); } ft.dispose(); wt.dispose(); },
  };
}
