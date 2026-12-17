// What the people at the table say. Plain ES module, runs in Node (its one import is gimmick-lines.js, also plain).
//
//   pick(category, tier, { cast, name, n, rnd }) -> string | null
//
// rnd is a function returning 0..1 and is the only source of chance here (never Math.random), so
// every screen that is handed the same rnd sequence says the same line. Nothing is remembered
// between calls. `{name}` is the person the line is about, `{n}` a number of cards.
//
// The voice (his words, 16 Dec): "let swearing be non PC go at it like actual humans do with
// their friends and not some polite bullshit its like they know each other for quite some time
// you know its not their first rodeo"; "players act like they are all kinda cynical and goofy and
// laughing at others pain and everyone is having fun". Short, dry, cruel the way old friends are.
// The insults are about how someone plays, their luck, their face right now, their pile of cards.
// Never about what a person is, never sexual. Bigger tiers are not longer, they are less composed.

import { GIM_CATEGORIES, GIM_LINES } from './gimmick-lines.js'; // the props' lines (17 Dec): merged in below

// category -> the tiers it has (a category with one tier ignores the tier it is asked for)
export const CATEGORIES = {
  watch_eat: [1, 2, 3, 4],
  self_eat: [1, 2, 3, 4],
  did_it: [1, 2, 3, 4],
  stack_up: [2, 3, 4],
  hunt_beat: [1, 2, 3, 4],
  hunt_found: [1],
  wrong_card: [1],
  wrong_accuse: [1],
  caught: [1],
  stall: [1, 2, 3],
  blocked: [1],
  reverse: [1],
  jump_in: [1],
  ace_steal: [1],
  win: [1],
  lose: [1],
  ahead: [1],
  behind: [1],
  deal: [1],
  taunt_laugh: [1],
  taunt_point: [1],
  taunt_insult: [1],
  taunt_clap: [1],
  taunt_reply: [1],
  insulted: [1],
  clap_ironic_reply: [1],
  clap_real_reply: [1],
  card_shown: [1, 2],
  card_tease: [1],
};

