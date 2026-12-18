// The insult wheel's eight lines, Serbian (his words, the text the engine keeps) and English (loose, keeping the rudeness; his 18 Dec 03:05 switch).
// The wheel sends a line's NUMBER (intent `line`: 0..7); the engine puts it in the taunt event with the Serbian text, and each screen shows the
// line in its own language (insultText). A line he types himself has no number: it travels and shows as typed. Plain module, runs in Node.
export const INSULTS = [
  ['trpaj kera', 'eat it, you mutt'],
  ['jebi u usta botinu', 'go fuck a bot in the mouth'],
  ['derbi jadnika', "losers' derby"],
  ['ajde sada vuci dok se ne raspadnes', 'go on, draw till you fall apart'],
  ['vidi ga ovaj', 'look at this guy'],
  ['odracu vas kao retarde', "I'll thrash you all like retards"],
  ['nema dalje', 'nothing further for you'],
  ['kako bih vam pišo u usta', "how I'd love to piss in your mouths"],
];
export const isLine = (n) => Number.isInteger(n) && n >= 0 && n < INSULTS.length;
// the text of a taunt event on this screen: the numbered line in `lang`, else the text as it came
export const insultText = (ev, lang) => (ev && isLine(ev.line) ? INSULTS[ev.line][lang === 'en' ? 1 : 0] : ev && ev.text ? String(ev.text) : '');
