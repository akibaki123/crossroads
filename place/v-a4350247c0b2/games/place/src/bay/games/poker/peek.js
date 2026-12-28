// HIS OWN TWO CARDS, face down on the cloth: the near end can be bent up, as one looks at them at a real table. Two thin sheets, bent on the processor, one draw. bend(k) 0 flat .. 1 wide open.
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
  show(cards, spots) { // spots: [{ x, y, z, yaw, k: how large }, ...]
    this.cards = cards; this.spots = spots; this.mesh.visible = !!cards; this.k = -1; if (!cards) return;
    for (let s = 0; s < 4; s++) for (let i = 0; i <= N; i++) for (let j = 0; j < 2; j++) { const o = ((s * (N + 1) + i) * 2 + j) * 2, t = s % 2 ? cards[s >> 1] : BACK, u = s % 2 ? 1 - j : j, v = i / N; this.U[o] = (t % 11 + 0.012 + u * 0.976) / 11; this.U[o + 1] = 1 - (Math.floor(t / 11) + 0.012 + v * 0.976) / 5; }
    this.mesh.geometry.attributes.uv.needsUpdate = true;
  }
  bend(k) {
    if (!this.cards || Math.abs(k - this.k) < 1e-3) return; this.k = k; const from = 0.3, turn = 2.35 * k;
    for (let c = 0; c < 2; c++) {
      const q = this.spots[c], H = CARD.h * (q.k || 1), W = CARD.w * (q.k || 1), C = Math.cos(q.yaw), S = Math.sin(q.yaw); let z = -H / 2, y = 0, was = 0;
      for (let i = 0; i <= N; i++) {
        const v = i / N, a = turn * Math.min(1, Math.max(0, (v - from) / (0.86 - from))); if (i) { z += Math.cos((a + was) / 2) * H / N; y += Math.sin((a + was) / 2) * H / N; } was = a; const nz = -Math.sin(a), ny = Math.cos(a);
        for (const side of [0, 1]) for (let j = 0; j < 2; j++) { const o = (((c * 2 + side) * (N + 1) + i) * 2 + j) * 3, x = (j - 0.5) * W, d = side ? -1 : 1, e = 0.0004 * d, Z = z + nz * e; this.P[o] = q.x + x * C + Z * S; this.P[o + 1] = q.y + 0.001 + y + ny * e; this.P[o + 2] = q.z - x * S + Z * C; this.Q[o] = nz * d * S; this.Q[o + 1] = ny * d; this.Q[o + 2] = nz * d * C; }
      }
    }
    this.mesh.geometry.attributes.position.needsUpdate = this.mesh.geometry.attributes.normal.needsUpdate = true;
  }
  dispose() { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}
