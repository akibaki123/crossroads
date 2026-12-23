// What the hall is waiting for (his 23 Dec 04:39: "just put placeholders ofc, and that goes with all that is like planned"): billiards under a dust sheet beside its wrapped cue rack, the ping pong table
// folded up on its wheels, the darts in their open cabinet with the lamp off, the shooting gallery behind a shut roller shutter. Nothing here can be used. Each stands as one line in tables.js with
// `soon: '<whose floor in FLOOR it stands on>'`; the real thing replaces that line. Together under 8 thousand triangles. `near: true`: can't be seen from outside the hall, drawn only for who is in it or at its door.
import { word } from '../../kit/art.js';
const PI = Math.PI, none = { uses: {}, lights: [] };
const spin = (a, L) => L.map(([x, z, r, top]) => [x * Math.cos(a) + z * Math.sin(a), -x * Math.sin(a) + z * Math.cos(a), r, top]);   // rounds of a thing that stands at an angle
const slip = (p, art, name, w, h, lines, o = {}) => { const q = art.pic(name, 150, Math.round(150 * h / w), (x, W, H) => { x.fillStyle = o.paper || '#efe6cc'; x.fillRect(0, 0, W, H); if (o.rule) { x.strokeStyle = o.rule; x.lineWidth = 3; x.strokeRect(5, 5, W - 10, H - 10); } lines.forEach(([s, y, k, c]) => word(x, s, W / 2, H * y, H * k, c || '#2a241c', { fit: W * 0.84 })); }); p.flat(w, h, { mat: 'art', rect: q, gloss: 0.1, ...o.at }); };

