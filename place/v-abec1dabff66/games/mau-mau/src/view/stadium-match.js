// The match in the picture (the looks round, 22 Dec): the football itself is stadium-sim.js (pure), a man's joints stadium-moves.js, his body
// stadium-body.js, who he is stadium-squad.js. This file puts them on the grass: the bodies, the ball and its shadow under four towers.
//
//   buildMatch(root, fog, towers, { seed, low }) -> { mesh, ball { x y z }, players [{ x z vx vz ph team role }], S { score, t, bulge, phase }, uniforms,
//     setView, setEye, camAz, onMatch(fn) -> off, minute(), forceGoal(s, how, cele), forceGag, stare, redCard, celebrate, update(dt) }
//   With no fog (the TV in SOBA, room-tv.js, which draws its own little figures) nothing is built, only played.

import * as THREE from 'three';
import { canvasTex, clamp } from './gfx.js';
import { createSim, BALL_R, N_ALL } from './stadium-sim.js';
import { buildBodies } from './stadium-body.js';
import { lookOf } from './stadium-squad.js';

const PI = Math.PI, TAU = PI * 2;
// what a face does for each feeling: mouth open, smile, brows, eyes shut
const FACES = { happy: [0.95, 1, 0, 0], sad: [0.05, -1, -1, 0], pain: [0.9, -0.7, -1, 1], angry: [0.75, -0.6, 1, 0], sleep: [0.25, 0.2, -0.3, 1] };

// a football: the twelve black panels of an icosahedron and the seams between the white ones
function ballTex() {
  const g = (1 + Math.sqrt(5)) / 2, V = []; for (const a of [-1, 1]) for (const b of [-g, g]) V.push([0, a, b], [a, b, 0], [b, 0, a]); for (const v of V) { const l = Math.hypot(...v); v[0] /= l; v[1] /= l; v[2] /= l; }
  return canvasTex(256, 128, (x, w, h) => {
    x.fillStyle = '#f7f7f4'; x.fillRect(0, 0, w, h); const im = x.getImageData(0, 0, w, h), d = im.data; if (!d || !d.length) return;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const th = (j + 0.5) / h * PI, ph = (i + 0.5) / w * TAU, X = Math.sin(th) * Math.cos(ph), Y = Math.cos(th), Z = Math.sin(th) * Math.sin(ph); let a = -1, b = -1, c = -1; for (const v of V) { const k = v[0] * X + v[1] * Y + v[2] * Z; if (k > a) { c = b; b = a; a = k; } else if (k > b) { c = b; b = k; } else if (k > c) c = k; }
      const o = (j * w + i) * 4, k = a > 0.935 ? 16 : a > 0.925 ? 90 : a - b < 0.02 && a < 0.93 ? 165 : 247; void c; d[o] = d[o + 1] = k; d[o + 2] = k > 200 ? k - 3 : k; d[o + 3] = 255;
    }
    x.putImageData(im, 0, 0);
  });
}

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0), _ax = new THREE.Vector3();

