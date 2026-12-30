// The start's own test page (start.html): ?saved (somebody who was here), ?friends, ?lang=en, ?step=card|body|reveal|enter, ?film (the clock is the tool's).
import { mountStart } from './index.js';
import { START, random } from '../face/record.js';
import { createSound } from '../sound/sound.js';

const P = new URLSearchParams(location.search), canvas = document.getElementById('start'), got = document.getElementById('got');
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const s = mountStart({
  snd: createSound(), canvas, lang: P.get('lang') === 'en' ? 'en' : 'sr', settings: { quality: P.get('q') || 'auto', vol: 0.8, sens: 1 },
  saved: P.has('saved') ? { record: random(rnd, 'm'), name: 'Đorđe Šćepan' } : null, inside: P.has('friends') ? ['Mića', 'Žile', 'Ćole'] : [], note: P.get('note') || '',
  onLang: (l) => { window.__said = { ...(window.__said || {}), lang: l }; }, onSettings: (v) => { window.__said = { ...(window.__said || {}), settings: v }; },
  onEnter: (v) => { window.__entered = v; got.style.display = 'block'; got.textContent = 'onEnter\n' + JSON.stringify(v, null, 1); },
  step: P.get('step'),
});
const size = () => s.resize(innerWidth, innerHeight); addEventListener('resize', size); size();
window.__start = s;
let was = performance.now(); const loop = (now) => { const dt = Math.max(0, (now - was) / 1000); was = now; s.frame(dt); requestAnimationFrame(loop); };
if (!P.has('film')) requestAnimationFrame(loop);
