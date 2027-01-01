// THE MAGIC BALL (his 24 Dec 01:23: "a magic ball you lean into and look at and the whole thing starts and lasts like 5-10 seconds but its semi fast and then you snap out of it"): a ball of glass on a dark stand, in the dead
// corner behind the deep sofa. He bends over it, the smoke parts, and he is pulled out of world after world without a cut (worlds.js, chain.js); the last thing round all of them is this very ball, and himself bent over
// it, seen from behind; there it lets go of him. Everybody else sees him bent over it, its light on his face and on the wall. Nothing is sent: only that he is at it.
import * as THREE from 'three';
import { Walker } from '../../../people/walker.js';
import { floorAt } from '../../../plan.js';
import { DOWN, HALF, ARCH, vault } from '../pieces.js';
import { ZOOM, OPEN, chain, pick, depth, sizeAt, distFor, eyeAt, FOV, worldAt } from './chain.js';
import { Zoom } from './zoom.js';
import { AT } from './place.js';
import { ballSounds } from './sound.js';
import { tile, smoke } from './paint.js';
const PI = Math.PI, clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), ease = (k) => { k = clamp(k); return k * k * (3 - 2 * k); }, mix = (a, b, k) => a + (b - a) * k;
const MOST = 26, POSE = { lean: 0.62, head: 0.1 };   // MOST: tiles at the most
const VIEW = (() => { const v = [0.32, 0.55, -0.77], l = Math.hypot(...v); return v.map((q) => q / l); })();   // the way out: from the ball up past his right shoulder, clear of him, into the room

