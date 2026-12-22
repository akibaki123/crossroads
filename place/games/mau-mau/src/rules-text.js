// What the PRAVILA screen says: every line twice, Serbian first, English second, so the two can be read side by side
// against SPEC.md (the rules as built). Written in plain words, not his: one idea per line.
//
// A line is [sr, en]. Inside a line:
//   **bold**     a card chip {7H} {10D} {JK} {A} (a rank alone has no suit)     [[BUTTON NAME]]    {key:znak}  the key an action sits on NOW
//   (keys.js), so a rebind shows. ♥ and ♦ are coloured red by themselves. Numbers that are director's numbers come from engine.js TIMES.
//
// Blocks of a section:
//   { p }       a plain line            { list }   bullet lines               { ex }     an example (steps)
//   { fine }    "fine print", folded    { sub }    a small heading            { kv }     [card chips, line] rows
//   { sheet }   the cheat sheet [codes, sr, en]       { cards }  the special cards: pictures, a badge, lines, an example
//   { keys }    the keyboard list, live from keys.js
//   a list item may be { t: [sr, en], mark: 'name' }: a line about a feature other builders were still landing when this was
//   written; `mark` only tags it (data-mark) so it is easy to find and correct: grep LANDING in this file.

import { TIMES as T } from './engine.js';

