// C / plates (walls round): a shelf of souvenir plates and a crystal bowl, 0.9 x 0.25 x 0.6, origin the centre of the back plate, faces +z.
// A varnished pine shelf on two scrolled brackets with a plate rail, three painted plates standing on it (an alpine chalet, a sailboat at sunset, a
// ring of folk dancers as dots and colour, no real people), a cut-crystal bowl with a doily under it at the right end, and two more plates hung
// on the wall above on wire hangers. Every scene is made up. The plates are textured discs from one atlas (the paintings earn the texture);
// the rest is vertex colour.
import { PI, ext, shade, tex } from './util.js';
import { facetLathe, doilyMesh } from './wall-util.js';

const PINE = 0xb67a3e, PINE_D = 0x8a5a2a, GOLD = 0xd8b048;

// the atlas: 3 x 2 cells of 170 px; each a round painted plate with a blue rim band and a gold line
function atlas(x, w, h) {
  const cw = w / 3, ch = h / 2; x.fillStyle = '#f4f0e4'; x.fillRect(0, 0, w, h);
  const cell = (i, draw) => { const cx = (i % 3) * cw + cw / 2, cy = Math.floor(i / 3) * ch + ch / 2, R = cw * 0.5 - 2; x.save(); x.translate(cx, cy); x.beginPath(); x.arc(0, 0, R, 0, 7); x.fillStyle = '#f8f4ea'; x.fill(); x.clip(); draw(R); x.restore();
    x.save(); x.translate(cx, cy); x.strokeStyle = '#2a4a9a'; x.lineWidth = R * 0.1; x.beginPath(); x.arc(0, 0, R * 0.95, 0, 7); x.stroke(); x.strokeStyle = GOLD_S; x.lineWidth = R * 0.03; x.beginPath(); x.arc(0, 0, R * 0.86, 0, 7); x.stroke();
    x.fillStyle = '#2a4a9a'; for (let k = 0; k < 24; k++) { const a = k * PI / 12; x.beginPath(); x.arc(Math.cos(a) * R * 0.78, Math.sin(a) * R * 0.78, R * 0.025, 0, 7); x.fill(); } x.restore(); };
  const GOLD_S = '#d8b048';
  cell(0, (R) => {   // alpine chalet
    const sk = x.createLinearGradient(0, -R, 0, R * 0.2); sk.addColorStop(0, '#78b0e8'); sk.addColorStop(1, '#fbe0b0'); x.fillStyle = sk; x.fillRect(-R, -R, 2 * R, 2 * R);
    x.fillStyle = '#e8dcec'; x.beginPath(); x.moveTo(-R, R * 0.2); x.lineTo(-R * 0.4, -R * 0.45); x.lineTo(0, R * 0.05); x.lineTo(R * 0.35, -R * 0.55); x.lineTo(R, R * 0.2); x.fill();
    x.fillStyle = '#4a9a54'; x.fillRect(-R, R * 0.15, 2 * R, R); x.fillStyle = '#b8782e'; x.fillRect(-R * 0.25, R * 0.0, R * 0.5, R * 0.32); x.fillStyle = '#9a2a1e'; x.beginPath(); x.moveTo(-R * 0.32, R * 0.0); x.lineTo(0, -R * 0.28); x.lineTo(R * 0.32, R * 0.0); x.fill(); x.fillStyle = '#f6d46a'; x.fillRect(-R * 0.12, R * 0.1, R * 0.1, R * 0.1);
    x.fillStyle = '#1f6a3a'; for (const px of [-0.6, 0.55, 0.7]) { x.beginPath(); x.moveTo(px * R, -R * 0.12); x.lineTo(px * R - R * 0.12, R * 0.3); x.lineTo(px * R + R * 0.12, R * 0.3); x.fill(); } });
  cell(1, (R) => {   // sailboat at sunset
    const sk = x.createLinearGradient(0, -R, 0, 0); sk.addColorStop(0, '#f08a4a'); sk.addColorStop(1, '#fbd080'); x.fillStyle = sk; x.fillRect(-R, -R, 2 * R, R * 1.1); x.fillStyle = '#fff2b0'; x.beginPath(); x.arc(R * 0.3, -R * 0.1, R * 0.2, 0, 7); x.fill();
    const sea = x.createLinearGradient(0, 0, 0, R); sea.addColorStop(0, '#2a6aa8'); sea.addColorStop(1, '#173a78'); x.fillStyle = sea; x.fillRect(-R, R * 0.1, 2 * R, R);
    x.fillStyle = '#f6f0e0'; x.beginPath(); x.moveTo(-R * 0.1, R * 0.35); x.lineTo(-R * 0.1, -R * 0.45); x.lineTo(R * 0.34, R * 0.3); x.fill(); x.beginPath(); x.moveTo(-R * 0.16, R * 0.3); x.lineTo(-R * 0.16, -R * 0.2); x.lineTo(-R * 0.5, R * 0.3); x.fill(); x.fillStyle = '#6a2a1a'; x.fillRect(-R * 0.5, R * 0.34, R * 0.9, R * 0.1);
    x.fillStyle = 'rgba(255,230,150,0.5)'; for (let i = 0; i < 6; i++) x.fillRect(R * 0.15 - i * 4, R * (0.2 + i * 0.1), R * 0.3 + i * 4, 3); });
  cell(2, (R) => {   // a ring of dancers (the kolo): round heads, long skirts, joined hands
    x.fillStyle = '#e8f0d8'; x.fillRect(-R, -R, 2 * R, 2 * R); x.fillStyle = '#7ab05a'; x.beginPath(); x.ellipse(0, R * 0.2, R * 0.8, R * 0.35, 0, 0, 7); x.fill();
    const cols = ['#c82a2a', '#2a5ab8', '#e8b020', '#2a8a4a', '#8a2a8a', '#e87020'];
    for (let k = 0; k < 6; k++) { const a = k * PI / 3 + 0.4, px = Math.cos(a) * R * 0.5, py = Math.sin(a) * R * 0.2 + R * 0.05; x.fillStyle = cols[k]; x.beginPath(); x.moveTo(px - R * 0.07, py + R * 0.2); x.lineTo(px, py - R * 0.08); x.lineTo(px + R * 0.07, py + R * 0.2); x.fill(); x.fillStyle = '#f0c8a0'; x.beginPath(); x.arc(px, py - R * 0.14, R * 0.055, 0, 7); x.fill(); x.fillStyle = '#3a2a1a'; x.fillRect(px - R * 0.055, py - R * 0.2, R * 0.11, R * 0.04); }
    x.strokeStyle = '#3a2a1a'; x.lineWidth = 2; x.beginPath(); x.ellipse(0, R * 0.08, R * 0.5, R * 0.2, 0, 0, 7); x.stroke(); });
  cell(3, (R) => {   // a windmill and tulips
    x.fillStyle = '#9ad0f0'; x.fillRect(-R, -R, 2 * R, R * 1.2); x.fillStyle = '#58a84a'; x.fillRect(-R, R * 0.2, 2 * R, R); x.fillStyle = '#c8b090'; x.beginPath(); x.moveTo(-R * 0.14, R * 0.25); x.lineTo(-R * 0.08, -R * 0.2); x.lineTo(R * 0.08, -R * 0.2); x.lineTo(R * 0.14, R * 0.25); x.fill();
    x.strokeStyle = '#6a4a2a'; x.lineWidth = R * 0.05; for (const a of [0.5, 2.1, 3.6, 5.2]) { x.beginPath(); x.moveTo(0, -R * 0.2); x.lineTo(Math.cos(a) * R * 0.5, -R * 0.2 + Math.sin(a) * R * 0.5); x.stroke(); }
    for (let i = 0; i < 6; i++) { x.fillStyle = ['#e02a4a', '#f0a020', '#e84a8a'][i % 3]; x.beginPath(); x.ellipse(-R * 0.7 + i * R * 0.28, R * 0.55, R * 0.06, R * 0.09, 0, 0, 7); x.fill(); x.strokeStyle = '#2a7a2a'; x.lineWidth = 2; x.beginPath(); x.moveTo(-R * 0.7 + i * R * 0.28, R * 0.62); x.lineTo(-R * 0.7 + i * R * 0.28, R * 0.85); x.stroke(); } });
  cell(4, (R) => {   // a stork on a chimney
    x.fillStyle = '#b8d8f0'; x.fillRect(-R, -R, 2 * R, 2 * R); x.fillStyle = '#a8442a'; x.fillRect(-R * 0.9, R * 0.35, 2 * R * 0.9, R); x.fillStyle = '#7a3220'; x.fillRect(-R * 0.2, R * 0.05, R * 0.4, R * 0.45);
    x.fillStyle = '#fff'; x.beginPath(); x.ellipse(0, -R * 0.12, R * 0.22, R * 0.14, 0, 0, 7); x.fill(); x.fillStyle = '#222'; x.beginPath(); x.ellipse(R * 0.05, -R * 0.1, R * 0.12, R * 0.05, 0, 0, 7); x.fill();
    x.strokeStyle = '#e03a22'; x.lineWidth = R * 0.03; x.beginPath(); x.moveTo(R * 0.15, -R * 0.18); x.quadraticCurveTo(R * 0.28, -R * 0.45, R * 0.18, -R * 0.55); x.stroke(); x.beginPath(); x.moveTo(R * 0.18, -R * 0.55); x.lineTo(R * 0.4, -R * 0.52); x.stroke(); x.beginPath(); x.moveTo(-R * 0.03, -R * 0.0); x.lineTo(-R * 0.03, R * 0.1); x.moveTo(R * 0.06, -R * 0.0); x.lineTo(R * 0.06, R * 0.1); x.stroke(); });
  cell(5, (R) => {   // a wreath of flowers round a made-up word
    x.fillStyle = '#fbf0d8'; x.fillRect(-R, -R, 2 * R, 2 * R);
    for (let k = 0; k < 14; k++) { const a = k * 2 * PI / 14; x.fillStyle = ['#d83a4a', '#f0b030', '#4a7ad8', '#e868a8'][k % 4]; x.beginPath(); x.arc(Math.cos(a) * R * 0.55, Math.sin(a) * R * 0.55, R * 0.1, 0, 7); x.fill(); x.fillStyle = '#3a8a4a'; x.beginPath(); x.ellipse(Math.cos(a + 0.2) * R * 0.55, Math.sin(a + 0.2) * R * 0.55, R * 0.08, R * 0.04, a, 0, 7); x.fill(); }
    x.fillStyle = '#2a4a9a'; x.font = `bold ${Math.round(R * 0.26)}px serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('POZDRAV', 0, -R * 0.08); x.font = `${Math.round(R * 0.2)}px serif`; x.fillText('iz planine', 0, R * 0.15); });
}

export function build(THREE, kit) {
  const g = new THREE.Group(); g.name = 'plates_c';
  const m = new kit.Mesher();
  const SY = -0.2;                                                                    // the shelf's top
  // the shelf: a pine plank with a plate rail (a small lip), two scrolled brackets, a back rail
  ext(m, -0.45, SY - 0.018, 0.0, 0.45, SY, 0.2, { color: PINE, color2: shade(PINE, 1.1), grad: 0.15 });
  ext(m, -0.45, SY, 0.185, 0.45, SY + 0.018, 0.2, { color: PINE_D, grad: 0 });
  ext(m, -0.45, SY, 0.0, 0.45, SY + 0.05, 0.012, { color: PINE_D, grad: 0.1 });
  for (const sx of [-0.33, 0.33]) {
    ext(m, sx - 0.012, SY - 0.085, 0.0, sx + 0.012, SY - 0.018, 0.014, { color: PINE_D, grad: 0.1 }); ext(m, sx - 0.012, SY - 0.018, 0.0, sx + 0.012, SY - 0.012, 0.17, { color: PINE_D, grad: 0 });
    m.rod([sx, SY - 0.085, 0.01], [sx, SY - 0.018, 0.16], 0.01, { color: PINE_D, seg: 4 }); m.torus(0.03, 0.007, { x: sx, y: SY - 0.06, z: 0.09, ry: PI / 2, color: PINE_D, grad: 0 }, 4, 10, PI * 1.3);
  }
  for (const sx of [-0.43, 0.43]) m.sphere(0.014, { x: sx, y: SY - 0.026, z: 0.18, color: PINE_D, grad: 0 }, 6, 4);   // knobs at the ends
  // the crystal bowl at the right end: a faceted fruit bowl on a stem, with a lump of sweets in it
  const bx = 0.31, bz = 0.1;
  m.add(facetLathe(THREE, [[0.0, 0.0], [0.03, 0.0], [0.032, 0.012], [0.012, 0.02], [0.012, 0.05], [0.04, 0.062], [0.09, 0.085], [0.108, 0.12], [0.112, 0.15], [0.1, 0.15], [0.094, 0.12], [0.05, 0.075], [0.0, 0.066]], 10), { x: bx, y: SY + 0.0, z: bz, color: 0xeaf6ff, color2: 0xffffff, grad: 0.08 });
  for (let i = 0; i < 7; i++) { const a = i * 2.4; m.sphere(0.018, { x: bx + Math.cos(a) * 0.04 * (i % 3) * 0.6, y: SY + 0.1 + (i % 2) * 0.012, z: bz + Math.sin(a) * 0.04 * (i % 3) * 0.6, color: [0xd83a3a, 0xf0c030, 0x3aa84a, 0xe8e0d0][i % 4], color2: 0xffffff, grad: 0.1 }, 6, 4); }   // wrapped sweets
  // plate stands: a thin lip at the front of each plate, and the wire hangers of the two on the wall
  const plateXs = [-0.31, -0.05];
  const hang = [[-0.16, 0.17], [0.14, 0.17]];
  for (const [hx, hy] of hang) { m.rod([hx, hy + 0.115, 0.0], [hx - 0.045, hy + 0.1, 0.012], 0.002, { color: 0x6a6a70, seg: 3 }); m.rod([hx, hy + 0.115, 0.0], [hx + 0.045, hy + 0.1, 0.012], 0.002, { color: 0x6a6a70, seg: 3 }); m.sphere(0.007, { x: hx, y: hy + 0.118, z: 0.0, color: GOLD, grad: 0 }, 5, 4); }
  // the plates: a rim ring (torus) round each, and the painted disc
  const rim = (x, y, z, r, tilt) => m.torus(r, 0.007, { x, y, z, rx: tilt, color: 0xf2ede0, grad: 0.1 }, 5, 20);
  const body = new THREE.Mesh(m.build(), kit.lambert({ side: THREE.DoubleSide })); body.name = 'plates_wood'; g.add(body);
  const at = tex(THREE, kit, 768, 512, atlas, null);
  const disc = (i, x, y, z, r, tilt) => {
    const gm = new THREE.CircleGeometry(r, 24); const uv = gm.attributes.uv, p = gm.attributes.position;
    const cu = (i % 3 + 0.5) / 3, cv = 1 - (Math.floor(i / 3) + 0.5) / 2;
    for (let k = 0; k < p.count; k++) uv.setXY(k, cu + p.getX(k) / r * (1 / 6), cv + p.getY(k) / r * (1 / 4));
    gm.rotateX(-tilt); gm.translate(x, y, z); return gm;
  };
  const pm = new kit.Mesher(); const rm = new kit.Mesher();
  const TILT = 0.13;
  [[0, -0.31, 0.12], [1, -0.02, 0.12], [2, 0.0, 0.0]].slice(0, 2).forEach(([i, x]) => { const y = SY + 0.115, z = 0.052; pm.add(disc(i, x, y, z + 0.007, 0.11, TILT), { color: 0xffffff, grad: 0 }); rm.torus(0.112, 0.008, { x, y, z, rx: -TILT, color: 0xf2ede0, grad: 0.1 }, 5, 24); });
  // a third small plate leaning against the bowl's left, and the two on the wall
  { const x = -0.18, y = SY + 0.075, z = 0.07; pm.add(disc(2, x, y, z + 0.006, 0.072, TILT + 0.05), { color: 0xffffff, grad: 0 }); rm.torus(0.074, 0.006, { x, y, z, rx: -(TILT + 0.05), color: 0xf2ede0, grad: 0.1 }, 5, 20); }
  { const [hx, hy] = hang[0]; pm.add(disc(3, hx, hy, 0.014, 0.1, 0), { color: 0xffffff, grad: 0 }); rm.torus(0.102, 0.007, { x: hx, y: hy, z: 0.008, color: 0xf2ede0, grad: 0.1 }, 5, 24); }
  { const [hx, hy] = hang[1]; pm.add(disc(4, hx, hy, 0.014, 0.09, 0), { color: 0xffffff, grad: 0 }); rm.torus(0.092, 0.007, { x: hx, y: hy, z: 0.008, color: 0xf2ede0, grad: 0.1 }, 5, 24); }
  const pd = new THREE.Mesh(pm.build(), new THREE.MeshLambertMaterial({ map: at, vertexColors: true })); pd.name = 'plates_painted'; g.add(pd);
  const rr = new THREE.Mesh(rm.build(), kit.lambert()); rr.name = 'plates_rims'; g.add(rr);
  void plateXs; void rim;
  const dl = doilyMesh(THREE, kit, 0.2, bx, SY + 0.002, bz); dl.name = 'doily_under_bowl'; g.add(dl);
  return g;
}
