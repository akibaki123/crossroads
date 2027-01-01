// KO JE TU: the list held on Tab, on Mau Mau's own page (in the house the house has its own). Who sits at the table, how far each one is, on which version of the game, and how this page is connected; C copies it all as plain words.
// A short press of Tab stays what it was, the "?".
export const BUILD = (() => { const m = typeof document === 'undefined' ? null : document.querySelector('meta[name=build]'); return m ? m.content : ''; })();   // (when this version was made: scripts/public-bundle-mau-mau.mjs)
const HOLD = 200, CSS = `#whoHere{position:fixed;left:50%;top:11vh;transform:translateX(-50%);z-index:60;pointer-events:none;min-width:min(30em,92vw);padding:.9em 1.2em 1em;box-sizing:border-box;background:#fff6df;color:#21130c;border:.16em solid #21130c;border-radius:.5em;box-shadow:0 .5em 2em #000a;font:700 clamp(13px,1.9vh,26px)/1.35 var(--font,system-ui)}
#whoHere h2{margin:0 0 .5em;font-size:1.25em;letter-spacing:.04em}#whoHere .r{display:flex;align-items:center;gap:.6em;padding:.16em 0}#whoHere .r i{width:.7em;height:.7em;border-radius:50%;border:.12em solid #21130c;flex:none}#whoHere .n{flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#whoHere .s{opacity:.75}#whoHere .old{color:#b3261a;opacity:1}#whoHere p{margin:.7em 0 0;padding-top:.6em;border-top:.1em solid #21130c55;font-weight:600}`;
export function createWhoHere({ tr, info, online, help }) {
  let box = null, timer = 0, down = false, live = 0, said = 0; const open = () => !!box;
  const stamp = (b) => b || '?';
  function lines(I) { // the same words on the screen and in the copy
    const L = I.people.map((p) => ({ ...p, name: p.name + (p.seat === I.me ? ` (${tr('TI')})` : ''), say: [p.word || (p.seat === 0 ? tr('domaćin') : p.ms > 0 ? p.ms + ' ms' : ''), p.b && p.b !== BUILD ? tr('druga verzija: {v}', { v: p.b }) : ''].filter(Boolean).join(' · '), old: !!p.b && p.b !== BUILD })), foot = [];
    if (I.door) foot.push(tr('Povezan, još bira lik: {n}', { n: I.door })); if (!L.length) foot.push(I.error ? tr('Sto se nije otvorio') : I.back ? tr('Pukla je veza') : I.host ? tr('Još niko nije za stolom') : I.in ? tr('Povezan si, izaberi lik') : tr('Povezujem se…'));
    foot.push(I.line ? (I.line.up ? tr('Preko našeg servera') + (I.line.ping != null ? ` · ${tr('do servera {n} ms', { n: I.line.ping })}` : '') : tr('Server trenutno ne odgovara')) : tr('Stari način, bez našeg servera'));
    foot.push(tr('Verzija: {v}', { v: stamp(BUILD) })); return { L, foot };
  }
  function draw() {
    if (!box) return; const { L, foot } = lines(info()); box.textContent = ''; const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
    box.append(el('h2', '', tr('KO JE TU'))); for (const p of L) { const r = el('div', 'r'), d = el('i'); d.style.background = p.color; r.append(d, el('span', 'n', p.name), el('span', 's' + (p.old ? ' old' : ''), p.say)); box.append(r); }
    const f = el('p'); for (const x of foot) f.append(el('div', '', x)); f.append(el('div', 's', Date.now() - said < 2500 ? tr('Kopirano') : tr('C kopira sve ovo'))); box.append(f);
  }
  function show() { if (box) return; if (!document.getElementById('whoHereCss')) { const s = document.createElement('style'); s.id = 'whoHereCss'; s.textContent = CSS; document.head.append(s); } box = document.createElement('div'); box.id = 'whoHere'; document.body.append(box); draw(); live = setInterval(draw, 400); }
  function hide() { clearTimeout(timer); timer = 0; clearInterval(live); if (box) box.remove(); box = null; }
  const text = () => { const I = info(), { L, foot } = lines(I); return ['Mau Mau', ...L.map((p) => `${p.name}: ${p.say || '-'}`), ...foot, `table ${I.table || '-'}, ${I.host ? 'host' : 'friend'}, ping ${I.ping == null ? '-' : I.ping + ' ms'}, lost ${I.line ? I.line.cuts : '-'} times${I.error ? ', error ' + I.error : ''}`].join('\n'); };
  window.addEventListener('keydown', (e) => {
    if (open() && e.code === 'KeyC' && !e.ctrlKey && !e.metaKey) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) navigator.clipboard.writeText(text()).then(() => { said = Date.now(); draw(); }, () => {}); return; }
    if (e.code !== 'Tab' || e.altKey || e.ctrlKey || e.metaKey || !online()) return; if (down) { e.preventDefault(); return; } down = true; clearTimeout(timer); timer = setTimeout(show, HOLD);   // (held: the next Tabs the keyboard sends don't walk through the menu's buttons)
  }, true);
  window.addEventListener('keyup', (e) => { if (e.code !== 'Tab' || !down) return; down = false; const was = open(); hide(); if (!was) help(); }, true);
  window.addEventListener('blur', () => { down = false; hide(); });
  return { open, text, takes: () => online() };   // (takes: this key is mine here)
}