export const SECTIONS = () => [
  // =========================================================================================================
  {
    id: 'ukratko', nav: ['UKRATKO', 'AT A GLANCE'], title: ['MAU MAU U DVE MINUTA', 'MAU MAU IN TWO MINUTES'],
    blocks: [
      { list: [
        ['**Cilj:** prvi ostani bez karata.', '**The goal:** be the first one out of cards.'],
        ['Baci kartu **iste boje ili istog broja** kao gornja karta na gomili. Nemaš takvu? Klikni špil i vuci.', 'Play a card with the **same suit or the same number** as the top card of the pile. Nothing fits? Click the deck and draw.'],
        ['**ULETANJE:** imaš potpuno istu kartu kao ona na gomili? Baci je odmah, čak i kad nije tvoj red.', '**ULETANJE (jumping in):** hold the exact same card as the one on the pile? Throw it right away, even when it is not your turn.'],
        ['Neke karte rade nešto posebno (vuče se, preskače se, okreće se smer). Spisak je ispod.', 'Some cards do something special (draw cards, skip someone, flip the direction). The list is right below.'],
        ['Kad ti ostaje samo jedna karta, moraš da kažeš [[POSLEDNJA KARTA]]. Ako zaboraviš, drugi mogu da te uhvate i dobijaš 2 karte.', 'When you are about to be left with one card you must say [[POSLEDNJA KARTA]]. Forget, and the others can catch you for 2 cards.'],
      ] },
      { sub: ['ŠTA KOJA KARTA RADI', 'WHAT EACH CARD DOES'] },
      { sheet: [
        [['7S', '7H'], 'Sledeći vuče **3**. Može da se odgovori drugom sedmicom.', 'Next player draws **3**. Can be answered with another 7.'],
        [['JK'], 'Kao sedmica boje koja je ispod njega: sledeći vuče **3**.', 'Counts as a 7 of the suit under it: next player draws **3**.'],
        [['2D'], 'Sledeći vuče karte **dok ne nađe karo**.', 'Next player draws **until he finds a diamond**.'],
        [['2C'], 'Onaj **iza tebe** vuče **4**.', 'The player **behind you** draws **4**.'],
        [['10D'], '**Svi ostali** vuku po 2.', '**Everyone else** draws 2.'],
        [['8S', '8H'], 'Sledeći **preskače** red.', 'The next player is **skipped**.'],
        [['JS', 'JH'], 'Ide na skoro sve; **biraš boju** koja sledi.', 'Goes on almost anything; **you pick the suit** that follows.'],
        [['QS', 'QH'], '**Okreće smer** igre.', '**Flips the direction** of play.'],
        [['AS', 'AH'], 'Ne ide sam: mora da dobije **partnera**.', 'Never alone: it needs a **partner** card.'],
      ] },
    ],
  },

  // =========================================================================================================
  {
    id: 'cilj', nav: ['CILJ', 'GOAL'], title: ['CILJ IGRE', 'THE GOAL'],
    blocks: [
      { list: [
        ['Pobeđuje ko prvi ostane bez karata u ruci.', 'You win a round by being the first to empty your hand.'],
        ['Za stolom je 2 do 6 igrača. Prazna mesta igraju botovi. Svako počinje sa 6 karata.', 'Two to six players sit at the table. Empty seats are played by bots. Everyone starts with 6 cards.'],
        ['Igra se sa tri špila i 4 džokera, ukupno 160 karata. Zato svaka karta ima dve identične kopije (džoker tri).', 'The game uses three decks plus 4 jokers, 160 cards in all. So every card has two identical copies (a joker has three).'],
        ['Na sredini je **gomila**. Njena gornja karta je ono na šta bacaš.', 'The **pile** lies in the middle. Its top card is what you play on.'],
        ['Poslednja karta može da bude bilo šta, **osim džokera i keca**. Džoker nikad ne završava igru, a ni keč (vidi KEČ).', 'Your last card can be anything **except a joker or an ace**. Neither a joker nor an ace can ever finish the game (see ACE).'],
        ['Ako je tvoja poslednja karta kaznena ({7}, džoker, {2D}, {2C}, {10D}), pogođeni je vuku pre nego što se išta računa. Niko ne može da odgovori.', 'If your last card carries a penalty ({7}, joker, {2D}, {2C}, {10D}), the players it hits draw it before anything is counted. Nobody can answer it.'],
        ['Posle toga svi pokažu ruke i računa se (vidi BODOVANJE).', 'Then everyone shows their hands and the score is counted (see SCORING).'],
      ] },
    ],
  },

  // =========================================================================================================
  {
    id: 'potez', nav: ['TVOJ RED', 'A TURN'], title: ['KAKO IZGLEDA JEDAN RED', 'HOW A TURN WORKS'],
    blocks: [
      { list: [
        ['Karta **paše** na gomilu ako ima **istu boju** (♠ ♥ ♦ ♣) ili **isti broj** kao gornja karta.', 'A card **fits** the pile if it has the **same suit** (♠ ♥ ♦ ♣) or the **same number** as the top card.'],
        ['Na svoj red uradiš jedno od dva: baciš kartu koja paše (ili više istih, vidi dole), ili klikneš špil i vučeš **jednu** kartu.', 'On your turn you do one of two things: play a card that fits (or several identical ones, see below), or click the deck and draw **one** card.'],
        ['Možeš da vučeš čak i kad imaš šta da baciš.', 'You may draw even when you could play.'],
        ['Posle vučenja: baci bilo koju kartu koja paše (izvučenu ili neku drugu) ili pritisni [[DALJE]] {key:dalje}. Drugu kartu ne možeš da vučeš.', 'After drawing: play any card that fits (the one you drew or another) or press [[DALJE]] {key:dalje} to pass. You cannot draw a second card.'],
        [`Red traje **${T.TURN} s**. Ako istekne: ako nisi vukao, igra vuče jednu kartu umesto tebe i prelazi dalje; ako si vukao, samo prelazi dalje.`, `A turn lasts **${T.TURN} s**. If it runs out: if you have not drawn, the game draws one card for you and moves on; if you have drawn, it just moves on.`],
        ['Karta koja ne paše (ili je bačena van reda) vraća se u ruku. Nema kazne, ali ti se sto smeje.', 'A card that does not fit (or is played out of turn) bounces back to your hand. No penalty, but the table laughs at you.'],
        ['Igra počinje u smeru kazaljke na satu. Dama okreće smer.', 'Play starts clockwise. A queen flips the direction.'],
        ['Žandar i džoker ne gledaju boju (idu na skoro sve), ali imaju svoja ograničenja. Sve je u POSEBNIM KARTAMA.', 'The jack and the joker ignore the suit (they go on almost anything) but have limits of their own. It is all under SPECIAL CARDS.'],
      ] },
      { ex: [
        ['Na gomili je {9H}.', 'The pile shows {9H}.'],
        ['**Paše:** {9S} (isti broj), {4H} (ista boja), žandar (ide na sve).', '**Fits:** {9S} (same number), {4H} (same suit), a jack (goes on anything).'],
        ['**Ne paše:** {4S} (ni boja ni broj).', '**Does not fit:** {4S} (neither suit nor number).'],
      ] },
    ],
  },

  // =========================================================================================================
  {
    id: 'uletanje', nav: ['ULETANJE', 'JUMPING IN'], title: ['ULETANJE', 'ULETANJE (JUMPING IN)'],
    blocks: [
      { p: ['Ovo je ono što igru čini ludom. Podrazumevano se igra sa ULETANJEM.', 'This is what makes Mau Mau wild. The game is played with ULETANJE by default.'] },
      { list: [
        ['Ako u ruci imaš **potpuno istu kartu** kao gornja na gomili (isti broj **i** ista boja), možeš da je baciš **bilo kada**: i kad nije tvoj red, čak i kad si preskočen.', 'If you hold the **exact same card** as the top of the pile (same number **and** same suit) you may throw it **at any moment**: even when it is not your turn, even when you were skipped.'],
        ['Računa se kao tvoj potez: dejstvo karte važi od tebe, a igra se nastavlja od igrača **posle tebe** (u trenutnom smeru).', 'It counts as your play: the card\'s effect comes from you, and the game goes on with the player **after you** (in the current direction).'],
        ['Ko prvi spusti kartu, taj je prvi. Ako neko spusti istu kartu i posle tebe, i ona pada (ista je kao nova gornja).', 'Whoever lands a card first counts first. If someone lands another identical card after yours, that one plays too (it is identical to the new top card).'],
        ['Možeš da uletiš i na **svoju** kartu. Možeš i sa 2 ili 3 identične karte odjednom.', 'You may jump in on **your own** card. You may also jump in with 2 or 3 identical cards at once.'],
        ['„Ista“ karta znači isti broj i ista boja. Svih 4 džokera su isti jedan drugom.', '"Identical" means the same number and the same suit. All 4 jokers are identical to each other.'],
        ['Uletanje na početnu kartu je otvoreno čim se podela završi.', 'Jumping in on the start card is open as soon as the deal is finished.'],
      ] },
      { ex: [
        ['Zoki baca {6H}. Ti držiš još jednu {6H}.', 'Zoki plays {6H}. You hold another {6H}.'],
        ['Baciš je odmah. Sad je na redu igrač posle tebe; oni između Zokija i tebe su izgubili red.', 'You throw it at once. Now the player after you is next; whoever sat between Zoki and you lost their turn.'],
        ['**Pazi:** {6S} na {6H} **nije** uletanje (nije ista karta). To možeš samo na svoj red.', '**Careful:** {6S} on {6H} is **not** a jump-in (not the same card). That works only on your own turn.'],
      ] },
      { sub: ['MOD BEZ ULETANJA', 'THE BEZ ULETANJA MODE'] },
      { list: [
        ['U modu **BEZ ULETANJA** ne možeš da baciš kartu van svog reda. Nikad.', 'In **BEZ ULETANJA** mode you can never play outside your own turn.'],
        ['Mod se bira u meniju pre igre (online ga bira domaćin).', 'The mode is picked in the menu before the game (online, the host picks it).'],
      ] },
      { fine: [
        ['Karta igrača čiji je red bio, ako stigne posle tuđeg uletanja, proverava se prema stolu kakav je sad. Ako više nije njegov red ili ne paše, vraća se u ruku.', 'A card from the player whose turn it was, if it lands after someone else\'s jump-in, is checked against the table as it now stands. If it is no longer his turn or it no longer fits, it bounces back.'],
      ] },
    ],
  },

  // =========================================================================================================
  {
    id: 'vise', nav: ['VIŠE KARATA', 'SEVERAL CARDS'], title: ['VIŠE ISTIH KARATA ODJEDNOM', 'SEVERAL IDENTICAL CARDS AT ONCE'],
    blocks: [
      { list: [
        ['Držiš 2 ili 3 **iste** karte (isti broj i boja; džokere do 4)? Možeš da ih baciš zajedno, ili samo neke od njih. Ti biraš koliko.', 'Holding 2 or 3 **identical** cards (same number and suit; up to 4 jokers)? You may play them together, or only some of them. You choose how many.'],
        ['Nikad različite boje zajedno: {6H} + {6S} ne ide.', 'Never different suits together: {6H} + {6S} is not allowed.'],
        ['Dejstva se **sabiraju** po karti: dve sedmice = sledeći vuče 6; dve {2C} = 8; dve {2D} = traži se 2 kara; dve {10D} = po 4 svima.', 'The effects **add up** per card: two 7s = next draws 6; two {2C} = 8; two {2D} = hunt 2 diamonds; two {10D} = 4 each.'],
        ['Izuzeci: koliko god osmica baciš, preskače se samo jedan igrač. Svaka dama okreće smer (dve = ništa se ne menja, tri = okrenut). Više žandara: bira se samo jedna boja.', 'Exceptions: however many 8s you play, only one player is skipped. Each queen flips the direction (two = unchanged, three = flipped). Several jacks: only one suit is picked.'],
        ['Keč je druga vrsta paketa: niz keceva sa kartom na kraju (vidi KEČ).', 'The ace is another kind of bundle: a chain of aces with a closing card (see ACE).'],
        ['Kako: klikni karte da ih podigneš (do 4), pa ih povuci zajedno na sto.', 'How: click the cards to lift them (up to 4), then drag them onto the table together.'],
      ] },
    ],
  },

  // =========================================================================================================
  {
    id: 'posebne', nav: ['POSEBNE KARTE', 'SPECIAL CARDS'], title: ['POSEBNE KARTE', 'SPECIAL CARDS'],
    blocks: [
      { p: ['Sve ostale karte (3, 4, 5, 6, 9, kralj, ostale dvojke i desetke) ne rade ništa; samo moraju da pašu po boji ili broju.', 'All other cards (3, 4, 5, 6, 9, king, the other 2s and 10s) do nothing; they only have to fit by suit or number.'] },
      { p: ['**Sledeći** je igrač posle onoga ko baca, u trenutnom smeru. **Iza** je igrač pre njega.', '**Next** is the player after the one who plays, in the current direction. **Behind** is the player before him.'] },
      { cards: [
        { pics: ['2D'], badge: ['TRAŽI ♦', 'FIND ♦'], title: ['DVOJKA KARO', '2 OF DIAMONDS'], head: ['Sledeći vuče dok ne nađe karo', 'The next player draws until he finds a diamond'],
          lines: [
            ['Sledeći vuče karte dok ne izvuče **karo** (bilo koji; džoker nije karo).', 'The next player draws until a **diamond** turns up (any diamond; a joker is not one).'],
            ['Svaku izvučenu kartu okreće licem nagore, da je vidi ceo sto. Sve što izvuče ostaje mu u ruci.', 'Every card he draws is shown face up to the whole table. He keeps everything he drew.'],
            ['Zatim igra normalan red. Ne mora da baci karo koji je našao.', 'Then he takes his normal turn. He does not have to play the diamond he found.'],
            ['Odgovara samo druga {2D} (tvoja na tvoj red, ili uletanjem bilo ko). Svaka dodaje još jedan karo koji treba naći.', 'Only another {2D} answers it (his own on his turn, or anyone\'s by jumping in). Each one adds one more diamond to find.'],
          ],
          ex: [['Mica baca {2D}. Baja vuče {5S}, {KC}, {3D}. Staje na {3D}: sve tri karte su njegove.', 'Mica plays {2D}. Baja draws {5S}, {KC}, {3D}. He stops at {3D}: all three cards are his.']],
          fine: [['Kasnije u dugoj potrazi jedan klik okreće više karata odjednom (prvih 6 pojedinačno, pa po 2 do 12 karata, pa po 3). Ako karo nije poslednja karta tog klika, one posle njega se vraćaju na vrh špila istim redom, iako su ih svi videli.', 'Late in a long hunt one click turns over several cards (the first 6 one by one, then 2 at a time up to 12 cards, then 3). If the diamond is not the last card of that click, the cards after it go back on top of the deck in the same order, even though everyone saw them.']] },

        { pics: ['2C'], badge: ['+4', '+4'], title: ['DVOJKA TREF', '2 OF CLUBS'], head: ['Onaj iza tebe vuče 4', 'The player behind you draws 4'],
          lines: [
            ['Igrač koji sedi **iza tebe** (onaj što je u smeru igre pre tebe) vuče 4 karte.', 'The player **behind you** (the one before you in the direction of play) draws 4 cards.'],
            ['U redu ne može da se odgovori. Samo uletanjem identične {2C} (u modu ULETANJE; može bilo ko, i žrtva): onda igrač iza onoga ko je uleteo duguje ostatak plus 4.', 'It cannot be answered in turn. Only by jumping in with an identical {2C} (in ULETANJE mode; anyone, the victim too): then the player behind the jumper owes what is left plus 4.'],
            ['Igra ne čeka: sledeći igrač odmah igra normalno. Onaj ko vuče ne može da igra ništa drugo dok ne odvuče sve; ako njegov red dođe prvi, čeka.', 'The game does not wait: the next player simply plays on. The one drawing can play nothing else until he has paid; if his own turn comes first, it waits.'],
            ['Čim neka karta padne na {2C}, uletanje na nju više nije moguće.', 'Once another card lands on the {2C}, jumping in on it is no longer possible.'],
          ],
          ex: [['Redosled: Zoki, Mica, Baja, Cica. Zoki baca {2C}: Cica (iza njega) duguje 4. Baja uleti drugom {2C}: Cica staje, a Mica (iza Baje) duguje 4 + 4 = **8**.', 'Order: Zoki, Mica, Baja, Cica. Zoki plays {2C}: Cica (behind him) owes 4. Baja jumps in with another {2C}: Cica stops, and Mica (behind Baja) owes 4 + 4 = **8**.'],
               ['(Ako je Cica već povukla neku kartu, samo neplaćeno ide dalje.)', '(If Cica had already drawn some, only the unpaid part moves on.)']] },

        { pics: ['7S', '7H'], badge: ['+3', '+3'], title: ['SEDMICA', '7'], head: ['Sledeći vuče 3, a može da se odgovori', 'The next player draws 3, and it can be answered'],
          lines: [
            ['Sledeći igrač vuče 3 karte. Najpoznatija karta igre.', 'The next player draws 3 cards. The most famous card of the game.'],
            ['Ko duguje može da **odgovori** bilo kojom sedmicom ili džokerom umesto da vuče (ili usred vučenja). Svaka karta dodaje po 3, a ostatak ide sledećem.', 'Whoever owes may **answer** with any 7 or a joker instead of drawing (or half way through). Each card adds 3, and what is left goes to the next player.'],
            ['Šta je već izvukao, ostaje njemu. Dalje ide samo neplaćeno.', 'What he already drew stays with him. Only the unpaid part moves on.'],
            ['Kad odvučeš sve što duguješ, igraš normalan red. Ako ti je treća izvučena karta sedmica, možeš da je baciš: sledeći duguje novih 3 (ne 6).', 'Once you have drawn all you owe, you take your normal turn. If your third drawn card is a 7, you may play it: the next player owes a fresh 3 (not 6).'],
          ],
          ex: [['Zoki baca {7S}: Mica duguje 3. Mica izvuče 1 kartu, pa baci svoju {7H}: ostalo joj je 2, plus 3 nove, pa **Baja duguje 5**.', 'Zoki plays {7S}: Mica owes 3. Mica draws 1 card, then throws her {7H}: 2 were left, plus 3 new, so **Baja owes 5**.']],
          fine: [['Dok onaj ko je platio još bira kartu, sedmica je i dalje gornja, pa neko može da uleti identičnom sedmicom. Tada nova kazna od 3 ide igraču posle onoga ko je uleteo, a onaj ko je platio je izgubio red.', 'While the one who just paid is still choosing his card, the 7 is still the top card, so someone can jump in with an identical 7. Then a fresh 3 goes to the player after the jumper, and the one who just paid has lost his turn.']] },

        { pics: ['JK'], badge: ['+3', '+3'], title: ['DŽOKER', 'JOKER'], head: ['Sedmica boje koja je ispod njega', 'A 7 of the suit that lies under it'],
          lines: [
            ['Džoker se računa kao **sedmica boje koja je bila ispod njega**. Niko ne bira boju.', 'The joker counts as a **7 of the suit that was under it**. Nobody picks a suit.'],
            ['Sledeći vuče 3, baš kao kod sedmice, i može da odgovori bilo kojom sedmicom ili džokerom.', 'The next player draws 3, just like with a 7, and may answer with any 7 or a joker.'],
            ['Posle kazne na džokera paše: sedmica, još jedan džoker, ili karta boje koju je džoker uzeo.', 'After the penalty, what fits on a joker: any 7, another joker, or a card of the suit it took.'],
            ['Džoker ide na svaku kartu **osim na žandara**, a žandar ne ide na džokera. Džoker na džokera uzima istu boju.', 'A joker goes on any card **except a jack**, and a jack cannot go on a joker. A joker on a joker takes the same suit.'],
            ['Džoker **nikad** ne može da ti bude poslednja karta.', 'A joker can **never** be your last card.'],
          ],
          ex: [['Na gomili je {5H}. Neko baci džoker: postaje sedmica ♥. Sledeći vuče 3, ili odgovara sedmicom ili džokerom.', 'The pile shows {5H}. Someone plays a joker: it becomes a 7 of ♥. The next player draws 3, or answers with a 7 or a joker.']] },

        { pics: ['8S', '8H'], badge: ['STOP', 'STOP'], title: ['OSMICA', '8'], head: ['Sledeći igrač je preskočen', 'The next player is skipped'],
          lines: [
            ['Sledeći igrač **preskače** i ne igra.', 'The next player is **skipped** and does not play.'],
            ['Koliko god osmica baciš zajedno, preskače se samo jedan igrač.', 'However many 8s you play together, only one player is skipped.'],
            ['Preskočen igrač i dalje može da uleti identičnom osmicom: tada se preskače igrač posle njega.', 'A skipped player can still jump in with the identical 8: then the player after him is skipped.'],
            ['Kad igraju dvoje, osmica znači da igraš opet.', 'With two players, an 8 means you play again.'],
          ] },

        { pics: ['10D'], badge: ['+2 SVIMA', '+2 EVERYONE'], title: ['DESETKA KARO', '10 OF DIAMONDS'], head: ['Svi ostali vuku 2', 'Everyone else draws 2'],
          lines: [
            ['Svi osim onoga ko ju je bacio vuku po 2 karte. Vuče se brzo: jedan klik uzima obe.', 'Everyone except the one who played it draws 2 cards. It is quick: one click takes both.'],
            ['Ako neko posle tebe baci još jednu {10D}, on ne vuče ništa, a svi ostali (i ti) vuku do ukupno 4. Svaka nova desetka dodaje 2.', 'If someone plays another {10D} after you, he draws nothing, and everyone else (you too) draws up to a total of 4. Every new ten adds 2.'],
            ['Sledeći igrač ne može da igra dok ne uzme svoje karte, a ostali ih uzimaju pre svog reda.', 'The next player cannot play until he has taken his cards, and the others take theirs before their own turns.'],
            ['Odgovara samo identična {10D}, uletanjem.', 'Only an identical {10D} answers it, by jumping in.'],
          ],
          ex: [['Zoki baca {10D}: Mica, Baja i Cica vuku po 2. Mica i Cica su već povukle, kad Baja uleti drugom {10D}. Ukupno je sad 4. Baja ne duguje ništa; Mica i Cica vuku još po 2; **Zoki vuče 4**.', 'Zoki plays {10D}: Mica, Baja and Cica draw 2 each. Mica and Cica have already drawn when Baja jumps in with another {10D}. The total is now 4. Baja owes nothing; Mica and Cica draw 2 more each; **Zoki draws 4**.']] },

        { pics: ['JS', 'JH'], badge: ['BOJA', 'SUIT'], title: ['ŽANDAR', 'JACK'], head: ['Ti biraš boju koja sledi', 'You pick the suit that follows'],
          lines: [
            ['Žandar ide na bilo koju kartu, **osim na žandara i džokera**.', 'A jack goes on any card, **except a jack or a joker**.'],
            ['Biraš boju (♠ ♥ ♦ ♣). Sledeći mora da baci kartu te boje.', 'You pick a suit (♠ ♥ ♦ ♣). The next player must play a card of that suit.'],
            [`Imaš **${T.PICK} s** da izabereš. Ako ne izabereš, igra uzima boju koje imaš najviše.`, `You have **${T.PICK} s** to pick. If you do not, the game takes the suit you hold most of.`],
            ['Žandar **može** da ti bude poslednja karta.', 'A jack **can** be your last card.'],
            ['Žandar na žandara ide samo istim žandarom, uletanjem (u modu ULETANJE).', 'A jack goes on a jack only as the identical jack, by jumping in (in ULETANJE mode).'],
          ] },

        { pics: ['QS', 'QH'], badge: ['SMER', 'DIRECTION'], title: ['DAMA', 'QUEEN'], head: ['Smer igre se okreće', 'The direction flips'],
          lines: [
            ['Smer igre se okreće: iz smera kazaljke u suprotan, pa nazad.', 'The direction of play flips: from clockwise to the other way, and back.'],
            ['Uletanje istom damom okreće smer ponovo.', 'Jumping in with the identical queen flips it again.'],
            ['Kad igraju dvoje, dama ne radi ništa.', 'With two players, a queen does nothing.'],
          ] },

        { pics: ['AS', 'AH'], badge: ['+ PARTNER', '+ PARTNER'], title: ['KEČ', 'ACE'], head: ['Nikad sam: treba mu partner', 'Never alone: it needs a partner'],
          lines: [
            ['Posle keca mora da stigne još jedna karta koja mu paše: karta **boje tog keca**, **još jedan keč** (bilo koje boje), **žandar** ili **džoker**.', 'After an ace another card must follow that fits it: a card of **that ace\'s suit**, **another ace** (any suit), a **jack** or a **joker**.'],
            ['Keceve možeš da nižeš (keč, keč, keč, pa žandar). Niz mora da se završi kartom koja nije keč; njeno dejstvo važi. Ta završna karta može da bude i 2 ili 3 identične.', 'You can chain aces (ace, ace, ace, then a jack). The chain must end on a card that is not an ace; its effect applies. That closing card can also be 2 or 3 identical ones.'],
            ['**Kad spustiš keca, obavezan si.** Ne možeš da ga vratiš u ruku. Nemaš ništa što paše? Klikaj špil i vuci kartu po kartu dok ne dobiješ onu koja paše, pa je baci na keca.', '**Once you put an ace down, you are committed.** It never goes back to your hand. Nothing fits? Click the deck and draw card after card until one fits, then put it on the ace.'],
            ['Zato keca možeš da spustiš ma šta držao u ruci.', 'So you may put an ace down whatever else you hold.'],
            ['Keč nikad ne završava igru, ni uletanjem. Ako ga baciš kao poslednju kartu, leži otvoren i vučeš kartu po kartu, **svaku pokazuješ celom stolu**, dok ne izvučeš onu koja paše na njega.', 'An ace never finishes the game, not even by jumping in. Put it down as your last card and it lies open: you draw card after card, **each one shown to the whole table**, until you draw one that fits on it.'],
          ],
          ex: [['Spustiš {AS}. Ništa u ruci ne paše, pa vučeš: {KH}, {2D}, {6S}. {6S} paše na pikovog keca: baci je i gotov si.', 'You put down {AS}. Nothing in your hand fits, so you draw: {KH}, {2D}, {6S}. {6S} fits the ace of spades: put it down and you are done.']],
          fine: [
            ['Spušten ceo niz odjednom je bezbedan: niko ne može da uleti između. Ako spustiš keca samog, on leži **otvoren** i tvoj red ostaje kod tebe.', 'Put down as one bundle, a chain is safe: nobody can jump in between. If you put an ace down alone, it lies **open** and the turn stays with you.'],
            ['Na otvorenog keca (u modu ULETANJE) može da uleti neko sa identičnim kecem, čak i dok ti vučeš. I kad mu je to poslednja karta, **ne pobeđuje**: keč je sad njegov i on vuče dok ga ne pokrije. A ako je taj keč bio **tvoja** poslednja karta i još nisi vukao za njega, ostao si bez karata: **ti pobeđuješ**.', 'On an open ace (in ULETANJE mode) anyone holding the identical ace can jump in, even while you are drawing. Even if it is his last card, he **does not win**: the ace is now his and he draws until he can cover it. And if that ace was **your** last card and you had not drawn for it yet, you hold nothing: **you win**.'],
            ['Ako mu to nije poslednja karta, keč je sad njegov: on je obavezan da ga pokrije (vuče ako mora), a ti si izgubio keca i red i ne vučeš više za njega.', 'If it is not his last card, the ace is now his: he is committed to cover it (drawing if he must), and you have lost your ace and your turn and stop drawing for it.'],
            [`Vreme: otvoreni keč troši vreme tvog reda. Ako moraš da vučeš za njega: ${T.FIRST_GRAB} s pre prve karte, ${T.NEXT_GRAB} s pre svake sledeće (kad istekne, igra uzima kartu umesto tebe). Ako istekne vreme reda a imaš kartu koja paše, igra baca prvu takvu na keca.`, `Time: an open ace uses your turn time. If you must draw for it: ${T.FIRST_GRAB} s before the first card, ${T.NEXT_GRAB} s before each next one (when it runs out, the game takes the card for you). If your turn time runs out while you hold a card that fits, the game puts the first such card on the ace.`],
          ] },
      ] },
    ],
  },

  // =========================================================================================================
  {
    id: 'kazne', nav: ['KAZNE', 'PENALTIES'], title: ['KAZNE: VUČENJE I ODGOVARANJE', 'PENALTIES: DRAWING AND ANSWERING'],
    blocks: [
      { list: [
        ['Kaznene karte vučeš **sam**: klikneš špil. (Samo 2 karte za uhvaćeno NISI REKAO i kaznu za pobednikovu poslednju kartu igra daje sama.)', 'You draw penalty cards **yourself**: click the deck. (Only the 2 cards for a caught NISI REKAO and the penalty from a winner\'s last card are handed over by the game.)'],
        [`Imaš **${T.FIRST_GRAB} s** pre prve karte i **${T.NEXT_GRAB} s** pre svake sledeće. Ako zastaneš, igra vuče umesto tebe, a sto ti se smeje. Tih ${T.FIRST_GRAB} s kreće iznova kad kazna pređe na novog igrača.`, `You have **${T.FIRST_GRAB} s** before the first card and **${T.NEXT_GRAB} s** before each next one. If you stall, the game draws for you and the table laughs. The ${T.FIRST_GRAB} s start again whenever the penalty moves to a new player.`],
        ['Velike kazne idu brzo: što je više dugovanje, jedan klik uzima više karata, pa nijedna kazna ne traje duže od 8 klikova.', 'Big penalties go fast: the more is owed, the more cards one click takes, so no penalty takes more than 8 clicks.'],
        [`Desetka karo: jedan klik uzima sve (${T.TEN_GRAB} s, pa igra uzima umesto tebe).`, `10 of diamonds: one click takes everything (${T.TEN_GRAB} s, then the game takes it for you).`],
      ] },
      { sub: ['ODGOVARANJE ISTOM KARTOM', 'ANSWERING WITH THE SAME CARD'] },
      { list: [
        ['Umesto da vučeš (ili usred vučenja) možeš da **odgovoriš** istom vrstom karte. Kazna ide dalje na sledećeg, uvećana za novu kartu.', 'Instead of drawing (or half way through) you can **answer** with the same kind of card. The penalty goes on to the next player, plus the new card\'s amount.'],
        ['**Šta si već izvukao, ostaje tebi.** Dalje ide samo ono što nisi još platio.', '**What you already drew stays with you.** Only the part you have not paid yet moves on.'],
      ] },
      { kv: [
        ['{7} {JK}', 'bilo koja sedmica ili džoker', 'any 7 or a joker'],
        ['{2D}', 'druga {2D}', 'another {2D}'],
        ['{2C}', 'identična {2C}, samo uletanjem (u modu BEZ ULETANJA: nikako)', 'an identical {2C}, only by jumping in (in BEZ ULETANJA: not at all)'],
        ['{10D}', 'identična {10D}, samo uletanjem (u modu BEZ ULETANJA: nikako)', 'an identical {10D}, only by jumping in (in BEZ ULETANJA: not at all)'],
      ] },
      { sub: ['PRAVILA ZA KARTE U RUCI', 'RULES FOR THE CARDS IN YOUR HAND'] },
      { list: [
        ['Kartu koju si **upravo izvukao** za ovu kaznu ne možeš da baciš dok se kazna ne plati ili ne pređe dalje. Tako ne možeš da izvučeš kartu pa da njome odmah gađaš nekog drugog.', 'A card you **just drew** for this penalty is locked until the penalty is paid or has moved on. So you cannot draw a card and instantly fire it at someone else.'],
        ['Kartu koju si **već držao** možeš da baciš u bilo kom trenutku, i kad si počeo da vučeš.', 'A card you **already held** can be thrown at any moment, even after you started drawing.'],
        ['Kad odvučeš sve što duguješ, sve karte su slobodne; ako je tvoj red, igraš ga normalno.', 'Once you have drawn everything you owe, every card is free again; if it is your turn, you play it normally.'],
        ['**Jedna kazna u isto vreme:** ako te pogodi druga dok još vučeš prvu, prvu plaćaš do kraja. Iznosi se nikad ne sabiraju. Na novu možeš da odgovoriš tek kad do nje dođeš.', '**One penalty at a time:** if a second one hits you while you still owe the first, you pay the older one in full first. The amounts never merge. You can answer the newer one only once you have reached it.'],
      ] },
    ],
  },

  // =========================================================================================================
  {
    id: 'poslednja', nav: ['POSLEDNJA KARTA', 'LAST CARD'], title: ['POSLEDNJA KARTA I NISI REKAO', 'POSLEDNJA KARTA AND NISI REKAO'],
    blocks: [
      { list: [
        ['Pre poteza posle kog ti ostaje **tačno 1 karta** moraš da kažeš [[POSLEDNJA KARTA]] {key:last}. Tvoj lik to izgovori naglas.', 'Before a play that leaves you with **exactly 1 card** you must say [[POSLEDNJA KARTA]] {key:last}. Your character shouts it.'],
        [`Možeš pre nego što baciš, ili do **${T.GRACE} s posle** nego što karta padne.`, `You can say it before you play, or up to **${T.GRACE} s after** your card lands.`],
        ['Iz više karata pravo na nulu (pobeda) ne treba ništa reći.', 'Going from several cards straight to none (a win) needs no call.'],
        ['Nisi rekao? Bilo ko može da te uhvati: pokaže na tebe (zadrži miš na tebi) i pritisne [[NISI REKAO]] {key:nisi}. Uhvaćen dobijaš **2 karte** odmah, bez zastajkivanja i izgovora.', 'Did not say it? Anyone can catch you: they point at you (rest the mouse on you) and press [[NISI REKAO]] {key:nisi}. Caught, you get **2 cards** at once, no stalling and no way out.'],
        ['Možeš da budeš uhvaćen dokle god sediš na toj jednoj karti.', 'You can be caught for as long as you sit on that one card.'],
        ['Pogrešna optužba ne košta ništa, ali se sto smeje onome ko je optužio.', 'A wrong accusation costs nothing, but the table laughs at the accuser.'],
        ['Svako ima **jednu optužbu po svakoj karti** koja padne na gomilu: posle optužbe sledeću dobija tek kad padne nova karta.', 'Everyone has **one accusation per card** that lands on the pile: after accusing, you get your next one only when a new card lands.'],
        [`Optužba dok neko spušta kartu ili u onih ${T.GRACE} s čeka da vreme istekne. Ako je stigao da kaže, optužba je bila pogrešna; ako nije, uhvaćen je.`, `An accusation made while someone is putting the card down, or inside those ${T.GRACE} s, waits until the time is up. If he said it by then, the accusation was wrong; if not, he is caught.`],
        ['Oba dugmeta uvek izgledaju isto: nikad ne svetle, nikad ne posive, ništa ti ne govore. Pamćenje je tvoje.', 'Both buttons always look exactly the same: never lit, never greyed out, no hint. Remembering is up to you.'],
        ['Ko je rekao POSLEDNJA KARTA, iznad glave mu stoji **oblačić** dokle god ima tačno 1 kartu. Ako ima 1 kartu a nema oblačića, nije rekao!', 'Whoever said POSLEDNJA KARTA has a **speech cloud** above his head as long as he holds exactly 1 card. One card and no cloud means he did not say it!'],
        ['Botovi nikad ne propuste optužbu, a svaki od njih zaboravi da kaže POSLEDNJA KARTA u otprilike 1 od 6 puta.', 'Bots never miss an accusation, and each of them forgets to say POSLEDNJA KARTA about 1 time in 6.'],
      ] },
      { ex: [
        [`Imaš 2 karte i hoćeš da baciš jednu. Pritisni {key:last}, pa baci. Ili baci, pa u roku od ${T.GRACE} s pritisni {key:last}.`, `You hold 2 cards and want to play one. Press {key:last}, then play. Or play, then press {key:last} within ${T.GRACE} s.`],
      ] },
    ],
  },

  // =========================================================================================================
  {
    id: 'drzana', nav: ['KARTA SPREMNA', 'HELD CARD'], title: ['KARTA IZVUČENA IZ RUKE', 'A CARD HELD READY'],
    blocks: [
      { list: [
        ['Možeš da izvadiš kartu iz lepeze i držiš je spremnu (i kad nije tvoj red), da budeš brz na uletanju. Možeš i da je vratiš nebačenu.', 'You may take a card out of your fan and hold it ready (even when it is not your turn) to be fast at jumping in. You may put it back unplayed.'],
        [`Ako je držiš **duže od ${T.HOLD_SHOW} s** bez prekida, svi ostali vide njeno lice dokle god je držiš. Vraćanje ili bacanje to prekida.`, `If you hold it for **more than ${T.HOLD_SHOW} s** without a break, everyone else sees its face for as long as you keep holding it. Putting it back or playing it ends that.`],
        ['Isto važi za 2 ili 3 identične karte koje držiš zajedno: sve se otkrivaju.', 'The same goes for 2 or 3 identical cards held together: all of them are revealed.'],
        ['Botovi takođe drže karte unapred.', 'Bots hold cards ready too.'],
      ] },
    ],
  },

  // =========================================================================================================
  {
    id: 'deljenje', nav: ['SEČENJE I DELJENJE', 'CUT AND DEAL'], title: ['SEČENJE I DELJENJE', 'THE CUT AND THE DEAL'],
    blocks: [
      { list: [
        ['Delilac promeša špil. Onaj koji sedi **pre delioca** seče: digne deo špila, a **donja karta** tog dela okreće se licem na sredinu. To je **početna karta**.', 'The dealer shuffles. The player sitting **before the dealer** cuts: he lifts part of the deck, and the **bottom card** of that part is turned face up in the middle. That is the **start card**.'],
        ['Zatim delilac deli po 6 karata, jednu po jednu u krug, počev od prvog igrača (onaj posle delioca).', 'Then the dealer deals 6 cards to everyone, one at a time round the table, starting with the first player (the one after the dealer).'],
        ['Prvi igrač počinje. Smer je na početku u smeru kazaljke na satu.', 'The first player starts. The direction starts clockwise.'],
        ['Posle svake ruke uloge se pomeraju za jedno mesto: bivši prvi igrač deli, bivši delilac seče. U prvoj ruci delioca bira slučaj.', 'After each round the roles shift by one seat: the old first player deals, the old dealer cuts. In the first round chance picks the dealer.'],
        [`Kad ti sečeš špil (piše SEČEŠ ŠPIL), klikni na špil na visini na kojoj hoćeš da presečeš. Ako ne presečeš za ${T.CUT} s, igra seče umesto tebe.`, `When you are the cutter (it says SEČEŠ ŠPIL), click the deck at the height where you want to cut it. If you do not cut within ${T.CUT} s, the game cuts for you.`],
        ['Kad nestane špila, gomila ispod gornje karte se promeša u novi špil. Ako su prazni i špil i gomila, ostatak kazne otpada.', 'When the deck runs out, the pile under its top card is shuffled into a new deck. If both are empty, whatever is still owed is dropped.'],
      ] },
      { sub: ['KAD JE POČETNA KARTA POSEBNA', 'WHEN THE START CARD IS SPECIAL'] },
      { kv: [
        ['{7}', 'prvi igrač duguje 3 (može da odgovori)', 'the first player owes 3 (he can answer)'],
        ['{JK}', 'prvi igrač duguje 3; boju bira onaj koji je sekao (ispod nema karte)', 'the first player owes 3; the cutter picks the suit (there is no card under it)'],
        ['{J}', 'onaj koji je sekao bira boju', 'the cutter picks the suit'],
        ['{8}', 'prvi igrač je preskočen, počinje onaj posle njega', 'the first player is skipped, the one after him starts'],
        ['{Q}', 'smer se okreće i počinje onaj koji je sekao', 'the direction flips and the cutter starts'],
        ['{2D}', 'prvi igrač traži 1 karo', 'the first player hunts 1 diamond'],
        ['{2C}', 'delilac vuče 4', 'the dealer draws 4'],
        ['{10D}', 'svi osim onoga ko je sekao vuku po 2', 'everyone except the cutter draws 2'],
        ['{A}', 'ništa posebno: ko baca na nju, igra po običnom pravilu', 'nothing special: whoever plays on it follows the normal rule'],
      ] },
    ],
  },

  // =========================================================================================================
  {
    id: 'bodovi', nav: ['BODOVANJE', 'SCORING'], title: ['BODOVANJE', 'SCORING'],
    blocks: [
      { p: ['Dva načina, biraju se u meniju pre igre (online bira domaćin).', 'Two ways to score, picked in the menu before the game (online, the host picks).'] },
      { sub: ['POBEDE (podrazumevano)', 'WINS (the default)'] },
      { list: [
        ['Pobednik ruke dobija jednu pobedu. Broje se pobede.', 'The winner of a round gets one win. The wins are counted.'],
      ] },
      { sub: ['POENI', 'POINTS'] },
      { list: [
        ['Igra se do cilja (podrazumevano 300, menja se u meniju).', 'You play up to a target score (300 by default, editable in the menu).'],
        ['Svaki poraženi sabira karte koje mu ostanu u ruci:', 'Every loser adds up the cards left in his hand:'],
      ] },
      { kv: [
        ['{2} {3} {4} {5} {6} {7} {8} {9}', 'onoliko poena koliki je broj', 'as many points as the number'],
        ['{A} {10} {J} {Q} {K} {JK}', '10 poena', '10 points'],
      ] },
      { list: [
        ['Pobednik dobija **−20**. Zbir može da ode i ispod nule.', 'The winner gets **−20**. Totals can go below zero.'],
        ['Kad neko dostigne cilj, meč se završava: najmanji zbir pobeđuje, drugi najmanji je drugi, i tako redom.', 'When anyone reaches the target the match ends: the lowest total wins, the second lowest is second, and so on.'],
      ] },
      { sub: ['IZMEĐU RUKU', 'BETWEEN ROUNDS'] },
      { list: [
        [`Kratko slavlje za pobednika, ruke i tabela se pokazuju, a nova podela kreće sama posle oko ${T.ROUND_END} s.`, `A short celebration for the winner, the hands and the board are shown, and the next deal starts by itself after about ${T.ROUND_END} s.`],
      ] },
    ],
  },

  // =========================================================================================================
  {
    id: 'pauza', nav: ['PAUZA', 'PAUSE'], title: ['PAUZA', 'PAUSING'],
    blocks: [
      { list: [
        ['**Sam protiv botova:** pauziraš i nastavljaš kad god hoćeš, koliko god puta. Otvoren MENI u solo igri takođe pauzira igru.', '**Alone against bots:** pause and resume whenever you like, as often as you like. An open MENI also pauses a solo game.'],
        [`**S drugarima:** svaki igrač ima **${T.PAUSES} pauze po podeli** (vraćaju se na sledećoj podeli). Botovi nikad ne pauziraju.`, `**With friends:** each person has **${T.PAUSES} pauses per deal** (they come back at the next deal). Bots never pause.`],
        [`Pauza traje dok neko ne nastavi. Onaj ko je pauzirao može odmah da nastavi; svi ostali tek **${T.RESUME_OTHERS} s** posle početka pauze.`, `A pause lasts until someone resumes. The one who paused can resume at once; everyone else only from **${T.RESUME_OTHERS} s** after the pause began.`],
        ['Dok traje pauza, svi satovi stoje (red, vučenje, keč, one 2 s za POSLEDNJA KARTA, razmišljanje botova) i ništa ne može da se baci, vuče, kaže ni optuži. Zadirkivanje i znaci rade.', 'While paused, every clock stops (turns, drawing, aces, the 2 s for POSLEDNJA KARTA, the bots\' thinking) and nothing can be played, drawn, said or accused. Taunts and signs still work.'],
        ['Taster {key:pauza} ili dugme [[PAUZA]] pri vrhu ekrana.', 'The {key:pauza} key or the [[PAUZA]] button at the top of the screen.'],
        ['Ovaj ekran sa pravilima online **ne** zaustavlja igru: dok čitaš, tvoj red teče.', 'This rules screen does **not** stop an online game: while you read, your clock keeps running.'],
      ] },
    ],
  },

  // =========================================================================================================
  {
    id: 'kontrole', nav: ['KONTROLE', 'CONTROLS'], title: ['KONTROLE', 'CONTROLS'],
    blocks: [
      { sub: ['TASTATURA', 'KEYBOARD'] },
      { keys: [
        ['last', 'Kažeš POSLEDNJA KARTA.', 'Say POSLEDNJA KARTA.'],
        ['nisi', 'Optužiš onoga na kome ti je miš: NISI REKAO.', 'Accuse whoever your mouse is on: NISI REKAO.'],
        ['dalje', 'Dalje: preskoči posle vučenja.', 'DALJE: pass after drawing.'],
        ['znak', 'Znak rukom: otvara točak sa znacima, isti taster ga zatvara.', 'A hand sign: opens the sign wheel, the same key closes it.'],
        ['uvreda', 'Uvreda: otvara točak sa replikama, isti taster ga zatvara.', 'An insult: opens the wheel of lines, the same key closes it.'],
        ['smeh', 'Nasmeješ se (onome na kome ti je miš).', 'Laugh (at whoever your mouse is on).'],
        ['aplauz', 'Sporo aplaudiraš.', 'A slow clap.'],
        ['pauza', 'Pauza i nastavak.', 'Pause and resume.'],
        ['spusti', 'Spustiš karte licem dole na sto ispred sebe, obe ruke su ti slobodne; isti taster (ili klik na njih) ih vraća u ruku, istim redom. Klik na špil ih uzme i vuče.', 'Lay your cards face down on the table in front of you, both hands free; the same key (or a click on them) takes them back, in the same order. A click on the deck picks them up and draws.'],
      ], fixed: [
        ['ESC', 'Jedan korak nazad: zatvara točak, vraća telefon ili stvar iz ruke, spušta ruku kojom pokazuješ. Kad ništa nije otvoreno, otvara i zatvara MENI.', 'One step back: closes a wheel, puts back the phone or the thing in your hand, lowers the hand you point with. With nothing open, it opens and closes MENI.'],
        ['1–4', 'Biraju u otvorenom točku, i simbol posle žandara (s leva na desno).', 'Pick in an open wheel, and the symbol after a jack (left to right).'],
        ['Z X C V', 'Donje četiri uvrede u točku (rade i 5–8).', 'The lower four insults in the wheel (5–8 work too).'],
        ['TAB', 'Pomoć (?): šta sve na stolu može.', 'The help (?): everything the table can do.'],
      ], note: ['Tastere menjaš u MENI → KONTROLE.', 'You change the keys in MENI → KONTROLE.'] },
      { sub: ['MIŠ', 'MOUSE'] },
      { list: [
        ['Pređi mišem preko karte u ruci i ona se izdigne. **Klik** je izabere (možeš nekoliko istih, do 4; brojevi 1 2 3 pokazuju redosled).', 'Move the mouse over a card in your hand and it rises. A **click** picks it (several identical ones, up to 4; the numbers 1 2 3 show the order).'],
        ['**Povuci** kartu (ili sve izabrane) na sto da je baciš. Ako je pustiš van stola, vraća se u ruku. (U običnom prikazu ?plain: klik na kartu, pa klik na gomilu.)', '**Drag** a card (or all the picked ones) onto the table to play it. Let go off the table and it goes back to your hand. (In the plain view, ?plain: click the card, then click the pile.)'],
        ['**Klik na špil** = vučeš.', '**Click the deck** = draw.'],
        ['**Zadrži miš na igraču** (kratko) = pokazuješ na njega: podiže se ruka. Zadirkivanje i NISI REKAO idu njemu. Esc spušta ruku.', '**Rest the mouse on a player** (a moment) = you point at him: your hand goes up. Taunts and NISI REKAO go to him. Esc lowers the hand.'],
        ['**Točkovi:** ZNAK {key:znak} ili UVREDA {key:uvreda} otvara točak, isti taster ga zatvara. Biraš tasterom koji piše na opciji, ili zamahneš mišem ka njoj i klikneš. U sredini uvreda je tvoja replika: Enter počinje kucanje, Enter šalje, Esc prekida.', '**Wheels:** ZNAK {key:znak} or UVREDA {key:uvreda} opens a wheel, the same key closes it. Pick with the key written on the option, or swing the mouse toward it and click. In the middle of the insults is your own line: Enter starts typing, Enter sends, Esc stops.'],
        { t: ['**Desni klik** na kartu u svojoj ruci = okreneš je: ostali vide njeno lice, ti vidiš poleđinu. Ponovo desni klik = vratiš je. Okrenuta karta se baca kao i svaka druga.', '**Right-click** a card in your hand = turn it round: the others see its face, you see its back. Right-click again = turn it back. A turned card plays like any other.'] },
        { t: ['**Drži levi klik** na gomili (bez izabrane karte) = viriš ispod: podigne se gornja karta, pa još po jedna na svakih pola sekunde, do 5. Pustiš i vrate se. Ili **klikći**: svaki klik podigne još jednu, a vrate se 2 s posle poslednjeg klika. **Desni klik** na gomili = poravnaš je.', '**Hold the left button** on the pile (with no card picked) = peek under: the top card lifts, then one more about every half second, up to 5. Let go and they drop back. Or **click**: each click lifts one more, and they drop back 2 s after your last click. **Right-click** the pile = tidy it.'] },
        ['**Stvari na stolu** rade sve isto: **drži levi** = u ruci ti je, **desni** = upotrebiš je (piješ, sipaš, pališ, vrtiš, vučeš dim), **pustiš levi** = spustiš je, nad čovekom pred njega. **Zamahneš i pustiš** = poleti, ka čoveku na njega. Desni klik praznom rukom ništa ne ruši.', '**Things on the table** all work the same: **hold left** = it is in your hand, **right** = you use it (drink, pour, light, spin, smoke), **let go** = you put it down, over a person in front of him. **Swing and let go** = it flies, toward a person at him. A right click with an empty hand never knocks anything over.'],
        ['Posebno: **činija čipsa**, klik = pojedeš jedan, zamah iz ruke = čips poleti, činija ostaje. **Telefon** je ispred lica dok držiš, desni klik = aplikacije, i uvek se vraća gde je bio. **Pivo** na čoveka: dve po deljenju, istu osobu tek posle 5 s.', 'Special ones: the **bowl of chips**, a click = you eat one, a swing with it in your hand = a chip flies, the bowl stays. The **phone** is up at your face while you hold it, right click = the apps, and it always goes back where it was. **Beer** at a person: two a deal, the same person only 5 s apart.'],
      ] },
    ],
  },

  // =========================================================================================================
  {
    id: 'zadirkivanje', nav: ['ZADIRKIVANJE', 'TAUNTS'], title: ['ZADIRKIVANJE I ZNACI', 'TAUNTS AND SIGNS'],
    blocks: [
      { list: [
        ['Svi (i botovi) mogu da zadirkuju: smeh, aplauz, uvreda (kratka replika) ili znak rukom.', 'Everyone (bots too) can taunt: a laugh, a clap, an insult (a short line) or a hand sign.'],
        ['Ide onome na koga pokazuješ. Ako ne pokazuješ ni na koga, ide svima.', 'It goes to whoever you point at. If you point at nobody, it goes to everyone.'],
        [`Zadirkivanje traje oko ${T.TAUNT} s, i dok traje ne možeš da pokreneš novo.`, `A taunt lasts about ${T.TAUNT} s, and you cannot start another until it ends.`],
        ['Znakovi rukom: srednji prst, „mrtav si“, OK i „ne ne ne“.', 'The hand signs: the middle finger, the throat slit, OK, and the "no no no" wag.'],
        ['Botovi se smeju, ljute i odgovaraju na zadirkivanje.', 'Bots laugh, get angry and answer taunts.'],
      ] },
    ],
  },
];
