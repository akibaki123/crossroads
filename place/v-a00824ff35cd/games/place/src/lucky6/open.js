// IS SREĆNIH 6 THERE? Everywhere, the friends' page (github.io) too, since Akiman's yes ("Put it on", 31 Dec 2026, 21:12). FRIENDS = false takes it off that page again, nothing else to change.
// Shut, the kladionica is the one it was before: old tables, old screens, no spots, no game, no key.
export const FRIENDS = true;
const L = typeof location === 'undefined' ? null : location;
export const OPEN = !L || !((/(^|\.)github\.io$/.test(L.hostname) && !FRIENDS) || new URLSearchParams(L.search).has('l6off'));   // (?l6off: how it looks shut, for tests)
