// The bay's words, put into the house's own table (src/words.js): t('bay_...') as everywhere. A game brings its own as [Serbian, English] pairs: w(pair).
import { WORDS, t, lang, setLang } from '../../words.js';
Object.assign(WORDS, {
  bay_gold: ['pare', 'money'], bay_pocket: ['u džepu', 'in your pocket'],
  bay_slips: ['listići', 'your slips'], bay_pare: ['DAJ PARE', 'GIVE ME MONEY'], bay_along: ['{n} ide sa tobom', '{n} comes along with you'], bay_taken: ['zauzeto, sačekaj', 'taken, wait'], bay_none: ['nemaš dovoljno para', 'not enough money'],
  bay_walk: ['hodaj', 'walk'], bay_run: ['trči', 'run'], bay_jump: ['skoči', 'jump'], bay_use: ['probaj', 'use'], bay_stuck: ['zaglavljen? BACKSPACE', 'stuck? BACKSPACE'], bay_wait: ['čekaj liniju', 'waiting for the line'],
  bay_hunted: ['PUMA IDE NA TEBE, BEŽI NAPOLJE!', 'THE COUGAR IS COMING FOR YOU, RUN OUTSIDE!'],
  bay_dead: ['zakrpili su te, nekako', 'they patched you up, more or less'], bay_dead_paid: ['zakrpili su te · iz mašine u tvoj džep: {n}', 'they patched you up · from the machine into your pocket: {n}'], bay_dead_rest: ['bonus ti je doneo {b}', 'the bonus brought you {b}'], bay_drag: ['vuci se po podu', 'drag yourself'],
  bay_home: ['drži polugu dok ne klikne: nazad u kuću', 'hold the lever down till it clanks: back to the house'],
  bay_exit: ['izlaz: nazad u kuću', 'exit: back to the house'], bay_hammock: ['probudi ga', 'wake him up'], bay_radio: ['radio: druga stanica &nbsp; točkić: glasnoća &nbsp; <span class="cap">R</span> ugasi', 'radio: next station &nbsp; wheel: loudness &nbsp; <span class="cap">R</span> off'], bay_radio_off: ['upali radio', 'turn the radio on'], bay_radio_is: ['radio: {n}', 'radio: {n}'], bay_radio_dead: ['radio ugašen', 'the radio is off'], bay_radio_seek: ['radio: tražim stanicu', 'radio: looking for a station'],
  bay_map: ['pogledaj mapu grada', 'look at the town map'], bay_map_back: ['nazad', 'back'],
  bay_wing: ['sedi na krilo', 'get on the wing'], bay_wingoff: ['skoči dole', 'jump off'], bay_fly: ['uđi u top', 'climb into the cannon'], bay_fly_isle: ['uđi u top: baca te na ostrvo', 'climb into the cannon: it shoots you to the island'], bay_fly_town: ['uđi u top: baca te u grad', 'climb into the cannon: it shoots you to the town'], bay_fly_mammoth: ['uđi u top: baca te kod mamuta', 'climb into the cannon: it shoots you to the mammoth'], bay_climb: ['popni se na svetionik', 'climb the lighthouse'], bay_down: ['siđi', 'go down'], bay_scope: ['gledaj kroz durbin', 'look through the telescope'], bay_slide: ['spusti se', 'slide down'], bay_lang: ['English', 'Srpski'], bay_full: ['toliko ne može na jedno mesto', 'no more fits on one spot'],
});
export { t, lang, setLang };
export const w = (p) => (Array.isArray(p) ? p[lang() === 'en' ? 1 : 0] : p || '');
