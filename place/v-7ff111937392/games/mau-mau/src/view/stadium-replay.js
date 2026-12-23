// THE GOAL AGAIN (round 3, 22 Dec; his 18 Dec 01:03 "banger goals", and the strike was over before he had looked up from his cards): a couple of seconds
// after a goal the big screen shows it once more, from beside the pitch, slowly: the ball comes in, he hits it, it flies, the net jumps. It is the real
// pitch, the real goal and the real men: the last ten seconds of the match are kept (thirty pictures a second) and played back into a small picture
// that hangs over the screen, let down a little lower than the screen itself while it runs.
//
//   const R = buildReplay({ root, scene, match, bowl, crowd, boards, screen })
//   R.goal(ev)            a goal just went in: what to show is marked            R.start() -> true if it runs now
//   R.stop()              away with it (the card game has something to say)      R.on
//   R.update(dt, view)    every frame, after the match and the bowl were updated
//
// The card game comes first: stadium.js starts it only when nothing is going on at the table and stops it at the first card message.
// Cost: while it runs (under five seconds) about ten draws of a small picture, thirty times a second, fifteen on NIZAK; otherwise nothing is drawn.
import * as THREE from 'three';
import { canvasTex, clamp } from './gfx.js';
import { Q } from './mats.js';
import { NK } from './stadium-moves.js';
import { SCREEN } from './stadium-bowl.js';
import { FALL } from './stadium-light.js';
import { FIELD } from './stadium-sim.js';

