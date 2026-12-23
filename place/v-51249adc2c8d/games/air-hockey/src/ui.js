// The one look of everything flat (round 2): the menu, the lobby, the results, the banner, the board on the wall. The game is
// called Crossroads, so they are road signs somebody hung in a basement: enamel plates, arrow boards in each player's
// colour, and the four faces. Looks only: play.js and online.js build the pages and own what they do; this styles them
// by their ids and class names, and puts a face beside a name where one is due.

import * as THREE from 'three';

const WHO = { twitch: { skin: '#f0c3a0', hair: '#6a3a1e' }, dom: { skin: '#df9f78', hair: '#2a1a10' }, fancy: { skin: '#f6d9c4', hair: '#23202c' }, hoodie: { skin: '#e8b48e', hair: '#3a2414' } };
const SEAT_WHO = { '#2f6fe0': 'hoodie', '#d9363e': 'twitch', '#f08a24': 'dom', '#d8b21c': 'fancy' };
const FONT = '"Arial Black", "Trebuchet MS", Impact, system-ui, sans-serif';

// a face, flat: who, middle, radius; mood 'plain' | 'win' | 'lose'; look: where the eyes go (-1..1, -1..1)
export function drawFace(x, who, cx, cy, r, mood = 'plain', look = [0.2, 0.1], crown = false) {
  const W = WHO[who] || WHO.hoodie, circle = (a, b, R, c, ry = R) => { x.fillStyle = c; x.beginPath(); x.ellipse(cx + a * r, cy + b * r, R * r, ry * r, 0, 0, 6.3); x.fill(); };
  x.save(); x.lineCap = 'round'; x.lineJoin = 'round';
  if (who === 'twitch') { for (const s of [-1, 1]) { circle(s * 1.05, 0.12, 0.28, W.hair, 0.5); circle(s * 0.88, -0.28, 0.13, '#f2c230'); } }
  if (who === 'fancy') circle(0, -0.28, 0.82, W.hair, 0.82); if (who === 'dom') { x.strokeStyle = W.hair; x.lineWidth = r * 0.08; for (const k of [-1, 0, 1]) { x.beginPath(); x.moveTo(cx + k * r * 0.16, cy - r * 0.72); x.quadraticCurveTo(cx + k * r * 0.24, cy - r * 1.0, cx + k * r * 0.42 + r * 0.08, cy - r * 1.05); x.stroke(); } }
  for (const s of [-1, 1]) circle(s * 0.82, 0.06, 0.17, W.skin, 0.23);
  circle(0, 0.05, who === 'fancy' ? 0.7 : 0.84, W.skin, who === 'fancy' ? 0.92 : 0.82); for (const s of [-1, 1]) circle(s * 0.46, 0.36, 0.2, 'rgba(222,90,74,0.3)');
  if (who === 'twitch' || who === 'hoodie') { x.fillStyle = who === 'twitch' ? W.hair : '#2b3f6b'; x.beginPath(); x.ellipse(cx, cy - r * 0.42, r * 0.86, r * 0.56, 0, Math.PI, 0); x.quadraticCurveTo(cx + r * 0.4, cy - r * (who === 'twitch' ? 0.62 : 0.36), cx - r * 0.86, cy - r * 0.42); x.fill(); if (who === 'hoodie') { x.fillStyle = W.hair; x.beginPath(); x.ellipse(cx + r * 0.1, cy - r * 0.42, r * 0.3, r * 0.12, -0.15, 0, 6.3); x.fill(); } }
  if (who === 'fancy') { x.fillStyle = W.hair; x.beginPath(); x.ellipse(cx - r * 0.12, cy - r * 0.86, r * 0.44, r * 0.24, -0.25, 0, 6.3); x.fill(); }
  const er = who === 'dom' ? 0.27 : 0.31; for (const s of [-1, 1]) { circle(s * er * 1.02, -0.12, er, '#ffffff'); circle(s * er * 1.02 + look[0] * 0.13, -0.12 + (mood === 'lose' ? 0.1 : look[1] * 0.13), er * 0.52, '#0c0c12'); circle(s * er * 1.02 + look[0] * 0.13 - 0.05, -0.19 + (mood === 'lose' ? 0.1 : look[1] * 0.13), er * 0.16, '#ffffff'); }
  x.strokeStyle = W.hair; x.lineWidth = r * (who === 'twitch' ? 0.075 : 0.13); for (const s of [-1, 1]) { const t = mood === 'lose' ? -0.13 : mood === 'win' ? 0.02 : 0.06; x.beginPath(); x.moveTo(cx + s * r * 0.1, cy - r * (0.5 - t)); x.lineTo(cx + s * r * 0.55, cy - r * (0.5 + t * 0.6)); x.stroke(); }
  if (who === 'fancy') { x.strokeStyle = '#e8bf3e'; x.lineWidth = r * 0.07; x.beginPath(); x.arc(cx - er * 1.02 * r, cy - 0.12 * r, er * 1.12 * r, 0, 6.3); x.stroke(); }
  circle(0, 0.2, who === 'dom' ? 0.17 : 0.1, who === 'dom' ? '#d9604e' : '#e39378', who === 'dom' ? 0.14 : 0.09);
  x.strokeStyle = '#3a1216'; x.fillStyle = '#3a1216'; x.lineWidth = r * 0.075; x.beginPath();
  if (mood === 'win') { x.moveTo(cx - r * 0.34, cy + r * 0.44); x.quadraticCurveTo(cx, cy + r * 0.92, cx + r * 0.34, cy + r * 0.44); x.closePath(); x.fill(); x.fillStyle = '#fff'; x.fillRect(cx - r * 0.25, cy + r * 0.45, r * 0.5, r * 0.09); } else if (mood === 'lose') { x.arc(cx, cy + r * 0.72, r * 0.2, Math.PI * 1.12, Math.PI * 1.88); x.stroke(); } else { x.moveTo(cx - r * 0.18, cy + r * 0.5); x.quadraticCurveTo(cx, cy + r * 0.58, cx + r * 0.2, cy + r * 0.47); x.stroke(); }
  if (who === 'dom') { x.fillStyle = W.hair; x.beginPath(); x.moveTo(cx, cy + r * 0.3); x.bezierCurveTo(cx + r * 0.3, cy + r * 0.2, cx + r * 0.5, cy + r * 0.45, cx + r * 0.62, cy + r * 0.56); x.bezierCurveTo(cx + r * 0.3, cy + r * 0.58, cx + r * 0.1, cy + r * 0.52, cx, cy + r * 0.42); x.bezierCurveTo(cx - r * 0.1, cy + r * 0.52, cx - r * 0.3, cy + r * 0.58, cx - r * 0.62, cy + r * 0.56); x.bezierCurveTo(cx - r * 0.5, cy + r * 0.45, cx - r * 0.3, cy + r * 0.2, cx, cy + r * 0.3); x.fill(); }
  if (who === 'fancy') { x.strokeStyle = W.hair; x.lineWidth = r * 0.05; x.beginPath(); x.moveTo(cx - r * 0.34, cy + r * 0.28); x.quadraticCurveTo(cx - r * 0.14, cy + r * 0.44, cx, cy + r * 0.34); x.quadraticCurveTo(cx + r * 0.14, cy + r * 0.44, cx + r * 0.34, cy + r * 0.28); x.stroke(); }
  if (mood === 'lose') { x.fillStyle = '#8fd0ff'; x.beginPath(); x.ellipse(cx + r * 0.5, cy + r * 0.3, r * 0.07, r * 0.13, 0, 0, 6.3); x.fill(); }
  if (crown) { x.fillStyle = '#ffc93a'; x.strokeStyle = '#8a5a10'; x.lineWidth = r * 0.05; const t = cy - r * (who === 'fancy' ? 1.02 : 0.82); x.beginPath(); x.moveTo(cx - r * 0.45, t); x.lineTo(cx - r * 0.55, t - r * 0.5); x.lineTo(cx - r * 0.22, t - r * 0.24); x.lineTo(cx, t - r * 0.58); x.lineTo(cx + r * 0.22, t - r * 0.24); x.lineTo(cx + r * 0.55, t - r * 0.5); x.lineTo(cx + r * 0.45, t); x.closePath(); x.fill(); x.stroke(); }
  x.restore();
}
const plate = (x, a, b, w, h, r) => { x.beginPath(); if (x.roundRect) x.roundRect(a, b, w, h, r); else x.rect(a, b, w, h); };

