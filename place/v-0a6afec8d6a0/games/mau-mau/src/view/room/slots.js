// THE ROOM'S SLOTS AND THE WALL PLAN (the room round, 20 Dec; the walls round, 21 Dec; CONTRACT.md "Places", /home/claude/prompts/room-slots.md and
// room-walls.md). Pure data (no three.js, no DOM): the page, the lab panel and Node's checks all read it.
//
// The room is 6.0 x 6.0 m with a 2.6 m ceiling, centred on the table (the origin), in ROOM coordinates: x runs east, z runs south, y is up.
// A piece is built facing +z ("into the room") and the foundation puts it at its place in the plan, turned to face into the room: a piece on
// the south wall is turned half a turn, one on the west wall a quarter turn, and so on (yawOf).
// THE REAL ROOM (the walls round, his "Real room", 20 Dec 23:5x): the room is one room fixed to the even table, the same on every screen. Seat 0
// faces the south wall (the TV) at every count; every other seat faces the wall across from its own seat, as in life (realYaw below). Every wall
// holds as much as the TV wall. The lab's look buttons still turn the view to any wall, for judging.

export const LETTERS = ['a', 'b', 'c'];                   // the three versions; 'p' is the foundation's placeholder (always there)
export const PLACEHOLDER = 'p';

// every slot name, in the order the panel lists them; `kind`: 'group' (an Object3D), 'seat' (a BufferGeometry), 'mood' ({ look, lights }) or 'cloth' ({ dress(group, ctx), tris })
export const SLOTS = [
  { name: 'shell', kind: 'group', label: 'Shell' },
  { name: 'wallunit', kind: 'group', label: 'Wall unit' },
  { name: 'tv', kind: 'group', label: 'TV' },
  { name: 'sofa', kind: 'group', label: 'Sofa' },
  { name: 'kitchen', kind: 'seat', label: 'Kitchen chair', variants: 3 },
  { name: 'stool', kind: 'seat', label: 'Stool' },
  { name: 'armchair', kind: 'seat', label: 'Armchair' },
  { name: 'garden', kind: 'seat', label: 'Garden chair' },
  { name: 'lamps', kind: 'group', label: 'Lamps' },
  { name: 'frame', kind: 'group', label: 'Frame' },
  { name: 'clock', kind: 'group', label: 'Clock' },
  { name: 'cat', kind: 'group', label: 'Cat' },
  { name: 'cloth', kind: 'cloth', label: 'Table cloth' },   // (the cloth round, 20 Dec) what the table wears: a function that dresses the table's group (room/cloth)
  { name: 'mood', kind: 'mood', label: 'Mood (light)' },
  // the walls round (21 Dec): every wall as full as the TV wall
  { name: 'door', kind: 'group', label: 'Door' },
  { name: 'pc', kind: 'group', label: 'Old PC (CRT)' },
  { name: 'stove', kind: 'group', label: 'Wood stove' },
  { name: 'plates', kind: 'group', label: 'Souvenir plates' },
  { name: 'antlers', kind: 'group', label: 'Antlers' },
  { name: 'scarves', kind: 'group', label: 'Scarves' },
  { name: 'calendar', kind: 'group', label: 'Calendar' },
  { name: 'phone', kind: 'group', label: 'Phone table' },
  { name: 'slippers', kind: 'group', label: 'Slippers' },
  { name: 'socks', kind: 'group', label: 'Socks (radiator)' },
  { name: 'doily', kind: 'group', label: 'Doilies' },
];
// THE FREE THINGS (the walls round, his "let all agents build 2 things each themselves whatever it is ... whatever they want"): each builder's
// index.js exports `free1` and `free2` (build(THREE, kit, opts) -> a group with userData.proposal = { name, wall, along, y?, why }). They are
// not in the A/B/C picker: each is its own thing, on or off in the lab (all on). Picks line: `free:a1:off` turns one off.
// (A's free1, "Paprika i beli luk", is out at his word, 21 Dec 00:43: "remove the onions and the wood behind it thats the only really bad object for multiple reasons")
export const FREE = ['a2', 'b1', 'b2', 'c1', 'c2'].map((k) => ({ key: 'free:' + k, letter: k[0], which: 'free' + k[1] }));
export const freeOf = (key) => FREE.find((f) => f.key === key) || null;
export const SLOT_NAMES = SLOTS.map((s) => s.name);
export const slotOf = (name) => SLOTS.find((s) => s.name === name) || null;

// (his first picks of 20 Dec ~23:50 are inside DEFAULT_LINE below, his newer line of 21 Dec 00:36; the cloth shows A until he picks it)

export const ROOM = { w: 6.0, d: 6.0, h: 2.6 };
const HALF = 3.0;