// ---- the shared lines: LINES[category][tier] = [...]
export const LINES = {
  // someone turned a card round in his hand so the table sees it (the flip round, 17 Dec); name = the one showing it.
  // 1: any card; 2: a joker, a 7 or the 2 of diamonds, aimed at whoever is next
  card_shown: {
    1: [
      "Ooh, scary. Put it away.",
      "That's your big threat? Cute.",
      "Nobody cares, {name}.",
      "Is that supposed to scare me?",
      "Show-and-tell with {name}. Riveting.",
      "Turn it back, you're embarrassing yourself.",
      "Great card. Truly. Shit, but great.",
      "{name}'s bluffing with garbage again.",
      "We can see it, genius.",
      "That card's as useless as you, {name}.",
      "Thanks for the spoiler, dumbass.",
      "Bold move, showing us your trash.",
      "Show us something that hurts, {name}.",
    ],
    2: [
      "Oh, fuck off, {name}.",
      "Put that away, you psycho.",
      "Don't you dare, {name}.",
      "Who's that for? Who's that for?!",
      "{name}'s loaded. Great. Love that.",
      "Somebody's about to eat. Not me.",
      "Yeah yeah, we see it. Asshole.",
      "Is that a threat, {name}?",
      "Oh, that's evil. I love it.",
      "Keep waving it, {name}. Do it.",
      "Nope. Nope. Not looking at it.",
      "Jesus. Who pissed you off, {name}?",
      "Do it then, coward.",
    ],
  },
  // the bot that turned it, to whoever it is aimed at (name = the next player)
  card_tease: {
    1: [
      "See this, {name}? It's for you.",
      "Guess who this one's for, {name}.",
      "Look at it. Look at it, {name}.",
      "Just so you know, {name}.",
      "Say hi to your future, {name}.",
      "Fair warning, {name}.",
      "Saving this one. For you.",
      "Count your cards, {name}. Enjoy it.",
      "Don't get comfy, {name}.",
      "Something special. Just for you.",
      "Look but don't touch.",
      "Peekaboo, {name}.",
    ],
  },
  // the others, watching someone eat cards (name = the one eating)
  watch_eat: {
    1: [
      "Aw. Poor {name}.",
      "A few cards. Cry about it.",
      "Haha. Suck it, {name}.",
      "Look at that face.",
      "That's what you get.",
      "Karma knows your address, {name}.",
      "Take your time, {name}. Take them all.",
      "Cute little pile you're building.",
      "Don't look at me, I didn't do it.",
      "Eat up, {name}.",
      "Your mother raised a fine card collector.",
      "Oh no. Anyway.",
      "Could've been worse. It will be.",
    ],
    2: [
      "Hahaha look at {name} go!",
      "That's a lot of cards, {name}.",
      "Keep going, you're doing great.",
      "{name}'s hand is getting heavy.",
      "Somebody get {name} a bigger hand.",
      "Buffet's open, {name}.",
      "That pile won't play itself.",
      "Is that a plan or a cry for help?",
      "Hold the cards, {name}. They bite.",
      "{n} cards! Beautiful.",
      "Fan yourself with those.",
      "Greedy bastard. Take more.",
      "Your hand called. It wants a vacation.",
    ],
    3: [
      "HAHA! {name}, you absolute disaster!",
      "Oh my god. Oh my GOD.",
      "That's not a hand, that's a landfill.",
      "{n} cards, {name}. {n}!",
      "I can't breathe. Stop.",
      "My ribs, {name}, my ribs.",
      "Somebody film this!",
      "Never seen anyone eat like that.",
      "Half the deck, you fuck!",
      "I'm crying. Actual tears. For you.",
      "You look like a card shop exploded.",
      "That's a lot of shit to carry, {name}.",
      "Give the poor deck a rest!",
    ],
    4: [
      "AAAAHAHAHA",
      "I'M DEAD",
      "STOP. STOP. STOP.",
      "HAAAH hah hah hah",
      "OH FUCK. OH FUCK.",
      "{name}!! WHAT IS THAT!!",
      "SALUTE. SALUTE.",
      "hhhhh... hhh...",
      "I CAN'T. I CAN'T.",
      "SOMEBODY HOLD ME",
      "NO. NOOO. HAHAHA",
      "THE CARDS. LOOK AT THE CARDS.",
      "HOLY SHIT {name}!!",
      "{n}!! YOU'RE A LIBRARY",
    ],
  },

  // the one eating (no {name}: it is the speaker who is eating)
  self_eat: {
    1: [
      "Yeah, yeah. Laugh.",
      "Fine. Whatever.",
      "Ugh.",
      "Of course it's me.",
      "Not even mad.",
      "Seriously? Again?",
      "Cool. Love that for me.",
      "Piss off, all of you.",
      "That's fine. I wanted these.",
      "Who cares. Cards are free.",
      "Don't clap.",
      "I knew it. I fucking knew it.",
      "Sure. Why not.",
    ],
    2: [
      "Come on, are you serious?",
      "This table hates me.",
      "Every. Single. Time.",
      "Go ahead, enjoy it.",
      "I'm gonna remember this.",
      "That's fucked up. Really.",
      "{n}? Great. Fantastic.",
      "My hand's gonna cramp.",
      "Stop smiling at me.",
      "You're all dead to me.",
      "Is there a manager here?",
      "What did I ever do to you?",
      "I hate it here.",
    ],
    3: [
      "Are you shitting me?!",
      "I hate every one of you.",
      "This is a stitch-up.",
      "Oh, fuck off. Fuck right off.",
      "I'll burn this table.",
      "Where do I put them all?",
      "I can't even hold these.",
      "My hand is full of regret.",
      "This deck is rigged!",
      "{n}. I'm never playing again.",
      "I swear to god.",
      "I need a drink. And a lawyer.",
      "Unbelievable. Un-fucking-believable.",
    ],
    4: [
      "NO.",
      "NOOOOOO",
      "I'M BURIED.",
      "HELP",
      "My arms. My poor arms.",
      "...I can't see the table.",
      "WHAT. IS. HAPPENING.",
      "I give up. I give up.",
      "FUUUUCK",
      "somebody count them for me",
      "this is my life now",
      "why. why. why.",
      "Tell my family I tried.",
    ],
  },

  // the one who played the card that did it (name = the one eating)
  did_it: {
    1: [
      "Sorry, {name}. Not sorry.",
      "Yours now, {name}.",
      "Just a little one.",
      "Whoops.",
      "Enjoy the cards, {name}.",
      "Nothing personal.",
      "Oh, was that yours? My bad.",
      "Easy. Eat.",
      "Small potatoes, {name}.",
      "You're welcome, {name}.",
      "Blame the cards, not me.",
      "Chin up, {name}.",
      "Did I do that? Yes.",
    ],
    2: [
      "Eat that, {name}.",
      "Sit down, {name}. You're eating.",
      "Oh, you wanted to win? Cute.",
      "This one's for last time, {name}.",
      "That's what you get for smiling.",
      "{name}, have some cards. Have {n}.",
      "I'd say sorry. I won't.",
      "Straight to the pile, {name}.",
      "Thought you were safe? Adorable.",
      "I regret nothing.",
      "Hands up, {name}. For the cards.",
      "You asked for it. Didn't you?",
      "Don't make that face, {name}.",
    ],
    3: [
      "HA! Look what I did to {name}!",
      "{name}, you poor beautiful fuck.",
      "I'm a monster. I know.",
      "{n} cards! I did that!",
      "Say thank you, {name}.",
      "Cry, {name}. Louder.",
      "That's art. I'm an artist.",
      "I'd do it again. Watch.",
      "Take a bow, {name}. You earned it.",
      "Mmm. That felt good.",
      "Somebody write this down.",
      "Pray for {name}.",
      "Look at that, you're stuffed.",
    ],
    4: [
      "OH MY GOD I DID THAT",
      "HAHAHAHA SORRY {name}",
      "I'M SO GOOD AT THIS",
      "THE STATE OF {name}!!",
      "I'M A GENIUS. A MONSTER.",
      "NOBODY STOP ME",
      "{name}!! GET A SHOVEL!!",
      "hahaha hhhh hahaha",
      "I'LL NEVER BE THIS HAPPY AGAIN",
      "FRAME THIS ONE",
      "COME ON!! COME ON!!",
      "WHO'S THE BOSS NOW",
      "I FUCKING LOVE THIS GAME",
    ],
  },

  // a stack of 7s building, before it lands (tier = how many 7s; n = cards owed so far)
  stack_up: {
    2: [
      "Oh, here we go.",
      "Sevens. Sevens! Careful now.",
      "Somebody's gonna cry.",
      "Don't you dare stop.",
      "Pile 'em on.",
      "Two sevens. Cute.",
      "Ooh. Spicy.",
      "I can smell the blood.",
      "Don't look at me, I have no sevens.",
      "Keep going, I'm begging you.",
      "Six cards. Somebody's mother is crying.",
      "Easy now. Easy.",
      "That's a lot of cards for someone.",
    ],
    3: [
      "A third seven! You filthy animal.",
      "Nine cards. Someone's dead.",
      "This is getting stupid.",
      "Please let it be you and not me.",
      "Stack them, stack them!",
      "Whoever's next, say goodbye.",
      "Oh my god, they're doing it.",
      "I'm sweating and I'm not even in it.",
      "Keep your hands where I can see them.",
      "That is a crime scene.",
      "Hold on to something.",
      "Look at the size of that pile.",
      "There's no way back from this.",
    ],
    4: [
      "MORE SEVENS?! FUCK.",
      "NO. NO. NO. YES.",
      "OH MY GOD OH MY GOD",
      "{n} CARDS! {n}!",
      "WHO DOES THIS?!",
      "YES!! DO IT!!",
      "I can't look. I'm looking.",
      "THIS IS INSANE",
      "somebody's gonna die",
      "STACK IT TO THE MOON",
      "AAAAAAAH",
      "FLIP THE TABLE",
      "NOT ME NOT ME NOT ME",
    ],
  },

  // a diamond hunt running on (tier from about 3, 6, 10, 15 cards; n = cards drawn so far,
  // name = the one hunting)
  hunt_beat: {
    1: [
      "Not a diamond.",
      "Nope.",
      "Still no.",
      "Come on, one little diamond.",
      "Bit unlucky.",
      "Maybe the next one.",
      "Close. Not close, but close.",
      "That's {n}. Keep going.",
      "Diamonds, {name}. Diamonds.",
      "Hearts. Again. Hilarious.",
      "The deck hates you.",
      "Fun fact: that's not a diamond.",
      "Next.",
    ],
    2: [
      "{n}! Still nothing!",
      "Is there even a diamond in there?",
      "Where are the diamonds, {name}?",
      "{name}'s gonna eat the whole deck.",
      "Somebody check for diamonds. Anywhere.",
      "Hahaha. Still no.",
      "Counting! {n}!",
      "That's not a diamond either, genius.",
      "You're doing it wrong. Somehow.",
      "Black cards only. Impressive.",
      "Try thinking diamond thoughts.",
      "I'd laugh but I'm busy counting.",
      "{name} and the deck of lies.",
    ],
    3: [
      "{n}!! HOW?!",
      "This is unreal.",
      "Statistically this doesn't happen.",
      "Check the deck for diamonds, seriously.",
      "{name}, do you even own diamonds?",
      "I'm losing it. {n} cards!",
      "The universe hates {name}.",
      "No way. No fucking way.",
      "Somebody call a doctor.",
      "Not one diamond! In {n}!",
      "I'm counting. I can't stop.",
      "Hahaha oh no. Oh nooo.",
      "Keep going! Don't you dare stop!",
    ],
    4: [
      "{n}!! {n}!!",
      "THERE ARE NO DIAMONDS",
      "THE DECK IS CURSED",
      "I CAN'T BREATHE",
      "WHAT IS HAPPENING",
      "hahahahaha stop stop",
      "THE WHOLE DECK!!",
      "END IT. END THIS.",
      "SOMEBODY HAND {name} A DIAMOND",
      "I'M GONNA PASS OUT",
      "{name}, WHAT DID YOU DO TO THE DECK",
      "BRO. BRO. BRO.",
      "hhhh ha ha haaa",
    ],
  },

  // the diamond finally came: the groan from everyone but the one drawing
  hunt_found: {
    1: [
      "Ugh. Finally.",
      "Aw. It's over.",
      "Boo. We were having fun.",
      "Just when it got good.",
      "There it is. Boring.",
      "Damn. I wanted more.",
      "Took you long enough.",
      "Lucky bastard.",
      "Aww, put it back.",
      "Thought it'd never end.",
      "Finally, my feet hurt.",
      "That's it? Disappointing.",
      "Shame.",
    ],
  },

  // a card that does not fit came back (name = the one who tried it)
  wrong_card: {
    1: [
      "That doesn't go there.",
      "Learn the rules, {name}.",
      "Nice try.",
      "Wow. Bold.",
      "Was that a joke?",
      "Read the table, genius.",
      "The rules are on the box, {name}.",
      "Where did you learn to play?",
      "Back in your hand, clown.",
      "Oh {name}. Sweet {name}.",
      "Not even close.",
      "Do you even look at the pile?",
      "That fits like a glove on a foot.",
    ],
  },

  // a wrong accusation (name = the accuser)
  wrong_accuse: {
    1: [
      "Wrong, {name}. Like always.",
      "Sit down, {name}.",
      "Accuse yourself of something useful.",
      "Fishing for cards? Sad.",
      "Nobody asked, {name}.",
      "Nice hallucination.",
      "Did your glasses fog up?",
      "That's not how this works.",
      "{name} sees things. Poor {name}.",
      "Did you even look?",
      "Zero for one. Terrible aim.",
      "Wrong person, genius.",
      "Pointing fingers like it's your job.",
      "Bold of you. And wrong.",
    ],
  },

  // said to someone caught not saying POSLEDNJA KARTA (name = the one caught)
  caught: {
    1: [
      "Forgot something, {name}?",
      "Say the word, {name}. It's one word.",
      "POSLEDNJA KARTA, you donkey.",
      "Two cards, loud mouth. Eat.",
      "Memory of a goldfish, {name}.",
      "Caught you, sneaky bastard.",
      "Nice try, {name}. Eat.",
      "One card left and one brain cell.",
      "Gotcha.",
      "Say it next time, {name}.",
      "Silence is expensive, {name}.",
      "Thought nobody was watching?",
      "Two for you, {name}. No refunds.",
    ],
  },

  // someone taking forever (1: neighbours look, 2: drumming and wrist checks, 3: slow clap)
  stall: {
    1: [
      "Hello?",
      "{name}? You there?",
      "Take your time. Please.",
      "Is it a hard game for you?",
      "Just play a card.",
      "Any day now.",
      "{name} is thinking. Oh dear.",
      "It's the card with the number on it.",
      "Are we waiting on {name}?",
      "Play something. Anything.",
      "Do you need a hint?",
      "Look at your hand, {name}. It's right there.",
      "Everything alright, {name}?",
    ],
    2: [
      "Tick tock, {name}.",
      "I'm getting older here.",
      "I've got places to be.",
      "Did {name} die?",
      "My coffee went cold.",
      "Is it loading?",
      "The deck's gonna grow moss.",
      "Hurry up. For fuck's sake.",
      "Just pick one, any one!",
      "I could've finished a whole game.",
      "{name}. Card. Now.",
      "This is painful.",
      "I'm watching paint dry. Faster.",
    ],
    3: [
      "Wow. Slow. Clap.",
      "BRAVO. Truly.",
      "Congratulations, you broke the game.",
      "{name}, I will pay you to play.",
      "I'm going home.",
      "Somebody wake {name} up.",
      "The next ice age is faster.",
      "Fuck's sake, {name}!",
      "Genuinely, any card. Please.",
      "I've aged ten years.",
      "Do you want a medal for this?",
      "I'm gonna play your hand myself.",
      "Is this a hostage situation?",
    ],
  },

  // someone got skipped (name = the one skipped)
  blocked: {
    1: [
      "Skipped! Sit down, {name}.",
      "Not your turn, {name}.",
      "Bye, {name}.",
      "Eight. Enjoy the bench.",
      "Too bad, {name}. Next.",
      "{name} is on pause.",
      "Your turn got stolen. Welcome.",
      "Wave to {name} as we pass.",
      "{name}'s out of the party.",
      "Blocked. Like your sense of direction.",
      "Nobody missed you.",
      "Time out, {name}.",
      "Skipped like a bad song.",
      "Hold my seat, {name}.",
    ],
  },

  // the direction flipped
  reverse: {
    1: [
      "Wrong way, everybody!",
      "Turn around, we're going back.",
      "And now backwards.",
      "Oh, the queen. Rude.",
      "Plot twist.",
      "Great. Now it's me next.",
      "Other direction. Pay attention.",
      "Whoa, whoa, who's next now?",
      "Spin it, queen.",
      "My head hurts. Which way?",
      "That's one way to ruin a plan.",
      "Directions are for the weak.",
      "Back it up, back it up.",
      "Hope you had a plan.",
    ],
  },

  // someone stole the turn with the identical card (name = the one who jumped in)
  jump_in: {
    1: [
      "Mine!",
      "Thank you very much.",
      "Out of my way.",
      "Wait, WHAT?",
      "Oh, you fast little shit.",
      "Hey! That was my turn!",
      "Hands off, {name}!",
      "Sneaky, {name}.",
      "Whoa, {name}. Chill.",
      "Look who's got fast hands.",
      "Thief!",
      "Where did that come from?",
      "Snooze, you lose.",
      "Sorry. Not sorry.",
    ],
  },

  // someone won by jumping on an open ace (name = the winner)
  ace_steal: {
    1: [
      "{name} STOLE THE ACE!",
      "OH, YOU FILTHY THIEF!",
      "That's not legal. Is it legal?",
      "Right out of the hand!",
      "OH, THAT'S FILTHY. THAT'S FILTHY.",
      "You left it open, you clown!",
      "The door was open!",
      "Never leave an ace alone, kids.",
      "That's cold. That's so cold.",
      "I am screaming on the inside.",
      "Daylight robbery!",
      "Rules say yes. Heart says no.",
      "WINNER BY THEFT!",
      "I want to hug and strangle {name}.",
    ],
  },

  // the round's winner
  win: {
    1: [
      "Thank you, thank you.",
      "Easy. Next.",
      "Pay up, losers.",
      "That's how it's done.",
      "Applause. Slowly. Please.",
      "I'd say good game. It wasn't.",
      "Hands clean, hand empty.",
      "I'm not gloating. Okay, I am.",
      "Kneel.",
      "Skill. Pure skill.",
      "Luck? Call it talent.",
      "Another win for the good guys.",
      "You played well. For losers.",
      "Don't hate the player.",
    ],
  },

  // a loser at the reveal (n = cards left in hand)
  lose: {
    1: [
      "Fuck this game.",
      "Count my cards. Go on. Laugh.",
      "Rigged.",
      "I had a plan. It was bad.",
      "Shame count: {n}.",
      "Next round I'm killing you all.",
      "I let you win. Obviously.",
      "Good game. Fuck you.",
      "My cards hate me.",
      "I'm cursed, you know that?",
      "Whatever. I'm getting a beer.",
      "Don't look at my hand.",
      "Wait till the next one.",
      "I'll be back. Angrier.",
    ],
  },

  // idle cockiness from whoever leads
  ahead: {
    1: [
      "Just doing my thing up here.",
      "Nice view from the top.",
      "You guys are cute.",
      "I could do this with my eyes closed.",
      "Somebody get me a trophy.",
      "Don't worry, you'll catch up. Never.",
      "Winning's boring, honestly.",
      "Is it my turn? Am I winning again?",
      "How's it feel down there?",
      "This is my table.",
      "Scoreboard doesn't lie.",
      "I'd teach you but you wouldn't learn.",
      "Leaning back. Real comfy.",
      "Hit me with your best shot. Miss.",
    ],
  },

  // idle bitterness from whoever is last
  behind: {
    1: [
      "This game is trash.",
      "Of course I'm last.",
      "I hate you all equally.",
      "Rigged. All of it.",
      "I'm just here for the snacks.",
      "Somebody's cheating. I'll find out who.",
      "Don't talk to me.",
      "Last place has better snacks.",
      "I'm gonna flip this table.",
      "Whatever, it's just a game. FUCK.",
      "Comeback incoming. Any minute now.",
      "My luck is a joke.",
      "Remind me why I play with you.",
      "Watch me turn it around. Watch.",
    ],
  },

  // small talk as the cards go round
  deal: {
    1: [
      "Give me something good for once.",
      "Don't shuffle like that.",
      "Your dealing is a crime.",
      "One at a time, not a pile.",
      "Cut it right, bastard.",
      "Alright, let's rob each other.",
      "Fresh cards. Fresh start. Ha.",
      "Lucky hand incoming, I can feel it.",
      "You deal like my uncle drives.",
      "Hurry. I'm bleeding time.",
      "Who's losing tonight? Not me.",
      "No aces for me again, huh.",
      "Good luck. You'll need it.",
      "Remember the rules? Doesn't matter.",
    ],
  },

  // taunts, aimed at {name}
  taunt_laugh: {
    1: [
      "Hahaha, {name}!",
      "Look at {name}. Just look.",
      "Ha! Face of a loser.",
      "Oh, {name}. Never change.",
      "You're so bad, it's funny.",
      "Hee hee. Nice cards, {name}.",
      "Hahaha. Sad.",
      "{name}, you're a joke. Love you.",
      "Ha! Classic {name}.",
      "Stop, you're killing me, {name}.",
      "Laughing at you, not with you.",
      "That's the best you've got?",
      "Hahaha. Oh, {name}.",
    ],
  },
  taunt_point: {
    1: [
      "You. Yes, you, {name}.",
      "Look, everyone, it's {name}.",
      "That one right there.",
      "{name}. The reason we're all here.",
      "Exhibit A: {name}.",
      "Behold, {name}.",
      "There's the genius.",
      "{name}, is this your hand or a disaster?",
      "I see you, {name}. Barely.",
      "Wanted: {name}, for crimes against cards.",
      "Hey {name}! Yes, you!",
      "That's right, you.",
      "Look at {name}'s face right now.",
    ],
  },
  taunt_insult: {
    1: [
      "{name}, you play like shit.",
      "Your mother's embarrassed, {name}.",
      "You couldn't win a coin flip.",
      "Dumbass. Truly.",
      "{name}'s face is a crime.",
      "Awful. Just awful, {name}.",
      "Who taught you to play? Their enemy?",
      "Your hand is a health hazard.",
      "You're a walking bad beat, {name}.",
      "Your face right now, {name}. Priceless.",
      "{name}, go sit in the corner.",
      "I've seen better hands on a clock.",
      "Shut up and eat, {name}.",
      "Even your cards hate you.",
    ],
  },
  taunt_clap: {
    1: [
      "Bravo, {name}. Bravo.",
      "Wow. Impressive. For a toddler.",
      "*clap* *clap* *clap*",
      "Slow clap for {name}.",
      "Well played. Not.",
      "Standing ovation. For the clown.",
      "Great job, {name}. Terrible, great.",
      "Applause for the champion of nothing.",
      "Oh yes. Clap, clap.",
      "Nobody's ever done it that badly.",
      "Genius. Absolute genius.",
      "More. Do more, {name}.",
      "Fantastic. Do it again.",
    ],
  },
  // the target's comeback
  taunt_reply: {
    1: [
      "Laugh now. I'll remember.",
      "Fuck you too.",
      "Say that again, I dare you.",
      "Look who's talking.",
      "Wait till I get something decent.",
      "Yeah, yeah. Keep clapping.",
      "Enjoy it while it lasts.",
      "Cute. Real cute.",
      "I've seen your hand. Don't.",
      "Wait for my turn.",
      "Ha. Ha. Ha.",
      "You're next. Believe me.",
      "Say it to my face. Oh, you did.",
      "Screw you, then.",
    ],
  },
  // he has just been insulted: hurt or offended (the animator's bucket, 17 Dec)
  insulted: {
    1: [
      "Wow. Okay. Wow.",
      "That one actually hurt, you prick.",
      "Rude. I was having a nice time.",
      "My own friends. Unbelievable.",
      "I'm telling your mother, {name}.",
      "Excuse me? EXCUSE me?",
      "Oh, that's low. Even for you.",
      "Fine. I'm not talking to you.",
      "You kiss your grandma with that mouth?",
      "I have feelings, you bastard.",
      "Noted, {name}. Written down. Underlined.",
      "Uncalled for. Completely uncalled for.",
      "I didn't come here to be abused. Much.",
      "Keep going. See who drives you home.",
      "That's it. You're off the wedding list.",
      "Ouch. Right in the pride.",
    ],
  },
  // someone slow-claps him right after he ate cards: he knows what it means
  clap_ironic_reply: {
    1: [
      "Very funny. Hilarious.",
      "Clap again and lose the hands.",
      "Yes, yes. Thank you. Shut up.",
      "Oh, piss off with the clapping.",
      "Keep clapping, {name}. Your turn's coming.",
      "I can hear the sarcasm from here.",
      "Stick your applause, {name}.",
      "Wonderful. A comedian.",
      "Enjoying yourself? Good. Choke on it.",
      "That clap better be for someone else.",
      "Ha ha. So funny I forgot to laugh.",
      "One more clap. Go on. Try me.",
    ],
  },
  // someone claps for him and means it: he takes it
  clap_real_reply: {
    1: [
      "Thank you, thank you. I know.",
      "Finally, some respect at this table.",
      "No autographs, please.",
      "Watch and learn, you animals.",
      "I'd like to thank my cards.",
      "Yes. More of that. Louder.",
      "That's what skill looks like.",
      "Hold the applause. Actually, don't.",
      "About time somebody noticed.",
      "Too kind. Keep going.",
      "Take notes, {name}.",
      "I accept. Now pay attention.",
    ],
  },
};

