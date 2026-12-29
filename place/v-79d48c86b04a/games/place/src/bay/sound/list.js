// Every sound there is, and the ones left silent: code does them badly (voices, crowds, animals, engines, water, steps). They wait for recordings.
import { MAMMOTH } from './mammoth.js';
import { SLOTS } from './slots.js';
import { TABLES } from './tables.js';
import { TOWN } from './town.js';
export const SOUNDS = { ...MAMMOTH, ...SLOTS, ...TABLES, ...TOWN };
export const SILENT = new Set(`step_stone step_wood step_sand step_snow land splash swim run_many fall crowd crowd_cheer crowd_gasp scream_m scream_f bj_yes
  plane_engine plane_rev plane_gone house_down cougar_scream cougar_bite cougar_lick roulette_call fishing_wake fishing_out fishing_boat fishing_sink quake_bird quake_down
  treasure_parrot treasure_monkey treasure_mine treasure_walk dog_wonder dog_shake dog_sigh dog_whine dog_stroke dog_howl fruit_call fruit_lose
  lift_laugh lift_pigeon lift_chute icefish_splash icefish_fall icefish_digger icefish_hats icefish_copter icefish_away`.split(/\s+/));
export const silent = (n) => SILENT.has(n) || /^bingo_call_/.test(n);
// what to have ready before he plays: the first parts of the names a game asks for
const P = { giant: 'giant slot', cougars: 'cougar', fishslot: 'fishing', book: 'book', quake: 'quake', longdog: 'dog', fruit: 'fruit', fruit2: 'fruit', iceslot: 'ice', roulette: 'roulette bet chips clock', fireball: 'roulette fireball bet clock', reddoor: 'roulette reddoor bet clock', wheel: 'bigwheel clock', plinko: 'plinko', lift: 'lift', bighouse: 'house', flats: 'flats', kladionica: 'scratch', pusher: 'pusher', treasure: 'treasure clock', icefishing: 'icefish clock', bingo: 'bingo clock', aviator: 'plane clock', poker: 'poker card cards chips', blackjack1: 'card cards chips bet clock' }; P.blackjack2 = P.blackjack3 = P.blackjack1;
const START = [...new Set(Object.values(P).join(' ').split(' '))].filter((p) => !Object.keys(SOUNDS).some((n) => n.startsWith(p)));
export const NOTHING = START;   // (for the check: a first part no sound has)
export const readyFor = (spot) => { const L = (P[spot] || '').split(' ').filter(Boolean); return Object.keys(SOUNDS).filter((n) => L.some((p) => n === p || n.startsWith(p + '_'))); };
