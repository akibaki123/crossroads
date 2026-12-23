// The games a thing in the house can open. A new game is one line here (and the script in its page, shared/seat.js); where it stands is the house's map.
//   url      its page, from games/place/        name    the sign over it        color   what it throws on the floor
//   watch    its picture may be sent to those who stand near (never a game with secrets in it)
//   straight he starts playing the moment he sits; without it the first time shows the game's own title, which says what the keys do
//   table    several sit at it: whoever sits first runs it with the game's own online play, the rest join him
//   lock     it takes the mouse for itself (the browser's mouse lock)
export const GAMES = {
  'mammoth': { url: '../pinball-classic-opus/', name: 'MAMMOTH', color: '#4fc8ff', watch: true, straight: true },
  'knock-on': { url: '../pinball-opus56/', name: 'KNOCK-ON', color: '#ff2f63', watch: true, lock: true },
  'high-tide': { url: '../pinball-n1/', name: 'HIGH TIDE', color: '#12a5e8', watch: true },
  'overwound': { url: '../pinball-n2/', name: 'OVERWOUND', color: '#ffb01a', watch: true, lock: true },
  'noon': { url: '../pinball-n3/', name: 'NOON OR NEVER', color: '#ffe14a', watch: true },
  'elsewhere': { url: '../pinball-n4/', name: 'ELSEWHERE', color: '#a06bff', watch: true },
  'magnetar': { url: '../pinball-fable/', name: 'MAGNETAR', color: '#ff4fd8', watch: true },
  'mau-mau': { url: '../mau-mau/', name: 'MAU MAU', color: '#cf2a1c', table: true },
};