// the board on the wall: the clock on an enamel plate, a lane each, shortest road to the top. rows: { who, name, color, points, scored, conceded, wins, me, top }
export function drawBoard(x, w, h, rows, games, t, live) {
  const end = live.phase === 'end', s = live.secs, hot = !end && (s <= 10 || live.golden), k = w / 768;
  x.save(); x.scale(k, k); x.fillStyle = '#141019'; x.fillRect(0, 0, 768, 384);
  let g = x.createLinearGradient(0, 0, 0, 92); g.addColorStop(0, hot ? '#c43a26' : '#1f6b4a'); g.addColorStop(1, hot ? '#8d2015' : '#134c33'); x.fillStyle = g; plate(x, 10, 10, 748, 84, 16); x.fill(); x.lineWidth = 4; x.strokeStyle = '#f4ead2'; plate(x, 17, 17, 734, 70, 11); x.stroke();
  x.fillStyle = '#f9f1dc'; x.textBaseline = 'middle'; x.font = `900 58px ${FONT}`; x.textAlign = 'center'; x.fillText(end ? 'TIME!' : live.golden ? 'NEXT GOAL WINS' : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, 384, 54);
  if (!live.golden) { x.font = `800 20px ${FONT}`; x.textAlign = 'left'; x.fillText('CROSS', 40, 43); x.fillText('ROADS', 40, 66); x.textAlign = 'right'; x.fillText(games ? 'MATCH' : 'FIRST', 728, 43); x.fillText(games ? String(end ? games : games + 1) : 'MATCH', 728, 66); }
  const by = [...rows].sort((a, b) => b.points - a.points || b.scored - a.scored), best = Math.max(...rows.map((r) => r.points)), worst = Math.min(...rows.map((r) => r.points));
  (end ? by : rows).forEach((r, i) => {
    const y = 106 + i * 68, lead = r.points === best && best !== worst, tail = r.points === worst && best !== worst;
    x.fillStyle = r.me ? 'rgba(255,244,220,0.13)' : 'rgba(255,244,220,0.05)'; plate(x, 10, y, 748, 62, 12); x.fill(); // the lane
    // an arrow board in their colour: longer for more
    const span = Math.max(1, best - worst), L = 330 + 170 * (best === worst ? 0.3 : (r.points - worst) / span); x.fillStyle = r.color; x.beginPath(); x.moveTo(64, y + 6); x.lineTo(L, y + 6); x.lineTo(L + 26, y + 31); x.lineTo(L, y + 56); x.lineTo(64, y + 56); x.closePath(); x.fill(); x.lineWidth = 3; x.strokeStyle = 'rgba(255,248,230,0.85)'; x.stroke();
    drawFace(x, r.who, 44, y + 33, 27, end ? (r.top ? 'win' : 'lose') : lead ? 'win' : tail ? 'lose' : 'plain', [0.6, 0], live.champ === r.seat);
    x.textAlign = 'left'; x.font = `900 32px ${FONT}`; x.fillStyle = '#17110d'; let n = r.name; while (n.length > 3 && x.measureText(n).width > L - 96) n = n.slice(0, -1); x.fillText(n, 84, y + 33);
    x.textAlign = 'right'; x.font = `900 46px ${FONT}`; x.fillStyle = live.shelf ? '#f9f1dc' : r.points > 0 ? '#8be27f' : r.points < 0 ? '#ff8672' : '#f0e6d0'; x.fillText((!live.shelf && r.points > 0 ? '+' : '') + r.points, 652, y + 33);
    x.font = `800 19px ${FONT}`; x.fillStyle = '#ffcf4a'; x.fillText(r.wins ? `${r.wins} won` : '', 746, y + 33);
  });
  x.restore();
}

