// The table set: the cloth (a smooth rolled rim, a faint weave, a skirt with pleats and a hem), the white
// plastic legs, soft shadows under the table, and the props that belong at a card table with friends: beer
// bottles with a glass highlight and a label, a bowl of sunflower seeds with shells, an ashtray with butts,
// a lighter, keys, a phone with a lit screen, a bottle opener, beer mats. Built once per table (table.js).
//
// Rules it keeps: the cloth's top stays exactly at TABLE_Y + 0.002 (cards lie on it); nothing goes in the
// pile's heap, on the deck, or where the turn marker, the chip, the wanted-symbol token and the penalty card
// sit (the props stand at the two sides, beside the viewer); tall things stand at the outer edge where
// they hide nothing on the table; everything has a soft contact shadow.
// Cost: 6 draws (cloth top, skirt, legs + props matte, props glossy, flats with textures, decals) + the
// phone's screen.

import * as THREE from 'three';
import { Mesher, lambert, canvasTex, rng } from './gfx.js';
import { TABLE_Y, TABLE_R, CLOTH_DROP, seatAngle, DECK } from './rig.js';

const PI = Math.PI, TAU = PI * 2;

// ------------------------------------------------------------------------------------------------ textures (made once, kept)
let CLOTH_TEX = null, ATLAS = null, SOFT = null;
function clothTex() {
  if (CLOTH_TEX) return CLOTH_TEX;
  CLOTH_TEX = canvasTex(128, 128, (x, w, h) => {
    const img = x.createImageData(w, h), d = img.data, r = rng(5);
    // a fine plain weave in the dark red: threads 4 px wide, over and under in a checker, a little noise
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const over = (((i >> 2) + (j >> 2)) & 1) === 0;
      const tx = 0.5 + 0.5 * Math.cos((i + 0.5) * PI / 2), ty = 0.5 + 0.5 * Math.cos((j + 0.5) * PI / 2);
      const t = over ? tx : ty, k = 0.9 + 0.13 * t + (r() - 0.5) * 0.05;
      // a two-tone red gingham under the weave: the cells where both bands cross are the lightest, the plain ones the darkest
      const gx = (i >> 5) & 1, gy = (j >> 5) & 1, gs = gx + gy, cr = [164, 178, 192][gs], cg = [30, 38, 50][gs], cb = [42, 50, 62][gs];
      const o = (j * w + i) * 4; d[o] = Math.min(255, cr * k); d[o + 1] = Math.min(255, cg * k); d[o + 2] = Math.min(255, cb * k); d[o + 3] = 255;
    }
    x.putImageData(img, 0, 0);
  }, { repeat: [1, 1] });
  CLOTH_TEX.wrapS = CLOTH_TEX.wrapT = THREE.RepeatWrapping; CLOTH_TEX.anisotropy = 8;
  return CLOTH_TEX;
}
// four 128-square tiles: a beer mat, another beer mat, a phone screen, a pack of cigarettes
function atlas() {
  if (ATLAS) return ATLAS;
  ATLAS = canvasTex(512, 128, (x, w, h) => {
    x.fillStyle = '#e6dcc0'; x.fillRect(0, 0, 512, 128);
    // 0: a beer mat: cream card, a red ring, a gold star, a word
    x.save(); x.translate(64, 64); x.fillStyle = '#f3e8c8'; x.beginPath(); x.arc(0, 0, 62, 0, TAU); x.fill();
    x.strokeStyle = '#b8261c'; x.lineWidth = 9; x.beginPath(); x.arc(0, 0, 52, 0, TAU); x.stroke();
    x.strokeStyle = '#2a2a2a'; x.lineWidth = 2; x.beginPath(); x.arc(0, 0, 44, 0, TAU); x.stroke();
    x.fillStyle = '#d9a52a'; x.beginPath(); for (let i = 0; i < 10; i++) { const a = i * PI / 5 - PI / 2, rr = i % 2 ? 11 : 24; x.lineTo(Math.cos(a) * rr, Math.sin(a) * rr - 8); } x.closePath(); x.fill();
    x.fillStyle = '#b8261c'; x.font = '900 17px "Arial Black", Arial, sans-serif'; x.textAlign = 'center'; x.fillText('PIVO', 0, 34); x.restore();
    // 1: a green mat
    x.save(); x.translate(192, 64); x.fillStyle = '#e8f0e0'; x.beginPath(); x.arc(0, 0, 62, 0, TAU); x.fill();
    x.fillStyle = '#1f6a2c'; x.beginPath(); x.arc(0, 0, 54, 0, TAU); x.arc(0, 0, 40, 0, TAU, true); x.fill();
    x.fillStyle = '#1f6a2c'; x.font = '900 22px "Arial Black", Arial, sans-serif'; x.textAlign = 'center'; x.fillText('LAV', 0, 8); x.restore();
    // 2: a phone screen: a dark blue wallpaper, a clock, a notification
    const g = x.createLinearGradient(256, 0, 384, 128); g.addColorStop(0, '#1d3f8f'); g.addColorStop(1, '#0a1230');
    x.fillStyle = g; x.fillRect(260, 2, 124, 124);
    x.fillStyle = '#ffffff'; x.font = '700 34px Arial, sans-serif'; x.textAlign = 'center'; x.fillText('21:47', 322, 46);
    x.fillStyle = 'rgba(255,255,255,0.88)'; x.fillRect(274, 68, 96, 20); x.fillRect(274, 94, 96, 20);
    x.fillStyle = '#3a8a4a'; x.fillRect(278, 72, 12, 12); x.fillStyle = '#d04a4a'; x.fillRect(278, 98, 12, 12);
    // 3: a cigarette pack: red and white
    x.fillStyle = '#d8d4c8'; x.fillRect(388, 2, 124, 124); x.fillStyle = '#c0281e'; x.fillRect(388, 2, 124, 70);
    x.fillStyle = '#f4f0e0'; x.beginPath(); x.arc(450, 38, 20, 0, TAU); x.fill(); x.fillStyle = '#c0281e'; x.beginPath(); x.arc(450, 38, 11, 0, TAU); x.fill();
    x.fillStyle = '#2a2a2a'; x.fillRect(396, 88, 108, 6); x.fillRect(396, 102, 70, 6);
  });
  return ATLAS;
}
export function softTex() {
  if (SOFT) return SOFT;
  SOFT = canvasTex(64, 64, (x, w, h) => {
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    for (const [s, a] of [[0, 0.95], [0.3, 0.84], [0.55, 0.5], [0.78, 0.17], [1, 0]]) g.addColorStop(s, `rgba(0,0,0,${a})`);
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  });
  return SOFT;
}
const remapUV = (geo, tile) => { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, (uv.getX(i) + tile) / 4); return geo; };

