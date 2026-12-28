// THE MAP ON THE TABLE (three.js): the lands stand up out of the sea, a lamp over them. It only shows: which land has which colour, how high, how bright; who marches where. What is flat over it (numbers, arrows, dice) is over.js.
// Light on the card: one drawing for all lands (a small table of numbers says how each looks), one for the sea, a few for the pieces; and a picture is only drawn when something moves.
import * as THREE from 'three';
import { inkOf, reliefOf, seaOf, routes } from './bake.js';
import { lookOf, rgb } from '../look.js';
export const TOP = 9;                       // how high a land stands
const ease = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
const LAMP = 'float lamp(vec2 p) { vec2 q = (p - vec2(0.0, -20.0)) / vec2(980.0, 640.0); return 0.34 + 0.86 * exp(-dot(q, q) * 1.25); }';
export const inside = (r, x, y) => { let c = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if ((r[i + 1] > y) !== (r[j + 1] > y) && x < (r[j] - r[i]) * (y - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) c = !c; return c; };

export function* boardSteps(canvas, m) {
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' }), N = m.lands.length, [MW, MH] = m.size, X = (x) => x - MW / 2, Z = (y) => y - MH / 2; yield 40;
  R.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); R.setClearColor(0x0a0b0a);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1.6, 200, 9000), K = Math.min(2, R.capabilities.maxTextureSize / MW), tex = (c) => { const t = new THREE.CanvasTexture(c); t.flipY = false; t.anisotropy = Math.min(8, R.capabilities.getMaxAnisotropy()); return t; };   // (colours stay as they are painted: every shader here writes to the screen as it is)
  const LINES = routes(m); yield 60; const ink = tex(inkOf(m, K)); yield 90; const relief = tex(reliefOf(m)); yield 60; const sea = tex(seaOf(m, K, LINES)); yield 60;
  // ---- how each land looks now, four rows of four numbers: 0 colour + pattern, 1 the colour before, 2 where the new one spreads from + how far + how high, 3 dimmed, pulsing, flashing, its region is one man's
  const D = new Float32Array(N * 4 * 4), data = new THREE.DataTexture(D, N, 4, THREE.RGBAFormat, THREE.FloatType); data.needsUpdate = true;
  const U = { uD: { value: data }, uInk: { value: ink }, uRel: { value: relief }, uT: { value: 0 }, uSize: { value: new THREE.Vector2(MW, MH) } };
  const mat = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, uniforms: U, vertexShader: `
    in float aL; in float aTop; in float aSide; uniform highp sampler2D uD; uniform vec2 uSize; out vec2 vP; out float vTop; out float vSide; flat out int vL;
    void main() { vL = int(aL + 0.5); vec4 c = texelFetch(uD, ivec2(vL, 2), 0); vec3 p = position; p.y += c.w * step(0.5, aTop); vP = p.xz + uSize * 0.5; vTop = aTop; vSide = aSide; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`, fragmentShader: `
    precision highp float; precision highp int; uniform highp sampler2D uD; uniform sampler2D uInk; uniform sampler2D uRel; uniform float uT; uniform vec2 uSize; in vec2 vP; in float vTop; in float vSide; flat in int vL; out vec4 o; ${LAMP}
    float tri(float x) { return abs(fract(x) - 0.5) * 2.0; }
    float sgn(int k, vec2 p) { p /= 13.0; vec2 f = fract(p) - 0.5, g = fract(p + vec2(0.5 * floor(p.y), 0.0)) - 0.5; float w = 0.09;
      if (k == 0) return 1.0 - smoothstep(0.24 - w, 0.24 + w, length(g));
      if (k == 1) return 1.0 - smoothstep(0.23 - w, 0.23 + w, max(abs(f.x), abs(f.y)));
      if (k == 2) return smoothstep(0.74, 0.92, max(tri((p.x + p.y) * 0.6), tri((p.x - p.y) * 0.6)));
      if (k == 3) return 1.0 - smoothstep(0.14, 0.28, abs(fract(p.y + tri(p.x) * 0.45) - 0.5));
      if (k == 4) return 1.0 - smoothstep(0.14, 0.3, abs(fract((p.x + p.y) * 0.8) - 0.5));
      if (k == 5) return (1.0 - smoothstep(0.07, 0.16, min(abs(f.x), abs(f.y)))) * (1.0 - smoothstep(0.28, 0.36, max(abs(f.x), abs(f.y))));
      return 0.0; }
    void main() { vec2 uv = vP / uSize; vec4 a = texelFetch(uD, ivec2(vL, 0), 0), b = texelFetch(uD, ivec2(vL, 1), 0), c = texelFetch(uD, ivec2(vL, 2), 0), e = texelFetch(uD, ivec2(vL, 3), 0); vec3 ink = texture(uInk, uv).rgb; float rel = texture(uRel, uv).r;
      float d = distance(vP, c.xy) + (rel - 0.5) * 70.0, rim = exp(-abs(d - c.z) * 0.09) * step(c.z, 2000.0); vec4 q = d < c.z ? a : b; vec3 col = q.rgb;
      col *= 1.0 - 0.22 * sgn(int(q.a + 0.5), vP); col *= 0.62 + 0.76 * rel; col = mix(col, col * 0.42, ink.g * (0.85 - 0.35 * e.w)); col = mix(col, vec3(1.0, 0.93, 0.7), e.w * ink.g * 0.28); col += rim * vec3(1.0, 0.75, 0.35) * 0.9;
      float p = 0.5 + 0.5 * sin(uT * 5.0); col = mix(col, vec3(1.0, 0.97, 0.85), min(1.0, e.y * (0.1 + 0.22 * p + ink.g * 0.75))); col = mix(col, col * 0.52, e.x); col += e.z * vec3(0.9, 0.85, 0.7);
      col = mix(col, vec3(0.02, 0.025, 0.02), min(1.0, max(ink.r * 0.72, ink.b * 0.95))); if (vTop < 0.99) col = q.rgb * (0.16 + 0.34 * vSide) * (1.0 - 0.5 * e.x) + e.y * 0.25; o = vec4(max(col, 0.0) * lamp(vP - uSize * 0.5), 1.0); }` });
  const pos = [], aL = [], aT = [], aS = [], idx = [], P2 = (r) => { const o = []; for (let i = 0; i < r.length; i += 2) o.push(new THREE.Vector2(r[i], r[i + 1])); return o; };
  for (let l = 0; l < N; l++) {
    for (const P of m.lands[l].shape) {
      const rings = P.map(P2), out = rings[0], holes = rings.slice(1); if (THREE.ShapeUtils.isClockWise(out)) out.reverse(); for (const h of holes) if (!THREE.ShapeUtils.isClockWise(h)) h.reverse();
      const tri = THREE.ShapeUtils.triangulateShape(out, holes), b = pos.length / 3, put = (x, y, z, t, s) => { pos.push(X(x), y, Z(z)); aL.push(l); aT.push(t); aS.push(s); }; for (const r of [out, ...holes]) for (const p of r) put(p.x, TOP, p.y, 1, 0); for (const [i, j, k] of tri) idx.push(b + i, b + k, b + j);
      for (const r of [out, ...holes]) for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length], dx = q.x - p.x, dz = q.y - p.y, n = Math.hypot(dx, dz) || 1, s = 0.5 - 0.5 * dx / n, v = pos.length / 3; put(p.x, TOP, p.y, 0.985, s); put(q.x, TOP, q.y, 0.985, s); put(p.x, -3, p.y, 0, s); put(q.x, -3, q.y, 0, s); idx.push(v, v + 1, v + 2, v + 1, v + 3, v + 2); }
    } if (l % 8 === 7) yield 12;
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); for (const [n, a] of [['aL', aL], ['aTop', aT], ['aSide', aS]]) geo.setAttribute(n, new THREE.Float32BufferAttribute(a, 1)); geo.setIndex(idx); const lands = new THREE.Mesh(geo, mat); lands.frustumCulled = false; scene.add(lands); yield 20;
  // ---- the sea, the brass round it, the table under it: each at a height of its own, far apart
  const flat = (w, h, y, frag, uniforms = {}) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms, vertexShader: 'varying vec2 vP; varying vec2 vU; void main() { vP = position.xz; vU = vec2(uv.x, 1.0 - uv.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `varying vec2 vP; varying vec2 vU; ${LAMP} ${frag}` })); o.position.y = y; scene.add(o); };
  flat(MW, MH, 0, 'uniform sampler2D uS; void main() { gl_FragColor = vec4(texture2D(uS, vU).rgb * lamp(vP) * 1.12, 1.0); }', { uS: { value: sea } });
  flat(7000, 5000, -46, `float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
    void main() { float b = floor(vP.y / 150.0), g = n(vec2(vP.x * 0.006 + b * 7.0, vP.y * 0.11)) * 0.7 + n(vec2(vP.x * 0.02, vP.y * 0.3)) * 0.3; vec3 c = mix(vec3(0.17, 0.095, 0.055), vec3(0.34, 0.2, 0.11), g) * (0.85 + 0.3 * h(vec2(b, 3.0))); float s = abs(fract(vP.y / 150.0) - 0.5) * 150.0; c *= 1.0 - 0.6 * smoothstep(72.5, 75.0, s); float e = max(abs(vP.x) - ${(MW / 2 + 30).toFixed(1)}, abs(vP.y) - ${(MH / 2 + 28).toFixed(1)}); c *= 1.0 - 0.75 * exp(-max(e, 0.0) * 0.018); gl_FragColor = vec4(c * lamp(vP * 0.8) * 1.1, 1.0); }`);
  { const w = 17, bm = new THREE.ShaderMaterial({ vertexShader: 'varying vec3 vN; varying vec3 vP; void main() { vN = normal; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `varying vec3 vN; varying vec3 vP; ${LAMP} void main() { float k = vN.y > 0.5 ? 1.0 : vN.z > 0.5 ? 0.5 : 0.25; gl_FragColor = vec4(vec3(0.72, 0.52, 0.24) * k * lamp(vP.xz) * 0.95, 1.0); }` }); for (const [a, b, x, z] of [[MW + w * 2, w, 0, -MH / 2 - w / 2], [MW + w * 2, w, 0, MH / 2 + w / 2], [w, MH, -MW / 2 - w / 2, 0], [w, MH, MW / 2 + w / 2, 0]]) { const q = new THREE.BoxGeometry(a, 56, b); q.translate(x, -20, z); scene.add(new THREE.Mesh(q, bm)); } }
  // ---- the pieces: a man and a tower, many of each in one drawing
  scene.add(new THREE.HemisphereLight(0xfff1d8, 0x2a2018, 1.5)); { const l = new THREE.DirectionalLight(0xffe6bc, 2.4); l.position.set(-300, 900, 300); scene.add(l); }
  const lathe = (L, n = 14) => new THREE.LatheGeometry(L.map(([x, y]) => new THREE.Vector2(x, y)), n), MAX = 260, pm = new THREE.MeshLambertMaterial(), inst = (g, q, tint) => { const o = new THREE.InstancedMesh(g, q, MAX); o.count = 0; o.frustumCulled = false; if (tint) o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3); scene.add(o); return o; };
  const men = inst(lathe([[0, 0], [5.4, 0], [5.4, 1.6], [3.6, 3], [2.4, 8.5], [2.2, 11], [3.4, 12], [0.8, 12.6], [2.6, 13.6], [3.4, 16], [2.6, 18.4], [0, 19.4]]), pm, true), forts = inst(lathe([[0, 0], [7.4, 0], [7.4, 2], [5.6, 3.5], [5, 16], [7, 18], [7, 23], [5.4, 23], [5.4, 20.5], [0, 20.5]], 8), pm, true), dark = inst(new THREE.CircleGeometry(1, 16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.36, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }), false); dark.renderOrder = 1; yield 20;

  // ================================================================ what is shown now
  const S = { owner: Array(N).fill(-1), troops: Array(N).fill(0), drop: Array(N).fill(1) }, L = m.lands.map((l, i) => ({ i, x: l.at[0], y: l.at[1], lift: 0, liftTo: 0, dim: 0, dimTo: 0, pulse: 0, pulseTo: 0, flash: 0, held: 0, heldTo: 0, r: 5000, spread: 0 })), walkers = []; let t = 0, dirty = 3, W = 1, H = 1;
  const _m = new THREE.Matrix4(), _v = new THREE.Vector3(), COL = [-1, 0, 1, 2, 3, 4, 5].map((s) => { const c = rgb(lookOf(s).hex); return { rgb: c, c: new THREE.Color().setRGB(...c, THREE.SRGBColorSpace) }; });
  const paint = (row, i, s) => { const o = (row * N + i) * 4; D.set(COL[s + 1].rgb, o); D[o + 3] = s < 0 ? 9 : s; }; for (let i = 0; i < N; i++) { paint(0, i, -1); paint(1, i, -1); }
  // ---- the camera: the whole map in the free part of the window; the wheel goes nearer, dragging moves
  const view = { z: 1, x: 0, y: 0, tz: 1, tx: 0, ty: 0, pad: [70, 20, 100, 20], d: 2000, ox: 0, oz: 0 }, TILT = 0.34;
  const place = (z, x, y) => { const d = view.d / z, ax = view.ox / z + x, az = view.oz / z + y; cam.position.set(ax, Math.cos(TILT) * d, az + Math.sin(TILT) * d); cam.lookAt(ax, 0, az); cam.updateMatrixWorld(true); };
  const px = (x, y, z) => { _v.set(x, y, z).project(cam); return [(_v.x + 1) * W / 2, (1 - _v.y) * H / 2]; };
  function fit() {
    const [pt, pr, pb, pl] = view.pad, fw = Math.max(200, W - pl - pr), fh = Math.max(150, H - pt - pb); view.d = 2000; view.ox = view.oz = 0;
    for (let k = 0; k < 16; k++) { place(1, 0, 0); const q = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => px(a * (MW / 2 + 17), 0, b * (MH / 2 + 17))), xs = q.map((p) => p[0]), ys = q.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), u = (MW + 34) / (x1 - x0); view.ox += ((x0 + x1) / 2 - (pl + fw / 2)) * u * 0.9; view.oz += ((y0 + y1) / 2 - (pt + fh / 2)) * u * 0.9; view.d *= 1 + (Math.max((x1 - x0) / fw, (y1 - y0) / fh) - 1) * 0.9; } dirty = 3;
  }
  const clampPan = () => { const k = 1 - 1 / view.tz, a = MW / 2 * k * 1.1, b = MH / 2 * k * 1.15; view.tx = Math.max(-a, Math.min(a, view.tx)); view.ty = Math.max(-b, Math.min(b, view.ty)); };
  const ground = (sx, sy, h = 0) => { _v.set(sx / W * 2 - 1, 1 - sy / H * 2, 0.5).unproject(cam).sub(cam.position); const k = (h - cam.position.y) / _v.y; return [cam.position.x + _v.x * k, cam.position.z + _v.z * k]; };

  function pieces(dt) {
    let a = 0, b = 0, s = 0; const one = (o, n, x, y, z, k, c) => { if (n >= MAX) return n; _m.makeScale(k, k, k); _m.setPosition(x, y, z); o.setMatrixAt(n, _m); o.instanceColor.setXYZ(n, c.r, c.g, c.b); return n + 1; }, shade = (x, y, z, r) => { if (s >= MAX) return; _m.makeScale(r * 1.25, 1, r); _m.setPosition(x + 1.5, y + 0.8, z); dark.setMatrixAt(s++, _m); };
    for (let i = 0; i < N; i++) {
      const l = L[i], n = S.troops[i]; if (S.drop[i] < 1) S.drop[i] = Math.min(1, S.drop[i] + dt / 0.28); if (n < 1) continue; const c = COL[S.owner[i] + 1].c, y = TOP + l.lift, fall = (1 - ease(S.drop[i])) * 46, X0 = X(l.x), Z0 = Z(l.y) - 19;
      const put = (fort, dx, dz, q, last) => { shade(X0 + dx, y, Z0 + dz, 5.6 * q); if (fort) b = one(forts, b, X0 + dx, y + 0.4, Z0 + dz, q, c); else a = one(men, a, X0 + dx, y + 0.4 + (last ? fall : 0), Z0 + dz, q, c); };
      if (n < 4) put(0, 0, 0, 1.4, true); else if (n < 10) { put(0, -9, -1, 1.3); put(0, 9, -1, 1.3); put(0, 0, 4, 1.4, true); } else { put(1, 0, -4, n > 24 ? 1.7 : 1.4); put(0, -14, 2, 1.25); put(0, 14, 2, 1.25, true); }
    }
    for (let q = walkers.length - 1; q >= 0; q--) {
      const w = walkers[q]; w.t += dt; let live = 0;
      for (let j = 0; j < w.n; j++) { const u = (w.t - w.wait - j * 0.05) / w.s; if (u >= 1) continue; live++; if (u < 0) continue; const P = w.at(ease(u) * 0.5 + u * 0.5), side = ((j % 3) - 1) * 7, x = X(P[0]) + side * P[3], z = Z(P[1]) - side * P[2] - 6; if (!P[4]) shade(x, TOP, z, 5); a = one(men, a, x, TOP + P[4] + Math.abs(Math.sin((u * w.len / 16 + j) * Math.PI)) * 4, z, 1.3, COL[w.seat + 1].c); }
      if (!live) { walkers.splice(q, 1); w.done(); }
    }
    men.count = a; forts.count = b; dark.count = s; for (const o of [men, forts, dark]) { o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true; }
  }
  const B = { m, S, L, view, LINES, renderer: R, scene, cam, lands, get t() { return t; }, get size() { return [W, H]; },
    set(owner, troops) { for (let i = 0; i < N; i++) { if (S.owner[i] !== owner[i]) { S.owner[i] = owner[i]; paint(0, i, owner[i]); paint(1, i, owner[i]); L[i].r = 5000; L[i].spread = 0; } S.troops[i] = troops[i]; } dirty = 2; },
    // the land changes hands: the new colour runs over it from where they came in
    take(i, seat, from, s = 0.55) { const l = L[i]; paint(1, i, S.owner[i]); paint(0, i, seat); S.owner[i] = seat; l.fx = from[0]; l.fy = from[1]; l.r = 1; let far = 0; for (const P of m.lands[i].shape) for (let k = 0; k < P[0].length; k += 6) far = Math.max(far, Math.hypot(P[0][k] - from[0], P[0][k + 1] - from[1])); l.far = far + 60; l.spread = l.far / s; dirty = 2; },
    drop(i) { S.drop[i] = 0; dirty = 2; }, flash(i, k = 0.5) { L[i].flash = Math.max(L[i].flash, k); dirty = 2; },
    // men on their way over these lands (or points of the map); resolves when the last is there. stop: how far along they go
    march(ids, seat, n, s, { wait = 0, stop = 1 } = {}) {
      const pts = ids.map((i) => (Array.isArray(i) ? i : [L[i].x, L[i].y])), len = pts.slice(1).reduce((a, p, k) => a + Math.hypot(p[0] - pts[k][0], p[1] - pts[k][1]), 0) || 1;
      const at = (u) => { let d = u * stop * len; for (let k = 1; k < pts.length; k++) { const a = pts[k - 1], b = pts[k], q = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; if (d <= q || k === pts.length - 1) { const f = Math.min(1, d / q); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, (b[0] - a[0]) / q, (b[1] - a[1]) / q, q > 130 ? Math.sin(Math.PI * f) * Math.min(60, q * 0.12) : 0]; } d -= q; } return [...pts[0], 1, 0, 0]; };
      dirty = 2; return new Promise((done) => walkers.push({ at, seat, n, s, wait, t: 0, len: len * stop, done }));
    },
    // which lands stand out: up (raised), targets (they pulse), bright (these stay lit, all others go dark), held (regions in one hand)
    mark({ up = -1, targets = null, bright = null, held = null } = {}) { for (let i = 0; i < N; i++) { const l = L[i], T = !!targets && targets.has(i); l.liftTo = i === up ? 9 : 0; l.pulseTo = T ? 1 : 0; l.dimTo = bright && !bright.has(i) && i !== up && !T ? 1 : 0; if (held) l.heldTo = held.has(i) ? 1 : 0; } dirty = 2; },
    screen(i, up = 0) { return px(X(L[i].x), TOP + L[i].lift + up, Z(L[i].y)); }, at: (x, y, h = TOP) => px(X(x), h, Z(y)), scale: () => { const a = px(-50, 0, 0), b = px(50, 0, 0); return (b[0] - a[0]) / 100; },
    // which land is under the pointer: a badge first (so the small ones are as easy as the big), then the land itself, then the nearest within a finger's width
    hit(sx, sy, reach = 20) {
      let best = -1, d = reach; for (let i = 0; i < N; i++) { const p = B.screen(i), q = Math.hypot(p[0] - sx, p[1] - sy); if (q < d) { d = q; best = i; } } if (best >= 0) return best;
      for (const r of [0, 5, 10]) for (const [ox, oy] of r ? [[r, 0], [-r, 0], [0, r], [0, -r]] : [[0, 0]]) { const [gx, gz] = ground(sx + ox, sy + oy, TOP), x = gx + MW / 2, y = gz + MH / 2; for (let i = 0; i < N; i++) if (m.lands[i].shape.some((P) => inside(P[0], x, y) && !P.slice(1).some((h) => inside(h, x, y)))) return i; } return -1;
    },
    zoom(k, sx, sy) { const z = Math.max(1, Math.min(3.2, view.tz * k)), g = ground(sx, sy), f = view.tz / z; view.tx = g[0] + (view.tx - g[0]) * f; view.ty = g[1] + (view.ty - g[1]) * f; view.tz = z; if (z === 1) view.tx = view.ty = 0; clampPan(); dirty = 2; },
    pan(dx, dy) { const u = 1 / B.scale(); view.tx -= dx * u; view.ty -= dy * u; clampPan(); view.x = view.tx; view.y = view.ty; dirty = 2; }, home() { view.tz = 1; view.tx = view.ty = 0; dirty = 2; },
    resize(w, h) { W = w; H = h; R.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); fit(); place(view.z, view.x, view.y); }, wake() { dirty = Math.max(dirty, 2); },
    // true: a picture was drawn. Nothing moves: nothing is drawn
    frame(dt) {
      t += dt; let on = false; const go = (l, a, b, r) => { if (l[a] === l[b]) return; const d = l[b] - l[a]; l[a] = Math.abs(d) < 0.01 ? l[b] : l[a] + d * (1 - Math.exp(-dt * r)); on = true; };
      for (const l of L) { go(l, 'lift', 'liftTo', 16); go(l, 'dim', 'dimTo', 12); go(l, 'pulse', 'pulseTo', 14); go(l, 'held', 'heldTo', 4); if (l.pulse > 0) on = true; if (l.flash > 0) { l.flash = Math.max(0, l.flash - dt * 1.6); on = true; } if (l.spread) { l.r += l.spread * dt; if (l.r > l.far) { l.r = 5000; l.spread = 0; } on = true; } }
      for (const [a, b] of [['z', 'tz'], ['x', 'tx'], ['y', 'ty']]) if (view[a] !== view[b]) { const d = view[b] - view[a]; view[a] = Math.abs(d) < (a === 'z' ? 0.001 : 0.2) ? view[b] : view[a] + d * (1 - Math.exp(-dt * 14)); on = true; } if (walkers.length || S.drop.some((d) => d < 1)) on = true; if (on) dirty = Math.max(dirty, 2); if (dirty <= 0) return false; dirty--;
      for (const l of L) { const o = (2 * N + l.i) * 4, p = (3 * N + l.i) * 4; D[o] = l.fx || 0; D[o + 1] = l.fy || 0; D[o + 2] = l.r; D[o + 3] = l.lift; D[p] = l.dim; D[p + 1] = l.pulse; D[p + 2] = l.flash; D[p + 3] = l.held; } data.needsUpdate = true; U.uT.value = t; pieces(dt); place(view.z, view.x, view.y); R.render(scene, cam); return true;
    } };
  return B;
}
