// The indicator over the broken lift (pure: test/house-touch.mjs): it wanders by itself, stops at floors no building has, comes back. A sum of the shared clock, the same on every screen. Nothing explains it.
export const LIFT_GOES = { SLOT: 37, REST: 9, STEP: 0.5, HOLD: 4, STOPS: [['13', 13], ['-7', -7], ['8½', 9], ['21', 21], ['-13', -13], ['??', 6], ['0,3', 1], ['-1½', -2]] };
export function liftAt(t) {
  const L = LIFT_GOES, slot = Math.floor(t / L.SLOT), u = t - slot * L.SLOT, [name, n] = L.STOPS[((slot % L.STOPS.length) + L.STOPS.length) % L.STOPS.length], go = Math.abs(n) * L.STEP, s = Math.sign(n), a = u - L.REST;
  if (a < 0) return { text: '0', dir: 0 }; if (a < go) return { text: String(s * Math.floor(a / L.STEP)), dir: s }; if (a < go + L.HOLD) return { text: name, dir: 0 };
  const b = a - go - L.HOLD; if (b < go) return { text: String(s * (Math.abs(n) - 1 - Math.floor(b / L.STEP))), dir: -s }; return { text: '0', dir: 0 };
}
