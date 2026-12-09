(function (exports) {
  "use strict";

  const ROUNDS = Object.freeze(["explain", "mime", "oneWord"]);

  const ERRORS = Object.freeze({
    NO_WORDS: "noWords",
    TOO_FEW_TEAMS: "tooFewTeams",
    DUPLICATE_TEAMS: "duplicateTeams",
  });

  const PHASE = Object.freeze({
    COLLECT: "collect",
    READY: "ready",
    TURN: "turn",
    ROUND_OVER: "round_over",
    FINISHED: "finished",
  });

  // Øk når formatet til et lagret spill endres, så gamle lagringer forkastes.
  const SAVE_VERSION = 3;
  const STATE_KEYS = [
    "words", "teams", "turnSeconds", "phase", "roundIndex", "teamIndex",
    "bowl", "current", "guessedThisTurn", "skippedThisTurn", "lastTurn", "turnEndsAt",
  ];

  class GameError extends Error {
    constructor(code) {
      super(code);
      this.name = "GameError";
      this.code = code;
    }
  }

  function shuffle(list, rng) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }

  function cleanLines(value) {
    const lines = typeof value === "string" ? value.split("\n") : value;
    return lines.map((v) => v.trim()).filter(Boolean);
  }

  function teamTotal(team) {
    return team.scores.reduce((sum, s) => sum + s, 0);
  }

  class Game {
    constructor({ teams, turnSeconds = 60 }, { rng = Math.random, now = Date.now } = {}) {
      const cleanTeams = cleanLines(teams);
      if (cleanTeams.length < 2) throw new GameError(ERRORS.TOO_FEW_TEAMS);
      if (new Set(cleanTeams.map((t) => t.toLowerCase())).size !== cleanTeams.length) {
        throw new GameError(ERRORS.DUPLICATE_TEAMS);
      }

      this._rng = rng;
      this._now = now;
      this.words = [];
      this.teams = cleanTeams.map((name) => ({ name, scores: ROUNDS.map(() => 0) }));
      this.turnSeconds = turnSeconds;
      this.phase = PHASE.COLLECT;
      this.roundIndex = 0;
      this.teamIndex = 0;
      this.bowl = [];
      this.current = null;
      this.guessedThisTurn = [];
      this.skippedThisTurn = [];
      this.lastTurn = null;
      this.turnEndsAt = null;
    }

    toJSON() {
      const data = { version: SAVE_VERSION };
      for (const key of STATE_KEYS) data[key] = this[key];
      return data;
    }

    static fromJSON(data, { rng = Math.random, now = Date.now } = {}) {
      if (!data || data.version !== SAVE_VERSION || !STATE_KEYS.every((k) => k in data)) {
        throw new Error("Ukjent lagret spill");
      }
      const game = Object.create(Game.prototype);
      game._rng = rng;
      game._now = now;
      for (const key of STATE_KEYS) game[key] = data[key];
      return game;
    }

    get team() {
      return this.teams[this.teamIndex];
    }

    get round() {
      return ROUNDS[this.roundIndex];
    }

    get bowlCount() {
      return this.bowl.length + this.skippedThisTurn.length;
    }

    secondsLeft() {
      if (this.turnEndsAt === null) return null;
      return Math.max(0, Math.ceil((this.turnEndsAt - this._now()) / 1000));
    }

    winners() {
      const best = Math.max(...this.teams.map(teamTotal));
      return this.teams.filter((t) => teamTotal(t) === best).map((t) => t.name);
    }

    addWords(words) {
      this._require(PHASE.COLLECT);
      const clean = cleanLines(words);
      if (!clean.length) throw new GameError(ERRORS.NO_WORDS);
      this.words.push(...clean);
    }

    startGame() {
      this._require(PHASE.COLLECT);
      if (!this.words.length) throw new GameError(ERRORS.NO_WORDS);
      this._fillBowl();
      this.phase = PHASE.READY;
    }

    startTurn() {
      this._require(PHASE.READY);
      this.guessedThisTurn = [];
      this.skippedThisTurn = [];
      this.turnEndsAt = this.turnSeconds ? this._now() + this.turnSeconds * 1000 : null;
      this.phase = PHASE.TURN;
      this._draw();
    }

    checkTime() {
      if (this.phase !== PHASE.TURN || this.turnEndsAt === null) return false;
      if (this._now() < this.turnEndsAt) return false;
      this._finishTurn();
      return true;
    }

    correct() {
      if (this.checkTime()) return;
      this._require(PHASE.TURN);
      this.guessedThisTurn.push(this.current);
      this.team.scores[this.roundIndex] += 1;
      this.current = null;
      this._drawNext();
    }

    skip() {
      if (this.checkTime()) return;
      this._require(PHASE.TURN);
      this.skippedThisTurn.push(this.current);
      this.current = null;
      this._drawNext();
    }

    endTurn() {
      this._require(PHASE.TURN);
      this._finishTurn();
    }

    nextRound() {
      this._require(PHASE.ROUND_OVER);
      this.roundIndex += 1;
      this._fillBowl();
      this.lastTurn = null;
      this.phase = PHASE.READY;
    }

    _require(phase) {
      if (this.phase !== phase) throw new Error(`Feil fase: ${this.phase}`);
    }

    _fillBowl() {
      this.bowl = shuffle([...this.words], this._rng);
    }

    _draw() {
      this.current = this.bowl.length ? this.bowl.pop() : null;
    }

    _drawNext() {
      if (this.bowl.length) {
        this._draw();
      } else if (this.skippedThisTurn.length) {
        this.bowl = shuffle(this.skippedThisTurn, this._rng);
        this.skippedThisTurn = [];
        this._draw();
      } else {
        this._finishTurn();
      }
    }

    _finishTurn() {
      this.bowl.push(...this.skippedThisTurn);
      if (this.current !== null) this.bowl.push(this.current);
      shuffle(this.bowl, this._rng);
      this.current = null;
      this.skippedThisTurn = [];
      this.turnEndsAt = null;
      this.lastTurn = { team: this.team.name, guessed: [...this.guessedThisTurn] };
      this.teamIndex = (this.teamIndex + 1) % this.teams.length;

      if (this.bowl.length) {
        this.phase = PHASE.READY;
      } else if (this.roundIndex + 1 < ROUNDS.length) {
        this.phase = PHASE.ROUND_OVER;
      } else {
        this.phase = PHASE.FINISHED;
      }
    }
  }

  Object.assign(exports, { ERRORS, Game, GameError, PHASE, ROUNDS, teamTotal });
})(typeof module !== "undefined" ? module.exports : (globalThis.Gulbolle = {}));
