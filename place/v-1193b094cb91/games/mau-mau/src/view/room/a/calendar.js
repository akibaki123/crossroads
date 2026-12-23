// ROOM VERSION A, slot `calendar`: a shop's wall calendar, the kind given out at New Year: a big picture on top (a snowy cabin among firs at dusk, made up), the shop's
// made-up name on a ribbon ("MARKET KOMSIJA, svega po malo"), and the month below (DECEMBAR 2026, Monday first, Sundays in red, the 20th ringed in biro, the 31st crossed).
// A spiral at the top, a tear-off block at the foot, a nail. 0.34 x 0.02 x 0.5. Origin: the centre of its back, facing +z.
import { rng, TAU, PI } from './util.js';

function calTex(kit) {
  return kit.canvasTex(340, 500, (x, w, h) => {
    const R = rng(13); x.fillStyle = '#f6f0de'; x.fillRect(0, 0, w, h);
    const ph = 270, g = x.createLinearGradient(0, 0, 0, ph); g.addColorStop(0, '#2a3f78'); g.addColorStop(0.55, '#c9728a'); g.addColorStop(1, '#f1b878'); x.fillStyle = g; x.fillRect(14, 22, w - 28, ph - 22);
    for (let i = 0; i < 40; i++) { x.fillStyle = 'rgba(255,255,255,0.8)'; x.fillRect(20 + R() * 300, 26 + R() * 90, 1.5, 1.5); }
    x.fillStyle = '#7a8fb5'; x.beginPath(); x.moveTo(14, 175); x.lineTo(90, 120); x.lineTo(140, 160); x.lineTo(210, 105); x.lineTo(290, 165); x.lineTo(326, 150); x.lineTo(326, 195); x.lineTo(14, 195); x.fill();
    x.fillStyle = '#f2f6fb'; for (const [a, b] of [[90, 120], [210, 105]]) { x.beginPath(); x.moveTo(a, b); x.lineTo(a - 14, b + 20); x.lineTo(a + 14, b + 20); x.fill(); }
    x.fillStyle = '#eef3f9'; x.beginPath(); x.moveTo(14, 200); x.quadraticCurveTo(120, 180, 220, 202); x.quadraticCurveTo(290, 190, 326, 200); x.lineTo(326, ph); x.lineTo(14, ph); x.fill();
    x.fillStyle = '#6a3d22'; x.fillRect(120, 178, 80, 44); x.fillStyle = '#4e2a16'; for (let i = 0; i < 4; i++) x.fillRect(120, 184 + i * 10, 80, 2);
    x.fillStyle = '#f4f6fa'; x.beginPath(); x.moveTo(112, 180); x.lineTo(160, 150); x.lineTo(208, 180); x.fill();
    x.fillStyle = '#ffd25a'; x.fillRect(136, 192, 18, 16); x.fillRect(168, 196, 14, 26); x.fillStyle = '#4e2a16'; x.fillRect(144, 192, 2, 16);
    x.fillStyle = '#8a4a2a'; x.fillRect(180, 142, 10, 22); x.fillStyle = 'rgba(240,240,240,0.7)'; for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(186 + i * 5, 134 - i * 12, 6 + i * 2, 0, TAU); x.fill(); }
    const fir = (fx, fy, s) => { x.fillStyle = '#1e4a38'; for (let k = 0; k < 3; k++) { x.beginPath(); x.moveTo(fx, fy - s * (1.0 - k * 0.25) * 1.2); x.lineTo(fx - s * (0.45 + k * 0.18), fy - s * k * 0.3); x.lineTo(fx + s * (0.45 + k * 0.18), fy - s * k * 0.3); x.fill(); } x.fillStyle = '#4a2a16'; x.fillRect(fx - 3, fy, 6, 8); };
    fir(46, 232, 40); fir(80, 242, 30); fir(272, 236, 44); fir(300, 246, 30); fir(236, 228, 24);
    x.strokeStyle = '#7a4a22'; x.lineWidth = 5; x.strokeRect(14, 22, w - 28, ph - 22);
    x.fillStyle = '#b02a24'; x.fillRect(0, ph + 6, w, 40); x.fillStyle = '#f6e7a8'; x.font = 'bold 26px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('MARKET  \u201cKOM\u0160IJA\u201d', w / 2, ph + 22);
    x.font = 'italic 13px serif'; x.fillText('svega po malo, uvek otvoreno', w / 2, ph + 40);
    const top = ph + 54; x.fillStyle = '#233a6a'; x.font = 'bold 20px serif'; x.fillText('DECEMBAR  2026', w / 2, top + 14);
    const days = ['P', 'U', 'S', 'C', 'P', 'S', 'N'], cw = (w - 30) / 7, ry = top + 34;
    days.forEach((d, i) => { x.fillStyle = i === 6 ? '#b02a24' : '#233a6a'; x.font = 'bold 12px sans-serif'; x.fillText(d, 15 + cw * (i + 0.5), ry); });
    for (let d = 1; d <= 31; d++) {                      // 1 December 2026 is a Tuesday: the second column
      const col = d % 7, row = Math.floor(d / 7), cx = 15 + cw * (col + 0.5), cy = ry + 16 + row * 16;
      x.fillStyle = (col === 6 || d === 25) ? '#b02a24' : '#233a6a'; x.font = (d === 20 ? 'bold ' : '') + '13px sans-serif'; x.fillText(String(d), cx, cy);
      if (d === 20) { x.strokeStyle = '#2a4ac0'; x.lineWidth = 1.6; x.beginPath(); x.ellipse(cx, cy, 11, 8, -0.2, 0, TAU); x.stroke(); }
      if (d === 31) { x.strokeStyle = '#b02a24'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(cx - 8, cy + 8); x.lineTo(cx + 8, cy - 8); x.stroke(); }
    }
    x.strokeStyle = 'rgba(0,0,0,0.12)'; x.lineWidth = 1; x.strokeRect(0.5, 0.5, w - 1, h - 1);
  });
}

export function buildCalendar(THREE, kit) {
  const g = new THREE.Group(); g.name = 'calendar';
  const m = new kit.Mesher();
  const W = 0.34, H = 0.46;
  m.box(W + 0.006, H + 0.006, 0.006, { z: 0.003, color: 0xb8a67a, grad: 0 });
  m.box(W + 0.002, 0.03, 0.012, { y: -H / 2 + 0.015, z: 0.009, color: 0xd8cfb4, color2: 0xece5cf, grad: 0.1 });
  for (let i = 0; i < 12; i++) m.cyl(0.0035, 0.0035, 0.014, 5, { x: (i - 5.5) * 0.028, y: H / 2 - 0.004, z: 0.012, rz: PI / 2, color: 0x909090, grad: 0 });
  m.rod([-0.05, H / 2, 0.006], [0, H / 2 + 0.03, 0.002], 0.0015, { color: 0x2a2018, seg: 3, grad: 0 }); m.rod([0.05, H / 2, 0.006], [0, H / 2 + 0.03, 0.002], 0.0015, { color: 0x2a2018, seg: 3, grad: 0 });
  g.add(Object.assign(new THREE.Mesh(m.build(), kit.lambert()), { name: 'card' }));
  const face = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshLambertMaterial({ map: calTex(kit) })); face.position.z = 0.0063; face.name = 'face'; g.add(face);
  return g;
}
