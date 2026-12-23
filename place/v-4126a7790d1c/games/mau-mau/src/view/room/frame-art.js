// THE FRAME'S PICTURES (the room round, 20 Dec): the invented portrait the frame holds by default, and a picture a player picks from his own computer.
// Nothing real: the default is a goofy uncle in a suit drawn from nothing (no real person's photo ships in the game's files).
// Plain 2D drawing into a texture (canvasTex, gfx.js); built once.

import * as THREE from 'three';
import { canvasTex } from '../gfx.js';

const TAU = Math.PI * 2;

// ---- the portrait in the frame: an invented goofy uncle in a suit, drawn from nothing real (a round pink face, a big moustache, a comb-over,
// round glasses, a suit with a red tie and a pocket square). 256 x 320. Nobody's likeness: the frame's default.
export function uncleTex() {
  return canvasTex(256, 320, (x, W, H) => {
    // the studio backdrop: a mottled blue-green, as in a photographer's shop
    const g = x.createRadialGradient(W / 2, H * 0.4, 20, W / 2, H * 0.45, W * 0.9); g.addColorStop(0, '#9fb8b2'); g.addColorStop(1, '#4f6a6e'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    // the suit and shirt
    x.fillStyle = '#2b2f4a'; x.beginPath(); x.moveTo(10, H); x.quadraticCurveTo(14, 230, 90, 214); x.lineTo(166, 214); x.quadraticCurveTo(242, 230, 246, H); x.closePath(); x.fill();
    x.fillStyle = '#f2efe6'; x.beginPath(); x.moveTo(96, 214); x.lineTo(160, 214); x.lineTo(128, 292); x.closePath(); x.fill();
    x.fillStyle = '#b3161d'; x.beginPath(); x.moveTo(121, 226); x.lineTo(135, 226); x.lineTo(141, 300); x.lineTo(128, 312); x.lineTo(115, 300); x.closePath(); x.fill();     // the tie
    x.fillStyle = '#7b0e14'; x.beginPath(); x.moveTo(120, 224); x.lineTo(136, 224); x.lineTo(139, 238); x.lineTo(117, 238); x.closePath(); x.fill();
    x.fillStyle = '#1f2238'; x.beginPath(); x.moveTo(90, 214); x.lineTo(128, 292); x.lineTo(104, 320); x.lineTo(60, 320); x.closePath(); x.fill(); x.beginPath(); x.moveTo(166, 214); x.lineTo(128, 292); x.lineTo(152, 320); x.lineTo(196, 320); x.closePath(); x.fill();
    x.fillStyle = '#f2efe6'; x.fillRect(178, 258, 22, 10); x.fillStyle = '#c24a55'; x.fillRect(180, 254, 18, 6);                                                           // the pocket square
    // the neck, ears, head
    x.fillStyle = '#e6a384'; x.fillRect(104, 190, 48, 34);
    x.beginPath(); x.ellipse(70, 140, 14, 22, 0, 0, TAU); x.fill(); x.beginPath(); x.ellipse(186, 140, 14, 22, 0, 0, TAU); x.fill();
    x.fillStyle = '#efae8e'; x.beginPath(); x.ellipse(128, 128, 62, 76, 0, 0, TAU); x.fill();
    x.fillStyle = 'rgba(220,100,90,0.35)'; x.beginPath(); x.ellipse(88, 158, 16, 10, 0, 0, TAU); x.fill(); x.beginPath(); x.ellipse(168, 158, 16, 10, 0, 0, TAU); x.fill();   // red cheeks
    // the comb-over: a few thin hairs laid across a shiny bald head, and a grey rim over the ears
    x.fillStyle = '#7a7a80'; x.beginPath(); x.ellipse(70, 118, 7, 26, 0.2, 0, TAU); x.fill(); x.beginPath(); x.ellipse(186, 118, 7, 26, -0.2, 0, TAU); x.fill();
    x.strokeStyle = '#6e6e74'; x.lineWidth = 2; for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(82, 78 + i * 1.5); x.quadraticCurveTo(128, 46 + i * 3, 178, 70 + i * 2); x.stroke(); }
    x.fillStyle = 'rgba(255,255,255,0.4)'; x.beginPath(); x.ellipse(112, 72, 16, 8, -0.4, 0, TAU); x.fill();
    // the eyebrows (heavy), round glasses, eyes
    x.strokeStyle = '#555560'; x.lineWidth = 7; x.lineCap = 'round'; x.beginPath(); x.moveTo(88, 108); x.lineTo(114, 104); x.stroke(); x.beginPath(); x.moveTo(142, 104); x.lineTo(168, 108); x.stroke();
    x.strokeStyle = '#2a2a2e'; x.lineWidth = 5; x.beginPath(); x.arc(100, 128, 19, 0, TAU); x.stroke(); x.beginPath(); x.arc(156, 128, 19, 0, TAU); x.stroke(); x.beginPath(); x.moveTo(119, 126); x.lineTo(137, 126); x.stroke();
    x.fillStyle = 'rgba(210,230,240,0.35)'; x.beginPath(); x.arc(100, 128, 17, 0, TAU); x.fill(); x.beginPath(); x.arc(156, 128, 17, 0, TAU); x.fill();
    x.fillStyle = '#fff'; x.beginPath(); x.arc(102, 130, 8, 0, TAU); x.fill(); x.beginPath(); x.arc(154, 130, 8, 0, TAU); x.fill(); x.fillStyle = '#243a2a'; x.beginPath(); x.arc(104, 131, 4.6, 0, TAU); x.fill(); x.beginPath(); x.arc(152, 131, 4.6, 0, TAU); x.fill();
    // the nose and the moustache (a big one), the smile
    x.fillStyle = '#e08f72'; x.beginPath(); x.ellipse(128, 154, 12, 15, 0, 0, TAU); x.fill();
    x.fillStyle = '#585860'; x.beginPath(); x.moveTo(128, 168); x.quadraticCurveTo(100, 156, 70, 172); x.quadraticCurveTo(84, 190, 128, 180); x.quadraticCurveTo(172, 190, 186, 172); x.quadraticCurveTo(156, 156, 128, 168); x.closePath(); x.fill();
    x.strokeStyle = '#9b4a44'; x.lineWidth = 4; x.beginPath(); x.moveTo(108, 192); x.quadraticCurveTo(128, 204, 148, 192); x.stroke();
    // a tooth
    x.fillStyle = '#fff'; x.fillRect(124, 189, 8, 8);
    // a thin dark frame line round the photo, and a studio stamp
    x.strokeStyle = 'rgba(0,0,0,0.35)'; x.lineWidth = 6; x.strokeRect(3, 3, W - 6, H - 6);
    x.fillStyle = 'rgba(255,255,255,0.7)'; x.font = '700 13px Georgia, serif'; x.textAlign = 'right'; x.fillText('FOTO RADOST', W - 12, H - 10);
  }, { });
}

