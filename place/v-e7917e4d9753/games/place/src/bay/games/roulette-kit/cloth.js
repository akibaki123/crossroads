// THE ROULETTE KIT, the betting cloth: drawn once for any number of cloths (one mesh, one picture), which bet a ray means, and the light on the fields.
//   const c = makeCloth({ cloths: [{ id, x, z, y, dir, cu, cw }], look, words, renderer }): x, z: where the zero meets the first numbers, at the far edge; dir +1: numbers run to the right, -1 to the left; cu, cw: metres a column, a row
//   c.at(ray) -> { cloth, on, u, w } | null · c.spot(clothId, on) -> [x, z] · c.light([[clothId, field, r, g, b], ...]): fields 's17', 'red', 'd0' ...
import * as THREE from 'three';
import { BETS, DOZ, END, betAt, colorOf, colOf, rowOf } from './rules.js';
import { canvas, texOf } from './stuff.js';
export const FELT = { felt: '#0f4a35', deep: '#0a3527', line: '#e2c987', red: '#a1161f', black: '#16110f', green: '#157a48', ink: '#f8eed6', font: '"Georgia", "Times New Roman", serif', edge: 0.075 };
const WORDS = { low: '1 - 18', high: '19 - 36', even: 'PAR', odd: 'NEPAR', d0: '1 - 12', d1: '13 - 24', d2: '25 - 36', k: '2 : 1' };
export const fieldBox = (k) => { if (k === 's0') return [-1, 0, 0, 3]; if (k[0] === 's') { const n = +k.slice(1); return [colOf(n), rowOf(n), colOf(n) + 1, rowOf(n) + 1]; } return BETS[k].box; };
export function makeCloth({ cloths, look = {}, words = {}, renderer, px = 470 }) {
  const L = { ...FELT, ...look }, T = { ...WORDS, ...words }, C0 = cloths[0], E = L.edge, wide = 14 * C0.cu + 2 * E, deep = END * C0.cw + 2 * E, w = Math.round(wide * px), h = Math.round(deep * px), cv = canvas(w, h * cloths.length), x = cv.getContext('2d'), cu = C0.cu * px, cw = C0.cw * px;
  cloths.forEach((c, i) => { x.save(); x.translate(0, h * i); x.beginPath(); x.rect(0, 0, w, h); x.clip(); x.fillStyle = L.felt; x.fillRect(0, 0, w, h);
    for (let k = 0; k < 5200; k++) { x.fillStyle = k % 2 ? 'rgba(255,255,255,.025)' : 'rgba(0,0,0,.05)'; x.fillRect((k * 7919) % w, (k * 6151) % h, 3, 1); }
    const X = (u) => E * px + (c.dir > 0 ? u + 1 : 13 - u) * cu, Y = (v) => E * px + v * cw, B = (k) => { const [a, b, d, e] = fieldBox(k), p = X(a), q = X(d); return [Math.min(p, q), Y(b), Math.abs(q - p), (e - b) * cw]; }, line = Math.max(2, 0.0075 * px);
    x.strokeStyle = L.line; x.lineWidth = line * 0.6; x.strokeRect(line * 2.5, line * 2.5, w - line * 5, h - line * 5); x.lineWidth = line;
    const text = (s, k, size, max = 0.86) => { const [a, b, d, e] = B(k); x.save(); x.translate(a + d / 2, b + e / 2); x.fillStyle = L.ink; x.font = `bold ${size}px ${L.font}`; x.textAlign = 'center'; x.textBaseline = 'middle'; const m = x.measureText(s).width; if (m > d * max) x.scale(d * max / m, d * max / m); x.fillText(s, 0, size * 0.05); x.restore(); };
    { const [a, b, d, e] = B('s0'), out = c.dir > 0 ? a : a + d, inn = c.dir > 0 ? a + d : a, k = (inn - out) * 0.55; x.fillStyle = L.green; x.beginPath(); x.moveTo(inn, b); x.lineTo(out + k, b); x.lineTo(out, b + e * 0.28); x.lineTo(out, b + e * 0.72); x.lineTo(out + k, b + e); x.lineTo(inn, b + e); x.closePath(); x.fill(); x.stroke(); text('0', 's0', cw * 0.6); }
    for (let n = 1; n < 37; n++) { const [a, b, d, e] = B('s' + n); x.fillStyle = L.deep; x.fillRect(a, b, d, e); x.fillStyle = L[colorOf(n)]; x.beginPath(); x.ellipse(a + d / 2, b + e / 2, d * 0.43, e * 0.4, 0, 0, 7); x.fill(); x.strokeRect(a, b, d, e); text(String(n), 's' + n, cw * 0.44, 0.62); }
    for (const k of ['k0', 'k1', 'k2', 'd0', 'd1', 'd2', 'low', 'even', 'odd', 'high', 'red', 'black']) { const [a, b, d, e] = B(k); x.strokeRect(a, b, d, e); if (k === 'red' || k === 'black') { x.fillStyle = L[k]; x.beginPath(); x.moveTo(a + d / 2, b + e * 0.1); x.lineTo(a + d * 0.86, b + e / 2); x.lineTo(a + d / 2, b + e * 0.9); x.lineTo(a + d * 0.14, b + e / 2); x.closePath(); x.fill(); x.stroke(); } else text(k[0] === 'k' ? T.k : T[k], k, cw * (k[0] === 'd' ? 0.42 : k[0] === 'k' ? 0.34 : 0.46)); }
    x.restore(); });
  const map = texOf(cv, renderer), pos = [], uv = [], ix = [], N = cloths.length; cloths.forEach((c, i) => { const x0 = c.dir > 0 ? c.x - c.cu - E : c.x - 13 * c.cu - E, z0 = c.z - E, b = i * 4; pos.push(x0, c.y, z0, x0 + wide, c.y, z0, x0, c.y, z0 + deep, x0 + wide, c.y, z0 + deep); const t = 1 - i / N, q = 1 - (i + 1) / N; uv.push(0, t, 1, t, 0, q, 1, q); ix.push(b, b + 2, b + 1, b + 2, b + 3, b + 1); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0.22, roughness: 0.95 }));
  const MAX = 110, lights = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), MAX); lights.count = 0; lights.setColorAt(0, new THREE.Color(0)); lights.frustumCulled = false; lights.renderOrder = 1;
  const by = new Map(cloths.map((c) => [c.id, c])), M4 = new THREE.Matrix4(), col = new THREE.Color(), PL = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3(), inv = new THREE.Matrix4(), R = new THREE.Ray();
  const X = (c, u) => c.x + c.dir * u * c.cu, Z = (c, v) => c.z + v * c.cw; let key = '';
  return {
    mesh, lights, own: [mesh, lights], cloths, map,
    spot(id, on) { const c = by.get(id), b = BETS[on]; return [X(c, b.u), Z(c, b.w)]; },
    at(ray, group) { R.copy(ray.ray).applyMatrix4(inv.copy(group.matrixWorld).invert()); for (const c of cloths) { PL.constant = -c.y; if (!R.intersectPlane(PL, hit)) return null; const u = (hit.x - c.x) * c.dir / c.cu, v = (hit.z - c.z) / c.cw, on = betAt(u, v); if (on) return { cloth: c.id, on, x: hit.x, z: hit.z }; } return null; },
    light(F) { const k = JSON.stringify(F); if (k === key) return; key = k; let n = 0; for (const [id, f, r, gr, b] of F) { if (n >= MAX) break; const c = by.get(id), [a, d, e, q] = fieldBox(f), sx = (e - a) * c.cu - 0.012, sz = (q - d) * c.cw - 0.012; M4.makeScale(sx, 1, sz).setPosition((X(c, a) + X(c, e)) / 2, c.y + 0.0025, (Z(c, d) + Z(c, q)) / 2); lights.setMatrixAt(n, M4); lights.setColorAt(n++, col.setRGB(r, gr, b)); } lights.count = n; lights.instanceMatrix.needsUpdate = true; lights.instanceColor.needsUpdate = true; },
    dispose() { for (const m of [mesh, lights]) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); } map.dispose(); lights.dispose(); },
  };
}
