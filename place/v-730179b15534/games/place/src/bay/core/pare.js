// DAJ PARE (his 31 Dec: "this dude giving 1000 pare when you click ... for now until we have economy"): the man behind the bars at KASA gives PARE to whoever asks, as often as he asks.
// A stopgap. To take it out: this file and every line with `pare` in it in main.js, core/keeper.js, core/words.js, test/house-own.mjs.
export const PARE = 1000;
const SECS = 0.9, REACH = 3;   // s his arm is out; m from him, through the bars, all along his counter
export function pareAt({ ANGLE, place, spots, crowd, line, there }) {
  const s = spots.cashier; if (!s) return null; let t = -9, clock = () => 0;
  const push = (g) => { const u = (clock() - t) / SECS, k = u >= 0 && u < 1 ? Math.sin(u * Math.PI) : 0; g[ANGLE.UR] += 0.55 * k; g[ANGLE.LR] -= 0.6 * k; g[ANGLE.CP] += 0.12 * k; };   // (one hand goes out over the counter and back)
  const use = { id: 'pare', at: s.at, word: 'bay_pare', get r() { return there('cashier') ? REACH : 0; }, go: () => { if (line().ready) line().ask({ k: 'pare' }); } }; (place.uses = place.uses || []).push(use);
  return { use, gave(now) { const c = crowd(); clock = now; t = now(); if (!c) return; const i = c.sim.H.findIndex((h) => h.spot === 'cashier' && h.do === 'work'); if (i >= 0) c.look.acts.set(i, push); } };
}
