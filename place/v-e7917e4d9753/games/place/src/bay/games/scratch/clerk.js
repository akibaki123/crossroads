// THE CLERK behind the window: the house's man or woman with measured hands (cards-kit/dealer.js) in the shop's red, with brows and a mouth that move (a card sold a thousand times a day, a small win, a big one). Everything at once, nobody waits for him.
import * as THREE from 'three';
import { createDealer } from '../cards-kit/dealer.js';
import { TOP, DISH } from './window.js';
export const FACES = { flat: [-0.12, 0, 0, 0], kind: [0.55, 0, 0.15, 0], glad: [1, 0.35, 0.5, 0], wow: [0.1, 1, 1, 0], sorry: [-0.75, 0, 0.35, 0.9], sly: [0.5, 0, 0.3, -0.7], check: [0, 0.12, 0.6, -0.4] };   // smile, mouth open, brows up, brows sad (minus: stern)
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), STAFF = [6, 1, 4, 7];
export async function createClerk(G, { lamp }) {
  const base = new THREE.Group(); base.position.set(0, 0, -0.17); G.add(base); const D = await createDealer(base, { staff: STAFF, lamp, vest: 0xb8142c, shirt: 0xf4ead8, top: TOP + 0.01, rests: { 1: [0.24, TOP + 0.02, -0.12], [-1]: [-0.24, TOP + 0.02, -0.12] }, far: 0.6 });
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), g = new THREE.BufferGeometry(), N = 12, tris = (N * 2 + 2 * 6 * 2) * 2, P = new Float32Array(tris * 9), C = new Float32Array(tris * 9); g.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(C, 3).setUsage(THREE.DynamicDrawUsage)); const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; D.group.add(mesh);
  // how far out his face is at a place on it, read off the head itself
  let who = null, depth = null, hc = null, R = 0; const read = () => { const b = D.body; if (b === who) return; who = b; hc = b.hc; R = b.R; const s = b.sizes[0], L = []; for (let i = 0; i < s.pos.length / 3; i++) if (s.bone[i * 4] === 2 || s.bone[i * 4] === 1) if (Math.abs(s.pos[i * 3] - hc[0]) < R && Math.abs(s.pos[i * 3 + 1] - hc[1]) < R * 1.1 && s.pos[i * 3 + 2] > hc[2]) L.push([s.pos[i * 3], s.pos[i * 3 + 1], s.pos[i * 3 + 2]]); const memo = new Map(); depth = (x, y) => { const key = Math.round(x * 250) + ',' + Math.round(y * 250); if (memo.has(key)) return memo.get(key); let z = -9, w = 0, sum = 0; for (const p of L) { const d = Math.hypot(p[0] - x, p[1] - y); if (d < R * 0.26) { const k = 1 / (d + 0.004); sum += p[2] * k; w += k; if (d < R * 0.14) z = Math.max(z, p[2]); } } const v = w ? Math.max(sum / w, z > -9 ? z - 0.004 : -9) : hc[2] + R * 0.9; memo.set(key, v); return v; }; };
  const now = [0, 0, 0, 0], want = [...FACES.flat]; let k = 0, left = 0, T = 0;
  const tri = (a, b, c, h) => { for (const p of [a, b, c]) { P[k] = p[0]; P[k + 1] = p[1]; P[k + 2] = p[2]; C[k] = h.r; C[k + 1] = h.g; C[k + 2] = h.b; k += 3; } }, DARK = new THREE.Color('#5a1418'), LIP = new THREE.Color('#a8332e'), BROW = new THREE.Color('#3a2018');
  function draw() { read();   // (a body with a picture has brows of its own, and the mouth goes over the painted one)
    k = 0; const [sm, op, up, sad] = now, own = who.mouth, cx = own ? own[0] : hc[0], my = own ? own[1] : hc[1] - R * 0.5, w = R * (0.27 + 0.07 * Math.max(0, sm) - 0.05 * op), at = (x, y, o = 0.006) => [x, y, depth(x, y) + o];
    const line = (u) => my + sm * R * 0.13 * (u * u - 0.35), upY = (u) => line(u) + op * R * 0.05 * Math.sqrt(1 - u * u) + R * 0.018, dnY = (u) => line(u) - op * R * 0.24 * Math.sqrt(Math.max(0, 1 - u * u)) - R * 0.018;
    for (let i = 0; i < N; i++) { const a = -1 + i * 2 / N, b = a + 2 / N, A = at(cx + a * w, upY(a)), B = at(cx + b * w, upY(b)), E = at(cx + b * w, dnY(b)), F = at(cx + a * w, dnY(a)), h = op > 0.1 ? DARK : LIP; tri(F, E, B, h); tri(F, B, A, h); }
    if (!who.pic) for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const a = i / 6, b = (i + 1) / 6, y = (u) => hc[1] + R * (0.36 + up * 0.14 + 0.05 * Math.sin(u * 3.14)) - sad * R * 0.14 * (u - 0.35) * 1, x = (u) => cx + s * R * (0.17 + u * 0.36), t = R * 0.034, A = at(x(a), y(a) + t), B = at(x(b), y(b) + t * (b > 0.9 ? 0.3 : 1)), E = at(x(b), y(b) - t * (b > 0.9 ? 0.3 : 1)), F = at(x(a), y(a) - t); tri(F, E, B, BROW); tri(F, B, A, BROW); }
    P.fill(0, k); g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true; g.setDrawRange(0, k / 3); mesh.matrix.copy(D.head); mesh.matrixWorldNeedsUpdate = true; mesh.visible = !D.down && D.near; }
  const L = (x, y, z) => D.look(x, y, z + 0.17), S = {
    D, base, woe: 0, get head() { return [0, D.body.hc[1], base.position.z + D.group.position.z]; },
    face(n, secs = 0) { FACES[n].forEach((v, i) => { want[i] = v; }); left = secs; S.is = n; }, is: 'flat', look: L, player: () => L(0.05, 1.6, 1.0), dish: () => L(DISH[0], TOP, DISH[2]),
    go(side, x, y, z, s, arc) { const [X, Z] = D.reach(side, x, z + 0.17); return D.go(side, X, y, Z, s, arc); },
    frame(dt) { T += dt; if (left > 0 && (left -= dt) <= 0) { FACES.flat.forEach((v, i) => { want[i] = v; }); S.is = 'flat'; } const q = 1 - Math.exp(-dt * 13); for (let i = 0; i < 4; i++) now[i] += (want[i] - now[i]) * q;
      if (S.woe > 0) { S.woe -= dt; for (const s of [1, -1]) { const h = D.H[s]; h.idle = 0; if (!h.to) h.at.lerp(V(s * 0.16, D.body.hc[1] + D.body.R * 0.75, D.group.position.z + 0.1), 1 - Math.exp(-dt * 9)); } base.position.y = Math.abs(Math.sin(S.woe * 11)) * 0.02; } else base.position.y = 0; D.frame(dt); if (D.near) draw(); else mesh.visible = false; },
    dispose() { D.dispose(); g.dispose(); mat.dispose(); base.removeFromParent(); },
  }; return S;
}
