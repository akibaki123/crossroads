// All the games, for the check and the tools (the page loads src/variants/crossroads.js itself).
import { VARIANTS } from './variants/crossroads.js';
import { createGameFrom, startGame, stepGame, PALETTE } from './variants/common.js';
import { DROP_TIME } from './arena.js';

export { VARIANTS, startGame, stepGame, PALETTE, DROP_TIME };
export function createGame(id, cfg, opts) { return createGameFrom(VARIANTS.find((v) => v.id === id), cfg, opts); }
