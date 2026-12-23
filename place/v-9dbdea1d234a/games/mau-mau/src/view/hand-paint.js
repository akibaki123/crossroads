// WHAT IS PAINTED ON A HAND (the looks round, 22 Dec): creases, knuckles, pads, nails, and what makes it that person's (Gramps' spots, Karen's
// nails, Chef's plasters). One picture a person: the back of the hand on its left half, the palm on its right, both flat views of the hand in
// the pose it was sculpted in (hand-rig.js BIND), the nails in a corner of their own. Everything is drawn in metres on the hand itself, so a
// crease sits on its joint. Drawn once, kept.

import * as THREE from 'three';
import { FING, THUMB, BIND, handBones } from './hand-rig.js';
import { HAND_CHART as C, NAIL_BOX as NB } from './hand-mesh.js';
import { markShared } from './gfx.js';

const PI = Math.PI, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
// who has what. nails: a colour, len (metres past the finger), short: bitten. rings: [finger, how far up its first bone, what: band | signet | stone]
export const WHO = {
  zoki: { hair: 0x2a1a10, rings: [[2, 0.017, 'band']], old: 0.35 },
  mica: { nails: 0xd8588c, len: 0.0022, rings: [[2, 0.017, 'stone']], spots: 7, old: 0.7, veins: 0.5 },
  gaga: { rings: [[3, 0.013, 'signet']], scab: true },
  baja: { hair: 0x4a3420, dimples: true, sauce: true },
  cica: { nails: 0xc8142a, len: 0.0068, rings: [[2, 0.017, 'stone']] },
  laki: { bitten: true, pen: true, freckles: true },
  profa: { ink: true, chalk: true, old: 0.4 },
  kum: { hair: 0x1e1612, rings: [[2, 0.017, 'band'], [3, 0.013, 'signet']], old: 0.3 },
  seka: { nails: 0xf07a1e, len: 0.0034, star: true, rings: [[0, 0.018, 'band']] },
  deda: { spots: 16, old: 1, veins: 1, yellow: true, rings: [[2, 0.017, 'band']] },
  zile: { nails: 0x16141c, len: 0.0008, letters: ['M', 'A', 'U', '!'] },
  sef: { plasters: [[0, 1, 0.011], [2, 2, 0.007]], burn: true, hair: 0x1a1210 },
  bata: { hair: 0x2a1c14, scab: true, rings: [[3, 0.013, 'signet']], veins: 0.4 },
};
const NONE = {};
export const whoOf = (id) => WHO[id] || NONE;