const HZ = 30, KEEP = 11 * HZ, MEN = 23, PER = 11 + NK, HEAD = 5, ROW = HEAD + MEN * PER, LAYER = 6;
export const REPLAY = { h: 8.4, back: 0.95, after: 0.85, view: 3.3, dist: 24, drop: 0.4 };   // how tall the picture hangs (m), seconds shown before the strike and after the ball is in, metres of height in the picture, the camera's distance
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export function buildReplay({ root, scene, match, bowl, crowd, boards, screen }) {
  const api = { on: false, goal, start, stop, update, info: null };
  // ---- the last seconds, one flat ring: [t, ball x y z hot, then every man: x y z yaw size, mouth smile brow shut, shirt, on, his pose]
  const ring = new Float32Array(KEEP * ROW); let head = 0, count = 0, acc = 0;
  function rec(dt) {
    acc += dt; if (acc < 1 / HZ - 0.002) return; acc = Math.min(acc - 1 / HZ, 1 / HZ); const o = head * ROW, b = match.ball; head = (head + 1) % KEEP; count = Math.min(KEEP, count + 1);
    ring[o] = match.S.t; ring[o + 1] = b.x; ring[o + 2] = b.y; ring[o + 3] = b.z; ring[o + 4] = b.hot;
    for (let i = 0; i < MEN; i++) { const p = match.all[i], q = o + HEAD + i * PER, f = p.f || NOF; ring[q] = p.x; ring[q + 1] = p.airX + p.lift; ring[q + 2] = p.z; ring[q + 3] = p.yaw; ring[q + 4] = p.size; ring[q + 5] = f[0]; ring[q + 6] = f[1]; ring[q + 7] = f[2]; ring[q + 8] = f[3]; ring[q + 9] = p.shirt; ring[q + 10] = p.on ? 1 : 0; ring.set(p.pose, q + 11); }
  }
  const NOF = [0, 0, 0, 0], F = new Float32Array(ROW);
  const at = (k) => ((head - count + k + KEEP) % KEEP) * ROW;   // the k-th oldest
  function sampleAt(t) {   // the moment t, between two pictures; false: not kept any more
    if (count < 2 || t < ring[at(0)] - 0.05) return false; let a = 0, b = count - 1; while (b - a > 1) { const m = (a + b) >> 1; if (ring[at(m)] <= t) a = m; else b = m; }
    const A = at(a), B = at(b), u = clamp((t - ring[A]) / Math.max(1e-4, ring[B] - ring[A]), 0, 1);
    for (let i = 0; i < ROW; i++) { const x = ring[A + i], d = ring[B + i] - x; F[i] = Math.abs(d) > 2.2 && i > 4 ? (u < 0.5 ? x : x + d) : x + d * u; } return true;
  }
  // ---- what to show
  let G = null;
  function goal(ev) { const S = match.S, b = match.ball, st = S.t - S.struck < 6 && S.struck > 0 ? S.struck : S.t - 1.2; G = { t0: Math.max(st - REPLAY.back, S.t - 5.2), hit: st, t1: S.t, end: S.t + REPLAY.after, by: S.scorer, gz: b.z < 0 ? -1 : 1, x: b.x, keeper: match.all[(b.z < 0 ? (match.sim.dir(0) < 0 ? 1 : 0) : (match.sim.dir(0) < 0 ? 0 : 1)) * 11].i, name: ev.scorer ? `${ev.num}  ${ev.scorer}` : 'AUTOGOL', team: ev.team }; }

  // ---- the picture and what it hangs on
  let rt = null, panel = null, U = null, tag = null, men = null, primed = '';
  const cam = new THREE.PerspectiveCamera(9, SCREEN.w / REPLAY.h, 4, 160); cam.layers.set(LAYER);
  const lit = new Set();   // what the camera beside the pitch sees
  const see = (o) => { if (o && !lit.has(o)) { lit.add(o); o.layers.enable(LAYER); } };
  function build() {
    rt = new THREE.WebGLRenderTarget(Q.low ? 640 : 1056, Q.low ? 128 : 212, { samples: Q.low ? 0 : 4, type: THREE.HalfFloatType }); rt.texture.minFilter = rt.texture.magFilter = THREE.LinearFilter; rt.texture.generateMipmaps = false;
    tag = canvasTex(512, 64, () => {}); U = { map: { value: rt.texture }, uTag: { value: tag }, uT: { value: 0 }, uFade: { value: 1 }, uRight: { value: 0 } };
    const mat = new THREE.ShaderMaterial({ uniforms: U, fog: false, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform sampler2D map, uTag; uniform float uT, uFade, uRight; varying vec2 vUv;
      void main(){ vec2 m = vUv * vec2(${SCREEN.w.toFixed(1)}, ${REPLAY.h.toFixed(1)}); vec3 c = texture2D(map, vUv).rgb * 1.75; c = c / (1.0 + max(max(c.r, max(c.g, c.b)) - 0.85, 0.0));
        vec2 q = abs(fract(m * 5.0) - 0.5); float px = fwidth(m.x) * 5.0; c *= 1.0 - 0.25 * smoothstep(0.38, 0.5, max(q.x, q.y)) * (1.0 - smoothstep(0.3, 0.9, px));   // (the lamps of an LED wall, close up)
        vec2 t = (m - vec2(mix(0.7, ${(SCREEN.w - 12.7).toFixed(1)}, uRight), ${(REPLAY.h - 2.05).toFixed(2)})) / vec2(12.0, 1.5); if (t.x > 0.0 && t.x < 1.0 && t.y > 0.0 && t.y < 1.0) { vec4 k = texture2D(uTag, t); c = mix(c, k.rgb, k.a); }
        float e = min(min(m.x, ${SCREEN.w.toFixed(1)} - m.x), min(m.y, ${REPLAY.h.toFixed(1)} - m.y)); c = mix(vec3(1.0, 0.72, 0.12), c, smoothstep(0.16, 0.24, e)); c = mix(vec3(0.02), c, smoothstep(0.0, 0.05, e));
        c = mix(c, vec3(1.0), uFade * 0.85);
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }` });
    const g = new THREE.PlaneGeometry(SCREEN.w, REPLAY.h); g.translate(0, -REPLAY.h / 2, 0);   // (it hangs from its top edge, the screen's)
    panel = new THREE.Mesh(g, mat); panel.name = 'replay'; panel.position.set(0, SCREEN.y + SCREEN.h + 0.02, -SCREEN.b + 0.22); panel.visible = false; panel.renderOrder = 1; root.add(panel);
    for (const o of [bowl.grass, bowl.goals, bowl.stands, ...bowl.nets, match.mesh, match.ballMesh, match.shadows, ...(boards.boards || [])]) see(o);
  }
  function write() { const x = tag.image.getContext('2d'); x.clearRect(0, 0, 512, 64); if (!x.roundRect) return; x.fillStyle = 'rgba(8,10,20,0.82)'; x.beginPath(); x.roundRect(0, 4, 512, 56, 10); x.fill(); x.fillStyle = '#d81818'; x.beginPath(); x.roundRect(0, 4, 196, 56, 10); x.fill(); x.textBaseline = 'middle'; x.textAlign = 'center'; x.font = '900 34px "Arial Black", Impact, sans-serif'; x.fillStyle = '#fff'; x.fillText('PONOVO', 98, 34, 180); x.fillStyle = G.team === 0 ? '#ff9a9a' : '#f0f0f4'; x.fillText(G.name, 354, 34, 300); tag.needsUpdate = true; }

  // how fast it plays: slow all through, slowest where the boot meets the ball
  const speed = (t) => 0.72 - 0.44 * Math.exp(-Math.pow((t - G.hit - 0.05) / 0.2, 2)) - 0.12 * sm(G.t1 - 0.12, G.t1, t);
  const S = { t: 0, open: 0, acc: 0, end: false, T: 0 };
  function start() {
    if (!G || !sampleAt(G.t0) || !U) return false; const by = G.by >= 0 ? G.by : G.keeper;
    // who is in it: the scorer, the keeper, and whoever is near the ball's way without standing between it and the camera
    const side = G.side = G.x > 0 ? -1 : 1; men = new Set([by, G.keeper]); let hx = null, hz = 0; if (sampleAt(G.hit)) { hx = F[HEAD + by * PER]; hz = F[HEAD + by * PER + 2]; }
    for (const t of [G.hit - 0.4, G.hit, (G.hit + G.t1) / 2]) { if (!sampleAt(t)) continue; const bx = F[1], bz = F[3]; for (let i = 0; i < 22; i++) { const q = HEAD + i * PER, dx = (F[q] - bx) * side, dz = Math.abs(F[q + 2] - bz); if (dx < 0.6 && dx > -9 && dz < 9 && men.size < 9) men.add(i); } }
    if (hx !== null && sampleAt(G.hit)) for (const i of men) if (i !== by && i !== G.keeper) { const q = HEAD + i * PER; if ((F[q] - hx) * side > -0.4 && Math.abs(F[q + 2] - hz) < 1.6) men.delete(i); }   // (nobody between him and the camera as he hits it)
    U.uRight.value = side * G.gz > 0 ? 1 : 0;
    for (const m of crowd.groups) { const c = m.geometry.boundingSphere.center, want = Math.sign(c.x) === -side && Math.sign(c.z) === G.gz && Math.abs(c.x) > FIELD.W && m.geometry.boundingBox.min.y < 5; if (want) see(m); else if (lit.has(m)) { lit.delete(m); m.layers.disable(LAYER); } }
    write(); S.t = G.t0; S.open = 0; S.acc = 9; S.end = false; S.T = 0; F2.x = null; api.on = true; api.info = { hit: G.hit, side, men: [...men], by }; return true;
  }
  function stop() { if (api.on) S.end = true; }
  const F2 = { x: null, y: 0, z: 0 }, _p = new THREE.Vector3(), _l = new THREE.Vector3();
  function aim(dt) {   // the camera beside the pitch: on him until he hits it, then along with the ball to the goal
    const by = HEAD + (G.by >= 0 ? G.by : G.keeper) * PER, u = sm(G.hit - 0.1, G.hit + 0.35, S.t), half = REPLAY.view * cam.aspect / 2, gz = G.gz * FIELD.L;
    let z = (F[by + 2] * 0.55 + F[3] * 0.45) * (1 - u) + F[3] * u + G.gz * half * (0.12 + 0.36 * u); const lim = gz + G.gz * 2.6 - G.gz * half; z = G.gz < 0 ? Math.max(z, lim) : Math.min(z, lim);
    const x = (F[by] * (1 - u) + F[1] * u) * 0.8, y = REPLAY.view * 0.40 + Math.max(0, F[2] - REPLAY.view * 0.66) * 0.9 * u;
    if (F2.x === null) { F2.x = x; F2.y = y; F2.z = z; } else { const k = 1 - Math.exp(-dt * 7); F2.x += (x - F2.x) * k; F2.y += (y - F2.y) * k; F2.z += (z - F2.z) * k; }
    const D = REPLAY.dist, a = 0.3; _l.set(F2.x, F2.y, F2.z); _p.set(F2.x + G.side * D * Math.cos(a), F2.y + 1.1, F2.z - G.gz * D * Math.sin(a)); root.localToWorld(_l); root.localToWorld(_p);
    cam.fov = 2 * Math.atan(REPLAY.view / 2 / D) * 180 / Math.PI; cam.position.copy(_p); cam.up.set(0, 1, 0); cam.lookAt(_l); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  }
  function shoot(R) {
    for (const o of scene.children) if (o.isLight) o.layers.enable(LAYER);   // (the same lights, so no shader is made twice)
    const was = R.getRenderTarget(), auto = R.shadowMap.autoUpdate, need = R.shadowMap.needsUpdate, low = match.mesh.geometry, bg = scene.background, cl = R.autoClear; R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = false; R.autoClear = true; const act = FALL.uAct.value.z; FALL.uAct.value.z = FALL.uActW.value.z = 0;
    match.bodies.setLow(Q.low); for (const m of lit) if (m.userData.lod) m.geometry = m.userData.lod[1];
    const gi = G ? (G.gz < 0 ? 0 : 1) : 0; if (G) bowl.netHit(gi, G.x, match.S.net.y, S.t - G.t1);
    try { R.setRenderTarget(rt); R.render(scene, cam); } finally { R.setRenderTarget(was); R.shadowMap.autoUpdate = auto; R.shadowMap.needsUpdate = need; R.autoClear = cl; scene.background = bg; FALL.uAct.value.z = FALL.uActW.value.z = act; match.mesh.geometry = low; for (const m of lit) if (m.userData.lod) m.geometry = m.userData.lod[Q.low ? 1 : 0]; }
  }
  function update(dt, view) {
    rec(dt); const R = view && view.renderer; if (!R) { if (api.on) { S.t += dt * speed(S.t); if (S.t > G.end || S.end) { api.on = false; S.end = false; } } return; }
    if (!rt) build();
    // its shaders are made with the first pictures of the evening, not at the first goal
    const key = Q.level + '|' + scene.children.filter((o) => o.isLight && o.visible).length; if (primed !== key && match.S.t > 0.4 && !view.noRender) { primed = key; cam.position.set(0, 3, 0); root.localToWorld(cam.position); cam.lookAt(_l.set(0, 2, -30).applyMatrix4(root.matrixWorld)); cam.updateMatrixWorld(true); rt.setSize(Q.low ? 640 : 1056, Q.low ? 128 : 212); shoot(R); panel.visible = true; panel.scale.y = 0.0001; api.priming = 2; }
    if (api.priming > 0 && --api.priming === 0 && !api.on) panel.visible = false;
    if (!api.on) return;
    S.T += dt; S.t += dt * speed(S.t); if (S.t >= G.end) S.end = true;
    S.open = clamp(S.open + (S.end ? -dt : dt) / REPLAY.drop, 0, 1); if (S.end && S.open <= 0) { api.on = false; S.end = false; panel.visible = false; screen.panel.visible = true; return; }
    const k = S.open * S.open * (3 - 2 * S.open); panel.visible = true; panel.scale.y = Math.max(0.001, k); screen.panel.visible = k < 0.75; U.uFade.value = Math.max(0, 1 - S.T / 0.35) * 0.9; U.uT.value = S.T;
    S.acc += dt; if (S.acc < (Q.low ? 1 / 15 : 1 / 31) || view.noRender) return; const el = Math.min(S.acc, 0.1); S.acc = 0;
    if (!sampleAt(Math.min(S.t, G.end))) { S.end = true; return; } aim(el); match.show(F, men, HEAD, PER); shoot(R); match.show(null);
  }
  api.dispose = () => { if (rt) { rt.dispose(); tag.dispose(); panel.material.dispose(); panel.geometry.dispose(); } };
  return api;
}
