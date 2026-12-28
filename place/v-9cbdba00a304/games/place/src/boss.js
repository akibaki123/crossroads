// HIS KEY (Akiman's alone). The house is public and has no server, so what only he may do hangs on a private key that lies in his own browser and nowhere else: here is only the public half, with which every page checks that a wish is his.
//   it gets there by a link opened once in each of his browsers: <the house>/#boss=<the key>; the part behind # never leaves the browser, and is wiped off the address at once. #boss=off takes it away again
// Today it does one thing, money in the casino (bay/core/cheat.js). His phone in the house, later, asks the same way: sign(what) there, isHis(what, sig) on whoever keeps the house.
const [x, y] = ['SamqpOwCqx7Zn3Gc4u-4jpJpLxr8jQlxFPVbwhlAX5U', 'zowKzKGOGMKCO3kveC1mR8Hk4hNoVg8xHO5xmWxhgY8'], LS = 'game-review/place/boss', A = { name: 'ECDSA', namedCurve: 'P-256' }, S = { name: 'ECDSA', hash: 'SHA-256' }, bytes = (o) => new TextEncoder().encode(JSON.stringify(o));
const key = (d) => crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x, y, ...(d ? { d } : {}) }, A, false, [d ? 'sign' : 'verify']), had = () => { try { return localStorage.getItem(LS); } catch { return null; } };
export const isBoss = () => !!had();
export async function sign(what) { return btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.sign(S, await key(had()), bytes(what))))); }
export async function isHis(what, sig) { try { return await crypto.subtle.verify(S, await key(), Uint8Array.from(atob(String(sig).slice(0, 200)), (c) => c.charCodeAt(0)), bytes(what)); } catch { return false; } }
// -> null (nothing in the address), true (it is in), false (it isn't the key)
export async function takeKey() {
  const m = /^#boss=([\w-]{3,60})$/.exec(location.hash); if (!m) return null; history.replaceState(history.state, '', location.pathname + location.search);
  if (m[1] === 'off') { try { localStorage.removeItem(LS); } catch { /* there was none */ } return null; }
  try { const q = { t: 'try' }, s = await crypto.subtle.sign(S, await key(m[1]), bytes(q)); if (!(await isHis(q, btoa(String.fromCharCode(...new Uint8Array(s)))))) return false; localStorage.setItem(LS, m[1]); return true; } catch { return false; }
}
