// THE LANGUAGE (his 18 Dec 03:05: "do the english/serbian switch in menu and pause menu. so that switches all text to english including the one in ?").
// One setting for every word of the interface: Serbian (the default) or English. It is `settings.rulesLang` ('sr' | 'en': the key the PRAVILA
// screen already saved, so whoever picked EN there is in English now). A text is written in Serbian in the code, t('...'), and its English is in
// i18n-en.js under the same Serbian text; {name} marks a place a value goes (t('VUČEŠ {n}', { n: 3 })). A text with no English shows in Serbian
// (the check fails on a gap). Each screen shows its own language: nothing of this is sent online.
// Plain ES module, no DOM: the page, the menus, the view and the checks all import it.
import { EN } from './i18n-en.js';

let lang = 'sr', settings = null, saveFn = null;
const subs = new Set();
export function initLang(s, save) { settings = s; saveFn = save; lang = s && s.rulesLang === 'en' ? 'en' : 'sr'; }
export const getLang = () => lang;
export const isEn = () => lang === 'en';
export function setLang(l) {
  l = l === 'en' ? 'en' : 'sr';
  if (l === lang) return;
  lang = l;
  if (settings) { settings.rulesLang = l; if (saveFn) saveFn(settings); }
  for (const fn of [...subs]) { try { fn(l); } catch (err) { console.warn(err); } }
}
export function onLang(fn) { subs.add(fn); return () => subs.delete(fn); }
const fill = (s, v) => (v ? s.replace(/\{(\w+)\}/g, (m, k) => (k in v ? String(v[k]) : m)) : s);
export const missing = new Set(); // Serbian texts asked for in English that have none (the page check reads it)
export const t = (sr, vars) => {
  if (lang !== 'en') return fill(sr, vars);
  if (Object.prototype.hasOwnProperty.call(EN, sr)) return fill(EN[sr], vars);
  missing.add(sr); return fill(sr, vars);
};
// a pair [serbian, english] picked by the language (for tables that hold both)
export const pick = (pair) => (lang === 'en' ? pair[1] : pair[0]);
