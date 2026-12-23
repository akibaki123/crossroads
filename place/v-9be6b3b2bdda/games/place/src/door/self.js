// WHO HE IS, for the others and for a game that keeps his place (Midlane): the same over a refresh, at another chair, and when the tab was closed and is opened again in the same browser.
// Two tabs open at once are two people. Every id this browser ever used waits in localStorage; a tab takes one and holds a lock of its name ('place-me-<id>') as long as it lives, so nobody else has it.
// o: { tab: { get, set } sessionStorage, own: { get, set } localStorage, lock(id) -> Promise<bool> (held until the page goes), rand(), wait(ms), now() ms }
export const SELF = { TRIES: 8, EVERY: 200, LEFT: 3000, KEEP: 8 };   // a refreshed page waits this often for the one before it to let go; ms an id rests after its page went (it may only be refreshing); ids kept
export async function claim(o) {
  const mine = o.tab.get('id'), list = () => (o.own.get('ids') || []).filter((q) => Array.isArray(q) && typeof q[0] === 'string' && q[0].length >= 8);
  const have = (id) => { o.tab.set('id', id); o.own.set('ids', [[id, 0], ...list().filter((q) => q[0] !== id)].slice(0, SELF.KEEP)); return id; };
  if (mine) { for (let k = 0; k < SELF.TRIES; k++) { if (await o.lock(mine)) return have(mine); await o.wait(SELF.EVERY); } }   // (a refresh: his own again; a copied tab: the other one has it)
  for (const [id] of list()) { if (id === mine) continue; const q = list().find((x) => x[0] === id), rest = q && q[1] ? SELF.LEFT - (o.now() - q[1]) : 0; if (rest > 0 && rest <= SELF.LEFT) await o.wait(rest); if (await o.lock(id)) return have(id); }
  const id = o.rand(); await o.lock(id); return have(id);
}
// the page goes: when (whoever opens the next tab waits a moment for a refresh)
export function left(o, id) { o.own.set('ids', (o.own.get('ids') || []).map((q) => (q[0] === id ? [id, o.now()] : q))); }
export const locksOf = (locks) => (id) => new Promise((res) => { if (!locks) { res(true); return; } locks.request('place-me-' + id, { ifAvailable: true }, (l) => { res(!!l); return l ? new Promise(() => {}) : undefined; }).catch(() => res(true)); });
