// Signs and screens: real words, painted once into one picture, one mesh for all of them.
import * as THREE from 'three';
import { U } from './mat.js';
import { PARTS } from './pile.js';
import { rng } from './lib.js';

export function buildSigns(list) {
  if (typeof document === 'undefined' || !list.length) return null;
  const W = 2048, H = 2048, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  const pos = [], uv = [], am = [], col = [], idx = []; let px = 0, py = 0, row = 0, n = 0; const v = new THREE.Vector3();
  const cells = list.map((s) => ({ s, w: Math.min(1024, Math.round(s.w * 110)), h: Math.round(Math.min(1024, s.w * 110) * s.h / s.w) })).sort((a, b) => b.h - a.h);
  const seen = new Map();   // (a painting that hangs twice is painted once)
  for (const { s, w, h } of cells) {
    const key = s.o.kind === 'painting' ? 'p' + s.o.seed % 5 : null, was = key && seen.get(key); if (was) { put(s, ...was, w, h); continue; }
    if (px + w > W) { px = 0; py += row + 4; row = 0; }
    if (py + h > H) { console.warn('the signs picture is full', s.text); break; }
    paint(x, px, py, w, h, s);
    if (key) seen.set(key, [px, py]); put(s, px, py, w, h); px += w + 4; row = Math.max(row, h);
  }
  function put(s, px, py, w, h) {
    for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { v.set((a - 0.5) * s.w, (b - 0.5) * s.h, 0).applyMatrix4(s.m); pos.push(v.x, v.y, v.z); uv.push((px + a * w) / W, 1 - (py + (1 - b) * h) / H); am.push(s.o.glow === true ? 1 : +s.o.glow || 0, s.part); }
    idx.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4;
  }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aM', new THREE.Float32BufferAttribute(am, 2)); g.setIndex(idx); g.computeBoundingSphere();
  const m = new THREE.ShaderMaterial({
    uniforms: { uMap: { value: tex }, uHide: U.uHide, ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog) }, fog: true,
    vertexShader: `attribute vec2 aM; uniform float uHide[${PARTS}]; varying vec2 vU; varying float vG;
      #include <fog_pars_vertex>
      void main() { vU = uv; vG = aM.x; vec3 p = uHide[int(aM.y + 0.5)] > 0.5 ? vec3(0.0) : position; vec4 mvPosition = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform sampler2D uMap; varying vec2 vU; varying float vG;
      #include <common>
      #include <fog_pars_fragment>
      void main() { gl_FragColor = vec4(texture2D(uMap, vU).rgb * mix(0.55, 1.05, vG), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  return new THREE.Mesh(g, m);
}
function paint(x, px, py, w, h, { text, o }) {
  x.save(); x.beginPath(); x.rect(px, py, w, h); x.clip(); x.translate(px, py);
  if (o.kind === 'painting') { painting(x, w, h, o.seed % 5); x.restore(); return; }
  if (o.kind === 'heads') { // the photographer's board: a mammoth hunter and a mammoth, two holes for heads
    const E = (a, b, c, d, f) => { x.fillStyle = f; x.beginPath(); x.ellipse(a * w, b * h, c * w, d * h, 0, 0, 7); x.fill(); }; x.fillStyle = '#8ac8dc'; x.fillRect(0, 0, w, h); x.fillStyle = '#f0c878'; x.fillRect(0, h * 0.78, w, h); x.fillStyle = '#5a3444'; x.beginPath(); x.moveTo(w * 0.3, h * 0.78); x.lineTo(w * 0.46, h * 0.34); x.lineTo(w * 0.54, h * 0.34); x.lineTo(w * 0.72, h * 0.78); x.fill(); E(0.5, 0.34, 0.05, 0.02, '#ff7a2a'); E(0.86, 0.2, 0.07, 0.066, '#ffe48a'); E(0.29, 0.74, 0.2, 0.22, '#c8343c'); E(0.29, 0.6, 0.1, 0.05, '#e8e0d0');
    E(0.71, 0.76, 0.19, 0.2, '#6b4426'); for (let i = 0; i < 40; i++) E(0.55 + (i % 9) * 0.04, 0.62 + (i * 7 % 13) * 0.024, 0.012, 0.02, i % 2 ? '#8a5a34' : '#4a2c18'); x.strokeStyle = '#f8f0dc'; x.lineWidth = w * 0.03; x.lineCap = 'round'; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(w * (0.71 + s * 0.09), h * 0.56); x.quadraticCurveTo(w * (0.71 + s * 0.24), h * 0.66, w * (0.71 + s * 0.2), h * 0.42); x.stroke(); }
    for (const a of [0.29, 0.71]) { E(a, 0.45, 0.105, 0.125, '#f8f0dc'); E(a, 0.45, 0.088, 0.107, a < 0.5 ? '#e8b08a' : '#d89472'); }
    // (somebody is always standing behind it)
    { const P2 = (a, b) => [a * w, b * h], C = (c, k, f) => { x.strokeStyle = c; x.lineWidth = w * k; x.lineCap = 'round'; x.beginPath(); f(); x.stroke(); };
      for (const [a, wink] of [[0.29, 0], [0.71, 1]]) { E(a, 0.365, 0.07, 0.025, wink ? '#5a3a20' : '#2a1a14'); for (const s of [-1, 1]) { E(a + s * 0.055, 0.475, 0.02, 0.014, '#e8846a'); if (wink && s > 0) C('#2a1420', 0.008, () => { x.moveTo(...P2(a + 0.018, 0.435)); x.quadraticCurveTo(...P2(a + 0.036, 0.42), ...P2(a + 0.054, 0.437)); }); else { E(a + s * 0.034, 0.43, 0.02, 0.022, '#fffaf0'); E(a + s * 0.03, 0.434, 0.009, 0.011, '#1c1216'); } C('#2a1a14', 0.011, () => { x.moveTo(...P2(a + s * 0.018, 0.4 - s * wink * 0.006)); x.lineTo(...P2(a + s * 0.056, 0.395 + s * wink * 0.006)); }); }
        E(a, 0.463, 0.019, 0.017, '#e08a6a'); E(a, 0.505, 0.042, 0.021, '#5a1420'); E(a, 0.496, 0.036, 0.008, '#fffaf0'); if (!wink) { for (const s of [-1, 1]) C('#2a1a14', 0.016, () => { x.moveTo(...P2(a, 0.482)); x.quadraticCurveTo(...P2(a + s * 0.03, 0.478), ...P2(a + s * 0.058, 0.492)); }); } else E(a, 0.522, 0.018, 0.018, '#e06a7a'); } } x.fillStyle = '#c8242e'; x.fillRect(0, 0, w, h * 0.13); x.fillStyle = '#fff0c8'; x.font = `900 ${h * 0.1}px Georgia, serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, w / 2, h * 0.07); x.restore(); return; }
  if (o.kind === 'portrait') { portrait(x, w, h, o.seed); x.restore(); return; }
  if (o.kind === 'boat') {   // the bingo boat's board: a little boat and its name
    x.fillStyle = o.bg; x.fillRect(0, 0, w, h); x.strokeStyle = o.fg; x.lineWidth = h * 0.06; x.strokeRect(h * 0.08, h * 0.08, w - h * 0.16, h * 0.84); x.fillStyle = '#d3402f'; x.beginPath(); x.moveTo(h * 0.24, h * 0.56); x.lineTo(h * 0.98, h * 0.56); x.lineTo(h * 0.82, h * 0.78); x.lineTo(h * 0.38, h * 0.78); x.fill(); x.fillStyle = o.fg; x.beginPath(); x.moveTo(h * 0.58, h * 0.2); x.lineTo(h * 0.58, h * 0.52); x.lineTo(h * 0.9, h * 0.52); x.fill(); x.font = `700 ${h * 0.42}px "Trebuchet MS", sans-serif`; x.textBaseline = 'middle'; x.fillText(text, h * 1.12, h * 0.53, w - h * 1.3); x.restore(); return; }
  if (o.kind === 'odds') {
    const r = rng(o.seed * 17 + 3);
    x.fillStyle = ['#0c2a4a', '#0c3a2a', '#2a1440'][o.seed % 3]; x.fillRect(0, 0, w, h);
    x.fillStyle = '#ffd23f'; x.fillRect(0, 0, w, h * 0.17); x.fillStyle = '#10101c'; x.font = `900 ${h * 0.13}px "Trebuchet MS", sans-serif`; x.textBaseline = 'middle'; x.fillText(text, w * 0.05, h * 0.09);
    // who plays and what for: two teams (1 X 2, basketball without the X), or one runner a line. The odds have columns of their own at the right, the name gets what is left and is made narrower, never written over
    const race = /KONJI|PSI/.test(text), T = /KONJI/.test(text) ? ['Vihor', 'Grom', 'Bela Lola', 'Sultan', 'Munja', 'Dorat', 'Sivko', 'Zekan'] : race ? ['Žuća', 'Reks', 'Lola', 'Strela', 'Garov', 'Medo', 'Beli', 'Šarov'] : ['Zvezda', 'Borac', 'Sloga', 'Radnik', 'Polet', 'Mladost', 'Napredak', 'Jedinstvo', 'Sokol', 'Dunav', 'Morava', 'Tisa'];
    for (let i = T.length - 1; i > 0; i--) { const k = Math.floor(r() * (i + 1)); [T[i], T[k]] = [T[k], T[i]]; }
    const heads = race ? ['×'] : /KOŠARKA/.test(text) ? ['1', '2'] : ['1', 'X', '2'], fs = Math.min(h * 0.085, w * 0.075), font = (s) => `700 ${s}px "Trebuchet MS", sans-serif`; x.font = font(fs); const cw = x.measureText('10.00').width + w * 0.025, right = w * 0.97, room = right - cw * heads.length - w * 0.07;
    x.textAlign = 'right'; x.fillStyle = '#10101c'; x.font = font(fs * 1.05); heads.forEach((q, k) => x.fillText(q, right - cw * (heads.length - 1 - k) - cw * 0.3, h * 0.095));
    for (let i = 0; i < 5; i++) {
      const y = h * (0.26 + i * 0.155), name = race ? T[i] : T[i * 2] + ' - ' + T[i * 2 + 1]; x.fillStyle = i % 2 ? 'rgba(255,255,255,.08)' : 'rgba(0,0,0,.2)'; x.fillRect(0, y - h * 0.07, w, h * 0.14);
      x.textAlign = 'left'; x.fillStyle = '#e8f4ff'; x.font = font(fs); if (!race && x.measureText(name).width > room * 1.25) { x.font = font(fs * 0.78); x.fillText(T[i * 2], w * 0.04, y - h * 0.032, room); x.fillText(T[i * 2 + 1], w * 0.04, y + h * 0.036, room); } else x.fillText(name, w * 0.04, y, room);
      x.textAlign = 'right'; x.font = font(fs); x.fillStyle = '#8affb0'; heads.forEach((q, k) => x.fillText((1.2 + r() * 4).toFixed(2), right - cw * (heads.length - 1 - k), y));
    }
  } else {
    x.fillStyle = o.bg || '#221420'; x.fillRect(0, 0, w, h);
    x.strokeStyle = o.fg || '#ffe07a'; x.lineWidth = Math.max(3, h * 0.05); x.strokeRect(h * 0.08, h * 0.08, w - h * 0.16, h - h * 0.16);
    let fs = h * 0.66; const f = (s) => `700 ${s}px ${o.font || '"Trebuchet MS"'}, serif`; x.font = f(fs); const tw = x.measureText(text).width; if (tw > w * 0.86) fs *= w * 0.86 / tw; x.font = f(fs);
    x.fillStyle = o.fg || '#ffe07a'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, w / 2, h * 0.54);
  }
  x.restore();
}

