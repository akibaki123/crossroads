// THE MIRROR BALL under the crossing of the hall's beams, left there from some party: it turns so slowly that one only notices the specks of light, drifting over the walls, the boards and the dust sheet.
// The specks are drawn where the walls are drawn (kit/mat.js uBall), so they cost no draw; they only show where there is light already, so the dark corner stays dark. A goal or a win at a table gives it a push.
import * as THREE from 'three';
export function ball(kit, x, y, z, dark) {
  const r = kit.room, c = Math.cos(r.yaw), s = Math.sin(r.yaw), X = r.x + x * c + z * s, Z = r.z - x * s + z * c, U = kit.mat.uniforms, D = [r.x + dark[0] * c + dark[1] * s, r.z - dark[0] * s + dark[1] * c];
  U.uBall.value.set(X, r.y + y, Z, 1); U.uBallNo.value.set(D[0], D[1], dark[2]);
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.15, 20, 12), new THREE.ShaderMaterial({ uniforms: { uTurn: { value: 0 }, uK: { value: 1 } }, vertexShader: 'varying vec3 vL, vW; void main() { vL = position; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 vL, vW; uniform float uTurn, uK; float h2(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    void main() { vec3 d = normalize(vL); float la = asin(clamp(d.y, -1.0, 1.0)) / 0.157, row = floor(la), n = max(4.0, floor(6.28318 * cos((row + 0.5) * 0.157) / 0.157)), lo = (atan(d.z, d.x) / 6.28318 + uTurn) * n, i = floor(lo); vec2 f = abs(vec2(fract(lo), fract(la)) - 0.5);
      float a = ((i + 0.5) / n - uTurn) * 6.28318, b = (row + 0.5) * 0.157; vec3 N = normalize(vec3(cos(a) * cos(b), sin(b), sin(a) * cos(b)) + 0.05 * (vec3(h2(vec2(mod(i, n), row)), h2(vec2(row, mod(i, n) + 3.0)), h2(vec2(mod(i, n) + 7.0, row))) - 0.5)), R = reflect(normalize(vW - cameraPosition), N);
      vec2 e = floor(vec2(atan(R.z, R.x) * 2.6, R.y * 5.0)); float h = h2(e + 11.0); vec3 q = mix(vec3(0.035, 0.026, 0.022), vec3(0.22, 0.13, 0.07), smoothstep(-0.7, 0.4, R.y)) + vec3(1.6, 0.95, 0.42) * smoothstep(0.8, 1.0, h) * uK; if (max(f.x, f.y) > 0.45) q *= 0.25; gl_FragColor = vec4(q, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` })); m.position.set(X, r.y + y, Z); kit.group.add(m);
  const p = kit.pile; p.at(x, y, z); p.rod([0, 0.14, 0], [0, 2.44 - y, 0], 0.004, { color: 0x14100e, mat: 'paint' }); p.cyl(0.028, 0.034, 0.05, 10, { y: 0.165, color: 0x2a2622, mat: 'metal' }); p.end();
  const E = []; let sum = 0;
  return { push(t, k = 1) { E.push([t, k]); }, frame(now) { let a = sum, l = 0; for (let i = E.length - 1; i >= 0; i--) { const [t, k] = E[i], u = Math.max(0, now - t); if (u > 25) { sum += 0.05 * k; a += 0.05 * k; E.splice(i, 1); continue; } a += 0.05 * k * (1 - Math.exp(-u / 3)); l += k * Math.exp(-u / 3) * Math.min(1, u * 4); } const turn = (now * 0.006 + a) % 1; U.uBallA.value = turn; U.uBall.value.w = 1 + Math.min(1.2, l); m.material.uniforms.uTurn.value = turn; m.material.uniforms.uK.value = 1 + 0.5 * Math.min(1, l); } };
}
