"use strict";

const { Game, GameError, PHASE, ROUNDS, teamTotal } = Gulbolle;
const { STRINGS } = GulbolleI18n;

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);
const SCREENS = ["setup", ...Object.values(PHASE)];
const STORAGE_KEY = "gulbolle-game";
const LANG_KEY = "gulbolle-lang";
const DEFAULT_LANG = "no";

let lang = loadLang();
let game = loadGame();
let timerId = null;
let setupError = null;
let collectError = null;
let audio = null;

function t(key, ...args) {
  const value = key.split(".").reduce((obj, part) => obj[part], STRINGS[lang]);
  return typeof value === "function" ? value(...args) : value;
}

function otherLang() {
  return lang === "no" ? "en" : "no";
}

function loadLang() {
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved in STRINGS) return saved;
  } catch (e) {}
  return DEFAULT_LANG;
}

function setLang(newLang) {
  const old = lang;
  lang = newLang;
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch (e) {}
  const teams = $("#teams");
  if (teams.value.trim() === STRINGS[old].defaultTeams.join("\n")) teams.value = STRINGS[lang].defaultTeams.join("\n");
  applyLanguage();
}

function applyLanguage() {
  document.documentElement.lang = t("htmlLang");
  document.title = t("appName");
  $$("[data-i18n]").forEach((el) => (el.textContent = t(el.dataset.i18n)));
  const button = $("#lang");
  button.textContent = STRINGS[otherLang()].languageName;
  button.lang = STRINGS[otherLang()].htmlLang;
  renderRules();
  updateWordCount();
  render();
}

function loadGame() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? Game.fromJSON(JSON.parse(saved)) : null;
  } catch (e) {
    return null;
  }
}

function saveGame() {
  try {
    if (game) localStorage.setItem(STORAGE_KEY, JSON.stringify(game));
    else localStorage.removeItem(STORAGE_KEY);
  } catch (e) {}
}

function act(action) {
  try {
    audio ??= new (window.AudioContext || window.webkitAudioContext)();
    audio.resume();
  } catch (e) {}
  if (game.checkTime()) beep(); // tiden rakk å gå ut før trykket, så trykket teller ikke
  else action(game);
  saveGame();
  render();
}

function syncTimer() {
  const running = game && game.phase === PHASE.TURN && game.turnEndsAt !== null;
  if (running && timerId === null) timerId = setInterval(tick, 200);
  if (!running && timerId !== null) {
    clearInterval(timerId);
    timerId = null;
  }
}

function tick() {
  if (game.checkTime()) {
    beep();
    saveGame();
    render();
  } else {
    showTime();
  }
}

function showTime() {
  const left = game.secondsLeft();
  const el = $("#timer");
  el.textContent = left === null ? "∞" : left;
  el.classList.toggle("low", left !== null && left <= 10);
}

function beep() {
  try {
    const ctx = audio;
    [0, 0.25, 0.5].forEach((delay) => {
      const tone = ctx.createOscillator();
      const volume = ctx.createGain();
      tone.frequency.value = 880;
      volume.gain.setValueAtTime(0.25, ctx.currentTime + delay);
      volume.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + 0.2);
      tone.connect(volume).connect(ctx.destination);
      tone.start(ctx.currentTime + delay);
      tone.stop(ctx.currentTime + delay + 0.2);
    });
  } catch (e) {}
}

function show(screen) {
  SCREENS.forEach((s) => $("#" + s).classList.toggle("hidden", s !== screen));
}

function setText(sel, text) {
  $$(sel).forEach((el) => (el.textContent = text));
}

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function listNames(names) {
  if (names.length < 2) return names.join("");
  return `${names.slice(0, -1).join(", ")} ${t("and")} ${names[names.length - 1]}`;
}

const roundName = (id) => t(`rounds.${id}.name`);
const roundRule = (id) => t(`rounds.${id}.rule`);

function renderRules() {
  $("#rules-list").innerHTML = ROUNDS.map((r) => `<li><b>${esc(roundName(r))}:</b> ${esc(roundRule(r))}</li>`).join("");
}

function renderScoreboard(g) {
  $("#score-head").innerHTML =
    `<th>${esc(t("team"))}</th>` +
    ROUNDS.map((r, i) => `<th>${i + 1}. ${esc(roundName(r))}</th>`).join("") +
    `<th>${esc(t("total"))}</th>`;
  $("#score-body").innerHTML = g.teams
    .map((team, i) => {
      const active = g.phase !== PHASE.FINISHED && i === g.teamIndex ? "active" : "";
      const cells = team.scores.map((s, r) => `<td>${r <= g.roundIndex ? s : "–"}</td>`).join("");
      return `<tr class="${active}"><td>${esc(team.name)}</td>${cells}<td class="total">${teamTotal(team)}</td></tr>`;
    })
    .join("");
}

function renderCollect(g) {
  setText(".collect-progress", t("collectProgress", g.words.length));
  $("#collect-done").classList.toggle("hidden", g.words.length < 1);
  $("#collect-error").textContent = collectError ? t("errors." + collectError) : "";
}

