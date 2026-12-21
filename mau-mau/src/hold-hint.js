// THE HINT BY HIS HAND (the glass fix, 20 Dec; his 20:11 "left click hold you hold. you release the item drops ... have drink on something else
// idk what. a button or right click"). While his left button holds a thing, a small card beside the mouse shows what he can do now, drawn so it
// reads with the on-screen text off: a mouse with its right button lit (hold it: drink or swig; a click: the radio's on/off), a mouse with its left
// button let go (it goes down), a swing arrow (swing and let go: thrown). The words are the game's language. His own screen only: nothing is sent.
// Plain DOM; main.js calls update(view.thingHint(), the mouse's client px) every frame.
import { t as tr } from './i18n.js';

const NS = 'http://www.w3.org/2000/svg';
// a mouse: which button is lit ('L' | 'R'), and whether the lit one is let go (an arrow up) or held
function mouseSvg(lit, letGo, swing) {
  const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 40 32'); s.setAttribute('width', '40'); s.setAttribute('height', '32');
  const add = (tag, a) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); s.appendChild(e); return e; };
  const x0 = swing ? 18 : 10;
  if (swing) add('path', { d: 'M3 26 Q4 8 16 5', fill: 'none', stroke: '#ffd36a', 'stroke-width': 2.6, 'stroke-linecap': 'round' }), add('path', { d: 'M11 3 L17 5 L13 10', fill: 'none', stroke: '#ffd36a', 'stroke-width': 2.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  const body = `M${x0} 12 a9 9 0 0 1 18 0 v8 a9 9 0 0 1 -18 0 z`;
  add('path', { d: body, fill: '#1b2030', stroke: '#e8ecf5', 'stroke-width': 1.8 });
  // the two buttons (the top half, split down the middle)
  const half = (side) => `M${x0 + 9} 3 ${side < 0 ? `a9 9 0 0 0 -9 9 v1 h9 z` : `a9 9 0 0 1 9 9 v1 h-9 z`}`;
  add('path', { d: half(-1), fill: lit === 'L' ? (letGo ? 'none' : '#ffd36a') : 'none', stroke: lit === 'L' ? '#ffd36a' : 'none', 'stroke-width': lit === 'L' && letGo ? 1.6 : 0 });
  add('path', { d: half(1), fill: lit === 'R' ? '#ffd36a' : 'none' });
  add('line', { x1: x0 + 9, y1: 3, x2: x0 + 9, y2: 13, stroke: '#e8ecf5', 'stroke-width': 1.4 });
  add('line', { x1: x0, y1: 13, x2: x0 + 18, y2: 13, stroke: '#e8ecf5', 'stroke-width': 1.4 });
  if (letGo) add('path', { d: `M${x0 + 4.5} 10 v-9 m-3 3 l3 -3 l3 3`, fill: 'none', stroke: '#ffd36a', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }); // (the finger comes up: let go)
  return s;
}

// (the phone round) a key's chip, for the phone's keys while it is up
function keyEl(k) { const e = document.createElement('kbd'); e.textContent = k; e.style.cssText = 'display:inline-block;min-width:28px;text-align:center;padding:1px 4px;border:1.5px solid #e8ecf5;border-radius:4px;font:700 11px system-ui,sans-serif;color:#e8ecf5;box-sizing:border-box'; return e; }
export function createHoldHint(parent) {
  const box = document.createElement('div'); box.id = 'holdHint'; box.className = 'off';
  box.style.cssText = 'position:fixed;left:0;top:0;pointer-events:none;z-index:30;display:flex;flex-direction:column;gap:2px;padding:4px 8px 4px 4px;border-radius:8px;background:rgba(12,15,24,0.72);font:600 13px/1.1 system-ui,sans-serif;color:#e8ecf5;letter-spacing:0.02em;white-space:nowrap;transition:opacity .12s;';
  parent.appendChild(box);
  let key = '';
  const row = (svg, text, on) => { const r = document.createElement('div'); r.className = 'hh-row' + (on ? ' on' : ''); r.style.cssText = `display:flex;align-items:center;gap:6px;${on ? 'color:#ffd36a;' : ''}`; const sp = document.createElement('span'); sp.textContent = text; r.append(svg, sp); return r; };
  // (the table-life round) the rows come from the mouse map (src/mouse-map.js, through view.thingHint): its button lit ('L' | 'R'), let go
  // (release, swing) or held, and a swing arrow; the words are tr()'d here (the Serbian: piješ, gutaš, uklj / isklj, vrtiš, pališ, baci novčić,
  // spusti, baci)
  const LIT = { left: 'L', right: 'R', middle: 'R' };
  function build(h) {
    box.textContent = '';
    const rows = h.rows || [...(h.kind === 'radio' ? [{ button: 'right', how: 'click', word: 'uklj / isklj' }] : h.drink ? [{ button: 'right', how: 'hold', word: h.kind === 'beer' ? 'gutaš' : 'piješ', on: h.drinking }] : []), { button: 'left', how: 'release', word: 'spusti' }, { button: 'left', how: 'swing', word: 'baci' }];
    for (const r of rows) box.appendChild(row(r.key ? keyEl(r.key) : mouseSvg(LIT[r.button] || 'L', r.how === 'release' || r.how === 'swing', r.how === 'swing'), tr(r.word), !!r.on));
  }
  return {
    el: box,
    // h: view.thingHint() (null: nothing in his hand), x, y: the mouse in client px
    update(h, x, y) {
      if (!h || x == null) { if (!box.classList.contains('off')) { box.classList.add('off'); box.style.opacity = '0'; } key = ''; return; }
      const k = [h.kind, h.drink, h.drinking, h.pour, h.pouring, h.toast, h.raising, tr('baci'), JSON.stringify(h.rows || null)].join('|'); if (k !== key) { key = k; build(h); }
      box.classList.remove('off'); box.style.opacity = '1';
      const W = window.innerWidth, H = window.innerHeight, w = box.offsetWidth || 120, hh = box.offsetHeight || 100;
      let px = x + 34, py = y + 8; if (px + w > W - 4) px = x - 34 - w; if (py + hh > H - 4) py = H - 4 - hh;   // (beside the hand, never under it, inside the screen)
      box.style.transform = `translate(${Math.round(px)}px, ${Math.round(py)}px)`;
    },
  };
}
