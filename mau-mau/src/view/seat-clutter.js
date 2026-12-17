// Things in front of the other people at the table (the gimmicks round, 17 Dec, his "we need everyone to feel they have some
// shit around them"): each seat gets two or three small cheap things by his own beer, picked by the seat's cast and place:
// a few coins, a crown cap, a pack of cigarettes, a lighter, a plate of peanuts, a folded napkin. One merged mesh with vertex
// colours for the whole table (no textures, no per-frame work). They lie at the seat's own rim, clear of the pile and the fans.
import * as THREE from 'three';
import { TABLE_Y, TABLE_R } from './rig.js';
import { hash } from './actor.js';
import { rng } from './gfx.js';
import { paintPhone } from './phone-screen.js';

const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S1 = new THREE.Vector3(1, 1, 1), UP = new THREE.Vector3(0, 1, 0);

function part(geo, col, x, y, z, yaw, sx = 1, sy = 1, sz = 1) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  M4.compose(V.set(x, y, z), Q.setFromAxisAngle(UP, yaw), new THREE.Vector3(sx, sy, sz)); g.applyMatrix4(M4);
  const c = new THREE.Color(col), n = g.attributes.position.count, arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3)); g.deleteAttribute('uv');
  return g;
}
const CYL = (r, h) => new THREE.CylinderGeometry(r, r, h, 10);
const BOX = (w, h, d) => new THREE.BoxGeometry(w, h, d);

// each thing: (x, z, yaw, rnd) -> list of geometries, standing on y = 0
const THINGS = {
  coins: (x, z, yaw, r) => { const o = []; const n = 2 + (r() * 3 | 0); for (let i = 0; i < n; i++) o.push(part(CYL(0.012 + (i % 2) * 0.002, 0.0026), i % 2 ? 0xc9ccd0 : 0xd8b440, x + (r() - 0.5) * 0.035, 0.0013 + (i > 2 ? 0.0027 : 0), z + (r() - 0.5) * 0.035, 0)); return o; },
  cap: (x, z, yaw) => [part(CYL(0.0125, 0.004), 0xe6bd28, x, 0.002, z, 0), part(CYL(0.0095, 0.0016), 0xb8261c, x, 0.0045, z, 0)],
  pack: (x, z, yaw) => [part(BOX(0.032, 0.012, 0.055), 0xe8e4d8, x, 0.006, z, yaw), part(BOX(0.0325, 0.0125, 0.02), 0xc0281e, x, 0.006, z + Math.cos(yaw) * 0.014, yaw), part(BOX(0.034, 0.002, 0.012), 0xd9a52a, x + Math.sin(yaw) * 0.02, 0.0118, z + Math.cos(yaw) * 0.02, yaw)],
  lighter: (x, z, yaw, r) => { const c = [0x2f6fd0, 0xd33a2c, 0x2aa04a, 0xf0b020][(r() * 4) | 0]; return [part(BOX(0.022, 0.012, 0.07), c, x, 0.006, z, yaw), part(BOX(0.016, 0.004, 0.012), 0xc8c8c8, x + Math.sin(yaw) * 0.032, 0.0125, z + Math.cos(yaw) * 0.032, yaw)]; },
  plate: (x, z, yaw, r) => { const o = [part(CYL(0.052, 0.006), 0xeef0f2, x, 0.003, z, 0), part(CYL(0.040, 0.0016), 0xdadde2, x, 0.0066, z, 0)]; for (let i = 0; i < 9; i++) { const a = r() * 6.28, d = r() * 0.03; o.push(part(new THREE.SphereGeometry(0.0075, 6, 4), [0xc89a54, 0xb8844a, 0xd8b070][i % 3], x + Math.cos(a) * d, 0.0105 + (i > 5 ? 0.006 : 0), z + Math.sin(a) * d, 0, 1, 0.8, 1)); } return o; },
  napkin: (x, z, yaw) => [part(BOX(0.07, 0.003, 0.07), 0xf6f2e6, x, 0.0015, z, yaw), part(BOX(0.07, 0.0016, 0.035), 0xe9e4d4, x, 0.0038, z, yaw + 0.5)],
};
const KS = 1.9;
const KINDS = Object.keys(THINGS);

