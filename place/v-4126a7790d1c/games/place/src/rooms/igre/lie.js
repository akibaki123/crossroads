// PLACES TO LIE: E, and he lies back; the mouse moves only his head, his eyes start on the screen or the fire. One line each: hips [x, z] and how high they are, which way his feet point (yaw), how far
// his back is up (0 flat, 1 sitting), how much lower his feet lie than his hips (sink), where he comes from and gets up to. The body for him and for everybody who sees him is `Lier`.
import { DOWN, SOFA, HIGH, BERTH, ROUND } from './pieces.js';
const PI = Math.PI, spots = {
  deep0: { at: [-0.05, 1.42], y: SOFA.y + SOFA.seat, yaw: PI, up: 0.52, from: [-0.05, 0.56], floor: DOWN.ring },
  deep1: { at: [0.6, 1.42], y: SOFA.y + SOFA.seat, yaw: PI, up: 0.46, from: [0.6, 0.56], floor: DOWN.ring },
  high0: { at: [-2.95, 3.3], y: HIGH.y + HIGH.seat, yaw: PI, up: 0.55, from: [-0.5, 2.85], floor: DOWN.in, reach: 2.9 },
  high1: { at: [-1.78, 3.3], y: HIGH.y + HIGH.seat, yaw: PI, up: 0.5, from: [-0.5, 2.85], floor: DOWN.in, reach: 2.4 },
  berth: { at: [3.06, 0.2], y: BERTH.y + 0.17, yaw: PI, up: 0.5, from: [2.3, -0.3], floor: DOWN.ring },
  round: { at: [ROUND.x + 0.02, ROUND.z + 0.18], y: ROUND.y + 0.3, yaw: PI * 1.12, up: 0.6, sink: 0.13, from: [ROUND.x - 0.62, ROUND.z + 0.72], floor: DOWN.ring },
};
export const LIES = {}; for (const n in spots) { const q = spots[n], [x, z] = q.at, [a, b] = q.from; LIES[n] = { kind: 'play', free: true, act: 'lie', lie: q, at: [x, q.y + 0.12, z], stand: [x, z, q.floor], yaw: q.yaw, size: 0.42, reach: q.reach || 2.0, up: [a, b], how: '', nod: 0, view: { y: q.y - q.floor + 0.34 + 0.24 * q.up, out: -0.3, pitch: 0.02, fov: 66 } }; }
