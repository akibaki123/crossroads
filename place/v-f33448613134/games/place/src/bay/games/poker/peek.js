// HIS OWN TWO CARDS, face down on the cloth. Lifted they come up to him whole (his 2 Jan 2027: he had two black ones and couldn't tell the king from the queen, because only the near end was bent up): the near end curls first, then the whole card follows and stands
// before his eyes, face to him, both corners seen. Two thin sheets, bent on the processor, one draw. bend(k) 0 flat .. 1 held up. Nobody else sees a face: on the others' pages these two are two blank ones (look.js).
import * as THREE from 'three';
import { cardAtlas, lit, CARD } from '../cards-kit/cards.js';
const N = 14, BACK = 52;
export class Peek {
  constructor(group, lamp) {
    const n = 4 * (N + 1) * 2, g = new THREE.BufferGeometry(), I = []; this.P = new Float32Array(n * 3); this.Q = new Float32Array(n * 3); this.U = new Float32Array(n * 2);
    for (let s = 0; s < 4; s++) for (let i = 0; i < N; i++) { const a = (s * (N + 1) + i) * 2; if (s % 2) I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); else I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }   // (sheets 0 and 2: the backs, on top; 1 and 3: the faces, underneath)
    g.setAttribute('position', new THREE.BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(this.Q, 3)); g.setAttribute('uv', new THREE.BufferAttribute(this.U, 2)); g.setIndex(I);
    this.mesh = new THREE.Mesh(g, lit(new THREE.MeshStandardMaterial({ map: cardAtlas(), roughness: 0.55 }), lamp, 'peek')); this.mesh.frustumCulled = false; this.mesh.visible = false; group.add(this.mesh); this.k = -1;
  }
  // spots: [{ x, y, z, yaw, k: how large }, ...] where they lie; up: [{ x, y, z, k, lean }, ...] where the middle of each is held (null: only the near end is bent, as the hologram shows a friend's: look.js, spy)
  show(cards, spots, up = null) {
    this.cards = cards; this.spots = spots; this.up = up; this.mesh.visible = !!cards; this.k = -1; if (!cards) return;
    for (let s = 0; s < 4; s++) for (let i = 0; i <= N; i++) for (let j = 0; j < 2; j++) { const o = ((s * (N + 1) + i) * 2 + j) * 2, t = s % 2 ? cards[s >> 1] : BACK, u = s % 2 ? 1 - j : j, v = i / N; this.U[o] = (t % 11 + 0.012 + u * 0.976) / 11; this.U[o + 1] = 1 - (Math.floor(t / 11) + 0.012 + v * 0.976) / 5; }
    this.mesh.geometry.attributes.uv.needsUpdate = true;
  }
  bend(k, near = 0) { // near 0..1: a little closer still (he pulls at them)
    const now = k + near * 10; if (!this.cards || Math.abs(now - this.k) < 1e-3) return; this.k = now;
    for (let c = 0; c < 2; c++) {
      const q = this.spots[c], up = this.up && this.up[c], g = (q.k || 1) * (up ? 1 + ((up.k || 1) - 1) * k : 1) * (1 + near * 0.16), H = CARD.h * g, W = CARD.w * g, C = Math.cos(q.yaw), S = Math.sin(q.yaw), A = [], Z = [0], Y = [0];
      for (let i = 0; i <= N; i++) { const v = i / N, near1 = Math.min(1, Math.max(0, (v - 0.3) / 0.56)); A.push(up ? up.lean * Math.min(1, k * (0.35 + 1.1 * v) + k * k * 0.5) + 0.34 * (v - 0.5) * k : 2.35 * k * near1); if (i) { const a = (A[i] + A[i - 1]) / 2; Z.push(Z[i - 1] + Math.cos(a) * H / N); Y.push(Y[i - 1] + Math.sin(a) * H / N); } }
      let z0 = -H / 2, y0 = 0, x0 = q.x, zz = q.z; if (up) { const e = k * k * (3 - 2 * k), m = N / 2; x0 += (up.x - q.x) * e; zz += (up.z - q.z) * e; z0 = -Z[m]; y0 = (up.y - q.y + near * 0.05) * e - Y[m]; y0 = Math.max(y0, -Math.min(...Y)); }
      for (let i = 0; i <= N; i++) { const a = A[i], nz = -Math.sin(a), ny = Math.cos(a), z = z0 + Z[i], y = y0 + Y[i];
        for (const side of [0, 1]) for (let j = 0; j < 2; j++) { const o = (((c * 2 + side) * (N + 1) + i) * 2 + j) * 3, x = (j - 0.5) * W, d = side ? -1 : 1, e = 0.0004 * d, Q = z + nz * e; this.P[o] = x0 + x * C + Q * S; this.P[o + 1] = q.y + 0.001 + y + ny * e; this.P[o + 2] = zz - x * S + Q * C; this.Q[o] = nz * d * S; this.Q[o + 1] = ny * d; this.Q[o + 2] = nz * d * C; }
      }
    }
    this.mesh.geometry.attributes.position.needsUpdate = this.mesh.geometry.attributes.normal.needsUpdate = true;
  }
  // which of the two is under the ray: 0, 1 or -1
  hit(ray) { if (!this.mesh.visible) return -1; const g = this.mesh.geometry; if (!g.boundingSphere) g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4); const o = ray.intersectObject(this.mesh, false)[0]; return o ? Math.floor(o.faceIndex / (4 * N)) : -1; }
  dispose() { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}
