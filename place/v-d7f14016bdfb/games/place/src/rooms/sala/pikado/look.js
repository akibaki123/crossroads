// How the darts look: the cabinet open on the wall, its lamp, the board (one picture, the wires in it, so they never flicker: far off they melt into the fields), the darts (two draws for all of them), chalk on the inside of the two
// doors, the best three under it. Another look: this file alone, the metres are rule.js's (BOARD, CASE) and grip.js's (DART).
import * as THREE from 'three';
import { word } from '../../../kit/art.js';
import { BOARD, CASE, ORDER, LINE, LAW, called, out, sum } from './rule.js';
import { DART } from './grip.js';
import { LAMP, X } from './index.js';
const PI = Math.PI, SISAL = '#d9c79c', INK = '#17171a', RED = '#b3261f', GREEN = '#1f7a45';
export const COLS = [0xd8322c, 0x2f6fe0, 0xf0b420, 0x35b060], CSS = ['#ff6a5c', '#7ab0ff', '#ffd23a', '#74e09a'];   // each one's flights, and his name in chalk
const DOOR = [0.26, 0.52], SHEET = [0.45, 0.235, 1.298];              // a door; the best three under the cabinet: wide, high, its middle over the floor
const ANG = Math.atan(CASE.slope), HX = CASE.back + 0.005, HZ = BOARD.deep - CASE.deep + 0.02;
export function cabinet(p) {
  const W = { color: 0x5a2e18, mat: 'wood', gloss: 0.5 }; p.at(0, BOARD.y, 0, -PI / 2);
  p.box(0.57, 0.57, BOARD.deep - CASE.deep, { z: (BOARD.deep - CASE.deep) / 2, ...W, fine: 0.14 }); p.box(0.53, 0.53, 0.002, { z: BOARD.deep - CASE.deep, color: 0x20382c, mat: 'cloth', fine: 0.13 }); p.cyl(BOARD.out + 0.002, BOARD.out + 0.002, CASE.deep - 0.001, 40, { z: BOARD.deep - CASE.deep / 2 - 0.001, rx: PI / 2, color: 0x1a1a1c, mat: 'paint' });
  for (const s of [-1, 1]) { p.at(s * HX, 0, HZ, -s * ANG); p.box(DOOR[0] + 0.03, DOOR[1] + 0.05, 0.028, { x: s * (DOOR[0] / 2 + 0.012), z: -0.015, ...W, fine: 0.14 }); for (const y of [-0.17, 0.17]) p.cyl(0.006, 0.006, 0.05, 8, { x: s * -0.004, y, z: 0.002, color: 0xc8963c, mat: 'chrome' }); p.end(); }
  p.box(SHEET[0] + 0.04, SHEET[1] + 0.04, 0.016, { y: SHEET[2] - BOARD.y, z: 0.01, ...W }); p.end();
  // the lamp on its brass arm: over the board, its shade towards the one who throws, so that he never looks into it
  { const [lx, ly] = LAMP; p.tube([[-0.02, 2.05, 0], [-0.05, 2.3, 0], [lx * 0.6, 2.36, 0], [lx, ly + 0.05, 0]], 0.008, { color: 0xb88a40, mat: 'chrome', n: 16, seg: 6 }); p.cyl(0.035, 0.035, 0.012, 12, { x: -0.006, y: 2.05, rz: PI / 2, color: 0xb88a40, mat: 'chrome' }); p.at(lx, ly, 0, 0, 0, 0.5); p.lathe([[0.018, 0.06], [0.05, 0.045], [0.085, -0.02], [0.08, -0.02], [0.045, 0.035], [0, 0.045]], 16, { color: 0x1e5a3c, mat: 'lacquer', gloss: 0.8 }); p.ball(0.024, { y: 0.004, color: 0xfff0d0, mat: 'glow', bright: 2.4 }, 10, 7); p.end(); p.halo(0.36, 0.36, { x: lx, y: ly - 0.02, ry: PI / 2, color: 0xffc880, bright: 0.12 }); }
  p.box(0.045, 0.008, 0.62, { x: X(LINE), y: 0.004, color: 0xb88a40, mat: 'metal' }); p.box(1.0, 0.007, 0.74, { x: X(1.0), y: 0.0035, color: 0x24382e, mat: 'carpet', fine: 0.3 });   // the line; a rubber mat where darts fall
}
const paintBoard = (x, w) => {
  const R = BOARD.out, k = w / 2 / R, seg = (a, b, i, c) => { x.fillStyle = c; x.beginPath(); x.arc(0, 0, b * k, (i - 0.5) * PI / 10 - PI / 2, (i + 0.5) * PI / 10 - PI / 2); x.arc(0, 0, a * k, (i + 0.5) * PI / 10 - PI / 2, (i - 0.5) * PI / 10 - PI / 2, true); x.fill(); }; x.save(); x.translate(w / 2, w / 2); x.fillStyle = '#121214'; x.beginPath(); x.arc(0, 0, w / 2, 0, 7); x.fill();
  for (let i = 0; i < 20; i++) { const d = i % 2; seg(BOARD.ring, BOARD.d1, i, d ? SISAL : INK); seg(BOARD.t0, BOARD.t1, i, d ? GREEN : RED); seg(BOARD.d0, BOARD.d1, i, d ? GREEN : RED); } for (const [r, c] of [[BOARD.ring, GREEN], [BOARD.bull, RED]]) { x.fillStyle = c; x.beginPath(); x.arc(0, 0, r * k, 0, 7); x.fill(); }
  // the fibre, a few old holes
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 2600; i++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * BOARD.d1 * k; x.fillStyle = rnd() < 0.5 ? 'rgba(0,0,0,.10)' : 'rgba(255,255,255,.07)'; x.fillRect(Math.sin(a) * r, Math.cos(a) * r, 1.6, 1.6); }
  // the wires: as thick as they are; the numbers
  x.strokeStyle = '#b9bec6'; x.lineWidth = BOARD.wire * 2 * k; for (const r of [BOARD.bull, BOARD.ring, BOARD.t0, BOARD.t1, BOARD.d0, BOARD.d1]) { x.beginPath(); x.arc(0, 0, r * k, 0, 7); x.stroke(); } for (let i = 0; i < 20; i++) { const a = (i + 0.5) * PI / 10; x.beginPath(); x.moveTo(Math.sin(a) * BOARD.ring * k, Math.cos(a) * BOARD.ring * k); x.lineTo(Math.sin(a) * (BOARD.d1 + 0.004) * k, Math.cos(a) * (BOARD.d1 + 0.004) * k); x.stroke(); }
  for (let i = 0; i < 20; i++) word(x, String(ORDER[i]), Math.sin(i * PI / 10) * 0.197 * k, -Math.cos(i * PI / 10) * 0.197 * k, 0.033 * k, '#ece6d6', { weight: 700, font: 'Arial, Helvetica, sans-serif' }); x.strokeStyle = '#7d828a'; x.lineWidth = 0.003 * k; x.beginPath(); x.arc(0, 0, (BOARD.out - 0.002) * k, 0, 7); x.stroke(); x.restore();
};
const canvas = (w, h, mips = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = mips; t.minFilter = THREE.LinearMipmapLinearFilter; return [c.getContext('2d'), t]; };
// the face of the board, the chalk. Everything on `group`, whose middle is the wall under the board's middle, +z towards the thrower
export function faces(group) {
  const [bx, bt] = canvas(1024, 1024); paintBoard(bx, 1024); const face = new THREE.Mesh(new THREE.CircleGeometry(BOARD.out, 48), new THREE.MeshBasicMaterial({ map: bt, color: 0xd6cfc2 })); face.position.set(0, BOARD.y, BOARD.deep); group.add(face);
  const W = 520, H = 780, [x, tx] = canvas(W, H), mat = new THREE.MeshBasicMaterial({ map: tx, color: 0xd4cdbf }), plane = (w, h, u0, v0, u1, v1) => { const g = new THREE.PlaneGeometry(w, h), a = g.attributes.uv; for (let i = 0; i < 4; i++) a.setXY(i, a.getX(i) ? u1 / W : u0 / W, 1 - (a.getY(i) ? v0 / H : v1 / H)); const m = new THREE.Mesh(g, mat); group.add(m); return m; };
  for (const s of [-1, 1]) { const q = plane(DOOR[0], DOOR[1], s < 0 ? 0 : 260, 0, s < 0 ? 260 : 520, 520), o = new THREE.Object3D(); o.position.set(s * HX, BOARD.y, HZ); o.rotation.y = -s * ANG; o.updateMatrix(); q.position.set(s * (DOOR[0] / 2 + 0.012), 0, 0.0008).applyMatrix4(o.matrix); q.rotation.y = -s * ANG; } { const q = plane(SHEET[0], SHEET[1], 0, 522, 480, 780); q.position.set(0, SHEET[2], 0.0188); }
  let was = '', best = '';
  // S: as it is to be read now (play.js holds it back till the dart has landed). name(i), thinks: darts of this turn
  const show = (S, name, D, live) => {
    const k = JSON.stringify([S.ph, S.turn, S.win, S.solo, S.P.map((q, i) => [name(i), q.left, q.n]), D.map((h) => [h.p, h.m]), live, S.top, S.last && S.last.bust && D.length ? 1 : 0]); if (k === was) return; was = k; x.fillStyle = '#17261f'; x.fillRect(0, 0, W, 520);
    const n = S.P.length, two = n > 2, C = { weight: 700, font: '"Trebuchet MS", Verdana, sans-serif' }; if (!n) { word(x, '301', 130, 200, 96, '#dfe8dc', C); word(x, 'tačno nula', 130, 290, 34, '#a8bcae', C); word(x, 'gasi', 130, 330, 34, '#a8bcae', C); if (D.length) { word(x, 'ostalo', 390, 170, 34, '#a8bcae', C); word(x, String(sum(D)), 390, 250, 96, '#dfe8dc', C); } }
    for (let i = 0; i < n; i++) { const X0 = (i % 2) * 260, Y0 = i > 1 ? 260 : 0, q = S.P[i], on = S.ph === 'p' && S.turn === i, won = S.ph === 'over' && S.win === i, h = two ? 260 : 520; if (on) { x.fillStyle = 'rgba(255,240,170,.13)'; x.fillRect(X0 + 6, Y0 + 6, 248, h - 12); } word(x, name(i), X0 + 130, Y0 + 40, 42, CSS[i], { ...C, fit: 236 }); x.fillStyle = CSS[i]; x.fillRect(X0 + 24, Y0 + 66, 212, 4);
      word(x, won ? 'POBEDA' : String(q.left), X0 + 130, Y0 + (two ? 122 : 150), won ? 58 : two ? 88 : 118, '#f4f4ea', { ...C, fit: 230 });
      if (on) { const y = Y0 + (two ? 192 : 262); for (let j = 0; j < 3; j++) { const d = D[j], X1 = X0 + 50 + j * 80; if (d) word(x, d.w === 'b' && d.p ? called(d) : '0', X1, y, 34, d.m === 3 || d.p >= 25 ? '#ffd23a' : '#e4eadf', { ...C, fit: 76 }); else { x.fillStyle = '#6a8274'; x.fillRect(X1 - 3, y - 16, 5, 32); } }
        const bust = S.last && S.last.bust && D.length && live, L = !bust && q.left <= 180 && D.length < 3 ? out(q.left, 3 - D.length) : []; const t = bust ? 'PREVIŠE' : L.length ? L.map(called).join('  ') : ''; if (t) word(x, t, X0 + 130, Y0 + (two ? 236 : 330), 32, bust ? '#ff7a5c' : '#9ad8b0', { ...C, fit: 236 }); if (!two && D.length > 1 && !bust) word(x, `= ${sum(D)}`, X0 + 130, Y0 + 400, 54, '#e4eadf', C); } }
    if (n === 1) { word(x, S.solo ? 'SAM' : '', 390, 60, 40, '#a8bcae', C); }
    const b = JSON.stringify(S.top); if (b !== best) { best = b; x.fillStyle = '#e8dcc0'; x.fillRect(0, 520, W, 260); x.fillStyle = '#7a1c1c'; x.fillRect(0, 520, W, 50); word(x, 'NAJBOLJE TRI', 240, 546, 34, '#f4ead0', { fit: 440 }); S.top.slice(0, LAW.ROWS).forEach((q, i) => { const y = 594 + i * 39; word(x, q.name, 24, y, 30, q.bot ? '#8a7a60' : '#2a1c10', { ...C, align: 'left', fit: 320 }); word(x, String(q.v), 456, y, 34, q.bot ? '#8a7a60' : '#a01c1c', { ...C, align: 'right' }); }); } tx.needsUpdate = true;
  };
  // where his look lies on the board, for him alone: a small ring, light in dark, so that it is seen on every field. Drunk it wanders with his hand
  const ring = new THREE.Group(); for (const [a, b, c, o] of [[0.0036, 0.0068, 0x0a0a0a, 0.55], [0.0044, 0.006, 0xffffff, 0.95]]) { const m = new THREE.Mesh(new THREE.RingGeometry(a, b, 28), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false })); m.renderOrder = c ? 3 : 2; ring.add(m); } ring.visible = false; group.add(ring);
  const look = (a) => { ring.visible = !!a; if (a) { const w = Math.abs(a[0]) > CASE.back ? (Math.abs(a[0]) - CASE.back) * CASE.slope : 0; ring.position.set(a[0], BOARD.y + a[1], BOARD.deep + 0.002 + w); } };
  return { show, look, face, tex: tx };
}
// the darts: put(tip V, tail direction V (length 1), colour, thick) then done(). One draw for the bodies, one for the flights, one for the shadows on the board
export class Darts {
  constructor(group, max = 14) {
    const D = DART, prof = [[0, 0], [0.0009, 0.004], [0.0012, D.point], [0.0026, D.point + 0.001], ...Array.from({ length: 9 }, (_, i) => [i % 2 ? 0.0029 : 0.0034, D.point + 0.006 + i * 0.0052]), [0.0026, D.barrel], [0.0023, D.barrel + 0.002], [0.0021, D.long - 0.004], [0, D.long - 0.003]], g = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 9), c = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < c.length / 3; i++) { const y = g.attributes.position.getY(i), q = y < D.point ? [0.75, 0.77, 0.8] : y < D.barrel + 0.001 ? [0.72, 0.56, 0.26] : [0.08, 0.08, 0.09]; c.set(q, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    const w = D.wing, y0 = D.shaft - 0.01, y1 = D.long, P = [], I = []; for (let k = 0; k < 4; k++) { const a = k * PI / 2 + PI / 4, s = Math.sin(a), q = Math.cos(a), n = P.length / 3; for (const [r, y] of [[0.002, y0], [w, y0 + 0.012], [w, y1 - 0.004], [0.012, y1], [0.002, y1 - 0.004]]) P.push(s * r, y, q * r); I.push(n, n + 1, n + 2, n, n + 2, n + 3, n, n + 3, n + 4); } const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); f.setIndex(I); f.computeVertexNormals();
    this.a = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x2a2018 }), max); this.b = new THREE.InstancedMesh(f, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, color: 0xd8d0c4 }), max); this.s = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).translate(0, -0.5, 0), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.34, depthWrite: false }), max); const w0 = new THREE.Color(0xffffff); for (let i = 0; i < max; i++) this.b.setColorAt(i, w0);
    for (const m of [this.a, this.b, this.s]) { m.frustumCulled = false; group.add(m); } this.s.renderOrder = 1; this.max = max; this.M = new THREE.Matrix4(); this.Q = new THREE.Quaternion(); this.R = new THREE.Quaternion(); this.S = new THREE.Vector3(); this.U = new THREE.Vector3(0, 1, 0); this.C = new THREE.Color(); this.begin();
  }
  begin() { this.n = this.k = 0; }
  put(tip, tail, col, thick = 1, roll = 0) { if (this.n >= this.max) return; this.Q.setFromUnitVectors(this.U, tail); if (roll) this.Q.multiply(this.R.setFromAxisAngle(this.U, roll)); this.M.compose(tip, this.Q, this.S.set(thick, 1, thick)); this.a.setMatrixAt(this.n, this.M); this.b.setMatrixAt(this.n, this.M); this.b.setColorAt(this.n++, this.C.setHex(col)); }
  // its shadow on the board: from where it stands, down and away from the lamp. at: V just before the face; q: the board's own turn
  shade(at, q, len, side) { if (this.k >= this.max) return; this.R.copy(q).multiply(this.Q.setFromAxisAngle(this.S.set(0, 0, 1), side)); this.M.compose(at, this.R, this.S.set(0.006, len, 1)); this.s.setMatrixAt(this.k++, this.M); }
  done() { this.a.count = this.b.count = this.n; this.s.count = this.k; for (const m of [this.a, this.b, this.s]) { m.instanceMatrix.needsUpdate = true; m.visible = m.count > 0; } this.b.instanceColor.needsUpdate = true; }
}
