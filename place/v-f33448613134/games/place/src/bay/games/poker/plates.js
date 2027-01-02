// THE WORDS HE CAN PRESS at the poker table: wide plates that face him and say in plain words what a press does, each with its key on a small cap. One draw, one picture.
//   set(i, { text, key, kind, x, y, z, size, pulse }) | null     at(i) -> half of it that is really there, [across, up], m at his eyes (what the mouse may hit)
import * as THREE from 'three';
const CW = 512, CH = 128, COLS = 2;
// on: what one does next · n: the other ways · bad: it costs · all: all his chips · word: only says something, no press
const LOOK = { n: ['#2a1a14', '#ffeed2', '#8d6a3c'], on: ['#ffc35a', '#1c0f0a', '#fff0c4'], bad: ['#8a231d', '#ffe6d8', '#d2685a'], all: ['#d3201c', '#fff4dc', '#ffc845'], dim: ['#4b4038', '#e6d8c0', '#77685a'], word: ['rgba(20,10,8,.8)', '#ffeed2', null], good: ['#f6e7c4', '#8a231d', null] };
export class Plates {
  constructor(o, n = 8) {
    const rows = Math.ceil(n / COLS), c = this.c = document.createElement('canvas'); c.width = CW * COLS; c.height = CH * rows; this.x = c.getContext('2d'); this.map = new THREE.CanvasTexture(c); this.map.colorSpace = THREE.SRGBColorSpace; this.map.anisotropy = 4; this.n = n; this.T = Array(n).fill(null); this.W = Array(n).fill(0); this.S = Array(n).fill(0);
    const g = new THREE.PlaneGeometry(1, CH / CW), a = new THREE.InstancedBufferAttribute(Float32Array.from({ length: n }, (_, i) => i), 1); g.setAttribute('aFace', a); const m = new THREE.MeshBasicMaterial({ map: this.map, transparent: true, depthWrite: false, depthTest: false, toneMapped: false });
    m.onBeforeCompile = (s) => { s.vertexShader = 'attribute float aFace;\n' + s.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>\nvMapUv = vec2((mod(aFace, ${COLS}.0) + uv.x) / ${COLS}.0, 1.0 - (floor(aFace / ${COLS}.0) + 1.0 - uv.y) / ${rows}.0);`).replace('#include <project_vertex>', 'vec4 mvPosition = modelViewMatrix * vec4(instanceMatrix[3].xyz, 1.0); float grow = instanceMatrix[0][0] * clamp(-mvPosition.z / 1.6, 0.75, 3.0); mvPosition.xy += position.xy * grow; gl_Position = projectionMatrix * mvPosition;'); };
    m.customProgramCacheKey = () => 'plates' + rows; this.mesh = new THREE.InstancedMesh(g, m, n); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; o.add(this.mesh); this.M = new THREE.Matrix4(); for (let i = 0; i < n; i++) this.set(i, null);
  }
  set(i, p) {
    const s = this.S[i] = p ? p.size : 0; this.M.makeScale(s, s, s).setPosition(p ? p.x : 0, p ? p.y : 0, p ? p.z : 0); this.mesh.setMatrixAt(i, this.M); this.mesh.instanceMatrix.needsUpdate = true; if (!p) return; const kind = p.kind || 'n', id = `${p.text}|${p.key || ''}|${kind}|${p.hot ? 1 : 0}`; if (this.T[i] === id) return; this.T[i] = id;
    const x = this.x, X = (i % COLS) * CW, Y = Math.floor(i / COLS) * CH, [bg, ink, rim] = LOOK[kind], F = '"Trebuchet MS", "Segoe UI", sans-serif'; x.clearRect(X, Y, CW, CH); x.textBaseline = 'middle'; x.textAlign = 'left'; const big = '900 72px ' + F, small = '800 36px ' + F;
    x.font = small; const kw = p.key ? Math.max(46, x.measureText(p.key).width + 24) : 0; x.font = big; const room = CW - 52 - (kw ? kw + 18 : 0), full = x.measureText(p.text).width, font = full > room ? `900 ${Math.max(46, Math.floor(72 * room / full))}px ${F}` : big; x.font = font; const tw = Math.min(room, x.measureText(p.text).width), w = tw + 48 + (kw ? kw + 18 : 0), l = X + (CW - w) / 2; this.W[i] = w / CW;
    x.fillStyle = bg; x.beginPath(); x.roundRect(l, Y + 9, w, CH - 18, kind === 'word' || kind === 'good' ? 30 : 24); x.fill(); if (rim) { x.lineWidth = p.hot ? 9 : 5; x.strokeStyle = p.hot ? '#fffbe8' : rim; x.beginPath(); x.roundRect(l + 4, Y + 13, w - 8, CH - 26, 20); x.stroke(); }
    x.fillStyle = ink; x.font = font; x.fillText(p.text, l + 24, Y + CH / 2 + 4, room); if (kw) { const k = l + 24 + tw + 18; x.globalAlpha = 0.85; x.lineWidth = 3.5; x.strokeStyle = ink; x.beginPath(); x.roundRect(k, Y + CH / 2 - 24, kw, 50, 11); x.stroke(); x.font = small; x.textAlign = 'center'; x.fillText(p.key, k + kw / 2, Y + CH / 2 + 3); x.globalAlpha = 1; } this.map.needsUpdate = true;
  }
  at(i) { return [this.S[i] * this.W[i] / 2, this.S[i] * (CH - 18) / CW / 2]; }
  dispose() { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.map.dispose(); this.mesh.dispose(); }
}
