// VOJVODA opened from the house (games/place): he sat down at the table its box lies on. Whoever sits first runs the table, the next ones join him over Mau Mau's line; all wait at the table before the war until somebody starts it.
// He gets up: a bot plays for him and his page goes on running the table unseen; with nobody at it the war stands still. Only loaded when shared/seat.js found the house (window.SEAT).
// From the house: start { role: 'host' | 'join' | 'back', join, seat } · leave · end.   To it: table { join } · live · seats { who (by place, 0..5), play } · save · hostgone / hostback · failed { why } · up.
export async function seatPlay(A) {
  const { SEAT, show } = A, frames = async (n) => { for (let k = 0; k < n; k++) await new Promise((r) => requestAnimationFrame(r)); }, name = () => String(SEAT.who.name || 'Gost').slice(0, 14); let trip = 0, host = null, away = false, chair = 0;
  const live = async (k) => { while (k === trip && !A.S) await frames(1); await frames(2); if (k === trip) SEAT.say('live'); };
  function run(saved = null) { // the table on this page
    host = A.hostTable({ name: name(), saved, onSave: (o, id) => SEAT.say('save', { ...o, id }) }); const h = host.host; if (!saved) { const n = Math.max(4, Math.min(6, Number(SEAT.who.people) || 1)); if (n > 4) h.lobby({ k: 'count', n }); }
    h.seats[h.me].chair = chair; const T = host; T.open(saved && saved.id).then((id) => { if (host === T) SEAT.say('table', { join: id }); }).catch((err) => console.warn('[vojvoda] nobody can join:', err && err.message)); return h;
  }
  SEAT.on('start', (o) => {
    const k = ++trip; away = false; chair = Number.isInteger(o.seat) ? o.seat : 0; if (o.role === 'back' && host) { host.host.seats[host.host.me].chair = chair; host.host.getUp(false); }
    else if (o.role === 'join') { stop(); let lost = false; A.joinTable(o.join, { name: name(), chair, onLive: () => { if (lost) { lost = false; SEAT.say('hostback'); } }, onLost: (why) => { if (k !== trip) return; if (why === 'line') { lost = true; SEAT.say('hostgone'); } else SEAT.say('failed', { why: why === 'full' ? 'full' : 'line' }); } }); }
    else { stop(); run(); } A.resize(); live(k);
  });
  function stop() { const T = A.T; if (T) { T.close(); A.T = null; } host = null; A.forget(); }
  SEAT.on('leave', () => { trip++; away = true; if (host) host.host.getUp(true); else stop(); }); SEAT.on('end', () => { trip++; stop(); }); SEAT.on('freeze', () => { show.asleep = true; show.skip(); }); SEAT.on('wake', () => { show.asleep = false; show.skip(); A.B.wake(); A.O.wake(); });
  // who sits where, for those who walk about: a person on his own place, the bots on what is left
  let last = '', at = 0; setInterval(() => {
    if (!host) return; const h = host.host, who = Array.from({ length: 6 }, () => ({ name: '', human: true })), taken = new Set(h.seats.filter((s) => s.here).map((s) => s.chair)), free = [0, 1, 2, 3, 4, 5].filter((c) => !taken.has(c));
    for (const s of h.seats) if (s.here && s.chair >= 0) who[s.chair] = { name: s.name, human: true }; const play = !!h.g && h.g.phase !== 'over' && h.seats.some((s) => s.here); if (play) for (const s of h.seats) if (!s.here && free.length) who[free.shift()] = { name: s.name, human: false };
    const d = { who, play, turn: -1 }, j = JSON.stringify(d); if (j === last && performance.now() - at < 5000) return; last = j; at = performance.now(); SEAT.say('seats', d);
  }, 500);
  SEAT.game({ manual: true }); const saved = SEAT.who.saved; if (saved && saved.seats) { run(saved); host.host.getUp(true); } await SEAT.rest(60); A.B.set(Array(42).fill(-1), Array(42).fill(0)); await frames(2); SEAT.ready(); void away;
}