export function seatClutter(view, actors, skip) {
  if (!view.scene || !actors.length) return null;
  const parts = [];
  for (const a of actors) {
    if (a === skip) continue;
    const r = rng(hash('clutter', a.seat | 0, a.edge * 100 | 0, 5));
    const picks = []; while (picks.length < 3) { const k = KINDS[(r() * KINDS.length) | 0]; if (!picks.includes(k)) picks.push(k); }
    // seat-local spots: lateral (+ is his left of the beer), how far in from the rim; the beer stands at -0.43
    const spots = [[0.14, 0.13], [0.42, 0.13], [-0.14, 0.12]];
    picks.forEach((k, i) => {
      const [lx, d] = spots[i];
      const p = a.at('seat', lx + (r() - 0.5) * 0.06, TABLE_Y + 0.002, a.edge + d, new THREE.Vector3()), rr = Math.hypot(p.x, p.z), lim = TABLE_R - 0.07;
      if (rr > lim) { p.x *= lim / rr; p.z *= lim / rr; }
      const yaw = Math.atan2(-p.x, -p.z) + (r() - 0.5) * 1.2;   // roughly lying across the radius, never straight
      for (const g of THINGS[k](p.x, p.z, yaw, r)) { g.translate(-p.x, 0, -p.z); g.scale(KS, KS, KS); g.translate(p.x, p.y, p.z); parts.push(g); } // (scaled up: from across the table the real size was a speck)
    });
  }
  // phones by every other seat (his 18:26): one switched off, the next with the BUKIRAJ TURU alert that blinks three times a minute and is ignored
  const phones = [];
  actors.filter((a) => a !== skip).sort((p, q) => p.seat - q.seat).forEach((a, i) => {
    if (i % 2) return;
    const kind = (i / 2) % 2 ? 'alert' : 'off';
    const p = a.at('seat', 0.3, TABLE_Y + 0.002, a.edge + 0.2, new THREE.Vector3()), rr = Math.hypot(p.x, p.z), lim = TABLE_R - 0.12;
    if (rr > lim) { p.x *= lim / rr; p.z *= lim / rr; }
    const yaw = Math.atan2(p.x, p.z), grp = new THREE.Group(); grp.position.set(p.x, p.y, p.z); grp.rotation.y = yaw; grp.scale.setScalar(1.25);
    const cg = new THREE.BoxGeometry(0.078, 0.0105, 0.154); cg.translate(0, 0.00525, 0);
    const cm = new THREE.MeshLambertMaterial({ color: kind === 'alert' ? 0xd8dde6 : 0x2b2f3a }); grp.add(new THREE.Mesh(cg, cm));
    const c = document.createElement('canvas'); c.width = 128; c.height = 256; const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const sg = new THREE.PlaneGeometry(0.066, 0.138); sg.rotateX(-Math.PI / 2);
    const sm = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); sm.position.y = 0.0108; grp.add(sm);
    paintPhone(c.getContext('2d'), 128, 256, null, 0, kind); tex.needsUpdate = true;
    view.scene.add(grp); phones.push({ grp, c, tex, kind, flash: false, geos: [cg, sg], mats: [cm, sm.material] });
  });
  // the alert: three quick blinks once a minute (each phone a little apart), the rest of the time it just sits there
  const update = (T) => {
    for (const [i, ph] of phones.entries()) {
      if (ph.kind !== 'alert') continue;
      const q = (T + 7 * i) % 60, on = q < 1.2 && (q % 0.4) < 0.2;
      if (on !== ph.flash) { ph.flash = on; paintPhone(ph.c.getContext('2d'), 128, 256, null, on ? 1 : 0, 'alert'); ph.tex.needsUpdate = true; }
    }
  };
  if (!parts.length) return null;
  let n = 0; for (const g of parts) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3); let o = 0;
  for (const g of parts) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); col.set(g.attributes.color.array, o * 3); o += g.attributes.position.count; g.dispose(); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true })); mesh.name = 'seat-clutter'; mesh.frustumCulled = false;
  view.scene.add(mesh);
  return { mesh, update, dispose() { view.scene.remove(mesh); geo.dispose(); mesh.material.dispose(); for (const ph of phones) { view.scene.remove(ph.grp); ph.tex.dispose(); ph.geos.forEach((g) => g.dispose()); ph.mats.forEach((m) => m.dispose()); } } };
}