// ------------------------------------------------------------------------------------------------
// where things stand, for the people who use them (social.js: a seed from the bowl), set by buildTableSet
export const SPOTS = { seedBowl: null, ember: null };
export function buildTableSet(root, n, you) {
  const own = []; // geometries and materials to free
  const keep = (o) => { own.push(o); return o; };
  const ya = seatAngle(you, n), tx = Math.sin(ya), tz = Math.cos(ya), rx = Math.cos(ya), rz = -Math.sin(ya);
  const at = (u, v) => [rx * u + tx * v, rz * u + tz * v];             // (right, toward you) -> world x, z
  const R0 = TABLE_R, Y0 = TABLE_Y + 0.002;                             // the cloth's top surface

  // ---------------------------------------------------------------- the cloth: top with a rolled rim, then the skirt
  const clothCol = new THREE.Color(0x861824), trimCol = new THREE.Color(0xd2a864);
  {
    const SEG = 192, roll = 0.03;
    // the top: rings from the middle to the rim, the last ones rolling over the edge (smooth, no facets)
    const prof = [];                                              // [r, y]
    for (const r of [0, 0.12, 0.26, 0.4, 0.52, 0.62]) prof.push([Math.min(r, R0 - roll - 0.02), Y0]);
    const flatEnd = R0 + 0.01 - roll;
    prof.push([flatEnd, Y0]);
    for (let k = 1; k <= 6; k++) { const f = k / 6 * PI / 2; prof.push([flatEnd + roll * Math.sin(f), Y0 - roll * (1 - Math.cos(f))]); }
    // drop duplicates
    const rings = prof.filter((p, i) => i === 0 || Math.abs(p[0] - prof[i - 1][0]) > 1e-5 || Math.abs(p[1] - prof[i - 1][1]) > 1e-5);
    const pos = [], uv = [], idx = [];
    for (const [r, y] of rings) for (let i = 0; i <= SEG; i++) { const a = i / SEG * TAU, x = Math.sin(a) * r, z = Math.cos(a) * r; pos.push(x, y, z); uv.push(x * 5.4, z * 5.4); }
    for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < SEG; i++) { const a = k * (SEG + 1) + i, b = a + 1, c = a + SEG + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    const g = keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    // the middle ring's normals must point straight up (computeVertexNormals on a flat fan is fine, but the pole is shared)
    // the middle of the cloth is calmer than its rim: the gingham fades to its average red where the pile and the deck lie, so a
    // card's corner mark never fights the check (the rim, where nothing lies but arms and props, keeps the full pattern)
    const topMat = keep(new THREE.MeshLambertMaterial({ map: clothTex(), emissive: 0x340b10 }));
    // (polish round) a cloth that has been used: the fold lines of the packet it came in, two cold bottle rings and a cigarette burn
    const stAt = (u, v, w, z) => { const p = at(u, v); return new THREE.Vector4(p[0], p[1], w, z); };
    const dh0 = (x, z, pad) => Math.abs(x - DECK.x) < 0.114 + pad && Math.abs(z - DECK.z) < 0.082 + pad;
    const sA0 = dh0(...at(-0.5, 0.2), 0.12) || dh0(...at(-0.62, -0.04), 0.05) || dh0(...at(-0.5, 0.4), 0.06) || dh0(...at(0.5, 0.22), 0.07) || dh0(...at(0.62, -0.16), 0.05) || dh0(...at(0.4, 0.4), 0.06) ? 1 : -1;
    const STAINS = [stAt(sA0 * 0.55, 0.05, 0.036, 0), stAt(-sA0 * 0.52, 0.16, 0.03, 1), stAt(0.04 * sA0, 0.64, 0.035, 0)];
    topMat.onBeforeCompile = (sh) => {
      sh.uniforms.uR = { value: R0 }; sh.uniforms.uSt = { value: STAINS };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vCp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCp = position.xz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vCp; uniform float uR;')
        .replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.43, 0.019, 0.031) * (0.93 + 0.14 * dot(diffuseColor.rgb, vec3(0.3))), (1.0 - smoothstep(0.5, 0.97, length(vCp) / uR)) * 0.74);')
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 uSt[3];')
        .replace('#include <color_fragment>', `#include <color_fragment>
        { vec2 cp = vCp;
          float cs = cos(0.23), sn = sin(0.23); vec2 q = vec2(cs * cp.x + sn * cp.y, -sn * cp.x + cs * cp.y);
          float d1 = abs(q.x - 0.21), d2 = abs(q.y + 0.07);
          float cr = exp(-pow(d1 / 0.0045, 2.0)) + exp(-pow(d2 / 0.0045, 2.0));
          float cl = exp(-pow((q.x - 0.21 - 0.011) / 0.005, 2.0)) + exp(-pow((q.y + 0.07 - 0.011) / 0.005, 2.0));
          diffuseColor.rgb *= 1.0 - 0.11 * cr + 0.08 * cl;
          for (int k = 0; k < 3; k++) {
            vec2 dd = cp - uSt[k].xy; float r = length(dd), rad = uSt[k].z;
            if (k == 1) { float burn = 1.0 - smoothstep(0.0075, 0.0105, r); float char = (1.0 - smoothstep(0.0105, 0.017, r)) * (smoothstep(0.0, 0.0105, r)); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.38, 0.30, 0.28), char * 0.7); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.05, 0.02, 0.015), burn); }
            else { float an = atan(dd.y, dd.x); float gap = 0.55 + 0.45 * sin(an * 2.0 + float(k) * 2.0); float band = smoothstep(rad - 0.0042, rad - 0.0012, r) * (1.0 - smoothstep(rad + 0.0012, rad + 0.0042, r)); float wet = (1.0 - smoothstep(rad - 0.004, rad, r)) * 0.025; diffuseColor.rgb *= 1.0 - 0.42 * band * gap - wet * 1.6; }
          }
        }`);
    };
    topMat.customProgramCacheKey = () => 'cloth-calm2';
    const top = new THREE.Mesh(g, topMat); root.add(top);
    // (polish round) a visible rim: a gold braid piped round the rolled edge, and a thin pale lip of the plastic top just showing under it
    { const rm = new Mesher(), rr0 = R0 + 0.011 + roll * 0.2, ry = Y0 - roll * 0.55;
      rm.torus(rr0, 0.0055, { y: ry, rx: PI / 2, color: 0xe2b860, color2: 0xf6d68a, grad: 0.1 }, 6, 96);
      rm.torus(rr0 + 0.0035, 0.0022, { y: ry + 0.0075, rx: PI / 2, color: 0xf2dca0, grad: 0 }, 4, 96);
      root.add(new THREE.Mesh(keep(rm.build()), keep(new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0x7a6a40, shininess: 40 })))); }
    // the skirt: hangs from the rolled rim, falls in soft pleats, ends in a wavy hem with a braid
    const rows = 12, drop = CLOTH_DROP - roll + 0.002, rr0 = R0 + 0.01, y0 = Y0 - roll;
    const sp = [], sc = [], si = [];
    for (let r = 0; r <= rows; r++) {
      const v = r / rows;
      for (let i = 0; i <= SEG; i++) {
        const a = i / SEG * TAU;
        const wave = Math.sin(a * 11) * 0.55 + Math.sin(a * 5 + 1.3) * 0.3 + Math.sin(a * 23 + 0.4) * 0.15; // (polish round: fewer, deeper, softer pleats, they were fine ripples)
        const fold = wave * 0.034 * Math.pow(v, 1.5);
        const R = rr0 + 0.026 * v * v + 0.004 * Math.sin(Math.min(1, v * 4) * PI / 2) + fold;
        const y = y0 - v * drop - (r === rows ? (0.5 + 0.5 * wave) * 0.014 : 0);
        sp.push(Math.sin(a) * R, y, Math.cos(a) * R);
        const braid = r >= rows - 1 ? 1 : 0;
        const shade = (1 - 0.3 * v) * (1 + wave * 0.3 * v) * (r >= rows - 2 && r < rows - 1 ? 0.7 : 1);
        const c = braid ? trimCol : clothCol;
        sc.push(c.r * shade * (braid ? 0.8 : 1), c.g * shade * (braid ? 0.8 : 1), c.b * shade * (braid ? 0.8 : 1));
      }
    }
    for (let r = 0; r < rows; r++) for (let i = 0; i < SEG; i++) { const a = r * (SEG + 1) + i, b = a + 1, c = a + SEG + 1, d = c + 1; si.push(a, c, b, b, c, d); }
    const sg = keep(new THREE.BufferGeometry()); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); sg.setAttribute('color', new THREE.Float32BufferAttribute(sc, 3)); sg.setIndex(si); sg.computeVertexNormals();
    root.add(new THREE.Mesh(sg, keep(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: 0x180406 }))));
  }

  // ---------------------------------------------------------------- the white plastic legs below the cloth
  {
    const m = new Mesher();
    for (let k = 0; k < 4; k++) { const a = k * PI / 2 + PI / 4; m.rod([Math.sin(a) * 0.35, TABLE_Y - 0.1, Math.cos(a) * 0.35], [Math.sin(a) * 0.5, 0, Math.cos(a) * 0.5], 0.03, { color: 0xeeeeea, grad: 0.3, seg: 8 }); }
    for (let k = 0; k < 4; k++) { const a = k * PI / 2 + PI / 4; m.cyl(0.036, 0.036, 0.016, 8, { x: Math.sin(a) * 0.5, y: 0.008, z: Math.cos(a) * 0.5, color: 0x6a6a68, grad: 0 }); }
    m.cyl(0.4, 0.4, 0.02, 24, { y: TABLE_Y - 0.16, color: 0xdcdcd4, grad: 0.3 });          // the table's under-ring, seen through the hem gap
    root.add(new THREE.Mesh(keep(m.build()), keep(lambert())));
  }

  // ---------------------------------------------------------------- the props
  const M = new Mesher(), G = new Mesher(), F = new Mesher();       // matte, glossy, flat with a texture
  const decals = [];                                                  // [x, z, w, d, opacity, yaw] on the cloth
  const rnd = rng(n * 31 + you + 7);
  // the key light comes from behind and to the right of you, so shadows fall forward and to the left
  const kx = -(tx * 0.89 + rx * 0.45), kz = -(tz * 0.89 + rz * 0.45);
  const shadow = (x, z, w, d, op, h = 0.02, yaw = 0) => decals.push([x + kx * h * 0.7, z + kz * h * 0.7, w, d, op, yaw]);
  const deckHit = (x, z, pad) => Math.abs(x - DECK.x) < 0.114 + pad && Math.abs(z - DECK.z) < 0.082 + pad;
  // a prop is built around (x, z) turned by yaw: local parts are given in its own frame
  const frame = (x0, z0, yaw, y0 = Y0) => {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const P = (lx, lz) => [x0 + lx * c + lz * s, z0 - lx * s + lz * c];
    return {
      P, y0,
      pt: (lx, ly, lz) => { const p = P(lx, lz); return [p[0], y0 + ly, p[1]]; },
      add(Mz, geo, o) { const p = P(o.x || 0, o.z || 0); return Mz.add(geo, { ...o, x: p[0], z: p[1], y: y0 + (o.y || 0), ry: (o.ry || 0) + yaw }); },
      cyl(Mz, rt, rb, h, seg, o) { return this.add(Mz, new THREE.CylinderGeometry(rt, rb, h, seg), o); },
      box(Mz, w, h, d, o) { return this.add(Mz, new THREE.BoxGeometry(w, h, d), o); },
      sphere(Mz, r, o, ws = 10, hs = 6) { return this.add(Mz, new THREE.SphereGeometry(r, ws, hs), o); },
      torus(Mz, Rr, r, o, rs = 6, ts = 18) { return this.add(Mz, new THREE.TorusGeometry(Rr, r, rs, ts), o); },
      lathe(Mz, pts, o, seg = 18) { return this.add(Mz, new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), seg), o); },
      rod(Mz, a, b, r, o) { return Mz.rod(this.pt(...a), this.pt(...b), r, o); },
    };
  };

  // ---- a beer bottle: a lathe body with a label, a gold foil neck, a crown cap, a glass highlight; stands on a beer mat
  function bottle(u, v, kind) {
    const [x, z] = at(u, v), f = frame(x, z, rnd() * TAU), amber = kind === 0;
    const body = amber ? 0x7a3a0c : 0x1f6a2c, body2 = amber ? 0xa85a18 : 0x3a8a44, mat = amber ? 0 : 1;
    // the mat
    const mg = new THREE.CircleGeometry(0.056, 28); mg.rotateX(-PI / 2); remapUV(mg, mat);
    f.add(F, mg, { y: 0.0045, color: 0xffffff, grad: 0 });
    f.cyl(M, 0.056, 0.056, 0.0045, 28, { y: 0.00225, color: amber ? 0xe8dcc0 : 0xdce8d0, grad: 0 });
    const prof = [[0, 0.005], [0.031, 0.005], [0.039, 0.012], [0.0415, 0.03], [0.0415, 0.135], [0.039, 0.158], [0.031, 0.185], [0.022, 0.212], [0.0185, 0.232], [0.0178, 0.262], [0.0198, 0.27], [0.0198, 0.277], [0, 0.277]];
    f.lathe(G, prof, { color: body, color2: body2, grad: 0.5 }, 18);
    f.cyl(G, 0.0425, 0.0425, 0.078, 18, { y: 0.088, color: amber ? 0xf2e4bc : 0xe8f2dc, grad: 0.15 });                    // the label
    f.cyl(G, 0.0432, 0.0432, 0.016, 18, { y: 0.066, color: amber ? 0xc0281c : 0x1f6a2c, grad: 0.1 });                     // a band on it
    f.cyl(G, 0.0432, 0.0432, 0.006, 18, { y: 0.12, color: amber ? 0x2a2a2a : 0xd8b030, grad: 0 });
    f.cyl(G, 0.0198, 0.0198, 0.032, 12, { y: 0.249, color: amber ? 0xd8b020 : 0xc8d0c8, grad: 0.1 });                     // the foil neck
    f.cyl(G, 0.0225, 0.0225, 0.01, 12, { y: 0.279, color: amber ? 0xd8b020 : 0xc0c0c0, grad: 0 });                          // the crown cap
    // the highlight: two thin pale strips on the side facing the key light (glass)
    const hx = -kx, hz = -kz, hl = Math.hypot(hx, hz), ux = hx / hl, uz = hz / hl;
    const hp = (rr, y) => [x + ux * rr, f.y0 + y, z + uz * rr];
    G.rod(hp(0.0412, 0.02), hp(0.0412, 0.036), 0.0025, { color: 0xfff2d0, grad: 0, seg: 4 });
    G.rod(hp(0.0392, 0.152), hp(0.0312, 0.18), 0.0026, { color: 0xfff2d0, grad: 0, seg: 4 });
    G.rod(hp(0.0176, 0.216), hp(0.0172, 0.256), 0.0022, { color: 0xfff6dc, grad: 0, seg: 4 });
    shadow(x, z, 0.2, 0.2, 0.5, 0.1);
  }

  // ---- a bowl of sunflower seeds: a ceramic bowl heaped with seeds, shells round it, a saucer of shells
  function seedBowl(u, v) {
    const [x, z] = at(u, v), f = frame(x, z, 0.4);
    const prof = [[0, 0.0], [0.048, 0.0], [0.062, 0.012], [0.095, 0.05], [0.102, 0.062], [0.098, 0.066], [0.09, 0.058], [0.06, 0.02], [0, 0.014]];
    f.lathe(G, prof, { color: 0xf4f2ea, color2: 0xffffff, grad: 0.25 }, 24);
    f.torus(G, 0.099, 0.0045, { y: 0.056, rx: PI / 2, color: 0x2a5ab8, grad: 0 }, 5, 24);
    f.sphere(M, 0.088, { y: 0.026, sy: 0.55, color: 0x2e2a26, grad: 0.4 }, 16, 8);              // the heap, dark
    for (let k = 0; k < 46; k++) {                                                                  // the seeds on it: grey, black, white stripes
      const a = rnd() * TAU, r = Math.sqrt(rnd()) * 0.078, hh = 0.026 + Math.sqrt(Math.max(0, 1 - (r / 0.088) ** 2)) * 0.048;
      f.sphere(M, 0.0075, { x: Math.cos(a) * r, y: hh, z: Math.sin(a) * r, sx: 0.55, sz: 1.3, sy: 0.6, ry: rnd() * PI, rx: (rnd() - 0.5) * 0.7, color: rnd() < 0.34 ? 0xe4e0d4 : rnd() < 0.5 ? 0x3a3a38 : 0x6a6a64, grad: 0 }, 6, 4);
    }
    for (let k = 0; k < 24; k++) { const a = rnd() * TAU, r = 0.115 + Math.pow(rnd(), 0.8) * 0.14; f.sphere(M, 0.008, { x: Math.cos(a) * r, y: 0.0022, z: Math.sin(a) * r, sx: 0.55, sy: 0.22, sz: 1.3, ry: rnd() * PI, color: rnd() < 0.5 ? 0xcfc8b8 : 0x4a443c, grad: 0 }, 5, 3); }
    // a saucer for the shells, heaped
    f.cyl(G, 0.052, 0.04, 0.012, 16, { x: 0.0, z: 0.2, y: 0.006, color: 0xd8d4c8, grad: 0.2 });
    for (let k = 0; k < 16; k++) { const a = rnd() * TAU, r = Math.sqrt(rnd()) * 0.04; f.sphere(M, 0.008, { x: Math.cos(a) * r, y: 0.014 + rnd() * 0.006, z: 0.2 + Math.sin(a) * r, sx: 0.6, sy: 0.3, sz: 1.3, ry: rnd() * PI, color: rnd() < 0.5 ? 0xcfc8b8 : 0x4a443c, grad: 0 }, 5, 3); }
    shadow(x, z, 0.3, 0.3, 0.55, 0.06);
    const sp = f.P(0, 0.2); shadow(sp[0], sp[1], 0.14, 0.14, 0.4, 0.01);
  }

  // ---- an ashtray with butts, a lit cigarette resting on it, and a pack and a lighter beside it
  function ashtray(u, v, sd) {
    const [x, z] = at(u, v), f = frame(x, z, 0.8);
    f.cyl(G, 0.068, 0.062, 0.03, 20, { y: 0.015, color: 0x7cc0c8, color2: 0xb8e0e4, grad: 0.3 });
    f.cyl(G, 0.052, 0.052, 0.004, 20, { y: 0.03, color: 0x585b58, grad: 0 });                        // the ash
    for (let k = 0; k < 3; k++) { const a = k * TAU / 3 + 0.5; f.box(G, 0.02, 0.012, 0.03, { x: Math.cos(a) * 0.066, z: Math.sin(a) * 0.066, y: 0.034, ry: -a, color: 0x7cc0c8, grad: 0 }); } // the rest notches
    for (let k = 0; k < 5; k++) { const a = rnd() * TAU, r = 0.012 + rnd() * 0.03; const p = [Math.cos(a) * r, 0.034, Math.sin(a) * r], q = [p[0] + Math.cos(a + 1) * 0.026, 0.037, p[2] + Math.sin(a + 1) * 0.026];
      f.rod(M, p, q, 0.0055, { color: 0xf0ece0, grad: 0, seg: 5 }); f.rod(M, p, [p[0] + (q[0] - p[0]) * 0.3, 0.035, p[2] + (q[2] - p[2]) * 0.3], 0.0058, { color: 0xd89a40, grad: 0, seg: 5 }); }
    f.rod(M, [-0.05, 0.036, -0.035], [0.1, 0.052, -0.07], 0.0052, { color: 0xf2f0e6, grad: 0, seg: 5 });  // a lit one across the rim
    f.sphere(G, 0.0055, { x: 0.1, y: 0.052, z: -0.07, color: 0xff7a20, grad: 0 }, 6, 4);
    EMBER = f.pt(0.1, 0.056, -0.07); // (polish round) where the smoke starts
    shadow(x, z, 0.19, 0.19, 0.5, 0.025);
    // the pack, flat on the cloth
    const pk = at(u - sd * 0.12, v + 0.1), pf = frame(pk[0], pk[1], -0.5);
    // only the top face carries the print: a plane on top of a plain box
    pf.box(M, 0.058, 0.0145, 0.092, { y: 0.00725, color: 0xd8d4c8, grad: 0.1 });
    const tg = new THREE.PlaneGeometry(0.056, 0.09); tg.rotateX(-PI / 2); remapUV(tg, 3); pf.add(F, tg, { y: 0.0148, color: 0xffffff, grad: 0 });
    shadow(pk[0], pk[1], 0.1, 0.13, 0.4, 0.014);
    // the lighter
    const lg = at(u + sd * 0.04, v + 0.13), lf = frame(lg[0], lg[1], 0.9);
    lf.box(G, 0.027, 0.012, 0.075, { y: 0.006, color: 0xd8302a, color2: 0xf0584a, grad: 0.3 });
    lf.box(G, 0.027, 0.013, 0.018, { y: 0.0068, z: 0.045, color: 0xc0c4c8, grad: 0.1 });
    lf.cyl(G, 0.008, 0.008, 0.008, 8, { y: 0.015, z: 0.045, color: 0x98a0a8, grad: 0 });
    shadow(lg[0], lg[1], 0.06, 0.1, 0.4, 0.012);
  }

  // ---- keys on a ring with a plastic fob, a bottle opener
  function keys(u, v) {
    const [x, z] = at(u, v), f = frame(x, z, -0.7);
    f.torus(G, 0.014, 0.0026, { y: 0.003, rx: PI / 2, color: 0xc4c8cc, grad: 0 }, 5, 16);
    for (let k = 0; k < 3; k++) {
      const a = -0.5 + k * 0.5, L = 0.052 - k * 0.006, cx = Math.sin(a) * (0.012 + L / 2), cz = -Math.cos(a) * (0.012 + L / 2);
      f.box(G, 0.013, 0.0022, L, { x: cx, z: cz, y: 0.0022 + k * 0.0021, ry: a, color: k === 1 ? 0xd8b24a : 0xc8ccd0, grad: 0 });
      f.cyl(G, 0.0075, 0.0075, 0.0022, 10, { x: Math.sin(a) * (0.012 + L), z: -Math.cos(a) * (0.012 + L), y: 0.0022 + k * 0.0021, color: k === 1 ? 0xd8b24a : 0xc8ccd0, grad: 0 });
    }
    f.box(G, 0.02, 0.006, 0.034, { x: 0.026, z: 0.03, y: 0.003, ry: 0.4, color: 0xd02828, color2: 0xf05040, grad: 0.2 });   // the fob
    shadow(x, z, 0.14, 0.14, 0.36, 0.008);
  }
  function opener(u, v) {
    const [x, z] = at(u, v), f = frame(x, z, 2.2);
    f.box(G, 0.014, 0.0035, 0.092, { y: 0.00175, color: 0xc4c8cc, color2: 0xe8ecf0, grad: 0.1 });
    f.torus(G, 0.012, 0.0038, { y: 0.004, z: -0.05, rx: PI / 2, color: 0xc4c8cc, grad: 0 }, 5, 14);
    shadow(x, z, 0.06, 0.13, 0.34, 0.007);
  }
  function beerMat(u, v) {
    const [x, z] = at(u, v), f = frame(x, z, 0);
    const mg = new THREE.CircleGeometry(0.052, 28); mg.rotateX(-PI / 2); remapUV(mg, 0);
    f.add(F, mg, { y: 0.0044, color: 0xffffff, grad: 0 }); f.cyl(M, 0.052, 0.052, 0.0044, 28, { y: 0.0022, color: 0xe8dcc0, grad: 0 });
    shadow(x, z, 0.1, 0.1, 0.3, 0.004);
  }
  // ---- the phone, face up, its screen lit (the screen is its own small glowing mesh)
  let EMBER = null;
  const screens = new Mesher();
  function phone(u, v) {
    const [x, z] = at(u, v), f = frame(x, z, 0.35);
    f.box(G, 0.074, 0.0095, 0.15, { y: 0.00475, color: 0x20232e, color2: 0x30343e, grad: 0.1 });
    f.box(G, 0.01, 0.0098, 0.012, { x: -0.026, z: -0.054, y: 0.0048, color: 0x15161c, grad: 0 });  // the camera bump
    const sg = new THREE.PlaneGeometry(0.066, 0.138); sg.rotateX(-PI / 2); remapUV(sg, 2);
    const p = f.P(0, 0); screens.add(sg, { x: p[0], y: Y0 + 0.0099, z: p[1], ry: 0.35, color: 0xffffff, grad: 0 });
    shadow(x, z, 0.13, 0.21, 0.44, 0.01, 0.35);
  }

  // ---- the layout: two clusters at your two sides, tall things at the outer edge. If the deck is at a cluster
  // (a seat that is not seat 0 sees the deck at another side), the clusters swap sides.
  const blockedA = deckHit(...at(-0.5, 0.2), 0.12) || deckHit(...at(-0.62, -0.04), 0.05) || deckHit(...at(-0.5, 0.4), 0.06);
  const blockedB = deckHit(...at(0.5, 0.22), 0.07) || deckHit(...at(0.62, -0.16), 0.05) || deckHit(...at(0.4, 0.4), 0.06);
  const sA = blockedA || blockedB ? 1 : -1, sB = -sA;
  // (positions moved out to the rim by the view coder, 17 Dec: a clear ring round the pile and the deck)
  seedBowl(sA * 0.5, 0.39); SPOTS.seedBowl = at(sA * 0.5, 0.39); bottle(sA * 0.66, -0.06, 0); phone(sA * 0.34, 0.58);
  ashtray(sB * 0.5, 0.4, sB); bottle(sB * 0.66, -0.18, 1); keys(sB * 0.36, 0.58); // (polish round: the opener and the second beer mat went, the table was busy)
  // ---------------------------------------------------------------- the materials and meshes
  const glossy = keep(new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0x9a9a9a, shininess: 70, side: THREE.DoubleSide }));
  const addMesh = (mz, mat) => { const g = keep(mz.build()); const mesh = new THREE.Mesh(g, mat); root.add(mesh); return mesh; };
  addMesh(M, keep(lambert())); addMesh(G, glossy); addMesh(F, keep(lambert({ map: atlas() })));
  const scr = addMesh(screens, keep(new THREE.MeshBasicMaterial({ map: atlas(), vertexColors: true, toneMapped: false })));
  scr.visible = true;

  // ---------------------------------------------------------------- soft shadows: under the table on the grass, under every prop on the cloth
  {
    const mat = keep(new THREE.MeshBasicMaterial({ map: softTex(), vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, fog: true }));
    // on the grass: the table's own shadow (a wide dark pool under it, and a long soft streak away from the key light)
    const pos = [], uv = [], col = [], idx = [];
    const quad = (x, y, z, w, d, op, yaw) => {
      const c = Math.cos(yaw), s = Math.sin(yaw), b = pos.length / 3;
      for (const [qx, qz, qu, qv] of [[-1, -1, 0, 0], [1, -1, 1, 0], [1, 1, 1, 1], [-1, 1, 0, 1]]) { const lx = qx * w / 2, lz = qz * d / 2; pos.push(x + lx * c + lz * s, y, z - lx * s + lz * c); uv.push(qu, qv); col.push(0, 0, 0, op); }
      idx.push(b, b + 2, b + 1, b, b + 3, b + 2);
    };
    quad(0, 0.012, 0, 2.5, 2.5, 0.78, 0);
    quad(kx * 0.55, 0.012, kz * 0.55, 1.9, 1.5, 0.4, Math.atan2(kx, kz) + PI / 2);
    for (const [x, z, w, d, op, yaw] of decals) quad(x, Y0 + 0.0012, z, w, d, op, yaw);
    // under the deck (the pile's shadows are dynamic, in look.js: an empty cloth has no stain)
    quad(DECK.x + kx * 0.012, Y0 + 0.0012, DECK.z + kz * 0.012, 0.27, 0.21, 0.42, 0);
    const g = keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(idx);
    const mesh = new THREE.Mesh(g, mat); mesh.renderOrder = 1; root.add(mesh);
  }
  // ---------------------------------------------------------------- a wisp of smoke off the lit cigarette (polish round): six soft puffs that rise, widen and fade, each on its own clock
  const NP = 7, sPos = new Float32Array(NP * 3), sCol = new Float32Array(NP * 4), sGeo = keep(new THREE.BufferGeometry());
  sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3)); sGeo.setAttribute('aCol', new THREE.BufferAttribute(sCol, 4)); sGeo.setAttribute('size', new THREE.BufferAttribute(new Float32Array(NP), 1));
  const sMat = keep(new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { map: { value: softTex() }, scale: { value: 700 } },
    vertexShader: 'attribute float size; attribute vec4 aCol; varying vec4 vC; uniform float scale; void main() { vC = aCol; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = size * scale / -mv.z; gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform sampler2D map; varying vec4 vC; void main() { float a = texture2D(map, gl_PointCoord).a * vC.a; if (a < 0.004) discard; gl_FragColor = vec4(vC.rgb, a); }',
  }));
  const smoke = new THREE.Points(sGeo, sMat); smoke.frustumCulled = false; smoke.renderOrder = 3; root.add(smoke);
  let sT = 0; const sRnd = Array.from({ length: NP }, (_, i) => ({ ph: i / NP, wob: rnd() * TAU, dr: (rnd() - 0.5) * 0.02 }));
  function update(dt) {
    sT += dt;
    if (!EMBER) return;
    const sz = sGeo.attributes.size.array;
    for (let i = 0; i < NP; i++) {
      const r = sRnd[i], age = ((sT * 0.34 + r.ph) % 1);              // 0 at the ember .. 1 gone
      const h = age * 0.17, w = Math.sin(sT * 1.3 + r.wob + age * 5) * 0.012 * age + r.dr * age;
      sPos[i * 3] = EMBER[0] + w; sPos[i * 3 + 1] = EMBER[1] + h; sPos[i * 3 + 2] = EMBER[2] + Math.cos(sT * 0.9 + r.wob) * 0.008 * age;
      sz[i] = 0.03 + age * 0.07;
      const a = Math.min(1, age * 5) * (1 - age) * 0.9;
      sCol[i * 4] = 0.9; sCol[i * 4 + 1] = 0.92; sCol[i * 4 + 2] = 0.97; sCol[i * 4 + 3] = a;
    }
    sGeo.attributes.position.needsUpdate = true; sGeo.attributes.aCol.needsUpdate = true; sGeo.attributes.size.needsUpdate = true;
  }
  update(0);
  return { dispose() { for (const o of own) if (o && o.dispose) o.dispose(); }, keyDir: [kx, kz], update };
}
