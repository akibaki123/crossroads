// THE KINDS OF THINGS (the things round, 20 Dec; CONTRACT.md "Things"). One entry per kind and nothing about a kind anywhere else: its physics
// shape (every thing is an upright cylinder: r, h, metres), its weight (kg), its bounce and friction, how easily a hand knocks it over, where a
// hand holds it (grip: height from its foot), its named points (in its own frame: foot at the origin, up +y, front +z; a look puts empty
// markers of these names there) and what use does (the prop intent his left click sends while he holds it). Pure: Node reads it.
// Three kinds (the rule of three), each playing differently: the bottle is thrown (today's beer at a person), the glass is small, drunk from
// and tips at a touch, the radio is heavy, carried, and its buttons work wherever it stands.
import { RADIO_BODY } from '../view/radio-face.js';

const RH = RADIO_BODY.y0 + RADIO_BODY.h;
export const KINDS = {
  bottle: { r: 0.042, h: 0.285, mass: 0.6, bounce: 0.3, friction: 0.5, tip: 1.0, grip: 0.1, use: 'glug', spin: 9,
    points: { grip: [0, 0.1, 0], mouth: [0, 0.285, 0], label: [0, 0.09, 0.043] } },
  glass: { r: 0.028, h: 0.071, mass: 0.15, bounce: 0.2, friction: 0.5, tip: 0.55, grip: 0.035, use: 'swig', spin: 7,
    points: { grip: [0, 0.035, 0], rim: [0, 0.071, 0] } },
  radio: { r: 0.06, h: RH, mass: 1.6, bounce: 0.08, friction: 0.8, tip: 2.6, grip: RH * 0.55, use: 'radio', spin: 2.5,
    points: { grip: [0, RH * 0.55, 0], front: [0, RADIO_BODY.panel.y, RADIO_BODY.d / 2], handle: [0, RH + 0.027, 0] } },
};
export const kindOf = (id) => (id === 'radio' ? 'radio' : /^bottle[AB]$/.test(id) ? 'bottle' : /^shot\d$/.test(id) ? 'glass' : null);
export const KNOCK = { SPEED: 1.8, SCREEN: 3.0, AFTER_CARD: 0.4, HAND_Y: 0.035 };   // (SCREEN: the mouse itself must be quick too, ndc a second (3 = a screen and a half a second): far across the table a small move is a long way on the cloth)   // (a hand faster than SPEED m/s over the cloth, and SCREEN on the screen, tips a standing thing it passes through; never with a card in it, nor AFTER_CARD s after one)
