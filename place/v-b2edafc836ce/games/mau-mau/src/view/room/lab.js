// THE ROOM LAB (the room round, 20 Dec): a small panel in the room that lists every slot with its versions A, B and C (and the foundation's
// placeholder, P) and flips a slot live while he sits at the table: a click, and the piece is replaced in place. His picks are one line he can copy
// (`shell:b wallunit:a ...`) or paste back, and the buttons "look" turn the view to each wall so the sofa, the window and the door can be judged too.
//
//   createLab({ view, onFlip, onLook }) -> { el, show(on), toggle(), sync() }    (the page puts `el` in the document; place.js is the room's face)
//
// A letter that has not landed (that folder is not there, or has no such slot) is a greyed "-": the slot shows "placeholder" until it does.
// Opened by the small SOBA tab in the corner, by the backquote key (`), or at once by ?roomlab. Clicks on it never reach the game.

import { LETTERS, PLACEHOLDER, FACINGS, WALLS, SLOTS, picksLine, parsePicks } from './slots.js';

const CSS = `
#roomLab { position: fixed; right: 8px; top: 8px; z-index: 36; font: 600 12px/1.25 system-ui, sans-serif; color: #f1e8d4; pointer-events: auto; user-select: none; }
#roomLab .tab { display: block; margin-left: auto; padding: 4px 10px; background: rgba(40,22,10,.82); border: 2px solid #b9884a; border-radius: 8px; cursor: pointer; color: #f6dca8; letter-spacing: .06em; }
#roomLab .tab:hover { background: rgba(70,40,18,.92); }
#roomLab .box { margin-top: 6px; width: 300px; max-height: calc(100vh - 60px); overflow: auto; padding: 8px 10px 10px; background: rgba(28,16,8,.94); border: 2px solid #b9884a; border-radius: 10px; box-shadow: 0 6px 20px rgba(0,0,0,.5); }
#roomLab .box.off { display: none; }
#roomLab h4 { margin: 8px 0 4px; font-size: 11px; letter-spacing: .1em; color: #e0b070; text-transform: uppercase; }
#roomLab .row { display: flex; align-items: center; gap: 4px; margin: 2px 0; }
#roomLab .row .n { flex: 1 1 auto; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
#roomLab .row .n small { color: #b8a27c; font-weight: 500; }
#roomLab .row .n small.warn { color: #ff9a7a; }
#roomLab button { font: inherit; min-width: 28px; padding: 2px 6px; background: #3a2412; color: #f1e8d4; border: 1px solid #7a5530; border-radius: 5px; cursor: pointer; }
#roomLab button:hover:not(:disabled) { background: #5a3a1e; }
#roomLab button.on { background: #d89b3c; color: #1c1008; border-color: #ffd58a; }
#roomLab button:disabled { opacity: .35; cursor: default; }
#roomLab .looks { display: flex; gap: 4px; }
#roomLab input { width: 100%; box-sizing: border-box; font: 500 11px ui-monospace, monospace; padding: 3px 5px; background: #1a0f06; color: #f1e8d4; border: 1px solid #7a5530; border-radius: 4px; }
#roomLab .hint { color: #b8a27c; font-weight: 500; font-size: 11px; margin: 4px 0; }
`;