export function buildMatch(root, fog, towers, { seed = 99, low = false } = {}) {
  const sim = createSim({ seed }), { S, ball, all, players } = sim, flat = !fog;
  let camAz = 0, B = null, ballMesh = null, shadows = null; const uniforms = {}, spin = { x: ball.x, z: ball.z };
  if (!flat) {
    B = buildBodies(N_ALL, towers, fog, low); root.add(B.mesh); Object.assign(uniforms, B.uniforms); for (let i = 0; i < N_ALL; i++) B.dress(i, lookOf(i));
    ballMesh = new THREE.Mesh(new THREE.SphereGeometry(BALL_R, 20, 14), new THREE.MeshLambertMaterial({ map: ballTex(), emissive: 0x3a3a3a })); ballMesh.name = 'football'; root.add(ballMesh);
    // under everyone four soft streaks, one from each tower, and a dark spot where he touches the grass
    const tex = canvasTex(64, 128, (x, w, h) => { const g = x.createRadialGradient(w / 2, w / 2, 1, w / 2, w / 2, w / 2); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.55, 'rgba(0,0,0,0.6)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.save(); x.scale(1, 2); x.fillStyle = g; x.fillRect(0, 0, w, w); x.restore(); });
    const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-PI / 2); g.translate(0, 0, 0.5); const op = new THREE.InstancedBufferAttribute(new Float32Array((N_ALL + 1) * 5), 1); op.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aOp', op);
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, fog: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    mat.onBeforeCompile = (sh) => { sh.vertexShader = 'attribute float aOp; varying float vOp;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vOp = aOp;'); sh.fragmentShader = 'varying float vOp;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.a *= vOp;'); };
    mat.customProgramCacheKey = () => 'pitch-shadow';
    shadows = new THREE.InstancedMesh(g, mat, (N_ALL + 1) * 5); shadows.instanceMatrix.setUsage(THREE.DynamicDrawUsage); shadows.frustumCulled = false; shadows.renderOrder = 1; shadows.userData.op = op; root.add(shadows);
  }
  let k = 0;
  const streak = (x, z, yaw, w, len, back, o) => { _q.setFromAxisAngle(_up, yaw); _s.set(w, 1, len); _p.set(x - Math.sin(yaw) * back, 0.035, z - Math.cos(yaw) * back); _m.compose(_p, _q, _s); shadows.setMatrixAt(k, _m); shadows.userData.op.setX(k, o); k++; };
  const cast = (x, z, h, w, up, o) => { for (const t of towers) { const dx = x - t.x, dz = z - t.z, d = Math.hypot(dx, dz), per = d / (t.h + 4), off = up * per; streak(x + (dx / d) * off, z + (dz / d) * off, Math.atan2(dx, dz), w, h * per * 1.08 + 0.3, 0.14, o); } };
  function draw(dt) {
    k = 0;
    for (const p of all) {
      const i = p.i; if (!p.on) { B.hide(i); for (let j = 0; j < 5; j++) streak(0, 0, 0, 0, 0, 0, 0); continue; }
      const y = p.airX + p.lift; B.place(i, p.x, y, p.z, p.yaw, p.size, p.pose);
      const c = p.clip, md = (c && c.mood) || p.mood, F = FACES[md], v = Math.hypot(p.vx, p.vz), pant = v > 5 ? 0.35 : 0, f = p.f || (p.f = [0, 0, 0, 0]), e = 1 - Math.exp(-9 * dt), bl = (S.t * 0.27 + i * 0.37) % 1 < 0.035 ? 1 : 0;
      f[0] += ((F ? F[0] * (0.75 + 0.25 * Math.sin(S.t * 9 + i)) : pant) - f[0]) * e; f[1] += ((F ? F[1] : -0.1) - f[1]) * e; f[2] += ((F ? F[2] : p.team === 2 ? 0.6 : 0.15) - f[2]) * e; f[3] += (Math.max(F ? F[3] : 0, bl) - f[3]) * Math.min(1, dt * 25);
      B.face(i, f[0], f[1], f[2], f[3]); B.prop(i, p.shirt, p.card, p.fan, p.flag);
      const air = Math.max(0, p.pose[0]) * p.size + y, dn = c && c.down && c.down !== 'knees' && c.down !== 'sit', o = clamp(1 - air * 0.28, 0.35, 1);
      if (dn) { const a = c.down === 'side' ? p.yaw + (c.side || 1) * PI / 2 : c.down === 'back' ? p.yaw + PI : p.yaw; cast(p.x, p.z, 0.55 * p.size, 1.1 * p.size, air, 0.17 * o); streak(p.x, p.z, a, 0.8 * p.size, 1.9 * p.size, 0.95 * p.size, 0.42 * o); }
      else { cast(p.x, p.z, 1.75 * p.size, 0.62 * p.size, air, 0.2 * o); streak(p.x, p.z, p.yaw, 0.62 * p.size, 0.7 * p.size, 0.35 * p.size, 0.45 * o); }
    }
    B.flush();
    // the ball: a little bigger far away, or it would be two pixels (as the men are)
    const r = Math.hypot(ball.x, ball.z), sc = 1 + 0.5 * clamp((r - 12) / 24, 0, 1), dx = ball.x - spin.x, dz = ball.z - spin.z, d = Math.hypot(dx, dz); spin.x = ball.x; spin.z = ball.z;
    ballMesh.position.set(ball.x, ball.y + BALL_R * (sc - 1), ball.z); ballMesh.scale.setScalar(sc); if (d > 1e-4 && d < 3) ballMesh.rotateOnWorldAxis(_ax.set(dz / d, 0, -dx / d), d / BALL_R * 0.8);
    cast(ball.x, ball.z, 0.4 * sc, 0.4 * sc, Math.max(0, ball.y - BALL_R), clamp(0.3 - ball.y * 0.02, 0.12, 0.3)); streak(ball.x, ball.z, 0, 0.45 * sc, 0.45 * sc, 0.225 * sc, clamp(0.55 - ball.y * 0.09, 0.12, 0.55));
    shadows.count = k; shadows.instanceMatrix.needsUpdate = true; shadows.userData.op.needsUpdate = true;
  }
  const api = {
    mesh: B && B.mesh, bodies: B, ball, players, all, S, sim, uniforms, minute: sim.minute,
    setView(a) { camAz = a; if (!sim.EYE.heads.length) sim.EYE.mid = PI - a; },
    setEye(cx, cz, mid, heads) { sim.EYE.cx = cx; sim.EYE.cz = cz; sim.EYE.mid = mid; sim.EYE.heads = heads; if (B) B.uniforms.uCam.value.set(cx, 1.3, cz); },
    get camAz() { return camAz; },
    onMatch: sim.onMatch, forceGoal: sim.forceGoal, forceGag: sim.forceGag, stare: sim.stare, redCard: sim.redCard, celebrate() {},
    setLow(q) { if (B) B.setLow(q); },
    update(dt) { const n = Math.max(1, Math.ceil(dt * 60 - 0.01)); for (let i = 0; i < n; i++) sim.tick(dt / n); if (!flat) draw(dt); },
  };
  // the picture for a moment that is over (stadium-replay.js): a flat list of the ball and the men, `set` who is in it; null: the match as it stands again
  api.show = (F, set, o, per) => {
    if (flat) return; if (!F) { draw(0); return; } k = 0;
    for (const p of all) { const i = p.i, q = o + i * per; if (i >= 23 || !set.has(i) || !F[q + 10]) { B.hide(i); continue; } B.place(i, F[q], F[q + 1], F[q + 2], F[q + 3], F[q + 4], F.subarray(q + 11, q + per)); B.face(i, F[q + 5], F[q + 6], F[q + 7], F[q + 8]); B.prop(i, F[q + 9], 0, 0, 0); const air = Math.max(0, F[q + 11]) * F[q + 4] + F[q + 1]; cast(F[q], F[q + 2], 1.75 * F[q + 4], 0.62 * F[q + 4], air, 0.2); streak(F[q], F[q + 2], F[q + 3], 0.7 * F[q + 4], 0.8 * F[q + 4], 0.4 * F[q + 4], clamp(0.5 - air * 0.2, 0.15, 0.5)); }
    B.flush(); ballMesh.position.set(F[1], F[2], F[3]); ballMesh.scale.setScalar(1.15); streak(F[1], F[3], 0, 0.5, 0.5, 0.25, clamp(0.55 - F[2] * 0.09, 0.12, 0.55));
    shadows.count = k; shadows.instanceMatrix.needsUpdate = true; shadows.userData.op.needsUpdate = true;
  };
  api.ballMesh = ballMesh; api.shadows = shadows;
  if (!flat) draw(1 / 60);
  return api;
}
