// The cloth and what holds it up (the table round of 17 Dec): the red gingham top with a rolled edge, the gold
// rope cord piped round it, the pleated skirt with its braid hem, the white plastic legs, and the soft shadow
// ring where the hem meets the grass. Built once per table by table-set.js (which still owns the props).
//
// Rules it keeps: the cloth's top stays exactly at TABLE_Y + 0.002 (cards lie on it, rig-check measures it); the
// middle of the cloth, where the pile and the deck lie, stays calm (the checks fade to plain red there, and no
// crease, wrinkle or sheen reaches in); nothing sits where cards fly or hands reach. Everything that makes it
// look like cloth is drawn in the pixel shader (the gingham is computed, not a texture, so it can be worn, soft
// and bent by the folds; the creases at the rim, the crumples where elbows lean and the sheen of the floodlight
// are normal and light tricks), so it costs no draws and few triangles.
// Cost: 4 draws (top, skirt, cord, legs) + 1 (the shadow ring); about 3.3 k + 4.6 k + 1.9 k + 0.5 k triangles.

import * as THREE from 'three';
import { Mesher, lambert } from './gfx.js';
import { M as MATS, kind as kitKind, bindKit, kitKey } from './mats.js';
import { TABLE_Y, TABLE_R, CLOTH_DROP, DECK, seatAngle } from './rig.js';

const PI = Math.PI, TAU = PI * 2;
const CELL = 0.0463;                        // one band of the gingham, in metres (as it was)
const WAVE = (a) => Math.sin(a * 11) * 0.55 + Math.sin(a * 5 + 1.3) * 0.3 + Math.sin(a * 23 + 0.4) * 0.15; // the pleats

// ------------------------------------------------------------------------------------------------ the shader pieces
const GLSL_COMMON = /* glsl */`
varying vec2 vCp; varying float vTrim;
float mmH21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float mmVN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mmH21(i), mmH21(i + vec2(1.0, 0.0)), f.x), mix(mmH21(i + vec2(0.0, 1.0)), mmH21(i + vec2(1.0, 1.0)), f.x), f.y); }
// a bump from a height (metres): the normal leans by the height's slope (physical, not per pixel)
vec3 mmBump(vec3 p, vec3 n, float h, float fd) {
  vec3 sx = dFdx(p), sy = dFdy(p), r1 = cross(sy, n), r2 = cross(n, sx);
  float det = dot(sx, r1) * fd;
  vec3 grad = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2);
  return normalize(abs(det) * n - grad);
}
`;
// the gingham: bands of one cell, soft ink edges, worn
const GLSL_GINGHAM = /* glsl */`
vec3 mmGingham(vec2 g, vec2 w, float wear) {
  vec2 tri = abs(fract(g * 0.5) - 0.5) * 2.0;
  vec2 e = max(w, vec2(0.07));
  vec2 b = smoothstep(vec2(0.5) - e, vec2(0.5) + e, tri);
  float cross2 = b.x * b.y, one = b.x + b.y - 2.0 * cross2;
  vec3 plain = vec3(0.200, 0.0060, 0.0120), single = vec3(0.400, 0.0150, 0.0260), both = vec3(0.640, 0.0620, 0.0860);
  vec3 c = plain * (1.0 - cross2 - one) + single * one + both * cross2;
  vec3 avg = vec3(0.43, 0.019, 0.031);
  return mix(avg, c, 1.0 - wear);
}
`;

