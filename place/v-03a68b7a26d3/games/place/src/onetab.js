// ONE TAB AT A TIME (his 28 Dec 21:28): two tabs of one browser are one person with one purse, and would write over each other. The tab opened last has the house; the one before it goes to drugi-tab.html, which leaves the house as any closed page does,
// is silent, and has a button that takes the house back (then the other one goes). Said as the page opens, not as he walks in: what the new tab read of him must stay true. On this machine (localhost, the tests) only with ?onetab.
import { save } from './save.js';
const P = new URLSearchParams(location.search), here = /^(localhost|127\.|\[::1\])/.test(location.host);
export const oneTab = window.top === window && typeof BroadcastChannel !== 'undefined' && !P.has('film') && (!here || P.has('onetab'));
if (oneTab) {
  const C = new BroadcastChannel('game-review/place/tab'), mine = Math.random().toString(36).slice(2), say = () => C.postMessage({ t: 'here', id: mine }); let gone = false;
  C.onmessage = (e) => { if (gone || !e.data || e.data.t !== 'here' || e.data.id === mine) return; gone = true; save.shut = true;   // (from now on this tab writes nothing: its last word as it goes would be old)
    try { sessionStorage.setItem('game-review/place/nazad', location.pathname + location.search); } catch { /* the button goes to the front door */ } location.replace(new URL('../drugi-tab.html', import.meta.url)); };
  if (document.prerendering) document.addEventListener('prerenderingchange', say, { once: true }); else say();
  addEventListener('pageshow', (e) => { if (e.persisted && !gone) say(); });   // (back to it with the browser's arrow)
}