const FACES = {};
export function faceUrl(who, mood = 'plain', crown = false) { const k = who + mood + crown; if (FACES[k]) return FACES[k]; const c = document.createElement('canvas'); c.width = c.height = 128; drawFace(c.getContext('2d'), who, 64, 74, 43, mood, [0.3, 0.1], crown); return (FACES[k] = c.toDataURL()); }
// the two games as signs: a puck on its way into a slot, a bottle on its way off a shelf
function gamePic(k) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.save(); x.translate(64, 64); x.rotate(Math.PI / 4); x.fillStyle = k ? '#2f69d2' : '#247a55'; plate(x, -42, -42, 84, 84, 12); x.fill(); x.lineWidth = 5; x.strokeStyle = '#f9f1dc'; plate(x, -35, -35, 70, 70, 8); x.stroke(); x.restore();
  if (!k) { x.fillStyle = '#17110d'; x.beginPath(); x.ellipse(56, 74, 21, 13, 0, 0, 6.3); x.fill(); x.fillRect(35, 66, 42, 8); x.fillStyle = '#2b2620'; x.beginPath(); x.ellipse(56, 66, 21, 13, 0, 0, 6.3); x.fill(); x.lineWidth = 4; x.strokeStyle = '#ffcf4a'; x.beginPath(); x.ellipse(56, 66, 13, 8, 0, 0, 6.3); x.stroke(); x.strokeStyle = '#f9f1dc'; x.lineCap = 'round'; for (const [a, b, l] of [[82, 56, 14], [85, 66, 18], [82, 76, 12]]) { x.beginPath(); x.moveTo(a, b); x.lineTo(a + l, b - 3); x.stroke(); } }
  else { x.fillStyle = '#f9f1dc'; x.fillRect(32, 86, 62, 6); x.save(); x.translate(64, 62); x.rotate(0.42); x.fillStyle = '#ffb02e'; plate(x, -11, -8, 22, 34, 5); x.fill(); x.beginPath(); x.moveTo(-11, -5); x.quadraticCurveTo(-5, -14, -5, -24); x.lineTo(5, -24); x.quadraticCurveTo(5, -14, 11, -5); x.fill(); x.fillStyle = '#17110d'; x.fillRect(-6, -29, 12, 6); x.fillStyle = '#fff6df'; x.fillRect(-11, 4, 22, 12); x.restore(); }
  return c.toDataURL();
}
const whoOf = (css) => { if (!css) return null; const c = new THREE.Color(); try { c.set(css); } catch { return null; } return SEAT_WHO['#' + c.getHexString()] || null; };