// `st` (optional): the room's knitted and woven cloths (room/a|b|c/cloth.js) bring their own pixel pattern (`glsl` defining mmGingham(g, w, wear): the entry point keeps its
// old name), the plain colour the middle fades to (`avg`, linear), how much of the pattern the middle keeps (`calm`), the hem's trim (`trim`), the glow and sheen colours.
function mat(kind, u, st = null) {
  const skirt = kind === 'skirt';
  const m = skirt ? MATS.cloth({ vertexColors: true, side: THREE.DoubleSide, emissive: st ? st.skirtEmissive : 0x2a0709 })
    : MATS.cloth({ emissive: st ? st.emissive : 0x340b10 });
  const AVG = st ? st.avg : [0.43, 0.019, 0.031], f3 = (a) => 'vec3(' + a.map((x) => x.toFixed(5)).join(', ') + ')';
  kitKind(m, 'cloth', { spec: 0.10, gloss: 11 }); // (the sheen of the light on it: the kit's highlight, so a shadow takes it too)
  m.onBeforeCompile = (sh) => {
    bindKit(sh, m);
    sh.defines = { ...(sh.defines || {}), ...(st && st.trimDefine ? { MM_TRIM: 1 } : {}), NELB: String(u.elb.length), NCR: String(u.cr.length), MM_SKIRT: skirt ? 1 : 0 };
    sh.uniforms.uR = { value: u.R }; sh.uniforms.uSt = { value: u.st }; sh.uniforms.uElb = { value: u.elb }; sh.uniforms.uCr = { value: u.cr };
    sh.uniforms.uCell = { value: u.cell }; sh.uniforms.uTop = { value: u.top };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\n' + GLSL_COMMON.split('float mmH21')[0] + (skirt ? 'attribute float aTrim;\n' : ''))
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (skirt ? 'vCp = uv; vTrim = aTrim;' : 'vCp = position.xz; vTrim = 0.0;'));
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uR, uCell, uTop; uniform vec4 uSt[4]; uniform vec2 uElb[NELB]; uniform float uCr[NCR];\n#define MM_AVG ' + f3(AVG) + '\n#define MM_WEAR ' + (st ? '1.0' : '0.6') + '\n#define MM_CALM ' + (st ? st.calm : 0.5).toFixed(3) + '\n#define MM_RIM0 ' + (st && st.rim0 != null ? st.rim0 : 0.5).toFixed(3) + '\n#define MM_SHEEN ' + f3(st ? st.sheen : [1.0, 0.62, 0.50]) + '\n' + GLSL_COMMON + (st ? st.glsl : GLSL_GINGHAM))
      // ---- albedo: the gingham, worn; the packet folds; the stains; the hem braid
      .replace('#include <map_fragment>', `#include <map_fragment>
      {
        float rr = length(vCp);
        #if MM_SKIRT
          vec2 g = vCp / uCell; float rimK = 1.0;
        #else
          vec2 g = vCp / uCell; float rimK = smoothstep(MM_RIM0, 0.97, rr / uR);
        #endif
        // worn print: patches where the ink has faded, a fine speckle, lighter along the rolled edge
        float wn = mmVN(vCp * 4.2 + 3.0) * 0.65 + mmVN(vCp * 13.0) * 0.35;
        float wear = clamp(smoothstep(0.30, 0.78, wn) * 0.42 + 0.06, 0.0, 0.6) * MM_WEAR;
        vec3 gc = mmGingham(g + (mmVN(vCp * 31.0) - 0.5) * 0.045, fwidth(g), wear);
        #if MM_SKIRT
          float sp = 1.0;
        #else
          float sp = 1.0 - smoothstep(0.3, 0.9, length(fwidth(vCp)) * 230.0);
        #endif
        gc *= 1.0 + (mmH21(floor(vCp * 210.0)) - 0.5) * 0.10 * sp;
        // the middle is calm: the gingham fades to its plain red where the pile and the deck lie
        #if !MM_SKIRT
          gc = mix(gc, MM_AVG * (0.93 + 0.14 * dot(gc, vec3(0.3))), (1.0 - rimK) * MM_CALM);
        #endif
        diffuseColor.rgb = gc;
        #if MM_SKIRT
          // the braid at the hem: a gold weave
          float wv = 0.5 + 0.5 * sin((vCp.x + vCp.y * 0.6) * 520.0);
          #ifdef MM_TRIM
            diffuseColor.rgb = mmTrim(diffuseColor.rgb, vCp, vTrim);
          #else
          vec3 gold = vec3(0.62, 0.36, 0.115) * (0.78 + 0.34 * wv);
          diffuseColor.rgb = mix(diffuseColor.rgb, gold, vTrim);
          #endif
        #endif
      }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      #if !MM_SKIRT
      {
        vec2 cp = vCp;
        // the folds of the packet it came in, two cold bottle rings, a cigarette burn, and a coffee stain
        float cs = cos(0.23), sn = sin(0.23); vec2 q = vec2(cs * cp.x + sn * cp.y, -sn * cp.x + cs * cp.y);
        float d1 = abs(q.x - 0.21), d2 = abs(q.y + 0.07);
        float cr = exp(-(d1 * d1) / (0.0045 * 0.0045)) + exp(-(d2 * d2) / (0.0045 * 0.0045));
        float cl = exp(-pow(abs(q.x - 0.221) / 0.005, 2.0)) + exp(-pow(abs(q.y + 0.059) / 0.005, 2.0));
        diffuseColor.rgb *= 1.0 - 0.11 * cr + 0.08 * cl;
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.5 + 0.015, clamp(cr * 0.16, 0.0, 0.3)); // the print is rubbed pale along a fold
        for (int k = 0; k < 4; k++) {
          vec2 dd = cp - uSt[k].xy; float r = length(dd), rad = uSt[k].z; float kind = uSt[k].w;
          if (kind > 1.5) {
            // coffee: an uneven puddle that dried to a dark ring with a paler middle, and three splashes round it
            float an = atan(dd.y, dd.x);
            float rw = rad * (1.0 + 0.16 * sin(an * 3.0 + 1.0) + 0.10 * sin(an * 5.0 + 2.2) + 0.06 * sin(an * 9.0)) + (mmVN(dd * 90.0) - 0.5) * 0.004;
            float inside = 1.0 - smoothstep(rw - 0.0016, rw + 0.0016, r);
            float edge = smoothstep(rw - 0.011, rw - 0.001, r) * inside;
            vec3 brown = vec3(0.055, 0.022, 0.012) + diffuseColor.rgb * vec3(0.16, 0.24, 0.24);
            diffuseColor.rgb = mix(diffuseColor.rgb, brown, inside * 0.66 + edge * 0.30);
            for (int j = 0; j < 3; j++) { float fj = float(j); vec2 sp2 = vec2(cos(fj * 2.3 + 0.6), sin(fj * 2.3 + 0.6)) * rad * (1.45 + 0.3 * fj); float sr = rad * (0.13 - 0.03 * fj);
              diffuseColor.rgb = mix(diffuseColor.rgb, brown, 0.7 * (1.0 - smoothstep(sr * 0.7, sr, length(dd - sp2)))); }
          } else if (kind > 0.5) {
            float burn = 1.0 - smoothstep(0.0075, 0.0105, r); float char = (1.0 - smoothstep(0.0105, 0.017, r)) * (smoothstep(0.0, 0.0105, r));
            diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.38, 0.30, 0.28), char * 0.7); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.05, 0.02, 0.015), burn);
          } else {
            float an = atan(dd.y, dd.x); float gap = 0.55 + 0.45 * sin(an * 2.0 + float(k) * 2.0); float band = smoothstep(rad - 0.0042, rad - 0.0012, r) * (1.0 - smoothstep(rad + 0.0012, rad + 0.0042, r)); float wet = (1.0 - smoothstep(rad - 0.004, rad, r)) * 0.025; diffuseColor.rgb *= 1.0 - 0.42 * band * gap - wet * 1.6;
          }
        }
      }
      #endif`)
      // ---- the shape: pleats run up over the rim, crumples where elbows lean, the skirt's own fine folds
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {
        float hC = 0.0;
        #if MM_SKIRT
          float sk = vCp.x;
          hC = 0.0016 * sin(sk * 105.0 + 2.6 * mmVN(vec2(sk * 9.0, 1.0))) * (1.0 - smoothstep(uTop - 0.03, uTop, vCp.y));
        #else
          float rr = length(vCp); float aa = atan(vCp.x, vCp.y);
          // (only out where the rim is: the middle, where the pile and the deck lie, never runs these loops)
          if (rr > uR - 0.2) for (int k = 0; k < NCR; k++) {
            float da = aa - uCr[k]; da = mod(da + 3.14159265, 6.2831853) - 3.14159265; float tt = da * rr;
            float len = smoothstep(uR - 0.17 - 0.05 * fract(float(k) * 0.618), uR - 0.012, rr);
            hC += 0.0030 * exp(-tt * tt / (0.0125 * 0.0125)) * len;
          }
          if (rr > 0.34) for (int k = 0; k < NELB; k++) {
            vec2 c = uElb[k]; vec2 d = vCp - c; vec2 rd = normalize(c); vec2 td = vec2(-rd.y, rd.x);
            float rp = dot(d, rd), tp = dot(d, td);
            float env = exp(-(tp * tp) / (0.115 * 0.115) - (rp * rp) / (0.07 * 0.07));
            hC += 0.0013 * env * sin(rp * 190.0 + float(k) * 1.7 + 2.5 * mmVN(vCp * 8.0));
          }
          // a soft drag where the cloth is pulled out toward the seats: a big slow ripple near the rim
          hC += 0.0007 * sin(aa * 6.0 + rr * 14.0) * smoothstep(0.5, 0.95, rr / uR);
        #endif
        normal = mmBump(-vViewPosition, normal, hC, faceDirection);
      }`)
      // ---- the sheen of the floodlight on cloth: broad and soft, plus the cool edge light on a rolled edge
      .replace('#include <opaque_fragment>', `
      {
        vec3 sV = normalize(vViewPosition);
        float sNV = clamp(dot(normal, sV), 0.0, 1.0);
        #if MM_SKIRT
          float calm = 1.0;
        #else
          float calm = 0.35 + 0.65 * smoothstep(0.3, 0.95, length(vCp) / uR);
        #endif
        float sh = 0.0;
        #ifndef KIT_LOW
          sh = dot(reflectedLight.directSpecular, vec3(1.2)); kSpec = vec3(0.0);
        #elif NUM_DIR_LIGHTS > 0
        for (int i = 0; i < NUM_DIR_LIGHTS; i++) {
          vec3 Ld = directionalLights[i].direction; vec3 Hh = normalize(Ld + sV);
          float nh = max(dot(normal, Hh), 0.0);
          sh += (pow(nh, 9.0) * 0.55 + pow(nh, 38.0) * 0.45) * dot(directionalLights[i].color, vec3(0.33));
        }
        #endif
        float fr = pow(1.0 - sNV, 3.0);
        vec3 sheenC = MM_SHEEN;
        outgoingLight += sheenC * (sh * 0.16 * calm + fr * 0.060 * (0.4 + 0.6 * calm)) * (0.6 + 0.4 * dot(diffuseColor.rgb, vec3(1.7)));
        #if MM_SKIRT
          outgoingLight += vec3(1.0, 0.85, 0.55) * sh * 0.09 * vTrim;   // the gold braid catches the light
        #endif
      }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => kitKey('mm-cloth-' + kind + (st ? '-' + st.key : '') + '-' + u.elb.length + '.' + u.cr.length);   // (how many elbows and creases: they are in the shader's code)
  return m;
}

