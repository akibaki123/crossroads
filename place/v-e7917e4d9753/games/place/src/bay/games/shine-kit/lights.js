// THE SHINE KIT, light: every bulb with its halo, the light a machine throws on the floor and on the wall behind it, all in ONE draw and no real lamp. The pattern is worked out here, a number a bulb.
//   const L = makeLights(ctx, G, [{ run: 'frame', at: [[x, y, z], ...], c: 0xffd890, r: 0.05, group?: name }], [{ at, size: [w, d], c, wall?: true }]);  L.mood('win', 1.5) ; L.frame(dt)
// moods: idle (a slow chase), spin (it runs), tease (it holds its breath, faster and faster), win, big (everything), bonus (in colours), off. A run may be told its own: L.mood('win', secs, 'wheel').
import * as THREE from 'three';
export const PARTY = [0xffd23f, 0xff3d6e, 0x3fd0ff, 0x9a6bff, 0x5dff8a].map((c) => new THREE.Color(c));
const fr = (x) => x - Math.floor(x), soft = (x) => Math.max(0, Math.min(1, x));
// i: which of n in its run, u = i / n, t: s since the mood began, T: the clock -> how bright (0 dark, 1 lit, 1.6 blazing)
export const MOODS = {
  off: () => 0.03,
  idle: (i, n, t, T) => 0.26 + 0.8 * soft(1 - fr(i / Math.max(8, n / Math.max(1, Math.round(n / 14))) - T * 0.32) * 3.2) + 0.1 * Math.sin(T * 1.3 + i * 2.4),
  spin: (i, n, t, T) => 0.18 + 1.15 * soft(1 - fr(i / 7 - T * 2.6) * 2.4),
  tease: (i, n, t, T) => { const f = 5 + t * 6; return 0.12 + 1.35 * (0.5 + 0.5 * Math.sin(T * f * 2 + (i % 2) * 3.14)) * soft(0.4 + t); },
  win: (i, n, t, T) => (fr((i % 2) * 0.5 + T * 3.2) < 0.5 ? 1.35 : 0.16),
  big: (i, n, t, T) => 0.35 + 1.3 * soft(1 - fr(i / 5 - T * 3.4) * 1.7) + (fr(T * 6) < 0.16 ? 0.7 : 0),
  bonus: (i, n, t, T) => 0.45 + 0.85 * soft(1 - fr(i / 6 + T * 1.5) * 1.6),
};
const V = `attribute vec3 aAt, aC; attribute vec4 aS; attribute float aK; varying vec2 v; varying vec3 vC; varying float vK, vWay;
void main() { v = position.xy * 2.; vC = aC; vK = aK; vWay = aS.w; vec4 p;
  if (aS.w < .5) { p = modelViewMatrix * vec4(aAt, 1.); float r = aS.x * 5., k = 1. - min(.5, r * .8 / max(.01, length(p.xyz))); p.xyz *= k; p.xy += position.xy * 2. * r * k; }
  else if (aS.w < 1.5) p = modelViewMatrix * vec4(aAt + vec3(position.x * aS.x, 0., -position.y * aS.y), 1.);
  else p = modelViewMatrix * vec4(aAt + vec3(position.x * aS.x, position.y * aS.y, 0.), 1.);
  gl_Position = projectionMatrix * p; }`;
