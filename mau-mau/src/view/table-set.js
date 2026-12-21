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
import { TABLE_Y, TABLE_R, CLOTH_DROP, seatAngle, viewAngle, DECK } from './rig.js';
import { layoutFor, placeItem, radioSpot, phoneTurn, shiftedPlace } from './shared-layout.js';
import { paintPhone } from './phone-screen.js';
import { paintRadio, FACE_W, FACE_H, RADIO_BODY, RADIO_BUTTONS, RADIO_K, radioButtonMesh } from './radio-face.js';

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
// eight 128-square tiles: a beer mat, another beer mat, a phone screen, a pack of cigarettes, two bottle labels, a cannabis leaf
// (white on clear, tinted by the vertex colour), a pack of rolling papers. Wide things are drawn in their own aspect and squeezed
// into the square (tile()), the plane they sit on stretches them back.
function leafPath(x, cx, cy, S) { // the seven-fingered leaf, serrated, pointing up from (cx, cy); S = the middle finger's length
  for (const [ang, len, wid] of [[0, 1, 0.13], [-0.52, 0.86, 0.11], [0.52, 0.86, 0.11], [-1.02, 0.66, 0.09], [1.02, 0.66, 0.09], [-1.5, 0.42, 0.075], [1.5, 0.42, 0.075]]) {
    x.save(); x.translate(cx, cy); x.rotate(ang); x.beginPath(); x.moveTo(0, 0);
    for (let i = 1; i <= 12; i++) { const t = i / 12, ww = Math.sin(Math.PI * Math.pow(t, 0.75)) * wid * S * (1 + (i % 2 ? 0.22 : -0.1)); x.lineTo(-ww, -t * len * S); }
    x.lineTo(0, -len * S * 1.04);
    for (let i = 12; i >= 1; i--) { const t = i / 12, ww = Math.sin(Math.PI * Math.pow(t, 0.75)) * wid * S * (1 + (i % 2 ? 0.22 : -0.1)); x.lineTo(ww, -t * len * S); }
    x.closePath(); x.fill(); x.restore();
  }
  x.beginPath(); x.rect(cx - S * 0.035, cy - S * 0.02, S * 0.07, S * 0.3); x.fill(); // the stem
}
export function atlas() {
  if (ATLAS) return ATLAS;
  ATLAS = canvasTex(1024, 128, (x, w, h) => {
    x.fillStyle = '#e6dcc0'; x.fillRect(0, 0, 1024, 128);
    // draw one tile in its own aspect: fn(x) draws in a lw x lh box, which is squeezed into the 128 square
    const tile = (i, lw, lh, fn) => { x.save(); x.beginPath(); x.rect(i * 128, 0, 128, 128); x.clip(); x.translate(i * 128, 0); x.scale(128 / lw, 128 / lh); fn(); x.restore(); };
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
    // 2: a phone screen (portrait, drawn at its own proportions): a dusk wallpaper, the clock, a missed call from Vule, a message from Lerdi
    x.fillStyle = '#e6dcc0'; x.fillRect(256, 0, 128, 128);
    tile(2, 62, 128, () => {
      const g = x.createLinearGradient(0, 0, 62, 128); g.addColorStop(0, '#2a56c8'); g.addColorStop(0.55, '#5a2a9a'); g.addColorStop(1, '#14082e');
      x.fillStyle = g; x.fillRect(0, 0, 62, 128);
      x.fillStyle = 'rgba(255,140,60,0.5)'; x.beginPath(); x.arc(46, 120, 30, 0, TAU); x.fill();
      x.fillStyle = '#ffffff'; x.textAlign = 'center'; x.font = '800 22px Arial, sans-serif'; x.fillText('21:47', 31, 30);
      x.font = '600 7px Arial, sans-serif'; x.fillStyle = 'rgba(255,255,255,0.85)'; x.fillText('cet 17. dec', 31, 41);
      x.fillStyle = 'rgba(255,255,255,0.94)'; x.beginPath(); x.roundRect(4, 56, 54, 17, 4); x.fill(); x.beginPath(); x.roundRect(4, 78, 54, 17, 4); x.fill();
      x.fillStyle = '#d03030'; x.beginPath(); x.arc(13, 64.5, 5.5, 0, TAU); x.fill(); x.fillStyle = '#2f9a45'; x.beginPath(); x.arc(13, 86.5, 5.5, 0, TAU); x.fill();
      x.fillStyle = '#20202a'; x.textAlign = 'left'; x.font = '700 7px Arial, sans-serif'; x.fillText('VULE (7)', 23, 66); x.fillText('LERDI: gde si', 23, 88); // (his names, 17:57)
      x.fillStyle = 'rgba(255,255,255,0.13)'; x.beginPath(); x.moveTo(0, 0); x.lineTo(40, 0); x.lineTo(0, 70); x.closePath(); x.fill();   // a glint
    });
    // 3: a cigarette pack: red and white
    x.fillStyle = '#d8d4c8'; x.fillRect(388, 2, 124, 124); x.fillStyle = '#c0281e'; x.fillRect(388, 2, 124, 70);
    x.fillStyle = '#f4f0e0'; x.beginPath(); x.arc(450, 38, 20, 0, TAU); x.fill(); x.fillStyle = '#c0281e'; x.beginPath(); x.arc(450, 38, 11, 0, TAU); x.fill();
    x.fillStyle = '#2a2a2a'; x.fillRect(396, 88, 108, 6); x.fillRect(396, 102, 70, 6);
    // 4: a lager label (amber bottle): cream, a red shield with a gold star, JELEN, a red foot (drawn 224 x 128)
    tile(4, 224, 128, () => {
      x.fillStyle = '#f4e8c4'; x.fillRect(0, 0, 224, 128); x.fillStyle = '#b8261c'; x.fillRect(0, 0, 224, 14); x.fillRect(0, 108, 224, 20);
      x.fillStyle = '#d9a52a'; x.fillRect(0, 14, 224, 4); x.fillRect(0, 104, 224, 4);
      x.fillStyle = '#b8261c'; x.beginPath(); x.moveTo(82, 22); x.lineTo(142, 22); x.lineTo(142, 52); x.quadraticCurveTo(112, 74, 82, 52); x.closePath(); x.fill();
      x.fillStyle = '#f6c640'; x.beginPath(); for (let i = 0; i < 10; i++) { const a = i * PI / 5 - PI / 2, rr = i % 2 ? 6 : 15; x.lineTo(112 + Math.cos(a) * rr, 42 + Math.sin(a) * rr); } x.closePath(); x.fill();
      x.fillStyle = '#7a1a12'; x.font = '900 38px "Arial Black", Arial, sans-serif'; x.textAlign = 'center'; x.fillText('JELEN', 112, 94); // (his 17:59)
      x.fillStyle = '#f4e8c4'; x.font = '800 11px Arial, sans-serif'; x.fillText('SVETLO  0,5 L', 112, 122);
    });
    // 5: a green label (the green bottle): LAV
    tile(5, 224, 128, () => {
      x.fillStyle = '#1f6a2c'; x.fillRect(0, 0, 224, 128); x.strokeStyle = '#e8c040'; x.lineWidth = 4; x.strokeRect(8, 8, 208, 112);
      x.fillStyle = '#f4efd0'; x.beginPath(); x.arc(112, 56, 34, 0, TAU); x.fill(); x.fillStyle = '#1f6a2c'; x.beginPath(); x.arc(112, 56, 28, 0, TAU); x.fill();
      x.fillStyle = '#f4efd0'; x.font = '900 31px "Arial Black", Arial, sans-serif'; x.textAlign = 'center'; x.fillText('LAV', 112, 67);
      x.fillStyle = '#e8c040'; x.font = '800 12px Arial, sans-serif'; x.fillText('PREMIUM LAGER', 112, 112);
    });
    // 6: the leaf, white, to be tinted
    tile(6, 128, 128, () => { x.fillStyle = '#ffffff'; leafPath(x, 64, 100, 84); x.strokeStyle = 'rgba(150,170,140,0.9)'; x.lineWidth = 2; for (const [ang, len] of [[0, 1], [-0.52, 0.86], [0.52, 0.86], [-1.02, 0.66], [1.02, 0.66], [-1.5, 0.42], [1.5, 0.42]]) { x.save(); x.translate(64, 100); x.rotate(ang); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -len * 84 * 0.88); x.stroke(); x.restore(); } });
    // 7: a pack of rolling papers: kraft brown, a white window, a green leaf, ROLL (drawn 224 x 128)
    tile(7, 224, 128, () => {
      x.fillStyle = '#c99a58'; x.fillRect(0, 0, 224, 128); x.fillStyle = '#e8c27c'; x.fillRect(0, 0, 224, 10);
      x.fillStyle = '#f6f0dc'; x.beginPath(); x.roundRect(78, 14, 138, 100, 8); x.fill();
      x.fillStyle = '#2a8a3a'; leafPath(x, 40, 100, 62);
      x.fillStyle = '#1a1a1a'; x.font = '900 46px "Arial Black", Arial, sans-serif'; x.textAlign = 'center'; x.fillText('ROLL', 147, 70);
      x.fillStyle = '#d02828'; x.fillRect(92, 84, 110, 7); x.fillStyle = '#2a8a3a'; x.fillRect(92, 96, 110, 7);
    });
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
export const remapUV = (geo, tile) => { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, (uv.getX(i) + tile) / 8); return geo; };

// ------------------------------------------------------------------------------------------------
// where things stand, for the people who use them (social.js: a seed from the bowl), set by buildTableSet
export const SPOTS = { seedBowl: null, ember: null, gim: null, shots: {}, items: {} };
export function buildTableSet(root, n, you) {
  const own = []; // geometries and materials to free
  const keep = (o) => { own.push(o); return o; };
  // (the shared round, 17 Dec) the frame the props are built in is the ANCHOR's: ya/tx/tz/rx/rz are set to the angle of the place a prop stands at
  // (setAnchor), so a builder written for "right, toward you" builds at any angle round the table. The viewer's own frame stays in VYA/VTX/VTZ
  // (the labels turn to him, the key light is his).
  const VYA = seatAngle(you, n), VTX = Math.sin(VYA), VTZ = Math.cos(VYA);
  let ya = VYA, tx = VTX, tz = VTZ, rx = Math.cos(VYA), rz = -Math.sin(VYA);
  const setAnchor = (a) => { ya = a; tx = Math.sin(a); tz = Math.cos(a); rx = Math.cos(a); rz = -Math.sin(a); };
  const at = (u, v) => [rx * u + tx * v, rz * u + tz * v];             // (right, toward the anchor) -> world x, z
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
  let M = new Mesher(), G = new Mesher(), F = new Mesher();         // matte, glossy, flat with a texture
  const decals = [];                                                  // [x, z, w, d, opacity, yaw] on the cloth
  const rnd = rng(n * 31 + 7);   // (the same dice on every screen: the shells and the seeds lie alike)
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


  // ---- the props that move (the gimmicks round, 17 Dec): a few props are built as their OWN small meshes, centred on their own origin
  // (oy: the height they stand on), unturned (their yaw goes on the group), so gimmicks.js can lift, tip, spin and carry them
  const GIM = {};
  function solo(name, ox, oy, oz, yaw, build, hit) {
    const sv = [M, G, F]; M = new Mesher(); G = new Mesher(); F = new Mesher();
    try { build(); } finally { var parts = { M, G, F }; [M, G, F] = sv; }
    GIM[name] = { name, ox, oy, oz, yaw, parts, hit: hit || { r: 0.05, h: 0.03 } };
  }

  // ---- small helpers for the props (17 Dec props round)
  const GREENS = [0x1c5a22, 0x2a7a2a, 0x3a9232, 0x4aa63a, 0x62b83c, 0x8cc84e, 0x4a7a1e];
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  // a lumpy faceted nugget (an icosahedron, squashed and turned at random: flat-shaded, so it reads as a chunk)
  const nugget = (f, Mz, x, y, z, r, col, o = {}) => f.add(Mz, new THREE.IcosahedronGeometry(r, 0), { x, y, z, sx: o.sx ?? 1 + rnd() * 0.35, sy: o.sy ?? 0.72 + rnd() * 0.3, sz: o.sz ?? 1 + rnd() * 0.35, rx: rnd() * 3, ry: rnd() * 6.3, rz: rnd() * 3, color: col, grad: 0.12 });
  // a flat picture from the atlas lying on a surface (tile, size, and any Mesher options: x, z, y, ry, color tint)
  const decal = (f, tile, w, d, o) => { const g = new THREE.PlaneGeometry(w, d); g.rotateX(-PI / 2); remapUV(g, tile); return f.add(F, g, { color: 0xffffff, grad: 0, ...o }); };
  const faceCam = (x, z) => Math.atan2(VTX * 1.25 - x, VTZ * 1.25 - z);       // the direction from a point to your eye, as the angle round y

  // ---- a beer bottle: a lathe body, a printed label that faces you, a neck label, a gold foil neck, a crown cap, glints; on a beer mat
  function bottle(u, v, kind) {
    const [x, z] = at(u, v), f = frame(x, z, 0), amber = kind === 0, mat = amber ? 0 : 1;
    // the mat stays on the cloth when the bottle goes up
    const mg = new THREE.CircleGeometry(0.056, 28); mg.rotateX(-PI / 2); remapUV(mg, mat);
    f.add(F, mg, { y: 0.0049, color: 0xffffff, grad: 0 });   // (0.4 mm over the mat's top: the two at one height flickered)
    f.cyl(M, 0.056, 0.056, 0.0045, 28, { y: 0.00225, color: amber ? 0xe8dcc0 : 0xdce8d0, grad: 0 });
    // (the things round, 20 Dec) the bottle itself is a thing now: drawn where it is by src/view/things.js from its look (thing-looks.js); its mat stays here
    void bottleBody;
  }
  function bottleBody(u, v, kind) {
    const [x, z] = at(u, v), f = frame(x, z, 0), amber = kind === 0;
    const body = amber ? 0x5e2a08 : 0x1a6a2c, body2 = amber ? 0x93501a : 0x3a9a48;
    const prof = [[0, 0.005], [0.031, 0.005], [0.039, 0.012], [0.0415, 0.03], [0.0415, 0.135], [0.039, 0.158], [0.031, 0.185], [0.022, 0.212], [0.0185, 0.232], [0.0178, 0.262], [0.0198, 0.27], [0.0198, 0.277], [0, 0.277]];
    f.lathe(G, prof, { color: body, color2: body2, grad: 0.5 }, 16);
    // the label: a curved strip of the atlas wrapped on the side that faces you (tile 4 or 5)
    const phi = faceCam(x, z), arc = 3.5, lg = new THREE.CylinderGeometry(0.0427, 0.0427, 0.082, 14, 1, true, phi - arc / 2, arc); remapUV(lg, amber ? 4 : 5);
    f.add(F, lg, { y: 0.09, color: 0xffffff, grad: 0 });
    f.cyl(G, 0.0432, 0.0432, 0.006, 16, { y: 0.0475, color: amber ? 0x7a1a12 : 0xe8c040, grad: 0 });                               // a trim under the label
    f.cyl(G, 0.0432, 0.0432, 0.006, 16, { y: 0.1325, color: amber ? 0xd9a52a : 0xe8c040, grad: 0 });                               // and over it
    f.cyl(G, 0.0198, 0.0198, 0.034, 12, { y: 0.249, color: amber ? 0xe6bd28 : 0xd0d8d0, color2: amber ? 0xf8dc60 : 0xf0f4f0, grad: 0.1 });        // the foil neck
    f.cyl(G, 0.0204, 0.0204, 0.012, 12, { y: 0.224, color: amber ? 0xb8261c : 0xf4efd0, grad: 0 });                                // the neck label
    f.cyl(G, 0.0225, 0.0255, 0.011, 14, { y: 0.2795, color: amber ? 0xe6bd28 : 0xc8c8c8, color2: amber ? 0xfadc60 : 0xf0f0f0, grad: 0.1 });       // the crown cap, fluted skirt
    f.cyl(G, 0.0215, 0.0215, 0.002, 14, { y: 0.2855, color: amber ? 0xb8261c : 0x1f6a2c, grad: 0 });
    // the glints: thin pale strips on the glass above and below the label and a long one up the neck (the side the key light hits)
    const hx = -kx, hz = -kz, hl = Math.hypot(hx, hz), ux = hx / hl, uz = hz / hl;
    const hp = (rr, y) => [x + ux * rr, f.y0 + y, z + uz * rr];
    G.rod(hp(0.0412, 0.016), hp(0.0412, 0.042), 0.0028, { color: 0xfff6dc, grad: 0, seg: 4 });
    G.rod(hp(0.0392, 0.142), hp(0.0318, 0.18), 0.0028, { color: 0xfff6dc, grad: 0, seg: 4 });
    G.rod(hp(0.0176, 0.2), hp(0.0172, 0.268), 0.0024, { color: 0xffffff, grad: 0, seg: 4 });
    G.sphere(0.0034, { x: hp(0.0415, 0.04)[0], y: f.y0 + 0.0455, z: hp(0.0415, 0.04)[2], color: 0xffffff, grad: 0 }, 5, 3);
    shadow(x, z, 0.2, 0.2, 0.5, 0.1);
  }

  // ---- a rakija shot glass (his 17 Dec call): a clear thick-based glass with amber in it; his swig gimmick takes it
  function shot(u, v, name) {
    const [x, z] = at(u, v), f = frame(x, z, 0);
    solo(name, x, Y0, z, 0, () => {
      f.cyl(G, 0.021, 0.0215, 0.017, 14, { y: 0.0085, color: 0xdfeef2, grad: 0 });                                                   // the thick glass base
      f.cyl(G, 0.0258, 0.0236, 0.046, 14, { y: 0.040, color: 0xd48a1e, color2: 0xf0b040, grad: 0.6 });                                // the rakija, its top (0.063) is the surface
      f.lathe(G, [[0.0262, 0.0172], [0.0276, 0.0172], [0.0278, 0.0705], [0.0268, 0.0705], [0.0262, 0.0172]], { color: 0xe9a845, color2: 0xf6cc72, grad: 0.3 }, 14); // the glass wall: a thin tube, open at the top
      shadow(x, z, 0.12, 0.12, 0.4, 0.05);
    }, { r: 0.05, h: 0.08, cy: 0.035 });
  }

  // ---- a fidget spinner (his 20:14): three round lobes round a hub, bright plastic with a bearing cap in each; its own mesh, a click flicks it into a spin
  function fidget(u, v) {
    const [x, z] = at(u, v), f = frame(x, z, 0);
    solo('spinner', x, Y0, z, ya * 0 + 0.4, () => {
      const q = frame(x, z, 0.4);
      const col = 0x1ea0e8, col2 = 0x6cc8ff, RR = 0.034, H = 0.0075;
      q.cyl(G, 0.0125, 0.0125, H, 16, { y: H / 2, color: col, color2: col2, grad: 0.3 });
      for (let k = 0; k < 3; k++) { const a = k * TAU / 3 + 0.5, lx = Math.cos(a) * RR, lz = Math.sin(a) * RR;
        q.cyl(G, 0.0165, 0.0165, H, 16, { x: lx, z: lz, y: H / 2, color: col, color2: col2, grad: 0.3 });
        q.rod(G, [0, H / 2, 0], [lx, H / 2, lz], 0.0075, { color: col, color2: col2, grad: 0.3, seg: 8 });
        q.cyl(G, 0.0092, 0.0092, H + 0.0016, 14, { x: lx, z: lz, y: (H + 0.0016) / 2, color: 0xc4cad2, color2: 0xf0f4f8, grad: 0.4 });
        q.cyl(G, 0.0036, 0.0036, H + 0.0026, 8, { x: lx, z: lz, y: (H + 0.0026) / 2, color: 0x4a5058, grad: 0 }); }
      q.cyl(G, 0.0105, 0.0105, H + 0.0022, 14, { y: (H + 0.0022) / 2, color: 0xc4cad2, color2: 0xf0f4f8, grad: 0.4 });
      q.cyl(G, 0.004, 0.004, H + 0.0032, 8, { y: (H + 0.0032) / 2, color: 0x4a5058, grad: 0 });
      shadow(x, z, 0.1, 0.1, 0.35, 0.006);
    }, { r: 0.052, h: 0.012 });
    GIM.spinner.spin = true;
  }

  // ---- a bowl of sunflower seeds: a deep ceramic bowl heaped with seeds, shells all round it, a saucer of shells
  function seedBowl(u, v) {
    const SZ = 0.17, [x, z] = at(u, v), f = frame(x, z, ya + 0.4 + PI / 2);   // (the saucer lies along the rim, not out over it: the shared round)
    const prof = [[0, 0.0], [0.045, 0.0], [0.058, 0.012], [0.09, 0.056], [0.1, 0.075], [0.095, 0.079], [0.086, 0.065], [0.058, 0.026], [0, 0.02]];
    f.lathe(G, prof, { color: 0xf4f2ea, color2: 0xffffff, grad: 0.25 }, 22);
    f.torus(G, 0.098, 0.005, { y: 0.074, rx: PI / 2, color: 0x2a5ab8, grad: 0 }, 5, 22);
    f.torus(G, 0.07, 0.004, { y: 0.034, rx: PI / 2, color: 0x2a5ab8, grad: 0 }, 4, 16);               // a second blue band lower down
    f.sphere(M, 0.086, { y: 0.045, sy: 0.62, color: 0x3a362f, grad: 0.4 }, 12, 5);                    // the heap, dark
    for (let k = 0; k < 72; k++) {                                                                  // the seeds on the dome: black, grey, striped white
      const a = rnd() * TAU, r = Math.sqrt(rnd()) * 0.08, hh = 0.045 + Math.sqrt(Math.max(0, 1 - (r / 0.086) ** 2)) * 0.0533 + 0.002;
      f.sphere(M, 0.0082, { x: Math.cos(a) * r, y: hh, z: Math.sin(a) * r, sx: 0.55, sz: 1.35, sy: 0.6, ry: rnd() * PI, rx: (rnd() - 0.5) * 0.7, color: rnd() < 0.38 ? 0xe8e4d6 : rnd() < 0.5 ? 0x34342f : 0x76766c, grad: 0 }, 5, 2);
    }
    // shells scattered all round on the cloth: split husks in two tones, and a few spilled whole seeds
    const onCloth = (lx, lz) => { const p = f.P(lx, lz), q = Math.hypot(p[0], p[1]); return q < R0 - 0.035 && q > 0.52; };   // shells only where there is cloth (a small table ends sooner) and never in the ring round the pile
    for (let k = 0; k < 34; k++) { const a = rnd() * TAU, r = 0.112 + Math.pow(rnd(), 0.8) * 0.17; if (!onCloth(Math.cos(a) * r, Math.sin(a) * r)) continue; f.sphere(M, 0.0085, { x: Math.cos(a) * r, y: 0.0024, z: Math.sin(a) * r, sx: 0.55, sy: 0.22, sz: 1.35, ry: rnd() * PI, color: rnd() < 0.5 ? 0xd8d0be : rnd() < 0.5 ? 0x4a443c : 0x9a9080, grad: 0 }, 4, 2); }
    for (let k = 0; k < 6; k++) { const a = rnd() * TAU, r = 0.11 + rnd() * 0.08; if (!onCloth(Math.cos(a) * r, Math.sin(a) * r)) continue; f.sphere(M, 0.0078, { x: Math.cos(a) * r, y: 0.0034, z: Math.sin(a) * r, sx: 0.55, sy: 0.6, sz: 1.35, ry: rnd() * PI, color: 0x34342f, grad: 0 }, 5, 2); }
    // a saucer for the shells, heaped
    f.cyl(G, 0.054, 0.04, 0.013, 16, { x: 0.0, z: SZ, y: 0.0065, color: 0xd8d4c8, color2: 0xf0ece0, grad: 0.2 });
    f.torus(G, 0.053, 0.003, { x: 0, z: SZ, y: 0.0125, rx: PI / 2, color: 0x2a5ab8, grad: 0 }, 4, 16);
    for (let k = 0; k < 18; k++) { const a = rnd() * TAU, r = Math.sqrt(rnd()) * 0.041; f.sphere(M, 0.0082, { x: Math.cos(a) * r, y: 0.0155 + rnd() * 0.008, z: SZ + Math.sin(a) * r, sx: 0.6, sy: 0.3, sz: 1.35, ry: rnd() * PI, rx: (rnd() - 0.5) * 0.5, color: rnd() < 0.5 ? 0xd8d0be : 0x4a443c, grad: 0 }, 4, 2); }
    shadow(x, z, 0.32, 0.32, 0.55, 0.06);
    const sp = f.P(0, SZ); shadow(sp[0], sp[1], 0.14, 0.14, 0.4, 0.01);
  }

  // ---- an ashtray with butts, and a lit BLUNT resting on its rim (the smoke starts at the lit end), a pack of cigarettes beside it
  function ashtray(u, v, sd) {
    const [x, z] = at(u, v), f = frame(x, z, ya + 0.8);
    // the blunt lies outward from a notch (sd mirrors the layout); the notches are turned to it
    const a0 = Math.atan2(0.28, sd * 0.96) + 0.8, nd = [Math.cos(a0), Math.sin(a0)], n0 = [nd[0] * 0.068, nd[1] * 0.068];
    f.cyl(G, 0.07, 0.062, 0.032, 20, { y: 0.016, color: 0x7cc0c8, color2: 0xbce4e8, grad: 0.3 });
    // the ash: its top 2 mm over the bowl's top cap (the grips round, his 21 Dec 01:07 "the thing inside the ahstray ... is also flickering": the two
    // tops were both at 32 mm, so the pale cap and the grey ash fought for the same pixels)
    f.cyl(G, 0.054, 0.054, 0.004, 20, { y: 0.032, color: 0x585b58, grad: 0 });
    for (let k = 0; k < 3; k++) { const a = k * TAU / 3 + a0; f.box(G, 0.02, 0.012, 0.03, { x: Math.cos(a) * 0.068, z: Math.sin(a) * 0.068, y: 0.036, ry: -a, color: 0x7cc0c8, color2: 0xbce4e8, grad: 0 }); } // the rest notches
    for (let k = 0; k < 6; k++) { const a = rnd() * TAU, r = 0.012 + rnd() * 0.03; const p = [Math.cos(a) * r, 0.034, Math.sin(a) * r], q = [p[0] + Math.cos(a + 1) * 0.026, 0.037, p[2] + Math.sin(a + 1) * 0.026];
      f.rod(M, p, q, 0.0055, { color: 0xf0ece0, grad: 0, seg: 5 }); f.rod(M, p, [p[0] + (q[0] - p[0]) * 0.3, 0.035, p[2] + (q[2] - p[2]) * 0.3], 0.0058, { color: 0xd89a40, grad: 0, seg: 5 }); }
    // the blunt: a fat tan roll lying across the middle and out over a notch, twisted tip inside, ash and a glowing end outside
    const b0 = [n0[0] - nd[0] * 0.105, 0.0425, n0[1] - nd[1] * 0.105], b1 = [n0[0] + nd[0] * 0.05, 0.0535, n0[1] + nd[1] * 0.05];
    const bl = Math.hypot(b1[0] - b0[0], b1[2] - b0[2]), bd = [(b1[0] - b0[0]) / bl, (b1[2] - b0[2]) / bl];
    // (gimmicks round) the blunt is its own mesh (a hit on it): origin at its middle, in the ashtray's own turn
    { const mid = [(b0[0] + b1[0]) / 2, (b0[1] + b1[1]) / 2, (b0[2] + b1[2]) / 2], mp = f.pt(...mid), eLoc = [b1[0] + bd[0] * 0.012 - mid[0], b1[1] + 0.004 - mid[1], b1[2] + bd[1] * 0.012 - mid[2]];
      solo('blunt', mp[0], mp[1], mp[2], ya + 0.8, () => {
    // (his 20:14 "the cigar looks awful ... make them look like this") a straight brown roll of even thickness, a rounded cap at the mouth end, a faint spiral
    // of the wrapper leaf, a paper band (cream with a red stripe and gold edges; no brand), a cut end with grey ash and a small ember
    const CR = 0.0128, dx = b1[0] - b0[0], dy = b1[1] - b0[1], dz = b1[2] - b0[2], dl = Math.hypot(dx, dy, dz), d3 = [dx / dl, dy / dl, dz / dl];
    const u1 = (() => { const c = [d3[1] * 0 - d3[2] * 1, d3[2] * 0 - d3[0] * 0, d3[0] * 1 - d3[1] * 0]; const l = Math.hypot(...c) || 1; return [c[0] / l, c[1] / l, c[2] / l]; })();
    const u2 = [d3[1] * u1[2] - d3[2] * u1[1], d3[2] * u1[0] - d3[0] * u1[2], d3[0] * u1[1] - d3[1] * u1[0]];
    const L = (t, off = 0) => [b0[0] + dx * t + d3[0] * off, b0[1] + dy * t + d3[1] * off, b0[2] + dz * t + d3[2] * off];
    const cols = [[0x6e4220, 0x7e4e28], [0x7a4a24, 0x8a5a2e], [0x70431f, 0x80512a]];
    for (let i = 0; i < 6; i++) { const c = cols[i % 3]; f.rod(M, L(0.03 + i * 0.15), L(0.03 + (i + 1) * 0.15 + 0.004), CR, { color: c[0], color2: c[1], grad: 0.25, seg: 12 }); }
    f.sphere(M, CR * 1.01, { x: L(0.03)[0], y: L(0.03)[1], z: L(0.03)[2], color: 0x6a3e1c, color2: 0x7e4e28, grad: 0.2 }, 12, 8);              // the rounded cap
    f.sphere(M, CR * 0.55, { x: L(0.0)[0] + d3[0] * 0.003, y: L(0.0)[1], z: L(0.0)[2] + d3[2] * 0.003, sy: 0.9, color: 0x5a3216, grad: 0 }, 8, 6);    // its little pigtail
    // the wrapper leaf's spiral, faint and a touch lighter than the leaf
    { let prev = null; const N = 34; for (let i = 0; i <= N; i++) { const t = 0.08 + 0.84 * i / N, ang = t * 21, c = Math.cos(ang) * (CR + 0.0003), sn = Math.sin(ang) * (CR + 0.0003), p = L(t); const q = [p[0] + u1[0] * c + u2[0] * sn, p[1] + u1[1] * c + u2[1] * sn, p[2] + u1[2] * c + u2[2] * sn]; if (prev) f.rod(M, prev, q, 0.0008, { color: 0x9a6c3a, grad: 0, seg: 3 }); prev = q; } }
    // the band: cream, a red stripe, gold edges
    f.rod(M, L(0.66), L(0.78), CR + 0.0007, { color: 0xeee2c4, grad: 0, seg: 12 });
    f.rod(M, L(0.70), L(0.74), CR + 0.0011, { color: 0xb8261c, grad: 0, seg: 12 });
    for (const t of [0.66, 0.78]) f.rod(M, L(t - 0.007), L(t + 0.007), CR + 0.0013, { color: 0xd9a52a, color2: 0xf0c850, grad: 0.1, seg: 12 });
    // the cut end: grey ash, a small ember in it
    f.rod(M, L(0.93), L(1.0, 0.006), CR * 0.94, { color: 0xb4b4aa, color2: 0x8a8a84, grad: 0.2, seg: 10 });
    f.sphere(G, 0.0072, { x: L(1.0, 0.0085)[0], y: L(1.0, 0.0085)[1], z: L(1.0, 0.0085)[2], color: 0xff5a10, color2: 0xffb03a, grad: 0 }, 8, 5);               // the glowing end
      }, { r: 0.075, h: 0.025 });
      GIM.blunt.axis = [bd[0], (b1[1] - b0[1]) / bl, bd[1]]; GIM.blunt.len = bl; GIM.blunt.ember = eLoc; }
    EMBER = f.pt(b1[0] + bd[0] * 0.012, b1[1] + 0.012, b1[2] + bd[1] * 0.012); // where the smoke starts
    shadow(x, z, 0.19, 0.19, 0.5, 0.025);
    // the pack of cigarettes, flat on the cloth
    const pk = at(u + sd * 0.14, v - 0.02), pf = frame(pk[0], pk[1], ya - 0.5);   // (beside it along the rim, the shared round: nothing goes in toward the pile)
    pf.box(M, 0.058, 0.0145, 0.092, { y: 0.00725, color: 0xd8d4c8, grad: 0.1 });
    decal(pf, 3, 0.056, 0.09, { y: 0.0148 });
    shadow(pk[0], pk[1], 0.1, 0.13, 0.4, 0.014);
  }

  // ---- the weed set (the owner, 17 Dec: "like someone was rolling a blunt"): a rolling tray with a half-rolled blunt (the wrap still open,
  // the leaf showing), a drift of ground green bud, an open grinder, a pack of papers, a lighter on top, loose leaves
  function weed(u, v, yawV) {
    const [x, z] = at(u, v), yaw = ya + yawV, f = frame(x, z, yaw), TW = 0.35, TD = 0.2, LH = 0.013, B = 0.004;
    // the tray: a dark bed with a big leaf printed on it, a gold lip, round corners
    f.box(G, TW, B, TD, { y: B / 2, color: 0x1a1e24, color2: 0x2a3038, grad: 0.2 });
    decal(f, 6, 0.15, 0.15, { x: 0.08, z: 0.0, y: B + 0.0006, ry: 0.3, color: 0x1c6a2e });
    for (const sg of [-1, 1]) {
      f.box(G, TW, LH, 0.009, { z: sg * (TD / 2 - 0.0045), y: LH / 2, color: 0xe2ac24, color2: 0xf8da6a, grad: 0.2 });
      f.box(G, 0.009, LH, TD - 0.018, { x: sg * (TW / 2 - 0.0045), y: LH / 2, color: 0xe2ac24, color2: 0xf8da6a, grad: 0.2 });
      for (const s2 of [-1, 1]) f.cyl(G, 0.0072, 0.0072, LH + 0.001, 8, { x: sg * (TW / 2 - 0.0045), z: s2 * (TD / 2 - 0.0045), y: (LH + 0.001) / 2, color: 0xe2ac24, color2: 0xf8da6a, grad: 0.2 });
    }
    // the grinder, open: the body with its tooth plate and ground bud in it, and the lid beside it, teeth up
    const gx = -0.128, gz = -0.048, lz = 0.05, gR = 0.038;
    f.cyl(G, gR, gR, 0.036, 14, { x: gx, z: gz, y: B + 0.018, color: 0x6a2fb0, color2: 0xa266e8, grad: 0.3 });
    f.cyl(G, gR + 0.0015, gR + 0.0015, 0.007, 14, { x: gx, z: gz, y: B + 0.0235, color: 0x8a52d0, grad: 0.1 });
    f.cyl(G, gR - 0.006, gR - 0.006, 0.002, 14, { x: gx, z: gz, y: B + 0.0365, color: 0x34205a, grad: 0 });
    f.sphere(M, 0.03, { x: gx, z: gz, y: B + 0.0365, sy: 0.3, color: 0x3c8a30, color2: 0x86c84e, grad: 0.1 }, 10, 5);
    f.cyl(G, gR, gR, 0.012, 14, { x: gx, z: lz, y: B + 0.006, color: 0x6a2fb0, color2: 0xa266e8, grad: 0.3 });
    f.cyl(G, gR - 0.006, gR - 0.006, 0.002, 14, { x: gx, z: lz, y: B + 0.0125, color: 0x34205a, grad: 0 });
    for (const [cx, cz] of [[gx, gz], [gx, lz]]) for (let k = 0; k < 8; k++) { const a = k * TAU / 8; f.add(G, new THREE.ConeGeometry(0.0046, 0.0085, 3), { x: cx + Math.cos(a) * 0.022, z: cz + Math.sin(a) * 0.022, y: B + (cz === gz ? 0.041 : 0.0175), ry: a, color: 0xaeb4bc, grad: 0 }); }
    f.add(G, new THREE.ConeGeometry(0.0055, 0.009, 3), { x: gx, z: lz, y: B + 0.018, color: 0xaeb4bc, grad: 0 });
    for (let k = 0; k < 5; k++) nugget(f, M, gx + (rnd() - 0.5) * 0.05, B + 0.0145, lz + (rnd() - 0.5) * 0.05, 0.0028 + rnd() * 0.002, pick(GREENS)); // ground bud caught in the lid
    // the pile of ground bud: a mound of chunky nuggets in four greens, orange hairs, a couple of purple ones
    const px = -0.03, pz = 0.034, pr = 0.05;
    f.sphere(M, pr, { x: px, z: pz, y: B + 0.001, sy: 0.6, color: 0x103a16, color2: 0x1c5a22, grad: 0.3 }, 10, 5);
    for (let k = 0; k < 46; k++) {                                                                  // nuggets sampled over the whole dome, sides included
      const a = rnd() * TAU, ph = Math.pow(rnd(), 0.7) * 1.32, r = Math.sin(ph) * (pr - 0.002), hh = B + 0.002 + Math.cos(ph) * pr * 0.62;
      const col = rnd() < 0.09 ? 0x6a4a96 : pick(GREENS), nx = px + Math.cos(a) * r, nz = pz + Math.sin(a) * r;
      nugget(f, M, nx, hh, nz, 0.0062 + rnd() * 0.0044, col);
      if (rnd() < 0.55) f.rod(M, [nx, hh + 0.004, nz], [nx + (rnd() - 0.5) * 0.012, hh + 0.011, nz + (rnd() - 0.5) * 0.012], 0.0011, { color: 0xf08a24, grad: 0, seg: 3 });
    }
    for (let k = 0; k < 6; k++) { const a = rnd() * TAU, r = pr + 0.004 + rnd() * 0.02; nugget(f, M, px + Math.cos(a) * r, B + 0.003, pz + Math.sin(a) * r, 0.0042 + rnd() * 0.003, pick(GREENS)); }   // crumbs round it
    // loose leaves on the tray and one on the cloth, big enough to read
    decal(f, 6, 0.056, 0.056, { x: 0.075, z: 0.06, y: B + 0.0012, ry: 2.2, color: 0x62c050 });
    decal(f, 6, 0.046, 0.046, { x: -0.095, z: 0.003, y: B + 0.0013, ry: -0.8, color: 0x3aa83c });
    decal(f, 6, 0.06, 0.06, { x: 0.205, z: -0.07, y: 0.0014, ry: 1.2, color: 0x3aa83c });
    // the papers: a kraft pack with a leaf and ROLL on it, one paper half out; a green lighter on top of it
    const kx2 = 0.12, kz2 = 0.058, kf = frame(...f.P(kx2, kz2), yaw + 0.35, Y0 + B);
    kf.box(M, 0.074, 0.009, 0.046, { y: 0.0045, color: 0xc99a58, grad: 0.1 });
    decal(kf, 7, 0.072, 0.044, { y: 0.0092 });
    kf.box(M, 0.05, 0.0012, 0.022, { x: -0.03, z: -0.026, y: 0.0066, rx: -0.12, color: 0xf6f2e4, grad: 0 });
    { const lp = f.P(0.02, 0.066), ly = yaw + 1.9;
      solo('lighter', lp[0], Y0 + B, lp[1], ly, () => {
        const lf = frame(lp[0], lp[1], ly, Y0 + B);
        lf.box(G, 0.027, 0.012, 0.072, { y: 0.006, color: 0x2fc060, color2: 0x62e08a, grad: 0.3 });
        lf.box(G, 0.027, 0.013, 0.02, { y: 0.0066, z: 0.043, color: 0xc0c4c8, grad: 0.1 });
        lf.cyl(G, 0.008, 0.008, 0.008, 8, { y: 0.0145, z: 0.043, color: 0x98a0a8, grad: 0 });
        lf.cyl(G, 0.003, 0.003, 0.004, 6, { y: 0.0188, z: 0.043, color: 0xe03030, grad: 0 });   // the thumb wheel's flint, a red pip
      }, { r: 0.04, h: 0.02 }); }
    // (his 20:14) the joint: a white paper cone, thin at the mouth end with a small tan rolled filter, the wide end twisted shut, faint lines on the paper and
    // a few green flecks showing through near the wide end. Its own mesh (a click is a toke). It lies where the half-rolled blunt did; the papers, grinder and bud stay.
    { const jp = f.P(0.07, -0.056), jy = yaw - 0.1, jf = frame(jp[0], jp[1], jy, Y0 + B);
      const SH = -0.0155, rAt = (x) => 0.0043 + (x + 0.04) / 0.11 * 0.0062;          // a long slim cone, 0.17 long: x from -0.04 (mouth side) to 0.07 (wide end), radius 3.6 mm to 9.2 mm
      const w0 = jf.pt(-0.075 + SH, 0.007, 0), w1 = jf.pt(0.102 + SH, 0.007, 0), jl = Math.hypot(w1[0] - w0[0], w1[2] - w0[2]);
      const jd = [(w1[0] - w0[0]) / jl, (w1[2] - w0[2]) / jl];
      solo('joint', jp[0], Y0 + B + 0.0085, jp[1], jy, () => {
        const q = frame(jp[0], jp[1], jy, Y0 + B);
        for (let i = 0; i < 11; i++) { const x0 = -0.04 + i * 0.01, x1 = x0 + 0.01, r0 = rAt(x0), r1 = rAt(x1), xm = (x0 + x1) / 2 + SH, rm = (r0 + r1) / 2;
          q.add(M, new THREE.CylinderGeometry(r0, r1, 0.0105, 10), { x: xm, y: rm + 0.0004, rz: -PI / 2, color: i % 2 ? 0xe6e0d0 : 0xf8f4ea, grad: 0.1 }); }           // rz -PI/2: the top (first) radius is at -x
        for (const x of [-0.025, -0.008, 0.009, 0.026, 0.043, 0.06]) q.torus(M, rAt(x) + 0.0002, 0.0003, { x: x + SH, y: rAt(x) + 0.0004, ry: PI / 2, color: 0xe0dac6, grad: 0 }, 3, 10);           // the lines of the paper
        q.add(M, new THREE.CylinderGeometry(0.0049, 0.0049, 0.03, 8), { x: -0.056 + SH, y: 0.0052, rz: PI / 2, color: 0xb98a48, color2: 0xd4a862, grad: 0.1 });                // the filter (tan, darker than the paper so it reads)
        q.torus(M, 0.005, 0.0006, { x: -0.07 + SH, y: 0.0046, ry: PI / 2, color: 0x8a6428, grad: 0 }, 3, 8);
        q.add(M, new THREE.ConeGeometry(0.0112, 0.034, 10), { x: 0.087 + SH, y: rAt(0.07) + 0.0004, rz: -PI / 2, color: 0xf2eddc, grad: 0.1 });                                  // the twist (a big pinched cone)
        q.rod(M, [0.102 + SH, rAt(0.07) + 0.0004, 0], [0.11 + SH, rAt(0.07) + 0.0035, 0.002], 0.0012, { color: 0xe8e2d0, grad: 0, seg: 4 });
        for (let k = 0; k < 8; k++) { const x = 0.032 + k * 0.0048, a = (k * 2.1) % 6.28; q.sphere(M, 0.0012, { x: x + SH, y: rAt(x) * (0.55 + 0.5 * Math.cos(a)) + 0.0006, z: Math.sin(a) * rAt(x) * 0.8, color: 0x58a040, grad: 0 }, 5, 4); }  // flecks through the paper
      }, { r: 0.075, h: 0.022 });
      GIM.joint.axis = [1, 0, 0]; GIM.joint.len = 0.18; GIM.joint.ember = [0.108 + SH, rAt(0.07) - 0.0085 + 0.0004, 0]; // (its own long axis, local: filter end to the twisted end)
    }
    shadow(x, z, TW * 1.3, TD * 1.5, 0.5, 0.012, yaw);
    const gp = f.P(gx, gz), pp = f.P(px, pz); shadow(gp[0], gp[1], 0.1, 0.1, 0.22, 0.03); shadow(pp[0], pp[1], 0.13, 0.13, 0.2, 0.025);
  }

  // ---- keys on a ring with a plastic fob (chunky: a dark ring, three fat-bowed keys in gold, steel and brass, a red fob)
  function keys(u, v) {
    const [x, z] = at(u, v), f = frame(x, z, ya + 0.5);
    f.torus(G, 0.016, 0.0032, { y: 0.0035, rx: PI / 2, color: 0x5c646e, grad: 0 }, 4, 12);
    [[-0.5, 0xe0b030, 0.05], [0.45, 0x8a929c, 0.046], [1.3, 0xc08c30, 0.04]].forEach(([a, col, L], k) => {
      const d = [Math.sin(a), -Math.cos(a)], y = 0.0035 + k * 0.0022, bx = d[0] * 0.026, bz = d[1] * 0.026;
      f.torus(G, 0.0085, 0.0034, { x: bx, z: bz, y, rx: PI / 2, color: col, grad: 0 }, 3, 8);                                    // the bow
      f.box(G, 0.0105, 0.0032, L, { x: d[0] * (0.036 + L / 2), z: d[1] * (0.036 + L / 2), y, ry: PI - a, color: col, grad: 0 });       // the blade
      for (let j = 0; j < 2; j++) f.box(G, 0.0045, 0.0032, 0.007, { x: d[0] * (0.036 + L * (0.55 + j * 0.28)) + d[1] * 0.0072, z: d[1] * (0.036 + L * (0.55 + j * 0.28)) - d[0] * 0.0072, y, ry: PI - a, color: col, grad: 0 }); // two teeth
    });
    f.box(G, 0.022, 0.0075, 0.04, { x: 0.0, z: 0.042, y: 0.0045, ry: 0.15, color: 0xd02828, color2: 0xf05040, grad: 0.2 });          // the fob
    f.cyl(G, 0.0045, 0.0045, 0.0085, 8, { x: 0.0, z: 0.054, y: 0.0045, color: 0xf6f0e0, grad: 0 });
    shadow(x, z, 0.19, 0.19, 0.36, 0.008);
  }
  // ---- a stack of chips and a few loose coins
  function chips(u, v) {
    const [x, z] = at(u, v), f = frame(x, z, ya + 0.3), cols = [0xc92b2b, 0xf2efe6, 0x2a5ab8, 0xc92b2b, 0x2e9a50, 0xf2efe6];
    for (let k = 0; k < 6; k++) f.cyl(G, 0.03, 0.03, 0.0075, 10, { x: (rnd() - 0.5) * 0.004, z: (rnd() - 0.5) * 0.004, y: 0.00375 + k * 0.0078, color: cols[k], color2: cols[k], grad: 0.1 });
    f.cyl(G, 0.0305, 0.0305, 0.0016, 10, { y: 0.0066 + 5 * 0.0078 + 0.0014, color: 0xf6f0e0, grad: 0 });
    // (the shared round) the loose blue chip, the red one and the gold coin are items of their own (looseChip), each with a place in the layout
    for (const [cx, cz, cc] of [[-0.036, 0.075, 0xd0d4d8], [-0.078, 0.07, 0xe0b84a]]) f.cyl(G, 0.0125, 0.0125, 0.0026, 8, { x: cx, z: cz, y: 0.0013, color: cc, color2: cc, grad: 0 });
    shadow(x, z, 0.2, 0.2, 0.4, 0.02);
  }
  // ---- the loose chips and the gold coin: their own small meshes (a click flicks them into a spin), each at its own place in the shared layout
  const DISC = { chipBlue: { a: 0.03, h: 0.0075, col: 0x4a8cff }, chipRed: { a: 0.03, h: 0.0091, col: 0xff5a4a }, coin: { a: 0.0125, h: 0.0026, col: 0xffd24a }, cc: { a: 0.0125, h: 0.0026, col: 0xffd24a } };
  function looseChip(name, u, v) {
    const [x, z] = at(u, v), f = frame(x, z, 0);
    if (name === 'chipBlue') solo(name, x, Y0, z, 0, () => f.cyl(G, 0.03, 0.03, 0.0075, 10, { y: 0.00375, color: 0x2a5ab8, grad: 0.1 }), { r: 0.036, h: 0.012 });
    else if (name === 'chipRed') solo(name, x, Y0, z, 0, () => { f.cyl(G, 0.03, 0.03, 0.0075, 10, { y: 0.00375, color: 0xc92b2b, grad: 0.1 }); f.cyl(G, 0.0305, 0.0305, 0.0016, 10, { y: 0.0083, color: 0xf6f0e0, grad: 0 }); }, { r: 0.036, h: 0.012 });
    else solo(name, x, Y0, z, 0, () => f.cyl(G, 0.0125, 0.0125, 0.0026, 12, { y: 0.0013, color: 0xe0b84a, color2: 0xe0b84a, grad: 0 }), { r: 0.026, h: 0.006 });
    GIM[name].disc = DISC[name]; shadow(x, z, name === 'coin' ? 0.05 : 0.1, name === 'coin' ? 0.05 : 0.1, 0.33, 0.005);
  }
  // ---- what stands by every seat (the shared round: it was one unclickable merged mesh): a coin that spins, a lighter that lights (both clicks),
  // and one bit of scenery (a crown cap, a pack of cigarettes, a plate of peanuts, a folded napkin)
  function seatCoin(name, u, v) {
    const [x, z] = at(u, v), f = frame(x, z, 0);
    solo(name, x, Y0, z, 0, () => f.cyl(G, 0.0165, 0.0165, 0.0032, 14, { y: 0.0016, color: 0xe0b84a, color2: 0xf2d064, grad: 0 }), { r: 0.03, h: 0.008 });
    GIM[name].disc = { a: 0.0165, h: 0.0032, col: 0xffd24a };
    f.cyl(G, 0.0148, 0.0148, 0.0028, 12, { x: 0.036, z: 0.01, y: 0.0014, color: 0xc9ccd0, grad: 0 });   // a silver one beside it (scenery)
    shadow(x, z, 0.06, 0.06, 0.3, 0.004);
  }
  function seatLighter(name, u, v, yawV, col) {
    const [x, z] = at(u, v), ly = ya + yawV, lf = frame(x, z, ly);
    solo(name, x, Y0, z, ly, () => {
      lf.box(G, 0.024, 0.014, 0.066, { y: 0.007, color: col, color2: col, grad: 0.3 });
      lf.box(G, 0.024, 0.015, 0.02, { y: 0.0075, z: 0.04, color: 0xc0c4c8, grad: 0.1 });
      lf.cyl(G, 0.007, 0.007, 0.008, 8, { y: 0.0165, z: 0.04, color: 0x98a0a8, grad: 0 });
      lf.cyl(G, 0.0028, 0.0028, 0.004, 6, { y: 0.0205, z: 0.04, color: 0xe03030, grad: 0 });
    }, { r: 0.04, h: 0.022 });
    GIM[name].flame = [0, 0.024, 0.04 * 1]; // (local, rotated with the prop's group): where a flame stands when it lights
    shadow(x, z, 0.05, 0.1, 0.34, 0.008, ly);
  }
  function scenery(kind, u, v, yawV) {
    const [x, z] = at(u, v), f = frame(x, z, ya + yawV);
    if (kind === 'cap') { f.cyl(G, 0.016, 0.0175, 0.0055, 12, { y: 0.00275, color: 0xe6bd28, grad: 0 }); f.cyl(G, 0.0125, 0.0125, 0.002, 12, { y: 0.0062, color: 0xb8261c, grad: 0 }); }
    else if (kind === 'pack') { f.box(M, 0.045, 0.0145, 0.072, { y: 0.00725, color: 0xd8d4c8, grad: 0.1 }); decal(f, 3, 0.044, 0.07, { y: 0.0148 }); }
    else if (kind === 'plate') { f.cyl(G, 0.058, 0.044, 0.008, 16, { y: 0.004, color: 0xd8d4c8, color2: 0xf0ece0, grad: 0.2 }); for (let k = 0; k < 14; k++) { const a = rnd() * TAU, r = Math.sqrt(rnd()) * 0.04; f.sphere(M, 0.008, { x: Math.cos(a) * r, y: 0.011 + rnd() * 0.006, z: Math.sin(a) * r, sx: 0.8, sy: 0.7, sz: 1.2, ry: rnd() * PI, color: rnd() < 0.5 ? 0xd9a860 : 0xc48a3c, grad: 0 }, 5, 3); } }
    else { f.box(M, 0.075, 0.003, 0.075, { y: 0.0015, color: 0xf6f2e6, grad: 0 }); f.box(M, 0.075, 0.0016, 0.038, { y: 0.0038, ry: 0.5, color: 0xe9e4d4, grad: 0 }); }
    shadow(x, z, kind === 'plate' ? 0.14 : 0.1, kind === 'plate' ? 0.14 : 0.1, 0.3, 0.006);
  }
  // ---- crumbs: little chunks lying about (chips, bread), scattered near a spot, never nearer the middle than the ring
  function crumbs(u, v, rad, count) {
    const cols = [0xe8c860, 0xd8a840, 0xc98a3a, 0xf0e0a8, 0x8a5a2c];
    for (let k = 0; k < count; k++) {
      const a = rnd() * TAU, r = Math.sqrt(rnd()) * rad, [cx, cz] = at(u + Math.cos(a) * r, v + Math.sin(a) * r);
      if (Math.hypot(cx, cz) < 0.52 || Math.hypot(cx, cz) > R0 - 0.05) continue;
      const w = 0.004 + rnd() * 0.005; M.box(w, w * 0.6, w * (0.8 + rnd() * 0.6), { x: cx, y: Y0 + w * 0.3, z: cz, ry: rnd() * PI, color: cols[Math.floor(rnd() * cols.length)], grad: 0 });
    }
  }
  // ---- the phone, face up in a yellow case, its screen lit (the screen is its own small glowing mesh)
  let EMBER = null;
  const screens = new Mesher();
  function phone(u, v, yawV = 0.35, name = 'phone', kind = null) {
    const [x, z] = at(u, v), yaw = ya + yawV, f = frame(x, z, yaw), col = kind === 'off' ? 0x4a4f5c : kind === 'alert' ? 0xe6e9f0 : 0xf2c030, col2 = kind === 'off' ? 0x6a707e : kind === 'alert' ? 0xffffff : 0xfbe070;
    solo(name, x, Y0, z, yaw, () => {
      // (the grips round, his 21 Dec 01:07 "when someone else uses the phone the back off the phone where he holds the fingers is flickering. its almost
      // like the phone has 2 screen sides"): the black glass's box ran from the case's own bottom (both at 0), so its black fought the case's yellow
      // over the whole back (measured with test/zfight-nudge.mjs). Now the black sits inside the case from 2 mm up and stands 1 mm proud of its top,
      // and the lit screen 1.2 mm over the black: no two faces at one depth
      f.box(G, 0.078, 0.0094, 0.154, { y: 0.0047, color: col, color2: col2, grad: 0.1 });                 // the case
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) f.cyl(G, 0.0058, 0.0058, 0.0094, 8, { x: sx * 0.0362, z: sz * 0.0742, y: 0.0047, color: col, color2: col2, grad: 0.1 });
      f.box(G, 0.0705, 0.0084, 0.1445, { y: 0.0062, color: 0x16171e, grad: 0 });                                    // the black glass round the screen
    }, { r: 0.075, h: 0.012 });
    GIM[name].screen = { w: 0.066, d: 0.138, y: 0.0116, kind };                                                           // its screen is its own lit plane (a canvas, drawn by gimmicks.js)
    shadow(x, z, 0.13, 0.21, 0.44, 0.01, yaw);
  }


  // ---- the radio (his 18 Dec 00:04 "a radion on the table and it tunes into a real serbian radio"; 00:28 "radio has 5 buttons ... volume down/up
  // next/last station on/off"): an upright cream portable, the amber display (a canvas: the station's name, the dial and its needle) at the top, under
  // it a dark panel with five chunky push buttons (− ⏻ + over ◀◀ ▶▶, their own meshes: gimmicks.js lights, dips and clicks them), the speaker
  // grille at the bottom, a handle and an antenna. It stands as wide as the old one (the layout has no more room at four players), taller instead.
  // It turns to whoever looks (each screen builds its own), so its front, the display and the buttons face every viewer.
  function radio() {
    // where it stands on this screen, turned to this eye, and how big (shared-layout.js radioSpot: bigger across the table where there is room)
    const S = RSPOT, x = S.x, z = S.z, yaw = S.yaw, f = frame(x, z, yaw), R = RADIO_BODY, W = R.w, H = R.h, D = R.d, FZ = D / 2, k = RADIO_K;
    if (PLACED.radio) Object.assign(PLACED.radio, { x, z });
    solo('radio', x, Y0, z, yaw, () => {
      const cream = 0xe8dcb8, cream2 = 0xf8f0d6, dark = 0x24201c, chrome = 0xc6cbd2, chrome2 = 0xf4f7fa, rr = 0.007 * k;
      f.box(G, W, H, D, { y: R.y0 + H / 2, color: cream, color2: cream2, grad: 0.22 });                                                    // the body
      for (const sz of [-1, 1]) f.cyl(G, rr, rr, W, 10, { y: R.y0 + H - rr, z: sz * (FZ - rr), rz: PI / 2, color: cream, color2: cream2, grad: 0.1 }); // rounded top edges
      for (const sx of [-1, 1]) f.box(M, 0.016 * k, R.y0, 0.034 * k, { x: sx * 0.036 * k, y: R.y0 / 2, color: dark, grad: 0 });           // feet
      f.box(G, R.disp.w + 0.008 * k, R.disp.h + 0.008 * k, 0.002, { y: R.disp.y, z: FZ + 0.001, color: 0x14110e, grad: 0 });              // the bezel round the display
      f.box(G, R.panel.w, R.panel.h, 0.002, { y: R.panel.y, z: FZ + 0.001, color: 0x3a332c, color2: 0x4a4038, grad: 0.15 });             // the buttons' panel
      f.box(G, R.grille.w, R.grille.h, 0.002, { y: R.grille.y, z: FZ + 0.001, color: 0x2c2a28, grad: 0 });                                // the grille's dark behind
      const ns = 6; for (let j = 0; j < ns; j++) f.box(G, R.grille.w - 0.004 * k, 0.0032 * k, 0.002, { y: R.grille.y - R.grille.h / 2 + 0.004 * k + j * (R.grille.h - 0.008 * k) / (ns - 1), z: FZ + 0.0025, color: chrome, color2: chrome2, grad: 0.3 }); // the slats
      const hx = 0.034 * k, hy = 0.02 * k;
      f.rod(G, [-hx, R.y0 + H, 0], [-hx, R.y0 + H + hy, 0], 0.0028 * k, { color: 0x4a3a2a, grad: 0 }); f.rod(G, [hx, R.y0 + H, 0], [hx, R.y0 + H + hy, 0], 0.0028 * k, { color: 0x4a3a2a, grad: 0 });
      f.rod(G, [-hx, R.y0 + H + hy, 0], [hx, R.y0 + H + hy, 0], 0.0032 * k, { color: 0x4a3a2a, grad: 0 });                                // the handle
      f.rod(G, [0.046 * k, R.y0 + H, -0.012 * k], [0.02 * k, R.y0 + H + 0.13, -0.03 * k], 0.0018 * k, { color: chrome, color2: chrome2, grad: 0 }); // the antenna (as long as before)
      f.sphere(G, 0.004 * k, { x: 0.02 * k, y: R.y0 + H + 0.133, z: -0.03 * k, color: chrome, color2: chrome2, grad: 0 }, 8, 5);
      shadow(x, z, 0.15 * k * S.boost, 0.1 * k, 0.46, 0.04 * k, yaw);
    }, { r: 0.058 * k, h: R.y0 + H, cy: (R.y0 + H) / 2 });
    GIM.radio.boost = S.boost;   // (drawn wider and taller by this on this screen: gimmicks.js keeps it through its hover)
    GIM.radio.screen = { w: R.disp.w, h: R.disp.h, x: 0, y: R.disp.y, z: FZ + 0.0021, cw: FACE_W, ch: FACE_H, kind: 'radio', vert: true };
    GIM.radio.buttons = RADIO_BUTTONS.map((b) => ({ ...b, z: FZ + 0.002 }));
    GIM.radio.front = FZ + 0.002;
  }

  // ---- the layout: SHARED (shared-layout.js). Every prop has one place tied to the people (beside a seat, or in the gap between two seats), so every
  // screen draws the same things in the same places round the table, each screen turned to its own viewer (the other seats stand on the screen's
  // own arc: thetaOf). Each builder is run in its place's own frame (setAnchor), so it is written once, "right, toward the anchor".
  const LAY = layoutFor(n), thetaOf = (s) => (s === you ? VYA : viewAngle(s, n, you));
  const PLACED = {}; SPOTS.shots = {}; SPOTS.items = PLACED;
  const LCOL = [0x2f6fd0, 0xd33a2c, 0x2aa04a, 0xf0b020, 0x8a4ad0, 0x20b8c0];
  // the radio on this screen first (shared-layout.js radioSpot): where it stands, and the one bottle that stands aside here if it would hide it
  const RSPOT = null, SHIFT = null; void radioSpot; // (the things round: the radio and the bottles are things now, each in its one shared place; no per-screen nudge)
  for (const it of LAY.items) {
    const p = shiftedPlace(it, n, thetaOf, SHIFT), rho = p.rho; setAnchor(p.ang);
    const [wx, wz] = at(0, rho), yw = (it.row === undefined ? 0 : 0.25 * (((it.id.length * 7 + n) % 5) - 2));
    PLACED[it.id] = { x: wx, z: wz, ang: p.ang, rho, seat: it.s, kind: it.kind, mode: it.mode };
    switch (it.kind) {
      case 'shot': SPOTS.shots[it.s] = [wx, wz]; void shot; break;      // (the things round: every glass is a thing, drawn by things.js; this is only its home on this screen)
      case 'cc': seatCoin('cc' + it.s, 0, rho); break;
      case 'cl': seatLighter('cl' + it.s, 0, rho, p.yaw, LCOL[it.s % LCOL.length]); break;
      case 'scen': scenery(it.pick, 0, rho, 0.35 * (it.s + 1)); break;
      case 'weed': weed(0, rho, 0); crumbs(0, rho, 0.22, 5); break;
      case 'ash': ashtray(0, rho, 1); crumbs(0, rho, 0.18, 5); break;
      case 'bowl': seedBowl(-0.06, rho); SPOTS.seedBowl = at(-0.06, rho); crumbs(0, rho, 0.3, 10); break;
      case 'spinner': fidget(0, rho); break;
      case 'chips': chips(0, rho); break;
      case 'keys': keys(0, rho); break;
      case 'bottleA': bottle(0, rho, 0); break;
      case 'bottleB': bottle(0, rho, 1); break;
      case 'phone': phone(0, rho, phoneTurn(it, n), 'phone', null); break;
      case 'phoneB': phone(0, rho, phoneTurn(it, n), 'phoneB', 'alert'); break;
      case 'phoneC': phone(0, rho, phoneTurn(it, n), 'phoneC', 'off'); break;
      case 'radio': PLACED.radio = { ...PLACED.radio }; void radio; break;   // (the things round: the radio is a thing, drawn by things.js)
      case 'chipBlue': case 'chipRed': case 'coin': looseChip(it.kind, 0, rho); break;
      default: break;
    }
  }
  setAnchor(VYA);
  // ---------------------------------------------------------------- the materials and meshes
  const glossy = keep(new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0x9a9a9a, shininess: 70, side: THREE.DoubleSide }));
  const addMesh = (mz, mat) => { const g = keep(mz.build()); const mesh = new THREE.Mesh(g, mat); root.add(mesh); return mesh; };
  addMesh(M, keep(lambert({ side: THREE.DoubleSide }))); addMesh(G, glossy); addMesh(F, keep(lambert({ map: atlas(), alphaTest: 0.45 })));
  const scr = addMesh(screens, keep(new THREE.MeshBasicMaterial({ map: atlas(), vertexColors: true, toneMapped: false })));
  scr.visible = true;
  // (gimmicks round) the props that move: each its own group of up to three small meshes, with materials of its own so a hover can glow it
  for (const k of Object.keys(GIM)) {
    const e = GIM[k], grp = new THREE.Group(); grp.name = 'gim-' + k; e.mats = [];
    for (const [pk, mk] of [['M', () => lambert({ side: THREE.DoubleSide })], ['G', () => new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0x9a9a9a, shininess: 70, side: THREE.DoubleSide })], ['F', () => lambert({ map: atlas(), alphaTest: 0.45 })]]) {
      const mz = e.parts[pk]; if (!mz.n) continue;
      const g = keep(mz.build()); g.translate(-e.ox, -e.oy, -e.oz); g.rotateY(-e.yaw); g.computeBoundingSphere();
      const mat = keep(mk()); e.mats.push(mat);
      grp.add(new THREE.Mesh(g, mat));
    }
    if (e.screen) {
      const vert = !!e.screen.vert, cw = e.screen.cw || 128, ch = e.screen.ch || 256;
      const c = document.createElement('canvas'); c.width = cw; c.height = ch; const tex = keep(new THREE.CanvasTexture(c)); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
      const sg = keep(new THREE.PlaneGeometry(e.screen.w, vert ? e.screen.h : e.screen.d)); if (!vert) sg.rotateX(-PI / 2);
      const sm = new THREE.Mesh(sg, keep(new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }))); sm.position.set(e.screen.x || 0, e.screen.y, e.screen.z || 0); grp.add(sm);
      Object.assign(e.screen, { canvas: c, tex, mesh: sm });
      if (e.screen.kind === 'radio') paintRadio(c.getContext('2d'), cw, ch, { mode: 'off' }); else paintPhone(c.getContext('2d'), 128, 256, null, 0, e.screen.kind || undefined);
      tex.needsUpdate = true;
    }
    if (e.buttons) for (const b of e.buttons) { const m = radioButtonMesh(THREE, b, keep); m.position.set(b.x, b.y, b.z); grp.add(m); b.mesh = m; b.z0 = b.z; }   // (the radio's five buttons: their own meshes, so they can light and dip)
    grp.position.set(e.ox, e.oy, e.oz); grp.rotation.y = e.yaw; if (e.boost) grp.scale.set(e.boost, e.boost, 1); root.add(grp);
    e.group = grp; e.home = { x: e.ox, y: e.oy, z: e.oz, yaw: e.yaw }; e.parts = null;
  }
  SPOTS.gim = GIM;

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
  let sT = 0, wispK = 1; const sRnd = Array.from({ length: NP }, (_, i) => ({ ph: i / NP, wob: rnd() * TAU, dr: (rnd() - 0.5) * 0.02 }));
  function update(dt) {
    sT += dt;
    // the alert phone: three quick blinks once a minute, ignored the rest of the time (the same on every screen: the clock is the view's)
    { const ph = GIM.phoneB, sc = ph && ph.screen; if (sc && sc.canvas && !sc.busy) { const q = (sT + 7) % 60, on = q < 1.2 && (q % 0.4) < 0.2; if (on !== !!sc.flash) { sc.flash = on; paintPhone(sc.canvas.getContext('2d'), 128, 256, null, on ? 1 : 0, 'alert'); sc.tex.needsUpdate = true; } } }
    if (!EMBER) return;
    wispK += ((GIM.blunt && GIM.blunt.hideWisp ? 0 : 1) - wispK) * Math.min(1, dt * 7); // (while the blunt is in his hand the table's wisp goes)
    const sz = sGeo.attributes.size.array, il = Math.hypot(EMBER[0], EMBER[2]) || 1, sIn = [-EMBER[0] / il, -EMBER[2] / il];
    for (let i = 0; i < NP; i++) {
      const r = sRnd[i], age = ((sT * 0.3 + r.ph) % 1);              // 0 at the ember .. 1 gone
      // a thin wisp, kept low (the props round, after the lead's note: it must never cloud a face or a hand): it rises 0.13 m, drifts
      // toward the middle of the table (away from whoever sits behind the ashtray), thins as it goes and is gone before it is big
      const h = age * 0.13, w = Math.sin(sT * 1.3 + r.wob + age * 5) * 0.01 * age + r.dr * age, dr = age * age * 0.07;
      sPos[i * 3] = EMBER[0] + w + sIn[0] * dr; sPos[i * 3 + 1] = EMBER[1] + h; sPos[i * 3 + 2] = EMBER[2] + Math.cos(sT * 0.9 + r.wob) * 0.006 * age + sIn[1] * dr;
      sz[i] = 0.026 + age * 0.045;
      const a = Math.min(1, age * 6) * Math.pow(1 - age, 1.4) * 0.7 * wispK;
      sCol[i * 4] = 0.88; sCol[i * 4 + 1] = 0.9; sCol[i * 4 + 2] = 0.95; sCol[i * 4 + 3] = a;
    }
    sGeo.attributes.position.needsUpdate = true; sGeo.attributes.aCol.needsUpdate = true; sGeo.attributes.size.needsUpdate = true;
  }
  update(0);
  return { dispose() { for (const o of own) if (o && o.dispose) o.dispose(); if (SPOTS.gim === GIM) SPOTS.gim = null; }, keyDir: [kx, kz], update, gim: GIM };
}
