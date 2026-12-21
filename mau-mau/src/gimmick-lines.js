// What the table says about the props (17 Dec, the gimmicks round): somebody swigs his beer, flicks a seed at somebody, spins a chip,
// takes a drag. Same voice as lines.js (old friends who know each other too well); merged into CATEGORIES and LINES there.
// {name} is the one who did it (for gim_seed_hit: the one who threw the seed). Plain module, no imports, runs in Node.

export const GIM_CATEGORIES = {
  gim_swig: [1],       // the one drinking, about himself, on the way up
  gim_burp: [1],       // somebody else, after the burp
  gim_seed: [1],       // a neighbour, after a seed went across the table
  gim_seed_hit: [1],   // the one the seed hit
  gim_spin: [1],       // the one who spun a chip, or a watcher
  gim_toke: [1],       // a neighbour, about the smoke
  gim_toke_self: [1],  // the one who took a drag
  gim_phone: [1],      // a neighbour, about whatever just buzzed
  gim_phone_self: [1], // the one holding the phone, reading it
  gim_drank: [1],      // (fixes3) the one whose glass somebody else just drank from
  gim_chug: [1],       // (the drunk-high round) a friend, when somebody starts chugging the bottle
  gim_out: [1],        // (the drunk-high round) anyone, laughing at somebody face-down on the table
  gim_wild: [1],       // (the drunk-high round) a friend, when he has smoked on top of the drink ("eeej, ovaj se razbio!")
};