export function createLab({ view, onFlip, onLook, startOpen = false }) {
  const el = document.createElement('div'); el.id = 'roomLab';
  const style = document.createElement('style'); style.textContent = CSS; el.append(style);
  const tab = document.createElement('button'); tab.className = 'tab'; tab.textContent = 'SOBA lab'; tab.title = 'The room\'s pieces: A, B, C (key: `)';
  const box = document.createElement('div'); box.className = 'box off'; el.append(tab, box);
  for (const t of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'dblclick', 'contextmenu', 'wheel', 'keydown', 'keyup']) el.addEventListener(t, (e) => e.stopPropagation());
  let open = false;
  const face = () => view.place && view.place.id === 'soba' ? view.place : null;
  const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  // the in-game cost readout (his PC is the measure, not the workspace's software renderer): the page's frame time and the room's own update
  const rd = mk('div', 'hint', 'frame: ...'); let acc = 0, cnt = 0, lastT = 0, raf = 0;
  function meter(t) {
    raf = 0; if (!open) return;
    if (lastT) { acc += t - lastT; cnt++; } lastT = t;
    if (acc >= 500) { const f = face(), ms = acc / cnt; rd.textContent = 'frame ' + ms.toFixed(1) + ' ms (' + Math.round(1000 / ms) + ' fps) · the room\'s update ' + (f && f.cost ? f.cost().toFixed(2) : '?') + ' ms'; acc = 0; cnt = 0; }
    raf = requestAnimationFrame(meter);
  }
  function fill() {
    box.innerHTML = '';
    const f = face(); if (!f) return;
    box.append(rd);
    box.append(mk('h4', '', 'Look at'));
    const looks = mk('div', 'looks');
    for (const w of ['real', ...FACINGS]) { const b = mk('button', f.facing() === w ? 'on' : '', w === 'real' ? 'my seat' : WALLS[w].name); b.title = w === 'real' ? 'The real room: the wall across from your own seat' : 'Turn the view to the ' + WALLS[w].name + ' wall'; b.onclick = () => { f.setFacing(w); if (onLook) onLook(w); fill(); }; looks.append(b); }
    box.append(looks);
    box.append(mk('h4', '', 'Pieces (click a letter)'));
    for (const s of SLOTS) {
      const row = mk('div', 'row'), cur = f.current(s.name), info = f.info(s.name), av = f.available(s.name);
      const nm = mk('span', 'n', s.label + ' '); const sm = mk('small', info && info.warn && info.warn.length ? 'warn' : '', info ? (info.warn && info.warn.length ? info.warn.join(', ') : (s.kind === 'mood' ? '' : info.tris + ' tris')) : ''); nm.append(sm); row.append(nm);
      for (const l of [PLACEHOLDER, ...LETTERS]) {
        const has = av.includes(l), b = mk('button', cur === l ? 'on' : '', l === PLACEHOLDER ? 'p' : l.toUpperCase());
        b.disabled = !has; b.title = l === PLACEHOLDER ? 'the foundation\'s placeholder' : has ? 'version ' + l.toUpperCase() : 'version ' + l.toUpperCase() + ' has not landed';
        b.onclick = () => { if (f.flip(s.name, l)) { if (onFlip) onFlip(s.name, l); fill(); } };
        row.append(b);
      }
      box.append(row);
    }
    // the free things (the walls round): each builder's two, outside the A/B/C picker; on or off (all start on)
    if (f.frees) {
      box.append(mk('h4', '', 'Free things (on / off)'));
      for (const x of f.frees()) {
        const row = mk('div', 'row'), nm = mk('span', 'n', x.key.replace('free:', '').toUpperCase() + ' ' + (x.has ? x.name : '') + ' ');
        const sm = mk('small', x.info && x.info.warn && x.info.warn.length ? 'warn' : '', !x.has ? 'not landed' : x.info && x.info.warn && x.info.warn.length ? x.info.warn.join(', ') : (x.info ? x.info.tris + ' tris' : '') + (x.where === 'emptiest' || x.where === 'forced' ? ' · moved' : x.where === 'slid' ? ' · slid' : ''));
        nm.append(sm); nm.title = x.spot ? JSON.stringify(x.spot) + (x.where ? ' (' + x.where + ')' : '') : ''; row.append(nm);
        const b = mk('button', x.on && x.has ? 'on' : '', x.on ? 'on' : 'off'); b.disabled = !x.has; b.onclick = () => { f.setFree(x.key, !x.on); if (onFlip) onFlip(x.key, x.on ? 'off' : 'on'); fill(); };
        row.append(b); box.append(row);
      }
    }
    box.append(mk('h4', '', 'My picks'));
    const line = mk('input'); line.type = 'text'; line.value = picksLine(f.picks()); line.readOnly = true; line.onfocus = () => line.select();
    const copy = mk('button', '', 'copy'); copy.onclick = () => { line.select(); try { navigator.clipboard.writeText(line.value); } catch { document.execCommand && document.execCommand('copy'); } copy.textContent = 'copied'; setTimeout(() => { copy.textContent = 'copy'; }, 900); };
    const r1 = mk('div', 'row'); r1.append(line, copy); box.append(r1);
    const paste = mk('input'); paste.type = 'text'; paste.placeholder = 'paste a line: shell:b wallunit:a ...'; paste.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') { f.setPicks(parsePicks(paste.value)); if (onFlip) onFlip('*', ''); fill(); } };
    box.append(paste, mk('div', 'hint', 'Online, the host\'s picks show on every screen. The ` key opens and closes this.'));
  }
  const api = {
    el,
    show(on) { open = on == null ? !open : !!on; box.classList.toggle('off', !open); if (open) { fill(); lastT = 0; acc = 0; cnt = 0; if (!raf) raf = requestAnimationFrame(meter); } },
    toggle() { api.show(!open); },
    sync() { const f = face(); el.style.display = f ? '' : 'none'; if (f && open) fill(); },
    fill,
  };
  tab.onclick = () => api.toggle();
  window.addEventListener('keydown', (e) => { if (e.code === 'Backquote' && !(e.target && e.target.tagName === 'INPUT') && face()) { e.preventDefault(); api.toggle(); } });
  if (startOpen) api.show(true);
  return api;
}
