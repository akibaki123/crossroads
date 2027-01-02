// WHAT A HAND IS WORTH. A card is 0..51: suit (S H D C) * 13 + rank (2..10 J Q K A), as in cards-kit. Pure.
//   score(cards)  any 5 to 7 cards -> a number: the higher hand has the higher one, equal hands the same one. Its kind is score >> 20: 0 high card, 1 pair, 2 two pair, 3 three, 4 straight, 5 flush, 6 full house, 7 four, 8 straight flush
//   five(cards)   the five of them that make it         nameOf(score, lang 0 | 1)  in words
const N = new Uint8Array(13), SU = new Uint8Array(4), SM = new Uint16Array(4);
const top5 = (m) => { let v = 0, k = 0; for (let r = 12; r >= 0 && k < 5; r--) if (m >> r & 1) { v = v << 4 | r; k++; } return v << 4 * (5 - k); };
const run = (m) => { for (let h = 12; h > 3; h--) if ((m >> h - 4 & 31) === 31) return h; return (m & 0x100f) === 0x100f ? 3 : -1; };   // (A 2 3 4 5: the five is its highest)
export function score(c) {
  N.fill(0); SU.fill(0); SM.fill(0); let m = 0; for (const x of c) { const r = x % 13, s = (x - r) / 13; N[r]++; SU[s]++; SM[s] |= 1 << r; m |= 1 << r; }
  let f = -1; for (let s = 0; s < 4; s++) if (SU[s] > 4) f = s; if (f >= 0) { const h = run(SM[f]); if (h >= 0) return 8 << 20 | h << 16; }
  let q = -1, t = -1, t2 = -1, p = -1, p2 = -1; for (let r = 12; r >= 0; r--) { const n = N[r]; if (n === 4) { if (q < 0) q = r; } else if (n === 3) { if (t < 0) t = r; else if (t2 < 0) t2 = r; } else if (n === 2) { if (p < 0) p = r; else if (p2 < 0) p2 = r; } }
  const high = (not, k) => { let v = 0, i = 0; for (let r = 12; r >= 0 && i < k; r--) if (N[r] && !(not >> r & 1)) { v = v << 4 | r; i++; } return v; };
  if (q >= 0) return 7 << 20 | q << 16 | high(1 << q, 1) << 12; if (t >= 0 && (t2 >= 0 || p >= 0)) return 6 << 20 | t << 16 | Math.max(t2, p) << 12;
  if (f >= 0) return 5 << 20 | top5(SM[f]); const h = run(m); if (h >= 0) return 4 << 20 | h << 16;
  if (t >= 0) return 3 << 20 | t << 16 | high(1 << t, 2) << 8; if (p2 >= 0) return 2 << 20 | p << 16 | p2 << 12 | high(1 << p | 1 << p2, 1) << 8; if (p >= 0) return 1 << 20 | p << 16 | high(1 << p, 3) << 4; return top5(m);
}
export function five(c) { const want = score(c), n = c.length; if (n <= 5) return c.slice(); for (let a = 0; a < n; a++) for (let b = n > 6 ? a + 1 : -1; b < (n > 6 ? n : 0); b++) { const L = c.filter((_, i) => i !== a && i !== b); if (score(L) === want) return L; } return c.slice(0, 5); }
const ONE = [['dvojka', 'two'], ['trojka', 'three'], ['četvorka', 'four'], ['petica', 'five'], ['šestica', 'six'], ['sedmica', 'seven'], ['osmica', 'eight'], ['devetka', 'nine'], ['desetka', 'ten'], ['žandar', 'jack'], ['dama', 'queen'], ['kralj', 'king'], ['as', 'ace']];
export const cardWord = (r, l) => ONE[r][l];
const MANY = [['dvojki', 'twos'], ['trojki', 'threes'], ['četvorki', 'fours'], ['petica', 'fives'], ['šestica', 'sixes'], ['sedmica', 'sevens'], ['osmica', 'eights'], ['devetki', 'nines'], ['desetki', 'tens'], ['žandara', 'jacks'], ['dama', 'queens'], ['kraljeva', 'kings'], ['asova', 'aces']];
const FEW = ['dvojke', 'trojke', 'četvorke', 'petice', 'šestice', 'sedmice', 'osmice', 'devetke', 'desetke', 'žandara', 'dame', 'kralja', 'asa'];   // (tri dame, dva kralja)
export function nameOf(v, l) { const k = v >> 20, a = v >> 16 & 15, b = v >> 12 & 15, W = (i, L) => L[i][l];
  return [() => (l ? `${W(a, ONE)} high` : `najjača: ${W(a, ONE)}`), () => (l ? `a pair of ${W(a, MANY)}` : `par ${W(a, MANY)}`), () => (l ? `two pair, ${W(a, MANY)} and ${W(b, MANY)}` : `dva para, ${W(a, MANY)} i ${W(b, MANY)}`), () => (l ? `three ${W(a, MANY)}` : `tri ${FEW[a]}`), () => (l ? `straight to the ${W(a, ONE)}` : `kenta, do: ${W(a, ONE)}`), () => (l ? `flush, ${W(a, ONE)} high` : `boja, najjača: ${W(a, ONE)}`), () => (l ? `full house, ${W(a, MANY)} over ${W(b, MANY)}` : `ful, tri ${FEW[a]} i ${[9, 11, 12].includes(b) ? 'dva' : 'dve'} ${FEW[b]}`), () => (l ? `four ${W(a, MANY)}` : `poker ${W(a, MANY)}`), () => (a === 12 ? (l ? 'royal flush' : 'rojal fleš') : l ? `straight flush to the ${W(a, ONE)}` : `kenta u boji, do: ${W(a, ONE)}`)][k](); }