const CSS = `
  #panel, #results { --ink: #17110d; --cream: #f9f1dc; --wood: #3a2417; font-family: "Trebuchet MS", system-ui, sans-serif; color: var(--cream);
    background: linear-gradient(180deg, rgba(255,255,255,.04), rgba(0,0,0,.18)), repeating-linear-gradient(91deg, #4a2f1d 0 7px, #432a19 7px 13px, #4e321f 13px 22px, #3f2716 22px 31px);
    border: 0; border-radius: 14px; box-shadow: 0 0 0 5px #2a190f, 0 0 0 8px #6b4630, 0 26px 70px rgba(0,0,0,.62), inset 0 0 60px rgba(0,0,0,.45); scrollbar-color: #6b4630 transparent; }
  #panel h1 { position: relative; display: block; margin: 0 0 4px; padding: 13px 18px 12px; font: 900 40px/1 ${FONT}; letter-spacing: .02em; text-transform: uppercase; text-align: center; color: var(--cream); text-shadow: 0 2px 0 rgba(0,0,0,.28);
    background: linear-gradient(180deg, #247a55, #155239); border-radius: 12px; box-shadow: inset 0 0 0 3px #155239, inset 0 0 0 6px var(--cream), 0 6px 0 rgba(0,0,0,.35); }
  #panel h1::before, #panel h1::after { content: ""; position: absolute; top: 50%; width: 9px; height: 9px; margin-top: -5px; border-radius: 50%; background: radial-gradient(circle at 35% 30%, #fff, #8d9298 60%, #4b4f55); }
  #panel h1::before { left: 15px; } #panel h1::after { right: 15px; }
  #panel .sub { text-align: center; margin: 12px 0 14px; color: #f0dfc0; font-size: 16px; font-weight: 700; }
  #panel .cast { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin: 0 0 16px; }
  #panel .cast span { position: relative; padding: 9px 20px 9px 46px; border-radius: 4px 0 0 4px; clip-path: polygon(0 0, calc(100% - 15px) 0, 100% 50%, calc(100% - 15px) 100%, 0 100%); font: 900 14px/1.1 ${FONT}; color: var(--ink); min-height: 38px; display: flex; align-items: center; box-sizing: border-box; }
  #panel .cast span::before { content: ""; position: absolute; left: 2px; top: 50%; width: 42px; height: 42px; margin-top: -23px; background: var(--face) center / contain no-repeat; }
  #panel .go, #results .next { position: relative; font: 900 22px/1 ${FONT}; color: var(--ink); background: linear-gradient(180deg, #ffa23d, #ee861c); border: 0; border-radius: 10px; padding: 16px; box-shadow: inset 0 0 0 3px #ee861c, inset 0 0 0 5px rgba(23,17,13,.85), 0 6px 0 #8a4409, 0 10px 18px rgba(0,0,0,.4); transition: transform 70ms, box-shadow 70ms; }
  #panel .go:hover, #results .next:hover { background: linear-gradient(180deg, #ffb45c, #fb952b); } #panel .go:active, #results .next:active { transform: translateY(4px); box-shadow: inset 0 0 0 3px #ee861c, inset 0 0 0 5px rgba(23,17,13,.85), 0 2px 0 #8a4409; }
  #panel .go:focus-visible, #results .next:focus-visible, #panel button.small:focus-visible, #panel summary:focus-visible { outline: 3px solid #ffe14a; outline-offset: 3px; }
  #panel .go.friends { color: var(--cream); background: linear-gradient(180deg, #3b79e6, #2459bb); box-shadow: inset 0 0 0 3px #2459bb, inset 0 0 0 5px var(--cream), 0 6px 0 #143a80, 0 10px 18px rgba(0,0,0,.4); border: 0; font-size: 19px; padding: 14px; margin-top: 0; }
  #panel .go.friends:hover { background: linear-gradient(180deg, #5590f5, #2f69d2); } #panel .go.friends:active { box-shadow: inset 0 0 0 3px #2459bb, inset 0 0 0 5px var(--cream), 0 2px 0 #143a80; }
  #panel .how { background: rgba(15,9,5,.38); border-radius: 10px; padding: 11px 14px 11px 12px; gap: 7px; } #panel .how li { color: #ecdcc2; padding-left: 24px; } #panel .how li::before { background: #ffcf4a; border-radius: 2px; transform: rotate(45deg); width: 10px; height: 10px; top: .42em; } #panel .how b { color: #fff; }
  #panel details { border-top: 2px dashed rgba(249,241,220,.22); padding-top: 12px; } #panel summary { color: #ffcf4a; font-weight: 800; } #panel .foot { color: #c7ae8d; }
  #panel input[type=range] { accent-color: #ffcf4a; } #panel input[type=number], #panel .row input[type=text] { background: #1b110a; border: 2px solid #7a5434; color: #fff; }
  #panel button.small { background: #f4ead2; color: var(--ink); border: 0; border-radius: 7px; box-shadow: 0 3px 0 #a08a66; font-weight: 800; } #panel button.small:hover { background: #fff; } #panel button.small:active { transform: translateY(2px); box-shadow: 0 1px 0 #a08a66; } #panel button.small[disabled] { opacity: .5; }
  #panel .seat { grid-template-columns: 34px 1fr auto; background: rgba(15,9,5,.42); border: 2px solid transparent; padding: 2px 10px 2px 5px; } #panel .seats { gap: 4px; margin-bottom: 10px; } #panel .seat .dot { width: 34px; height: 34px; border-radius: 8px; background-image: var(--face) !important; background-size: contain !important; } #panel .seat.me { border-color: #ffcf4a; } #panel .seat.bot .who { color: #e2ccac; } #panel .seat .where { color: #cdb493; } #panel .seat.bot .dot { filter: saturate(.75); }
  #panel .lab { color: #ffcf4a; }
  #results { padding: 0 18px 18px; width: min(500px, 94vw); }
  #results h2 { margin: 14px 0 12px; padding: 13px 16px 12px; text-align: center; font: 900 27px/1.05 ${FONT}; text-transform: uppercase; color: var(--cream); text-shadow: 0 2px 0 rgba(0,0,0,.28); background: linear-gradient(180deg, #247a55, #155239); border-radius: 12px; box-shadow: inset 0 0 0 3px #155239, inset 0 0 0 6px var(--cream), 0 5px 0 rgba(0,0,0,.35); }
  #results .r { position: relative; grid-template-columns: 40px 52px 1fr auto; column-gap: 8px; align-items: center; border: 0; margin: 0 0 7px; padding: 5px 34px 5px 12px; min-height: 46px; box-sizing: border-box; background: var(--seat, #8a6a48); color: var(--ink); clip-path: polygon(0 0, calc(100% - 20px) 0, 100% 50%, calc(100% - 20px) 100%, 0 100%); border-radius: 5px 0 0 5px; animation: xr-in .3s both cubic-bezier(.2,1.5,.4,1); }
  #results .r:nth-of-type(2), #results .r + .r { margin-right: 18px; } #results .r + .r + .r { margin-right: 40px; } #results .r + .r + .r + .r { margin-right: 62px; } #results .r + .r { animation-delay: .07s; } #results .r + .r + .r { animation-delay: .14s; } #results .r + .r + .r + .r { animation-delay: .2s; }
  #results .pl { font: 900 19px/1 ${FONT}; color: var(--ink); } #results .r::before { content: ""; width: 54px; height: 54px; margin: -6px 0; background: var(--face) center / contain no-repeat; grid-row: 1 / 3; grid-column: 2; }
  #results .pl { grid-column: 1; grid-row: 1 / 3; } #results .nm { grid-column: 3; grid-row: 1; color: var(--ink) !important; font: 900 19px/1.1 ${FONT}; } #results .how { grid-column: 3; grid-row: 2; margin: 0; color: rgba(23,17,13,.78); font-weight: 700; } #results .pts { grid-column: 4; grid-row: 1 / 3; color: var(--ink); font: 900 31px/1 ${FONT}; }
  #results .tally { text-align: center; color: #e2ccac; } #results .tally b { filter: brightness(1.35) saturate(.85); } #results .said { text-align: center; margin: 2px 0 10px; color: #ffe9b8; font: italic 700 16px/1.35 "Trebuchet MS", system-ui, sans-serif; } #results .gl { color: #c7ae8d; margin-top: 9px; } #results .wait { color: #ffe9b8; } #results .sm { color: #e2ccac; }
  .pick { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin: 10px 0 14px; }
  .pick .game { position: relative; min-height: 62px; padding: 9px 10px 9px 62px; text-align: left; color: #17110d; background: linear-gradient(180deg, #fbf4e2, #e9dcc0); border: 0; border-radius: 9px; box-shadow: inset 0 0 0 3px #e9dcc0, inset 0 0 0 5px rgba(23,17,13,.55), 0 4px 0 #8f7a58; cursor: pointer; font: 700 12px/1.25 "Trebuchet MS", system-ui, sans-serif; }
  .pick .game::before { content: ""; position: absolute; left: 9px; top: 50%; width: 46px; height: 46px; margin-top: -23px; background: var(--pic0) center / contain no-repeat; } .pick .game:nth-child(2)::before { background-image: var(--pic1); }
  .pick .game b { display: block; color: #17110d; font: 900 16px/1.15 ${FONT}; margin-bottom: 2px; } .pick .game small { font-size: 12px; color: rgba(23,17,13,.78); }
  .pick .game.on { background: linear-gradient(180deg, #ffd95e, #f5bd2c); box-shadow: inset 0 0 0 3px #f5bd2c, inset 0 0 0 5px #17110d, 0 4px 0 #9a6d10; } .pick .game:not([disabled]):active { transform: translateY(3px); } .pick .game:focus-visible { outline: 3px solid #fff; outline-offset: 2px; } .pick .game[disabled] { opacity: 1; filter: saturate(.55) brightness(.86); cursor: default; } .pick .game.on[disabled] { filter: none; }
  #results .said { margin: 2px 0 8px; padding: 0; list-style: none; font: italic 700 15px/1.3 "Trebuchet MS", system-ui, sans-serif; } #results .said li { padding: 1px 0; }
  #results .again { margin: 6px 0 0; text-align: center; color: #a6ec90; font-weight: 800; font-size: 14px; min-height: 18px; }
  #banner { font: 900 28px/1.15 ${FONT}; text-transform: uppercase; color: #f9f1dc; text-shadow: 0 2px 0 rgba(0,0,0,.28); background: linear-gradient(180deg, #247a55, #155239); border: 0; border-radius: 12px; padding: 16px 28px 14px; box-shadow: inset 0 0 0 3px #155239, inset 0 0 0 6px #f9f1dc, 0 10px 26px rgba(0,0,0,.45); }
  #banner small { font: 800 14px/1.3 "Trebuchet MS", system-ui, sans-serif; text-transform: none; color: #ffe9b8; }
  #grab { font: 900 30px/1.2 ${FONT}; color: #17110d; text-shadow: none; background: linear-gradient(180deg, #ffa23d, #ee861c); border: 0; box-shadow: inset 0 0 0 3px #ee861c, inset 0 0 0 6px #17110d, 0 12px 30px rgba(0,0,0,.5); } #grab small { color: #3a2208; }
  #toast { font: 800 16px "Trebuchet MS", system-ui, sans-serif; color: #17110d; background: #f4ead2; border: 0; box-shadow: inset 0 0 0 2px #f4ead2, inset 0 0 0 4px #17110d, 0 8px 22px rgba(0,0,0,.45); }
  #results { max-height: 96vh; overflow: auto; box-sizing: border-box; }
  @media (max-height: 820px) { #results .r { min-height: 40px; margin-bottom: 5px; padding-top: 2px; padding-bottom: 2px; } #results h2 { margin: 10px 0 8px; padding: 9px 16px 8px; font-size: 22px; } #results .pick .game { min-height: 50px; padding: 6px 10px 6px 60px; text-align: left; } #results .r::before { height: 46px; margin: -4px 0; } #results .next { padding: 12px; margin-top: 8px; } }
  @media (max-height: 700px) { #results .nm { grid-row: 1 / 3; } }
  /* a low window: the whole lobby down to Start fits (measured at 660 high) */
  @media (max-height: 790px) { #panel:has(.seats) { padding: 12px 20px 10px; } #panel:has(.seats) h1 { font-size: 24px; padding: 9px 14px 8px; } #panel:has(.seats) .sub, #panel:has(.seats) .pick small { display: none; } #panel:has(.seats) .row { margin: 2px 0 5px; } #panel:has(.seats) .row input[type=text] { padding: 6px 10px; } #panel:has(.seats) .seat .dot { width: 28px; height: 28px; } #panel:has(.seats) .seat { grid-template-columns: 28px 1fr auto; } #panel:has(.seats) .seats { margin-bottom: 6px; } #panel:has(.seats) .pick { margin: 6px 0 10px; } #panel:has(.seats) .pick .game { min-height: 46px; padding-top: 6px; padding-bottom: 6px; } #panel:has(.seats) .pick .game b { line-height: 32px; } #panel:has(.seats) .wait { margin: 0 0 8px; font-size: 13px; } #panel:has(.seats) .go { padding: 13px; margin: 0 0 14px; } }
  @keyframes xr-in { from { transform: translateX(-46px) rotate(-2deg); } } @media (prefers-reduced-motion: reduce) { #results .r { animation: none; } } @media (max-width: 560px) { #panel .cast { grid-template-columns: 1fr 1fr; } #panel h1 { font-size: 30px; } }
`;

