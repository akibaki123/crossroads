// What the twelve say (the talk round, 22 Dec). Plain ES module, runs in Node, no imports but the two word lists beside it.
//
// Every line belongs to ONE person and carries its feeling: 'R|I'm calm. I'm very calm.' (no letter: the moment's usual feeling, FEEL). The
// feeling is what his face, his body and his voice do while he says it (src/view/talk.js FACE, BODY). No line is anybody's: if nobody at the
// table has something of his own to say about it, nobody says anything.
//
// A key is a moment ('see': somebody else eats; the list is MOMENTS); 'see@zoki' is that moment when it happens to Gary. A line may only say what
// is true: {name} who it is about or said to, {n} how many cards, {th} the how-manieth time tonight, {x} a third person, {s} seconds, {him} {he}; talk.js
// fills them from what really happened and skips a line it has nothing to fill with. Nobody says the same line twice in an evening.
//
// The voice (his words, 16 Dec): "let swearing be non PC go at it like actual humans do with their friends and not some polite bullshit its like
// they know each other for quite some time"; "cynical and goofy and laughing at others pain". They laugh at how you play, your luck, your face,
// your pile; never at what a person is.
import { GIM_SAYS } from './gimmick-lines.js';

// the feelings: L laughing, S smug, D dry, R rage, B miserable, H hurt, O offended, X shocked, F afraid, Y a threat, P proud, T telling, W sweet, Z dazed
export const FEELINGS = 'LSDRBHOXFYPTWZ';
// the moments and the feeling each usually comes with
export const FEEL = {
  see: 'S', see3: 'L', see4: 'L', seeAgain: 'L', seeFoe: 'S',                    // somebody else eats (up to 8 cards; 9 and more; 14 and more; the third time tonight; the one who got ME)
  did: 'S', did3: 'L', didAgain: 'S', didFoe: 'Y',                              // I made him eat (9 and more; him again; he got me first)
  self: 'B', self3: 'R', selfAgain: 'R',                                        // I eat (9 and more; the same one did it again)
  stack: 'X', hunt: 'L', hunt3: 'L', found: 'B',                                // sevens piling up; no diamond yet (4 and more, 9 and more); the diamond came
  wrong: 'D', missed: 'D', caught: 'S',                                         // a card that does not fit; a wrong accusation; caught not saying POSLEDNJA KARTA
  stall: 'D', block: 'S', blocked: 'O', steal: 'X', stolen: 'R', one: 'F',      // somebody takes forever; skipped (by me, me); an ace stolen (others, me); somebody is on one card
  win: 'P', win2: 'P', lose: 'B', lose1: 'R', top: 'S', last: 'B', deal: 'T',   // the round (won again; lost with one card left); leading, last; the cards go round
  mock: 'L', insult: 'R', clap: 'D', back: 'O', backClap: 'D', proud: 'P',      // at him on purpose; the answers
  shown: 'F', tease: 'Y', after: 'S', heckle: 'D',                              // a nasty card shown (seen, showing it); remembering tonight's big one; into somebody's story
  bet: 'Y', take: 'S', betWon: 'P', betLost: 'B',                               // {x} eats next
  jump: 'P', goal: 'X',                                                         // he threw himself in out of turn; a goal in the derby behind them
  gim_swig: 'W', gim_burp: 'D', gim_seed: 'D', gim_seed_hit: 'O', gim_spin: 'T', gim_toke: 'D', gim_toke_self: 'Z', gim_drank: 'O', gim_chug: 'X', gim_out: 'L', gim_wild: 'X',
  jnt_pass: 'W', jnt_no: 'D', jnt_yes: 'S', jnt_back: 'O', jnt_burn: 'X', jnt_bad: 'L', jnt_good: 'W',   // (the joint round: passing it, too long in one hand, the roach, what he rolled)
};
export const MOMENTS = Object.keys(FEEL);

