// What stands about in the town but belongs to a game somewhere else: looked at from near while it isn't being played, the word at the dot says what it is and whose. Nothing to press. A game's part gets a line here.
// at: its middle (metres in the bay); up: only when he looks up so steeply; r: from how near (m from it, on the ground); busy(state): it is being played now, nothing is said
import { SPOTS } from '../spots.js';
const wheel = (s) => !!(s && s.b), T = SPOTS.treasure, F = SPOTS.icefishing, D = SPOTS.dig, turn = (s, x, z) => [s.at[0] + x * Math.cos(s.yaw) + z * Math.sin(s.yaw), s.at[1], s.at[2] - x * Math.sin(s.yaw) + z * Math.cos(s.yaw)];
export const SIGNS = [
  { id: 'dig', of: 'treasure', at: D.at, r: 6.6, busy: wheel, word: ['bonus TOČKA BLAGA: ovde kopaš kad točak stane na MAPU', 'a bonus of the TREASURE WHEEL: you dig here when the wheel stops on MAP'] },
  { id: 'mine', of: 'treasure', at: [8.76, 0.2, 34.5], r: 7.2, busy: wheel, word: ['bonus TOČKA BLAGA: u ove tunele ulaziš kad točak stane na RUDNIK', 'a bonus of the TREASURE WHEEL: you go into these tunnels when the wheel stops on MINE'] },
  { id: 'holes', of: 'treasure', at: turn(T, 0, 1.14), r: 3.1, busy: wheel, word: ['bonus TOČKA BLAGA: u ove rupe vulkan baca stene kad točak stane na VULKAN', 'a bonus of the TREASURE WHEEL: the volcano throws rocks into these holes when the wheel stops on VOLCANO'] },
  { id: 'ladder', of: 'treasure', at: turn(T, 0, -0.2), r: 10, busy: wheel, word: ['bonus TOČKA BLAGA: uz merdevine se penješ kad točak stane na PLEN', 'a bonus of the TREASURE WHEEL: you climb the ladder when the wheel stops on LOOT'], up: 0.2 },
  { id: 'icehole', of: 'icefishing', at: F.at, r: 4.6, word: ['rupa PECANJA NA LEDU: ulaže se za stolom pored nje, točak kaže koja riba izlazi', 'the hole of ICE FISHING: one bets at the table beside it, the wheel says which fish comes out'] },
];
// word({ x, y, z, fx, fz, pitch: which way he looks, sunk, on }): the line, or ''
export function signsOf({ spots, machine, w }) {
  return { list: SIGNS, word(q) {
    if (!q.on) return ''; let best = null, bd = 1e9;
    for (const s of SIGNS) { if (!spots[s.of]) continue; const X = s.at[0] - q.x, Z = s.at[2] - q.z, l = Math.hypot(X, Z); if (l > s.r || Math.abs(s.at[1] - q.sunk - q.y) > 1.6 || (l > 0.6 && (X * q.fx + Z * q.fz) / l < 0.72)) continue; if (s.up ? q.pitch < s.up : q.pitch > 0.35) continue; const M = machine(s.of); if (s.busy && M && s.busy(M.state)) continue; if (l < bd) { bd = l; best = s; } }
    return best ? `<small>${w(best.word)}</small>` : '';
  } };
}
