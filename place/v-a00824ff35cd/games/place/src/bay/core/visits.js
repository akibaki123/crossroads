// HOW OFTEN THE DUDE IN THE ROWING BOAT COMES (their 1 Jan, 20:48: "a one off joke he appears once very rarely at random time when you play"). Pure. Where he rows and how he looks: games/fishing/dude.js. He is part of no game.
// Counted is the time somebody really plays, at any game of the town: between LEAST and MOST s of it from one visit to the next, and kept over a refresh. Then he waits for the next time somebody plays at the fishing slot, and comes some time after that
// (DELAY), so nobody can learn when. One visit is everybody's: the page whose time is up asks the keeper, all see him, all start counting again.
export const LINES = ['PRIVATE PROPERTAH', 'STATE??', 'HIT THE ROAD DUDE'];
export const VISITS = { FIRST: [1500, 6000], LEAST: 4800, MOST: 9600, DELAY: [15, 150] };
const span = ([a, b], r) => a + (b - a) * r();
export function createVisits({ get = () => null, set = () => {}, rnd = Math.random } = {}) {
  const was = get() || {}, S = { left: Number.isFinite(was.left) ? was.left : span(VISITS.FIRST, rnd), last: Number.isInteger(was.last) ? was.last : -1 }; let wait = span(VISITS.DELAY, rnd), kept = 0; const keep = () => { kept = 0; set({ left: Math.round(S.left), last: S.last }); };
  return {
    get left() { return S.left; }, get last() { return S.last; },
    line() { const L = LINES.map((_, i) => i).filter((i) => i !== S.last); return L[Math.floor(rnd() * L.length)]; },      // never the one before
    // dt s have gone by; playing: he plays somewhere in the town; fishing: at the fishing slot, and no free spins run there. -> the line to come with, or -1
    tick(dt, playing, fishing) { if (!playing) return -1; if (S.left > 0) { S.left -= dt; if ((kept += dt) > 20) keep(); return -1; } if (!fishing || (wait -= dt) > 0) return -1; wait = 30; return this.line(); },      // (30: nobody answered, he asks once more)
    came(i) { S.last = i; S.left = span([VISITS.LEAST, VISITS.MOST], rnd); wait = span(VISITS.DELAY, rnd); keep(); },
  };
}
