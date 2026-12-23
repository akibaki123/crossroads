// THE STREET, as one sees it from down here: through the glass of the door at the top of the steps, and through the little window under the nook's ceiling, where only feet go by. It snows. One pane, one draw;
// what is behind it is drawn in the shader, deeper things moving less as he walks (no picture stuck to the glass). When a car passes, when somebody walks by: a sum of the clock everybody shares.
import * as THREE from 'three';
const fr = (v) => v - Math.floor(v), H = (n) => fr(Math.sin(n * 127.1 + 3.7) * 43758.5453);
// a car: every CAR s, CARS s long; k: how strong its light is here, x -1..1 where it is
const CAR = 53, CARS = 4.6, WALK = 23, SPEED = 0.95, REACH = 1.7;
export const car = (t) => { const n = Math.floor(t / CAR), s = t - n * CAR - 6 - 20 * H(n), u = s / CARS; if (u < 0 || u > 1) return { k: 0, x: 0, n, s }; const d = H(n + 9) > 0.5 ? 1 : -1, x = (u * 2 - 1) * d; return { k: Math.exp(-((x * d + 0.05) ** 2) * 9), x, n, s }; };
// somebody up on the pavement: x along the window (m from its middle), dog: has he one with him, step: which step he is at
export const passer = (t) => { const n = Math.floor(t / WALK), len = 2 * (REACH + 0.8) / SPEED, s = t - n * WALK - 3 - (WALK - len - 4) * H(n + 0.5); if (s < 0 || s > len) return null; const d = H(n + 2) > 0.5 ? 1 : -1; return { x: (s * SPEED - REACH - 0.4) * d, d, s, dog: H(n + 4) < 0.3 ? 1 : 0, who: H(n + 5), step: Math.floor(s * SPEED / 0.465) }; };
export function pane(kit, x, y, z, ry, w, h, pavement) {
  const r = kit.room, c = Math.cos(r.yaw), s = Math.sin(r.yaw), u = { uT: { value: 0 }, uCar: { value: new THREE.Vector2() }, uWho: { value: new THREE.Vector4(9, 1, 0, 0) }, uDog: { value: 0 }, uSize: { value: new THREE.Vector2(w, h) }, uEye: { value: new THREE.Vector3() } };
  const m = new THREE.ShaderMaterial({ uniforms: u, defines: pavement ? { LOW: 1 } : {},
    vertexShader: 'varying vec3 vL; void main() { vL = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vL; uniform vec3 uEye; uniform float uT, uDog; uniform vec2 uCar, uSize; uniform vec4 uWho;
    float h2(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float ns(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
    float seg(vec2 p, vec2 a, vec2 b, float ra, float rb) { vec2 q = b - a; float k = clamp(dot(p - a, q) / dot(q, q), 0.0, 1.0); return length(p - a - q * k) - mix(ra, rb, k); }
    vec2 foot(float ph, float L) { float p = fract(ph); return p < 0.6 ? vec2(mix(L, -L, p / 0.6), 0.0) : vec2(mix(-L, L, (p - 0.6) / 0.4), sin((p - 0.6) / 0.4 * 3.1416) * 0.05); }
    void main() {
      vec3 d = normalize(vL - uEye); vec2 k = d.xy / max(0.12, -d.z), g = vL.xy; float px = fwidth(g.y) + 0.0005; vec3 c;
      #define AT(D) (g + k * (D))
      vec2 f = AT(9.0); float up = f.y;                                      // the houses across the street, the sky over them
      c = mix(vec3(0.016, 0.034, 0.12), vec3(0.05, 0.07, 0.19), smoothstep(12.0, 3.0, up)); float roof = 5.4 + 0.9 * h2(vec2(floor(f.x / 4.0), 2.0));
      if (up < roof) { c = vec3(0.011, 0.018, 0.052); vec2 q = vec2(f.x / 1.35, f.y / 1.7), i = floor(q), e = abs(fract(q) - 0.5); float on = step(0.66, h2(i + 3.0)); if (e.x < 0.24 && e.y < 0.3) c = mix(vec3(0.018, 0.03, 0.085), mix(vec3(0.95, 0.5, 0.16), vec3(0.35, 0.5, 0.8), step(0.85, h2(i + 7.0))) * 0.42, on) * (1.0 - 0.6 * step(0.215, e.x) - 0.3 * step(e.x, 0.015)); }
      vec2 l = AT(4.0) - vec2(LAMPX, LAMPY); float ld = length(l);             // the lamp in the street
      if (abs(l.x) < 0.035 && l.y < 0.1) c = vec3(0.012); c += vec3(1.0, 0.66, 0.3) * (0.9 * smoothstep(0.17, 0.09, ld) * 2.0 + 0.032 / (0.07 + ld * ld));
      c += vec3(1.0, 0.92, 0.75) * uCar.y * (0.05 + 0.34 * exp(-pow(AT(2.5).x - uCar.x * 3.4, 2.0) * 0.8));
      #ifdef LOW
      { vec2 q = AT(0.9); if (q.y < -0.13) c = mix(vec3(0.06, 0.1, 0.24), vec3(0.22, 0.17, 0.17), smoothstep(1.4, 0.0, abs(l.x) * 0.4)); }
      #endif
      for (int i = 0; i < 4; i++) { float D = i == 0 ? 0.35 : i == 1 ? 0.9 : i == 2 ? 1.9 : 3.4, S = 0.2 + 0.05 * float(i); vec2 q = AT(D) + vec2(0.16 * sin(uT * 0.35 + float(i)) + uT * 0.05, uT * (0.42 + 0.05 * float(i))); vec2 n = floor(q / S), o = fract(q / S) - 0.5; float a = h2(n + float(i) * 17.0), b = h2(n + 31.0 + float(i)); vec2 e = o - vec2((a - 0.5) * 0.7 + 0.1 * sin(uT * 1.3 + a * 40.0), (b - 0.5) * 0.7); float R = (BIG + 0.007 * b) / S, w = px * (1.0 + D) / S; c += vec3(0.62, 0.72, 0.95) * (0.8 + 0.6 * uCar.y + 0.9 / (0.6 + ld * ld * 3.0)) * step(a, 0.72) * smoothstep(R + w, R - w * 0.3, length(e)) * min(1.0, 1.5 * R / w); }
      #ifdef LOW
      { vec2 q = AT(0.35); float X = uWho.x, S = uWho.y, ph = uWho.z; q.x = (q.x - X) * S; float e = 9.0, sole = 9.0; vec3 boot = uWho.w < 0.33 ? vec3(0.05, 0.028, 0.02) : uWho.w < 0.66 ? vec3(0.02, 0.022, 0.03) : vec3(0.10, 0.018, 0.02), leg = uWho.w < 0.33 ? vec3(0.02, 0.028, 0.06) : uWho.w < 0.66 ? vec3(0.03, 0.028, 0.026) : vec3(0.016, 0.016, 0.02);   // his feet, one before the other
        for (int j = 1; j >= 0; j--) { vec2 a = foot(ph + 0.5 * float(j), 0.28) + vec2(0.0, -0.095); float b = min(seg(q, a + vec2(-0.03, 0.012), a + vec2(0.1, 0.0), 0.04, 0.026), seg(q, a + vec2(-0.03, 0.02), a + vec2(-0.03, 0.15), 0.041, 0.05)), t = seg(q, a + vec2(-0.028, 0.16), vec2(0.02, 0.62), 0.05, 0.075); float sh = j == 1 ? 0.55 : 1.0; c = mix(c, leg * sh * 1.4 + 0.02 * uCar.y, smoothstep(px, -px, t)); c = mix(c, boot * sh * (1.2 + 3.0 * smoothstep(-0.012, 0.0, b) * smoothstep(-0.12, 0.05, q.y)), smoothstep(px, -px, b)); }
        if (uDog > 0.5) { vec2 o = q - vec2(0.72, 0.0); float b = 9.0; for (int j = 0; j < 4; j++) { vec2 a = foot(ph * 2.6 + float(j) * 0.27, 0.07) * vec2(1.0, 0.6) + vec2(j < 2 ? 0.13 : -0.13, -0.122); b = min(b, seg(o, a, vec2(j < 2 ? 0.12 : -0.13, 0.03), 0.012, 0.024)); } b = min(b, seg(o, vec2(-0.13, 0.055), vec2(0.13, 0.06), 0.062, 0.066)); b = min(b, seg(o, vec2(0.19, 0.12), vec2(0.27, 0.1), 0.045, 0.024)); b = min(b, seg(o, vec2(-0.19, 0.09), vec2(-0.27, 0.17 + 0.02 * sin(uT * 14.0)), 0.014, 0.008)); c = mix(c, vec3(0.075, 0.045, 0.026) * (0.7 + 5.0 * smoothstep(-0.014, 0.0, b) * step(0.05, o.y)), smoothstep(px, -px, b)); } }
      #endif
      vec2 E = uSize * 0.5 - abs(g); float n = ns(g * 26.0) * 0.6 + ns(g * 70.0) * 0.4;     // frost creeping in from the corners, snow lying on the sill
      float ed = min(E.x, E.y) + 0.35 * max(0.0, max(E.x, E.y) - uSize.x * 0.12), fz = smoothstep(FROST, 0.0, ed - (n - 0.5) * 0.07); c = mix(c, vec3(0.13, 0.21, 0.42) * (0.55 + 0.7 * n) * (1.0 + uCar.y), fz * 0.72);
      float sn = -uSize.y * 0.5 + BANK * (0.6 + 0.8 * ns(vec2(g.x * 5.0, 1.0))); c = mix(c, vec3(0.2, 0.3, 0.55) * (0.75 + 0.5 * n) * (1.0 + uCar.y), smoothstep(px + 0.004, -px, g.y - sn));
      #ifndef LOW
      { vec2 q = abs(fract(g / 0.075) - 0.5) * 0.075; c *= 1.0 - 0.16 * smoothstep(0.0375 - 0.0008 - px * 0.6, 0.0375, max(q.x, q.y)); }   // (the wire in the glass)
      #endif
      gl_FragColor = vec4(c * GAIN, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`.replace('LAMPX', pavement ? '-0.75' : '0.12').replace('LAMPY', pavement ? '1.35' : '1.3').replace('BIG', pavement ? '0.007' : '0.0115').replace('GAIN', pavement ? '0.95' : '1.15').replace('FROST', pavement ? '0.03' : '0.09').replace('BANK', pavement ? '0.02' : '0.13') });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m), v = new THREE.Vector3(); o.position.set(r.x + x * c + z * s, r.y + y, r.z - x * s + z * c); o.rotation.y = r.yaw + ry; o.updateMatrixWorld(true); kit.group.add(o); o.onBeforeRender = (R, S, cam) => { u.uEye.value.copy(o.worldToLocal(v.setFromMatrixPosition(cam.matrixWorld))); };
  return { o, frame(now, t) { const a = car(now), p = passer(now); u.uT.value = t % 2000; u.uCar.value.set(a.x, a.k); if (p) { u.uWho.value.set(p.x, p.d, p.s * SPEED / 0.93, p.who); u.uDog.value = p.dog; } else { u.uWho.value.x = 9; u.uDog.value = 0; } o.visible = !kit.alone(); return { car: a, who: p }; } };
}
