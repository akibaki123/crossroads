// The stadium's dressing: LED boards round the pitch and on the upper tiers' fronts (scrolling ads for
// sponsors that do not exist, and a hype line on big moments), banners hung on the lower tiers, and
// flags waving in the crowd (harder the louder it gets). All built once.

import * as THREE from 'three';
import { Mesher, lambert, canvasTex, rng } from './gfx.js';
import { P, CLUBS, STANDS, rowAt, upRows, aisleAt, mergeGeos } from './stadium-bowl.js';

const PI = Math.PI, TAU = PI * 2;
const ADS = [
  { t: 'BUREK BANKA', bg: '#f4f0e0', fg: '#b8261c', s: 'KREDIT ZA DORUČAK' },
  { t: 'PROMAJA KLIME', bg: '#0f7fb0', fg: '#ffffff', s: 'UBIJA OD 1974' },
  { t: 'ĆEVAP TELEKOM', bg: '#14306a', fg: '#ffd23a', s: '10 U LEPINJI' },
  { t: 'BABA OSIGURANJE', bg: '#d64a8a', fg: '#fff4c8', s: 'JESI LI JEO?' },
  { t: 'RAKIJA AIRLINES', bg: '#2a7a3a', fg: '#ffffff', s: 'LETITE BEZ AVIONA' },
  { t: 'SEMENKE+', bg: '#1a1a1a', fg: '#f0c020', s: 'LJUSKE NA POD' },
  { t: 'PAPUČE PREMIUM', bg: '#8a2a8a', fg: '#ffffff', s: 'ZA DOMAĆE UTAKMICE' },
  { t: 'KOMŠIJA OSIGURANJE', bg: '#e86a1a', fg: '#1a1a1a', s: 'ON JE VIDEO SVE' },
  { t: 'TURBO KAJMAK', bg: '#f4f4f4', fg: '#1a4ac8', s: '0-100 ZA 3 SEC' },
  { t: 'KAFANA MAU', bg: '#6a1a1a', fg: '#f4d090', s: 'OTVORENO DO JUTRA' },
  { t: 'MAJSTOR SUTRA d.o.o.', bg: '#ffd21e', fg: '#141414', s: 'DOLAZIMO U PONEDELJAK' },
  { t: 'AJVAR OIL', bg: '#c2350e', fg: '#ffffff', s: 'PUN REZERVOAR ZIMNICE' },
];
const BANNERS = [
  { t: 'SEDMICA NIJE ZLOČIN', bg: '#f4f6fa', fg: '#173d80' },
  { t: 'DEDA, PROBUDI SE!', bg: '#2f74d6', fg: '#ffffff' },
  { t: 'KARO GDE SI?', bg: '#1a1a1a', fg: '#ff4040' },
  { t: 'MAU MAU ILI SMRT', bg: '#173d80', fg: '#ffd040' },
  { t: 'BEZ KARA NEMA HLEBA', bg: '#f0c020', fg: '#1a1a1a' },
  { t: 'PROFA BROJI SVE', bg: '#ffffff', fg: '#c02020' },
  { t: 'VUCI! VUCI! VUCI!', bg: '#c02020', fg: '#ffffff' },
  { t: 'DERBI JADNIKA', bg: '#d02030', fg: '#ffffff' },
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
  const faceMesh = new THREE.Mesh(mergeGeos(faces), boardMat), frameMesh = new THREE.Mesh(frame.build(), lambert()); root.add(frameMesh, faceMesh);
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
    { const m = st.id === 'left' || st.id === 'right' ? 1 : 0; banM.uv.push(m, v0, 1 - m, v0, 1 - m, v1, m, v1); }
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

  // ---------------------------------------------------------------- flags: cloth on a pole, swung by somebody (one instanced draw)
  // four designs: halves, three bands, a band through the middle, and the suits: hearts for the red end, spades for the black one
  const fg = new THREE.InstancedBufferGeometry();
  {
    const pos = [], uv = [], part = [], idx = [], cols = 10, rows = 4, W = 2.0, H = 1.3, pole = 2.9;
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) { pos.push((i / cols) * W, pole - 0.05 - (j / rows) * H, 0); uv.push(i / cols, 1 - j / rows); part.push(1); }
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const a = j * (cols + 1) + i, b = a + 1, c = a + cols + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    const n = (cols + 1) * (rows + 1), pb = new THREE.CylinderGeometry(0.03, 0.04, pole, 4, 1, true); pb.translate(0, pole / 2, 0);
    const pa = pb.attributes.position; for (let i = 0; i < pa.count; i++) { pos.push(pa.getX(i), pa.getY(i), pa.getZ(i)); uv.push(0, 0); part.push(0); } for (let i = 0; i < pb.index.count; i++) idx.push(pb.index.getX(i) + n);
    fg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); fg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); fg.setAttribute('aPart', new THREE.Float32BufferAttribute(part, 1)); fg.setIndex(idx);
  }
  const flags = [];
  for (const st of STANDS) {
    const count = st.id === 'far' ? 22 : st.id === 'near' ? 8 : 16;
    for (let k = 0; k < count; k++) {
      const big = k < 4, tier = big || R() < 0.7 ? 'low' : 'up', r = big ? 1 + (k % 3) : Math.floor(R() * (tier === 'low' ? (st.id === 'far' ? 7 : P.low.rows) : upRows(st)));
      let a = (R() * 2 - 1) * (st.half - 2); if (st.id === 'far') a = Math.sign(a) * (big ? 26.5 + R() * 4.5 : 8 + (Math.abs(a) / st.half) * 24); else if (big) a = (st.id === 'left' ? -1 : 1) * (14 + k * 8);        // (the big ones where they cover no letters and no goal, in the far half of the sides)
      if (aisleAt(st, tier, a)) a += 1.2; if (st.id === 'far' && tier === 'up' && Math.abs(a) < 23) a = Math.sign(a) * (24 + R() * 7);
      const { b, h } = rowAt(st, tier, r), [x, y, z] = st.toLocal(a, b, h + 0.9), club = st.id === 'near' ? CLUBS.away : st.id === 'far' ? CLUBS.home : (st.id === 'right') === (R() < 0.75) ? CLUBS.away : CLUBS.home;
      flags.push({ x, y, z, yaw: Math.atan2(-x, -z) + (R() - 0.5) * 1.1, c1: club.a, c2: club.b, ph: R() * TAU, kind: big ? 3 : Math.floor(R() * 4), s: big ? (st.id === 'far' ? 1.9 : 2.1) + R() * 0.6 : 0.9 + R() * 0.35, suit: club === CLUBS.home ? 1 : 0 });
    }
  }
  // and a row of them on the rim of the open end, against the sky
  for (let k = 0; k < 9; k++) { const a = -32 + k * 8, top = rowAt(STANDS[0], 'up', upRows('far') - 1); if (Math.abs(a) < 14) continue; flags.push({ x: a, y: top.h + 1.4, z: -(top.b + 0.8), yaw: 0.25, c1: k % 2 ? CLUBS.away.a : CLUBS.home.a, c2: CLUBS.home.b, ph: k * 0.7, kind: k % 3, s: 0.95, suit: k % 2 ? 0 : 1, still: 1 }); }
  const N = flags.length, iP = new Float32Array(N * 4), iC1 = new Float32Array(N * 3), iC2 = new Float32Array(N * 4), iE = new Float32Array(N * 4), C = new THREE.Color();
  flags.forEach((f, i) => { iP.set([f.x, f.y, f.z, f.yaw], i * 4); C.set(f.c1); iC1.set([C.r, C.g, C.b], i * 3); C.set(f.c2); iC2.set([C.r, C.g, C.b, f.ph], i * 4); iE.set([f.kind, f.s, f.suit, f.still ? 1 : 0], i * 4); });
  for (const [k, a, n] of [['iP', iP, 4], ['iC1', iC1, 3], ['iC2', iC2, 4], ['iE', iE, 4]]) fg.setAttribute(k, new THREE.InstancedBufferAttribute(a, n));
  fg.instanceCount = N; fg.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 200);
  const flagU = { uTime: { value: 0 }, uEx: { value: 0.15 }, uLight: { value: 0.72 } };
  const flagMat = new THREE.ShaderMaterial({
    uniforms: flagU, side: THREE.DoubleSide,
    vertexShader: `
      attribute float aPart; attribute vec4 iP; attribute vec3 iC1; attribute vec4 iC2; attribute vec4 iE;
      uniform float uTime; uniform float uEx; flat varying vec3 vA; flat varying vec3 vB; flat varying vec4 vE; varying vec2 vUv; varying float vSh; flat varying float vPart;
      void main(){
        vec3 p = position; float ph = iC2.w, slow = 1. / sqrt(iE.y), sp = (2.6 + uEx * 5.) * slow, u = p.x / 2.0, v = uv.y, t = uTime * sp + ph;
        // he swings it in a lying eight; the cloth trails behind the pole and snaps at the end
        float sw = (1. - iE.w) * (0.35 + uEx * 0.65), rl = sin(t * 0.55) * sw, yw = sin(t * 0.275 + 0.7) * sw * 0.9 + iE.w * 0.2 * sin(uTime * 0.4);
        float w1 = u * 7.0 - t * 1.6 + v * 1.1, w2 = u * 13.0 - t * 2.7 - v * 2.0, am = u * (0.24 + 0.1 * uEx), sl = 0.;
        if (aPart > 0.5) { p.z += sin(w1) * am + sin(w2) * am * 0.28; sl = cos(w1) * 0.75 + cos(w2) * 0.4; p.x *= 1. - 0.09 * am * 4.; p.y -= u * u * 0.34 * (1. - uEx * 0.5) + u * 0.12 * sin(w1 * 0.5); p.x -= u * u * abs(rl) * 0.2; }
        p *= iE.y; float c = cos(rl), s = sin(rl); p = vec3(p.x * c - p.y * s, p.x * s + p.y * c, p.z); float a = iP.w + yw; c = cos(a); s = sin(a); p = vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c);
        vA = iC1; vB = iC2.rgb; vE = iE; vUv = uv; vPart = aPart; vSh = aPart > 0.5 ? 0.80 + 0.26 * sl : 0.8;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p + iP.xyz, 1.);
      }`,
    fragmentShader: `uniform float uLight; flat varying vec3 vA; flat varying vec3 vB; flat varying vec4 vE; varying vec2 vUv; varying float vSh; flat varying float vPart;
      float d2(vec2 v){ return dot(v, v); }
      float heart(vec2 p){ p.x = abs(p.x); if (p.y + p.x > 1.) return length(p - vec2(0.25, 0.75)) - 0.3536; return sqrt(min(d2(p - vec2(0., 1.)), d2(p - 0.5 * max(p.x + p.y, 0.)))) * sign(p.x - p.y); }
      void main(){ vec3 c = vec3(0.5);
        if (vPart > 0.5) { float k = vE.x, u = vUv.x, v = vUv.y; float b = k < 0.5 ? step(0.5, v) : k < 1.5 ? step(0.34, v) * step(v, 0.66) : k < 2.5 ? step(0.5, fract(u * 3.)) : 0.; c = mix(vA, vB, b);
          if (k > 2.5) { vec2 q = (vUv - 0.5) * vec2(2.0, 1.3) * 1.12; float d; if (vE.z > 0.5) { q.y += 0.54; d = heart(q); } else { float st = max(abs(q.x) - 0.05 - 0.16 * clamp(-q.y - 0.3, 0., 1.), abs(q.y + 0.32) - 0.22); q.y = -q.y + 0.42; d = min(heart(q * 1.08), st); } c = mix(vA, vB, 1. - step(0.0, d)); if (abs(vUv.x - 0.5) > 0.47 || abs(vUv.y - 0.5) > 0.455) c = vB; } }
        gl_FragColor = vec4(c * vSh * uLight, 1.);
        #include <colorspace_fragment>
      }`,
  });
  const flagMesh = new THREE.Mesh(fg, flagMat); flagMesh.name = 'flags'; root.add(flagMesh);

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
    boards: [frameMesh, faceMesh],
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