// the four walls: where a piece stands against each, and the yaw that turns its +z (its front) into the room
//   S: z = +3 (the wall unit, the TV, the cat, the frame, the clock)   W: x = -3 (the sofa, the hanging rug, the plates, the antlers; the stove's corner)
//   E: x = +3 (the window, the radiator, the phone table, the calendar, the floor lamp's corner)
//   N: z = -3 (the door on the left, the old PC under the second frame on the right, the slippers, the scarves)
export const WALLS = {
  S: { name: 'south', yaw: Math.PI, at: (along) => [along, HALF] },
  N: { name: 'north', yaw: 0, at: (along) => [along, -HALF] },
  W: { name: 'west', yaw: Math.PI / 2, at: (along) => [-HALF, along] },
  E: { name: 'east', yaw: -Math.PI / 2, at: (along) => [HALF, along] },
};

// where the foundation puts each piece. `wall` + `along` (the wall's own coordinate) for a piece standing against a wall, `y` its height
// (wall pieces: the centre of the back plate; floor pieces stand on y = 0), `at` + `yaw` for a piece free in the room.
//   floor pieces: their back (the lowest z of what they drew) touches the wall and their lowest point stands on the floor
//   frame / clock: the back plate's centre is at y; the back touches the wall
//   lamps.ceiling: its highest point touches the ceiling (so its cord is the ceiling's), over the table; `lowest`: its lowest rim is no lower than that (the cord goes up into the ceiling)
//   lamps.floor: its lowest point on the floor, at the corner, turned to face the table
export const PLAN = {
  shell: { at: [0, 0, 0], yaw: 0 },
  wallunit: { wall: 'S', along: 0, floor: true },
  sofa: { wall: 'W', along: 0, floor: true },
  frame: { wall: 'S', along: -1.97, y: 2.05 },       // (-2.1 until 22 Dec: nearer the unit the chef's toque leaves more of it at 3 players) seen from seat 0 (facing south) this is the right of the unit. (High, over the heads: sight.js measures
  clock: { wall: 'S', along: 1.95, y: 2.3 },          // ... and this the left.                                  what each seat must see; see ROOM-LOG "the walls round")
  ceiling: { at: [0, 0], top: ROOM.h, lowest: 1.76 },   // the lamp hangs from the ceiling but no lower than 1.76 m (its cord, and what is left of its cup, go up into the ceiling): over the line of sight to the far walls (sight.js counts the lamp)
  floorlamp: { at: [2.6, 2.6], yaw: -3 * Math.PI / 4 },
  // the walls round (21 Dec, room-walls.md "The wall plan"). Left and right as seen facing that wall from the table.
  // north (the door wall): facing north, east (+x) is on the right: the door on the left, the PC under the second frame on the right (his 23:51)
  door: { wall: 'N', along: -1.9, floor: true },
  pc: { wall: 'N', along: 1.6, floor: true },
  frame2: { wall: 'N', along: 2.35, y: 2.05 },       // (right of the PC toward the north-east corner, so the seats facing the door wall and the window wall both see it: his 00:40; both frames 20 cm lower: his 00:44)        // the second copy of the picked frame, over the PC, its own pictures ("its gonna hold different picture")
  slippers: { wall: 'N', along: -0.8, floor: true },
  scarves: { wall: 'N', along: 1.05, y: 2.25 },     // (over the PC, between the tree's star and the second frame, since 22 Dec: whole from every seat with the chef anywhere; at -0.35 his toque took a corner at 2 and 5 players)
  // west (the sofa wall): the plates at the north end, the antlers at the south end; the doily on the sofa's back (doilyAt)
  plates: { wall: 'W', along: -2.25, y: 2.27 },     // (toward the door's corner and a hand lower, 22 Dec: whole from every seat with the chef anywhere)
  antlers: { wall: 'W', along: 1.3, y: 2.3 },
  // east (the window wall): the phone table at the north end, the calendar at the south end, the socks on the radiator (the shell's radiatorTop)
  phone: { wall: 'E', along: -1.8, floor: true },
  calendar: { wall: 'E', along: 2.0, y: 2.2 },       // (toward the south-east corner and down from 1.7 / 2.3, his 00:40; lower than 2.2 the chef's toque covers it from seat 4 at 5 players)
  socks: { wall: 'E', along: 0, y: 0.8, inset: 0.13 },   // (only where the shell has no `radiatorTop`: the placeholder radiator's top front edge)
  // the south-west corner: the wood stove, its back (the pipe's end) against the west wall, about (-2.4, +2.5)
  stove: { wall: 'W', along: 2.5, floor: true },
};
// what shows when nothing was picked: his picks, the room's default for everyone (21 Dec 00:36, from the lab: "shell:b wallunit:b tv:a sofa:c kitchen:a
// stool:a armchair:b garden:c lamps:a frame:b clock:b cat:c mood:c plates:c antlers:a scarves:c calendar:a phone:a slippers:b socks:b doily:b", and
// 00:16, C's early-look stills: "i like all this": pc:c door:c stove:c). A slot not here shows the first version that has it (A); the lab flips everything.
export const DEFAULT_LINE = 'shell:b wallunit:b tv:a sofa:c kitchen:a stool:a armchair:b garden:c lamps:a frame:b clock:b cat:c mood:c plates:c antlers:a scarves:c calendar:a phone:a slippers:b socks:b doily:b pc:c door:c stove:c';
// the high things each seat must see whole over the heads, on the wall(s) it faces (sight.js, check.mjs places): slot (or frame2) -> its wall
export const HIGH = { tv: 'S', frame: 'S', clock: 'S', frame2: 'N', scarves: 'N', plates: 'W', antlers: 'W', calendar: 'E' };
// the sizes a piece may be, from the contract (width x depth x height): the lab and the check warn when one is over
export const MAX = {
  shell: [7.0, 7.0, 2.6], wallunit: [3.2, 0.5, 2.4], tv: [0.7, 0.45, 0.55], sofa: [2.0, 0.9, 0.9],
  kitchen: [0.6, 0.6, 1.0], stool: [0.6, 0.6, 0.5], armchair: [0.6, 0.6, 1.0], garden: [0.6, 0.6, 1.0],
  ceiling: [0.8, 0.8, 1.0], floorlamp: [0.5, 0.5, 1.7], frame: [0.45, 0.08, 0.6], clock: [0.4, 0.1, 0.5], cat: [0.6, 0.3, 0.3],
  door: [1.3, 0.12, 2.3], pc: [1.3, 0.75, 1.45], slippers: [0.9, 0.3, 0.15], scarves: [1.4, 0.06, 0.6], plates: [0.9, 0.25, 0.6],
  antlers: [0.7, 0.35, 0.6], phone: [0.5, 0.4, 0.95], socks: [0.8, 0.15, 0.3], calendar: [0.35, 0.03, 0.5], stove: [0.65, 0.9, 2.4],
  doily: [0.45, 0.45, 0.02], free: [1.2, 0.8, 2.0],
};
export const TRI_BUDGET = { piece: 34000, shell: 52000 };

