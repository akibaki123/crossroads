// THE FRAME'S PICTURES (the room round, 20 Dec; his words: "if i was able to like choose a different picture every time but have that one as
// default that would be spectacular"): each player's own short list of pictures, in his own browser. The invented portrait (a goofy uncle in a
// suit, drawn in code: view/room/frame-art.js) is always the first of the list and cannot be removed; the pictures he adds come after it. The one
// he picked last is the default the next time. A picture is scaled to 256 px (longest side) and kept as a small JPEG data URL, so ten of them are
// well under half a megabyte of browser storage. Nothing here is sent anywhere by itself: online, the host's current picture is sent to the table
// (net/session.js sendFrame) and a friend can switch his own screen to his own list.
//   const F = loadFrames();            // { pics: [jpeg data URLs], last: index into [uncle, ...pics] }
//   addPic(F, url) / removePic(F, i) / pick(F, i) / nextIndex(F, i)  -> change F (and keep it valid); saveFrames(F) writes it
//   srcOf(F, i)                        // the picture to show: null = the invented portrait, else a JPEG data URL
//   fileToJpeg(file)                   // (the browser) a picked image file -> a small JPEG data URL
export const FRAME_KEY = 'game-review/mau-mau/frames';
// the second frame (the walls round, his "its gonna hold different picture"): the north wall's frame over the PC keeps its own list under its own key,
// its own invented default first (the seaside photo, view/room/frame-art.js seasideTex)
export const FRAME_KEYS = { S: FRAME_KEY, N: 'game-review/mau-mau/frames2' };
export const MAX_PICS = 10;      // a guess (his words did not say how many): the list holds this many, the oldest goes when an eleventh comes
export const PIC_PX = 256;

const okUrl = (s) => typeof s === 'string' && s.length < 120000 && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(s);
function clean(F) {
  const pics = (F && Array.isArray(F.pics) ? F.pics : []).filter(okUrl).slice(-MAX_PICS);
  const last = Number.isInteger(F && F.last) ? Math.max(0, Math.min(pics.length, F.last)) : 0;
  return { pics, last };
}
export function loadFrames(storage, key = FRAME_KEY) {
  try { const st = storage || (typeof localStorage !== 'undefined' ? localStorage : null); return clean(st ? JSON.parse(st.getItem(key) || 'null') : null); } catch { return clean(null); }
}
export function saveFrames(F, storage, key = FRAME_KEY) {
  try { const st = storage || (typeof localStorage !== 'undefined' ? localStorage : null); if (st) st.setItem(key, JSON.stringify({ pics: F.pics, last: F.last })); return true; } catch { return false; }   // (a full or blocked storage: the list lives for this visit)
}
export const count = (F) => F.pics.length + 1;                                   // the portrait and his pictures
export const srcOf = (F, i) => (i > 0 && i <= F.pics.length ? F.pics[i - 1] : null);
export const nextIndex = (F, i) => (i + 1) % count(F);
export function pick(F, i) { F.last = Math.max(0, Math.min(F.pics.length, i | 0)); return F; }
// a new picture goes to the end of the list and becomes the one in the frame (and so the default); a duplicate only moves the pick to it
export function addPic(F, url) {
  if (!okUrl(url)) return false;
  const at = F.pics.indexOf(url);
  if (at >= 0) { F.last = at + 1; return true; }
  F.pics.push(url); while (F.pics.length > MAX_PICS) F.pics.shift();
  F.last = F.pics.length; return true;
}
// his picture number i (1..) leaves the list; the frame goes to the picture before it (the portrait when it was the first)
export function removePic(F, i) {
  if (!(i >= 1 && i <= F.pics.length)) return false;
  F.pics.splice(i - 1, 1); F.last = Math.max(0, i - 1); return true;
}

// ---- (the browser) a picked file -> a 256 px JPEG data URL, small enough to send (net/session.js cleanJpeg takes under 120000 characters)
export async function fileToJpeg(file, maxPx = PIC_PX) {
  if (!file || !/^image\//.test(file.type || '')) throw new Error('not a picture');
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => no(new Error('the picture did not open')); im.src = url; });
    const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height; if (!w || !h) throw new Error('empty picture');
    const k = Math.min(1, maxPx / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
    for (const q of [0.85, 0.7, 0.55, 0.4]) { const u = c.toDataURL('image/jpeg', q); if (okUrl(u)) return u; }
    throw new Error('the picture is too big');
  } finally { URL.revokeObjectURL(url); }
}
