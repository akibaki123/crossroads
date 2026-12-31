// WHERE IT IS PLAYED in the kladionica, in the shop's own frame (sketch units: x -10 the window to the ice, z 7 the street; place/kladionica.js draws after these, spots.js and look.js sit after them). Pure numbers, nothing imported: spots.js reads it.
const S = 0.73; export const SHOP = { x: -29.5, z: 3, yaw: 0.7, y: 0.88 };
export const TOP = 1.16, CHAIR = 0.78, REACH = 0.85, GAP = 1.45, SIDE = 0.55;   // the tables' top, a chair's seat; from a chair's middle to the middle of his pad; between two who sit side by side; from a chair's middle to the table's edge
// tables: x, z the middle, d across, l along z; sides: which way who sits there looks (-1: to the window, 1: to the inner wall)
export const TABLES = [{ x: -7.35, z: -0.4, d: 1.0, l: 3.0, sides: [-1] }, { x: -0.6, z: 1.6, d: 1.75, l: 3.0, sides: [1, -1] }, { x: 0.85, z: 4.7, d: 1.0, l: 3.0, sides: [-1] }, { x: 5.35, z: -0.4, d: 1.75, l: 3.0, sides: [1, -1] }];
// the counter's window UPLATA: one stands there
export const COUNTER = { x: -7.1, z: -3.05, gap: 1.72, pad: -4.12, top: 1.42 };
// screens: the middle of the glass, w wide, h high, yaw the way it looks (in the shop's frame)
export const TVS = [{ x: -9.72, y: 3.16, z: -1.5, w: 4.8, h: 2.7, yaw: Math.PI / 2 }, { x: 9.72, y: 3.16, z: -1.75, w: 4.8, h: 2.7, yaw: -Math.PI / 2 }, { x: -7.6, y: 3.76, z: -6.67, w: 2.55, h: 1.434, yaw: 0 }];
export const world = (x, y, z) => { const c = Math.cos(SHOP.yaw), n = Math.sin(SHOP.yaw); return [(SHOP.x + x * c + z * n) * S, SHOP.y + y * S, (SHOP.z - x * n + z * c) * S]; };
const r = (v) => Math.round(v * 1000) / 1000, wrap = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
// every place for two: { id, seats: [[x, z] chairs], pads: [[x, y, z]], look: the way they look (shop's frame), tv: which screen, stand: on their feet }
export const PLACES = [];
TABLES.forEach((t, i) => t.sides.forEach((s) => { const cx = t.x - s * (t.d / 2 + SIDE), L = [-GAP / 2, GAP / 2]; PLACES.push({ id: `lucky${i + 1}${s < 0 ? 'a' : 'b'}`, seats: L.map((q) => [cx, t.z + q]), pads: L.map((q) => [cx + s * REACH, TOP, t.z + q]), look: s < 0 ? -Math.PI / 2 : Math.PI / 2, tv: s < 0 ? 0 : 1 }); }));
PLACES.push({ id: 'luckyc', seats: [-1, 1].map((q) => [COUNTER.x + q * COUNTER.gap / 2, COUNTER.z]), pads: [-1, 1].map((q) => [COUNTER.x + q * COUNTER.gap / 2, COUNTER.top, COUNTER.pad]), look: Math.PI, tv: 2, stand: true });
export const SPOT_IDS = PLACES.map((p) => p.id);
// as spots.js has them: metres; at: on the floor between the two pads, yaw towards who sits there
export const L6_SPOTS = Object.fromEntries(PLACES.map((p) => {
  const m = (i) => (p.pads[0][i] + p.pads[1][i]) / 2, at = world(m(0), 0, m(2)), yaw = wrap(SHOP.yaw + p.look + Math.PI), face = wrap(SHOP.yaw + p.look), stand = p.seats.map(([x, z]) => { const q = world(x, 0, z); return [r(q[0]), r(q[2])]; }), c = (p.seats[0][0] + p.seats[1][0]) / 2, d = (p.seats[0][1] + p.seats[1][1]) / 2, tv = TVS[p.tv];
  return [p.id, { at: [r(at[0]), SHOP.y, r(at[2])], yaw: r(yaw), size: [2.1, 1.2, 0.5], stand, face: [r(face), r(face)], view: { at: world(c, 1.8, d).map(r), look: world(tv.x, tv.y - 1, tv.z).map(r) } }];
}));

// HIS PLACE AT THE TABLE, in metres: the form and the rack for four slips beside it lie on one slope before him. onPad: a point of the slope (u to his right, v up along it, o out of it, metres from the form's middle) in the shop's frame, sketch units; place/kladionica.js builds the wood under it, town.js lays the paper on it
export const PAD = { w: 0.58, h: 0.372, tilt: 58 * Math.PI / 180, up: 0.173, rack: -0.418 }, STRIP = { w: 0.21, h: 0.084, gap: 0.0925 };
export function onPad(p, i, u, v, o = 0) { const [x, y, z] = p.pads[i], s = Math.sin(p.look), c = Math.cos(p.look), sn = Math.sin(PAD.tilt), cs = Math.cos(PAD.tilt), f = v * cs - o * sn; return [x + (-c * u + s * f) / S, y + (PAD.up + v * sn + o * cs) / S, z + (s * u + c * f) / S]; }
