// The big house: its windows are the reels, the neighbours the symbols, and who wins walks out of the gate into the town. What it does: rules.js. How it looks: look.js (tenants.js the people in the windows).
import { roll, start } from './rules.js';
export default {
  id: 'bighouse', spot: 'bighouse', seats: 1, min: 20, max: 1000, step: 20, title: ['VELIKA KUĆA', 'THE BIG HOUSE'], what: ['slot u prozorima kuće', 'a slot in the windows of the house'], solid: true,
  start, roll, cost: (n, S) => (S.free > 0 ? 0 : n),
  bonus: (show) => show.add > 0,
  people: async () => (await import('../../crowd/bodies.js')).readBodies(await (await fetch(new URL('./people.bin', import.meta.url))).arrayBuffer()),   // the seven tenants as whole people for the crowd (tools/bay-tenants-bake.mjs)
  build: async (ctx) => (await import('./look.js')).build(ctx),
};
