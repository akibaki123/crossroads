// WHO HOLDS WHAT, for the whole house (state.held: { [his id]: the thing's id }; empty hands: he isn't in it), in the one order of things (acts 'house/held', { w }). Whoever wants to know asks this and nothing else. Pure.
export const start = () => ({});
// -> { was, now } or null: nothing changed
export function rule(S, m, id) { const w = typeof m.w === 'string' && /^[a-z0-9]{1,20}$/.test(m.w) ? m.w : '', was = S[id] || ''; if (w === was) return null; if (w) S[id] = w; else delete S[id]; return { was, now: w }; }
export const gone = (S, id) => { delete S[id]; };
