// Every number that sets how air hockey feels or how hard the AI is lives here.
// The test page's panel (shown while paused) edits a copy of this and keeps it in
// browser storage, so one line from Akiman retunes the game.
//
// Units inside the game: metres and seconds. The table is 2 m long and 1 m wide
// (about a real arcade table). Text shown to Akiman says what a size looks like.

export const DEFAULTS = {
  // --- Mouse -----------------------------------------------------------------
  // Raw mouse counts it takes to sweep the hand across the table's full width.
  // Lower = the hand moves further for the same mouse movement.
  // At 1600 DPI, 3000 counts is about 4.8 cm of mouse travel.
  mouseCountsPerWidth: 3000,

  // --- Puck ------------------------------------------------------------------
  puckMaxSpeed: 8.0,      // m/s cap. 8 = a 2 m table's length in a quarter second.
  puckFriction: 0.12,     // m/s lost per second just gliding on the air.
  puckDrag: 0.06,         // share of speed lost per second (bites more when fast).
  railBounce: 0.86,       // how much speed a rail bounce keeps (0..1).
  railGrip: 0.04,         // share of along-the-rail speed a rail bounce takes off.

  // --- Hit -------------------------------------------------------------------
  malletBounce: 0.85,     // puck-mallet springiness. A still puck leaves at (1 + this) x mallet speed.
  hitShare: 1.0,          // multiplies the mallet speed a hit passes on (1 = real physics).
  hitGrip: 0.12,          // share of the mallet's sideways motion a glancing hit drags along.

  // --- Sizes -----------------------------------------------------------------
  tableWidth: 1.15,       // 14 Dec: "the table needs to be a bit bigger" (was 1.0 x 2.0)
  tableLength: 2.3,
  puckRadius: 0.041,      // a bit wider than a real puck (6.4 cm) so it reads from 2 m away
  malletRadius: 0.05,     // a 10 cm mallet, like a real one
  goalWidth: 0.25,        // goal slot: about a fifth of the table's width (14 Dec: goals "a bit too big")

  // --- AI (its skill is set by these few numbers) ----------------------------
  aiReactionMs: 230,      // how late it sees the puck
  aiTopSpeed: 2.6,        // m/s, its hand's top speed (a human hand reaches 4-6)
  aiAccel: 16,            // m/s^2, how fast its hand gets up to speed
  aiReadAhead: 0.45,      // seconds of the puck's path (bounces included) it can read
  aiAimErrorDeg: 9,       // typical miss on its shots, in degrees
  aiOvercommit: 0.25,     // chance it charges a puck it should have defended
  aiDecisionMs: 110,      // how often it rethinks (a person re-plans a few times a second)

  // --- Match -----------------------------------------------------------------
  goalsToWin: 7,
  pauseAfterGoal: 1.2,    // seconds the puck stays out after a goal (and the final score stays up)

  // --- Walls caving in (his idea, 14 Dec: "it should obviously start with a chonky field
  // and we want to feel it going in over time"; first to 5) ---------------------------
  caveStartWidth: 1.6,    // a chonky table: ~40% bigger each way than the normal one
  caveStartLength: 3.0,
  caveEndWidth: 0.75,     // where the walls stop: tight, but every rebound still has room
  caveEndLength: 1.4,
  caveSeconds: 210,       // from chonky to the stop, at a constant slow pace (ends ~4 mm/s)
  caveGoalsToWin: 5,

  // --- Sound -----------------------------------------------------------------
  volume: 0.7,
};

// Table shape. Width and length are in the config above (x runs across, y along: -length/2 is
// Akiman's end, +length/2 the AI's end); the corner rounding stays fixed.
export const TABLE = {
  cornerRadius: 0.12,
};

// Panel layout: group, key, label, min, max, step.
export const PANEL = [
  ['Mouse', 'mouseCountsPerWidth', 'Mouse counts to cross the table (lower = faster hand)', 500, 20000, 50],
  ['Puck', 'puckMaxSpeed', 'Puck top speed (8 = 8 m/s, about the table in 0.3 s)', 2, 20, 0.1],
  ['Puck', 'puckFriction', 'Glide slowdown (speed lost per second)', 0, 2, 0.01],
  ['Puck', 'puckDrag', 'Air drag (share of speed lost per second)', 0, 1, 0.01],
  ['Puck', 'railBounce', 'Rail bounce (share of speed kept)', 0.3, 1, 0.01],
  ['Puck', 'railGrip', 'Rail grip (along-rail speed lost per bounce)', 0, 0.5, 0.01],
  ['Hit', 'malletBounce', 'Mallet springiness (still puck leaves at 1+this x mallet speed)', 0, 1, 0.01],
  ['Hit', 'hitShare', 'Share of mallet speed a hit passes on', 0.3, 2, 0.01],
  ['Hit', 'hitGrip', 'Glancing-hit drag', 0, 0.5, 0.01],
  ['Sizes', 'tableWidth', 'Table width (1.15 = a big arcade table)', 0.7, 1.8, 0.01],
  ['Sizes', 'tableLength', 'Table length (2.3 = twice its width)', 1.4, 3.6, 0.01],
  ['Sizes', 'puckRadius', 'Puck radius (0.041 = 8 cm puck)', 0.02, 0.08, 0.001],
  ['Sizes', 'malletRadius', 'Mallet radius (0.05 = 10 cm mallet)', 0.03, 0.1, 0.001],
  ['Sizes', 'goalWidth', 'Goal width (0.25 = about a fifth of the table)', 0.12, 0.5, 0.005],
  ['AI', 'aiReactionMs', 'AI reaction delay (ms)', 0, 600, 5],
  ['AI', 'aiTopSpeed', 'AI hand top speed', 0.5, 10, 0.1],
  ['AI', 'aiAccel', 'AI hand acceleration', 2, 80, 1],
  ['AI', 'aiReadAhead', 'AI reads the puck ahead (seconds)', 0, 3, 0.05],
  ['AI', 'aiAimErrorDeg', 'AI aim error (degrees)', 0, 40, 0.5],
  ['AI', 'aiOvercommit', 'AI over-commit chance', 0, 1, 0.01],
  ['AI', 'aiDecisionMs', 'AI rethinks every (ms)', 30, 400, 5],
  ['Match', 'goalsToWin', 'Goals to win (normal table)', 1, 21, 1],
  ['Match', 'pauseAfterGoal', 'Pause after a goal (s)', 0.2, 4, 0.1],
  ['Caving walls', 'caveStartWidth', 'Start width (1.6 = chonky)', 0.8, 2.6, 0.01],
  ['Caving walls', 'caveStartLength', 'Start length', 1.4, 4.5, 0.01],
  ['Caving walls', 'caveEndWidth', 'Width where the walls stop', 0.5, 1.6, 0.01],
  ['Caving walls', 'caveEndLength', 'Length where the walls stop', 0.9, 3.0, 0.01],
  ['Caving walls', 'caveSeconds', 'Seconds from start to stop', 20, 900, 5],
  ['Caving walls', 'caveGoalsToWin', 'Goals to win', 1, 21, 1],
  ['Sound', 'volume', 'Volume', 0, 1, 0.01],
];

export const STORAGE_KEY = 'game-review/air-hockey/config/v1';

export function makeConfig(overrides = {}) {
  const cfg = { ...DEFAULTS };
  for (const k of Object.keys(overrides)) {
    if (k in DEFAULTS && typeof overrides[k] === 'number' && Number.isFinite(overrides[k])) cfg[k] = overrides[k];
  }
  return cfg;
}
