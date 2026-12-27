// The light strips of the PC room's walls and cages: they say who leads (lead.js). One mesh, one draw: the leading side grows brighter and its colour creeps along the side walls toward the other's, a kill or a
// fallen tower runs through that side once, from the door to the boss. Level or nothing running: red on red's side, blue on blue's, dark where they meet.
import * as THREE from 'three';
import { OUT, DESKS, ROW, polar, UP, HIGH } from './index.js';
import { LEAD } from './lead.js';
export function strips(kit) {
  const r = kit.room, P = [], Q = [], U = [], I = [];
  // a ribbon from a to b (room metres x, z) at height y, h high; cage: -1 a wall (its colour goes by where it is), else the desk's side; halo: soft light on what is behind it
  const ribbon = (a, b, y, h, cage, halo) => { const n = P.length / 3; for (const [e, v] of [[a, 0], [b, 0], [b, 1], [a, 1]]) { P.push(e[0], y + (v - 0.5) * h, e[1]); Q.push(cage, halo ? 1 : 0); U.push(e === b ? 1 : 0, v); } I.push(n, n + 1, n + 2, n, n + 2, n + 3); };
  for (let i = 0; i + 1 < OUT.length; i++) { const [ax, az] = OUT[i], [bx, bz] = OUT[i + 1]; let nx = bz - az, nz = ax - bx; const m = Math.hypot(nx, nz); nx /= m; nz /= m; if (nx * -(ax + bx) / 2 + nz * -(az + bz) / 2 < 0) { nx = -nx; nz = -nz; }
    const at = (k) => [[ax + nx * k, az + nz * k], [bx + nx * k, bz + nz * k]], tx = (bx - ax) / m, tz = (bz - az) / m, core = at(0.05), soft = at(0.025);
    ribbon(core[0], core[1], UP + HIGH - 0.16, 0.04, -1, false); ribbon([soft[0][0] - tx * 0.15, soft[0][1] - tz * 0.15], [soft[1][0] + tx * 0.15, soft[1][1] + tz * 0.15], UP + HIGH - 0.2, 0.52, -1, true); }
  for (const d of DESKS) for (let i = 0; i < 12; i++) { const a = -ROW.ENDS + i / 12 * ROW.ENDS * 2, b = a + ROW.ENDS / 6, R = ROW.CAGE[1] + 0.012; ribbon(polar(d, R, a), polar(d, R, b), UP + ROW.CY + 0.14, 0.02, d.team, false); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aQ', new THREE.Float32BufferAttribute(Q, 2)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  const u = { uL: { value: 0 }, uK: { value: new THREE.Vector2(1, 1) }, uRun: { value: new THREE.Vector2(-1, -1) }, uDim: kit.mat.uniforms.uDim };
  const mat = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute vec2 aQ; varying vec3 vP; varying vec2 vQ, vU; void main() { vP = position; vQ = aQ; vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uL, uDim; uniform vec2 uK, uRun; varying vec3 vP; varying vec2 vQ, vU;
    void main() { float b = ${LEAD.B.toFixed(3)} - uL * ${LEAD.REACH.toFixed(3)}, wall = step(vQ.x, -0.5), red = wall > 0.5 ? smoothstep(-0.12, 0.12, vP.z - b) : 1.0 - vQ.x;
      float gap = wall > 0.5 ? smoothstep(0.0, 0.9 * (1.0 - abs(uL)) + 0.02, abs(vP.z - b)) : 1.0;
      float kr = uK.x * max(0.25, 1.0 + (uL > 0.0 ? 1.6 : 0.75) * uL), kb = uK.y * max(0.25, 1.0 - (uL < 0.0 ? 1.6 : 0.75) * uL);
      float s = (5.0 - vP.x) / 10.0, band = exp(-pow((s - uRun.x * 1.4 + 0.2) / 0.09, 2.0)) * step(0.0, uRun.x);
      kr *= 1.0 + 2.6 * band * step(abs(uRun.y), 0.5); kb *= 1.0 + 2.6 * band * step(abs(uRun.y - 1.0), 0.5);
      vec3 c = mix(vec3(0.03, 0.17, 1.0) * kb, vec3(1.0, 0.02, 0.05) * kr, red) * gap;
      float a = 1.5; if (vQ.y > 0.5) { vec2 q = vU * 2.0 - 1.0; a = 0.17 * pow(max(0.0, 1.0 - q.y * q.y), 2.0) * pow(max(0.0, 1.0 - pow(q.x, 6.0)), 1.0); }
      gl_FragColor = vec4(c * a * uDim, 1.0);
      #include <colorspace_fragment>
    }` });
  const o = new THREE.Mesh(g, mat); o.position.set(r.x, r.y, r.z); o.rotation.y = r.yaw; o.frustumCulled = false; o.renderOrder = 5; kit.group.add(o); return { u, mesh: o };
}
