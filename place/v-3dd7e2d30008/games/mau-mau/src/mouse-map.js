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
// (round 3, 22 Dec; his 13:06 "do the binds however you want. That goes for every bind in the game") one system for every thing; the whole table, state by
// state, is media/review/R3-binds-table.md:
//   - the take button (left) is the hand: held, the thing is in it; let go, it is put down, always, over a person in front of him (offer);
//   - only a swing sends a thing flying (how: 'swing'), at the person it goes to or the way he swung. The hint shows which of the two it is now;
//   - the use button (right) uses what the hand holds. With an empty hand a click of it uses what can be used where it stands (`there`: the radio, the
//     bowl), is nothing on the rest, and never breaks or spills; a glass is knocked over by a swing across it (knock).
// `not` leaves a kind out of a row (he never throws a phone: his 21 Dec 18:18), `sayFor` gives a row its words for one kind.
// The rakija bottle pours over a glass and is chugged anywhere else; a glass or a beer over a person is raised to him (the drinks round). A phone held is
// straight up at his face with a message, the use button's click flips to the apps; let go, it goes back where it was (fixes3: his 21 Dec 18:15, 18:17).
// The bowl: a click eats a chip (either button; his 20 Dec 14:30 "when people click they eat one"), and in his hand it is a thing like any other; swung, a
// chip flies out of it (his 17 Dec 20:10 "holding swing towards a certain player that player should get hit"), the bowl itself never.
export const MOUSE = [
  { act: 'take', on: 'any', not: ['tray'], button: 'left', how: 'hold', say: ['u ruci je dok držiš', 'it is in your hand while you hold'], sayFor: { joint: ['u ruci ti je dok držiš (i iz tuđe ruke ga uzmeš)', 'it is in your hand while you hold (out of somebody else\'s hand too)'], phone: ['ispred lica ti je dok držiš (poruka)', 'it is up at your face while you hold (a message)'] } },
  { act: 'put', on: 'any', not: ['tray'], button: 'left', how: 'release', say: ['spustiš je na sto', 'it is put down on the table'], sayFor: { phone: ['vrati se gde je bio', 'it goes back where it was'] } },
  { act: 'offer', on: 'any', not: ['phone', 'tray'], button: 'left', how: 'release', when: 'over-person', say: ['spustiš je pred njega; ako zastaneš, može da je uzme iz ruke', 'it is put down in front of him; wait, and he can take it out of your hand'] },
  { act: 'throw', on: 'any', not: ['phone', 'tray'], button: 'left', how: 'swing', say: ['poleti kud zamahneš; ka čoveku: na njega', 'it flies the way you swing; toward a person: at him'], sayFor: { bowl: ['čips poleti (na čoveka), činija ostaje', 'a chip flies (at a person), the bowl stays'], coin: ['baciš novčić, pismo ili glava', 'you toss the coin, heads or tails'] } },
  { act: 'drink', on: ['glass', 'bottle'], button: 'right', how: 'hold', say: ['piješ dok držiš (i tuđu)', 'you drink while you hold it (anyone\'s too)'] },
  { act: 'raise', on: ['glass', 'bottle'], button: 'right', how: 'hold', when: 'over-person', say: ['podigneš je ka njemu; podigne li i on svoju: živeli!', 'you raise it to him; if he raises his: živeli!'] },
  { act: 'pour', on: ['rakija'], button: 'right', how: 'hold', when: 'over-glass', say: ['sipaš dok držiš (i drugom u čašu); pomeriš li ruku, prospe se', 'you pour while you hold (into anyone\'s glass too); move your hand and it spills'] },
  { act: 'chug', on: ['rakija'], button: 'right', how: 'hold', when: 'not-over-glass', say: ['gutaš iz flaše dok držiš', 'you chug from the bottle while you hold'] },
  { act: 'spin', on: ['spinner', 'keys'], button: 'right', how: 'hold', say: ['vrtiš ga u prstima; svaki pritisak dodaje brzinu; u punoj brzini još jedan: na prst, pa ga mišem drži da ne padne', 'spin it in your fingers; every press adds speed; at full speed one more: onto your fingertip, then keep it up with the mouse'], sayFor: { keys: ['vrtiš ih oko prsta; pusti levi dok ih vrtiš i odlete', 'whirl them round your finger; let go of the left while you whirl them and they fly off'] } },
  { act: 'flick', on: ['lighter'], button: 'right', how: 'hold', say: ['plamen gori dok držiš (nad prosutom rakijom: plane)', 'the flame burns while you hold (over spilled rakija: it goes up)'] },
  { act: 'toss', on: ['coin'], button: 'right', how: 'click', say: ['baciš novčić: pismo ili glava', 'you toss the coin: heads or tails'] },
  { act: 'toke', on: ['joint'], button: 'right', how: 'hold', say: ['zapališ ga, pa vučeš dim dok držiš; pustiš li, izduvaš', 'light it, then draw while you hold; let go and you blow it out'] },
  { act: 'tap', on: ['joint'], button: 'right', how: 'click', say: ['otreseš pepeo', 'knock the ash off'] },
  { act: 'phone', on: ['phone'], button: 'right', how: 'click', say: ['aplikacije (PORUKE, KAMERA, ZMIJA) / nazad na poruku', 'the apps (MESSAGES, CAMERA, SNAKE) / back to the message'] },
  { act: 'radio', on: ['radio'], button: 'right', how: 'click', there: true, say: ['uključiš / isključiš ga (i kad stoji na stolu)', 'turn it on / off (also where it stands)'] },
  { act: 'eat', on: ['bowl'], button: 'right', how: 'click', there: true, say: ['pojedeš jedan čips (i kad stoji na stolu)', 'you eat a chip (also where it stands)'] },
  { act: 'eat', on: ['bowl'], button: 'left', how: 'click', hand: 'empty', say: ['pojedeš jedan čips (prazna činija: samo pogledaš u nju)', 'you eat a chip (an empty bowl: you only look into it)'] },
  { act: 'knock', on: ['glass', 'bottle', 'rakija'], button: 'right', how: 'swing', hand: 'empty', say: ['kucneš je i padne (običan klik ništa ne ruši)', 'you knock it over (a plain click never does)'] },
  // The weed tray: a click takes it, then the left button held is his hands at the step's work (src/view/roll.js; the numbers: src/things/roll.js FEEL)
  { act: 'sit', on: ['tray'], button: 'left', how: 'click', say: ['privučeš poslužavnik, karte legnu na sto', 'pull the tray over, your cards go down'] },
  { act: 'work', on: ['tray'], button: 'left', how: 'hold', say: ['praviš džoint: melji u krug, rizla, filter, sipaj, motaj gore-dole, lizni, zavrni', 'you make a joint: grind in circles, paper, filter, pour, roll up and down, lick, twist'] },
];
// the coin: a fast swing and let go tosses it too (not thrown), wherever the swing sends it (his "how it lands and how it throws decide also")
export const SWING_TOSS = ['coin'];
// the pointer's numbers for the buttons (PointerEvent.button and the bit in .buttons)
export const BUTTONS = { left: { button: 0, bit: 1 }, middle: { button: 1, bit: 4 }, right: { button: 2, bit: 2 } };
const row = (act) => MOUSE.find((r) => r.act === act);
const forKind = (r, kind) => (r.on === 'any' || r.on.includes(kind)) && !(r.not || []).includes(kind);
export const HAND = ['take', 'put', 'offer', 'throw'];   // (the take button's own rows, the same for every thing)
// what a click of the use button does to a thing where it stands, his hand empty: the row, or null (nothing: he takes it first)
export const tableUse = (kind) => MOUSE.find((r) => r.there && forKind(r, kind)) || null;
// the take button (left, as shipped) and the use button (right)
export const takeButton = () => BUTTONS[row('take').button] || BUTTONS.left;
export const useButton = () => BUTTONS[(MOUSE.find((r) => !HAND.includes(r.act)) || {}).button] || BUTTONS.right;
// what the use button does with this kind in his hand: the row ({ act, how, ... }) or null
export const useOf = (kind) => MOUSE.find((r) => r.button === useButton().name && r.hand !== 'empty' && !HAND.includes(r.act) && forKind(r, kind)) || MOUSE.find((r) => r.hand !== 'empty' && !HAND.includes(r.act) && forKind(r, kind)) || null;
for (const [k, b] of Object.entries(BUTTONS)) b.name = k;
export const rowOf = row;
// every row for one kind, in the table's order
export const rowsFor = (kind) => MOUSE.filter((r) => forKind(r, kind));
// the words for a row's input: [Serbian, English] ("drži desni" / "hold right", "desni klik" / "right click", ...)
const BTN_SAY = { left: ['levi', 'left'], right: ['desni', 'right'], middle: ['srednji', 'middle'] };
const WHEN_SAY = { 'over-glass': ['nad čašom', 'over a glass'], 'not-over-glass': ['drugde', 'anywhere else'], 'over-person': ['nad čovekom', 'over a person'] };
export function inputSay(r) {
  const b = BTN_SAY[r.button] || BTN_SAY.left, w = WHEN_SAY[r.when];
  const i = r.how === 'hold' ? ['drži ' + b[0], 'hold ' + b[1]] : r.how === 'click' ? [b[0] + ' klik', b[1] + ' click'] : r.how === 'release' ? ['pusti ' + b[0], 'let go of ' + b[1]] : r.hand === 'empty' ? ['drži ' + b[0] + ' i zamahni preko nje', 'hold ' + b[1] + ' and swing across it'] : ['zamahni i pusti ' + b[0], 'swing and let go of ' + b[1]];
  return w ? [w[0] + ', ' + i[0], w[1] + ', ' + i[1]] : i;
}
// every line for one kind, in order (the help's tag and the hint read these): [{ act, i: [sr, en], t: [sr, en], r }]
export function linesFor(kind) {
  const out = [];
  for (const r of MOUSE) if (forKind(r, kind)) { const i = inputSay(r); out.push({ act: r.act, i: r.hand === 'empty' ? [i[0] + ', prazna ruka', i[1] + ', empty hand'] : HAND.includes(r.act) ? i : ['+ ' + i[0], '+ ' + i[1]], t: (r.sayFor && r.sayFor[kind]) || r.say, r }); }
  return out;
}
// the names of the kinds, for KONTROLE's lines: [Serbian, English]
export const KIND_SAY = { joint: ['džoint', 'joint'], tray: ['poslužavnik', 'weed tray'], bowl: ['čips', 'bowl of chips'], phone: ['telefon', 'phone'], glass: ['čaša', 'glass'], bottle: ['flaša', 'bottle'], rakija: ['flaša rakije', 'rakija bottle'], radio: ['radio', 'radio'], spinner: ['spiner', 'spinner'], lighter: ['upaljač', 'lighter'], coin: ['novčić', 'coin'], keys: ['ključevi', 'keys'] };
// KONTROLE's mouse lines (main.js), one per row of the map (or of some acts): [Serbian, English]
export function controlLines(acts = null) {
  const out = [], names = (r, g) => r.on.map((k) => (KIND_SAY[k] || [k, k])[g]).join(g ? ' or ' : ' ili ');
  for (const r of MOUSE) {
    if (acts && !acts.includes(r.act)) continue;
    const i = inputSay(r);
    if (r.act === 'take') out.push([`${i[0]} na stvar = ${r.say[0]}`, `${i[1]} on a thing = ${r.say[1]}`]);
    else if (HAND.includes(r.act)) out.push([`${i[0]} = ${r.say[0]}`, `${i[1]} = ${r.say[1]}`]);
    else if (r.hand === 'empty' || r.on.includes('tray')) out.push([`${names(r, 0)}: ${i[0]} = ${r.say[0]}`, `${names(r, 1)}: ${i[1]} = ${r.say[1]}`]);
    else out.push([`${names(r, 0)} u ruci: ${i[0]} = ${r.say[0]}`, `${names(r, 1)} in your hand: ${i[1]} = ${r.say[1]}`]);
  }
  return out;
}
// the rows KONTROLE lists under the system's lines: the uses, thing by thing
export const USES = [...new Set(MOUSE.map((r) => r.act))].filter((a) => !HAND.includes(a) && a !== 'work');
// the system in four lines (round 3): the start menu's strip, the top of KONTROLE and PRAVILA say these same words
export const SYSTEM = [   // [Serbian, English]
  ['levi drži: stvar je u ruci', 'hold left: the thing is in your hand'],
  ['desni: upotrebi je', 'right: use it'],
  ['pusti levi: spusti je', 'let go: put it down'],
  ['zamahni i pusti: baci je', 'swing and let go: throw it'],
];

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
  ['Q E Space P', 'rade i dok gledaš poruku', 'work while you look at the message'],
];
