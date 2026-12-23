// When a game's page may do a piece of its loading. All pages share one thread with the room, so a piece of a quarter of a second is a jerk under his feet. shared/seat.js asks before every piece
// (rest(ms): about how long it is on a middling machine) and this says when: he is sitting down to that very game: now. From E until he gets up, for all the others: not now. Else one piece between two frames of the room, and a long
// piece only while nobody moves: he stands still, or is still at the start screen. How fast this machine is against the guesses is learnt as it goes.
export const TURN = { LONG: 9, STILL: 0.3, ENOUGH: 15, MOST: 30 }; // ms: longer than this waits until he stands still; s without a move that counts as still; s after which a piece of up to MOST ms goes anyway
export function createTurns({ now, still, playing, urgent, first, log = null }) { // (log: a test's list: whose piece, how long, what it said, where)
  const Q = []; let fast = 0.6, run = null, asked = false; const ch = new MessageChannel(), next = []; ch.port1.onmessage = () => { const f = next.shift(); if (f) f(); }; const soon = (f) => { next.push(f); ch.port2.postMessage(0); };
  const end = (B) => { if (run && run.B === B) { const k = (now() - run.t) * 1000 / Math.max(4, run.ms); if (log) log.push([run.B.key, Math.round((now() - run.t) * 1000), run.ms, run.at]); fast += (Math.max(0.1, Math.min(6, k)) - fast) * 0.12; run = null; } };
  const go = (r, how) => { run = { B: r.B, t: now(), ms: r.ms, at: r.label }; r.go(how); };
  function frame() { // (after the room has drawn: the piece runs before its next frame)
    asked = false; if (!Q.length) return; if (!pick(false)) ask();
  }
  const ask = () => { if (!asked) { asked = true; requestAnimationFrame(() => soon(frame)); } };
  function pick(hidden) {
    if (playing()) return false; const F = first(), i = Math.max(0, F ? Q.findIndex((r) => r.B === F) : 0), r = Q[i], ms = r.ms * fast;
    if (F && r.B !== F && F.state === 'loading') return false; // (the one he stands at goes first)
    if (hidden || ms <= TURN.LONG || still() > TURN.STILL || (now() - r.at > TURN.ENOUGH && ms <= TURN.MOST)) { Q.splice(i, 1); go(r); if (Q.length) ask(); return true; }
    return false;
  }
  return {
    rest(B, ms) { end(B); return new Promise((done) => { const r = { B, ms: +ms || 8, at: now(), go: done, label: log ? Math.round(now() * 1000) : 0 }; if (urgent(B)) { soon(() => go(r, 'now')); return; } Q.push(r); ask(); }); },
    hurry(B) { for (const r of Q.splice(0)) if (r.B === B) soon(() => go(r, 'now')); else Q.push(r); }, // (he sat down in the middle of it)
    now: (B) => urgent(B),
    drop(B) { for (let i = Q.length - 1; i >= 0; i--) if (Q[i].B === B) Q.splice(i, 1); }, end,
    tick() { if (Q.length && document.hidden) pick(true); else if (Q.length && !asked) ask(); }, get waiting() { return Q.length; }, get fast() { return fast; },
  };
}