// ---- lines only one person says: OWN[cast][category] or OWN[cast]['category:tier']
// (mixed in about one time in four when the category fits them)
export const OWN = {
  // short fuse; slams, glares, steams
  zoki: {
    self_eat: ["Don't. Say. A word.", "Keep laughing. Keep laughing.", "I swear I'll break something."],
    'self_eat:3': ["I'M GONNA STRANGLE THIS DECK."],
    lose: ["Count to ten, Gary. One. Two. Fuck it."],
    stall: ["Play the damn card!"],
    behind: ["I'll break this table in half."],
    watch_eat: ["Ha! Finally someone else."],
    blocked: ["Skipped?! Who decided that?!"],
    taunt_insult: ["Say that again. I dare you, {name}."],
  },
  // older lady; ruthless; tiny smile, then a cackle
  mica: {
    watch_eat: ["Eat up, dear. Eat it all.", "Hee hee hee. Oh, you poor thing."],
    did_it: ["Oh, was that mine, dear? Hee hee.", "I've buried better players, {name}."],
    win: ["Doris wins again. Pay up, dears."],
    ahead: ["I'm only being nice because I'm winning."],
    taunt_insult: ["Bless your heart, you useless shit, {name}."],
    lose: ["I'm letting you win. Out of pity."],
    caught: ["Forgot, sweetheart? Eat."],
    'stack_up:3': ["Hee hee hee. Pile it on, dears."],
  },
  // cocky; finger guns; leans back
  gaga: {
    win: ["Pew pew. Too easy.", "Chad's in the building."],
    ahead: ["Lean back. Arm over the chair. Perfect.", "Look at this beautiful mullet win."],
    did_it: ["Finger guns, {name}. Pew pew."],
    watch_eat: ["Pew! Right in the cards, {name}."],
    jump_in: ["Fastest hands at the table."],
    taunt_point: ["Pew pew. Right at you, {name}."],
    lose: ["I let you win. It's called charity."],
    behind: ["Temporary. I'm a comeback story."],
  },
  // slow and heavy; silent wheeze; the staller
  baja: {
    stall: ["I'm thinking... slowly.", "Patience. This is art.", "Hhh... one second..."],
    watch_eat: ["Hhh. Hhhh. Hhhhh."],
    self_eat: ["Hhhh... slow cards. Savoring."],
    'hunt_beat:3': ["Hhh... can't... breathe..."],
    win: ["Oh. Did I win? Hhh. Nice."],
    did_it: ["Hhh. Slowly but surely, {name}."],
    behind: ["I'm the tortoise. Wait for it."],
    deal: ["Deal slower. I'm not ready."],
    lose: ["I need a nap now."],
  },
  // neat; slow clap; one raised brow
  cica: {
    taunt_clap: ["One. Clap. Two. Clap. Terrible."],
    wrong_card: ["Cards go square, {name}. Try it."],
    watch_eat: ["Tragic. Truly. Tragic."],
    win: ["Neatly done."],
    stall: ["I'm raising one eyebrow. Count it."],
    caught: ["Procedure, {name}. Procedure."],
    ahead: ["Everything in order, as always."],
    lose: ["Messy. This was a messy game."],
    'hunt_beat:2': ["Not a diamond. Noted. Tidy up."],
  },
  // twitchy and fast; giggles; sloppy
  laki: {
    watch_eat: ["hehe hehe hehe", "Hehe oh no hehe"],
    ace_steal: ["WAIT. I LEFT IT OPEN?!"],
    self_eat: ["wait wait wait nononono"],
    did_it: ["hehe oops hehe"],
    jump_in: ["Zip zip! Hehe!"],
    win: ["I WON?! hehe wait I won!"],
    taunt_laugh: ["Hehehe, {name}! Hehehe!"],
    deal: ["Faster faster faster!"],
    hunt_beat: ["{n}!! hehe {n}!!"],
  },
  // pedantic; counts other people's cards out loud
  profa: {
    'watch_eat:3': ["Counting. That's {n}. Statistically absurd."],
    hunt_beat: ["Roughly one card in four is a diamond.", "Probability says otherwise, {name}."],
    wrong_card: ["It's in the rules, {name}. Page one."],
    wrong_accuse: ["False accusation. Noted, {name}."],
    caught: ["That's a violation, {name}. Two cards."],
    stall: ["By my count, {name} has taken too long."],
    win: ["Mathematically sound."],
    lose: ["The odds were against me. Fucking odds."],
    'stack_up:3': ["Nine cards. Do the maths, whoever's next."],
    self_eat: ["Statistically, this was unlikely."],
  },
  // loud; bangs the table; belly laugh; hugs the air
  kum: {
    'watch_eat:3': ["HA HA HA HA!", "BANG BANG! Eat, {name}!"],
    'watch_eat:4': ["COME HERE, {name}! HUG ME!"],
    win: ["COME HERE! Everybody hug me!"],
    did_it: ["HA! Tony strikes again!"],
    taunt_laugh: ["HA HA HA! {name}, my friend!"],
    behind: ["I'm last? I'm LOUD!"],
    ahead: ["I'm winning! Hug the air!"],
    stack_up: ["BIGGER! MORE! HA HA!"],
    lose: ["Fuck it! Next round! Drinks!"],
    hunt_beat: ["HA HA! Not yet!"],
  },
  // deadpan; chews gum; films you on her phone
  seka: {
    watch_eat: ["Recording. Keep eating.", "Chew. Film. Smile."],
    self_eat: ["...Delete that."],
    did_it: ["Good content, {name}."],
    win: ["Cool. Again."],
    lose: ["Mm. Whatever."],
    stall: ["Still filming. Take your time."],
    hunt_beat: ["Day {n}. Still no diamond."],
    caught: ["Got it on camera, {name}."],
    taunt_clap: ["Mm. Impressive. Not."],
    ahead: ["Yawn. Winning again."],
  },
  // dozes off; wakes up and laughs late; sloppy
  deda: {
    watch_eat: ["Huh? Who's eating? Hehe. Late.", "Hehehe. Wait, why are we laughing?"],
    stall: ["Zzzz... huh? What?"],
    hunt_found: ["Wait, did I miss it? Zzz."],
    did_it: ["I did that? Good. Wake me later."],
    ace_steal: ["Hm? Somebody cheated? Hehe."],
    win: ["I won? In my sleep? Ha."],
    behind: ["I'm not last. I'm resting."],
    deal: ["Is it my cards already?"],
    blocked: ["Huh? Skipped? Good. Nap."],
  },
  // headbangs as the 7s stack; devil horns for a win
  zile: {
    stack_up: ["\\m/ LOUDER! MORE SEVENS!"],
    win: ["\\m/ Hell yes. Pay up."],
    watch_eat: ["Headbanging for {name}!"],
    'hunt_beat:4': ["THIS IS METAL"],
    self_eat: ["Pain is just the beat."],
    did_it: ["Sacrificed, {name}. \\m/"],
    ahead: ["Louder. I'm winning."],
    lose: ["It's only noise. I'm out."],
    taunt_insult: ["You play like a broken amp, {name}."],
    deal: ["Turn it up. Deal faster."],
  },
  // dramatic; chef's kiss for a good play, hands on head for a bad one
  sef: {
    win: ["Magnifique. Chef's kiss."],
    watch_eat: ["A tragedy! A masterpiece of tragedy!"],
    self_eat: ["My soul. It's burnt."],
    did_it: ["Served cold, {name}. Delicious."],
    wrong_card: ["Dear god, {name}. Where's your taste?"],
    stack_up: ["More spice! More sevens!"],
    lose: ["I'm raw. Underdone. Lost."],
    'hunt_beat:3': ["Overcooked. The deck is overcooked."],
    caught: ["Undercooked, {name}. Send it back."],
  },
};