// --- billiards: long along its own z, a little crooked as the movers left it
const BA = 0.13;
export const bilijar = {
  id: 'bilijar', soon: 'bilijar', ...none,
  rounds: [...spin(BA, [[0, -0.66, 0.74, 0.86], [0, 0, 0.76, 0.86], [0, 0.66, 0.74, 0.86], [-0.46, -1.06, 0.29, 0.86], [0.46, -1.06, 0.29, 0.86], [-0.46, 1.06, 0.29, 0.86], [0.46, 1.06, 0.29, 0.86]]), [1.4, -2.15, 0.24, 1.5]],
  async build(kit, T) {
    const p = kit.pile, art = kit.art, THREE = kit.THREE; p.at(0, 0, 0, BA);
    // the sheet: a flat top with the rails' edge under it, then folds that fall wider to the hem; one corner has slid up
    const N = 52, A = 0.765, B = 1.325, RING = [[0, 0.832, 0], [0.55, 0.834, 0], [0.9, 0.842, 0], [0.985, 0.858, 0], [1, 0.835, 0.12], [1.012, 0.7, 0.45], [1.02, 0.54, 0.8], [1.03, 0.36, 1]], P = [], I = [];
    for (let j = 0; j < RING.length; j++) for (let i = 0; i <= N; i++) { const a = (i % N) / N * PI * 2, c = Math.cos(a), s = Math.sin(a), q = (Math.abs(c) ** 5 + Math.abs(s) ** 5) ** (-1 / 5), [k, y, f] = RING[j], corner = Math.abs(c * s) * 2, w = (Math.sin(a * 13 + 1) * 0.6 + Math.sin(a * 22 + 2.2) * 0.4) * f, up = f * (0.05 * Math.sin(a * 3 + 0.8) + 0.02 * Math.sin(a * 13) + 0.2 * Math.max(0, 1 - Math.abs(a - 0.86) * 2.4)); P.push(c * q * (A * k + w * 0.026 + f * corner * 0.045), y + (f === 0 && k > 0.2 ? 0.004 * Math.sin(a * 5 + j) : 0) + up, s * q * (B * k + w * 0.026 + f * corner * 0.045)); }
    for (let j = 0; j < RING.length - 1; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; if (j) I.push(a, a + 1, b + 1); I.push(a, b + 1, b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); { const n = g.attributes.normal; for (let j = 0; j < RING.length; j++) { const a = j * (N + 1), b = a + N; for (let k = 0; k < 3; k++) { const m = (n.array[a * 3 + k] + n.array[b * 3 + k]) / 2; n.array[a * 3 + k] = n.array[b * 3 + k] = m; } } for (let i = 0; i <= N; i++) n.setXYZ(i, 0, 1, 0); }
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); p.add(g, { color: 0xc9bfa6, mat: 'cloth' });
    // under it: turned legs, the slate's box where the corner is up
    for (const x of [-0.55, 0.55]) for (const z of [-1.06, 0, 1.06]) p.lathe([[0.05, 0], [0.06, 0.03], [0.042, 0.06], [0.05, 0.14], [0.072, 0.22], [0.05, 0.3], [0.06, 0.34], [0.085, 0.4], [0.085, 0.56]], 7, { x, z, color: 0x5a2c16, mat: 'lacquer', gloss: 0.6 }); p.box(1.2, 0.22, 2.2, { y: 0.63, color: 0x4a2412, mat: 'wood', fine: 0.5 });
    // a cord round it, the movers' slip on top
    const cord = (z) => p.tube([[-0.8, 0.5, z], [-0.787, 0.8, z], [-0.75, 0.868, z], [0, 0.852, z + 0.02], [0.75, 0.868, z], [0.787, 0.8, z], [0.8, 0.5, z]], 0.006, { color: 0x8a6a3a, mat: 'cloth', seg: 4, n: 20, tension: 0.2 }); cord(-0.72); cord(0.62);
    slip(p, art, 'bilijar-slip', 0.3, 0.2, [['BILIJARSKI STO', 0.28, 0.17], ['258 × 142 cm', 0.54, 0.14], ['ISPORUČENO', 0.8, 0.15, '#b0281e']], { rule: '#2a241c', at: { x: -0.36, y: 0.856, z: 0.18, rx: -PI / 2, rz: PI + 0.24 } }); p.end();
    // the cue rack against the pillar, still in its brown paper: string, tape, the cues' tips out of the top
    const q = kit.near; q.at(T.at[0], 0, T.at[1]); q.at(1.4, 0, -2.31, 0.06, -0.1); q.box(0.62, 1.42, 0.1, { y: 0.71, color: 0xa87c4c, mat: 'carpet', fine: 0.35 }); for (const y of [0.32, 1.06]) q.box(0.63, 0.05, 0.106, { y, color: 0xd0b078, mat: 'paint', gloss: 0.5 }); q.box(0.05, 1.425, 0.106, { x: 0.1, y: 0.71, color: 0xd0b078, mat: 'paint', gloss: 0.5 });
    for (let i = 0; i < 6; i++) { const x = -0.24 + i * 0.096, h = 0.1 + (i * 5 % 4) * 0.02; q.cyl(0.0065, 0.008, h, 7, { x, y: 1.42 + h / 2, color: 0xd8b070, mat: 'wood' }); q.cyl(0.0062, 0.0062, 0.014, 7, { x, y: 1.42 + h + 0.007, color: 0x2a5a9a, mat: 'paint' }); } slip(q, art, 'takovi-slip', 0.16, 0.11, [['ŠTAPOVI', 0.36, 0.3], ['6 kom', 0.72, 0.26]], { at: { x: -0.12, y: 0.86, z: 0.0535, rz: -0.05 } }); q.end(); q.end();
  },
};

