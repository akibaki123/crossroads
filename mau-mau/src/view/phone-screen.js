// The phone's screen, painted on a canvas (the table's phone and the one a friend holds up). Resting: the dusk wallpaper, the
// clock, two old notifications. With a message (the gimmicks round): a big popup over it, a green or red banner, who it is from
// and what they want, a little pulse ring.
import { t as tr } from '../i18n.js';
import { FONT } from '../lettering.js';
const TAU = Math.PI * 2;
// the wallpaper (the looks round, 22 Dec): the house cat of the game's label, peeking over the phone's bottom edge in front of a printed sunburst; the
// lit phone in blue, the alert one in green. Any size: drawn in units of its width
export function paintWall(x, W, H, alert = false, flash = false) {
  const [a, b] = alert ? (flash ? ['#3c9c58', '#58b870'] : ['#1f6b3a', '#297a45']) : ['#1f4080', '#27509c'];
  x.fillStyle = a; x.fillRect(0, 0, W, H); x.fillStyle = b; const cx = W / 2, cy = H * 0.86;
  for (let i = 0; i < 16; i++) { const t = i / 16 * TAU; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(t) * H * 1.2, cy + Math.sin(t) * H * 1.2); x.lineTo(cx + Math.cos(t + TAU / 32) * H * 1.2, cy + Math.sin(t + TAU / 32) * H * 1.2); x.closePath(); x.fill(); }
  const u = W / 100, y = H - 34 * u, X = (v) => cx + v * u, Y = (v) => y + v * u;
  x.fillStyle = '#21130c'; x.strokeStyle = '#f9eed5'; x.lineWidth = 1.6 * u; x.lineJoin = 'round';
  x.beginPath(); x.moveTo(X(-32), Y(40)); x.quadraticCurveTo(X(-36), Y(8), X(-33), Y(-22)); x.lineTo(X(-16), Y(-6)); x.quadraticCurveTo(X(0), Y(-11), X(16), Y(-6)); x.lineTo(X(33), Y(-22)); x.quadraticCurveTo(X(36), Y(8), X(32), Y(40)); x.closePath(); x.fill(); x.stroke();
  for (const s of [-1, 1]) { x.fillStyle = '#f5b52a'; x.beginPath(); x.ellipse(X(s * 14), Y(11), 9.5 * u, 8.5 * u, 0, 0, TAU); x.fill(); x.fillStyle = '#21130c'; x.beginPath(); x.ellipse(X(s * 14), Y(9.5), 2.8 * u, 6 * u, 0, 0, TAU); x.fill(); x.fillRect(X(s * 14 - 10), Y(2), 20 * u, 4.5 * u); }
  x.fillStyle = '#e58f7a'; x.beginPath(); x.moveTo(X(-4), Y(19)); x.lineTo(X(4), Y(19)); x.lineTo(X(0), Y(23)); x.closePath(); x.fill();
}
// kind 'off': switched off (black with a glint); 'alert': the green wallpaper, the time and the BUKIRAJ TURU card (t > 0: it flashes)
function glint(x) { x.fillStyle = 'rgba(255,255,255,0.13)'; x.beginPath(); x.moveTo(0, 0); x.lineTo(40, 0); x.lineTo(0, 70); x.closePath(); x.fill(); }
function paintAlert(x, flash) {
  paintWall(x, 62, 128, true, flash);
  x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = `800 22px ${FONT}`; x.fillText('21:47', 31, 30); x.font = `600 7px ${FONT}`; x.fillStyle = 'rgba(255,255,255,0.85)'; x.fillText('cet 17. dec', 31, 41);
  x.fillStyle = flash ? '#fff2a0' : '#ffffff'; x.beginPath(); x.roundRect(3, 48, 56, 66, 6); x.fill();
  x.strokeStyle = '#e02424'; x.lineWidth = 2; x.beginPath(); x.roundRect(3, 48, 56, 66, 6); x.stroke();
  x.fillStyle = '#e02424'; x.beginPath(); x.roundRect(3, 48, 56, 10, [6, 6, 0, 0]); x.fill();
  x.fillStyle = '#fff'; x.font = `900 6px ${FONT}`; x.fillText('! HITNO !', 31, 55.5);
  const cx = 31, cy = 75, R = 11;
  x.strokeStyle = '#1f8a3a'; x.lineWidth = 1.6; x.beginPath(); x.arc(cx, cy, R, 0, TAU); x.stroke();
  x.lineWidth = 1.4; x.beginPath(); x.moveTo(cx + 2, cy + 2); x.quadraticCurveTo(cx + 3, cy + 6, cx + 6.5, cy + 9.2); x.stroke();
  x.fillStyle = '#2aa84a';
  for (let k = 0; k < 4; k++) { x.save(); x.translate(cx, cy); x.rotate(k * Math.PI / 2 + Math.PI / 4);
    x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(-4.8, -2.5, -5.5, -8.5, -2.2, -8.8); x.bezierCurveTo(-0.6, -9, 0, -7.6, 0, -6.6); x.bezierCurveTo(0, -7.6, 0.6, -9, 2.2, -8.8); x.bezierCurveTo(5.5, -8.5, 4.8, -2.5, 0, 0); x.fill(); x.restore(); }
  x.fillStyle = '#222'; x.font = `700 4.4px ${FONT}`; x.fillText('L U C K Y  W H E E L S', 31, 93);
  x.fillStyle = '#e02424'; x.font = `900 8.2px ${FONT}`; x.fillText('BUKIRAJ', 31, 103); x.fillText('TURU', 31, 111);
  glint(x);
}
export function paintPhone(x, W, H, msg, t = 0, kind = 'lerdi') {
  const k = W / 62; x.save(); x.setTransform(k, 0, 0, k, 0, 0);
  if (kind === 'off') { x.fillStyle = '#07080c'; x.fillRect(0, 0, 62, 128); const g = x.createLinearGradient(0, 0, 62, 128); g.addColorStop(0, 'rgba(255,255,255,0.10)'); g.addColorStop(0.4, 'rgba(255,255,255,0.02)'); g.addColorStop(1, 'rgba(255,255,255,0.06)'); x.fillStyle = g; x.fillRect(0, 0, 62, 128); glint(x); x.restore(); return; }
  if (kind === 'alert') { paintAlert(x, t > 0); x.restore(); return; }
  if (kind === 'battery') { // the switched-off phone woken by a click (his 18 Dec 00:03 "it can do battery low alert actually"): an empty battery, a red sliver, 1%
    x.fillStyle = '#07080c'; x.fillRect(0, 0, 62, 128);
    x.strokeStyle = '#e8e8ee'; x.lineWidth = 2.2; x.beginPath(); x.roundRect(13, 46, 32, 18, 3); x.stroke();
    x.fillStyle = '#e8e8ee'; x.fillRect(45.5, 51.5, 3.5, 7);
    x.fillStyle = '#e0261c'; x.fillRect(15.6, 48.6, 4.2, 12.8);
    x.fillStyle = '#e0261c'; x.textAlign = 'center'; x.font = `800 11px ${FONT}`; x.fillText('1%', 31, 80);
    x.fillStyle = 'rgba(232,232,238,0.85)'; x.font = `700 5.6px ${FONT}`; x.fillText(tr('BATERIJA PRAZNA'), 31, 90);
    x.restore(); return;
  }
  paintWall(x, 62, 128);
  x.fillStyle = '#ffffff'; x.textAlign = 'center'; x.font = `800 22px ${FONT}`; x.fillText('21:47', 31, 30);
  x.font = `600 7px ${FONT}`; x.fillStyle = 'rgba(255,255,255,0.85)'; x.fillText('cet 17. dec', 31, 41);
  if (!msg) {
    x.fillStyle = 'rgba(255,255,255,0.94)'; x.beginPath(); x.roundRect(3, 56, 56, 17, 4); x.fill(); x.beginPath(); x.roundRect(3, 78, 56, 17, 4); x.fill();
    x.fillStyle = '#d03030'; x.beginPath(); x.arc(9.5, 64.5, 4, 0, TAU); x.fill(); x.fillStyle = '#2f9a45'; x.beginPath(); x.arc(9.5, 86.5, 4, 0, TAU); x.fill();
    x.fillStyle = '#20202a'; x.textAlign = 'left'; x.font = `700 6.6px ${FONT}`; x.fillText('VULE (7)', 16, 67); x.fillText('LERDI: gde si', 16, 89); // (his 18:26: Vule and Lerdi, the text a letter further left)
  } else {
    // a big popup: a coloured header with the sender, the text in black on white, wrapped
    const pop = 1 + 0.06 * Math.max(0, Math.sin(Math.min(1, t * 3) * Math.PI));
    x.save(); x.translate(31, 74); x.scale(pop, pop); x.translate(-31, -74);
    // the text's lines first (a long one, like his 22:00 ORTAK, gets a smaller font and a taller box, never cut)
    let fs = 7.6, lines = [];
    for (; fs >= 5.8; fs -= 0.6) {
      x.font = `700 ${fs}px ${FONT}`; lines = []; let line = '';
      for (const w of String(msg.text || '').split(' ')) { const tryL = line ? line + ' ' + w : w; if (x.measureText(tryL).width > 50 && line) { lines.push(line); line = w; } else line = tryL; }
      if (line) lines.push(line);
      if (lines.length <= 4) break;
    }
    const lh = fs * 1.18, bh = Math.max(52, 23 + (lines.length - 1) * lh + 6);
    x.fillStyle = 'rgba(0,0,0,0.35)'; x.beginPath(); x.roundRect(3, 50, 58, bh, 5); x.fill();
    x.fillStyle = '#ffffff'; x.beginPath(); x.roundRect(2, 48, 58, bh, 5); x.fill();
    x.fillStyle = msg.color || '#2f9a45'; x.beginPath(); x.roundRect(2, 48, 58, 13, 5); x.rect(2, 55, 58, 6); x.fill();
    x.fillStyle = '#ffffff'; x.textAlign = 'left'; x.font = `800 7px ${FONT}`; x.fillText(String(msg.who || '').slice(0, 14), 6, 57.5);
    x.fillStyle = '#16161c'; x.font = `700 ${fs}px ${FONT}`;
    lines.forEach((l, k) => x.fillText(l, 6, 71 + k * lh));
    x.restore();
  }
  x.fillStyle = 'rgba(255,255,255,0.13)'; x.beginPath(); x.moveTo(0, 0); x.lineTo(40, 0); x.lineTo(0, 70); x.closePath(); x.fill();   // a glint
  x.restore();
}
// (fixes3, his 21 Dec 18:15 "bring back random message how it has been") his phone up shows the old screen with one canned message (msg); the texts
// that reached this phone (texts: newest first, at most two) come first, above it, each a smaller card of the same kind. No texts: exactly the old
// screen (paintPhone). t: seconds since it came up (the popup's little pulse).
export function paintMsgs(x, W, H, msg, texts = [], t = 0) {
  if (!texts.length) { paintPhone(x, W, H, msg, t); return; }
  const k = W / 62; x.save(); x.setTransform(k, 0, 0, k, 0, 0);
  paintWall(x, 62, 128);
  x.fillStyle = '#ffffff'; x.textAlign = 'center'; x.font = `800 13px ${FONT}`; x.fillText('21:47', 31, 16);
  let y = 22;
  const card = (m, big) => {
    const fsMax = big ? 7.2 : 6.4, w = 50; let fs = fsMax, lines = [];
    for (; fs >= 5.2; fs -= 0.4) {
      x.font = `700 ${fs}px ${FONT}`; lines = []; let line = '';
      for (const wd of String(m.text || '').split(' ')) { const tryL = line ? line + ' ' + wd : wd; if (x.measureText(tryL).width > w && line) { lines.push(line); line = wd; } else line = tryL; }
      if (line) lines.push(line);
      if (lines.length <= (big ? 4 : 2)) break;
    }
    lines = lines.slice(0, big ? 4 : 2);
    const lh = fs * 1.18, hh = big ? 12 : 10, bh = hh + 4 + lines.length * lh;
    x.fillStyle = 'rgba(0,0,0,0.35)'; x.beginPath(); x.roundRect(3, y + 2, 58, bh, 4); x.fill();
    x.fillStyle = '#ffffff'; x.beginPath(); x.roundRect(2, y, 58, bh, 4); x.fill();
    x.fillStyle = m.color || '#2f9a45'; x.beginPath(); x.roundRect(2, y, 58, hh, [4, 4, 0, 0]); x.fill();
    x.fillStyle = '#ffffff'; x.textAlign = 'left'; x.font = `800 ${big ? 7 : 6}px ${FONT}`; x.fillText(String(m.who || '').slice(0, 14), 6, y + hh - 3);
    x.fillStyle = '#16161c'; x.font = `700 ${fs}px ${FONT}`; lines.forEach((l, i) => x.fillText(l, 6, y + hh + 2 + (i + 0.8) * lh));
    y += bh + 4;
  };
  for (const m of texts.slice(0, 2)) card(m, false);
  y = Math.max(y + 2, 60); card(msg, true);
  x.fillStyle = 'rgba(255,255,255,0.13)'; x.beginPath(); x.moveTo(0, 0); x.lineTo(40, 0); x.lineTo(0, 70); x.closePath(); x.fill();   // a glint
  x.restore();
}
