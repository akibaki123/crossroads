// His panel (key N, nothing on the screen says so): the last sounds he heard, each off / quieter / louder / again, the whole volume, and his changes as one line to paste to Claude (it goes into his.js).
import { SOUNDS } from './list.js';
import { WANTED } from '../core/sounds.js';
import { text } from './his.js';
const el = (tag, css, txt, to) => { const e = document.createElement(tag); e.style.cssText = css; if (txt !== undefined) e.textContent = txt; if (to) to.append(e); return e; };
const named = (n) => { const [g, ...r] = n.split('_'); return `${g}: ${r.join(' ') || g}`; };
export function openPanel({ his, heardLately }) {
  if (document.pointerLockElement) document.exitPointerLock(); const P = { fresh: true };
  const box = el('div', 'position:fixed;right:12px;top:7vh;width:430px;max-width:94vw;max-height:86vh;overflow:auto;z-index:50;background:rgba(28,15,10,.95);color:#ffeed2;font:14px/1.3 "Trebuchet MS",system-ui,sans-serif;border-radius:10px;padding:12px 14px;box-shadow:0 6px 30px #000;cursor:default'); box.id = 'soundpanel';
  for (const k of ['pointerdown', 'pointerup', 'click', 'wheel', 'mousedown', 'contextmenu']) box.addEventListener(k, (e) => e.stopPropagation());
  const but = (txt, to, f, on) => { const b = el('button', `font:700 13px "Trebuchet MS",sans-serif;border:0;border-radius:6px;padding:5px 8px;cursor:pointer;color:#1c0f0a;background:${on ? '#e8705a' : '#f6e7c4'}`, txt, to); b.onclick = () => { b.blur(); f(b); }; return b; };
  const top = el('div', 'display:flex;gap:8px;align-items:center;margin-bottom:8px', undefined, box); el('b', 'flex:1', 'Sound', top); const all = el('input', 'width:130px', undefined, top); Object.assign(all, { type: 'range', min: 0, max: 1.5, step: 0.05, value: his.value('master') }); all.oninput = () => his.set('master', +all.value); all.onchange = () => { all.blur(); P.fresh = true; };
  but('copy my changes', top, async (b) => { const s = text(his.all()); let ok = false; try { await navigator.clipboard.writeText(s); ok = true; } catch { const t = el('textarea', '', '', box); t.value = s; t.select(); try { ok = document.execCommand('copy'); } catch {} t.remove(); } if (!ok) out.textContent = s; b.textContent = ok ? 'copied' : 'copy it below'; setTimeout(() => { b.textContent = 'copy my changes'; }, 1500); });
  const list = el('div', '', undefined, box), out = el('div', 'user-select:text;-webkit-user-select:text;font-size:12px;opacity:.8;margin-top:6px;word-break:break-word', '', box);
  const row = (n, to) => { const v = his.value(n), what = SOUNDS[n]?.what || WANTED[n] || '', r = el('div', 'display:flex;gap:5px;align-items:center;padding:5px 0;border-top:1px solid rgba(255,238,210,.15)', undefined, to), l = el('div', `flex:1;min-width:0;${v ? '' : 'opacity:.45;text-decoration:line-through'}`, undefined, r); r.dataset.n = n; el('b', '', named(n), l); if (v && v !== 1) el('span', 'color:#ffc35a;margin-left:6px', `${Math.round(v * 100)}%`, l); el('div', 'font-size:11px;opacity:.7;white-space:nowrap;overflow:hidden;text-overflow:ellipsis', what, l).title = what;
    const go = (x) => { his.set(n, x); draw(); if (x) his.again(n); }; but('▶', r, () => his.again(n)); but('off', r, () => go(v ? 0 : 1), !v); but('−', r, () => go(Math.max(0.1, (v || 1) * 0.7))); but('+', r, () => go(Math.min(4, (v || 0.7) * 1.4))); };
  const draw = () => { P.fresh = false; list.replaceChildren(); if (!heardLately.length) el('div', 'opacity:.7', 'Nothing heard yet.', list); const now = heardLately.map((h) => h.name); now.forEach((n) => row(n, list)); const old = Object.keys(his.all()).filter((n) => n !== 'master' && SOUNDS[n] && !now.includes(n)); if (old.length) { el('div', 'margin-top:10px;opacity:.7', 'Changed before', list); old.forEach((n) => row(n, list)); } };
  P.tick = () => { if (P.fresh && !list.matches(':hover')) draw(); };   // (the list stands still while the mouse is on it)
  P.close = () => box.remove(); document.body.append(box); draw(); return P;
}
