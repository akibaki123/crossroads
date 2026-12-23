TIRE ON A PC (one stretch of the Reef, build 571be03d4c)

Put this whole folder on your site, next to your page. Load tire-pc.js, then open Tire when somebody sits down:

  <script src="tire/tire-pc.js"></script>

  const pc = TirePC.open({
    track: 51,                  // 1 to 999999: the same number is the same track for everybody
    name: 'Ana',                // shown on Tire's cards, sent back with every message
    onOpen()    { },            // Tire is about to load: STOP drawing your own 3D page here, keep the connection going
    onClose()   { },            // the player got up: start drawing again, give the keys back
    onFinish(m) { },            // m.time in seconds, m.name, m.track, m.falls, m.deaths
    onCrash(m)  { },            // m.kind: 'fell' or 'died'
    onTick(m)   { },            // twice a second: m.time, m.distance, m.length (metres), m.speed (km/h)
  });
  pc.pause(); pc.resume(); pc.close();

Also: stretch 1 to 5 (another part of the same track number, 1 if left out), warn: false (no "Tire is heavy" question first), onMessage(m)
(everything, m.type = 'tire:...': hello, loading, ready, start, tick, crash, finish, paused, resumed, exit, error).

What Tire does by itself
- Nothing loads until the player presses "Open it".
- It drops into the ride when it's ready. Esc pauses; the pause card has Keep riding, Start over, Get up. A pause stops its drawing and physics.
- Getting up frees its memory. A ride that isn't finished is gone. onClose comes however it ends.

What your page has to do
- Really stop drawing in onOpen (skip your render call), not just hide it: otherwise the graphics card draws both.
- Let go of every held key in onOpen: your page gets no key-up while Tire has the keyboard.
- Don't trust a time for anything that matters: it comes from the player's own browser.
- If your site sends a Content-Security-Policy, it has to allow frames, inline scripts and data: fonts for this folder.

Leave the sandbox on (it is by default): it lets the browser run Tire beside your page, so your page doesn't freeze while Tire loads.
try.html is a stand-in page to try it with. CREDITS.txt has to stay with the folder.
