// The stadium's dressing: LED boards round the pitch and on the upper tiers' fronts (scrolling ads for
// sponsors that do not exist, and a hype line on big moments), banners hung on the lower tiers, and
// flags waving in the crowd (harder the louder it gets). All built once.

import * as THREE from 'three';
import { Mesher, lambert, canvasTex, rng } from './gfx.js';
import { P, CLUBS, STANDS, rowAt, aisleAt, mergeGeos } from './stadium-bowl.js';

const PI = Math.PI, TAU = PI * 2;
const ADS = [
  { t: 'BUREK BANKA', bg: '#f4f0e0', fg: '#b8261c', s: 'KREDIT ZA DORUČAK' },
  { t: 'ĆEVAP TELEKOM', bg: '#14306a', fg: '#ffd23a', s: '10 U LEPINJI' },
  { t: 'RAKIJA AIRLINES', bg: '#2a7a3a', fg: '#ffffff', s: 'LETITE BEZ AVIONA' },
  { t: 'SEMENKE+', bg: '#1a1a1a', fg: '#f0c020', s: 'LJUSKE NA POD' },
  { t: 'PAPUČE PREMIUM', bg: '#8a2a8a', fg: '#ffffff', s: 'ZA DOMAĆE UTAKMICE' },
  { t: 'KOMŠIJA OSIGURANJE', bg: '#e86a1a', fg: '#1a1a1a', s: 'ON JE VIDEO SVE' },
  { t: 'TURBO KAJMAK', bg: '#f4f4f4', fg: '#1a4ac8', s: '0-100 ZA 3 SEC' },
  { t: 'KAFANA MAU', bg: '#6a1a1a', fg: '#f4d090', s: 'OTVORENO DO JUTRA' },
];
const BANNERS = [
  { t: 'SEDMICA NIJE ZLOČIN', bg: '#f4f6fa', fg: '#173d80' },
  { t: 'DEDA, PROBUDI SE!', bg: '#2f74d6', fg: '#ffffff' },
  { t: 'KARO GDE SI?', bg: '#1a1a1a', fg: '#ff4040' },
  { t: 'MAU MAU ILI SMRT', bg: '#173d80', fg: '#ffd040' },
  { t: 'BEZ KARA NEMA HLEBA', bg: '#f0c020', fg: '#1a1a1a' },
  { t: 'PROFA BROJI SVE', bg: '#ffffff', fg: '#c02020' },
  { t: 'VUCI! VUCI! VUCI!', bg: '#c02020', fg: '#ffffff' },
  { t: 'NARANDŽASTI DO GROBA', bg: '#f07a1a', fg: '#1b1b1f' },
];

function fitText(x, txt, cx, cy, size, maxW, color, weight = 900) {
  let s = size; x.font = `${weight} ${s}px "Arial Black", Impact, system-ui, sans-serif`;
  const w = x.measureText(txt).width; if (w > maxW) { s = Math.floor(s * maxW / w); x.font = `${weight} ${s}px "Arial Black", Impact, system-ui, sans-serif`; }
  x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, cx, cy);
}

