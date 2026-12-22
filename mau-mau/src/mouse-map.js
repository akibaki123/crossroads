// THE MOUSE MAP (the table-life round, 21 Dec; his 00:53: he'll edit the controls for objects himself, "literally just the what holds how left mouse
// hold vs button vs rightclik stuff like that"). Every thing's mouse action in ONE table: which button, and how (held, a click, let go, a swing and
// let go). The input (src/view/index.js, src/view/things.js, main.js's right button), the hint by his hand (src/hold-hint.js), the "?" help
// (src/help.js) and KONTROLE (main.js) all read it, so an edit here is the whole change. Plain data, no DOM: Node reads it in the checks.
//
// A row: act (what it does), on (the kinds of thing it is for: src/things/kinds.js; 'any' = every thing), button ('left' | 'right' | 'middle'),
// how ('hold': for as long as the button is down; 'click': one press; 'release': letting go of the take button; 'swing': letting go of it while
// the mouse moves fast), hand ('empty': only with his hand empty, on a thing standing on the table; otherwise while he holds that thing), when (the
// drinks round: where his hand must be when he presses, 'over-glass' | 'not-over-glass' | 'over-person'; none: anywhere; the first row whose `when`
// holds is the one), and say [Serbian, English]: what it does, in the help's words.
//   - take, put, throw share one button (the take button: put and throw are letting go of it);
//   - every use (drink, radio, spin, flick, toss) and the knock share one button (the use button); each says hold or click for itself.
// (the drinks round, 21 Dec) the rakija bottle pours over a glass and is chugged anywhere else; a glass or a beer held over a person is raised to him.
// (fixes3, 21 Dec; his 18:15 and 18:17) a phone held (the take button) is straight up at his face, showing a message; the phone's row: the use button's
// click flips it to the three apps and back. Let go, it goes back where it was (`sayFor` gives a row its words for one kind). He never throws a
// phone (his 18:18-18:19: `not` leaves a kind out of a row). While it is up the keys are the phone's (PHONE_KEYS).
export const MOUSE = [
  { act: 'take', on: 'any', not: ['tray'], button: 'left', how: 'hold', say: ['u ruci je dok držiš', 'it is in your hand while you hold'], sayFor: { joint: ['u ruci ti je dok držiš (i iz tuđe ruke ga uzmeš)', 'it is in your hand while you hold (out of somebody else\'s hand too)'], phone: ['ispred lica ti je dok držiš (poruka)', 'it is up at your face while you hold (a message)'] } },
  { act: 'put', on: 'any', not: ['tray'], button: 'left', how: 'release', say: ['spusti ga gde ti je ruka', 'set it down where your hand is'], sayFor: { phone: ['vrati se gde je bio', 'it goes back where it was'] } },
  { act: 'throw', on: 'any', not: ['phone', 'bowl', 'tray'], button: 'left', how: 'swing', say: ['baci ga kud zamahneš (na čoveka: na njega)', 'throw it the way you swing (at a person: at him)'] },
  { act: 'drink', on: ['glass', 'bottle'], button: 'right', how: 'hold', say: ['piješ dok držiš (i tuđu čašu)', 'you drink while you hold it (anyone\'s glass too)'] },
  { act: 'radio', on: ['radio'], button: 'right', how: 'click', say: ['uključi / isključi', 'on / off'] },
  { act: 'spin', on: ['spinner', 'keys'], button: 'right', how: 'hold', say: ['vrtiš ga u prstima; svaki pritisak dodaje brzinu; u punoj brzini još jedan: na prst, pa ga mišem drži da ne padne', 'spin it in your fingers; every press adds speed; at full speed one more: onto your fingertip, then keep it up with the mouse'], sayFor: { keys: ['vrtiš ih oko prsta; pusti ih dok se vrte i odlete', 'whirl them round your finger; let go while they whirl and they fly off'] } },
  { act: 'flick', on: ['lighter'], button: 'right', how: 'hold', say: ['plamen gori dok držiš (nad prosutom rakijom: plane)', 'the flame burns while you hold (over spilled rakija: it goes up)'] },
  { act: 'toss', on: ['coin'], button: 'right', how: 'click', say: ['baci novčić: pismo ili glava', 'toss the coin: heads or tails'] },
  { act: 'phone', on: ['phone'], button: 'right', how: 'click', say: ['aplikacije (PORUKE, KAMERA, ZMIJA) / nazad na poruku', 'the apps (MESSAGES, CAMERA, SNAKE) / back to the message'] },
  { act: 'knock', on: ['glass', 'bottle', 'rakija'], button: 'right', how: 'click', hand: 'empty', say: ['kucneš je i padne', 'flick it over'] },
  // (the drinks round, 21 Dec) the rakija bottle: what the right button does is decided the moment it is pressed, by where the bottle is
  { act: 'pour', on: ['rakija'], button: 'right', how: 'hold', when: 'over-glass', say: ['sipaš dok držiš (i drugom u čašu); pomeriš li ruku, prospe se', 'you pour while you hold (into anyone\'s glass too); move your hand and it spills'] },
  { act: 'chug', on: ['rakija'], button: 'right', how: 'hold', when: 'not-over-glass', say: ['gutaš iz flaše dok držiš', 'you chug from the bottle while you hold'] },
  { act: 'raise', on: ['glass', 'bottle'], button: 'right', how: 'hold', when: 'over-person', say: ['podigneš je ka njemu; podigne li i on svoju: živeli!', 'you raise it to him; if he raises his: živeli!'] },
  // (the chips round, 21 Dec; his 20 Dec 14:30 "when people click they eat one"; 17 Dec 20:10 the seed's hold-and-swing) the bowl of chips: a quick
  // click eats one (held, it is taken: take); with it in his hand the use button eats one; let go over a person it is set down in front of him (never
  // thrown); the use button held on it with his hand empty takes a chip into his fingers, swung at a person and let go it hits him. (The left click
  // and the right hold on the bowl are read in src/view/things.js and src/view/chips.js; the hint, the help and KONTROLE read these rows)
  { act: 'eat', on: ['bowl'], button: 'left', how: 'click', hand: 'empty', say: ['pojedeš jedan čips (prazna činija: samo pogledaš u nju)', 'you eat a chip (an empty bowl: you only look into it)'] },
  { act: 'eat', on: ['bowl'], button: 'right', how: 'click', say: ['pojedeš jedan čips iz nje', 'you eat a chip from it'] },
  { act: 'offer', on: ['bowl', 'joint'], button: 'left', how: 'release', when: 'over-person', say: ['spustiš je pred njega (ponudiš ga)', 'set it down in front of him (offer him some)'], sayFor: { joint: ['spustiš ga pred njega (dodaš mu)', 'set it down in front of him (pass it)'] } },
  // (the play round, 22 Dec) what he holds, kept over a person a moment, is held out to him: he takes it out of the hand (a chip out of the bowl)
  { act: 'hand', on: 'any', not: ['phone', 'tray'], button: 'left', how: 'hold', when: 'over-person', say: ['pružaš mu je: on je uzme iz ruke', 'you hold it out to him: he takes it out of your hand'] },
  { act: 'chip', on: ['bowl'], button: 'right', how: 'swing', hand: 'empty', say: ['čips u prste; zamahni ka čoveku i pusti: gađaš ga', 'a chip in your fingers; swing at a person and let go: it hits him'] },
  // (the joint round, 22 Dec; his 20 Dec 14:30, 14:41) the joint: its use is a drag; a click knocks the ash off; let go slowly over a person, in front of him.
  // The weed tray: a click takes it, then the left button held is his hands at the step's work (src/view/roll.js; the numbers: src/things/roll.js FEEL)
  { act: 'toke', on: ['joint'], button: 'right', how: 'hold', say: ['zapališ ga, pa vučeš dim dok držiš; pustiš li, izduvaš', 'light it, then draw while you hold; let go and you blow it out'] },
  { act: 'tap', on: ['joint'], button: 'right', how: 'click', say: ['otreseš pepeo', 'knock the ash off'] },
  { act: 'sit', on: ['tray'], button: 'left', how: 'click', say: ['privučeš poslužavnik, karte legnu na sto', 'pull the tray over, your cards go down'] },
  { act: 'work', on: ['tray'], button: 'left', how: 'hold', say: ['praviš džoint: melji u krug, rizla, filter, sipaj, motaj gore-dole, lizni, zavrni', 'you make a joint: grind in circles, paper, filter, pour, roll up and down, lick, twist'] },
];
// the coin: a fast swing and let go tosses it too (not thrown), wherever the swing sends it (his "how it lands and how it throws decide also")
export const SWING_TOSS = ['coin'];
// the pointer's numbers for the buttons (PointerEvent.button and the bit in .buttons)
export const BUTTONS = { left: { button: 0, bit: 1 }, middle: { button: 1, bit: 4 }, right: { button: 2, bit: 2 } };
const row = (act) => MOUSE.find((r) => r.act === act);
const forKind = (r, kind) => (r.on === 'any' || r.on.includes(kind)) && !(r.not || []).includes(kind);
// the take button (left, as shipped) and the use button (right)
export const takeButton = () => BUTTONS[row('take').button] || BUTTONS.left;
export const useButton = () => BUTTONS[(MOUSE.find((r) => r.act !== 'take' && r.act !== 'put' && r.act !== 'throw') || {}).button] || BUTTONS.right;
// what the use button does with this kind in his hand: the row ({ act, how, ... }) or null
export const useOf = (kind) => MOUSE.find((r) => r.button === useButton().name && r.hand !== 'empty' && !['take', 'put', 'throw'].includes(r.act) && forKind(r, kind)) || MOUSE.find((r) => r.hand !== 'empty' && !['take', 'put', 'throw'].includes(r.act) && forKind(r, kind)) || null;
for (const [k, b] of Object.entries(BUTTONS)) b.name = k;
export const rowOf = row;
// every row for one kind, in the table's order
export const rowsFor = (kind) => MOUSE.filter((r) => forKind(r, kind));
// the words for a row's input: [Serbian, English] ("drži desni" / "hold right", "desni klik" / "right click", ...)
const BTN_SAY = { left: ['levi', 'left'], right: ['desni', 'right'], middle: ['srednji', 'middle'] };
const WHEN_SAY = { 'over-glass': ['nad čašom', 'over a glass'], 'not-over-glass': ['drugde', 'anywhere else'], 'over-person': ['nad čovekom', 'over a person'] };
export function inputSay(r) {
  const b = BTN_SAY[r.button] || BTN_SAY.left, w = WHEN_SAY[r.when];
  const i = r.how === 'hold' ? ['drži ' + b[0], 'hold ' + b[1]] : r.how === 'click' ? [b[0] + ' klik', b[1] + ' click'] : r.how === 'release' ? ['pusti ' + b[0], 'let go of ' + b[1]] : ['zamahni i pusti ' + b[0], 'swing and let go of ' + b[1]];
  return w ? [w[0] + ', ' + i[0], w[1] + ', ' + i[1]] : i;
}
// every line for one kind, in order (the help's tag and the hint read these): [{ act, i: [sr, en], t: [sr, en], r }]
export function linesFor(kind) {
  const out = [];
  for (const r of MOUSE) if (forKind(r, kind)) { const i = inputSay(r); out.push({ act: r.act, i: r.hand === 'empty' ? [i[0] + ', prazna ruka', i[1] + ', empty hand'] : ['take', 'put', 'throw'].includes(r.act) ? i : ['+ ' + i[0], '+ ' + i[1]], t: (r.sayFor && r.sayFor[kind]) || r.say, r }); }
  if (SWING_TOSS.includes(kind)) { const t = out.find((l) => l.act === 'throw'); if (t) t.t = ['baci novčić kud zamahneš (na čoveka: na njega)', 'toss the coin the way you swing (at a person: at him)']; }
  return out;
}
// the names of the kinds, for KONTROLE's lines: [Serbian, English]
export const KIND_SAY = { joint: ['džoint', 'joint'], tray: ['poslužavnik', 'weed tray'], bowl: ['čips', 'bowl of chips'], phone: ['telefon', 'phone'], glass: ['čaša', 'glass'], bottle: ['flaša', 'bottle'], rakija: ['flaša rakije', 'rakija bottle'], radio: ['radio', 'radio'], spinner: ['spiner', 'spinner'], lighter: ['upaljač', 'lighter'], coin: ['novčić', 'coin'], keys: ['ključevi', 'keys'] };
// KONTROLE's mouse lines (main.js), one per row of the map (or of some acts): [Serbian, English]
export function controlLines(acts = null) {
  const out = [], names = (r, g) => (r.on === 'any' ? ['stvar na stolu', 'a thing on the table'][g] : r.on.map((k) => (KIND_SAY[k] || [k, k])[g]).join(g ? ' or ' : ' ili '));
  for (const r of MOUSE) {
    if (acts && !acts.includes(r.act)) continue;
    const i = inputSay(r);
    if (r.act === 'take') out.push([`${i[0]} na stvar = u ruci je`, `${i[1]} on a thing = it is in your hand`]);
    else if (r.act === 'put' || r.act === 'throw') out.push([`${i[0]} = ${r.say[0]}`, `${i[1]} = ${r.say[1]}`]);
    else if (r.hand === 'empty') out.push([`${i[0]} na ${names(r, 0)}, prazna ruka = ${r.say[0]}`, `${i[1]} on a ${names(r, 1)}, empty hand = ${r.say[1]}`]);
    else out.push([`${names(r, 0)} u ruci, ${i[0]} = ${r.say[0]}`, `${names(r, 1)} in your hand, ${i[1]} = ${r.say[1]}`]);
  }
  return out;
}

// (the phone round) the phone's keys while it is up (main.js gives the phone every key then; Esc's first press lowers it): [key, Serbian, English].
// The "?" help, KONTROLE and the hint by his hand read these
export const PHONE_KEYS = [
  ['1 2 3', 'PORUKE, KAMERA, ZMIJA (u aplikacijama)', 'MESSAGES, CAMERA, SNAKE (in the apps)'],
  ['⌫', 'nazad (u porukama briše slovo; sa aplikacija na poruku)', 'back (in messages: deletes a letter; from the apps: to the message)'],
  ['A–Z', 'kucaš poruku', 'type a text'],
  ['← →', 'kome je poruka; u zmiji skreće (i WASD)', 'who the text is for; in the snake it steers (and WASD)'],
  ['Enter', 'pošalji / slikaj', 'send / take a photo'],
  ['R', 'slika u ram (u SOBI)', 'the photo into the frame (in the ROOM)'],
  ['Esc', 'vrati telefon', 'put the phone back'],
];
