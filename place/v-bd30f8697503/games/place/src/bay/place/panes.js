// Lit windows with a room behind them: walls, a lamp, furniture, now and then somebody who walks through, a television, a cook who
// tosses pancakes. All of it is drawn in the shader on one quad a window (a box seen through the pane), one draw for the whole town.
//   c.pane(P, x, y, z, w, h, { kind, seed })   the middle of the pane in P's frame, looking +z; kind: 0 a room, 1 a television on, 2 the cook, 3 the casino's hall
import * as THREE from 'three';
import { NOISE, U } from './mat.js';
import { D, SKYC } from './day.js';
import { PARTS } from './pile.js';

export function panesOf(c) { c.panes = []; c.pane = (P, x, y, z, w, h, { kind = 0, seed = 1 } = {}) => c.panes.push({ m: P.top.clone().multiply(new THREE.Matrix4().makeTranslation(x, y, z)), w, h, kind, seed, part: P.part || 0 }); }
export function buildPanes(list) {
  if (!list.length) return null; const pos = [], uv = [], right = [], nor = [], q = [], part = [], idx = []; let n = 0; const v = new THREE.Vector3(), r = new THREE.Vector3(), f = new THREE.Vector3();
  for (const p of list) { r.set(1, 0, 0).transformDirection(p.m); f.set(0, 0, 1).transformDirection(p.m); for (const [a, b] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]) { v.set(a * p.w, b * p.h, 0).applyMatrix4(p.m); pos.push(v.x, v.y, v.z); uv.push(a * p.w, b * p.h); right.push(r.x, r.y, r.z); nor.push(f.x, f.y, f.z); q.push(p.w, p.h, p.kind, p.seed % 97 + 0.37); part.push(p.part); } idx.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aR', new THREE.Float32BufferAttribute(right, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aQ', new THREE.Float32BufferAttribute(q, 4)); g.setAttribute('aPart', new THREE.Float32BufferAttribute(part, 1)); g.setIndex(idx); g.computeBoundingSphere();
  const m = new THREE.ShaderMaterial({ fog: true, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uTime: U.uTime, uHide: U.uHide, uS: D.uS, uLamp: D.uLamp, uHour: D.uHour },
    vertexShader: `attribute vec3 aR; attribute vec4 aQ; attribute float aPart; uniform float uHide[${PARTS}]; varying vec2 vU; varying vec4 vQ; varying vec3 vD;
      #include <fog_pars_vertex>
      void main() { vU = uv; vQ = aQ; vec3 cam = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz, d = position - cam; vD = vec3(dot(d, aR), d.y, dot(d, normal)); vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
        if (uHide[int(aPart + 0.5)] > 0.5) gl_Position = vec4(0.0, 0.0, 2.0, 1.0);   // (its house is a game's now)
      }`,
    fragmentShader: `varying vec2 vU; varying vec4 vQ; varying vec3 vD; uniform float uTime, uLamp, uHour;
      #include <common>
      #include <fog_pars_fragment>
      ${NOISE}
      ${SKYC}
      vec3 pal(float s) { s = fract(s); return s < 0.2 ? vec3(0.95, 0.62, 0.30) : s < 0.4 ? vec3(0.93, 0.50, 0.36) : s < 0.6 ? vec3(0.62, 0.74, 0.50) : s < 0.8 ? vec3(0.96, 0.76, 0.42) : vec3(0.70, 0.60, 0.74); }
      // somebody seen from the hips up: foot of him at x, his middle's height y; gives his colour and how much of the point is his
      vec4 man(vec2 p, vec3 coat, vec3 hair, float hat) { vec2 b = p - vec2(0.0, -0.1); b.x /= 0.24; b.y /= 0.62; float body = 1.0 - smoothstep(0.93, 1.0, pow(abs(b.x), 3.0) + pow(max(b.y, 0.0), 4.0)); if (p.y > 0.55) body = 0.0; float head = 1.0 - smoothstep(0.93, 1.0, length((p - vec2(0.0, 0.72)) / vec2(0.155, 0.19))); vec3 c = mix(coat * (0.8 + 0.3 * smoothstep(-0.6, 0.5, p.y)), vec3(0.78, 0.5, 0.36), head); if (head > 0.5 && p.y > 0.77) c = hair; if (hat > 0.5 && abs(p.x) < 0.17 && p.y > 0.83 && p.y < 1.13) { head = 1.0; c = vec3(0.97, 0.95, 0.9); } return vec4(c, max(body, head)); }
      void main() {
        float W = vQ.x, H = vQ.y, k = vQ.z, s = vQ.w; vec3 d = vD; d.z = min(d.z, -0.02); d /= -d.z;                      // one step into the room for one of d
        bool hall = k > 2.5; float D = hall ? 6.0 : 2.1, X = hall ? 9.0 : max(W * 0.5 + 0.55, 1.1), lo = hall ? -max(1.6, H * 0.5) : -H * 0.5 - 0.75, hi = hall ? 6.0 : max(H * 0.5 + 0.35, 1.0);
        float tx = ((d.x > 0.0 ? X : -X) - vU.x) / (abs(d.x) < 1e-4 ? 1e-4 : d.x), ty = ((d.y > 0.0 ? hi : lo) - vU.y) / (abs(d.y) < 1e-4 ? 1e-4 : d.y), t = min(min(tx, ty), D);
        vec3 p = vec3(vU + d.xy * t, t), wall = hall ? vec3(0.55, 0.07, 0.11) : pal(s * 0.618), c;
        if (t >= D - 1e-4) { c = wall; float paper = hall ? 0.0 : step(0.5, fract(p.x * 3.0)) * step(0.5, fract(s * 0.31)) * 0.08; c *= 1.0 - paper; if (p.y < lo + 1.0) c *= 0.72;
          vec2 f = p.xy - vec2((fract(s * 0.37) - 0.5) * X, 0.15); if (!hall && abs(f.x) < 0.3 && abs(f.y) < 0.22) c = abs(f.x) > 0.25 || abs(f.y) > 0.17 ? vec3(0.85, 0.62, 0.25) : mix(vec3(0.2, 0.42, 0.5), vec3(0.95, 0.6, 0.4), step(0.0, f.y + 0.05 * sin(f.x * 20.0)));
          float sh = X * (fract(s * 0.73) > 0.5 ? 0.62 : -0.62); if (!hall && abs(p.x - sh) < 0.4 && p.y < 0.55) { float r = fract((p.y - lo) * 2.6), b = h2(vec2(floor(p.x * 14.0), floor((p.y - lo) * 2.6) + floor(s))); c = r < 0.12 ? vec3(0.3, 0.15, 0.08) : r < 0.55 + 0.35 * b ? pal(b * 3.7) * 0.75 : vec3(0.22, 0.1, 0.06); } }
        else if (t == ty) c = d.y > 0.0 ? wall * 1.12 : vec3(0.42, 0.22, 0.12) * (0.8 + 0.2 * step(0.1, fract(p.x * 2.5)));
        else c = wall * 0.78;
        // its lamp
        vec3 L = hall ? vec3(0.0, 3.6, 3.2) : vec3(0.0, hi - 0.45, D * 0.5); float near = 1.0 / (1.0 + dot(p - L, p - L) * (hall ? 0.06 : 0.55)); c *= (hall ? 0.4 : 0.52) + (hall ? 1.5 : 1.25) * near * vec3(1.0, 0.86, 0.62);
        if (hall) { if (t >= D - 1e-4 && abs(p.y - 0.4) < 0.07) c = vec3(0.75, 0.5, 0.16); if (t >= D - 1e-4 && p.y < 0.33) c = vec3(0.12, 0.045, 0.03) * (0.8 + 0.4 * near); vec2 q = vU + d.xy * 3.2; vec2 b = vec2(fract(q.x * 1.1 + s) - 0.5, (q.y - 2.1 - 0.35 * cos((q.x + s) * 0.9)) * 0.9); if (3.2 < t) c += vec3(1.0, 0.72, 0.35) * (exp(-dot(b, b) * 60.0) * 1.6 + exp(-dot(b, b) * 9.0) * 0.35); }
        // who is in it, on a plane half way in
        float z = hall ? 1.6 : k > 1.5 ? 0.5 : D * 0.5; if (k > 1.5 && k < 2.5 && t >= D - 1e-4 && p.y < 0.5) c = mix(vec3(0.95, 0.9, 0.8), vec3(0.35, 0.6, 0.62), step(0.5, fract(floor(p.x * 5.0) * 0.5 + floor(p.y * 5.0) * 0.5))) * (0.5 + near); if (z < t) { vec2 q = vU + d.xy * z; float shade = 0.55 + 0.5 / (1.0 + dot(q - L.xy, q - L.xy));
          if (hall) { for (int i = 0; i < 3; i++) { float fi = float(i), u = fract(uTime * (0.014 + 0.004 * fi) + fract(s * 0.41 + fi * 0.37)), x = (u - 0.5) * 9.0 * (fi == 1.0 ? -1.0 : 1.0); vec4 m = man(q - vec2(x, lo + 1.05 + 0.03 * sin(uTime * 6.0 + fi)), pal(s + fi * 0.27) * 0.6, vec3(0.1, 0.06, 0.05), 0.0); c = mix(c, m.rgb * 0.75, m.a); } }
          else if (k > 1.5) { vec4 m = man(q - vec2(-0.3 + 0.03 * sin(uTime * 1.7), lo + 1.0), vec3(0.93, 0.92, 0.9), vec3(0.2, 0.1, 0.06), 1.0); c = mix(c, m.rgb * 0.82, m.a); float a = fract(uTime * 0.42), up = a < 0.62 ? 1.25 * (4.0 * (a / 0.62) * (1.0 - a / 0.62)) * 0.55 : 0.0, dip = a > 0.9 ? (a - 0.9) * 0.8 : 0.0; vec2 pan = q - vec2(0.2, lo + 1.12 - dip); if (abs(pan.y) < 0.025 && pan.x > -0.32 && pan.x < 0.2) c = vec3(0.08, 0.07, 0.09); if (abs(pan.y - 0.02) < 0.05 && abs(pan.x) < 0.2) c = vec3(0.1, 0.09, 0.11); float an = a < 0.62 ? a / 0.62 * 6.283 : 0.0; vec2 e = q - vec2(0.2, lo + 1.2 - dip + up); e = mat2(cos(an), sin(an), -sin(an), cos(an)) * e; if (length(e / vec2(0.17, 0.03)) < 1.0) c = vec3(0.98, 0.72, 0.3); }
          else { float go = fract(s * 0.53); if (go < 0.72) { float sp = 0.05 + 0.05 * go, u = uTime * sp + s, x = sin(u * 6.283 + sin(u * 3.0)) * (X - 0.3), still = step(0.5, fract(s * 0.19)); x = mix(x, (go - 0.36) * 1.4 + 0.05 * sin(uTime * 0.8 + s), still); vec4 m = man(q - vec2(x, lo + 0.98 + 0.015 * sin(uTime * 5.0 + s) * (1.0 - still)), pal(s * 1.7) * 0.8, go < 0.3 ? vec3(0.12, 0.07, 0.05) : go < 0.5 ? vec3(0.7, 0.42, 0.14) : vec3(0.35, 0.33, 0.33), 0.0); c = mix(c, m.rgb * shade, m.a); } } }
        if (!hall && L.z < t) { vec2 q = vU + d.xy * L.z - L.xy; float w = 0.17 - q.y * 0.55; if (abs(q.x) < w && abs(q.y) < 0.14) c = vec3(1.5, 1.12, 0.6); if (abs(q.x) < 0.012 && q.y > 0.0) c = vec3(0.15, 0.08, 0.06); }
        if (k > 0.5 && k < 1.5) { float fl = 0.6 + 0.4 * ns(vec2(uTime * 5.0, s)) + 0.25 * step(0.8, ns(vec2(uTime * 1.3, s + 4.0))); c = mix(c * 0.35, c * vec3(0.4, 0.75, 1.5), 0.75) * fl; }
        if (k > 1.5 && k < 2.5) c *= vec3(0.62, 0.6, 0.58);
        // the glass: the evening in it when seen from the side
        float fr = pow(1.0 - clamp(-normalize(vD).z, 0.0, 1.0), 3.0); vec3 out_ = pow(skyc(0.22), vec3(0.57)); float day = 1.0 - min(uLamp, 1.0);
        // (who lives there puts the light out some time in the night, each at his own hour, and on again before it gets light; by day the glass is mostly the sky)
        if (k < 0.5) { float h = uHour < 12.0 ? uHour + 24.0 : uHour, bed = 23.3 + 3.2 * fract(s * 0.29), up = 29.4 - 1.2 * fract(s * 0.47); if (fract(s * 0.83) < 0.62) c *= 1.0 - 0.9 * smoothstep(bed, bed + 0.03, h) * (1.0 - smoothstep(up, up + 0.03, h)); }
        if (!hall) c *= 1.0 - 0.45 * day;
        c = mix(c * 1.18, out_, hall ? fr * 0.18 : mix(fr * 0.4, 0.3 + 0.55 * fr, day));
        gl_FragColor = vec4(pow(max(c, 0.0), vec3(1.75)) * 1.15, 1.0);   // (the colours above are as one sees them)
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }` });
  const o = new THREE.Mesh(g, m); o.name = 'panes'; return o;
}
