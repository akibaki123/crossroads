// What a flight puts on his screen: the number and his one or two bets with the key that takes each (F, G), small in the corner, while he is anywhere but at the stand and his money flies. At the stand all of it is on the counter (desk.js).
const CSS = `#plane-hud { position: fixed; left: 2.2vh; top: 8.2vh; pointer-events: none; font: 900 max(14px, 1.9vh) "Trebuchet MS", system-ui, sans-serif; color: #fff3d6; text-shadow: 0 2px 5px #000, 0 0 2px #000; opacity: 0; transition: opacity .2s; font-variant-numeric: tabular-nums; }
#plane-hud.on { opacity: 1; } #plane-hud .x { font-size: 2em; line-height: 1.1; } #plane-hud.gone .x { color: #ff5a4a; } #plane-hud .b { display: flex; gap: .5em; align-items: center; margin-top: .25em; } #plane-hud .b.won { color: #8dff9e; } #plane-hud .b.lost { opacity: .5; text-decoration: line-through; }
#plane-hud .b button { pointer-events: auto; font: inherit; border: 0; border-radius: .4em; padding: .22em .6em; background: #ffc35a; color: #1c0f0a; cursor: pointer; text-shadow: none; } #plane-hud small { font-size: .72em; opacity: .85; }
`;
export function createHud(w, on) { // on: { take(i) }
  const style = document.createElement('style'), box = document.createElement('div'); style.textContent = CSS; box.id = 'plane-hud'; document.head.append(style); document.body.append(box); let html = '', cls = '';
  box.addEventListener('pointerdown', (e) => { const b = e.target.closest('button'); if (b) { e.preventDefault(); e.stopPropagation(); on.take(+b.dataset.i); } });
  return {
    // v: null, or { x: '2.35', gone, line, bets: [{ i, n, now, auto, st: 'wait' | 'on' | 'won' | 'lost' }] }
    draw(v) {
      const c = v ? (v.gone ? 'on gone' : 'on') : ''; if (c !== cls) box.className = cls = c; if (!v) return;
      const s = `<div class="x">${v.x}</div>${v.line ? `<small>${v.line}</small>` : ''}${v.bets.map((b) => `<div class="b ${b.st}">${b.st === 'on' ? `<button data-i="${b.i}"><span class="cap">${b.i ? 'G' : 'F'}</span> ${b.now}</button>` : b.st === 'won' ? `+${b.now}` : b.n}<small>${b.st === 'won' ? '×' + b.at  : ''}</small></div>`).join('')}`;
      if (s !== html) { html = s; box.innerHTML = s; }
    },
    dispose() { style.remove(); box.remove(); },
  };
}
