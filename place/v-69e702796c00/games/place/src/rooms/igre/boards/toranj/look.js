// TORANJ drawn: fifty-four blocks in one draw, turned beech, each with its own piece of grain and its own tan; the ends darker, rings on them; the gaps dark. Under it a soft shadow,
// over it, for his eyes alone, where the block in his fingers would lie. Everything in the tower's own metres in one group (play.js puts it on its table).
import * as THREE from 'three';
import { blobTex } from '../../../../../../mau-mau/src/view/people.js';
import { N, L, W, H, STOREYS, rndOf } from './blocks.js';
// a block with its edges broken, 44 triangles: 1 1 1 big, scaled by the instance would skew the edges, so it is made in its real size and only stretched by a hair
function blockGeo() {
  const x = W / 2, y = H / 2, z = L / 2, b = 0.0011, P = [], T = [], U = [], E = [], I = [], add = (vs, n, uv, e) => { const o = P.length / 3; vs.forEach((v, k) => { P.push(...v); T.push(...n); U.push(...uv(v)); E.push(e); }); for (let k = 1; k < vs.length - 1; k++) I.push(o, o + k, o + k + 1); };
  // the picture: its upper three quarters long grain (u along the block), the lowest quarter the ends' rings
  const side = (a) => (v) => [0.03 + (v[2] / L + 0.5) * 0.44, 0.28 + (a === 'x' ? 0.36 + (v[1] / H + 0.5) * 0.2 : (v[0] / W + 0.5) * 0.33)], end = (v) => [0.03 + (v[0] / W + 0.5) * 0.2, 0.02 + (v[1] / H + 0.5) * 0.21];
  const X = x - b, Y = y - b, Z = z - b, q = (f, n) => { const c = f.map((v) => v); const u = [0, 1, 2].map((k) => c[1][k] - c[0][k]), w = [0, 1, 2].map((k) => c[2][k] - c[0][k]), m = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; return m[0] * n[0] + m[1] * n[1] + m[2] * n[2] < 0 ? c.reverse() : c; };
  for (const s of [-1, 1]) { add(q([[s * x, -Y, -Z], [s * x, Y, -Z], [s * x, Y, Z], [s * x, -Y, Z]], [s, 0, 0]), [s, 0, 0], side('x'), 0); add(q([[-X, s * y, -Z], [X, s * y, -Z], [X, s * y, Z], [-X, s * y, Z]], [0, s, 0]), [0, s, 0], side('y'), 0); add(q([[-X, -Y, s * z], [X, -Y, s * z], [X, Y, s * z], [-X, Y, s * z]], [0, 0, s]), [0, 0, s], end, 0); }
  const r = Math.SQRT1_2; for (const s of [-1, 1]) for (const t of [-1, 1]) { const n1 = [s * r, t * r, 0], n2 = [0, s * r, t * r], n3 = [s * r, 0, t * r]; add(q([[s * x, t * Y, -Z], [s * X, t * y, -Z], [s * X, t * y, Z], [s * x, t * Y, Z]], n1), n1, side('x'), 1); add(q([[-X, s * y, t * Z], [-X, s * Y, t * z], [X, s * Y, t * z], [X, s * y, t * Z]], n2), n2, end, 1); add(q([[s * x, -Y, t * Z], [s * X, -Y, t * z], [s * X, Y, t * z], [s * x, Y, t * Z]], n3), n3, end, 1); for (const v of [-1, 1]) { const n = [s, v, t].map((k) => k / Math.sqrt(3)); add(q([[s * x, v * Y, t * Z], [s * X, v * y, t * Z], [s * X, v * Y, t * z]], n), n, end, 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(T, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('aEdge', new THREE.Float32BufferAttribute(E, 1)); g.setIndex(I); return g;
}
let TEX = null; function grain() {
  if (TEX) return TEX; const c = document.createElement('canvas'), w = c.width = c.height = 512, x = c.getContext('2d'), R = rndOf(41); x.fillStyle = '#e2c08a'; x.fillRect(0, 0, w, w);
  const y0 = w * 0.75; // (a canvas counts from above: the ends' quarter is the lowest)
  for (let k = 0; k < 190; k++) { const y = R() * y0, a = 0.05 + R() * 0.16; x.strokeStyle = R() < 0.7 ? `rgba(132,80,34,${a})` : `rgba(255,232,186,${a})`; x.lineWidth = 0.6 + R() * 2.2; x.beginPath(); const p = R() * 6, f = 0.004 + R() * 0.006, m = 1 + R() * 5; for (let i = 0; i <= w; i += 16) { const v = y + Math.sin(i * f + p) * m; i ? x.lineTo(i, v) : x.moveTo(i, v); } x.stroke(); }
  for (let k = 0; k < 900; k++) { x.fillStyle = `rgba(120,70,30,${0.08 + R() * 0.16})`; x.fillRect(R() * w, R() * y0, 4 + R() * 14, 1); }   // (beech has short dark flecks)
  for (let k = 0; k < 2; k++) { const a = R() * w, b = R() * y0; for (let q = 7; q > 0; q--) { x.strokeStyle = `rgba(110,60,24,${0.1 + 0.05 * (7 - q)})`; x.lineWidth = 1.3; x.beginPath(); x.ellipse(a, b, q * 5.5, q * 2.1, 0, 0, 7); x.stroke(); } }
  x.save(); x.beginPath(); x.rect(0, y0, w, w - y0); x.clip(); x.fillStyle = '#cfa468'; x.fillRect(0, y0, w, w - y0); for (let k = 0; k < 34; k++) { x.strokeStyle = `rgba(108,62,26,${0.16 + 0.2 * R()})`; x.lineWidth = 1 + R() * 1.8; x.beginPath(); x.arc(w * 0.3, w * 1.18, w * 0.2 + k * 11 + R() * 4, 0, 7); x.stroke(); } x.restore();
  TEX = new THREE.CanvasTexture(c); TEX.colorSpace = THREE.SRGBColorSpace; TEX.wrapS = TEX.wrapT = THREE.RepeatWrapping; TEX.anisotropy = 8; return TEX;
}
const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(1, 1, 1), _c = new THREE.Color();
export class Look {
  constructor() {
    const g = this.group = new THREE.Group(), geo = blockGeo(), mat = this.mat = new THREE.MeshStandardMaterial({ map: grain(), roughness: 0.62, metalness: 0 }), off = new Float32Array(N * 2); this.U = { uIn: { value: 1 }, uTop: { value: STOREYS * H } };
    mat.onBeforeCompile = (s) => { Object.assign(s.uniforms, this.U); s.vertexShader = 'attribute float aEdge; attribute vec2 aOff, aCen; varying float vEdge; varying vec2 vCen; varying vec3 vT; varying float vUp;\n' + s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n vEdge = aEdge; { float e = step(uv.y, 0.245); vMapUv = uv + vec2(aOff.x * (1.0 - e) + aOff.x * e * 1.5, aOff.y * (1.0 - e) * 0.13); }').replace('#include <begin_vertex>', '#include <begin_vertex>\n vCen = aCen; vT = (instanceMatrix * vec4(position, 1.0)).xyz; vUp = (mat3(instanceMatrix) * normal).y;');
      // inside the tower it is dark, the darker the deeper; the broken edges hold the dirt of many hands
      s.fragmentShader = 'varying float vEdge; varying vec3 vT; varying float vUp; varying vec2 vCen; uniform float uIn, uTop;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n { float q = max(abs(vT.x - vCen.x), abs(vT.z - vCen.y)), d = smoothstep(0.0, 0.016, 0.0484 - q) * step(vT.y, uTop - 0.0195) * uIn; diffuseColor.rgb *= (1.0 - 0.8 * d) * (1.0 - 0.42 * vEdge) * mix(0.62, 1.0, smoothstep(0.0, 0.03, vT.y + 0.004)) * 1.3 * (1.0 - 0.36 * max(0.0, vUp)); }').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * vec3(0.16, 0.125, 0.09);'); };
    const m = this.m = new THREE.InstancedMesh(geo, mat, N); m.frustumCulled = false; g.add(m); geo.setAttribute('aOff', new THREE.InstancedBufferAttribute(off, 2)); this.cen = new THREE.InstancedBufferAttribute(new Float32Array(N * 2), 2); geo.setAttribute('aCen', this.cen); this.tan(1);
    const sh = this.sh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blobTex(), transparent: true, depthWrite: false, opacity: 0.95 })); sh.position.y = 0.0016; sh.scale.set(0.25, 1, 0.25); sh.renderOrder = 1; g.add(sh);
    // what lies about after the fall: a small shadow each, one draw
    this.sm = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blobTex(), transparent: true, depthWrite: false, opacity: 0.6 }), N); this.sm.frustumCulled = false; this.sm.renderOrder = 1; g.add(this.sm);
    // where it would lie: a dark patch with a light rim, on the wood
    const c = document.createElement('canvas'); c.width = 128; c.height = 64; const x = c.getContext('2d'); x.shadowColor = '#000'; x.shadowBlur = 9; x.fillStyle = 'rgba(40,16,0,.42)'; x.fillRect(12, 12, 104, 40); x.shadowBlur = 0; x.strokeStyle = 'rgba(255,246,220,.9)'; x.lineWidth = 2; x.strokeRect(12, 12, 104, 40); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
    this.mark = new THREE.Mesh(new THREE.PlaneGeometry(L * 128 / 104, W * 64 / 40).rotateX(-Math.PI / 2).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); this.mark.renderOrder = 3; this.mark.visible = false; g.add(this.mark);
  }
  tan(seed) { const X = rndOf(seed + 5), o = this.m.geometry.attributes.aOff; this.C = Array.from({ length: N }, (_, i) => { o.setXY(i, X() * 0.5, X() * 0.9); const v = 0.8 + X() * 0.26, w = X() * 0.09; return [v, v * (0.955 - w), v * (0.9 - w * 2)]; }); o.needsUpdate = true; }
  // P: every block's pose; on: the block under his finger (or in it), -1; top: how high the tower is
  frame(P, on, k = 1, top = STOREYS * H) {
    // where the tower's middle is about each block, wherever it leans to
    for (let i = 0; i < N; i++) { const p = P[i]; let x = 0, z = 0, n = 0; if (Math.hypot(p[0], p[2]) < 0.2) for (const q of P) if (Math.abs(q[1] - p[1]) < H * 2.6 && Math.hypot(q[0], q[2]) < 0.12) { x += q[0]; z += q[2]; n++; } this.cen.setXY(i, n > 5 ? x / n : p[0] + 0.2, n > 5 ? z / n : p[2]); } this.cen.needsUpdate = true;
    this.U.uTop.value = top; let far = 0; for (let i = 0; i < N; i++) { const p = P[i]; _m.compose(_p.set(p[0], p[1], p[2]), _q.set(p[3], p[4], p[5], p[6]), _s.set(1, 1, 1)); this.m.setMatrixAt(i, _m); const c = this.C[i], h = i === on ? 1 + 0.75 * k : 1; this.m.setColorAt(i, _c.setRGB(c[0] * h, c[1] * h, c[2] * h)); const low = p[1] < 0.06 && Math.hypot(p[0], p[2]) > 0.078, y = p[1] < -0.02 ? -0.378 : 0.0018; if (low || p[1] < -0.02) { far++; _m.compose(_p.set(p[0], y + i * 1e-5, p[2]), _q.identity(), _s.set(0.11, 1, 0.11)); } else _m.makeScale(0, 0, 0); this.sm.setMatrixAt(i, _m); }
    this.m.instanceMatrix.needsUpdate = true; this.m.instanceColor.needsUpdate = true; this.sm.visible = far > 0; if (far) this.sm.instanceMatrix.needsUpdate = true; this.U.uIn.value = 1; this.sh.visible = P.some((p) => p[1] < 0.02 && Math.hypot(p[0], p[2]) < 0.07);
  }
  place(p, y, yaw) { const m = this.mark; m.visible = !!p; if (p) { m.position.set(p[0], y + 0.0009, p[1]); m.rotation.y = yaw; } }
  dispose() { this.m.geometry.dispose(); this.mat.dispose(); }
}
