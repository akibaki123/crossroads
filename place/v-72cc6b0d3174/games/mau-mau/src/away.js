// WAS THE PAGE AWAY? (the snap round's rule, 20 Dec; pure since 22 Dec, so test/faults-check.mjs runs it in Node.) No frame for longer than the gap means he
// was in another window or the tab slept: the first frame back puts the picture to now instead of playing what he missed (main.js, view.snapTo).
// The gap is GAP seconds when the page was hidden meanwhile; when it was not, it is also at least four of this machine's own usual frames, learnt from every
// gap, and two frames running are never both "back": a machine that takes 2 s a frame is slow, not away (there every frame was put to now, and his own cards
// never rose). A gap learnt this way is forgotten slowly, so one stall does not leave it long.
//   const A = createAway(clock); A.begin(gap, hiddenNow) at a frame's start -> away or not; A.end() at its end; A.hide() when the page is hidden;
//   A.now() between frames; A.gap() what it is now, s
export const SNAP_GAP = 1.5;
export function createAway(clock, { GAP = SNAP_GAP } = {}) {
  let typ = 1 / 60, last = clock(), hid = false, just = false;
  const A = {
    gap: () => (hid ? GAP : Math.max(GAP, 4 * typ)),
    hide: () => { hid = true; },
    now: () => (hid || !just) && clock() - last > A.gap(),
    begin(gap, hiddenNow = false) {
      const away = A.now();
      if (!hid && gap > 0) { const g = Math.min(gap, 3); typ += (g - typ) * (g > typ ? 0.3 : 0.05); }   // (it learns a slow machine within a few frames)
      just = away; hid = hiddenNow; return away;
    },
    end: () => { last = clock(); },
  };
  return A;
}
