// THE DICE AND THE LAMPS, in the bay's metres: the two giant dice come over the edge beside the waterfall, fall to the casino's terrace and roll there; then the light jumps from lamp to lamp round the bay, each with its prize over it.
// Everything is a function of the time, so nothing here can go wrong for the pay: the faces are what rules.js threw. The dice never go into the ground: how high a turned cube stands is worked out.
import * as THREE from 'three';
import { SECS, LAMPS, TAX, walk } from './rules.js';
export const SIDE = 1.75, FLOOR = 1.795, AT = [-6.25, -6.2], REST = [[1.1, -0.8, 0.62], [-1.2, 0.38, -0.25]];       // each die's place at rest: x, z off AT, its turn
const G = 15.5, H = SIDE / 2, X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Q = (ax, a) => new THREE.Quaternion().setFromAxisAngle(ax, a), ease = (u) => u * u * (3 - 2 * u), clamp = (v) => Math.max(0, Math.min(1, v));
const UP = { 1: Q(X, 0), 6: Q(X, Math.PI), 2: Q(X, -Math.PI / 2), 5: Q(X, Math.PI / 2), 3: Q(new THREE.Vector3(0, 0, 1), Math.PI / 2), 4: Q(new THREE.Vector3(0, 0, 1), -Math.PI / 2) };   // (faces: +y 1, -y 6, +z 2, -z 5, +x 3, -x 4)
export function diceGeo() { // two draws' worth in one: a rounded cube with its pips
  const g = new THREE.BoxGeometry(SIDE, SIDE, SIDE, 7, 7, 7).toNonIndexed(), p = g.attributes.position, n = g.attributes.normal, v = new THREE.Vector3(), r = 0.2, k = H - r; const face = new Float32Array(p.count * 3), N = [];
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const f = [n.getX(i), n.getY(i), n.getZ(i)], id = f[1] > 0.5 ? 1 : f[1] < -0.5 ? 6 : f[2] > 0.5 ? 2 : f[2] < -0.5 ? 5 : f[0] > 0.5 ? 3 : 4, a = Math.abs(f[1]) > 0.5 ? [v.x, v.z] : Math.abs(f[2]) > 0.5 ? [v.x, v.y] : [v.z, v.y]; face.set([a[0] / H, a[1] / H, id], i * 3); const c = new THREE.Vector3(Math.max(-k, Math.min(k, v.x)), Math.max(-k, Math.min(k, v.y)), Math.max(-k, Math.min(k, v.z))), d = v.clone().sub(c); if (d.lengthSq() > 1e-9) d.normalize(); else d.set(...f); const o = c.addScaledVector(d, r); p.setXYZ(i, o.x, o.y, o.z); N.push(d.x, d.y, d.z); }
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aF', new THREE.BufferAttribute(face, 3)); g.deleteAttribute('uv'); return g;
}
export function diceMat(env) {
  const m = new THREE.MeshStandardMaterial({ color: '#fff4de', roughness: 0.28, metalness: 0, envMap: env, envMapIntensity: 0.55 }); m.onBeforeCompile = (s) => { s.vertexShader = 'attribute vec3 aF; varying vec3 vF;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vF = aF;');
    s.fragmentShader = 'varying vec3 vF; float pipD(vec2 p, vec2 c) { return length(p - c); }\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { vec2 p = vF.xy; float n = floor(vF.z + .5), d = 9., k = .5; if (mod(n, 2.) > .5) d = min(d, pipD(p, vec2(0.))); if (n > 1.5) d = min(d, min(pipD(p, vec2(-k, -k)), pipD(p, vec2(k, k)))); if (n > 3.5) d = min(d, min(pipD(p, vec2(-k, k)), pipD(p, vec2(k, -k)))); if (n > 5.5) d = min(d, min(pipD(p, vec2(-k, 0.)), pipD(p, vec2(k, 0.)))); float R = n < 1.5 ? .27 : .19, w = fwidth(d); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62, .012, .03), smoothstep(R, R - w * 1.4, d)); }`).replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * .22;'); }; m.customProgramCacheKey = () => 'bingo-dice'; return m;
}
const E = new THREE.Matrix4(), high = (q) => { const e = E.makeRotationFromQuaternion(q).elements; return H * (Math.abs(e[1]) + Math.abs(e[5]) + Math.abs(e[9])) * 0.955; };
// hops: [height, ...] one after another; at t (s since the first left the ground): how high, which hop, the time they take together
const hopsOf = (L) => L.map((h) => 2 * Math.sqrt(2 * h / G)), hopAt = (L, T, t) => { for (let i = 0; i < L.length; i++) { if (t < T[i]) { const u = t / T[i]; return { y: 4 * L[i] * u * (1 - u), i, left: (T[i] - t) + T.slice(i + 1).reduce((a, b) => a + b, 0) }; } t -= T[i]; } return { y: 0, i: L.length, left: 0 }; };
const EDGE = 1.0, DROP_S = 2.15, LAND = [[2.9, 0.9, 0.22], [2.3, 1.1, 0.16]], KICK = [[3.2, 0.95, 0.2], [2.7, 1.15, 0.16]], out = { p: new THREE.Vector3(), q: new THREE.Quaternion(), y: 0, hit: 0 };
export const HITS = (fall) => [0, 1].map((i) => (fall ? EDGE + DROP_S + i * 0.16 : hopsOf(KICK[i])[0] + i * 0.1));    // s from the start of a throw until each die strikes the terrace
export function dieAt(i, val, t, fall, lip) { // die i t seconds into a throw (fall: over the edge; else kicked up where it lies)
  const [dx, dz, turn] = REST[i], x1 = AT[0] + dx, z1 = AT[1] + dz, L = fall ? LAND[i] : KICK[i], T = hopsOf(L), sum = T.reduce((a, b) => a + b, 0); t -= fall ? i * 0.16 : i * 0.1; let left, y = 0, x = x1, z = z1, air = 0;
  if (fall) { if (t < EDGE + DROP_S) { const u = clamp((t - EDGE) / DROP_S), e = clamp(t / EDGE), x0 = lip[0] + 2.6 + (i ? 0 : 2.4); x = x0 + (x1 - x0) * u; z = t < EDGE ? lip[2] - 7.5 + 8.6 * e : lip[2] + 1.1 + (z1 - lip[2] - 1.1) * u; const top = lip[1] + 0.4 - FLOOR; y = t < EDGE ? top - e * 0.5 : (top - 0.5) * (1 - u ** 1.75) ; air = 1; left = sum + EDGE + DROP_S - t; } else { const h = hopAt(L, T, t - EDGE - DROP_S); y = h.y; left = h.left; } }
  else { const h = hopAt(L, T, Math.max(0, t)); y = h.y; left = t < 0 ? 0 : h.left; if (t < 0) left = sum; }
  const a = left <= 0 ? 0 : -(left * 4.2 + left * left * 0.35), end = t < 0 && !fall ? -(sum * 4.2 + sum * sum * 0.35) : a; out.q.copy(Q(Y, turn + Math.sin(left * 1.7) * 0.12 * Math.min(1, left))).multiply(Q(X, end)).multiply(UP[val]); out.p.set(x, FLOOR + y + high(out.q) + (air ? 0 : 0), z); out.y = y; return out;
}
export const spin0 = (i) => { const T = hopsOf(KICK[i]), s = T.reduce((a, b) => a + b, 0); return s * 4.2 + s * s * 0.35; };
// the whole bonus as a list of moments [{ k, t0, t1, ... }]: what look.js draws at any time
export function plan(b) {
  const W = walk(b), L = []; let t = 0; const add = (k, s, o) => { L.push({ k, t0: t, t1: t + s, ...o }); t += s; }; add('call', SECS.call); W.forEach((w, n) => { add(n ? 'kick' : 'fall', n ? SECS.kick : SECS.fall, { n, w }); const legs = []; for (let i = 0; i < w.sum; i++) { const a = (w.from + i) % LAMPS, c = (a + 1) % LAMPS; add('step', c === 0 ? SECS.over : SECS.step, { n, w, a, c, over: c === 0 }); if (c === 0) t += SECS.step * 1; legs.push(c); } add('prize', SECS.prize, { n, w }); }); add('end', SECS.end, { w: W[W.length - 1] }); return { L, W, secs: t };
}
export { walk, TAX, LAMPS, ease, clamp };
