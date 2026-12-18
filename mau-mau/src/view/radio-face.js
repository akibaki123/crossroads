// The radio's looks (his 18 Dec 00:04 "a radion on the table"; 00:28 "radio has 5 buttons ... volume down/up next/last station on/off"):
// its body's measures (table-set.js builds it), its five buttons (their own meshes with a printed icon, so gimmicks.js can light and dip
// each one), where each button can be hit on the front, and the display's canvas (the station's name, the volume bar, the dial and its needle).
// No game logic here.

import { t as tr } from '../i18n.js';
const TAU = Math.PI * 2;

// how big the radio is: every measure below is drawn at the old radio's size and multiplied by this (his 18 Dec 02:23 "make the whole radio a bit
// bigger"; 1.35: its buttons from about 12-18 to 16-24 pixels from his seat at four players). shared-layout.js keeps room for 0.105 x RADIO_K.
export const RADIO_K = 1.35;
const K = RADIO_K, sc = (o) => { const q = {}; for (const k in o) q[k] = typeof o[k] === 'number' ? o[k] * K : Array.isArray(o[k]) ? o[k].map((x) => x * K) : o[k] && typeof o[k] === 'object' ? sc(o[k]) : o[k]; return q; };
// the body, in the radio's own frame (x to the viewer's right, y up from the cloth, +z out of its front toward the viewer), metres
export const RADIO_BODY = sc({
  w: 0.105, h: 0.16, d: 0.05, y0: 0.004,           // upright: as wide as the layout allows, taller instead
  disp: { w: 0.091, h: 0.05, y: 0.127 },            // the amber display
  panel: { w: 0.097, h: 0.054, y: 0.07 },           // the dark plate the buttons stand on
  grille: { w: 0.091, h: 0.032, y: 0.024 },         // the speaker
});
// the five buttons: id (the prop id sent with a press), what it does, where it stands on the panel, its size, its colour.
// Row one: volume down, power, volume up; row two: previous and next station (the two he presses most, the widest).
// cell = where a click lands on it (generous: the panel is split between them, reaching a little into the display and the grille)
export const RADIO_BUTTONS = [
  { id: 'radioVdn', act: 'vdn', x: -0.031, y: 0.083, w: 0.025, h: 0.019, color: 0x2a2622, cell: [-0.06, -0.0155, 0.07, 0.112] },
  { id: 'radioPow', act: 'pow', x: 0, y: 0.083, w: 0.025, h: 0.019, color: 0xc0261c, cell: [-0.0155, 0.0155, 0.07, 0.112] },
  { id: 'radioVup', act: 'vup', x: 0.031, y: 0.083, w: 0.025, h: 0.019, color: 0x2a2622, cell: [0.0155, 0.06, 0.07, 0.112] },
  { id: 'radioPrev', act: 'prev', x: -0.0225, y: 0.057, w: 0.04, h: 0.019, color: 0x2a2622, cell: [-0.06, 0, 0.028, 0.07] },
  { id: 'radioNext', act: 'next', x: 0.0225, y: 0.057, w: 0.04, h: 0.019, color: 0x2a2622, cell: [0, 0.06, 0.028, 0.07] },
].map((b) => ({ ...b, x: b.x * K, y: b.y * K, w: b.w * K, h: b.h * K, cell: b.cell.map((c) => c * K) }));
export const BUTTON_DEPTH = 0.008 * K, BUTTON_DIP = 0.0045 * K;
// across the table it is drawn bigger still, as the lighter's flame and a friend's chips are (each screen builds its own radio, turned to its own
// eye): its buttons come out about 20 / distance pixels wide at 1280 x 720, so 0.8 x the distance (never under 1, at most 1.55) keeps the
// smallest button about 16 pixels from every seat. dist = from the radio to this screen's eye on the cloth (table-set.js faceCam's eye), metres
export const RADIO_FAR = { per: 0.8, max: 1.55 };
export function radioBoost(dist) { return Math.max(1, Math.min(RADIO_FAR.max, RADIO_FAR.per * dist)); }
// the radio on one screen, from its place in the layout (angle round the table, radius from the middle) and that screen's eye on the cloth:
// where it stands, how it turns (its front to the eye) and how big it is drawn (boost: wider and taller, never deeper, since its depth points at
// the eye). It grows toward radioBoost only as far as `fits(box)` allows (shared-layout.js radioSpot: clear of its neighbours' real shapes), and
// where even its own size would reach past the rim or into the ring (`inRim`: -1 move in, +1 move out, 0 fine) it is moved just enough. table-set.js builds it from this, layout-check.mjs measures it.
export function radioPlace(ang, rho, eyeX, eyeZ, fits = () => true, inRim = () => 0) {
  const box = (r, B) => { const x = Math.sin(ang) * r, z = Math.cos(ang) * r, yaw = Math.atan2(eyeX - x, eyeZ - z); return { x, z, rho: r, yaw, boost: B, hx: B * RADIO_BODY.w / 2, hz: RADIO_BODY.d / 2 }; };
  let r = rho;
  for (let k = 0, d; k < 8 && (d = inRim(box(r, 1))) !== 0; k++) r += 0.0025 * d;   // (its own size: in from the rim, or out from the ring, where its corners would reach past, 2 cm at most)
  const x = Math.sin(ang) * r, z = Math.cos(ang) * r, want = radioBoost(Math.hypot(eyeX - x, eyeZ - z));
  let best = box(r, 1);
  for (let B = want; B > 1.0001; B -= 0.025) { const q = box(r, B); if (inRim(q) === 0 && fits(q)) { best = q; break; } }   // (bigger only into clear room)
  return best;
}

