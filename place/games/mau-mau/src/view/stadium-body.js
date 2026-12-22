// The footballers' bodies (the looks round, 22 Dec): one modelled figure (a shirt that hangs, shorts that flare, calves, boots, a face painted on by
// the shader so it can shout, sulk and sleep), drawn for everybody on the pitch in ONE instanced draw. Each of them has thirteen bones
// (stadium-moves.js fk), handed to the shader in a small float texture, so an elbow or a knee is one bent surface and any pose is possible.
//
//   const B = buildBodies(n, towers, fog, low)  -> { mesh, uniforms, dress(i, look), place(i, x, y, z, yaw, size, pose), face(i, ...), flush(), setLow(q) }
//
// It is its own small shader and not the kit's Lambert (mats.js): the kit's light is the table's lamp, a few metres wide; out here the light is four towers.

import * as THREE from 'three';
import { canvasTex } from './gfx.js';
import { FALL, FALL_GLSL } from './stadium-light.js';
import { fk, NB, J } from './stadium-moves.js';

const PI = Math.PI, TAU = PI * 2;
// what a part is made of
const SL = { shirt: 0, sleeve: 1, shorts: 2, sock: 3, skin: 4, head: 5, hair: 6, boot: 7, hand: 8, hawk: 9, tail: 10, card: 11, trim: 12, fan: 13, flag: 14, sole: 15 };

