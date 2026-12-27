// What the machines show: the attract loop of an idle one, a friend's real game on its upright back (door.screen), the score under it (door.score), and how
// bright each one throws its light.
import * as THREE from 'three';
import { DIM, MACHINES, dmd } from '../../kit/machine.js';
import { word } from '../../kit/art.js';
export function screens(kit, row) {
  const r = kit.room, G = new THREE.Group(); G.position.set(r.x, r.y, r.z); G.rotation.y = r.yaw; kit.group.add(G); const ids = ['overwound', 'high-tide', 'knock-on', 'mammoth', 'magnetar', 'noon', 'elsewhere'], M = {}, boost = {};   // (ids: the rows of the picture)
  // the idle loops: one picture of all, one mesh, a frame picked for each
  const tex = new THREE.TextureLoader().load(new URL('../../pics/loops.jpg', import.meta.url).href); tex.colorSpace = THREE.SRGBColorSpace; tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false;
  const K = {}, I = {}; for (const m of row) { K[m.id] = new THREE.Group(); G.add(K[m.id]); I[m.id] = new THREE.Group(); I[m.id].position.set(m.x, 0, m.z); I[m.id].rotation.y = m.turn; if (m.k) I[m.id].scale.setScalar(m.k); K[m.id].add(I[m.id]); }   // (each machine's pictures go with its cabinet when somebody shoves it)
  const lm = new THREE.MeshBasicMaterial({ map: tex }); lm.color.setScalar(1.15);
  for (const m of row) {
    const wide = (MACHINES[m.id].w || DIM.w) / DIM.w, g = new THREE.PlaneGeometry(DIM.glassW * wide, DIM.glassH * wide), loop = new THREE.Mesh(g, lm); loop.position.set(0, DIM.glassY, DIM.glassZ + 0.004); loop.visible = false; I[m.id].add(loop);
    const c = document.createElement('canvas'); c.width = 256; c.height = 64; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const d = dmd(m.id), dots = new THREE.Mesh(new THREE.PlaneGeometry(d.w, d.h), new THREE.MeshBasicMaterial({ map: t })); dots.position.set(0, d.y, d.z); I[m.id].add(dots);
    M[m.id] = { m, row: ids.indexOf(m.id), loop, g, f: -1, c, t, x: c.getContext('2d'), text: null, live: null, n: -1, big: 0, phase: m.x * 1.7 };
  }
  const uv = (q, f) => { const a = q.g.attributes.uv, u0 = f / 12, v0 = 1 - (q.row + 1) / 7, e = 0.0004; a.setXY(0, u0 + e, v0 + 1 / 7 - e); a.setXY(1, u0 + 1 / 12 - e, v0 + 1 / 7 - e); a.setXY(2, u0 + e, v0 + e); a.setXY(3, u0 + 1 / 12 - e, v0 + e); a.needsUpdate = true; };
  const say = (q, s, col) => { if (q.text === s) return; q.text = s; const x = q.x; x.fillStyle = '#140604'; x.fillRect(0, 0, 256, 64); word(x, s, 128, 34, 44, col, { fit: 236 }); x.fillStyle = 'rgba(20,6,4,.55)'; for (let i = 0; i < 256; i += 4) x.fillRect(i, 0, 1, 64); for (let i = 0; i < 64; i += 4) x.fillRect(0, i, 256, 1); q.t.needsUpdate = true; };
  const door = () => kit.door();
  const cy = Math.cos(r.yaw), sy = Math.sin(r.yaw);
  return {
    shift(id, x, z, y = 0) { K[id].position.set(x * cy - z * sy, y, x * sy + z * cy); }, hop(id, y) { K[id].position.y = y; },   // (world metres)
    dead(id, v) { K[id].visible = !v; }, owns: (a) => a === lm || Object.values(M).some((q) => q.live && q.live.material === a),
    big(id, what) { if (M[id]) M[id].big = what === 'lost' ? 0.6 : 1.4; boost[id] = what; },
    pulseOf(id, t) { const q = M[id], on = q.on; let v = on ? 1.15 : 0.82 + 0.12 * Math.sin(t * 1.3 + q.phase); if (q.big > 0) v += Math.sin(t * 38) * 0.7 * q.big + 0.4 * q.big; return Math.max(0.1, v); },
    frame(dt, t) {
      const D = door(); for (const id in M) {
        const q = M[id], use = `${r.id}/${id}`, live0 = D && D.screen(use), live = live0 && live0.live !== false ? live0 : null, sc = D && D.score(use); q.big = Math.max(0, q.big - dt * 1.3); q.on = !!(sc && sc.on) || !!live;
        if (live && live.img) { if (!q.live) { q.lt = new THREE.CanvasTexture(live.img); q.lt.colorSpace = THREE.SRGBColorSpace; q.lt.generateMipmaps = false; q.lt.minFilter = THREE.LinearFilter; q.live = new THREE.Mesh(q.g.clone(), new THREE.MeshBasicMaterial({ map: q.lt })); const a = q.live.geometry.attributes.uv; a.setXY(0, 0, 1); a.setXY(1, 1, 1); a.setXY(2, 0, 0); a.setXY(3, 1, 0); q.live.position.copy(q.loop.position); q.live.position.z += 0.002; q.live.material.color.setScalar(1.2); I[id].add(q.live); } if (q.n !== live.n) { q.n = live.n; if (q.lt.image !== live.img) { q.lt.dispose(); q.lt.image = live.img; } q.lt.needsUpdate = true; } q.live.visible = true; }
        else if (q.live) q.live.visible = false;
        const c = (t * 0.125 + q.phase * 0.37) % 1, show = !live && c > 0.42; q.loop.visible = show; if (show) { const f = Math.floor(t * 6) % 12; if (f !== q.f) { q.f = f; uv(q, f); } }
        if (sc && (sc.on || sc.score)) say(q, sc.on || Math.floor(t / 3) % 2 ? Number(sc.score || 0).toLocaleString('de-DE') : sc.by || '', '#ffa040'); else say(q, Math.floor(t / 2.5 + q.phase) % 3 ? MACHINES[id].title : 'UBACI ŽETON', '#ff7a30');
      }
    },
  };
}
