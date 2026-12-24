// TRAŽI SE: whose picture hangs on the wall. Tiny's unless he puts one of his own there: a picture from his PC, shown on his own screen only and kept in his own browser,
// made small the way SOBA's frame does it (mau-mau/src/frame-pics.js). Nothing of it is sent to anybody and nothing of it is in our files.
import { fileToJpeg } from '../../mau-mau/src/frame-pics.js';
import { word } from './kit/art.js';
import { t } from './words.js';
const KEY = 'game-review/place/wanted', ok = (s) => typeof s === 'string' && s.length < 120000 && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(s), line = (s) => String(s ?? '').replace(/\s+/g, ' ').trimStart().slice(0, 14);
export function loadWanted(st = localStorage) { try { const v = JSON.parse(st.getItem(KEY) || 'null'); return v && ok(v.pic) ? { pic: v.pic, line: line(v.line) } : null; } catch { return null; } }
export function saveWanted(v, st = localStorage) { try { if (v) st.setItem(KEY, JSON.stringify(v)); else st.removeItem(KEY); return true; } catch { return false; } }   // (no storage: it hangs there for this visit)
export function wanted(redraw) {
  const tiny = new Image(), his = new Image(); let mine = loadWanted(); tiny.onload = his.onload = () => redraw(); tiny.src = new URL('./pics/tiny.jpg', import.meta.url).href; if (mine) his.src = mine.pic;
  const set = (v) => { mine = v; saveWanted(v); if (v && his.src !== v.pic) his.src = v.pic; else redraw(); };
  const W = {
    get mine() { return mine; }, set,
    draw(x, w, h) {
      x.fillStyle = '#efe9da'; x.fillRect(0, 0, w, h); word(x, 'TRAŽI SE', w / 2, h * 0.09, h * 0.115, '#1a1a1a', { fit: w * 0.88 }); const im = mine ? his : tiny, X = w * 0.13, Y = h * 0.17, S = w * 0.74;
      if (im.complete && im.naturalWidth) { x.filter = `grayscale(1) contrast(${mine ? 1.2 : 1.35})`; if (mine) { const s = Math.min(im.naturalWidth, im.naturalHeight); x.drawImage(im, (im.naturalWidth - s) / 2, (im.naturalHeight - s) * 0.3, s, s, X, Y, S, S); } else x.drawImage(im, 78, 108, 324, 324, X, Y, S, S); x.filter = 'none'; }
      x.strokeStyle = '#1a1a1a'; x.lineWidth = 2; x.strokeRect(X, Y, S, S); const s = mine ? mine.line : 'TINY'; if (s) word(x, s.toUpperCase(), w / 2, h * 0.82, h * 0.14, '#1a1a1a', { fit: w * 0.8 });
    },
    // the card over the room: o.box an element to fill, o.close() when he is done
    open({ box, close }) {
      box.innerHTML = `<canvas width="240" height="360"></canvas><div class="col"><button class="pickpic"></button><input type="file" accept="image/*" hidden><label>${t('under')}<input class="line" maxlength="14" spellcheck="false" autocomplete="off"></label><button class="tiny">${t('tiny')}</button><p>${t('onlyyou')}</p><button class="go">${t('done')}</button></div>`;
      const q = (s) => box.querySelector(s), cv = q('canvas'), f = q('input[type=file]'), li = q('.line'), show = () => { W.draw(cv.getContext('2d'), 240, 360); q('.pickpic').textContent = t(mine ? 'otherpic' : 'mypic'); li.parentElement.style.visibility = q('.tiny').style.visibility = mine ? '' : 'hidden'; }; li.value = mine ? mine.line : '';
      const was = redraw; redraw = () => { was(); if (cv.isConnected) show(); };
      q('.pickpic').onclick = () => f.click(); f.onchange = async () => { const file = f.files[0]; f.value = ''; if (!file) return; try { const pic = await fileToJpeg(file); set({ pic, line: line(li.value) }); show(); li.focus(); } catch { q('p').textContent = t('nopic'); } };
      li.oninput = () => { if (mine) set({ pic: mine.pic, line: line(li.value) }); }; li.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter' || e.key === 'Escape') q('.go').click(); }; q('.tiny').onclick = () => { li.value = ''; set(null); show(); }; q('.go').onclick = () => { redraw = was; close(); }; show();
    },
  };
  return W;
}
