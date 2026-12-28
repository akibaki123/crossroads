// THE WORLDS IN HIS EYE, each a small thing in the middle of the next (the cosy room's ball has the way of it: rooms/igre/kugla/worlds.js, chain.js, paint.js; what `h`, `round`, `mask`, `paint`, `over` are stands there):
// an atom, the molecule it is in, the thread of life that is in, the nucleus it is wound up in, the cell, the web of his iris, the iris itself in the colour of his own eyes. From there on it is the real him (flight.js).
import { rnd, BRUSH } from '../rooms/igre/kugla/worlds.js';
const { rgba, mixc, disc, ell, rad, lin, glow, all, line, blade, add, orb } = BRUSH, PI = Math.PI, TAU = PI * 2, { sin, cos, max, hypot, abs } = Math;
export const CHAIN = ['atom', 'molekul', 'nit', 'jedro', 'celija', 'tkivo', 'duzica'];
// the iris in the last world: its radius there, and where its middle is (the way out goes from a spot low on its left side, so that what one sees is the weave and not the hole)
export const IRIS = { r: 0.5, x: 0.16, y: -0.27 };
export const eye = { iris: 0x5a3a22, pupil: 0.52 };          // his own (paint.js sets it before it draws)
const hue = (k) => mixc(eye.iris, k < 0 ? 0x080408 : 0xfff0d0, abs(k));
const dots = (c, R, n, r1, L, a, s = 0.006) => { for (let i = 0; i < n; i++) disc(c, (R() * 2 - 1) * r1, (R() * 2 - 1) * r1, s * (0.3 + R()), rgba(L[(R() * L.length) | 0], a * R())); };
const soft = (c, r) => { c.beginPath(); c.arc(0, 0, r, 0, TAU); };
const ring = (c, r, w, s) => { c.strokeStyle = s; c.lineWidth = w; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); };
// light round the hole, none in it (what `round` promises: the tiles would show a square)
const halo = (c, h, r1, col, a) => add(c, () => { c.fillStyle = rad(c, 0, 0, r1, [[0, rgba(col, 0)], [h * 0.8 / r1, rgba(col, 0)], [h / r1, rgba(col, a)], [(h + (r1 - h) * 0.4) / r1, rgba(col, a * 0.3)], [1, rgba(col, 0)]]); c.beginPath(); c.arc(0, 0, r1, 0, TAU); c.fill(); });
// a wavy tube: dark under, colour, light along its back
const tube = (c, P, w, col, k = 1) => { c.lineCap = c.lineJoin = 'round'; line(c, P.map(([x, y]) => [x + w * 0.25, y + w * 0.35]), w * 1.25, `rgba(0,0,8,${0.4 * k})`); line(c, P, w, rgba(mixc(col, 0, 0.45), k)); line(c, P, w * 0.66, rgba(col, k)); line(c, P.map(([x, y]) => [x - w * 0.12, y - w * 0.16]), w * 0.2, rgba(mixc(col, 0xffffff, 0.65), 0.8 * k)); };

