// Every word on the screen, Serbian and English. Signs on the walls stay Serbian: it is that kind of place.
const W = {
  name: ['KAKO TE ZOVU', 'YOUR NAME'], go: ['SILAZI', 'GO DOWN'], sub: ['', ''], walk: ['hodaj', 'walk'], look: ['gledaj', 'look'], use: ['probaj', 'use it'], up: ['ustani', 'get up'],
  play: ['igraj', 'play'], sit: ['sedi', 'sit'], taken: ['zauzeto', 'taken'], bell: ['zvoni', 'ring'], knock: ['kucaj', 'knock'], lamp: ['lampa', 'the lamp'], flush: ['povuci', 'pull'], dry: ['duvaj', 'blow'], fly: ['gađaj muvu', 'hit the fly'],
  back: ['NAZAD UNUTRA', 'BACK IN'], link: ['pošalji drugarima', 'send it to friends'], copy: ['KOPIRAJ', 'COPY'], copied: ['KOPIRANO', 'COPIED'], volume: ['jačina zvuka', 'volume'], mouse: ['brzina miša', 'mouse speed'], alone: ['još nema linije, sam si za sad', 'no line yet, you are alone for now'],
  record: ['{n}: {c} karata, {p}. mesto na tabli', '{n}: {c} cards, number {p} on the board'],
  joined: ['{n} silazi', '{n} is coming down'], left: ['{n} je otišao', '{n} left'], bird: ['prst', 'the finger'], wave: ['mahni', 'wave'], ok: ['super', 'ok'], slit: ['gotov si', 'you are dead'], wag: ['nono', 'no no'], clap: ['tapši', 'clap'], point: ['pokaži', 'point'], lost: ['sto se raspao', 'the table broke up'], click: ['klikni', 'click'], wait: ['samo malo', 'one moment'],
};
let L = 0; export const setLang = (l) => { L = l === 'en' ? 1 : 0; }; export const lang = () => (L ? 'en' : 'sr');
export const t = (k, v) => { const s = W[k] ? W[k][L] : k; return v ? s.replace(/\{(\w+)\}/g, (m, q) => v[q] ?? m) : s; };
export const WORDS = W;
