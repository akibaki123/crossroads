// Every word of the start: the menu over the street, the card, the reveal. Serbian first.
const W = {
  go: ['ULAZ', 'ENTER'], goin: ['UĐI', 'GO IN'], settings: ['PODEŠAVANJA', 'SETTINGS'], close: ['Zatvori', 'Close'], flashes: ['Ima jakog bljeskanja svetla.', 'Contains strong flashing lights.'],
  newCard: ['Nova lična karta', 'New ID card'], sure: ['Stara lična karta se briše. Da napravim novu?', 'This replaces your ID card. Make a new one?'], yes: ['Da, novu', 'Yes, a new one'], no: ['Ne', 'No'], inside: ['Unutra su', 'Inside'],
  quality: ['Grafika', 'Graphics'], q_auto: ['Automatski', 'Automatic'], q_low: ['Nizak', 'Low'], q_mid: ['Srednji', 'Medium'], q_high: ['Visok', 'High'], volume: ['Jačina zvuka', 'Volume'], mouse: ['Brzina miša', 'Mouse speed'], keys: ['Tasteri', 'Keys'],
  card: ['LIČNA KARTA', 'ID CARD'], name: ['IME', 'NAME'], sex: ['POL', 'SEX'], m: ['M', 'M'], w: ['Ž', 'F'], random: ['Nasumično', 'Random'], undo: ['Vrati', 'Undo'], accept: ['PRIHVATI', 'ACCEPT'], needName: ['Upiši ime', 'Type your name'],
  t_head: ['Glava', 'Head'], t_eyes: ['Oči', 'Eyes'], t_mouth: ['Nos, usta, uši', 'Nose, mouth, ears'], t_hair: ['Kosa', 'Hair'], t_more: ['Detalji', 'Details'],
  body: ['Telo', 'Body'], prev: ['Prethodno telo', 'Previous body'], next: ['Sledeće telo', 'Next body'], backCard: ['Nazad na kartu', 'Back to the card'],
  e_noseW: ['Širina nosa', 'Nose width'], e_noseL: ['Dužina nosa', 'Nose length'], e_noseOut: ['Nos štrči', 'Nose sticks out'], e_mouthW: ['Širina usta', 'Mouth width'], e_lips: ['Usne', 'Lips'], e_earSize: ['Veličina ušiju', 'Ear size'], e_earOut: ['Klempavost', 'Ears out'],
  drag: ['Vuci lice mišem. Točkić: veće, manje.', 'Pull the face with the mouse. Wheel: bigger, smaller.'],
};
// the keys of the house, as a plain list
export const KEYS = [['W A S D', 'hodanje', 'walk'], ['miš|mouse', 'gledanje', 'look'], ['E / klik|E / click', 'koristi', 'use'], ['Tab', 'ustani', 'get up'], ['1 – 7', 'znaci rukom', 'hand signs'], ['Shift', 'požuri', 'hurry'], ['Razmak|Space', 'skoči', 'jump'], ['C', 'drži: čučni', 'hold: crouch'], ['G', 'baci novčić', 'throw a coin'], ['Esc', 'oslobodi miš, meni', 'free the mouse, menu']];
export const tr = (lang, k) => (W[k] ? W[k][lang === 'en' ? 1 : 0] : k);
