// the words of face.html, Serbian first
const W = {
  sr: {
    title: 'Napravi facu', who: 'Od koga krećemo?', m: 'Muško', w: 'Žensko', whoNote: 'Samo početak: posle menjaš šta hoćeš.', hint: 'Uhvati nos, uvo, oko… i vuci. Točkić: veće, manje. Pozadina: okreni ga.',
    face: 'Lice', hairTab: 'Kosa', look: 'Detalji', body: 'Telo', random: 'Nasumično', reset: 'Od početka', save: 'Sačuvaj', saved: 'Sačuvano', full: 'Puno je: obriši nekog', noStore: 'Ovaj pregledač ne pamti', undo: 'Vrati', walk: 'Prošetaj', back: 'Nazad na lice', mine: 'Sačuvani', del: 'Obriši', wheel: 'točkić',
    G: { head: 'Glava', eyes: 'Oči', brows: 'Obrve', nose: 'Nos', ears: 'Uši', mouth: 'Usta', all: 'Sve' },
    S: { headW: 'Širina', headH: 'Visina', cheeks: 'Obrazi', jaw: 'Vilica', chin: 'Brada', eyeSize: 'Veličina', eyeGap: 'Razmak', eyeY: 'Visina', tired: 'Umor', browSize: 'Debljina', browTilt: 'Ljutina', noseL: 'Dužina', noseW: 'Širina', noseOut: 'Štrči', earSize: 'Veličina', earOut: 'Klempavost', mouthW: 'Širina', lips: 'Usne', crooked: 'Krivo' },
    P: { nose: 'Nos', eye: 'Oko', brow: 'Obrva', ear: 'Uvo', mouth: 'Usta', chin: 'Brada', jaw: 'Vilica', cheek: 'Obraz', crown: 'Glava' },
    C: { skin: 'Koža', hair: 'Kosa', hairCol: 'Boja kose', beard: 'Brada i brkovi', eyes: 'Boja očiju', glasses: 'Naočare', hat: 'Kapa', teeth: 'Zubi', makeup: 'Šminka', marks: 'Na licu', body: 'Telo i odeća' },
    N: { bald: 'Ćelav', buzz: 'Kratko', horseshoe: 'Venac', parting: 'Razdeljak', slick: 'Zalizan', mullet: 'Tarzanka', long: 'Duga', bun: 'Punđa', perm: 'Minival', bob: 'Paž', pony: 'Konjski rep', curls: 'Lokne', mohawk: 'Čiroki', none: 'Ništa', stubble: 'Neobrijan', tache: 'Brčine', broom: 'Metla', curled: 'Uvijeni', goatee: 'Jareća', full: 'Puna', square: 'Četvrtaste', round: 'Okrugle', huge: 'Ogromne', dark: 'Crne', cap: 'Kačket', beanie: 'Vunena', flatcap: 'Dedina kapa', bucket: 'Pecaroška', chef: 'Kuvarska', all: 'Svi', gap: 'Fali jedan', gold: 'Zlatan', buck: 'Zečji', few: 'Dva', light: 'Malo', heavy: 'Mnogo', mole: 'Mladež', blackeye: 'Šljiva na oku', freckles: 'Pege', scar: 'Ožiljak', wrinkles: 'Bore', earring: 'Minđuša', hoodie: 'Mršav, duks', track: 'Trenerka', denim: 'Teksas jakna', blazer: 'Sako', suit: 'Stomak i odelo', tiny: 'Ogroman' },
  },
  en: {
    title: 'Make a face', who: 'Who do we start from?', m: 'Man', w: 'Woman', whoNote: 'Only a start: change anything after.', hint: 'Grab the nose, an ear, an eye… and pull. Wheel: bigger, smaller. Background: turn him.',
    face: 'Face', hairTab: 'Hair', look: 'Details', body: 'Body', random: 'Random', reset: 'Start over', save: 'Save', saved: 'Saved', full: 'Full: delete one first', noStore: "This browser doesn't remember", undo: 'Undo', walk: 'Take a walk', back: 'Back to the face', mine: 'Saved', del: 'Delete', wheel: 'wheel',
    G: { head: 'Head', eyes: 'Eyes', brows: 'Brows', nose: 'Nose', ears: 'Ears', mouth: 'Mouth', all: 'All of it' },
    S: { headW: 'Width', headH: 'Height', cheeks: 'Cheeks', jaw: 'Jaw', chin: 'Chin', eyeSize: 'Size', eyeGap: 'Apart', eyeY: 'Height', tired: 'Tired', browSize: 'Thickness', browTilt: 'Angry', noseL: 'Length', noseW: 'Width', noseOut: 'Sticks out', earSize: 'Size', earOut: 'Stick out', mouthW: 'Width', lips: 'Lips', crooked: 'Crooked' },
    P: { nose: 'Nose', eye: 'Eye', brow: 'Brow', ear: 'Ear', mouth: 'Mouth', chin: 'Chin', jaw: 'Jaw', cheek: 'Cheek', crown: 'Head' },
    C: { skin: 'Skin', hair: 'Hair', hairCol: 'Hair colour', beard: 'Beard and moustache', eyes: 'Eye colour', glasses: 'Glasses', hat: 'Hat', teeth: 'Teeth', makeup: 'Make-up', marks: 'On the face', body: 'Body and clothes' },
    N: { bald: 'Bald', buzz: 'Buzz cut', horseshoe: 'Horseshoe', parting: 'Parting', slick: 'Slicked back', mullet: 'Mullet', long: 'Long', bun: 'Bun', perm: 'Perm', bob: 'Bob', pony: 'Ponytail', curls: 'Curls', mohawk: 'Mohawk', none: 'None', stubble: 'Stubble', tache: 'Moustache', broom: 'Broom', curled: 'Curled', goatee: 'Goatee', full: 'Full', square: 'Square', round: 'Round', huge: 'Huge', dark: 'Dark', cap: 'Cap', beanie: 'Beanie', flatcap: 'Flat cap', bucket: 'Bucket hat', chef: "Chef's hat", all: 'All', gap: 'One missing', gold: 'Gold one', buck: 'Buck teeth', few: 'Two left', light: 'Some', heavy: 'A lot', mole: 'Mole', blackeye: 'Black eye', freckles: 'Freckles', scar: 'Scar', wrinkles: 'Wrinkles', earring: 'Earring', hoodie: 'Skinny, hoodie', track: 'Tracksuit', denim: 'Denim jacket', blazer: 'Blazer', suit: 'Belly and a suit', tiny: 'Enormous' },
  },
};
// (a beard and dark glasses share a name with other things: long, dark)
const OWN = { sr: { beard: { long: 'Do grudi' } }, en: { beard: { long: 'To the chest' } } };
let L = 'sr'; export const lang = () => L, setLang = (l) => { L = W[l] ? l : 'sr'; };
export const t = (k, g = null) => (g ? W[L][g][k] : W[L][k]) ?? k;
export const nameOf = (list, k) => OWN[L][list]?.[k] ?? W[L].N[k] ?? k;
export const WORDS = W;
