// MONEY OUT OF NOTHING, for him alone (src/boss.js): U opens a small list, 1 to 4 or a click put so much into his pocket, U or Esc shuts it. Who has no key has no list, and whoever keeps the house gives nothing without his signature.
import { isBoss, sign, isHis } from '../../boss.js';
export const SUMS = [1000, 10000, 100000, 1000000], MOST = 1e6;
const done = new Set();
// (his page) ask(n): the wish, signed. id: once only
export async function wish(who, n) { const id = Array.from(crypto.getRandomValues(new Uint8Array(9)), (b) => b.toString(36)).join(''); return { k: 'cheat', n, id, sig: await sign([who, n, id]) }; }
// (the keeper's page)
export async function granted(who, a) { if (!Number.isSafeInteger(a.n) || a.n < 1 || a.n > MOST || typeof a.id !== 'string' || done.has(a.id) || !(await isHis([who, a.n, a.id], a.sig)) || done.has(a.id)) return false; done.add(a.id); return true; }
export function cheatList({ me, ask, free }) {
  let box = null; const shut = () => { if (box) box.remove(); box = null; }, give = async (n) => ask(await wish(me(), n));
  addEventListener('keydown', (e) => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || !isBoss()) return; const i = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(e.code);
    if (e.code === 'KeyU') { if (box) { shut(); return; } if (!free()) return; box = document.createElement('div'); box.style.cssText = 'position:fixed;left:2.2vh;top:8vh;display:flex;flex-direction:column;gap:.6vh;z-index:20;font-weight:900;font-size:max(15px,2.2vh)'; SUMS.forEach((n, k) => { const b = document.createElement('button'); b.textContent = `${k + 1}   +${n.toLocaleString('de')}`; b.style.cssText = 'font:inherit;text-align:left;padding:.5em .9em;border:0;border-radius:.4em;background:#f6e7c4;color:#1c0f0a;cursor:pointer;white-space:pre'; b.onclick = () => { b.blur(); give(n); }; box.append(b); }); document.body.append(box); }
    else if (box && i >= 0) { e.stopImmediatePropagation(); e.preventDefault(); give(SUMS[i]); } else if (box && e.code === 'Escape') { shut(); e.stopImmediatePropagation(); }
  }, true);
}