// ------------------------------------------------------------------------------------------------ the rope cord's texture
let ROPE = null;
function ropeTex() {
  if (ROPE) return ROPE;
  const c = document.createElement('canvas'); c.width = 32; c.height = 32; const x = c.getContext('2d');
  // a twisted gold cord: bright and dark strands slanting across the tube
  const img = x.createImageData(32, 32);
  for (let j = 0; j < 32; j++) for (let i = 0; i < 32; i++) {
    const t = ((i + j * 2) % 32) / 32, s = 0.5 + 0.5 * Math.cos(t * TAU * 2), o = (j * 32 + i) * 4;
    const k = 0.58 + 0.42 * s; img.data[o] = 255 * k; img.data[o + 1] = 255 * k * 0.96; img.data[o + 2] = 255 * k * 0.82; img.data[o + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  ROPE = new THREE.CanvasTexture(c); ROPE.colorSpace = THREE.SRGBColorSpace; ROPE.wrapS = ROPE.wrapT = THREE.RepeatWrapping; ROPE.anisotropy = 4;
  return ROPE;
}

// ------------------------------------------------------------------------------------------------
// root: the table's group; n, you: seats and yours; seatAng(i): the world angle of seat i; keep(o): where to
// register what must be freed. Returns where the stains are (seat frame: right, toward you) for nothing else.
export function buildCloth(root, { n, you, seatAng = (i) => seatAngle(i, n), keep = (o) => o, at, sA0, style = null }) {
  const st = style, CELLM = st ? st.cell : CELL;
  const R0 = TABLE_R, Y0 = TABLE_Y + 0.002, roll = 0.03, SEG = 192;
  const clothCol = new THREE.Color(0x861824);

  // ---- the uniforms the cloth shader reads
  const stAt = (u, v, w, z) => { const p = at(u, v); return new THREE.Vector4(p[0], p[1], w, z); };
  // the coffee stain goes where nothing else lies and where you can see the cloth: the clearest spot (in your frame: right, toward you) at one of
  // your two sides, away from the pile, the deck, the props' two sides, your own hands and the other stains (the far side hides behind the
  // people's arms and bottles)
  const ya0 = seatAngle(you, n), uvOf = (x, z) => [Math.cos(ya0) * x - Math.sin(ya0) * z, Math.sin(ya0) * x + Math.cos(ya0) * z];
  const dk = uvOf(DECK.x, DECK.z);
  const obs = [[0, 0, 0.33], [dk[0], dk[1], 0.17], [0, 0.62, 0.3], [sA0 * 0.55, 0.05, 0.05], [-sA0 * 0.52, 0.16, 0.05], [0.04 * sA0, 0.64, 0.05]];
  for (const sd of [-1, 1]) obs.push([sd * 0.5, 0.39, 0.15], [sd * 0.66, -0.06, 0.08], [sd * 0.66, -0.18, 0.08], [sd * 0.34, 0.58, 0.14], [sd * 0.45, 0.5, 0.15]);
  let best = [-0.4, 0.16], bs = -9;
  for (let uu = -0.6; uu <= 0.601; uu += 0.04) for (let vv = -0.2; vv <= 0.501; vv += 0.04) {
    const rr = Math.hypot(uu, vv); if (rr < 0.38 || rr > R0 - 0.15 || Math.abs(uu) < 0.26) continue;
    let sc = 9; for (const [ou, ov, or] of obs) sc = Math.min(sc, Math.hypot(uu - ou, vv - ov) - or);
    sc -= 0.4 * Math.abs(vv - 0.2);
    if (sc > bs) { bs = sc; best = [uu, vv]; }
  }
  const STAINS = [stAt(sA0 * 0.55, 0.05, 0.036, 0), stAt(-sA0 * 0.52, 0.16, 0.03, 1), stAt(0.04 * sA0, 0.64, 0.035, 0), stAt(best[0], best[1], 0.04, 2)];
  const elb = [];                              // elbow rests: two per seat, a little in from the edge
  for (let i = 0; i < n; i++) { const a = seatAng(i); for (const s of [-1, 1]) { const b = a + s * 0.3; elb.push(new THREE.Vector2(Math.sin(b) * (R0 - 0.17), Math.cos(b) * (R0 - 0.17))); } }
  const cr = [];                               // creases: where the skirt's pleats start, the deepest valleys of the pleat wave
  { const ex = []; for (let i = 0; i < 720; i++) { const a = i / 720 * TAU, w0 = WAVE(a - 0.0087), w1 = WAVE(a), w2 = WAVE(a + 0.0087); if (w1 < w0 && w1 <= w2) ex.push([w1, a]); }
    ex.sort((p, q) => p[0] - q[0]); for (const [, a] of ex.slice(0, 18)) cr.push(a); while (cr.length < 18) cr.push(0); cr.length = 18; }
  const cells = Math.max(2, Math.round(TAU * R0 / (CELLM * 2)));
  const u = { R: R0, st: STAINS, elb, cr, cell: TAU * R0 / (2 * cells), top: Y0 - roll };

  // ---- the top: a flat fan to the edge of the plain, then six rings rolling over the edge
  {
    const flatEnd = R0 + 0.01 - roll, RING = 8;
    const prof = [[flatEnd, Y0]];
    for (let k = 1; k <= RING; k++) { const f = k / RING * PI / 2; prof.push([flatEnd + roll * Math.sin(f), Y0 - roll * (1 - Math.cos(f))]); }
    const pos = [0, Y0, 0], idx = [];
    for (const [r, y] of prof) for (let i = 0; i <= SEG; i++) { const a = i / SEG * TAU; pos.push(Math.sin(a) * r, y, Math.cos(a) * r); }
    for (let i = 0; i < SEG; i++) idx.push(0, 1 + i, 1 + i + 1);
    for (let k = 0; k < prof.length - 1; k++) for (let i = 0; i < SEG; i++) { const a = 1 + k * (SEG + 1) + i, b = a + 1, c = a + SEG + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    const g = keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const top = new THREE.Mesh(g, keep(mat('top', u, st))); root.add(top);
  }
  // ---- the gold rope cord piped round the edge
  {
    const rg = new THREE.TorusGeometry(R0 + 0.0135, 0.0062, 6, 160); rg.rotateX(PI / 2); rg.translate(0, Y0 - roll * 0.56, 0);
    const uv = rg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 330, uv.getY(i) * 1);
    if (st && st.cord) root.add(new THREE.Mesh(keep(rg), keep(new THREE.MeshLambertMaterial({ color: st.cord }))));   // a wool-bound edge: a plain roll in the cloth's own colour
    else root.add(new THREE.Mesh(keep(rg), keep(MATS.satin({ map: ropeTex(), color: 0xf0c868 }))));
  }
  // ---- the skirt: hangs from the rolled rim, falls in soft pleats, ends in a wavy hem with a braid
  {
    const rows = 12, drop = CLOTH_DROP - roll + 0.002, rr0 = R0 + 0.01, y0 = Y0 - roll;
    const sp = [], sc = [], si = [], suv = [], trim = [];
    for (let r = 0; r <= rows; r++) {
      const v = r / rows;
      for (let i = 0; i <= SEG; i++) {
        const a = i / SEG * TAU, wave = WAVE(a);
        const fold = wave * (st && st.fold != null ? st.fold : 0.034) * Math.pow(v, 1.5);
        const Rr = rr0 + 0.026 * v * v + 0.004 * Math.sin(Math.min(1, v * 4) * PI / 2) + fold;
        const y = y0 - v * drop - (r === rows ? (st && st.hem ? st.hem(a, wave) : (0.5 + 0.5 * wave) * 0.014) : 0);
        sp.push(Math.sin(a) * Rr, y, Math.cos(a) * Rr);
        suv.push(i / SEG * 2 * cells * u.cell, y);                 // arc length along the rim (whole cells round), height
        const braid = r >= rows - (st && st.trimRows || 1) ? 1 : 0;
        // the pleats shade by how deep they are (valleys dark) and the hem's last rows by the braid's own darker band
        const shade = (1 - 0.34 * v) * (1 + wave * 0.28 * v) * (r >= rows - 2 && r < rows - 1 ? 0.72 : 1);
        sc.push(shade, shade, shade); trim.push(braid);
      }
    }
    for (let r = 0; r < rows; r++) for (let i = 0; i < SEG; i++) { const a = r * (SEG + 1) + i, b = a + 1, c = a + SEG + 1, d = c + 1; si.push(a, c, b, b, c, d); }
    const sg = keep(new THREE.BufferGeometry()); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); sg.setAttribute('color', new THREE.Float32BufferAttribute(sc, 3));
    sg.setAttribute('uv', new THREE.Float32BufferAttribute(suv, 2)); sg.setAttribute('aTrim', new THREE.Float32BufferAttribute(trim, 1)); sg.setIndex(si); sg.computeVertexNormals();
    root.add(new THREE.Mesh(sg, keep(mat('skirt', u, st))));
    if (st && st.fringe) st.fringe(root, keep, { R0, y0, drop, rr0, rows, WAVE, u });
  }
  void clothCol;
}

// the white plastic legs below the cloth, with a square brace between them and rubber feet
export function buildLegs(root, keep = (o) => o) {
  const m = new Mesher();
  const P = []; for (let k = 0; k < 4; k++) { const a = k * PI / 2 + PI / 4; P.push(a); m.rod([Math.sin(a) * 0.35, TABLE_Y - 0.1, Math.cos(a) * 0.35], [Math.sin(a) * 0.5, 0.012, Math.cos(a) * 0.5], 0.03, { color: 0xeeeeea, grad: 0.3, seg: 8 }); }
  for (const a of P) m.cyl(0.036, 0.034, 0.016, 8, { x: Math.sin(a) * 0.5, y: 0.008, z: Math.cos(a) * 0.5, color: 0x5e5e5c, grad: 0 });
  const hy = 0.27, rr = 0.35 + 0.15 * (TABLE_Y - 0.1 - hy) / (TABLE_Y - 0.1);       // the brace: where the legs are at hy
  for (let k = 0; k < 4; k++) { const a = P[k], b = P[(k + 1) % 4]; m.rod([Math.sin(a) * rr, hy, Math.cos(a) * rr], [Math.sin(b) * rr, hy, Math.cos(b) * rr], 0.0125, { color: 0xe4e4dc, grad: 0.25, seg: 6 }); }
  m.cyl(0.4, 0.4, 0.02, 24, { y: TABLE_Y - 0.16, color: 0xdcdcd4, grad: 0.3 });          // the table's under-ring, seen through the hem gap
  root.add(new THREE.Mesh(keep(m.build()), keep(lambert())));
}

// the dark wooden legs of a flat's table (the room's cloths): the same four legs, the same brace and under-ring as the plastic ones, turned wood
export function buildWoodLegs(root, keep = (o) => o, col = 0x3a2214) {
  const m = new Mesher();
  const P = []; for (let k = 0; k < 4; k++) { const a = k * PI / 2 + PI / 4; P.push(a); m.rod([Math.sin(a) * 0.35, TABLE_Y - 0.1, Math.cos(a) * 0.35], [Math.sin(a) * 0.5, 0.012, Math.cos(a) * 0.5], 0.032, { color: col, grad: 0.3, seg: 8 }); }
  for (const a of P) m.cyl(0.04, 0.036, 0.02, 8, { x: Math.sin(a) * 0.5, y: 0.01, z: Math.cos(a) * 0.5, color: 0x1c110a, grad: 0 });
  const hy = 0.27, rr = 0.35 + 0.15 * (TABLE_Y - 0.1 - hy) / (TABLE_Y - 0.1);
  for (let k = 0; k < 4; k++) { const a = P[k], b = P[(k + 1) % 4]; m.rod([Math.sin(a) * rr, hy, Math.cos(a) * rr], [Math.sin(b) * rr, hy, Math.cos(b) * rr], 0.014, { color: 0x4a2c18, grad: 0.25, seg: 6 }); }
  m.cyl(0.4, 0.4, 0.02, 24, { y: TABLE_Y - 0.16, color: 0x2a190e, grad: 0.3 });
  root.add(new THREE.Mesh(keep(m.build()), keep(lambert())));
}

// the soft shadow where the hem meets the grass: a dark ring that follows the pleats, and a blob under each foot
export function buildGroundShadow(root, keep = (o) => o, tint = [0.02, 0.03, 0.02]) {
  const R0 = TABLE_R, SEG = 96, rows = [[-0.30, 0.38], [-0.10, 0.52], [0.0, 0.55], [0.07, 0.34], [0.15, 0.15], [0.26, 0.04], [0.38, 0.0]]; // [metres past the hem, opacity]
  const pos = [], col = [], idx = [];
  for (let k = 0; k < rows.length; k++) for (let i = 0; i <= SEG; i++) {
    const a = i / SEG * TAU, hem = R0 + 0.036 + WAVE(a) * 0.026, r = Math.max(0.05, hem + rows[k][0]);
    pos.push(Math.sin(a) * r, 0.0135, Math.cos(a) * r); col.push(tint[0], tint[1], tint[2], rows[k][1]);
  }
  for (let k = 0; k < rows.length - 1; k++) for (let i = 0; i < SEG; i++) { const a = k * (SEG + 1) + i, b = a + 1, c = a + SEG + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
  for (let j = 0; j < 4; j++) { // a foot: a small fan
    const a = j * PI / 2 + PI / 4, cx = Math.sin(a) * 0.5, cz = Math.cos(a) * 0.5, b0 = pos.length / 3;
    pos.push(cx, 0.0138, cz); col.push(tint[0], tint[1], tint[2], 0.7);
    for (let t = 0; t < 8; t++) { const q = t / 8 * TAU; pos.push(cx + Math.sin(q) * 0.075, 0.0138, cz + Math.cos(q) * 0.075); col.push(tint[0], tint[1], tint[2], 0); }
    for (let t = 0; t < 8; t++) idx.push(b0, b0 + 1 + t, b0 + 1 + (t + 1) % 8);
  }
  const g = keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(idx);
  const mesh = new THREE.Mesh(g, keep(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide })));
  mesh.renderOrder = 1; root.add(mesh);
}

// the stadium's table dress, the three in one: the gingham top and skirt, the white legs, the shadow ring on the grass (table.js; the room's placeholder cloth is this too)
export function stadiumCloth(g, c) { buildCloth(g, c); buildLegs(g, c.keep); buildGroundShadow(g, c.keep); }

export { DECK };
