// C / scarves (walls round): two football scarves pinned up high, 1.4 x 0.06 x 0.6, origin the centre of the back, faces +z. A red-and-white one and
// a black-and-white one, wool in wide bars with a fringe on each end, each swagged between pins with the ends left hanging: four tails in a row, the
// two scarves meeting at the pin in the middle. No crests, no letters: the bars and the bobble are the club. Round plastic pins in the scarves' colours.
// Vertex colour only (a band per bar), double-sided.
import { PI, shade } from './util.js';
import { strip } from './wall-util.js';

const SW = 0.165;       // the scarf's width (a tail's width, a swag's height)

// a tail: hangs from a pin at (px, py) down `len`, bars of `bar` m alternating a / b, a little sway and fold, ends in a fringe
function tail(THREE, m, px, py, len, a, b, bar, sway, phase) {
  const n = Math.round(len / bar);
  for (let i = 0; i < n; i++) {
    const y0 = py - i * bar, y1 = py - (i + 1) * bar;
    const fn = (t, v) => { const y = y0 + (y1 - y0) * t, u = (py - y) / len; return [px + v * SW + sway * u * u + Math.sin(u * 5 + phase) * 0.008, y, 0.018 + 0.01 * Math.sin(v * 7 + u * 6 + phase) + 0.01 * u]; };
    m.add(strip(THREE, fn, 0, 1, 2, 4), { color: i % 2 ? b : a, grad: 0 });
  }
  const yb = py - len;
  for (let i = 0; i < 11; i++) { const v = -0.5 + (i + 0.5) / 11; const x = px + v * SW + sway + Math.sin(5 + phase) * 0.008; m.rod([x, yb + 0.004, 0.032], [x + (i % 3 - 1) * 0.005, yb - 0.065 - (i % 2) * 0.012, 0.035], 0.0022, { color: i % 2 ? a : b, seg: 3 }); }
  m.box(SW + 0.004, 0.008, 0.008, { x: px + sway, y: yb, z: 0.034, color: shade(a, 0.8), grad: 0 });         // the knotted line the fringe hangs from
}
// a swag between two pins, hanging in a parabola `drop` deep; bars of `bar` m along it, alternating a / b
function swag(THREE, m, x0, x1, py, drop, a, b, bar, phase) {
  const span = x1 - x0, nb = Math.round((span * 1.12) / bar);
  const P = (t) => { const x = x0 + span * t, y = py - drop * 4 * t * (1 - t); return [x, y]; };
  for (let i = 0; i < nb; i++) {
    const t0 = i / nb, t1 = (i + 1) / nb;
    const fn = (t, v) => { const tt = t0 + (t1 - t0) * t, p = P(tt), p2 = P(Math.min(1, tt + 0.01)), p1 = P(Math.max(0, tt - 0.01)); const dx = p2[0] - p1[0], dy = p2[1] - p1[1], L = Math.hypot(dx, dy); const nx = -dy / L, ny = dx / L; return [p[0] + nx * v * SW, p[1] + ny * v * SW, 0.02 + 0.012 * Math.sin(tt * 9 + phase) + 0.01 * Math.sin(v * 4 + tt * 3)]; };
    m.add(strip(THREE, fn, 0, 1, 3, 4), { color: i % 2 ? b : a, grad: 0 });
  }
}
function pin(m, x, y, c) { m.sphere(0.014, { x, y, z: 0.04, sz: 0.7, color: c, color2: shade(c, 1.25), grad: 0.15 }, 8, 5); m.cyl(0.004, 0.004, 0.02, 5, { x, y, z: 0.03, rx: PI / 2, color: 0xc8c8cc, grad: 0 }); }

export function build(THREE, kit) {
  const g = new THREE.Group(); g.name = 'scarves_c';
  const m = new kit.Mesher();
  const RED = 0xc42a2c, WHITE = 0xf2eee4, BLACK = 0x1a1a1e;
  const PY = 0.2;
  // red-and-white: left tail from the pin at -0.64, a swag to the middle pin, a tail down from there
  swag(THREE, m, -0.58, -0.02, PY, 0.17, RED, WHITE, 0.055, 0.0);
  tail(THREE, m, -0.58, PY, 0.34, RED, WHITE, 0.055, -0.02, 0.3);
  tail(THREE, m, -0.02, PY, 0.4, WHITE, RED, 0.055, 0.015, 1.1);
  // black-and-white: from the middle pin to the right pin, tails likewise, a longer drop and thinner bars
  swag(THREE, m, 0.02, 0.58, PY + 0.02, 0.2, BLACK, WHITE, 0.045, 2.0);
  tail(THREE, m, 0.02, PY + 0.02, 0.36, BLACK, WHITE, 0.045, -0.015, 2.4);
  tail(THREE, m, 0.58, PY + 0.02, 0.4, WHITE, BLACK, 0.045, 0.02, 3.1);
  for (const [x, y, c] of [[-0.58, PY, RED], [-0.02, PY, 0xf2eee4], [0.02, PY + 0.02, BLACK], [0.58, PY + 0.02, 0xf2eee4]]) pin(m, x, y, c);
  // two spare pins stuck in the wall below the swags
  pin(m, -0.35, 0.0, 0xe8c030); pin(m, 0.31, -0.02, 0x2a62b8);
  const b = new THREE.Mesh(m.build(), kit.lambert({ side: THREE.DoubleSide })); b.name = 'scarves'; g.add(b);
  return g;
}
