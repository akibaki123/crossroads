// WHICH BUILD THIS IS, and its files. On the public page every build lies in a folder of its own named by what is in it (scripts/public-bundle-place.mjs: v-<hash>/), so an old page can never load a new
// file nor a new page an old one. index.html names the folder; build.json beside it says which one is newest. Here: a page that was given an old index.html from the browser's ten-minute memory goes to the
// new one by itself at the start screen, and says so later; and the file keeper (sw.js) holds a build's files for good, so a second evening asks the server for two small files.
// Switch: ?nosw (no file keeper, and an old one is sent away).
const meta = typeof document !== 'undefined' && document.querySelector('meta[name="place-build"]'), [id = '', at = 0] = meta ? meta.content.split(' ') : [];
export const build = { id, at: Number(at) || 0 };
export function keepFiles({ params, title, tell }) {
  if (!id) return; const top = new URL('./', location.href.split(/[?#]/)[0]); let told = false; // (in the repo there is no build: nothing of this runs)
  async function look() {
    try {
      const b = await (await fetch(new URL('build.json', top), { cache: 'no-store' })).json(); if (!b || !b.id || b.id === id || !(b.at > build.at)) return;
      let went = ''; try { went = sessionStorage.getItem('game-review/place/went'); sessionStorage.setItem('game-review/place/went', b.id); } catch { went = b.id; }
      if (title() && went !== b.id) { location.reload(); return; } if (!told) { told = true; tell(); }
    } catch { /* no line: the next look */ }
  }
  look(); setInterval(look, 300000); addEventListener('focus', () => { if (title()) look(); });
  const S = navigator.serviceWorker; if (!S) return; if (params.has('nosw')) { S.getRegistration(top).then((r) => r && r.unregister()).catch(() => {}); return; }
  S.register(new URL('sw.js', top), { updateViaCache: 'none' }).then(() => S.ready).then((r) => { const say = () => r.active && r.active.postMessage({ keep: id }); setTimeout(say, 20000); }).catch(() => { /* the browser's own memory does */ });
}
