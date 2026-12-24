/* Opens Tire full screen over the page that loads this file, and closes it again. How to use it: README.txt beside it.
     const pc = TirePC.open({ track: 51, name: 'Ana', onOpen, onClose, onFinish, onCrash, onTick, onMessage });   pc.close(); pc.pause(); pc.resume(); */
window.TirePC = (() => {
  const BASE = (document.currentScript && document.currentScript.src) || new URL('tire-pc.js', location.href).href;
  let now = null;
  function open(o) {
    o = o || {}; if (now) return now;
    const box = document.createElement('div'), back = document.activeElement; let frame = null, over = false, riding = false;
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Tire');
    box.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:#0c1626;color:#fff;display:flex;align-items:center;justify-content:center;font:400 18px/1.5 system-ui,sans-serif';
    const call = (f, d) => { if (typeof f === 'function') try { f(d); } catch (e) { console.error(e); } };
    const style = 'font:600 17px/1 system-ui,sans-serif;padding:13px 18px;border-radius:5px;border:0;cursor:pointer;margin-right:10px;';
    const btn = (t, main, f) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.style.cssText = style + (main ? 'background:#f5c431;color:#16202f' : 'background:#2c3a50;color:#fff'); b.addEventListener('click', f); return b; };
    const post = t => { if (frame && frame.contentWindow) frame.contentWindow.postMessage({ type: 'tire:' + t }, '*'); };
    function close() { if (over) return; over = true; removeEventListener('message', hear); removeEventListener('keydown', esc, true); const was = !!frame; if (frame) frame.remove(); box.remove(); now = null; if (back && back.focus) try { back.focus(); } catch (e) {} if (was) call(o.onClose); }
    function esc(e) { if (!riding && e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); } }
    function hear(e) {
      if (!frame || e.source !== frame.contentWindow || !e.data || typeof e.data.type !== 'string' || e.data.type.slice(0, 5) !== 'tire:') return;
      const m = e.data, k = m.type.slice(5); call(o.onMessage, m);
      if (k === 'start') { riding = true; leave.remove(); } else if (k === 'tick') call(o.onTick, m); else if (k === 'crash') call(o.onCrash, m); else if (k === 'finish') call(o.onFinish, m); else if (k === 'exit') close();
      if (k === 'ready') focusIt();
    }
    const focusIt = () => { if (frame) { frame.focus(); try { frame.contentWindow.focus(); } catch (e) {} } };
    const leave = btn('Get up', false, close); leave.style.cssText += ';position:absolute;top:18px;right:8px;z-index:1';
    function start() {
      if (over || frame) return; box.textContent = ''; call(o.onOpen);
      frame = document.createElement('iframe'); frame.title = 'Tire'; frame.allow = 'autoplay *; fullscreen *; focus-without-user-activation *'; if (o.sandbox !== false && location.protocol !== 'file:') frame.setAttribute('sandbox', 'allow-scripts allow-pointer-lock');   // (closed off, the browser can run Tire beside this page instead of inside it: this page doesn't freeze while Tire loads)
      frame.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border:0';
      const u = new URL(o.url || 'index.html', BASE); u.hash = 'track=' + (o.track || 51) + (o.stretch ? '&stretch=' + o.stretch : '') + (o.area ? '&area=' + o.area : '') + (o.all ? '&all=1' : '') + '&bar=1&name=' + encodeURIComponent(o.name || '');
      frame.src = u.href; box.append(frame, leave); focusIt();
    }
    if (document.pointerLockElement) document.exitPointerLock();
    addEventListener('message', hear); addEventListener('keydown', esc, true); document.body.appendChild(box);
    if (o.warn === false) start(); else { const c = document.createElement('div'); c.style.cssText = 'width:min(440px,90vw)'; const p = document.createElement('p'); p.textContent = 'Tire is heavy: it wants a good graphics card and takes a while to load.'; p.style.margin = '0 0 18px'; const go = btn('Open it', true, start); c.append(p, go, btn('Never mind', false, close)); box.appendChild(c); go.focus(); }
    return now = { close, pause: () => post('pause'), resume: () => post('resume'), get frame() { return frame; } };
  }
  return { open };
})();
