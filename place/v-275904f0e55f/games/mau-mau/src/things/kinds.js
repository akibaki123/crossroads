// THE KINDS OF THINGS (the things round, 20 Dec; CONTRACT.md "Things"). One entry per kind and nothing about a kind anywhere else: its physics
// shape (every thing is an upright cylinder: r, h, metres), its weight (kg), its bounce and friction, how easily a hand knocks it over, where a
// hand holds it (grip: height from its foot), its named points (in its own frame: foot at the origin, up +y, front +z; a look puts empty
// markers of these names there) and what use is (since the glass fix, what his right button does while he holds it: 'glug' and 'swig' drink while held, 'radio' is on/off). Pure: Node reads it.
// Three kinds (the rule of three), each playing differently: the bottle is thrown (today's beer at a person), the glass is small, drunk from
// and tips at a touch, the radio is heavy, carried, and its buttons work wherever it stands.
//
// (the grips round, 21 Dec; his "you are fucking dogshit at doing this position stuff where you grab objects corretcly") Each kind also carries
// `shape`: what a hand closes on (src/view/grips.js fits the hand to it and test/grips-check.mjs measures the fit). A lathe is a list of
// [radius, height] going up its axis (y); a box is its centre and half sizes. The grip's named points (grip, mouth, rim, top...) are where a hand
// goes on it and where a mouth goes to it, so a better model swapped in later keeps its grip as long as it keeps these points and this outline.
import { RADIO_BODY } from '../view/radio-face.js';