// puts the style on the page after everybody else's, and keeps the faces beside the names as the pages are rebuilt
let ON = null;
export function dressPage() {
  if (ON || typeof document === 'undefined' || !document.body || typeof MutationObserver === 'undefined') return; const st = document.createElement('style'); st.id = 'crossroads-ui'; st.textContent = CSS; document.head.appendChild(st);
  document.documentElement.style.setProperty('--pic0', `url(${gamePic(0)})`); document.documentElement.style.setProperty('--pic1', `url(${gamePic(1)})`);
  const set = (el, k, v) => { if (el.style.getPropertyValue(k) !== v) el.style.setProperty(k, v); };
  const pass = () => {
    if (document.head.lastElementChild !== st) document.head.appendChild(st); // (a page's own style that came later goes under this one)
    for (const e of document.querySelectorAll('#panel .cast span')) { const w = whoOf(e.style.background || e.style.backgroundColor); if (w) set(e, '--face', `url(${faceUrl(w)})`); }
    for (const e of document.querySelectorAll('#panel .seat .dot')) { const w = whoOf(e.style.backgroundColor || e.style.background); if (w) set(e, '--face', `url(${faceUrl(w)})`); }
    const rows = [...document.querySelectorAll('#results .r')]; rows.forEach((e, i) => { const n = e.querySelector('.nm'), w = n && whoOf(n.style.color); if (w) { set(e, '--seat', n.style.color); set(e, '--face', `url(${faceUrl(w, i === 0 ? 'win' : i === rows.length - 1 ? 'lose' : 'plain', i === 0)})`); } });
  };
  let queued = false; const mo = new MutationObserver(() => { if (queued) return; queued = true; Promise.resolve().then(() => { queued = false; pass(); }); }); mo.observe(document.body, { childList: true, subtree: true }); pass();
  ON = { stop() { mo.disconnect(); st.remove(); for (const v of ['--pic0', '--pic1']) document.documentElement.style.removeProperty(v); ON = null; } };
}
export const undressPage = () => { if (ON) ON.stop(); };
