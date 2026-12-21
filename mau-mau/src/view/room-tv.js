// THE DERBY ON THE TV (the room round, 20 Dec): the same match the stadium plays (stadium-match.js: DERBI JADNIKA, Crvena zvezda against Partizan),
// shown as a small old-TV broadcast on a canvas: the pitch from the side with the camera following the ball, the players as little figures in their
// kits, a score bug and a GOOOL banner. The match's walkers live in a detached group (nothing of it is drawn in 3D): only its positions are read.
// The goals are the match's own events (onMatch), so the room can cheer, the cat can wake and the lamp light can flash.
//
//   const d = createDerby()    -> { match, S, update(dt), draw(ctx, W, H), onMatch(fn) -> off, dispose(), flash }
//   d.update(dt) every frame (the match steps, the picture is redrawn about 12 times a second: draw() says whether it did)

import * as THREE from 'three';
import { buildMatch } from './stadium-match.js';
import { P } from './stadium-bowl.js';
import { rng } from './gfx.js';

const TAU = Math.PI * 2;
const PL = 46, PW = 30;                      // the pitch's half length (z) and half width (x), metres: stadium-bowl.js
const RED = '#d0202c', WHITE = '#f2f4f8', GREEN = '#2f8a3a', GREEN2 = '#37a044';
const NAMES = ['CRVENA ZVEZDA', 'PARTIZAN'];