const RH = RADIO_BODY.y0 + RADIO_BODY.h;
// the beer bottle's outline, open (no crown cap since the grips round: his "why the fuck are bottles closed"): the lip ring at 277 mm
export const BOTTLE_PROF = [[0, 0.005], [0.031, 0.005], [0.039, 0.012], [0.0415, 0.03], [0.0415, 0.135], [0.039, 0.158], [0.031, 0.185], [0.022, 0.212], [0.0185, 0.232], [0.0178, 0.262], [0.0198, 0.268], [0.0202, 0.274], [0.0196, 0.277]];
// the rakija glass: a thick clear foot, a slightly flared wall; inside, the liquid from the foot's top (16 mm) to the brim's 66 mm
export const GLASS_PROF = [[0, 0], [0.0218, 0], [0.0226, 0.004], [0.0229, 0.016], [0.0278, 0.0705]];
export const GLASS_IN = { y0: 0.016, y1: 0.066, wall: 0.0019 };
// (the drinks round, 21 Dec; his 20 Dec 14:30 "maybe we have a bottle we pour the drink from"; 21 Dec 01:00 "why the fuck are bottles closed") the
// rakija bottle: clear glass, a round body, a long neck, open: what the hand closes on; inside, the rakija from the base's top to the shoulder
// (fixes3, his 21 Dec 18:15 "we need something to pur drink from right? a rakija bottle?": he did not spot the clear one) RAKIJA_S: its size, body
// and look alike (the one-world rule 1); RAKIJA_BASE is the outline at the old size, the look's own unit (thing-looks.js draws it at RAKIJA_S)
export const RAKIJA_S = 1;   // (measured, test/rakija-spot.mjs: even 3% bigger hides click spots or hands from its measured places at 2, 4 and 6 players; the look does the work)
export const RAKIJA_BASE = [[0, 0.004], [0.03, 0.004], [0.0355, 0.01], [0.037, 0.028], [0.037, 0.168], [0.0345, 0.19], [0.026, 0.212], [0.0165, 0.232], [0.0152, 0.24], [0.0148, 0.292], [0.0168, 0.296], [0.0168, 0.303], [0.0152, 0.306]];
export const RAKIJA_PROF = RAKIJA_BASE.map(([r, y]) => [+(r * RAKIJA_S).toFixed(5), +(y * RAKIJA_S).toFixed(5)]);
export const RAKIJA_IN = { y0: 0.008 * RAKIJA_S, y1: 0.19 * RAKIJA_S, wall: 0.0024 * RAKIJA_S };
// (the chips round, 21 Dec) the bowl of chips: the old seed bowl's white enamel bowl with its blue bands (table-set.js drew it), 200 mm across its
// rim and 79 mm tall: its outside, foot to rim (the inside is the look's own)
export const BOWL_PROF = [[0, 0], [0.045, 0], [0.058, 0.012], [0.09, 0.056], [0.1, 0.075], [0.095, 0.079]];
// a potato chip (gimmicks.js and the bowl's look draw it): about 40 x 32 mm, a wavy saddle 1.2 mm thick; held by its edge between the thumb and the
// index and middle pads (HELD.chip: the part of it in the pinch)
export const CHIP = { w: 0.04, d: 0.032, wave: 0.0045, t: 0.0012 };
export const JOINT_PROF = [[0, 0], [0.0049, 0.0005], [0.0049, 0.03], [0.0038, 0.031], [0.0092, 0.141], [0.0105, 0.15], [0.003, 0.19], [0, 0.192]];
export const KINDS = {
  bottle: { r: 0.042, h: 0.285, mass: 0.6, bounce: 0.3, friction: 0.5, tip: 1.0, grip: 0.1, use: 'glug', spin: 9,
    shape: { lathe: BOTTLE_PROF },
    points: { grip: [0, 0.11, 0], mouth: [0, 0.277, 0], label: [0, 0.09, 0.043] } },
  glass: { r: 0.028, h: 0.071, mass: 0.15, bounce: 0.2, friction: 0.5, tip: 0.55, grip: 0.035, use: 'swig', spin: 7,
    shape: { lathe: GLASS_PROF },
    fill: GLASS_IN,
    points: { grip: [0, 0.024, 0], rim: [0, 0.0705, 0], mouth: [0, 0.0705, 0], base: [0, 0.009, 0] } },   // (base: where a hand holds it raised to clink, the drinks round)
  // the rakija bottle (the drinks round): carried like a beer; his right button tips it and pours (its stream from the mouth), or he chugs from it
  rakija: { r: 0.038 * RAKIJA_S, h: 0.306 * RAKIJA_S, mass: 0.75, bounce: 0.25, friction: 0.5, tip: 1.0, grip: 0.1 * RAKIJA_S, use: 'pour', spin: 8,
    shape: { lathe: RAKIJA_PROF },
    fill: RAKIJA_IN,
    points: { grip: [0, 0.1 * RAKIJA_S, 0], mouth: [0, 0.306 * RAKIJA_S, 0], label: [0, 0.1 * RAKIJA_S, 0.038 * RAKIJA_S] } },
  // (the table-life round: the table's one-world rule 1) it collides as the upright cylinder through its box's corners (colR): every screen turns
  // its box to face its own eye, so no one box is right for every screen, and inside that cylinder no turn of the box is ever entered
  radio: { r: 0.06, colR: Math.hypot(RADIO_BODY.w / 2, RADIO_BODY.d / 2), h: RH, mass: 1.6, bounce: 0.08, friction: 0.8, tip: 2.6, grip: RH * 0.55, use: 'radio', spin: 2.5,
    shape: { box: [[0, RADIO_BODY.y0 + RADIO_BODY.h / 2, 0], [RADIO_BODY.w / 2, RADIO_BODY.h / 2, RADIO_BODY.d / 2]] },
    points: { grip: [0, RH * 0.55, 0], top: [0, RH, 0], front: [0, RADIO_BODY.panel.y, RADIO_BODY.d / 2], handle: [0, RH + 0.027, 0] } },
  // (the table-life round, 21 Dec; his 01:00 "you pickup fidget spinner and you can spin it. lighter same. coin make it so you can toss on table heads
  // or tails") three small things with a use of their own (his right button while he holds one: src/mouse-map.js). Their physics shapes are what is
  // drawn (the table's one-world rule 1): the coin a flat disc, the spinner a hub and three lobes (`parts`: cylinders [x, z, r, y0, y1]), the lighter
  // a box lying on its broad side (`box`: half sizes; its frame: the bottom face at the origin, its top end, the wheel and the flame, toward +z).
  // `flat`: it lies flat (no turning its front to each eye, never "knocked over").
  // the coin: 30 mm, 3.2 mm thick, bright brass (a 20-dinar coin is about 28 mm); GLAVA (heads) on its +y face, PISMO (tails) on its -y face
  coin: { r: 0.015, h: 0.0032, mass: 0.008, bounce: 0.3, friction: 0.45, tip: 0.3, grip: 0.0016, use: 'toss', spin: 18, flat: true,
    shape: { lathe: [[0, 0], [0.015, 0], [0.015, 0.0032], [0, 0.0032]] },
    points: { grip: [0, 0.0016, 0], glava: [0, 0.0032, 0], pismo: [0, 0, 0] } },
  // the fidget spinner: three lobes (16.5 mm round, 34 mm out) round a hub; the lobes' body from 1.2 to 8.7 mm, the bearing caps (10.5 mm round)
  // proud of it on both faces (0 to 9.9 mm): the hand pinches the caps, the lobes turn free
  spinner: { r: 0.0505, h: 0.0099, mass: 0.05, bounce: 0.25, friction: 0.5, tip: 0.3, grip: 0.005, use: 'spin', spin: 6, flat: true,
    parts: [[0, 0, 0.0105, 0, 0.0099], [0, 0, 0.0125, 0.0012, 0.0087], ...[0.5, 0.5 + 2.0944, 0.5 + 4.1888].map((a) => [Math.cos(a) * 0.034, Math.sin(a) * 0.034, 0.0165, 0.0012, 0.0087])],
    shape: { lathe: [[0, 0], [0.0105, 0], [0.0105, 0.0012], [0.0505, 0.0012], [0.0505, 0.0087], [0.0105, 0.0087], [0.0105, 0.0099], [0, 0.0099]] },
    points: { grip: [0, 0.00495, 0], top: [0, 0.0099, 0], bottom: [0, 0, 0], lobe: [Math.cos(0.5) * 0.034, 0.00495, Math.sin(0.5) * 0.034] } },
  // the lighter: 25 x 14 x 73 mm lying on its side; the steel hood and the wheel at its +z end (the wheel's axis across it, toward the bottom face),
  // the nozzle beside the wheel, the flame out of the nozzle along +z (up, when it is held upright)
  lighter: { r: 0.039, h: 0.014, mass: 0.022, bounce: 0.2, friction: 0.5, tip: 0.3, grip: 0.007, use: 'flick', spin: 8, flat: true,
    box: [0.0125, 0.007, 0.0365], boxAt: [0, 0.007, 0.0065],
    shape: { box: [[0, 0.007, 0.0065], [0.0125, 0.007, 0.0365]] },
    points: { grip: [0, 0.007, 0], wheel: [0, 0.0045, 0.043], nozzle: [0, 0.0105, 0.041], flame: [0, 0.0105, 0.05] } },
  // (the phone round, 21 Dec; his 20 Dec 14:30 "phones ... you can access some apps ... type with your finger while you hold it") the three phones
  // (phone, phoneB lit; phoneC switched off): 78 x 10.4 x 154 mm in their cases (the black glass 1 mm proud of it), lying screen up. A flat box
  // in the physics, the size of the mesh (its frame: the back at the origin, the screen up +y, its long side along z, its top toward -z). Its
  // use is his right button: up in front of him (src/mouse-map.js 'phone'). `keep`: the screen the fingers stop at the rim of (the grips round);
  // `tap`: where his thumb taps the glass while he types (the screen's plane, measured by test/grips-check.mjs). r: how far round it a click
  // takes it (half its width and a bit: its own box decides where it lies)
  // (the chips round, 21 Dec; his 21 Dec 18:23 "the bowl is not movable") the bowl of chips: taken by its rim (the palm across its rim, the fingers
  // over it: 'top' at its `top`), carried, put down; never thrown or flicked over. Its body is what is drawn (the table's one-world rule 1): its
  // flared side as four short cylinders. Its use is eating a chip (src/mouse-map.js)
  bowl: { r: 0.1, h: 0.079, mass: 0.45, bounce: 0.12, friction: 0.6, tip: 2.4, grip: 0.079, use: 'eat', spin: 3,
    parts: [[0, 0, 0.052, 0, 0.012], [0, 0, 0.068, 0.012, 0.032], [0, 0, 0.084, 0.032, 0.052], [0, 0, 0.1, 0.052, 0.079]],   // (four steps up its flared side: each within 13 mm of it, check.mjs chips)
    shape: { lathe: BOWL_PROF },
    points: { grip: [0, 0.079, 0], top: [0, 0.079, 0], heap: [0, 0.07, 0], mouth: [0, 0.13, 0] } },   // (mouth: what comes to his face when he looks into it)
  // (the play round, 22 Dec; his 20 Dec "keys that can be equiped on point finger ... spinning keys around") the keys: a steel ring 40 mm across, three
  // keys and a red fob, lying flat (its frame: the ring's middle at the origin, the keys fanned toward -z, the fob toward +z; `ring` its middle circle's
  // radius and the wire's). Held, the ring hangs on his first finger (src/view/keys-hold.js); its use whirls them round it
  keys: { r: 0.055, h: 0.0104, mass: 0.07, bounce: 0.12, friction: 0.6, tip: 0.3, grip: 0.0052, use: 'spin', spin: 7, flat: true,
    ring: [0.0175, 0.0024],
    parts: [[0, 0, 0.0195, 0.0014, 0.0062], [-0.0156, -0.0218, 0.0135, 0, 0.0052], [0.0005, -0.0268, 0.0135, 0.0034, 0.0086], [0.0164, -0.0212, 0.0135, 0, 0.0052], [-0.0337, -0.0472, 0.0125, 0, 0.0052], [0.001, -0.058, 0.0125, 0, 0.0086], [0.0349, -0.045, 0.0125, 0, 0.0052], [0.0046, 0.031, 0.0135, 0, 0.0094], [0.0082, 0.0544, 0.0135, 0, 0.0094]],
    shape: { box: [[0, 0.0052, -0.01], [0.05, 0.0052, 0.07]] },
    points: { grip: [0, 0.0036, 0], ring: [0, 0.0036, 0], fob: [0, 0.0045, 0.046] } },
  phone: { r: 0.05, h: 0.0104, mass: 0.19, bounce: 0.15, friction: 0.55, tip: 0.3, grip: 0.0052, use: 'phone', spin: 5, flat: true,
    box: [0.039, 0.0052, 0.077], boxAt: [0, 0.0052, 0],
    shape: { box: [[0, 0.0052, 0], [0.039, 0.0052, 0.077]] },
    keep: { box: [[0, 0.0216, 0], [0.032, 0.01, 0.068]] },
    points: { grip: [0, 0.0052, 0], screen: [0, 0.0116, 0], tap: [0.008, 0.0116, 0.02] } },
  // (the joint round, 22 Dec) a joint: its frame is a stick's (HELD below: the mouth end at the origin, its axis up +y toward the lit end); it lies on its
  // side (roll.js lieQ), a box in the physics so it doesn't roll off. The look gets shorter as it is smoked (thing-looks.js jointSet), this body doesn't
  joint: { r: 0.0098, h: 0.17, mass: 0.012, bounce: 0.15, friction: 0.7, tip: 0.3, grip: 0.021, use: 'toke', spin: 9, flat: true,
    box: [0.0098, 0.085, 0.0098], boxAt: [0, 0.085, 0],
    shape: { lathe: JOINT_PROF },
    points: { grip: [0, 0.021, 0], mouth: [0, 0, 0] } },
};
export const kindOf = (id) => (/^joint\d$/.test(id) ? 'joint' : id === 'bowl' ? 'bowl' : id === 'keys' ? 'keys' : /^phone[BC]?$/.test(id) ? 'phone' : id === 'radio' ? 'radio' : id === 'rakija' ? 'rakija' : /^bottle[AB]$/.test(id) ? 'bottle' : /^shot\d$/.test(id) ? 'glass' : id === 'spinner' ? 'spinner' : id === 'coin' || /^cc\d$/.test(id) ? 'coin' : id === 'lighter' || /^cl\d$/.test(id) ? 'lighter' : null);
// (the glass fix, 20 Dec: the sweep-knock and its KNOCK thresholds went; a knock is his flick, things.js HOLD.FLICK, the wobble world.js KNOCK_WOBBLE)

