// THE TOWN MAP on its board (the frame: place/mapboard.js; the painting: paint.js): painted once a language, one draw. Friends are pins on it, moved four times a second and only while somebody here is near. E brings his eyes before it (main.js: map.eyes), E or walking off gives them back.
import { rest } from '../core/breath.js';
import * as THREE from 'three';
import { painting, pin, where, W, H } from './paint.js';
const NEAR = 15, COLS = ['#2c6fc0', '#c2452f', '#2f8a4a', '#8a3fa0', '#d07a1a', '#1f8f94', '#b0305a', '#5a5a2a'];
export function createTownMap({ place, games, lang, line, renderer, quality }) {
  const B = place.map; if (!B || typeof document === 'undefined') return null;
  const k = quality ? 1 : 0.75, c = document.createElement('canvas'); c.width = W * k; c.height = H * k; const x = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const G = new THREE.Group(), face = new THREE.Mesh(new THREE.PlaneGeometry(B.w, B.h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, color: 0xf2ece4 })); G.name = 'townmap'; G.position.set(B.foot[0], B.foot[1], B.foot[2]); G.rotation.y = B.yaw; face.position.set(0, B.y + B.h / 2, B.z); face.visible = false; G.add(face); Object.values(place.sockets)[0].parent.add(G);   // (it sinks with the place)
  let pics = null, was = '', marks = [], T = 0, open = 0, K = 0; const pins = new Map(), v = new THREE.Vector3(), to = new THREE.Vector3(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), n = new THREE.Vector3();
  const load = (f) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = new URL(f, import.meta.url).href; });
  const M = {
    group: G, pins, get marks() { return marks; }, get open() { return !!open; }, get lang() { return was; },
    words() { const g = M.begin(); while (!g.next().done); },
    // (the painting in steps: the first time the house waits for it between two pictures)
    *begin() { const l = lang(); if (!pics || l === was) return; was = l; x.save(); const s = new Proxy(x, { get: (o, p) => { const f = o[p]; return p === 'setTransform' ? () => o.setTransform(k, 0, 0, k, 0, 0) : typeof f === 'function' ? f.bind(o) : f; }, set: (o, p, val) => { o[p] = val; return true; } }); const r = yield* painting(s, pics, games, l === 'en', place); x.restore(); marks = r.marks; M.bottom = r.bottom; tex.needsUpdate = true; face.visible = true; },
    toggle() { open = open ? 0 : 1; }, close() { open = 0; },
    // his eyes before it: as near as the whole of it fits, a strip under it left for the word that says how one leaves
    eyes(cam, dt, sunk) {
      K += ((open ? 1 : 0) - K) * (1 - Math.exp(-dt * 7)); if (K < 0.002) { K = 0; return; } const h = Math.tan(cam.fov * Math.PI / 360), d = Math.max(B.h / 2 / h / 0.9, B.w / 2 / h / cam.aspect / 0.96); n.set(Math.sin(B.yaw), 0, Math.cos(B.yaw));
      v.set(B.foot[0], B.foot[1] - sunk + B.y + B.h / 2 - 0.035 * B.h, B.foot[2]); to.copy(v).addScaledVector(n, d + B.z); m4.lookAt(to, v, THREE.Object3D.DEFAULT_UP); q.setFromRotationMatrix(m4); cam.position.lerp(to, K); cam.quaternion.slerp(q, K);
    },
    // who of the crowd stands between his eyes and it (crowd/look.js asks so for the machines)
    get sight() { return open ? { at: B.foot, size: [B.w, B.h, 0.5], stand: [], spot: 'map' } : null; },
    frame(dt, cam) {
      const near = Math.hypot(cam.position.x - B.foot[0], cam.position.z - B.foot[2]) < NEAR; if (!near) { if (T !== 1e9) { for (const p of pins.values()) p.mesh.visible = false; T = 1e9; } return; } if (T === 1e9) T = 0; if ((T -= dt) > 0) return; T = 0.25;
      const seen = new Set(); let i = 0; for (const p of line().people.values()) { if (p.id === line().me.id || pins.size > 11 && !pins.has(p.id)) continue; const o = line().at(p.id); if (!o) continue; seen.add(p.id); const e = pins.get(p.id) || make(p), [a, b] = where(o.x, o.z); e.at = [a, b]; e.mesh.visible = true; e.mesh.position.set((a - 0.5) * B.w, (0.5 - b) * B.h, 0.004 + 0.002 * i++).add(face.position); }
      for (const [id, e] of pins) if (!seen.has(id)) { e.mesh.removeFromParent(); e.mesh.geometry.dispose(); e.mesh.material.map.dispose(); e.mesh.material.dispose(); pins.delete(id); }
    },
  };
  function make(p) { // a pin with his name under its foot: its point is the middle of the little picture
    const c = document.createElement('canvas'); c.width = 256; c.height = 192; const x = c.getContext('2d'), name = String(p.name || '?').slice(0, 11); let h = 0; for (const s of String(p.id)) h = (h * 31 + s.charCodeAt(0)) >>> 0; const col = COLS[h % COLS.length]; pin(x, 128, 96, 34, col);
    x.font = '900 44px "Trebuchet MS", system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; const wd = Math.min(246, x.measureText(name).width + 22); x.fillStyle = col; x.beginPath(); x.roundRect(128 - wd / 2, 104, wd, 54, 14); x.fill(); x.fillStyle = '#fff'; x.fillText(name, 128, 132, 232);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.21), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false })); mesh.renderOrder = 3; G.add(mesh); const e = { mesh, name }; pins.set(p.id, e); return e;
  }
  M.ready = Promise.all([load('./town.jpg'), load('./hall.jpg')]).then(async ([town, hall]) => { pics = { town, hall }; const g = M.begin(); while (!g.next().done) await rest(); renderer.initTexture(tex); }).catch((err) => console.error('[bay] no town map:', err));
  return M;
}
