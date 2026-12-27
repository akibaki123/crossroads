// THE DART AND THE HAND ON IT (pure): the dart's own shape as a line of radii from its tip, and how thumb, index and middle finger hold it, fitted on the drawn hand's skin by tools/pikado-grip.mjs.
export const DART = { long: 0.148, point: 0.03, barrel: 0.082, shaft: 0.12, grip: 0.058, wing: 0.0175 };   // m from the tip: where the steel ends, the barrel, the shaft; where he holds it; how far out a flight reaches
export const radius = (s) => (s < 0 ? 0 : s < DART.point ? 0.0006 + 0.0006 * s / DART.point : s < DART.barrel ? 0.0034 : s < DART.shaft - 0.012 ? 0.0024 : 0.0024 + (DART.wing - 0.0024) * Math.min(1, (s - DART.shaft + 0.012) / 0.014));
// a right hand's own frame (hand-rig.js): the tip, and which way the tail goes from it
export const HOLD = { pose: [0.7588, 0.4671, 0.1136, 0.8548, 0.5519, 0.2519, 0.2478, 0.4377, 0.0415, 0.6059, 0.3417, 0.1547, 0.402, -0.0264, 0.4729, -3.0249, -0.0072, -0.2205], tip: [-0.0323, -0.0643, 0.0961], dir: [0.9754, -0.0112, 0.22] };
// the same hand a moment after: the fingers open and the dart is gone
export const OPEN = HOLD.pose.map((v, i) => (i < 12 ? v * [0.35, 0.6, 0.8][i % 3] : i === 14 ? v + 0.42 : v));
