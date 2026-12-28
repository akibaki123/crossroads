// What a body of the crowd is painted with: his picture and the mask beside it (bodies.js), the cloth, hair and skin in it dyed for each person, a pattern on his top, his living eyes, his mouth. For the crowd's one draw (look.js) and for a body a game draws itself
// (games/cards-kit/dealer.js, painted()): the numbers of a person are the same rows of four (ROWS), read from the crowd's texture or from a uniform.
import * as THREE from 'three';
import { PART } from './bodies.js';
export const ROWS = 13, [LAMP, TOP, LEGS, HAT, HAIR, SKIN, BASE, INV, PAT, PATC, EYE, IRIS, LID] = Array.from({ length: ROWS }, (_, i) => i);
//   LAMP light, blood or frost · TOP LEGS HAT HAIR SKIN colour, on (0: as in the picture) · BASE his skin in the picture, which picture (-1: none) · INV one over how light top, legs, hair, skin are in it · PAT pattern 0..6, points a metre · PATC its colour, whether the print on his chest is there
//   EYE where he looks (radians: left, up), upper lid, lower lid · IRIS colour, size · LID colour, how dark the lashes
const SHEETS = new Map();
// the pictures of a list of bodies on the graphics card, once for all who show the same people: { pic, msk (array textures), has: { value: 0 | 1 }, at(b): his layer, ready }
export function sheetsOf(bodies) {
  const own = bodies.filter((b) => b.pic && b.pic.img), key = own.map((b) => b.id + b.pic.img.length).join(); let S = SHEETS.get(key); if (S) return S; const w = own.length ? own[0].pic.w : 4, h = own.length ? own[0].pic.h : 4, n = Math.max(1, own.length), layer = new Map(own.map((b, i) => [b.id, i]));
  const tex = (data, format, srgb) => { const t = new THREE.DataArrayTexture(data, w, h, n); t.format = format; t.type = THREE.UnsignedByteType; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
  const P = new Uint8Array(w * h * n * 4), M = new Uint8Array(w * h * n * 2); S = { pic: tex(P, THREE.RGBAFormat, true), msk: tex(M, THREE.RGFormat, false), has: { value: 0 }, at: (b) => (b.pic ? layer.get(typeof b.pic === 'string' ? b.pic : b.id) ?? -1 : -1), ready: null }; SHEETS.set(key, S);
  S.ready = !own.length || typeof createImageBitmap === 'undefined' ? Promise.resolve() : (async () => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true });
    for (let i = 0; i < n; i++) { const { img, msk } = own[i].pic, bm = await createImageBitmap(new Blob([img], { type: 'image/webp' }), { colorSpaceConversion: 'none' }); x.drawImage(bm, 0, 0); bm.close(); P.set(x.getImageData(0, 0, w, h).data, w * h * 4 * i); const m = new Uint8Array(await new Response(new Blob([msk]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()), o = w * h * 2 * i; for (let k = 0; k < m.length; k++) { M[o + k * 2] = (m[k] & 15) * 85; M[o + k * 2 + 1] = (m[k] >> 4) * 85; } }
    S.pic.needsUpdate = S.msk.needsUpdate = true; S.has.value = 1; })().catch((err) => console.warn('[bay] the people have no pictures:', err.message)); return S;
}
// his rows that don't change as long as he wears what he wears. D: where they go (from o on), b: his body, w: { top, legs, hat, hair, skin: [r g b] linear or null, pat, freq, patc }
export function rowsOf(D, o, b, w = {}, layer = -1) {
  const put = (k, c, a) => { const q = o + k * 4; D[q] = c[0]; D[q + 1] = c[1]; D[q + 2] = c[2]; D[q + 3] = a; }, dye = (k, c) => put(k, c || [1, 1, 1], c ? 1 : 0), m = b.mean || [0.3, 0.3, 0.3, 0.3]; dye(TOP, w.top); dye(LEGS, w.legs); dye(HAT, w.hat); dye(HAIR, w.hair); dye(SKIN, w.skin);
  put(BASE, b.skin || [0.7, 0.4, 0.25], layer); put(INV, m.slice(0, 3).map((x) => 1 / Math.max(0.02, x)), 1 / Math.max(0.05, m[3])); put(PAT, [w.pat || 0, w.freq || 1, b.J ? b.J[3][1] - 0.15 : 1.1], 0); put(PATC, w.patc || [1, 1, 1], w.top && w.print === false ? 0 : 1); const E = b.eyes; put(EYE, [0, 0, E ? E.up : 1], E ? E.lo : -0.8);
  put(IRIS, (w.iris || (E && E.iris) || [0.1, 0.06, 0.03]), (E && E.ir) || 0.6); let lid = E ? E.lid : [0.6, 0.35, 0.25]; if (w.skin) { const s = b.skin, L = (c) => 0.3 * c[0] + 0.6 * c[1] + 0.1 * c[2], k = Math.min(1.2, L(lid) / L(s)); lid = w.skin.map((x) => x * k); } put(LID, lid, 1);
}
const FRAG = `
{ int kind = vPart;
if (kind == ${PART.PIC} || kind == ${PART.DYED}) { vec4 bs = rowOf(${BASE}); if (uHas > 0.5 && bs.a > -0.5) {
  vec3 t = texture(uPic, vec3(vPuv, bs.a)).rgb; vec2 m = texture(uMsk, vec3(vPuv, bs.a)).rg; float L = dot(t, vec3(0.3, 0.6, 0.1)); vec4 inv = rowOf(${INV}); float wt = m.r * (1. - m.g), wl = m.g * (1. - m.r), wh = m.r * m.g, ws = (1. - m.r) * (1. - m.g); vec3 c = t; float Lt = L; if (vHead == 1) { wh = min(m.r, m.g); wt = 0.; wl = m.g - wh; ws = 1. - max(m.r, m.g); } else { if (rowOf(${PATC}).a < 0.5) { Lt = mix(L, 1. / inv.x, wh / max(1e-3, wt + wh)); wt += wh; } wh = 0.; }
  if (kind == ${PART.DYED}) { c += (vColor.rgb * L * inv.x - t) * wt; vec4 lg = rowOf(${LEGS}); c += ((lg.a > 0.5 ? lg.rgb : vColor.rgb) * L * inv.y - t) * wl; }
  else {
    vec4 d = rowOf(${TOP}); vec4 pt = rowOf(${PAT}); vec3 dc = d.rgb;
    if (pt.x > 0.5) { vec3 q = vRest * pt.y; float a = atan(vRest.x, vRest.z + 0.02) * 0.16 * pt.y, w = 0.; vec2 e = vec2(fwidth(q.y), max(fwidth(q.x), fwidth(q.z))) + 1e-4; float sy = abs(fract(q.y) - 0.5) - 0.25, sa = abs(fract(abs(vRest.x) > 0.2 ? q.z : a) - 0.5) - 0.25, ea = min(0.5, e.y * 1.5);
      if (pt.x < 1.5) w = smoothstep(-e.y, e.y, sy);                                                                      // stripes round him
      else if (pt.x < 2.5) w = 0.5 * smoothstep(-e.x, e.x, sy) + 0.5 * smoothstep(-ea, ea, sa);                            // checks
      else if (pt.x < 3.5) { vec2 g = vec2(abs(vRest.x) > 0.2 ? q.z : a, q.y); g.x += 0.5 * floor(mod(g.y, 2.)); w = 1. - smoothstep(0.22, 0.22 + max(e.x, 0.04), length(fract(g) - 0.5)); }   // dots
      else if (pt.x < 4.5) w = smoothstep(-0.004, 0.004, 0.045 - abs(vRest.y - pt.z));                                      // one broad band
      else if (pt.x < 5.5) w = 1. - smoothstep(0.05, 0.05 + ea, abs(fract(abs(vRest.x) > 0.2 ? q.z : a) - 0.5));           // thin stripes down
      else { vec2 g = vec2(abs(vRest.x) > 0.2 ? q.z : a, q.y); vec2 i = floor(g); g = fract(g) - 0.5; float r = atan(g.y, g.x) + i.x * 1.7 + i.y * 2.3; w = 1. - smoothstep(-0.03, 0.05, length(g) - 0.24 - 0.13 * cos(r * 5.)); }                          // flowers
      dc = mix(d.a < 0.5 ? t / max(0.05, L * inv.x) : dc, rowOf(${PATC}).rgb, w); d.a = 1.; }
    c += (dc * min(1.9, Lt * inv.x) - t) * wt * d.a;
    d = vHead == 1 ? rowOf(${HAT}) : rowOf(${LEGS}); c += (d.rgb * min(1.9, L * inv.y) - t) * wl * d.a; }
  // (a point half hair and half skin: each has its own part of the light)
  vec4 d = rowOf(${HAIR}); float Lh = clamp((L - ws / inv.w) / max(wh, 0.1) * inv.z, 0.25, 2.2), Ls = clamp((L - wh / inv.z) / max(ws, 0.1) * inv.w, 0., 1.5); c += (d.rgb * Lh - t) * wh * d.a;
  d = rowOf(${SKIN}); float like = max(1. - smoothstep(0.2, 0.36, distance(normalize(t + 1e-4), normalize(bs.rgb))), smoothstep(0.03, 0.2, wh)); c += (d.rgb * Ls - t) * ws * like * d.a;
  diffuseColor.rgb = max(c, vec3(0.)); } }
else if (kind == ${PART.EYE}) { vec3 p = normalize(vBall); vec4 g = rowOf(${EYE}), ir = rowOf(${IRIS}), ld = rowOf(${LID}); vec3 at = vec3(sin(g.x) * cos(g.y), sin(g.y), cos(g.x) * cos(g.y)); float r = distance(p, at), e = fwidth(r) + 1e-4, th = atan(p.y, max(p.z, 1e-3)), xs = abs(p.x), cr = smoothstep(0.62, 1., xs), md = mix(g.w, g.z, 0.4), up = mix(g.z, md, cr), lo = mix(g.w, md, cr), et = fwidth(th) + 1e-4;
  vec3 c = vec3(0.86, 0.85, 0.82) * (0.8 + 0.2 * smoothstep(0., 0.5, up - th)); c = mix(c, ir.rgb * (0.75 + 0.9 * smoothstep(0.1, -0.5, p.y - at.y)), 1. - smoothstep(ir.a - e, ir.a + e, r)); c = mix(c, ir.rgb * 0.3, smoothstep(ir.a - 0.11 - e, ir.a - 0.05, r) * (1. - smoothstep(ir.a - e, ir.a + e, r))); c = mix(c, vec3(0.012), 1. - smoothstep(ir.a * 0.5 - e, ir.a * 0.5 + e, r)); vec3 hi = normalize(at + vec3(0.22, 0.3, 0.)); c += 1.1 * (1. - smoothstep(0.1, 0.1 + e * 2., distance(p, hi)));
  float shut = max(smoothstep(up - et, up + et, th), 1. - smoothstep(lo - et, lo + et, th)), lash = max(1. - smoothstep(0.05, 0.05 + et * 2., abs(th - up)), 0.35 * (1. - smoothstep(0.03, 0.03 + et * 2., abs(th - lo)))); c = mix(c, ld.rgb, shut); c = mix(c, vec3(0.03, 0.018, 0.018), lash * ld.a); diffuseColor.rgb = c; }
else if (kind == ${PART.MOUTH}) { vec3 p = vBall; vec3 c = mix(vec3(0.05, 0.008, 0.01), vec3(0.42, 0.07, 0.08), smoothstep(-0.25, -0.5, p.y)); c = mix(c, vec3(0.8, 0.77, 0.7), smoothstep(0.42, 0.48, p.y) * (1. - smoothstep(0.6, 0.72, abs(p.x)))); diffuseColor.rgb = c; }
}`;
// rows: GLSL for `vec4 rowOf(int k)`. The vertex side must fill vPart, vHead, vRest, vBall, vPuv (paintVertex does)
export const paintVertexHead = 'attribute vec2 aPic; flat varying int vPart; flat varying int vHead; varying vec3 vRest; varying vec3 vBall; varying vec2 vPuv;\n';
export const paintVertex = (part, bone, ball = 'normal') => `vPart = int(${part} + 0.5); vHead = int(${bone} + 0.5) == 2 ? 1 : 0; vRest = position; vBall = ${ball}; vPuv = aPic;\n`;
export function paintFragment(s, sheets, rows) {
  s.uniforms.uPic = { value: sheets.pic }; s.uniforms.uMsk = { value: sheets.msk }; s.uniforms.uHas = sheets.has;
  s.fragmentShader = `uniform highp sampler2DArray uPic; uniform mediump sampler2DArray uMsk; uniform float uHas; flat varying int vPart; flat varying int vHead; varying vec3 vRest; varying vec3 vBall; varying vec2 vPuv;\n${rows}\n` + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>' + FRAG);
}

