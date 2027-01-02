// TEN MORE BODIES (30 Dec, a trial): who may be worn by a made person beside the six of today (place/src/face/draw.js BODY). Plain data in the words of cast.js, and three things
// today's have no word for: `tall` / `leg` the legs' length and thickness, `hipW` half the width of the hips, `bust`, `seatLeg` the thigh at Mau Mau's table. `like`: whose voice, lines and
// habits he borrows. Nobody here is over the bouncer or wider than Tiny, so every door and chair holds.
const S = (a, o) => ({ color: '#' + a.shirt.toString(16).padStart(6, '0'), k: 1, damp: 1, bounce: 1, lean: 1, lookYou: 0.25, blink: 0.24, jit: 0, late: 0, place: 'toss', neck: 0.05, headR: 0.156, head: [1, 1, 1], skin: 0xe0a27a, hair: 0x2c1c12, fav: ['point'], laugh: 'bark', temper: 'loud', name: '', ...a, ...o });
export const MORE = {
  // young men
  lenny: S({ shirt: 0xf2ead8, h: 1.12, tall: 1.06, shW: 0.176, waist: 0.86, belly: 0.085, chestD: 0.1, arm: 1.16, armR: 0.037, neck: 0.09, leg: 0.056, seatLeg: 0.056, like: 'laki', laugh: 'giggle', temper: 'twitch' }),   // a lamp post
  brock: S({ shirt: 0x1d1f26, h: 1.08, tall: 1.0, shW: 0.276, waist: 0.64, belly: 0.1, chestD: 0.158, arm: 1.05, armR: 0.07, neck: 0.01, leg: 0.066, seatLeg: 0.068, pecs: 0.9, like: 'gaga', laugh: 'whoop', temper: 'cocky' }),   // lifts every day but one: the legs
  dino: S({ shirt: 0xe0532a, h: 0.88, tall: 0.8, shW: 0.232, waist: 1.02, belly: 0.13, chestD: 0.142, arm: 0.88, armR: 0.058, neck: 0.0, leg: 0.088, seatLeg: 0.084, pecs: 0.55, like: 'zoki', laugh: 'bark', temper: 'fuse' }),   // a safe with legs
  hugo: S({ shirt: 0x6a4fb8, h: 1.0, tall: 0.95, shW: 0.186, waist: 1.12, belly: 0.215, chestD: 0.13, arm: 0.98, armR: 0.05, neck: 0.03, leg: 0.098, seatLeg: 0.094, hipW: 0.252, soft: 0.8, like: 'sef', laugh: 'wheeze', temper: 'heavy' }),   // a pear
  milo: S({ shirt: 0xf4b21a, h: 0.99, tall: 0.97, shW: 0.236, waist: 1.12, belly: 0.185, chestD: 0.185, arm: 0.98, armR: 0.078, neck: 0.03, leg: 0.05, seatLeg: 0.054, handR: 0.043, legX: 0.098, like: 'zile', laugh: 'bark', temper: 'metal' }),   // a big coat on two sticks
  // older men
  walter: S({ shirt: 0x5d6b4a, h: 0.98, tall: 1.14, shW: 0.196, waist: 0.95, belly: 0.13, chestD: 0.115, arm: 1.12, armR: 0.042, neck: 0.07, leg: 0.062, seatLeg: 0.06, stoop: 0.17, like: 'profa', laugh: 'huff', temper: 'pedant' }),   // all legs, bent like a street lamp
  stan: S({ shirt: 0x1f8f8a, h: 1.0, tall: 0.88, shW: 0.198, waist: 1.04, belly: 0.305, chestD: 0.145, arm: 0.96, armR: 0.042, neck: 0.03, leg: 0.06, seatLeg: 0.064, legX: 0.105, like: 'kum', laugh: 'belly', temper: 'loud' }),   // a ball on two matches
  // women
  tasha: S({ shirt: 0x18a070, h: 1.05, tall: 1.09, shW: 0.222, waist: 0.7, belly: 0.09, chestD: 0.115, arm: 1.07, armR: 0.044, neck: 0.075, leg: 0.074, seatLeg: 0.07, hipW: 0.172, bust: 0.7, like: 'seka', laugh: 'deadpan', temper: 'deadpan' }),   // a swimmer
  rosa: S({ shirt: 0xc8264a, h: 0.96, tall: 0.93, shW: 0.196, waist: 0.98, belly: 0.14, chestD: 0.135, arm: 0.95, armR: 0.05, neck: 0.045, leg: 0.1, seatLeg: 0.094, hipW: 0.262, bust: 1.25, like: 'cica', laugh: 'cackle', temper: 'loud' }),   // an hourglass, a full one
  roxy: S({ shirt: 0x24222a, h: 0.86, tall: 0.83, shW: 0.176, waist: 0.86, belly: 0.1, chestD: 0.115, arm: 0.86, armR: 0.044, neck: 0.055, leg: 0.054, seatLeg: 0.056, hipW: 0.15, bust: 0.6, like: 'mica', laugh: 'titter', temper: 'ruthless' }),   // small, and most of it boots
};
for (const id in MORE) MORE[id].id = id;
// the neck of each (shares of his head: heads.js), and the clothes (bodies.js LOOK)
export const NECK = { lenny: [0.29, 0.34], brock: [0.62, 0.72], dino: [0.52, 0.6], hugo: [0.42, 0.52], milo: [0.34, 0.4], walter: [0.33, 0.42], stan: [0.46, 0.56], tasha: [0.34, 0.42], rosa: [0.36, 0.44], roxy: [0.27, 0.32] };
export const WEAR = {
  lenny: { hem: true, collar: 'tee', print: 'stripes', ink: 0x2a4a7c, sleeve: 1.0, pants: 0x6f93bd, shoes: 0xd8402c },
  brock: { hem: true, collar: 'tee', print: 'gym', ink: 0xff5a2a, sleeve: 0.24, muscle: 1.0, pants: 0x6d747e, sport: 0x22252c, shoes: 0xf4f2ec },
  dino: { hem: true, collar: 'tee', print: 'eleven', ink: 0xfff4dc, sleeve: 0.46, pants: 0x20242e, shorts: true, shoes: 0xf4f2ec },
  hugo: { hem: true, collar: 'hood', plain: true, print: 'pixel', ink: 0xffe27a, sleeve: 1.0, pants: 0x3a3c46, shoes: 0x2f9a8a },
  milo: { hem: true, collar: 'puffer', ink: 0x1a1a20, sleeve: 1.0, quilt: 0.24, pants: 0x1c1d24, shoes: 0xf4f2ec },
  walter: { hem: true, collar: 'turtle', ink: 0x3a2c20, sleeve: 1.0, pants: 0x6e5a40, shoes: 0x3a2418 },
  stan: { hem: true, collar: 'shirt', print: 'leaves', ink: 0xffd76a, sleeve: 0.46, pants: 0xe4d8bc, shoes: 0x8a5a30 },
  tasha: { hem: true, collar: 'zip', plain: true, stripes: true, sleeve: 1.0, pants: 0x16202a, sport: 0x2ad49a, shoes: 0xf4f2ec },
  rosa: { hem: true, collar: 'vneck', ink: 0xffffff, sleeve: 0.72, pants: 0x23263c, flare: 1, shoes: 0x7a1830 },
  roxy: { hem: true, collar: 'biker', ink: 0xd8dce2, sleeve: 1.0, pants: 0x3c1f2c, boots: true, shoes: 0x141216 },
};