// the lab's look buttons: which wall is across the table on this screen ('real' is the real room, the default)
export const FACINGS = ['S', 'W', 'N', 'E'];
// the yaw that turns the room so `wall` is the far wall of the viewer's frame (the viewer looks along local -z), for a viewer at world angle a: a + FACING_YAW[w]
export const FACING_YAW = { S: Math.PI, W: -Math.PI / 2, N: 0, E: Math.PI / 2 };
// THE REAL ROOM's yaw: the room fixed to the even table (rig.js seatAngle: seat i of n at -i * 2PI / n). Seat 0's camera is at world angle 0 and
// looks along -z, so the room turned by PI puts the south wall across from seat 0; the same yaw on every screen (whatever the viewer's own world
// angle) puts every seat across from the wall its even-table seat faces. (Measured in check.mjs places: the wall each seat faces, per count.)
export const REAL_YAW = Math.PI;
// the wall (or two half walls, a corner) seat `you` of `n` faces in the real room: its gaze in room coordinates, and the walls within 45 + 12 degrees of it
export function facedWalls(you, n) {
  const a = -you * 2 * Math.PI / n, g = Math.PI + a;                     // the gaze's world angle (from the seat through the middle), as (sin, cos)
  const wx = Math.sin(g), wz = Math.cos(g), th = REAL_YAW, c = Math.cos(-th), s = Math.sin(-th);   // into room coordinates: the room's turn undone
  const rx = wx * c + wz * s, rz = -wx * s + wz * c, gaze = Math.atan2(rx, rz);
  const dirs = { S: 0, E: Math.PI / 2, N: Math.PI, W: -Math.PI / 2 }, out = [];
  for (const [w, d] of Object.entries(dirs)) { const diff = Math.abs(Math.atan2(Math.sin(gaze - d), Math.cos(gaze - d))); if (diff < (45 + 12) * Math.PI / 180) out.push([w, diff]); }
  out.sort((p, q) => p[1] - q[1]);
  return { gaze, walls: out.map((p) => p[0]), corner: out.length > 1 };
}

// a pick line: `shell:b wallunit:a ...` <-> { shell: 'b', wallunit: 'a', ... } (unknown names and letters are dropped)
// (the free things: `free:a1:off` / `free:a1:on` <-> { 'free:a1': 'off' })
export function parsePicks(s) {
  const out = {}; if (typeof s !== 'string') return out;
  for (const w of s.trim().split(/[\s,;]+/)) {
    const parts = w.split(':');
    if (parts[0] === 'free' && parts.length === 3) { const key = 'free:' + parts[1].toLowerCase(), v = parts[2].toLowerCase(); if (freeOf(key) && (v === 'on' || v === 'off')) out[key] = v; continue; }
    const [k, v] = parts; if (!k || !v) continue;
    const L = v.toLowerCase(); if (slotOf(k) && (LETTERS.includes(L) || L === PLACEHOLDER)) out[k] = L;
  }
  return out;
}
export const picksLine = (p) => SLOT_NAMES.filter((k) => p && p[k]).map((k) => k + ':' + p[k]).concat(FREE.filter((f) => p && p[f.key]).map((f) => f.key + ':' + p[f.key])).join(' ');

export const DEFAULT_PICKS = parsePicks(DEFAULT_LINE);