export function buildBoards(root) {
  const R = rng(4242);
  // ---------------------------------------------------------------- the LED boards
  const AW = 512, AH = 64;
  const adsTex = canvasTex(AW * ADS.length, AH, (x) => {
    ADS.forEach((a, i) => {
      const x0 = i * AW;
      x.fillStyle = a.bg; x.fillRect(x0, 0, AW, AH);
      x.fillStyle = a.fg; x.globalAlpha = 0.18; x.fillRect(x0, AH - 10, AW, 10); x.globalAlpha = 1;
      fitText(x, a.t, x0 + AW / 2, AH * 0.42, 38, AW - 40, a.fg);
      fitText(x, a.s, x0 + AW / 2, AH * 0.84, 11, AW - 60, a.fg, 700);
      x.fillStyle = 'rgba(0,0,0,0.5)'; x.fillRect(x0 + AW - 3, 0, 3, AH);
    });
  });
  adsTex.wrapS = THREE.RepeatWrapping; adsTex.anisotropy = 8;
  const hype = { canvas: document.createElement('canvas'), text: '' };
  hype.canvas.width = 2048; hype.canvas.height = 64;
  const hypeTex = new THREE.CanvasTexture(hype.canvas); hypeTex.colorSpace = THREE.SRGBColorSpace; hypeTex.wrapS = THREE.RepeatWrapping; hypeTex.anisotropy = 8;
  const boardMat = new THREE.MeshBasicMaterial({ map: adsTex, toneMapped: false });
  const ribbonMat = new THREE.MeshBasicMaterial({ map: adsTex, toneMapped: false });
  const frame = new Mesher();
  const faces = [], ribbons = [];
  const boardH = 0.95;
  // one board run: from (x0,z0) to (x1,z1), its face toward the pitch
  const run = (x0, z0, x1, z1, y0, h, mat, list) => {
    const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz), yaw = Math.atan2(dx, dz) - PI / 2;
    const nx = -dz / len, nz = dx / len; // left normal
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    // face toward the middle
    const toMid = -(cx * nx + cz * nz) > 0 ? 1 : -1;
    frame.box(len, h + 0.1, 0.25, { x: cx - nx * toMid * 0.14, y: y0 + h / 2, z: cz - nz * toMid * 0.14, ry: Math.atan2(-dz, dx), color: 0x15161a, grad: 0.1 });
    const g = new THREE.PlaneGeometry(len, h);
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * (len / 9.5));
    const o = new THREE.Object3D();
    o.position.set(cx, y0 + h / 2, cz);
    o.lookAt(cx + nx * toMid, y0 + h / 2, cz + nz * toMid); o.updateMatrix();
    list.push({ geo: g, m: o.matrix.clone() });
  };
  const bx = P.W + P.board, bz = P.L + P.board;
  // the far and near runs (with a gap behind each goal for the photographers), and the sides
  for (const s of [-1, 1]) {
    run(-bx + 2, s * bz, -6, s * bz, 0.05, boardH, boardMat, faces); run(6, s * bz, bx - 2, s * bz, 0.05, boardH, boardMat, faces);
    run(s * bx, -bz + 2, s * bx, -12, 0.05, boardH, boardMat, faces); run(s * bx, 12, s * bx, bz - 2, 0.05, boardH, boardMat, faces);
  }
  // the ribbons on the upper tiers' fronts
  for (const st of STANDS) {
    const b = rowAt(st, 'up', 0).b - 0.55 * P.up.d - 0.32, half = st.half + 1;
    const a0 = st.toLocal(-half, b, 0), a1 = st.toLocal(half, b, 0);
    if (st.id === 'far') { run(a0[0], a0[2], -23, a0[2], P.up.y0 - 2.4, 1.3, ribbonMat, ribbons); run(23, a0[2], a1[0], a1[2], P.up.y0 - 2.4, 1.3, ribbonMat, ribbons); }
    else run(a0[0], a0[2], a1[0], a1[2], P.up.y0 - 2.4, 1.3, ribbonMat, ribbons);
  }
  // the board frames are merged once (the faces above carry the light); all the faces are two meshes
  root.add(new THREE.Mesh(frame.build(), lambert()));
  root.add(new THREE.Mesh(mergeGeos(faces), boardMat));
  root.add(new THREE.Mesh(mergeGeos(ribbons), ribbonMat));

  // ---------------------------------------------------------------- banners on the lower tiers' front walls
  const BW = 1024, BH = 128;
  const banTex = canvasTex(BW, BH * BANNERS.length, (x) => {
    BANNERS.forEach((b, i) => {
      const y0 = i * BH; x.fillStyle = b.bg; x.fillRect(0, y0, BW, BH);
      x.strokeStyle = b.fg; x.lineWidth = 8; x.strokeRect(10, y0 + 10, BW - 20, BH - 20);
      // hand-painted wobble: the letters a little uneven
      x.save(); x.translate(BW / 2, y0 + BH / 2); x.rotate((R() - 0.5) * 0.03); fitText(x, b.t, 0, 2, 74, BW - 80, b.fg); x.restore();
    });
  });
  banTex.anisotropy = 8;
  const banM = { pos: [], uv: [], idx: [], n: 0 };
  const banner = (st, a, w, h, row, idx) => {
    const lb = st.line + P.low.front - 0.27, y0 = 0.35;
    const corners = [[a - w / 2, y0], [a + w / 2, y0], [a + w / 2, y0 + h], [a - w / 2, y0 + h]];
    corners.forEach(([aa, yy]) => { const p = st.toLocal(aa, lb, yy); banM.pos.push(p[0], p[1], p[2]); });
    const v0 = 1 - (idx + 1) / BANNERS.length, v1 = 1 - idx / BANNERS.length;
    banM.uv.push(0, v0, 1, v0, 1, v1, 0, v1);
    const n = banM.n; banM.idx.push(n, n + 1, n + 2, n, n + 2, n + 3, n, n + 2, n + 1, n, n + 3, n + 2); banM.n += 4;
  };
  // far end: three; the sides' far halves: two each; near end: the away fans' one
  const far = STANDS[0], near = STANDS[1], left = STANDS[2], right = STANDS[3];
  banner(far, -20, 10, 1.25, 0, 0); banner(far, 0, 11, 1.3, 0, 3); banner(far, 20, 10, 1.25, 0, 6);
  banner(left, 30, 9, 1.15, 0, 1); banner(right, 30, 9, 1.15, 0, 2);
  banner(left, -26, 8, 1.1, 0, 4); banner(right, -26, 8, 1.1, 0, 5);
  banner(near, 0, 12, 1.3, 0, 7);
  const bg = new THREE.BufferGeometry();
  bg.setAttribute('position', new THREE.Float32BufferAttribute(banM.pos, 3)); bg.setAttribute('uv', new THREE.Float32BufferAttribute(banM.uv, 2)); bg.setIndex(banM.idx); bg.computeVertexNormals();
  const banners = new THREE.Mesh(bg, new THREE.MeshLambertMaterial({ map: banTex, side: THREE.DoubleSide }));
  root.add(banners);

  // ---------------------------------------------------------------- flags in the crowd (instanced, waving in the shader)
  const fg = new THREE.InstancedBufferGeometry();
  {
    const pos = [], uv = [], part = [], idx = []; let n = 0;
    const cols = 8, rows = 4, W = 1.9, H = 1.25, pole = 2.9;
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) { pos.push((i / cols) * W, pole - (j / rows) * H, 0); uv.push(i / cols, 1 - j / rows); part.push(1); }
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const a = j * (cols + 1) + i, b = a + 1, c = a + cols + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    n = (cols + 1) * (rows + 1);
    // the pole: a thin box
    const pb = new THREE.BoxGeometry(0.06, pole, 0.06); pb.translate(0, pole / 2, 0);
    const pa = pb.attributes.position; for (let i = 0; i < pa.count; i++) { pos.push(pa.getX(i), pa.getY(i), pa.getZ(i)); uv.push(0, 0); part.push(0); }
    for (let i = 0; i < pb.index.count; i++) idx.push(pb.index.getX(i) + n);
    fg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); fg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); fg.setAttribute('aPart', new THREE.Float32BufferAttribute(part, 1));
    fg.setIndex(idx);
  }
  const flags = [];
  for (const st of STANDS) {
    const count = st.id === 'far' ? 26 : st.id === 'near' ? 14 : 12;
    for (let k = 0; k < count; k++) {
      const tier = R() < 0.7 ? 'low' : 'up', r = Math.floor(R() * (tier === 'low' ? P.low.rows : P.up.rows));
      let a = (R() * 2 - 1) * (st.half - 2); if (aisleAt(st, tier, a)) a += 1.2;
      if (st.id === 'far' && tier === 'up' && Math.abs(a) < 23) continue;
      const { b, h } = rowAt(st, tier, r), [x, y, z] = st.toLocal(a, b, h + 0.9);
      const club = st.id === 'near' ? CLUBS.away : st.id === 'far' ? CLUBS.home : (R() < 0.6 ? CLUBS.home : CLUBS.away);
      flags.push({ x, y, z, yaw: R() * TAU, c1: club.a, c2: club.b, ph: R() * TAU, kind: Math.floor(R() * 3) });
    }
  }
  const N = flags.length, iP = new Float32Array(N * 4), iC1 = new Float32Array(N * 3), iC2 = new Float32Array(N * 4);
  const C = new THREE.Color();
  flags.forEach((f, i) => { iP.set([f.x, f.y, f.z, f.yaw], i * 4); C.set(f.c1); iC1.set([C.r, C.g, C.b], i * 3); C.set(f.c2); iC2.set([C.r, C.g, C.b, f.ph + f.kind * 10], i * 4); });
  fg.setAttribute('iP', new THREE.InstancedBufferAttribute(iP, 4)); fg.setAttribute('iC1', new THREE.InstancedBufferAttribute(iC1, 3)); fg.setAttribute('iC2', new THREE.InstancedBufferAttribute(iC2, 4));
  fg.instanceCount = N; fg.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 200);
  const flagU = { uTime: { value: 0 }, uEx: { value: 0.15 }, uLight: { value: 0.8 } };
  const flagMat = new THREE.ShaderMaterial({
    uniforms: flagU, side: THREE.DoubleSide,
    vertexShader: `
      attribute float aPart; attribute vec4 iP; attribute vec3 iC1; attribute vec4 iC2;
      uniform float uTime; uniform float uEx; varying vec3 vC; varying float vSh;
      void main(){
        vec3 p = position; float ph = mod(iC2.w, 10.), kind = floor(iC2.w / 10.);
        float sp = 2.5 + uEx * 6.;
        // the pole sways in the hands, the cloth ripples (more as it gets louder)
        float swayA = sin(uTime * sp * 0.5 + ph) * (0.25 + uEx * 0.6);
        float u = p.x / 1.9;
        if (aPart > 0.5) { p.z += sin(u * 6. - uTime * sp + ph) * 0.22 * u * (0.5 + uEx); p.y -= u * u * 0.35 * (1. - uEx * 0.6); }
        float c = cos(swayA), s = sin(swayA);
        p = vec3(p.x * c - p.y * s, p.x * s + p.y * c, p.z);
        float cy = cos(iP.w + uTime * 0.2 * uEx), sy = sin(iP.w + uTime * 0.2 * uEx);
        p = vec3(p.x * cy + p.z * sy, p.y, -p.x * sy + p.z * cy);
        // stripes: two colours (kind 0 halves, 1 three bands, 2 a band through the middle)
        float v = uv.y, band = kind < 0.5 ? step(0.5, u) : kind < 1.5 ? step(0.33, v) * step(v, 0.66) : step(0.4, v) * step(v, 0.6);
        vC = aPart < 0.5 ? vec3(0.55) : mix(iC1, iC2.rgb, band);
        vSh = aPart > 0.5 ? 0.75 + 0.25 * sin(u * 6. - uTime * sp + ph) : 0.8;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p + iP.xyz, 1.);
      }`,
    fragmentShader: `uniform float uLight; varying vec3 vC; varying float vSh; void main(){ gl_FragColor = vec4(vC * vSh * uLight, 1.);
      #include <colorspace_fragment>
    }`,
  });
  const flagMesh = new THREE.Mesh(fg, flagMat); root.add(flagMesh);

  // ---------------------------------------------------------------- the hype line
  function setHype(text, color = '#ffd23a', bg = '#140a2a') {
    if (text === hype.text) return;
    hype.text = text;
    if (!text) { boardMat.map = adsTex; ribbonMat.map = adsTex; boardMat.needsUpdate = ribbonMat.needsUpdate = true; return; }
    const x = hype.canvas.getContext('2d'), w = hype.canvas.width, h = hype.canvas.height;
    x.fillStyle = bg; x.fillRect(0, 0, w, h);
    x.font = '900 44px "Arial Black", Impact, system-ui, sans-serif'; x.textBaseline = 'middle'; x.textAlign = 'left';
    const tw = x.measureText(text + '   ').width; let px = 0, k = 0;
    while (px < w) { x.fillStyle = k++ % 2 ? '#ffffff' : color; x.fillText(text, px, h / 2 + 2); px += tw; }
    hypeTex.needsUpdate = true;
    boardMat.map = hypeTex; ribbonMat.map = hypeTex; boardMat.needsUpdate = ribbonMat.needsUpdate = true;
  }
  let scroll = 0;
  return {
    setHype,
    update(dt, ex, t) {
      scroll += dt * (0.05 + ex * 0.25);
      const m = boardMat.map; m.offset.x = (hype.text ? -scroll * 3 : scroll * 0.35) % 1;
      // the boards breathe a little; on a hype line they flash
      const b = hype.text ? 0.75 + 0.25 * (Math.sin(t * 9) > 0 ? 1 : 0.55) : 0.62 + 0.06 * Math.sin(t * 0.7);
      boardMat.color.setScalar(b); ribbonMat.color.setScalar(b * 0.92);
      flagU.uTime.value = t; flagU.uEx.value = ex;
    },
  };
}