export function createDerby() {
  const root = new THREE.Group();            // detached: never added to a scene
  const match = buildMatch(root, null, P.towers);
  const D = { match, S: { camZ: 0, banner: 0, bannerTeam: 0, flash: 0, acc: 0, drawn: 0, t: 0 }, flash: 0, listeners: [] };
  const R = rng(31);
  // the crowd strip along the top: a few hundred little dots, coloured by the end they sit at (seeded: the same every visit)
  const crowd = []; for (let i = 0; i < 160; i++) crowd.push([R(), R(), R() < 0.5 ? 0 : 1, R()]);
  match.onMatch((ev) => {
    if (ev.type === 'goal') { D.S.banner = 3.2; D.S.bannerTeam = ev.team; D.flash = 1; }
    for (const f of D.listeners) { try { f(ev); } catch (e) { /* a listener's fault is not the match's */ } }
  });
  D.onMatch = (fn) => { D.listeners.push(fn); return () => { const i = D.listeners.indexOf(fn); if (i >= 0) D.listeners.splice(i, 1); }; };

  D.update = function (dt) {
    match.update(dt);
    const S = D.S; S.t += dt; S.acc += dt;
    if (S.banner > 0) S.banner -= dt;
    D.flash = Math.max(0, D.flash - dt * 1.6);
    // the camera follows the ball along the pitch, smoothly
    const b = match.ball, want = Math.max(-14, Math.min(14, b.z * 0.8));
    S.camZ += (want - S.camZ) * Math.min(1, dt * 1.8);
  };

  // draw(ctx, W, H): the picture (about 12 a second; returns true when it drew)
  D.draw = function (x, W, H, force = false) {
    const S = D.S; if (!force && S.acc < 1 / 12) return false; S.acc = 0; S.drawn++;
    const win = 64, sx = W / win, sy = sx * 0.62, cy = H * 0.56, cx = W / 2;
    const px = (z) => cx + (z - S.camZ) * sx, py = (xx) => cy + xx * sy;
    // the sky of the stands and the pitch's stripes
    x.fillStyle = '#16181f'; x.fillRect(0, 0, W, H);
    for (const [u, v, team, k] of crowd) { x.fillStyle = team ? (k < 0.5 ? '#e8e8ee' : '#2a2a30') : (k < 0.5 ? '#c42430' : '#f0f0f4'); x.fillRect(u * W, 2 + v * (py(-PW) - 14), 2, 2); }
    x.fillStyle = '#23262e'; x.fillRect(0, py(-PW) - 12, W, 12);                                   // the boards at the far touchline
    for (let i = 0; i < 12; i++) { x.fillStyle = i % 3 ? '#8a2a2a' : '#caa63a'; x.fillRect(i * (W / 12) + 2, py(-PW) - 10, W / 12 - 4, 7); }
    const top = py(-PW), bottom = py(PW);
    x.fillStyle = GREEN; x.fillRect(0, top, W, bottom - top);
    for (let k = -6; k < 6; k++) { const z0 = k * 8, a = px(z0), b2 = px(z0 + 8); if (k % 2) { x.fillStyle = GREEN2; x.fillRect(a, top, b2 - a, bottom - top); } }
    x.fillStyle = '#1b3a22'; x.fillRect(0, bottom, W, H - bottom);
    // the lines
    x.strokeStyle = 'rgba(255,255,255,0.85)'; x.lineWidth = 1.5;
    x.strokeRect(px(-PL), top, px(PL) - px(-PL), bottom - top);
    x.beginPath(); x.moveTo(px(0), top); x.lineTo(px(0), bottom); x.stroke();
    x.beginPath(); x.ellipse(px(0), py(0), 9 * sx, 9 * sy, 0, 0, TAU); x.stroke();
    for (const s of [-1, 1]) { x.strokeRect(Math.min(px(s * PL), px(s * (PL - 16.5))), py(-20), Math.abs(px(PL) - px(PL - 16.5)), py(20) - py(-20)); x.strokeRect(Math.min(px(s * PL), px(s * (PL - 5.5))), py(-9), Math.abs(px(PL) - px(PL - 5.5)), py(9) - py(-9)); }
    // the goals (a frame and a net)
    for (const s of [-1, 1]) { const gx = px(s * PL), w = 2.2 * sx * 1.4; x.fillStyle = 'rgba(255,255,255,0.35)'; x.fillRect(s > 0 ? gx : gx - w, py(-3.7), w, py(3.7) - py(-3.7)); x.strokeStyle = '#fff'; x.strokeRect(s > 0 ? gx : gx - w, py(-3.7), w, py(3.7) - py(-3.7)); }
    // the people, far to near: the legs run, the shirt is the kit's; the referee in black
    const ps = match.players.slice().sort((a, b2) => a.x - b2.x);
    for (const p of ps) {
      const X = px(p.z), Y = py(p.x), k = 0.9 + (p.x + PW) / (2 * PW) * 0.5, sp = Math.hypot(p.vx || 0, p.vz || 0), run = Math.sin((p.ph || 0)) * Math.min(1, sp / 5);
      const shirt = p.team === 0 ? (p.role === 0 ? '#9be22a' : RED) : p.team === 1 ? (p.role === 0 ? '#e23a9a' : WHITE) : '#18181c';
      const shorts = p.team === 0 ? WHITE : p.team === 1 ? '#1d1d22' : '#18181c';
      x.fillStyle = 'rgba(0,0,0,0.28)'; x.beginPath(); x.ellipse(X, Y + 1, 4 * k, 1.5 * k, 0, 0, TAU); x.fill();
      x.fillStyle = '#e8c9a8'; x.fillRect(X - 1.6 * k + run * 1.4, Y - 4 * k, 1.5 * k, 4 * k); x.fillRect(X + 0.1 * k - run * 1.4, Y - 4 * k, 1.5 * k, 4 * k);   // legs
      x.fillStyle = shorts; x.fillRect(X - 2.2 * k, Y - 6.4 * k, 4.4 * k, 2.6 * k);
      x.fillStyle = shirt; x.fillRect(X - 2.4 * k, Y - 10.4 * k, 4.8 * k, 4.4 * k);
      x.fillStyle = '#e0b088'; x.beginPath(); x.arc(X, Y - 12.2 * k, 1.9 * k, 0, TAU); x.fill();
    }
    // the ball (and its shadow on the grass)
    const b = match.ball, bX = px(b.z), bY = py(b.x);
    x.fillStyle = 'rgba(0,0,0,0.35)'; x.beginPath(); x.ellipse(bX, bY + 1, 3, 1.2, 0, 0, TAU); x.fill();
    x.fillStyle = '#ffffff'; x.beginPath(); x.arc(bX, bY - 2 - b.y * sy * 1.4, 2.4, 0, TAU); x.fill(); x.strokeStyle = '#111'; x.lineWidth = 0.8; x.stroke();
    // the score bug, as on an old broadcast
    const sc = match.S.score, minute = 1 + (Math.floor(match.S.t / 2) % 90);
    x.fillStyle = 'rgba(8,10,20,0.88)'; x.fillRect(6, 6, 118, 24);
    x.fillStyle = RED; x.fillRect(6, 6, 4, 12); x.fillStyle = WHITE; x.fillRect(6, 18, 4, 12);
    x.font = '700 9px Arial, sans-serif'; x.textAlign = 'left'; x.fillStyle = '#fff'; x.fillText(NAMES[0], 14, 16); x.fillText(NAMES[1], 14, 27);
    x.textAlign = 'right'; x.fillStyle = '#ffd24a'; x.fillText(String(sc[0]), 120, 16); x.fillText(String(sc[1]), 120, 27);
    x.textAlign = 'right'; x.fillStyle = 'rgba(8,10,20,0.88)'; x.fillRect(W - 62, 6, 56, 14); x.fillStyle = '#fff'; x.font = '700 8px Arial, sans-serif'; x.fillText('DERBI ' + minute + "'", W - 10, 16);
    // GOOOL
    if (S.banner > 0) {
      const a = Math.min(1, S.banner / 0.6), team = S.bannerTeam, blink = Math.floor(S.t * 6) % 2;
      x.fillStyle = 'rgba(0,0,0,' + (0.55 * a) + ')'; x.fillRect(0, H * 0.36, W, H * 0.28);
      x.textAlign = 'center'; x.font = '900 ' + Math.round(H * 0.2) + 'px Arial, sans-serif'; x.fillStyle = blink ? '#ffe45a' : '#ffffff'; x.fillText('GOOOL!', W / 2, H * 0.55);
      x.font = '700 ' + Math.round(H * 0.07) + 'px Arial, sans-serif'; x.fillStyle = team === 0 ? '#ff6a72' : '#ffffff'; x.fillText(NAMES[team] || '', W / 2, H * 0.62);
    }
    // the old tube: scanlines, a dark rim, a little flicker
    x.fillStyle = 'rgba(0,0,0,0.16)'; for (let y = 0; y < H; y += 2) x.fillRect(0, y, W, 1);
    const g = x.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.85); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.5)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    if (S.drawn % 29 === 0) { x.fillStyle = 'rgba(255,255,255,0.06)'; x.fillRect(0, (S.drawn * 7) % H, W, 5); }
    return true;
  };
  D.dispose = () => { root.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); };
  return D;
}
