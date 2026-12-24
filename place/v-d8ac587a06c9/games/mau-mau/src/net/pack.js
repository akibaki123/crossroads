// What a state message costs (the online round, 22 Dec): every change sent the whole table again (the pile, every seat, every thing on it) to every
// friend. A link wrapped by packLink sends only what changed since the last state on that link, and the other end puts the whole one together
// again, so everything above the link (session.js, the checks that read every message for a card's face) sees whole states as before. Only for the
// ordered, reliable channel. A message { t: 'state', snap, events } goes as { t: 'S', p: patch, e: events }.
//
// patch: undefined = the same; [0, value] = this value; [1, { key: patch }, [gone keys]] = an object; [2, { index: patch }, length, [new ones at the end]] = a list
const isO = (v) => v !== null && typeof v === 'object';
export function diff(a, b) {
  if (a === b) return undefined;
  if (!isO(a) || !isO(b) || Array.isArray(a) !== Array.isArray(b)) return [0, b];
  if (Array.isArray(b)) {
    const P = {}, n = Math.min(a.length, b.length); let k = 0;
    for (let i = 0; i < n; i++) { const d = diff(a[i], b[i]); if (d !== undefined) { P[i] = d; k++; } }
    if (!k && a.length === b.length) return undefined;
    return k > 2 && k > n / 2 ? [0, b] : b.length > a.length ? [2, P, b.length, b.slice(a.length)] : [2, P, b.length];
  }
  const P = {}, gone = []; let k = 0;
  for (const x in b) { const d = x in a ? diff(a[x], b[x]) : [0, b[x]]; if (d !== undefined) { P[x] = d; k++; } }
  for (const x in a) if (!(x in b)) gone.push(x);
  if (!k && !gone.length) return undefined;
  return gone.length ? [1, P, gone] : [1, P];
}
const OK = (k) => k !== '__proto__' && k !== 'constructor' && k !== 'prototype';
export function patch(a, d) { // (never changes `a`: what is the same is shared)
  if (d === undefined) return a;
  if (d[0] === 0) return d[1];
  if (d[0] === 2) { const o = (Array.isArray(a) ? a : []).slice(0, d[2]); for (const i in d[1]) o[i] = patch(o[i], d[1][i]); if (d[3]) o.push(...d[3]); return o; }
  const o = { ...(isO(a) ? a : {}) }; for (const k in d[1]) if (OK(k)) o[k] = patch(o[k], d[1][k]); for (const k of d[2] || []) delete o[k]; return o;
}
const copy = (v) => JSON.parse(JSON.stringify(v));
export function packLink(L) {
  let sent = null, got = null; const early = [];
  const P = {
    onRt: null, onClose: null, raw: L,
    get closed() { return L.closed; },
    sendCtl(m) {
      if (!m || m.t !== 'state' || !m.snap) return L.sendCtl(m);
      const next = copy(m.snap), p = diff(sent, next); sent = next; // (a copy: the engine goes on changing its own)
      return L.sendCtl({ t: 'S', p, e: m.events });
    },
    sendRt(b) { return L.sendRt(b); },
    congested() { return L.congested ? L.congested() : false; },
    close() { return L.close(); },
  };
  // (what comes before anyone listens waits: the page connects while its picture is still loading)
  let ctl = null;
  Object.defineProperty(P, 'onCtl', { enumerable: true, get: () => ctl, set: (f) => { ctl = f; if (f && early.length) Promise.resolve().then(() => { while (early.length && ctl) ctl(early.shift()); }); } }); // (a moment later: whoever listens has set up his own first)
  L.onCtl = (m) => {
    if (m && m.t === 'S') { try { got = m.p === undefined ? got : patch(got, m.p); } catch { return; } m = { t: 'state', snap: copy(got), events: m.e || [] }; } // (a copy: the picture may write on its own)
    if (ctl && !early.length) ctl(m); else early.push(m);
  };
  L.onRt = (d) => { if (P.onRt) P.onRt(d); };
  L.onClose = () => { if (P.onClose) P.onClose(); else P.gone = true; };
  return P;
}