export const WORLDS = {
  atom: { h: 0, paint(c) { const R = rnd(17); all(c, '#03050f'); add(c, () => { glow(c, 0, 0, 1.35, 0x1c4cc8, 0.34); glow(c, 0, 0, 0.75, 0x2aa8ff, 0.3);
      // where an electron may be: more often here, seldom there
      for (let i = 0; i < 5200; i++) { const a = R() * TAU, s = R(), r = (s < 0.45 ? 0.42 : s < 0.85 ? 0.7 : 0.9) + (R() + R() + R() - 1.5) * 0.12; disc(c, cos(a) * r, sin(a) * r, 0.0015 + 0.0025 * R(), rgba([0x4ab8ff, 0x8ae0ff, 0x6a7cff][(R() * 3) | 0], 0.1 + 0.34 * R())); }
      for (let i = 0; i < 4; i++) { const t = i * PI / 4 + 0.3, a = 0.78 + 0.05 * (i % 2), b = 0.24; c.save(); c.rotate(t); for (const [w, q] of [[0.03, 0.08], [0.011, 0.25], [0.004, 0.85]]) { c.strokeStyle = rgba(0x7ad4ff, q); c.lineWidth = w; c.beginPath(); c.ellipse(0, 0, a, b, 0, 0, TAU); c.stroke(); } const p = 0.7 + i * 1.9, x = cos(p) * a, y = sin(p) * b; glow(c, x, y, 0.13, 0x9ae8ff, 0.9); disc(c, x, y, 0.017, '#ffffff'); c.restore(); }
      glow(c, 0, 0, 0.42, 0xffa050, 0.75); });
      const P = []; for (let i = 0; i < 19; i++) { const a = i * 2.39996, r = 0.032 * Math.sqrt(i); P.push([cos(a) * r, sin(a) * r, 0.03 * cos(i * 1.7), i]); } P.sort((a, b) => (hypot(b[0], b[1]) - b[2]) - (hypot(a[0], a[1]) - a[2])); for (const [x, y, , i] of P) orb(c, x, y, 0.045, i % 2 ? 0xfff0c0 : 0xe8f6ff, i % 2 ? 0xff7a34 : 0x5a9cf0, i % 2 ? 0x7a1c10 : 0x14306c); } },

  // it is one ball of a molecule
  molekul: { h: 0.2, round: 0.42, mask(c) { soft(c, 0.195); },
    paint(c) { const R = rnd(23); all(c, rad(c, 0, 0, 1.5, [[0, '#123a5c'], [0.5, '#0c1c44'], [1, '#080820']])); add(c, () => { for (let i = 0; i < 20; i++) { const a = R() * TAU, r = 0.7 + R() * 0.7; for (let j = 0; j < 5; j++) glow(c, cos(a) * r + (R() - 0.5) * 0.3, sin(a) * r + (R() - 0.5) * 0.3, 0.1 + R() * 0.1, [0x2a8ad8, 0x6a4ae0, 0x20b0a0][i % 3], 0.13); } });
      const h = 0.62, A = Array.from({ length: 6 }, (_, i) => [cos(i * PI / 3 + PI / 6 + PI) * h * 0.92 + 0.53, sin(i * PI / 3 + PI / 6 + PI) * h * 0.92 + 0.28]), o = A.reduce((b, p) => (hypot(...p) < hypot(...b) ? p : b)), Q = A.map(([x, y]) => [x - o[0], y - o[1]]), B = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0]], i0 = A.indexOf(o), L = [[-0.62, 0.14], [-0.95, -0.3], [-0.84, 0.66], [0.08, -0.66], [-0.36, -0.98]];
      const stick = (a, b, w = 0.075) => { const x = b[0] - a[0], y = b[1] - a[1], l = hypot(x, y); c.save(); c.translate(...a); c.rotate(Math.atan2(y, x)); c.fillStyle = lin(c, 0, -w, 0, w, [[0, '#d8f0ff'], [0.3, '#8ab4d8'], [1, '#1a2c50']]); c.fillRect(0, -w, l, w * 2); c.restore(); };
      B.forEach(([a, b], i) => { stick(Q[a], Q[b]); if (i % 2) { const m = 0.16, n = [-(Q[b][1] - Q[a][1]), Q[b][0] - Q[a][0]]; stick([Q[a][0] + n[0] * m, Q[a][1] + n[1] * m], [Q[b][0] + n[0] * m, Q[b][1] + n[1] * m], 0.03); } }); stick(Q[i0], L[0]); stick(L[0], L[1]); stick(L[0], L[2]); stick(Q[i0], L[3]); stick(L[3], L[4]);
      Q.forEach(([x, y], i) => i !== i0 && orb(c, x, y, i % 3 === 1 ? 0.19 : 0.17, 0xffffff, i % 3 === 1 ? 0x3a78f0 : 0x46b8c8, i % 3 === 1 ? 0x0c1c60 : 0x083a48)); L.forEach(([x, y], i) => orb(c, x, y, [0.2, 0.12, 0.12, 0.19, 0.12][i], 0xffffff, [0xe8503c, 0xe8ecf4, 0xe8ecf4, 0x3a78f0, 0xe8ecf4][i], [0x5a0c10, 0x5a6480, 0x5a6480, 0x0c1c60, 0x5a6480][i])); disc(c, 0, 0, 0.202, '#0a2c50'); },
    over(c) { disc(c, 0, 0, 0.205, rad(c, 0, 0, 0.205, [[0.55, 'rgba(60,180,255,0)'], [0.85, 'rgba(50,150,220,.3)'], [1, 'rgba(120,200,240,.7)']])); add(c, () => { ell(c, -0.075, -0.1, 0.055, 0.028, -0.7, 'rgba(240,250,255,.6)'); }); halo(c, 0.2, 0.42, 0x3090e0, 0.22); } },

  // which is one step of a long twisted ladder
  nit: { h: 0.125, round: 0.42, mask(c) { soft(c, 0.12); },
    paint(c) { const R = rnd(31); all(c, rad(c, 0, 0, 1.5, [[0, '#3a1a5c'], [0.45, '#1c0f40'], [1, '#080518']])); const far = (x, y, a, s, k) => { c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s); add(c, () => { for (let u = -1.8; u < 1.8; u += 0.075) { const p = u * 3.4; line(c, [[u, sin(p) * 0.3], [u, -sin(p) * 0.3]], 0.02, rgba(0x8a50e0, 0.16 * k)); } for (const q of [0, PI]) line(c, Array.from({ length: 70 }, (_, i) => { const u = -1.8 + i * 0.052; return [u, sin(u * 3.4 + q) * 0.3]; }), 0.07, rgba(0xa060f0, 0.24 * k)); }); c.restore(); }; far(-0.5, -0.9, 0.3, 0.7, 1); far(0.7, 0.95, -0.2, 0.8, 0.9); far(-1.0, 0.6, 1.2, 0.5, 0.7);
      c.save(); c.rotate(-0.5); const F = 2.6, H = 0.46, at = (u, q) => [u, sin(u * F + PI / 2 + q) * H, cos(u * F + PI / 2 + q)], C = [[0xff5a6a, 0x4ad8a0], [0xffc040, 0x5a90ff], [0x4ad8a0, 0xff5a6a], [0x5a90ff, 0xffc040]], back = [], front = [];
      for (let q = 0; q < 2; q++) for (let i = -58; i < 58; i++) { const u = i * 0.03, a = at(u, q * PI), b = at(u + 0.032, q * PI); (a[2] < 0 ? back : front).push([a, b]); } const rib = (L) => { c.lineCap = 'round'; for (const [w, f] of [[0.15, (z) => rgba(0x120428, 1)], [0.125, (z) => rgba(mixc(0x4a2090, 0xc890ff, 0.5 + 0.5 * z), 1)], [0.045, (z) => rgba(0xf8e0ff, 0.25 + 0.5 * max(0, z))]]) for (const [a, b] of L) line(c, [[a[0], a[1] - (w < 0.05 ? 0.03 : 0)], [b[0], b[1] - (w < 0.05 ? 0.03 : 0)]], w, f(a[2])); };
      rib(back); for (let i = -9; i <= 9; i++) { const u = i * 0.19, a = at(u, 0), b = at(u, PI), [p, q] = C[(i + 40) % 4], m = [u, 0]; for (const [e, col] of [[a, p], [b, q]]) { line(c, [[e[0], e[1]], m], 0.085, rgba(mixc(col, 0, 0.6), 1)); line(c, [[e[0], e[1]], m], 0.058, rgba(col, 1)); line(c, [[e[0] - 0.013, e[1]], [m[0] - 0.013, m[1]]], 0.012, 'rgba(255,255,255,.55)'); } if (i) orb(c, u, 0, 0.05, 0xffffff, 0xe0d0ff, 0x503080); } rib(front); c.restore(); disc(c, 0, 0, 0.128, '#20103c'); add(c, () => dots(c, R, 200, 1.4, [0xd0a0ff, 0x80c0ff], 0.5, 0.007)); },
    over(c) { ring(c, 0.122, 0.007, 'rgba(200,170,250,.8)'); halo(c, 0.122, 0.3, 0x8050e0, 0.25); } },

  // wound up with all the others in the nucleus
  jedro: { h: 0.1, round: 0.5, mask(c) { soft(c, 0.095); },
    paint(c) { const R = rnd(43); all(c, '#2a4a50'); for (let i = 0; i < 900; i++) { const a = R() * TAU, r = 0.98 + R() * 0.6; ell(c, cos(a) * r, sin(a) * r, 0.02 + R() * 0.05, 0.01 + R() * 0.015, a + PI / 2, rgba([0x4a8a80, 0x2c6068, 0x6aa890][(R() * 3) | 0], 0.5)); }
      disc(c, 0.02, 0.03, 0.97, 'rgba(0,10,20,.5)'); disc(c, 0, 0, 0.95, rad(c, 0, 0, 0.95, [[0, '#5a2470'], [0.7, '#34124e'], [1, '#1c0a30']], -0.2, -0.25)); c.save(); soft(c, 0.9); c.clip(); disc(c, 0.42, -0.36, 0.27, rad(c, 0.42, -0.36, 0.27, [[0, '#ffa0c0'], [0.6, '#b8407c'], [1, 'rgba(90,30,90,0)']]));
      for (let i = 0; i < 74; i++) { let x = (R() * 2 - 1) * 0.95, y = (R() * 2 - 1) * 0.95, a = R() * TAU; const P = [[x, y]], col = [0xd060c0, 0x9a60f0, 0x60a0f0, 0xf08090, 0x70d0c0][i % 5]; for (let k = 0; k < 30; k++) { a += (R() - 0.5) * 1.5; x += cos(a) * 0.045; y += sin(a) * 0.045; if (hypot(x, y) > 0.88) a += 1.6; P.push([x, y]); } tube(c, P, 0.03 + 0.016 * R(), col, 0.55 + 0.45 * i / 74); } c.restore();
      tube(c, Array.from({ length: 41 }, (_, i) => { const u = i / 20 - 1; return [u * 0.9, 0.2 * sin(u * 5.2) * (0.4 + abs(u))]; }), 0.066, 0xe8a0ff); for (const [r, w, s] of [[0.93, 0.05, '#6a4a90'], [0.945, 0.016, '#c8a8f0'], [0.905, 0.01, '#a080d0']]) ring(c, r, w, s); for (let i = 0; i < 44; i++) { const a = i / 44 * TAU; disc(c, cos(a) * 0.93, sin(a) * 0.93, 0.022, '#1c0a30'); } },
    over(c) { ring(c, 0.097, 0.007, 'rgba(230,180,250,.8)'); halo(c, 0.097, 0.22, 0xb060e0, 0.25); } },

  // of one cell
  celija: { h: 0.29, round: 0.45, mask(c) { soft(c, 0.274); },
    paint(c) { const R = rnd(59); all(c, rgba(hue(-0.72), 1)); const edge = (k) => { c.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU, r = k * (0.93 + 0.035 * sin(a * 3 + 1) + 0.03 * sin(a * 5)); c.lineTo(cos(a) * r, sin(a) * r * 0.97); } c.closePath(); }; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + 0.2; ell(c, cos(a) * 1.75, sin(a) * 1.75, 0.66, 0.7, a, rgba(hue(-0.45), 0.8)); }
      edge(1.03); c.fillStyle = 'rgba(0,0,10,.5)'; c.fill(); edge(1); c.fillStyle = rad(c, 0, 0, 1, [[0, '#7ad0b0'], [0.4, '#3a9a90'], [0.8, '#1c5a68'], [1, '#0e3444']], -0.15, -0.2); c.fill(); c.save(); edge(0.97); c.clip();
      for (let k = 0; k < 6; k++) { const r = 0.36 + k * 0.045; for (const q of [0.2, 2.6, 4.3]) line(c, Array.from({ length: 26 }, (_, i) => { const a = q + i / 25 * (1.35 - k * 0.06), w = r + 0.012 * sin(a * 13 + k); return [cos(a) * w, sin(a) * w]; }), 0.026, k % 2 ? '#e8b0d0' : '#a05c98'); }
      for (let i = 0; i < 700; i++) { const a = R() * TAU, r = 0.3 + 0.64 * Math.sqrt(R()); disc(c, cos(a) * r, sin(a) * r, 0.004 + 0.005 * R(), rgba([0xf0ffe8, 0x0c3a40, 0xffd090][(R() * 3) | 0], 0.45)); }
      const mito = (x, y, a, s) => { c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s); ell(c, 0.015, 0.03, 0.17, 0.082, 0, 'rgba(0,10,20,.45)'); ell(c, 0, 0, 0.165, 0.076, 0, lin(c, 0, -0.08, 0, 0.08, [[0, '#ffd890'], [0.5, '#f08038'], [1, '#8a2c14']])); ell(c, 0, 0, 0.142, 0.056, 0, '#a83c1c'); line(c, Array.from({ length: 30 }, (_, i) => [-0.12 + i * 0.0083, sin(i * 1.05) * 0.04]), 0.013, '#ffc070'); c.restore(); }; for (const [x, y, a, s] of [[-0.62, -0.38, 0.6, 1], [0.66, -0.34, -0.7, 1.05], [0.5, 0.6, 0.4, 1.1], [-0.55, 0.55, -0.6, 1], [-0.1, 0.76, 0.1, 0.8], [0.1, -0.74, -0.15, 0.9], [-0.8, 0.1, 1.4, 0.7], [0.8, 0.16, 1.5, 0.75]]) mito(x, y, a, s);
      // grains of the eye's colour
      for (let i = 0; i < 90; i++) { const a = R() * TAU, r = 0.42 + 0.48 * R(); orb(c, cos(a) * r, sin(a) * r, 0.014 + R() * 0.02, hue(0.7), hue(0.25), hue(-0.6)); } c.restore(); edge(0.985); c.strokeStyle = '#c8f8e0'; c.lineWidth = 0.018; c.stroke(); edge(1.0); c.strokeStyle = 'rgba(20,80,80,.9)'; c.lineWidth = 0.012; c.stroke(); disc(c, 0.015, 0.02, 0.3, 'rgba(0,20,30,.45)'); },
    over(c) { ring(c, 0.277, 0.012, 'rgba(210,190,250,.8)'); } },

  // one of many on the threads his iris is woven of
  tkivo: { h: 0.17, round: 0.5, mask(c) { c.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU, r = 0.17 * 0.985 * (0.93 + 0.035 * sin(a * 3 + 1) + 0.03 * sin(a * 5)); c.lineTo(cos(a) * r, sin(a) * r * 0.97); } c.closePath(); },
    paint(c) { const R = rnd(67); all(c, rgba(hue(-0.62), 1)); for (let k = 0; k < 3; k++) for (let i = 0; i < 46; i++) { const x0 = -1.7 + R() * 3.4, w = (0.018 + R() * 0.05) * (0.7 + k * 0.3), lean = -0.55 + (R() - 0.5) * 0.5, ph = R() * 6, P = Array.from({ length: 24 }, (_, j) => { const y = -1.7 + j * 0.15; return [x0 + y * lean + 0.05 * sin(y * 4 + ph), y]; }); tube(c, P, w, hue(-0.3 + k * 0.22 + R() * 0.25), 0.55 + k * 0.2); }
      for (let i = 0; i < 26; i++) { const a = R() * TAU, r = 0.42 + R() * 0.95, x = cos(a) * r, y = sin(a) * r, s = 0.07 + R() * 0.07; c.fillStyle = rgba(hue(-0.7), 0.95); for (let q = 0; q < 6; q++) { const b = q / 6 * TAU + R(); blade(c, x, y, x + cos(b) * s, y + sin(b) * s, x + cos(b + 0.2) * s * 2.3, y + sin(b + 0.2) * s * 2.3, s * 0.32, rgba(hue(-0.62), 0.95)); } orb(c, x, y, s, hue(0.5), hue(0.05), hue(-0.75)); orb(c, x - s * 0.1, y, s * 0.34, 0xe0b0ff, 0x8048a8, 0x2c1040); }
      disc(c, 0.012, 0.02, 0.185, 'rgba(0,0,8,.55)'); },
    over(c) { this.mask(c); c.strokeStyle = rgba(hue(0.55), 0.95); c.lineWidth = 0.014; c.stroke(); halo(c, 0.165, 0.42, 0x7ae8c8, 0.35); } },

  // the iris, as wide as his own; beside it only the white (what is outside is cut away: flight.js)
  duzica: { h: 0.055, round: 0.6, mask(c) { soft(c, 0.0525); },
    paint(c) { const R = rnd(73), { r, x, y } = IRIS, p = eye.pupil; all(c, '#eae8de'); c.save(); c.translate(x, y); c.scale(r, r);
      disc(c, 0, 0, 1.0, rad(c, 0, 0, 1, [[0, rgba(hue(-0.3), 1)], [p, rgba(hue(-0.25), 1)], [p + (1 - p) * 0.3, rgba(hue(0.22), 1)], [0.72, rgba(hue(0.02), 1)], [0.9, rgba(hue(-0.5), 1)], [1, rgba(hue(-0.86), 1)]])); c.save(); soft(c, 0.995); c.clip();
      for (let i = 0; i < 1500; i++) { const a = R() * TAU, r0 = p * (0.98 + R() * 0.25), r1 = r0 + (1 - r0) * (0.35 + R() * 0.62), k = R(), w = 0.0025 + R() * 0.006, m = (r0 + r1) / 2, b = a + (R() - 0.5) * 0.12; line(c, [[cos(a) * r0, sin(a) * r0], [cos(b) * m, sin(b) * m], [cos(a + (R() - 0.5) * 0.06) * r1, sin(a) * r1]], w, rgba(hue(k < 0.5 ? -0.55 * R() : 0.55 * R()), 0.42)); }
      for (let i = 0; i < 46; i++) { const a = R() * TAU, q = p + (1 - p) * (0.3 + 0.35 * R()), s = 0.02 + 0.035 * R(); c.save(); c.rotate(a); ell(c, q, 0, s * 1.7, s * 0.7, 0, rgba(hue(-0.75), 0.75)); c.strokeStyle = rgba(hue(0.5), 0.5); c.lineWidth = 0.006; c.beginPath(); c.ellipse(q, 0, s * 1.75, s * 0.76, 0, 0, TAU); c.stroke(); c.restore(); }
      for (let i = 0; i < 130; i++) { const a = i / 130 * TAU, q = p * 1.0, w = 0.05 + 0.05 * R(); blade(c, cos(a) * q, sin(a) * q, cos(a) * (q + w * 0.6), sin(a) * (q + w * 0.6), cos(a) * (q + w), sin(a) * (q + w), 0.012, rgba(hue(0.35 * R()), 0.7)); } line(c, Array.from({ length: 121 }, (_, i) => { const a = i / 120 * TAU, q = p + (1 - p) * (0.3 + 0.03 * sin(a * 9) + 0.02 * sin(a * 17)); return [cos(a) * q, sin(a) * q]; }), 0.014, rgba(hue(0.6), 0.55));
      c.restore(); disc(c, 0, 0, p, '#040308'); disc(c, 0, 0, p * 1.03, rad(c, 0, 0, p * 1.03, [[0.93, 'rgba(4,3,8,1)'], [1, 'rgba(4,3,8,0)']])); c.restore(); },
    over(c) { halo(c, 0.053, 0.1, hue(0.6), 0.3); } },
};
// the whole chain: how big each world is in the units of the first (its edge has radius 1), and the tiles it takes. half: how far out the last tile must reach, in the last world's units
export function chain(CORE = 0.13, half = 3.2) { const Rw = [1]; for (let i = 1; i < CHAIN.length; i++) Rw.push(Rw[i - 1] / WORLDS[CHAIN[i]].h); const H = [CORE]; while (H[H.length - 1] < Rw[Rw.length - 1] * half) H.push(H[H.length - 1] * 2); return { ids: CHAIN, R: Rw, H, n: H.length }; }

