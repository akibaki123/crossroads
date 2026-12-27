// The lamp over a table that is being played is brighter and the others go down a little (pure: test/house-touch.mjs). uses: what each person in the house is at; bil: the billiards' state.
export const LIT = { UP: 1.45, DOWN: 0.5 };
export function lit(uses, bil) {
  const h = uses.some((u) => u && /^sala\/hokej\d$/.test(u)), b = !!bil && bil.ph === 'p' && (!!bil.seat[0] || !!bil.seat[1]);
  const of = (mine, other) => (mine ? LIT.UP : other ? LIT.DOWN : 1); return { hokej: of(h, b), bilijar: of(b, h) };
}
