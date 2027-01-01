// What is printed: one picture (atlas) for all numbers and signs; the 28 cards and 14 tickets in one draw (a small picture of data says what stands in every cell); the 61 balls in one; signs, sums and prizes in one; everything that only glows in one.
import * as THREE from 'three';
import { canvas, texOf, gloss } from '../roulette-kit/stuff.js';
import { SEATS, CARDS, GOLD } from './rules.js';
import { spot, CARD, TICKET } from './boat.js';
export const HUES = ['#e8323c', '#f39a1c', '#2fa84c', '#2a7fe0', '#a344d8'], hueOf = (n) => Math.floor((n - 1) / 12);          // 1-12, 13-24, 25-36, 37-48, 49-60: a column of the card and a colour of ball
const A = 2048, G = 128, STAR = 61, DICE = 62, BELL = 63, X0 = 64, D0 = 70;
export const GL = Object.assign(Object.fromEntries([...'0123456789'].map((c, i) => [c, D0 + i])), { '×': 80, '+': 81, '−': 82, '%': 83, '.': 86, star: STAR, dice: DICE, bell: BELL, line0: 84, line1: 85, ' ': 0 });
export const WIDE = { bingo: [0, 1024, 1024, 256], start: [1024, 1024, 512, 256], plate: [0, 1280, 512, 256], tax: [512, 1280, 512, 256], crown: [1024, 1280, 512, 256], blob: [1536, 1024, 256, 256], ring: [1792, 1024, 256, 256], again: [1536, 1280, 256, 256], arrow: [1792, 1280, 256, 256], twice: [0, 1536, 256, 256] };
const star = (x, X, Y, r, k = 0.46) => { x.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 - Math.PI / 2, q = i % 2 ? r * k : r; x.lineTo(X + Math.cos(a) * q, Y + Math.sin(a) * q); } x.closePath(); };
export function atlas(renderer, w) {
  const c = canvas(A, A), x = c.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle'; const at = (i) => [(i % 16 + 0.5) * G, (Math.floor(i / 16) + 0.5) * G], put = (i, s, px, wide = 118) => { const [X, Y] = at(i); x.font = `900 ${px}px "Trebuchet MS", "Arial Black", sans-serif`; x.fillStyle = '#fff'; x.fillText(s, X, Y + px * 0.05, wide); };
  for (let n = 1; n <= 60; n++) put(n, String(n), n < 10 ? 104 : 92); [...'0123456789×+−%.'].forEach((s) => put(GL[s], s, 122)); GOLD.forEach(([k], i) => put(X0 + i, '×' + k, k > 9 ? 60 : 78));
  { const [X, Y] = at(STAR); x.fillStyle = '#fff'; star(x, X, Y + 4, 58); x.fill(); } { const [X, Y] = at(DICE); x.fillStyle = '#fff'; x.beginPath(); x.roundRect(X - 48, Y - 48, 96, 96, 20); x.fill(); x.globalCompositeOperation = 'destination-out'; for (const [a, b] of [[-24, -24], [24, 24], [0, 0], [24, -24], [-24, 24]]) { x.beginPath(); x.arc(X + a, Y + b, 11, 0, 7); x.fill(); } x.globalCompositeOperation = 'source-over'; }
  { const [X, Y] = at(BELL); x.fillStyle = '#fff'; x.beginPath(); x.arc(X, Y - 6, 34, Math.PI, 0); x.lineTo(X + 46, Y + 34); x.lineTo(X - 46, Y + 34); x.fill(); x.beginPath(); x.arc(X, Y + 42, 11, 0, 7); x.fill(); }
  { x.save(); x.fillStyle = '#fff'; x.font = '900 84px "Trebuchet MS", sans-serif'; const [X, Y] = at(84); x.fillText(w(['LINIJA', 'LINE']), X + 64, Y + 4, 244); x.restore(); }
  const wide = (k, f) => { const [X, Y, W, H] = WIDE[k]; x.save(); x.beginPath(); x.rect(X, Y, W, H); x.clip(); x.translate(X, Y); f(W, H); x.restore(); };
  wide('bingo', (W, H) => { x.fillStyle = '#b8121f'; x.beginPath(); x.roundRect(8, 8, W - 16, H - 16, 60); x.fill(); x.lineWidth = 14; x.strokeStyle = '#ffcf4a'; x.stroke(); [...'BINGO'].forEach((s, i) => { const X = W * (0.14 + i * 0.18); x.fillStyle = HUES[i]; x.beginPath(); x.arc(X, H / 2, 84, 0, 7); x.fill(); x.lineWidth = 9; x.strokeStyle = '#fff6dc'; x.stroke(); x.fillStyle = '#fff'; x.beginPath(); x.arc(X, H / 2, 62, 0, 7); x.fill(); x.fillStyle = '#2a0c10'; x.font = '900 104px "Trebuchet MS", sans-serif'; x.fillText(s, X, H / 2 + 6); }); });
  const plate = (bg, rim, s, px, ink = '#fff') => (W, H) => { const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, bg[0]); g.addColorStop(1, bg[1]); x.fillStyle = g; x.beginPath(); x.roundRect(12, 12, W - 24, H - 24, 56); x.fill(); x.lineWidth = 14; x.strokeStyle = rim; x.stroke(); if (s) { x.fillStyle = ink; x.font = `900 ${px}px "Trebuchet MS", sans-serif`; x.fillText(s, W / 2, H / 2 + 6, W - 70); } };
  wide('start', plate(['#2fbf6a', '#127a40'], '#eafff0', w(['START', 'START']), 120)); wide('plate', plate(['#ffffff', '#c8c8d8'], '#ffffff', '', 0)); wide('tax', plate(['#3a2a40', '#140c1a'], '#ff5a4a', '', 0)); wide('crown', plate(['#ffe27a', '#f09a10'], '#fff8d8', '', 0));
  wide('blob', (W) => { const g = x.createRadialGradient(W / 2, W / 2, 2, W / 2, W / 2, W / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.18, 'rgba(255,255,255,.62)'); g.addColorStop(0.5, 'rgba(255,255,255,.16)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, W, W); });
  wide('ring', (W) => { x.strokeStyle = '#fff'; x.lineWidth = 16; x.beginPath(); x.arc(W / 2, W / 2, W * 0.4, 0, 7); x.stroke(); x.globalAlpha = 0.3; x.lineWidth = 36; x.beginPath(); x.arc(W / 2, W / 2, W * 0.4, 0, 7); x.stroke(); });
  wide('again', (W) => { x.fillStyle = '#d8a030'; x.beginPath(); x.arc(W / 2, W / 2, 118, 0, 7); x.fill(); x.fillStyle = '#ffe08a'; x.beginPath(); x.arc(W / 2, W / 2, 102, 0, 7); x.fill(); x.strokeStyle = '#8a2414'; x.lineWidth = 24; x.beginPath(); x.arc(W / 2, W / 2, 54, 0.6, 5.5); x.stroke(); x.fillStyle = '#8a2414'; x.beginPath(); x.moveTo(W / 2 + 84, W / 2 - 62); x.lineTo(W / 2 + 78, W / 2 + 8); x.lineTo(W / 2 + 16, W / 2 - 30); x.fill(); });
  wide('twice', (W) => { x.fillStyle = '#d8a030'; x.beginPath(); x.arc(W / 2, W / 2, 118, 0, 7); x.fill(); x.fillStyle = '#ffe08a'; x.beginPath(); x.arc(W / 2, W / 2, 102, 0, 7); x.fill(); x.fillStyle = '#8a2414'; x.font = '900 122px "Trebuchet MS", "Arial Black", sans-serif'; x.fillText('×2', W / 2, W / 2 + 6, 176); });
  const t = texOf(c, renderer); t.premultiplyAlpha = false; return t;
}
// ---- the cards. data(row): cells 0..24 { glyph, mark 0..1, glow: 0..1 near / 2 in a full line, kind: 0 number, 1 free, 2 + i golden (times GOLD[i]) }, head: up to 6 glyphs, live (somebody plays it), win, hover
const COLS = 40, ROWS = SEATS * (CARDS + 2);
export const rowOf = (seat, k) => (k < CARDS ? seat * CARDS + k : SEATS * CARDS + seat * 2 + (k - CARDS));       // k 4: the three-throw ticket, 5: the five-throw one
export function makeCards(map) {
  const P = [], U = [], R = [], I = []; let n = 0; for (let s = 0; s < SEATS; s++) for (let k = 0; k < CARDS + 2; k++) { const t = k >= CARDS, q = t ? TICKET : CARD, u = t ? TICKET.u[k - CARDS] : CARD.u[k], dv = q.h / 2 * 0.956, v = CARD.v; for (const [a, b] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { P.push(...spot(s, u + a * q.w / 2, v + (b ? -dv : dv), 0.0065)); U.push((a + 1) / 2, b); R.push(rowOf(s, k), t ? 1 : 0); } I.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('aRow', new THREE.Float32BufferAttribute(R, 2)); g.setIndex(I);
  const data = new Uint8Array(COLS * ROWS * 4), tex = new THREE.DataTexture(data, COLS, ROWS, THREE.RGBAFormat); tex.needsUpdate = true;
  const mat = new THREE.ShaderMaterial({ fog: true, side: THREE.DoubleSide, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uMap: { value: map }, uData: { value: tex }, uT: { value: 0 }, uHue: { value: HUES.map((h) => new THREE.Color(h).convertLinearToSRGB()) } },
    vertexShader: `attribute vec2 aRow; varying vec2 vU; flat varying vec2 vR;
      #include <fog_pars_vertex>
      void main() { vU = uv; vR = aRow; vec4 mvPosition = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `varying vec2 vU; flat varying vec2 vR; uniform sampler2D uMap; uniform highp sampler2D uData; uniform float uT; uniform vec3 uHue[5];
      #include <common>
      #include <fog_pars_fragment>
      vec4 cell(int i) { return texelFetch(uData, ivec2(i, int(vR.x + .5)), 0) * 255.; }
      float ink(float g, vec2 q, vec2 dx, vec2 dy, float k) { q = (q - .5) / k + .5; if (g < .5 || q.x < .02 || q.x > .98 || q.y < .02 || q.y > .98) return 0.; vec2 o = vec2(mod(g, 16.), floor(g / 16.)); return textureGrad(uMap, vec2((o.x + q.x) / 16., 1. - (o.y + 1. - q.y) / 16.), dx / 16. / k, dy / 16. / k).a; }
      float rr(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
      void main() {
        bool tick = vR.y > .5; vec2 asp = tick ? vec2(.17, .24) : vec2(.226, .272), p = (vU - .5) * asp; float px = fwidth(p.x) + fwidth(p.y), e = rr(p, asp * .5, .012); if (e > 0.) discard;
        vec4 L = cell(33); float live = L.r / 255., win = L.g / 255., hov = L.b / 255.; float n = tick ? 2. : 5., HD = tick ? .3 : .165; vec3 paper = tick ? vec3(1., .80, .30) : vec3(1., .95, .84), c = paper;
        vec3 frame = tick ? vec3(.62, .05, .30) : vec3(.70, .05, .09); frame = mix(frame, vec3(1., .72, .12), win * (.6 + .4 * sin(uT * 9.)));
        vec2 u = vec2(vU.x * 1.05 - .025, vU.y / (1. - HD) * 1.0); 
        if (vU.y > 1. - HD) { // the head: what a line is worth, or what it has won
          c = frame; vec2 h = vec2(vU.x, (vU.y - 1. + HD) / HD); float N = tick ? 3. : 6.; vec2 q = vec2(h.x * (N + .5) - .25, h.y), dx = dFdx(q), dy = dFdy(q); if (q.x > 0. && q.x < N) { int i = int(q.x); vec4 d = cell(25 + i); float a = ink(d.r, vec2(fract(q.x), q.y), dx, dy, tick ? .92 : d.r > 69.5 && d.r < 83.5 ? 1.32 : 1.); c = mix(c, win > .01 ? vec3(.35, .02, .02) : d.g > 1. ? vec3(1., .86, .32) : vec3(1., .97, .88), a); }
        } else {
          vec2 q = u * n, dx = dFdx(q), dy = dFdy(q); q = clamp(q, vec2(0.), vec2(n - .001)); ivec2 ij = ivec2(int(q.x), int(n) - 1 - int(q.y)); vec4 d = cell(ij.y * int(n) + ij.x); vec2 f = fract(q); float fw = max(fwidth(u.x * n), 1e-4), m = d.g / 255., kind = d.a; vec3 hue = tick ? vec3(.62, .05, .30) : uHue[ij.x];
          vec3 base = mix(paper, hue, tick ? .0 : (mod(float(ij.x + ij.y), 2.) < .5 ? .10 : .17)); if (kind > .5 && kind < 1.5) base = vec3(1., .60, .08); if (kind > 1.5) base = mix(vec3(1., .80, .16), vec3(1., .94, .55), smoothstep(.0, .9, f.y + .25 * sin(uT * 2. + f.x * 3.)));
          float near = d.b > 1. && d.b < 200. ? 1. : 0., line = d.b > 200. ? 1. : 0.; if (near > .5) base = mix(vec3(1., .96, .30), vec3(1., .62, .06), .5 + .5 * sin(uT * 7.)); 
          c = base; float r = length(f - .5), rad = .44 * (m < .8 ? m / .8 * 1.22 : 1.22 - (m - .8) * 1.1), st = m > .01 && kind < .5 || m > .01 && kind > 1.5 ? smoothstep(rad, rad - fw * 1.5, r) : 0.; vec3 inkc = line > .5 ? mix(vec3(.93, .10, .16), vec3(1., .45, .05), .5 + .5 * sin(uT * 8.)) : tick ? vec3(.62, .05, .30) : hue * .92; c = mix(c, inkc, st);
          vec3 num = mix(vec3(.10, .05, .07), vec3(1.), st); if (kind > .5 && kind < 1.5) { float a = ink(61., f, dx, dy, .4 + .56 * clamp(m * 1.1, 0., 1.)); c = mix(c, vec3(1., .98, .82), a); } else { bool gold = kind > 1.5; float a = ink(d.r, gold ? f + vec2(.06, -.13) : f, dx, dy, gold ? .72 : .96); c = mix(c, num, a); if (gold) { vec2 s = f - vec2(.17, -.30); float b = smoothstep(.02, .02 - fw, rr(f - vec2(.62, .19), vec2(.36, .17), .08)); c = mix(c, vec3(.72, .03, .10), b); c = mix(c, vec3(1., .95, .5), ink(62. + kind, (f - vec2(.62, .19)) * vec2(1.25, 1.25) + .5, dx * 1.25, dy * 1.25, .72)); } }
          vec2 g = min(f, 1. - f); float ln = 1. - smoothstep(.018, .018 + fw * 1.4, min(g.x, g.y)); c = mix(c, line > .5 ? vec3(1., .85, .25) : vec3(.45, .22, .16), ln * (line > .5 ? 1. : .55));
        }
        c = mix(c, frame, smoothstep(-.0052, -.0052 + px, e) * (vU.y > 1. - HD ? 0. : 1.)); c = mix(c * vec3(.52, .50, .56), c, max(live, max(hov, win))); c *= 1. + hov * .16;
        gl_FragColor = vec4(pow(c, vec3(2.2)) * 1.02, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }` });
  const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; const old = new Uint8Array(data.length); let dirty = true;
  return { mesh, set(row, col, r, gr, b, a) { const o = (row * COLS + col) * 4; if (data[o] === r && data[o + 1] === gr && data[o + 2] === b && data[o + 3] === a) return; data[o] = r; data[o + 1] = gr; data[o + 2] = b; data[o + 3] = a; dirty = true; }, frame(t) { mat.uniforms.uT.value = t; if (dirty) { tex.needsUpdate = true; dirty = false; } }, old, dispose() { mesh.removeFromParent(); g.dispose(); mat.dispose(); tex.dispose(); } };
}
// ---- the balls: { x, y, z, s, q } each; its number looks out of both its poles (+-z of its own)
export function makeBalls(map, renderer, n = 61) {
  const g = new THREE.SphereGeometry(1, 10, 7); g.deleteAttribute('uv'); const aN = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); g.setAttribute('aN', aN);
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.16, metalness: 0, envMap: gloss(renderer), envMapIntensity: 0.8 }); mat.onBeforeCompile = (s) => { s.uniforms.uMap2 = { value: map }; s.uniforms.uHue = { value: HUES.map((h) => new THREE.Color(h)) }; s.vertexShader = 'attribute float aN; varying vec3 vO; flat varying float vN;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vO = position; vN = aN;');
    s.fragmentShader = 'uniform sampler2D uMap2; uniform vec3 uHue[5]; varying vec3 vO; flat varying float vN;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec3 o = normalize(vO); float cap = length(o.xy), w = fwidth(cap) + 1e-3; diffuseColor.rgb = uHue[int((vN - .5) / 12.)]; float on = step(.5, vN); vec2 q = vec2(o.z > 0. ? o.x : -o.x, o.y) / 1.24 + .5; vec2 dx = dFdx(o.xy) / 1.24, dy = dFdy(o.xy) / 1.24;
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1., .97, .90), smoothstep(.70, .70 - w, cap) * on); vec2 c0 = vec2(mod(vN, 16.), floor(vN / 16.)); if (cap < .6) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.03, .015, .02), textureGrad(uMap2, vec2((c0.x + q.x) / 16., 1. - (c0.y + 1. - q.y) / 16.), dx / 16., dy / 16.).a * on);`).replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * .34;'); };
  mat.customProgramCacheKey = () => 'bingo-balls'; const mesh = new THREE.InstancedMesh(g, mat, n); mesh.frustumCulled = false; const M = new THREE.Matrix4(), P = new THREE.Vector3(), S = new THREE.Vector3(); let k = 0;
  return { mesh, begin() { k = 0; }, put(num, x, y, z, s, q) { mesh.setMatrixAt(k, M.compose(P.set(x, y, z), q, S.set(s, s, s))); if (aN.array[k] !== num) { aN.array[k] = num; aN.needsUpdate = true; } k++; }, end() { mesh.count = k; mesh.instanceMatrix.needsUpdate = true; }, dispose() { mesh.removeFromParent(); g.dispose(); mat.dispose(); mesh.dispose(); } };
}
// ---- pictures out of the atlas that hang in the air or on a board, and what only glows: put anew every picture
export function makePrints(map, n = 420, glow = false) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const aM = Array.from({ length: 3 }, () => new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4)), aR = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), aC = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); aM.forEach((a, i) => g.setAttribute('aM' + i, a)); g.setAttribute('aR', aR); g.setAttribute('aC', aC);
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: glow ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { uMap: { value: map } },
    vertexShader: `attribute vec4 aM0, aM1, aM2, aR, aC; varying vec2 vU; varying vec4 vC; void main() { vU = aR.xy + (position.xy + .5) * aR.zw; vC = aC; vec4 p = vec4(position, 1.), w = vec4(dot(aM0, p), dot(aM1, p), dot(aM2, p), 1.); gl_Position = projectionMatrix * modelViewMatrix * w; }`,
    fragmentShader: `uniform sampler2D uMap; varying vec2 vU; varying vec4 vC; void main() { vec4 t = texture2D(uMap, vU); gl_FragColor = vec4(t.rgb * vC.rgb, t.a * vC.a); if (gl_FragColor.a < .01) discard;
      ${glow ? '' : '#include <tonemapping_fragment>'}
      #include <colorspace_fragment>
    }` });
  const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = glow ? 6 : 7; let k = 0; const C = new THREE.Color();
  const cellRect = (i) => [(i % 16) / 16, 1 - (Math.floor(i / 16) + 1) / 16, 1 / 16, 1 / 16], wideRect = (r) => [r[0] / A, 1 - (r[1] + r[3]) / A, r[2] / A, r[3] / A], put = (m, r, c, a) => { if (k >= n) return; for (let i = 0; i < 3; i++) { const q = aM[i].array, o = k * 4; q[o] = m[i]; q[o + 1] = m[i + 4]; q[o + 2] = m[i + 8]; q[o + 3] = m[i + 12]; } aR.array.set(r, k * 4); C.set(c); aC.array.set([C.r, C.g, C.b, a], k * 4); k++; }, M = new THREE.Matrix4(), T = new THREE.Matrix4();
  const R = { mesh, begin() { k = 0; }, end() { g.instanceCount = k; mesh.visible = k > 0; for (const a of [...aM, aR, aC]) a.needsUpdate = true; },
    // m: where its middle is and how it stands (Matrix4); w, h metres
    pic(m, name, w, h, c = '#ffffff', a = 1) { put(M.copy(m).multiply(T.makeScale(w, h, 1)).elements, wideRect(WIDE[name]), c, a); },
    glyph(m, i, w, h, c = '#ffffff', a = 1) { put(M.copy(m).multiply(T.makeScale(w, h, 1)).elements, cellRect(i), c, a); },
    // a row of signs, its middle at m, each letter h high; shadow: a dark one behind it
    text(m, s, h, c = '#ffffff', a = 1, shadow = '#2a0c10') { const L = [...s], st = h * 0.6; for (const [o, col] of shadow ? [[h * 0.055, shadow], [0, c]] : [[0, c]]) L.forEach((q, i) => { M.copy(m).multiply(T.makeTranslation((i - (L.length - 1) / 2) * st + o * 0.7, -o, o ? -0.002 : 0.002)).multiply(T.makeScale(h, h, 1)); put(M.elements, cellRect(GL[q] ?? 0), col, a); }); },
    dispose() { mesh.removeFromParent(); g.dispose(); mat.dispose(); } }; return R;
}
