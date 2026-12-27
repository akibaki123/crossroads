// WHAT IS BEHIND THE CARD, seen by the one who holds it, looking half at the ground: the man himself with his arms out, his head cut off by the top edge of the
// screen in any window, and the other bouncer on his knees beside him patting him down, a little blurred. After the photo: there he is, head and all.
import * as THREE from 'three';
import { Man, POSES } from '../street/people.js';
import { idOf, forget } from '../face/draw.js';
import { useKit } from '../../../mau-mau/src/view/mats.js';
import { createSet } from './set.js';
import { poseHand } from '../../../mau-mau/src/view/youarm.js';

const PI = Math.PI, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = (k) => k * k * (3 - 2 * k), V = THREE.Vector3;
// (dx, dz, yaw: where the other one kneels; lean: how far he bends; up: the standing one's arms over his hips; in: each hand's middle, to the front and back of the side)
export const FOV = 28, EYE = 2.7, PATTER = { dx: 0.57, dz: -0.23, yaw: -1.45, lean: 1.05, up: 0.6, in: 0.045, low: 0.66 };

// arms out, a little higher than on the street: the kneeling one's head passes under the one on his side
export const spread = (o) => ({ kind: 'post', pose(b, p) { p.hPitch -= 0.06; }, arm(b, a, i, g) {
  const s = a.side, c = Math.cos(o.yaw), sn = Math.sin(o.yaw), x = s * (b.B.shW + 0.45), y = b.B.hipY + PATTER.up + 0.008 * Math.sin(b.T * 1.3 + s);
  g.on = 1; g.W.set(o.x + c * x, y, o.z - sn * x); g.Z.set(s * 0.9 * c, -0.36, -s * 0.9 * sn).normalize(); g.Y.set(0, 0.5, 1).normalize(); g.pole.set(s * 0.3, -0.9, -0.3); g.shape = 'open'; return g;
} });
// ---- the touch: how far his side stands out toward the kneeling one (+x), at every height y and depth z, read off his own triangles (not his arms)
const CELL = 0.004, NY = 400, NZ = 150, Z0 = -0.3;
export function surfaceOf(w, x0 = 0, z0 = 0) {
  const g = w.body.geometry, P = g.attributes.position, idx = g.index.array, grid = new Float32Array(NY * NZ).fill(-9), at = [], v = new V();
  for (const i of new Set(idx)) { w.body.getVertexPosition(i, v); v.applyMatrix4(w.body.matrixWorld); at[i] = [v.x - x0, v.y / CELL, (v.z - z0 - Z0) / CELL]; }
  // the value at every crossing of the grid's lines: where a triangle covers it, its own x there
  for (let i = 0; i < idx.length; i += 3) {
    const a = at[idx[i]], b = at[idx[i + 1]], c = at[idx[i + 2]], d = (b[2] - c[2]) * (a[1] - c[1]) + (c[1] - b[1]) * (a[2] - c[2]); if (!d) continue;
    for (let j = Math.max(0, Math.ceil(Math.min(a[1], b[1], c[1]))); j <= Math.min(NY - 1, Math.max(a[1], b[1], c[1])); j++) for (let k = Math.max(0, Math.ceil(Math.min(a[2], b[2], c[2]))); k <= Math.min(NZ - 1, Math.max(a[2], b[2], c[2])); k++) {
      const p = ((b[2] - c[2]) * (j - c[1]) + (c[1] - b[1]) * (k - c[2])) / d, q = ((c[2] - a[2]) * (j - c[1]) + (a[1] - c[1]) * (k - c[2])) / d;
      if (p >= -0.001 && q >= -0.001 && p + q <= 1.001) { const x = p * a[0] + q * b[0] + (1 - p - q) * c[0]; if (x > grid[j * NZ + k]) grid[j * NZ + k] = x; }
    }
  }
  // the outermost x at (y, z) from his middle, between the four crossings round it; -9: nothing of him there
  return (y, z) => {
    const u = y / CELL, t = (z - Z0) / CELL, j = Math.floor(u), k = Math.floor(t); if (j < 0 || j >= NY - 1 || k < 0 || k >= NZ - 1) return -9;
    let sum = 0, weight = 0; for (const [dj, dk] of [[0, 0], [0, 1], [1, 0], [1, 1]]) { const x = grid[(j + dj) * NZ + k + dk], m = (dj ? u - j : 1 - u + j) * (dk ? t - k : 1 - t + k); if (x > -8) { sum += x * m; weight += m; } }
    return weight > 0.25 ? sum / weight : -9;
  };
}
// the points of one of his hands as they lie round its wrist (the flat hand is held the same way all the way down)
export function handPoints(A, i) {
  const out = [], W = A.w.b.arms[i].out.W, v = new V(); A.w.hands[i].updateMatrixWorld(true);
  A.w.hands[i].traverse((m) => { if (!m.isMesh) return; const P = m.geometry.attributes.position, idx = m.geometry.index, seen = idx ? new Set(idx.array) : null; for (let j = 0; j < P.count; j++) { if (seen && !seen.has(j)) continue; m.getVertexPosition(j, v); v.applyMatrix4(m.matrixWorld).sub(W); out.push(v.x, v.y, v.z); } });
  return new Float32Array(out);
}
// the kneeling man's two hands go down that side: the arms reach for about the right place, touch() then lays each hand on the cloth
export function patPose(o, his, wide, top) {
  return { kind: 'sick', pose(b, p) { p.lean -= PATTER.lean; p.hPitch += 0.2 + 0.1 * Math.sin(o.u * 1.3); }, arm(b, a, i, g) {
    const s = a.side, k = (1 - Math.cos(o.u * 2.1)) / 2, y = top - (top - PATTER.low) * k, z = s * PATTER.in;
    g.on = 1; g.W.set(his.x + wide(y, z) + 0.05, y, his.z + z); g.Z.set(0, -1, 0); g.Y.set(1, 0, 0); g.pole.set(s * Math.cos(o.yaw) * 0.7, -0.7, -s * Math.sin(o.yaw) * 0.7); g.shape = 'flat'; return g;
  } };
}
// after he has moved: each hand, as it is actually turned, goes straight in (or out) until its nearest point is 1.5 to 3.5 mm off the cloth; the elbow is found
// again for where the wrist now is, with the same two bones (as people.js does for the fan's hand)
export function touch(A, side, dt = 0) {
  const S = new V(), E = new V(), W = new V(), d = new V(), pl = new V();
  for (let i = 0; i < 2; i++) {
    const o = A.w.b.arms[i].out, goal = A.w.b.arms[i].goal.W, H = handPoints(A, i); let gap = 9;
    for (let j = 0; j < H.length; j += 3) { const e = side(goal.y + H[j + 1], goal.z + H[j + 2]); if (e > -8) gap = Math.min(gap, o.W.x + H[j] - e); }
    if (gap > 8) continue;
    const want = 0.0015 + Math.abs(Math.sin(A.o.u * 9 + A.w.b.arms[i].side)) * 0.002;
    S.copy(o.S); W.copy(o.W); const la = S.distanceTo(o.E), lb = o.E.distanceTo(W); W.set(o.W.x + want - gap, goal.y, goal.z);
    d.subVectors(W, S); const L = d.length(); d.divideScalar(L || 1); const Lc = Math.min(Math.max(L, Math.abs(la - lb) + 0.02), (la + lb) * 0.9999);
    pl.subVectors(o.E, S).addScaledVector(d, -pl.dot(d)).normalize(); const cosA = clamp((la * la + Lc * Lc - lb * lb) / (2 * la * Lc), -1, 1);
    E.copy(S).addScaledVector(d, la * cosA).addScaledVector(pl, la * Math.sqrt(1 - cosA * cosA));
    o.E.copy(E); o.W.copy(W);   // (past a straight arm the forearm simply ends where the hand is)
    const h = A.w.hands[i]; poseHand(h, 'flat', 0, E, W, o.X, o.Y, o.Z); h.matrix.makeBasis(o.X, o.Y, o.Z).setPosition(W); h.matrixWorldNeedsUpdate = true; A.w.tubes[i].set(S, E, W, o.X, o.Y);
  }
}

