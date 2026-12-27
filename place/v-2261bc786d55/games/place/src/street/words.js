// The street's signs in the house's two languages. Serbian unless told otherwise. KLUB is a placeholder: the club has no name yet (his 27 Dec).
export const WORDS = { sr: { club: 'KLUB', pharmacy: 'APOTEKA' }, en: { club: 'CLUB', pharmacy: 'PHARMACY' } };
export const langOf = (l) => (l === 'en' ? 'en' : 'sr');
