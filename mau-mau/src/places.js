// THE PLACES (the room round, 20 Dec; CONTRACT.md "Places"): where the table stands. Pure data and a little logic: no three.js, no DOM, so the
// page (main.js), the menu, the host's physics and Node's checks all read it. The picture of each place is src/view/places.js (buildPlace).
//
// A place says: its name on the menu, which seat (a kind: src/view/seat-kinds.js) stands at each of the six seat NUMBERS (so every screen
// agrees who has the armchair: the kind follows the person, not the screen), whether one seat stands open while fewer than six play, and the
// invisible walls the host's physics keeps the things inside (a ring and a ceiling: the physics world is the even table, not a screen's
// turned room). A later place (space with aliens, a dinosaur park ...) is one more entry here and one more module in view/places.js.

export const PLACE_IDS = ['stadion', 'soba'];
export const DEFAULT_PLACE = 'stadion';

export const PLACES = {
  // the centre circle of a floodlit stadium during a derby: today's place, exactly as it was (the white plastic garden chair everywhere, no open seat)
  stadion: { id: 'stadion', label: 'STADION', seats: ['stadium', 'stadium', 'stadium', 'stadium', 'stadium', 'stadium'], open: false, walls: null },
  // an old Yugoslav flat's living room: two kitchen chairs, the stool, the beige armchair, the white garden chair, a third kitchen chair for a
  // sixth; one seat open while fewer than six sit (his 20 Dec 20:16: "1 chair sits open no matter how many people until its 6")
  soba: { id: 'soba', label: 'SOBA', seats: ['kitchen0', 'armchair', 'stool', 'garden', 'kitchen1', 'kitchen2'], open: true, walls: { r: 1.9, top: 2.4 } },
};

export const placeOf = (id) => PLACES[id] || PLACES[DEFAULT_PLACE];
export const isPlace = (id) => typeof id === 'string' && Object.prototype.hasOwnProperty.call(PLACES, id);
export const cleanPlace = (id) => (isPlace(id) ? id : DEFAULT_PLACE);
// the kind of seat a person sits on, by his seat number
export const seatKindOf = (place, seat) => placeOf(place).seats[(((seat | 0) % 6) + 6) % 6];
// the seat that stands open with n playing: its kind (that of seat number n: the next one nobody has) and the gap it stands in (between the last
// seat and seat 0: the same two people on every screen), or null (six play, or the place has none)
export function emptySeat(place, n) {
  const P = placeOf(place);
  if (!P.open || !(n >= 1) || n >= 6) return null;
  return { kind: P.seats[n], after: n - 1, before: 0 };
}
// where that gap is on a screen that draws seat s at angles[s]: angles go DOWN from seat s to s+1 (rig.js), so the gap after the last seat runs
// from angles[n-1] down to angles[0]; the middle of it (radians, the table's own angle convention: x = sin, z = cos)
const TAU = Math.PI * 2;
const wrap = (x) => ((x % TAU) + TAU) % TAU;
export function gapAngle(angles, n) {
  const a = angles[n - 1], b = angles[0], d = wrap(a - b) || TAU;
  return a - d / 2;
}
// the place's physics walls as the world takes them (null: none)
export const wallsOf = (place) => placeOf(place).walls;
