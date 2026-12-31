// The big screen (stadium.js step 4): a wide LED wall on the far stand, right above the heads at the
// table. It shows every player's name in their colour with their wins or points (from the snapshot),
// and the moment itself in big letters when something happens. Drawn to a canvas only when what it
// shows changes; between redraws only its brightness moves (a pulse on a new message).

import { bodyIdOf } from './custom.js';
import * as THREE from 'three';
import { Mesher, lambert, basic } from './gfx.js';
import { SCREEN } from './stadium-bowl.js';

const CW = 1760, CH = 240; // 40 canvas px a metre
const FONT = '"Arial Black", "Impact", system-ui, sans-serif';
const FALLBACK = ['#5ab8f0', '#f05a5a', '#f0c040', '#7ad06a', '#c07af0', '#f09a40', '#40d0c0', '#f070b0', '#a0a0ff', '#e0e0e0', '#90f090', '#ffb070'];

// text with suit marks: '{D}' draws a diamond (and S H C), so no font has to have the glyphs
function parts(txt) {
  const out = [], re = /\{([SHDC])\}/g; let m, last = 0;
  while ((m = re.exec(txt))) { if (m.index > last) out.push({ t: txt.slice(last, m.index) }); out.push({ suit: m[1] }); last = re.lastIndex; }
  if (last < txt.length) out.push({ t: txt.slice(last) });
  return out;
}
function suitShape(x, s, cx, cy, r) {
  x.beginPath();
  if (s === 'D') { x.moveTo(cx, cy - r); x.lineTo(cx + r * 0.72, cy); x.lineTo(cx, cy + r); x.lineTo(cx - r * 0.72, cy); x.closePath(); }
  else if (s === 'H') { x.moveTo(cx, cy + r); x.bezierCurveTo(cx - r * 1.4, cy - r * 0.1, cx - r * 0.6, cy - r * 1.2, cx, cy - r * 0.45); x.bezierCurveTo(cx + r * 0.6, cy - r * 1.2, cx + r * 1.4, cy - r * 0.1, cx, cy + r); }
  else if (s === 'S') { x.moveTo(cx, cy - r); x.bezierCurveTo(cx + r * 1.4, cy + r * 0.1, cx + r * 0.6, cy + r * 1.0, cx, cy + r * 0.4); x.bezierCurveTo(cx - r * 0.6, cy + r * 1.0, cx - r * 1.4, cy + r * 0.1, cx, cy - r); x.rect(cx - r * 0.12, cy + r * 0.2, r * 0.24, r * 0.8); }
  else { for (const [dx, dy] of [[0, -0.45], [-0.45, 0.12], [0.45, 0.12]]) { x.moveTo(cx + dx * r + r * 0.42, cy + dy * r); x.arc(cx + dx * r, cy + dy * r, r * 0.42, 0, Math.PI * 2); } x.rect(cx - r * 0.12, cy, r * 0.24, r); }
  x.fill();
}
// draw a line of text (with suit marks) centred at cx, cy, shrunk to fit maxW
// '#rrggbb' scaled (k < 1 darker, k > 1 lighter toward white); anything else comes back as it was
function tint(c, k) {
  const m = /^#([0-9a-f]{6})$/i.exec(c || ''); if (!m) return c;
  const v = parseInt(m[1], 16); let r = v >> 16, g = (v >> 8) & 255, b = v & 255;
  if (k <= 1) { r *= k; g *= k; b *= k; } else { const t = k - 1; r += (255 - r) * t; g += (255 - g) * t; b += (255 - b) * t; }
  return `rgb(${Math.round(r)},${Math.round(g)},${Math.round(b)})`;
}
// a seat colour as LED text: the very dark ones (Damien's black) are lifted, or the name would vanish into the wall
function ledText(c) {
  const m = /^#([0-9a-f]{6})$/i.exec(c || ''); if (!m) return c;
  const v = parseInt(m[1], 16), l = (0.3 * (v >> 16) + 0.59 * ((v >> 8) & 255) + 0.11 * (v & 255)) / 255;
  return l >= 0.5 ? c : tint(c, 1.2 + (0.5 - l) * 3.2);
}
function drawLine(x, txt, cx, cy, size, color, maxW, o = {}) {
  const ps = parts(txt);
  let s = size, w = 0;
  const measure = () => { x.font = `900 ${s}px ${FONT}`; w = 0; for (const p of ps) w += p.t ? x.measureText(p.t).width : s * 0.95; };
  measure(); if (w > maxW) { s = Math.floor(s * maxW / w); measure(); }
  let px = cx - w / 2;
  x.textBaseline = 'middle'; x.textAlign = 'left';
  for (const pass of o.glow ? [0, 1] : [1]) {
    let qx = px;
    x.save();
    if (pass === 0) { x.shadowColor = o.glow; x.shadowBlur = s * 0.5; x.globalAlpha = 0.95; }
    for (const p of ps) {
      x.fillStyle = p.suit ? (p.suit === 'D' || p.suit === 'H' ? '#ff3b3b' : '#ffffff') : color;
      if (p.t) { if (o.outline) { x.lineJoin = 'round'; x.lineWidth = s * 0.16; x.strokeStyle = o.outline; x.strokeText(p.t, qx, cy + s * 0.04); x.fillStyle = color; } x.fillText(p.t, qx, cy + s * 0.04); qx += x.measureText(p.t).width; }
      else { suitShape(x, p.suit, qx + s * 0.47, cy, s * 0.42); qx += s * 0.95; }
    }
    x.restore();
  }
  return s;
}

