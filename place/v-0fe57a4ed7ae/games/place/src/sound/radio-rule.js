// What a turn of a radio's knobs does to its state { on, st, vol }: the house's (sound/radio.js) and the casino town's (bay/core/keeper.js).
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const radioRule = (R, act, m) => { const v = Math.round(+m.v); if (!Number.isFinite(v)) return; if (act === 'pow') R.on = v ? 1 : 0; else if (!R.on) return; else if (act === 'prev' || act === 'next') R.st = clamp(v, 0, 15); else R.vol = clamp(v, 1, 6); };
