// KO JE SLEDEĆI, the chalkboard by the billiards (pure: test/house-touch.mjs). E writes your name at the bottom, E again wipes it; who leaves the house is wiped; when a game of billiards ends the first name
// moves up to the top line, the next to play; he sits down at the table and that line is free again. state: { L: [{ id, name }], next: { id, name } | null }
export const MOST = 6;
export const start = () => ({ L: [], next: null });
const clean = (n) => String(n ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 14);
export const gone = (S, id) => { S.L = S.L.filter((q) => q.id !== id); if (S.next && S.next.id === id) S.next = null; };
export function rule(S, m, who) {
  if (!m || typeof m !== 'object') return;
  if (S.L.some((q) => q.id === who) || (S.next && S.next.id === who)) return gone(S, who);
  const name = clean(m.name); if (name && S.L.length < MOST) S.L.push({ id: who, name });
}
export const ended = (S) => { if (S.L.length) S.next = S.L.shift(); else S.next = null; };
export const sat = (S, id) => { if (S.next && S.next.id === id) gone(S, id); };
