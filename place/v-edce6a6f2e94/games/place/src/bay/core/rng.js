// Chance. A roll gets one of these and nothing else, so the same seed gives the same evening (tests, tools/pay.mjs); the keeper of a real house starts his from the browser's own chance.
export function rngOf(seed) {
  let a = seed >>> 0, b = 0x9e3779b9, c = 0x243f6a88, d = 1;   // (sfc32: long, quick, and good enough that a pay-back measured to a tenth of a percent is the rules' and not the generator's)
  const next = () => { const t = (((a + b) | 0) + d) | 0; d = (d + 1) | 0; a = b ^ (b >>> 9); b = (c + (c << 3)) | 0; c = (c << 21) | (c >>> 11); c = (c + t) | 0; return (t >>> 0) / 4294967296; };
  for (let i = 0; i < 12; i++) next();
  return { next, int: (n) => Math.floor(next() * n), pick: (L) => L[Math.floor(next() * L.length)],
    weigh(W) { let s = 0; for (const w of W) s += w; let x = next() * s; for (let i = 0; i < W.length; i++) { x -= W[i]; if (x < 0) return i; } return W.length - 1; } };
}
export const realSeed = () => crypto.getRandomValues(new Uint32Array(1))[0];