function clearWords() {
  collectError = null;
  $("#words").value = "";
  updateWordCount();
}

function render() {
  const g = game;
  $("#quit").classList.toggle("hidden", !g);
  $("#scoreboard").classList.toggle("hidden", !g || g.phase === PHASE.COLLECT);
  syncTimer();
  if (!g) {
    $("#setup-error").textContent = setupError ? t("errors." + setupError) : "";
    show("setup");
    return;
  }

  if (g.phase === PHASE.COLLECT) {
    renderCollect(g);
    show(g.phase);
    return;
  }

  renderScoreboard(g);
  setText(".team-name", g.team.name);
  setText(".round-name", roundName(g.round));
  setText(".round-rule", roundRule(g.round));
  setText(".round-no", t("roundOf", g.roundIndex + 1, ROUNDS.length));
  setText(".bowl-count", t("inBowl", g.bowlCount));

  if (g.phase === PHASE.READY) {
    const lt = g.lastTurn;
    const box = $("#last-turn");
    box.classList.toggle("hidden", !lt);
    if (lt) {
      const n = lt.guessed.length;
      box.innerHTML = `<b>${esc(lt.team)}</b> ${esc(t("managed", n))}` +
        (n ? `: <span class="muted">${lt.guessed.map(esc).join(", ")}</span>` : ".");
    }
  }

  if (g.phase === PHASE.TURN) {
    const word = $("#note-word");
    if (word.textContent !== g.current) {
      word.textContent = g.current;
      const note = $("#note");
      note.classList.remove("pop");
      void note.offsetWidth; // start animasjonen på nytt
      note.classList.add("pop");
    }
    $("#turn-count").textContent = g.guessedThisTurn.length;
    showTime();
  }

  if (g.phase === PHASE.ROUND_OVER) {
    setText(".round-done", t("roundDone", g.roundIndex + 1));
    setText(".next-round-name", roundName(ROUNDS[g.roundIndex + 1]));
  }

  if (g.phase === PHASE.FINISHED) {
    const w = g.winners();
    $("#winner-text").textContent = w.length > 1 ? `${t("tie")}: ${listNames(w)}` : w[0];
  }

  show(g.phase);
}

function updateWordCount() {
  const n = $("#words").value.split("\n").filter((w) => w.trim()).length;
  $("#word-count").textContent = t("slips", n);
}

$("#words").addEventListener("input", updateWordCount);

$("#setup-form").addEventListener("submit", (e) => {
  e.preventDefault();
  setupError = null;
  try {
    game = new Game({ teams: $("#teams").value, turnSeconds: Number($("#seconds").value) });
    clearWords();
  } catch (err) {
    if (!(err instanceof GameError)) throw err;
    setupError = err.code;
  }
  saveGame();
  render();
  $("#words").focus();
});

$("#collect-form").addEventListener("submit", (e) => {
  e.preventDefault();
  try {
    game.addWords($("#words").value);
    clearWords();
  } catch (err) {
    if (!(err instanceof GameError)) throw err;
    collectError = err.code;
  }
  saveGame();
  render();
  $("#words").focus();
});

$("#collect-done").addEventListener("click", () => {
  if ($("#words").value.trim() && !confirm(t("confirmUnsaved"))) return;
  game.startGame();
  clearWords();
  saveGame();
  render();
});

const BUTTONS = {
  "#start": (g) => g.startTurn(),
  "#correct": (g) => g.correct(),
  "#skip": (g) => g.skip(),
  "#end": (g) => g.endTurn(),
  "#next-round": (g) => g.nextRound(),
};
for (const [sel, action] of Object.entries(BUTTONS)) {
  $(sel).addEventListener("click", (e) => {
    // Etter et museklikk skal mellomrom/Enter gå til snarveiene, ikke trykke knappen igjen.
    if (e.detail) e.currentTarget.blur();
    act(action);
  });
}

function backToSetup() {
  if (game && game.phase !== PHASE.FINISHED && !confirm(t("confirmQuit"))) return;
  game = null;
  clearWords();
  saveGame();
  render();
}
$("#quit").addEventListener("click", backToSetup);
$("#again").addEventListener("click", backToSetup);
$("#lang").addEventListener("click", () => setLang(otherLang()));

document.addEventListener("keydown", (e) => {
  if (!game || game.phase !== PHASE.TURN) return;
  if (e.repeat) return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.target instanceof HTMLButtonElement || e.target instanceof HTMLTextAreaElement) return;
  if (e.key === " " || e.key === "Enter") {
    e.preventDefault();
    act((g) => g.correct());
  }
  if ((e.key || "").toLowerCase() === "s") act((g) => g.skip());
});

// Fyll inn eksempellag, med mindre nettleseren har tatt vare på det som var skrevet inn.
if (!$("#teams").value.trim()) $("#teams").value = t("defaultTeams").join("\n");

// Et lagret spill der tiden gikk ut mens siden var lukket, går videre til neste lag.
if (game && game.checkTime()) saveGame();
applyLanguage();