function figure(low) {
  const pos = [], nor = [], info = [], bone = [], idx = []; let n = 0;
  const seg = (hi, lo) => (low ? lo : hi);
  // a finished piece: its own smooth normals, turned to face outward
  const put = (P, F, slot, w, ao, cen) => {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P.flat(), 3)); g.setIndex(F.flat()); g.computeVertexNormals();
    const na = g.attributes.normal; let s = 0;
    for (let i = 0; i < P.length; i++) { const c = cen(P[i]); s += na.getX(i) * (P[i][0] - c[0]) + na.getY(i) * (P[i][1] - c[1]) + na.getZ(i) * (P[i][2] - c[2]); }
    const f = s < 0 ? -1 : 1;
    P.forEach((p, i) => { pos.push(...p); nor.push(na.getX(i) * f, na.getY(i) * f, na.getZ(i) * f); const b = w(p); bone.push(b[0], b[1], b[2]); info.push(typeof slot === 'function' ? slot(p) : slot, ao(p)); });
    for (const t of F) idx.push(...(f < 0 ? [t[0] + n, t[2] + n, t[1] + n] : [t[0] + n, t[1] + n, t[2] + n]));
    n += P.length; g.dispose();
  };
  const one = (b) => () => [b, b, 0];
  const blend = (a, b, y0, y1) => (p) => { const t = Math.max(0, Math.min(1, (y0 - p[1]) / (y0 - y1))); return [a, b, t * t * (3 - 2 * t)]; };   // bone a above y0, b below y1
  // rings [y, rx, rz, cx, cz] along y
  const loft = (rings, sg, slot, w, ao = () => 1, cap = 0) => {
    const P = [], F = [];
    for (const [y, rx, rz, cx = 0, cz = 0] of rings) for (let k = 0; k < sg; k++) { const a = (k / sg) * TAU; P.push([cx + Math.cos(a) * rx, y, cz + Math.sin(a) * rz]); }
    for (let r = 0; r < rings.length - 1; r++) for (let k = 0; k < sg; k++) { const a = r * sg + k, b = r * sg + (k + 1) % sg, c = a + sg, d = b + sg; F.push([a, c, b], [b, c, d]); }
    for (const e of [cap & 1 ? 0 : -1, cap & 2 ? rings.length - 1 : -1]) if (e >= 0) { const r = rings[e], c = P.length; P.push([r[3] || 0, r[0], r[4] || 0]); for (let k = 0; k < sg; k++) { const a = e * sg + k, b = e * sg + (k + 1) % sg; F.push(e ? [a, c, b] : [a, b, c]); } }
    const mid = rings[Math.floor(rings.length / 2)];
    put(P, F, slot, w, ao, (p) => { let best = mid, bd = 9; for (const r of rings) { const d = Math.abs(r[0] - p[1]); if (d < bd) { bd = d; best = r; } } return [best[3] || 0, p[1], best[4] || 0]; });
  };
  const ball = (cx, cy, cz, rx, ry, rz, ws, hs, slot, w, ao = () => 1, f = null) => {
    const g = new THREE.SphereGeometry(1, ws, hs), P = [], F = [], pa = g.attributes.position, map = new Map(), id = [];
    for (let i = 0; i < pa.count; i++) { const v = [pa.getX(i), pa.getY(i), pa.getZ(i)], k = v.map((q) => Math.round(q * 1e4)).join(); if (!map.has(k)) { map.set(k, P.length); let q = v; if (f) q = f(q); P.push([cx + q[0] * rx, cy + q[1] * ry, cz + q[2] * rz]); } id.push(map.get(k)); }
    const ix = g.index; for (let i = 0; i < ix.count; i += 3) { const t = [id[ix.getX(i)], id[ix.getX(i + 1)], id[ix.getX(i + 2)]]; if (t[0] !== t[1] && t[1] !== t[2] && t[0] !== t[2]) F.push(t); }
    put(P, F, slot, w, ao, () => [cx, cy, cz]); g.dispose();
  };
  const box = (w, h, d, cx, cy, cz, slot, b, rz = 0) => { const g = new THREE.BoxGeometry(w, h, d); g.rotateZ(rz); g.translate(cx, cy, cz); const pa = g.attributes.position, na = g.attributes.normal; for (let i = 0; i < pa.count; i++) { pos.push(pa.getX(i), pa.getY(i), pa.getZ(i)); nor.push(na.getX(i), na.getY(i), na.getZ(i)); bone.push(b, b, 0); info.push(slot, 1); } for (let i = 0; i < g.index.count; i++) idx.push(g.index.getX(i) + n); n += pa.count; g.dispose(); };

  const S = seg(14, 8), T = seg(9, 6);
  // the shirt: hangs loose at the hem, over the shorts, filled out at the chest
  loft([[0.85, 0.150, 0.110], [0.835, 0.206, 0.158], [0.90, 0.202, 0.152], [1.0, 0.186, 0.138], [1.12, 0.196, 0.144, 0, 0.004], [1.25, 0.224, 0.154, 0, 0.004], [1.345, 0.238, 0.148], [1.41, 0.215, 0.128, 0, -0.006], [1.455, 0.142, 0.1, 0, -0.008], [1.478, 0.088, 0.082, 0, -0.004], [1.475, 0.07, 0.066, 0, 0]], S, (p) => (p[1] > 1.468 ? SL.trim : SL.shirt), blend(1, 0, 1.2, 0.96), (p) => (p[1] < 0.86 ? 0.55 : p[1] > 1.45 ? 0.8 : 0.82 + 0.18 * Math.min(1, Math.abs(p[1] - 0.88) * 6)));
  loft([[0.78, 0.1, 0.09], [0.82, 0.175, 0.13], [0.92, 0.182, 0.13], [1.0, 0.165, 0.118]], seg(12, 8), SL.shorts, one(0), () => 0.75, 1);
  // neck, head (a jaw, not an egg), nose, ears
  loft([[1.42, 0.07, 0.066], [1.5, 0.058, 0.06, 0, 0.004], [1.58, 0.064, 0.066, 0, 0.012]], seg(8, 6), SL.skin, blend(2, 1, 1.56, 1.44), () => 0.72);
  ball(0, 1.72, 0.01, 0.176, 0.208, 0.186, seg(18, 10), seg(14, 8), SL.head, one(2), (p) => (p[1] < 1.6 ? 0.8 : 1), ([x, y, z]) => { const j = Math.max(0, -y); return [x * (1 - 0.2 * j * j), y * (y < 0 ? 0.94 : 1), z * (1 - 0.1 * j) + (z > 0 ? 0.05 * j : 0)]; });
  ball(0, 1.695, 0.196, 0.032, 0.036, 0.042, seg(8, 6), seg(6, 4), SL.head, one(2));
  for (const s of [-1, 1]) ball(s * 0.176, 1.71, 0.0, 0.022, 0.045, 0.034, 6, seg(6, 4), SL.skin, one(2), () => 0.88);
  // hair: a cap with a fringe line (its size is the hairstyle: iInfo.z), a mohawk, a ponytail
  { const g = seg(16, 10); ball(0, 1.735, -0.008, 0.188, 0.21, 0.197, g, seg(10, 7), SL.hair, one(2), () => 1, ([x, y, z]) => { const cut = 0.32 + z * 0.62; const yy = Math.max(y, -0.55 + (z > -0.1 ? 0.75 : 0)); return y < cut && z > 0.05 ? [x * 0.9, Math.max(y, 0.2) * 0.9, z * 0.8] : [x, yy, z]; }); }
  for (let k = 0; k < 6; k++) { const a = -0.5 + k * 0.42; box(0.045, 0.13, 0.085, 0, 1.735 + Math.cos(a) * 0.225, -Math.sin(a) * 0.215 + 0.02, SL.hawk, 2); }
  ball(0, 1.80, -0.215, 0.06, 0.06, 0.06, 7, 5, SL.tail, one(2)); ball(0, 1.68, -0.25, 0.042, 0.13, 0.042, 6, 5, SL.tail, one(2));
  for (let i = 0; i < 2; i++) {
    const s = i ? -1 : 1, bA = 3 + i * 2, bT = 7 + i * 3;
    // the sleeve starts inside the shirt and flares at its hem
    loft([[1.468, 0.03, 0.03, s * 0.2], [1.455, 0.066, 0.066, s * 0.208], [1.41, 0.086, 0.088, s * 0.228], [1.33, 0.084, 0.088, s * 0.243], [1.25, 0.082, 0.087, s * 0.252], [1.195, 0.088, 0.093, s * 0.256], [1.2, 0.055, 0.055, s * 0.256]], T, (p) => (p[1] < 1.222 ? SL.trim : SL.sleeve), blend(1, bA, 1.5, 1.38), (p) => (p[1] < 1.198 ? 0.55 : 0.95), 2);
    loft([[1.24, 0.05, 0.052, s * 0.254], [1.17, 0.05, 0.053, s * 0.258], [1.115, 0.044, 0.046, s * 0.262], [1.05, 0.049, 0.049, s * 0.264], [0.96, 0.042, 0.04, s * 0.266], [0.905, 0.03, 0.032, s * 0.267]], seg(8, 6), SL.skin, blend(bA, bA + 1, 1.17, 1.06), () => 0.95);
    ball(s * 0.268, 0.855, 0.008, 0.034, 0.058, 0.044, seg(8, 6), seg(6, 5), SL.hand, one(bA + 1)); ball(s * 0.25, 0.872, 0.045, 0.017, 0.032, 0.018, 5, 4, SL.hand, one(bA + 1));
    // shorts: a wide leg with an open hem
    loft([[1.0, 0.075, 0.1, s * 0.075], [0.92, 0.105, 0.122, s * 0.086], [0.82, 0.112, 0.134, s * 0.1], [0.69, 0.126, 0.15, s * 0.107], [0.635, 0.132, 0.156, s * 0.11], [0.64, 0.092, 0.1, s * 0.106]], seg(10, 7), SL.shorts, blend(0, bT, 1.0, 0.86), (p) => (p[1] < 0.638 ? 0.5 : p[1] > 0.85 ? 0.85 : 1));
    // thigh, knee, and the calf in its sock
    loft([[0.78, 0.086, 0.094, s * 0.1], [0.66, 0.083, 0.09, s * 0.102], [0.57, 0.067, 0.072, s * 0.104], [0.51, 0.064, 0.069, s * 0.105, 0.006], [0.455, 0.06, 0.062, s * 0.105], [0.4, 0.062, 0.064, s * 0.105, -0.006]], seg(9, 6), SL.skin, blend(bT, bT + 1, 0.575, 0.445), (p) => (p[1] > 0.6 ? 0.72 : 1));
    loft([[0.415, 0.058, 0.06, s * 0.105, -0.004], [0.438, 0.073, 0.076, s * 0.105, -0.006], [0.40, 0.074, 0.078, s * 0.105, -0.008], [0.33, 0.076, 0.085, s * 0.106, -0.016], [0.24, 0.064, 0.07, s * 0.106, -0.01], [0.15, 0.047, 0.051, s * 0.105, -0.002], [0.085, 0.048, 0.055, s * 0.105, 0.004]], seg(9, 6), SL.sock, blend(bT + 1, bT + 2, 0.14, 0.07), () => 1);
    ball(s * 0.107, 0.06, 0.045, 0.056, 0.055, 0.142, seg(9, 6), seg(7, 5), (p) => (p[1] < 0.026 ? SL.sole : SL.boot), one(bT + 2), () => 1, ([x, y, z]) => [x * (z > 0 ? 1 : 0.85), Math.max(y, -0.62) * (z > 0.2 ? 1 - (z - 0.2) * 0.45 : 1), z]);
  }
  // what a hand may hold: the referee's card, a hand of mau mau (three fanned cards), the linesman's flag
  box(0.15, 0.21, 0.012, -0.268, 0.74, 0.03, SL.card, 6);
  for (let k = -1; k <= 1; k++) box(0.085, 0.125, 0.008, 0.262 - k * 0.05, 0.79 - Math.abs(k) * 0.012, 0.075 + k * 0.012, SL.fan, 4, k * 0.35);
  box(0.02, 0.62, 0.02, -0.268, 0.62, 0.03, SL.sole, 6); box(0.012, 0.3, 0.36, -0.268, 0.46, 0.21, SL.flag, 6);
  const G = new THREE.InstancedBufferGeometry();
  G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  G.setAttribute('aInfo', new THREE.Float32BufferAttribute(info, 2)); G.setAttribute('aBone', new THREE.Float32BufferAttribute(bone, 3)); G.setIndex(idx);
  return G;
}

