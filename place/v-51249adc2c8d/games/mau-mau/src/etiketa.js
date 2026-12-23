// THE LOOK OF EVERYTHING FLAT (the looks round, 22 Dec, the screen part): old matchbox labels. Cream card, three inks (red, blue, mustard) and
// black-brown, a printed inner line, corners bitten out, a cardboard edge under it; the game's own lettering (lettering.js). One place for the inks
// and the label's frame: the DOM takes them as CSS variables (installEtiketa: --lb-<ink> is a border-image, class .lb wears it), the canvases
// (bubbles, name tags, the phone) call labelPath. Nothing here runs per frame. Pure until called (Node imports it).
export const INK = { paper: '#f9eed5', shade: '#e8d5a8', edge: '#c7a866', ink: '#21130c', red: '#cf2a1c', deep: '#8c150f', blue: '#234c94', navy: '#152a5a', must: '#f5b52a', gold: '#c67d0c', green: '#2f7d3f', wood: '#e6c58c' };

// a label's outline: a box whose corners are bitten out by a circle of r (moves and arcs for a canvas or an SVG path)
export function labelPath(x, X, Y, w, h, r) {
  x.beginPath(); x.moveTo(X + r, Y); x.lineTo(X + w - r, Y); x.arc(X + w, Y, r, Math.PI, Math.PI / 2, true); x.lineTo(X + w, Y + h - r); x.arc(X + w, Y + h, r, -Math.PI / 2, -Math.PI, true);
  x.lineTo(X + r, Y + h); x.arc(X, Y + h, r, 0, -Math.PI / 2, true); x.lineTo(X, Y + r); x.arc(X, Y, r, Math.PI / 2, 0, true); x.closePath();
}
const svgPath = (X, Y, w, h, r) => `M${X + r} ${Y}H${X + w - r}A${r} ${r} 0 0 0 ${X + w} ${Y + r}V${Y + h - r}A${r} ${r} 0 0 0 ${X + w - r} ${Y + h}H${X + r}A${r} ${r} 0 0 0 ${X} ${Y + h - r}V${Y + r}A${r} ${r} 0 0 0 ${X + r} ${Y}Z`;
const uri = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
// the frame as a border-image: 120 x 120, cut at 40; the cardboard edge and the shadow are the bottom slice's
function frame({ fill, line, edge, out = INK.ink, w = 3.4 }) {
  return uri(`<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120"><path d="${svgPath(3, 10, 114, 108, 15)}" fill="#000" fill-opacity=".38"/><path d="${svgPath(3, 8, 114, 104, 15)}" fill="${edge}" stroke="${out}" stroke-width="5" stroke-linejoin="round"/><path d="${svgPath(3, 3, 114, 102, 15)}" fill="${fill}" stroke="${out}" stroke-width="5" stroke-linejoin="round"/><path d="${svgPath(10.5, 10.5, 99, 87, 15)}" fill="none" stroke="${line}" stroke-width="${w}"/></svg>`);
}
export const FRAMES = {
  paper: { fill: INK.paper, line: INK.red, edge: INK.edge }, red: { fill: INK.red, line: '#ffdf9a', edge: INK.deep }, blue: { fill: INK.blue, line: '#f3dfae', edge: INK.navy },
  must: { fill: INK.must, line: INK.deep, edge: INK.gold }, night: { fill: '#1b2440', line: '#d99a2b', edge: '#0c1226' }, grey: { fill: '#d9ceb6', line: '#a89a7c', edge: '#a3946f' },
};
// a sunburst in two inks (the label's middle), as a background
const burst = (a, b, n = 18) => { let d = ''; for (let i = 0; i < n; i++) { const p = (k) => { const t = k / n * Math.PI * 2; return `${(50 + 90 * Math.cos(t)).toFixed(2)} ${(50 + 90 * Math.sin(t)).toFixed(2)}`; }; d += `M50 50L${p(i)}L${p(i + 0.5)}Z`; } return uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice"><rect width="100" height="100" fill="${a}"/><path d="${d}" fill="${b}"/></svg>`); };
// the grain of cheap print: a sparse dot screen that repeats
const dots = (c, o) => uri(`<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"><circle cx="2" cy="2" r="1" fill="${c}" fill-opacity="${o}"/><circle cx="6" cy="6" r="1" fill="${c}" fill-opacity="${o}"/></svg>`);
// a flame, drawn once; the match (.match) is a bar whose stick is the time left
const FLAME = uri('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 34"><path d="M12 1C14 9 22 13 22 22a10 11 0 0 1-20 0C2 16 7 14 8 9c2 2 3 3 3 5 2-3 2-8 1-13z" fill="#ff6a1c" stroke="#7a1408" stroke-width="1.6"/><path d="M12 15c1 4 5 5 5 9a5 6 0 0 1-10 0c0-3 3-4 5-9z" fill="#ffd84a"/><path d="M12 22c1 2 2 2.6 2 4.400a2 2.500 0 0 1-4 0c0-1.800 1-2.400 2-4.400z" fill="#fff6d0"/></svg>');

export const SOUND_ICON = (muted) => `<svg viewBox="0 0 26 24" aria-hidden="true"><path d="M2 8.500h5L13.500 3v18L7 15.500H2z" fill="currentColor"/>${muted ? '<path d="M17 8.500l7 7M24 8.500l-7 7" stroke="#cf2a1c" stroke-width="3" stroke-linecap="round"/>' : '<path d="M17 8c2 2.500 2 5.500 0 8M20.500 5c3.500 4.500 3.500 9.500 0 14" stroke="currentColor" stroke-width="2.600" fill="none" stroke-linecap="round"/>'}</svg>`;

const CSS = `
.lb { box-sizing: border-box; border: 1px solid transparent; border-image: var(--lb, var(--lb-paper)) 40 fill / var(--bw, .85em) stretch; background: none; color: var(--lbc, var(--ink)); }
.lb.red, .lb.on-red { --lb: var(--lb-red); --lbc: #fff6df; } .lb.blue { --lb: var(--lb-blue); --lbc: #fff6df; } .lb.must { --lb: var(--lb-must); } .lb.night { --lb: var(--lb-night); --lbc: #f9eed5; }
kbd { display: inline-flex; align-items: center; justify-content: center; box-sizing: border-box; min-width: 1.45em; height: 1.4em; padding: .06em .34em 0; border-radius: .26em; background: #fffaf0; color: ${INK.ink}; border: .09em solid ${INK.ink}; font: 900 .82em/1 var(--font); letter-spacing: .03em; box-shadow: 0 .13em 0 ${INK.ink}; flex: none; }
/* the clock is a match: the wood that is left, its flame where it burns, the burnt part black */
.match { position: relative; box-sizing: border-box; height: .52em; border-radius: .1em; background: linear-gradient(180deg, #4a3a30, #17100c); border: .1em solid ${INK.ink}; overflow: visible; }
.match i { position: relative; display: block; height: 100%; width: 0; background: linear-gradient(180deg, #fbe4b4, #dcb674); }
.match i::after { content: ''; position: absolute; right: -.55em; bottom: -.12em; width: 1.05em; height: 1.5em; background: var(--flame) center bottom / contain no-repeat; transform-origin: 50% 90%; animation: flick .34s steps(3) infinite; }
@keyframes flick { 0% { transform: scale(1, 1) rotate(-4deg); } 50% { transform: scale(.9, 1.12) rotate(5deg); } 100% { transform: scale(1.06, .94) rotate(-2deg); } }
/* a slider is a match too: the stick, and its red head to drag */
input[type=range].mt, #menuPanel input[type=range], #soundPop input[type=range] { appearance: none; -webkit-appearance: none; height: 1.5em; background: none; cursor: pointer; margin: 0; }
#menuPanel input[type=range]::-webkit-slider-runnable-track, #soundPop input[type=range]::-webkit-slider-runnable-track { height: .46em; border-radius: .1em; border: .09em solid ${INK.ink}; background: linear-gradient(180deg, #fbe4b4, #d6ae6a); }
#menuPanel input[type=range]::-moz-range-track, #soundPop input[type=range]::-moz-range-track { height: .46em; border-radius: .1em; border: .09em solid ${INK.ink}; background: linear-gradient(180deg, #fbe4b4, #d6ae6a); }
#menuPanel input[type=range]::-webkit-slider-thumb, #soundPop input[type=range]::-webkit-slider-thumb { -webkit-appearance: none; width: 1.25em; height: .95em; margin-top: -.33em; border-radius: 50%; border: .09em solid ${INK.ink}; background: radial-gradient(circle at 35% 30%, #ff7a5c, ${INK.red} 55%, ${INK.deep}); }
#menuPanel input[type=range]::-moz-range-thumb, #soundPop input[type=range]::-moz-range-thumb { width: 1.25em; height: .95em; border-radius: 50%; border: .09em solid ${INK.ink}; background: radial-gradient(circle at 35% 30%, #ff7a5c, ${INK.red} 55%, ${INK.deep}); }
@media (prefers-reduced-motion: reduce) { .match i::after { animation: none; } }
`;
export function installEtiketa() {
  if (typeof document === 'undefined' || document.getElementById('mm-etiketa-css')) return;
  const r = document.documentElement.style;
  for (const k in FRAMES) r.setProperty('--lb-' + k, frame(FRAMES[k]));
  for (const k in INK) r.setProperty('--' + (k === 'ink' ? 'ink' : 'c-' + k), INK[k]);
  r.setProperty('--burst-red', burst(INK.red, '#b51f14')); r.setProperty('--burst-must', burst('#f7bd38', '#f0a51c')); r.setProperty('--burst-paper', burst('#fbf1da', '#f3e2bb'));
  r.setProperty('--dots', dots(INK.deep, 0.1)); r.setProperty('--flame', FLAME);
  r.setProperty('--font', '"Etiketa", "Bahnschrift", "Arial Narrow", "Trebuchet MS", system-ui, sans-serif');
  const s = document.createElement('style'); s.id = 'mm-etiketa-css'; s.textContent = CSS; document.head.prepend(s);
}
