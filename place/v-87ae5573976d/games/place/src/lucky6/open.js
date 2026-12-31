// IS SREĆNIH 6 THERE? On the friends' page (github.io) not before Akiman has said yes (31 Dec 2026): that page is built out of main by several chats, so the switch is here and not in a branch. HIS YES: make FRIENDS true, nothing else.
// Shut, the kladionica is the one it was before: old tables, old screens, no spots, no game, no key.
export const FRIENDS = false;
const L = typeof location === 'undefined' ? null : location;
export const OPEN = !L || !((/(^|\.)github\.io$/.test(L.hostname) && !FRIENDS) || new URLSearchParams(L.search).has('l6off'));   // (?l6off: how it looks shut, for tests)
