// The long dog on the casino's bare wall: the reels are his belly, every added one makes him longer. What it does: rules.js. How it looks and moves: look.js (the wall, the show), dog.js (him), art.js (what lies in his belly), kit.js.
import { roll, start, cost, move } from './rules.js';
export default {
  id: 'longdog', spot: 'longdog', seats: 1, min: 10, max: 500, step: 10, title: ['DUGI PAS', 'LONG DOG'], what: ['slot u psećem stomaku', 'a slot in a dog\'s belly'], first: 10,
  start, roll, cost, move,
  bonus: (show) => !!show.add && !show.free,
  build: async (ctx) => (await import('./look.js')).build(ctx),
};