// --- ping pong: both halves folded up back to back on their wheels, the net over the top, two bats in the holder
const PA = 0.42;
export const pingpong = {
  id: 'pingpong', soon: 'pingpong', near: true, ...none, rounds: spin(PA, [[-0.58, 0, 0.27, 1.6], [-0.2, 0, 0.29, 1.6], [0.2, 0, 0.29, 1.6], [0.58, 0, 0.27, 1.6]]),
  async build(kit) {
    const p = kit.pile, M = { color: 0x2a2c30, mat: 'metal' }; p.at(0, 0, 0, PA);
    for (const s of [-1, 1]) { p.at(0, 0.17, s * 0.13, s > 0 ? 0 : PI, -0.055); p.box(1.525, 1.37, 0.022, { y: 0.685, color: 0x3a86d0, mat: 'lacquer', gloss: 0.35, fine: 0.35 }); for (const x of [-0.7525, 0.7525]) p.box(0.02, 1.37, 0.002, { x, y: 0.685, z: 0.012, color: 0xf0f0ea, mat: 'paint' }); p.box(1.525, 0.02, 0.002, { y: 1.36, z: 0.012, color: 0xf0f0ea, mat: 'paint' }); p.box(0.005, 1.37, 0.002, { y: 0.685, z: 0.012, color: 0xf0f0ea, mat: 'paint' });
      for (const y of [0.02, 1.35]) p.box(1.5, 0.05, 0.03, { y, z: -0.026, ...M }); for (const x of [-0.6, 0.6]) p.box(0.03, 1.3, 0.03, { x, y: 0.68, z: -0.026, ...M }); p.end(); }
    // the frame on the floor, four wheels, a strap that holds the halves together
    for (const x of [-0.58, 0.58]) { p.box(0.04, 0.04, 0.62, { x, y: 0.14, ...M }); for (const z of [-0.27, 0.27]) { p.cyl(0.055, 0.055, 0.03, 14, { x, y: 0.055, z, rz: PI / 2, color: 0x17171a, mat: 'paint' }); p.cyl(0.025, 0.025, 0.034, 10, { x, y: 0.055, z, rz: PI / 2, color: 0xc8a030, mat: 'lacquer' }); p.box(0.012, 0.1, 0.05, { x: x + 0.024, y: 0.105, z, ...M }); } } p.box(1.2, 0.035, 0.035, { y: 0.14, ...M });
    for (const s of [-1, 1]) p.box(1.545, 0.045, 0.003, { y: 0.92, z: s * (0.13 + 0.0125 - 0.041 + 0.002), rx: s * -0.055, color: 0xe07a1e, mat: 'cloth' }); for (const s of [-1, 1]) p.box(0.003, 0.045, 0.2, { x: s * 0.772, y: 0.92, color: 0xe07a1e, mat: 'cloth' });
    // the net thrown over the top: the white band, the mesh hanging a hand's width over this side
    p.tube([[-0.86, 1.5, 0.1], [-0.6, 1.555, 0.06], [0, 1.548, 0.02], [0.5, 1.556, 0.05], [0.8, 1.47, 0.11]], 0.009, { color: 0xf4f4ee, mat: 'cloth', seg: 5, n: 22 }); for (let i = 0; i < 32; i++) { const x = -0.78 + i * 0.049, d = 0.17 + 0.03 * Math.sin(i * 0.7); p.box(0.0022, d, 0.0022, { x, y: 1.54 - d / 2, z: 0.092 + 0.004 * Math.sin(i), rx: -0.06, color: 0x1c2420, mat: 'cloth' }); } for (let j = 0; j < 4; j++) p.tube([[-0.78, 1.5 - j * 0.045, 0.094], [0, 1.488 - j * 0.045, 0.092], [0.76, 1.5 - j * 0.045, 0.094]], 0.0014, { color: 0x1c2420, mat: 'cloth', seg: 3, n: 8 });
    // two bats and a ball in the wire holder at its end
    p.at(-0.785, 0.62, 0, -PI / 2); p.box(0.3, 0.012, 0.1, { z: 0.05, ...M }); p.box(0.3, 0.05, 0.006, { y: 0.03, z: 0.1, ...M }); for (const [x, c, a] of [[-0.07, 0xc02a24, 0.1], [0.075, 0x1a1a1c, -0.16]]) { p.at(x, 0.02, 0.055, 0, -0.06, a); p.cyl(0.078, 0.078, 0.012, 20, { y: 0.21, rx: PI / 2, color: c, mat: 'paint', gloss: 0.25 }); p.box(0.026, 0.11, 0.022, { y: 0.09, color: 0xb88450, mat: 'wood' }); p.end(); } p.ball(0.02, { x: 0.005, y: 0.03, z: 0.055, color: 0xfaf4e4, mat: 'paint', gloss: 0.4 }, 10, 7); p.end(); p.end();
  },
};