const B = handBones(BIND, 1);
const _p = new THREE.Vector3(), _n = new THREE.Vector3();
const digitOf = (d) => (d < 4 ? FING[d] : THUMB), boneOf = (d, j) => (d < 4 ? 1 + d * 3 + j : 13 + j);
// a point of digit d's skin: bone j, z along that bone, a round it (0 the thumb's side, 90 deg the back, -90 the palm)
function onSkin(d, j, z, a, lift = 1) {
  const F = digitOf(d), r = (F.r[j] + (F.r[j + 1] - F.r[j]) * clamp(z / F.l[j], 0, 1)) * lift, b = B[boneOf(d, j)];
  _p.set(Math.cos(a) * r, Math.sin(a) * r, z).applyMatrix4(b); _n.set(Math.cos(a), Math.sin(a), 0).transformDirection(b);
  return { x: _p.x, z: _p.z, up: _n.y };
}
const CACHE = new Map();
// side: -1 right, +1 left. Only who has something on one hand alone (letters, a plaster, ink) gets two pictures
export function handTex(id, skinHex, side = -1, size = 512) {
  const L = whoOf(id), two = !!(L.letters || L.plasters || L.pen || L.ink || L.star || L.scab || L.sauce || L.burn), key = `${id && WHO[id] ? id : '-'}|${skinHex}|${two ? side : 0}|${size}`;
  if (CACHE.has(key)) return CACHE.get(key); if (typeof document === 'undefined') return null;   // (the checks in Node: no picture)
  const cv = document.createElement('canvas'); cv.width = cv.height = size; const c = cv.getContext('2d');
  paint(c, size, L, new THREE.Color(skinHex), two ? side : -1);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; markShared(t); CACHE.set(key, t); return t;
}
function paint(c, S, L, skin, side) {
  const kx = S * 0.5 / (C.x1 - C.x0), kz = S / (C.z1 - C.z0), X = (x, pal) => (x - C.x0) * kx + (pal ? S / 2 : 0), Y = (z) => S - (z - C.z0) * kz;
  const css = (col, a = 1) => { const h = col.getRGB({}, THREE.SRGBColorSpace); return `rgba(${Math.round(clamp(h.r, 0, 1) * 255)},${Math.round(clamp(h.g, 0, 1) * 255)},${Math.round(clamp(h.b, 0, 1) * 255)},${a})`; };
  const tone = (r, g, b) => new THREE.Color(skin.r * r, skin.g * g, skin.b * b);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  c.fillStyle = css(skin); c.fillRect(0, 0, S, S); c.lineCap = 'round'; c.lineJoin = 'round';
  // a soft patch of colour (x, z in metres; rx, rz its size)
  const patch = (pal, x, z, rx, rz, col, a) => { c.save(); c.beginPath(); c.rect(pal ? S / 2 : 0, 0, S / 2, S); c.clip(); c.translate(X(x, pal), Y(z)); c.scale(rx * kx, rz * kz); const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, css(col, a)); g.addColorStop(0.5, css(col, a * 0.62)); g.addColorStop(1, css(col, 0)); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1, 0, PI * 2); c.fill(); c.restore(); };
  // a line on the skin of a digit, drawn on whichever view sees it (both, where it goes round the side)
  const line = (pts, w, col, a) => { for (const pal of [false, true]) { c.save(); c.beginPath(); c.rect(pal ? S / 2 : 0, 0, S / 2, S); c.clip(); c.beginPath(); let on = false; for (const p of pts) { const ok = p.up == null ? p.pal === pal : pal ? p.up < 0.25 : p.up > -0.25; if (!ok) { on = false; continue; } if (on) c.lineTo(X(p.x, pal), Y(p.z)); else c.moveTo(X(p.x, pal), Y(p.z)); on = true; } c.lineWidth = Math.max(0.8, w * kx); c.strokeStyle = css(col, a); c.stroke(); c.restore(); } };
  const arc = (d, j, z, a0, a1, sag, n = 9) => Array.from({ length: n }, (_, i) => { const t = i / (n - 1), a = a0 + (a1 - a0) * t; return onSkin(d, j, z + sag * Math.sin(t * PI), a); });
  const dab = (d, j, z, a, r, col, al, lift = 1) => { const p = onSkin(d, j, z, a, lift); patch(p.up < 0, p.x, p.z, r, r, col, al); };
  const old = L.old || 0, dark = tone(0.62, 0.42, 0.36), rosy = tone(1.02, 0.72, 0.68), pale = tone(1.1, 1.08, 1.06), BACK = PI / 2, PALM = -PI / 2;

  // ---- the palm's side: a warmer palm, paler in its hollow; the pads rosier
  patch(true, 0.0, 0.05, 0.046, 0.055, tone(1.07, 0.93, 0.9), 0.75); patch(true, 0.0, 0.056, 0.02, 0.026, pale, 0.45);
  patch(true, 0.026, 0.04, 0.026, 0.03, rosy, 0.42); patch(true, -0.027, 0.036, 0.018, 0.032, rosy, 0.36); patch(true, 0.0, 0.082, 0.045, 0.012, rosy, 0.34);
  for (let d = 0; d < 5; d++) { const F = digitOf(d); dab(d, 2, F.l[2] * 0.72, PALM, 0.0125, rosy, 0.75); dab(d, 1, F.l[1] * 0.5, PALM, 0.010, rosy, 0.32); if (d < 4) dab(d, 0, F.l[0] * 0.66, PALM, 0.011, rosy, 0.28); }
  // the palm's lines: life, head, heart, and the small ones (each a soft shadow with a thin dark line in it)
  const pl = (P, w, a) => { const pts = []; for (let i = 0; i <= 14; i++) { const t = i / 14, u = 1 - t; pts.push({ x: u * u * P[0][0] + 2 * u * t * P[1][0] + t * t * P[2][0], z: u * u * P[0][1] + 2 * u * t * P[1][1] + t * t * P[2][1], pal: true }); } line(pts, w * 2.8, rosy, a * 0.4); line(pts, w, dark, a); };
  const pa = 0.55 + 0.25 * old;
  pl([[0.036, 0.071], [0.002, 0.068], [0.0095, 0.016]], 0.0011, pa); pl([[0.036, 0.0725], [0.006, 0.066], [-0.027, 0.048]], 0.001, pa); pl([[-0.038, 0.064], [-0.01, 0.062], [0.012, 0.087]], 0.001, pa);
  pl([[0.004, 0.03], [0.001, 0.045], [-0.002, 0.062]], 0.0006, 0.3 + 0.3 * old); pl([[-0.036, 0.057], [-0.032, 0.056], [-0.026, 0.0565]], 0.0006, 0.35);
  for (const [z, a] of [[0.0015, 0.5], [-0.0045, 0.32]]) pl([[0.024, z], [0, z + 0.003], [-0.024, z]], 0.0009, a);
  // the creases under every joint, and where the finger meets the palm
  for (let d = 0; d < 5; d++) { const F = digitOf(d);
    for (const [j, z, w, a] of [[0, F.l[0] - 0.0008, 0.0011, 0.62], [0, F.l[0] + 0.0014, 0.0007, 0.3], [1, F.l[1], 0.001, 0.55], ...(d < 4 ? [[0, F.l[0] * 0.36, 0.001, 0.42]] : [])]) line(arc(d, j, Math.min(z, F.l[j] + 0.002), PALM - 1.25, PALM + 1.25, 0.0004), w, dark, a); }
  // ---- the back: rosy knuckles, the little folds over the middle joints
  for (let d = 0; d < 5; d++) { const F = digitOf(d);
    if (d < 4) { patch(false, F.k[0], F.k[2] - 0.001, 0.0125, 0.0125, rosy, 0.4 + 0.15 * old); patch(false, F.k[0], F.k[2] + 0.004, 0.005, 0.004, pale, 0.25); }
    dab(d, 0, F.l[0], BACK, 0.0105, rosy, 0.5); dab(d, 1, F.l[1], BACK, 0.008, rosy, 0.36);
    for (const [j, z, sp, a] of [[0, F.l[0] - 0.0030, -0.0009, 0.34], [0, F.l[0] - 0.0002, 0, 0.46], [0, F.l[0] + 0.0026, 0.0009, 0.34], [1, F.l[1] - 0.0012, -0.0004, 0.26], [1, F.l[1] + 0.0010, 0.0004, 0.26]]) { const jj = z > F.l[j] ? j + 1 : j, zz = z > F.l[j] ? z - F.l[j] : z; line(arc(d, jj, zz, BACK - 0.85, BACK + 0.85, sp), 0.0007 + 0.0003 * old, dark, a * (0.8 + 0.6 * old)); }
    // the nail's bed: a soft fold round it
    line([...Array(13)].map((_, i) => { const t = i / 12, a = PI * (1 - t), r = d === 4 ? 0.86 : 0.74; const zz = F.l[2] * 0.36 - 0.0009 + (1 - Math.sin(a)) * F.l[2] * 0.62; return onSkin(d, 2, zz, BACK + Math.asin(clamp(Math.cos(a) * r, -0.98, 0.98))); }), 0.0018, tone(0.74, 0.5, 0.44), 0.62);
  }
  // veins and cords
  if (L.veins) { const v = tone(0.72, 0.78, 0.86), P = (pts, a) => line(pts.map(([x, z]) => ({ x, z, pal: false })), 0.0022, v, a * L.veins); P([[-0.018, 0.016], [-0.013, 0.036], [-0.02, 0.054], [-0.021, 0.075]], 0.5); P([[-0.013, 0.036], [0.0, 0.055], [0.0, 0.078]], 0.45); P([[0.013, 0.02], [0.014, 0.046], [0.022, 0.06], [0.022, 0.078]], 0.42); }
  if (old > 0.6) for (let i = 0; i < 16; i++) { const x = (rnd() - 0.5) * 0.06, z = 0.012 + rnd() * 0.055, l = 0.006 + rnd() * 0.008; line([{ x: x - l / 2, z: z, pal: false }, { x, z: z + 0.0012, pal: false }, { x: x + l / 2, z: z - 0.0004, pal: false }], 0.0006, dark, 0.22); }
  if (L.dimples) for (let d = 0; d < 4; d++) { patch(false, FING[d].k[0], FING[d].k[2] - 0.001, 0.0048, 0.004, tone(0.74, 0.55, 0.48), 0.6); }
  if (L.spots) for (let i = 0; i < L.spots; i++) { const x = (rnd() - 0.5) * 0.068, z = 0.004 + rnd() * 0.084, r = 0.0014 + rnd() * 0.0032; patch(false, x, z, r * 1.3, r, tone(0.62, 0.42, 0.3), 0.75); patch(false, x + r * 0.3, z, r * 0.8, r * 0.7, tone(0.62, 0.42, 0.3), 0.5); }
  if (L.freckles) for (let i = 0; i < 46; i++) patch(false, (rnd() - 0.5) * 0.074, -0.02 + rnd() * 0.112, 0.0011, 0.001, tone(0.72, 0.48, 0.34), 0.7);
  if (L.hair) { const h = new THREE.Color(L.hair); for (let i = 0; i < 210; i++) { const x = -0.034 + rnd() * 0.05, z = -0.05 + rnd() ** 1.4 * 0.115, l = 0.0045 + rnd() * 0.004; line([{ x, z, pal: false }, { x: x - l * 0.45, z: z + l * 0.6, pal: false }], 0.00042, h, 0.42 * clamp(1.25 - z / 0.07, 0.15, 1)); } for (let d = 0; d < 4; d++) for (let i = 0; i < 15; i++) { const a = BACK + (rnd() - 0.5) * 1.1, z = 0.011 + rnd() * 0.012, p = onSkin(d, 0, z, a), q = onSkin(d, 0, z + 0.0038, a + 0.2); line([p, q], 0.0004, h, 0.42); } }
  // ---- one person's own things
  const flat = (pal, x, z, rot, fn) => { c.save(); c.beginPath(); c.rect(pal ? S / 2 : 0, 0, S / 2, S); c.clip(); c.translate(X(x, pal), Y(z)); c.scale(kx * (side > 0 ? -1 : 1), kz); c.rotate(side > 0 ? -rot : rot); fn(); c.restore(); };   // (drawn in metres, never mirrored on the left hand: x to his right as he looks at it, y down to the wrist)
  if (L.letters) L.letters.forEach((ch, i) => { const d = side < 0 ? i : 3 - i, p = onSkin(d, 0, FING[d].l[0] * 0.56, BACK); const dir = FING[d].splay * BIND[12]; flat(false, p.x, p.z, side < 0 ? dir : -dir, () => { c.scale(0.001, 0.001); c.font = '900 14px "Arial Black", system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = 'rgba(24,34,60,0.86)'; c.fillText(ch, 0, 0); }); });
  if (L.plasters && side < 0) for (const [d, j, z] of L.plasters) { const w = 0.0088, F = digitOf(d), n = 16; for (const [ww, col, a] of [[w, new THREE.Color(0x3f86d8), 1], [w * 0.62, new THREE.Color(0x5b9ce6), 1]]) { const band = [...Array(n + 1)].map((_, i) => onSkin(d, j, clamp(z, 0, F.l[j]), (i / n) * PI * 2, 1)); line(band, ww, col, a); } const p = onSkin(d, j, z, BACK); patch(false, p.x, p.z, 0.0034, 0.0034, new THREE.Color(0xe8f2ff), 0.9); }
  if (L.burn && side > 0) { patch(false, 0.008, 0.05, 0.011, 0.0042, new THREE.Color(0x9a3022), 0.75); patch(false, 0.008, 0.05, 0.0075, 0.0022, new THREE.Color(0xe08a78), 0.7); }
  if (L.scab && side < 0) for (const d of [0, 1]) { patch(false, FING[d].k[0], FING[d].k[2], 0.0046, 0.0036, new THREE.Color(0x7a2418), 0.85); }
  if (L.ink) { if (side < 0) { dab(1, 2, 0.005, 0.15, 0.0062, new THREE.Color(0x23408e), 0.9); dab(1, 2, 0.010, -0.35, 0.0042, new THREE.Color(0x23408e), 0.7); dab(4, 2, 0.013, PALM, 0.0045, new THREE.Color(0x23408e), 0.55); } }
  if (L.chalk && side < 0) for (const d of [0, 4]) dab(d, 2, digitOf(d).l[2] * 0.8, PALM, 0.0085, new THREE.Color(0xf4f4f0), 0.55);
  if (L.sauce && side < 0) { dab(0, 2, 0.012, PALM + 0.5, 0.006, new THREE.Color(0xc02a14), 0.75); }
  if (L.pen && side > 0) flat(false, -0.002, 0.05, 0.15, () => { c.scale(0.001, 0.001); c.strokeStyle = 'rgba(30,60,170,0.85)'; c.lineWidth = 1.3; c.beginPath(); c.arc(0, 0, 11, 0, PI * 2); c.stroke(); c.beginPath(); c.arc(0, 1.5, 6, 0.2, PI - 0.2); c.stroke(); c.fillStyle = 'rgba(30,60,170,0.85)'; for (const s of [-1, 1]) { c.beginPath(); c.arc(s * 4, -4, 1.5, 0, PI * 2); c.fill(); } c.beginPath(); c.moveTo(-8, -13); c.lineTo(-4, -18); c.lineTo(0, -13); c.lineTo(4, -18); c.lineTo(8, -13); c.stroke(); });   // (a crowned smiley in ballpoint: he was bored in class)
  if (L.star && side < 0) flat(false, 0.026, 0.055, 0.3, () => { c.scale(0.001, 0.001); c.fillStyle = 'rgba(26,30,52,0.86)'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -PI / 2 + i * PI / 5, r = i % 2 ? 2.6 : 6.4; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.fill(); });
  // ---- the nails' corner (their root at the bottom), and a spot of gold for a ring
  { const x0 = NB[0] * S, w = NB[2] * S, h = NB[3] * S, y0 = S - NB[1] * S - h; c.save(); c.beginPath(); c.rect(x0 - w * 0.2, y0 - h * 0.05, w * 1.4, h * 1.1); c.clip();
    if (L.nails != null) { const n = new THREE.Color(L.nails); c.fillStyle = css(n); c.fillRect(x0 - w, y0 - h, w * 3, h * 3); const g = c.createLinearGradient(x0, 0, x0 + w, 0); g.addColorStop(0, 'rgba(0,0,0,0.22)'); g.addColorStop(0.35, 'rgba(255,255,255,0.22)'); g.addColorStop(1, 'rgba(0,0,0,0.2)'); c.fillStyle = g; c.fillRect(x0 - w, y0 - h, w * 3, h * 3); }
    else { const bed = L.yellow ? tone(1.12, 1.02, 0.76) : tone(1.2, 1.0, 1.02), tip = bed.clone().lerp(new THREE.Color(L.yellow ? 0xf0e2b8 : 0xfff4e8), 0.55); c.fillStyle = css(bed); c.fillRect(x0 - w, y0 - h, w * 3, h * 3);
      c.fillStyle = css(tip, 0.5); c.beginPath(); c.ellipse(x0 + w / 2, y0 + h * 1.0, w * 0.3, h * 0.16, 0, 0, PI * 2); c.fill();   // (the half moon)
      if (!L.bitten) { c.fillStyle = css(tip); c.beginPath(); c.moveTo(x0 - w, y0 - h); c.lineTo(x0 + w * 2, y0 - h); c.lineTo(x0 + w * 1.3, y0 + h * 0.2); c.quadraticCurveTo(x0 + w / 2, y0 + h * 0.02, x0 - w * 0.3, y0 + h * 0.2); c.fill(); }
      { const g = c.createLinearGradient(x0, 0, x0 + w, 0), d = css(tone(0.72, 0.5, 0.44), 0.55); g.addColorStop(0, d); g.addColorStop(0.16, css(bed, 0)); g.addColorStop(0.84, css(bed, 0)); g.addColorStop(1, d); c.fillStyle = g; c.fillRect(x0 - w, y0 - h, w * 3, h * 3); c.fillStyle = css(new THREE.Color(0xffffff), 0.3); c.beginPath(); c.ellipse(x0 + w * 0.36, y0 + h * 0.5, w * 0.09, h * 0.26, 0, 0, PI * 2); c.fill(); } }
    c.restore(); }
  c.fillStyle = '#f2c04a'; c.fillRect(S * 0.004, S * 0.004, S * 0.016, S * 0.02); c.fillStyle = L === WHO.mica ? '#fbf4ee' : '#d02848'; c.fillRect(S * 0.004, S * 0.034, S * 0.016, S * 0.02);
}
export const RING_UV = { gold: [0.012, 1 - 0.014], stone: [0.012, 1 - 0.044] };