export function kugla(kit) {
  const r = kit.room, c = Math.cos(r.yaw), s = Math.sin(r.yaw), W = (x, y, z, o) => o.set(r.x + x * c + z * s, r.y + y, r.z - x * s + z * c), uid = `${r.id}/kugla`, U = kit.uses.find((q) => q.id === uid), lamp = r.lights.find((l) => l.kugla), N = (navigator.deviceMemory || 8) <= 4 ? 768 : 1024;
  const O = W(AT.x, AT.y, AT.z, new THREE.Vector3()), OUT = new THREE.Vector3(VIEW[0] * c + VIEW[2] * s, VIEW[1], -VIEW[0] * s + VIEW[2] * c), z = new Zoom(N, MOST), u = z.u; u.uO.value.copy(O);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(AT.r, 40, 28), z.glassMat); ball.position.copy(O); ball.matrixAutoUpdate = false; ball.updateMatrix(); kit.group.add(ball); const shine = light(W), sm = shine.material.uniforms; shine.position.set(0, 0, 0); kit.group.add(shine);
  // where the ball stands in this picture, whatever camera takes it
  const _p = new THREE.Vector3(), _s = new THREE.Vector2(); ball.onBeforeRender = (R, _, cam) => { _p.copy(O).project(cam); R.getDrawingBufferSize(_s); const t = R.getRenderTarget(); if (t) _s.set(t.width, t.height); const w = Math.tan(cam.fov * PI / 360) * cam.aspect, d = Math.max(AT.r * 1.02, cam.position.distanceTo(O)); u.uRes.value.copy(_s); u.uC.value.set(_p.x, _p.y, sizeAt(d, AT.r, w), 1 / cam.aspect); u.uYaw.value = Math.atan2(cam.position.x - O.x, cam.position.z - O.z); };
  // --- the tiles: made ahead, one chain after the other
  let want = 0, list = null, work = null, plain = null, job = 0, looked = 0, T = 0, inside = 0, twin = null, warm = 0; const M = { C: null, got: 0, L: [], next: null };
  const order = () => { const C = M.C = chain(list || pick(want || looked)), id = ++job; want = 0; list = null; if (C.n > MOST) console.warn('kugla', C.n); M.got = 0; for (const q of M.L) q.b.close && q.b.close(); M.L.length = 0; const plan = { C: { ids: C.ids, R: C.R, H: C.H, n: C.n }, N, id, S: z.smoky ? 0 : 512 };
    if (!work && !plain) try { work = new Worker(new URL('./paint.js', import.meta.url), { type: 'module' }); work.onmessage = ({ data: q }) => { if (q.id !== job) { if (q.b) q.b.close(); return; } if (q.bad) { byHand(q.bad); return; } if (q.k < 0) z.smoke(q.b); else M.L.push(q); }; work.onerror = (e) => { e.preventDefault(); byHand(e.message); }; } catch (e) { byHand(e.message); }
    if (work) work.postMessage(plan); else if (plain) plain.k = 0; };
  const byHand = (why) => { console.warn('kugla: no worker,', why); if (work) work.terminate(); work = null; plain = { cv: [0, 1].map(() => { const q = document.createElement('canvas'); q.width = q.height = N; return q; }), k: 0 }; M.got = 0; M.L.length = 0; };
  const ready = () => !!M.C && M.got >= M.C.n;
  // one piece a picture: a tile to the card, or (no worker) a tile drawn
  const tend = () => { const g = kit.gl(); if (!z.smoky && plain) { const q = document.createElement('canvas'); q.width = q.height = 512; smoke(q.getContext('2d'), 512); z.smoke(q); return; } if (plain && M.C && M.got < M.C.n && plain.k <= M.got) { const k = plain.k++, a = plain.cv[k & 1]; tile(a.getContext('2d'), N, M.C, k, k ? plain.cv[1 - (k & 1)] : null); M.L.push({ k, b: a }); return; } if (M.L.length && g) { const q = M.L.shift(); z.put(g.renderer, q.k, q.b); if (q.b.close) q.b.close(); M.got = q.k + 1; } };
  // --- himself, as others see him: only for the last second
  const his = () => { const D = kit.door(), g = kit.gl(); if (twin || !D || !D.me || !g || !D.me.person) return; twin = new Walker(D.me.person, D.me.name || 'x', g.scene, { low: true, seed: 5 }); twin.tag.visible = false; twin.show(false); twin.who = D.me.person; };
  // everything it needs is drawn once, very small, before he ever presses E
  const prime = () => { const g = kit.gl(), R = g.renderer, t = new THREE.WebGLRenderTarget(8, 8), was = R.getRenderTarget(); u.uOpen.value = 0.5; R.setRenderTarget(t); R.render(z.stage, z.eye); R.setRenderTarget(was); u.uOpen.value = 0; t.dispose(); warm = 1; };
  const busy = () => { const D = kit.door(); if (!D) return null; for (const q of D.people.values()) if (q.use === uid) return q.id; return null; };
  const me = { on: false, t: 0, wait: 0, full: false, out: false, d: 0, L: 0 }, foe = { id: null, t: 0 }; let glow = 0; const snd = ballSounds(kit.snd);
  const bent = { kind: 'kugla',
    pose(b, q) { q.lean += POSE.lean; q.hPitch += POSE.head + 0.02 * Math.sin(b.T * 1.3); q.side += 0.03 * Math.sin(b.T * 0.9); q.shrugL += 0.02; q.shrugR += 0.02; },
    arm(b, a, i, g, rt) { const sd = a.side; g.on = 1; g.shape = 'open'; if (i) { g.W.set(-0.13, 0, -0.17).applyMatrix4(rt).add(O); g.W.y = r.y + AT.top + 0.035; g.Z.set(0.25, -0.1, 1).applyMatrix4(rt).normalize(); g.Y.set(0, 1, 0); g.pole.set(-0.5, -0.5, -0.6).applyMatrix4(rt); return g; }   /* (one hand on the little table, the other at the glass) */ g.W.set(sd * (AT.r + 0.055), 0, -0.1).applyMatrix4(rt).add(O); g.W.y = O.y - 0.045 + 0.01 * Math.sin(b.T * 1.7 + sd); g.Z.set(-sd * 0.12, 0.2, 1).applyMatrix4(rt).normalize(); g.Y.set(sd, 0.25, 0).applyMatrix4(rt).normalize(); g.pole.set(sd * 0.9, -0.6, -0.3).applyMatrix4(rt); return g; } };
  U.does = (who) => (who ? bent : { kind: 'kugla' });   // (his own trunk stays out of his eyes)
  const wild = (t) => { const k = ease((t - 0.8) / 4.2) * (1 - ease((t - ZOOM.SEC + 2.3) / 0.9)); u.uW.value.set(0.05 + 0.17 * k, 0, 0.34 * k * k).multiplyScalar(ease(t) * (1 - ease((t - ZOOM.SEC + 2.3) / 0.9))); u.uRot.value = 0.13 * Math.sin(t * 0.62) * (1 - ease((t - ZOOM.SEC + 2.3) / 0.9)); };
  const play = {
    start() { me.on = true; me.t = me.wait = 0; me.full = me.out = false; if (!M.C) order(); his(); },
    frame(dt) {
      const g = kit.gl(), A = g.cam.aspect, diag = Math.hypot(1, 1 / A) * 1.03, view = { roll: 0 }, sx = Math.sin(U.yaw), sz = Math.cos(U.yaw); me.wait += dt; if (ready()) me.t += dt; const t = me.t, C = M.C, nearW = Math.tan(Math.asin(AT.r / ZOOM.LEAN)) / diag, nearF = Math.min(FOV.NEAR, Math.atan(nearW / A) * 360 / PI); if (!ready() && me.wait > 9) return { num: null, bar: 1, done: true };
      // down to the glass, till there is nothing beside it
      const e0 = U.eyes, k = ease(me.wait / 0.7), ex = U.x + sx * e0.out - O.x, ey = U.y + e0.y - O.y, ez = U.z + sz * e0.out - O.z, l = Math.hypot(ex, ey, ez);
      let d = mix(l, ZOOM.LEAN, k), dir = [ex / l, ey / l, ez / l], fov = mix(e0.fov, nearF, k); u.uIn.value = k; u.uOpen.value = t > 0 ? ease((t - OPEN[0]) / (OPEN[1] - OPEN[0])) : 0; u.uGlass.value = 1 - u.uOpen.value;
      if (C) { me.L = depth(C, t, AT.r, Math.tan(FOV.FAR * PI / 360) * A); u.uL.value = me.L - Math.log2(ZOOM.CORE); u.uTop.value = C.n - 1; wild(t); if (t > 0) snd.ride('ride', t, worldAt(C, me.L)); }
      me.full = t > OPEN[1] && k >= 1; if (me.full) { u.uOpen.value = u.uGlass.value = 1; const q = C.ball / 2 ** me.L; me.out = q < diag; if (me.out) { fov = eyeAt(q, diag, nearF); d = distFor(q, AT.r, Math.tan(fov * PI / 360) * A); dir = [OUT.x, OUT.y, OUT.z]; } else { d = ZOOM.LEAN; dir = [OUT.x, OUT.y, OUT.z]; } u.uC.value.set(0, 0, q, 1 / A); }
      view.x = O.x + dir[0] * d; view.y = O.y + dir[1] * d; view.z = O.z + dir[2] * d; view.yaw = Math.atan2(-dir[0], -dir[2]); view.pitch = Math.asin(clamp(-dir[1], -1, 1)); view.fov = fov; me.d = d;
      if (twin) { const b = kit.body(kit.door().me.id); if (b) { twin.b.drunk = b.b.drunk; twin.move(dt, { x: U.x, y: U.y, z: U.z, yaw: U.yaw, pitch: U.nod }, (x, q) => floorAt(kit.H, x, q, true) ?? U.y, bent); } twin.show(me.out); twin.tag.visible = false; }
      return { num: null, bar: 1, view, done: t >= ZOOM.SEC, stay: me.wait < 1 };
    },
    // the whole picture is the zoom: the house behind it isn't drawn
    over(R) { if (!me.full || me.out) return false; z.draw(R); return true; },
    end() { snd.stop(); const saw = me.t > ZOOM.SEC * 0.4; me.on = me.full = me.out = false; u.uOpen.value = u.uIn.value = 0; u.uGlass.value = 1; if (twin) twin.show(false); if (saw) { looked++; order(); snap(); snd.snap(); } },
  };
  // let go of: the room swims for a moment and is still
  let dazed = 0; const snap = () => { dazed = 1.1; };
  const swim = (dt) => { if (!dazed) return; dazed = Math.max(0, dazed - dt); const g = kit.gl(), st = g.renderer.domElement.style, k = (dazed / 1.1) ** 2; st.filter = k > 0.02 ? `blur(${(7 * k).toFixed(2)}px)` : ''; st.transform = k > 0.004 ? `scale(${(1 + 0.05 * k).toFixed(4)}) rotate(${(1.3 * k * Math.cos((1.1 - dazed) * 5)).toFixed(3)}deg)` : ''; };
  return { play, me, zoom: z, M, get ready() { return ready() && !!warm && !!twin; }, get glow() { return glow; }, who: busy, hide(on) { ball.visible = shine.visible = !on; }, want: (n) => { want = n; order(); }, list: (L) => { list = L; order(); },
    frame(dt) {
      T += dt; u.uTime.value = T; swim(dt); if (kit.inside()) inside += dt; const D = kit.door(); if (inside > 0.4) { if (!M.C) order(); tend(); snd.ahead(); if (inside > 1 && !twin) his(); else if (!warm && kit.gl()) prime(); }
      const id = busy(), mine = !!(D && D.me && id === D.me.id); glow += ((id ? 1 : 0) - glow) * (1 - Math.exp(-dt * (id ? 4 : 9))); if (glow < 0.002) glow = 0; if (inside > 0.4) { const e = kit.eye(), d = e ? Math.hypot(e.x - O.x, e.z - O.z) : 9; snd.sing(O.x, O.z, me.on && me.t > 0 ? 0 : glow, me.on && me.t > 0 ? 9 : d, 1.122); }
      // somebody else at it: the worlds go by in the glass here too, small, by this page's own chain
      if (id && !mine) { if (foe.id !== id) { foe.id = id; foe.t = -0.9; } if (foe.t < 0 && foe.t + dt >= 0 && inside > 0.4) snd.small(true, O.x, O.z); foe.t += dt; const t = foe.t; if (t > 0 && ready()) { u.uOpen.value = ease(t / 0.8); u.uIn.value = 0; u.uSize.value = 0.95; u.uL.value = depth(M.C, Math.min(t, ZOOM.SEC), AT.r, 0.9) - Math.log2(ZOOM.CORE) - 4.2 * clamp(t / ZOOM.SEC); u.uTop.value = M.C.n - 1; wild(Math.min(t, ZOOM.SEC)); u.uGlass.value = 1; } } else if (foe.id) { if (foe.t > 3 && inside > 0.4) snd.small(false, O.x, O.z); foe.id = null; if (!me.on) { u.uOpen.value = 0; u.uGlass.value = 1; } }
      u.uGlow.value = 0.92 + 0.45 * glow; const h = T * 0.9, a = 0.12 + glow * (1.5 + 0.18 * Math.sin(T * 2.3)), col = [mix(0.42, 0.55 + 0.35 * Math.sin(h), glow), mix(0.26, 0.42 + 0.25 * Math.sin(h + 2.1), glow), 1]; sm.uK.value.set(col[0] * a, col[1] * a, col[2] * a); if (lamp) { lamp.power = 0.45 * glow; lamp.c[0] = col[0]; lamp.c[1] = col[1]; lamp.c[2] = col[2]; }
    } };
}
// the ball's light on the wall behind it, the slope over it, the floor and the little table: a thin skin over them, brighter as it glows; and a breath of light round the ball itself
function light(W) {
  const P = [], K = [], I = [], v = new THREE.Vector3(), B = [AT.x, AT.y, AT.z], sheet = (nu, nv, f, n) => { const o = P.length / 3; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const [x, y, z] = f(i / nu, j / nv), m = typeof n === 'function' ? n(i / nu, j / nv) : n, dx = B[0] - x, dy = B[1] - y, dz = B[2] - z, d = Math.hypot(dx, dy, dz); W(x, y, z, v); P.push(v.x, v.y, v.z); const e = Math.min(i, nu - i, j, nv - j) ? 1 : 0; K.push(e * Math.max(0, (dx * m[0] + dy * m[1] + dz * m[2]) / d * 0.85 + 0.15) * 0.052 / (0.05 + d * d)); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = o + j * (nu + 1) + i, b = a + nu + 1; I.push(a, a + 1, b + 1, a, b + 1, b); } };
  const lo = DOWN.step + 0.012, z0 = 0.75, z1 = ARCH - 0.015, xa = HALF - 0.014; sheet(12, 9, (a, b) => [-xa, lo + (0.62 - lo) * b, z0 + (z1 - z0) * a], [1, 0, 0]); sheet(12, 9, (a, b) => { const x = -3.585 + 1.25 * b * b, z = z0 + (z1 - z0) * a; return [x, vault(x, z) - 0.016, z]; }, (a, b) => { const q = 0.35 + b; const l = Math.hypot(1, q); return [1 / l, -q / l, 0]; }); sheet(6, 10, (a, b) => [-xa, lo + 1.6 * b, ARCH + 0.02 + (2.48 - ARCH) * a], [1, 0, 0]); sheet(12, 12, (a, b) => [-3.58 + 1.1 * a, lo, 1.22 + 1.25 * b], [0, 1, 0]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 1)); g.setIndex(I); const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uK: { value: new THREE.Vector3() } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: 'attribute float aK; varying float vK; void main() { vK = aK; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying float vK; uniform vec3 uK; void main() { gl_FragColor = vec4(uK * vK * vec3(1.0, 0.8, 0.85), 1.0); }' })); m.renderOrder = 3; m.matrixAutoUpdate = false; return m;
}
