// C / calendar (walls round): a shop's wall calendar, 0.35 x 0.03 x 0.5, origin the centre of its back, faces +z. A kitsch alpine lake with swans
// and a chalet on top, a red ribbon with a made-up shop name ("MARKET TRI KRUSKE, mesovita roba"), the month under it with a pencil cross on every
// day that has passed (it is 20 December) and 31 circled in red. Cardboard back, a metal binding strip with a hole and a nail, the page stack,
// a curled corner. One textured sheet, the rest vertex colour.
import { PI, ext, shade, tex } from './util.js';

function sheet(x, w, h) {
  x.fillStyle = '#f4ecd6'; x.fillRect(0, 0, w, h);
  // the picture (0 .. 0.55 h): sky, snowy peaks, a lake, firs, a chalet with a smoke curl, two swans
  const ph = h * 0.55;
  const sky = x.createLinearGradient(0, 0, 0, ph * 0.6); sky.addColorStop(0, '#5a9ad8'); sky.addColorStop(1, '#f6d0a0'); x.fillStyle = sky; x.fillRect(0, 0, w, ph);
  x.fillStyle = '#e8d8e8'; x.beginPath(); x.moveTo(0, ph * 0.52); x.lineTo(w * 0.18, ph * 0.18); x.lineTo(w * 0.3, ph * 0.36); x.lineTo(w * 0.5, ph * 0.1); x.lineTo(w * 0.72, ph * 0.4); x.lineTo(w * 0.86, ph * 0.22); x.lineTo(w, ph * 0.5); x.lineTo(w, ph * 0.6); x.lineTo(0, ph * 0.6); x.fill();
  x.fillStyle = '#6a7aa0'; x.beginPath(); x.moveTo(w * 0.5, ph * 0.1); x.lineTo(w * 0.42, ph * 0.3); x.lineTo(w * 0.5, ph * 0.26); x.lineTo(w * 0.56, ph * 0.34); x.fill();
  x.fillStyle = '#3a8a5a'; x.fillRect(0, ph * 0.54, w, ph * 0.12);
  const lake = x.createLinearGradient(0, ph * 0.62, 0, ph); lake.addColorStop(0, '#6ac0d8'); lake.addColorStop(1, '#2a6aa0'); x.fillStyle = lake; x.fillRect(0, ph * 0.62, w, ph * 0.38);
  x.fillStyle = 'rgba(255,255,255,0.25)'; for (let i = 0; i < 9; i++) x.fillRect((i * 37) % w, ph * (0.7 + (i % 4) * 0.07), 24, 2);
  const fir = (cx, by, s) => { x.fillStyle = '#1f5a34'; for (let k = 0; k < 3; k++) { x.beginPath(); x.moveTo(cx, by - s * (1.0 - k * 0.0) - k * s * 0.1 + s * 0.1 * 0); x.lineTo(cx - s * (0.34 + k * 0.1), by - s * 0.55 * k * 0.5 - s * 0.0 + s * (0.1 + k * 0.28) - s * 0.35 + s * 0.35); x.lineTo(cx + s * (0.34 + k * 0.1), by - s * 0.55 * k * 0.5 + s * (0.1 + k * 0.28) - s * 0.35 + s * 0.35); x.fill(); } x.fillStyle = '#4a2a14'; x.fillRect(cx - 2, by, 4, 6); };
  fir(w * 0.1, ph * 0.66, 46); fir(w * 0.2, ph * 0.67, 34); fir(w * 0.9, ph * 0.66, 50); fir(w * 0.8, ph * 0.67, 36);
  x.fillStyle = '#c8803a'; x.fillRect(w * 0.55, ph * 0.5, 40, 22); x.fillStyle = '#8a3a22'; x.beginPath(); x.moveTo(w * 0.55 - 5, ph * 0.5); x.lineTo(w * 0.55 + 20, ph * 0.5 - 15); x.lineTo(w * 0.55 + 45, ph * 0.5); x.fill(); x.fillStyle = '#f6d46a'; x.fillRect(w * 0.55 + 8, ph * 0.5 + 6, 8, 8);
  x.strokeStyle = 'rgba(240,240,240,0.7)'; x.lineWidth = 3; x.beginPath(); x.moveTo(w * 0.55 + 30, ph * 0.5 - 14); x.quadraticCurveTo(w * 0.55 + 22, ph * 0.5 - 28, w * 0.55 + 34, ph * 0.5 - 38); x.stroke();
  const swan = (cx, cy, s) => { x.fillStyle = '#fff'; x.beginPath(); x.ellipse(cx, cy, 15 * s, 8 * s, 0, 0, 7); x.fill(); x.lineWidth = 4 * s; x.strokeStyle = '#fff'; x.beginPath(); x.moveTo(cx - 10 * s, cy - 3 * s); x.quadraticCurveTo(cx - 20 * s, cy - 14 * s, cx - 14 * s, cy - 22 * s); x.stroke(); x.fillStyle = '#e8803a'; x.fillRect(cx - 20 * s, cy - 24 * s, 6 * s, 3 * s); };
  swan(w * 0.3, ph * 0.82, 1.2); swan(w * 0.62, ph * 0.9, 0.9);
  x.strokeStyle = '#d8b050'; x.lineWidth = 3; x.strokeRect(1.5, 1.5, w - 3, ph - 3);
  // the shop ribbon
  const ry = ph, rh = h * 0.085; x.fillStyle = '#a82a22'; x.fillRect(0, ry, w, rh);
  x.fillStyle = '#f6e6a0'; x.font = `bold ${Math.round(rh * 0.5)}px serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText("MARKET \u201eTRI KRU\u0160KE\u201c", w / 2, ry + rh * 0.37);
  x.font = `${Math.round(rh * 0.3)}px serif`; x.fillText('me\u0161ovita roba \u00b7 radimo svaki dan', w / 2, ry + rh * 0.76);
  // the month: Dec 2026 starts on a Tuesday; Monday first
  const my = ry + rh; x.fillStyle = '#2a2a2a'; x.font = `bold ${Math.round(h * 0.06)}px serif`; x.textAlign = 'left'; x.fillText('DECEMBAR', 10, my + h * 0.045);
  x.font = `bold ${Math.round(h * 0.04)}px serif`; x.textAlign = 'right'; x.fillText('2026', w - 10, my + h * 0.045);
  const gy = my + h * 0.1, cw = (w - 12) / 7, chh = (h - gy - 6) / 6.2;
  x.font = `${Math.round(h * 0.028)}px sans-serif`; x.textAlign = 'center'; ['PON', 'UTO', 'SRE', '\u010cET', 'PET', 'SUB', 'NED'].forEach((d, i) => { x.fillStyle = i === 6 ? '#b02a22' : '#555'; x.fillText(d, 6 + cw * (i + 0.5), gy); });
  x.font = `bold ${Math.round(h * 0.045)}px sans-serif`;
  for (let d = 1; d <= 31; d++) {
    const idx = d + 0, col = idx % 7, row = Math.floor((idx) / 7); const cx = 6 + cw * (col + 0.5), cy = gy + chh * (row + 0.85);
    x.fillStyle = col === 6 ? '#b02a22' : '#222'; x.fillText(String(d), cx, cy);
    if (d < 20) { x.strokeStyle = 'rgba(70,70,80,0.75)'; x.lineWidth = 2; x.beginPath(); x.moveTo(cx - cw * 0.3, cy - chh * 0.33); x.lineTo(cx + cw * 0.3, cy + chh * 0.1); x.moveTo(cx + cw * 0.3, cy - chh * 0.33); x.lineTo(cx - cw * 0.3, cy + chh * 0.1); x.stroke(); }
    if (d === 31) { x.strokeStyle = '#d02820'; x.lineWidth = 3; x.beginPath(); x.ellipse(cx, cy - chh * 0.12, cw * 0.46, chh * 0.4, -0.2, 0, 7); x.stroke(); }
  }
  x.strokeStyle = 'rgba(0,0,0,0.12)'; x.lineWidth = 1; for (let r = 0; r <= 6; r++) { x.beginPath(); x.moveTo(6, gy + 6 + chh * r); x.lineTo(w - 6, gy + 6 + chh * r); x.stroke(); }
  // a curled bottom-right corner: a darker triangle
  x.fillStyle = 'rgba(0,0,0,0.18)'; x.beginPath(); x.moveTo(w, h - 26); x.lineTo(w - 26, h); x.lineTo(w, h); x.fill(); x.fillStyle = '#e2d8be'; x.beginPath(); x.moveTo(w, h - 22); x.lineTo(w - 22, h); x.lineTo(w - 18, h - 18); x.closePath(); x.fill();
}

export function build(THREE, kit) {
  const g = new THREE.Group(); g.name = 'calendar_c';
  const m = new kit.Mesher();
  ext(m, -0.175, -0.25, 0.0, 0.175, 0.25, 0.005, { color: 0x8a7a5a, grad: 0 });                                              // the cardboard back
  for (let i = 0; i < 3; i++) ext(m, -0.172 + i * 0.001, -0.246 + i * 0.0, 0.005 + i * 0.0015, 0.172 - i * 0.001, 0.246, 0.0065 + i * 0.0015, { color: 0xf0e8d0, grad: 0 });   // the page stack under the sheet
  ext(m, -0.175, 0.236, 0.0, 0.175, 0.25, 0.012, { color: 0x6a6e76, color2: 0x8a8e96, grad: 0.2 });                              // the metal binding strip
  m.cyl(0.006, 0.006, 0.014, 8, { x: 0, y: 0.243, z: 0.013, rx: PI / 2, color: 0x1a1a1e, grad: 0 });                             // the hole
  m.sphere(0.007, { x: 0, y: 0.236, z: 0.0, color: 0xb0a890, grad: 0 }, 6, 4);                                                    // the nail head behind
  for (const sx of [-1, 1]) m.box(0.01, 0.01, 0.004, { x: sx * 0.16, y: 0.243, z: 0.013, color: 0x9aa0a8, grad: 0 });             // two staples
  const b = new THREE.Mesh(m.build(), kit.lambert()); b.name = 'calendar_body'; g.add(b);
  const sm = new kit.Mesher(); const pl = new THREE.PlaneGeometry(0.344, 0.48); pl.translate(0, -0.006, 0.0105); sm.add(pl, { color: 0xffffff, grad: 0 });
  const sh = new THREE.Mesh(sm.build(), new THREE.MeshLambertMaterial({ map: tex(THREE, kit, 280, 400, sheet, null), vertexColors: true })); sh.name = 'calendar_sheet'; g.add(sh);
  return g;
}