export const CAST = Object.keys(OWN);

Object.assign(CATEGORIES, GIM_CATEGORIES); Object.assign(LINES, GIM_LINES);

// how often a character's own line replaces a shared one, when they have one for the category
const OWN_SHARE = 0.25;

function usable(line, hasName, hasN) {
  if (!hasName && line.includes('{name}')) return false;
  if (!hasN && line.includes('{n}')) return false;
  return true;
}

function fill(line, name, n) {
  return line.replace(/\{name\}/g, name).replace(/\{n\}/g, n);
}

export function pick(category, tier, ctx) {
  const tiers = CATEGORIES[category];
  if (!tiers) return null;
  const c = ctx || {};
  const rnd = typeof c.rnd === 'function' ? c.rnd : () => 0.5;
  // a category with one tier ignores the tier; otherwise the tier is clamped into the range
  let t = tiers[0];
  if (tiers.length > 1) {
    const asked = Number(tier);
    if (!Number.isFinite(asked)) return null;
    t = Math.max(tiers[0], Math.min(tiers[tiers.length - 1], Math.round(asked)));
  }
  const bank = LINES[category] && LINES[category][t];
  if (!bank) return null;

  const hasName = c.name != null && String(c.name) !== '';
  const hasN = Number.isFinite(Number(c.n)) && c.n !== null && c.n !== '';
  const name = hasName ? String(c.name) : '';
  const n = hasN ? String(Math.round(Number(c.n))) : '';

  let list = bank.filter((l) => usable(l, hasName, hasN));
  const own = OWN[c.cast];
  if (own) {
    const mine = [...(own[category] || []), ...(own[category + ':' + t] || [])].filter((l) => usable(l, hasName, hasN));
    if (mine.length && rnd() < OWN_SHARE) list = mine;
  }
  if (!list.length) return null;
  const r = Number(rnd());
  const i = Number.isFinite(r) ? Math.min(list.length - 1, Math.max(0, Math.floor(r * list.length))) : 0;
  return fill(list[i], name, n);
}