// a mesh of a game's own with one body of the crowd in it: its geometry has aPart (PART), aPic (the body's uv), aBall (the body's normals as they were made) and color (DYED: the cloth's own). m: its material; w: what he wears (rowsOf). -> { rows: the uniform, gaze(left, up, open 0..1) }
export function painted(m, b, all, w = {}) {
  const S = sheetsOf(all), D = new Float32Array(ROWS * 4), U = { value: Array.from({ length: ROWS }, () => new THREE.Vector4()) }, base = m.onBeforeCompile, key = m.customProgramCacheKey ? m.customProgramCacheKey() : '', out = { rows: U, body: null, ready: S.ready,
    wears(b, w = {}) { out.body = b; rowsOf(D, 0, b, w, S.at(b)); U.value.forEach((v, i) => v.fromArray(D, i * 4)); }, gaze(x, y, open = 1) { const E = out.body.eyes; if (!E) return; const mid = E.up * 0.25 + E.lo * 0.75, k = Math.max(0, Math.min(1, open)); U.value[EYE].set(x, y, mid + (E.up * 0.84 - mid) * k, mid + (E.lo - mid) * k); } };
  m.onBeforeCompile = (s, r) => { base.call(m, s, r); s.uniforms.uRow = U; paintFragment(s, S, `uniform vec4 uRow[${ROWS}]; vec4 rowOf(int k) { return uRow[k]; }`); s.vertexShader = paintVertexHead + 'attribute float aPart; attribute vec3 aBall;\n' + s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + paintVertex('aPart', '0.', 'aBall')); };
  m.customProgramCacheKey = () => key + 'painted'; m.userData.painted = out; out.wears(b, w); return out;
}