// ---- the picture a player puts in the frame: scaled to 256 x 256 or less, cover-fitted into the frame's 4:5 opening
export function pictureTex(img) {
  return canvasTex(256, 320, (x, W, H) => {
    x.fillStyle = '#222'; x.fillRect(0, 0, W, H);
    const iw = img.naturalWidth || img.width || 1, ih = img.naturalHeight || img.height || 1, k = Math.max(W / iw, H / ih), dw = iw * k, dh = ih * k;
    x.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
  }, { });
}


// ---- the second frame's default (the walls round, his "its gonna hold different picture"): an invented holiday photo from the seaside, the kind every
// flat had over a desk: a faded colour print of the Adriatic, a rocky shore, a pine, a striped umbrella, a little boat and a white town on the far side.
// Nobody in it (a tiny figure in the water, no face). 256 x 320, drawn from nothing real.
export function seasideTex() {
  return canvasTex(256, 320, (x, W, H) => {
    // the sky, faded to the warm cast of an old print
    const sky = x.createLinearGradient(0, 0, 0, 150); sky.addColorStop(0, '#6fa4c8'); sky.addColorStop(1, '#cfe0d8'); x.fillStyle = sky; x.fillRect(0, 0, W, 150);
    x.fillStyle = 'rgba(255,255,255,0.85)'; for (const [cx, cy, r] of [[60, 40, 16], [78, 36, 20], [98, 42, 14], [180, 64, 12], [196, 60, 16], [212, 66, 11]]) { x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill(); }
    // the far shore: blue hills and a white town with red roofs and a bell tower
    x.fillStyle = '#7f9aa6'; x.beginPath(); x.moveTo(0, 132); x.quadraticCurveTo(70, 96, 140, 124); x.quadraticCurveTo(200, 104, W, 128); x.lineTo(W, 150); x.lineTo(0, 150); x.closePath(); x.fill();
    for (let i = 0; i < 14; i++) { const hx = 120 + i * 9, hy = 132 + (i % 3) * 3; x.fillStyle = '#f4efe2'; x.fillRect(hx, hy, 8, 9); x.fillStyle = '#c0583a'; x.fillRect(hx - 1, hy - 3, 10, 4); }
    x.fillStyle = '#eee6d4'; x.fillRect(176, 108, 7, 28); x.fillStyle = '#b84c30'; x.beginPath(); x.moveTo(174, 108); x.lineTo(179.5, 98); x.lineTo(185, 108); x.closePath(); x.fill();
    // the sea, with light on it
    const sea = x.createLinearGradient(0, 148, 0, 230); sea.addColorStop(0, '#2f7f9e'); sea.addColorStop(1, '#5fb4b8'); x.fillStyle = sea; x.fillRect(0, 148, W, 90);
    x.strokeStyle = 'rgba(255,255,255,0.5)'; x.lineWidth = 2; for (let i = 0; i < 18; i++) { const wx = (i * 53) % W, wy = 156 + (i * 17) % 64; x.beginPath(); x.moveTo(wx, wy); x.lineTo(wx + 14, wy); x.stroke(); }
    // a little white boat with a red stripe
    x.fillStyle = '#fafafa'; x.beginPath(); x.moveTo(40, 176); x.lineTo(84, 176); x.lineTo(76, 186); x.lineTo(46, 186); x.closePath(); x.fill(); x.fillStyle = '#c23a2a'; x.fillRect(46, 181, 32, 3);
    // a swimmer far out: a dot of a head and the ripple round it
    x.fillStyle = '#4a3226'; x.beginPath(); x.arc(150, 200, 3, 0, TAU); x.fill(); x.strokeStyle = 'rgba(255,255,255,0.7)'; x.lineWidth = 1.5; x.beginPath(); x.ellipse(150, 202, 8, 2.5, 0, 0, TAU); x.stroke();
    // the near shore: pale rocks and pebbles
    x.fillStyle = '#d9cfb8'; x.beginPath(); x.moveTo(0, 236); x.quadraticCurveTo(90, 222, 170, 240); x.quadraticCurveTo(220, 248, W, 236); x.lineTo(W, H); x.lineTo(0, H); x.closePath(); x.fill();
    for (let i = 0; i < 60; i++) { x.fillStyle = ['#c7bba0', '#e8e0cc', '#b0a48a'][i % 3]; x.beginPath(); x.ellipse((i * 37) % W, 248 + (i * 23) % 70, 5 + (i % 4), 3 + (i % 3), 0, 0, TAU); x.fill(); }
    // a striped beach umbrella and a towel
    x.strokeStyle = '#5a4a3a'; x.lineWidth = 3; x.beginPath(); x.moveTo(196, 290); x.lineTo(188, 218); x.stroke();
    for (let k = 0; k < 6; k++) { x.fillStyle = k % 2 ? '#f4f0e6' : '#d8402e'; x.beginPath(); x.moveTo(188, 216); x.arc(188, 228, 44, Math.PI + k * Math.PI / 6, Math.PI + (k + 1) * Math.PI / 6); x.closePath(); x.fill(); }
    x.fillStyle = '#3a7ac0'; x.save(); x.translate(150, 286); x.rotate(-0.12); x.fillRect(-34, -10, 68, 20); x.fillStyle = '#f2d04a'; x.fillRect(-34, -3, 68, 5); x.restore();
    // a pine leaning in from the left
    x.strokeStyle = '#5a3a26'; x.lineWidth = 7; x.beginPath(); x.moveTo(8, H); x.quadraticCurveTo(20, 200, 44, 120); x.stroke();
    x.fillStyle = '#2f5a34'; for (const [cx, cy, rx, ry] of [[48, 112, 44, 16], [26, 96, 30, 12], [70, 128, 30, 11], [40, 84, 24, 9]]) { x.beginPath(); x.ellipse(cx, cy, rx, ry, -0.1, 0, TAU); x.fill(); }
    // the print's fade and white border, and the date stamp in the corner
    x.fillStyle = 'rgba(255,220,170,0.12)'; x.fillRect(0, 0, W, H);
    x.strokeStyle = '#f6f2ea'; x.lineWidth = 12; x.strokeRect(6, 6, W - 12, H - 12);
    x.fillStyle = 'rgba(230,120,40,0.9)'; x.font = '700 12px monospace'; x.textAlign = 'right'; x.fillText("'87 8 14", W - 18, H - 18);
  }, { });
}