// ------------------------------------------------------------------------------------------------ clothes the twelve don't have. X: clothes.js buildTorso's own tools
const PI = Math.PI, sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t, dim = (h, k) => (Math.min(255, ((h >> 16) & 255) * k) << 16) | (Math.min(255, ((h >> 8) & 255) * k) << 8) | Math.min(255, (h & 255) * k);
export const QUILT = 0.062;   // m: a puffer's one roll
export const MOREOUT = {
  tee({ spec, collarRing }) { collarRing(26, 5, -PI, PI, (a, v) => { const b = v * PI; return [0.006 + 0.011 * v + 0.004 * Math.sin(b), 0.002 + 0.007 * Math.sin(b) - 0.008 * v]; }, { color: dim(spec.shirt, 0.74), both: false, code: 3 }); },
  turtle({ spec, collarRing }) { collarRing(28, 7, -PI, PI, (a, v) => { const t = v < 0.5 ? v * 2 : 2 - v * 2; return [v < 0.5 ? 0.004 : 0.011 + 0.003 * Math.sin((v - 0.5) * 2 * PI), -0.008 + 0.05 * t]; }, { color: dim(spec.shirt, 0.92), both: true, code: 3 }); },
  vneck({ m, spec, nb, cj, l2, strip, lift, W }) { for (const s of [-1, 1]) strip([[s * 0.058, nb.y - 0.004], [s * 0.046, cj + l2 * 0.66], [s * 0.004, cj + l2 * 0.4]], [[s * 0.076, nb.y - 0.006], [s * 0.062, cj + l2 * 0.64], [s * 0.01, cj + l2 * 0.335]], 0.005, { color: dim(spec.shirt, 0.8), nu: 9 }); for (let k = 0; k < 13; k++) { const a = (k / 12 * 2 - 1) * 1.1, h = Math.cos(a / 1.1 * PI / 2); m.ball(lift(Math.sin(a) * 0.048, nb.y - 0.012 - 0.036 * h, 0.004), 0.0062, { code: 9, color: 0xffd24a, w: W, ws: 5, hs: 4 }); } },
  shirt({ spec, L, nb, cj, l2, strip, button, wings }) {
    wings({ color: dim(spec.shirt, 1.12), code: 1, len: 0.032, point: 0.04, open: 0.62, out: 0.036 });
    const y0 = nb.y - 0.075, y1 = cj - 0.15; strip([[-0.013, y0], [-0.012, y1]], [[0.013, y0], [0.012, y1]], 0.004, { color: dim(spec.shirt, 0.86), nu: 12 }); for (let k = 0; k < 4; k++) button(0, mix(y0, y1, 0.1 + 0.26 * k), 0.0078, L.ink, { h: 0.008, plain: 1 });
  },
  puffer({ m, L, spec, nb, cj, l2, strip, collarRing, lift, nrm, W, B }) {
    collarRing(28, 8, -PI + 0.12, PI - 0.12, (a, v) => { const t = v < 0.55 ? v / 0.55 : (1 - v) / 0.45; return [v < 0.55 ? 0.006 : 0.03 + 0.008 * Math.sin((v - 0.55) / 0.45 * PI), -0.012 + 0.058 * t]; }, { color: spec.shirt, code: 7, shade: (u, v) => 0.78 + 0.26 * Math.sin(v * PI) });
    const y0 = nb.y - 0.03, y1 = cj - 0.16; strip([[-0.011, y0], [-0.011, y1]], [[0.011, y0], [0.011, y1]], 0.012, { color: L.ink, nu: 44, code: 7 }); m.ball(lift(0, y0 - 0.02, 0.014), [0.006, 0.014, 0.004], { code: 9, color: 0xe8eaee, w: W });
    for (const s of [-1, 1]) { const x = s * B.bellyR.x * 0.56, y = cj - 0.05; strip([[x - s * 0.026, y + 0.008], [x + s * 0.026, y - 0.034]], [[x - s * 0.02, y + 0.018], [x + s * 0.034, y - 0.024]], 0.006, { color: L.ink, nu: 3, ends: 1, code: 7 }); }
    { const x = B.shW * 0.44, y = cj + l2 * 0.36; strip([[x - 0.026, y + 0.013], [x - 0.026, y - 0.013]], [[x + 0.026, y + 0.013], [x + 0.026, y - 0.013]], 0.007, { color: L.ink, nu: 2, ends: 1, code: 7 }); }
  },
  biker({ m, L, spec, nb, cj, l2, strip, lift, nrm, W, B, wings }) {
    wings({ color: dim(spec.shirt, 1.25), code: 6, len: 0.03, point: 0.032, open: 0.55, out: 0.034 });
    const y0 = nb.y - 0.008; for (const s of [-1, 1]) strip([[0.044 * s, y0], [0.05 * s, cj + l2 * 0.5], [0.026 * s, cj + l2 * 0.12]], [[0.08 * s, y0 - 0.012], [B.shW * 0.62 * s, cj + l2 * 0.52], [0.044 * s, cj + l2 * 0.05]], 0.0095, { color: dim(spec.shirt, 1.35), nu: 10, code: 6, puff: 0.2 });
    strip([[0.03, cj + l2 * 0.12], [0.05, cj - 0.13]], [[0.038, cj + l2 * 0.12], [0.058, cj - 0.13]], 0.006, { color: L.ink, nu: 7, code: 9 }); for (const s of [-1, 1]) strip([[s * B.shW * 0.42, cj - 0.012], [s * B.shW * 0.8, cj + 0.014]], [[s * B.shW * 0.42, cj - 0.02], [s * B.shW * 0.8, cj + 0.006]], 0.005, { color: L.ink, nu: 3, code: 9, ends: 1 });
    for (const [x, y, r, c] of [[-0.62, 0.62, 0.0105, 0xffd23a], [-0.44, 0.7, 0.0085, 0xff4f8a], [0.6, 0.66, 0.0095, 0x35c0f0]]) { const p = lift(x * B.shW, cj + l2 * y, 0.012), n = nrm(x * B.shW, cj + l2 * y); m.ball(p, [r, r, r * 0.45], { code: 6, color: c, w: W }); void n; }
  },
};
// what is painted on the cloth. q: { x (the canvas), b (skins.js brush), at, cj, hip, nb, l2, shY, sr, B, L, spec, text, vee, css, W, H, y0 }
export const PRINT = {
  stripes({ x, at, L, css, cj, l2, hip, W }) { x.fillStyle = css(L.ink); for (let k = 0; k < 12; k++) { const y = cj + l2 * 0.72 - k * 0.042; if (y < hip - 0.02) break; x.fillRect(0, at(0, y)[1] - 7, W, 14); } },   // (all the way round him)
  gym({ b, B, L, css, cj, l2, text }) { b.line([[-B.shW * 0.95, cj + l2 * 0.04], [-B.shW * 0.3, cj + l2 * 0.0], [0, cj - l2 * 0.03], [B.shW * 0.3, cj + l2 * 0.0], [B.shW * 0.95, cj + l2 * 0.04]], 5, css(0x000000, 0.35), 3); const x0 = B.shW * 0.46, y = cj + l2 * 0.56; b.line([[x0 - 0.026, y], [x0 + 0.026, y]], 5, css(L.ink)); for (const s of [-1, 1]) { b.line([[x0 + s * 0.02, y - 0.013], [x0 + s * 0.02, y + 0.013]], 9, css(L.ink)); b.line([[x0 + s * 0.028, y - 0.008], [x0 + s * 0.028, y + 0.008]], 7, css(L.ink)); } },
  eleven({ b, B, L, css, cj, l2, hip, text }) { for (const s of [-1, 1]) b.line([[s * B.shW * 0.86, cj + l2 * 0.9], [s * B.shW * 0.72, cj], [s * B.shW * 0.7, hip]], 22, css(L.ink)); text('11', 0, cj + l2 * 0.3, 104, css(L.ink)); },
  pixel({ x, at, L, css, cj, l2 }) { const M = ['..X..X..', '.XXXXXX.', 'XX.XX.XX', 'XXXXXXXX', 'X.XXXX.X', 'X.X..X.X'], q = at(0, cj + l2 * 0.36), s = 13; x.fillStyle = css(L.ink); M.forEach((r, j) => [...r].forEach((c, i) => { if (c === 'X') x.fillRect(q[0] + (i - 4) * s, q[1] + (j - 3) * s, s + 0.6, s + 0.6); })); },
  leaves({ x, L, css, W, H, y0, spec }) { let sd = 11; const rn = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }, C = [L.ink, 0xf27a4a, 0xf6efe0, 0x12605e]; for (let k = 0; k < 74; k++) { const px = ((k * 0.618) % 1) * W, py = y0 + (H - y0) * ((k + rn()) / 74), a = rn() * 6.28, c = C[k % 4]; x.save(); x.translate(px, py); x.rotate(a); x.fillStyle = css(c, 0.95); if (k % 4 === 1) { for (let i = 0; i < 5; i++) { x.rotate(1.2566); x.beginPath(); x.ellipse(0, 11, 6.5, 11, 0, 0, 6.29); x.fill(); } x.fillStyle = css(0xffe27a); x.beginPath(); x.arc(0, 0, 5, 0, 6.29); x.fill(); } else for (let i = -3; i <= 3; i++) { x.save(); x.rotate(i * 0.36); x.beginPath(); x.ellipse(0, -20, 4, 19 - Math.abs(i) * 1.6, 0, 0, 6.29); x.fill(); x.restore(); } x.restore(); } },
};
// the open neck, the seams: by the cut
export const CUT = {
  tee() {}, turtle({ b, B, css, cj, l2, hip, dk }) { for (let j = 0; j < 3; j++) for (const s of j ? [-1, 1] : [1]) { const px = s * B.shW * 0.34 * j; for (let k = 0; k < 24; k++) { const yy = cj + l2 * 0.72 - k * 0.0155, w = 0.0075 * Math.sin(k * 1.1), v = 0.0075 * Math.sin(k * 1.1 + 1.1); if (yy < hip - 0.03) break; b.line([[px + w, yy], [px + v, yy - 0.017]], 8, dk(0.8)); b.line([[px - w, yy], [px - v, yy - 0.017]], 8, dk(1.16)); } } },
  vneck({ vee, spec, css, cj, l2, b }) { vee(0.056, cj + l2 * 0.36, css(spec.skin), 0.45); },
  shirt({ vee, spec, css, cj, l2, nb }) { vee(0.05, nb.y - 0.085, css(spec.skin), 0.35); },
  puffer({ b, B, css, cj, hip, l2, dk, S }) { for (let y = S.seam0; y > hip - 0.05; y -= QUILT) b.line([[-B.shW, y], [-B.shW * 0.5, y], [0, y], [B.shW * 0.5, y], [B.shW, y]], 5, css(0x000000, 0.3), 1.5); },
  biker({ vee, css, cj, l2, text }) { vee(0.062, cj + l2 * 0.1, css(0xe8e4da), 0.5); },
};
// the edge of a top worn outside: a knitted rib, or a hem turned up and stitched, all the way round (painted, so it is the same cloth)
export const HEM = ({ x, at, L, css, hip, dk, W, H }) => {
  const y1 = H * 0.954, rib = ['turtle', 'zip', 'hood'].includes(L.collar), y0 = at(0, hip + (rib ? 0.012 : -0.012))[1]; if (L.collar === 'puffer') return;
  if (rib) { x.fillStyle = dk(0.86); x.fillRect(0, y0, W, y1 - y0 + 8); x.fillStyle = dk(1.08); for (let i = 0; i < W; i += 9) x.fillRect(i, y0 + 3, 4, y1 - y0 + 8); x.fillStyle = css(0x000000, 0.3); x.fillRect(0, y0 - 2, W, 3); }
  else { x.fillStyle = css(0x000000, 0.16); x.fillRect(0, y0, W, 2.5); x.fillStyle = css(0x000000, 0.28); for (let i = 0; i < W; i += 10) x.fillRect(i, y0 + 5, 6, 2); }
};