// which button a point on the radio's front (its own x, y) is on, or null
export function buttonAt(lx, ly) {
  for (const b of RADIO_BUTTONS) { const [x0, x1, y0, y1] = b.cell; if (lx >= x0 && lx < x1 && ly >= y0 && ly < y1) return b.id; }
  return null;
}

// a button's icon, white and bold on its key (it has to read at 15 pixels from his seat)
export function drawIcon(x, act, W, H) {
  x.clearRect(0, 0, W, H);
  x.fillStyle = x.strokeStyle = '#fbf6ea'; x.lineCap = 'round'; x.lineJoin = 'round';
  const cx = W / 2, cy = H / 2, s = H * 0.34;
  if (act === 'pow') {
    x.lineWidth = H * 0.13; x.beginPath(); x.arc(cx, cy + s * 0.08, s * 0.95, -Math.PI / 2 + 0.62, -Math.PI / 2 - 0.62 + TAU); x.stroke();
    x.beginPath(); x.moveTo(cx, cy - s * 1.15); x.lineTo(cx, cy + s * 0.05); x.stroke();
  } else if (act === 'vdn' || act === 'vup') {
    x.lineWidth = H * 0.16; x.beginPath(); x.moveTo(cx - s, cy); x.lineTo(cx + s, cy); x.stroke();
    if (act === 'vup') { x.beginPath(); x.moveTo(cx, cy - s); x.lineTo(cx, cy + s); x.stroke(); }
  } else {
    const d = act === 'next' ? 1 : -1, tw = s * 1.05;
    for (const k of [-1, 1]) { const tx = cx + k * tw * 0.52 - d * 0; x.beginPath(); x.moveTo(tx - d * tw * 0.5, cy - s); x.lineTo(tx + d * tw * 0.5, cy); x.lineTo(tx - d * tw * 0.5, cy + s); x.closePath(); x.fill(); }
  }
}

// a button's mesh: the key (its own material, so a hover can warm it) with the icon printed on its face; its back sits at z = 0
export function radioButtonMesh(THREE, b, keep = (o) => o) {
  const grp = new THREE.Group(); grp.name = 'radio-' + b.act;
  const geo = keep(new THREE.BoxGeometry(b.w, b.h, BUTTON_DEPTH)); geo.translate(0, 0, BUTTON_DEPTH / 2);
  const mat = keep(new THREE.MeshLambertMaterial({ color: b.color, emissive: 0x000000 }));
  grp.add(new THREE.Mesh(geo, mat));
  const H = 64, W = Math.round(H * b.w / b.h);
  let tex = null;
  if (typeof document !== 'undefined') {
    const c = document.createElement('canvas'); c.width = W; c.height = H; drawIcon(c.getContext('2d'), b.act, W, H);
    tex = keep(new THREE.CanvasTexture(c)); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  }
  const im = keep(new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, color: 0xffffff }));
  const ig = keep(new THREE.PlaneGeometry(b.w * 0.92, b.h * 0.92)); const icon = new THREE.Mesh(ig, im); icon.position.z = BUTTON_DEPTH + 0.0003; icon.renderOrder = 2; grp.add(icon);
  b.mat = mat; b.iconMat = im;
  return grp;
}