// the hall's pictures: five views from round the bay, in thick paint
function painting(x, w, h, k) {
  const r = rng(k * 31 + 5), sky = [['#2a1c4a', '#c0506a', '#ffb060'], ['#101a3a', '#2c4a7a', '#8ab0c8'], ['#5a2440', '#d8603c', '#ffd07a'], ['#1c2c3c', '#4a7a80', '#e8d0a0'], ['#1a1030', '#4a2a6a', '#c06a8a']][k], g = x.createLinearGradient(0, 0, 0, h * 0.62); sky.forEach((c, i) => g.addColorStop(i / 2, c)); x.fillStyle = g; x.fillRect(0, 0, w, h);
  const dab = (n, X, Y, W, H, cols, l, t) => { for (let i = 0; i < n; i++) { x.strokeStyle = cols[Math.floor(r() * cols.length)]; x.globalAlpha = 0.25 + r() * 0.4; x.lineWidth = t * (0.5 + r()); const a = X + r() * W, b = Y + r() * H; x.beginPath(); x.moveTo(a, b); x.lineTo(a + l * (0.4 + r()), b + (r() - 0.5) * l * 0.12); x.stroke(); } x.globalAlpha = 1; };
  dab(70, -10, 0, w, h * 0.5, sky.concat('#fff0d0'), w * 0.14, h * 0.018);
  const hz = h * 0.6; x.fillStyle = ['#23486a', '#c4d8e4', '#27566a', '#1c4a58', '#241c48'][k]; x.fillRect(0, hz, w, h - hz); dab(80, -10, hz, w, h - hz, [['#ff9a60', '#3a6a8a', '#ffd090'], ['#ffffff', '#9ab8d0', '#d8ecf4'], ['#ffb060', '#2a7a80'], ['#e8d0a0', '#2a7a80'], ['#c06a8a', '#ffd090', '#3a2a6a']][k], w * 0.1, h * 0.014);
  const disc = (X, Y, R, c) => { x.fillStyle = c; x.beginPath(); x.arc(X, Y, R, 0, 7); x.fill(); };
  if (k === 0 || k === 2) { disc(w * 0.72, hz - h * 0.1, h * 0.1, '#ffe49a'); x.fillStyle = '#3a1c34'; x.beginPath(); x.moveTo(w * 0.16, hz + 4); x.lineTo(w * 0.36, h * 0.2); x.lineTo(w * 0.42, h * 0.2); x.lineTo(w * 0.64, hz + 4); x.fill(); x.strokeStyle = '#ff7a2a'; x.lineWidth = h * 0.02; x.beginPath(); x.moveTo(w * 0.39, h * 0.2); x.quadraticCurveTo(w * 0.43, h * 0.4, w * 0.38, hz); x.stroke(); dab(26, w * 0.32, h * 0.02, w * 0.12, h * 0.16, ['#6a4a5a', '#8a6070'], w * 0.08, h * 0.03); }
  if (k === 1) { x.fillStyle = '#6a3a22'; x.beginPath(); x.ellipse(w * 0.5, h * 0.44, w * 0.17, h * 0.2, 0, 0, 7); x.fill(); x.beginPath(); x.ellipse(w * 0.33, h * 0.36, w * 0.08, h * 0.14, 0, 0, 7); x.fill(); for (const q of [0.4, 0.47, 0.56, 0.62]) x.fillRect(w * q - w * 0.02, h * 0.5, w * 0.045, h * 0.28); x.strokeStyle = '#6a3a22'; x.lineWidth = h * 0.06; x.beginPath(); x.moveTo(w * 0.28, h * 0.4); x.quadraticCurveTo(w * 0.24, h * 0.6, w * 0.28, h * 0.74); x.stroke(); x.strokeStyle = '#f4ead0'; x.lineWidth = h * 0.03; x.beginPath(); x.moveTo(w * 0.31, h * 0.46); x.quadraticCurveTo(w * 0.2, h * 0.68, w * 0.14, h * 0.42); x.stroke(); dab(50, w * 0.3, h * 0.24, w * 0.34, h * 0.35, ['#8a4a2a', '#4a2614', '#a8683a'], w * 0.03, h * 0.02); }
  if (k === 3) { x.fillStyle = '#e8dcc0'; for (const [a, b, c] of [[0.42, 0.14, 0.24], [0.58, 0.2, 0.18]]) { x.beginPath(); x.moveTo(w * a, h * b); x.quadraticCurveTo(w * (a + c), h * 0.4, w * (a + 0.02), h * 0.56); x.fill(); } x.fillStyle = '#5a2c18'; x.beginPath(); x.moveTo(w * 0.26, h * 0.58); x.lineTo(w * 0.8, h * 0.58); x.lineTo(w * 0.72, h * 0.72); x.lineTo(w * 0.34, h * 0.72); x.fill(); x.strokeStyle = '#3a1c10'; x.lineWidth = h * 0.015; for (const a of [0.42, 0.58]) { x.beginPath(); x.moveTo(w * a, h * 0.1); x.lineTo(w * a, h * 0.6); x.stroke(); } }
  if (k === 4) { disc(w * 0.26, h * 0.2, h * 0.09, '#fff0c8'); x.fillStyle = '#a02034'; x.fillRect(w * 0.3, h * 0.34, w * 0.44, h * 0.26); x.fillStyle = '#e0a83a'; x.beginPath(); x.arc(w * 0.52, h * 0.34, h * 0.13, Math.PI, 0); x.fill(); x.fillStyle = '#ffd880'; for (let i = 0; i < 6; i++) x.fillRect(w * (0.335 + i * 0.066), h * 0.42, w * 0.03, h * 0.1); }
  const v = x.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, w * 0.68); v.addColorStop(0, 'rgba(20,8,6,0)'); v.addColorStop(1, 'rgba(20,8,6,.55)'); x.fillStyle = v; x.fillRect(0, 0, w, h);
}
// somebody who went broke, as the photographer by the door took him
function portrait(x, w, h, k) {
  const r = rng(k * 53 + 11), P = (L) => L[Math.floor(r() * L.length)], skin = P(['#f0c8a4', '#d9a07a', '#a86f4c', '#7b4a30', '#f4d4b8']), hair = P(['#2b1a12', '#c8a040', '#7a3b20', '#6a6a70', '#1a1418', '#d8d4cc']), E = (X, Y, a, b, c) => { x.fillStyle = c; x.beginPath(); x.ellipse(X * w, Y * h, a * w, b * h, 0, 0, 7); x.fill(); }, g = x.createLinearGradient(0, 0, 0, h), bg = P([['#8a9aa4', '#58646e'], ['#a89a80', '#6e6250'], ['#7a8a78', '#4a5a4c']]);
  g.addColorStop(0, bg[0]); g.addColorStop(1, bg[1]); x.fillStyle = g; x.fillRect(0, 0, w, h); const lady = r() < 0.45; if (lady) { E(0.5, 0.5, 0.27, 0.34, hair); } E(0.5, 1.08, 0.4, 0.32, P(['#4d6a8a', '#7a3f33', '#30343f', '#5a4a6a', '#3f5a48'])); x.fillStyle = '#f0ece0'; x.beginPath(); x.moveTo(w * 0.4, h * 0.78); x.lineTo(w * 0.6, h * 0.78); x.lineTo(w * 0.5, h * 0.95); x.fill();
  x.fillStyle = skin; x.fillRect(w * 0.43, h * 0.62, w * 0.14, h * 0.18); E(0.5, 0.46, 0.18, 0.235, skin); for (const s of [-1, 1]) E(0.5 + s * 0.18, 0.47, 0.03, 0.045, skin); if (!lady && r() < 0.3) { E(0.5, 0.25, 0.1, 0.03, hair); } else { x.fillStyle = hair; x.beginPath(); x.ellipse(w * 0.5, h * 0.36, w * 0.195, h * 0.17, 0, Math.PI, 0); x.quadraticCurveTo(w * (0.55 + r() * 0.1), h * 0.3, w * 0.305, h * 0.38); x.fill(); }
  for (const s of [-1, 1]) { E(0.5 + s * 0.075, 0.455, 0.034, 0.021, '#f8f4ee'); E(0.5 + s * 0.075, 0.462, 0.014, 0.018, '#241812'); x.strokeStyle = hair; x.lineWidth = h * 0.018; x.beginPath(); x.moveTo(w * (0.5 + s * 0.12), h * 0.425); x.lineTo(w * (0.5 + s * 0.045), h * 0.395); x.stroke(); }
  x.strokeStyle = 'rgba(90,40,30,.7)'; x.lineWidth = h * 0.014; x.beginPath(); x.moveTo(w * 0.5, h * 0.47); x.lineTo(w * 0.515, h * 0.535); x.lineTo(w * 0.49, h * 0.54); x.stroke(); x.strokeStyle = '#8a3a34'; x.lineWidth = h * 0.02; x.beginPath(); x.moveTo(w * 0.44, h * 0.615); x.quadraticCurveTo(w * 0.5, h * (0.57 + r() * 0.03), w * 0.56, h * 0.615); x.stroke(); if (!lady && r() < 0.5) for (const s of [-1, 1]) { x.strokeStyle = hair; x.lineWidth = h * 0.026; x.lineCap = 'round'; x.beginPath(); x.moveTo(w * 0.5, h * 0.565); x.quadraticCurveTo(w * (0.5 + s * 0.07), h * 0.555, w * (0.5 + s * 0.125), h * 0.625); x.stroke(); } if (r() < 0.3) { x.strokeStyle = '#2a2228'; x.lineWidth = h * 0.012; for (const s of [-1, 1]) { x.beginPath(); x.arc(w * (0.5 + s * 0.077), h * 0.458, w * 0.052, 0, 7); x.stroke(); } }
}