// --- darts: the cabinet open on the wall behind it, its own lamp off, no darts; at 0 0 the wall, the thrower stands at -x
export const pikado = {
  id: 'pikado', soon: 'pikado', near: true, ...none,
  async build(kit) {
    const p = kit.pile, art = kit.art, W = { color: 0x5a2e18, mat: 'wood', gloss: 0.5 }; p.at(-0.004, 1.73, 0, -PI / 2); p.box(0.56, 0.56, 0.05, { z: 0.025, ...W, fine: 0.2 }); p.box(0.52, 0.52, 0.006, { z: 0.052, color: 0x20382c, mat: 'cloth' });
    const face = art.pic('pikado', 220, 220, (x, w) => { const N = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5], R = w / 2 * 0.98, q = (a, b, i, c) => { x.fillStyle = c; x.beginPath(); x.arc(0, 0, R * b, (i - 0.5) * PI / 10 - PI / 2, (i + 0.5) * PI / 10 - PI / 2); x.arc(0, 0, R * a, (i + 0.5) * PI / 10 - PI / 2, (i - 0.5) * PI / 10 - PI / 2, true); x.fill(); }; x.fillStyle = '#20382c'; x.fillRect(0, 0, w, w); x.save(); x.translate(w / 2, w / 2); x.fillStyle = '#141416'; x.beginPath(); x.arc(0, 0, R, 0, 7); x.fill();
      for (let i = 0; i < 20; i++) { const d = i % 2; q(0.07, 0.754, i, d ? '#d8c69c' : '#1a1a1c'); q(0.44, 0.475, i, d ? '#2f7a45' : '#b02a24'); q(0.72, 0.754, i, d ? '#2f7a45' : '#b02a24'); word(x, String(N[i]), Math.sin(i * PI / 10) * R * 0.87, -Math.cos(i * PI / 10) * R * 0.87, w * 0.07, '#e8e0cc', { weight: 700 }); } x.fillStyle = '#2f7a45'; x.beginPath(); x.arc(0, 0, R * 0.07, 0, 7); x.fill(); x.fillStyle = '#b02a24'; x.beginPath(); x.arc(0, 0, R * 0.03, 0, 7); x.fill(); x.restore(); });
    p.cyl(0.228, 0.228, 0.036, 28, { z: 0.072, rx: PI / 2, color: 0x1a1a1c, mat: 'paint' }); p.flat(0.448, 0.448, { z: 0.0905, mat: 'art', rect: face, gloss: 0.05 }); p.ring(0.227, 0.004, { z: 0.091, color: 0x8a8e96, mat: 'metal' }, 4, 30);
    for (const s of [-1, 1]) { p.at(s * 0.28, 0, 0.05, s * 0.3); p.box(0.28, 0.56, 0.03, { x: s * 0.14, z: 0.015, ...W, fine: 0.2 }); p.box(0.23, 0.5, 0.004, { x: s * 0.14, z: 0.032, color: 0x1e2a26, mat: 'paint' }); for (let i = 0; i < 3; i++) p.box(0.19, 0.0015, 0.001, { x: s * 0.14, y: 0.14 - i * 0.12, z: 0.0345, color: 0x8a948c, mat: 'paint' }); p.box(0.2, 0.014, 0.028, { x: s * 0.14, y: -0.21, z: 0.045, ...W }); for (let i = 0; i < 3; i++) p.cyl(0.0045, 0.0045, 0.03, 6, { x: s * 0.14 - 0.05 + i * 0.05, y: -0.204, z: 0.046, color: 0x0c0a08, mat: 'paint' }); p.end(); }
    // its lamp on a brass arm: off
    p.tube([[0, 0.28, 0.03], [0, 0.42, 0.06], [0, 0.44, 0.24], [0, 0.4, 0.34]], 0.008, { color: 0xb88a40, mat: 'chrome', n: 14, seg: 6 }); p.at(0, 0.385, 0.35, 0, 0.5); p.lathe([[0.02, 0.05], [0.05, 0.035], [0.075, -0.02], [0.07, -0.02], [0.045, 0.03], [0, 0.04]], 14, { color: 0x244a38, mat: 'lacquer', gloss: 0.6 }); p.ball(0.024, { y: -0.004, color: 0xb8b4a8, mat: 'lacquer', gloss: 0.9 }, 8, 6); p.end(); p.end();
    p.box(0.045, 0.008, 0.62, { x: -2.37, y: 0.004, color: 0xb88a40, mat: 'metal' });   // the line on the floor
  },
};

