// HOW THE RIDE LOOKS. A look is a folder: its index.js gives one function, look({ way, THREE, breath, add }) -> { frame(t, dt, bench), light(t, bench), far, free }.
//   way: what happens (way.js): way.d.things says what is there, where, how big, when; way.pose(t), way.frame(metres) ... · add(mesh, from, to): it stands in the ride's metres and is drawn between
//   those seconds (left out: from when the far wall opens to the end) · breath(): await it between pieces · light(): { sky, hi, lo, lamps: [{ dir, color, power }] }: what falls on the people on the bench
//   · far: how far he sees (m) · inverse(m): the matrix from the house's metres to the ride's, once, for who lights in the ride's own · free(): lets go of what `add` doesn't know of.
// A new one beside the old: a folder here, a line below, `?ridelook=<name>`; `look: '<name>'` in the way's data makes it the one everybody gets. Nothing else changes: not the way, not the clock, not a second.
const LOOKS = { dusk: () => import('./dusk/index.js'), plain: () => import('./plain.js') };
export const lookOf = async (name) => (await (LOOKS[name] || LOOKS.dusk)()).default;