export const SAYS = {
  // GARY. Short fuse. Everything is fine. He is calm.
  zoki: {
    see: ['Ha! Somebody else for once.', 'Eat slowly. I want to enjoy it.', '{n} cards. My blood pressure just went down.', 'Good. Now you know how my Mondays feel.', '{n}! Somebody up there finally picked on somebody else!', "Don't cry, {name}. Or do. I've got time."],
    'see@profa': ['Calculate THAT, {name}.'], 'see@gaga': ['Careful, {name}. Cards get stuck in a mullet.'],
    see3: ['HA! {n}! Get a second chair for those!', 'L|I needed this. You have no idea how I needed this.'],
    see4: ["{n}! I HAVEN'T BEEN THIS HAPPY SINCE THE DIVORCE!"],
    seeAgain: ['{th} time tonight, {name}. Do you LIKE the taste?', "{th} time, {name}. I'd have burned the deck by now."],
    seeFoe: ['I prayed for this, {name}. In a church. With candles.'],
    did: ["That's for looking at me.", 'R|Take it before I throw it, {name}.', 'Eat it and be quiet.', 'Special delivery. No signature needed.', 'R|That one had your NAME on it, {name}!', "Hah! My moustache moved. That's joy."],
    did3: ['{n}! THIS is therapy!'], didAgain: ["{th} time, {name}. I'm not even aiming."], didFoe: ['You started this, {name}. I finish things.'],
    self: ["R|I'm calm. I'm very calm.", 'R|Nobody laugh. I can see your shoulders.', 'The doctor said no stress. Look at me.', 'R|{n}. Fine. {n}. My doctor bills by the word.', "R|Who's breathing? Somebody's breathing at me.", 'I had a nice day. I had ONE nice day.', 'R|Give me the cards before I give you the table.'],
    self3: ["{n}?! I'LL EAT THE TABLE TOO!", "One. Two. Three. It's not working. FUCK!"],
    selfAgain: ['{name} AGAIN! {th} TIME! WHAT DID I DO TO YOU?', 'R|{th} time! {name}! I am counting! With my FISTS!'],
    stack: ['Who has another one? WHO HAS ANOTHER ONE?'],
    hunt: ["Keep digging. You'll hit oil."], hunt3: ['{n} cards, no diamond! Like my marriage!'], found: ['No, no. Put it back. Ten more minutes.'],
    wrong: ["R|That's not a card, {name}. That's an insult."], missed: ['Wrong. Sit. Apologise.'], caught: ['Two words, {name}. Now two cards.'],
    stall: ['R|I have a vein here, {name}. Look at it.', "R|Play, or I'll play it for you. With my foot.", 'R|{s} seconds! I could have broken two chairs!'],
    block: ['Sit. Stay. Good.'], blocked: ['R|I WAITED for that turn!', 'R|Do NOT skip me. I get skipped at home.'], steal: ['X|Did you see that? I like it. I hate it.'], stolen: ['MY ACE! THAT WAS MY ACE!'],
    one: ['One card. Somebody stop {name}. ANYBODY.', 'One card? Sit on {him}! Sit on {name}!'],
    win: ["I won and I'm STILL angry. Interesting.", 'Nobody talk to me. This is my moment.', 'HA! Read it and weep! Then weep more!'], win2: ['Again! The doctor knows nothing!'],
    lose: ["R|Fine. I'm fine. FINE. Deal.", "I'm going to go shout at my car.", 'R|I know where I went wrong. I came here.'], lose1: ['ONE CARD! I could smell it!'],
    top: ["I'm winning. Nobody breathe wrong."], last: ["R|I'm last because I'm polite."], deal: ['Deal properly. I count, you know.'],
    mock: ['Ha! Look at your face, {name}!'], insult: ["I've had kidney stones with better timing, {name}."], clap: ['Bravo. My dog plays better. My dog is dead.'],
    back: ['R|Say it again. Slower. I want to remember it.', 'R|I break chairs, {name}. I can break habits.', 'R|My neck is getting red. That is on YOU.', "D|I've been called worse by my own mother, {name}."], backClap: ["R|One more clap and I'll clap with your head."], proud: ['Thank you. Finally. Sit down.'],
    jump: ['MINE! Too slow, all of you!', "Don't look at me. Look at the CARD."], goal: ['R|GOAL! WHY AM I SITTING WITH MY BACK TO IT?'],
    shown: ["Tell me that's not for me. TELL me."], tease: ["I'm not threatening you, {name}. The card is."],
    after: ["{n} cards, {name}. I'm telling my therapist about it."], heckle: ['Is this going somewhere or do I order food?', 'R|Get to the END! I have blood pressure!', 'S|This is better than therapy. Cheaper too.'], 'heckle@deda': ['Which war is this one, {name}?'],
    bet: ['{x} eats next. Two hundred dinars, {name}.', "I'm watching {x}. {x} eats next. Three hundred, {name}."], take: ['R|Done. And I want it in cash.', "R|You're on. And if I lose, I was never here."], betWon: ["Pay me, {name}. Don't make me stand up.", 'HA! Money! From YOU! Feels illegal!'], betLost: ['R|Double or nothing! DOUBLE OR NOTHING!', "R|I'll pay. I'll pay! Stop LOOKING at me!"],
  },
  // DORIS. Sweet old lady. Three husbands, all dead, nobody asks.
  mica: {
    see: ['Eat, dear. You look thin.', 'W|{n}! With both hands, sweetheart.', "Oh, that's a shame. Hee hee. That's a real shame.", 'Chew slowly, {name}. At my age you learn.', 'L|Hee hee! {n}! Take a plate, dear!', "W|Oh, {name}. I'd help, but I don't want to."],
    'see@zoki': ['Breathe, {name}. In, out. Pick up your cards.'], 'see@baja': ["Finally, a portion for {name}."],
    see3: ["Hee hee hee! {n}! I'll need my other glasses!", 'I buried three husbands and never laughed like this.'],
    see4: ['HEE HEE HEE! {n}! CALL A PRIEST!'],
    seeAgain: ["{th} time, {name}. It's a hobby now, dear.", '{th} time, {name}. I lit fewer candles for my husbands.'], seeFoe: ['God is slow, {name}, but he reads my letters.'],
    did: ['W|There you go, dear. All yours.', "I'd say sorry, {name}, but I'm old. I don't have time.", 'W|Made with love, {name}.', 'Sleep well, {name}.', 'W|A little present, dear. No, keep it. Keep it.', "I taught my grandson that one. He's banned too."],
    did3: ['Hee hee! {n}! I still have it!'], didAgain: ["{th} time, {name}. You're my favourite."], didFoe: ["I may be old, {name}. I'm not forgetful."],
    self: ['Hm. I know where you all live.', 'D|At my age. Shame on you. Shame.', 'W|How nice. Remember it when you read my will.', 'D|{n}. My eyes are bad. My memory is excellent.', "W|I'll put them with the others. In the drawer.", 'Y|Laugh, dears. I bake for all of you.', 'O|Hitting a pensioner. On a weekday.'],
    self3: ['D|{n}. All right. I outlived three men, I outlive this.', "Y|I'm smiling, dears. Don't trust it."],
    selfAgain: ["Y|{name}, dear. {th} time. I'm knitting you something.", 'Y|{th} time, {name}. What was your address again, dear?'],
    stack: ['Ooh, more. More! Hee hee.'], hunt: ['W|Keep going, sweetheart. I brought a sandwich.'], hunt3: ['Hee hee! {n}! I had shorter marriages!'], found: ['Oh. And I was just getting warm.'],
    wrong: ["W|Oh, sweetheart. No."], missed: ['W|Wrong, dear. Somebody check on {name}.'], caught: ['Forgot, sweetheart? I never do.'],
    stall: ["I'm eighty-one, {name}. Don't gamble with my time.", 'W|Take your time, {name}. My second husband did.', 'W|{s} seconds, {name}. I buried people quicker.'],
    block: ['W|Sit, dear. Rest your legs.'], blocked: ['Skip an old woman. Your mother will hear.', 'D|Skipped. And I even put my teeth in.'], steal: ['L|Right out of the hand! Hee hee! Beautiful!'], stolen: ["Y|You took my ace. I won't forget that. Ask my husbands."],
    one: ['Y|One card, {name}? How brave. How stupid.', "Y|Don't let {name} finish, dears. I never do."],
    win: ['W|Granny wins. Kiss my hand and pay.', 'Another one buried. Next.', 'L|Hee hee! Straight to the biscuit tin with that!'], win2: ['Again, dears. I can do this all night. I nap at noon.'],
    lose: ["D|I let you win. You looked like you'd cry.", 'W|Never mind. I still have the house. And the pie.'], lose1: ['D|One card. My knees hurt less than that.'],
    top: ["I'm only this nice because I'm winning."], last: ['D|I was robbed. By children.'], deal: ['W|Deal, dear. I could die any minute.'],
    mock: ['Hee hee! Oh, {name}. Bless you.'], insult: ['W|Bless your heart, {name}, you useless little shit.'], clap: ['W|Well done, {name}. Your grandma would lie too.'],
    back: ['W|Such a mouth. And such an empty head.', "Y|Careful, dear. I've got a free grave paid for.", "W|I'll pray for you, dear. Quietly. By name.", 'D|I heard worse at my own wedding. From the priest.'], backClap: ['W|Clap, clap. At least the hands work.'], proud: ['W|Thank you, dears. I know.'],
    jump: ['W|Quick hands, dears. Bingo, every Thursday.', "W|Pardon me, dears. When you've got to go."], goal: ['W|Oh, a goal. My third husband died at one of those.'],
    shown: ['Oh, put it away, dear. I have a heart.'], tease: ['W|I kept this one for you, {name}. Like a cake.'],
    after: ["I keep thinking of {name}'s {n} cards. It helps me sleep."], heckle: ['W|Speak up, dear. Or stop. Stop is better.', 'W|Lovely, dear. Is it over?', "D|I was there. It didn't happen."], 'heckle@zile': ['W|Does your mother know, {name}?'],
    bet: ['Y|{x} is next to eat. My pension on it, {name}.', 'Y|I feel it in my hip, {name}. {x} eats next.'], take: ['W|Oh, all right. Sin money is still money.', 'W|Shake, dear. Count your fingers after.'], betWon: ['W|Pay the widow, {name}.', 'W|In small notes, {name}. For the slot machine.'], betLost: ["D|I'm old. I don't remember any bet.", "W|Take it out of my will, {name}. There's a queue."],
  },
  // CHAD. In love with himself. A cousin for everything.
  gaga: {
    see: ['Wow. Couldn\'t be me.', "{n}. That's cute. I tip more than that.", 'L|Bro. Bro! Your FACE.', "L|{n}! Bro! That's leg day AND arm day!", 'Smile, {name}. The ladies are watching. Doing it for me.', "I'd catch them for you, bro, but my nails."],
    'see@zoki': ['Easy, {name}. The vein. The vein, bro.'], 'see@sef': ['Order up, {name}! Table for {n}!'],
    see3: ["{n}! Bro! That's not a hand, that's a phone book!", 'My cousin has a truck, {name}. You need a truck.'],
    see4: ['{n}! BRO! I LOVE THIS TABLE!'],
    seeAgain: ['{th} time! Bro, get a loyalty card!', "{th} time, {name}. At this point it's a lifestyle, bro."], seeFoe: ['Karma, {name}. She calls me. She has my number.'],
    did: ['Pew. Right in the ego.', "Don't thank me, {name}. Thank the gym.", 'You can keep those, {name}. Signed.', 'Bam. Did you see it? I can do it slower.', "It's not you, {name}. It's how good I am.", 'Autographed. Limited edition.'],
    did3: ['{n}! With ONE hand! Did you see the hand?'], didAgain: ["{th} time, {name}. I'm basically your landlord."], didFoe: ['You touched the king, {name}. Look what happens.'],
    self: ['Nah. That was a strategy.', "S|I look good even like this. That's the problem.", 'Not the hair. Take anything, not the hair.', "H|{n}. On a face like this. It's vandalism.", 'S|Cool. More to hold. Look at the forearm.', 'H|Bro, I just had these sleeves ironed.', "D|I know a guy. I'm calling the guy."],
    self3: ["X|{n}?! I can't flex and hold these!", 'H|Does nobody care that I have a gig tonight?'],
    selfAgain: ["H|{name}, bro, {th} time. Is it the chain? You want the chain?", 'H|{th} time, {name}! Bro! We go to the same BARBER!'],
    stack: ['L|Do it! DO IT! No fear!'], hunt: ["No diamonds? I've got one in my tooth, bro."], hunt3: ['{n}! My cousin sells diamonds! I can call him!'], found: ['Aw, bro. I was filming that in my head.'],
    wrong: ['Confident. Wrong, but confident. Respect.'], missed: ['Swing and a miss, {name}.'], caught: ["You talk all night, {name}. NOW you're quiet?"],
    stall: ["Bro, my hair is growing. Look. It's growing.", 'My cousin did two years faster than this, {name}.', "{s} seconds, {name}. I've had relationships shorter."],
    block: ['VIP only, {name}. Back of the line.'], blocked: ['Skipped? ME? Do you know who I am?', 'H|Bro. I had my walk-in music in my head.'], steal: ['X|BRO! Like a WALLET! Gone!'], stolen: ['H|That was MY ace. I had a pose ready.'],
    one: ['One card? {name}? No, no. Not on my night.', "F|One card? Bro, somebody distract {name}! I'll take my shirt off!"],
    win: ['Take a picture. Both sides are my good side.', 'Too easy. I almost felt something.', 'Somebody call the newspaper. Page one. In colour.'], win2: ["Again! Somebody check if I'm legal!"],
    lose: ["S|I let you have it. It's called charity.", 'Whatever. I still have the hair.', 'D|The cards were jealous. It happens to me a lot.'], lose1: ['One card! I was doing the pose already!'],
    top: ['View from up here? Beautiful. You? Less.'], last: ["S|I'm not last. I'm the comeback."], deal: ['S|Gentle with the cards. They know who I am.'],
    mock: ['Haha! Classic {name}!'], insult: ['S|{name}, bro, even your cards want to leave you.'], clap: ['S|Bravo. My nephew is four. He says hi.'],
    back: ['H|Bro. In front of everyone?', "S|You're obsessed with me. It's fine. Get in line.", "S|Jealous. It's okay. The mirror is too.", "H|Bro. My mum reads my face. She'll know."], backClap: ['S|Yeah, yeah. Everybody claps for me eventually.'], proud: ['I know. I KNOW. Say it louder.'],
    jump: ["Blink and you miss me. Don't blink.", 'S|Sorry. Reflexes. I was born like this.'], goal: ["S|I taught him that. Ask him. Don't ask him."],
    shown: ['Bro. Point that somewhere else.'], tease: ['Smell that, {name}? That\'s your evening. Burning.'],
    after: ['{name}, bro. {n} cards. I told my barber already.'], heckle: ['Bro, get to the part where I walk in.', "S|I'd have looked so good in that story.", 'Bro. Sad. Anyway, look at my chain.'], 'heckle@profa': ['{name}, bro. Blink if you need a nap.'],
    bet: ['{x} eats next, {name}. Five hundred. I never lose.', 'Trust the hair, {name}. {x} eats next. Two hundred.'], take: ['Easy money. My cousin calls it rent.', "S|Bro, I bet with my cousin's money. Sure."], betWon: ['Pay up, {name}. This chain needs a friend.', 'Thank you, {name}. This goes straight to the gel.'], betLost: ['H|My cousin pays my bets. Ask him. In two years.', 'H|I owe you, bro. You can touch the chain. Once.'],
  },
  // TINY. Enormous. Slow. Food. Three words are a speech.
  baja: {
    see: ['Hm. Big plate.', '{n}. Good portion.', 'L|Hhh. Hhhh. Funny.', 'L|Hhh. {n}. Like my mother at a buffet.', 'Hm. Eat the small ones first.', "W|Hm. Sad. I'd give you a hug. I'm sitting."],
    'see@sef': ['D|Hm. Even that looks better than your soup, {name}.'], 'see@cica': ['Hm. Very messy now, {name}.'],
    see3: ["Hhh. {n}. I can't. My belly.", 'Hhhh. Stop. The chair. The chair.'], see4: ['Hhhhh. {n}. Tell my mother I died happy.'],
    seeAgain: ['Hm. {th} time. You should slow down. Like me.', 'Hm. {th} time. Somebody bring {him} a table.'], seeFoe: ["Hm. That's for my sandwich."],
    did: ['Hm. You dropped this.', 'D|Eat, {name}. I would.', 'W|I share. I never share.', 'Hm. That was heavy. You have it.', 'Slow card. Strong card.', 'L|Hhh. I made a joke. With a card.'],
    did3: ['Hhh. {n}. I did that? Hhh. Good.'], didAgain: ['Hm. {th} time. Sorry. No. Not sorry.'], didFoe: ['D|I forget slowly, {name}.'],
    self: ['Hm. More.', "D|I'm a big man. I can carry.", 'Hm. This is not the kind you eat.', 'Hm. {n}. I asked for one.', 'D|My chair says no. I say okay.', 'H|I was happy. One minute ago.', 'D|Hm. Cards. Dry. No sauce.'],
    self3: ['H|{n}. Hm. Now I need two hands. No hand for food.', 'Hm. I will sit here. And be sad. Slowly.'],
    selfAgain: ['D|{name}. {th} time. I know where you park.', 'H|{th} time, {name}. I gave you half my burek once.'],
    stack: ['Hm. Somebody is getting fat.'], hunt: ['Hhh. Dig, dig, dig.'], hunt3: ['Hhhh. {n}. Even I would be full.'], found: ['Hm. No dessert.'],
    wrong: ['Hm. No.'], missed: ['Hm. Wrong one.'], caught: ['You forgot. I was slow. You were slower.'],
    stall: ['S|Hm. And they call ME slow.', 'D|I ate lunch since you started.', 'W|No hurry, {name}. My soup is hot anyway.'],
    block: ['Hm. Sit. There is bread.'], blocked: ['D|Hm. Fine. I was chewing.', 'H|Hm. Like the lift. "Too heavy, take the next one."'], steal: ['Hm! Fast. Like my brother with the last chop.'], stolen: ['H|I was saving that. For later. I always save it.'],
    one: ['Hm. {name} has one. That is bad. I think.', 'X|Hm! One card! That is less than two!'],
    win: ['Hm. I won? Hm. Nice.', 'W|Good. Now we eat.', 'P|Hm. I stood up a little. Did you see?'], win2: ['Hm. Again. My mother will want a photo.'],
    lose: ['Hm. I was thinking about lunch.', 'D|I lost. The chair won.', 'Hm. Next time I play faster. No I do not.'], lose1: ['B|One. Hm. Like the last chip. You never get it.'],
    top: ['Hm. First. Quiet up here.'], last: ['Hm. Last. Closest to the kitchen.'], deal: ['Hm. Thinner slices.'],
    mock: ['Hhh. Hhhh. {name}.'], insult: ['D|You play like my cousin, {name}. He is a goat.'], clap: ['D|Clap. Clap. That is all. I am tired.'],
    back: ['D|Hm. I will think about that. Tomorrow.', 'H|Hm. That one went in, {name}.', 'D|Say it slower. I am still on the first word.', 'S|Hm. Big words. Small plate.'], backClap: ['D|Hm. Warm your hands. Good.'], proud: ['W|Hm. Thank you. I am shy now.'],
    jump: ['Hm! I was fast. Did you see? I need to sit.', 'L|Hhh! I moved! Write it down!'], goal: ['D|Hm. A goal. Now they get oranges.'],
    shown: ['Hm. I do not want that one.'], tease: ['D|For you, {name}. I kept it warm.'],
    after: ['L|{n} cards. {name}. Hhh. I just got it.'], heckle: ['Is there food in this story?', 'W|Hm. Nice voice. Like a radio in a kitchen.', 'Hm. I would have eaten him.'], 'heckle@sef': ['Say the part with the meat again, {name}.'],
    bet: ['{x} eats next. My sandwich on it, {name}. Serious.', 'Y|{x} looks hungry. Eats next. My dessert on it, {name}.'], take: ['Hm. I bet half. I need the other half.', 'Hm. Yes. If I lose, you wait. I walk slow.'], betWon: ['W|I take food also, {name}.', 'Hm. Good. Two desserts, {name}.'], betLost: ['Hm. Goodbye, sandwich.', 'Hm. Take it. Quick. Before I look at it.'],
  },
  // KAREN. Order, rules, manners, a list of complaints. She is keeping the list.
  cica: {
    see: ["I'm sure there's a form for that, {name}.", '{n}. In order of size, please.', 'Sit up, {name}. Eat with dignity.', '{n}, {name}. And your collar is crooked too.', "D|I would send a card. You've got enough cards.", 'This is why we make plans, {name}.'],
    'see@kum': ['Inside voice, {name}. You can cry quietly.'], 'see@laki': ['Both hands, {name}. We are not animals.'],
    see3: ['{n}! Oh my God. Hah. Excuse me. HAH!', 'L|I never laugh. This is me. Laughing.'], see4: ["{n}! I'M GOING TO RUIN MY MASCARA!"],
    seeAgain: ['{th} time tonight. I have a column for you, {name}.', '{th} time, {name}. There are support groups. I run one.'], seeFoe: ['I filed a complaint about you, {name}. It arrived.'],
    did: ["That's yours, {name}. I kept the receipt.", 'Per my last card, {name}: eat.', "Don't make a mess.", 'Signed, sealed, eaten.', 'D|You may appeal, {name}. Nobody will read it.', 'Mind the posture while you suffer, {name}.'],
    did3: ['{n}. Neatly delivered. You may thank me.'], didAgain: ["{th} time, {name}. We're building a routine."], didFoe: ['As discussed, {name}. In my head. For an hour.'],
    self: ["O|Excuse me? No. Who's in charge here?", 'O|I would like to speak to the dealer.', "D|That's fine. I'm writing it down.", 'O|{n}? I specifically said NO cards.', "D|I'm breathing in for four. I'm hating you for six.", 'O|I had these sorted. By COLOUR.', "I'll remember this at Christmas. In the seating plan."],
    self3: ['{n}?! I want names. I want ALL the names!', "O|This is exactly why I don't go out with you people."],
    selfAgain: ['{name}. {th} time. This goes in the FILE.', '{th} time, {name}. My lawyer is also my sister.'],
    stack: ['Oh, this is not going to end politely.'], hunt: ['D|Not a diamond. Not a diamond. Noted.'], hunt3: ['{n}! Hah! I should NOT enjoy this!'], found: ['Well. That was almost worth coming for.'],
    wrong: ["No, {name}. That's not how we do things."], missed: ['Do your research before you point, {name}.'], caught: ['Rules, {name}. They hang on the wall of my heart.'],
    stall: ["I've raised children faster, {name}.", 'O|Some of us booked a babysitter, {name}.', 'D|{s} seconds. The parking meter is running, {name}.'],
    block: ['You had your chance, {name}. Next window.'], blocked: ["Skipped. I've sued for less.", 'O|There was a QUEUE. I was IN it.'], steal: ['X|Is that ALLOWED? Somebody tell me that\'s not allowed.'], stolen: ['That ace was MINE. I had a plan. Laminated.'],
    one: ['{name} has one card and I have a bad feeling.', 'F|One card? Did {name} fill in the form for that?'],
    win: ['As planned. Minute seventeen.', 'Thank you. Please push your chairs in.', "I'd like to thank myself. For everything."], win2: ['Again. Somebody should take notes. I did.'],
    lose: ["D|I'm not upset. I'm rating this evening one star.", 'O|I demand a recount. And a cleaner table.', 'O|Whoever dealt this will be hearing from me.'], lose1: ['One card. ONE. I had it labelled!'],
    top: ['First. Where I put things, they stay.'], last: ['O|There has been an administrative error.'], deal: ['D|One at a time. Face down. We talked about this.'],
    mock: ['Ha! Oh, that\'s going in the group chat, {name}.'], insult: ['D|{name}, you are the reason instructions exist.'], clap: ['One clap. You earned one, {name}.'],
    back: ["Wow. And you kiss people with that?", "D|I've been insulted by better, {name}. In writing.", "D|I'm going to let that sit there and embarrass you.", 'O|You will apologise, {name}. In a font I choose.'], backClap: ['Is that sarcasm? I invented sarcasm.'], proud: ['Correct. More of that.'],
    jump: ['Excuse me. Coming through. Thank you.', 'S|I have a right of way. I looked it up.'], goal: ["O|Can they celebrate more quietly? We're playing."],
    shown: ['Put that away. There are people here.'], tease: ['Second warning, {name}. There is no third.'],
    after: ['{name}. {n} cards. I made a chart.'], heckle: ['Is there a summary?', 'D|I would have written to somebody.', 'S|Mm-hm. And whose fault was that, really?'], 'heckle@kum': ['How many weddings, {name}? Round it down.'],
    bet: ["{x}'s next to eat, {name}. Three hundred. In writing.", "{x} is due, {name}. I've got a calendar. Three hundred."], take: ['Agreed. Shake. Not with that hand.', 'Fine. But I hold the money. In an envelope.'], betWon: ['Payment terms are now, {name}.', 'Thank you, {name}. I already spent it.'], betLost: ["O|I'd like to dispute this transaction.", 'O|I will pay. I will also be leaving a review.'],
  },
  // KEVIN. Four energy drinks. Never finishes a business plan. Speaks without capital letters.
  laki: {
    see: ['L|oh no oh no hehe oh NO', 'L|{n}! hehe! better you than me, better you than me', "hehe {name} don't look at me I'll laugh", "L|hehe {n}! it's like tetris but you're losing", "S|okay but that's content. that's CONTENT.", "F|if I don't move it can't happen to me"],
    'see@zoki': ["F|{name}'s doing the vein. guys. the vein."], 'see@baja': ['L|hehe he eats and he EATS'],
    see3: ["{n}! hehehe I can't, I can't, I'm gonna pee", 'hehe somebody hold me I\'m falling off'], see4: ["{n}!! HEHEHE I CAN'T FEEL MY LEGS"],
    seeAgain: ["{th} time hehe it's like a subscription", 'L|{th} time! {name}! achievement unlocked!'], seeFoe: ['yes yes yes YES. sorry {name}. no. YES.'],
    did: ['hehe wait was that me? that was ME', 'F|oh no {name} I\'m sorry I\'m not sorry please don\'t hit me', 'zip! yours! bye!', 'X|wait that worked?? I was just holding it wrong', "hehe nothing personal {name} it's my therapy", 'L|boom! hehe! boom! sorry! boom!'],
    did3: ['{n}!! I did {n}!! MOM!!'], didAgain: ['L|{th} time {name} hehe why is it always you'], didFoe: ["S|remember before, {name}? hehe. me too."],
    self: ['F|wait wait wait no no no no', "R|this is rigged. I read about this. it's rigged.", "H|I had a system. it was a good system.", 'H|{n}. okay. okay. nobody tell my mum', "F|my thumb's twitching. is that bad? it's twitching", "I can sell these. right? there's a market for these?", "R|I refresh and I refresh and it's still THIS"],
    self3: ["F|{n}?? I've only got two hands! two!", 'X|is this real life? guys? is this real?'],
    selfAgain: ['H|{name}! {th} time! what did I ever DO', "H|{th} time, {name}. I'm starting to think you mean it"],
    stack: ['oh god oh god who has one, not it, NOT IT'], hunt: ['hehe nope. nope. nope. hehe nope.'], hunt3: ['{n}!! hehe the deck is BROKEN'], found: ['aww no I had a side bet with myself'],
    wrong: ['L|hehe even I know that one'], missed: ['L|hehehe {name} pointed at NOTHING'], caught: ['hehe you forgot, I ALWAYS forget, but YOU forgot'],
    stall: ["R|come on come on come ON my leg's going", 'D|I could\'ve started a company by now. again.', "F|{s} seconds {name} I'm aging I can hear it"],
    block: ['zip! skipped! hehe bye {name}!'], blocked: ['H|no but I had it ready. I had it in my HAND.', 'X|did the turn just jump over me? it jumped OVER me'], steal: ['WHAT. WHAT. you can DO that??'], stolen: ["I LEFT IT OPEN?! WHY DID I LEAVE IT OPEN?!"],
    one: ['guys. guys. {name} has ONE. GUYS.', 'F|{name} has one card and I have to pee'],
    win: ['X|I WON?! wait I won? nobody touch anything', "hehe I'm putting this on my CV", "L|hehehe I'm RICH. how much is it? nothing? I'm RICH"], win2: ['X|TWICE?! am I good? am I GOOD at this?!'],
    lose: ['I need a drink. I had four. I need five.', 'okay new plan. same plan. but faster.', "D|it's not a loss it's a learning, I learned nothing"], lose1: ['ONE CARD. my hands were already in the AIR'],
    top: ["F|I'm first and I don't like it, everyone's looking"], last: ["it's fine. it's data. I'm collecting data."], deal: ['faster faster faster faster'],
    mock: ['hehehe {name}! hehehe!'], insult: ['S|{name}, you play like you\'re still downloading'], clap: ['L|hehe good job. bad. good. no, bad.'],
    back: ['H|that was mean. that was actually mean, {name}.', "S|yeah? well you're a... I'll text you later.", "H|I'm writing that down so I can be sad later", 'S|you got one more of those or was that the budget one'], backClap: ['H|is that a real clap? it\'s not, is it'], proud: ["X|is this for ME? nobody ever claps for me"],
    jump: ["L|zip! hehe! you didn't even see me!", "X|oh I'm in! I'm in! what do I do now"], goal: ['X|GOAL! wait who are we for? who are we FOR?'],
    shown: ["nope. didn't see it. it's not real."], tease: ["hehe {name}. hehe. you're not gonna like it."],
    after: ["hehe {n} cards. {name}. I'm still sweating."], heckle: ["wait is this the one where he dies? don't tell me", 'X|no. NO. and then what?', 'hehe that happened to my flatmate. twice.'], 'heckle@gaga': ["{name}'s cousin again? is he even real?"],
    bet: ['{x} eats next! two hundred! {name}! quick! say yes!', '{x} next! I have a feeling! I have a SPREADSHEET! {name}!'], take: ['yes. no. yes! wait, how much? yes!', 'F|deal deal deal, wait, is this gambling?'], betWon: ["X|I won a bet?? {name} pay me before I wake up", "L|{name} hehe you have to, it's the law, bet law"], betLost: ["I'll pay you in crypto. it's coming back. it is.", 'F|can I pay in umbrellas'],
  },
  // NIGEL. Knows the odds. Keeps the notebook. Is always right and nobody cares.
  profa: {
    see: ['{n}. I had you down for {n}, {name}. Page six.', "S|Statistically it had to be somebody. Hm. You.", "Don't rush. The average person drops one.", '{n}. The curve has a long tail, {name}. You are it.', 'D|I drew this as a graph, {name}. It ran off the page.', 'Interesting. Not for you. For science.'],
    'see@laki': ['Causation, {name}. You caused it.'], 'see@gaga': ['One card for every muscle, {name}. Hm. Fewer.'],
    see3: ['{n}! That is a RECORD! Hm-hm! Let me write!', 'Hm-hm-hm! Forgive me. Hm-hm! It\'s not funny. It is.'], see4: ['{n}! THAT IS NOT EVEN IN THE TABLE! HM-HM-HM!'],
    seeAgain: ['{th} time tonight, {name}. We call that a trend.', '{th} time. Two is chance, {name}. This is character.'], seeFoe: ['Regression to the mean, {name}. You were mean.'],
    did: ["Nothing personal, {name}. It's arithmetic.", '{n} for {name}. Carry the shame.', 'I did warn you. In a footnote.', 'Q.E.D., {name}.', 'S|I ran the numbers. They ran at you.', 'That was a controlled experiment.'],
    did3: ['{n}! Show your working, {name}!'], didAgain: ['{th} time, {name}. The experiment is repeatable.'], didFoe: ['I balance my books, {name}.'],
    self: ['D|Hm. An outlier. I am sitting on an outlier.', "O|That's a four percent chance. FOUR.", 'My notebook is getting wet. Ignore it.', '{n}. I shall need a second column.', 'O|The model did not include THIS.', 'D|Entropy. It finds everybody.', 'I am a man of reason. I would like to scream.'],
    self3: ['{n}! Damn the odds! Damn them ALL!', 'I taught probability for thirty years. Look at me.'],
    selfAgain: ["O|{name}, {th} time. That's not luck. That's a grudge.", 'R|{th} time, {name}! I will publish your NAME!'],
    stack: ['The expected value of this is pain.'], hunt: ['D|One in four is a diamond. In theory.'], hunt3: ['{n}! The chance of that is... hm-hm-hm!'], found: ['Pity. We were close to publishing.'],
    wrong: ['Rule four, {name}. There are only a few rules.'], missed: ['Insufficient evidence, {name}. Sit.'], caught: ['Article one, {name}. Announce the last card.'],
    stall: ['{s} seconds, {name}. I rounded down.', "There are only so many cards, {name}. I've listed them.", 'D|{s} seconds, {name}. Glaciers have called to complain.'],
    block: ['You have been rounded off, {name}.'], blocked: ['I object. On procedural grounds.', 'O|I had a proof for that turn! Three lines!'], steal: ["Legal. Disgusting, but legal. Page nine."], stolen: ['I KNEW the odds! I left it open ANYWAY!'],
    one: ['One card. {name} wins this in four out of ten.', 'F|One card. My notebook has stopped being funny.'],
    win: ['As calculated. Do check my working.', 'The numbers have spoken. In my voice.', 'P|Q.E.D. Please hold your applause. No, really, do it.'], win2: ['Twice. Now it\'s science.'],
    lose: ['I was right the whole time. And I lost.', 'D|Theoretically, I won.', 'O|I demand a larger sample!'], lose1: ['One card. A rounding error. I am a rounding error.'],
    top: ["First. I won't say 'I told you so'. Page two."], last: ['D|Somebody has to be the control group.'], deal: ['Seven shuffles are required. I counted three.'],
    mock: ['Hm-hm. Exhibit A: {name}.'], insult: ['D|{name}, I have seen dice make better decisions.'], clap: ['A round of applause. Rounded down.'],
    back: ['Citation needed, {name}.', "O|That isn't even a sentence, {name}.", 'D|Volume is not an argument, {name}.', "S|I've noted that. Under 'weather'."], backClap: ['I detect irony. Ninety percent.'], proud: ['Peer review. At last.'],
    jump: ['Reaction time: zero point three. Personal best.', 'P|Page eleven. "One may interrupt." One did.'], goal: ['D|Offside. By eleven centimetres.'],
    shown: ['Oh, dear. That changes the model.'], tease: ['S|I have circled your name, {name}.'],
    after: ["{name}: {n} cards. I've underlined it. Twice."], heckle: ['That contradicts your last version.', 'D|Source?', 'S|Fascinating. And nearly possible.'], 'heckle@deda': ['You would have been six years old, {name}.'],
    bet: ['{x} eats next, {name}. I have it at sixty percent.', 'Y|{x} is overdue, {name}. Two hundred on it. Page eight.'], take: ['Your odds are terrible. I accept.', 'S|Statistically you will regret this. Shake.'], betWon: ['The mathematics thanks you, {name}. So do I.', 'P|To the last dinar, {name}. I have a decimal point.'], betLost: ['Forty percent happens. FORTY percent of the time.', 'D|The theory was right. {x} was wrong.'],
  },
  // TONY. Everybody's best man. Loud, warm, crying by midnight.
  kum: {
    see: ['HA! Eat, my friend! It\'s on the house!', 'L|{n}! AT MY WEDDING WE HAD LESS FOOD!', 'W|Come here, {name}. No, stay there. Eat.', 'L|{name}! You look like my suitcase after a WEDDING!', "W|{n}! It's fine! You're still beautiful! Ish!", 'HA! Hold them up! Let your mother see!'],
    'see@cica': ['L|HA! Somebody finally served {name}!'], 'see@zoki': ["{name}! Smile! It's only cards! And your life!"],
    see3: ['HA HA HA! {n}! CALL THE BAND!', "{n}! I'M CRYING! {name}, I LOVE YOU, I'M CRYING!"], see4: ['HA HA HA HA! {n}! CARRY ME OUT!'],
    seeAgain: ['{th} time! {name}! We should name the table after you!', 'L|{th} time! {name}! BUY THE HOUSE ALREADY!'], seeFoe: ["You see, {name}? God is ALSO my best man!"],
    did: ['W|From me to you, {name}! With love!', "HA! Don't say I never gave you anything!", 'BAM! Next round\'s on me. This one\'s on you.', "L|HA! TAKE IT! I'm in a giving MOOD!", "W|I did that because we're close, {name}!", 'BOOM! Who wants a speech? I have a speech!'],
    did3: ['{n}! HA HA! WHO\'S YOUR BEST MAN NOW?'], didAgain: ['{th} time, {name}! At this point we\'re married!'], didFoe: ["S|I forgave you, {name}! Then I remembered! HA!"],
    self: ['L|HA! Me! Of course me! Look at the size of me!', "H|My own friends. I baptised your KIDS.", 'Fine! I have room! I always have room!', 'L|{n}! HA! Put them on my TAB!', 'H|And I was going to name my boat after you!', 'R|Fine! FINE! Who wants to see a man EAT?', "B|Play something sad. I'll sing. I'll cry. Then I'll eat."],
    self3: ['H|{n}?! AFTER EVERYTHING I DID FOR YOU?!', "{n}! I'M TAKING BACK THE TOASTER!"],
    selfAgain: ['H|{name}! {th} time! I held your HEAD when you threw up!', 'H|{th} time, {name}! I TOLD PEOPLE YOU WERE NICE!'],
    stack: ['BIGGER! GIVE ME ANOTHER! HA HA!'], hunt: ['HA! Not yet! Dance, {name}, dance!'], hunt3: ['{n}! HA HA! FASTER! PLAY THE KOLO!'], found: ['NO! We were having a WEDDING here!'],
    wrong: ['L|HA! My friend! What was THAT?'], missed: ['L|HA! Wrong! Drink!'], caught: ['Two for the forgetful! HA! I love this rule!'],
    stall: ["{name}! People have BABIES faster!", 'W|Think, my friend, think. We only have one life.', '{s} seconds! {name}! I got married in less!'],
    block: ['HA! Sit! Have a drink! Come back Tuesday!'], blocked: ['H|Skipped! Like at my own first wedding!', 'L|HA! They skipped ME! How do you MISS me?'], steal: ['HA! THIEF! BEAUTIFUL! ARREST {him}! KISS {him}!'], stolen: ['H|MY ACE! I RAISED THAT ACE!'],
    one: ["{name} has one! HOLD HANDS, EVERYBODY!", 'X|ONE CARD! {name}! THINK OF THE CHILDREN!'],
    win: ['COME HERE! EVERYBODY! GROUP HUG!', "I'M BUYING! No I'm not! I WON! YOU'RE buying!", "L|WHO'S BUYING? NOT ME! I'M THE KING!"], win2: ["AGAIN! CALL MY MOTHER! CALL YOUR MOTHER!"],
    lose: ["W|I lost and I still love you. That's the tragedy.", 'L|HA! Terrible! Horrible! Again! Deal!', "B|It's not the losing. It's that nobody's singing."], lose1: ['ONE! I WAS ALREADY WRITING THE SPEECH!'],
    top: ['P|Look at me! First! Somebody marry me!'], last: ['W|Last! Good! From here I can see all of you!'], deal: ['L|DEAL! Life is short and I am THIRSTY!'],
    mock: ['HA HA! {name}! My beautiful disaster!'], insult: ['L|{name}! I\'d take a bullet for you! Not as a partner!'], clap: ['L|BRAVO! TERRIBLE! BRAVO!'],
    back: ['H|You ate at my HOUSE, {name}!', 'L|HA! That\'s good! That\'s good! Fuck you!', "L|Say it LOUDER! They can't hear you at the BAR!", "H|Fifteen years, {name}! Fifteen years I say you're okay!"], backClap: ['L|Clap! Clap! You\'ll clap at my funeral too!'], proud: ['W|Stop. No, more. STOP. I\'ll cry.'],
    jump: ['L|HOP! IN! LIKE AT A BUFFET!', 'L|SURPRISE! I was in the CAKE!'], goal: ["L|GOOOAL! I DON'T CARE WHOSE! GOOOAL!"],
    shown: ['OH NO. Oh no no no. Whose is that?'], tease: ['L|{name}! Look! A wedding gift!'],
    after: ['L|{n} cards! {name}! I told the waiter! He CRIED!'], heckle: ['L|HA! Quiet! I love this one! Is this the one?', "B|Beautiful. I'm crying. Go on.", 'L|HA! I know that guy! I was his best man!'], 'heckle@seka': ['{name} said a WORD! Everybody! A word!'],
    bet: ['L|{x} eats next, {name}! If not, I pay the MUSIC!', 'L|{x}! {x} EATS NEXT! I feel it in my BELLY, {name}!'], take: ['L|DONE! Shake! Hug! Shake!', 'L|YES! If I lose, I cry! If I win, I CRY!'], betWon: ['PAY ME! No, HUG me! Then pay me!', 'L|HA! {name}! Your money and MY money! Finally MARRIED!'], betLost: ["W|Take it! What's money! Lend me money!", 'H|Take it! It was for the ORPHANS! There are no orphans! TAKE IT!'],
  },
  // JADE. Deadpan. Eleven followers. Has it on video.
  seka: {
    see: ['Mm. Posted.', '{n}. Hold still. Bad light.', 'Mm. Do the sad face again.', 'D|{n}. Mm. Thoughts and prayers.', 'D|Hold. Hold. Got it. Suffer on.', "S|Mm. That's going in the calendar. March."],
    'see@gaga': ["Your fans will be crushed, {name}. Both of them."], 'see@kum': ['Quieter, {name}. The mic is peaking.'],
    see3: ['{n}. Okay. That\'s... pff. Okay.', "S|I'm laughing. This is my laughing face."], see4: ['{n}. Pfff. Damn it. I smiled. Delete that.'],
    seeAgain: ["{th} time. It's a series now, {name}.", "D|{th} time, {name}. You're a loop now."], seeFoe: ['Mm. Slow motion. Twice.'],
    did: ['Mm. Tagged you.', 'D|Oops. Anyway.', "Hold that face, {name}. That's the thumbnail.", 'D|Mm. Unsubscribe.', "D|You're welcome for the exposure, {name}.", 'S|Mm. I practised that in the mirror. Without a face.'],
    did3: ['{n}. Mm. Career highlight.'], didAgain: ['D|{th} time, {name}. My followers ask about you.'], didFoe: ['D|I don\'t get angry, {name}. I get footage.'],
    self: ['D|Mm. Cool. Great. Cool.', "D|I felt nothing. As usual.", 'D|If anybody filmed that, I have more on you.', "D|{n}. Mm. That's more than my followers.", "D|I'm fine. This is what fine looks like.", 'D|Cut. Cut. Go again.', "D|Mm. I'd be upset, but it's after eight."],
    self3: ['D|{n}. Mm. I had plans to not do this.', "R|I'm furious. You can't tell. I'm furious."],
    selfAgain: ['Y|{name}. {th} time. I have a video from New Year\'s.', "Y|{th} time, {name}. I know your old haircut. It's online."],
    stack: ['D|Oh good. Violence.'], hunt: ['D|Day {n}. Still no diamond.'], hunt3: ['D|Day {n}. Food is running out.'], found: ['D|Mm. Finale was weak.'],
    wrong: ['Mm. Bold. Wrong. Bold.'], missed: ['Awkward. Zooming in.'], caught: ['Got it on camera, {name}. Eat.'],
    stall: ['Mm. My battery is dying. So am I.', "It's a photo, {name}, not a video. Move.", 'D|{s} seconds, {name}. I watched my gum go grey.'],
    block: ['D|Mm. Muted.'], blocked: ['D|Skipped. Like my ads.', 'D|Mm. Buffering.'], steal: ['X|Oh. Oh, I got that. I got ALL of that.'], stolen: ['D|Mm. That was mine. I will cry in 2031.'],
    one: ['D|{name}\'s on one. Mm. Somebody care.', "D|{name}. One card. Mm. I'm filming the wrong person."],
    win: ['D|Mm. Yay.', "D|I won. Nobody hug me. I mean it.", "D|Mm. Tell my mum. She won't care either."], win2: ['D|Again. My face hurts. From this.'],
    lose: ['D|Mm. Whatever. It was a bit.', "D|I wasn't playing. I was observing.", 'D|Mm. Low budget. Bad ending.'], lose1: ['D|One card. Mm. Ow. That was an ow.'],
    top: ['D|First. Mm. Unfollow me.'], last: ['D|Last. It\'s ironic. Look it up.'], deal: ['D|Wake me when it\'s funny.'],
    mock: ['S|Ha. One. That\'s all you get, {name}.'], insult: ['D|{name}, your best angle is leaving.'], clap: ['Mm. Impressive. Not. Mm.'],
    back: ['D|Ouch. Where. Show me where I care.', 'D|Mm. Screenshot.', 'D|Mm. Blocked.', 'D|That was almost a personality, {name}.'], backClap: ['D|Put a like. Save your hands.'], proud: ['D|Thanks. This is my happy face.'],
    jump: ['D|Mm. I was already here.', 'D|Mm. Jump scare.'], goal: ['D|Mm. Somebody kicked a thing into a thing.'],
    shown: ['D|Mm. Threatening. Post it.'], tease: ['D|Look at the birdie, {name}.'],
    after: ["{name}'s {n} cards got nine views. Eight are me."], heckle: ['Mm. Skip intro.', 'D|Mm. The book was better.', "S|I'd watch it. On mute."], 'heckle@gaga': ['Nobody asked, {name}. I checked. Twice.'],
    bet: ['D|{x}. Next to eat. Three hundred. Yes or no, {name}.', 'D|{x} eats next, {name}. I have the camera on {x} already.'], take: ['D|Fine. I need content.', 'D|Mm. Yes. Hurry, I might feel something.'], betWon: ['D|Mm. I accept cards, cash and shame, {name}.', "D|Pay, {name}. I'll do a voiceover."], betLost: ['D|Mm. That will be edited out.', "D|Mm. I'll pay you in tags."],
  },
  // GRAMPS. Half asleep. The army. The wrong decade.
  deda: {
    see: ['L|Heh heh! Who? Oh, {name}! Heh heh!', '{n}! In the army we got {n} for a WEEK.', 'W|Eat, child. In seventy-one we ate the cards.', 'Heh. Fill your pockets, {name}. Winter is long.', "L|{n}! Heh! I've had fewer teeth!", 'Chin up, child. The first hundred years are hard.'],
    'see@profa': ['L|Put THAT in your little book, {name}!'], 'see@mica': ['W|Can I carry some for you, {name}? I have a car.'],
    see3: ['HEH HEH HEH! {n}! My teeth! Hold my teeth!', "{n}! I'm awake! I'm awake! Heh heh!"], see4: ['{n}! HEH HEH! NOW I CAN GO! BURY ME!'],
    seeAgain: ['{th} time? I thought it was all one long one.', 'Heh. {th} time, {name}. My mule also learned slowly.'], seeFoe: ['Heh. The sergeant said: wait. So I waited, {name}.'],
    did: ['Z|Did I do that? Good. Good boy.', "Heh. Old fox, {name}. Old fox.", "That's how we took the bridge, {name}.", 'L|Heh heh! Like shooting fish! We ate a lot of fish.', 'W|Take it, {name}. Builds character.', 'Z|Hm? Oh, that was a card? I thought it was my ticket.'],
    did3: ['{n}! WITH ONE EYE CLOSED! Heh heh!'], didAgain: ['{th} time, {name}. I remember. I wrote it on my arm.'], didFoe: ['S|I sleep, {name}. I don\'t forget.'],
    self: ['Z|Hm? Mine? All of them?', 'O|In my day we shot people for less.', "My back. My cards. My back.", '{n}. Which pocket do I put these in?', 'O|I fought for this country, and you give me THIS.', "Z|Are these mine? They look like the doctor's.", "R|Hooligans! All of you! And you, asleep there! Oh. That's me."],
    self3: ["{n}! I survived the ARMY for this?!", "Z|{n}? I'll be dead before I play them."],
    selfAgain: ['{name}! {th} time! Respect your elders, you hooligan!', 'R|{th} time, {name}! In my day there was ONE time!'],
    stack: ['Incoming! Heads down!'], hunt: ['Heh. In the mine we also found nothing.'], hunt3: ['{n}! Heh heh! Send a dog in after it!'], found: ['Z|Hm? Over? I just woke up.'],
    wrong: ['Even I saw that. And I see two of you.'], missed: ['Wrong one! Heh! That happened in the war too.'], caught: ["Heh. My wife also forgot things. To stay, mostly."],
    stall: ['Z|Hm? What? Is it morning?', "S|Wake up, {name}! Heh. Always wanted to say that.", "D|{s} seconds, {name}. I haven't got many of those."],
    block: ['Heh. Left, {name}. Permission denied.'], blocked: ['Z|Skipped? Good. Five minutes.', 'D|Skipped again. Like at the pension office.'], steal: ['Thief! Stop! Heh. I was that fast in sixty-eight.'], stolen: ["R|MY ACE! GUARDS!"],
    one: ['One bullet left, {name} has. Careful. Careful.', "X|One card! Wake up! Oh. I'm awake. YOU wake up!"],
    win: ['Z|Won? Me? In my sleep? Heh!', 'Medals go on the left. Next to the pills.', 'L|Heh heh! Put me on the wall! Not yet as a dead one!'], win2: ['Twice! Heh heh! Tell the nurse I\'m not coming!'],
    lose: ["I've lost wars. This is nothing. It hurts.", 'Z|Is it over? Who died?', 'W|Good game. Who won? Was it me?'], lose1: ['One! ONE! I had it in the wrong pocket!'],
    top: ['Heh. The old horse knows the road.'], last: ['Z|I\'m not last. I\'m resting.'], deal: ['Z|Deal me in. Where are we?'],
    mock: ['Heh heh! {name}! Heh! What did {he} do?'], insult: ["You play like my left knee, {name}. It's plastic."], clap: ["Z|Is it over? Do we clap? Bravo."],
    back: ["Z|What? I'm turning you off, {name}. Click.", 'R|I have a medal, you little shit. Somewhere.', "S|Heh. Louder. That's my dead ear.", "W|You have your grandmother's mouth, {name}. She also lost."], backClap: ['Heh. Kill the mosquito already.'], proud: ['W|Thank you, thank you. Where is my coat.'],
    jump: ['L|Heh! The old hand still works!', "S|You blinked. In the army that's a funeral."], goal: ['Z|Goal? Did we win the war?'],
    shown: ['I know that one. That one killed my cousin.'], tease: ["S|This one's for you, {name}. From your grandpa."],
    after: ['L|{n} cards, {name}! Heh! Why did nobody wake me?'], heckle: ['Z|Hm? Who\'s speaking?', 'S|Heh. In my version there was a goat.', 'Z|Good, good. Who died in the end?'], 'heckle@laki': ['Slower, {name}. I\'m still on the first word.'],
    bet: ['{x} eats next. My good shoes on it, {name}.', 'My knee says {x} eats next. My knee is never wrong, {name}.'], take: ['Agreed. What did I agree to?', "W|Shake my hand. Gently. It's original."], betWon: ['Heh. Pay the veteran, {name}.', 'S|Heh. Slowly, {name}. Into the hat.'], betLost: ['Z|Bet? What bet? Who are you?', 'W|Come by on the first, {name}. When the pension lands.'],
  },
  // DAMIEN. Doom, darkness, his band (no gigs), his mum (washes the shirt).
  zile: {
    see: ['Yes. Feed the void, {name}.', '{n}. The abyss says thanks.', 'L|HA! That\'s so metal. For me.', 'P|{n}. Heavy. Finally something heavy, {name}.', 'D|Life is a deck, {name}. And you are under it.', 'L|HA! {n}! Tune lower! LOWER!'],
    'see@cica': ['There goes the order of things, {name}.'], 'see@mica': ['Even the witch bleeds.'],
    see3: ['{n}! BRUTAL! ENCORE!', "HA! {n}! That's our next album cover!"], see4: ['{n}! THE PIT! OPEN THE PIT!'],
    seeAgain: ['{th} time, {name}. The curse is working.', '{th} time. Even death only comes once, {name}.'], seeFoe: ['I wrote a song about this, {name}. It has a scream.'],
    did: ['Y|The dark takes {name}.', 'Sacrifice accepted.', 'Track one, {name}: Pain.', 'Y|The bell tolls, {name}. I rang it.', 'P|That was the breakdown. Did you feel the breakdown?', 'From the grave, {name}. With postage.'],
    did3: ['{n}! DROP D! DROP DEAD!'], didAgain: ["{th} time, {name}. You're in the band now. You suffer."], didFoe: ['Hell called, {name}. It was me.'],
    self: ['Good. Pain. Finally something real.', 'D|This is the least sad thing today.', "H|Mum said tonight would be nice.", '{n}. The shirt was right about everything.', 'D|I expected worse. I always expect worse.', 'H|And I even wore the clean one.', 'P|Good. The new song needed a second verse.'],
    self3: ['{n}! DARKNESS! WHY AM I SURPRISED!', "D|{n}. I'll need a bigger coffin."],
    selfAgain: ['{name}. {th} time. I curse your amplifier.', 'Y|{th} time, {name}. The next album is about you.'],
    stack: ['L|YES! HEAVIER! HEAVIER!'], hunt: ['There is no diamond. There is no God.'], hunt3: ['{n}! LONGER THAN OUR DRUM SOLO!'], found: ['Light. Ugh.'],
    wrong: ['Wrong note, {name}.'], missed: ['The void looked back, {name}. And laughed.'], caught: ['Silence has a price, {name}.'],
    stall: ['Even our bassist is faster, {name}. He left.', 'I was nineteen when you started thinking.', 'D|{s} seconds. Our longest song, {name}. And the saddest.'],
    block: ['Your name is not on the list, {name}.'], blocked: ['Skipped. Like the fifth song. ALWAYS the fifth song.', 'D|Skipped. The crowd goes mild.'], steal: ['RIPPED ITS HEART OUT! RESPECT!'], stolen: ['H|My ace. My only light. Gone. Perfect.'],
    one: ['The end is near. {name} is holding it.', "X|One card. I hear choirs. They're off key."],
    win: ['\\m/ THANK YOU! WE HAVE SHIRTS! NOBODY BUYS THEM!', 'I won. The darkness is confused.', "X|I won. I don't have a face for this."], win2: ['Twice! SOLD OUT! Two people! SOLD OUT!'],
    lose: ['Good. Losing is more honest.', 'D|Put it on my grave. "One round short."', "P|The darkness wins. I'm with the darkness. So."], lose1: ['One card. That\'s a ballad. That\'s a whole ballad.'],
    top: ["D|First. I feel nothing. A bit warm."], last: ['P|Last. Underground. Where we belong.'], deal: ['D|Deal. Darkness doesn\'t shuffle itself.'],
    mock: ['HA! {name}! Beautiful suffering!'], insult: ["D|You play like a wedding band, {name}."], clap: ['D|That was our whole audience once.'],
    back: ['H|That hurt. Say it again, I\'ll write it down.', "D|My mum says worse, {name}. With love.", "D|I've been booed by professionals, {name}.", "P|Good. Hate me. It's good for the voice."], backClap: ['D|More than we got in Pančevo.'], proud: ['An encore? We only have the one song.'],
    jump: ['Y|I come from the shadows.', 'P|STAGE DIVE! I land on you!'], goal: ['D|They cheer. In ninety minutes, all is dust.'],
    shown: ['Oh, that is evil. Who made that.'], tease: ['I bring a gift from below, {name}.'],
    after: ["{n} cards, {name}. It's track four now."], heckle: ['Needs more death.', 'P|Beautiful. May I use that? For the band?', 'D|And then they died. No? Shame.'], 'heckle@mica': ['T|{name}, how did he die? The THIRD one.'],
    bet: ['{x} falls next, {name}. Two hundred. I saw it in a dream.', 'Y|I dreamt of {x}. Eating. Next. Two hundred, {name}.'], take: ['I bet my soul. It\'s worth fifty.', "D|I've nothing left to lose. Except twenty dinars."], betWon: ['P|Pay the reaper, {name}. He takes notes. Banknotes.', 'P|Our first income this year, {name}. Thank you.'], betLost: ["Fine. I'll sell a shirt. My shirt.", "B|There goes the drummer's bus ticket."],
  },
  // CHEF. Everything is food. The inspectors closed the restaurant. Twice.
  sef: {
    see: ['Bon appetit, {name}.', '{n}! And no sauce? Savage.', 'Chew, {name}. Respect the ingredients.', '{n}, {name}! Family size!', 'Slowly, {name}! You will spoil your loss!', "P|Look at that plating! It's falling out of your hands!"],
    'see@baja': ['FINALLY, {name}, a dish you can\'t finish!'], 'see@cica': ['Somebody returned the plate to {name}. Hah!'],
    see3: ['{n}! A FEAST! OPEN THE WINDOWS!', 'MWAH! {n}! I could not season it better!'], see4: ['{n}! MY GOD! THE BUFFET FELL ON {name}!'],
    seeAgain: ['{th} plate, {name}! People come back for the taste!', '{th} helping, {name}! Leave some for the poor!'], seeFoe: ['Revenge is served cold. I kept yours in the fridge.'],
    did: ['Chef\'s special, {name}. No returns.', "Mwah. Tell me if it's too salty.", 'W|A little something from the kitchen, {name}.', 'W|Still warm, {name}. Careful with the edges.', 'S|A pinch of spite. A spoon of you deserved it.', 'Order for {name}! Order for {name}!'],
    did3: ['{n}! COOKED! BURNT! PLATED!'], didAgain: ['{th} time, {name}! You\'re a regular!'], didFoe: ['You sent back my soup, {name}. I send back this.'],
    self: ['H|My soul. It\'s sticking to the pan.', "O|Who ORDERED this? I didn't order this!", 'It needs salt. No. Those are my tears.', 'H|{n}?! And no bread? Not even BREAD?', "O|I'm a CHEF! I don't EAT here!", 'B|It tastes of failure. And a little of cardboard.', 'R|WHO let that out of the kitchen?!'],
    self3: ['H|{n}?! I FED you people! With LOVE!', '{n}! GET OUT OF MY KITCHEN! ALL OF YOU!'],
    selfAgain: ['{name}! {th} time! No dessert for you! EVER!', "R|{th} time, {name}! I'm putting you on the MENU!"],
    stack: ['More! MORE! It\'s rising! Don\'t open the oven!'], hunt: ['Stir, {name}, stir. It\'s at the bottom.'], hunt3: ['{n}! Overcooked! It\'s charcoal! Hah!'], found: ['B|And now it is cold. Take it away.'],
    wrong: ['O|{name}! Fish with chocolate?!'], missed: ['Spat out, {name}. By everybody.'], caught: ['You forgot the salt, {name}. Two minutes in the oven.'],
    stall: ['R|{name}! The SOUFFLÉ is dying!', "I've cured ham in less time, {name}.", 'R|{s} seconds! {name}! The PASTA! It is SOUP now!'],
    block: ["Kitchen's closed, {name}. Come tomorrow."], blocked: ['H|I had it plated! PLATED!', "O|I was SERVING! You don't skip a man who is SERVING!"], steal: ['Off my PLATE! While it was HOT!'], stolen: ["H|My ace. My little truffle. My baby."],
    one: ['One card! {name} smells of victory! Open a window!', "F|One card! It's almost done! Take {name} off the HEAT!"],
    win: ['MWAH! Compliments to me!', 'Three stars. All mine. The inspector was WRONG.', "P|Lick the plate! LICK IT! That's how good I was!"], win2: ['Again! Hah! Put me on the MENU!'],
    lose: ["I'm raw. In the middle. Look at me. Raw.", 'O|This table has the taste of an ashtray.', "B|Burnt. Bottom and top. Give me the pan, I'll soak it."], lose1: ['ONE! And I dropped it on the floor!'],
    top: ['The cream, my friends. It rises.'], last: ['H|The bottom of the pot. Where the flavour is.'], deal: ['Fresh cards! Smell them! No? Nobody?'],
    mock: ['Hah! {name}! A tragedy in one bite!'], insult: ['O|{name}, I\'ve scraped better players off a pan.'], clap: ['A sad little plate, {name}. But well done.'],
    back: ['H|Say that to my soup, {name}. To its FACE.', "R|I hold KNIVES for a living, {name}!", 'O|You eat with that mouth, {name}? And I COOK for it?', 'S|Bitter. Under-seasoned. Two out of ten.'], backClap: ['O|Clap when the food comes, animal.'], proud: ['P|I know. I KNOW. Taste me. No. You know what I mean.'],
    jump: ['Hot! HOT! Coming through! Mind your backs!', 'P|Fresh from the oven! MOVE!'], goal: ['P|What a finish! Crispy! Golden!'],
    shown: ['No, no. That one gives me heartburn.'], tease: ['W|Smell it, {name}. It is for you. It is terrible.'],
    after: ["{n} cards, {name}. I'd name a dish after you. A big one."], heckle: ['It needs salt. The story. It needs salt.', 'P|Now THAT has flavour.', 'D|Too long on the fire, this one.'], 'heckle@baja': ['Three sentences, {name}! Are you feeling well?'],
    bet: ['{x} eats next, {name}. I smell it. Two hundred.', 'Y|{x} is nearly cooked, {name}. Eats next. Three hundred.'], take: ['Done! I bet the soup! Nobody wants the soup!', 'S|I accept! With fries!'], betWon: ['Mwah! Delicious, {name}. Now pay the bill.', 'P|Tip not included, {name}!'], betLost: ['H|First the restaurant. Now this.', "B|Take it from the till. There's a moth. The moth is mine."],
  },
};