// The table's other things a hand holds (props, not things: they are not thrown or knocked, gimmicks.js lifts them), their outline for the grips.
// A stick's frame: its mouth end at the origin, its axis up +y toward the lit end; `prof` as a lathe. `grip` is the pinch's spot, near the
// mouth end (his "pinched near the mouth end"). (The phone is a thing since the phone round: KINDS.phone.)
export const HELD = {
  // the joint (table-set.js): a 4.9 mm filter 30 mm long at the mouth end, then the paper cone from 3.6 to 9.2 mm, the twist
  joint: { shape: { lathe: JOINT_PROF }, points: { grip: [0, 0.021, 0], mouth: [0, 0, 0] } },   // (a thing since the joint round: KINDS.joint)
  // (the joint round) what two hands roll: the paper with the weed in it, a tube 160 mm long lying through its own middle (y); the closed grinder (the body
  // 36.5 mm, the lid on it to 48.7), and the bud
  tube: { shape: { lathe: [[0, -0.08], [0.0078, -0.08], [0.0078, 0.08], [0, 0.08]] }, points: { grip: [0, 0, 0] } },
  thin: { shape: { lathe: [[0, -0.08], [0.0056, -0.08], [0.0056, 0.08], [0, 0.08]] }, points: { grip: [0, 0, 0] } },
  grinder: { shape: { lathe: [[0, 0], [0.036, 0], [0.038, 0.002], [0.038, 0.0467], [0.036, 0.0487], [0, 0.0487]] }, points: { grip: [0, 0.014, 0], rim: [0, 0.0425, 0], top: [0, 0.0487, 0] } },
  bud: { shape: { lathe: [[0, -0.02], [0.009, -0.015], [0.0115, 0], [0.009, 0.015], [0, 0.02]] }, points: { grip: [0, 0, 0] } },
  // the cigar: 12.8 mm round, a rounded cap at the mouth end
  cigar: { shape: { lathe: [[0, 0], [0.0072, 0.001], [0.0118, 0.006], [0.0128, 0.012], [0.0128, 0.16], [0, 0.161]] },
    points: { grip: [0, 0.03, 0], mouth: [0, 0, 0] } },
  // a sunflower seed (gimmicks.js seed()): 8 x 6 x 17 mm
  seed: { shape: { lathe: [[0, -0.0085], [0.0035, -0.006], [0.0039, 0], [0.0035, 0.006], [0, 0.0085]] },
    points: { grip: [0, 0, 0] } },
  // (the chips round) a potato chip held by its edge: the part in the pinch, 18 mm of its edge (along y) through its waves (7 mm); the rest of the chip
  // (CHIP) stands out of the fingers along +x of this frame (gimmicks.js handChip)
  chip: { shape: { lathe: [[0, -0.009], [0.003, -0.0065], [0.0035, 0], [0.003, 0.0065], [0, 0.009]] },
    points: { grip: [0, 0, 0] } },
};