export function buildScreen(root) {
  const canvas = document.createElement('canvas'); canvas.width = CW; canvas.height = CH;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true;
  // the housing: a black frame on two legs down to the stand, and the panel
  const m = new Mesher(), z = -SCREEN.b, y0 = SCREEN.y, w = SCREEN.w, h = SCREEN.h;
  m.box(w + 1.2, h + 1.0, 0.8, { x: 0, y: y0 + h / 2, z: z - 0.35, color: 0x111216, grad: 0.1 });
  m.box(w + 1.4, 0.35, 1.0, { x: 0, y: y0 + h + 0.55, z: z - 0.35, color: 0x2a2c32, grad: 0 });
  for (const sx of [-1, 1]) for (const k of [0.3, 0.7]) m.box(0.5, y0, 0.5, { x: sx * w * k, y: y0 / 2, z: z - 0.8, color: 0x1c1e24, grad: 0.3 });
  const housing = new THREE.Mesh(m.build(), lambert()); root.add(housing);
  const mat = new THREE.MeshBasicMaterial({ map: tex, fog: false, toneMapped: false });
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  panel.position.set(0, y0 + h / 2, z + 0.08); root.add(panel);

  // a soft halo round the panel: it is a light source, so it spills (additive, only outside the panel's own edge)
  const haloTex = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d');
    x.fillStyle = '#000'; x.fillRect(0, 0, 256, 64); x.shadowColor = '#fff'; x.shadowBlur = 22; x.fillStyle = '#fff'; x.fillRect(48, 20, 160, 24);
    x.shadowBlur = 0; x.fillStyle = '#000'; x.fillRect(48, 20, 160, 24); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const haloMat = new THREE.MeshBasicMaterial({ map: haloTex, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, toneMapped: false, color: 0x6a8cff });
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.6, h * 3.2), haloMat); halo.position.set(0, y0 + h / 2, z + 0.15); halo.renderOrder = 2; root.add(halo);
  const haloCol = new THREE.Color(0x6a8cff), haloTo = new THREE.Color(0x6a8cff);
  // the match score: a separate strip under the panel (the card game's scores above it stay as they are)
  const SW = 1024, SH = 124, sCanvas = document.createElement('canvas'); sCanvas.width = SW; sCanvas.height = SH;
  const sctx = sCanvas.getContext('2d'), sTex = new THREE.CanvasTexture(sCanvas); sTex.colorSpace = THREE.SRGBColorSpace; sTex.anisotropy = 8;
  const strip = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.55, w * 0.55 * SH / SW), new THREE.MeshBasicMaterial({ map: sTex, fog: false, toneMapped: false }));
  strip.position.set(0, y0 + h + 1.15 + w * 0.55 * 44 / SW / 2, z + 0.08); root.add(strip);
  const M = { score: [0, 0], minute: 1, flash: 0, key: '' };
  function drawStrip() {
    const x = sctx; x.fillStyle = '#05070f'; x.fillRect(0, 0, SW, SH);
    x.fillStyle = '#10131f'; x.fillRect(0, 0, SW, 44); drawLine(x, 'DERBI JADNIKA', SW / 2, 24, 34, '#ffd23a', 600);
    x.fillStyle = '#d0202c'; x.fillRect(0, 44, 18, SH - 44); x.fillStyle = '#f4f6fa'; x.fillRect(SW - 18, 44, 18, SH - 44);
    const hot = M.flash > 0 && Math.floor(M.flash * 6) % 2 === 0;
    drawLine(x, 'CRVENA ZVEZDA', 170, 86, 38, '#ff8a8a', 300);
    drawLine(x, 'PARTIZAN', SW - 170, 86, 40, '#f0f0f4', 300);
    drawLine(x, `${M.score[0]} : ${M.score[1]}`, SW / 2 - 40, 86, 58, hot ? '#ffd23a' : '#ffffff', 200);
    drawLine(x, `${M.minute}'`, SW / 2 + 120, 88, 30, '#9fb6ff', 90);
    x.fillStyle = 'rgba(0,0,0,0.2)'; for (let yy = 0; yy < SH; yy += 4) x.fillRect(0, yy, SW, 1);
    x.strokeStyle = 'rgba(120,170,255,0.35)'; x.lineWidth = 4; x.strokeRect(2, 2, SW - 4, SH - 4);
    sTex.needsUpdate = true;
  }
  drawStrip();
  const S = { msg: null, key: '', pulse: 0, check: 0, t: 0, flash: 0 };
  const colorOf = (view, seat) => {
    const s = view && (view.snapshot || view.snap) && (view.snapshot || view.snap).seats ? (view.snapshot || view.snap).seats[seat] : null;
    const c = s && view.cast ? view.cast.find((k) => k.id === bodyIdOf(s.cast)) : null;
    return (c && c.color) || FALLBACK[seat % FALLBACK.length];
  };
  const nameOf = (view, seat) => {
    const snap = view && (view.snapshot || view.snap);
    const s = snap && snap.seats ? snap.seats[seat] : null;
    return ((s && s.name) || `IGRAČ ${seat + 1}`).toUpperCase();
  };

  function bg(tint) {
    const g = ctx.createLinearGradient(0, 0, 0, CH);
    g.addColorStop(0, tint || '#0b1430'); g.addColorStop(1, '#04060e');
    ctx.fillStyle = g; ctx.fillRect(0, 0, CW, CH);
  }
  function finish() {
    // LED rows: faint horizontal lines, and a lit frame edge
    // the LED pixels: a dark grid every 4 px (10 cm), visible close up and in the wide shots, a soft average from the seat
    ctx.fillStyle = 'rgba(0,0,0,0.2)'; for (let yy = 0; yy < CH; yy += 4) ctx.fillRect(0, yy, CW, 1); for (let xx = 0; xx < CW; xx += 4) ctx.fillRect(xx, 0, 1, CH);
    ctx.strokeStyle = 'rgba(120,170,255,0.35)'; ctx.lineWidth = 6; ctx.strokeRect(3, 3, CW - 6, CH - 6);
    tex.needsUpdate = true;
  }
  function drawBoard(view) {
    const snap = view && (view.snapshot || view.snap);
    bg();
    // the stadium's name, at the left
    ctx.fillStyle = '#1f3c8a'; ctx.fillRect(0, 0, 250, CH);
    drawLine(ctx, 'MAU MAU', 125, 82, 52, '#ffffff', 230);
    drawLine(ctx, 'ARENA', 125, 140, 40, '#ffd040', 230);
    const round = snap && snap.round ? `KOLO ${snap.round}` : '';
    if (round) drawLine(ctx, round, 125, 196, 28, '#9fb6ff', 230);
    const seats = snap && snap.seats ? snap.seats : [];
    const pts = snap && snap.mode && snap.mode.scoring === 'points';
    const n = Math.max(1, seats.length), x0 = 262, cw = (CW - x0 - 8) / n;
    let best = -1, bestV = -1;
    seats.forEach((s, i) => { const v = pts ? -(s.points || 0) : (s.wins || 0); if (v > bestV) { bestV = v; best = i; } });
    if (pts) { best = -1; let lo = Infinity; seats.forEach((s, i) => { if ((s.points || 0) < lo) { lo = s.points || 0; best = i; } }); }
    seats.forEach((s, i) => {
      const cx = x0 + cw * i + cw / 2, col = colorOf(view, i);
      const turn = snap && snap.turn === i && snap.phase === 'play';
      ctx.fillStyle = turn ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.05)'; ctx.fillRect(x0 + cw * i + 4, 12, cw - 8, CH - 24);
      ctx.fillStyle = col === '#000000' ? '#8a8f9c' : col; ctx.fillRect(x0 + cw * i + 4, 12, cw - 8, turn ? 22 : 14);
      if (turn) { ctx.strokeStyle = ledText(col); ctx.lineWidth = 4; ctx.strokeRect(x0 + cw * i + 6, 14, cw - 12, CH - 28); }
      drawLine(ctx, nameOf(view, i), cx, 62 + (turn ? 6 : 0), 52, ledText(col), cw - 18);
      const v = pts ? (s.points || 0) : (s.wins || 0);
      // the win count (points in a points game) is the big number; under it a small card and how many cards are in the hand
      drawLine(ctx, String(v), cx, 138, 128, i === best && bestV > 0 ? '#ffd040' : '#ffffff', cw - 18, { outline: '#0a0e1c' });
      if (i === best && (bestV > 0 || pts)) { ctx.fillStyle = '#ffd040'; ctx.beginPath(); const kx = cx - 100, ky = 228; ctx.moveTo(kx, ky); ctx.lineTo(kx + 92, ky); ctx.lineTo(kx + 92, ky - 16); ctx.lineTo(kx + 70, ky - 6); ctx.lineTo(kx + 46, ky - 22); ctx.lineTo(kx + 22, ky - 6); ctx.lineTo(kx, ky - 16); ctx.closePath(); ctx.fill(); }
      if (s.count != null) { const gx = cx + 10; ctx.fillStyle = '#e8eefc'; ctx.fillRect(gx, 200, 22, 30); ctx.fillStyle = '#2f5fd0'; ctx.fillRect(gx + 3, 203, 16, 24); drawLine(ctx, String(s.count), cx + 62, 216, 36, '#c8d6ff', 80); }
    });
    finish();
  }
  // a TV moment: viewfinder brackets round the middle panel, a red UŽIVO tag that blinks, the camera's name and a running timecode
  function drawCam(msg) {
    const x0 = 346, x1 = CW - 346, y0 = 14, y1 = CH - 14, L = 34, on = Math.floor(S.t * 1.6) % 2 === 0;
    ctx.save(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 6; ctx.lineCap = 'square'; ctx.globalAlpha = 0.9;
    for (const [cx, cy, dx, dy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]]) { ctx.beginPath(); ctx.moveTo(cx + dx * L, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + dy * L); ctx.stroke(); }
    ctx.restore();
    // UŽIVO: a red pill with a dot (the dot blinks)
    ctx.fillStyle = '#d81818'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x0 + 18, y0 + 12, 176, 46, 10) : ctx.rect(x0 + 18, y0 + 12, 176, 46); ctx.fill();
    ctx.fillStyle = on ? '#ffffff' : '#7a0a0a'; ctx.beginPath(); ctx.arc(x0 + 44, y0 + 35, 9, 0, Math.PI * 2); ctx.fill();
    drawLine(ctx, 'UŽIVO', x0 + 124, y0 + 36, 32, '#ffffff', 120);
    drawLine(ctx, 'KAMERA 2', x1 - 100, y0 + 34, 28, '#e8eefc', 160);
    const t = Math.floor(S.t), tc = `${String(Math.floor(t / 60) % 60).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}:${String(Math.floor((S.t % 1) * 25)).padStart(2, '0')}`;
    drawLine(ctx, tc, x1 - 90, y1 - 26, 24, '#c8d6ff', 150);
    // a faint scan sweep, so it reads as a picture and not a sign
    const g = ctx.createLinearGradient(0, 0, 0, CH); g.addColorStop(0, 'rgba(255,255,255,0.05)'); g.addColorStop(1, 'rgba(0,0,0,0.18)'); ctx.fillStyle = g; ctx.fillRect(330, 0, CW - 660, CH);
  }
  function drawMsg(view, msg) {
    // a lit LED wall: the message's colour fills the panel (gold for a winner), the words are white with a dark outline
    // and a glow, so they read from across the stadium whatever the player's own colour is
    const win = msg.prio >= 9;
    const col = win ? '#ffd23a' : msg.color;
    const g = ctx.createLinearGradient(0, 0, 0, CH);
    if (win) { g.addColorStop(0, '#c8940c'); g.addColorStop(0.5, '#8a5c06'); g.addColorStop(1, '#4a2c02'); }
    else { g.addColorStop(0, tint(col, 0.5)); g.addColorStop(1, tint(col, 0.16)); }
    ctx.fillStyle = g; ctx.fillRect(0, 0, CW, CH);
    // stripes at the edges, in the message's colour
    ctx.save(); ctx.globalAlpha = win ? 0.85 : 0.6; ctx.fillStyle = win ? '#fff1a8' : tint(col, 1.25);
    for (let i = -2; i < 14; i++) { ctx.beginPath(); const xx = i * 46; ctx.moveTo(xx, 0); ctx.lineTo(xx + 22, 0); ctx.lineTo(xx - 38, CH); ctx.lineTo(xx - 60, CH); ctx.fill(); }
    for (let i = -2; i < 14; i++) { ctx.beginPath(); const xx = CW - i * 46; ctx.moveTo(xx, 0); ctx.lineTo(xx - 22, 0); ctx.lineTo(xx + 38, CH); ctx.lineTo(xx + 60, CH); ctx.fill(); }
    ctx.restore();
    // the middle panel: dark enough for white text, tinted by the colour
    ctx.fillStyle = win ? 'rgba(40,22,2,0.72)' : 'rgba(4,6,14,0.78)'; ctx.fillRect(330, 0, CW - 660, CH);
    ctx.fillStyle = col; ctx.fillRect(330, 0, CW - 660, 8); ctx.fillRect(330, CH - 8, CW - 660, 8);
    const o = { glow: col, outline: win ? '#4a2c02' : tint(col, 0.35) };
    if (msg.sub) {
      drawLine(ctx, msg.text, CW / 2, 78, 140, '#ffffff', CW - 720, o);
      drawLine(ctx, msg.sub, CW / 2, 170, 46, win ? '#ffe680' : '#ffffff', CW - 640, { outline: '#0a0e1c' });
    } else drawLine(ctx, msg.text, CW / 2, CH / 2, 176, '#ffffff', CW - 720, o);
    if (msg.cam) drawCam(msg);
    finish();
  }

  const api = {
    panel, mat,
    colorOf, nameOf,
    // show a moment: { text, sub, color, hold seconds, prio }; a message of lower priority than the
    // one showing waits its turn (is dropped)
    show(view, text, o = {}) {
      const prio = o.prio || 1;
      if (S.msg && S.msg.prio > prio && S.msg.until > S.t) return;
      S.msg = { text, sub: o.sub || '', color: o.color || '#ffffff', bg: o.bg || null, cam: !!o.cam, blink: -1, until: S.t + (o.hold || 3.2), prio };
      drawMsg(view, S.msg); S.pulse = 1; S.key = '';
    },
    clear() { if (S.msg) { S.msg = null; S.key = ''; } },
    // the football's score and minute (redrawn when the score or the minute changes; a goal blinks it for a few seconds)
    setMatch(score, minute, goalFlash) {
      const k = `${score[0]}:${score[1]}:${minute}`;
      if (goalFlash) M.flash = 6;
      if (k !== M.key) { M.key = k; M.score = score.slice(); M.minute = minute; drawStrip(); }
    },
    update(dt, view, ex) {
      S.t += dt; S.check -= dt;
      if (M.flash > 0) { const b = Math.floor(M.flash * 6) % 2; M.flash -= dt; if (b !== Math.floor(Math.max(0, M.flash) * 6) % 2) drawStrip(); }
      if (S.msg && S.msg.until <= S.t) { S.msg = null; S.key = ''; }
      else if (S.msg && S.msg.cam) { const b = Math.floor(S.t * 1.6); if (b !== S.msg.blink) { S.msg.blink = b; drawMsg(view, S.msg); } } // the dot blinks, the timecode runs
      if (!S.msg && S.check <= 0) {
        S.check = 0.4;
        const snap = view && (view.snapshot || view.snap);
        const key = snap && snap.seats ? snap.seats.map((s) => `${s.name}|${s.wins}|${s.points}|${s.count}`).join(',') + (snap.round || '') + '|' + (snap.phase === 'play' ? snap.turn : -1) + (snap.mode ? snap.mode.scoring : '') : 'none';
        if (key !== S.key) { S.key = key; drawBoard(view); }
      }
      // brightness: a little under full so the table stays the brightest thing; a new message flashes
      S.pulse = Math.max(0, S.pulse - dt * 1.6);
      const b = 0.78 + 0.22 * S.pulse * (0.5 + 0.5 * Math.cos(S.t * 22)) + 0.08 * ex;
      mat.color.setScalar(b);
      haloTo.set(S.msg ? (S.msg.prio >= 9 ? '#ffc830' : S.msg.color) : '#6a8cff');
      haloCol.lerp(haloTo, Math.min(1, dt * 5)); haloMat.color.copy(haloCol).multiplyScalar((S.msg ? 0.55 : 0.28) + 0.4 * S.pulse + 0.12 * ex);
    },
  };
  return api;
}
