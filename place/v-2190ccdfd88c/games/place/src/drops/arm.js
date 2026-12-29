// A COIN READY IN HIS HAND: held out by its edge before him, the way it leaves the hand (gait.js "toss"). Any sign or a throw takes the hand; the coin is drawn by index.js only while the fingers are round it.
export function coinArm(b, a, i, g, rt) {
  if (i === 0) return undefined; if (b.sg) return undefined; const me = b.mine, hc = b.k.hc, n = Math.sin(b.nod), r = b.B.headR, br = 0.004 * Math.sin(b.T * 1.6); g.on = 1;
  g.W.set(me ? -0.15 : -r * 1.5, 0, me ? 0.5 : r * 2.1).applyMatrix4(rt).add(hc); g.W.y = hc.y + (me ? -0.2 - n * 0.5 : -r * 2.6) + br; g.Z.set(...(me ? [0.3, 0.85 - n, 0.45] : [0.22, 0.5, 1])).applyMatrix4(rt).normalize(); g.Y.set(...(me ? [-0.5, 0.35, -0.8] : [-0.85, 0.5, -0.1])).applyMatrix4(rt).normalize(); g.shape = 'novcic'; return g;
}