// --- the shooting gallery: a roller shutter down over its door, the letters over it dark. When a room hangs on sala.gallery all of it goes by itself
export const streljana = {
  id: 'streljana', soon: 'streljana', ...none, solids: [[-0.72, -0.12, 0.72, 0, 2.36, 0, 'gallery']],
  async build(kit) {
    if (kit.room.doors.gallery.to) return; const p = kit.pile, art = kit.art, S = { color: 0x7d8488, mat: 'metal' }; p.at(0, 0, 0, PI);
    for (let i = 0; i < 22; i++) { const y = 0.09 + i * 0.0943; p.box(1.28, 0.084, 0.02, { y, z: 0.035, rx: 0.16, ...S, color: i % 9 === 4 ? 0x747b80 : 0x7d8488 }); } p.box(1.28, 2.1, 0.01, { y: 1.05, z: 0.016, color: 0x2a2c2e, mat: 'metal' }); for (const s of [-1, 1]) p.box(0.07, 2.2, 0.08, { x: s * 0.665, y: 1.1, z: 0.04, color: 0x4a5054, mat: 'metal' }); p.box(1.44, 0.24, 0.12, { y: 2.23, z: 0.06, color: 0x5a6064, mat: 'metal' });
    p.box(1.28, 0.05, 0.04, { y: 0.03, z: 0.045, color: 0x4a5054, mat: 'metal' }); p.box(0.18, 0.03, 0.03, { y: 0.09, z: 0.075, color: 0xc8a030, mat: 'lacquer' }); p.at(0.42, 0.075, 0.075); p.ring(0.022, 0.005, { y: 0.03, color: 0xc8ccd4, mat: 'chrome' }, 4, 12, PI); p.box(0.056, 0.05, 0.026, { color: 0xb88a30, mat: 'chrome' }); p.end();
    { const q = art.pic('streljana', 330, 56, (x, w, h) => { x.fillStyle = '#231c18'; x.fillRect(0, 0, w, h); word(x, 'STRELJANA', w / 2, h * 0.54, h * 0.72, '#8d7a62', { fit: w * 0.9, edge: '#15100d', lw: 4 }); }); p.box(1.24, 0.2, 0.05, { y: 2.465, z: 0.03, color: 0x1a1614, mat: 'metal' }); p.flat(1.18, 0.17, { y: 2.465, z: 0.0565, mat: 'art', rect: q, gloss: 0.6 }); }
    slip(p, art, 'uskoro', 0.34, 0.2, [['USKORO', 0.54, 0.46, '#b0281e']], { at: { x: -0.06, y: 1.46, z: 0.064, rz: 0.03 } }); for (const s of [-1, 1]) p.box(0.06, 0.018, 0.001, { x: -0.06 + s * 0.155, y: 1.553 + s * 0.004, z: 0.0648, rz: s * -0.6, color: 0xd8cfa8, mat: 'paint', gloss: 0.4 }); p.end();
  },
};