// ---- the display: a canvas FACE_W x FACE_H on the radio's front (as wide as RADIO_BODY.disp)
// st: { mode: 'off' | 'tune' | 'on' | 'none', name, needle: 0..1, t (seconds, for blinks), vol: 1..6 and volShow (0..1: the volume bar over the name), poke (0..1: a press while it is off) }
export const FACE_W = 256, FACE_H = 140;
export const VOLS = 6;
export function paintRadio(x, W, H, st = {}) {
  const k = W / FACE_W; x.save(); x.setTransform(k, 0, 0, k, 0, 0);
  const mode = st.mode || 'off', t = st.t || 0, needle = Math.max(0, Math.min(1, st.needle || 0)), lit = mode !== 'off';
  x.fillStyle = '#17120e'; x.fillRect(0, 0, FACE_W, FACE_H);
  // the window: the station's name (or the volume bar for a moment after − or +)
  x.fillStyle = lit ? '#3a2208' : '#100b07'; x.beginPath(); x.roundRect(6, 6, 244, 78, 8); x.fill();
  if (lit) { const g = x.createRadialGradient(128, 45, 10, 128, 45, 140); g.addColorStop(0, 'rgba(255,170,40,0.35)'); g.addColorStop(1, 'rgba(255,120,20,0)'); x.fillStyle = g; x.fillRect(6, 6, 244, 78); }
  x.textAlign = 'center'; x.textBaseline = 'middle';
  const vs = lit ? Math.max(0, Math.min(1, st.volShow || 0)) : 0;
  if (vs > 0) {
    // a speaker and six bars growing to the right, lit up to the volume
    const v = Math.max(0, Math.min(VOLS, st.vol | 0)), on = '#ffc040', dim = 'rgba(255,170,60,0.18)';
    x.fillStyle = on; x.shadowColor = 'rgba(255,150,30,0.8)'; x.shadowBlur = 8;
    x.fillRect(22, 34, 14, 22); x.beginPath(); x.moveTo(36, 34); x.lineTo(54, 18); x.lineTo(54, 72); x.lineTo(36, 56); x.closePath(); x.fill();
    for (let i = 0; i < VOLS; i++) { const bx = 74 + i * 29, bh = 14 + i * 10; x.fillStyle = i < v ? on : dim; x.shadowBlur = i < v ? 8 : 0; x.fillRect(bx, 74 - bh, 21, bh); }
    x.shadowBlur = 0;
  } else {
    let text = st.name || '', col = '#ffb838';
    if (mode === 'off') { text = tr('ISKLJUČEN'); const p = Math.max(0, Math.min(1, st.poke || 0)); col = p > 0 ? `rgb(${Math.round(74 + 150 * p)},${Math.round(52 + 70 * p)},${Math.round(22 + 20 * p)})` : '#4a3416'; }
    else if (mode === 'tune') { text = '~ ~ ~ ~ ~'; col = '#ffcf70'; }
    else if (mode === 'none') { text = tr('NEMA SIGNALA'); col = Math.sin(t * 7) > -0.2 ? '#ff5a38' : '#6a2a18'; }
    else if (!text) text = '...';
    let fs = 48; for (; fs > 20; fs -= 2) { x.font = `800 ${fs}px Arial, sans-serif`; if (x.measureText(text).width <= 228) break; }
    x.font = `800 ${fs}px Arial, sans-serif`;
    if (x.measureText(text).width > 228) { while (text.length > 3 && x.measureText(text + '…').width > 228) text = text.slice(0, -1); text += '…'; }
    x.shadowColor = lit ? 'rgba(255,150,30,0.8)' : 'transparent'; x.shadowBlur = lit ? 8 : 0; x.fillStyle = col; x.fillText(text, 128, 46); x.shadowBlur = 0;
  }
  // the dial: a cream band with ticks, and the red needle
  x.fillStyle = lit ? '#efe4c0' : '#8a8270'; x.beginPath(); x.roundRect(6, 90, 244, 44, 7); x.fill();
  x.fillStyle = '#3a2a14'; x.font = '700 13px Arial, sans-serif'; x.textBaseline = 'alphabetic';
  for (let i = 0; i <= 20; i++) { const px = 18 + i * (220 / 20), big = i % 4 === 0; x.fillRect(px - 1, 94, 2, big ? 18 : 10); if (big) x.fillText(String(88 + i), px, 128); }
  const nx = 18 + needle * 220; x.fillStyle = '#d02418'; x.fillRect(nx - 2, 92, 4, 40);
  x.restore();
}
