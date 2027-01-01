// HIS CHANGES. He plays, presses N, turns things off, down or up, and "copy my changes" gives him one line; paste it into HIS below (later lines win). 1 is as made, 0 is off.
export const HIS = `
`;
export const parse = (s) => { const o = {}; for (const [, k, v] of String(s).matchAll(/([a-z][a-z0-9_]*)\s*[ :=]\s*(off|\d+(?:\.\d+)?)/g)) o[k] = v === 'off' ? 0 : Math.min(4, +v); return o; };
export const text = (o) => 'bay sounds: ' + Object.entries(o).map(([k, v]) => `${k} ${v ? Math.round(v * 100) / 100 : 'off'}`).join(', ');
