// THE PIN (Akiman, 29 Dec: "the bob head with the question mark, and maybe like on the floor it's stuck on a little map or something, so it conveys that it goes on a map"): a great red map pin as tall as a person,
// a "?" on its head, bobbing, stuck into a paper map that lies on the floor where the guessing game begins (index.js BOX). No word needed. Its head turns to whoever looks (each page its own). Out in space it is a pin of stars (signs.js).
import * as THREE from 'three';
import { LIGHT } from '../shell.js';
import { BOX } from '../index.js';
const TURN = Math.atan2(-Math.cos(BOX.a), -Math.sin(BOX.a));   // (the map's south toward the Earth: who comes from the middle reads it the right way up)
export const PIN = { MAP: [1.4, 0.86], HEAD: 1.48, R: 0.27 };   // m: the map, how high the head's middle is, how big it is
const OUT = `
      #include <tonemapping_fragment>
      #include <colorspace_fragment>`;
const VS = 'centroid varying vec3 vL, vN; varying vec3 vO; varying vec2 vQ; uniform vec3 uO; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vL = w.xyz - uO; vN = mat3(modelMatrix) * normal; vO = position; vQ = uv; gl_Position = projectionMatrix * viewMatrix * w; }';
const mk = (lit, more, body) => new THREE.ShaderMaterial({ uniforms: { ...lit, ...more }, vertexShader: VS, fragmentShader: `centroid varying vec3 vL, vN; varying vec3 vO; varying vec2 vQ; ${LIGHT} ${body}` });
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; return [c.getContext('2d'), t]; };
// lit is shell.js `lit`; earth: the globe's own picture, which the map on the floor is printed from
export function pin(lit, earth) {
  const G = new THREE.Group(); G.name = 'the pin on its map'; G.position.set(BOX.x, 0, BOX.z); G.rotation.y = TURN;
  const [w, h] = PIN.MAP, bob = { value: 0 };
  // the map: paper, the world printed on it, creases, a dashed way that ends under the pin
  const map = new THREE.Mesh(new THREE.PlaneGeometry(w, h, 28, 18).rotateX(-Math.PI / 2), mk(lit, { uMap: earth.uMap, uBob: bob }, `uniform sampler2D uMap; uniform float uBob;
    void main() { vec2 q = vQ, m = (q - 0.5) * vec2(${w.toFixed(3)}, ${h.toFixed(3)}); vec2 in_ = (q - 0.5) * vec2(1.09, 1.14) + 0.5; vec3 c = vec3(0.86, 0.76, 0.54);
      if (in_.x > 0.0 && in_.x < 1.0 && in_.y > 0.0 && in_.y < 1.0) { vec3 t = texture2D(uMap, vec2(in_.x, mix(0.14, 0.93, in_.y))).rgb; float sea = smoothstep(0.004, 0.022, t.b - t.r * 1.15); vec3 land = mix(vec3(0.5, 0.62, 0.22), vec3(0.95, 0.68, 0.28), smoothstep(0.0, 0.1, t.r - t.g * 0.85)); land = mix(land, vec3(0.97), smoothstep(0.45, 0.7, min(t.r, t.b))); c = mix(land, vec3(0.22, 0.52, 0.74), sea);
        vec2 g = abs(fract(in_ * vec2(12.0, 7.0)) - 0.5); c = mix(c, vec3(0.22, 0.2, 0.2), 0.22 * max(smoothstep(0.485, 0.5, g.x), smoothstep(0.482, 0.5, g.y))); }
      vec2 e = abs(in_ - 0.5); float edge = max(e.x, e.y); c = mix(c, vec3(0.36, 0.14, 0.08), smoothstep(0.004, 0.0, abs(edge - 0.5)));
      { vec2 a = vec2(-0.52, 0.27), b = vec2(-0.2, -0.05), ab = -a; float u = clamp(dot(m - a, ab) / dot(ab, ab), 0.0, 1.0); vec2 p = a + ab * u + vec2(-ab.y, ab.x) * sin(u * 6.28) * 0.14; float d = length(m - p); c = mix(c, vec3(0.62, 0.03, 0.02), step(d, 0.011) * step(0.45, fract(u * 11.0)) * step(u, 0.93)); }
      c *= 1.0 + 0.07 * sign(sin(q.x * 9.42)) * sin(q.y * 6.28) - 0.22 * (smoothstep(0.006, 0.0, abs(fract(q.x * 3.0) - 0.5) / 3.0) + smoothstep(0.008, 0.0, abs(q.y - 0.5))) ;
      c *= 0.94 + 0.12 * ns(m * 60.0);
      float k = 1.0 - uBob * 3.0; c *= 1.0 - 0.45 * exp(-dot(m, m) / (0.035 * k * k)); c *= smoothstep(0.012, 0.034, length(m)) * 0.8 + 0.2;
      vec3 n = vec3(0.0, 1.0, 0.0); c *= light(vL, n) * 0.85 + vec3(0.2, 0.17, 0.14) * (1.0 - 0.8 * uDark); gl_FragColor = vec4(melt(vL, c), 1.0);${OUT} }`));
  map.position.y = 0.012; { const p = map.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / (w / 2), z = p.getZ(i) / (h / 2), k = Math.max(0, x * z - 0.55) / 0.45; p.setY(i, 0.05 * k * k + 0.004 * Math.sin(p.getX(i) * 9) * Math.sin(p.getZ(i) * 7)); } map.geometry.computeVertexNormals(); }   // (two corners curl up)
  // what bobs: the needle (its point stays under the paper), a collar, the head, the card with the number of places tied under it
  const up = new THREE.Group(), turn = new THREE.Group(); G.add(map, up);
  const shiny = (col, gloss, glyph) => mk(lit, { uCol: { value: new THREE.Color(col) }, uQ: { value: glyph || null } }, `uniform vec3 uCol; uniform sampler2D uQ;
    void main() { vec3 n = normalize(vN), e = normalize(cameraPosition - uO - vL), c = uCol; ${glyph ? `{ vec3 o = vO / ${PIN.R.toFixed(3)}; if (o.z > 0.25) { float a = texture2D(uQ, o.xy * 0.62 + 0.5).r; c = mix(c, vec3(0.97, 0.93, 0.84), a); } }` : ''}
      float dk = 1.0 - 0.6 * uDark; vec3 col = c * (light(vL, n) * 0.7 + (vec3(0.34, 0.3, 0.3) + 0.3 * max(0.0, dot(n, normalize(e + vec3(0.0, 0.9, 0.0))))) * dk);
      col += vec3(1.0, 0.92, 0.82) * pow(max(0.0, dot(reflect(-e, n), normalize(vec3(-0.3, 0.8, 0.45)))), 40.0) * ${gloss.toFixed(2)} * dk + vec3(1.0, 0.5, 0.35) * pow(1.0 - max(0.0, dot(n, e)), 3.0) * 0.22 * dk; gl_FragColor = vec4(melt(vL, col), 1.0);${OUT} }`);
  const [qx, qt] = canvas(256, 256); qx.fillStyle = '#000'; qx.fillRect(0, 0, 256, 256); qx.fillStyle = '#fff'; qx.font = '900 232px "Trebuchet MS", "Arial Black", sans-serif'; qx.textAlign = 'center'; qx.textBaseline = 'alphabetic'; { const T = qx.measureText('?'), a = T.actualBoundingBoxAscent || 170, d = T.actualBoundingBoxDescent || 0; qx.fillText('?', 128, 128 + (a - d) / 2); }
  const lathe = (pts) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 20);
  const needle = new THREE.Mesh(lathe([[0.001, -0.1], [0.016, 0.02], [0.03, 0.3], [0.036, 1.2]]), shiny(0x9aa0ac, 1.4));
  const collar = new THREE.Mesh(lathe([[0.036, 1.14], [0.1, 1.19], [0.12, 1.215], [0.085, 1.24], [0.07, 1.27]]), shiny(0x8e1210, 0.7));
  const head = new THREE.Mesh(new THREE.SphereGeometry(PIN.R, 36, 26), shiny(0xd8170f, 1.0, qt)); head.position.y = PIN.HEAD;
  const [nx, nt] = canvas(256, 180); const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.12), mk(lit, { uPic: { value: nt } }, `uniform sampler2D uPic; void main() { vec3 c = texture2D(uPic, vQ).rgb * (0.9 - 0.5 * uDark); gl_FragColor = vec4(melt(vL, c), 1.0);
      #include <colorspace_fragment>
    }`)); tag.material.side = THREE.DoubleSide; tag.position.set(0.14, 1.0, 0.05); tag.rotation.z = -0.14; tag.name = 'how many places';
  const tie = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.2, 5), shiny(0xc9983a, 0.5)); tie.position.set(0.07, 1.1, 0.035); tie.rotation.z = 0.8;
  turn.add(head, tag, tie); up.add(needle, collar, turn);
  G.traverse((o) => { if (o.isMesh) o.frustumCulled = false; });
  let was = -1, T = 0;
  return {
    G,
    // ex, ez: his eyes in the room's metres
    frame(dt, ex, ez) {
      T += dt; const y = 0.045 * Math.sin(T * 2.3); bob.value = y; up.position.y = y; up.rotation.set(0.03 * Math.sin(T * 1.15), 0, -0.07 + 0.025 * Math.sin(T * 1.6 + 1));
      const a = Math.atan2(ex - BOX.x, ez - BOX.z) - TURN, d = Math.atan2(Math.sin(a - turn.rotation.y), Math.cos(a - turn.rotation.y)); turn.rotation.y += d * Math.min(1, dt * 5); head.rotation.z = 0.06 * Math.sin(T * 2.3 - 0.9);
    },
    // the card: how many places a game will have (the wheel or Q while he looks at the pin)
    set(n) { if (n === was) return; was = n; nx.fillStyle = '#f2e6c8'; nx.fillRect(0, 0, 256, 180); nx.strokeStyle = '#a2413a'; nx.lineWidth = 9; nx.strokeRect(10, 10, 236, 160); nx.fillStyle = '#2a1c18'; nx.font = '900 130px "Trebuchet MS", sans-serif'; nx.textAlign = 'center'; nx.textBaseline = 'middle'; nx.fillText(String(n), 128, 98); nt.needsUpdate = true; },
  };
}
// out in space: the pin as a constellation
export const pinStars = () => {
  const S = [], L = [], c = Math.cos(TURN), s = Math.sin(TURN), at = (x, y, b, col) => S.push([x * c, y, -x * s, b, col]) - 1, GOLD = [1, 0.86, 0.62], WHITE = [0.86, 0.92, 1], n = 10, R = PIN.R + 0.03;
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; at(Math.cos(a) * R, PIN.HEAD + Math.sin(a) * R, 0.75, GOLD); L.push([i, (i + 1) % n]); }
  const low = at(0, PIN.HEAD - R, 0.5, WHITE), foot = at(0, 0.03, 0.9, WHITE); L.push([low, foot]);
  const q = [[-0.09, 0.07], [0, 0.14], [0.09, 0.07], [0, -0.01], [0, -0.07]].map(([x, y]) => at(x, PIN.HEAD + y, 0.55, WHITE)); for (let i = 1; i < q.length; i++) L.push([q[i - 1], q[i]]); at(0, PIN.HEAD - 0.14, 0.7, WHITE);
  return { x: BOX.x, y: 0, z: BOX.z, w: Math.hypot(BOX.x, BOX.z), stars: S, lines: L };
};
