(function (exports) {
  "use strict";

  const STRINGS = {
    no: {
      htmlLang: "nb",
      languageName: "Norsk",
      appName: "Gul bolle",
      newGame: "Nytt spill",

      setupIntro: "Skriv inn lagene. Etterpå legger dere begreper i bollen, og de samme lappene brukes i alle tre rundene.",
      teamsLabel: "Lag",
      teamsHint: "(ett per linje, minst to)",
      secondsLabel: "Sekunder per tur",
      noTimeLimit: "Uten tid",
      toWords: "Videre til ordene",
      howToPlay: "Slik spiller dere",
      rulesSummary:
        "Én fra laget forklarer, resten gjetter. Laget beholder lappene de klarer innen tiden er ute. " +
        "Resten går tilbake i bollen, og turen går til neste lag. Når bollen er tom, er runden over. " +
        "Laget med flest lapper etter tre runder vinner.",
      defaultTeams: ["Lag Gul", "Lag Blå"],

      collectTitle: "Skriv ordene dine",
      collectHint:
        "Ett ord per linje. Ikke la de andre se! Ordene skjules når du legger dem i bollen. Gi så skjermen videre til neste.",
      collectTip: "Tips: Bli enige om hvor mange ord hver skal skrive, for eksempel fem.",
      collectProgress: (n) => (n ? `${n} ${n === 1 ? "lapp" : "lapper"} i bollen så langt` : "Bollen er tom"),
      addToBowl: "Legg i bollen",
      everyoneDone: "Alle er ferdige – start spillet",
      confirmUnsaved: "Ordene du har skrevet, er ikke lagt i bollen. Starte spillet uten dem?",

      roundOf: (n, total) => `Runde ${n} av ${total}`,
      nextUp: "Neste ut",
      slips: (n) => `${n} ${n === 1 ? "lapp" : "lapper"}`,
      inBowl: (n) => `${n} ${n === 1 ? "lapp" : "lapper"} i bollen`,
      managed: (n) => `klarte ${n} ${n === 1 ? "lapp" : "lapper"}`,
      startTurn: "Start tur",
      handOver: "Gi skjermen til den som skal forklare.",

      skip: "Hopp over",
      correct: "Riktig ✓",
      guessedThisTurn: "Gjettet denne turen:",
      endTurn: "Avslutt tur",

      bowlEmpty: "Bollen er tom!",
      roundDone: (n) => `Runde ${n} er ferdig`,
      slipsBack: "Alle lappene går tilbake i bollen. Neste runde:",
      startNextRound: "Start neste runde",

      winner: "Vinner",
      tie: "Uavgjort",
      and: "og",
      cheers: "Heder og ære!",
      playAgain: "Spill igjen",

      score: "Poeng",
      team: "Lag",
      total: "Totalt",
      confirmQuit: "Avslutte spillet og starte på nytt?",

      rounds: {
        explain: { name: "Forklare", rule: "Forklar begrepet fritt, men ikke si ordet eller deler av det." },
        mime: { name: "Mime", rule: "Mim begrepet. Det er ikke lov å lage lyder." },
        oneWord: { name: "Ett ord", rule: "Forklar begrepet med kun ett ord." },
      },

      errors: {
        noWords: "Skriv minst ett ord.",
        tooFewTeams: "Det må være minst to lag.",
        duplicateTeams: "Lagene må ha ulike navn.",
      },
    },

    en: {
      htmlLang: "en",
      languageName: "English",
      appName: "Gul bolle",
      newGame: "New game",

      setupIntro: "Enter the teams. Then you put words in the bowl, and the same slips are used in all three rounds.",
      teamsLabel: "Teams",
      teamsHint: "(one per line, at least two)",
      secondsLabel: "Seconds per turn",
      noTimeLimit: "No time limit",
      toWords: "On to the words",
      howToPlay: "How to play",
      rulesSummary:
        "One player explains while the rest of the team guesses. The team keeps the slips they get before time runs out. " +
        "The rest go back in the bowl, and the turn passes to the next team. When the bowl is empty, the round is over. " +
        "The team with the most slips after three rounds wins.",
      defaultTeams: ["Team Yellow", "Team Blue"],

      collectTitle: "Write your words",
      collectHint:
        "One word per line. Don't let the others see! The words are hidden once you put them in the bowl. Then pass the screen on.",
      collectTip: "Tip: Agree on how many words each of you should write, for example five.",
      collectProgress: (n) => (n ? `${n} ${n === 1 ? "slip" : "slips"} in the bowl so far` : "The bowl is empty"),
      addToBowl: "Put in the bowl",
      everyoneDone: "Everyone's done – start the game",
      confirmUnsaved: "The words you've written aren't in the bowl yet. Start the game without them?",

      roundOf: (n, total) => `Round ${n} of ${total}`,
      nextUp: "Up next",
      slips: (n) => `${n} ${n === 1 ? "slip" : "slips"}`,
      inBowl: (n) => `${n} ${n === 1 ? "slip" : "slips"} in the bowl`,
      managed: (n) => `got ${n} ${n === 1 ? "slip" : "slips"}`,
      startTurn: "Start turn",
      handOver: "Hand the screen to the person explaining.",

      skip: "Skip",
      correct: "Correct ✓",
      guessedThisTurn: "Guessed this turn:",
      endTurn: "End turn",

      bowlEmpty: "The bowl is empty!",
      roundDone: (n) => `Round ${n} is over`,
      slipsBack: "All the slips go back in the bowl. Next round:",
      startNextRound: "Start next round",

      winner: "Winner",
      tie: "Tie",
      and: "and",
      cheers: "Well played!",
      playAgain: "Play again",

      score: "Score",
      team: "Team",
      total: "Total",
      confirmQuit: "End this game and start over?",

      rounds: {
        explain: { name: "Explain", rule: "Describe the word freely, but don't say the word or any part of it." },
        mime: { name: "Mime", rule: "Act out the word. No sounds allowed." },
        oneWord: { name: "One word", rule: "Describe the word using only one word." },
      },

      errors: {
        noWords: "Write at least one word.",
        tooFewTeams: "There must be at least two teams.",
        duplicateTeams: "The teams must have different names.",
      },
    },
  };

  exports.STRINGS = STRINGS;
})(typeof module !== "undefined" ? module.exports : (globalThis.GulbolleI18n = {}));
