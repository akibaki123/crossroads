// The games a thing in the house can open. A new game is one line here (and the script in its page, shared/seat.js); where it stands is the house's map.
//   url      its page, from games/place/        name    the sign over it        color   what it throws on the floor
//   watch    its picture may be sent to those who stand near or look through the watch (Mau Mau's shows his cards: the watch is how one cheats there, his 25 and 30 Dec)
//   straight he starts playing the moment he sits; without it the first time shows the game's own title, which says what the keys do
//   table    several sit at it: whoever sits first runs it with the game's own online play, the rest join him
//   pc       it runs on the PCs: an icon on every one of the eleven desktops (`icon`: a file in src/pics, else a tile of its colour with its first letter). `place` 0 to 9, 10 watches
//   match    with table: five against five that nobody owns; every page in it lets new ones in (match.js, README.md "A game on the PCs")
//   soon     its page isn't in the repo yet: no icon, nothing is loaded or published
//   opener   not one of ours: its own script opens it (`global` is what that script leaves in the window), door/opener.js. The desktop asks first. `room`: the file in rooms/pc with what the room has for it
//   closed   its page is here and works in the house, but Akiman hasn't said it may be public: scripts/public-bundle.mjs leaves its page, this line, its icon and its `files` (in src/) out. Take the word out on his yes only
//   again    (a table) how many seconds the ones left wait for the one who ran it before they get a new one (9: he may only be refreshing, and brings his table back)
//   lock     it takes the mouse for itself (the browser's mouse lock)
export const GAMES = {
  'mammoth': { url: '../pinball-classic-opus/', name: 'MAMMOTH', color: '#4fc8ff', watch: true, straight: true },
  'knock-on': { url: '../pinball-opus56/', name: 'KNOCK-ON', color: '#ff2f63', watch: true, lock: true },
  'high-tide': { url: '../pinball-n1/', name: 'HIGH TIDE', color: '#12a5e8', watch: true },
  'overwound': { url: '../pinball-n2/', name: 'OVERWOUND', color: '#ffb01a', watch: true, lock: true },
  'noon': { url: '../pinball-n3/', name: 'NOON OR NEVER', color: '#ffe14a', watch: true },
  'elsewhere': { url: '../pinball-n4/', name: 'ELSEWHERE', color: '#a06bff', watch: true },
  'magnetar': { url: '../pinball-fable/', name: 'MAGNETAR', color: '#ff4fd8', watch: true },
  'mau-mau': { url: '../mau-mau/', name: 'MAU MAU', color: '#cf2a1c', table: true, watch: true },
  'vojvoda': { url: '../vojvoda/', name: 'VOJVODA', color: '#d8b368', table: true },
  'midlane': { url: '../midlane/', name: 'MIDLANE', color: '#7a5cff', pc: true, match: true, table: true, watch: true, rtc: true },
  'tire': { url: '../tire/', name: 'TIRE', color: '#f5c431', icon: 'tire.svg', pc: true, opener: 'tire-pc.js', global: 'TirePC', fake: '../place/test/fake-tire.html', room: 'tire.js' },
  'crossroads': { url: '../air-hockey/', name: 'VAZDUŠNI HOKEJ', color: '#6ad0ff', table: true, lock: true, again: 1.5 },
};
