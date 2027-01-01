// WHICH BUILD THIS IS, and its files. On the public page every build lies in a folder of its own named by what is in it (scripts/public-bundle-place.mjs: v-<hash>/), so an old page can never load a new
// file nor a new page an old one. index.html names the folder; build.json beside it says which one is newest. Here: a page that was given an old index.html from the browser's ten-minute memory goes to the
// new one by itself at the start screen, and later knows of it (keepFiles gives back `want()`; when the house goes over: update.js); and the file keeper (sw.js) holds a build's files for good, so a second evening asks the server for two small files.
// Switch: ?nosw (no file keeper, and an old one is sent away).
const meta = typeof document !== 'undefined' && document.querySelector('meta[name="place-build"]'), [id = '', at = 0] = meta ? meta.content.split(' ') : [];
export const build = { id, at: Number(at) || 0 };
// -> { want(): the time of a newer build that is out, 0: none · late(): he has just gone for it and still got the old one (the server's own memory: up to ten minutes) · went(): he goes for it now · look() }
export function keepFiles({ params, title, tell }) {
  let new_ = null; const K = 'game-review/place/went', N = { want: () => (new_ ? new_.at : 0), late: () => { try { const w = JSON.parse(sessionStorage.getItem(K)); return !!w && !!new_ && w.id === new_.id && Date.now() - w.at < 60000; } catch { return false; } }, went: () => { try { sessionStorage.setItem(K, JSON.stringify({ id: new_ && new_.id, at: Date.now() })); } catch { /* it may try again at once */ } }, look() {} };
  if (!id) return N; const top = new URL('./', location.href.split(/[?#]/)[0]); let told = false; // (in the repo there is no build: nothing of this runs)
  async function look() {
    try {
      const b = await (await fetch(new URL('build.json', top), { cache: 'no-store' })).json(); if (!b || !b.id || b.id === id || !(b.at > build.at)) return;
      new_ = { id: b.id, at: b.at }; if (title() && !N.late()) { N.went(); location.reload(); return; } if (!told) { told = true; tell(); }
    } catch { /* no line: the next look */ }
  }
  N.look = look; look(); setInterval(look, 120000); let looked = 0; addEventListener('focus', () => { if (title() || Date.now() - looked > 20000) { looked = Date.now(); look(); } });
  const S = navigator.serviceWorker; if (!S) return N; if (params.has('nosw')) { S.getRegistration(top).then((r) => r && r.unregister()).catch(() => {}); return N; }
  S.register(new URL('sw.js', top), { updateViaCache: 'none' }).then(() => S.ready).then((r) => { const say = () => r.active && r.active.postMessage({ keep: id }); setTimeout(say, 20000); }).catch(() => { /* the browser's own memory does */ }); return N;
}
