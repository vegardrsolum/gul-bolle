const test = require("node:test");
const assert = require("node:assert/strict");

const { ERRORS, Game, GameError, PHASE, teamTotal } = require("../site/game.js");

/** Tilfeldige tall fra et frø (mulberry32), så testene blir like hver gang. */
function seededRandom(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function newGame({
  words = ["demokrati", "fotosyntese", "vulkan"],
  teams = ["Gul", "Blå"],
  turnSeconds = 60,
  now = () => 0,
} = {}) {
  const g = new Game({ teams, turnSeconds }, { rng: seededRandom(1), now });
  g.addWords(words);
  g.startGame();
  return g;
}

test("validation", () => {
  const fails = (options, code) =>
    assert.throws(() => newGame(options), (e) => e instanceof GameError && e.code === code);
  fails({ words: [] }, ERRORS.NO_WORDS);
  fails({ words: [" ", ""] }, ERRORS.NO_WORDS);
  fails({ teams: ["A"] }, ERRORS.TOO_FEW_TEAMS);
  fails({ teams: ["A", "a"] }, ERRORS.DUPLICATE_TEAMS);
});

test("text with one per line is accepted and trimmed", () => {
  const g = newGame({ words: " a \r\n\nb", teams: "Gul\nBlå\n" });
  assert.deepEqual(g.words, ["a", "b"]);
  assert.deepEqual(g.teams.map((t) => t.name), ["Gul", "Blå"]);
});

test("duplicate words are allowed", () => {
  const g = newGame({ words: ["a", "a"] });
  assert.equal(g.bowl.length, 2);
});

test("correct scores and keeps the note", () => {
  const g = newGame();
  g.startTurn();
  g.correct();
  assert.deepEqual(g.teams[0].scores, [1, 0, 0]);
  assert.equal(g.bowlCount, 1); // én i bollen, én på skjermen
});

test("ending a turn returns notes and passes the turn", () => {
  const g = newGame();
  g.startTurn();
  const guessed = g.current;
  g.correct();
  g.skip();
  g.endTurn();
  assert.equal(g.phase, PHASE.READY);
  assert.equal(g.team.name, "Blå");
  assert.equal(g.bowl.length, 2); // én hoppet over + én på skjermen går tilbake
  assert.ok(!g.bowl.includes(guessed));
  assert.deepEqual(g.lastTurn, { team: "Gul", guessed: [guessed] });
});

test("skipped notes come back when the bowl runs out", () => {
  const g = newGame({ words: ["a", "b"] });
  g.startTurn();
  const first = g.current;
  g.skip();
  g.correct(); // den andre
  assert.equal(g.current, first); // den overhoppede kommer tilbake
  g.correct();
  assert.equal(g.phase, PHASE.ROUND_OVER);
  assert.equal(g.teams[0].scores[0], 2);
});

test("full game of three rounds has a winner", () => {
  const g = newGame();
  for (let i = 0; i < 3; i++) {
    g.startTurn();
    while (g.phase === PHASE.TURN) g.correct();
    if (g.phase === PHASE.ROUND_OVER) g.nextRound();
  }
  // Gul tømmer bollen i runde 1 og 3, Blå i runde 2.
  assert.equal(g.phase, PHASE.FINISHED);
  assert.deepEqual(g.teams.map(teamTotal), [6, 3]);
  assert.deepEqual(g.winners(), ["Gul"]);
});

test("equal totals give several winners", () => {
  const g = newGame({ words: ["a"], teams: ["A", "B", "C"] });
  for (let i = 0; i < 3; i++) {
    g.startTurn();
    g.correct();
    if (g.phase === PHASE.ROUND_OVER) g.nextRound();
  }
  assert.equal(g.phase, PHASE.FINISHED);
  assert.deepEqual(g.winners(), ["A", "B", "C"]);
});

test("team rotation continues into the next round", () => {
  const g = newGame({ words: ["a"] });
  g.startTurn();
  g.correct();
  assert.equal(g.phase, PHASE.ROUND_OVER);
  g.nextRound();
  assert.equal(g.team.name, "Blå");
  assert.deepEqual(g.bowl, ["a"]);
});

test("actions in the wrong phase throw", () => {
  const g = newGame();
  assert.throws(() => g.correct(), /Feil fase/);
  assert.throws(() => g.nextRound(), /Feil fase/);
  g.startTurn();
  assert.throws(() => g.startTurn(), /Feil fase/);
});

test("the turn ends when time is up", () => {
  let t = 1000;
  const g = newGame({ now: () => t });
  g.startTurn();
  assert.equal(g.secondsLeft(), 60);
  t += 59_500;
  assert.equal(g.secondsLeft(), 1);
  assert.equal(g.checkTime(), false);
  t += 500;
  assert.equal(g.secondsLeft(), 0);
  assert.equal(g.checkTime(), true);
  assert.equal(g.phase, PHASE.READY);
  assert.equal(g.team.name, "Blå");
  assert.equal(g.secondsLeft(), null);
});

test("a correct after time is up ends the turn without scoring", () => {
  let t = 0;
  const g = newGame({ now: () => t });
  g.startTurn();
  t = 60_000;
  g.correct();
  assert.equal(g.phase, PHASE.READY);
  assert.deepEqual(g.teams[0].scores, [0, 0, 0]);
});

test("untimed turns never run out", () => {
  let t = 0;
  const g = newGame({ turnSeconds: 0, now: () => t });
  g.startTurn();
  t = 1e12;
  assert.equal(g.secondsLeft(), null);
  assert.equal(g.checkTime(), false);
  assert.equal(g.phase, PHASE.TURN);
});

test("a saved game can be restored and continued", () => {
  const g = newGame();
  g.startTurn();
  g.correct();
  const saved = JSON.parse(JSON.stringify(g));
  const restored = Game.fromJSON(saved, { rng: seededRandom(2), now: () => 0 });
  assert.deepEqual(restored.toJSON(), g.toJSON());
  restored.correct();
  assert.deepEqual(restored.teams[0].scores, [2, 0, 0]);
});

test("unknown saved data is rejected", () => {
  assert.throws(() => Game.fromJSON(null));
  assert.throws(() => Game.fromJSON({}));
  const saved = newGame().toJSON();
  assert.throws(() => Game.fromJSON({ ...saved, version: 999 }));
});

test("words are added until everyone is done", () => {
  const g = new Game({ teams: ["Gul", "Blå"] }, { rng: seededRandom(1) });
  assert.equal(g.phase, PHASE.COLLECT);
  assert.deepEqual(g.bowl, []);
  assert.throws(() => g.startTurn(), /Feil fase/);
  assert.throws(() => g.startGame(), (e) => e.code === ERRORS.NO_WORDS);

  g.addWords(["sol", " måne "]);
  g.addWords("hav\nfjell\n\nskog");
  g.addWords(["elv"]);
  assert.throws(() => g.addWords([" ", ""]), (e) => e.code === ERRORS.NO_WORDS);
  assert.equal(g.phase, PHASE.COLLECT);

  g.startGame();
  assert.equal(g.phase, PHASE.READY);
  assert.equal(g.team.name, "Gul");
  assert.deepEqual([...g.words].sort(), ["elv", "fjell", "hav", "måne", "skog", "sol"]);
  assert.equal(g.bowl.length, 6);
  assert.throws(() => g.addWords(["x"]), /Feil fase/);
  assert.throws(() => g.startGame(), /Feil fase/);
});

test("a game can be saved and restored while words are being added", () => {
  const g = new Game({ teams: ["Gul", "Blå"] });
  g.addWords(["sol"]);
  const restored = Game.fromJSON(JSON.parse(JSON.stringify(g)), { rng: seededRandom(1) });
  assert.equal(restored.phase, PHASE.COLLECT);
  restored.addWords(["hav"]);
  restored.startGame();
  assert.equal(restored.bowl.length, 2);
});