export function createBehind({ lang = 'sr' } = {}) {
  const scene = new THREE.Scene(), set = createSet(lang);
  const cam = new THREE.PerspectiveCamera(FOV, 16 / 9, 0.1, 40);
  const both = (l) => { l.layers.enable(1); scene.add(l); return l; };
  both(new THREE.HemisphereLight(0xd8d0f4, 0x3a2430, 1.5)); const sun = both(new THREE.DirectionalLight(0xfff0e4, 1.9)); sun.position.set(-2, 3.5, 4); const rimL = both(new THREE.DirectionalLight(0xff6aa8, 1.3)); rimL.position.set(-4, 2, -3); const rimR = both(new THREE.DirectionalLight(0x8aa8ff, 0.9)); rimR.position.set(4, 3, -2);
  let P = null, A = null, id = '', key = '', side = null, T = 0, shown = false;
  const PA = { x: 0, z: 0 }, chin = new V(), gaze = new V();
  const view = { d: 5, eye: EYE, off: 0, x: 0 }, now = { d: 5, eye: EYE, off: 0, x: 0 }; let mode = 'card', snap = true, aspect = 16 / 9, fWant = 0.46;
  function dropMan() { if (P) { P.dispose(); P = null; forget(id); } }
  function man(record) {
    const nid = idOf(record); if (nid === id && P) return;
    dropMan(); id = nid; P = new Man(id, scene, 5); P.mouth = 'line'; stand();
  }
  function stand() {
    const hang = mode === 'reveal'; P.put(0, 0, 0, hang ? POSES.hang(P.o) : spread(P.o)); P.mouth = hang ? 'smile' : 'line'; for (let i = 0; i < 6; i++) P.move(0.05, T);
    const hc = P.w.b.k.hc, H = P.w.b.B.headR3; chin.set(hc.x, hc.y - H.y * 0.93, hc.z + H.z * 0.6);
    if (!hang) {
      scene.updateMatrixWorld(); side = surfaceOf(P.w);
      if (!A) { A = new Man('straza2', scene, 13); A.mouth = 'pressed'; A.w.root.traverse((o) => o.layers.set(1)); }
      const o = A.o, top = Math.min(1.08, P.w.b.B.hipY + 0.16); A.put(PATTER.dx, PATTER.dz, PATTER.yaw, patPose(o, P.o, (y, z) => Math.max(0.09, side(y - 0.1, z)), top)); A.w.show(true); touch(A, side);
      set.under([[0, 0, 0.3, 0.24, 0.7], [PATTER.dx + 0.12, PATTER.dz, 0.55, 0.32, 0.65]]);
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
    scene, cam, street: set, get man() { return P; }, get patter() { return A; }, get surface() { return side; }, get mode() { return mode; }, chin,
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
      // (while he is patted down he stands still: his hips and legs would sway out from under the hands)
      if (mode === 'reveal') P.move(dt, T); if (A && A.w.shown) { A.move(dt, T); touch(A, side); }
    },
    render(renderer) {
      renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1; useKit(renderer, { place: 'soba' });
      const auto = renderer.autoClear; set.render(renderer, cam); renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1;
      cam.layers.set(0); renderer.autoClear = false; renderer.clearDepth(); renderer.render(scene, cam); renderer.autoClear = auto;
      if (!A || !A.w.shown) return;
      const s = renderer.getDrawingBufferSize(new THREE.Vector2()), w = Math.max(4, s.x >> 1), h = Math.max(4, s.y >> 1); if (rt.width !== w || rt.height !== h) rt.setSize(w, h); soft.uniforms.px.value.set(1.15 / w, 1.15 / h);
      renderer.setClearColor(0, 0);
      renderer.setRenderTarget(rt); renderer.clear(); renderer.autoClear = false;
      scene.overrideMaterial = depthOnly; renderer.render(scene, cam); scene.overrideMaterial = null;
      cam.layers.set(1); renderer.render(scene, cam); cam.layers.set(0);
      renderer.setRenderTarget(null); renderer.render(quad, qcam); renderer.autoClear = auto;
    },
    dispose() { dropMan(); if (A) { A.dispose(); A = null; } rt.dispose(); soft.dispose(); depthOnly.dispose(); quad.children[0].geometry.dispose(); set.dispose(); },
  };
}