const VERT = /* glsl */`
  precision highp sampler2D;
  attribute vec2 aInfo; attribute vec3 aBone; attribute float iId;
  attribute vec3 iShirt; attribute vec3 iShirt2; attribute vec3 iShorts; attribute vec3 iSocks; attribute vec3 iSkin; attribute vec3 iHair;
  attribute vec4 iInfo;    // number on the back, the shirt's pattern, hairstyle (0 bald, 1 short, 2 mohawk, 3 ponytail, 4 a bush), beard (0 none, 1 stubble, 2 moustache, 3 beard)
  attribute vec4 iShape;   // belly, head, keeper's gloves, boots' tone
  attribute vec4 iFace;    // mouth open, smile (-1..1), brows (-1 sad .. 1 cross), eyes shut 0..1
  attribute vec4 iProp;    // shirt over the head, card (1 yellow, 2 red), a hand of cards, flag
  uniform sampler2D uBones; uniform vec4 uTow[4];
  varying vec3 vP; varying vec3 vN; varying vec3 vW; varying float vAO; varying float vFog;
  flat varying float vSlot; flat varying vec3 vC; flat varying vec3 vC2; flat varying vec3 vSkin; flat varying vec3 vHair; flat varying vec4 vInfo; flat varying vec4 vFace; flat varying vec2 vProp; varying vec3 vFall;
  ${FALL_GLSL}
  mat4 bone(float b){ int x = int(b) * 3, y = int(iId); vec4 a = texelFetch(uBones, ivec2(x, y), 0), c = texelFetch(uBones, ivec2(x + 1, y), 0), d = texelFetch(uBones, ivec2(x + 2, y), 0); return mat4(a.x, c.x, d.x, 0., a.y, c.y, d.y, 0., a.z, c.z, d.z, 0., a.w, c.w, d.w, 1.); }
  void main(){
    vec3 p = position, n = normal; float s = aInfo.x; vP = p; vSlot = s; vAO = aInfo.y;
    // his own shape: a belly, a big head, a keeper's gloves, a bush of hair
    if (s < 0.5) { float b = iShape.x * exp(-pow((p.y - 1.02) / 0.13, 2.)); p.xz *= 1. + b * 0.25; p.z += b * 0.09 * step(0., p.z); }
    if (s > 1.5 && s < 2.5 && p.y > 0.8) p.xz *= 1. + iShape.x * 0.12;
    if (s > 7.5 && s < 8.5) { vec3 c = vec3(p.x > 0. ? 0.268 : -0.268, 0.88, 0.01); p = c + (p - c) * (1. + 0.75 * iShape.z); }
    bool hd = s > 4.5 && s < 5.5 || s > 5.5 && s < 6.5 || s > 8.5 && s < 10.5 || (s > 3.5 && s < 4.5 && p.y > 1.6);
    if (s > 5.5 && s < 6.5) { vec3 c = vec3(0., 1.72, 0.); float st = iInfo.z; p = c + (p - c) * (st < 0.5 ? 0.9 : st > 3.5 ? 1.3 : st > 1.5 && st < 2.5 ? 0.94 : 1.03); if (st > 3.5) p.y += 0.02; }
    if (hd) { vec3 c = vec3(0., 1.54, 0.); p = c + (p - c) * iShape.y; }
    float on = 1.;
    if (s > 8.5 && s < 9.5) on = step(1.5, iInfo.z) * step(iInfo.z, 2.5);
    else if (s > 9.5 && s < 10.5) on = step(2.5, iInfo.z) * step(iInfo.z, 3.5);
    else if (s > 10.5 && s < 11.5) on = step(0.5, iProp.y);
    else if (s > 12.5 && s < 13.5) on = iProp.z;
    else if (s > 13.5 && s < 14.5) on = iProp.w;
    else if (s > 14.5 && position.y > 0.28) on = iProp.w;
    // the shirt pulled over the head: the hem goes up over the face, the belly comes out (its colour: the fragment shader)
    if (iProp.x > 0.01 && hd && !(s > 3.5 && s < 4.5)) p += n * 0.035 * iProp.x;
    mat4 A = bone(aBone.x), B = bone(aBone.y); mat4 Mx = A * (1. - aBone.z) + B * aBone.z;
    vec4 w = Mx * vec4(p, 1.); n = mat3(Mx) * n;
    if (on < 0.5) w = bone(0.) * vec4(0., 1., 0., 1.);
    vFall = fallOf(w.xyz) ;
    vC = s < 1.5 ? iShirt : s < 2.5 ? iShorts : s < 3.5 ? iSocks : iSkin; vC2 = iShirt2; vSkin = iSkin; vHair = iHair; vInfo = iInfo; vFace = iFace; vProp = vec2(iProp.x, iProp.y);
    if (s > 6.5 && s < 7.5) vC = iShape.w < 0.5 ? vec3(0.03) : iShape.w < 1.5 ? vec3(0.95, 0.35, 0.05) : iShape.w < 2.5 ? vec3(0.8, 0.95, 0.1) : vec3(0.9);
    if (s > 7.5 && s < 8.5 && iShape.z > 0.5) vC = vec3(0.95, 0.75, 0.1);
    vN = n; vW = w.xyz; vec4 mv = modelViewMatrix * w; vFog = -mv.z;
    gl_Position = projectionMatrix * mv;
  }`;