// The stories: each of them has two, told a piece at a time when the table is quiet, picked up where he was cut off. The last piece is the joke.
export const STORIES = {
  zoki: [
    ['My wife sent me to anger management.', 'Eight weeks. Candles. Breathing. An idiot with a flute.', 'S|Week three, the flute broke.', 'P|On his head. They gave me the diploma early.'],
    ["I'm banned from the furniture shop.", 'I sat on a chair. It broke. Chairs break.', 'R|He says "you break it, you buy it". So I bought it.', 'P|Then I broke the other eleven. I\'d paid for a set.'],
  ],
  mica: [
    ['W|My first husband also cheated at cards.', 'W|Lovely man. Loved mushrooms.', 'D|My second husband loved mushrooms too.', "Y|The third one didn't like mushrooms. He fell."],
    ['The priest asked if I want to confess.', "W|I said, how long do you have, Father?", 'He brought a chair. Then he brought a policeman.', 'S|He eats my pie every Sunday now. He looks pale.'],
  ],
  gaga: [
    ["S|My cousin's opening a nightclub. In a garage.", "So I'm the face of it. Obviously. Look at it.", 'Opening night. Lights, smoke, two hundred people.', "H|It was the fire brigade. It wasn't that kind of smoke."],
    ['S|A guy at the gym asked for my number.', 'S|I said, bro, everybody wants my number.', "He says it's about my car.", 'B|I don\'t have a car any more. Nice guy, though.'],
  ],
  baja: [
    ['Once I got stuck in a chair.', 'T|At a funeral.', 'They carried us out together. Me and the chair.', 'S|The widow clapped. It was the best part, she said.'],
    ['I had a sandwich today.', 'T|Big one. I put it down. One second.', 'Y|It was gone. One of you is sitting very quietly.', 'D|It was me. I found the paper in my pocket. Hm.'],
  ],
  cica: [
    ['I got a neighbour evicted last month.', 'He parked across the line. By this much.', 'I wrote eleven letters. With photos. Laminated.', 'S|It was my own husband. The flat is so quiet now.'],
    ['I returned a cake yesterday.', 'It said "Happy Birthday". It was not happy.', 'The manager came. Then HIS manager came.', 'P|I own a bakery now. It closes at two. I insisted.'],
  ],
  laki: [
    ['okay so I had this business idea', 'umbrellas. for dogs. DOGS, guys.', 'I ordered four thousand. my mum lent me the money', 'B|dogs hate them. does anybody want an umbrella? please'],
    ['a prince emailed me. an actual prince', 'he just needed two hundred for the lawyer', "you're all laughing but he sent me the money back", 'X|he said I sounded worse off than him'],
  ],
  profa: [
    ['I counted cards in a casino once.', 'D|They noticed. They took me to a room.', 'Two men. No windows. They asked me one question.', 'B|"Why are you losing?" I still don\'t know.'],
    ['I calculated the perfect woman once. Three pages.', 'P|She exists. She lives in Novi Sad. I drove there.', 'I showed her the calculation. All three pages.', 'D|She found a mistake on page two. It was me.'],
  ],
  kum: [
    ["I've been best man at nineteen weddings!", 'L|At the ninth one the groom ran! So I ran after him!', 'I caught him! I hugged him! He cried! I cried!', "L|Wrong man! I'd caught the POSTMAN! They're still married!"],
    ['W|My father told me one thing before he died.', 'He held my hand. He pulled me close. He said: Tony.', 'B|"Tony," he said. "Never lend money to..."', 'L|And he looked at me! And he DIED! HA! I owed him everything!'],
  ],
  seka: [
    ['D|I went viral once.', 'D|I filmed a pigeon for nine hours.', 'D|Four million views. They sent me a plaque.', 'D|It was addressed to the pigeon.'],
    ['D|My ex wrote me a song.', 'D|Six minutes. It rhymed "Jade" with "afraid".', 'D|I gave it two stars.', 'S|It\'s number one now. "Two Stars". I\'m on the cover.'],
  ],
  deda: [
    ['T|In sixty-eight I guarded a bridge. Six months.', 'Alone. In the snow. Not one enemy.', 'In spring the captain comes. He asks: what bridge?', "D|I'd guarded the wrong bridge. It was a very good bridge."],
    ['T|I had a horse once that played cards.', 'S|Brown one. Clever. Never blinked.', 'We played every night. All winter.', 'B|He still owes me money. He\'s dead. I want it from you.'],
  ],
  zile: [
    ['Our band had a gig last week.', 'Total darkness. No sound. Nobody moved.', 'D|It was the most honest show we ever played.', 'B|They forgot to unlock the building. We were outside.'],
    ['I got a tattoo in a dead language.', '"Only darkness remains." On my back.', 'B|A priest read it at the pool. He laughed.', 'H|It says "wash separately". My mum likes it.'],
  ],
  sef: [
    ['The inspector came to my restaurant.', 'He ate the soup. He put down the spoon. He wept.', 'P|I said: monsieur, I know. I KNOW.', 'H|He said "call an ambulance". Three weeks he was in.'],
    ['H|I cooked for a famous critic once. Seven courses.', 'He ate all of it. In silence. SEVEN courses.', 'P|Then he stood up. He shook my hand!', 'B|He wanted the bathroom. Since the second course.'],
  ],
};
// after something cut him off for a while: said in front of the next piece when it fits the bubble
export const RESUME = { zoki: 'So.', mica: 'As I was saying.', gaga: 'Anyway, bro.', baja: 'Hm. So.', cica: 'Where was I. Yes.', laki: 'okay so', profa: 'To continue:', kum: 'SO!', seka: 'Anyway.', deda: 'Where was I?', zile: 'So. The darkness.', sef: 'And THEN.' };

