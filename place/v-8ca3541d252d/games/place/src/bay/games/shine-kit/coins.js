// THE SHINE KIT, money that flies: coins that spin and ring on the floor, and sparks. One draw, nothing while nothing flies.
//   const N = makeCoins(ctx, G, { floor: 0, most: 90 });  N.burst([x, y, z], 24, { v: 3, up: 4, spread: 1, way: [0, 0, 1] });  N.pour([x, y, z], 40, 1.6)   N.spark([x, y, z], 12, ['#fff'])
// Money taken out of a machine lies in its tray and waits: N.heap([x, y, z], n, r) lays it there, N.fly(eye) sends it to whoever takes it.
import * as THREE from 'three';
import { gloss } from './stuff.js';
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color(), HUES = [0xffd23f, 0xffb82a, 0xffe27a];
export function makeCoins(ctx, G, o = {}) {
  const most = o.most || 90, r = o.r || 0.075, g = (() => { const a = new THREE.CylinderGeometry(r, r, r * 0.3, 14, 1, false).toNonIndexed(), b = a; b.deleteAttribute('uv'); return b; })(), mat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.95, roughness: 0.2, envMap: gloss(ctx.renderer), envMapIntensity: 1.5, emissive: 0x000000 }), mesh = new THREE.InstancedMesh(g, mat, most); mat.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * diffuseColor.rgb * .42;'); }; mesh.frustumCulled = false; mesh.count = 0; mesh.visible = false; mesh.setColorAt(0, C.set(0xffffff)); G.add(mesh);
  const B = [], rnd = ctx.rng, floor = o.floor ?? 0; let pours = [];
  const add = (b) => { if (B.length >= most) { const i = B.findIndex((q) => !q.lie || q.free); B.splice(i < 0 ? 0 : i, 1); } B.push({ s: 1, a: rnd.next() * 6, b: rnd.next() * 6, wa: 6 + rnd.next() * 14, t: 0, life: 2.2 + rnd.next() * 1.4, c: HUES[rnd.int(3)], hop: 2, floor, ...b }); };
  const N = {
    mesh, get lying() { return B.filter((b) => b.heap).length; }, get n() { return B.length; },
    burst(at, n, q = {}) { const { v = 2.2, up = 3.4, spread = 1, way = [0, 0, 1], wide = 0.1 } = q; for (let i = 0; i < n; i++) { const a = (rnd.next() - 0.5) * 2 * spread; add({ x: at[0] + (rnd.next() - 0.5) * wide, y: at[1], z: at[2], vx: way[0] * v + a * v * 0.9, vy: up * (0.55 + rnd.next() * 0.6), vz: (way[2] ?? 1) * v * (0.25 + rnd.next() * 0.75) }); } },
    pour(at, n, secs, q) { pours.push({ at, n, every: secs / n, t: 0, q }); }, stop() { pours = []; },
    spark(at, n, cols = [0xffffff, 0xffe9a0, 0xffa030], v = 2.4, s = 0.42) { for (let i = 0; i < n; i++) { const a = rnd.next() * 6.283, w = v * (0.35 + rnd.next() * 0.65); add({ x: at[0], y: at[1], z: at[2], vx: Math.cos(a) * w, vy: Math.sin(a) * w * 0.8 + v * 0.45, vz: 0.2 + rnd.next() * v * 0.5, s, life: 0.4 + rnd.next() * 0.5, c: cols[i % cols.length], hop: 0, spark: 1 }); } },
    heap(at, n, rr = 0.35, dy = 0.018, high = 0.7) { for (let i = 0; i < n; i++) { const a = i * 2.4, d = rr * Math.sqrt((i % 12 + 0.5) / 12); add({ heap: 1, x: at[0] + Math.cos(a) * d, y: at[1] + high + i * 0.05, z: at[2] + Math.sin(a) * d * (at[3] ?? 0.45), vx: 0, vy: -0.5, vz: 0, floor: at[1] + Math.floor(i / 5) * dy, hop: 1, life: 1e9 }); } },
    fly(to, secs = 0.45) { for (const b of B) if (b.heap) { b.heap = 0; b.to = to; b.from = [b.x, b.y, b.z]; b.t = -rnd.next() * 0.22; b.life = secs; } }, clear(all) { for (let i = B.length - 1; i >= 0; i--) if (all || B[i].heap) B.splice(i, 1); },
    frame(dt) {
      for (const p of pours) { p.t += dt; while (p.n > 0 && p.t >= p.every) { p.t -= p.every; p.n--; N.burst(p.at, 1, p.q); } } pours = pours.filter((p) => p.n > 0); let n = 0;
      for (let i = B.length - 1; i >= 0; i--) { const b = B[i]; b.t += dt; if (b.t > b.life) { B.splice(i, 1); continue; } if (b.to) { const u = Math.max(0, b.t / b.life), e = u * u; b.x = b.from[0] + (b.to[0] - b.from[0]) * e; b.y = b.from[1] + (b.to[1] - b.from[1]) * e + Math.sin(u * 3.14) * 0.3; b.z = b.from[2] + (b.to[2] - b.from[2]) * e; b.a += dt * 14; b.lie = false; }
        else if (!b.lie) { b.vy -= (b.spark ? 5 : 9.8) * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.a += b.wa * dt; b.b += b.wa * 0.6 * dt; if (!b.spark && b.y < b.floor + r * 0.2 && b.vy < 0) { if (b.hop-- > 0) { b.vy *= -0.38; b.vx *= 0.6; b.vz *= 0.6; b.y = b.floor + r * 0.2; } else { b.lie = true; b.y = b.floor + r * 0.17; b.a = b.heap ? (i % 5 - 2) * 0.07 : 0; } } }
        const s = b.s * (b.to ? 1 - Math.max(0, b.t / b.life) * 0.5 : Math.min(1, (b.life - b.t) * 4)), k = b.spark ? 1.6 : 1; M.compose(P.set(b.x, b.y, b.z), Q.setFromEuler(E.set(b.a, b.b, 0)), S.setScalar(Math.max(0.001, s))); mesh.setMatrixAt(n, M); mesh.setColorAt(n++, C.set(b.c).multiplyScalar(k)); }
      if (n || mesh.count) { mesh.count = n; mesh.visible = n > 0; mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true; }
    },
    dispose() { G.remove(mesh); mesh.dispose(); g.dispose(); mat.dispose(); },
  }; return N;
}