const F = `varying vec2 v; varying vec3 vC; varying float vK, vWay;
void main() { float d = length(v); if (d > 1.) discard; vec3 c; float a = 0.;
  if (vWay < .5) { float q = d * 5.; a = smoothstep(1.08, .92, q); vec2 n = v * 5.; float hi = smoothstep(.5, .0, length(n - vec2(-.35, .4))), k = min(vK, 1.);
    vec3 off = vC * (.16 + .2 * max(0., n.y)) + hi * .28, on = mix(vC, vec3(1.), .25 + .6 * smoothstep(1., .1, q)); c = mix(off, on * min(1.25, .5 + vK), k) * a; float h = pow(max(0., 1. - d), 2.6); c += vC * h * vK * (.36 + .4 * k); }
  else { float h = pow(max(0., 1. - d), 1.6); c = vC * h * vK; }
  gl_FragColor = vec4(c, a);
  #include <colorspace_fragment>
}`;
export function makeLights(ctx, G, runs, spill = []) {
  const L = [], by = {}, C = new THREE.Color(); for (const r of runs) { const R = by[r.run] = by[r.run] || { from: L.length, n: 0, mood: 'idle', t: 0, left: 0, back: 'idle', hue: null, sets: [] }; R.sets.push([L.length, r.at.length]); r.at.forEach((p, i) => { L.push({ at: p, r: r.r ?? 0.05, c: C.set(r.c ?? 0xffd890).clone(), R, i, n: r.at.length, k: 0 }); }); R.n += r.at.length; }
  const n0 = L.length, S = spill.map((s) => ({ ...s, col: new THREE.Color(s.c ?? 0xffb060), k: s.k ?? 0.35 })), N = n0 + S.length, g = new THREE.InstancedBufferGeometry(), p = new THREE.PlaneGeometry(1, 1), A = (k, d) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(N * d), d); g.setAttribute(k, a); return a; };
  g.index = p.index; g.setAttribute('position', p.attributes.position); g.instanceCount = N; const at = A('aAt', 3), hue = A('aC', 3), sh = A('aS', 4), K = A('aK', 1); hue.usage = K.usage = THREE.DynamicDrawUsage;
  L.forEach((b, i) => { at.setXYZ(i, ...b.at); b.c.toArray(hue.array, i * 3); sh.setXYZW(i, b.r, b.r, 0, 0); }); S.forEach((s, j) => { at.setXYZ(n0 + j, ...s.at); s.col.toArray(hue.array, (n0 + j) * 3); sh.setXYZW(n0 + j, s.size[0], s.size[1], 0, s.wall ? 2 : 1); });
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: F, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); m.frustumCulled = false; m.renderOrder = 4; G.add(m); let T = 0, sum = 0.5;
  const out = {
    mesh: m, runs: by, get level() { return sum; },
    // how the runs named (or all) burn: for `secs`, then as before (left out: until told otherwise). hue: all of one colour, null its own
    mood(name, secs = 0, ...which) { for (const k of which.length ? which : Object.keys(by)) { const R = by[k]; if (!R) continue; if (secs) { if (!R.left) R.back = R.mood; R.left = secs; } else { R.left = 0; R.back = name; } if (R.mood !== name) { R.mood = name; R.t = 0; } } },
    hue(c, ...which) { for (const k of which.length ? which : Object.keys(by)) if (by[k]) by[k].hue = c == null ? null : new THREE.Color(c); },
    spill(j, c, k) { if (c != null) S[j].col.set(c); if (k != null) S[j].k = k; },
    frame(dt) {
      T += dt; let tot = 0; for (const k in by) { const R = by[k]; R.t += dt; if (R.left > 0 && (R.left -= dt) <= 0) { R.left = 0; R.mood = R.back; R.t = 0; } }
      for (let i = 0; i < n0; i++) { const b = L[i], R = b.R, k = MOODS[R.mood](b.i, b.n, R.t, T); b.k += (k - b.k) * Math.min(1, dt * 26); K.array[i] = b.k; tot += b.k; const c = R.mood === 'bonus' || (R.mood === 'big' && !R.hue) ? PARTY[(b.i + Math.floor(T * 2)) % PARTY.length] : R.hue || b.c; hue.array[i * 3] = c.r; hue.array[i * 3 + 1] = c.g; hue.array[i * 3 + 2] = c.b; }
      sum += (tot / Math.max(1, n0) - sum) * Math.min(1, dt * 12); S.forEach((s, j) => { K.array[n0 + j] = s.k * (0.45 + sum); s.col.toArray(hue.array, (n0 + j) * 3); }); K.needsUpdate = hue.needsUpdate = true;
    },
    dispose() { G.remove(m); g.dispose(); m.material.dispose(); },
  }; return out;
}
// points along a line of corners, every `step` metres (even on each side): where bulbs sit
export function along(pts, step, closed = false) { const L = [], n = pts.length; for (let i = 0; i < (closed ? n : n - 1); i++) { const a = pts[i], b = pts[(i + 1) % n], l = Math.hypot(...a.map((x, k) => b[k] - x)), m = Math.max(1, Math.round(l / step)); for (let j = 0; j < m; j++) L.push(a.map((x, k) => x + (b[k] - x) * j / m)); } if (!closed) L.push(pts[n - 1]); return L; }
export const round = (cx, cy, z, r, n, a0 = 0, a1 = 6.2832) => Array.from({ length: n }, (_, i) => { const a = a0 + (a1 - a0) * i / (Math.abs(a1 - a0) > 6.28 ? n : n - 1); return [cx + Math.sin(a) * r, cy + Math.cos(a) * r, z]; });
