// An eye drawn to where it should be without swinging past, worked out exactly: right for a step of any length. (Added up step by step it flew off to the sky when a machine was caught up in long steps, after another window: his 28 Dec 21:26.)
// cur, vel: arrays of n numbers; to: where; k: how hard it is drawn (1/s)
export function spring(cur, vel, to, k, dt, n = cur.length) { const e = Math.exp(-k * dt); for (let i = 0; i < n; i++) { const d = cur[i] - to[i], t = (vel[i] + k * d) * dt; cur[i] = to[i] + (d + t) * e; vel[i] = (vel[i] - k * t) * e; } }