const FRAG = /* glsl */`
  uniform vec3 fogColor; uniform float fogNear; uniform float fogFar; uniform vec3 uL[4]; uniform float uLight; uniform sampler2D uDig; uniform vec3 uCam;
  varying vec3 vP; varying vec3 vN; varying vec3 vW; varying float vAO; varying float vFog; varying vec3 vFall;
  flat varying float vSlot; flat varying vec3 vC; flat varying vec3 vC2; flat varying vec3 vSkin; flat varying vec3 vHair; flat varying vec4 vInfo; flat varying vec4 vFace; flat varying vec2 vProp;
  float edge(float d, float w){ return clamp(0.5 - d / max(w, 1e-5), 0., 1.); }
  float ell(vec2 p, vec2 c, vec2 r){ return (length((p - c) / r) - 1.) * min(r.x, r.y); }
  void main(){
    vec3 N = normalize(vN), c = vC; float s = vSlot, px = length(vec2(dFdx(vP.y), dFdy(vP.y))) + length(vec2(dFdx(vP.x), dFdy(vP.x))), near = 1. - smoothstep(10., 26., vFog), gl = 0.;
    if (s < 1.5) {                                             // the shirt
      float pat = vInfo.y;
      if (s < 0.5) {
        if (pat < 1.5) { float u = atan(abs(vP.x) / 0.22, abs(vP.z) / 0.15 + 1e-4); c = mix(c, vC2, max(edge(abs(u - 0.4) - 0.115, px * 4.5), edge(abs(u - 1.02) - 0.1, px * 4.5))); }                                 // red with white stripes
        else if (pat < 2.5) { c = mix(c, vC2, edge(abs(vP.y - 1.3 - vP.x * 0.0) - 0.028, px) + edge(1.405 - vP.y, px)); }                                                  // white, a black hoop and shoulders
        else if (pat < 3.5) { float u = vP.x * 0.9 + vP.y; c = mix(c, vC2, edge(abs(fract(u * 4.) - 0.5) / 4. - 0.055, px) * step(1.0, vP.y)); }                           // a keeper's slashes
        else if (pat < 4.5) { c = mix(c, vC2, edge(max(abs(vP.x - 0.1) - 0.04, abs(vP.y - 1.3) - 0.045), px) * step(0., vP.z)); }                                          // the referee's pocket
        else { c = mix(c, vC2, edge(abs(vP.x) - 0.03, px) * step(0., vP.z)); }
        if (vP.z < 0. && vInfo.x > 0.5 && abs(vP.x) < 0.1 && vP.y > 1.06 && vP.y < 1.34) {      // the number
          float nm = vInfo.x, two = step(9.5, nm); vec2 q = vec2(-vP.x, vP.y - 1.06) / vec2(0.2, 0.28); q.x = two > 0.5 ? q.x + 0.5 : q.x * 1.7 + 0.5;
          if (pat < 1.5) c = mix(c, vC, 1. * edge(abs(vP.x) - 0.115, px));
          float di = two > 0.5 ? (q.x < 0.5 ? floor(nm / 10.) : mod(nm, 10.)) : nm; float fx = two > 0.5 ? fract(q.x * 2.) : q.x;
          if (fx > 0. && fx < 1.) { float k = texture2D(uDig, vec2((di + 0.06 + fx * 0.88) / 10., q.y)).r; c = mix(c, pat < 1.5 ? vec3(1.) : pat < 2.5 ? vec3(0.02) : vec3(0.95), k); } }
      } else if (pat < 1.5) c = mix(c, vC2, edge(abs(vP.z) - 0.02, px)); else if (pat < 2.5) c = mix(c, vC2, edge(1.27 - vP.y, px) * 0.0);
      // folds: pulled across the belly, gathered under the arms
      float f = sin(vP.y * 38. + vP.x * 21. * sign(vP.x) + sin(vP.x * 17.) * 1.4) * smoothstep(1.32, 1.0, vP.y) + sin(vP.y * 30. - abs(vP.x) * 46.) * smoothstep(0.1, 0.22, abs(vP.x)) * 0.7;
      N = normalize(N + vec3(0., f * 0.22 * near, 0.));
    } else if (s < 2.5) { c = mix(c, vC2, 0.0); c = mix(c, vInfo.y < 1.5 ? vec3(0.62, 0.01, 0.02) : vInfo.y < 2.5 ? vec3(0.85) : c, edge(abs(vP.z + 0.01) - 0.022, px) * step(0.12, abs(vP.x))); float f = sin(vP.x * 55. + vP.y * 12.) * smoothstep(0.95, 0.68, vP.y); N = normalize(N + vec3(f * 0.2 * near, 0., 0.)); }
    else if (s < 3.5) { c = mix(c, vInfo.y < 2.5 ? vec3(0.9) : vC2, edge(0.392 - vP.y, px) * (1. - edge(0.425 - vP.y, px)) ); c *= 1. - 0.12 * near * (0.5 + 0.5 * sin(vP.y * 420.)); }
    else if (s > 4.5 && s < 5.5) {                              // the face
      c = vSkin; vec2 q = vec2(vP.x / 0.176, (vP.y - 1.72) / 0.208); float w = px / 0.18, fr = smoothstep(0.03, 0.08, vP.z);
      float shut = vFace.w, op = vFace.x, sm = vFace.y, br = vFace.z, ax = abs(q.x);
      // cheeks, stubble, beard
      c = mix(c, c * vec3(1.05, 0.72, 0.68), fr * 0.45 * (1. - smoothstep(0.1, 0.34, length(q - vec2(sign(q.x) * 0.52, -0.22)))));
      float bd = vInfo.w; if (bd > 0.5) { float jaw = smoothstep(-0.18, -0.4, q.y) + smoothstep(0.62, 0.78, ax) * smoothstep(0.15, -0.05, q.y); jaw = clamp(jaw, 0., 1.) * step(-0.05, vP.z);
        if (bd < 1.5) c = mix(c, vHair, jaw * 0.32); else if (bd > 2.5) c = mix(c, vHair, step(0.5, jaw)); }
      if (fr > 0.) {
        float e = ell(vec2(ax, q.y), vec2(0.36, 0.1), vec2(0.235, 0.3 * (1. - shut * 0.92)));
        c = mix(c, vec3(0.02), edge(e - 0.035, w) * fr); c = mix(c, vec3(0.97), edge(e, w) * fr * step(shut, 0.6));
        vec2 pu = vec2(0.33, 0.07); c = mix(c, vec3(0.015), edge(max(ell(vec2(ax, q.y), pu, vec2(0.105, 0.15)), e), w) * fr * step(shut, 0.6));
        // brows
        float by = 0.5 + br * (0.36 - ax) * -0.75 * -1. * -1. + max(-br, 0.) * 0.02 - max(br, 0.) * 0.08; c = mix(c, vHair * 0.7, edge(max(abs(q.y - by) - 0.055, abs(ax - 0.36) - 0.24), w) * fr);
        // the mouth: a line that bends, a hole that opens with teeth in it
        float mw = 0.3 + 0.1 * abs(sm), my = -0.5 + (q.x * q.x) * sm * 1.6 - sm * 0.05; float line = max(abs(q.y - my) - 0.035, ax - mw);
        c = mix(c, vec3(0.16, 0.03, 0.03), edge(line, w) * fr);
        if (op > 0.05) { float m = ell(q, vec2(0., -0.5 - op * 0.06), vec2(0.2 + 0.1 * op, 0.05 + 0.27 * op)); c = mix(c, vec3(0.12, 0.01, 0.015), edge(m, w) * fr); c = mix(c, vec3(0.95), edge(max(m + 0.02, -0.5 + op * 0.1 - q.y), w) * fr); c = mix(c, vec3(0.8, 0.2, 0.2), edge(max(m + 0.02, q.y + 0.55 + op * 0.13), w) * fr); }
        if (bd > 1.5) c = mix(c, vHair, edge(ell(vec2(ax, q.y), vec2(0.17, -0.31 + ax * -0.12), vec2(0.24, 0.085)), w) * fr);
      }
      gl = 0.10;
    } else if (s > 5.5 && s < 6.5) { c = vInfo.z < 0.5 ? vSkin : vInfo.z > 1.5 && vInfo.z < 2.5 ? mix(vSkin, vHair, 0.45) : vHair; }
    else if (s > 8.5 && s < 10.5) c = vHair;
    else if (s > 10.5 && s < 11.5) c = vProp.y > 1.5 ? vec3(0.95, 0.02, 0.03) : vec3(1., 0.8, 0.02);
    else if (s > 11.5 && s < 12.5) c = vInfo.y < 1.5 ? vec3(0.9) : vInfo.y < 2.5 ? vec3(0.02) : vC2;
    else if (s > 12.5 && s < 13.5) c = vec3(0.95); else if (s > 13.5 && s < 14.5) c = vec3(1., 0.75, 0.02); else if (s > 14.5) c = vec3(0.85);
    else if (s > 6.5 && s < 7.5) { gl = 0.35; c = mix(c, vec3(0.9), edge(abs(vP.z - 0.06 + vP.y * 0.5) - 0.012, px) * step(0.03, vP.y)); }
    else if (s > 3.5 && s < 4.5) gl = 0.12;
    // the shirt over the head: what was a face is the inside of a shirt; what was the belly of the shirt is belly
    if (vProp.x > 0.5) { if (s > 4.5 && s < 6.5 || s > 8.5 && s < 10.5) { c = vInfo.y < 1.5 ? mix(vec3(0.62, 0.012, 0.02), vec3(0.85), edge(abs(abs(vP.x) - 0.075) - 0.024, px)) : vec3(0.85); N = normalize(N + vec3(0., 0.25 * sin(vP.y * 60. + vP.x * 20.), 0.)); gl = 0.; } else if (s < 0.5 && vP.y < 1.26) { c = vSkin; if (vP.z > 0.) c = mix(c, vSkin * 0.35, edge(length(vP.xy - vec2(0., 1.04)) - 0.012, px)); } }
    // four towers, the sky, the grass, an edge of light
    vec3 V = normalize(uCam - vW); float d = 0., sp = 0.;
    for (int i = 0; i < 4; i++) { vec3 L = normalize(uL[i] - vW); float k = dot(N, L); d += max(k * 0.82 + 0.18, 0.) * 0.36; if (gl > 0.) sp += pow(max(dot(N, normalize(L + V)), 0.), 34.); }
    float up = N.y * 0.5 + 0.5; vec3 amb = mix(vec3(0.10, 0.17, 0.08), vec3(0.26, 0.29, 0.42), up);
    float rim = pow(1. - max(dot(N, V), 0.), 3.) * (0.35 + 0.65 * up);
    vec3 col = c * (amb * 1.15 + d * vec3(1.04, 1., 0.93)) * vAO + sp * gl * vec3(1., 0.96, 0.88) + rim * 0.2 * (0.15 + c) * vec3(0.8, 0.9, 1.15);
    col *= uLight * vFall;
    gl_FragColor = vec4(mix(col, fogColor, smoothstep(fogNear, fogFar, vFog) * 0.6), 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

export function buildBodies(n, towers, fog, low = false) {
  const W = NB * 3, data = new Float32Array(W * n * 4), tex = new THREE.DataTexture(data, W, n, THREE.RGBAFormat, THREE.FloatType);
  tex.minFilter = tex.magFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.needsUpdate = true;
  const attrs = {}, mk = (k, s, dyn) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * s), s); if (dyn) a.setUsage(THREE.DynamicDrawUsage); attrs[k] = a; return a; };
  const id = mk('iId', 1); for (let i = 0; i < n; i++) id.setX(i, i);
  for (const k of ['iShirt', 'iShirt2', 'iShorts', 'iSocks', 'iSkin', 'iHair']) mk(k, 3);
  mk('iInfo', 4); mk('iShape', 4); const F = mk('iFace', 4, true), Pr = mk('iProp', 4, true);
  const geos = [null, null];
  const geoOf = (lo) => { const k = lo ? 1 : 0; if (!geos[k]) { const g = geos[k] = figure(lo); for (const a in attrs) g.setAttribute(a, attrs[a]); g.instanceCount = n; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 90); } return geos[k]; };
  const dig = canvasTex(640, 96, (x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 100px "Arial Black", Impact, sans-serif'; for (let i = 0; i < 10; i++) { x.save(); x.translate(i * 64 + 32, 52); x.scale(0.82, 1); x.fillText(String(i), 0, 0, 74); x.restore(); } });
  const uniforms = {
    uBones: { value: tex }, uDig: { value: dig }, uL: { value: towers.map((t) => new THREE.Vector3(t.x, t.h + 4, t.z)) }, uLight: { value: 1 }, uCam: { value: new THREE.Vector3(0, 1.3, 1.25) },
    fogColor: { value: fog ? fog.color : new THREE.Color(0) }, fogNear: { value: fog ? fog.near : 1e5 }, fogFar: { value: fog ? fog.far : 2e5 },
  };
  Object.assign(uniforms, FALL);
  const mesh = new THREE.Mesh(geoOf(low), new THREE.ShaderMaterial({ uniforms, vertexShader: VERT.replace('uniform vec4 uTow[4];', ''), fragmentShader: FRAG }));
  mesh.frustumCulled = false; mesh.name = 'footballers';
  const M = new Float64Array(NB * 12), C = new THREE.Color();
  const col = (k, i, hex) => { C.set(hex); attrs[k].setXYZ(i, C.r, C.g, C.b); attrs[k].needsUpdate = true; };
  return {
    mesh, uniforms, M,
    // look: { shirt, shirt2, shorts, socks, skin, hair (colours), num, pat, style, beard, belly, head, gloves, boots }
    dress(i, l) {
      col('iShirt', i, l.shirt); col('iShirt2', i, l.shirt2); col('iShorts', i, l.shorts); col('iSocks', i, l.socks); col('iSkin', i, l.skin); col('iHair', i, l.hair);
      attrs.iInfo.setXYZW(i, l.num || 0, l.pat || 1, l.style ?? 1, l.beard || 0); attrs.iInfo.needsUpdate = true; attrs.iShape.setXYZW(i, l.belly || 0, l.head || 1.16, l.gloves ? 1 : 0, l.boots || 0); attrs.iShape.needsUpdate = true;
    },
    // his bones for this frame; M (kept until the next call) is them in his own frame at size 1
    place(i, x, y, z, yaw, size, pose) {
      fk(pose, M); const c = Math.cos(yaw) * size, s = Math.sin(yaw) * size;
      for (let b = 0; b < NB; b++) {
        const o = b * 12, d = (i * W + b * 3) * 4;
        for (let k = 0; k < 4; k++) { const a = M[o + k], e = M[o + 8 + k]; data[d + k] = c * a + s * e; data[d + 4 + k] = size * M[o + 4 + k]; data[d + 8 + k] = -s * a + c * e; }
        data[d + 3] += x; data[d + 7] += y; data[d + 11] += z;
      }
    },
    hide(i) { data.fill(0, i * W * 4, (i + 1) * W * 4); for (let b = 0; b < NB; b++) data[(i * W + b * 3) * 4 + 7] = -50; },
    face(i, open, smile, brow, shut) { F.setXYZW(i, open, smile, brow, shut); },
    prop(i, shirt, card, fan, flag) { Pr.setXYZW(i, shirt, card, fan, flag); },
    flush() { tex.needsUpdate = true; F.needsUpdate = Pr.needsUpdate = true; },
    setLow(q) { mesh.geometry = geoOf(q); },
    tris: (q) => geoOf(q).index.count / 3,
    dispose() { for (const g of geos) if (g) g.dispose(); tex.dispose(); dig.dispose(); },
  };
}
export { J };