export const GIM_LINES = {
  gim_swig: {
    1: [
      "Thirsty work, losing.",
      "Cheers. To me.",
      "This one's for my cards.",
      "Don't judge me.",
      "Medicinal.",
      "I earned this.",
      "Drinking to forget this hand.",
      "One for the road. The road is short.",
      "Liquid courage, activate.",
      "Needed that.",
      "Save some for me, thief.",
      "Cold one. Warm game.",
      "Every sip makes me better. Science.",
    ],
  },
  gim_burp: {
    1: [
      "{name}! Manners!",
      "Wow. Just wow, {name}.",
      "Was that a burp or a bus?",
      "Beautiful, {name}. Truly.",
      "Did the table just move?",
      "Say excuse me, {name}.",
      "That's why nobody sits near you.",
      "Disgusting. Do it again.",
      "{name}, the neighbours heard that.",
      "Ten out of ten. Technique's perfect.",
      "My ears. {name}, my ears.",
      "That came from the soul, {name}.",
      "Is that what the beer does?",
    ],
  },
  gim_seed: {
    1: [
      "Hey, no ammo wars!",
      "{name}, stop wasting seeds.",
      "Good aim, {name}. Terrible manners.",
      "The bowl is for eating, {name}.",
      "Oh, that's war now.",
      "{name} started it. I saw.",
      "Seeds are for snacking, not sniping.",
      "Ha! Right in the face.",
      "Somebody's getting seeds back.",
      "Sunflower sniper over here.",
      "Look at {name}, fighting with food.",
      "I'd duck if I were you.",
      "{name}, you're gonna lose an eye.",
    ],
  },
  gim_seed_hit: {
    1: [
      "Really, {name}? Seeds?",
      "I felt that, {name}.",
      "Oh, it's on now.",
      "You missed my eye. Barely.",
      "{name}, you'll pay for that.",
      "Hey! That one had a shell on it.",
      "That's how you want it, {name}?",
      "Ow. Okay. Okay.",
      "A seed. In my face. Wow.",
      "Remember this, {name}. I will.",
      "Keep flicking, {name}. See what happens.",
      "My eyebrow, {name}!",
      "I'm keeping that seed as evidence.",
    ],
  },
  gim_spin: {
    1: [
      "Bet you can't keep it going.",
      "Look at it go.",
      "Ten dinars it falls over first.",
      "That chip has more spin than my hand.",
      "Spin it again. It's the best thing here.",
      "It's wobbling. Like my luck.",
      "Easy, {name}, it's a game, not a casino.",
      "The only winner at this table.",
      "Round and round. Like my mother's advice.",
      "Okay, that's actually cool.",
      "Did you pay for that chip?",
      "It's slowing. Just like this game.",
      "Faster, chip. Faster.",
    ],
  },
  gim_toke: {
    1: [
      "{name}, open a window.",
      "Smells like a Saturday in here.",
      "Great, now we're all in it.",
      "Pass it, {name}. Don't be like that.",
      "That's a lot of smoke for one lung.",
      "{name}, we're outdoors. It still reached me.",
      "The cloud's got better cards than me.",
      "Blow it the other way, {name}.",
      "I'm cool. I'm totally cool. Pass it.",
      "That's not a cigar, {name}. We all know.",
      "Is that the weather or you?",
      "{name} is on a different level tonight.",
      "Fog on the pitch. Thanks, {name}.",
    ],
  },
  gim_toke_self: {
    1: [
      "Mmm. Smooth.",
      "Now I'm relaxed. Deal.",
      "Don't tell my mother.",
      "That's the good stuff.",
      "I can hear colours. Is that normal?",
      "Everything's funny now.",
      "Ahh. Cards, you say?",
      "Totally for my health.",
      "Where was I? Who am I?",
      "I'm fine. You're fine. Everyone's fine.",
      "My turn? Was it my turn?",
      "I can see the future. It's cards.",
      "Okay. Now I'm winning.",
    ],
  },
  gim_phone: {
    1: [
      "Who's texting you at this hour?",
      "Phones away, {name}. This is a card game.",
      "Is that your mother again?",
      "{name}, get off the phone. Play.",
      "Read it out loud, {name}.",
      "Oh, now we're all waiting for the phone.",
      "Bet it's the bank.",
      "{name}'s popular tonight.",
      "Put that thing down and deal.",
      "Is it important? It never is.",
      "That ringtone should be illegal.",
      "{name}, we saw that. Share it.",
      "Somebody needs {name}, badly.",
    ],
  },
  gim_phone_self: {
    1: [
      "Mama. Again.",
      "It's the bank. We're doomed.",
      "Nobody. It's nobody. Shut up.",
      "Hold on, this is important.",
      "I didn't win a kidney, did I?",
      "My battery is at two percent. Like my luck.",
      "I'll answer later. Never.",
      "He wants the car back.",
      "Wrong number. Ha. Wrong number.",
      "Great. Now I owe somebody money.",
      "Delete. Delete. Delete.",
      "Sorry, sorry. Zoran again.",
      "I'm reading. I'm allowed to read.",
    ],
  },
  gim_drank: {
    1: [
      "Hey! That's mine, {name}!",
      "{name}, that's my glass.",
      "Get your own, {name}.",
      "Did I say you could, {name}?",
      "Thief! Pour me another, {name}.",
      "{name}. My rakija. Really?",
      "Oi! I was saving that.",
      "You owe me a glass, {name}.",
      "Hands off my glass, {name}!",
      "That was mine, you animal.",
      "{name} drinks for two now?",
      "Unbelievable. My own glass.",
      "Fine. I'll drink yours, {name}.",
    ],
  },
  gim_chug: {
    1: [
      "Polako! Polako, {name}!",
      "Whoa whoa, polako!",
      "{name}, it's not water!",
      "Polako, bre, there's a whole night!",
      "He's chugging it. He's actually chugging it.",
      "Leave some for the rest of us!",
      "{name}, polako! You'll die!",
      "Somebody stop him.",
      "That's a bottle, not a glass, {name}!",
      "Ooo, here we go...",
      "Polako, sine, polako.",
      "I'm not carrying you home, {name}.",
    ],
  },
  gim_out: {
    1: [
      "Hahaha, gotov je!",
      "{name} is done. Finished.",
      "Look at him! Face in the cards!",
      "Somebody take a picture of {name}!",
      "Laku noć, {name}!",
      "He's sleeping on my cards!",
      "Hahaha, the champion!",
      "I told you. Polako. I told you.",
      "Leave him. He's happy there.",
      "Is he breathing? He's breathing.",
      "{name} folds. Literally.",
      "Night night, legend.",
    ],
  },
  gim_wild: {
    1: [
      "Eeej, ovaj se razbio!",
      "Eeej, {name} se razbio!",
      "Rakija and weed? Bravo, genius.",
      "Look at his eyes. Gone.",
      "{name}, where are you? Come back.",
      "Oh no. He mixed them.",
      "He's on another planet now.",
      "Uuu, {name} is flying.",
      "Nobody give him anything else.",
      "He's staring at the wall again.",
      "That's it, {name} is in space.",
      "Eeej, gledaj ga, razbio se!",
    ],
  },
};
// (the phone round, 21 Dec) a bot's answer to a text a person sent it: short and rude, Serbian on every screen (English in i18n-en.js, keyed by
// these exact words; the text travels as written here). bots.js picks one by a hash of the moment.
export const TEXT_BACK = [
  'ne smaraj', 'igraj bre', 'ko te pita', 'sedim pored tebe majmune', 'piši mi kad izgubiš', 'jesi ti normalan', 'gledaj svoje karte',
  'nemam para', 'blokiran si', 'ajde ćao', 'zove te keva', 'što mi pišeš kad sam tu', 'odjebi', 'ok boomer',
];