for (const id of Object.keys(GIM_SAYS)) Object.assign(SAYS[id], GIM_SAYS[id]);
export const CAST = Object.keys(SAYS);

const NTH = ['', 'First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth', 'Eleventh', 'Twelfth'];
export const nth = (k) => NTH[k] || k + 'th';
const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'], TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
export const words = (n) => (n < 20 ? ONES[n] : n < 100 ? TENS[Math.floor(n / 10)] + (n % 10 ? '-' + ONES[n % 10] : '') : String(n)); // (people say "nine", they do not say "9")
const LOW = new Set(['laki']);
// one line's feeling and words
export function parse(line, moment) { const m = /^([A-Z])\|/.exec(line); return { feeling: m ? m[1] : FEEL[moment] || 'T', text: m ? line.slice(2) : line }; }
const has = (v) => v !== undefined && v !== null && v !== '';
export const fits = (text, c) => (!text.includes('{name}') || has(c.name)) && (!text.includes('{n}') || c.n >= 2) && (!text.includes('{th}') || c.th >= 3) && (!text.includes('{x}') || has(c.x)) && (!text.includes('{s}') || c.s > 4);
export function fill(text, c, id = '') {
  const th = has(c.th) ? nth(c.th) : '', caps = /[A-Z]{4,}/.test(text.replace(/\{\w+\}/g, '')) && !/[a-z]{3,}/.test(text.replace(/\{\w+\}/g, ''));
  const say = (w, at) => (caps ? w.toUpperCase() : (at === 0 || /[.!?:] $/.test(text.slice(0, at))) && !LOW.has(id) ? w[0].toUpperCase() + w.slice(1) : w.toLowerCase()), n = has(c.n) ? words(Math.round(c.n)) : '', s = has(c.s) ? words(Math.floor(c.s)) : '';
  return text.replace(/\{(\w+)\}/g, (m, k, at) => k === 'th' ? say(th, at) : k === 'n' ? say(n, at) : k === 's' ? say(s, at) : k === 'him' ? say(c.she ? 'her' : 'him', at) : k === 'he' ? say(c.she ? 'she' : 'he', at) : k === 'x' ? c.x : k === 'name' ? c.name : m);
}
// every line `id` could say in these moments with these facts, not one he has said: [{ key, moment, feeling, text, k }] (k: how much it is about exactly this)
export function options(id, moments, c = {}, used = null) {
  const S = SAYS[id], out = []; if (!S) return out;
  moments.forEach((m, i) => {
    for (const [key, w] of [[c.about ? m + '@' + c.about : null, 3], [m, 0]]) for (const line of (key && S[key]) || []) {
      const p = parse(line, m), tag = id + '/' + p.text; if ((used && used.has(tag)) || !fits(p.text, c)) continue;
      out.push({ key: tag, moment: m, feeling: p.feeling, text: fill(p.text, c, id), k: w + (moments.length - 1 - i) * 1.2 + (p.text.includes('{n}') || p.text.includes('{name}') ? 0.5 : 0) });
    }
  });
  return out;
}
