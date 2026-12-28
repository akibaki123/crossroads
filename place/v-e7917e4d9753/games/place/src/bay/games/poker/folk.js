// WHAT THE PEOPLE AT THE POKER TABLE DO with their arms and faces: they look at their cards, think each in his own way, put their chips in, knock for a check, throw the cards away, rake in what they have won; and the small sign that
// gives them away. The bodies are the crowd's (crowd/look.js, acts); here only the angles of those who sit at this table are changed. Where a wrist has to be is worked out on the body itself.
import { ANGLE, turn } from '../../crowd/look.js';
import { CHAIR, TOP } from './seats.js';
const { CP, CY, HP, HY, UL, OL, LL, UR, OR, LR, OPEN } = ANGLE, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const M = [0, 1, 2, 3].map(() => new Float64Array(12)), found = new Map();
function wrist(b, side, lift, cp, a, o, l) { const [B0, B1, B3, B4] = M, J = b.J, L = side > 0; B0.fill(0); B0[0] = B0[5] = B0[10] = 1; B0[7] = lift; turn(B1, B0, J[1], cp, 0, 0); turn(B3, B1, J[L ? 3 : 5], -a, 0, L ? o : -o); turn(B4, B3, J[L ? 4 : 6], -l, 0, (l > 1.6 ? -0.35 : -0.12 * l) * (L ? 1 : -1)); const W = b.W[L ? 0 : 1], E = J[L ? 4 : 6], at = (m, q) => [0, 4, 8].map((i) => m[i] * q[0] + m[i + 1] * q[1] + m[i + 2] * q[2] + m[i + 3]); return [at(B4, W), at(B3, E)]; }
// the angles of one arm that bring his wrist to (x to his left, y up, z before him), his elbow over the rail
export function reach(b, side, lift, cp, x, y, z) {
  const key = [b.id, side, lift, cp, x, y, z].map((v) => (typeof v === 'number' ? Math.round(v * 50) : v)).join(); let r = found.get(key); if (r) return r; const cost = (q) => { const [w, e] = wrist(b, side, lift, cp, ...q); return (w[0] - x) ** 2 + (w[1] - y) ** 2 * 1.6 + (w[2] - z) ** 2 + (e[2] > CHAIR - 0.1 ? Math.max(0, TOP + 0.05 - e[1]) ** 2 * 4 : 0) + 0.12 * Math.max(0, w[1] - e[1] + 0.02) ** 2 + 0.0004 * q[1] * q[1]; };
  r = [0.8, 0.05, 0.8]; let c = cost(r); for (let s = 0.4; s > 0.012; s *= 0.6) for (let k = 0; k < 6; k++) { let better = false; for (let i = 0; i < 3; i++) for (const d of [s, -s]) { const q = r.slice(); q[i] = clamp(q[i] + d, i ? (i > 1 ? 0 : -0.55) : -0.4, i === 1 ? 0.9 : 2.3); const v = cost(q); if (v < c) { c = v; r = q; better = true; } } if (!better) break; }
  if (found.size > 1500) found.clear(); found.set(key, r); return r;
}
// one of them. do: 'wait' | 'out' (has thrown his cards away) | 'peek' | 'think' | 'bet' | 'call' | 'knock' | 'fold' | 'win'   since when (t), to: [d, u] where his hand goes, sign: what gives him away, eyes: which way he looks (radians from straight ahead)
export class Player {
  constructor(kind) { Object.assign(this, { kind, do: 'wait', at: 0, sign: 0, eyes: 0, d: 0.3, t: 0, seen: 0 }); this.f = (g, o) => this.pose(g, o); }
  set(what, o = {}) { this.do = what; this.at = this.t; Object.assign(this, { sign: 0, d: 0.3, ...o }); }
  pose(g, { t, b, k, lift, up }) {
    this.t = t; void up; const s = t - this.at, K = this.kind, hand = (side, d, u, h = 0.03) => { const [a, o, l] = reach(b, side, lift, g[CP], -u / k, (TOP + h + 0.035) / k, (CHAIR + d - 0.1) / k); if (side > 0) { g[UL] = a; g[OL] = o; g[LL] = l; } else { g[UR] = a; g[OR] = o; g[LR] = l; } }, slow = Math.sin(t * 0.45), rest = () => { hand(1, 0.13, -0.18, 0.045); hand(-1, 0.11, 0.09, 0.045); };
    g[HY] = clamp(this.eyes, -1.1, 1.1) * 0.8; g[CP] = 0.1 + Math.sin(t * 1.4) * 0.01; g[HP] = 0.12; let rate = 7;
    switch (this.do) {
      case 'out': g[CP] = -0.01; g[HP] = 0.04; hand(1, 0.13, -0.2, 0.05); hand(-1, 0.13, 0.1, 0.05); break;
      case 'peek': g[CP] = 0.3; g[HP] = 0.5; g[HY] = 0; hand(1, 0.17, -0.07, 0.05); hand(-1, 0.17, 0.07, 0.05); break;
      case 'think': rest();
        if (K === 'tight') { g[UR] = 1.05; g[OR] = -0.25; g[LR] = 2.25; g[CP] = 0.22; g[HP] = 0.28; g[HY] *= 0.4; }                                  // (a hand at his chin, bent over)
        else if (K === 'loose') { hand(-1, 0.19, 0.2, 0.11 + Math.max(0, Math.sin(t * 7)) * 0.05); g[HY] = slow * 0.7; g[HP] = 0.05; }                // (lets his chips fall, looks round the table)
        else if (K === 'bluff') { g[CP] = -0.04; g[HP] = -0.02; g[HY] = this.eyes * 0.35 + slow * 0.2; hand(-1, 0.18, 0.2, 0.11 + Math.max(0, Math.sin(t * 5)) * 0.03); }   // (at his ease, leaning back)
        else if (K === 'nervous') { hand(-1, 0.12, 0.12, 0.03 + Math.max(0, Math.sin(t * 13)) * 0.02); g[HY] = Math.sin(t * 2.3) * 0.5; g[HP] = 0.2; g[CP] = 0.18; }           // (his fingers drum, his eyes run)
        else { g[HP] = 0.3 + slow * 0.05; g[CP] = 0.16; g[HY] *= 0.6; }
        if (this.sign === 1) { // he has something
          if (K === 'tight') { g[CP] = -0.1; g[HP] = -0.02; g[HY] = this.eyes * 0.9; hand(1, 0.12, -0.12); hand(-1, 0.12, 0.12); }                    // sits up straight, both hands on the table
          else if (K === 'loose') { g[HP] = 0.62; g[HY] = -0.35; g[CP] = 0.2; hand(-1, 0.19, 0.2, 0.11); }                                            // stops looking round: down at his chips
          else if (K === 'nervous') { const q = Math.sin(t * 34) * 0.05; g[HY] = 0; g[HP] = 0.42; hand(1, 0.17, -0.07, 0.06); hand(-1, 0.17, 0.07, 0.06); g[LL] += q; g[LR] -= q; g[UL] += q * 0.5; rate = 40; }   // holds his cards, the hands shake
          else { g[HP] = Math.sin(s * 3) > 0.4 ? 0.6 : 0.2; g[HY] = -0.3; }                                                                         // one quick look at his chips
        } else if (this.sign === 2) { g[CP] = 0.42; g[HP] = -0.24; g[HY] = this.eyes; hand(1, 0.16, -0.2); hand(-1, 0.16, 0.2); }                      // the bluffer: leans in and stares at you
        break;
      case 'bet': case 'call': { const u = clamp((s - 0.12) / 0.3, 0, 1), d = 0.17 + (this.d - 0.17) * u; g[CP] = 0.16 + d * 0.62; g[HP] = 0.05; hand(1, 0.1, -0.15); hand(-1, d - 0.04, 0.17 * (1 - u) + 0.02, 0.06); rate = 16; if (s > 0.75) this.set('wait'); break; }
      case 'knock': g[CP] = 0.14; hand(1, 0.1, -0.15); hand(-1, 0.26, 0.1, 0.02 + Math.abs(Math.cos(s * 11)) * 0.09 * (s < 0.6 ? 1 : 0)); rate = 26; if (s > 0.75) this.set('wait'); break;
      case 'fold': { const u = clamp(s / 0.25, 0, 1); g[CP] = 0.16 + u * 0.12; hand(1, 0.1, -0.15); hand(-1, 0.16 + u * 0.16, 0.03, 0.04 + u * 0.03); rate = 16; if (s > 0.55) this.set('out'); break; }
      case 'win': { const u = clamp((s - 0.35) / 0.5, 0, 1), d = this.d * (1 - u) + 0.17 * u; g[CP] = 0.16 + d * 0.62; g[HP] = -0.02; g[OPEN] = 0.35; hand(1, d, -0.12, 0.05); hand(-1, d, 0.12, 0.05); rate = 12; if (s > 1.8) this.set('wait'); break; }
      default: rest(); if (this.sign === 0 && K === 'nervous') g[HY] += Math.sin(t * 1.9) * 0.2;
    }
    return this.seen++ < 4 ? 1e3 : rate;   // (at once, the first time: nobody's fingers come up through the table)
  }
}
