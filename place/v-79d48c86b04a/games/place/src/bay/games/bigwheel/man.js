// The man of the big wheel: a person of the house (cards-kit/dealer.js) on his step left of it. He turns to the wheel, reaches up, takes two pegs, hangs himself on them and tears it round, stumbles after it, turns to the people and watches it with them.
import * as THREE from 'three';
import { createDealer } from '../cards-kit/dealer.js';
import { HUB, PEG, PART, STEP } from './table.js';
const ease = (u) => u * u * (3 - 2 * u), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export async function createMan(G) {
  const P = new THREE.Group(); G.add(P); const D = await createDealer(P, { who: 0, top: 0.6, vest: 0x0b6a48, far: 1.3, bend: 0.95, rests: { 1: [0.24, 0.98, -0.3], [-1]: [-0.24, 0.98, -0.3] }, lamp: [0.46, 0.36, 0.24] });
  let yaw = 0.35, to = 0.35, mode = 'idle', t = 0, got = [0, 0], up = 0; const v = new THREE.Vector3(), q = [new THREE.Vector3(), new THREE.Vector3()], a0 = [new THREE.Vector3(), new THREE.Vector3()];
  const peg = (k, pos, o) => { const a = (k - pos - 0.5) * PART; return o.set(HUB[0] + Math.sin(a) * PEG, HUB[1] + Math.cos(a) * PEG + 0.02, HUB[2] + 0.2); }, place = () => { P.rotation.y = yaw; P.position.set(STEP[0] + Math.sin(yaw) * 0.6, STEP[1] + up, STEP[2] + Math.cos(yaw) * 0.6); P.updateMatrix(); };
  const M = {
    D, group: P, get mode() { return mode; },
    grab(pos) { mode = 'grab'; t = 0; to = 2.45; got = [Math.round(pos - 13.4), Math.round(pos - 13.4) + 1]; a0[0].copy(D.H[1].at); a0[1].copy(D.H[-1].at); },
    pull() { mode = 'pull'; t = 0; }, back() { mode = 'back'; t = 0; }, glad(k) { if (k) { mode = 'glad'; t = 0; } else D.nod(); }, idle() { if (mode !== 'idle') { mode = 'back'; t = 0; } },
    frame(dt, pos, eyes) {
      t += dt; if (D.down || D.phase) { mode = 'idle'; up = 0; yaw = to = 0.35; place(); D.frame(dt); return; }
      yaw += (to - yaw) * (1 - Math.exp(-dt * 7)); const L = [D.H[1], D.H[-1]]; let wantUp = 0;
      if (mode === 'grab' || mode === 'pull') {
        const k = mode === 'grab' ? ease(clamp((t - 0.15) / 0.7)) : 1; wantUp = mode === 'grab' ? 0.1 * k : 0; place(); for (let i = 0; i < 2; i++) { peg(got[i], pos, q[i]); P.worldToLocal(G.localToWorld(q[i])); L[i].at.lerpVectors(a0[i], q[i], k); L[i].at.y += Math.sin(k * Math.PI) * 0.12; L[i].to = null; L[i].hold = {}; }
        const p = peg(got[1], pos, v); if (mode === 'pull' && Math.atan2(p.x - HUB[0], p.y - HUB[1]) < -Math.PI + 0.62) { mode = 'loose'; t = 0; a0[0].copy(L[0].at); a0[1].copy(L[1].at); }
      }
      if (mode === 'loose') { const u = clamp(t / 0.34), r = 1 - (1 - u) ** 2; for (let i = 0; i < 2; i++) { L[i].hold = {}; L[i].at.copy(a0[i]); L[i].at.x -= (i ? 0.22 : 0.3) * r; L[i].at.y -= 0.2 * r; L[i].at.z += 0.06 * r; } to = 2.0; if (t > 0.55) { mode = 'back'; t = 0; } }
      if (mode === 'back') { for (const h of L) { h.hold = null; h.idle = 1; } to = t < 0.5 ? 1.7 : 1.15; mode = 'watch'; }
      if (mode === 'watch') { to = 1.35; D.look(0.9, 1.7, 0.25); } else if (mode === 'glad') { to = 0.4; const u = t; for (let i = 0; i < 2; i++) { L[i].hold = {}; L[i].at.lerp(v.set((i ? -1 : 1) * 0.36, 2.02 + 0.07 * Math.sin(u * 11 + i), -0.36), 1 - Math.exp(-dt * 8)); } wantUp = 0.07 * Math.abs(Math.sin(u * 8)); D.look(0.2, 1.4, 1.6); if (t > 2.4) { mode = 'idle'; for (const h of L) { h.hold = null; h.idle = 1; } } } else if (mode === 'idle') { to = 0.35; D.look(...eyes); } else D.look(0, 2.1, 0.5);
      up += (wantUp - up) * (1 - Math.exp(-dt * 12)); place(); D.frame(dt);
    },
    reset() { mode = 'idle'; up = 0; yaw = to = 0.35; for (const h of [D.H[1], D.H[-1]]) { h.hold = null; h.to = null; h.at.set(h.side * 0.24, 0.98, -0.3); } place(); },
    dispose() { D.dispose(); P.removeFromParent(); },
  }; M.reset(); return M;
}
