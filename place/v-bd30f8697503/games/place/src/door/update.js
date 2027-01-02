// THE WHOLE HOUSE GOES TO A NEW VERSION TOGETHER (31 Dec: "constantly pushing updates but also way too often me and friend are playing on what seems to be not the same game"). Pages of two versions can't share a house, so
// one who refreshed by himself used to be cut off from the rest. Now everybody stays on the old one, together, until nobody is in the middle of anything; then all pages reload at the same moment and stand where they stood.
// Nobody is ever taken out of a game or a bet: whoever is busy holds the whole house back, and everybody reads whom they wait for. Holding O takes one over alone, at once.
//   fact up:<id>  { w: the newest version his page knows of (its time), y: null | { k: 'game' | 'casino' | 'late' | 'other', n: the game's name } }   (tied to him)
//   fact upat     { b: which version, at: the house's clock }   from the keeper: the moment. Taken back when somebody gets busy meanwhile
// Pure: `room` is door/room.js, the rest is handed in; check.mjs "door together".
export const UP = { CALM: 40, ALONE: 6, COUNT: 10, AFTER: 15 };   // s nobody may be busy before it is called (between two turns at the billiards nobody is, for a moment); the same for who is alone; s from the call till it happens; s after it the call is thrown away
export function createUpdate({ me, want, busy, look, go }) {
  let said = '', calmAt = null, asked = -99, gone = false; const U = { view: null };
  U.tick = (R, t) => {
    const mine = want(), y = busy(), L = R.list().filter((P) => !P.lost), F = (P) => (P.id === me.id ? { w: mine, y } : R.get('up:' + P.id)) || { w: 0, y: null }, top = Math.max(0, ...L.map((P) => Number(F(P).w) || 0));
    if (top > mine && t - asked > 15) { asked = t; look(); }   // (a friend's page knows of one that mine hasn't heard of)
    const k = JSON.stringify([mine, y]); if (mine && k !== said) { said = k; R.fact('up:' + me.id, { w: mine, y }, { tie: true }); }
    if (!top) { U.view = null; calmAt = null; return null; }
    const waits = L.filter((P) => { const f = F(P); return !(f.w >= top) || f.y; }).map((P) => ({ id: P.id, name: P.name, me: P.id === me.id, y: F(P).y || null })), C = R.get('upat');
    if (waits.length) calmAt = null; else if (calmAt == null) calmAt = t;
    if (R.keeper() === me.id) {
      if (C && (waits.length || C.b !== top || R.now() - C.at > UP.AFTER)) R.fact('upat', null);
      else if (!C && calmAt != null && t - calmAt >= (L.length > 1 ? UP.CALM : UP.ALONE)) R.fact('upat', { b: top, at: R.now() + UP.COUNT });
    }
    const on = !!C && C.b === top && mine >= top && !y && !waits.length, left = on ? C.at - R.now() : null;
    U.view = { to: top, left: on ? Math.max(0, Math.ceil(left)) : null, waits, alone: L.length < 2 }; if (on && left <= 0 && left > -UP.AFTER && !gone) { gone = true; go(); } if (!on) gone = false;
    return U.view;
  };
  return U;
}
